import { describe, expect, it } from 'vitest';
import { formatDate, formatShortDate, parseDateInput, toDateInput } from './date';

describe('date inputs', () => {
  it('reads "YYYY-MM-DD" as a local calendar day, not UTC', () => {
    expect(parseDateInput('2026-12-06')).toEqual(new Date(2026, 11, 6));
  });

  it('gives an invalid date for empty or malformed text, so validation rejects it', () => {
    expect(Number.isNaN(parseDateInput('').getTime())).toBe(true);
    expect(Number.isNaN(parseDateInput('06/12/2026').getTime())).toBe(true);
  });

  it('writes a local day back as "YYYY-MM-DD"', () => {
    expect(toDateInput(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('shows a day the way people read it', () => {
    expect(formatDate(new Date(2026, 11, 6))).toBe('6/12/2026');
  });

  it('shortens a date to day and month', () => {
    expect(formatShortDate(new Date(2026, 10, 26))).toBe('26/11');
  });
});
