import { describe, expect, it } from 'vitest';
import { formatDecimal, parseDecimal } from './number';

describe('parseDecimal', () => {
  it('accepts a comma or a dot as decimal separator', () => {
    expect(parseDecimal('341,5')).toBe(341.5);
    expect(parseDecimal('341.5')).toBe(341.5);
    expect(parseDecimal('341,')).toBe(341);
  });

  it('returns NaN for empty or non numeric text', () => {
    expect(parseDecimal('')).toBeNaN();
    expect(parseDecimal('  ')).toBeNaN();
    expect(parseDecimal('abc')).toBeNaN();
  });
});

describe('formatDecimal', () => {
  it('uses a decimal comma, no thousands separator and drops trailing zeros', () => {
    expect(formatDecimal(1234.5, 1)).toBe('1234,5');
    expect(formatDecimal(15.000000000000002, 1)).toBe('15');
    expect(formatDecimal(1.25, 2)).toBe('1,25');
  });
});
