/**
 * Chart colors from the brand palette (CSS variables, so they follow Día/Noche).
 * Actual weight is the brand's primary line; the expected curve is dashed and quieter.
 * Text in charts always uses ink tokens, never series colors.
 */
export const CHART_COLORS = {
  actualWeight: 'var(--pastura)',
  expectedWeight: 'var(--tinta-suave)',
  money: 'var(--cuero)',
  grid: 'var(--alambre-suave)',
  axisInk: 'var(--tinta-suave)',
  reference: 'var(--tinta-suave)',
  /** Ring around data points, cut out of the card behind them. */
  pointRing: 'var(--superficie)',
} as const;
