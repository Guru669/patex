const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    companyCode: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    country: { type: String, trim: true, default: '', index: true },
    state: { type: String, trim: true, default: '', index: true },
    district: { type: String, trim: true, default: '', index: true },
    city: { type: String, trim: true, default: '', index: true },
    area: { type: String, trim: true, default: '', index: true },
    address: { type: String, default: '' },
    postalCode: { type: String, default: '' },
    contactPerson: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    paymentTerms: { type: String, default: '' },
    notes: { type: String, default: '' },
    taxDetails: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true }
  },
  { timestamps: true }
);

companySchema.index({ name: 1, city: 1, area: 1, phone: 1 });

module.exports = mongoose.model('Company', companySchema);
