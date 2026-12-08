import type { SimulationSubject } from '../economics/ui/simulator-view';
import type { LotOverview } from '../herd/application/get-lot-overview';
import { StatusBadge } from '../herd/ui/status-badge';
import { STATUS_BY_SEVERITY, STATUS_META } from '../herd/ui/theme';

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

  const animalSubjects = STATUS_BY_SEVERITY.flatMap((status) => {
    const inStatus = animals.filter((a) => a.status === status);
    const group = `${STATUS_META[status].label} (${inStatus.length})`;
    return inStatus.map((a) => ({
      id: a.id,
      label: `#${a.tag}${a.breed ? ` · ${a.breed}` : ''}${a.dailyGainKg === null ? ' (sin GDP, usa la del lote)' : ''}`,
      weightKg: a.currentWeightKg,
      dailyGainKg: a.dailyGainKg ?? summary.averageDailyGainKg,
      headCount: 1,
      group,
      badge: <StatusBadge status={status} />,
    }));
  });

  return summary.headCount > 0 ? [lotSubject, ...animalSubjects] : [];
}
