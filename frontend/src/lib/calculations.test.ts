import { describe, expect, test } from 'vitest';
import {
  calculateBundleTotal,
  calculatePackingSummary,
  calculateProductionMetrics,
  calculateStitchingPayment,
  dozensToPieces,
  piecesToDozens
} from './calculations';

describe('PATEX ERP calculation utilities', () => {
  test('converts pieces and dozens accurately', () => {
    expect(piecesToDozens(120)).toBe(10);
    expect(dozensToPieces(10)).toBe(120);
  });

  test('calculates bundle totals', () => {
    const res = calculateBundleTotal(12, 50);
    expect(res.totalPieces).toBe(600);
    expect(res.totalDozens).toBe(50);
  });

  test('calculates stitching payments across incomplete-dozen rules', () => {
    const prop = calculateStitchingPayment({ completedPieces: 18, ratePerDozen: 60, rule: 'proportional' });
    expect(prop.paymentAmount).toBe(90);

    const whole = calculateStitchingPayment({ completedPieces: 18, ratePerDozen: 60, rule: 'whole_dozen_only' });
    expect(whole.paymentAmount).toBe(60);

    const up = calculateStitchingPayment({ completedPieces: 18, ratePerDozen: 60, rule: 'round_up' });
    expect(up.paymentAmount).toBe(120);
  });

  test('applies 10 pieces = 1 packing-rate unit rule in dozens and bulk modes', () => {
    // 10 dozens = 120 pieces = 12 packing units. At ₹8/unit => ₹96
    const dozPack = calculatePackingSummary({
      mode: 'dozens',
      dozens: 10,
      piecesPerPacket: 10,
      packetsPerBox: 6,
      packingRate: 8
    });
    expect(dozPack.piecesPacked).toBe(120);
    expect(dozPack.packingUnits).toBe(12);
    expect(dozPack.packetsCount).toBe(12);
    expect(dozPack.boxesCount).toBe(2);
    expect(dozPack.payableAmount).toBe(96);

    // Bulk 250 pieces = 25 packing units. At ₹5.5/unit => ₹137.5
    const bulkPack = calculatePackingSummary({
      mode: 'bulk',
      bulkQuantity: 250,
      packingRate: 5.5
    });
    expect(bulkPack.piecesPacked).toBe(250);
    expect(bulkPack.packingUnits).toBe(25);
    expect(bulkPack.payableAmount).toBe(137.5);
  });

  test('calculates production pending and completion percentage', () => {
    const metrics = calculateProductionMetrics({
      totalPieces: 500,
      completedPieces: 360,
      rejectedPieces: 20,
      wastage: 5
    });
    expect(metrics.pendingPieces).toBe(120);
    expect(metrics.completionPct).toBe(72);
  });
});
