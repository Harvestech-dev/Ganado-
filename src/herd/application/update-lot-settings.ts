import { changeLotSettings, type Lot, type LotSettings } from '../domain/lot';
import { findLotOrThrow } from './lookups';
import type { HerdStore } from './ports';

export interface UpdateLotSettingsCommand extends LotSettings {
  readonly lotId: string;
}

export const updateLotSettings =
  ({ lots }: Pick<HerdStore, 'lots'>) =>
  async ({ lotId, ...settings }: UpdateLotSettingsCommand): Promise<Lot> => {
    const lot = await findLotOrThrow(lots, lotId);

    const changed = changeLotSettings(lot, settings);
    await lots.save(changed);
    return changed;
  };
