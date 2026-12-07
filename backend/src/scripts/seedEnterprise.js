require('dotenv').config();
const mongoose = require('mongoose');
const { connectDb } = require('../config/db');
const Owner = require('../models/Owner');
const Settings = require('../models/Settings');
const Company = require('../models/Company');
const Material = require('../models/Material');
const Order = require('../models/Order');
const Worker = require('../models/Worker');
const MaterialReceipt = require('../models/MaterialReceipt');
const StitchingBatch = require('../models/StitchingBatch');
const StitchingCharge = require('../models/StitchingCharge');
const PackingBatch = require('../models/PackingBatch');
const Dispatch = require('../models/Dispatch');
const Payment = require('../models/Payment');
const { nextCodedId } = require('../utils/ids');

async function seedEnterprise() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/patex_gms';
  await connectDb(uri);
  await Settings.getSettings();

  console.log('Seeding enterprise records for PATEX ERP...');

  // Ensure Owner exists
  let owner = await Owner.findOne();
  if (!owner) {
    const hash = await Owner.hashPassword('password123');
    owner = await Owner.create({
      name: 'Guru',
      email: 'guru3110@gmail.com',
      passwordHash: hash
    });
    console.log('Created Owner: guru3110@gmail.com');
  }

  // 1. Materials
  if ((await Material.countDocuments()) === 0) {
    const mats = [
      { name: "100% Combed Cotton Trunk Fabric (Navy)", category: 'fabric', unit: 'bundles', onHand: 180, allocated: 60, minStock: 50 },
      { name: "100% Combed Cotton Trunk Fabric (Charcoal)", category: 'fabric', unit: 'bundles', onHand: 140, allocated: 40, minStock: 40 },
      { name: "Premium Jacquard Waistband Elastic 38mm", category: 'elastic', unit: 'metres', onHand: 1200, allocated: 450, minStock: 500 },
      { name: "PATEX Soft Brand & Care Woven Labels", category: 'labels', unit: 'pieces', onHand: 4800, allocated: 1200, minStock: 2000 },
      { name: "Master Wholesale Packing Cartons (10 Doz)", category: 'packing', unit: 'packets', onHand: 15, allocated: 10, minStock: 25 } // Trigger low stock!
    ];
    for (const m of mats) {
      await Material.create({ ...m, code: await nextCodedId('material', 'MAT') });
    }
    console.log('Created 5 Materials');
  }

  // 2. Companies (Suppliers, Customers & Dual)
  let companies = await Company.find();
  if (companies.length === 0) {
    const companyDefs = [
      {
        name: 'Apex Innerwear Distribution Ltd',
        country: 'India',
        state: 'Tamil Nadu',
        district: 'Coimbatore',
        city: 'Coimbatore',
        area: 'Avinashi Road',
        address: '42/B, Hosiery Complex, Avinashi Road',
        contactPerson: 'K. Rajagopal',
        phone: '+91 98421 77123',
        email: 'procurement@apexinnerwear.com',
        paymentTerms: 'Net 15 Days',
        taxDetails: 'GSTIN: 33AAACA1122K1Z9'
      },
      {
        name: 'Tiruppur Knitwear Corporation',
        country: 'India',
        state: 'Tamil Nadu',
        district: 'Tiruppur',
        city: 'Tiruppur',
        area: 'KPN Colony',
        address: '15, Rayapuram Main Road',
        contactPerson: 'S. Shanmugam',
        phone: '+91 94432 88441',
        email: 'shanmugam@tiruppurknit.com',
        paymentTerms: 'Immediate / 50% Advance',
        taxDetails: 'GSTIN: 33BBBCB3344M1Z2'
      },
      {
        name: 'Sri Murugan Wholesale Mart',
        country: 'India',
        state: 'Karnataka',
        district: 'Bangalore',
        city: 'Bangalore',
        area: 'Chickpet',
        address: '88, Chickpet Market Ring Road',
        contactPerson: 'M. Anand',
        phone: '+91 98801 23456',
        email: 'orders@muruganwholesale.in',
        paymentTerms: 'Net 30 Days',
        taxDetails: 'GSTIN: 29CCCCA5566P1Z4'
      },
      {
        name: 'Chennai Premier Undergarments & Trims',
        country: 'India',
        state: 'Tamil Nadu',
        district: 'Chennai',
        city: 'Chennai',
        area: 'Parrys',
        address: '104, Godown Street, Parrys',
        contactPerson: 'V. Prakash',
        phone: '+91 97910 44552',
        email: 'prakash@chennaipremier.com',
        paymentTerms: 'Net 7 Days',
        taxDetails: 'GSTIN: 33DDDDD7788R1Z1'
      }
    ];

    for (const c of companyDefs) {
      await Company.create({
        ...c,
        companyCode: await nextCodedId('company', 'CMP')
      });
    }
    companies = await Company.find();
    console.log(`Created ${companies.length} Companies`);
  }

  // 3. Workers
  let workers = await Worker.find();
  if (workers.length === 0) {
    const workerDefs = [
      { name: 'K. Muthu', workerId: 'WRK-001', phone: '+91 98400 11001', defaultRatePerDozen: 48, status: 'active' },
      { name: 'R. Velu', workerId: 'WRK-002', phone: '+91 98400 11002', defaultRatePerDozen: 50, status: 'active' },
      { name: 'S. Selvam', workerId: 'WRK-003', phone: '+91 98400 11003', defaultRatePerDozen: 48, status: 'active' }
    ];
    for (const w of workerDefs) {
      await Worker.create(w);
    }
    workers = await Worker.find();
    console.log(`Created ${workers.length} Workers`);
  }

  // 4. Production Orders
  const allMaterials = await Material.find();
  const fabricNavy = allMaterials.find((m) => m.name.includes('Navy')) || allMaterials[0];

  let orders = await Order.find();
  if (orders.length === 0) {
    const now = new Date();
    const d1 = new Date(now.getTime() - 8 * 86400000); // 8 days ago
    const d2 = new Date(now.getTime() - 4 * 86400000); // 4 days ago
    const due1 = new Date(now.getTime() + 2 * 86400000); // due in 2 days (urgent!)
    const due2 = new Date(now.getTime() + 10 * 86400000); // due in 10 days

    // Order 1 for Apex (Partially Dispatched)
    const o1 = await Order.create({
      orderNumber: await nextCodedId('order', 'ORD'),
      company: companies[0]._id,
      orderDate: d1,
      expectedDeliveryDate: due1,
      product: "Men's Premium Rib Trunks (Boxer Cut)",
      status: 'Partially Dispatched',
      lines: [
        { style: "Boxer Cut", size: 'M (85cm)', colour: 'Navy', pieces: 600, dozens: 50, rate: 85 },
        { style: "Boxer Cut", size: 'L (90cm)', colour: 'Navy', pieces: 600, dozens: 50, rate: 85 },
        { style: "Boxer Cut", size: 'XL (95cm)', colour: 'Navy', pieces: 360, dozens: 30, rate: 90 }
      ],
      quantities: {
        orderedPieces: 1560,
        materialReceivedPieces: 1600,
        stitchedPieces: 1500,
        packedPieces: 1440,
        dispatchedPieces: 720
      }
    });

    // Order 2 for Murugan (In Production)
    const o2 = await Order.create({
      orderNumber: await nextCodedId('order', 'ORD'),
      company: companies[2]._id,
      orderDate: d2,
      expectedDeliveryDate: due2,
      product: "Men's Combed Cotton Elastic Trunks",
      status: 'In Production',
      lines: [
        { style: "Classic Elastic", size: 'L (90cm)', colour: 'Charcoal', pieces: 840, dozens: 70, rate: 80 },
        { style: "Classic Elastic", size: 'XL (95cm)', colour: 'Charcoal', pieces: 600, dozens: 50, rate: 80 }
      ],
      quantities: {
        orderedPieces: 1440,
        materialReceivedPieces: 1440,
        stitchedPieces: 720,
        packedPieces: 480,
        dispatchedPieces: 0
      }
    });

    // Order 3 for Tiruppur (Confirmed)
    const o3 = await Order.create({
      orderNumber: await nextCodedId('order', 'ORD'),
      company: companies[1]._id,
      orderDate: now,
      expectedDeliveryDate: new Date(now.getTime() + 14 * 86400000),
      product: "Men's Pure White Summer Trunks",
      status: 'Confirmed',
      lines: [
        { style: "Summer Light", size: 'M (85cm)', colour: 'White', pieces: 480, dozens: 40, rate: 75 }
      ],
      quantities: {
        orderedPieces: 480,
        materialReceivedPieces: 480,
        stitchedPieces: 0,
        packedPieces: 0,
        dispatchedPieces: 0
      }
    });

    orders = [o1, o2, o3];
    console.log(`Created ${orders.length} Orders`);

    // 5. Material Receipt (Inward GRN)
    const r1 = await MaterialReceipt.create({
      receiptNumber: await nextCodedId('receipt', 'REC'),
      company: companies[0]._id,
      order: o1._id,
      receiptDate: d1,
      source: "Client's Cutting Mill #2",
      challanNumber: 'CHN-78411',
      status: 'confirmed',
      confirmedAt: d1,
      items: [
        {
          material: fabricNavy._id,
          description: "Navy Blue Pre-Cut Trunk Front & Back panels",
          bundles: 80,
          piecesPerBundle: 20,
          totalPieces: 1600,
          quantity: 80,
          unit: 'bundles'
        }
      ]
    });

    // 6. Stitching Batch & Charge
    const b1 = await StitchingBatch.create({
      batchNumber: await nextCodedId('stitching', 'STITCH'),
      company: companies[0]._id,
      order: o1._id,
      worker: workers[0]._id,
      issueDate: d1,
      issuedPieces: 720,
      ratePerDozen: 48,
      incompleteDozenRule: 'proportional',
      completedPieces: 710,
      rejectedPieces: 10,
      status: 'completed'
    });

    await StitchingCharge.create({
      batch: b1._id,
      worker: workers[0]._id,
      dozensCompleted: 59.17,
      eligibleDozens: 59.17,
      ratePerDozen: 48,
      chargeAmount: 2840,
      paidAmount: 2000,
      outstandingAmount: 840,
      status: 'partially_paid'
    });

    // 7. Packing Batch
    await PackingBatch.create({
      packingNumber: await nextCodedId('packing', 'PACK'),
      company: companies[0]._id,
      order: o1._id,
      packingDate: new Date(d1.getTime() + 3 * 86400000),
      eligibleStitchedPieces: 710,
      piecesPacked: 720,
      dozensPacked: 60,
      piecesPerPackage: 120,
      cartonCount: 6
    });

    // 8. Outbound Dispatch
    await Dispatch.create({
      dispatchNumber: await nextCodedId('dispatch', 'DSP'),
      company: companies[0]._id,
      order: o1._id,
      dispatchDate: new Date(d1.getTime() + 4 * 86400000),
      pieces: 720,
      dozens: 60,
      packages: 6,
      challanNumber: 'PATEX-DC-2026-081',
      transport: 'VRL Logistics',
      vehicle: 'TN 38 BX 4119',
      recipient: 'K. Rajagopal (Apex)',
      notes: '6 Master cartons delivered in intact sealed condition.'
    });

    // 9. Payments
    await Payment.create({
      paymentNumber: await nextCodedId('payment', 'PAY'),
      type: 'client_receipt',
      company: companies[0]._id,
      order: o1._id,
      date: new Date(d1.getTime() + 5 * 86400000),
      amount: 45000,
      method: 'neft',
      reference: 'NEFT-AXIS-991204',
      notes: 'Advance part payment for ORD-001'
    });

    await Payment.create({
      paymentNumber: await nextCodedId('payment', 'PAY'),
      type: 'expense',
      date: new Date(),
      amount: 4200,
      method: 'cash',
      category: 'Factory Overhead',
      notes: 'Machine oil, maintenance thread, and electricity bill'
    });

    console.log('Created Receipts, Batches, Dispatches, and Financial Ledgers!');
  }

  console.log('Enterprise seed successfully finished!');
  await mongoose.disconnect();
}

seedEnterprise().catch(async (err) => {
  console.error('Seed error:', err);
  await mongoose.disconnect();
  process.exit(1);
});
