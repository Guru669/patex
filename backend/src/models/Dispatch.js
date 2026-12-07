const mongoose = require('mongoose');

const dispatchSchema = new mongoose.Schema(
  {
    dispatchNumber: { type: String, required: true, unique: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    dispatchDate: { type: Date, required: true, index: true },
    pieces: { type: Number, required: true, min: 0 },
    dozens: { type: Number, default: 0 },
    packages: { type: Number, default: 0 },
    challanNumber: { type: String, default: '' },
    transport: { type: String, default: '' },
    vehicle: { type: String, default: '' },
    recipient: { type: String, default: '' },
    notes: { type: String, default: '' },
    attachments: [{ originalName: String, filename: String, path: String, mimetype: String, size: Number }]
  },
  { timestamps: true }
);

dispatchSchema.index({ company: 1, dispatchDate: -1 });

module.exports = mongoose.model('Dispatch', dispatchSchema);
