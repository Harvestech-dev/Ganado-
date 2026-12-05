import { describe, expect, it } from 'vitest';
import { assessPerformance } from './performance';
import { summarizeLot } from './lot-summary';
import type { Weighing } from './weighing';

const history = (animalId: string, ...weights: number[]): Weighing[] =>
  weights.map((weightKg, i) => ({ id: `${animalId}-${i}`, animalId, weightKg, weighedAt: new Date(2026, 10, 1 + i * 10) }));

describe('summarizeLot', () => {
  it('aggregates weights, period gains and animals needing attention', () => {
    const summary = summarizeLot([
      assessPerformance(history('a', 300, 320, 330), 1), // 1.0 kg/day -> excellent
      assessPerformance(history('b', 300, 310, 315), 1), // 0.5 kg/day -> critical
      assessPerformance(history('c', 300), 1), // entry only -> no gain yet
    ], 1);

    expect(summary).toEqual({
      headCount: 3,
      averageWeightKg: 315,
      averageDailyGainKg: 0.75,
      totalGainKg: 45,
      attentionCount: 1,
      averageStatus: 'warning', // 0.75 kg/day is 75% of the 1 kg/day target
    });
  });

  it('returns zeros for an empty lot instead of NaN', () => {
    expect(summarizeLot([], 1)).toEqual({
      headCount: 0,
      averageWeightKg: 0,
      averageDailyGainKg: 0,
      totalGainKg: 0,
      attentionCount: 0,
      averageStatus: 'insufficient-data',
    });
  });
});
