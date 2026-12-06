import type { HerdSnapshot, HerdStore } from '../application/ports';
import { byTag, type Animal } from '../domain/animal';
import type { Lot } from '../domain/lot';
import type { Weighing } from '../domain/weighing';

/** Volatile adapter for tests and quick experiments. Writes replace the arrays, so an atomic unit can restore them. */
export function createInMemoryHerdStore(snapshot: HerdSnapshot): HerdStore {
  let lots: readonly Lot[] = [...snapshot.lots];
  let animals: readonly Animal[] = [...snapshot.animals];
  let weighings: readonly Weighing[] = [...snapshot.weighings];
  let queue: Promise<unknown> = Promise.resolve();

  return {
    atomically: <T>(work: () => Promise<T>) => {
      const run = async () => {
        const saved = { lots, animals, weighings };
        try {
          return await work();
        } catch (error) {
          ({ lots, animals, weighings } = saved);
          throw error;
        }
      };
      const unit: Promise<T> = queue.then(run, run);
      queue = unit.catch(() => undefined);
      return unit;
    },
    lots: {
      findById: async (id) => lots.find((lot) => lot.id === id) ?? null,
      save: async (lot) => {
        lots = lots.some((l) => l.id === lot.id) ? lots.map((l) => (l.id === lot.id ? lot : l)) : [...lots, lot];
      },
    },
    animals: {
      findByLot: async (lotId) => animals.filter((a) => a.lotId === lotId).sort(byTag),
      findAll: async () => [...animals],
      findById: async (id) => animals.find((a) => a.id === id) ?? null,
      add: async (animal) => {
        animals = [...animals, animal];
      },
      save: async (animal) => {
        animals = animals.map((a) => (a.id === animal.id ? animal : a));
      },
      remove: async (id) => {
        animals = animals.filter((a) => a.id !== id);
      },
    },
    weighings: {
      findByAnimalIds: async (ids) => weighings.filter((w) => ids.includes(w.animalId)),
      add: async (weighing) => {
        weighings = [...weighings, weighing];
      },
      removeByAnimal: async (animalId) => {
        weighings = weighings.filter((w) => w.animalId !== animalId);
      },
    },
  };
}
