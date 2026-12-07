const Counter = require('../models/Counter');

async function nextSequence(name) {
  const doc = await Counter.findOneAndUpdate(
    { name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return doc.seq;
}

async function nextCodedId(name, prefix, pad = 4) {
  const seq = await nextSequence(name);
  return `${prefix}-${String(seq).padStart(pad, '0')}`;
}

module.exports = { nextSequence, nextCodedId };
