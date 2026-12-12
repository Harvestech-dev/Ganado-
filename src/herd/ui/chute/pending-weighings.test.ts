import { describe, expect, it } from 'vitest';
import { nextPendingIndex, pendingOf, recentWeighings } from './pending-weighings';

// Index:            0      1      2      3      4
const line = [true, false, true, false, true].map((weighedToday, i) => ({ tag: String(101 + i), weighedToday }));

describe('nextPendingIndex', () => {
  it('finds the next animal not weighed today after the current one', () => {
    expect(nextPendingIndex(line, 0)).toBe(1);
    expect(nextPendingIndex(line, 1)).toBe(3);
  });

  it('wraps around to the start of the line', () => {
    expect(nextPendingIndex(line, 3)).toBe(1);
    expect(nextPendingIndex(line, 4)).toBe(1);
  });

  it('never returns the current animal, which was just weighed', () => {
    const onePending = line.map((animal, i) => ({ ...animal, weighedToday: i !== 3 }));
    expect(nextPendingIndex(onePending, 3)).toBeNull();
  });

  it('returns null when every animal is weighed', () => {
    expect(nextPendingIndex(line.map((animal) => ({ ...animal, weighedToday: true })), 0)).toBeNull();
  });
});

describe('pendingOf', () => {
  it('keeps the animals not weighed today, in line order', () => {
    expect(pendingOf(line).map((animal) => animal.tag)).toEqual(['102', '104']);
  });
});

describe('recentWeighings', () => {
  const at = (hour: number) => new Date(2026, 11, 11, hour);
  const herd = [
    { tag: '101', weighedToday: true, lastWeighedAt: at(9) },
    { tag: '102', weighedToday: false, lastWeighedAt: at(12) },
    { tag: '103', weighedToday: true, lastWeighedAt: at(11) },
    { tag: '104', weighedToday: true, lastWeighedAt: at(8) },
    { tag: '105', weighedToday: true, lastWeighedAt: at(10) },
  ];

  it('lists the animals weighed today, the latest first, at most the number asked', () => {
    expect(recentWeighings(herd, 3).map((animal) => animal.tag)).toEqual(['103', '105', '101']);
  });

  it('is empty when nobody was weighed today', () => {
    expect(recentWeighings(herd.map((animal) => ({ ...animal, weighedToday: false })), 3)).toEqual([]);
  });
});
