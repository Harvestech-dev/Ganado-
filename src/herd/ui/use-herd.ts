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
import { tryRefresh, withRefresh } from './with-refresh';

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
  /**
   * The last read of the lot failed. Before the first read this means the lot could not be opened;
   * after a change, that the change was saved but the screens show older data until the next read.
   */
  const [loadFailed, setLoadFailed] = useState(false);

  const refresh = useCallback(async () => {
    setOverview(await useCases.getLotOverview({ lotId }));
    setLoadFailed(false);
  }, [useCases, lotId]);

  const reportLoadFailed = useCallback(() => setLoadFailed(true), []);

  /** Reads the lot again; also the retry when opening it failed. */
  const reload = useCallback(() => {
    setLoadFailed(false);
    void tryRefresh(refresh, reportLoadFailed);
  }, [refresh, reportLoadFailed]);

  useEffect(() => {
    reload();
  }, [reload]);

  const actions = useMemo((): HerdActions => {
    const refreshing = withRefresh(refresh, reportLoadFailed);
    return {
      registerWeighing: refreshing(useCases.registerWeighing),
      updateLotSettings: refreshing(useCases.updateLotSettings),
      registerAnimal: refreshing(useCases.registerAnimal),
      updateAnimal: refreshing(useCases.updateAnimal),
      registerAnimalExit: refreshing(useCases.registerAnimalExit),
      deleteAnimal: refreshing(useCases.deleteAnimal),
    };
  }, [useCases, refresh, reportLoadFailed]);

  return { overview, loadFailed, reload, ...actions };
}
