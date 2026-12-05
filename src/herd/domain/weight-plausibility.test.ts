import { describe, expect, it } from 'vitest';
import { maxDeviationFromExpected, referenceWeightKg } from './weight-plausibility';
import type { Weighing } from './weighing';

const weighing = (id: string, weightKg: number, weighedAt: Date): Weighing => ({ id, animalId: 'a', weightKg, weighedAt });

describe('maxDeviationFromExpected', () => {
  const policy = maxDeviationFromExpected(0.15);

  it('accepts weights within the allowed deviation, edges included', () => {
    expect(policy(330, { expectedWeightKg: 330 }).plausible).toBe(true);
    expect(policy(379.5, { expectedWeightKg: 330 }).plausible).toBe(true);
    expect(policy(280.5, { expectedWeightKg: 330 }).plausible).toBe(true);
  });

  it('flags typos far from the expected weight and reports the signed deviation', () => {
    expect(policy(3300, { expectedWeightKg: 330 })).toEqual({ plausible: false, expectedWeightKg: 330, deviation: 9 });
    expect(policy(33, { expectedWeightKg: 330 })).toMatchObject({ plausible: false, deviation: -0.9 });
    expect(policy(380, { expectedWeightKg: 330 }).plausible).toBe(false);
  });
});

describe('referenceWeightKg', () => {
  const today = new Date(2026, 11, 2, 9, 30);

  it('projects the target gain from the last weighing before today', () => {
    const history = [weighing('w0', 300, new Date(2026, 10, 2)), weighing('w1', 320, new Date(2026, 10, 22))];

    expect(referenceWeightKg(history, 1, today)).toBe(330);
  });

  it('ignores a weighing already taken today, so a correction is checked against the same reference', () => {
    const history = [weighing('w1', 320, new Date(2026, 10, 22)), weighing('w2', 3300, new Date(2026, 11, 2, 8))];

    expect(referenceWeightKg(history, 1, today)).toBe(330);
  });

  it('has no reference for an animal weighed for the first time', () => {
    expect(referenceWeightKg([], 1, today)).toBeNull();
    expect(referenceWeightKg([weighing('w0', 300, new Date(2026, 11, 2, 7))], 1, today)).toBeNull();
  });
});
