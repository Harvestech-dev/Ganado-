import { describe, expect, it } from 'vitest';
import { weightCurve } from './weight-curve';
import type { Weighing } from './weighing';

const w = (animalId: string, day: number, weightKg: number, hour = 8): Weighing => ({
  id: `${animalId}-${day}-${hour}`,
  animalId,
  weightKg,
  weighedAt: new Date(2026, 10, day, hour),
});

describe('weightCurve', () => {
  it('plots each real weighing of one animal against the weight expected from its entry', () => {
    expect(weightCurve([[w('a', 1, 300), w('a', 16, 312), w('a', 30, 330)]], 1)).toEqual([
      { date: new Date(2026, 10, 1), averageWeightKg: 300, expectedWeightKg: 300, weighedCount: 1 },
      { date: new Date(2026, 10, 16), averageWeightKg: 312, expectedWeightKg: 315, weighedCount: 1 },
      { date: new Date(2026, 10, 30), averageWeightKg: 330, expectedWeightKg: 329, weighedCount: 1 },
    ]);
  });

  it('averages a lot per weighing day, comparing only the animals weighed that day', () => {
    const curve = weightCurve(
      [
        [w('a', 1, 300), w('a', 11, 310)],
        [w('b', 1, 320), w('b', 11, 326)],
        [w('c', 1, 280)], // not weighed on day 11 yet
      ],
      1,
    );

    expect(curve).toEqual([
      { date: new Date(2026, 10, 1), averageWeightKg: 300, expectedWeightKg: 300, weighedCount: 3 },
      { date: new Date(2026, 10, 11), averageWeightKg: 318, expectedWeightKg: 320, weighedCount: 2 },
    ]);
  });

  it('uses the later weighing when an animal was weighed twice the same day', () => {
    const curve = weightCurve([[w('a', 1, 300), w('a', 11, 390, 8), w('a', 11, 310, 9)]], 1);

    expect(curve[1]).toMatchObject({ averageWeightKg: 310, weighedCount: 1 });
  });

  it('is empty without weighings', () => {
    expect(weightCurve([], 1)).toEqual([]);
  });
});
