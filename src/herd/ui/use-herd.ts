import { useCallback, useEffect, useState } from 'react';
import type { LotOverview } from '../application/get-lot-overview';
import type { RegisteredWeighing, RegisterWeighingCommand } from '../application/register-weighing';
import type { UpdateLotSettingsCommand } from '../application/update-lot-settings';
import type { Lot } from '../domain/lot';

export interface HerdUseCases {
  getLotOverview(query: { lotId: string }): Promise<LotOverview>;
  registerWeighing(command: RegisterWeighingCommand): Promise<RegisteredWeighing>;
  updateLotSettings(command: UpdateLotSettingsCommand): Promise<Lot>;
}

export function useHerd(useCases: HerdUseCases, lotId: string) {
  const [overview, setOverview] = useState<LotOverview | null>(null);

  const refresh = useCallback(async () => {
    setOverview(await useCases.getLotOverview({ lotId }));
  }, [useCases, lotId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const registerWeighing = useCallback(
    async (command: RegisterWeighingCommand) => {
      const result = await useCases.registerWeighing(command);
      await refresh();
      return result;
    },
    [useCases, refresh],
  );

  const updateLotSettings = useCallback(
    async (command: UpdateLotSettingsCommand) => {
      const lot = await useCases.updateLotSettings(command);
      await refresh();
      return lot;
    },
    [useCases, refresh],
  );

  return { overview, registerWeighing, updateLotSettings };
}
