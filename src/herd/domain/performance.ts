import { calendarDaysBetween, dailyHistory } from './calendar';
import type { Weighing } from './weighing';

export type PerformanceStatus = 'excellent' | 'ok' | 'warning' | 'critical' | 'insufficient-data';

export interface AnimalPerformance {
  /** Day of the entry weighing: the animal's entry date. */
  readonly entryDate: Date;
  readonly entryWeightKg: number;
  readonly previousWeightKg: number | null;
  readonly currentWeightKg: number;
  readonly lastWeighedAt: Date;
  readonly daysOnFeed: number;
  /** Gain between the previous and the last weighing: reacts faster than gain since entry. */
  readonly periodDailyGainKg: number | null;
  /** What the animal should weigh at its last weighing if it had met the target. */
  readonly expectedWeightKg: number;
  readonly status: PerformanceStatus;
}

/** Minimum share of the target daily gain required for each status, best first. */
const STATUS_THRESHOLDS: ReadonlyArray<[PerformanceStatus, number]> = [
  ['excellent', 1],
  ['ok', 0.85],
  ['warning', 0.7],
];

export function classify(dailyGainKg: number | null, targetDailyGainKg: number): PerformanceStatus {
  if (dailyGainKg === null) return 'insufficient-data';
  const ratio = dailyGainKg / targetDailyGainKg;
  return STATUS_THRESHOLDS.find(([, min]) => ratio >= min)?.[0] ?? 'critical';
}

export function assessPerformance(weighings: readonly Weighing[], targetDailyGainKg: number): AnimalPerformance {
  const history = dailyHistory(weighings);
  const entry = history[0];
  const current = history[history.length - 1];
  if (!entry || !current) throw new Error('An animal needs at least its entry weighing to assess performance.');

  const previous = history.length > 1 ? history[history.length - 2] : null;
  const periodDays = previous ? calendarDaysBetween(previous.weighedAt, current.weighedAt) : 0;
  const periodDailyGainKg = previous ? (current.weightKg - previous.weightKg) / periodDays : null;

  return {
    entryDate: entry.weighedAt,
    entryWeightKg: entry.weightKg,
    previousWeightKg: previous?.weightKg ?? null,
    currentWeightKg: current.weightKg,
    lastWeighedAt: current.weighedAt,
    daysOnFeed: calendarDaysBetween(entry.weighedAt, current.weighedAt),
    periodDailyGainKg,
    expectedWeightKg: previous ? previous.weightKg + targetDailyGainKg * periodDays : entry.weightKg,
    status: classify(periodDailyGainKg, targetDailyGainKg),
  };
}

export function needsAttention(performance: AnimalPerformance): boolean {
  return performance.status === 'warning' || performance.status === 'critical';
}

/** Expected weight at a given date if the animal gains the target from its last weighing. */
export function projectWeightKg(performance: AnimalPerformance, targetDailyGainKg: number, date: Date): number {
  return performance.currentWeightKg + targetDailyGainKg * calendarDaysBetween(performance.lastWeighedAt, date);
}
