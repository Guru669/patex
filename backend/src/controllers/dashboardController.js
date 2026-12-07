const Company = require('../models/Company');
const Order = require('../models/Order');
const Material = require('../models/Material');
const MaterialReceipt = require('../models/MaterialReceipt');
const StitchingBatch = require('../models/StitchingBatch');
const StitchingCharge = require('../models/StitchingCharge');
const PackingBatch = require('../models/PackingBatch');
const Dispatch = require('../models/Dispatch');
const Payment = require('../models/Payment');
const InventoryTransaction = require('../models/InventoryTransaction');
const asyncHandler = require('../utils/asyncHandler');
const { toNumber, piecesToDozens } = require('../utils/quantities');

function getPeriodStartDate(period) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (period === 'today') {
    return start;
  }
  if (period === '7d') {
    start.setDate(start.getDate() - 7);
    return start;
  }
  if (period === '30d') {
    start.setDate(start.getDate() - 30);
    return start;
  }
  if (period === 'this_month') {
    start.setDate(1);
    return start;
  }
  return null; // 'all' or default
}

exports.get = asyncHandler(async (req, res) => {
  const period = req.query.period || 'all';
  const periodStart = getPeriodStartDate(period);

  const [
    companies,
    orders,
    materials,
    receipts,
    batches,
    charges,
    packs,
    dispatches,
    payments,
    recentTxns
  ] = await Promise.all([
    Company.find(),
    Order.find().populate('company', 'name companyCode city area'),
    Material.find({ status: 'active' }),
    MaterialReceipt.find({ status: 'confirmed' }).populate('company', 'name companyCode'),
    StitchingBatch.find({ status: { $ne: 'cancelled' } }).populate('worker', 'name code'),
    StitchingCharge.find(),
    PackingBatch.find(),
    Dispatch.find().populate('company', 'name companyCode').populate('order', 'orderNumber product'),
    Payment.find().populate('company', 'name companyCode').populate('worker', 'name code'),
    InventoryTransaction.find().sort({ createdAt: -1 }).limit(10).populate('material', 'name code').populate('company', 'name')
  ]);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const now = new Date();

  // Filter helper
  const inPeriod = (date) => (!periodStart ? true : new Date(date) >= periodStart);
  const isToday = (date) => new Date(date) >= todayStart;

  // 1. INVENTORY INTELLIGENCE
  let boxesReceivedToday = 0;
  let piecesReceivedToday = 0;
  let boxesReceivedPeriod = 0;
  let piecesReceivedPeriod = 0;

  receipts.forEach((r) => {
    const isRcvToday = isToday(r.receiptDate);
    const isRcvPeriod = inPeriod(r.receiptDate);
    (r.items || []).forEach((item) => {
      const boxes = toNumber(item.bundles);
      const pcs = toNumber(item.totalPieces) || (toNumber(item.bundles) * (toNumber(item.piecesPerBundle) || 1));
      if (isRcvToday) {
        boxesReceivedToday += boxes;
        piecesReceivedToday += pcs;
      }
      if (isRcvPeriod) {
        boxesReceivedPeriod += boxes;
        piecesReceivedPeriod += pcs;
      }
    });
  });

  let boxesDispatchedToday = 0;
  let piecesDispatchedToday = 0;
  let boxesDispatchedPeriod = 0;
  let piecesDispatchedPeriod = 0;

  dispatches.forEach((d) => {
    const isDispToday = isToday(d.dispatchDate);
    const isDispPeriod = inPeriod(d.dispatchDate);
    const boxes = toNumber(d.packages);
    const pcs = toNumber(d.pieces);
    if (isDispToday) {
      boxesDispatchedToday += boxes;
      piecesDispatchedToday += pcs;
    }
    if (isDispPeriod) {
      boxesDispatchedPeriod += boxes;
      piecesDispatchedPeriod += pcs;
    }
  });

  const totalPhysicalPieces = materials.reduce((s, m) => s + toNumber(m.onHand), 0);
  const totalAllocatedPieces = materials.reduce((s, m) => s + toNumber(m.allocated), 0);
  const lowStockMaterials = materials
    .filter((m) => toNumber(m.onHand) <= toNumber(m.minStock))
    .map((m) => ({
      id: m._id,
      code: m.code,
      name: m.name,
      category: m.category,
      onHand: m.onHand,
      minStock: m.minStock,
      unit: m.unit,
      shortage: Math.max(0, toNumber(m.minStock) - toNumber(m.onHand))
    }));

  const damagedPieces = batches.reduce((s, b) => s + toNumber(b.rejectedPieces), 0);

  // 2. ORDER INTELLIGENCE
  const periodOrders = orders.filter((o) => inPeriod(o.orderDate));
  const orderedPiecesAll = orders.reduce((s, o) => s + toNumber(o.quantities?.orderedPieces), 0);
  const dispatchedPiecesAll = dispatches.reduce((s, d) => s + toNumber(d.pieces), 0);
  const pendingPiecesAll = Math.max(0, orderedPiecesAll - dispatchedPiecesAll);

  const orderedPiecesPeriod = periodOrders.reduce((s, o) => s + toNumber(o.quantities?.orderedPieces), 0);

  let ordersDueToday = 0;
  let overdueOrders = 0;
  let partiallyFulfilledOrders = 0;
  let ordersAwaitingStock = 0;

  const totalPackedPieces = packs.reduce((s, p) => s + toNumber(p.piecesPacked), 0);
  const unallocatedFinished = Math.max(0, totalPackedPieces - dispatchedPiecesAll);

  orders.forEach((o) => {
    if (['Completed', 'Cancelled'].includes(o.status)) return;
    const dispatched = toNumber(o.quantities?.dispatchedPieces);
    const ordered = toNumber(o.quantities?.orderedPieces);
    if (dispatched > 0 && dispatched < ordered) {
      partiallyFulfilledOrders++;
    }
    if (o.expectedDeliveryDate) {
      const due = new Date(o.expectedDeliveryDate);
      if (due < todayStart) {
        overdueOrders++;
      } else if (due <= new Date(todayStart.getTime() + 86400000 - 1)) {
        ordersDueToday++;
      }
    }
    const needed = Math.max(0, ordered - dispatched);
    if (needed > unallocatedFinished) {
      ordersAwaitingStock++;
    }
  });

  // 3. COMPANY INTELLIGENCE
  const supplierIds = new Set(receipts.map((r) => String(r.company?._id || r.company)));
  const customerIds = new Set([
    ...orders.map((o) => String(o.company?._id || o.company)),
    ...dispatches.map((d) => String(d.company?._id || d.company))
  ]);

  const activeSuppliers = companies.filter((c) => supplierIds.has(String(c._id)) && c.status === 'active').length;
  const activeCustomers = companies.filter((c) => customerIds.has(String(c._id)) && c.status === 'active').length;

  // Demand ranking by company
  const companyDemandMap = {};
  orders.forEach((o) => {
    const cId = String(o.company?._id || o.company);
    const cName = o.company?.name || 'Unknown Company';
    if (!companyDemandMap[cId]) {
      companyDemandMap[cId] = {
        id: cId,
        name: cName,
        code: o.company?.companyCode || '',
        orderedPieces: 0,
        dispatchedPieces: 0,
        orderCount: 0,
        pendingOrders: 0
      };
    }
    companyDemandMap[cId].orderedPieces += toNumber(o.quantities?.orderedPieces);
    companyDemandMap[cId].orderCount += 1;
    if (!['Completed', 'Cancelled'].includes(o.status)) {
      companyDemandMap[cId].pendingOrders += 1;
    }
  });

  dispatches.forEach((d) => {
    const cId = String(d.company?._id || d.company);
    if (companyDemandMap[cId]) {
      companyDemandMap[cId].dispatchedPieces += toNumber(d.pieces);
    }
  });

  const topDemandCompanies = Object.values(companyDemandMap)
    .sort((a, b) => b.orderedPieces - a.orderedPieces)
    .slice(0, 6)
    .map((c) => ({
      ...c,
      orderedDozens: piecesToDozens(c.orderedPieces),
      pendingDozens: piecesToDozens(Math.max(0, c.orderedPieces - c.dispatchedPieces)),
      fulfillmentRate: c.orderedPieces > 0 ? Math.round((c.dispatchedPieces / c.orderedPieces) * 100) : 0
    }));

  const companiesWithPendingOrders = Object.values(companyDemandMap).filter((c) => c.pendingOrders > 0).length;

  // 4. FINANCIAL INTELLIGENCE
  const orderValueTotal = orders.reduce((sum, o) => {
    return (
      sum +
      (o.lines || []).reduce((lSum, l) => lSum + toNumber(l.pieces) * toNumber(l.rate || 0), 0)
    );
  }, 0);

  const clientPaymentsTotal = payments
    .filter((p) => p.type === 'client_receipt')
    .reduce((s, p) => s + toNumber(p.amount), 0);

  const customerOutstanding = Math.max(0, orderValueTotal - clientPaymentsTotal);

  const stitchingChargesTotal = charges.reduce((s, c) => s + toNumber(c.chargeAmount), 0);
  const stitchingOutstanding = charges.reduce((s, c) => s + toNumber(c.outstandingAmount), 0);

  const periodPayments = payments.filter((p) => inPeriod(p.date));
  const periodExpenses = periodPayments
    .filter((p) => p.type === 'expense')
    .reduce((s, p) => s + toNumber(p.amount), 0);

  const periodPurchases = periodPayments
    .filter((p) => ['stitching', 'expense', 'worker_advance'].includes(p.type))
    .reduce((s, p) => s + toNumber(p.amount), 0);

  const periodSales = periodOrders.reduce((sum, o) => {
    return (
      sum +
      (o.lines || []).reduce((lSum, l) => lSum + toNumber(l.pieces) * toNumber(l.rate || 0), 0)
    );
  }, 0);

  // 5. REAL STOCK MOVEMENT TIMELINE (Last 14 days or period)
  const timelineDays = 14;
  const movementMap = {};
  for (let i = timelineDays - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().slice(5, 10); // MM-DD
    movementMap[dateKey] = {
      date: dateKey,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      inward: 0,
      outward: 0,
      stitched: 0
    };
  }

  receipts.forEach((r) => {
    const dKey = new Date(r.receiptDate).toISOString().slice(5, 10);
    if (movementMap[dKey]) {
      const pcs = (r.items || []).reduce(
        (s, it) => s + (toNumber(it.totalPieces) || toNumber(it.bundles) * (toNumber(it.piecesPerBundle) || 1)),
        0
      );
      movementMap[dKey].inward += pcs;
    }
  });

  dispatches.forEach((d) => {
    const dKey = new Date(d.dispatchDate).toISOString().slice(5, 10);
    if (movementMap[dKey]) {
      movementMap[dKey].outward += toNumber(d.pieces);
    }
  });

  batches.forEach((b) => {
    const dKey = new Date(b.issueDate || b.createdAt).toISOString().slice(5, 10);
    if (movementMap[dKey]) {
      movementMap[dKey].stitched += toNumber(b.completedPieces);
    }
  });

  packs.forEach((p) => {
    const dKey = new Date(p.packingDate || p.createdAt).toISOString().slice(5, 10);
    if (movementMap[dKey]) {
      movementMap[dKey].packed = (movementMap[dKey].packed || 0) + toNumber(p.piecesPacked);
    }
  });

  const stockMovementData = Object.values(movementMap).map((row) => ({
    ...row,
    packed: row.packed || 0
  }));

  // 6. UPCOMING CRITICAL DEADLINES
  const upcomingDeadlines = orders
    .filter((o) => o.expectedDeliveryDate && !['Completed', 'Cancelled'].includes(o.status))
    .sort((a, b) => new Date(a.expectedDeliveryDate) - new Date(b.expectedDeliveryDate))
    .slice(0, 6)
    .map((o) => ({
      id: o._id,
      orderNumber: o.orderNumber,
      company: o.company?.name || 'Unknown',
      deliveryDate: o.expectedDeliveryDate,
      isOverdue: new Date(o.expectedDeliveryDate) < todayStart,
      isDueToday:
        new Date(o.expectedDeliveryDate) >= todayStart &&
        new Date(o.expectedDeliveryDate) <= new Date(todayStart.getTime() + 86400000 - 1),
      orderedDozens: piecesToDozens(o.quantities?.orderedPieces),
      dispatchedDozens: piecesToDozens(o.quantities?.dispatchedPieces),
      status: o.status
    }));

  // Production pipeline counts
  const orderStatusCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  // 7. TRUNKS ERP SUMMARY (Today's production, Bundles received, Pending stitching/packing, Material stock, Recent activities)
  const stitchedTodayPieces = batches
    .filter((b) => isToday(b.updatedAt || b.issueDate))
    .reduce((s, b) => s + toNumber(b.completedPieces), 0);
  const packedTodayPieces = packs
    .filter((p) => isToday(p.packingDate || p.createdAt))
    .reduce((s, p) => s + toNumber(p.piecesPacked), 0);
  const todaysProductionPieces = stitchedTodayPieces;

  const totalBundlesReceived = receipts.reduce(
    (sum, r) => sum + (r.items || []).reduce((s, it) => s + toNumber(it.bundles), 0),
    0
  );
  const totalFabricPiecesReceived = receipts.reduce(
    (sum, r) =>
      sum +
      (r.items || []).reduce(
        (s, it) => s + (toNumber(it.totalPieces) || toNumber(it.bundles) * (toNumber(it.piecesPerBundle) || 1) || toNumber(it.quantity)),
        0
      ),
    0
  );

  const completedPiecesTotal = batches.reduce((s, b) => s + toNumber(b.completedPieces), 0);
  const pendingStitchingPieces = batches.reduce((s, b) => s + Math.max(0, toNumber(b.pendingPieces)), 0);
  const pendingPackingPieces = Math.max(0, completedPiecesTotal - totalPackedPieces);

  const packingPayableTotal = packs.reduce((s, p) => s + toNumber(p.payableAmount), 0);
  const packingPaidTotal = packs.reduce((s, p) => s + toNumber(p.paidAmount), 0);

  const categoryStockMap = {};
  materials.forEach((m) => {
    const cat = m.category || 'other';
    if (!categoryStockMap[cat]) {
      categoryStockMap[cat] = { category: cat, onHand: 0, allocated: 0, available: 0, count: 0, lowCount: 0 };
    }
    const onHand = toNumber(m.onHand);
    const alloc = toNumber(m.allocated);
    categoryStockMap[cat].onHand += onHand;
    categoryStockMap[cat].allocated += alloc;
    categoryStockMap[cat].available += Math.max(0, onHand - alloc);
    categoryStockMap[cat].count += 1;
    if (onHand <= toNumber(m.minStock)) categoryStockMap[cat].lowCount += 1;
  });

  const recentActivities = [
    ...receipts.slice(0, 5).map((r) => ({
      id: `rcv-${r._id}`,
      type: 'receipt',
      title: `Received ${r.receiptNumber} (${r.company?.name || 'Dollar'})`,
      subtitle: `${(r.items || []).reduce((s, it) => s + toNumber(it.bundles), 0)} bundles · ${(r.items || []).reduce((s, it) => s + toNumber(it.totalPieces || it.quantity), 0)} pcs`,
      date: r.receiptDate || r.createdAt,
      status: r.status
    })),
    ...batches.slice(0, 5).map((b) => ({
      id: `stb-${b._id}`,
      type: 'stitching',
      title: `Stitching ${b.batchNumber} (${b.worker?.name || 'Worker'})`,
      subtitle: `${toNumber(b.completedPieces)} / ${toNumber(b.issuedPieces)} pcs completed`,
      date: b.updatedAt || b.issueDate,
      status: b.status
    })),
    ...packs.slice(0, 5).map((p) => ({
      id: `pkg-${p._id}`,
      type: 'packing',
      title: `Packing ${p.packingNumber}`,
      subtitle: `${toNumber(p.piecesPacked)} pcs (${piecesToDozens(p.piecesPacked).toFixed(1)} doz)`,
      date: p.packingDate || p.createdAt,
      status: p.paymentStatus || 'packed'
    })),
    ...payments.slice(0, 5).map((p) => ({
      id: `pay-${p._id}`,
      type: 'payment',
      title: `Payment ${p.paymentNumber} (${p.type})`,
      subtitle: `₹${toNumber(p.amount).toLocaleString('en-IN')} · ${p.worker?.name || p.company?.name || p.method}`,
      date: p.date || p.createdAt,
      status: p.type
    }))
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);

  res.json({
    period,
    erpSummary: {
      todaysProductionPieces,
      todaysProductionDozens: piecesToDozens(todaysProductionPieces),
      packedTodayPieces,
      totalBundlesReceived,
      totalFabricPiecesReceived,
      pendingStitchingPieces,
      pendingStitchingDozens: piecesToDozens(pendingStitchingPieces),
      pendingPackingPieces,
      pendingPackingDozens: piecesToDozens(pendingPackingPieces),
      completedPieces: completedPiecesTotal,
      completedDozens: piecesToDozens(completedPiecesTotal),
      totalPackedPieces,
      totalPackedDozens: piecesToDozens(totalPackedPieces),
      packingPayableTotal,
      packingPaidTotal,
      packingOutstanding: Math.max(0, packingPayableTotal - packingPaidTotal),
      materialStockByCategory: Object.values(categoryStockMap),
      materialsList: materials.slice(0, 8).map((m) => ({
        id: m._id,
        name: m.name,
        category: m.category,
        unit: m.unit,
        onHand: toNumber(m.onHand),
        minStock: toNumber(m.minStock),
        available: Math.max(0, toNumber(m.onHand) - toNumber(m.allocated)),
        lowStock: toNumber(m.onHand) <= toNumber(m.minStock)
      })),
      recentActivities
    },
    inventoryIntelligence: {
      boxesReceivedToday,
      dozensReceivedToday: piecesToDozens(piecesReceivedToday),
      piecesReceivedToday,
      boxesReceivedPeriod,
      dozensReceivedPeriod: piecesToDozens(piecesReceivedPeriod),
      piecesReceivedPeriod,
      boxesDispatchedToday,
      dozensDispatchedToday: piecesToDozens(piecesDispatchedToday),
      piecesDispatchedToday,
      boxesDispatchedPeriod,
      dozensDispatchedPeriod: piecesToDozens(piecesDispatchedPeriod),
      piecesDispatchedPeriod,
      currentPhysicalPieces: totalPhysicalPieces,
      allocatedPieces: totalAllocatedPieces,
      availablePieces: Math.max(0, totalPhysicalPieces - totalAllocatedPieces),
      lowStockMaterials,
      damagedPieces,
      totalValuation: totalPhysicalPieces * 45
    },
    companyIntelligence: {
      totalCompanies: companies.length,
      activeCompanies: companies.filter((c) => c.status === 'active').length,
      activeSuppliers,
      activeCustomers,
      companiesWithPendingOrders,
      topDemandCompanies
    },
    orderIntelligence: {
      totalOrders: orders.length,
      orderedPieces: orderedPiecesAll,
      orderedDozens: piecesToDozens(orderedPiecesAll),
      dispatchedPieces: dispatchedPiecesAll,
      dispatchedDozens: piecesToDozens(dispatchedPiecesAll),
      pendingPieces: pendingPiecesAll,
      pendingDozens: piecesToDozens(pendingPiecesAll),
      readyToDispatchPieces: Math.max(0, totalPackedPieces - dispatchedPiecesAll),
      readyToDispatchDozens: piecesToDozens(Math.max(0, totalPackedPieces - dispatchedPiecesAll)),
      ordersDueToday,
      overdueOrders,
      partiallyFulfilledOrders,
      ordersAwaitingStock,
      pipelineStatus: orderStatusCounts
    },
    financialIntelligence: {
      salesTurnover: periodSales,
      purchasesTurnover: periodPurchases,
      expensesPeriod: periodExpenses,
      customerOutstanding,
      supplierOutstanding: stitchingOutstanding,
      stitchingChargesTotal,
      stitchingOutstanding
    },
    stockMovementData,
    upcomingDeadlines,
    recentTransactions: recentTxns,
    // Backward compatibility for existing UI
    totals: {
      companies: companies.length,
      activeCompanies: companies.filter((c) => c.status === 'active').length,
      orders: orders.length,
      pendingOrders: orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status)).length,
      orderedPieces: orderedPiecesAll,
      orderedDozens: piecesToDozens(orderedPiecesAll),
      receipts: receipts.length,
      stitchedPieces: completedPiecesTotal,
      packedPieces: totalPackedPieces,
      dispatchedPieces: dispatchedPiecesAll,
      pendingPieces: pendingPiecesAll,
      readyToDispatch: Math.max(0, totalPackedPieces - dispatchedPiecesAll),
      stitchingCharges: stitchingChargesTotal,
      stitchingOutstanding
    }
  });
});
