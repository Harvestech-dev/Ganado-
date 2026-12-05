// Example values to fill the simulator quickly. They are NOT live market quotes:
// replace them with a real price source before using the simulator for decisions.

export interface MarketPreset {
  readonly label: string;
  readonly priceTodayPerKg: number;
  readonly priceIn30DaysPerKg: number;
}

export const MARKET_PRESETS: MarketPreset[] = [
  { label: 'Ternero invernada', priceTodayPerKg: 4250, priceIn30DaysPerKg: 4050 },
  { label: 'Novillito 260–320 kg', priceTodayPerKg: 4050, priceIn30DaysPerKg: 4000 },
  { label: 'Novillito 320–380 kg', priceTodayPerKg: 4000, priceIn30DaysPerKg: 3920 },
  { label: 'Novillo faena >380 kg', priceTodayPerKg: 3880, priceIn30DaysPerKg: 3880 },
];

export const COST_PRESETS = [
  { label: 'Pastura + suplemento', dailyCostPerHead: 1450 },
  { label: 'Dieta piloto', dailyCostPerHead: 1800 },
  { label: 'Maíz alto', dailyCostPerHead: 2250 },
];

export const SALE_CHANNELS = [
  { label: 'Venta directa, sin flete (0%)', saleExpensesPct: 0 },
  { label: 'Venta directa con flete y merma (3,5%)', saleExpensesPct: 3.5 },
  { label: 'Remate feria / consignatario (7%)', saleExpensesPct: 7 },
];

export const DEFAULT_MARKET = MARKET_PRESETS[2];
export const DEFAULT_SALE_EXPENSES_PCT = 3.5;
