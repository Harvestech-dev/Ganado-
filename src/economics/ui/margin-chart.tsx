import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SaleScenario } from '../domain/sale-simulation';
import { CHART_COLORS } from '../../shared/ui/chart-colors';
import { formatKg, formatMoney } from '../../shared/ui/format';
import { Panel } from '../../shared/ui/panel';

const compactMoney = (v: number) => (v === 0 ? '$0' : `${v < 0 ? '−' : ''}$${Math.abs(Math.round(v / 1000))}k`);

export function MarginChart({ curve, bestDays }: { curve: SaleScenario[]; bestDays: number }) {
  const best = curve.find((point) => point.days === bestDays);
  return (
    <Panel
      title="Margen incremental por cabeza según días en el feedlot"
      lede="Cuánto más (o menos) se gana por esperar, frente a vender hoy. Más allá de 30 días se extiende la tendencia de precio."
    >
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={curve} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="days"
              type="number"
              domain={[0, 45]}
              ticks={[0, 5, 10, 15, 20, 25, 30, 35, 40, 45]}
              tickFormatter={(d: number) => `${d} d`}
              tick={{ fill: CHART_COLORS.axisInk, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.grid }}
            />
            <YAxis
              tickFormatter={compactMoney}
              tick={{ fill: CHART_COLORS.axisInk, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <ReferenceLine y={0} stroke={CHART_COLORS.reference} strokeWidth={2} />
            <Tooltip content={<MarginTooltip />} />
            <Line
              name="Margen incremental"
              dataKey="incrementalMargin"
              stroke={CHART_COLORS.money}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 6, strokeWidth: 2, stroke: CHART_COLORS.pointRing }}
              isAnimationActive={false}
            />
            {best && best.days > 0 && (
              <ReferenceDot
                x={best.days}
                y={best.incrementalMargin}
                r={6}
                fill={CHART_COLORS.money}
                stroke={CHART_COLORS.pointRing}
                strokeWidth={2}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function MarginTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload: SaleScenario }> }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-control border border-outline-soft bg-surface px-3 py-2 text-sm shadow-lift">
      <p className="font-headline font-bold">Día {point.days}</p>
      <p>Margen: {formatMoney(point.incrementalMargin, { signed: true })} por cabeza</p>
      <p className="text-ink-muted">Peso: {formatKg(point.projectedWeightKg)}</p>
    </div>
  );
}
