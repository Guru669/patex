const PIECES_PER_DOZEN = 12;

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function roundMoney(value) {
  return Math.round((toNumber(value) + Number.EPSILON) * 100) / 100;
}

function piecesToDozens(pieces) {
  return toNumber(pieces) / PIECES_PER_DOZEN;
}

function dozensToPieces(dozens) {
  return toNumber(dozens) * PIECES_PER_DOZEN;
}

const INCOMPLETE_DOZEN_RULES = ['proportional', 'whole_dozen_only', 'round_up'];

function eligibleDozens(completedPieces, rule = 'proportional') {
  const pieces = toNumber(completedPieces);
  if (pieces < 0) {
    throw new Error('Completed pieces cannot be negative');
  }
  if (rule === 'whole_dozen_only') {
    return Math.floor(pieces / PIECES_PER_DOZEN);
  }
  if (rule === 'round_up') {
    return pieces === 0 ? 0 : Math.ceil(pieces / PIECES_PER_DOZEN);
  }
  return pieces / PIECES_PER_DOZEN;
}

function calculateStitchingCharge({ completedPieces, ratePerDozen, rule = 'proportional' }) {
  if (!INCOMPLETE_DOZEN_RULES.includes(rule)) {
    throw new Error(`Unknown incomplete-dozen rule: ${rule}`);
  }
  const pieces = toNumber(completedPieces);
  const rate = toNumber(ratePerDozen);
  if (rate < 0) {
    throw new Error('Rate per dozen cannot be negative');
  }
  const dozens = eligibleDozens(pieces, rule);
  const charge = roundMoney(dozens * rate);
  return {
    completedPieces: pieces,
    equivalentDozens: pieces / PIECES_PER_DOZEN,
    eligibleDozens: dozens,
    ratePerDozen: rate,
    rule,
    stitchingCharge: charge,
    formula:
      rule === 'proportional'
        ? '(Completed pieces ÷ 12) × rate per dozen'
        : rule === 'whole_dozen_only'
          ? 'floor(Completed pieces ÷ 12) × rate per dozen'
          : 'ceil(Completed pieces ÷ 12) × rate per dozen'
  };
}

function assertNonNegativeStock(current, delta, label = 'stock') {
  const next = toNumber(current) + toNumber(delta);
  if (next < -0.000001) {
    const err = new Error(`Insufficient ${label}. Available: ${current}, requested change: ${delta}`);
    err.status = 400;
    throw err;
  }
  return next;
}

const PACKING_PIECES_PER_UNIT = 10;

function calculatePackingCharge({ piecesPacked, packingRate, piecesPerUnit = PACKING_PIECES_PER_UNIT }) {
  const pieces = toNumber(piecesPacked);
  const rate = toNumber(packingRate);
  const perUnit = toNumber(piecesPerUnit, PACKING_PIECES_PER_UNIT) || PACKING_PIECES_PER_UNIT;
  if (pieces < 0) throw new Error('Packed pieces cannot be negative');
  if (rate < 0) throw new Error('Packing rate cannot be negative');
  const packingUnits = roundMoney(pieces / perUnit);
  const payableAmount = roundMoney(packingUnits * rate);
  return {
    piecesPacked: pieces,
    dozensPacked: piecesToDozens(pieces),
    piecesPerUnit: perUnit,
    packingUnits,
    packingRate: rate,
    payableAmount
  };
}

module.exports = {
  PIECES_PER_DOZEN,
  PACKING_PIECES_PER_UNIT,
  INCOMPLETE_DOZEN_RULES,
  toNumber,
  roundMoney,
  piecesToDozens,
  dozensToPieces,
  eligibleDozens,
  calculateStitchingCharge,
  calculatePackingCharge,
  assertNonNegativeStock
};
