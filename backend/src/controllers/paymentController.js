const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const StitchingCharge = require('../models/StitchingCharge');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { nextCodedId } = require('../utils/ids');
const { pagination, sortBy, dateRange } = require('../utils/query');
const { writeAudit } = require('../services/audit');
const { toNumber, roundMoney } = require('../utils/quantities');

async function getWorkerAdvanceBalance(workerId) {
  if (!workerId) return 0;
  const wId = new mongoose.Types.ObjectId(workerId);
  const [advances, deductions] = await Promise.all([
    Payment.aggregate([
      { $match: { worker: wId, type: 'worker_advance' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]),
    Payment.aggregate([
      { $match: { worker: wId } },
      { $group: { _id: null, total: { $sum: '$advanceDeduction' } } }
    ])
  ]);
  const totalAdvances = advances[0]?.total || 0;
  const totalDeducted = deductions[0]?.total || 0;
  return Math.max(0, roundMoney(totalAdvances - totalDeducted));
}

async function applyToCharge(chargeId, amount) {
  const charge = await StitchingCharge.findById(chargeId);
  if (!charge) throw new AppError('Stitching charge not found', 404);
  const nextPaid = roundMoney(toNumber(charge.paidAmount) + toNumber(amount));
  if (nextPaid - charge.chargeAmount > 0.009) {
    throw new AppError('Payment exceeds outstanding stitching charge');
  }
  charge.paidAmount = nextPaid;
  charge.outstandingAmount = roundMoney(charge.chargeAmount - nextPaid);
  charge.status = charge.outstandingAmount <= 0 ? 'paid' : nextPaid > 0 ? 'partial' : 'unpaid';
  await charge.save();
  return charge;
}

exports.getWorkerAdvanceBalance = getWorkerAdvanceBalance;

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = { ...dateRange(req.query, 'date') };
  ['type', 'worker', 'company', 'order'].forEach((f) => {
    if (req.query[f]) filter[f] = req.query[f];
  });
  const [items, total] = await Promise.all([
    Payment.find(filter)
      .populate('worker', 'name workerId')
      .populate('company', 'name companyCode')
      .populate('order', 'orderNumber')
      .populate('charge', 'chargeNumber chargeAmount outstandingAmount')
      .sort(sortBy(req.query, { date: -1 }))
      .skip(skip)
      .limit(limit),
    Payment.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.create = asyncHandler(async (req, res) => {
  const amount = toNumber(req.body.amount);
  if (!req.body.type || !amount) throw new AppError('Type and amount are required');
  if (req.body.type === 'stitching' && !req.body.charge) {
    throw new AppError('Allocate stitching payments to a charge');
  }
  if (req.body.type === 'stitching') {
    await applyToCharge(req.body.charge, amount);
  }
  if (req.body.type === 'packing' && req.body.packingBatch) {
    const PackingBatch = require('../models/PackingBatch');
    const pack = await PackingBatch.findById(req.body.packingBatch);
    if (!pack) throw new AppError('Packing batch not found', 404);
    const nextPaid = roundMoney(toNumber(pack.paidAmount) + amount);
    if (nextPaid - toNumber(pack.payableAmount) > 0.01) {
      throw new AppError('Payment exceeds outstanding packing payable amount');
    }
    pack.paidAmount = nextPaid;
    pack.paymentStatus = nextPaid >= toNumber(pack.payableAmount) - 0.01 ? 'paid' : 'partial';
    await pack.save();
  }

  let advanceDeduction = toNumber(req.body.advanceDeduction || 0);
  if (advanceDeduction > 0 && req.body.worker) {
    const availableAdvance = await getWorkerAdvanceBalance(req.body.worker);
    if (advanceDeduction > availableAdvance + 0.009) {
      throw new AppError(`Advance deduction (${advanceDeduction}) cannot exceed worker's pending advance balance (${availableAdvance})`);
    }
    if (advanceDeduction > amount + 0.009) {
      throw new AppError('Advance deduction cannot exceed payment amount');
    }
  }

  const netPaid = req.body.netPaid !== undefined ? toNumber(req.body.netPaid) : roundMoney(Math.max(0, amount - advanceDeduction));

  const prefix = req.body.type === 'worker_advance' ? 'ADV' : 'PAY';
  const payment = await Payment.create({
    paymentNumber: await nextCodedId('payment', prefix),
    type: req.body.type,
    worker: req.body.worker,
    company: req.body.company,
    order: req.body.order,
    charge: req.body.charge,
    date: req.body.date || new Date(),
    amount,
    advanceDeduction,
    netPaid,
    method: req.body.method || 'cash',
    reference: req.body.reference,
    category: req.body.category,
    notes: req.body.notes
  });
  await writeAudit(req, { action: 'create', entity: 'Payment', entityId: payment._id, after: payment.toObject() });
  res.status(201).json(payment);
});

exports.remove = asyncHandler(async (req, res) => {
  const Payment = require('../models/Payment');
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError('Payment not found', 404);
  const before = payment.toObject();
  await Payment.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'Payment', entityId: req.params.id, before });
  res.json({ message: 'Payment deleted successfully' });
});
