import type { AnimalOverview, ExitedAnimalOverview } from '../../application/animal-overview';
import { formatDate } from '../../../shared/ui/date';
import { formatWeight } from '../../../shared/ui/format';
import { TextField } from '../../../shared/ui/text-field';
import { StatusBadge } from '../status-badge';
import { matchesSearch } from './animal-search';
import { exitReasonLabel, sexLabel } from './labels';

interface AnimalListProps {
  animals: AnimalOverview[];
  exitedAnimals: ExitedAnimalOverview[];
  query: string;
  onQueryChange(query: string): void;
  onSelect(animalId: string): void;
}

const ROW = 'flex min-h-16 w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left';

/** Active animals with a search by tag or RFID; exited animals are listed apart, collapsed. Both open their record. */
export function AnimalList({ animals, exitedAnimals, query, onQueryChange, onSelect }: AnimalListProps) {
  const found = animals.filter((a) => matchesSearch(a, query));
  const foundExited = exitedAnimals.filter((a) => matchesSearch(a, query));

  return (
    <div className="space-y-4">
      <TextField
        id="rodeo-search"
        label="Buscar por caravana o RFID"
        type="search"
        inputMode="search"
        autoComplete="off"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
      />
      <p role="status" className="font-headline font-bold text-ink-muted">
        {found.length} de {animals.length} animales activos
      </p>

      {found.length > 0 && (
        <ul className="divide-y divide-outline-soft overflow-hidden rounded-card border border-outline-soft bg-surface">
          {found.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => onSelect(a.id)} className={`${ROW} hover:bg-surface-low`}>
                <span className="font-headline text-2xl font-black tabular-nums">#{a.tag}</span>
                <span className="flex-1 text-base text-ink-muted">
                  {sexLabel(a.sex)}
                  {a.breed && ` · ${a.breed}`}
                </span>
                <span className="font-headline text-lg font-extrabold tabular-nums">{formatWeight(a.currentWeightKg)}</span>
                <StatusBadge status={a.status} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {exitedAnimals.length > 0 && (
        <details className="rounded-card border border-outline-soft bg-surface">
          <summary className="flex min-h-14 cursor-pointer items-center px-4 font-headline text-lg font-bold">
            Bajas ({foundExited.length})
          </summary>
          <ul className="divide-y divide-outline-soft border-t border-outline-soft">
            {foundExited.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => onSelect(a.id)} className={`${ROW} text-ink-muted hover:bg-surface-low`}>
                  <span className="font-headline text-xl font-black tabular-nums text-ink">#{a.tag}</span>
                  <span className="flex-1">
                    {exitReasonLabel(a.exit.reason)} el {formatDate(a.exit.date)}
                  </span>
                  <span className="font-headline font-bold tabular-nums">Último peso: {formatWeight(a.lastWeightKg)}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
