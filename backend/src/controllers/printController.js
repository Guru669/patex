const Order = require('../models/Order');
const StitchingBatch = require('../models/StitchingBatch');
const StitchingCharge = require('../models/StitchingCharge');
const Worker = require('../models/Worker');
const Payment = require('../models/Payment');
const Company = require('../models/Company');
const Material = require('../models/Material');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  streamPdf,
  header,
  drawEnterpriseHeader,
  drawPartyDetails,
  drawTable,
  drawReceivingSummary,
  drawDualSignatures
} = require('../services/pdf');
const { toNumber, roundMoney } = require('../utils/quantities');

exports.orderSheet = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('company');
  if (!order) throw new AppError('Order not found', 404);

  streamPdf(res, `${order.orderNumber || 'Order'}.pdf`, (doc) => {
    drawEnterpriseHeader(doc, {
      title: 'Order Production Sheet',
      docNumber: order.orderNumber,
      date: order.orderDate
    });

    drawPartyDetails(doc, {
      partyName: order.company?.name || 'Customer',
      address: [order.company?.area, order.company?.city].filter(Boolean).join(', ') || '-',
      phone: order.company?.phone || '-',
      extraLeft: [
        `Company Code: ${order.company?.companyCode || '-'}`,
        `Product: ${order.product || "Men's Trunks"}`
      ],
      extraRight: [
        { label: 'Order Number', value: order.orderNumber, highlight: true },
        { label: 'Status', value: order.status },
        {
          label: 'Target Delivery',
          value: order.expectedDeliveryDate ? new Date(order.expectedDeliveryDate).toLocaleDateString('en-IN') : 'Standard'
        }
      ]
    });

    const columns = [
      { key: 'idx', title: '#', width: 25, align: 'center' },
      { key: 'style', title: 'Quality / Style', width: 140 },
      { key: 'size', title: 'Size', width: 50, align: 'center' },
      { key: 'colour', title: 'Colour / Shade', width: 80 },
      { key: 'pieces', title: 'Quantity (Pcs)', width: 75, align: 'right' },
      { key: 'dozens', title: 'Dozens', width: 55, align: 'right' },
      { key: 'rate', title: 'Rate (₹)', width: 50, align: 'right' },
      { key: 'amount', title: 'Total (₹)', width: 50, align: 'right' }
    ];

    let totalPcs = 0;
    let totalDoz = 0;
    let totalVal = 0;

    const rows = (order.lines || []).map((line, idx) => {
      const pcs = Number(line.pieces) || 0;
      const doz = Number(line.dozens) || Number((pcs / 12).toFixed(1));
      const rate = Number(line.rate) || 0;
      const amount = roundMoney(pcs * rate);

      totalPcs += pcs;
      totalDoz += doz;
      totalVal += amount;

      return {
        idx: idx + 1,
        style: line.style || order.product || 'Standard Trunk',
        size: line.size || '-',
        colour: line.colour || 'Assorted',
        pieces: pcs.toLocaleString('en-IN'),
        dozens: doz.toFixed(1),
        rate: rate ? `₹${rate}` : '-',
        amount: amount ? `₹${amount.toLocaleString('en-IN')}` : '-'
      };
    });

    drawTable(doc, {
      columns,
      rows,
      totals: {
        idx: '',
        style: 'TOTAL COMMITMENT',
        size: '',
        colour: '',
        pieces: `${totalPcs.toLocaleString('en-IN')} pcs`,
        dozens: `${totalDoz.toFixed(1)} dz`,
        rate: '',
        amount: totalVal ? `₹${totalVal.toLocaleString('en-IN')}` : '-'
      }
    });

    drawReceivingSummary(doc, [
      { label: 'Total Ordered Volume', value: `${totalPcs.toLocaleString('en-IN')} Pcs` },
      { label: 'Total Volume in Dozens', value: `${totalDoz.toFixed(1)} Dozen` },
      { label: 'Commercial Order Value', value: totalVal ? `₹${totalVal.toLocaleString('en-IN')}` : 'As Agreed' }
    ]);

    if (order.specialInstructions || order.commercialTerms) {
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#475569').text('SPECIAL MANUFACTURING & PACKING INSTRUCTIONS:');
      doc.fontSize(8.5).font('Helvetica').fillColor('#1e293b').text(order.specialInstructions || order.commercialTerms, { width: 525 });
      doc.moveDown(1);
    }

    drawDualSignatures(doc, "Party's Confirmation / Sign", 'For SRI PALANI ANDAVAR TEX');
  });
});

exports.issueSlip = asyncHandler(async (req, res) => {
  const batch = await StitchingBatch.findById(req.params.id).populate('company order worker materials.material');
  if (!batch) throw new AppError('Batch not found', 404);
  streamPdf(res, `${batch.batchNumber || 'Batch'}.pdf`, (doc) => {
    header(doc, 'Material Issue Slip', batch.batchNumber);
    doc.fontSize(11).text(`Worker: ${batch.worker?.name || '-'}`);
    doc.text(`Order: ${batch.order?.orderNumber || '-'}`);
    doc.text(`Company: ${batch.company?.name || '-'}`);
    doc.text(`Issued: ${batch.issuedPieces || 0} pcs (${batch.issuedDozens || 0} dz)`);
    doc.text(`Rate snapshot: ${batch.ratePerDozen || 0} per dozen (${batch.incompleteDozenRule || '-'})`);
    doc.moveDown();
    (batch.materials || []).forEach((line) => {
      doc.text(`${line.material?.name || 'Material'}: ${line.quantity || 0} ${line.unit || ''}`);
    });
  });
});

exports.workerPayslip = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new AppError('Worker not found', 404);

  const [charges, payments] = await Promise.all([
    StitchingCharge.find({ worker: worker._id })
      .populate('order', 'orderNumber')
      .populate('batch', 'batchNumber completedPieces eligibleDozens ratePerDozen')
      .sort({ createdAt: -1 }),
    Payment.find({ worker: worker._id }).sort({ date: -1 })
  ]);

  const totalCharges = roundMoney(charges.reduce((s, c) => s + toNumber(c.chargeAmount), 0));
  const totalPaid = roundMoney(charges.reduce((s, c) => s + toNumber(c.paidAmount), 0));
  const outstandingCharges = roundMoney(charges.reduce((s, c) => s + toNumber(c.outstandingAmount), 0));

  const advances = payments.filter((p) => p.type === 'worker_advance');
  const totalAdvances = roundMoney(advances.reduce((s, p) => s + toNumber(p.amount), 0));
  const totalDeductedAdvances = roundMoney(payments.reduce((s, p) => s + toNumber(p.advanceDeduction || 0), 0));
  const pendingAdvanceBalance = Math.max(0, roundMoney(totalAdvances - totalDeductedAdvances));
  const netPayable = roundMoney(outstandingCharges - pendingAdvanceBalance);

  streamPdf(res, `Payslip-${worker.workerId}.pdf`, (doc) => {
    header(doc, 'WORKER WAGE SETTLEMENT & PAYSLIP', `Voucher: PS-${worker.workerId}-${Date.now().toString().slice(-4)}`);

    doc.fontSize(10).fillColor('#1f2937');
    doc.text(`Worker Name: ${worker.name} (${worker.workerId})`);
    if (worker.phone) doc.text(`Phone: ${worker.phone}`);
    if (worker.address) doc.text(`Address: ${worker.address}`);
    doc.text(`Settlement Date: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`);
    doc.moveDown(0.5);

    // Box: Financial Summary
    const boxY = doc.y;
    doc.rect(40, boxY, 515, 62).fillAndStroke('#f0fdf4', '#16a34a');
    doc.fillColor('#166534').fontSize(10);
    doc.text(`Gross Stitching Earned: Rs. ${totalCharges.toLocaleString()}`, 55, boxY + 8);
    doc.text(`Total Advances Issued: Rs. ${totalAdvances.toLocaleString()}`, 55, boxY + 24);
    doc.text(`Gross Amount Paid: Rs. ${totalPaid.toLocaleString()}`, 55, boxY + 40);

    doc.text(`Advances Recovered: Rs. ${totalDeductedAdvances.toLocaleString()}`, 310, boxY + 8);
    doc.text(`Remaining Advance Balance: Rs. ${pendingAdvanceBalance.toLocaleString()}`, 310, boxY + 24);
    doc.text(`Net Outstanding Wages: Rs. ${netPayable.toLocaleString()}`, 310, boxY + 40);

    doc.y = boxY + 75;
    doc.moveDown(0.5);

    doc.fillColor('#111827').fontSize(11).text('Stitching Batches & Charges (Recent)', { underline: true });
    doc.fontSize(9).fillColor('#374151');
    doc.moveDown(0.3);

    if (charges.length === 0) {
      doc.text('No stitching charges recorded.');
    } else {
      charges.slice(0, 12).forEach((c, idx) => {
        const line = `${idx + 1}. Charge ${c.chargeNumber || '-'} | Order ${c.order?.orderNumber || '-'} | ${c.completedPieces ?? c.batch?.completedPieces ?? 0} pcs (${c.eligibleDozens ?? c.batch?.eligibleDozens ?? 0} dz @ Rs. ${c.ratePerDozen ?? c.batch?.ratePerDozen ?? 0}/dz) = Rs. ${c.chargeAmount || 0} | Status: ${(c.status || 'unpaid').toUpperCase()} (Paid: Rs. ${c.paidAmount || 0}, Bal: Rs. ${c.outstandingAmount || 0})`;
        doc.text(line);
      });
      if (charges.length > 12) {
        doc.text(`... and ${charges.length - 12} additional previous charges.`);
      }
    }

    doc.moveDown();
    doc.fillColor('#111827').fontSize(11).text('Cash Advances & Payout History', { underline: true });
    doc.fontSize(9).fillColor('#374151');
    doc.moveDown(0.3);

    if (payments.length === 0) {
      doc.text('No payment or advance records.');
    } else {
      payments.slice(0, 8).forEach((p, idx) => {
        const type = p.type === 'worker_advance' ? 'CASH ADVANCE' : 'STITCHING PAYOUT';
        const deductionText = p.advanceDeduction > 0 ? ` (Advance Deducted: Rs. ${p.advanceDeduction}, Net Cash: Rs. ${p.netPaid})` : '';
        const dStr = new Date(p.date).toLocaleDateString('en-IN');
        doc.text(`${idx + 1}. ${dStr} | ${type} (${p.paymentNumber}) | Amount: Rs. ${p.amount}${deductionText} | Method: ${p.method} | ${p.notes || '-'}`);
      });
      if (payments.length > 8) {
        doc.text(`... and ${payments.length - 8} more transactions.`);
      }
    }

    doc.moveDown(2);
    const sigY = Math.min(doc.y, 720);
    doc.fontSize(9).fillColor('#111827');
    doc.text('________________________________', 60, sigY);
    doc.text('Worker Signature / Thumb Impression', 60, sigY + 12);

    doc.text('________________________________', 340, sigY);
    doc.text('Authorized Factory Seal & Signature', 340, sigY + 12);
  });
});

exports.chargePayslip = asyncHandler(async (req, res) => {
  const charge = await StitchingCharge.findById(req.params.id)
    .populate('worker')
    .populate('company')
    .populate('order')
    .populate({
      path: 'batch',
      populate: ['company', 'order', 'worker']
    });
  if (!charge) throw new AppError('Stitching charge not found', 404);

  const payments = await Payment.find({ charge: charge._id }).sort({ date: -1 });

  const worker = charge.worker || charge.batch?.worker;
  const company = charge.company || charge.batch?.company;
  const order = charge.order || charge.batch?.order;
  const batch = charge.batch;

  const chargeNo = charge.chargeNumber || charge._id.toString();
  const workerName = worker?.name || 'Worker';
  const workerCode = worker?.workerId ? ` (${worker.workerId})` : '';
  const workerPhone = worker?.phone;
  const companyName = company?.name || 'Direct / Customer';
  const orderNumber = order?.orderNumber || '-';
  const batchNumber = batch?.batchNumber || '-';
  const completedPieces = charge.completedPieces ?? batch?.completedPieces ?? 0;
  const eligibleDozens = charge.eligibleDozens ?? batch?.eligibleDozens ?? 0;
  const incompleteDozenRule = charge.incompleteDozenRule || batch?.incompleteDozenRule || 'proportional';
  const ratePerDozen = charge.ratePerDozen ?? batch?.ratePerDozen ?? 0;
  const chargeAmount = toNumber(charge.chargeAmount);
  const paidAmount = toNumber(charge.paidAmount);
  const outstandingAmount = toNumber(charge.outstandingAmount);

  streamPdf(res, `Payslip-${chargeNo}.pdf`, (doc) => {
    header(doc, 'STITCHING PIECE-RATE PAYMENT VOUCHER', `Charge Ref: ${chargeNo}`);

    doc.fontSize(10).fillColor('#1f2937');
    doc.text(`Worker Name: ${workerName}${workerCode}`);
    if (workerPhone) doc.text(`Phone: ${workerPhone}`);
    doc.text(`Client Company: ${companyName}`);
    doc.text(`Order Number: ${orderNumber}`);
    doc.text(`Batch Reference: ${batchNumber}`);
    doc.moveDown();

    const boxY = doc.y;
    doc.rect(40, boxY, 515, 60).fillAndStroke('#eff6ff', '#3b82f6');
    doc.fillColor('#1e40af').fontSize(10);
    doc.text(`Completed Pieces: ${completedPieces} pieces`, 55, boxY + 10);
    doc.text(`Eligible Dozens: ${eligibleDozens} dozen (${incompleteDozenRule})`, 55, boxY + 24);
    doc.text(`Piece Rate: Rs. ${ratePerDozen} / dozen`, 55, boxY + 38);

    doc.text(`Total Charge Amount: Rs. ${chargeAmount}`, 310, boxY + 10);
    doc.text(`Total Amount Paid: Rs. ${paidAmount}`, 310, boxY + 24);
    doc.text(`Outstanding Balance: Rs. ${outstandingAmount}`, 310, boxY + 38);

    doc.y = boxY + 75;
    doc.moveDown(0.5);

    doc.fillColor('#111827').fontSize(11).text('Payment Disbursements', { underline: true });
    doc.fontSize(9).fillColor('#374151');
    doc.moveDown(0.3);

    if (payments.length === 0) {
      doc.text('No disbursements recorded yet for this charge.');
    } else {
      payments.forEach((p, idx) => {
        const dStr = p.date ? new Date(p.date).toLocaleDateString('en-IN') : '-';
        const ded = (p.advanceDeduction || 0) > 0 ? ` [Deducted Rs. ${p.advanceDeduction} advance, Net: Rs. ${p.netPaid || p.amount}]` : '';
        doc.text(`${idx + 1}. ${dStr} - Voucher ${p.paymentNumber || '-'} - Settled Rs. ${p.amount || 0}${ded} via ${p.method || 'Cash'}`);
      });
    }

    doc.moveDown(2);
    const sigY = Math.min(doc.y, 720);
    doc.fontSize(9).fillColor('#111827');
    doc.text('________________________________', 60, sigY);
    doc.text('Worker Signature / Thumb Impression', 60, sigY + 12);

    doc.text('________________________________', 340, sigY);
    doc.text('Authorized Factory Seal & Signature', 340, sigY + 12);
  });
});
