import { describe, expect, it } from 'vitest';
import { EMPTY, nudge, pressKey, suggest, toKg, type WeightInput } from './weight-input';

const typed = (text: string): WeightInput => ({ text, source: 'typed' });
const adjusted = (text: string): WeightInput => ({ text, source: 'adjusted' });
const press = (state: WeightInput, ...keys: Parameters<typeof pressKey>[1][]) => keys.reduce(pressKey, state);

describe('suggest', () => {
  it('prefills the expected weight rounded to the nearest half kilo, marked as a suggestion', () => {
    expect(suggest(338.2)).toEqual({ text: '338', source: 'suggested' });
    expect(suggest(338.3)).toEqual({ text: '338,5', source: 'suggested' });
    expect(suggest(338.8)).toEqual({ text: '339', source: 'suggested' });
  });
});

describe('pressKey', () => {
  it('replaces the suggestion with the first digit typed', () => {
    expect(pressKey(suggest(338), '3')).toEqual(typed('3'));
  });

  it('accepts one decimal after the comma', () => {
    expect(press(EMPTY, '3', '4', '1', ',', '5')).toEqual(typed('341,5'));
    expect(press(typed('341,5'), '2')).toEqual(typed('341,5'));
  });

  it('ignores a second comma and starts "0," when the comma comes first', () => {
    expect(press(typed('341,'), ',')).toEqual(typed('341,'));
    expect(pressKey(EMPTY, ',')).toEqual(typed('0,'));
    expect(pressKey(suggest(338), ',')).toEqual(typed('0,'));
  });

  it('limits the whole part to four digits', () => {
    expect(press(EMPTY, '1', '2', '3', '4', '5')).toEqual(typed('1234'));
  });

  it('deletes the last character and clears everything', () => {
    expect(pressKey(typed('341,5'), 'DEL')).toEqual(typed('341,'));
    expect(pressKey(suggest(338), 'DEL')).toEqual(typed('33'));
    expect(pressKey(typed('341,5'), 'C')).toEqual(EMPTY);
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
    expect(nudge(typed('0,5'), -0.5)).toEqual(typed('0,5'));
  });

  it('starts from zero when the box is empty', () => {
    expect(nudge(EMPTY, 0.5)).toEqual(adjusted('0,5'));
  });

  it('lets the operator type a new weight right after adjusting, instead of ignoring the keys', () => {
    expect(press(nudge(suggest(339), 0.5), '3', '4', '1', ',', '5')).toEqual(typed('341,5'));
    expect(pressKey(adjusted('339,5'), 'DEL')).toEqual(typed('339,'));
  });
});

describe('toKg', () => {
  it('reads the comma as the decimal separator', () => {
    expect(toKg(typed('341,5'))).toBe(341.5);
    expect(toKg(typed('341,'))).toBe(341);
    expect(toKg(EMPTY)).toBeNaN();
  });
});
