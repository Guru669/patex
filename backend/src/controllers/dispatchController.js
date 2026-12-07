const Dispatch = require('../models/Dispatch');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { nextCodedId } = require('../utils/ids');
const { pagination, sortBy, dateRange } = require('../utils/query');
const { writeAudit } = require('../services/audit');
const { refreshOrderProgress } = require('../services/orderProgress');
const { piecesToDozens, toNumber } = require('../utils/quantities');
const {
  streamPdf,
  header,
  drawEnterpriseHeader,
  drawPartyDetails,
  drawTable,
  drawReceivingSummary,
  drawDualSignatures
} = require('../services/pdf');
const { fileMeta } = require('../middleware/upload');

exports.list = asyncHandler(async (req, res) => {
  const { skip, limit, page } = pagination(req.query);
  const filter = { ...dateRange(req.query, 'dispatchDate') };
  if (req.query.company) filter.company = req.query.company;
  if (req.query.order) filter.order = req.query.order;
  const [items, total] = await Promise.all([
    Dispatch.find(filter)
      .populate('company', 'name companyCode city area phone contactPerson email')
      .populate('order', 'orderNumber')
      .sort(sortBy(req.query))
      .skip(skip)
      .limit(limit),
    Dispatch.countDocuments(filter)
  ]);
  res.json({ items, total, page, limit });
});

exports.create = asyncHandler(async (req, res) => {
  const order = await refreshOrderProgress(req.body.order);
  if (['Draft', 'Cancelled'].includes(order.status)) throw new AppError('Order is not eligible for dispatch');
  const pieces = toNumber(req.body.pieces);
  if (pieces <= 0) throw new AppError('Dispatch quantity must be greater than zero');
  const ready = Math.max(0, toNumber(order.quantities.packedPieces) - toNumber(order.quantities.dispatchedPieces));
  if (pieces > ready) throw new AppError(`Only ${ready} packed pieces are available for dispatch`);
  const dispatch = await Dispatch.create({
    dispatchNumber: await nextCodedId('dispatch', 'DSP'),
    company: order.company,
    order: order._id,
    dispatchDate: req.body.dispatchDate || new Date(),
    pieces,
    dozens: piecesToDozens(pieces),
    packages: toNumber(req.body.packages),
    challanNumber: req.body.challanNumber,
    transport: req.body.transport,
    vehicle: req.body.vehicle,
    recipient: req.body.recipient,
    notes: req.body.notes,
    attachments: fileMeta(req.files)
  });
  await refreshOrderProgress(order._id);
  await writeAudit(req, { action: 'create', entity: 'Dispatch', entityId: dispatch._id, after: dispatch.toObject() });
  res.status(201).json(await dispatch.populate(['company', 'order']));
});

exports.challan = asyncHandler(async (req, res) => {
  const dispatch = await Dispatch.findById(req.params.id)
    .populate('company')
    .populate('order');
  if (!dispatch) throw new AppError('Dispatch not found', 404);

  streamPdf(res, `${dispatch.challanNumber || dispatch.dispatchNumber}.pdf`, (doc) => {
    drawEnterpriseHeader(doc, {
      title: 'Delivery Challan',
      docNumber: dispatch.challanNumber || dispatch.dispatchNumber,
      date: dispatch.dispatchDate
    });

    drawPartyDetails(doc, {
      partyName: dispatch.company?.name || 'Customer',
      address: [dispatch.company?.area, dispatch.company?.city].filter(Boolean).join(', ') || '-',
      phone: dispatch.company?.phone || '-',
      extraLeft: [
        `Company Code: ${dispatch.company?.companyCode || '-'}`,
        `Target Order: ${dispatch.order?.orderNumber || '-'}`
      ],
      extraRight: [
        { label: 'Challan No.', value: dispatch.challanNumber || dispatch.dispatchNumber, highlight: true },
        { label: 'Transport', value: dispatch.transport || 'Direct Handover' },
        { label: 'Vehicle No.', value: dispatch.vehicle || '-' }
      ]
    });

    const columns = [
      { key: 'challan', title: 'Challan No.', width: 85, align: 'center' },
      { key: 'quality', title: 'Quality / Product Specification', width: 170 },
      { key: 'size', title: 'Size', width: 45, align: 'center' },
      { key: 'boxes', title: 'Box', width: 45, align: 'right' },
      { key: 'freshLoose', title: 'Fresh Loose', width: 55, align: 'center' },
      { key: 'seconds', title: 'Seconds', width: 45, align: 'center' },
      { key: 'pieces', title: 'Pieces', width: 45, align: 'right' },
      { key: 'dozens', title: 'Dozens', width: 35, align: 'right' }
    ];

    const pieces = dispatch.pieces || 0;
    const dozens = dispatch.dozens || Number((pieces / 12).toFixed(1));
    const boxes = dispatch.packages || 0;

    const rows = [
      {
        challan: dispatch.challanNumber || dispatch.dispatchNumber,
        quality: `${dispatch.order?.product || 'Garments'}${dispatch.order?.orderNumber ? ` (PO: ${dispatch.order.orderNumber})` : ''}`,
        size: 'Standard',
        boxes: boxes ? String(boxes) : '1',
        freshLoose: '—',
        seconds: '—',
        pieces: pieces.toLocaleString('en-IN'),
        dozens: dozens.toFixed(1)
      }
    ];

    drawTable(doc, {
      columns,
      rows,
      totals: {
        challan: '',
        quality: 'TOTAL OUTBOUND DISPATCH',
        size: '',
        boxes: String(boxes),
        freshLoose: '—',
        seconds: '—',
        pieces: `${pieces.toLocaleString('en-IN')} pcs`,
        dozens: `${dozens.toFixed(1)} dz`
      }
    });

    drawReceivingSummary(doc, [
      { label: 'Fresh Box', value: boxes ? `${boxes} Boxes` : '—' },
      { label: 'Fresh Loose', value: '—' },
      { label: 'Seconds', value: '—' },
      { label: 'Total Volume', value: `${dozens.toFixed(1)} Dozen (${pieces.toLocaleString('en-IN')} Pcs)` }
    ]);

    if (dispatch.notes || dispatch.recipient) {
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#475569').text('DISPATCH / DELIVERY NOTES:');
      const noteText = [
        dispatch.recipient ? `Received / Handed over to: ${dispatch.recipient}` : null,
        dispatch.notes ? dispatch.notes : null
      ].filter(Boolean).join(' | ');
      doc.fontSize(8.5).font('Helvetica').fillColor('#1e293b').text(noteText, { width: 525 });
      doc.moveDown(1);
    }

    drawDualSignatures(doc, "Party's Signature", 'For SRI PALANI ANDAVAR TEX');
  });
});

exports.share = asyncHandler(async (req, res) => {
  const dispatch = await Dispatch.findById(req.params.id).populate('company').populate('order');
  if (!dispatch) throw new AppError('Dispatch not found', 404);

  const rawPhone = dispatch.company?.phone || '';
  const digitsOnly = rawPhone.replace(/[^0-9]/g, '');
  // Format international number (default to India +91 if 10 digits)
  const phone = digitsOnly.length === 10 ? `91${digitsOnly}` : digitsOnly;
  const pieces = dispatch.pieces || 0;
  const dozens = dispatch.dozens || (pieces / 12).toFixed(1);
  const dateStr = new Date(dispatch.dispatchDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const message = [
    `*PATEX GARMENTS - OUTBOUND DISPATCH NOTICE*`,
    `----------------------------------------`,
    `*Client Enterprise:* ${dispatch.company?.name || 'Valued Client'}`,
    `*Challan No:* ${dispatch.challanNumber || dispatch.dispatchNumber}`,
    `*Order No:* ${dispatch.order?.orderNumber || '-'}`,
    `*Date:* ${dateStr}`,
    ``,
    `*Dispatched Quantity:* ${dozens} Dozens (${pieces.toLocaleString()} Pcs)`,
    `*Cartons / Packages:* ${dispatch.packages || 0} carton(s)`,
    `*Transport:* ${dispatch.transport || 'Direct Handover'}`,
    dispatch.vehicle ? `*Vehicle Reg No:* ${dispatch.vehicle}` : null,
    dispatch.recipient ? `*Handed over to:* ${dispatch.recipient}` : null,
    dispatch.notes ? `*Notes:* ${dispatch.notes}` : null,
    ``,
    `Your goods have been dispatched from our manufacturing unit.`,
    `----------------------------------------`,
    `PATEX Garments Manufacturing System`
  ].filter(Boolean).join('\n');

  res.json({
    dispatchId: dispatch._id,
    dispatchNumber: dispatch.dispatchNumber,
    challanNumber: dispatch.challanNumber,
    phone,
    rawPhone,
    recipientName: dispatch.company?.contactPerson || dispatch.company?.name || '',
    message,
    whatsappUrl: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : `https://wa.me/?text=${encodeURIComponent(message)}`,
    smsUrl: `sms:${phone}?body=${encodeURIComponent(message)}`
  });
});

exports.remove = asyncHandler(async (req, res) => {
  const Dispatch = require('../models/Dispatch');
  const dispatch = await Dispatch.findById(req.params.id);
  if (!dispatch) throw new AppError('Dispatch not found', 404);
  const before = dispatch.toObject();
  await Dispatch.findByIdAndDelete(req.params.id);
  await writeAudit(req, { action: 'delete', entity: 'Dispatch', entityId: req.params.id, before });
  res.json({ message: 'Dispatch deleted successfully' });
});
