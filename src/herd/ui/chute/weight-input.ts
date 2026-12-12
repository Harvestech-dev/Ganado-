// Editing rules for the chute weight box. Pure functions, so they are tested without a browser.
import { parseDecimal } from '../../../shared/ui/number';

/**
 * Where the value came from: the weight shown before anyone touched it (the expected one, or the saved one when
 * correcting), a ±step adjustment, or typing. Only typed values are edited in place; the first digit typed over
 * any other value starts a new one, so the operator never has to clear the box.
 */
export type WeightSource = 'suggested' | 'adjusted' | 'typed';

export interface WeightInput {
  /** What the operator sees, always with one decimal after a comma ("341,5"), or empty. */
  readonly text: string;
  readonly source: WeightSource;
}

export const EMPTY: WeightInput = { text: '', source: 'typed' };

/** Four whole digits and one decimal: up to 9999,9 kg. */
const MAX_DIGITS = 5;

const digitsOf = (text: string) => text.replace(/\D/g, '');

/**
 * The digits typed, read with an implied decimal: the last digit is always the tenths, as on a card terminal.
 * "3850" reads 385,0 and "385" reads 38,5, so the operator never types a comma.
 */
function fromDigits(digits: string): string {
  const significant = digits.replace(/^0+/, '');
  if (!significant) return '';
  const padded = significant.padStart(2, '0');
  return `${padded.slice(0, -1)},${padded.slice(-1)}`;
}

const format = (kg: number) => fromDigits(String(Math.round(kg * 10)));

export const toKg = ({ text }: WeightInput) => parseDecimal(text);

export const roundToHalfKg = (kg: number) => Math.round(kg * 2) / 2;

/** Shows a weight before anyone touches it, as it is: the saved one, when correcting a weighing. */
export const prefill = (kg: number): WeightInput => ({ text: format(kg), source: 'suggested' });

/** Prefills the expected weight, rounded to the nearest half kilo. */
export const suggest = (expectedKg: number): WeightInput => prefill(roundToHalfKg(expectedKg));

/** What a change added to `before` to give `after`, wherever the caret was. */
function inserted(before: string, after: string): string {
  let prefix = 0;
  while (prefix < before.length && prefix < after.length && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  const room = Math.min(before.length, after.length) - prefix;
  while (suffix < room && before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix++;
  return after.slice(prefix, after.length - suffix);
}

/**
 * A backspace right after the comma deletes only the comma, which leaves the digits as they were and makes the key
 * look dead: it deletes the digit before the comma instead. When that digit is only the padding zero ('0,3'),
 * deleting it changes nothing either, so the last digit goes.
 */
function withoutLoneComma(before: string, raw: string): string {
  const digits = digitsOf(before);
  if (raw.length !== before.length - 1 || digitsOf(raw) !== digits) return raw;
  let at = 0;
  while (before[at] === raw[at]) at++;
  if (at === 0) return raw;
  const kept = before.slice(0, at - 1) + before.slice(at + 1);
  return withoutPadding(digitsOf(kept)) === withoutPadding(digits) ? digits.slice(0, -1) : kept;
}

function withoutPadding(digits: string): string {
  return digits.replace(/^0+/, '');
}

/**
 * The box after the phone keyboard changed its text to `raw`. Only digits count. Over a value nobody typed,
 * the digits just typed start a new value; a deletion edits the value shown instead.
 */
export function typeInto(state: WeightInput, raw: string): WeightInput {
  const added = state.source === 'typed' ? '' : digitsOf(inserted(state.text, raw));
  const digits = withoutPadding(added || digitsOf(withoutLoneComma(state.text, raw)));
  if (digits.length > MAX_DIGITS) return state;
  return { text: fromDigits(digits), source: 'typed' };
}

/** Adjusts by a fixed step (e.g. ±0.5 kg). Adjusting counts as confirming the value. */
export function nudge(state: WeightInput, deltaKg: number): WeightInput {
  const current = toKg(state);
  const next = (Number.isNaN(current) ? 0 : current) + deltaKg;
  if (Math.round(next * 10) <= 0) return state;
  return { text: format(next), source: 'adjusted' };
}
