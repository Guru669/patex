function pagination(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

function sortBy(query, fallback = { createdAt: -1 }) {
  if (!query.sort) return fallback;
  const dir = query.dir === 'asc' ? 1 : -1;
  return { [query.sort]: dir };
}

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function textFilter(value) {
  if (!value) return null;
  return new RegExp(escapeRegex(value).trim(), 'i');
}

function dateRange(query, field = 'createdAt') {
  const filter = {};
  if (query.from) filter.$gte = new Date(query.from);
  if (query.to) {
    const to = new Date(query.to);
    to.setHours(23, 59, 59, 999);
    filter.$lte = to;
  }
  return Object.keys(filter).length ? { [field]: filter } : {};
}

module.exports = { pagination, sortBy, textFilter, dateRange };
