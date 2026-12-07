const PackingBatch = require('../models/PackingBatch');
const Worker = require('../models/Worker');
const Payment = require('../models/Payment');
const Settings = require('../models/Settings');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { nextCodedId } = require('../utils/ids');
const { pagination, sortBy, dateRange } = require('../utils/query');
const { writeAudit } = require('../services/audit');
const { refreshOrderProgress } = require('../services/orderProgress');
const { applyStockChange } = require('../services/inventory');
const { piecesToDozens, dozensToPieces, calculatePackingCharge, toNumber, roundMoney } = require('../utils/quantities');

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = { ...dateRange(req.query, 'packingDate') };
  if (req.query.company) filter.company = req.query.company;
  if (req.query.order) filter.order = req.query.order;
  if (req.query.worker) filter.worker = req.query.worker;
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;

  const [items, total] = await Promise.all([
    PackingBatch.find(filter)
      .populate('company', 'name companyCode')
      .populate('order', 'orderNumber product quantities')
      .populate('worker', 'name workerId workType defaultPackingRate')
      .sort(sortBy(req.query))
      .skip(skip)
      .limit(limit),
    PackingBatch.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.create = asyncHandler(async (req, res) => {
  const order = await refreshOrderProgress(req.body.order);
  if (['Draft', 'Cancelled'].includes(order.status)) {
    throw new AppError('Order is not eligible for packing');
  }
  const settings = await Settings.getSettings();

  let workerDoc = null;
  if (req.body.worker) {
    workerDoc = await Worker.findById(req.body.worker);
    if (!workerDoc) throw new AppError('Packing worker not found', 404);
  }

  const packingMode = req.body.packingMode || (req.body.bulkQuantity ? 'bulk' : 'pieces');
  let piecesPacked = toNumber(req.body.piecesPacked);
  if (piecesPacked <= 0 && toNumber(req.body.dozensPacked) > 0) {
    piecesPacked = Math.round(dozensToPieces(req.body.dozensPacked));
  } else if (piecesPacked <= 0 && toNumber(req.body.bulkQuantity) > 0) {
    piecesPacked = toNumber(req.body.bulkQuantity);
  }

  const rejectedPieces = toNumber(req.body.rejectedPieces);
  if (piecesPacked <= 0) throw new AppError('Packed pieces must be greater than zero');

  const alreadyPacked = toNumber(order.quantities.packedPieces);
  const eligible = toNumber(order.quantities.stitchedPieces) - alreadyPacked;
  if (!req.body.isCorrection && piecesPacked > eligible) {
    throw new AppError(`Cannot pack more than eligible stitched stock (${eligible} pieces) without a correction`);
  }

  const piecesPerPacket = toNumber(req.body.piecesPerPacket, settings.packingPiecesPerUnit || 10);
  const piecesPerPackage = toNumber(req.body.piecesPerPackage, settings.defaultPiecesPerPackage || 12);
  const packetCount =
    req.body.packetCount != null && req.body.packetCount !== ''
      ? toNumber(req.body.packetCount)
      : piecesPerPacket > 0
        ? Math.ceil(piecesPacked / piecesPerPacket)
        : 0;

  const cartonCount =
    req.body.cartonCount != null && req.body.cartonCount !== ''
      ? toNumber(req.body.cartonCount)
      : piecesPerPackage > 0
        ? Math.ceil(piecesPacked / piecesPerPackage)
        : 0;

  const bulkQuantity =
    req.body.bulkQuantity != null && req.body.bulkQuantity !== ''
      ? toNumber(req.body.bulkQuantity)
      : packingMode === 'bulk'
        ? piecesPacked
        : 0;

  const packingRate =
    req.body.packingRate != null && req.body.packingRate !== ''
      ? toNumber(req.body.packingRate)
      : toNumber(workerDoc?.defaultPackingRate, toNumber(settings.defaultPackingRate, 0));

  const calc = calculatePackingCharge({
    piecesPacked,
    packingRate,
    piecesPerUnit: settings.packingPiecesPerUnit || 10
  });

  const remainingUnpacked = Math.max(0, toNumber(order.quantities.stitchedPieces) - alreadyPacked - piecesPacked);

  const packing = await PackingBatch.create({
    packingNumber: await nextCodedId('packing', 'PKG'),
    company: order.company,
    order: order._id,
    worker: workerDoc?._id,
    packingReference: req.body.packingReference || workerDoc?.name || '',
    packingDate: req.body.packingDate || new Date(),
    eligibleStitchedPieces: eligible,
    packingMode,
    piecesPacked,
    dozensPacked: piecesToDozens(piecesPacked),
    bulkQuantity,
    packetCount,
    piecesPerPacket,
    cartonCount,
    piecesPerPackage,
    packingRate,
    packingUnits: calc.packingUnits,
    payableAmount: calc.payableAmount,
    paidAmount: 0,
    paymentStatus: calc.payableAmount === 0 ? 'paid' : 'unpaid',
    rejectedPieces,
    remainingUnpacked,
    packingMaterials: req.body.packingMaterials || [],
    notes: req.body.notes,
    packageReferences: req.body.packageReferences,
    isCorrection: Boolean(req.body.isCorrection)
  });

  for (const line of packing.packingMaterials) {
    if (!line.material || !line.quantity) continue;
    await applyStockChange({
      materialId: line.material,
      type: 'consumption',
      quantity: line.quantity,
      unit: line.unit,
      company: packing.company,
      order: packing.order,
      packingBatch: packing._id,
      notes: `Packing ${packing.packingNumber}`
    });
  }

  await refreshOrderProgress(order._id);
  await writeAudit(req, { action: 'create', entity: 'PackingBatch', entityId: packing._id, after: packing.toObject() });
  const populated = await PackingBatch.findById(packing._id)
    .populate('company', 'name companyCode')
    .populate('order', 'orderNumber product quantities')
    .populate('worker', 'name workerId workType defaultPackingRate');
  res.status(201).json(populated);
});

exports.pay = asyncHandler(async (req, res) => {
  const batch = await PackingBatch.findById(req.params.id);
  if (!batch) throw new AppError('Packing batch not found', 404);

  const outstanding = roundMoney(toNumber(batch.payableAmount) - toNumber(batch.paidAmount));
  if (outstanding <= 0) throw new AppError('Packing batch is already fully paid');

  const amount = req.body.amount != null ? toNumber(req.body.amount) : outstanding;
  if (amount <= 0) throw new AppError('Payment amount must be greater than zero');
  if (amount - outstanding > 0.01) {
    throw new AppError(`Payment (${amount}) cannot exceed outstanding amount (${outstanding})`);
  }

  const nextPaid = roundMoney(toNumber(batch.paidAmount) + amount);
  batch.paidAmount = nextPaid;
  batch.paymentStatus = nextPaid >= toNumber(batch.payableAmount) - 0.01 ? 'paid' : 'partial';
  await batch.save();

  const payment = await Payment.create({
    paymentNumber: await nextCodedId('payment', 'PAY'),
    type: 'packing',
    worker: batch.worker || undefined,
    company: batch.company,
    order: batch.order,
    packingBatch: batch._id,
    date: req.body.date || new Date(),
    amount,
    advanceDeduction: 0,
    netPaid: amount,
    method: req.body.method || 'cash',
    reference: req.body.reference || '',
    notes: req.body.notes || `Packing payout for ${batch.packingNumber}`
  });

  await writeAudit(req, { action: 'pay', entity: 'PackingBatch', entityId: batch._id, after: { batch: batch.toObject(), payment: payment.toObject() } });
  res.json({ batch, payment });
});

exports.remove = asyncHandler(async (req, res) => {
  const batch = await PackingBatch.findById(req.params.id);
  if (!batch) throw new AppError('Packing batch not found', 404);
  const before = batch.toObject();
  await PackingBatch.findByIdAndDelete(req.params.id);
  await refreshOrderProgress(batch.order).catch(() => {});
  await writeAudit(req, { action: 'delete', entity: 'PackingBatch', entityId: req.params.id, before });
  res.json({ message: 'Packing batch deleted successfully' });
});
