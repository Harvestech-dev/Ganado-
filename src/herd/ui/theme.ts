import type { AnimalOverview } from '../application/animal-overview';

export type PerformanceStatus = AnimalOverview['status'];

interface StatusMeta {
  readonly label: string;
  /** Mark color for charts and accents. Palette validated for color-vision deficiency and contrast. */
  readonly color: string;
  /** Text color that stays readable on the tinted background. */
  readonly ink: string;
  readonly background: string;
}

export const STATUS_META: Record<PerformanceStatus, StatusMeta> = {
  excellent: { label: 'Excelente', color: '#2e7d4f', ink: '#1d5e3a', background: '#e5f0e9' },
  ok: { label: 'En rango', color: '#5c5fb0', ink: '#3d3f86', background: '#ebebf6' },
  warning: { label: 'Alerta', color: '#c47f00', ink: '#7a4800', background: '#f8eedc' },
  critical: { label: 'Crítico', color: '#b3261e', ink: '#b3261e', background: '#f7e9e8' },
  'insufficient-data': { label: 'Sin datos', color: '#7b9198', ink: '#46585f', background: '#f1f7f8' },
};
