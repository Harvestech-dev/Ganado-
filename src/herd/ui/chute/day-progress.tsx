import type { AnimalOverview } from '../../application/animal-overview';
import { pendingOf } from './pending-weighings';

/** How far the day's weighing has gone: a count with a bar. Says so plainly once every animal is weighed. */
export function DayProgress({ animals }: { animals: AnimalOverview[] }) {
  const weighed = animals.length - pendingOf(animals).length;
  const done = weighed === animals.length;

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="font-mono text-sm font-semibold tabular-nums text-ink">
          Pesados hoy: {weighed} de {animals.length}
        </p>
        <div
          role="progressbar"
          aria-label="Pesados hoy"
          aria-valuemin={0}
          aria-valuemax={animals.length}
          aria-valuenow={weighed}
          aria-valuetext={`${weighed} de ${animals.length}`}
          className="h-3 overflow-hidden rounded-full border border-outline bg-surface-high"
        >
          <div className="h-full bg-positive" style={{ width: `${(weighed / animals.length) * 100}%` }} />
        </div>
      </div>

      {/* Present before it has text, so screen readers announce the moment the last animal is weighed. */}
      <p role="status" className="font-headline text-lg font-extrabold text-positive-ink empty:hidden">
        {done && '✓ Todos los animales pesados hoy'}
      </p>
    </div>
  );
}
