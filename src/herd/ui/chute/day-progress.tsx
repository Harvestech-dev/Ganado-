import { useId, useState } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { pendingOf } from './pending-weighings';
import { TagChoices } from './tag-choices';

interface DayProgressProps {
  animals: AnimalOverview[];
  onPick(animal: AnimalOverview): void;
}

/**
 * How far the day's weighing has gone: a count with a bar, and the tags still pending on demand,
 * to find the strays at the end of the day. Says so plainly once every animal is weighed.
 */
export function DayProgress({ animals, onPick }: DayProgressProps) {
  const [listOpen, setListOpen] = useState(false);
  const listId = useId();
  const pending = pendingOf(animals);
  const weighed = animals.length - pending.length;
  const done = pending.length === 0;

  const pick = (animal: AnimalOverview) => {
    setListOpen(false);
    onPick(animal);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* The basis keeps the count on one line: on narrow screens the button wraps below instead of squeezing it. */}
        <div className="min-w-0 flex-1 basis-56 space-y-1">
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
        {!done && (
          <button
            type="button"
            aria-expanded={listOpen}
            aria-controls={listId}
            onClick={() => setListOpen((wasOpen) => !wasOpen)}
            className="inline-flex min-h-14 items-center rounded-control border-2 border-outline-soft bg-surface px-4 font-headline font-bold text-ink hover:bg-surface-low"
          >
            Ver pendientes ({pending.length})
          </button>
        )}
      </div>

      {/* Present before it has text, so screen readers announce the moment the last animal is weighed. */}
      <p role="status" className="font-headline font-extrabold text-positive-ink empty:hidden">
        {done && '✓ Todos los animales pesados hoy'}
      </p>

      <div id={listId} hidden={done || !listOpen}>
        <TagChoices label="Caravanas pendientes" animals={pending} onPick={pick} />
      </div>
    </div>
  );
}
