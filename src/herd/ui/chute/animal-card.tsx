import type { ReactNode } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { formatGain, formatWeight } from '../../../shared/ui/format';
import { formatShortDate } from '../../../shared/ui/date';
import { roundToHalfKg } from './weight-input';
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
      <AnimalPills animal={animal} />
    </div>
  );
}

/** The animal's weights and gain, as small pills that keep the card short between the tag and the weight box. */
function AnimalPills({ animal }: { animal: AnimalOverview }) {
  return (
    <ul aria-label="Datos del animal" className="flex flex-wrap gap-1.5 pt-1">
      <Pill label="Último"value={formatWeight(animal.currentWeightKg)} caption={formatShortDate(animal.lastWeighedAt)} />
      <Pill label="Esperado"value={formatWeight(roundToHalfKg(animal.projectedWeightTodayKg))} />
      <Pill label="GDP" value={formatGain(animal.dailyGainKg)} />
    </ul>
  );
}

function Pill({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <li className="inline-flex items-baseline gap-1 rounded-full border border-outline bg-surface px-2.5 py-1 text-xs sm:text-sm">
      <span className="font-headline font-semibold text-ink-muted">{label}</span>
      <span className="font-mono font-bold tabular-nums text-ink">{value}</span>
      {caption && <span className="font-semibold text-ink-muted">· {caption}</span>}
    </li>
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
