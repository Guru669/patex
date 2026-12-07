const InventoryTransaction = require('../models/InventoryTransaction');
const Material = require('../models/Material');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { pagination, sortBy, dateRange } = require('../utils/query');
const { applyStockChange } = require('../services/inventory');
const { writeAudit } = require('../services/audit');
const { toNumber } = require('../utils/quantities');

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = { ...dateRange(req.query, 'createdAt') };
  ['material', 'company', 'order', 'type'].forEach((field) => {
    if (req.query[field]) filter[field] = req.query[field];
  });
  const [items, total] = await Promise.all([
    InventoryTransaction.find(filter)
      .populate('material', 'name code category unit')
      .populate('company', 'name companyCode')
      .populate('order', 'orderNumber')
      .sort(sortBy(req.query))
      .skip(skip)
      .limit(limit),
    InventoryTransaction.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.balances = asyncHandler(async (_req, res) => {
  const items = await Material.find({ status: 'active' }).sort({ name: 1 });
  res.json({
    items: items.map((m) => ({
      ...m.toObject(),
      available: toNumber(m.onHand) - toNumber(m.allocated),
      lowStock: toNumber(m.onHand) <= toNumber(m.minStock)
    }))
  });
});

exports.adjust = asyncHandler(async (req, res) => {
  const { material, quantity, type, notes, company, order, unit, isExactCount, adjustmentMode } = req.body;
  if (!material || quantity == null || !type) throw new AppError('Material, type and quantity are required');
  const allowed = ['return', 'consumption', 'damage', 'wastage', 'adjustment'];
  if (!allowed.includes(type)) throw new AppError('Invalid inventory transaction type');

  const exact = isExactCount === true || isExactCount === 'true' || adjustmentMode === 'set';

  const txn = await applyStockChange({
    materialId: material,
    type,
    quantity: toNumber(quantity),
    isExactCount: exact,
    unit,
    company,
    order,
    notes,
    reference: req.body.reference
  });
  const afterData = txn && typeof txn.toObject === 'function' ? txn.toObject() : txn;
  await writeAudit(req, { action: type, entity: 'InventoryTransaction', entityId: txn?._id, after: afterData });
  res.status(201).json(txn);
});

exports.remove = asyncHandler(async (req, res) => {
  const txn = await InventoryTransaction.findById(req.params.id);
  if (!txn) throw new AppError('Transaction not found', 404);
  const before = txn.toObject();
  await InventoryTransaction.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'InventoryTransaction', entityId: req.params.id, before });
  res.json({ message: 'Transaction deleted successfully' });
});
