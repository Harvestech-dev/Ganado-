import { describe, expect, it } from 'vitest';
import { formatKg, formatWeight } from './format';

describe('formatWeight', () => {
  it('shows a measured weight with its half kilo, using a decimal comma', () => {
    expect(formatWeight(338.5)).toBe('338,5 kg');
    expect(formatWeight(338)).toBe('338 kg');
    expect(formatWeight(null)).toBe('—');
  });
});

describe('formatKg', () => {
  it('keeps rounding averages and projections to whole kilos', () => {
    expect(formatKg(332.27)).toBe('332 kg');
  });
});
