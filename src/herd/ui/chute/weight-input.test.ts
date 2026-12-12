import { describe, expect, it } from 'vitest';
import { EMPTY, nudge, prefill, suggest, toKg, typeInto, type WeightInput } from './weight-input';

const typed = (text: string): WeightInput => ({ text, source: 'typed' });
const adjusted = (text: string): WeightInput => ({ text, source: 'adjusted' });
/** Types each digit at the end of the box, as a phone keyboard does, one change event per key. */
const typeDigits = (state: WeightInput, digits: string) => [...digits].reduce((current, digit) => typeInto(current, current.text + digit), state);

describe('suggest', () => {
  it('prefills the expected weight rounded to the nearest half kilo, a whole kilo without decimal, marked as a suggestion', () => {
    expect(suggest(338.2)).toEqual({ text: '338', source: 'suggested' });
    expect(suggest(338.3)).toEqual({ text: '338,5', source: 'suggested' });
    expect(suggest(338.8)).toEqual({ text: '339', source: 'suggested' });
  });
});

describe('prefill', () => {
  it('shows a saved weight as it is, not rounded to the half kilo', () => {
    expect(prefill(356.3)).toEqual({ text: '356,3', source: 'suggested' });
    expect(prefill(85.5)).toEqual({ text: '85,5', source: 'suggested' });
  });
});

describe('typeInto', () => {
  it('reads up to three digits as whole kilos and a fourth as the decimal', () => {
    expect(typeDigits(EMPTY, '3')).toEqual(typed('3'));
    expect(typeDigits(EMPTY, '38')).toEqual(typed('38'));
    expect(typeDigits(EMPTY, '385')).toEqual(typed('385'));
    expect(typeDigits(EMPTY, '3853')).toEqual(typed('385,3'));
  });

  it('takes a leading zero for a weight under 100 kg with a decimal', () => {
    expect(typeDigits(EMPTY, '085')).toEqual(typed('085'));
    expect(typeDigits(EMPTY, '0855')).toEqual(typed('85,5'));
    expect(toKg(typeDigits(EMPTY, '0855'))).toBe(85.5);
  });

  it('takes at most four digits, up to 999,9 kg', () => {
    expect(typeDigits(EMPTY, '38534')).toEqual(typed('385,3'));
    expect(typeDigits(EMPTY, '0855' + '1')).toEqual(typed('85,5'));
  });

  it('replaces the suggestion with the first digit typed, wherever the caret was', () => {
    expect(typeInto(suggest(338), '3383')).toEqual(typed('3'));
    expect(typeInto(suggest(338), '3338')).toEqual(typed('3'));
    expect(typeInto(suggest(338.5), '338,53')).toEqual(typed('3'));
    expect(typeInto(suggest(338), '3')).toEqual(typed('3'));
  });

  it('deletes the last digit, the decimal first, dropping the zeros left in front', () => {
    expect(typeInto(typed('385,3'), '385,')).toEqual(typed('385'));
    expect(typeInto(typed('385'), '38')).toEqual(typed('38'));
    expect(typeInto(typed('85,5'), '85,')).toEqual(typed('85'));
    expect(typeInto(suggest(338.5), '338,')).toEqual(typed('338'));
    expect(typeInto(typed('3'), '')).toEqual(EMPTY);
  });

  it('deletes the decimal when only the comma was deleted, so the key never looks dead', () => {
    expect(typeInto(typed('385,3'), '3853')).toEqual(typed('385'));
    expect(typeInto(typed('0,3'), '03')).toEqual(EMPTY);
  });

  it('ignores anything but digits, such as a comma or a point typed by habit after the whole kilos', () => {
    expect(typeInto(typed('385'), '385,')).toEqual(typed('385'));
    expect(typeInto(typed('385'), '385.')).toEqual(typed('385'));
    expect(typeInto(typed('385'), '385a')).toEqual(typed('385'));
  });

  it('reads a comma or a point typed by habit as the decimal point, the same either way', () => {
    expect(toKg(typeDigits(EMPTY, '38,5'))).toBe(38.5);
    expect(toKg(typeDigits(EMPTY, '38.5'))).toBe(38.5);
  });
});

describe('nudge', () => {
  it('adds or subtracts half a kilo and confirms the suggestion', () => {
    expect(nudge(suggest(338), 0.5)).toEqual(adjusted('338,5'));
    expect(nudge(typed('338,5'), -0.5)).toEqual(adjusted('338'));
  });

  it('keeps a typed decimal and avoids floating point noise', () => {
    expect(nudge(typed('338,3'), 0.5)).toEqual(adjusted('338,8'));
  });

  it('never goes to zero or below', () => {
    expect(nudge(adjusted('0,5'), -0.5)).toEqual(adjusted('0,5'));
  });

  it('starts from zero when the box is empty', () => {
    expect(nudge(EMPTY, 0.5)).toEqual(adjusted('0,5'));
  });

  it('lets the operator type a new weight right after adjusting, replacing it', () => {
    expect(typeDigits(nudge(suggest(339), 0.5), '3415')).toEqual(typed('341,5'));
  });

  it('lets the operator go on deleting an adjusted half kilo', () => {
    expect(typeInto(nudge(suggest(85), 0.5), '85,')).toEqual(typed('85'));
  });
});

describe('toKg', () => {
  it('reads the comma as the decimal separator', () => {
    expect(toKg(typed('341,5'))).toBe(341.5);
    expect(toKg(EMPTY)).toBeNaN();
  });
});
