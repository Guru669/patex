const mongoose = require('mongoose');

const lineSchema = new mongoose.Schema(
  {
    style: { type: String, default: '' },
    size: { type: String, default: '' },
    colour: { type: String, default: '' },
    pieces: { type: Number, required: true, min: 0 },
    dozens: { type: Number, default: 0 },
    rate: { type: Number, default: 0 }
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    orderDate: { type: Date, required: true, index: true },
    expectedDeliveryDate: { type: Date },
    product: { type: String, default: "Men's Trunks" },
    lines: { type: [lineSchema], default: [] },
    commercialTerms: { type: String, default: '' },
    specialInstructions: { type: String, default: '' },
    attachments: [{ originalName: String, filename: String, path: String, mimetype: String, size: Number }],
    status: {
      type: String,
      enum: [
        'Draft',
        'Confirmed',
        'In Production',
        'Partially Completed',
        'Ready for Dispatch',
        'Partially Dispatched',
        'Completed',
        'Cancelled'
      ],
      default: 'Draft',
      index: true
    },
    quantities: {
      orderedPieces: { type: Number, default: 0 },
      materialReceivedPieces: { type: Number, default: 0 },
      stitchedPieces: { type: Number, default: 0 },
      packedPieces: { type: Number, default: 0 },
      dispatchedPieces: { type: Number, default: 0 }
    },
    cancelledReason: { type: String, default: '' }
  },
  { timestamps: true }
);

orderSchema.index({ company: 1, orderDate: -1 });
orderSchema.index({ status: 1, expectedDeliveryDate: 1 });

module.exports = mongoose.model('Order', orderSchema);
