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

/** Most urgent first: the order to list animals in when someone is looking for the ones that need attention. */
export const STATUS_BY_SEVERITY: readonly PerformanceStatus[] = ['critical', 'warning', 'ok', 'excellent', 'insufficient-data'];
