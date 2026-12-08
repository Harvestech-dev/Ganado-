import type { Weighing } from './weighing';

const DAY_MS = 24 * 60 * 60 * 1000;

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Whether two moments fall on the same calendar day. */
export const isSameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

/**
 * When to date a weighing taken on `day`: now if it is today (so it orders after earlier weighings of the day),
 * otherwise the start of that day.
 */
export const momentOn = (day: Date, now: Date) => (isSameDay(day, now) ? now : startOfDay(day));

/** Like `momentOn`, but a past day gives its last moment, so the weighing closes that day (an exit weight, for instance). */
export const closingMomentOn = (day: Date, now: Date) =>
  isSameDay(day, now) ? now : new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999);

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
