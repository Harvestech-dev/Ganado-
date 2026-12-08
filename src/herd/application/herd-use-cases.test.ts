import { describe, expect, it } from 'vitest';
import { InvalidWeightError } from '../domain/weighing';
import { getLotOverview } from './get-lot-overview';
import { InvalidLotSettingsError } from '../domain/lot';
import { AnimalNotFoundError, LotNotFoundError } from './lookups';
import { ImplausibleWeightError, registerWeighing } from './register-weighing';
import { updateLotSettings } from './update-lot-settings';
import { createTestDeps, NOW, testSnapshot } from './test-support';

const setup = () => {
  const deps = createTestDeps();
  return { overview: getLotOverview(deps), register: registerWeighing(deps), updateSettings: updateLotSettings(deps), store: deps };
};

describe('getLotOverview', () => {
  it('returns each animal performance, the projection for today and the lot summary', async () => {
    const { overview } = setup();

    const result = await overview({ lotId: 'lot-1' });

    expect(result.lot).toEqual({ id: 'lot-1', name: 'Lote piloto', targetDailyGainKg: 1, dailyCostPerHead: 1800, maxWeightDeviation: 0.15 });
    expect(result.animals).toEqual([
      expect.objectContaining({
        tag: '101',
        breed: 'Brangus',
        entryWeightKg: 300,
        currentWeightKg: 320,
        dailyGainKg: 1,
        status: 'excellent',
        projectedWeightTodayKg: 330,
      }),
    ]);
    expect(result.summary.headCount).toBe(1);
  });

  it('returns the weight curve of the lot and of each animal', async () => {
    const { overview } = setup();

    const result = await overview({ lotId: 'lot-1' });

    const expected = [
      { date: new Date(2026, 10, 2), averageWeightKg: 300, expectedWeightKg: 300, weighedCount: 1 },
      { date: new Date(2026, 10, 22), averageWeightKg: 320, expectedWeightKg: 320, weighedCount: 1 },
    ];
    expect(result.weightCurve).toEqual(expected);
    expect(result.animals[0].weightCurve).toEqual(expected);
  });

  it('says whether each animal was already weighed today, by calendar day', async () => {
    const { overview, register } = setup();
    expect((await overview({ lotId: 'lot-1' })).animals[0].weighedToday).toBe(false);

    await register({ animalId: 'TR-101', weightKg: 330 });

    expect((await overview({ lotId: 'lot-1' })).animals[0].weighedToday).toBe(true);
  });

  it('counts a weighing late the day before as not weighed today', async () => {
    const lateYesterday = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - 1, 23, 59);
    const snapshot = testSnapshot();
    const deps = createTestDeps({ ...snapshot, weighings: [...snapshot.weighings, { id: 'w2', animalId: 'TR-101', weightKg: 329, weighedAt: lateYesterday }] });

    const result = await getLotOverview(deps)({ lotId: 'lot-1' });

    expect(result.animals[0].weighedToday).toBe(false);
  });
});

describe('registerWeighing', () => {
  it('stores a weighing dated now and returns what was registered', async () => {
    const { overview, register, store } = setup();

    const result = await register({ animalId: 'TR-101', weightKg: 326 });

    expect(result).toEqual({ tag: '101', weightKg: 326 });
    expect(await store.weighings.findByAnimalIds(['TR-101'])).toContainEqual({
      id: 'new-1',
      animalId: 'TR-101',
      weightKg: 326,
      weighedAt: NOW,
    });
    const after = await overview({ lotId: 'lot-1' });
    expect(after.animals[0]).toMatchObject({ currentWeightKg: 326, previousWeightKg: 320, dailyGainKg: 0.6 });
  });

  it('fails when the animal does not exist', async () => {
    const { register } = setup();

    await expect(register({ animalId: 'missing', weightKg: 300 })).rejects.toThrow(AnimalNotFoundError);
  });

  it('rejects an invalid weight without storing anything', async () => {
    const { register, store } = setup();

    await expect(register({ animalId: 'TR-101', weightKg: 0 })).rejects.toThrow(InvalidWeightError);
    expect(await store.weighings.findByAnimalIds(['TR-101'])).toHaveLength(2);
  });

  it('refuses a weight far from the expected one unless the operator confirms it', async () => {
    const { register, store } = setup();

    const refused = register({ animalId: 'TR-101', weightKg: 3260 });
    await expect(refused).rejects.toThrow(ImplausibleWeightError);
    await expect(refused).rejects.toMatchObject({ verdict: { plausible: false, expectedWeightKg: 330 } });
    expect(await store.weighings.findByAnimalIds(['TR-101'])).toHaveLength(2);

    const result = await register({ animalId: 'TR-101', weightKg: 3260, confirmImplausible: true });
    expect(result).toEqual({ tag: '101', weightKg: 3260 });
    expect(await store.weighings.findByAnimalIds(['TR-101'])).toHaveLength(3);
  });
});

describe('updateLotSettings', () => {
  const settings = { targetDailyGainKg: 1.2, dailyCostPerHead: 2100, maxWeightDeviation: 0.05 };

  it('stores the new settings and the overview uses them', async () => {
    const { overview, updateSettings, store } = setup();

    const lot = await updateSettings({ lotId: 'lot-1', ...settings });

    expect(lot).toEqual({ id: 'lot-1', name: 'Lote piloto', ...settings });
    expect(await store.lots.findById('lot-1')).toEqual(lot);
    expect((await overview({ lotId: 'lot-1' })).lot).toEqual(lot);
  });

  it('rejects invalid settings without storing anything', async () => {
    const { updateSettings, store } = setup();
    const before = await store.lots.findById('lot-1');

    await expect(updateSettings({ lotId: 'lot-1', ...settings, targetDailyGainKg: 0 })).rejects.toThrow(InvalidLotSettingsError);
    expect(await store.lots.findById('lot-1')).toEqual(before);
  });

  it('fails when the lot does not exist', async () => {
    const { updateSettings } = setup();

    await expect(updateSettings({ lotId: 'missing', ...settings })).rejects.toThrow(LotNotFoundError);
  });

  it('makes the chute check weighings against the lot deviation', async () => {
    const { register, updateSettings } = setup();
    await updateSettings({ lotId: 'lot-1', targetDailyGainKg: 1, dailyCostPerHead: 1800, maxWeightDeviation: 0.05 });

    await expect(register({ animalId: 'TR-101', weightKg: 340 })).resolves.toEqual({ tag: '101', weightKg: 340 });
    await expect(register({ animalId: 'TR-101', weightKg: 350 })).rejects.toThrow(ImplausibleWeightError);
  });
});
