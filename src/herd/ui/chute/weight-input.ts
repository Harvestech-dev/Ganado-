// Editing rules for the chute weight box. Pure functions, so they are tested without a browser.
import { parseDecimal } from '../../../shared/ui/number';

/**
 * Where the value came from: the weight shown before anyone touched it (the expected one, or the saved one when
 * correcting), a ±step adjustment, or typing. Only typed values are edited in place; the first digit typed over
 * any other value starts a new one, so the operator never has to clear the box.
 */
export type WeightSource = 'suggested' | 'adjusted' | 'typed';

export interface WeightInput {
  /** What the operator sees: whole kilos ("385"), or kilos with one decimal after a comma ("385,3"), or empty. */
  readonly text: string;
  readonly source: WeightSource;
}

export const EMPTY: WeightInput = { text: '', source: 'typed' };

/** Three digits of whole kilos and one decimal: up to 999,9 kg, as no animal reaches a tonne. */
const MAX_DIGITS = 4;

const onlyDigits = (text: string) => text.replace(/\D/g, '');

/**
 * The digits a text stands for. A weight with a decimal always stands for four, with zeros in front ("85,5" is
 * "0855"), so a digit typed after it overflows and a deletion takes the decimal away. A comma or a point typed by
 * habit marks the decimal the same way: "38,5" and "38.5" both read 38,5.
 */
function digitsOf(text: string): string {
  const comma = text.search(/[,.]/);
  if (comma === -1) return onlyDigits(text);
  return onlyDigits(text.slice(0, comma)).padStart(MAX_DIGITS - 1, '0') + onlyDigits(text.slice(comma + 1));
}

/**
 * The digits typed, as kilos: up to three are whole kilos ("385" reads 385), and a fourth is the decimal
 * ("3853" reads 385,3), so a usual weight takes no decimal and no comma. Below 100 kg, a zero in front gives
 * the decimal: "0855" reads 85,5. Up to three digits show as typed, so that zero stays until the fourth.
 */
function fromDigits(digits: string): string {
  if (digits.length < MAX_DIGITS) return digits;
  return `${Number(digits.slice(0, -1))},${digits.slice(-1)}`;
}

/** A weight as the box shows it: whole kilos without decimal, otherwise one decimal. */
function format(kg: number): string {
  const tenths = Math.round(kg * 10);
  return tenths % 10 === 0 ? String(tenths / 10) : fromDigits(String(tenths).padStart(MAX_DIGITS, '0'));
}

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
 * The digits after the keyboard changed the text from `before` to `raw`. A backspace right after the comma
 * deletes only the comma, which would read the same digits as whole kilos ("385,3" as 3853): it deletes the
 * decimal instead, as a backspace at the end does, so the key never looks dead.
 */
function digitsAfter(before: string, raw: string): string {
  if (before.includes(',') && raw === before.replace(',', '')) return digitsOf(before).slice(0, -1);
  return digitsOf(raw);
}

/**
 * The box after the phone keyboard changed its text to `raw`. Only digits count. Over a value nobody typed,
 * the digits just typed start a new value; a deletion edits the value shown instead, and drops the zeros it
 * leaves in front ("85,5" becomes 85, not 085).
 */
export function typeInto(state: WeightInput, raw: string): WeightInput {
  const added = state.source === 'typed' ? '' : onlyDigits(inserted(state.text, raw));
  let digits = added || digitsAfter(state.text, raw);
  if (digits.length > MAX_DIGITS) return state;
  if (!added && digits.length < digitsOf(state.text).length) digits = digits.replace(/^0+/, '');
  return { text: fromDigits(digits), source: 'typed' };
}

/** Adjusts by a fixed step (e.g. ±0.5 kg). Adjusting counts as confirming the value. */
export function nudge(state: WeightInput, deltaKg: number): WeightInput {
  const current = toKg(state);
  const next = (Number.isNaN(current) ? 0 : current) + deltaKg;
  if (Math.round(next * 10) <= 0) return state;
  return { text: format(next), source: 'adjusted' };
}
