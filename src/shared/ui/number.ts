// Numbers as people in Argentina type and read them: decimal comma, no thousands separator in inputs.

/** Reads "341,5" or "341.5". Empty or non numeric text gives NaN, so validation can reject it. */
export const parseDecimal = (text: string) => (text.trim() === '' ? Number.NaN : Number(text.trim().replace(',', '.')));

const formatters = new Map<number, Intl.NumberFormat>();

/** "1234,5": decimal comma, no grouping, trailing zeros dropped. */
export function formatDecimal(value: number, maxFractionDigits: number): string {
  let formatter = formatters.get(maxFractionDigits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: maxFractionDigits, useGrouping: false });
    formatters.set(maxFractionDigits, formatter);
  }
  return formatter.format(value);
}
