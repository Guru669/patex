const mongoose = require('mongoose');
const { INCOMPLETE_DOZEN_RULES } = require('../utils/quantities');

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    businessName: { type: String, default: 'PATEX Garments' },
    currency: { type: String, default: 'INR' },
    currencySymbol: { type: String, default: '₹' },
    piecesPerDozen: { type: Number, default: 12 },
    defaultPiecesPerPackage: { type: Number, default: 12 },
    defaultRatePerDozen: { type: Number, default: 0 },
    defaultPackingRate: { type: Number, default: 0 },
    packingPiecesPerUnit: { type: Number, default: 10 },
    defaultSourceCompany: { type: String, default: 'Dollar' },
    incompleteDozenRule: {
      type: String,
      enum: INCOMPLETE_DOZEN_RULES,
      default: 'proportional'
    },
    units: {
      type: [String],
      default: ['pieces', 'dozens', 'bundles', 'metres', 'kilograms', 'rolls', 'packets']
    },
    productName: { type: String, default: "Men's Trunks" },
    backupNotes: { type: String, default: '' }
  },
  { timestamps: true }
);

settingsSchema.statics.getSettings = async function getSettings() {
  let doc = await this.findOne({ key: 'default' });
  if (!doc) {
    doc = await this.create({ key: 'default' });
  }
  return doc;
};

module.exports = mongoose.model('Settings', settingsSchema);
