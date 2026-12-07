const mongoose = require('mongoose');

const issuedMaterialSchema = new mongoose.Schema(
  {
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    returnedQuantity: { type: Number, default: 0 },
    consumedQuantity: { type: Number, default: 0 },
    damagedQuantity: { type: Number, default: 0 }
  },
  { _id: true }
);

const stitchingBatchSchema = new mongoose.Schema(
  {
    batchNumber: { type: String, required: true, unique: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true, index: true },
    issueDate: { type: Date, required: true, index: true },
    expectedReturnDate: { type: Date },
    issuedPieces: { type: Number, required: true, min: 0 },
    issuedDozens: { type: Number, default: 0 },
    materials: { type: [issuedMaterialSchema], default: [] },
    completedPieces: { type: Number, default: 0 },
    rejectedPieces: { type: Number, default: 0 },
    pendingPieces: { type: Number, default: 0 },
    ratePerDozen: { type: Number, required: true, min: 0 },
    incompleteDozenRule: { type: String, required: true },
    chargeAmount: { type: Number, default: 0 },
    calculationSnapshot: { type: Object, default: {} },
    status: {
      type: String,
      enum: ['issued', 'partial_return', 'completed', 'cancelled'],
      default: 'issued',
      index: true
    },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('StitchingBatch', stitchingBatchSchema);
