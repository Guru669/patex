const Settings = require('../models/Settings');
const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../utils/asyncHandler');
const { writeAudit } = require('../services/audit');
const { pagination } = require('../utils/query');
const { INCOMPLETE_DOZEN_RULES } = require('../utils/quantities');
const AppError = require('../utils/AppError');

exports.get = asyncHandler(async (_req, res) => {
  const settings = await Settings.getSettings();
  res.json(settings);
});

exports.update = asyncHandler(async (req, res) => {
  const settings = await Settings.getSettings();
  const before = settings.toObject();
  if (req.body.incompleteDozenRule && !INCOMPLETE_DOZEN_RULES.includes(req.body.incompleteDozenRule)) {
    throw new AppError('Incomplete-dozen rule must be proportional, whole_dozen_only or round_up');
  }
  Object.assign(settings, req.body, { key: 'default' });
  await settings.save();
  await writeAudit(req, { action: 'update', entity: 'Settings', entityId: settings._id, before, after: settings.toObject() });
  res.json(settings);
});

exports.audit = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = {};
  if (req.query.entity) filter.entity = req.query.entity;
  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});
