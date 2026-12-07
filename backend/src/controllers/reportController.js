const ExcelJS = require('exceljs');
const Company = require('../models/Company');
const Order = require('../models/Order');
const MaterialReceipt = require('../models/MaterialReceipt');
const InventoryTransaction = require('../models/InventoryTransaction');
const Material = require('../models/Material');
const StitchingBatch = require('../models/StitchingBatch');
const StitchingCharge = require('../models/StitchingCharge');
const PackingBatch = require('../models/PackingBatch');
const Dispatch = require('../models/Dispatch');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');
const { dateRange } = require('../utils/query');
const { toNumber, roundMoney, piecesToDozens } = require('../utils/quantities');
const { streamPdf, header } = require('../services/pdf');

function matchFilters(query) {
  const filter = {};
  if (query.company) filter.company = query.company;
  if (query.order) filter.order = query.order;
  if (query.worker) filter.worker = query.worker;
  return filter;
}

function locationMatch(company, query) {
  if (!company) return false;
  return ['country', 'state', 'district', 'city', 'area'].every(
    (field) => !query[field] || String(company[field] || '').toLowerCase().includes(String(query[field]).toLowerCase())
  );
}

async function buildReport(query) {
  const range = dateRange(query, 'createdAt');
  const base = matchFilters(query);
  const companies = await Company.find();
  const companyMap = Object.fromEntries(companies.map((c) => [String(c._id), c]));
  const locOk = (doc) => locationMatch(companyMap[String(doc.company?._id || doc.company)], query);

  const orders = (await Order.find({ ...base, ...dateRange(query, 'orderDate') }).populate('company')).filter(locOk);
  const receipts = (
    await MaterialReceipt.find({ ...base, ...dateRange(query, 'receiptDate') })
      .populate('company order items.material')
  ).filter(locOk);
  const inventory = await InventoryTransaction.find({ ...base, ...range }).populate('material company order');
  const materials = await Material.find();
  const batches = (
    await StitchingBatch.find({ ...base, ...dateRange(query, 'issueDate') }).populate('worker company order')
  ).filter(locOk);
  const charges = (await StitchingCharge.find(base).populate('worker company order batch')).filter(locOk);
  const packs = (
    await PackingBatch.find({ ...base, ...dateRange(query, 'packingDate') }).populate('company order worker')
  ).filter(locOk);
  const dispatches = (
    await Dispatch.find({ ...base, ...dateRange(query, 'dispatchDate') }).populate('company order')
  ).filter(locOk);
  const payments = await Payment.find({ ...base, ...dateRange(query, 'date') }).populate('worker', 'name');

  const expenses = payments.filter((p) => p.type === 'expense').reduce((s, p) => s + toNumber(p.amount), 0);
  const stitchingPaid = payments.filter((p) => ['stitching', 'worker_advance'].includes(p.type)).reduce((s, p) => s + toNumber(p.amount), 0);
  const packingPaid = payments.filter((p) => p.type === 'packing').reduce((s, p) => s + toNumber(p.amount), 0);
  const clientReceipts = payments.filter((p) => p.type === 'client_receipt').reduce((s, p) => s + toNumber(p.amount), 0);
  const recordedCosts = expenses + stitchingPaid + packingPaid;
  const estimatedProfit =
    clientReceipts > 0 && recordedCosts >= 0 ? roundMoney(clientReceipts - recordedCosts) : null;

  const now = new Date();
  const pendingOverdue = orders.filter((o) => {
    if (['Completed', 'Cancelled'].includes(o.status)) return false;
    return o.expectedDeliveryDate && new Date(o.expectedDeliveryDate) < now;
  });

  // Material usage summary
  const materialUsageMap = {};
  materials.forEach((m) => {
    materialUsageMap[String(m._id)] = {
      id: m._id,
      code: m.code,
      name: m.name,
      category: m.category,
      unit: m.unit,
      onHand: toNumber(m.onHand),
      minStock: toNumber(m.minStock),
      received: 0,
      consumed: 0,
      wastage: 0
    };
  });
  inventory.forEach((tx) => {
    const mId = String(tx.material?._id || tx.material);
    if (!materialUsageMap[mId]) return;
    if (tx.type === 'receipt') materialUsageMap[mId].received += Math.abs(toNumber(tx.quantity));
    if (tx.type === 'consumption' || tx.type === 'issue') materialUsageMap[mId].consumed += Math.abs(toNumber(tx.quantity));
    if (tx.type === 'damage' || tx.type === 'wastage') materialUsageMap[mId].wastage += Math.abs(toNumber(tx.quantity));
  });

  const pendingWork = {
    stitchingBatches: batches
      .filter((b) => toNumber(b.pendingPieces) > 0 && b.status !== 'cancelled')
      .map((b) => ({
        id: b._id,
        batchNumber: b.batchNumber,
        worker: b.worker?.name || 'Unassigned',
        orderNumber: b.order?.orderNumber || '-',
        issuedPieces: toNumber(b.issuedPieces),
        completedPieces: toNumber(b.completedPieces),
        pendingPieces: toNumber(b.pendingPieces),
        issueDate: b.issueDate
      })),
    unpackedOrders: orders
      .filter((o) => !['Completed', 'Cancelled'].includes(o.status) && toNumber(o.quantities?.stitchedPieces) > toNumber(o.quantities?.packedPieces))
      .map((o) => ({
        id: o._id,
        orderNumber: o.orderNumber,
        company: o.company?.name || '-',
        stitchedPieces: toNumber(o.quantities?.stitchedPieces),
        packedPieces: toNumber(o.quantities?.packedPieces),
        pendingPackingPieces: Math.max(0, toNumber(o.quantities?.stitchedPieces) - toNumber(o.quantities?.packedPieces))
      }))
  };

  return {
    generatedAt: new Date(),
    filters: query,
    companies: companies.filter((c) => locationMatch(c, query)),
    orders,
    receipts,
    inventory,
    materials,
    batches,
    charges,
    packs,
    dispatches,
    payments,
    pendingOverdue,
    materialUsage: Object.values(materialUsageMap),
    pendingWork,
    wastageSummary: {
      stitchingRejectedPieces: batches.reduce((s, b) => s + toNumber(b.rejectedPieces), 0),
      packingRejectedPieces: packs.reduce((s, p) => s + toNumber(p.rejectedPieces), 0),
      materialWastageUnits: Object.values(materialUsageMap).reduce((s, m) => s + m.wastage, 0)
    },
    financials: {
      expenses,
      stitchingPaid,
      packingPaid,
      packingPayable: roundMoney(packs.reduce((s, p) => s + toNumber(p.payableAmount), 0)),
      clientReceipts,
      recordedCosts,
      estimatedProfit,
      profitNote:
        estimatedProfit == null
          ? 'Estimated profit is shown only when client receipts and recorded costs both exist.'
          : 'Estimated profit = recorded client receipts − recorded stitching, packing payments, advances and expenses.'
    }
  };
}

exports.summary = asyncHandler(async (req, res) => {
  const data = await buildReport(req.query);
  res.json({
    ...data,
    metrics: {
      companies: data.companies.length,
      orders: data.orders.length,
      orderedPieces: data.orders.reduce((s, o) => s + toNumber(o.quantities?.orderedPieces), 0),
      stitchedPieces: data.batches.reduce((s, b) => s + toNumber(b.completedPieces), 0),
      packedPieces: data.packs.reduce((s, p) => s + toNumber(p.piecesPacked), 0),
      dispatchedPieces: data.dispatches.reduce((s, d) => s + toNumber(d.pieces), 0),
      rejectedPieces: data.batches.reduce((s, b) => s + toNumber(b.rejectedPieces), 0)
    }
  });
});

exports.csv = asyncHandler(async (req, res) => {
  const data = await buildReport(req.query);
  const workbook = new ExcelJS.Workbook();
  const addSheet = (name, columns, rows) => {
    const sheet = workbook.addWorksheet(name);
    sheet.columns = columns;
    rows.forEach((row) => sheet.addRow(row));
  };
  addSheet(
    'Orders',
    [
      { header: 'Order', key: 'orderNumber', width: 14 },
      { header: 'Company', key: 'company', width: 24 },
      { header: 'Status', key: 'status', width: 18 },
      { header: 'Ordered', key: 'ordered', width: 12 },
      { header: 'Stitched', key: 'stitched', width: 12 },
      { header: 'Packed', key: 'packed', width: 12 },
      { header: 'Dispatched', key: 'dispatched', width: 12 }
    ],
    data.orders.map((o) => ({
      orderNumber: o.orderNumber,
      company: o.company?.name,
      status: o.status,
      ordered: o.quantities?.orderedPieces,
      stitched: o.quantities?.stitchedPieces,
      packed: o.quantities?.packedPieces,
      dispatched: o.quantities?.dispatchedPieces
    }))
  );
  addSheet(
    'Dispatches',
    [
      { header: 'Dispatch', key: 'dispatchNumber', width: 14 },
      { header: 'Company', key: 'company', width: 24 },
      { header: 'Location', key: 'location', width: 24 },
      { header: 'Pieces', key: 'pieces', width: 10 },
      { header: 'Dozens', key: 'dozens', width: 10 },
      { header: 'Date', key: 'date', width: 14 }
    ],
    data.dispatches.map((d) => ({
      dispatchNumber: d.dispatchNumber,
      company: d.company?.name,
      location: [d.company?.city, d.company?.area].filter(Boolean).join(', '),
      pieces: d.pieces,
      dozens: d.dozens,
      date: d.dispatchDate
    }))
  );
  addSheet(
    'Stitching',
    [
      { header: 'Batch', key: 'batchNumber', width: 14 },
      { header: 'Worker', key: 'worker', width: 20 },
      { header: 'Completed', key: 'completed', width: 12 },
      { header: 'Charge', key: 'charge', width: 12 }
    ],
    data.batches.map((b) => ({
      batchNumber: b.batchNumber,
      worker: b.worker?.name,
      completed: b.completedPieces,
      charge: b.chargeAmount
    }))
  );
  addSheet(
    'Inventory',
    [
      { header: 'Txn', key: 'txnNumber', width: 14 },
      { header: 'Type', key: 'type', width: 14 },
      { header: 'Material', key: 'material', width: 20 },
      { header: 'Qty', key: 'quantity', width: 10 }
    ],
    data.inventory.map((t) => ({
      txnNumber: t.txnNumber,
      type: t.type,
      material: t.material?.name,
      quantity: t.quantity
    }))
  );
  addSheet(
    'Payments',
    [
      { header: 'Payment', key: 'paymentNumber', width: 14 },
      { header: 'Type', key: 'type', width: 16 },
      { header: 'Amount', key: 'amount', width: 12 },
      { header: 'Date', key: 'date', width: 14 }
    ],
    data.payments.map((p) => ({
      paymentNumber: p.paymentNumber,
      type: p.type,
      amount: p.amount,
      date: p.date
    }))
  );

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="patex-report.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});

exports.pdf = asyncHandler(async (req, res) => {
  const data = await buildReport(req.query);
  streamPdf(res, 'patex-report.pdf', (doc) => {
    header(doc, 'Operations Report', new Date(data.generatedAt).toLocaleString());
    doc.fontSize(11).fillColor('#111827');
    doc.text(`Companies: ${data.companies.length}`);
    doc.text(`Orders: ${data.orders.length}`);
    doc.text(`Dispatches: ${data.dispatches.length}`);
    doc.text(`Stitching batches: ${data.batches.length}`);
    if (data.financials.estimatedProfit != null) {
      doc.text(`Estimated profit: ${data.financials.estimatedProfit}`);
    } else {
      doc.text(data.financials.profitNote);
    }
    doc.moveDown();
    doc.fontSize(12).text('Recent orders');
    data.orders.slice(0, 20).forEach((o) => {
      doc.fontSize(10).text(`${o.orderNumber} — ${o.company?.name || ''} — ${o.status} — ${o.quantities?.orderedPieces || 0} pcs`);
    });
  });
});

exports.period = asyncHandler(async (req, res) => {
  const data = await buildReport(req.query);
  const buckets = {};
  const period = req.query.period || 'daily';
  const keyFor = (date) => {
    const d = new Date(date);
    if (period === 'monthly') return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (period === 'weekly') {
      const tmp = new Date(d);
      tmp.setHours(0, 0, 0, 0);
      tmp.setDate(tmp.getDate() - tmp.getDay());
      return tmp.toISOString().slice(0, 10);
    }
    return d.toISOString().slice(0, 10);
  };
  data.batches.forEach((b) => {
    const key = keyFor(b.issueDate);
    buckets[key] = buckets[key] || { period: key, stitched: 0, packed: 0, dispatched: 0 };
    buckets[key].stitched += toNumber(b.completedPieces);
  });
  data.packs.forEach((p) => {
    const key = keyFor(p.packingDate);
    buckets[key] = buckets[key] || { period: key, stitched: 0, packed: 0, dispatched: 0 };
    buckets[key].packed += toNumber(p.piecesPacked);
  });
  data.dispatches.forEach((d) => {
    const key = keyFor(d.dispatchDate);
    buckets[key] = buckets[key] || { period: key, stitched: 0, packed: 0, dispatched: 0 };
    buckets[key].dispatched += toNumber(d.pieces);
  });
  res.json({ period, items: Object.values(buckets).sort((a, b) => a.period.localeCompare(b.period)) });
});

module.exports.buildReport = buildReport;
module.exports.piecesToDozens = piecesToDozens;
