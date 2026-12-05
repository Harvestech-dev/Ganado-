import { calendarDaysBetween, dailyHistory, startOfDay } from './calendar';
import type { Weighing } from './weighing';

export interface WeightCurvePoint {
  readonly date: Date;
  /** Only real weighings: nothing is interpolated between weighing days. */
  readonly averageWeightKg: number;
  /** What those same animals should weigh that day had they gained the target since entry. */
  readonly expectedWeightKg: number;
  readonly weighedCount: number;
}

/** Weight over time for one animal or a whole lot (one history per animal), grouped by weighing day. */
export function weightCurve(histories: readonly (readonly Weighing[])[], targetDailyGainKg: number): WeightCurvePoint[] {
  const days = new Map<number, { date: Date; weights: number[]; expected: number[] }>();

  for (const history of histories) {
    const daily = dailyHistory(history);
    const entry = daily[0];
    if (!entry) continue;
    for (const weighing of daily) {
      const date = startOfDay(weighing.weighedAt);
      const day = days.get(date.getTime()) ?? { date, weights: [], expected: [] };
      day.weights.push(weighing.weightKg);
      day.expected.push(entry.weightKg + targetDailyGainKg * calendarDaysBetween(entry.weighedAt, weighing.weighedAt));
      days.set(date.getTime(), day);
    }
  }

  const average = (values: number[]) => values.reduce((acc, v) => acc + v, 0) / values.length;
  return [...days.values()]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(({ date, weights, expected }) => ({
      date,
      averageWeightKg: average(weights),
      expectedWeightKg: average(expected),
      weighedCount: weights.length,
    }));
}
