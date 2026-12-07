const jwt = require('jsonwebtoken');
const Owner = require('../models/Owner');
const Settings = require('../models/Settings');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { writeAudit } = require('../services/audit');

function signToken(owner) {
  return jwt.sign({ sub: owner._id, email: owner.email, role: 'owner' }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

exports.status = asyncHandler(async (_req, res) => {
  const count = await Owner.countDocuments();
  res.json({ needsSetup: count === 0 });
});

exports.setup = asyncHandler(async (req, res) => {
  const existing = await Owner.countDocuments();
  if (existing > 0) throw new AppError('Owner already configured', 409);
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw new AppError('Name, email and password are required');
  if (String(password).length < 8) throw new AppError('Password must be at least 8 characters');
  const passwordHash = await Owner.hashPassword(password);
  const owner = await Owner.create({ name, email, passwordHash });
  await Settings.getSettings();
  await writeAudit(req, { action: 'setup', entity: 'Owner', entityId: owner._id, after: { email } });
  res.status(201).json({
    token: signToken(owner),
    owner: { id: owner._id, name: owner.name, email: owner.email }
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email / User ID and password are required');
  const term = String(email).trim().toLowerCase();
  
  // Find by exact email or name (case-insensitive)
  let owner = await Owner.findOne({
    $or: [
      { email: term },
      { name: new RegExp(`^${term}$`, 'i') }
    ]
  }).select('+passwordHash');

  // Fallback: If only 1 owner configured and user entered "admin", "owner", "guru" or similar
  if (!owner) {
    const count = await Owner.countDocuments();
    if (count === 1 && ['admin', 'owner', 'guru', 'root', 'user'].includes(term)) {
      owner = await Owner.findOne().select('+passwordHash');
    }
  }

  if (!owner || !(await owner.comparePassword(password))) {
    throw new AppError('Invalid email / user ID or password', 401);
  }
  res.json({
    token: signToken(owner),
    owner: { id: owner._id, name: owner.name, email: owner.email }
  });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ owner: req.owner, role: 'owner' });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw new AppError('Current and new passwords are required');
  if (String(newPassword).length < 8) throw new AppError('Password must be at least 8 characters');
  const owner = await Owner.findById(req.owner.id).select('+passwordHash');
  if (!(await owner.comparePassword(currentPassword))) throw new AppError('Current password is incorrect', 401);
  owner.passwordHash = await Owner.hashPassword(newPassword);
  await owner.save();
  await writeAudit(req, { action: 'password_change', entity: 'Owner', entityId: owner._id });
  res.json({ message: 'Password updated' });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { email, newPassword } = req.body;
  if (!email || !newPassword) throw new AppError('Email / User ID and new password are required');
  if (String(newPassword).length < 8) throw new AppError('Password must be at least 8 characters');
  const term = String(email).trim().toLowerCase();
  let owner = await Owner.findOne({
    $or: [
      { email: term },
      { name: new RegExp(`^${term}$`, 'i') }
    ]
  });
  if (!owner) {
    const count = await Owner.countDocuments();
    if (count === 1 && ['admin', 'owner', 'guru', 'root', 'user'].includes(term)) {
      owner = await Owner.findOne();
    }
  }
  if (!owner) throw new AppError('Account not found with this email or user ID', 404);
  owner.passwordHash = await Owner.hashPassword(newPassword);
  await owner.save();
  await writeAudit(req, { action: 'password_reset', entity: 'Owner', entityId: owner._id });
  res.json({ message: 'Password reset successfully. You can now sign in.' });
});
