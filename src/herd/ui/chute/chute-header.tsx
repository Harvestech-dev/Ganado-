import type { RefObject } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { pendingOf } from './pending-weighings';

interface ChuteHeaderProps {
  lotName: string;
  animals: AnimalOverview[];
  headingRef?: RefObject<HTMLHeadingElement | null>;
  onExit(): void;
}

/**
 * The only bar above the chute: the lot, how far the day's weighing has gone, and the way back to the full app.
 * Nothing else competes for attention while weighing. Says so plainly once every animal is weighed.
 */
export function ChuteHeader({ lotName, animals, headingRef, onExit }: ChuteHeaderProps) {
  const total = animals.length;
  const weighed = total - pendingOf(animals).length;
  const done = total > 0 && weighed === total;

  return (
    <div className="space-y-2">
      {/*
        A name that fits beside the way out shares its row. A longer one takes the whole row, up to two lines, and the
        button moves below it: the end of a name is often what tells two lots apart ("… lote A", "… lote B").
      */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="line-clamp-2 min-w-0 grow break-words font-headline text-base font-extrabold leading-snug text-ink focus:outline-none"
        >
          <span className="sr-only">Modo manga ·</span> {lotName}
        </h1>
        {/* One plain press: leaving loses nothing, since the chute keeps the animal on top and the weight typed. */}
        <button
          type="button"
          onClick={onExit}
          className="ml-auto min-h-14 shrink-0 whitespace-nowrap rounded-control border-2 border-outline bg-surface px-4 font-headline font-bold text-ink hover:bg-surface-low"
        >
          Salir de manga
        </button>
      </div>

      {total > 0 && (
        <div className="flex items-center gap-3">
          <p className="shrink-0 font-mono text-lg font-semibold tabular-nums text-ink">
            <span aria-hidden="true">
              {weighed} / {total}
            </span>
            <span className="sr-only">
              Pesados hoy: {weighed} de {total}
            </span>
          </p>
          <div
            role="progressbar"
            aria-label="Pesados hoy"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={weighed}
            aria-valuetext={`${weighed} de ${total}`}
            className="h-3 flex-1 overflow-hidden rounded-full border border-outline bg-surface-high"
          >
            <div className="h-full bg-positive" style={{ width: `${(weighed / total) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Present before it has text, so screen readers announce the moment the last animal is weighed. */}
      <p role="status" className="font-headline text-lg font-extrabold text-positive-ink empty:hidden">
        {done && '✓ Todos los animales pesados hoy'}
      </p>
    </div>
  );
}
