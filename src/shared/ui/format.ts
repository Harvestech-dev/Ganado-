import { formatDecimal } from './number';

/** Averages and projections, rounded to whole kilos. */
export const formatKg = (kg: number | null) => (kg === null ? '—' : `${Math.round(kg)} kg`);

/** A measured weight, keeping its decimal ("338,5 kg"). */
export const formatWeight = (kg: number | null) => (kg === null ? '—' : `${formatDecimal(kg, 1)} kg`);
export const formatGain = (kgPerDay: number | null) => (kgPerDay === null ? '—' : `${kgPerDay.toFixed(2)} kg/día`);

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

/** "$ 1.304.680"; with `signed`, positive values get a leading "+". */
export const formatMoney = (amount: number, { signed = false } = {}) =>
  `${signed && amount > 0 ? '+' : ''}${money.format(Math.round(amount))}`;
