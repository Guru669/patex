const mongoose = require('mongoose');

const workerSchema = new mongoose.Schema(
  {
    workerId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    defaultRatePerDozen: { type: Number, default: 0, min: 0 },
    defaultPackingRate: { type: Number, default: 0, min: 0 },
    workType: { type: String, enum: ['stitching', 'packing', 'both'], default: 'stitching', index: true },
    skills: { type: [String], default: [] },
    operation: { type: String, default: '' },
    paymentNotes: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Worker', workerSchema);
