const AuditLog = require('../models/AuditLog');

async function writeAudit(req, { action, entity, entityId, before, after }) {
  await AuditLog.create({
    action,
    entity,
    entityId: entityId ? String(entityId) : undefined,
    before,
    after,
    actorEmail: req.owner?.email || '',
    ip: req.ip
  });
}

module.exports = { writeAudit };
