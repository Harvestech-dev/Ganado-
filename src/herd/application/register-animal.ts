import { assertEntryDate, createAnimal, type Animal, type AnimalDetails } from '../domain/animal';
import { momentOn } from '../domain/calendar';
import { createWeighing } from '../domain/weighing';
import { findLotOrThrow } from './lookups';
import type { Clock, HerdStore, IdGenerator } from './ports';

export interface RegisterAnimalCommand {
  readonly lotId: string;
  readonly details: AnimalDetails;
  readonly entryDate: Date;
  readonly entryWeightKg: number;
}

type Deps = HerdStore & { clock: Clock; newId: IdGenerator };

/** Registers an animal with its entry weighing, so an animal never exists without weighings. */
export const registerAnimal =
  ({ lots, animals, weighings, clock, newId }: Deps) =>
  async ({ lotId, details, entryDate, entryWeightKg }: RegisterAnimalCommand): Promise<Animal> => {
    await findLotOrThrow(lots, lotId);
    const now = clock();
    // Validate everything before writing anything.
    const animal = createAnimal({ id: newId(), lotId, details, existing: await animals.findAll() });
    assertEntryDate(entryDate, now);
    const entry = createWeighing({ id: newId(), animalId: animal.id, weightKg: entryWeightKg, weighedAt: momentOn(entryDate, now) });

    // Weighing first: if the second write fails, an orphan weighing is invisible, an animal without weighings is not.
    await weighings.add(entry);
    await animals.add(animal);
    return animal;
  };
