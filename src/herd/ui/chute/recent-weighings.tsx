import { useId } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { formatWeight } from '../../../shared/ui/format';
import { recentWeighings } from './pending-weighings';

/** How many of today's weighings stay at hand, to fix a mistake right after it. */
export const RECENT_SHOWN = 3;

/** The last weighings of the day, the latest first, each one open to correction. */
export function RecentWeighings({ animals, onCorrect }: { animals: AnimalOverview[]; onCorrect(animal: AnimalOverview): void }) {
  const headingId = useId();
  const recent = recentWeighings(animals, RECENT_SHOWN);
  if (recent.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h2 id={headingId} className="font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">
        Últimos pesajes
      </h2>
      <ul className="space-y-2">
        {recent.map((animal) => (
          <li key={animal.id} className="flex items-center justify-between gap-2 rounded-control bg-surface-container px-4 py-1">
            <span className="font-headline font-bold text-ink">
              #{animal.tag} · <span className="font-mono tabular-nums">{formatWeight(animal.currentWeightKg)}</span>
            </span>
            <button
              type="button"
              aria-label={`Editar #${animal.tag}`}
              onClick={() => onCorrect(animal)}
              className="inline-flex min-h-12 items-center gap-1.5 rounded-control px-3 font-headline font-bold text-ink hover:bg-surface-high"
            >
              <span aria-hidden="true">✎</span> Editar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
