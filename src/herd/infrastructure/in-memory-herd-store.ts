import type { HerdSnapshot, HerdStore } from '../application/ports';
import { byTag } from '../domain/animal';
import type { Weighing } from '../domain/weighing';

/** Volatile adapter for tests and quick experiments. */
export function createInMemoryHerdStore(snapshot: HerdSnapshot): HerdStore {
  const lots = [...snapshot.lots];
  const animals = [...snapshot.animals];
  const weighings: Weighing[] = [...snapshot.weighings];

  return {
    lots: {
      findById: async (id) => lots.find((lot) => lot.id === id) ?? null,
      save: async (lot) => {
        const index = lots.findIndex((l) => l.id === lot.id);
        if (index === -1) lots.push(lot);
        else lots[index] = lot;
      },
    },
    animals: {
      findByLot: async (lotId) => animals.filter((a) => a.lotId === lotId).sort(byTag),
      findById: async (id) => animals.find((a) => a.id === id) ?? null,
    },
    weighings: {
      findByAnimalIds: async (ids) => weighings.filter((w) => ids.includes(w.animalId)),
      add: async (weighing) => {
        weighings.push(weighing);
      },
    },
  };
}
