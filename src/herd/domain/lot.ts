/** What the administrator configures for a lot. */
export interface LotSettings {
  /** Daily weight gain goal. */
  readonly targetDailyGainKg: number;
  /** Daily ration and health cost per head, in pesos. */
  readonly dailyCostPerHead: number;
  /** Largest share of the expected weight a weighing may deviate before the chute asks to confirm it (0.15 = 15%). */
  readonly maxWeightDeviation: number;
}

export interface Lot extends LotSettings {
  readonly id: string;
  readonly name: string;
}

export const DEFAULT_LOT_SETTINGS: LotSettings = {
  targetDailyGainKg: 1,
  dailyCostPerHead: 1800,
  maxWeightDeviation: 0.15,
};

export class InvalidLotSettingsError extends Error {
  constructor(
    readonly field: keyof LotSettings,
    value: number,
  ) {
    super(`Invalid ${field}: ${value}`);
    this.name = 'InvalidLotSettingsError';
  }
}

/** Accepted ranges. The upper bounds catch typing mistakes such as "10" instead of "1,0". */
const RULES: Record<keyof LotSettings, (value: number) => boolean> = {
  targetDailyGainKg: (v) => v > 0 && v <= 3,
  dailyCostPerHead: (v) => Number.isFinite(v) && v >= 0,
  maxWeightDeviation: (v) => v >= 0.01 && v <= 0.5,
};

export function changeLotSettings(lot: Lot, settings: LotSettings): Lot {
  for (const field of Object.keys(RULES) as Array<keyof LotSettings>) {
    if (!RULES[field](settings[field])) throw new InvalidLotSettingsError(field, settings[field]);
  }
  return { ...lot, ...settings };
}
