export const PIECES_PER_DOZEN = 12;
export const PACKING_PIECES_PER_UNIT = 10; // Business Rule: 10 pieces = 1 packing-rate unit

export type IncompleteDozenRule = 'proportional' | 'whole_dozen_only' | 'round_up';
export type PackingEntryMode = 'pieces' | 'dozens' | 'bulk';

export function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function round2(value: number): number {
  return Math.round((toNumber(value) + Number.EPSILON) * 100) / 100;
}

export function piecesToDozens(pieces: number): number {
  return toNumber(pieces) / PIECES_PER_DOZEN;
}

export function dozensToPieces(dozens: number): number {
  return Math.round(toNumber(dozens) * PIECES_PER_DOZEN);
}

export function formatDozenParts(pieces: number): string {
  const safe = Math.max(0, Math.round(toNumber(pieces)));
  const dz = Math.floor(safe / PIECES_PER_DOZEN);
  const rem = safe % PIECES_PER_DOZEN;
  if (rem === 0) return `${dz} dz`;
  if (dz === 0) return `${rem} pcs`;
  return `${dz} dz ${rem} pcs`;
}

export function calculateBundleTotal(bundles: number, piecesPerBundle: number): {
  bundles: number;
  piecesPerBundle: number;
  totalPieces: number;
  totalDozens: number;
} {
  const b = Math.max(0, toNumber(bundles));
  const ppb = Math.max(0, toNumber(piecesPerBundle));
  const totalPieces = Math.round(b * ppb);
  return {
    bundles: b,
    piecesPerBundle: ppb,
    totalPieces,
    totalDozens: round2(piecesToDozens(totalPieces))
  };
}

export function calculateEligibleDozens(
  completedPieces: number,
  rule: IncompleteDozenRule = 'proportional'
): number {
  const pieces = Math.max(0, toNumber(completedPieces));
  if (rule === 'whole_dozen_only') {
    return Math.floor(pieces / PIECES_PER_DOZEN);
  }
  if (rule === 'round_up') {
    return pieces === 0 ? 0 : Math.ceil(pieces / PIECES_PER_DOZEN);
  }
  return round2(pieces / PIECES_PER_DOZEN);
}

export function calculateStitchingPayment({
  completedPieces,
  ratePerDozen,
  rule = 'proportional'
}: {
  completedPieces: number;
  ratePerDozen: number;
  rule?: IncompleteDozenRule;
}) {
  const pieces = Math.max(0, toNumber(completedPieces));
  const rate = Math.max(0, toNumber(ratePerDozen));
  const rawDozens = pieces / PIECES_PER_DOZEN;
  const eligibleDozens =
    rule === 'whole_dozen_only'
      ? Math.floor(rawDozens)
      : rule === 'round_up'
        ? pieces === 0
          ? 0
          : Math.ceil(rawDozens)
        : rawDozens;

  const paymentAmount = round2(eligibleDozens * rate);
  return {
    completedPieces: pieces,
    completedDozens: round2(rawDozens),
    eligibleDozens: round2(eligibleDozens),
    ratePerDozen: rate,
    rule,
    paymentAmount
  };
}

/**
 * Packing Calculation Utility
 * Business rule: 10 pieces = 1 packing-rate unit.
 * Supports finalized dozens, bulk quantities, or direct piece counts.
 */
export function calculatePackingSummary({
  mode = 'pieces',
  pieces = 0,
  dozens = 0,
  bulkQuantity = 0,
  piecesPerPacket = 10,
  packetsPerBox = 12,
  packingRate = 0
}: {
  mode?: PackingEntryMode;
  pieces?: number;
  dozens?: number;
  bulkQuantity?: number;
  piecesPerPacket?: number;
  packetsPerBox?: number;
  packingRate?: number;
}) {
  let resolvedPieces = 0;
  if (mode === 'dozens') {
    resolvedPieces = Math.max(0, Math.round(toNumber(dozens) * PIECES_PER_DOZEN));
  } else if (mode === 'bulk') {
    resolvedPieces = Math.max(0, Math.round(toNumber(bulkQuantity)));
  } else {
    resolvedPieces = Math.max(0, Math.round(toNumber(pieces)));
  }

  const completedDozens = round2(resolvedPieces / PIECES_PER_DOZEN);
  const safePerPacket = Math.max(1, toNumber(piecesPerPacket, 10));
  const safePacketsPerBox = Math.max(1, toNumber(packetsPerBox, 12));

  const packetsCount = resolvedPieces > 0 ? Math.ceil(resolvedPieces / safePerPacket) : 0;
  const boxesCount = packetsCount > 0 ? Math.ceil(packetsCount / safePacketsPerBox) : 0;

  // 10 pieces = 1 packing-rate unit
  const packingUnits = round2(resolvedPieces / PACKING_PIECES_PER_UNIT);
  const rate = Math.max(0, toNumber(packingRate));
  const payableAmount = round2(packingUnits * rate);

  return {
    piecesPacked: resolvedPieces,
    completedDozens,
    bulkQuantity: mode === 'bulk' ? resolvedPieces : toNumber(bulkQuantity),
    packetsCount,
    boxesCount,
    packingUnits,
    packingRate: rate,
    payableAmount
  };
}

export function calculateProductionMetrics({
  totalPieces,
  completedPieces,
  rejectedPieces = 0,
  wastage = 0
}: {
  totalPieces: number;
  completedPieces: number;
  rejectedPieces?: number;
  wastage?: number;
}) {
  const total = Math.max(0, toNumber(totalPieces));
  const completed = Math.max(0, toNumber(completedPieces));
  const rejected = Math.max(0, toNumber(rejectedPieces));
  const waste = Math.max(0, toNumber(wastage));
  const pendingPieces = Math.max(0, total - completed - rejected);
  const completionPct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

  return {
    totalPieces: total,
    totalDozens: round2(piecesToDozens(total)),
    completedPieces: completed,
    completedDozens: round2(piecesToDozens(completed)),
    rejectedPieces: rejected,
    wastage: waste,
    pendingPieces,
    pendingDozens: round2(piecesToDozens(pendingPieces)),
    completionPct
  };
}
