import type { AnimalOverview } from '../../application/animal-overview';
import { formatGain, formatKg, formatWeight } from '../../../shared/ui/format';
import { StatusBadge } from '../status-badge';

const HEADERS = ['Caravana', 'Raza', 'Peso ingreso', 'Peso actual', 'Peso esperado', 'GDP período', 'Estado'];
const NUMERIC = 'font-headline font-bold tabular-nums whitespace-nowrap';

export function AnimalTable({ animals }: { animals: AnimalOverview[] }) {
  return (
    <div className="overflow-x-auto rounded-card border border-outline-soft bg-surface">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            {HEADERS.map((header) => (
              <th
                key={header}
                className="whitespace-nowrap border-b border-outline-soft bg-surface-low p-4 font-headline text-xs font-bold uppercase tracking-wide text-ink-muted"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {animals.map((a) => (
            <tr
              key={a.id}
              className={`border-b border-outline-soft last:border-b-0 ${a.status === 'critical' ? 'bg-error-soft' : ''}`}
            >
              <td className={`px-4 py-2 ${NUMERIC}`}>#{a.tag}</td>
              <td className="px-4 py-2 text-ink-muted">{a.breed ?? '—'}</td>
              <td className={`px-4 py-2 ${NUMERIC}`}>{formatWeight(a.entryWeightKg)}</td>
              <td className={`px-4 py-2 ${NUMERIC}`}>{formatWeight(a.currentWeightKg)}</td>
              <td className={`px-4 py-2 ${NUMERIC} text-ink-muted`}>{formatKg(a.expectedWeightKg)}</td>
              <td className={`px-4 py-2 ${NUMERIC}`}>{formatGain(a.dailyGainKg)}</td>
              <td className="px-4 py-2">
                <StatusBadge status={a.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
