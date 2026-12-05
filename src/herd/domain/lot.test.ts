import { describe, expect, it } from 'vitest';
import { changeLotSettings, InvalidLotSettingsError, type Lot } from './lot';

const lot: Lot = { id: 'lot-1', name: 'Lote piloto', targetDailyGainKg: 1, dailyCostPerHead: 1800, maxWeightDeviation: 0.15 };
const settings = { targetDailyGainKg: 1.2, dailyCostPerHead: 2000, maxWeightDeviation: 0.1 };

describe('changeLotSettings', () => {
  it('returns the lot with the new settings, keeping its identity', () => {
    expect(changeLotSettings(lot, settings)).toEqual({ id: 'lot-1', name: 'Lote piloto', ...settings });
  });

  it('accepts a zero cost and the edges of each range', () => {
    expect(() => changeLotSettings(lot, { targetDailyGainKg: 3, dailyCostPerHead: 0, maxWeightDeviation: 0.5 })).not.toThrow();
    expect(() => changeLotSettings(lot, { ...settings, maxWeightDeviation: 0.01 })).not.toThrow();
  });

  it.each([
    ['targetDailyGainKg', 0],
    ['targetDailyGainKg', 3.1],
    ['targetDailyGainKg', Number.NaN],
    ['dailyCostPerHead', -1],
    ['dailyCostPerHead', Number.POSITIVE_INFINITY],
    ['maxWeightDeviation', 0.005],
    ['maxWeightDeviation', 0.51],
  ] as const)('rejects %s = %s and names the field', (field, value) => {
    const attempt = () => changeLotSettings(lot, { ...settings, [field]: value });
    expect(attempt).toThrow(InvalidLotSettingsError);
    expect(attempt).toThrow(expect.objectContaining({ field }));
  });
});
