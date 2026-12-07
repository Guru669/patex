const mongoose = require('mongoose');

const packingBatchSchema = new mongoose.Schema(
  {
    packingNumber: { type: String, required: true, unique: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', index: true },
    packingReference: { type: String, default: '' },
    packingDate: { type: Date, required: true, index: true },
    eligibleStitchedPieces: { type: Number, required: true },
    packingMode: { type: String, enum: ['dozens', 'bulk', 'pieces'], default: 'pieces' },
    piecesPacked: { type: Number, required: true, min: 0 },
    dozensPacked: { type: Number, default: 0 },
    bulkQuantity: { type: Number, default: 0 },
    packetCount: { type: Number, default: 0 },
    piecesPerPacket: { type: Number, default: 10 },
    cartonCount: { type: Number, default: 0 },
    piecesPerPackage: { type: Number, required: true },
    packingRate: { type: Number, default: 0, min: 0 },
    packingUnits: { type: Number, default: 0, min: 0 },
    payableAmount: { type: Number, default: 0, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: { type: String, enum: ['unpaid', 'partial', 'paid'], default: 'unpaid', index: true },
    rejectedPieces: { type: Number, default: 0 },
    remainingUnpacked: { type: Number, default: 0 },
    packingMaterials: [
      {
        material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material' },
        quantity: Number,
        unit: String
      }
    ],
    notes: { type: String, default: '' },
    packageReferences: { type: String, default: '' },
    isCorrection: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('PackingBatch', packingBatchSchema);
