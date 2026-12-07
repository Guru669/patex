const Order = require('../models/Order');
const Company = require('../models/Company');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { nextCodedId } = require('../utils/ids');
const { pagination, sortBy, textFilter, dateRange } = require('../utils/query');
const { writeAudit } = require('../services/audit');
const { refreshOrderProgress, summarizeOrder } = require('../services/orderProgress');
const { piecesToDozens, toNumber } = require('../utils/quantities');
const { fileMeta } = require('../middleware/upload');

const ALLOWED_TRANSITIONS = {
  Draft: ['Confirmed', 'Cancelled'],
  Confirmed: ['In Production', 'Cancelled'],
  'In Production': ['Cancelled'],
  'Partially Completed': ['Cancelled'],
  'Ready for Dispatch': ['Cancelled'],
  'Partially Dispatched': ['Cancelled'],
  Completed: [],
  Cancelled: []
};

function normalizeLines(lines = []) {
  if (!Array.isArray(lines) || !lines.length) throw new AppError('At least one order line is required');
  return lines.map((line) => {
    const pieces = toNumber(line.pieces);
    if (pieces < 0) throw new AppError('Line quantity cannot be negative');
    return {
      style: line.style || '',
      size: line.size || '',
      colour: line.colour || '',
      pieces,
      dozens: piecesToDozens(pieces),
      rate: toNumber(line.rate)
    };
  });
}

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = { ...dateRange(req.query, 'orderDate') };
  if (req.query.company) filter.company = req.query.company;
  if (req.query.status) filter.status = req.query.status;
  const q = textFilter(req.query.q);
  if (q) filter.$or = [{ orderNumber: q }, { specialInstructions: q }];
  const [items, total] = await Promise.all([
    Order.find(filter).populate('company', 'name companyCode city area').sort(sortBy(req.query)).skip(skip).limit(limit),
    Order.countDocuments(filter)
  ]);
  res.json({
    items: items.map((o) => ({ ...o.toObject(), summary: summarizeOrder(o) })),
    total,
    page,
    limit
  });
});

exports.create = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.body.company);
  if (!company) throw new AppError('Select an existing client company');
  if (company.status !== 'active') throw new AppError('Cannot create orders for an inactive company');
  const lines = normalizeLines(req.body.lines);
  const order = await Order.create({
    orderNumber: await nextCodedId('order', 'ORD'),
    company: company._id,
    orderDate: req.body.orderDate || new Date(),
    expectedDeliveryDate: req.body.expectedDeliveryDate,
    product: req.body.product || "Men's Trunks",
    lines,
    commercialTerms: req.body.commercialTerms,
    specialInstructions: req.body.specialInstructions,
    attachments: fileMeta(req.files),
    status: req.body.status === 'Confirmed' ? 'Confirmed' : 'Draft',
    quantities: { orderedPieces: lines.reduce((s, l) => s + l.pieces, 0) }
  });
  await writeAudit(req, { action: 'create', entity: 'Order', entityId: order._id, after: order.toObject() });
  res.status(201).json(await order.populate('company', 'name companyCode'));
});

exports.get = asyncHandler(async (req, res) => {
  const order = await refreshOrderProgress(req.params.id);
  await order.populate('company');
  res.json({ ...order.toObject(), summary: summarizeOrder(order) });
});

exports.update = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  if (order.status === 'Cancelled' || order.status === 'Completed') {
    throw new AppError(`Cannot edit a ${order.status.toLowerCase()} order`);
  }
  const before = order.toObject();
  if (req.body.lines) {
    order.lines = normalizeLines(req.body.lines);
    order.quantities.orderedPieces = order.lines.reduce((s, l) => s + l.pieces, 0);
  }
  ['orderDate', 'expectedDeliveryDate', 'product', 'commercialTerms', 'specialInstructions'].forEach((key) => {
    if (req.body[key] !== undefined) order[key] = req.body[key];
  });
  if (req.files?.length) order.attachments.push(...fileMeta(req.files));
  await order.save();
  await writeAudit(req, { action: 'update', entity: 'Order', entityId: order._id, before, after: order.toObject() });
  res.json(await refreshOrderProgress(order._id));
});

exports.transition = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  const next = req.body.status;
  if (!ALLOWED_TRANSITIONS[order.status]?.includes(next)) {
    throw new AppError(`Cannot change status from ${order.status} to ${next}`);
  }
  if (next === 'Cancelled') order.cancelledReason = req.body.reason || '';
  order.status = next;
  await order.save();
  const refreshed = next === 'Cancelled' ? order : await refreshOrderProgress(order._id);
  res.json(refreshed);
});

exports.remove = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  const before = order.toObject();
  await Order.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'Order', entityId: req.params.id, before });
  res.json({ message: 'Order deleted successfully' });
});

exports.share = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('company');
  if (!order) throw new AppError('Order not found', 404);

  const rawPhone = order.company?.phone || '';
  const digitsOnly = rawPhone.replace(/[^0-9]/g, '');
  const phone = digitsOnly.length === 10 ? `91${digitsOnly}` : digitsOnly;
  const totalPieces = order.lines.reduce((s, l) => s + (l.pieces || 0), 0);
  const totalDozens = (totalPieces / 12).toFixed(1);

  const message = [
    `*PATEX GARMENTS - ORDER PRODUCTION SHEET*`,
    `----------------------------------------`,
    `*Order No:* ${order.orderNumber}`,
    `*Client:* ${order.company?.name || 'Valued Client'}`,
    `*Product:* ${order.product || "Men's Trunks"}`,
    `*Status:* ${order.status}`,
    `*Total Volume:* ${totalDozens} Dozens (${totalPieces.toLocaleString()} Pcs)`,
    `*Delivery Date:* ${order.expectedDeliveryDate ? new Date(order.expectedDeliveryDate).toLocaleDateString('en-IN') : 'Standard'}`,
    `----------------------------------------`,
    `PATEX Garments Manufacturing System`
  ].filter(Boolean).join('\n');

  res.json({
    orderNumber: order.orderNumber,
    phone,
    rawPhone,
    message,
    whatsappUrl: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : `https://wa.me/?text=${encodeURIComponent(message)}`,
    smsUrl: `sms:${phone}?body=${encodeURIComponent(message)}`
  });
});
