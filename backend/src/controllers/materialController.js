const Material = require('../models/Material');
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
  if (q) filter.$or = [{ name: q }, { code: q }];
  if (req.query.category) filter.category = req.query.category;
  if (req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Material.find(filter).sort(sortBy(req.query, { name: 1 })).skip(skip).limit(limit),
    Material.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.create = asyncHandler(async (req, res) => {
  if (!req.body.name || !req.body.category || !req.body.unit) {
    throw new AppError('Name, category and unit are required');
  }
  const initialStock = req.body.onHand !== undefined && req.body.onHand !== '' ? toNumber(req.body.onHand) : 0;
  const material = await Material.create({
    ...req.body,
    code: req.body.code || (await nextCodedId('material', 'MAT')),
    onHand: initialStock,
    allocated: 0
  });

  await writeAudit(req, { action: 'create', entity: 'Material', entityId: material._id, after: material.toObject() });
  res.status(201).json(material);
});

exports.update = asyncHandler(async (req, res) => {
  const material = await Material.findById(req.params.id);
  if (!material) throw new AppError('Material not found', 404);
  const before = material.toObject();

  ['name', 'category', 'unit', 'minStock', 'notes', 'status'].forEach((key) => {
    if (req.body[key] !== undefined) material[key] = req.body[key];
  });

  if (req.body.onHand !== undefined && req.body.onHand !== '') {
    material.onHand = toNumber(req.body.onHand);
  }

  await material.save();
  await writeAudit(req, { action: 'update', entity: 'Material', entityId: material._id, before, after: material.toObject() });
  res.json(material);
});

exports.remove = asyncHandler(async (req, res) => {
  const material = await Material.findById(req.params.id);
  if (!material) throw new AppError('Material not found', 404);
  const before = material.toObject();
  await Material.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'Material', entityId: req.params.id, before });
  res.json({ message: 'Material deleted successfully' });
});
