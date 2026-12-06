// Shared fixture for use case tests: one lot with one animal weighed twice, an in-memory store and a fixed clock.
import type { Lot } from '../domain/lot';
import { maxDeviationFromExpected } from '../domain/weight-plausibility';
import { createInMemoryHerdStore } from '../infrastructure/in-memory-herd-store';
import type { HerdSnapshot } from './ports';

export const NOW = new Date(2026, 11, 2, 9, 30);

export const TEST_LOT: Lot = { id: 'lot-1', name: 'Lote piloto', targetDailyGainKg: 1, dailyCostPerHead: 1800, maxWeightDeviation: 0.15 };

export const testSnapshot = (): HerdSnapshot => ({
  lots: [TEST_LOT],
  animals: [{ id: 'TR-101', lotId: 'lot-1', tag: '101', breed: 'Brangus', sex: 'male' }],
  weighings: [
    { id: 'w0', animalId: 'TR-101', weightKg: 300, weighedAt: new Date(2026, 10, 2) },
    { id: 'w1', animalId: 'TR-101', weightKg: 320, weighedAt: new Date(2026, 10, 22) },
  ],
});

/** Store plus the dependencies every use case takes, wired like the composition root. */
export function createTestDeps(snapshot: HerdSnapshot = testSnapshot()) {
  const store = createInMemoryHerdStore(snapshot);
  let seq = 0;
  return {
    ...store,
    clock: () => NOW,
    newId: () => `new-${++seq}`,
    plausibilityFor: (lot: Lot) => maxDeviationFromExpected(lot.maxWeightDeviation),
  };
}
