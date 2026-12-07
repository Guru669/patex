const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      enum: ['fabric', 'elastic', 'labels', 'packing', 'other'],
      required: true,
      index: true
    },
    unit: { type: String, required: true },
    minStock: { type: Number, default: 0 },
    onHand: { type: Number, default: 0 },
    allocated: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

materialSchema.virtual('available').get(function available() {
  return (this.onHand || 0) - (this.allocated || 0);
});

materialSchema.set('toJSON', { virtuals: true });
materialSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Material', materialSchema);
