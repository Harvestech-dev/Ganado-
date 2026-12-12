import { describe, expect, it } from 'vitest';
import { EMPTY, nudge, prefill, suggest, toKg, typeInto, type WeightInput } from './weight-input';

const typed = (text: string): WeightInput => ({ text, source: 'typed' });
const adjusted = (text: string): WeightInput => ({ text, source: 'adjusted' });
/** Types each digit at the end of the box, as a phone keyboard does, one change event per key. */
const typeDigits = (state: WeightInput, digits: string) => [...digits].reduce((current, digit) => typeInto(current, current.text + digit), state);

describe('suggest', () => {
  it('prefills the expected weight rounded to the nearest half kilo, with its decimal, marked as a suggestion', () => {
    expect(suggest(338.2)).toEqual({ text: '338,0', source: 'suggested' });
    expect(suggest(338.3)).toEqual({ text: '338,5', source: 'suggested' });
    expect(suggest(338.8)).toEqual({ text: '339,0', source: 'suggested' });
  });
});

describe('prefill', () => {
  it('shows a saved weight as it is, not rounded to the half kilo', () => {
    expect(prefill(356.3)).toEqual({ text: '356,3', source: 'suggested' });
  });
});

describe('typeInto', () => {
  it('reads the last digit typed as the decimal', () => {
    expect(typeDigits(EMPTY, '3')).toEqual(typed('0,3'));
    expect(typeDigits(EMPTY, '38')).toEqual(typed('3,8'));
    expect(typeDigits(EMPTY, '385')).toEqual(typed('38,5'));
    expect(typeDigits(EMPTY, '3850')).toEqual(typed('385,0'));
  });

  it('replaces the suggestion with the first digit typed, wherever the caret was', () => {
    expect(typeInto(suggest(338), '338,03')).toEqual(typed('0,3'));
    expect(typeInto(suggest(338), '3338,0')).toEqual(typed('0,3'));
    expect(typeInto(suggest(338), '3')).toEqual(typed('0,3'));
  });

  it('shifts the digits back when one is deleted', () => {
    expect(typeInto(typed('385,0'), '385,')).toEqual(typed('38,5'));
    expect(typeInto(suggest(338), '338,')).toEqual(typed('33,8'));
    expect(typeInto(typed('0,3'), '0,')).toEqual(EMPTY);
  });

  it('deletes the digit before the comma when only the comma was deleted', () => {
    expect(typeInto(typed('38,5'), '385')).toEqual(typed('3,5'));
  });

  it('deletes the last digit instead when the one before the comma is only the padding zero', () => {
    expect(typeInto(typed('0,3'), '03')).toEqual(EMPTY);
  });

  it('ignores anything but digits, such as a comma or a point typed by habit', () => {
    expect(typeInto(typed('38,5'), '38,5,')).toEqual(typed('38,5'));
    expect(typeInto(typed('38,5'), '38,5.')).toEqual(typed('38,5'));
  });

  it('drops leading zeros', () => {
    expect(typeDigits(EMPTY, '05')).toEqual(typed('0,5'));
    expect(typeDigits(EMPTY, '0')).toEqual(EMPTY);
  });

  it('takes at most five digits, up to 9999,9 kg', () => {
    expect(typeDigits(EMPTY, '123456')).toEqual(typed('1234,5'));
  });
});

describe('nudge', () => {
  it('adds or subtracts half a kilo and confirms the suggestion', () => {
    expect(nudge(suggest(338), 0.5)).toEqual(adjusted('338,5'));
    expect(nudge(typed('338,5'), -0.5)).toEqual(adjusted('338,0'));
  });

  it('keeps a typed decimal and avoids floating point noise', () => {
    expect(nudge(typed('338,3'), 0.5)).toEqual(adjusted('338,8'));
  });

  it('never goes to zero or below', () => {
    expect(nudge(typed('0,5'), -0.5)).toEqual(typed('0,5'));
  });

  it('starts from zero when the box is empty', () => {
    expect(nudge(EMPTY, 0.5)).toEqual(adjusted('0,5'));
  });

  it('lets the operator type a new weight right after adjusting, replacing it', () => {
    expect(typeDigits(nudge(suggest(339), 0.5), '3415')).toEqual(typed('341,5'));
  });
});

describe('toKg', () => {
  it('reads the comma as the decimal separator', () => {
    expect(toKg(typed('341,5'))).toBe(341.5);
    expect(toKg(EMPTY)).toBeNaN();
  });
});
