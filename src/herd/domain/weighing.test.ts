import { describe, expect, it } from 'vitest';
import { InvalidWeightError, createWeighing } from './weighing';

const props = { id: 'w1', animalId: 'TR-101', weighedAt: new Date(2026, 11, 2) };

describe('createWeighing', () => {
  it('creates a weighing with a positive weight', () => {
    expect(createWeighing({ ...props, weightKg: 338 })).toEqual({ ...props, weightKg: 338 });
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])('rejects invalid weight %d', (weightKg) => {
    expect(() => createWeighing({ ...props, weightKg })).toThrow(InvalidWeightError);
  });
});
