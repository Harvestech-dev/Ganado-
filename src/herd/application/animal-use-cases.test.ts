import { describe, expect, it } from 'vitest';
import { AnimalAlreadyExitedError, InvalidAnimalError } from '../domain/animal';
import { InvalidWeightError } from '../domain/weighing';
import { AnimalNotDeletableError, deleteAnimal } from './delete-animal';
import { getLotOverview } from './get-lot-overview';
import { AnimalNotFoundError, LotNotFoundError } from './lookups';
import { registerAnimal } from './register-animal';
import { registerAnimalExit } from './register-animal-exit';
import { registerWeighing } from './register-weighing';
import { createTestDeps, NOW, testSnapshot } from './test-support';
import { updateAnimal } from './update-animal';

const setup = (snapshot = testSnapshot()) => {
  const deps = createTestDeps(snapshot);
  return {
    store: deps,
    overview: () => getLotOverview(deps)({ lotId: 'lot-1' }),
    register: registerAnimal(deps),
    update: updateAnimal(deps),
    exit: registerAnimalExit(deps),
    remove: deleteAnimal(deps),
    weigh: registerWeighing(deps),
  };
};

const newcomer = {
  lotId: 'lot-1',
  details: { tag: '140', rfid: '032 0000 10148140', breed: 'Hereford', sex: 'female' as const, origin: 'Estancia La Paz' },
  entryDate: new Date(2026, 10, 30),
  entryWeightKg: 280.5,
};

const counts = async ({ store }: ReturnType<typeof setup>) => ({
  animals: (await store.animals.findAll()).length,
  weighings: (await store.weighings.findByAnimalIds((await store.animals.findAll()).map((a) => a.id))).length,
});

describe('registerAnimal', () => {
  it('stores the animal with its entry weighing dated on the entry day, and the overview shows it', async () => {
    const app = setup();

    const animal = await app.register(newcomer);

    expect(animal).toEqual({ id: 'new-1', lotId: 'lot-1', ...newcomer.details });
    expect(await app.store.weighings.findByAnimalIds(['new-1'])).toEqual([
      { id: 'new-2', animalId: 'new-1', weightKg: 280.5, weighedAt: new Date(2026, 10, 30) },
    ]);
    const added = (await app.overview()).animals.find((a) => a.id === 'new-1');
    expect(added).toMatchObject({
      tag: '140',
      rfid: '032 0000 10148140',
      sex: 'female',
      origin: 'Estancia La Paz',
      entryDate: new Date(2026, 10, 30),
      entryWeightKg: 280.5,
      deletable: true,
    });
  });

  it('dates an entry made today at the current time', async () => {
    const app = setup();

    await app.register({ ...newcomer, entryDate: new Date(2026, 11, 2) });

    expect((await app.store.weighings.findByAnimalIds(['new-1']))[0]?.weighedAt).toEqual(NOW);
  });

  it.each([
    ['a future entry date', { entryDate: new Date(2026, 11, 3) }, InvalidAnimalError],
    ['an invalid entry weight', { entryWeightKg: 0 }, InvalidWeightError],
    ['a tag already in the lot', { details: { ...newcomer.details, tag: '101' } }, InvalidAnimalError],
  ] as const)('rejects %s without storing anything', async (_case, change, error) => {
    const app = setup();
    const before = await counts(app);

    await expect(app.register({ ...newcomer, ...change })).rejects.toThrow(error);
    expect(await counts(app)).toEqual(before);
  });

  it('fails when the lot does not exist', async () => {
    await expect(setup().register({ ...newcomer, lotId: 'missing' })).rejects.toThrow(LotNotFoundError);
  });
});

describe('updateAnimal', () => {
  it('stores the corrected details', async () => {
    const app = setup();

    const updated = await app.update({ animalId: 'TR-101', details: { tag: '101', sex: 'male', origin: 'Remate Rosario' } });

    expect(updated).toEqual({ id: 'TR-101', lotId: 'lot-1', tag: '101', sex: 'male', origin: 'Remate Rosario' });
    expect(await app.store.animals.findById('TR-101')).toEqual(updated);
  });

  it('rejects a duplicate tag and an unknown animal', async () => {
    const app = setup();
    await app.register(newcomer);

    await expect(app.update({ animalId: 'TR-101', details: { tag: '140', sex: 'male' } })).rejects.toThrow(InvalidAnimalError);
    await expect(app.update({ animalId: 'missing', details: { tag: '9', sex: 'male' } })).rejects.toThrow(AnimalNotFoundError);
  });
});

describe('registerAnimalExit', () => {
  it('takes the animal out of the active lot, keeps its history and stores the sale weight as a weighing', async () => {
    const app = setup();
    await app.register(newcomer);

    await app.exit({ animalId: 'TR-101', reason: 'sale', date: new Date(2026, 11, 2), exitWeightKg: 331 });

    const overview = await app.overview();
    expect(overview.animals.map((a) => a.id)).toEqual(['new-1']);
    expect(overview.summary.headCount).toBe(1);
    expect(overview.exitedAnimals).toEqual([
      expect.objectContaining({ id: 'TR-101', tag: '101', exit: { reason: 'sale', date: new Date(2026, 11, 2) }, lastWeightKg: 331 }),
    ]);
    expect(await app.store.weighings.findByAnimalIds(['TR-101'])).toHaveLength(3);
  });

  it('keeps the whole weighing history of an exited animal readable, with its entry weight', async () => {
    const app = setup();
    await app.exit({ animalId: 'TR-101', reason: 'sale', date: new Date(2026, 11, 2), exitWeightKg: 331 });

    const [exited] = (await app.overview()).exitedAnimals;
    expect(exited).toMatchObject({ entryWeightKg: 300 });
    expect(exited?.weightCurve.map((p) => [p.date.getDate(), p.averageWeightKg])).toEqual([
      [2, 300],
      [22, 320],
      [2, 331],
    ]);
  });

  it('rejects an exit dated before the last weighing, when the animal was still in the lot', async () => {
    const app = setup();
    const before = await counts(app);

    await expect(app.exit({ animalId: 'TR-101', reason: 'sale', date: new Date(2026, 10, 21), exitWeightKg: 330 })).rejects.toThrow(
      expect.objectContaining({ field: 'exitDate', reason: 'invalid' }),
    );
    expect(await counts(app)).toEqual(before);
  });

  it('counts a sale weight taken on the day of the last weighing as the last weight', async () => {
    const chuteWeighedAt = new Date(2026, 10, 22, 10, 15);
    const snapshot = testSnapshot();
    const app = setup({ ...snapshot, weighings: snapshot.weighings.map((w) => (w.id === 'w1' ? { ...w, weighedAt: chuteWeighedAt } : w)) });

    await app.exit({ animalId: 'TR-101', reason: 'sale', date: new Date(2026, 10, 22), exitWeightKg: 318.5 });

    const [exited] = (await app.overview()).exitedAnimals;
    expect(exited?.lastWeightKg).toBe(318.5);
  });

  it('rejects an exit before the entry day and a second exit', async () => {
    const app = setup();

    await expect(app.exit({ animalId: 'TR-101', reason: 'death', date: new Date(2026, 10, 1) })).rejects.toThrow(InvalidAnimalError);
    await app.exit({ animalId: 'TR-101', reason: 'death', date: new Date(2026, 11, 1) });
    await expect(app.exit({ animalId: 'TR-101', reason: 'sale', date: NOW })).rejects.toThrow(AnimalAlreadyExitedError);
  });

  it('closes the chute for an exited animal', async () => {
    const app = setup();
    await app.exit({ animalId: 'TR-101', reason: 'transfer', date: NOW });

    await expect(app.weigh({ animalId: 'TR-101', weightKg: 330 })).rejects.toThrow(AnimalAlreadyExitedError);
  });
});

describe('deleteAnimal', () => {
  it('removes a loading mistake together with its entry weighing', async () => {
    const app = setup();
    const before = await counts(app);
    await app.register(newcomer);

    await app.remove({ animalId: 'new-1' });

    expect(await counts(app)).toEqual(before);
  });

  it('refuses once the animal was weighed at the chute, even on its entry day, and keeps both weighings', async () => {
    const app = setup();
    await app.register({ ...newcomer, entryDate: NOW });
    await app.weigh({ animalId: 'new-1', weightKg: 281 });
    const before = await counts(app);

    await expect(app.remove({ animalId: 'new-1' })).rejects.toThrow(AnimalNotDeletableError);
    expect(await counts(app)).toEqual(before);
    expect((await app.overview()).animals.find((a) => a.id === 'new-1')).toMatchObject({ deletable: false });
  });

  it('refuses to delete an animal with history, which is exited instead', async () => {
    const app = setup();

    await expect(app.remove({ animalId: 'TR-101' })).rejects.toThrow(AnimalNotDeletableError);
    expect((await app.overview()).animals[0]).toMatchObject({ id: 'TR-101', deletable: false });
  });
});

describe('chute weighing and deletion at the same time', () => {
  it('never reports a weighing as saved and then loses it', async () => {
    const app = setup();
    await app.register({ ...newcomer, entryDate: NOW });

    const [weighed, deleted] = await Promise.allSettled([app.weigh({ animalId: 'new-1', weightKg: 281 }), app.remove({ animalId: 'new-1' })]);

    // Units run in call order: the weighing wins and the delete is refused. Both succeeding would mean the weighing was lost.
    expect(weighed.status).toBe('fulfilled');
    expect(deleted).toMatchObject({ status: 'rejected', reason: expect.any(AnimalNotDeletableError) });
    expect(await app.store.animals.findById('new-1')).not.toBeNull();
    expect(await app.store.weighings.findByAnimalIds(['new-1'])).toHaveLength(2);
  });
});

describe('two-step changes are all-or-nothing', () => {
  const failing = () => {
    const deps = createTestDeps();
    const failure = new Error('storage failed');
    const failOn = <A extends unknown[]>(_method: (...args: A) => Promise<void>) => async (..._args: A) => {
      throw failure;
    };
    return { deps, failure, failOn };
  };
  const snapshotOf = async (deps: ReturnType<typeof createTestDeps>) => ({
    animals: await deps.animals.findAll(),
    weighings: await deps.weighings.findByAnimalIds((await deps.animals.findAll()).map((a) => a.id).concat('new-1')),
  });

  it('registering keeps no entry weighing when the animal cannot be stored', async () => {
    const { deps, failure, failOn } = failing();
    const before = await snapshotOf(deps);
    const register = registerAnimal({ ...deps, animals: { ...deps.animals, add: failOn(deps.animals.add) } });

    await expect(register(newcomer)).rejects.toBe(failure);
    expect(await snapshotOf(deps)).toEqual(before);
  });

  it('exiting keeps no sale weighing when the exit cannot be stored', async () => {
    const { deps, failure, failOn } = failing();
    const before = await snapshotOf(deps);
    const exit = registerAnimalExit({ ...deps, animals: { ...deps.animals, save: failOn(deps.animals.save) } });

    await expect(exit({ animalId: 'TR-101', reason: 'sale', date: NOW, exitWeightKg: 331 })).rejects.toBe(failure);
    expect(await snapshotOf(deps)).toEqual(before);
  });

  it('deleting keeps the animal when its weighings cannot be removed', async () => {
    const { deps, failure, failOn } = failing();
    await registerAnimal(deps)(newcomer);
    const before = await snapshotOf(deps);
    const remove = deleteAnimal({ ...deps, weighings: { ...deps.weighings, removeByAnimal: failOn(deps.weighings.removeByAnimal) } });

    await expect(remove({ animalId: 'new-1' })).rejects.toBe(failure);
    expect(await snapshotOf(deps)).toEqual(before);
  });
});
