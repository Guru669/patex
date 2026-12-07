const mongoose = require('mongoose');

const inventoryTransactionSchema = new mongoose.Schema(
  {
    txnNumber: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      enum: ['receipt', 'issue', 'return', 'consumption', 'damage', 'wastage', 'adjustment', 'allocation', 'deallocation'],
      required: true,
      index: true
    },
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true },
    stitchingBatch: { type: mongoose.Schema.Types.ObjectId, ref: 'StitchingBatch' },
    packingBatch: { type: mongoose.Schema.Types.ObjectId, ref: 'PackingBatch' },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
    onHandAfter: { type: Number, required: true },
    allocatedAfter: { type: Number, required: true },
    notes: { type: String, default: '' },
    reference: { type: String, default: '' },
    idempotencyKey: { type: String, unique: true, sparse: true }
  },
  { timestamps: true }
);

inventoryTransactionSchema.index({ material: 1, createdAt: -1 });
inventoryTransactionSchema.index({ company: 1, order: 1, createdAt: -1 });

module.exports = mongoose.model('InventoryTransaction', inventoryTransactionSchema);
