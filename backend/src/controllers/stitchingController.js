const StitchingBatch = require('../models/StitchingBatch');
const StitchingCharge = require('../models/StitchingCharge');
const Order = require('../models/Order');
const Worker = require('../models/Worker');
const Material = require('../models/Material');
const Settings = require('../models/Settings');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { nextCodedId } = require('../utils/ids');
const { pagination, sortBy, dateRange } = require('../utils/query');
const { writeAudit } = require('../services/audit');
const { applyStockChange } = require('../services/inventory');
const { refreshOrderProgress } = require('../services/orderProgress');
const { calculateStitchingCharge, piecesToDozens, toNumber, roundMoney } = require('../utils/quantities');

async function upsertCharge(batch) {
  const calc = calculateStitchingCharge({
    completedPieces: batch.completedPieces,
    ratePerDozen: batch.ratePerDozen,
    rule: batch.incompleteDozenRule
  });
  batch.chargeAmount = calc.stitchingCharge;
  batch.calculationSnapshot = calc;
  await batch.save();
  let charge = await StitchingCharge.findOne({ batch: batch._id });
  if (!charge) {
    charge = await StitchingCharge.create({
      chargeNumber: await nextCodedId('charge', 'CHG'),
      batch: batch._id,
      worker: batch.worker,
      company: batch.company,
      order: batch.order,
      completedPieces: batch.completedPieces,
      eligibleDozens: calc.eligibleDozens,
      ratePerDozen: batch.ratePerDozen,
      incompleteDozenRule: batch.incompleteDozenRule,
      chargeAmount: calc.stitchingCharge,
      paidAmount: 0,
      outstandingAmount: calc.stitchingCharge,
      status: calc.stitchingCharge === 0 ? 'paid' : 'unpaid'
    });
  } else {
    const paid = toNumber(charge.paidAmount);
    charge.completedPieces = batch.completedPieces;
    charge.eligibleDozens = calc.eligibleDozens;
    charge.chargeAmount = calc.stitchingCharge;
    charge.outstandingAmount = roundMoney(calc.stitchingCharge - paid);
    charge.status = charge.outstandingAmount <= 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
    await charge.save();
  }
  return charge;
}

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = { ...dateRange(req.query, 'issueDate') };
  ['company', 'order', 'worker', 'status'].forEach((f) => {
    if (req.query[f]) filter[f] = req.query[f];
  });
  const [items, total] = await Promise.all([
    StitchingBatch.find(filter)
      .populate('company', 'name companyCode')
      .populate('order', 'orderNumber')
      .populate('worker', 'name workerId')
      .sort(sortBy(req.query))
      .skip(skip)
      .limit(limit),
    StitchingBatch.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.create = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.body.order);
  const worker = await Worker.findById(req.body.worker);
  if (!order) throw new AppError('Order not found', 404);
  if (!worker) throw new AppError('Worker not found', 404);
  if (worker.status !== 'active') throw new AppError('Cannot issue work to an inactive worker');
  if (['Draft', 'Cancelled'].includes(order.status)) {
    throw new AppError('Order must be confirmed before issuing stitching work');
  }
  const settings = await Settings.getSettings();
  const issuedPieces = toNumber(req.body.issuedPieces);
  if (issuedPieces <= 0) throw new AppError('Issued pieces must be greater than zero');
  const rate = req.body.ratePerDozen != null ? toNumber(req.body.ratePerDozen) : toNumber(worker.defaultRatePerDozen);
  const rule = req.body.incompleteDozenRule || settings.incompleteDozenRule;
  const batch = await StitchingBatch.create({
    batchNumber: await nextCodedId('stitching', 'STB'),
    company: order.company,
    order: order._id,
    worker: worker._id,
    issueDate: req.body.issueDate || new Date(),
    expectedReturnDate: req.body.expectedReturnDate,
    issuedPieces,
    issuedDozens: piecesToDozens(issuedPieces),
    materials: req.body.materials || [],
    pendingPieces: issuedPieces,
    ratePerDozen: rate,
    incompleteDozenRule: rule,
    notes: req.body.notes
  });

  for (const line of batch.materials) {
    const stock = await Material.findById(line.material);
    const allocateDelta = -Math.min(toNumber(line.quantity), toNumber(stock?.allocated));
    await applyStockChange({
      materialId: line.material,
      type: 'issue',
      quantity: line.quantity,
      unit: line.unit,
      company: batch.company,
      order: batch.order,
      stitchingBatch: batch._id,
      notes: `Issued on batch ${batch.batchNumber}`,
      allocateDelta
    });
  }

  await refreshOrderProgress(order._id);
  await writeAudit(req, { action: 'create', entity: 'StitchingBatch', entityId: batch._id, after: batch.toObject() });
  res.status(201).json(batch);
});

exports.returnWork = asyncHandler(async (req, res) => {
  const batch = await StitchingBatch.findById(req.params.id);
  if (!batch) throw new AppError('Batch not found', 404);
  if (batch.status === 'cancelled') throw new AppError('Cancelled batch cannot be updated');
  const completed = toNumber(req.body.completedPieces);
  const rejected = toNumber(req.body.rejectedPieces);
  if (completed < 0 || rejected < 0) throw new AppError('Return quantities cannot be negative');
  if (completed + rejected > batch.issuedPieces) {
    throw new AppError('Returned pieces cannot exceed issued pieces');
  }
  batch.completedPieces = completed;
  batch.rejectedPieces = rejected;
  batch.pendingPieces = batch.issuedPieces - completed - rejected;
  batch.status = batch.pendingPieces === 0 ? 'completed' : 'partial_return';

  if (Array.isArray(req.body.materialReturns)) {
    for (const ret of req.body.materialReturns) {
      const line = batch.materials.id(ret.id) || batch.materials.find((m) => String(m.material) === String(ret.material));
      if (!line) continue;
      const returnedQty = toNumber(ret.returnedQuantity);
      const consumedQty = toNumber(ret.consumedQuantity);
      const damagedQty = toNumber(ret.damagedQuantity);
      if (returnedQty + consumedQty + damagedQty > line.quantity) {
        throw new AppError('Material return/consumption cannot exceed issued quantity');
      }
      const returnDelta = returnedQty - toNumber(line.returnedQuantity);
      const consumeDelta = consumedQty - toNumber(line.consumedQuantity);
      const damageDelta = damagedQty - toNumber(line.damagedQuantity);
      line.returnedQuantity = returnedQty;
      line.consumedQuantity = consumedQty;
      line.damagedQuantity = damagedQty;
      if (returnDelta > 0) {
        await applyStockChange({
          materialId: line.material,
          type: 'return',
          quantity: returnDelta,
          unit: line.unit,
          company: batch.company,
          order: batch.order,
          stitchingBatch: batch._id,
          notes: `Unused return from ${batch.batchNumber}`,
          allocateDelta: returnDelta
        });
      }
      if (consumeDelta > 0) {
        await applyStockChange({
          materialId: line.material,
          type: 'consumption',
          quantity: consumeDelta,
          unit: line.unit,
          company: batch.company,
          order: batch.order,
          stitchingBatch: batch._id,
          notes: `Consumed on ${batch.batchNumber}`,
          affectsOnHand: false
        });
      }
      if (damageDelta > 0) {
        await applyStockChange({
          materialId: line.material,
          type: 'damage',
          quantity: damageDelta,
          unit: line.unit,
          company: batch.company,
          order: batch.order,
          stitchingBatch: batch._id,
          notes: `Damaged on ${batch.batchNumber}`,
          affectsOnHand: false
        });
      }
    }
  }

  await upsertCharge(batch);
  await refreshOrderProgress(batch.order);
  await writeAudit(req, { action: 'return', entity: 'StitchingBatch', entityId: batch._id, after: batch.toObject() });
  res.json(batch);
});

exports.charges = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = {};
  ['worker', 'company', 'order', 'status'].forEach((f) => {
    if (req.query[f]) filter[f] = req.query[f];
  });
  const [items, total] = await Promise.all([
    StitchingCharge.find(filter)
      .populate('worker', 'name workerId')
      .populate('company', 'name companyCode')
      .populate('order', 'orderNumber')
      .populate('batch', 'batchNumber calculationSnapshot')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    StitchingCharge.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.remove = asyncHandler(async (req, res) => {
  const StitchingBatch = require('../models/StitchingBatch');
  const batch = await StitchingBatch.findById(req.params.id);
  if (!batch) throw new AppError('Stitching batch not found', 404);
  const before = batch.toObject();
  await StitchingBatch.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'StitchingBatch', entityId: req.params.id, before });
  res.json({ message: 'Stitching batch deleted successfully' });
});
