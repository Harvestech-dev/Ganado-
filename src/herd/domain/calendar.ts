import type { Weighing } from './weighing';

const DAY_MS = 24 * 60 * 60 * 1000;

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Whole calendar days between two dates; rounding absorbs daylight-saving shifts. */
export const calendarDaysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);

/** One weighing per calendar day, oldest first: a later weighing on the same day corrects the earlier one. */
export function dailyHistory(weighings: readonly Weighing[]): Weighing[] {
  const byDay = new Map<number, Weighing>();
  for (const weighing of [...weighings].sort((a, b) => a.weighedAt.getTime() - b.weighedAt.getTime())) {
    byDay.set(startOfDay(weighing.weighedAt).getTime(), weighing);
  }
  return [...byDay.values()];
}
