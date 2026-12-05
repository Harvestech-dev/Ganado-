import type { SimulationSubject } from '../economics/ui/simulator-view';
import type { LotOverview } from '../herd/application/get-lot-overview';

/** Translates herd data into what the sale simulator needs, so neither module depends on the other. */
export function toSimulationSubjects({ animals, summary }: LotOverview): SimulationSubject[] {
  const lotSubject: SimulationSubject = {
    id: 'lot',
    label: `Promedio del lote (${summary.headCount} cabezas)`,
    weightKg: summary.averageWeightKg,
    dailyGainKg: summary.averageDailyGainKg,
    headCount: summary.headCount,
  };

  const animalSubjects = animals.map((a) => ({
    id: a.id,
    label: `#${a.tag}${a.breed ? ` · ${a.breed}` : ''}${a.dailyGainKg === null ? ' (sin GDP, usa la del lote)' : ''}`,
    weightKg: a.currentWeightKg,
    dailyGainKg: a.dailyGainKg ?? summary.averageDailyGainKg,
    headCount: 1,
  }));

  return summary.headCount > 0 ? [lotSubject, ...animalSubjects] : [];
}
