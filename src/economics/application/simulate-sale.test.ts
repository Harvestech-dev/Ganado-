import { describe, expect, it } from 'vitest';
import { simulateSaleUseCase } from './simulate-sale';

const input = {
  weightKg: 338,
  dailyGainKg: 0.72,
  priceTodayPerKg: 4000,
  priceIn30DaysPerKg: 3920,
  dailyCostPerHead: 1800,
  saleExpensesPct: 3.5,
};

describe('simulateSaleUseCase', () => {
  it('scales the best margin to the number of heads and returns the margin curve up to 45 days', () => {
    const result = simulateSaleUseCase({ ...input, headCount: 30 });

    expect(result.best.days).toBe(30);
    expect(result.headCount).toBe(30);
    expect(result.bestMarginForAllHeads).toBeCloseTo(1614.88 * 30, 1);
    expect(result.marginCurve).toHaveLength(46);
  });

  it('rejects a head count below one', () => {
    expect(() => simulateSaleUseCase({ ...input, headCount: 0 })).toThrow();
  });
});
