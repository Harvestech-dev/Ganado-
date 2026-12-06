import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DeleteAnimalCommand } from '../application/delete-animal';
import type { LotOverview } from '../application/get-lot-overview';
import type { RegisterAnimalCommand } from '../application/register-animal';
import type { RegisterAnimalExitCommand } from '../application/register-animal-exit';
import type { RegisteredWeighing, RegisterWeighingCommand } from '../application/register-weighing';
import type { UpdateAnimalCommand } from '../application/update-animal';
import type { UpdateLotSettingsCommand } from '../application/update-lot-settings';
import type { Animal } from '../domain/animal';
import type { Lot } from '../domain/lot';

export interface HerdUseCases {
  getLotOverview(query: { lotId: string }): Promise<LotOverview>;
  registerWeighing(command: RegisterWeighingCommand): Promise<RegisteredWeighing>;
  updateLotSettings(command: UpdateLotSettingsCommand): Promise<Lot>;
  registerAnimal(command: RegisterAnimalCommand): Promise<Animal>;
  updateAnimal(command: UpdateAnimalCommand): Promise<Animal>;
  registerAnimalExit(command: RegisterAnimalExitCommand): Promise<Animal>;
  deleteAnimal(command: DeleteAnimalCommand): Promise<void>;
}

export type HerdActions = Omit<HerdUseCases, 'getLotOverview'>;

export function useHerd(useCases: HerdUseCases, lotId: string) {
  const [overview, setOverview] = useState<LotOverview | null>(null);

  const refresh = useCallback(async () => {
    setOverview(await useCases.getLotOverview({ lotId }));
  }, [useCases, lotId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Every change runs its use case and then reloads the lot, so all screens show the new state.
  const actions = useMemo((): HerdActions => {
    const withRefresh =
      <C, R>(action: (command: C) => Promise<R>) =>
      async (command: C) => {
        const result = await action(command);
        await refresh();
        return result;
      };
    return {
      registerWeighing: withRefresh(useCases.registerWeighing),
      updateLotSettings: withRefresh(useCases.updateLotSettings),
      registerAnimal: withRefresh(useCases.registerAnimal),
      updateAnimal: withRefresh(useCases.updateAnimal),
      registerAnimalExit: withRefresh(useCases.registerAnimalExit),
      deleteAnimal: withRefresh(useCases.deleteAnimal),
    };
  }, [useCases, refresh]);

  return { overview, ...actions };
}
