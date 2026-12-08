import type { ReactNode } from 'react';
import type { AnimalIdentity } from '../../application/animal-overview';
import type { WeightCurvePoint } from '../../domain/weight-curve';
import { formatDate } from '../../../shared/ui/date';
import { formatKg, formatWeight } from '../../../shared/ui/format';
import { Panel } from '../../../shared/ui/panel';
import { WeightCurvePlot } from '../weight-curve-plot';
import { sexLabel } from './labels';

// Pieces shared by the record of an active animal and the record of an exited one.

export function BackToHerd({ onBack }: { onBack(): void }) {
  return (
    <button type="button" onClick={onBack} className="min-h-12 rounded-control px-2 font-headline text-lg font-bold text-primary-ink hover:bg-surface-low">
      ← Volver al rodeo
    </button>
  );
}

/** Tag, sex and breed; `aside` shows the animal's state next to them. */
export function RecordHeader({ animal, aside }: { animal: AnimalIdentity; aside: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">Caravana</p>
        <h2 className="font-mono text-5xl font-bold tabular-nums">#{animal.tag}</h2>
        <p className="mt-1 text-lg text-ink-muted">
          {sexLabel(animal.sex)}
          {animal.breed && ` · ${animal.breed}`}
        </p>
      </div>
      {aside}
    </div>
  );
}

export function RecordItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-headline text-sm font-semibold text-ink-muted">{label}</dt>
      <dd className="text-lg font-bold text-ink">{children}</dd>
    </div>
  );
}

/** Weighings as a chart (when there are at least two) and as a table, newest first. */
export function WeighingHistory({ curve }: { curve: WeightCurvePoint[] }) {
  return (
    <Panel title="Pesadas" lede="Una por día. El esperado parte del peso de ingreso y suma la meta diaria del lote.">
      {curve.length > 1 && <WeightCurvePlot curve={curve} />}
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-outline-soft font-headline text-sm uppercase tracking-wide text-ink-muted">
            <th scope="col" className="py-2">Fecha</th>
            <th scope="col" className="py-2 text-right">Peso</th>
            <th scope="col" className="py-2 text-right">Esperado</th>
            <th scope="col" className="py-2 text-right">Desvío</th>
          </tr>
        </thead>
        <tbody>
          {[...curve].reverse().map((point) => {
            const diff = point.averageWeightKg - point.expectedWeightKg;
            return (
              <tr key={point.date.getTime()} className="font-mono border-b border-outline-soft text-lg tabular-nums">
                <td className="py-2">{formatDate(point.date)}</td>
                <td className="py-2 text-right font-bold">{formatWeight(point.averageWeightKg)}</td>
                <td className="py-2 text-right text-ink-muted">{formatKg(point.expectedWeightKg)}</td>
                <td className="py-2 text-right">
                  {diff >= 0 ? '+' : '−'}
                  {formatWeight(Math.abs(diff))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Panel>
  );
}
