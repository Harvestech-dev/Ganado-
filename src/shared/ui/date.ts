// Calendar days as <input type="date"> handles them ("YYYY-MM-DD"), always in local time.

const DATE_INPUT = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "2026-12-06" → that local day. `new Date("2026-12-06")` would be UTC midnight: the day before in Argentina. */
export function parseDateInput(text: string): Date {
  const match = DATE_INPUT.exec(text);
  if (!match) return new Date(Number.NaN);
  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  return new Date(year, month - 1, day);
}

const pad = (n: number) => String(n).padStart(2, '0');

export const toDateInput = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const dateFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'numeric', year: 'numeric' });

/** "6/12/2026". */
export const formatDate = (date: Date) => dateFormat.format(date);

const shortDateFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'numeric' });

/** Day and month only ("26/11"), where space is short and the year goes without saying. */
export const formatShortDate = (date: Date) => shortDateFormat.format(date);
