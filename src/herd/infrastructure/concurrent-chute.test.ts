import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { AnimalAlreadyExitedError } from '../domain/animal';
import { AnimalNotDeletableError, deleteAnimal } from '../application/delete-animal';
import { AnimalNotFoundError } from '../application/lookups';
import type { HerdStore } from '../application/ports';
import { registerAnimal } from '../application/register-animal';
import { registerAnimalExit } from '../application/register-animal-exit';
import { registerWeighing } from '../application/register-weighing';
import { NOW, TEST_LOT, testSnapshot } from '../application/test-support';
import { maxDeviationFromExpected } from '../domain/weight-plausibility';
import { createDexieHerdStore, GanadoDatabase } from './dexie/dexie-herd-store';
import { createInMemoryHerdStore } from './in-memory-herd-store';

// A chute weighing racing an exit or a delete of the same animal, on every store: a weighing reported as saved is never lost.

const databases: GanadoDatabase[] = [];
let dbSeq = 0;
const stores: Array<[string, () => Promise<HerdStore>]> = [
  ['in-memory', async () => createInMemoryHerdStore(testSnapshot())],
  [
    'dexie',
    async () => {
      const db = new GanadoDatabase(`ganado-race-${++dbSeq}`);
      databases.push(db);
      return createDexieHerdStore(db, testSnapshot());
    },
  ],
];

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()));
});

async function setup(createStore: () => Promise<HerdStore>) {
  const store = await createStore();
  let seq = 0;
  const deps = { ...store, clock: () => NOW, newId: () => `id-${++seq}`, plausibilityFor: () => maxDeviationFromExpected(TEST_LOT.maxWeightDeviation) };
  const newcomer = await registerAnimal(deps)({ lotId: 'lot-1', details: { tag: '140', sex: 'male' }, entryDate: NOW, entryWeightKg: 280 });
  return {
    store,
    newcomerId: newcomer.id,
    weigh: (animalId: string) => registerWeighing(deps)({ animalId, weightKg: 281 }),
    remove: (animalId: string) => deleteAnimal(deps)({ animalId }),
    exit: (animalId: string) => registerAnimalExit(deps)({ animalId, reason: 'sale', date: NOW }),
  };
}

describe.each(stores)('chute weighing racing a change: %s', (_name, createStore) => {
  it('weighing first: the weighing is kept and the delete is refused', async () => {
    const app = await setup(createStore);

    const [weighed, deleted] = await Promise.allSettled([app.weigh(app.newcomerId), app.remove(app.newcomerId)]);

    expect(weighed.status).toBe('fulfilled');
    expect(deleted).toMatchObject({ status: 'rejected', reason: expect.any(AnimalNotDeletableError) });
    expect(await app.store.weighings.findByAnimalIds([app.newcomerId])).toHaveLength(2);
  });

  it('delete first: the weighing is refused and leaves no orphan', async () => {
    const app = await setup(createStore);

    const [deleted, weighed] = await Promise.allSettled([app.remove(app.newcomerId), app.weigh(app.newcomerId)]);

    expect(deleted.status).toBe('fulfilled');
    expect(weighed).toMatchObject({ status: 'rejected', reason: expect.any(AnimalNotFoundError) });
    expect(await app.store.weighings.findByAnimalIds([app.newcomerId])).toEqual([]);
  });

  it('exit first: the weighing is refused and nothing is added', async () => {
    const app = await setup(createStore);
    const before = (await app.store.weighings.findByAnimalIds(['TR-101'])).length;

    const [exited, weighed] = await Promise.allSettled([app.exit('TR-101'), app.weigh('TR-101')]);

    expect(exited.status).toBe('fulfilled');
    expect(weighed).toMatchObject({ status: 'rejected', reason: expect.any(AnimalAlreadyExitedError) });
    expect(await app.store.weighings.findByAnimalIds(['TR-101'])).toHaveLength(before);
  });
});
