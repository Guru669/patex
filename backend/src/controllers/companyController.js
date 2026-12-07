const Company = require('../models/Company');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Dispatch = require('../models/Dispatch');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { nextCodedId } = require('../utils/ids');
const { pagination, sortBy, textFilter } = require('../utils/query');
const { writeAudit } = require('../services/audit');
const { toNumber } = require('../utils/quantities');

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = {};
  const q = textFilter(req.query.q);
  if (q) filter.$or = [{ name: q }, { companyCode: q }, { contactPerson: q }, { phone: q }];
  ['country', 'state', 'district', 'city', 'area', 'status'].forEach((field) => {
    if (req.query[field]) filter[field] = new RegExp(req.query[field], 'i');
  });
  const [items, total] = await Promise.all([
    Company.find(filter).sort(sortBy(req.query, { createdAt: -1 })).skip(skip).limit(limit),
    Company.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.locations = asyncHandler(async (_req, res) => {
  const companies = await Company.find({}, 'country state district city area');
  const unique = (field) => [...new Set(companies.map((c) => c[field]).filter(Boolean))].sort();
  res.json({
    countries: unique('country'),
    states: unique('state'),
    districts: unique('district'),
    cities: unique('city'),
    areas: unique('area')
  });
});

exports.create = asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name) throw new AppError('Company name is required');
  const duplicate = await Company.findOne({
    name: new RegExp(`^${name.trim()}$`, 'i'),
    city: req.body.city || '',
    phone: req.body.phone || ''
  });
  if (duplicate) throw new AppError('A similar company record already exists', 409);
  const company = await Company.create({
    ...req.body,
    companyCode: await nextCodedId('company', 'CMP')
  });
  await writeAudit(req, { action: 'create', entity: 'Company', entityId: company._id, after: company.toObject() });
  res.status(201).json(company);
});

exports.get = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError('Company not found', 404);
  res.json(company);
});

exports.update = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError('Company not found', 404);
  const before = company.toObject();
  const protectedFields = ['companyCode'];
  Object.keys(req.body).forEach((key) => {
    if (!protectedFields.includes(key)) company[key] = req.body[key];
  });
  await company.save();
  await writeAudit(req, { action: 'update', entity: 'Company', entityId: company._id, before, after: company.toObject() });
  res.json(company);
});

exports.summary = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError('Company not found', 404);
  const orders = await Order.find({ company: company._id });
  const dispatches = await Dispatch.find({ company: company._id });
  const receipts = await Payment.find({ company: company._id, type: 'client_receipt' });
  const pendingOrders = orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status)).length;
  const orderedPieces = orders.reduce((s, o) => s + toNumber(o.quantities?.orderedPieces), 0);
  const dispatchedPieces = dispatches.reduce((s, d) => s + toNumber(d.pieces), 0);
  const receivedAmount = receipts.reduce((s, p) => s + toNumber(p.amount), 0);
  const orderValue = orders.reduce(
    (s, o) => s + (o.lines || []).reduce((ls, line) => ls + toNumber(line.pieces) * toNumber(line.rate), 0),
    0
  );
  res.json({
    company,
    orders: orders.length,
    pendingOrders,
    orderedPieces,
    dispatchedPieces,
    pendingPieces: Math.max(0, orderedPieces - dispatchedPieces),
    orderValue,
    receivedAmount,
    outstandingBalance: Math.max(0, orderValue - receivedAmount)
  });
});

exports.view360 = asyncHandler(async (req, res) => {
  const MaterialReceipt = require('../models/MaterialReceipt');
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError('Company not found', 404);

  const [orders, materialReceipts, dispatches, payments] = await Promise.all([
    Order.find({ company: company._id }).sort({ orderDate: -1 }),
    MaterialReceipt.find({ company: company._id }).sort({ receiptDate: -1 }).populate('items.material', 'name code unit'),
    Dispatch.find({ company: company._id }).sort({ dispatchDate: -1 }).populate('order', 'orderNumber product'),
    Payment.find({ company: company._id }).sort({ date: -1 })
  ]);

  const hasReceipts = materialReceipts.length > 0;
  const hasOrders = orders.length > 0 || dispatches.length > 0;
  let role = 'Registered Enterprise';
  if (hasReceipts && hasOrders) role = 'Dual (Supplier & Customer)';
  else if (hasReceipts) role = 'Supplier (Inward Materials)';
  else if (hasOrders) role = 'Customer (Wholesale Buyer)';

  const orderedPieces = orders.reduce((s, o) => s + toNumber(o.quantities?.orderedPieces), 0);
  const dispatchedPieces = dispatches.reduce((s, d) => s + toNumber(d.pieces), 0);
  const pendingPieces = Math.max(0, orderedPieces - dispatchedPieces);
  const pendingOrders = orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status)).length;

  let totalBoxesReceived = 0;
  let totalPiecesReceived = 0;
  materialReceipts.forEach((r) => {
    (r.items || []).forEach((item) => {
      totalBoxesReceived += toNumber(item.bundles);
      totalPiecesReceived += toNumber(item.totalPieces) || (toNumber(item.bundles) * (toNumber(item.piecesPerBundle) || 1));
    });
  });

  const totalBoxesDispatched = dispatches.reduce((s, d) => s + toNumber(d.packages), 0);

  const orderValueTotal = orders.reduce((sum, o) => {
    return sum + (o.lines || []).reduce((lSum, l) => lSum + toNumber(l.pieces) * toNumber(l.rate || 0), 0);
  }, 0);

  const clientPaymentsTotal = payments
    .filter((p) => p.type === 'client_receipt')
    .reduce((s, p) => s + toNumber(p.amount), 0);

  const outstandingBalance = Math.max(0, orderValueTotal - clientPaymentsTotal);

  // Products ordered summary
  const productsOrderedMap = {};
  orders.forEach((o) => {
    (o.lines || []).forEach((l) => {
      const key = `${o.product || "Men's Trunks"} - ${l.size || 'Free Size'}`;
      if (!productsOrderedMap[key]) {
        productsOrderedMap[key] = { name: key, pieces: 0, dozens: 0 };
      }
      productsOrderedMap[key].pieces += toNumber(l.pieces);
      productsOrderedMap[key].dozens += toNumber(l.pieces) / 12;
    });
  });

  // Materials supplied summary
  const materialsSuppliedMap = {};
  materialReceipts.forEach((r) => {
    (r.items || []).forEach((item) => {
      const matName = item.material?.name || item.fabricType || 'Raw Fabric';
      if (!materialsSuppliedMap[matName]) {
        materialsSuppliedMap[matName] = { name: matName, bundles: 0, pieces: 0, unit: item.unit || 'bundles' };
      }
      materialsSuppliedMap[matName].bundles += toNumber(item.bundles);
      materialsSuppliedMap[matName].pieces += toNumber(item.totalPieces) || (toNumber(item.bundles) * (toNumber(item.piecesPerBundle) || 1));
    });
  });

  // Unified Chronological Activity Timeline
  const timeline = [];
  orders.forEach((o) => {
    timeline.push({
      id: `ord-${o._id}`,
      type: 'order',
      title: `Order Created: ${o.orderNumber}`,
      date: o.orderDate || o.createdAt,
      description: `${o.product} · ${o.quantities?.orderedPieces} pieces (${(o.quantities?.orderedPieces / 12).toFixed(1)} doz)`,
      status: o.status,
      link: `/orders/${o._id}`
    });
  });

  materialReceipts.forEach((r) => {
    timeline.push({
      id: `rcp-${r._id}`,
      type: 'receipt',
      title: `Goods Receipt Note: ${r.receiptNumber}`,
      date: r.receiptDate || r.createdAt,
      description: `Challan: ${r.challanNumber || 'N/A'} · ${r.items?.length || 0} material line(s)`,
      status: r.status,
      link: `/receipts`
    });
  });

  dispatches.forEach((d) => {
    timeline.push({
      id: `dsp-${d._id}`,
      type: 'dispatch',
      title: `Outbound Dispatch: ${d.dispatchNumber}`,
      date: d.dispatchDate || d.createdAt,
      description: `Challan: ${d.challanNumber || 'N/A'} · ${d.pieces} pieces (${d.packages} cartons)`,
      status: 'Dispatched',
      link: `/dispatch`
    });
  });

  payments.forEach((p) => {
    timeline.push({
      id: `pay-${p._id}`,
      type: 'payment',
      title: `Financial Ledger: ${p.paymentNumber}`,
      date: p.date || p.createdAt,
      description: `Type: ${p.type} · Amount: ₹${p.amount.toLocaleString('en-IN')} (${p.method})`,
      status: 'Recorded',
      link: `/payments`
    });
  });

  timeline.sort((a, b) => new Date(b.date) - new Date(a.date));

  res.json({
    company,
    role,
    isSupplier: hasReceipts,
    isCustomer: hasOrders,
    metrics: {
      totalOrders: orders.length,
      pendingOrders,
      completedOrders: orders.filter((o) => o.status === 'Completed').length,
      orderedPieces,
      orderedDozens: (orderedPieces / 12).toFixed(1),
      dispatchedPieces,
      dispatchedDozens: (dispatchedPieces / 12).toFixed(1),
      pendingPieces,
      pendingDozens: (pendingPieces / 12).toFixed(1),
      fulfillmentRate: orderedPieces > 0 ? Math.round((dispatchedPieces / orderedPieces) * 100) : 0,
      totalBoxesReceived,
      totalPiecesReceived,
      totalDozensReceived: (totalPiecesReceived / 12).toFixed(1),
      totalBoxesDispatched,
      totalOrderValue: orderValueTotal,
      totalReceivedAmount: clientPaymentsTotal,
      outstandingBalance
    },
    productsOrdered: Object.values(productsOrderedMap),
    materialsSupplied: Object.values(materialsSuppliedMap),
    orders,
    materialReceipts,
    dispatches,
    payments,
    timeline: timeline.slice(0, 30)
  });
});

exports.remove = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError('Company not found', 404);
  const before = company.toObject();
  await Company.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'Company', entityId: req.params.id, before });
  res.json({ message: 'Company deleted successfully' });
});
