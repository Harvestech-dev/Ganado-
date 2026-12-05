import type { Animal } from '../domain/animal';
import { projectWeightKg, type AnimalPerformance, type PerformanceStatus } from '../domain/performance';
import type { WeightCurvePoint } from '../domain/weight-curve';

/** Read model handed to the UI, so it never computes business rules itself. */
export interface AnimalOverview {
  readonly id: string;
  readonly tag: string;
  readonly breed: string | null;
  readonly entryWeightKg: number;
  readonly previousWeightKg: number | null;
  readonly currentWeightKg: number;
  readonly expectedWeightKg: number;
  readonly projectedWeightTodayKg: number;
  readonly dailyGainKg: number | null;
  readonly lastWeighedAt: Date;
  readonly status: PerformanceStatus;
  readonly weightCurve: WeightCurvePoint[];
}

export function toAnimalOverview(
  animal: Animal,
  performance: AnimalPerformance,
  weightCurve: WeightCurvePoint[],
  targetDailyGainKg: number,
  today: Date,
): AnimalOverview {
  return {
    id: animal.id,
    tag: animal.tag,
    breed: animal.breed ?? null,
    entryWeightKg: performance.entryWeightKg,
    previousWeightKg: performance.previousWeightKg,
    currentWeightKg: performance.currentWeightKg,
    expectedWeightKg: performance.expectedWeightKg,
    projectedWeightTodayKg: projectWeightKg(performance, targetDailyGainKg, today),
    dailyGainKg: performance.periodDailyGainKg,
    lastWeighedAt: performance.lastWeighedAt,
    status: performance.status,
    weightCurve,
  };
}
