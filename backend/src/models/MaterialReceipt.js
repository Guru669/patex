const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
    bundleId: { type: String, default: '' },
    description: { type: String, default: '' },
    fabricType: { type: String, default: '' },
    colour: { type: String, default: '' },
    size: { type: String, default: '' },
    specification: { type: String, default: '' },
    bundles: { type: Number, default: 0 },
    piecesPerBundle: { type: Number, default: null },
    totalPieces: { type: Number, default: null },
    quantity: { type: Number, default: null },
    wastage: { type: Number, default: 0 },
    unit: { type: String, required: true },
    quantityUnknown: { type: Boolean, default: false },
    shortage: { type: String, default: '' },
    damage: { type: String, default: '' }
  },
  { _id: true }
);

const materialReceiptSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    receiptDate: { type: Date, required: true, index: true },
    source: { type: String, default: '' },
    challanNumber: { type: String, default: '' },
    items: { type: [itemSchema], default: [] },
    notes: { type: String, default: '' },
    attachments: [{ originalName: String, filename: String, path: String, mimetype: String, size: Number }],
    status: { type: String, enum: ['draft', 'confirmed'], default: 'draft', index: true },
    confirmedAt: { type: Date }
  },
  { timestamps: true }
);

module.exports = mongoose.model('MaterialReceipt', materialReceiptSchema);
