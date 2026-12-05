import type { Lot } from '../domain/lot';
import { summarizeLot, type LotSummary } from '../domain/lot-summary';
import { assessPerformance } from '../domain/performance';
import { weightCurve, type WeightCurvePoint } from '../domain/weight-curve';
import type { Weighing } from '../domain/weighing';
import { toAnimalOverview, type AnimalOverview } from './animal-overview';
import type { Clock, HerdStore } from './ports';

export interface LotOverview {
  readonly lot: Lot;
  readonly animals: AnimalOverview[];
  readonly summary: LotSummary;
  readonly weightCurve: WeightCurvePoint[];
}

export class LotNotFoundError extends Error {
  constructor(lotId: string) {
    super(`Lot not found: ${lotId}`);
    this.name = 'LotNotFoundError';
  }
}

type Deps = Pick<HerdStore, 'lots' | 'animals' | 'weighings'> & { clock: Clock };

export const getLotOverview =
  ({ lots, animals, weighings, clock }: Deps) =>
  async ({ lotId }: { lotId: string }): Promise<LotOverview> => {
    const lot = await lots.findById(lotId);
    if (!lot) throw new LotNotFoundError(lotId);

    const herd = await animals.findByLot(lotId);
    const history = groupByAnimal(await weighings.findByAnimalIds(herd.map((a) => a.id)));
    const today = clock();

    const target = lot.targetDailyGainKg;
    const assessed = herd.map((animal) => {
      const animalWeighings = history.get(animal.id) ?? [];
      return { animal, performance: assessPerformance(animalWeighings, target), curve: weightCurve([animalWeighings], target) };
    });

    return {
      lot,
      animals: assessed.map(({ animal, performance, curve }) => toAnimalOverview(animal, performance, curve, target, today)),
      summary: summarizeLot(assessed.map(({ performance }) => performance), target),
      weightCurve: weightCurve([...history.values()], target),
    };
  };

function groupByAnimal(weighings: readonly Weighing[]): Map<string, Weighing[]> {
  const grouped = new Map<string, Weighing[]>();
  for (const weighing of weighings) {
    grouped.set(weighing.animalId, [...(grouped.get(weighing.animalId) ?? []), weighing]);
  }
  return grouped;
}
