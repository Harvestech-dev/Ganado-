import { useState, type ReactNode } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { formatDate } from '../../../shared/ui/date';
import { formatGain, formatKg, formatWeight } from '../../../shared/ui/format';
import { Panel } from '../../../shared/ui/panel';
import { StatusBadge } from '../status-badge';
import { WeightCurvePlot } from '../weight-curve-plot';
import { sexLabel } from './labels';

interface AnimalRecordProps {
  animal: AnimalOverview;
  onEdit(): void;
  onExit(): void;
  onDelete(): Promise<void>;
  onBack(): void;
}

const SECONDARY = 'min-h-14 rounded-control border-2 border-outline bg-surface px-6 font-headline text-lg font-bold text-ink hover:bg-surface-low';

/** The animal's record: its data, its weighing history (as a chart and as a table) and what can be done with it. */
export function AnimalRecord({ animal, onEdit, onExit, onDelete, onBack }: AnimalRecordProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <button type="button" onClick={onBack} className="min-h-12 rounded-control px-2 font-headline text-lg font-bold text-primary-ink hover:bg-surface-low">
        ← Volver al rodeo
      </button>

      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">Caravana</p>
            <h2 className="font-headline text-5xl font-black tabular-nums">#{animal.tag}</h2>
            <p className="mt-1 text-lg text-ink-muted">
              {sexLabel(animal.sex)}
              {animal.breed && ` · ${animal.breed}`}
            </p>
          </div>
          <StatusBadge status={animal.status} />
        </div>

        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Item label="RFID">{animal.rfid ?? '—'}</Item>
          <Item label="Origen o proveedor">{animal.origin ?? '—'}</Item>
          <Item label="Ingreso">
            {formatDate(animal.entryDate)} · {formatWeight(animal.entryWeightKg)}
          </Item>
          <Item label="Último peso">
            {formatWeight(animal.currentWeightKg)} · {formatDate(animal.lastWeighedAt)}
          </Item>
          <Item label="GDP último período">{formatGain(animal.dailyGainKg)}</Item>
          <Item label="Esperado hoy">{formatKg(animal.projectedWeightTodayKg)}</Item>
        </dl>

        <div className="flex flex-wrap gap-3 border-t border-outline-soft pt-4">
          <button type="button" onClick={onEdit} className={SECONDARY}>
            Corregir datos
          </button>
          <button type="button" onClick={onExit} className={SECONDARY}>
            Dar de baja
          </button>
          {animal.deletable && !confirmingDelete && (
            <button type="button" onClick={() => setConfirmingDelete(true)} className={`${SECONDARY} border-error text-error`}>
              Eliminar
            </button>
          )}
        </div>
        {confirmingDelete && (
          <div role="alert" className="space-y-3 rounded-control border-2 border-error bg-error-soft p-4">
            <p className="font-bold text-ink">
              ¿Eliminar #{animal.tag}? Usalo solo si se cargó por error: se borran el animal y su pesada de ingreso, y no se puede deshacer.
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => void onDelete()} className="min-h-14 rounded-control bg-error px-6 font-headline text-lg font-extrabold text-white">
                Sí, eliminar
              </button>
              <button type="button" onClick={() => setConfirmingDelete(false)} className={SECONDARY}>
                No, volver
              </button>
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Pesadas" lede="Una por día. El esperado parte del peso de ingreso y suma la meta diaria del lote.">
        {animal.weightCurve.length > 1 && <WeightCurvePlot curve={animal.weightCurve} />}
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
            {[...animal.weightCurve].reverse().map((point) => {
              const diff = point.averageWeightKg - point.expectedWeightKg;
              return (
                <tr key={point.date.getTime()} className="border-b border-outline-soft text-lg tabular-nums">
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
    </div>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-headline text-sm font-semibold text-ink-muted">{label}</dt>
      <dd className="text-lg font-bold text-ink">{children}</dd>
    </div>
  );
}
