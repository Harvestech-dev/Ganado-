import { startOfDay } from './calendar';
import { assessPerformance, projectWeightKg } from './performance';
import type { Weighing } from './weighing';

// Catches weights that are probably typing mistakes (3390 instead of 339) before they are stored.
// The rule is a swappable policy: another strategy (e.g. a fixed kg range) is just another function.

export interface PlausibilityContext {
  /** What the animal should weigh today if it met the lot target. */
  readonly expectedWeightKg: number;
}

export interface PlausibilityVerdict {
  readonly plausible: boolean;
  readonly expectedWeightKg: number;
  /** Signed share of the expected weight: −0.2 means 20% below. */
  readonly deviation: number;
}

export type WeightPlausibilityPolicy = (weightKg: number, context: PlausibilityContext) => PlausibilityVerdict;

/** Absorbs floating point noise, so a weight exactly on the edge counts as inside. */
const EPSILON = 1e-9;

export const maxDeviationFromExpected =
  (maxDeviation: number): WeightPlausibilityPolicy =>
  (weightKg, { expectedWeightKg }) => {
    const deviation = (weightKg - expectedWeightKg) / expectedWeightKg;
    return { plausible: Math.abs(deviation) <= maxDeviation + EPSILON, expectedWeightKg, deviation };
  };

/**
 * Expected weight today, projected from the weighings taken before today. A weighing already taken today is
 * left out, so correcting it is checked against the same reference. Null for an animal weighed for the first time.
 */
export function referenceWeightKg(weighings: readonly Weighing[], targetDailyGainKg: number, today: Date): number | null {
  const earlier = weighings.filter((w) => w.weighedAt < startOfDay(today));
  if (earlier.length === 0) return null;
  return projectWeightKg(assessPerformance(earlier, targetDailyGainKg), targetDailyGainKg, today);
}
