import type { Animal, AnimalExit, AnimalSex } from '../domain/animal';
import { isSameDay } from '../domain/calendar';
import { projectWeightKg, type AnimalPerformance, type PerformanceStatus } from '../domain/performance';
import type { WeightCurvePoint } from '../domain/weight-curve';

// Read models handed to the UI, so it never computes business rules itself.

/** Who the animal is: shared by active and exited animals. */
export interface AnimalIdentity {
  readonly id: string;
  readonly tag: string;
  readonly rfid: string | null;
  readonly breed: string | null;
  readonly sex: AnimalSex | null;
  readonly origin: string | null;
  readonly entryDate: Date;
}

export interface AnimalOverview extends AnimalIdentity {
  readonly entryWeightKg: number;
  readonly previousWeightKg: number | null;
  readonly currentWeightKg: number;
  readonly expectedWeightKg: number;
  readonly projectedWeightTodayKg: number;
  readonly dailyGainKg: number | null;
  readonly lastWeighedAt: Date;
  /** Already through the chute today: the operator works through the ones still pending. */
  readonly weighedToday: boolean;
  readonly status: PerformanceStatus;
  /** One point per weighing day: also the weighing history shown in the animal's record. */
  readonly weightCurve: WeightCurvePoint[];
  /** Only a loading mistake (weighed on its entry day only) can be deleted; otherwise it is exited. */
  readonly deletable: boolean;
}

export interface ExitedAnimalOverview extends AnimalIdentity {
  readonly exit: AnimalExit;
  readonly entryWeightKg: number;
  readonly lastWeightKg: number;
  /** Its history stays readable after the exit, one point per weighing day. */
  readonly weightCurve: WeightCurvePoint[];
}

const toAnimalIdentity = (animal: Animal, performance: AnimalPerformance): AnimalIdentity => ({
  id: animal.id,
  tag: animal.tag,
  rfid: animal.rfid ?? null,
  breed: animal.breed ?? null,
  sex: animal.sex,
  origin: animal.origin ?? null,
  entryDate: performance.entryDate,
});

export function toAnimalOverview(
  animal: Animal,
  performance: AnimalPerformance,
  weightCurve: WeightCurvePoint[],
  context: { targetDailyGainKg: number; today: Date; deletable: boolean },
): AnimalOverview {
  return {
    ...toAnimalIdentity(animal, performance),
    entryWeightKg: performance.entryWeightKg,
    previousWeightKg: performance.previousWeightKg,
    currentWeightKg: performance.currentWeightKg,
    expectedWeightKg: performance.expectedWeightKg,
    projectedWeightTodayKg: projectWeightKg(performance, context.targetDailyGainKg, context.today),
    dailyGainKg: performance.periodDailyGainKg,
    lastWeighedAt: performance.lastWeighedAt,
    weighedToday: isSameDay(performance.lastWeighedAt, context.today),
    status: performance.status,
    weightCurve,
    deletable: context.deletable,
  };
}

export const toExitedAnimalOverview = (
  animal: Animal & { exit: AnimalExit },
  performance: AnimalPerformance,
  weightCurve: WeightCurvePoint[],
): ExitedAnimalOverview => ({
  ...toAnimalIdentity(animal, performance),
  exit: animal.exit,
  entryWeightKg: performance.entryWeightKg,
  lastWeightKg: performance.currentWeightKg,
  weightCurve,
});
