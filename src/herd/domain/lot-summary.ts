import { classify, needsAttention, type AnimalPerformance, type PerformanceStatus } from './performance';

export interface LotSummary {
  readonly headCount: number;
  readonly averageWeightKg: number;
  /** Average period gain of the animals that already have one. */
  readonly averageDailyGainKg: number;
  readonly totalGainKg: number;
  readonly attentionCount: number;
  /** Status of the average gain against the lot target. */
  readonly averageStatus: PerformanceStatus;
}

const sum = (values: number[]) => values.reduce((acc, value) => acc + value, 0);
const average = (values: number[]) => (values.length === 0 ? 0 : sum(values) / values.length);

export function summarizeLot(performances: readonly AnimalPerformance[], targetDailyGainKg: number): LotSummary {
  const gains = performances.flatMap((p) => (p.periodDailyGainKg === null ? [] : [p.periodDailyGainKg]));
  return {
    headCount: performances.length,
    averageWeightKg: average(performances.map((p) => p.currentWeightKg)),
    averageDailyGainKg: average(gains),
    totalGainKg: sum(performances.map((p) => p.currentWeightKg - p.entryWeightKg)),
    attentionCount: performances.filter(needsAttention).length,
    averageStatus: classify(gains.length === 0 ? null : average(gains), targetDailyGainKg),
  };
}
