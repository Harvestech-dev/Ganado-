import { useState } from 'react';
import type { LotOverview } from '../../application/get-lot-overview';
import { Panel } from '../../../shared/ui/panel';
import { WeightCurvePlot } from '../weight-curve-plot';

const LOT = 'lot';

export function WeightCurveChart({ overview }: { overview: LotOverview }) {
  const [selected, setSelected] = useState(LOT);
  const animal = overview.animals.find((a) => a.id === selected);
  const curve = animal ? animal.weightCurve : overview.weightCurve;

  return (
    <Panel
      title="Curva de peso: esperado vs. real"
      lede="Solo pesadas reales. El esperado parte del peso de ingreso y suma la meta diaria del lote."
      actions={
        <label className="flex flex-col gap-1 font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">
          Ver
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="min-h-11 rounded-control border border-outline bg-surface px-3 font-body text-base font-normal normal-case tracking-normal text-ink"
          >
            <option value={LOT}>Promedio del lote ({overview.animals.length} animales)</option>
            {overview.animals.map((a) => (
              <option key={a.id} value={a.id}>
                #{a.tag}
                {a.breed ? ` · ${a.breed}` : ''}
              </option>
            ))}
          </select>
        </label>
      }
    >
      <WeightCurvePlot curve={curve} showCount={!animal} />
    </Panel>
  );
}
