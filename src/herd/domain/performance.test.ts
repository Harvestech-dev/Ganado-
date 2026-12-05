import { describe, expect, it } from 'vitest';
import { assessPerformance, projectWeightKg } from './performance';
import type { Weighing } from './weighing';

const TARGET = 1;
const at = (day: number, hour = 8) => new Date(2026, 10, day, hour);
const w = (day: number, weightKg: number, hour = 8): Weighing => ({
  id: `w-${day}-${hour}`,
  animalId: 'TR-101',
  weightKg,
  weighedAt: at(day, hour),
});

describe('assessPerformance', () => {
  it('measures daily gain over the last period, not since entry', () => {
    const perf = assessPerformance([w(1, 300), w(16, 330), w(26, 337)], TARGET);

    expect(perf).toMatchObject({
      entryWeightKg: 300,
      previousWeightKg: 330,
      currentWeightKg: 337,
      daysOnFeed: 25,
      periodDailyGainKg: 0.7,
      expectedWeightKg: 340,
      status: 'warning',
    });
  });

  it('sorts weighings by date regardless of input order', () => {
    const perf = assessPerformance([w(26, 337), w(1, 300), w(16, 330)], TARGET);

    expect(perf.currentWeightKg).toBe(337);
    expect(perf.entryWeightKg).toBe(300);
  });

  it('treats a second weighing on the same day as a correction of the first', () => {
    const perf = assessPerformance([w(1, 300), w(11, 390, 8), w(11, 310, 9)], TARGET);

    expect(perf.currentWeightKg).toBe(310);
    expect(perf.previousWeightKg).toBe(300);
    expect(perf.periodDailyGainKg).toBe(1);
  });

  it('has insufficient data with only the entry weighing', () => {
    const perf = assessPerformance([w(1, 300)], TARGET);

    expect(perf).toMatchObject({
      previousWeightKg: null,
      periodDailyGainKg: null,
      expectedWeightKg: 300,
      status: 'insufficient-data',
    });
  });

  it.each([
    [310, 'excellent'], // 100% of target over 10 days
    [308.5, 'ok'], // 85%
    [307, 'warning'], // 70%
    [306, 'critical'], // below 70%
  ] as const)('classifies %d kg ten days after 300 kg as %s', (weight, status) => {
    expect(assessPerformance([w(1, 300), w(11, weight)], TARGET).status).toBe(status);
  });

  it('classifies against the lot target', () => {
    expect(assessPerformance([w(1, 300), w(11, 307.5)], 0.75).status).toBe('excellent');
  });

  it('rejects an animal without weighings', () => {
    expect(() => assessPerformance([], TARGET)).toThrow();
  });
});

describe('projectWeightKg', () => {
  it('projects the expected weight at a date from the last weighing and the target', () => {
    const perf = assessPerformance([w(1, 300), w(11, 310)], TARGET);

    expect(projectWeightKg(perf, TARGET, at(26, 15))).toBe(325);
  });
});
