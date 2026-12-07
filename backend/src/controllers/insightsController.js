const Order = require('../models/Order');
const Material = require('../models/Material');
const MaterialReceipt = require('../models/MaterialReceipt');
const StitchingBatch = require('../models/StitchingBatch');
const StitchingCharge = require('../models/StitchingCharge');
const PackingBatch = require('../models/PackingBatch');
const Dispatch = require('../models/Dispatch');
const Company = require('../models/Company');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');
const { toNumber, piecesToDozens } = require('../utils/quantities');

exports.getInsights = asyncHandler(async (_req, res) => {
  const [
    materials,
    orders,
    companies,
    dispatches,
    receipts,
    batches,
    charges,
    payments,
    packs
  ] = await Promise.all([
    Material.find({ status: 'active' }),
    Order.find().populate('company', 'name companyCode city'),
    Company.find({ status: 'active' }),
    Dispatch.find().populate('company', 'name companyCode'),
    MaterialReceipt.find({ status: 'confirmed' }),
    StitchingBatch.find({ status: { $ne: 'cancelled' } }).populate('worker', 'name code'),
    StitchingCharge.find(),
    Payment.find().populate('company', 'name companyCode'),
    PackingBatch.find()
  ]);

  const insights = [];
  const now = new Date();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  // 1. RULE: Products with low or critical declining stock
  const lowStock = materials.filter((m) => toNumber(m.onHand) <= toNumber(m.minStock));
  if (lowStock.length > 0) {
    const names = lowStock.map((m) => `${m.name} (${m.onHand} ${m.unit} on hand vs min ${m.minStock})`).join(', ');
    insights.push({
      id: 'low-stock-alert',
      category: 'Inventory',
      severity: 'critical',
      title: `${lowStock.length} Material${lowStock.length > 1 ? 's' : ''} Operating Below Minimum Safety Stock`,
      whatHappened: `${lowStock.length} active material items have depleted to or below threshold reserves. Critical items include: ${names}.`,
      underlyingFigures: {
        totalDepletedItems: lowStock.length,
        totalActiveMaterials: materials.length,
        depletionRatePercent: Math.round((lowStock.length / materials.length) * 100)
      },
      periodAnalysed: 'Current Real-Time On-Hand Balance',
      whyItMatters: 'Stock depletion halts cutting and stitching lines, causing worker idle time and compounding late shipment penalties.',
      recommendedAction: 'Issue immediate Goods Receipt (GRN) or trigger client material delivery request.',
      link: '/inventory'
    });
  }

  // 2. RULE: Stock Insufficient for Confirmed Orders
  const pendingOrders = orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status));
  const totalPendingPieces = pendingOrders.reduce((sum, o) => {
    return sum + Math.max(0, toNumber(o.quantities?.orderedPieces) - toNumber(o.quantities?.dispatchedPieces));
  }, 0);

  const totalFinishedGoodsReady = Math.max(
    0,
    packs.reduce((s, p) => s + toNumber(p.piecesPacked), 0) - dispatches.reduce((s, d) => s + toNumber(d.pieces), 0)
  );

  if (totalPendingPieces > totalFinishedGoodsReady) {
    const shortagePieces = totalPendingPieces - totalFinishedGoodsReady;
    insights.push({
      id: 'stock-shortage-confirmed-orders',
      category: 'Order Fulfilment',
      severity: 'warning',
      title: 'Finished Goods Deficit Against Confirmed Client Commitments',
      whatHappened: `Confirmed orders require ${piecesToDozens(totalPendingPieces)} dozens (${totalPendingPieces.toLocaleString()} pcs), but ready packed inventory is only ${piecesToDozens(totalFinishedGoodsReady)} dozens (${totalFinishedGoodsReady.toLocaleString()} pcs).`,
      underlyingFigures: {
        pendingDemandDozens: piecesToDozens(totalPendingPieces),
        availablePackedDozens: piecesToDozens(totalFinishedGoodsReady),
        netProductionShortageDozens: piecesToDozens(shortagePieces)
      },
      periodAnalysed: 'Active Order Backlog',
      whyItMatters: 'Failure to stitch and pack the remaining shortage will delay outbound challans and affect dispatch schedules.',
      recommendedAction: 'Expedite open stitching batches and advance inspection in finishing & packing.',
      link: '/orders'
    });
  }

  // 3. RULE: Orders at Risk of Late Fulfilment (Due within 3 days or Overdue)
  const threeDaysAhead = new Date(todayStart.getTime() + 3 * 86400000);
  const overdueOrImminent = pendingOrders.filter((o) => {
    if (!o.expectedDeliveryDate) return false;
    const due = new Date(o.expectedDeliveryDate);
    return due <= threeDaysAhead;
  });

  if (overdueOrImminent.length > 0) {
    const overdueCount = overdueOrImminent.filter((o) => new Date(o.expectedDeliveryDate) < todayStart).length;
    insights.push({
      id: 'delivery-deadline-risk',
      category: 'Delivery Timeline',
      severity: overdueCount > 0 ? 'critical' : 'warning',
      title: `${overdueOrImminent.length} Production Order${overdueOrImminent.length > 1 ? 's' : ''} Overdue or Due Within 72 Hours`,
      whatHappened: `${overdueCount} orders have passed delivery commitment dates, and ${overdueOrImminent.length - overdueCount} are due within 3 days. Affected orders: ${overdueOrImminent.slice(0, 4).map((o) => o.orderNumber).join(', ')}.`,
      underlyingFigures: {
        overdueCount,
        dueSoonCount: overdueOrImminent.length - overdueCount,
        totalAtRiskDozens: piecesToDozens(
          overdueOrImminent.reduce((s, o) => s + Math.max(0, toNumber(o.quantities?.orderedPieces) - toNumber(o.quantities?.dispatchedPieces)), 0)
        )
      },
      periodAnalysed: 'Immediate 72-Hour Horizon',
      whyItMatters: 'Late dispatches disrupt client retail restocking schedules and damage manufacturing trust.',
      recommendedAction: 'Prioritize packing and prepare outbound transport challans immediately.',
      link: '/orders'
    });
  }

  // 4. RULE: Companies with High Demand Concentration
  const companyVolumes = {};
  pendingOrders.forEach((o) => {
    const cId = String(o.company?._id || o.company);
    const cName = o.company?.name || 'Client';
    const pending = Math.max(0, toNumber(o.quantities?.orderedPieces) - toNumber(o.quantities?.dispatchedPieces));
    if (!companyVolumes[cId]) {
      companyVolumes[cId] = { id: cId, name: cName, pieces: 0 };
    }
    companyVolumes[cId].pieces += pending;
  });

  const rankedCompanies = Object.values(companyVolumes).sort((a, b) => b.pieces - a.pieces);
  if (rankedCompanies.length > 0 && totalPendingPieces > 0) {
    const topClient = rankedCompanies[0];
    const concentration = Math.round((topClient.pieces / totalPendingPieces) * 100);
    if (concentration >= 30) {
      insights.push({
        id: 'client-concentration-risk',
        category: 'Client Portfolio',
        severity: concentration >= 50 ? 'warning' : 'opportunity',
        title: `High Demand Concentration: ${topClient.name} Holds ${concentration}% of Production Backlog`,
        whatHappened: `Client enterprise ${topClient.name} accounts for ${piecesToDozens(topClient.pieces)} dozens out of ${piecesToDozens(totalPendingPieces)} total pending dozens.`,
        underlyingFigures: {
          clientPendingDozens: piecesToDozens(topClient.pieces),
          totalPendingDozens: piecesToDozens(totalPendingPieces),
          concentrationSharePercent: concentration
        },
        periodAnalysed: 'Active Order Backlog',
        whyItMatters: 'Production output and operational risk are heavily indexed to a single buyer. Smooth execution is mission-critical.',
        recommendedAction: `Inspect dedicated stitching batches and coordinate partial dispatches with ${topClient.name}.`,
        link: `/companies/${topClient.id}`
      });
    }
  }

  // 5. RULE: Frequently Ordered Styles & Sizes
  const sizeMap = {};
  orders.forEach((o) => {
    (o.lines || []).forEach((l) => {
      const key = `${l.size || 'Standard'} / ${l.style || "Men's Trunks"}`;
      sizeMap[key] = (sizeMap[key] || 0) + toNumber(l.pieces);
    });
  });

  const topStyles = Object.entries(sizeMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  if (topStyles.length > 0) {
    const [leaderName, leaderPieces] = topStyles[0];
    insights.push({
      id: 'fast-moving-sizes',
      category: 'Product Intelligence',
      severity: 'opportunity',
      title: `Dominant Production SKU: ${leaderName}`,
      whatHappened: `Size/Style configuration "${leaderName}" leads historical demand with ${piecesToDozens(leaderPieces)} dozens (${leaderPieces.toLocaleString()} pieces) ordered.`,
      underlyingFigures: {
        topSKUVolumeDozens: piecesToDozens(leaderPieces),
        rank1: `${leaderName} (${piecesToDozens(leaderPieces)} doz)`,
        rank2: topStyles[1] ? `${topStyles[1][0]} (${piecesToDozens(topStyles[1][1])} doz)` : 'N/A'
      },
      periodAnalysed: 'Cumulative Order History',
      whyItMatters: 'Standardizing cutting patterns and buffer fabric for this dominant SKU yields significant economies of scale.',
      recommendedAction: 'Ensure adequate pre-cut fabric bundles and bulk elastic inventory for this specification.',
      link: '/orders'
    });
  }

  // 6. RULE: Outstanding Customer Receivables requiring attention
  const orderValueTotal = orders.reduce((sum, o) => {
    return sum + (o.lines || []).reduce((lSum, l) => lSum + toNumber(l.pieces) * toNumber(l.rate || 0), 0);
  }, 0);

  const clientPaymentsTotal = payments
    .filter((p) => p.type === 'client_receipt')
    .reduce((s, p) => s + toNumber(p.amount), 0);

  const netReceivables = Math.max(0, orderValueTotal - clientPaymentsTotal);
  if (netReceivables > 0) {
    insights.push({
      id: 'receivables-attention',
      category: 'Financial Health',
      severity: netReceivables > 100000 ? 'warning' : 'info',
      title: `Uncollected Customer Receivables: ₹${netReceivables.toLocaleString('en-IN')}`,
      whatHappened: `Total invoiced order turnover is ₹${orderValueTotal.toLocaleString('en-IN')}, with recorded collections of ₹${clientPaymentsTotal.toLocaleString('en-IN')}, leaving ₹${netReceivables.toLocaleString('en-IN')} pending.`,
      underlyingFigures: {
        grossTurnoverINR: orderValueTotal,
        collectedINR: clientPaymentsTotal,
        outstandingBalanceINR: netReceivables
      },
      periodAnalysed: 'All Recorded Commercial Transactions',
      whyItMatters: 'Uncollected balances tie up operating working capital needed for workforce wages and factory overheads.',
      recommendedAction: 'Review customer statements in Payments and issue payment reminders against dispatched orders.',
      link: '/payments'
    });
  }

  // 7. RULE: Unpaid Stitching Charges (Workforce Payroll)
  const totalStitchingCharges = charges.reduce((s, c) => s + toNumber(c.chargeAmount), 0);
  const outstandingStitching = charges.reduce((s, c) => s + toNumber(c.outstandingAmount), 0);

  if (outstandingStitching > 0) {
    insights.push({
      id: 'workforce-payroll-payable',
      category: 'Workforce Operations',
      severity: outstandingStitching > 25000 ? 'warning' : 'info',
      title: `Pending Workforce Stitching Wages: ₹${outstandingStitching.toLocaleString('en-IN')}`,
      whatHappened: `Factory stitching register shows ₹${outstandingStitching.toLocaleString('en-IN')} in approved piece-rate dues pending worker payment.`,
      underlyingFigures: {
        totalApprovedChargesINR: totalStitchingCharges,
        outstandingWagesINR: outstandingStitching,
        workerCount: batches.length
      },
      periodAnalysed: 'Current Stitching Batches Ledger',
      whyItMatters: 'Prompt weekly stitching wage disbursement maintains worker trust and high floor retention in Tiruppur units.',
      recommendedAction: 'Disburse eligible dozen payments through Workforce Payroll.',
      link: '/stitching-payments'
    });
  }

  // 8. RULE: Quality & Wastage Inspection (Rejection rate)
  const totalCompletedPieces = batches.reduce((s, b) => s + toNumber(b.completedPieces), 0);
  const totalRejectedPieces = batches.reduce((s, b) => s + toNumber(b.rejectedPieces), 0);
  if (totalCompletedPieces > 0) {
    const rejectionRate = ((totalRejectedPieces / (totalCompletedPieces + totalRejectedPieces)) * 100).toFixed(1);
    insights.push({
      id: 'stitching-quality-yield',
      category: 'Quality Control',
      severity: Number(rejectionRate) > 3.0 ? 'warning' : 'opportunity',
      title: `Factory Floor Stitching Yield: ${(100 - Number(rejectionRate)).toFixed(1)}% First-Pass Rate`,
      whatHappened: `Across ${batches.length} stitching batches, ${totalCompletedPieces.toLocaleString()} pieces passed inspection with ${totalRejectedPieces.toLocaleString()} pieces rejected (${rejectionRate}% defect rate).`,
      underlyingFigures: {
        passedPieces: totalCompletedPieces,
        rejectedPieces: totalRejectedPieces,
        defectRatePercent: Number(rejectionRate)
      },
      periodAnalysed: 'Active Stitching Production Batches',
      whyItMatters: 'Keeping rejections under 2% protects fabric bundle margins and prevents dozen shortfalls in packing.',
      recommendedAction: Number(rejectionRate) > 3.0 ? 'Inspect thread tension and needle maintenance on worker machines.' : 'Maintain current quality standards and machine calibration.',
      link: '/stitching'
    });
  }

  res.json({
    generatedAt: now.toISOString(),
    totalInsights: insights.length,
    criticalCount: insights.filter((i) => i.severity === 'critical').length,
    warningCount: insights.filter((i) => i.severity === 'warning').length,
    opportunityCount: insights.filter((i) => i.severity === 'opportunity').length,
    insights
  });
});
