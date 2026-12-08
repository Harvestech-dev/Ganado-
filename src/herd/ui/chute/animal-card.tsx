import type { Ref } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { formatGain, formatWeight } from '../../../shared/ui/format';
import { formatDate } from '../../../shared/ui/date';
import { roundToHalfKg } from './weight-input';
import { StatusBadge } from '../status-badge';

function MetricTile({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-control border border-outline-soft bg-surface p-4">
      <span className="font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">{label}</span>
      <span className="font-headline text-2xl font-extrabold leading-tight tabular-nums">{value}</span>
      {caption && <span className="text-xs font-bold text-ink-muted">{caption}</span>}
    </div>
  );
}

/** `tagRef` lets the chute move the focus to the tag after a jump; the tag is focusable only from code. */
export function AnimalCard({ animal, tagRef }: { animal: AnimalOverview; tagRef?: Ref<HTMLParagraphElement> }) {
  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-control border border-l-[6px] border-outline-soft border-l-primary bg-surface-low p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">Caravana</span>
          <StatusBadge status={animal.status} />
        </div>
        <p ref={tagRef} tabIndex={-1} className="font-headline text-6xl font-black leading-none tracking-tight tabular-nums">
          #{animal.tag}
        </p>
        {animal.breed && <p className="font-headline text-xs font-semibold text-ink-muted">{animal.breed}</p>}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <MetricTile
          label="Último peso"
          value={formatWeight(animal.currentWeightKg)}
          caption={formatDate(animal.lastWeighedAt)}
        />
        <MetricTile label="Esperado hoy" value={formatWeight(roundToHalfKg(animal.projectedWeightTodayKg))} caption="Según meta del lote" />
        <MetricTile label="GDP último período" value={formatGain(animal.dailyGainKg)} />
      </div>
    </div>
  );
}
