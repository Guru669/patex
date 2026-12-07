require('dotenv').config();
const mongoose = require('mongoose');
const { connectDb } = require('../config/db');
const Owner = require('../models/Owner');
const Settings = require('../models/Settings');
const Material = require('../models/Material');
const { nextCodedId } = require('../utils/ids');

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/patex_gms';
  await connectDb(uri);
  await Settings.getSettings();

  if (!(await Owner.countDocuments())) {
    console.log('No owner exists. Create the Owner from the Setup screen instead of this seed.');
  }

  if (!(await Material.countDocuments())) {
    const defaults = [
      { name: 'Cut fabric bundles', category: 'fabric', unit: 'bundles' },
      { name: 'Elastic', category: 'elastic', unit: 'metres' },
      { name: 'Labels', category: 'labels', unit: 'pieces' },
      { name: 'Packing cartons', category: 'packing', unit: 'packets' }
    ];
    for (const item of defaults) {
      await Material.create({ ...item, code: await nextCodedId('material', 'MAT'), minStock: 0 });
    }
    console.log('Created starter material types (no stock).');
  }

  console.log('Optional seed finished. No sample companies, orders or transactions were created.');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
