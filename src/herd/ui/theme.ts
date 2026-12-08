import type { AnimalOverview } from '../application/animal-overview';

export type PerformanceStatus = AnimalOverview['status'];

interface StatusMeta {
  readonly label: string;
  /** Mark color for charts and accents (CSS variable from the brand palette, follows Día/Noche). */
  readonly color: string;
  /** Text color that stays readable on the tinted background. */
  readonly ink: string;
  readonly background: string;
}

export const STATUS_META: Record<PerformanceStatus, StatusMeta> = {
  excellent: { label: 'Excelente', color: 'var(--excelente)', ink: 'var(--excelente-tinta)', background: 'var(--excelente-fondo)' },
  ok: { label: 'En rango', color: 'var(--en-rango)', ink: 'var(--en-rango-tinta)', background: 'var(--en-rango-fondo)' },
  warning: { label: 'Alerta', color: 'var(--alerta)', ink: 'var(--alerta-tinta)', background: 'var(--alerta-fondo)' },
  critical: { label: 'Crítico', color: 'var(--critico)', ink: 'var(--critico-tinta)', background: 'var(--critico-fondo)' },
  'insufficient-data': { label: 'Sin datos', color: 'var(--alambre)', ink: 'var(--tinta-suave)', background: 'var(--superficie-hundida)' },
};

/**
 * Rank for listing animals most urgent first (0), when someone is looking for the ones that need attention.
 * A Record, so a new status cannot be left out of the order.
 */
export const STATUS_SEVERITY: Record<PerformanceStatus, number> = {
  critical: 0,
  warning: 1,
  ok: 2,
  excellent: 3,
  'insufficient-data': 4,
};
