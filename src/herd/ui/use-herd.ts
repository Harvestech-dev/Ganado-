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
import { withRefresh } from './with-refresh';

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
  /** A change was saved but the lot could not be reloaded: the screens show older data until the next reload. */
  const [outOfDate, setOutOfDate] = useState(false);

  const refresh = useCallback(async () => {
    setOverview(await useCases.getLotOverview({ lotId }));
    setOutOfDate(false);
  }, [useCases, lotId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const actions = useMemo((): HerdActions => {
    const refreshing = withRefresh(refresh, () => setOutOfDate(true));
    return {
      registerWeighing: refreshing(useCases.registerWeighing),
      updateLotSettings: refreshing(useCases.updateLotSettings),
      registerAnimal: refreshing(useCases.registerAnimal),
      updateAnimal: refreshing(useCases.updateAnimal),
      registerAnimalExit: refreshing(useCases.registerAnimalExit),
      deleteAnimal: refreshing(useCases.deleteAnimal),
    };
  }, [useCases, refresh]);

  return { overview, outOfDate, ...actions };
}
