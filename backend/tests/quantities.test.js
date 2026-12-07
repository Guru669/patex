const {
  calculateStitchingCharge,
  eligibleDozens,
  piecesToDozens
} = require('../src/utils/quantities');

describe('stitching per-dozen calculation', () => {
  test('example: 120 pieces at 60 per dozen is 600', () => {
    const result = calculateStitchingCharge({
      completedPieces: 120,
      ratePerDozen: 60,
      rule: 'proportional'
    });
    expect(result.equivalentDozens).toBe(10);
    expect(result.stitchingCharge).toBe(600);
  });

  test('proportional pays incomplete dozens exactly', () => {
    const result = calculateStitchingCharge({
      completedPieces: 18,
      ratePerDozen: 60,
      rule: 'proportional'
    });
    expect(result.eligibleDozens).toBe(1.5);
    expect(result.stitchingCharge).toBe(90);
  });

  test('whole-dozen-only ignores leftover pieces', () => {
    expect(eligibleDozens(18, 'whole_dozen_only')).toBe(1);
    const result = calculateStitchingCharge({
      completedPieces: 18,
      ratePerDozen: 60,
      rule: 'whole_dozen_only'
    });
    expect(result.stitchingCharge).toBe(60);
  });

  test('round_up uses the next dozen', () => {
    const result = calculateStitchingCharge({
      completedPieces: 18,
      ratePerDozen: 60,
      rule: 'round_up'
    });
    expect(result.eligibleDozens).toBe(2);
    expect(result.stitchingCharge).toBe(120);
  });

  test('pieces to dozens is exact', () => {
    expect(piecesToDozens(12)).toBe(1);
    expect(piecesToDozens(6)).toBe(0.5);
  });
});
