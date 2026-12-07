import { describe, expect, test } from 'vitest';
import { money, errorMessage } from './format';

describe('format helpers', () => {
  test('formats currency without inventing values', () => {
    expect(money(600, '₹')).toContain('600.00');
    expect(money(null)).toBe('—');
  });

  test('reads server validation messages', () => {
    expect(errorMessage({ response: { data: { message: 'Insufficient stock' } } })).toBe('Insufficient stock');
  });
});
