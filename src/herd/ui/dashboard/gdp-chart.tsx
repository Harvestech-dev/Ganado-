import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { LotOverview } from '../../application/get-lot-overview';
import { formatGain } from '../../../shared/ui/format';
import { Panel } from '../../../shared/ui/panel';
import { CHART_COLORS } from '../../../shared/ui/chart-colors';
import { STATUS_META, type PerformanceStatus } from '../theme';

const LEGEND_ORDER: PerformanceStatus[] = ['excellent', 'ok', 'warning', 'critical'];

interface Row {
  tag: string;
  gain: number;
  status: PerformanceStatus;
}

export function GdpChart({ overview }: { overview: LotOverview }) {
  const target = overview.lot.targetDailyGainKg;
  const rows: Row[] = overview.animals
    .flatMap((a) => (a.dailyGainKg === null ? [] : [{ tag: `#${a.tag}`, gain: a.dailyGainKg, status: a.status }]))
    .sort((a, b) => a.gain - b.gain);
  // Round, evenly spaced axis (at most ~8 ticks) with room above the target line, and below zero if an animal lost weight.
  const gains = rows.map((r) => r.gain);
  const high = Math.max(target, ...gains) * 1.1;
  const low = Math.min(0, ...gains);
  const step = [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100].find((s) => (high - low) / s <= 8) ?? 250;
  const top = Math.ceil(high / step) * step;
  const bottom = Math.floor(low / step) * step;
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + i * step);

  return (
    <Panel title="GDP individual por ternero" lede="Ganancia diaria del último período, de menor a mayor, contra la meta del lote.">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted" aria-label="Referencias">
        {LEGEND_ORDER.map((status) => (
          <li key={status} className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm" style={{ background: STATUS_META[status].color }} />
            {STATUS_META[status].label}
          </li>
        ))}
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="w-4 border-t-2 border-dashed" style={{ borderColor: CHART_COLORS.reference }} />
          Meta {formatGain(target)}
        </li>
      </ul>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 0 }} barCategoryGap={2}>
            <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="tag"
              interval={0}
              angle={-45}
              textAnchor="end"
              height={48}
              tick={{ fill: CHART_COLORS.axisInk, fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.grid }}
            />
            <YAxis
              domain={[bottom, top]}
              ticks={ticks}
              tickFormatter={(v: number) => v.toFixed(2)}
              tick={{ fill: CHART_COLORS.axisInk, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip cursor={{ fill: CHART_COLORS.grid, opacity: 0.4 }} content={<GainTooltip />} />
            <ReferenceLine y={target} stroke={CHART_COLORS.reference} strokeWidth={2} strokeDasharray="5 5" />
            <Bar dataKey="gain" radius={[4, 4, 0, 0]} isAnimationActive={false}>
              {rows.map((row) => (
                <Cell key={row.tag} fill={STATUS_META[row.status].color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function GainTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload: Row }> }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-control border border-outline-soft bg-surface px-3 py-2 text-sm shadow-lift">
      <p className="font-headline font-bold">Caravana {row.tag}</p>
      <p>GDP: {formatGain(row.gain)}</p>
      <p className="text-ink-muted">{STATUS_META[row.status].label}</p>
    </div>
  );
}
