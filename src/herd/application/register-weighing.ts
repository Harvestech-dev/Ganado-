import type { Lot } from '../domain/lot';
import { referenceWeightKg, type PlausibilityVerdict, type WeightPlausibilityPolicy } from '../domain/weight-plausibility';
import { createWeighing } from '../domain/weighing';
import { LotNotFoundError } from './get-lot-overview';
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

export class AnimalNotFoundError extends Error {
  constructor(animalId: string) {
    super(`Animal not found: ${animalId}`);
    this.name = 'AnimalNotFoundError';
  }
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
  ({ lots, animals, weighings, clock, newId, plausibilityFor }: Deps) =>
  async ({ animalId, weightKg, confirmImplausible = false }: RegisterWeighingCommand): Promise<RegisteredWeighing> => {
    const animal = await animals.findById(animalId);
    if (!animal) throw new AnimalNotFoundError(animalId);
    const lot = await lots.findById(animal.lotId);
    if (!lot) throw new LotNotFoundError(animal.lotId);

    const weighing = createWeighing({ id: newId(), animalId, weightKg, weighedAt: clock() });

    if (!confirmImplausible) {
      const history = await weighings.findByAnimalIds([animalId]);
      const expectedWeightKg = referenceWeightKg(history, lot.targetDailyGainKg, weighing.weighedAt);
      const verdict = expectedWeightKg === null ? null : plausibilityFor(lot)(weighing.weightKg, { expectedWeightKg });
      if (verdict && !verdict.plausible) throw new ImplausibleWeightError(verdict);
    }

    await weighings.add(weighing);
    return { tag: animal.tag, weightKg: weighing.weightKg };
  };
