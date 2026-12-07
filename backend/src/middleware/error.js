function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: 'Validation failed', details });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate record', details: err.keyValue });
  }
  if (status >= 500) {
    console.error(err);
  }
  res.status(status).json({
    message: status === 500 ? 'Internal server error' : err.message,
    details: err.details
  });
}

module.exports = { errorHandler };
