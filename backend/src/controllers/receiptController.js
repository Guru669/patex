const MaterialReceipt = require('../models/MaterialReceipt');
const Order = require('../models/Order');
const Material = require('../models/Material');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { nextCodedId } = require('../utils/ids');
const { pagination, sortBy, dateRange } = require('../utils/query');
const { writeAudit } = require('../services/audit');
const { applyStockChange } = require('../services/inventory');
const { refreshOrderProgress } = require('../services/orderProgress');
const { fileMeta } = require('../middleware/upload');
const { toNumber } = require('../utils/quantities');
const {
  streamPdf,
  drawEnterpriseHeader,
  drawPartyDetails,
  drawTable,
  drawReceivingSummary,
  drawDualSignatures
} = require('../services/pdf');

async function parseItems(items) {
  if (!Array.isArray(items) || !items.length) throw new AppError('At least one receipt item is required');
  const parsed = [];
  for (const item of items) {
    const material = await Material.findById(item.material);
    if (!material) throw new AppError('Material not found on receipt line');
    parsed.push({
      ...item,
      material: material._id,
      unit: item.unit || material.unit,
      quantityUnknown: Boolean(item.quantityUnknown),
      quantity: item.quantityUnknown ? null : toNumber(item.quantity, null),
      totalPieces: item.totalPieces === '' || item.totalPieces == null ? null : toNumber(item.totalPieces)
    });
  }
  return parsed;
}

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = { ...dateRange(req.query, 'receiptDate') };
  if (req.query.company) filter.company = req.query.company;
  if (req.query.order) filter.order = req.query.order;
  if (req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    MaterialReceipt.find(filter)
      .populate('company', 'name companyCode')
      .populate('order', 'orderNumber')
      .populate('items.material', 'name code category unit')
      .sort(sortBy(req.query))
      .skip(skip)
      .limit(limit),
    MaterialReceipt.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.create = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.body.order);
  if (!order) throw new AppError('Order not found', 404);
  if (order.status === 'Draft') throw new AppError('Confirm the order before recording material receipts');
  if (order.status === 'Cancelled') throw new AppError('Cannot receive materials against a cancelled order');
  const receipt = await MaterialReceipt.create({
    receiptNumber: await nextCodedId('receipt', 'RCV'),
    company: order.company,
    order: order._id,
    receiptDate: req.body.receiptDate || new Date(),
    source: req.body.source,
    challanNumber: req.body.challanNumber,
    items: await parseItems(req.body.items),
    notes: req.body.notes,
    attachments: fileMeta(req.files),
    status: 'draft'
  });
  await writeAudit(req, { action: 'create', entity: 'MaterialReceipt', entityId: receipt._id, after: receipt.toObject() });
  res.status(201).json(receipt);
});

exports.get = asyncHandler(async (req, res) => {
  const receipt = await MaterialReceipt.findById(req.params.id)
    .populate('company')
    .populate('order')
    .populate('items.material');
  if (!receipt) throw new AppError('Receipt not found', 404);
  res.json(receipt);
});

exports.update = asyncHandler(async (req, res) => {
  const receipt = await MaterialReceipt.findById(req.params.id);
  if (!receipt) throw new AppError('Receipt not found', 404);
  if (receipt.status === 'confirmed') throw new AppError('Confirmed receipts cannot be edited. Record a correction instead.');
  if (req.body.items) receipt.items = await parseItems(req.body.items);
  ['receiptDate', 'source', 'challanNumber', 'notes'].forEach((key) => {
    if (req.body[key] !== undefined) receipt[key] = req.body[key];
  });
  await receipt.save();
  res.json(receipt);
});

exports.confirm = asyncHandler(async (req, res) => {
  const receipt = await MaterialReceipt.findById(req.params.id);
  if (!receipt) throw new AppError('Receipt not found', 404);
  if (receipt.status === 'confirmed') throw new AppError('Receipt is already confirmed');
  for (const item of receipt.items) {
    if (item.quantityUnknown) continue;
    const qty = toNumber(item.quantity ?? item.totalPieces);
    if (qty <= 0) throw new AppError('Confirm quantities before confirming the receipt, or mark them as unknown');
    await applyStockChange({
      materialId: item.material,
      type: 'receipt',
      quantity: qty,
      unit: item.unit,
      company: receipt.company,
      order: receipt.order,
      notes: `Receipt ${receipt.receiptNumber}`,
      reference: receipt.receiptNumber,
      allocateDelta: qty,
      idempotencyKey: `receipt:${receipt._id}:${item._id}`
    });
  }
  receipt.status = 'confirmed';
  receipt.confirmedAt = new Date();
  await receipt.save();
  await refreshOrderProgress(receipt.order);
  await writeAudit(req, { action: 'confirm', entity: 'MaterialReceipt', entityId: receipt._id });
  res.json(receipt);
});

exports.print = asyncHandler(async (req, res) => {
  const receipt = await MaterialReceipt.findById(req.params.id)
    .populate('company')
    .populate('order')
    .populate('items.material');
  if (!receipt) throw new AppError('Receipt not found', 404);

  streamPdf(res, `${receipt.receiptNumber}.pdf`, (doc) => {
    drawEnterpriseHeader(doc, {
      title: 'Goods Receipt Note (Inward GRN)',
      docNumber: receipt.receiptNumber,
      date: receipt.receiptDate
    });

    drawPartyDetails(doc, {
      partyName: receipt.company?.name,
      address: [receipt.company?.area, receipt.company?.city].filter(Boolean).join(', '),
      phone: receipt.company?.phone,
      extraLeft: [
        `Target Order: ${receipt.order?.orderNumber || '-'}`,
        `Cutting Mill / Source: ${receipt.source || 'Client Cutting Unit'}`
      ],
      extraRight: [
        { label: 'GRN Number', value: receipt.receiptNumber, highlight: true },
        { label: 'Client Challan', value: receipt.challanNumber || '-' },
        { label: 'Stock Status', value: (receipt.status || 'draft').toUpperCase() }
      ]
    });

    const columns = [
      { key: 'idx', title: '#', width: 25, align: 'center' },
      { key: 'material', title: 'Raw Material Type', width: 150 },
      { key: 'colour', title: 'Color / Shade', width: 90 },
      { key: 'bundles', title: 'Bundles', width: 60, align: 'right' },
      { key: 'ppb', title: 'Pcs / Bundle', width: 70, align: 'right' },
      { key: 'pieces', title: 'Total Pcs', width: 70, align: 'right' },
      { key: 'dozens', title: 'Dozens', width: 60, align: 'right' }
    ];

    let totalBundles = 0;
    let totalPieces = 0;

    const rows = (receipt.items || []).map((it, idx) => {
      const b = Number(it.bundles) || 0;
      const ppb = Number(it.piecesPerBundle) || 0;
      const pcs = ppb > 0 ? b * ppb : Number(it.totalPieces) || Number(it.quantity) || 0;
      const doz = Number((pcs / 12).toFixed(1));

      totalBundles += b;
      totalPieces += pcs;

      return {
        idx: idx + 1,
        material: it.material?.name || 'Raw Material',
        colour: it.colour || '-',
        bundles: b ? String(b) : '-',
        ppb: ppb ? String(ppb) : '-',
        pieces: pcs.toLocaleString('en-IN'),
        dozens: doz.toFixed(1)
      };
    });

    const totalDoz = Number((totalPieces / 12).toFixed(1));

    drawTable(doc, {
      columns,
      rows,
      totals: {
        idx: '',
        material: 'TOTAL RECEIVED VOLUME',
        colour: '',
        bundles: totalBundles ? `${totalBundles} b` : '',
        ppb: '',
        pieces: `${totalPieces.toLocaleString('en-IN')} pcs`,
        dozens: `${totalDoz.toFixed(1)} dz`
      }
    });

    drawReceivingSummary(doc, [
      { label: 'Bundles Received', value: totalBundles ? `${totalBundles} Bundles` : '—' },
      { label: 'Total Inward Pieces', value: `${totalPieces.toLocaleString('en-IN')} Pcs` },
      { label: 'Total Inward Dozens', value: `${totalDoz.toFixed(1)} Dozen` }
    ]);

    if (receipt.notes) {
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#475569').text('INSPECTION & VERIFICATION NOTES:');
      doc.fontSize(8.5).font('Helvetica').fillColor('#1e293b').text(receipt.notes, { width: 525 });
      doc.moveDown(1);
    }

    drawDualSignatures(doc, 'Mill Delivery / Driver Sign', 'For SRI PALANI ANDAVAR TEX');
  });
});

exports.remove = asyncHandler(async (req, res) => {
  const MaterialReceipt = require('../models/MaterialReceipt');
  const receipt = await MaterialReceipt.findById(req.params.id);
  if (!receipt) throw new AppError('Receipt not found', 404);
  const before = receipt.toObject();
  await MaterialReceipt.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'MaterialReceipt', entityId: req.params.id, before });
  res.json({ message: 'Receipt deleted successfully' });
});
