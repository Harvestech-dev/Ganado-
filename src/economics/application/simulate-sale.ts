import {
  InvalidSimulationError,
  marginCurve,
  simulateSale,
  type SaleScenario,
  type SaleSimulation,
  type SaleSimulationInput,
} from '../domain/sale-simulation';

export interface SimulateSaleCommand extends SaleSimulationInput {
  /** 1 for a single animal; the lot size when simulating the lot average. */
  readonly headCount: number;
}

export interface SaleSimulationResult extends SaleSimulation {
  readonly headCount: number;
  readonly bestMarginForAllHeads: number;
  /** Incremental margin per head for each day from 0 to 45. */
  readonly marginCurve: SaleScenario[];
}

const CURVE_DAYS = 45;

export function simulateSaleUseCase({ headCount, ...input }: SimulateSaleCommand): SaleSimulationResult {
  if (!Number.isInteger(headCount) || headCount < 1) throw new InvalidSimulationError('head count must be at least 1');
  const simulation = simulateSale(input);
  return {
    ...simulation,
    headCount,
    bestMarginForAllHeads: simulation.best.incrementalMargin * headCount,
    marginCurve: marginCurve(input, CURVE_DAYS),
  };
}
