import { useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { LotOverview } from '../../application/get-lot-overview';
import { formatKg } from '../../../shared/ui/format';
import { Panel } from '../../../shared/ui/panel';
import { CHART_COLORS } from '../../../shared/ui/chart-colors';

const LOT = 'lot';
const shortDate = (date: Date) => date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });

interface Row {
  label: string;
  actual: number;
  expected: number;
  count: number;
}

export function WeightCurveChart({ overview }: { overview: LotOverview }) {
  const [selected, setSelected] = useState(LOT);
  const animal = overview.animals.find((a) => a.id === selected);
  const curve = animal ? animal.weightCurve : overview.weightCurve;
  const rows: Row[] = curve.map((p) => ({
    label: shortDate(p.date),
    actual: Math.round(p.averageWeightKg * 10) / 10,
    expected: Math.round(p.expectedWeightKg * 10) / 10,
    count: p.weighedCount,
  }));
  const axis = roundAxis(rows.flatMap((r) => [r.actual, r.expected]));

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
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis dataKey="label" tick={{ fill: CHART_COLORS.axisInk, fontSize: 12 }} tickLine={false} axisLine={{ stroke: CHART_COLORS.grid }} />
            <YAxis
              domain={[axis.min, axis.max]}
              ticks={axis.ticks}
              tickFormatter={(v: number) => `${Math.round(v)} kg`}
              tick={{ fill: CHART_COLORS.axisInk, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip content={<CurveTooltip showCount={!animal} />} />
            <Legend wrapperStyle={{ color: CHART_COLORS.axisInk, fontSize: 13 }} />
            <Line
              name="Peso esperado"
              dataKey="expected"
              stroke={CHART_COLORS.expectedWeight}
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              name="Peso real"
              dataKey="actual"
              stroke={CHART_COLORS.actualWeight}
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2, stroke: '#ffffff', fill: CHART_COLORS.actualWeight }}
              activeDot={{ r: 6, strokeWidth: 2, stroke: '#ffffff' }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

/** Evenly spaced round ticks (at most ~6) that wrap every value with some margin. */
function roundAxis(values: number[]) {
  if (values.length === 0) return { min: 0, max: 0, ticks: [] };
  const low = Math.min(...values) - 5;
  const high = Math.max(...values) + 5;
  const step = [5, 10, 20, 25, 50, 100].find((s) => (high - low) / s <= 6) ?? 200;
  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
  return { min, max, ticks };
}

interface CurveTooltipProps {
  showCount: boolean;
  active?: boolean;
  payload?: ReadonlyArray<{ payload: Row }>;
}

function CurveTooltip({ showCount, active, payload }: CurveTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const diff = row.actual - row.expected;
  return (
    <div className="rounded-control border border-outline-soft bg-surface px-3 py-2 text-sm shadow-lift">
      <p className="font-headline font-bold">{row.label}</p>
      <p>Real: {formatKg(row.actual)}</p>
      <p>Esperado: {formatKg(row.expected)}</p>
      <p className="text-ink-muted">
        Desvío: {diff >= 0 ? '+' : ''}
        {diff.toFixed(1)} kg{showCount ? ` · ${row.count} pesados` : ''}
      </p>
    </div>
  );
}
