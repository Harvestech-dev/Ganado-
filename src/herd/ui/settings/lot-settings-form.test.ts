import { describe, expect, it } from 'vitest';
import { fromFormValues, toFormValues } from './lot-settings-form';

describe('lot settings form', () => {
  it('shows the deviation as a percent and decimals with a comma', () => {
    expect(toFormValues({ targetDailyGainKg: 1.25, dailyCostPerHead: 1800, maxWeightDeviation: 0.07 })).toEqual({
      targetDailyGainKg: '1,25',
      dailyCostPerHead: '1800',
      maxWeightDeviation: '7',
    });
  });

  it('reads comma or dot decimals and turns the percent back into a share', () => {
    expect(fromFormValues({ targetDailyGainKg: '1,2', dailyCostPerHead: '2100.5', maxWeightDeviation: '12,5' })).toEqual({
      targetDailyGainKg: 1.2,
      dailyCostPerHead: 2100.5,
      maxWeightDeviation: 0.125,
    });
  });

  it('turns an empty field into NaN, so the domain rejects it and names the field', () => {
    expect(fromFormValues({ targetDailyGainKg: '', dailyCostPerHead: ' ', maxWeightDeviation: '15' }).targetDailyGainKg).toBeNaN();
    expect(fromFormValues({ targetDailyGainKg: '1', dailyCostPerHead: ' ', maxWeightDeviation: '15' }).dailyCostPerHead).toBeNaN();
  });
});
