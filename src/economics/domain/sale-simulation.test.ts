import { describe, expect, it } from 'vitest';
import {
  InvalidSimulationError,
  breakEvenDailyGainKg,
  marginCurve,
  saleScenario,
  simulateSale,
  type SaleSimulationInput,
} from './sale-simulation';

// Defaults of the reference prototype: 338 kg, 0.72 kg/day, $4.000 today -> $3.920 in 30 days,
// $1.800 per head per day, 3.5% sale expenses.
const input = (overrides: Partial<SaleSimulationInput> = {}): SaleSimulationInput => ({
  weightKg: 338,
  dailyGainKg: 0.72,
  priceTodayPerKg: 4000,
  priceIn30DaysPerKg: 3920,
  dailyCostPerHead: 1800,
  saleExpensesPct: 3.5,
  ...overrides,
});

describe('saleScenario', () => {
  it('values selling today net of sale expenses', () => {
    const today = saleScenario(input(), 0);

    expect(today).toMatchObject({ days: 0, projectedWeightKg: 338, pricePerKg: 4000, feedCost: 0, incrementalMargin: 0 });
    expect(today.netSaleValue).toBeCloseTo(1_304_680, 6);
  });

  it('projects weight, price and feed cost when keeping the animal 30 more days', () => {
    const scenario = saleScenario(input(), 30);

    expect(scenario.projectedWeightKg).toBeCloseTo(359.6);
    expect(scenario.pricePerKg).toBe(3920);
    expect(scenario.feedCost).toBe(54000);
    expect(scenario.incrementalMargin).toBeCloseTo(1614.88, 2);
  });

  it('moves the price linearly between today and the 30-day estimate', () => {
    expect(saleScenario(input(), 15).pricePerKg).toBe(3960);
  });
});

describe('breakEvenDailyGainKg', () => {
  it('accounts for the value the current kilos lose when the price drops', () => {
    // The reference prototype showed 0.48 kg/day here because it ignored that loss.
    expect(breakEvenDailyGainKg(input(), 30)).toBeCloseTo(0.7058, 4);
  });

  it.each([15, 30, 45])('leaves zero incremental margin after %d days', (days) => {
    const atBreakEven = input({ dailyGainKg: breakEvenDailyGainKg(input(), days) });
    expect(saleScenario(atBreakEven, days).incrementalMargin).toBeCloseTo(0, 6);
  });
});

describe('simulateSale', () => {
  it('recommends keeping the animal when a later sale earns more', () => {
    const result = simulateSale(input());

    expect(result.scenarios.map((s) => s.days)).toEqual([0, 15, 30]);
    expect(result.best.days).toBe(30);
    expect(result.breakEvenDailyGainKg).toBeCloseTo(0.7058, 4);
  });

  it('recommends selling today when every later sale loses money', () => {
    expect(simulateSale(input({ dailyGainKg: 0.5 })).best.days).toBe(0);
  });

  it.each<[string, Partial<SaleSimulationInput>]>([
    ['zero weight', { weightKg: 0 }],
    ['zero price today', { priceTodayPerKg: 0 }],
    ['negative future price', { priceIn30DaysPerKg: -1 }],
    ['negative daily cost', { dailyCostPerHead: -1 }],
    ['sale expenses of 100%', { saleExpensesPct: 100 }],
    ['non-numeric gain', { dailyGainKg: Number.NaN }],
  ])('rejects %s', (_case, overrides) => {
    expect(() => simulateSale(input(overrides))).toThrow(InvalidSimulationError);
  });

  it('accepts an animal that is losing weight', () => {
    expect(simulateSale(input({ dailyGainKg: -0.2 })).best.days).toBe(0);
  });
});

describe('marginCurve', () => {
  it('returns the incremental margin for every day up to the horizon', () => {
    const curve = marginCurve(input(), 45);

    expect(curve).toHaveLength(46);
    expect(curve[0]).toMatchObject({ days: 0, incrementalMargin: 0 });
    expect(curve[30].incrementalMargin).toBeCloseTo(1614.88, 2);
  });
});
