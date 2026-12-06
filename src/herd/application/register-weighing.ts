import { AnimalAlreadyExitedError, isActive } from '../domain/animal';
import type { Lot } from '../domain/lot';
import { referenceWeightKg, type PlausibilityVerdict, type WeightPlausibilityPolicy } from '../domain/weight-plausibility';
import { createWeighing } from '../domain/weighing';
import { findAnimalOrThrow, findLotOrThrow } from './lookups';
import type { Clock, HerdStore, IdGenerator } from './ports';

export interface RegisterWeighingCommand {
  readonly animalId: string;
  readonly weightKg: number;
  /** The operator checked the scale and confirms a weight the plausibility policy flagged. */
  readonly confirmImplausible?: boolean;
}

export interface RegisteredWeighing {
  readonly tag: string;
  readonly weightKg: number;
}

export class ImplausibleWeightError extends Error {
  constructor(readonly verdict: PlausibilityVerdict) {
    super(`Weight deviates ${Math.round(verdict.deviation * 100)}% from the expected ${verdict.expectedWeightKg} kg`);
    this.name = 'ImplausibleWeightError';
  }
}

/** Builds the plausibility policy for a lot, so each lot can use its own settings (e.g. its max deviation). */
export type PlausibilityPolicyFactory = (lot: Lot) => WeightPlausibilityPolicy;

type Deps = HerdStore & { clock: Clock; newId: IdGenerator; plausibilityFor: PlausibilityPolicyFactory };

export const registerWeighing =
  ({ lots, animals, weighings, atomically, clock, newId, plausibilityFor }: Deps) =>
  ({ animalId, weightKg, confirmImplausible = false }: RegisterWeighingCommand): Promise<RegisteredWeighing> =>
    // One unit: an exit or a delete cannot slip in between checking that the animal is active and saving its weighing.
    atomically(async () => {
      const animal = await findAnimalOrThrow(animals, animalId);
      if (!isActive(animal)) throw new AnimalAlreadyExitedError(animalId);
      const lot = await findLotOrThrow(lots, animal.lotId);

      const weighing = createWeighing({ id: newId(), animalId, weightKg, weighedAt: clock() });

      if (!confirmImplausible) {
        const history = await weighings.findByAnimalIds([animalId]);
        const expectedWeightKg = referenceWeightKg(history, lot.targetDailyGainKg, weighing.weighedAt);
        const verdict = expectedWeightKg === null ? null : plausibilityFor(lot)(weighing.weightKg, { expectedWeightKg });
        if (verdict && !verdict.plausible) throw new ImplausibleWeightError(verdict);
      }

      await weighings.add(weighing);
      return { tag: animal.tag, weightKg: weighing.weightKg };
    });
