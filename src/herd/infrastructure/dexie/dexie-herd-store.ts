import Dexie, { type EntityTable } from 'dexie';
import type { HerdSnapshot, HerdStore } from '../../application/ports';
import { byTag, type Animal } from '../../domain/animal';
import { DEFAULT_LOT_SETTINGS, type Lot } from '../../domain/lot';
import type { Weighing } from '../../domain/weighing';

/** Local IndexedDB database: the device keeps working in the chute without signal. */
export class GanadoDatabase extends Dexie {
  lots!: EntityTable<Lot, 'id'>;
  animals!: EntityTable<Animal, 'id'>;
  weighings!: EntityTable<Weighing, 'id'>;

  constructor(name = 'ganado') {
    super(name);
    // Only indexed fields are listed. Bump the version and add a migration when this schema changes.
    this.version(1).stores({
      lots: 'id',
      animals: 'id, lotId',
      weighings: 'id, animalId, weighedAt',
    });
    // v2: lots gained the daily cost and the max weighing deviation. Fill them in, keeping every stored value.
    this.version(2)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('lots')
          .toCollection()
          .modify((lot: { dailyCostPerHead?: number; maxWeightDeviation?: number }) => {
            lot.dailyCostPerHead ??= DEFAULT_LOT_SETTINGS.dailyCostPerHead;
            lot.maxWeightDeviation ??= DEFAULT_LOT_SETTINGS.maxWeightDeviation;
          }),
      );
    // v3: animals record their sex. Animals stored before are marked unknown (null), never guessed.
    this.version(3)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('animals')
          .toCollection()
          .modify((animal: { sex?: string | null }) => {
            if (animal.sex === undefined) animal.sex = null;
          }),
      );
  }
}

/** Fills the database with the snapshot only the first time, so stored weighings are never overwritten. */
async function seedIfEmpty(db: GanadoDatabase, seed: HerdSnapshot): Promise<void> {
  await db.transaction('rw', db.lots, db.animals, db.weighings, async () => {
    if ((await db.lots.count()) > 0) return;
    await db.lots.bulkAdd([...seed.lots]);
    await db.animals.bulkAdd([...seed.animals]);
    await db.weighings.bulkAdd([...seed.weighings]);
  });
}

export async function createDexieHerdStore(db: GanadoDatabase, seed: HerdSnapshot): Promise<HerdStore> {
  await seedIfEmpty(db, seed);

  return {
    // IndexedDB read-write transactions over the same tables already run one at a time and roll back on error.
    atomically: (work) => db.transaction('rw', db.lots, db.animals, db.weighings, work),
    lots: {
      findById: async (id) => (await db.lots.get(id)) ?? null,
      save: async (lot) => {
        await db.lots.put(lot);
      },
    },
    animals: {
      findByLot: async (lotId) => (await db.animals.where('lotId').equals(lotId).toArray()).sort(byTag),
      findAll: () => db.animals.toArray(),
      findById: async (id) => (await db.animals.get(id)) ?? null,
      add: async (animal) => {
        await db.animals.add(animal);
      },
      save: async (animal) => {
        await db.animals.put(animal);
      },
      remove: async (id) => {
        await db.animals.delete(id);
      },
    },
    weighings: {
      findByAnimalIds: (ids) => db.weighings.where('animalId').anyOf([...ids]).toArray(),
      add: async (weighing) => {
        await db.weighings.add(weighing);
      },
      removeByAnimal: async (animalId) => {
        await db.weighings.where('animalId').equals(animalId).delete();
      },
    },
  };
}
