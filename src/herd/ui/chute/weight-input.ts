// Editing rules for the chute weight box. Pure functions, so they are tested without a browser.
import { formatDecimal, parseDecimal } from '../../../shared/ui/number';

export const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'DEL'] as const;
export type Key = (typeof KEYS)[number] | 'C';

/**
 * Where the value came from: the expected weight nobody touched yet, a ±step adjustment, or keypad typing.
 * Only typed values are extended by the next digit; the others are replaced, so a key is never ignored.
 */
export type WeightSource = 'suggested' | 'adjusted' | 'typed';

export interface WeightInput {
  /** What the operator sees, with a comma as decimal separator ("341,5"). */
  readonly text: string;
  readonly source: WeightSource;
}

export const EMPTY: WeightInput = { text: '', source: 'typed' };

const MAX_WHOLE_DIGITS = 4;
const MAX_DECIMALS = 1;

const format = (kg: number) => formatDecimal(kg, MAX_DECIMALS);

export const toKg = ({ text }: WeightInput) => parseDecimal(text);

export const roundToHalfKg = (kg: number) => Math.round(kg * 2) / 2;

/** Prefills the expected weight, rounded to the nearest half kilo. */
export const suggest = (expectedKg: number): WeightInput => ({ text: format(roundToHalfKg(expectedKg)), source: 'suggested' });

export function pressKey(state: WeightInput, key: Key): WeightInput {
  if (key === 'C') return EMPTY;
  if (key === 'DEL') return { text: state.text.slice(0, -1), source: 'typed' };

  // The first key typed over a value that was not typed starts a new value instead of appending to it.
  const text = state.source === 'typed' ? state.text : '';
  const [whole, decimals] = text.split(',');

  if (key === ',') {
    if (decimals !== undefined) return { text, source: 'typed' };
    return { text: text === '' ? '0,' : `${text},`, source: 'typed' };
  }

  const full = decimals !== undefined ? decimals.length >= MAX_DECIMALS : whole.length >= MAX_WHOLE_DIGITS;
  return { text: full ? text : text + key, source: 'typed' };
}

/** Adjusts by a fixed step (e.g. ±0.5 kg). Adjusting counts as confirming the value. */
export function nudge(state: WeightInput, deltaKg: number): WeightInput {
  const current = toKg(state);
  const next = (Number.isNaN(current) ? 0 : current) + deltaKg;
  if (Math.round(next * 10) <= 0) return state;
  return { text: format(next), source: 'adjusted' };
}
