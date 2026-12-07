const Order = require('../models/Order');
const MaterialReceipt = require('../models/MaterialReceipt');
const StitchingBatch = require('../models/StitchingBatch');
const PackingBatch = require('../models/PackingBatch');
const Dispatch = require('../models/Dispatch');
const { toNumber, piecesToDozens } = require('../utils/quantities');
const AppError = require('../utils/AppError');

function deriveStatus(order, qty, previousStatus) {
  if (previousStatus === 'Cancelled') return 'Cancelled';
  if (previousStatus === 'Draft') return 'Draft';
  const ordered = qty.orderedPieces;
  const received = qty.materialReceivedPieces;
  const stitched = qty.stitchedPieces;
  const packed = qty.packedPieces;
  const dispatched = qty.dispatchedPieces;

  if (ordered > 0 && dispatched >= ordered) return 'Completed';
  if (dispatched > 0 && dispatched < ordered) return 'Partially Dispatched';
  if (packed > 0 && packed >= Math.max(stitched, 0) && stitched > 0 && dispatched === 0) {
    return packed >= ordered || packed >= stitched ? 'Ready for Dispatch' : 'Partially Completed';
  }
  if (stitched > 0 && stitched < ordered) return 'Partially Completed';
  if (received > 0 || stitched > 0 || packed > 0) return 'In Production';
  return previousStatus === 'Confirmed' ? 'Confirmed' : previousStatus;
}

async function refreshOrderProgress(orderId) {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found', 404);

  const orderedPieces = order.lines.reduce((sum, line) => sum + toNumber(line.pieces), 0);

  const receipts = await MaterialReceipt.find({ order: order._id, status: 'confirmed' });
  const materialReceivedPieces = receipts.reduce((sum, receipt) => {
    return (
      sum +
      receipt.items.reduce((s, item) => s + toNumber(item.totalPieces || item.quantity), 0)
    );
  }, 0);

  const batches = await StitchingBatch.find({ order: order._id, status: { $ne: 'cancelled' } });
  const stitchedPieces = batches.reduce((sum, b) => sum + toNumber(b.completedPieces), 0);

  const packs = await PackingBatch.find({ order: order._id });
  const packedPieces = packs.reduce((sum, p) => sum + toNumber(p.piecesPacked), 0);

  const dispatches = await Dispatch.find({ order: order._id });
  const dispatchedPieces = dispatches.reduce((sum, d) => sum + toNumber(d.pieces), 0);

  const quantities = {
    orderedPieces,
    materialReceivedPieces,
    stitchedPieces,
    packedPieces,
    dispatchedPieces
  };

  order.quantities = quantities;
  if (order.status !== 'Cancelled' && order.status !== 'Draft') {
    order.status = deriveStatus(order, quantities, order.status);
  }
  await order.save();
  return order;
}

function summarizeOrder(order) {
  const q = order.quantities || {};
  return {
    ...q,
    pendingPieces: Math.max(0, toNumber(q.orderedPieces) - toNumber(q.dispatchedPieces)),
    readyToDispatch: Math.max(0, toNumber(q.packedPieces) - toNumber(q.dispatchedPieces)),
    orderedDozens: piecesToDozens(q.orderedPieces),
    dispatchedDozens: piecesToDozens(q.dispatchedPieces)
  };
}

module.exports = { refreshOrderProgress, summarizeOrder, deriveStatus };
