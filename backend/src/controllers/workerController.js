const Worker = require('../models/Worker');
const StitchingBatch = require('../models/StitchingBatch');
const StitchingCharge = require('../models/StitchingCharge');
const PackingBatch = require('../models/PackingBatch');
const Payment = require('../models/Payment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { nextCodedId } = require('../utils/ids');
const { pagination, sortBy, textFilter } = require('../utils/query');
const { writeAudit } = require('../services/audit');
const { toNumber, roundMoney } = require('../utils/quantities');
const { getWorkerAdvanceBalance } = require('./paymentController');

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = {};
  const q = textFilter(req.query.q);
  if (q) filter.$or = [{ name: q }, { workerId: q }, { phone: q }];
  if (req.query.status) filter.status = req.query.status;
  if (req.query.workType && req.query.workType !== 'all') {
    if (req.query.workType === 'stitching') {
      filter.workType = { $in: ['stitching', 'both', null, undefined] };
    } else if (req.query.workType === 'packing') {
      filter.workType = { $in: ['packing', 'both'] };
    } else {
      filter.workType = req.query.workType;
    }
  }

  const [workers, total] = await Promise.all([
    Worker.find(filter).sort(sortBy(req.query, { name: 1 })).skip(skip).limit(limit),
    Worker.countDocuments(filter)
  ]);

  const workerIds = workers.map((w) => w._id);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [batches, charges, packingBatches, payments] = workerIds.length
    ? await Promise.all([
        StitchingBatch.find({ worker: { $in: workerIds }, status: { $ne: 'cancelled' } }),
        StitchingCharge.find({ worker: { $in: workerIds } }),
        PackingBatch.find({ worker: { $in: workerIds } }),
        Payment.find({ worker: { $in: workerIds } }).sort({ date: -1 })
      ])
    : [[], [], [], []];

  const items = workers.map((w) => {
    const id = String(w._id);
    const wBatches = batches.filter((b) => String(b.worker) === id);
    const wCharges = charges.filter((c) => String(c.worker) === id);
    const wPacks = packingBatches.filter((p) => String(p.worker) === id);
    const wPays = payments.filter((p) => String(p.worker) === id);

    const stitchingToday = wBatches
      .filter((b) => new Date(b.updatedAt || b.issueDate) >= todayStart)
      .reduce((s, b) => s + toNumber(b.completedPieces), 0);
    const packingToday = wPacks
      .filter((p) => new Date(p.packingDate || p.createdAt) >= todayStart)
      .reduce((s, p) => s + toNumber(p.piecesPacked), 0);

    const pendingWorkPieces = wBatches.reduce((s, b) => s + toNumber(b.pendingPieces), 0);

    const stitchingEarned = wCharges.reduce((s, c) => s + toNumber(c.chargeAmount), 0);
    const stitchingOutstanding = wCharges.reduce((s, c) => s + toNumber(c.outstandingAmount), 0);
    const packingEarned = wPacks.reduce((s, p) => s + toNumber(p.payableAmount), 0);
    const packingOutstanding = wPacks.reduce((s, p) => s + Math.max(0, toNumber(p.payableAmount) - toNumber(p.paidAmount)), 0);

    const totalAdvances = wPays.filter((p) => p.type === 'worker_advance').reduce((s, p) => s + toNumber(p.amount), 0);
    const totalDeducted = wPays.reduce((s, p) => s + toNumber(p.advanceDeduction), 0);
    const pendingAdvance = Math.max(0, roundMoney(totalAdvances - totalDeducted));

    const totalPaid = wPays
      .filter((p) => ['stitching', 'packing', 'worker_advance'].includes(p.type))
      .reduce((s, p) => s + toNumber(p.amount), 0);

    return {
      ...w.toObject(),
      stats: {
        dailyOutputPieces: stitchingToday + packingToday,
        stitchingTodayPieces: stitchingToday,
        packingTodayPieces: packingToday,
        pendingWorkPieces,
        totalEarned: roundMoney(stitchingEarned + packingEarned),
        totalPayable: roundMoney(Math.max(0, stitchingOutstanding + packingOutstanding - pendingAdvance)),
        grossOutstanding: roundMoney(stitchingOutstanding + packingOutstanding),
        pendingAdvanceBalance: pendingAdvance,
        totalPaid: roundMoney(totalPaid),
        paymentCount: wPays.length,
        recentPayments: wPays.slice(0, 5)
      }
    };
  });

  res.json({ items, total, page, limit });
});

exports.create = asyncHandler(async (req, res) => {
  if (!req.body.name) throw new AppError('Worker or unit name is required');
  const worker = await Worker.create({
    ...req.body,
    workType: req.body.workType || 'stitching',
    defaultPackingRate: toNumber(req.body.defaultPackingRate, 0),
    workerId: await nextCodedId('worker', 'WRK')
  });
  await writeAudit(req, { action: 'create', entity: 'Worker', entityId: worker._id, after: worker.toObject() });
  res.status(201).json(worker);
});

exports.update = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found', 404);
  const before = worker.toObject();
  ['name', 'phone', 'address', 'defaultRatePerDozen', 'defaultPackingRate', 'workType', 'paymentNotes', 'status', 'skills', 'operation'].forEach((key) => {
    if (req.body[key] !== undefined) worker[key] = req.body[key];
  });
  await worker.save();
  await writeAudit(req, { action: 'update', entity: 'Worker', entityId: worker._id, before, after: worker.toObject() });
  res.json(worker);
});

exports.advanceBalance = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found', 404);
  const balance = await getWorkerAdvanceBalance(worker._id);
  res.json({ workerId: worker.workerId, name: worker.name, advanceBalance: balance });
});

exports.recordAdvance = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found', 404);
  const amount = toNumber(req.body.amount);
  if (amount <= 0) throw new AppError('Advance amount must be greater than zero');

  const payment = await Payment.create({
    paymentNumber: await nextCodedId('payment', 'ADV'),
    type: 'worker_advance',
    worker: worker._id,
    date: req.body.date || new Date(),
    amount,
    method: req.body.method || 'cash',
    reference: req.body.reference || '',
    notes: req.body.notes || 'Worker cash advance'
  });

  await writeAudit(req, { action: 'create', entity: 'Payment', entityId: payment._id, after: payment.toObject() });
  res.status(201).json(payment);
});

exports.ledger = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found', 404);

  const [charges, payments, batches, packingBatches] = await Promise.all([
    StitchingCharge.find({ worker: worker._id })
      .populate('order', 'orderNumber')
      .populate('batch', 'batchNumber completedPieces eligibleDozens ratePerDozen incompleteDozenRule')
      .sort({ createdAt: 1 }),
    Payment.find({ worker: worker._id })
      .populate('order', 'orderNumber')
      .populate('charge', 'chargeNumber')
      .populate('packingBatch', 'packingNumber')
      .sort({ date: 1, createdAt: 1 }),
    StitchingBatch.find({ worker: worker._id }).populate('order', 'orderNumber').sort({ issueDate: -1 }),
    PackingBatch.find({ worker: worker._id }).populate('order', 'orderNumber').sort({ packingDate: -1 })
  ]);

  const stitchingCharges = roundMoney(charges.reduce((s, c) => s + toNumber(c.chargeAmount), 0));
  const packingCharges = roundMoney(packingBatches.reduce((s, p) => s + toNumber(p.payableAmount), 0));
  const totalCharges = roundMoney(stitchingCharges + packingCharges);

  const totalPaidStitching = roundMoney(charges.reduce((s, c) => s + toNumber(c.paidAmount), 0));
  const totalPaidPacking = roundMoney(packingBatches.reduce((s, p) => s + toNumber(p.paidAmount), 0));
  const totalPaidCharges = roundMoney(totalPaidStitching + totalPaidPacking);

  const outstandingStitching = roundMoney(charges.reduce((s, c) => s + toNumber(c.outstandingAmount), 0));
  const outstandingPacking = roundMoney(packingBatches.reduce((s, p) => s + Math.max(0, toNumber(p.payableAmount) - toNumber(p.paidAmount)), 0));
  const outstandingCharges = roundMoney(outstandingStitching + outstandingPacking);

  const advances = payments.filter((p) => p.type === 'worker_advance');
  const totalAdvances = roundMoney(advances.reduce((s, p) => s + toNumber(p.amount), 0));
  const totalDeductedAdvances = roundMoney(payments.reduce((s, p) => s + toNumber(p.advanceDeduction || 0), 0));
  const pendingAdvanceBalance = Math.max(0, roundMoney(totalAdvances - totalDeductedAdvances));

  const events = [];

  charges.forEach((c) => {
    events.push({
      id: c._id,
      date: c.createdAt,
      type: 'charge',
      title: `Stitching Charge (${c.chargeNumber})`,
      subtitle: `${c.order?.orderNumber || 'Order'} · ${c.completedPieces} pcs (${c.eligibleDozens} dz @ ₹${c.ratePerDozen})`,
      chargeNumber: c.chargeNumber,
      credit: toNumber(c.chargeAmount),
      debit: 0,
      details: c
    });
  });

  packingBatches.forEach((pk) => {
    if (toNumber(pk.payableAmount) <= 0) return;
    events.push({
      id: pk._id,
      date: pk.packingDate || pk.createdAt,
      type: 'packing_charge',
      title: `Packing Work (${pk.packingNumber})`,
      subtitle: `${pk.order?.orderNumber || 'Order'} · ${pk.piecesPacked} pcs (${pk.packingUnits} units @ ₹${pk.packingRate}/10 pcs)`,
      chargeNumber: pk.packingNumber,
      credit: toNumber(pk.payableAmount),
      debit: 0,
      details: pk
    });
  });

  payments.forEach((p) => {
    if (p.type === 'worker_advance') {
      events.push({
        id: p._id,
        date: p.date,
        type: 'advance',
        title: `Cash Advance Issued (${p.paymentNumber})`,
        subtitle: p.notes || `Issued via ${p.method}`,
        paymentNumber: p.paymentNumber,
        credit: 0,
        debit: toNumber(p.amount),
        details: p
      });
    } else if (p.type === 'stitching') {
      const deduction = toNumber(p.advanceDeduction || 0);
      const net = toNumber(p.netPaid ?? (p.amount - deduction));
      events.push({
        id: p._id,
        date: p.date,
        type: 'payout',
        title: `Stitching Payout (${p.paymentNumber})`,
        subtitle: `For ${p.charge?.chargeNumber || 'Charge'} · Net cash: ₹${net}${deduction > 0 ? ` (Deducted ₹${deduction} advance)` : ''}`,
        paymentNumber: p.paymentNumber,
        credit: 0,
        debit: toNumber(p.amount),
        advanceDeduction: deduction,
        netPaid: net,
        details: p
      });
    } else if (p.type === 'packing') {
      events.push({
        id: p._id,
        date: p.date,
        type: 'payout',
        title: `Packing Payout (${p.paymentNumber})`,
        subtitle: `For ${p.packingBatch?.packingNumber || 'Packing'} · Paid via ${p.method}`,
        paymentNumber: p.paymentNumber,
        credit: 0,
        debit: toNumber(p.amount),
        details: p
      });
    } else {
      events.push({
        id: p._id,
        date: p.date,
        type: 'payment',
        title: `Payment (${p.paymentNumber})`,
        subtitle: p.notes || p.type,
        paymentNumber: p.paymentNumber,
        credit: 0,
        debit: toNumber(p.amount),
        details: p
      });
    }
  });

  events.sort((a, b) => new Date(a.date) - new Date(b.date));

  let runningBalance = 0;
  const ledgerItems = events.map((ev) => {
    runningBalance = roundMoney(runningBalance + (ev.credit - ev.debit));
    return { ...ev, balance: runningBalance };
  });

  res.json({
    worker,
    summary: {
      totalEarned: totalCharges,
      stitchingEarned: stitchingCharges,
      packingEarned: packingCharges,
      totalPaid: totalPaidCharges,
      outstandingCharges,
      totalAdvances,
      totalDeductedAdvances,
      pendingAdvanceBalance,
      netPayable: roundMoney(outstandingCharges - pendingAdvanceBalance)
    },
    ledger: ledgerItems.reverse(),
    charges,
    packingBatches,
    payments,
    batches
  });
});

exports.history = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found', 404);
  const [batches, packingBatches, charges, payments] = await Promise.all([
    StitchingBatch.find({ worker: worker._id }).populate('order', 'orderNumber').sort({ issueDate: -1 }),
    PackingBatch.find({ worker: worker._id }).populate('order', 'orderNumber').sort({ packingDate: -1 }),
    StitchingCharge.find({ worker: worker._id }),
    Payment.find({ worker: worker._id }).sort({ date: -1 })
  ]);

  const totalCharges = charges.reduce((s, c) => s + toNumber(c.chargeAmount), 0) + packingBatches.reduce((s, p) => s + toNumber(p.payableAmount), 0);
  const totalPaid = charges.reduce((s, c) => s + toNumber(c.paidAmount), 0) + packingBatches.reduce((s, p) => s + toNumber(p.paidAmount), 0);
  const outstanding = charges.reduce((s, c) => s + toNumber(c.outstandingAmount), 0) + packingBatches.reduce((s, p) => s + Math.max(0, toNumber(p.payableAmount) - toNumber(p.paidAmount)), 0);

  const advances = payments.filter((p) => p.type === 'worker_advance');
  const totalAdvances = advances.reduce((s, p) => s + toNumber(p.amount), 0);
  const totalDeductedAdvances = payments.reduce((s, p) => s + toNumber(p.advanceDeduction || 0), 0);
  const pendingAdvanceBalance = Math.max(0, roundMoney(totalAdvances - totalDeductedAdvances));

  res.json({
    worker,
    batches,
    packingBatches,
    charges,
    payments,
    totals: {
      chargeAmount: roundMoney(totalCharges),
      paidAmount: roundMoney(totalPaid),
      outstanding: roundMoney(outstanding),
      totalAdvances: roundMoney(totalAdvances),
      totalDeductedAdvances: roundMoney(totalDeductedAdvances),
      pendingAdvanceBalance,
      netPayable: roundMoney(outstanding - pendingAdvanceBalance)
    }
  });
});

exports.remove = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found', 404);
  const before = worker.toObject();
  await Worker.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'Worker', entityId: req.params.id, before });
  res.json({ message: 'Worker deleted successfully' });
});

exports.share = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found', 404);

  const rawPhone = worker.phone || '';
  const digitsOnly = rawPhone.replace(/[^0-9]/g, '');
  const phone = digitsOnly.length === 10 ? `91${digitsOnly}` : digitsOnly;

  const message = [
    `*PATEX GARMENTS - WORKER STATEMENT & PAYSLIP*`,
    `----------------------------------------`,
    `*Worker:* ${worker.name} (${worker.workerId})`,
    `*Work Type:* ${(worker.workType || 'stitching').toUpperCase()}`,
    `*Phone:* ${worker.phone || '-'}`,
    `*Status:* ${worker.status.toUpperCase()}`,
    ``,
    `Please contact the factory office regarding your wage statement and settlement details.`,
    `----------------------------------------`,
    `PATEX Garments Manufacturing System`
  ].filter(Boolean).join('\n');

  res.json({
    workerId: worker.workerId,
    name: worker.name,
    phone,
    rawPhone,
    message,
    whatsappUrl: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : `https://wa.me/?text=${encodeURIComponent(message)}`,
    smsUrl: `sms:${phone}?body=${encodeURIComponent(message)}`
  });
});
