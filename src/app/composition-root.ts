import { simulateSaleUseCase, type SaleSimulationResult, type SimulateSaleCommand } from '../economics/application/simulate-sale';
import { getLotOverview } from '../herd/application/get-lot-overview';
import { registerWeighing } from '../herd/application/register-weighing';
import { updateLotSettings } from '../herd/application/update-lot-settings';
import { deleteAnimal } from '../herd/application/delete-animal';
import { registerAnimal } from '../herd/application/register-animal';
import { registerAnimalExit } from '../herd/application/register-animal-exit';
import { updateAnimal } from '../herd/application/update-animal';
import type { HerdStore } from '../herd/application/ports';
import type { Lot } from '../herd/domain/lot';
import { maxDeviationFromExpected } from '../herd/domain/weight-plausibility';
import { createDexieHerdStore, GanadoDatabase } from '../herd/infrastructure/dexie/dexie-herd-store';
import { createPilotSeed, PILOT_LOT_ID } from '../herd/infrastructure/seed';
import type { HerdUseCases } from '../herd/ui/use-herd';

export interface AppContainer {
  readonly herd: HerdUseCases;
  readonly economics: { simulateSale(command: SimulateSaleCommand): SaleSimulationResult };
  readonly lotId: string;
}

/** The only place that knows concrete adapters. Swap the store here without touching the rest. */
export async function createAppContainer(): Promise<AppContainer> {
  const clock = () => new Date();
  const store = await createDexieHerdStore(new GanadoDatabase(), createPilotSeed(clock()));
  return assembleAppContainer(store, clock);
}

/** Wires the use cases onto a store; component tests use it with the in-memory store. */
export function assembleAppContainer(store: HerdStore, clock: () => Date): AppContainer {
  // Swap the weight plausibility strategy here (e.g. a fixed kg range) without touching the chute or the use case.
  const plausibilityFor = (lot: Lot) => maxDeviationFromExpected(lot.maxWeightDeviation);
  const deps = { ...store, clock, newId: () => crypto.randomUUID(), plausibilityFor };

  return {
    herd: {
      getLotOverview: getLotOverview(deps),
      registerWeighing: registerWeighing(deps),
      updateLotSettings: updateLotSettings(deps),
      registerAnimal: registerAnimal(deps),
      updateAnimal: updateAnimal(deps),
      registerAnimalExit: registerAnimalExit(deps),
      deleteAnimal: deleteAnimal(deps),
    },
    economics: { simulateSale: simulateSaleUseCase },
    lotId: PILOT_LOT_ID,
  };
}
