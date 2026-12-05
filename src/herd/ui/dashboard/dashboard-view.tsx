import type { LotOverview } from '../../application/get-lot-overview';
import { formatGain, formatKg } from '../../../shared/ui/format';
import { Panel } from '../../../shared/ui/panel';
import type { PerformanceStatus } from '../theme';
import { AnimalTable } from './animal-table';
import { GdpChart } from './gdp-chart';
import { KpiCard, type KpiTone } from './kpi-card';
import { WeightCurveChart } from './weight-curve-chart';

const TONE_BY_STATUS: Record<PerformanceStatus, KpiTone> = {
  excellent: 'ok',
  ok: 'ok',
  warning: 'warning',
  critical: 'alert',
  'insufficient-data': 'neutral',
};

export function DashboardView({ overview }: { overview: LotOverview }) {
  const { lot, summary, animals } = overview;
  const gainPct = Math.round((summary.averageDailyGainKg / lot.targetDailyGainKg - 1) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-headline text-2xl font-extrabold tracking-tight">Resumen productivo del lote</h2>
        <p className="mt-1 text-ink-muted">
          {lot.name} · {summary.headCount} animales · meta {formatGain(lot.targetDailyGainKg)}
        </p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-4">
        <KpiCard label="Peso promedio" value={formatKg(summary.averageWeightKg)} caption={`${summary.headCount} cabezas`} />
        <KpiCard
          label="GDP promedio"
          value={formatGain(summary.averageDailyGainKg)}
          caption={
            summary.averageStatus === 'insufficient-data'
              ? 'Todavía sin dos pesadas para medir'
              : `${gainPct >= 0 ? '+' : ''}${gainPct}% vs. meta de ${formatGain(lot.targetDailyGainKg)}`
          }
          tone={TONE_BY_STATUS[summary.averageStatus]}
        />
        <KpiCard label="Kilos ganados" value={`${summary.totalGainKg >= 0 ? '+' : ''}${formatKg(summary.totalGainKg)}`} caption="Desde el ingreso al lote" />
        <KpiCard
          label="Animales con alerta"
          value={String(summary.attentionCount)}
          caption={summary.attentionCount > 0 ? 'Requieren revisión de dieta' : 'Todos en rango'}
          tone={summary.attentionCount > 0 ? 'alert' : 'ok'}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <WeightCurveChart overview={overview} />
        <GdpChart overview={overview} />
      </div>

      <Panel title="Detalle del rodeo" lede="Peso real vs. esperado y desvíos de GDP por animal.">
        <AnimalTable animals={animals} />
      </Panel>
    </div>
  );
}
