import type { HerdSnapshot } from '../application/ports';
import type { Animal } from '../domain/animal';
import { DEFAULT_LOT_SETTINGS } from '../domain/lot';
import type { Weighing } from '../domain/weighing';

export const PILOT_LOT_ID = 'lot-pilot';

const BREEDS = ['Aberdeen Angus', 'Brangus', 'Braford', 'Hereford'];

// [tag, entry kg, previous kg, today kg | null (not weighed yet), breed index]
// Pilot lot of 30 calves, taken from the NotebookLM prototype (docs/Gestión_Económica_Ganadera.html).
const PILOT_CALVES: Array<[number, number, number, number | null, number]> = [
  [101, 304, 326, 338, 0], [102, 298, 321, 334, 1], [103, 310, 332, 339, 0], [104, 291, 312, null, 0],
  [105, 306, 329, 342, 2], [106, 295, 318, 324, 3], [107, 314, 338, 352, 0], [108, 302, 325, 337, 1],
  [109, 308, 331, 343, 0], [110, 296, 319, 326, 2], [111, 312, 336, 349, 0], [112, 300, 324, 336, 1],
  [113, 305, 328, 340, 3], [114, 299, 322, 335, 0], [115, 307, 330, 341, 2], [116, 301, 323, null, 0],
  [117, 309, 332, null, 1], [118, 294, 317, null, 0], [119, 311, 335, null, 2], [120, 303, 326, null, 3],
  [121, 297, 320, null, 0], [122, 313, 337, null, 1], [123, 305, 328, null, 0], [124, 292, 315, null, 2],
  [125, 308, 331, null, 0], [126, 300, 322, null, 1], [127, 315, 339, null, 3], [128, 298, 321, null, 0],
  [129, 306, 329, null, 2], [130, 304, 327, null, 0],
];

const daysBefore = (date: Date, days: number) => new Date(date.getTime() - days * 24 * 60 * 60 * 1000);

/** Sample data relative to `today`: entry 45 days ago, previous weighing 15 days ago. */
export function createPilotSeed(today: Date): HerdSnapshot {
  const animals: Animal[] = [];
  const weighings: Weighing[] = [];

  for (const [tag, entryKg, previousKg, todayKg, breed] of PILOT_CALVES) {
    const animalId = `TR-${tag}`;
    animals.push({ id: animalId, lotId: PILOT_LOT_ID, tag: String(tag), rfid: `032 0000 10148${tag}`, breed: BREEDS[breed], sex: 'male' });
    weighings.push(
      { id: `${animalId}-entry`, animalId, weightKg: entryKg, weighedAt: daysBefore(today, 45) },
      { id: `${animalId}-previous`, animalId, weightKg: previousKg, weighedAt: daysBefore(today, 15) },
    );
    if (todayKg !== null) weighings.push({ id: `${animalId}-today`, animalId, weightKg: todayKg, weighedAt: today });
  }

  return {
    lots: [{ id: PILOT_LOT_ID, name: 'Lote piloto #1', ...DEFAULT_LOT_SETTINGS }],
    animals,
    weighings,
  };
}
