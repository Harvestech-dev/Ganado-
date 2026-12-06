import type { HerdSnapshot, HerdStore } from '../application/ports';
import { byTag } from '../domain/animal';
import type { Weighing } from '../domain/weighing';

/** Volatile adapter for tests and quick experiments. */
export function createInMemoryHerdStore(snapshot: HerdSnapshot): HerdStore {
  const lots = [...snapshot.lots];
  let animals = [...snapshot.animals];
  let weighings: Weighing[] = [...snapshot.weighings];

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
      findAll: async () => [...animals],
      findById: async (id) => animals.find((a) => a.id === id) ?? null,
      add: async (animal) => {
        animals.push(animal);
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
        weighings.push(weighing);
      },
      removeByAnimal: async (animalId) => {
        weighings = weighings.filter((w) => w.animalId !== animalId);
      },
    },
  };
}
