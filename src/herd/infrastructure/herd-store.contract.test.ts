import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { HerdStore, HerdSnapshot } from '../application/ports';
import { createDexieHerdStore, GanadoDatabase } from './dexie/dexie-herd-store';
import { createInMemoryHerdStore } from './in-memory-herd-store';

const snapshot: HerdSnapshot = {
  lots: [{ id: 'lot-1', name: 'Lote piloto', targetDailyGainKg: 1, dailyCostPerHead: 1800, maxWeightDeviation: 0.15 }],
  animals: [
    { id: 'TR-102', lotId: 'lot-1', tag: '102', sex: 'male' },
    { id: 'TR-101', lotId: 'lot-1', tag: '101', sex: 'male' },
    { id: 'TR-900', lotId: 'lot-2', tag: '900', sex: 'male' },
  ],
  weighings: [
    { id: 'w1', animalId: 'TR-101', weightKg: 300, weighedAt: new Date(2026, 10, 2) },
    { id: 'w2', animalId: 'TR-900', weightKg: 280, weighedAt: new Date(2026, 10, 2) },
  ],
};

const databases: GanadoDatabase[] = [];
let dbSeq = 0;

const adapters: Array<[string, () => Promise<HerdStore>]> = [
  ['in-memory', async () => createInMemoryHerdStore(snapshot)],
  [
    'dexie',
    async () => {
      const db = new GanadoDatabase(`ganado-test-${++dbSeq}`);
      databases.push(db);
      return createDexieHerdStore(db, snapshot);
    },
  ],
];

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()));
});

describe.each(adapters)('HerdStore contract: %s', (_name, createStore) => {
  it('finds a lot by id', async () => {
    const store = await createStore();
    expect(await store.lots.findById('lot-1')).toEqual(snapshot.lots[0]);
    expect(await store.lots.findById('nope')).toBeNull();
  });

  it('saves a changed lot', async () => {
    const store = await createStore();
    const changed = { ...snapshot.lots[0]!, targetDailyGainKg: 1.3, dailyCostPerHead: 2500, maxWeightDeviation: 0.2 };

    await store.lots.save(changed);

    expect(await store.lots.findById('lot-1')).toEqual(changed);
  });

  it('lists the animals of a lot ordered by tag', async () => {
    const store = await createStore();
    expect((await store.animals.findByLot('lot-1')).map((a) => a.tag)).toEqual(['101', '102']);
  });

  it('finds an animal by id', async () => {
    const store = await createStore();
    expect(await store.animals.findById('TR-101')).toEqual(snapshot.animals[1]);
    expect(await store.animals.findById('nope')).toBeNull();
  });

  it('adds weighings and finds them by animal, keeping dates as dates', async () => {
    const store = await createStore();
    const added = { id: 'w3', animalId: 'TR-101', weightKg: 315, weighedAt: new Date(2026, 10, 17, 8, 15) };

    await store.weighings.add(added);

    const found = await store.weighings.findByAnimalIds(['TR-101']);
    expect(found).toHaveLength(2);
    expect(found).toContainEqual(added);
    expect(found.every((w) => w.weighedAt instanceof Date)).toBe(true);
  });

  it('lists every animal of the establishment, whatever its lot', async () => {
    const store = await createStore();
    expect((await store.animals.findAll()).map((a) => a.id).sort()).toEqual(['TR-101', 'TR-102', 'TR-900']);
  });

  it('adds, saves and removes animals, keeping an exit date as a date', async () => {
    const store = await createStore();
    const added = { id: 'TR-140', lotId: 'lot-1', tag: '140', sex: 'female' as const, origin: 'Estancia La Paz' };

    await store.animals.add(added);
    expect(await store.animals.findById('TR-140')).toEqual(added);

    const exited = { ...added, exit: { reason: 'sale' as const, date: new Date(2026, 11, 2) } };
    await store.animals.save(exited);
    const found = await store.animals.findById('TR-140');
    expect(found).toEqual(exited);
    expect(found?.exit?.date).toBeInstanceOf(Date);

    await store.animals.remove('TR-140');
    expect(await store.animals.findById('TR-140')).toBeNull();
  });

  it("removes only the given animal's weighings", async () => {
    const store = await createStore();

    await store.weighings.removeByAnimal('TR-101');

    expect(await store.weighings.findByAnimalIds(['TR-101'])).toEqual([]);
    expect(await store.weighings.findByAnimalIds(['TR-900'])).toHaveLength(1);
  });
});

describe.each(adapters)('HerdStore atomicity: %s', (_name, createStore) => {
  it('applies every write of an atomic unit and returns its result', async () => {
    const store = await createStore();

    const result = await store.atomically(async () => {
      await store.weighings.add({ id: 'w3', animalId: 'TR-102', weightKg: 290, weighedAt: new Date(2026, 10, 3) });
      await store.animals.save({ id: 'TR-102', lotId: 'lot-1', tag: '102', sex: 'male', origin: 'Feria' });
      return 'done';
    });

    expect(result).toBe('done');
    expect(await store.weighings.findByAnimalIds(['TR-102'])).toHaveLength(1);
    expect(await store.animals.findById('TR-102')).toMatchObject({ origin: 'Feria' });
  });

  it('runs units one at a time, so a check and its write are never interleaved', async () => {
    const store = await createStore();
    // Each unit adds a weighing only if the animal has none yet: run together, exactly one may write.
    const addFirstWeighing = (id: string) =>
      store.atomically(async () => {
        if ((await store.weighings.findByAnimalIds(['TR-102'])).length > 0) return false;
        await store.weighings.add({ id, animalId: 'TR-102', weightKg: 290, weighedAt: new Date(2026, 10, 3) });
        return true;
      });

    const results = await Promise.all([addFirstWeighing('w3'), addFirstWeighing('w4')]);

    expect(results.sort()).toEqual([false, true]);
    expect(await store.weighings.findByAnimalIds(['TR-102'])).toHaveLength(1);
  });

  it('undoes every write of an atomic unit that fails, and rethrows its error', async () => {
    const store = await createStore();
    const failure = new Error('second write failed');

    const unit = store.atomically(async () => {
      await store.weighings.add({ id: 'w3', animalId: 'TR-102', weightKg: 290, weighedAt: new Date(2026, 10, 3) });
      await store.animals.remove('TR-101');
      await store.weighings.removeByAnimal('TR-101');
      throw failure;
    });

    await expect(unit).rejects.toBe(failure);
    expect(await store.weighings.findByAnimalIds(['TR-101', 'TR-102'])).toEqual([snapshot.weighings[0]]);
    expect((await store.animals.findAll()).map((a) => a.id).sort()).toEqual(['TR-101', 'TR-102', 'TR-900']);
  });
});

describe('Dexie herd store', () => {
  it('seeds only an empty database, so stored weighings survive a restart', async () => {
    const db = new GanadoDatabase(`ganado-test-${++dbSeq}`);
    databases.push(db);
    const first = await createDexieHerdStore(db, snapshot);
    await first.weighings.add({ id: 'w3', animalId: 'TR-101', weightKg: 315, weighedAt: new Date() });

    const restarted = await createDexieHerdStore(db, snapshot);

    expect(await restarted.weighings.findByAnimalIds(['TR-101'])).toHaveLength(2);
  });
});
