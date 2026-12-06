import { canDelete, isActive, type Animal, type AnimalExit } from '../domain/animal';
import type { Lot } from '../domain/lot';
import { summarizeLot, type LotSummary } from '../domain/lot-summary';
import { assessPerformance } from '../domain/performance';
import { weightCurve, type WeightCurvePoint } from '../domain/weight-curve';
import type { Weighing } from '../domain/weighing';
import { toAnimalOverview, toExitedAnimalOverview, type AnimalOverview, type ExitedAnimalOverview } from './animal-overview';
import { findLotOrThrow } from './lookups';
import type { Clock, HerdStore } from './ports';

export interface LotOverview {
  readonly lot: Lot;
  /** Active animals, in chute order. The summary and the weight curve only count these. */
  readonly animals: AnimalOverview[];
  readonly exitedAnimals: ExitedAnimalOverview[];
  readonly summary: LotSummary;
  readonly weightCurve: WeightCurvePoint[];
}

type Deps = Pick<HerdStore, 'lots' | 'animals' | 'weighings'> & { clock: Clock };

const hasExited = (animal: Animal): animal is Animal & { exit: AnimalExit } => !isActive(animal);

export const getLotOverview =
  ({ lots, animals, weighings, clock }: Deps) =>
  async ({ lotId }: { lotId: string }): Promise<LotOverview> => {
    const lot = await findLotOrThrow(lots, lotId);
    const herd = await animals.findByLot(lotId);
    const history = groupByAnimal(await weighings.findByAnimalIds(herd.map((a) => a.id)));
    const target = lot.targetDailyGainKg;
    const today = clock();

    const withHistory = <A extends Animal>(animal: A) => {
      const animalWeighings = history.get(animal.id) ?? [];
      return { animal, animalWeighings, performance: assessPerformance(animalWeighings, target) };
    };
    const active = herd.filter(isActive).map(withHistory);

    return {
      lot,
      animals: active.map(({ animal, animalWeighings, performance }) =>
        toAnimalOverview(animal, performance, weightCurve([animalWeighings], target), {
          targetDailyGainKg: target,
          today,
          deletable: canDelete(animal, animalWeighings),
        }),
      ),
      exitedAnimals: herd
        .filter(hasExited)
        .map(withHistory)
        .map(({ animal, animalWeighings, performance }) => toExitedAnimalOverview(animal, performance, weightCurve([animalWeighings], target))),
      summary: summarizeLot(active.map(({ performance }) => performance), target),
      weightCurve: weightCurve(active.map(({ animalWeighings }) => animalWeighings), target),
    };
  };

function groupByAnimal(weighings: readonly Weighing[]): Map<string, Weighing[]> {
  const grouped = new Map<string, Weighing[]>();
  for (const weighing of weighings) {
    grouped.set(weighing.animalId, [...(grouped.get(weighing.animalId) ?? []), weighing]);
  }
  return grouped;
}
