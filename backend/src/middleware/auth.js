const jwt = require('jsonwebtoken');
const Owner = require('../models/Owner');
const AppError = require('../utils/AppError');

async function requireOwner(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new AppError('Authentication required', 401);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const owner = await Owner.findById(payload.sub);
    if (!owner) throw new AppError('Owner account not found', 401);
    req.owner = { id: owner._id, email: owner.email, name: owner.name };
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired session', 401));
    }
    next(err);
  }
}

module.exports = { requireOwner };
