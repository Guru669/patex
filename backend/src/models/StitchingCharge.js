const mongoose = require('mongoose');

const stitchingChargeSchema = new mongoose.Schema(
  {
    chargeNumber: { type: String, required: true, unique: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'StitchingBatch', required: true, unique: true },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    completedPieces: { type: Number, required: true },
    eligibleDozens: { type: Number, required: true },
    ratePerDozen: { type: Number, required: true },
    incompleteDozenRule: { type: String, required: true },
    chargeAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    outstandingAmount: { type: Number, required: true },
    status: { type: String, enum: ['unpaid', 'partial', 'paid'], default: 'unpaid', index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('StitchingCharge', stitchingChargeSchema);
