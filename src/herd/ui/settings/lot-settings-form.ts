import type { LotSettings } from '../../domain/lot';
import { formatDecimal, parseDecimal } from '../../../shared/ui/number';

/** What the settings form shows: text as typed, the deviation as a percent. */
export type LotSettingsFormValues = Record<keyof LotSettings, string>;

export const toFormValues = (settings: LotSettings): LotSettingsFormValues => ({
  targetDailyGainKg: formatDecimal(settings.targetDailyGainKg, 2),
  dailyCostPerHead: formatDecimal(settings.dailyCostPerHead, 2),
  maxWeightDeviation: formatDecimal(settings.maxWeightDeviation * 100, 1),
});

/** Parses the form. Invalid text becomes NaN and the domain rejects it, naming the field. */
export const fromFormValues = (values: LotSettingsFormValues): LotSettings => ({
  targetDailyGainKg: parseDecimal(values.targetDailyGainKg),
  dailyCostPerHead: parseDecimal(values.dailyCostPerHead),
  maxWeightDeviation: parseDecimal(values.maxWeightDeviation) / 100,
});
