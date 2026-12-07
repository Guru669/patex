const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    paymentNumber: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      enum: ['stitching', 'packing', 'worker_advance', 'client_receipt', 'expense'],
      required: true,
      index: true
    },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true },
    charge: { type: mongoose.Schema.Types.ObjectId, ref: 'StitchingCharge', index: true },
    packingBatch: { type: mongoose.Schema.Types.ObjectId, ref: 'PackingBatch', index: true },
    date: { type: Date, required: true, index: true },
    amount: { type: Number, required: true },
    advanceDeduction: { type: Number, default: 0 },
    netPaid: { type: Number, default: 0 },
    method: { type: String, default: 'cash' },
    reference: { type: String, default: '' },
    category: { type: String, default: '' },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
