import type { ReactNode } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { formatWeight } from '../../../shared/ui/format';
import { formatShortDate } from '../../../shared/ui/date';
import { StatusBadge } from '../status-badge';

/**
 * The animal's tag card, the one the chute stacks in a deck.
 * `tag` replaces the plain tag number, so the card on top can turn it into the tag editor.
 */
export function AnimalCard({ animal, tag, className = '' }: { animal: AnimalOverview; tag?: ReactNode; className?: string }) {
  return (
    <div className={`space-y-2 rounded-control border border-l-[6px] border-outline-soft border-l-primary bg-surface-low p-4 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">Caravana</span>
        <StatusBadge status={animal.status} />
      </div>
      {tag ?? <p className="font-mono text-6xl font-bold leading-none tabular-nums">#{animal.tag}</p>}
      {animal.breed && <p className="font-headline text-xs font-semibold text-ink-muted">{animal.breed}</p>}
      <WeighedTodayState animal={animal} />
      <LastWeighing animal={animal} />
    </div>
  );
}

/**
 * Only the last weighing, quietly: the expected weight is already in the weight box, and the gain does not help
 * at the scale. Anything more stands between the tag and the weight.
 */
function LastWeighing({ animal }: { animal: AnimalOverview }) {
  return (
    <p className="text-sm font-semibold text-ink-muted">
      Último pesaje: <span className="font-mono tabular-nums text-ink">{formatWeight(animal.currentWeightKg)}</span> ·{' '}
      {formatShortDate(animal.lastWeighedAt)}
    </p>
  );
}

/** Whether this animal still has to go through the scale today, in words and with a mark, never by color alone. */
function WeighedTodayState({ animal }: { animal: AnimalOverview }) {
  return animal.weighedToday ? (
    <p className="inline-flex items-center gap-2 rounded-md bg-positive-soft px-3 py-1 font-headline text-sm font-extrabold text-positive-ink">
      <span aria-hidden="true">✓</span>
      <span>Pesado hoy · {formatWeight(animal.currentWeightKg)}</span>
    </p>
  ) : (
    <p className="inline-flex items-center gap-2 rounded-md border border-outline bg-surface px-3 py-1 font-headline text-sm font-extrabold text-ink">
      <span aria-hidden="true">○</span>
      <span>Pendiente de pesar hoy</span>
    </p>
  );
}
