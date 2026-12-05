/** Everything needed to compare selling a head today against keeping it on feed. Prices are per kg live weight. */
export interface SaleSimulationInput {
  readonly weightKg: number;
  /** Expected daily gain from now on; negative when the animal is losing weight. */
  readonly dailyGainKg: number;
  readonly priceTodayPerKg: number;
  /** Estimated price in 30 days, reflecting a category change if the animal will reach it. */
  readonly priceIn30DaysPerKg: number;
  /** Feed plus health cost per head and day. */
  readonly dailyCostPerHead: number;
  /** Commission, freight and shrink, as a percentage of the gross sale. */
  readonly saleExpensesPct: number;
}

export interface SaleScenario {
  readonly days: number;
  readonly projectedWeightKg: number;
  readonly pricePerKg: number;
  readonly netSaleValue: number;
  readonly feedCost: number;
  /** Net sale value minus the value of selling today, minus the feed cost of waiting. */
  readonly incrementalMargin: number;
}

export interface SaleSimulation {
  readonly scenarios: SaleScenario[];
  readonly best: SaleScenario;
  /** Daily gain at which keeping the animal 30 more days earns exactly the same as selling today. */
  readonly breakEvenDailyGainKg: number;
}

export class InvalidSimulationError extends Error {
  constructor(reason: string) {
    super(`Invalid sale simulation: ${reason}`);
    this.name = 'InvalidSimulationError';
  }
}

const PRICE_FORECAST_DAYS = 30;
export const SCENARIO_DAYS = [0, 15, 30] as const;

function validate(input: SaleSimulationInput): void {
  const positive = (value: number) => Number.isFinite(value) && value > 0;
  if (!positive(input.weightKg)) throw new InvalidSimulationError('weight must be positive');
  if (!Number.isFinite(input.dailyGainKg)) throw new InvalidSimulationError('daily gain must be a number');
  if (!positive(input.priceTodayPerKg) || !positive(input.priceIn30DaysPerKg)) {
    throw new InvalidSimulationError('prices must be positive');
  }
  if (!Number.isFinite(input.dailyCostPerHead) || input.dailyCostPerHead < 0) {
    throw new InvalidSimulationError('daily cost cannot be negative');
  }
  if (!Number.isFinite(input.saleExpensesPct) || input.saleExpensesPct < 0 || input.saleExpensesPct >= 100) {
    throw new InvalidSimulationError('sale expenses must be between 0% and 100%');
  }
}

const netFactor = (input: SaleSimulationInput) => 1 - input.saleExpensesPct / 100;

/** Linear between today and the 30-day estimate; beyond 30 days the same trend is extended. */
const priceAt = (input: SaleSimulationInput, days: number) =>
  input.priceTodayPerKg + ((input.priceIn30DaysPerKg - input.priceTodayPerKg) * days) / PRICE_FORECAST_DAYS;

export function saleScenario(input: SaleSimulationInput, days: number): SaleScenario {
  const projectedWeightKg = input.weightKg + input.dailyGainKg * days;
  const pricePerKg = priceAt(input, days);
  const netSaleValue = projectedWeightKg * pricePerKg * netFactor(input);
  const netValueToday = input.weightKg * input.priceTodayPerKg * netFactor(input);
  const feedCost = input.dailyCostPerHead * days;
  return {
    days,
    projectedWeightKg,
    pricePerKg,
    netSaleValue,
    feedCost,
    incrementalMargin: netSaleValue - netValueToday - feedCost,
  };
}

/**
 * Daily gain that makes waiting `days` break even. The new kilos must pay for the feed AND for the
 * value the current kilos lose if the price drops:
 *   g = (cost·days / netFactor + weight · (priceToday − priceAtDay)) / (days · priceAtDay)
 */
export function breakEvenDailyGainKg(input: SaleSimulationInput, days: number): number {
  const price = priceAt(input, days);
  const feed = (input.dailyCostPerHead * days) / netFactor(input);
  const depreciation = input.weightKg * (input.priceTodayPerKg - price);
  return (feed + depreciation) / (days * price);
}

export function simulateSale(input: SaleSimulationInput): SaleSimulation {
  validate(input);
  const scenarios = SCENARIO_DAYS.map((days) => saleScenario(input, days));
  const best = scenarios.reduce((a, b) => (b.incrementalMargin > a.incrementalMargin ? b : a));
  return { scenarios, best, breakEvenDailyGainKg: breakEvenDailyGainKg(input, PRICE_FORECAST_DAYS) };
}

export function marginCurve(input: SaleSimulationInput, maxDays: number): SaleScenario[] {
  validate(input);
  return Array.from({ length: maxDays + 1 }, (_, days) => saleScenario(input, days));
}
