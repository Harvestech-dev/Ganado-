import { exitAnimal, type Animal, type ExitReason } from '../domain/animal';
import { closingMomentOn, dailyHistory } from '../domain/calendar';
import { createWeighing } from '../domain/weighing';
import { findAnimalOrThrow } from './lookups';
import type { Clock, HerdStore, IdGenerator } from './ports';

export interface RegisterAnimalExitCommand {
  readonly animalId: string;
  readonly reason: ExitReason;
  readonly date: Date;
  /** Weight at the exit (usually for a sale). Stored as one more weighing. */
  readonly exitWeightKg?: number;
}

type Deps = Pick<HerdStore, 'animals' | 'weighings' | 'atomically'> & { clock: Clock; newId: IdGenerator };

/** The animal leaves the lot (sale, death, transfer); its history is kept. */
export const registerAnimalExit =
  ({ animals, weighings, atomically, clock, newId }: Deps) =>
  ({ animalId, reason, date, exitWeightKg }: RegisterAnimalExitCommand): Promise<Animal> =>
    // One unit: the sale weighing is kept only together with the exit.
    atomically(async () => {
      const animal = await findAnimalOrThrow(animals, animalId);
      const last = dailyHistory(await weighings.findByAnimalIds([animalId])).at(-1);
      if (!last) throw new Error(`Animal without weighings: ${animalId}`);
      const now = clock();

      const exited = exitAnimal(animal, { reason, date }, { lastWeighedAt: last.weighedAt, today: now });
      const exitWeighing =
        exitWeightKg === undefined
          ? null
          : createWeighing({ id: newId(), animalId, weightKg: exitWeightKg, weighedAt: closingMomentOn(date, now) });

      if (exitWeighing) await weighings.add(exitWeighing);
      await animals.save(exited);
      return exited;
    });
