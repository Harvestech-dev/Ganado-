import type { SimulationSubject } from '../economics/ui/simulator-view';
import type { LotOverview } from '../herd/application/get-lot-overview';
import { StatusBadge } from '../herd/ui/status-badge';
import { STATUS_META, STATUS_SEVERITY } from '../herd/ui/theme';

/**
 * Translates herd data into what the sale simulator needs, so neither module depends on the other.
 * Animals come grouped by status, most urgent first, to find the critical ones without leaving the simulator.
 */
export function toSimulationSubjects({ animals, summary }: LotOverview): SimulationSubject[] {
  const lotSubject: SimulationSubject = {
    id: 'lot',
    label: `Promedio del lote (${summary.headCount} cabezas)`,
    weightKg: summary.averageWeightKg,
    dailyGainKg: summary.averageDailyGainKg,
    headCount: summary.headCount,
  };

  const countByStatus = new Map<string, number>();
  for (const a of animals) countByStatus.set(a.status, (countByStatus.get(a.status) ?? 0) + 1);

  // Sorting (stable, so herd order holds within a status) rather than filtering per status: no animal can be left out.
  const byUrgency = [...animals].sort((a, b) => STATUS_SEVERITY[a.status] - STATUS_SEVERITY[b.status]);

  const animalSubjects = byUrgency.map((a) => ({
    id: a.id,
    label: `#${a.tag}${a.breed ? ` · ${a.breed}` : ''}${a.dailyGainKg === null ? ' (sin GDP, usa la del lote)' : ''}`,
    weightKg: a.currentWeightKg,
    dailyGainKg: a.dailyGainKg ?? summary.averageDailyGainKg,
    headCount: 1,
    group: `${STATUS_META[a.status].label} (${countByStatus.get(a.status)})`,
    badge: <StatusBadge status={a.status} />,
  }));

  return summary.headCount > 0 ? [lotSubject, ...animalSubjects] : [];
}
