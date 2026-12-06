import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_LOT_SETTINGS } from '../../domain/lot';
import { GanadoDatabase } from './dexie-herd-store';

const NAME = 'ganado-migration-test';

afterEach(async () => {
  await Dexie.delete(NAME);
});

/** A database as the first version of the app left it: lots only had a target daily gain. */
async function createVersion1Database() {
  const v1 = new Dexie(NAME);
  v1.version(1).stores({ lots: 'id', animals: 'id, lotId', weighings: 'id, animalId, weighedAt' });
  await v1.table('lots').add({ id: 'lot-1', name: 'Lote piloto', targetDailyGainKg: 1.1 });
  await v1.table('animals').add({ id: 'TR-101', lotId: 'lot-1', tag: '101' });
  await v1.table('weighings').add({ id: 'w1', animalId: 'TR-101', weightKg: 300.5, weighedAt: new Date(2026, 10, 2) });
  v1.close();
}

describe('GanadoDatabase migrations', () => {
  it('v2 completes stored lots with the default settings, keeping their own values and every weighing', async () => {
    await createVersion1Database();

    const db = new GanadoDatabase(NAME);

    expect(await db.lots.get('lot-1')).toEqual({
      id: 'lot-1',
      name: 'Lote piloto',
      targetDailyGainKg: 1.1,
      dailyCostPerHead: DEFAULT_LOT_SETTINGS.dailyCostPerHead,
      maxWeightDeviation: DEFAULT_LOT_SETTINGS.maxWeightDeviation,
    });
    expect(await db.weighings.toArray()).toEqual([
      { id: 'w1', animalId: 'TR-101', weightKg: 300.5, weighedAt: new Date(2026, 10, 2) },
    ]);
    expect(await db.animals.count()).toBe(1);
    db.close();
  });

  it('v3 marks the sex of animals stored before it was recorded as unknown, keeping everything else', async () => {
    await createVersion1Database();

    const db = new GanadoDatabase(NAME);

    expect(await db.animals.get('TR-101')).toEqual({ id: 'TR-101', lotId: 'lot-1', tag: '101', sex: null });
    expect(await db.weighings.count()).toBe(1);
    db.close();
  });
});
