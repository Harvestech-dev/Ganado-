import type { SaleSimulationResult } from '../application/simulate-sale';
import type { SaleScenario } from '../domain/sale-simulation';
import { formatGain, formatKg, formatMoney } from '../../shared/ui/format';

interface Props {
  result: SaleSimulationResult;
  dailyGainKg: number;
}

export function SimulationVerdict({ result, dailyGainKg }: Props) {
  const { best, breakEvenDailyGainKg, headCount, bestMarginForAllHeads } = result;
  const sellToday = best.days === 0;
  const gap = dailyGainKg - breakEvenDailyGainKg;

  return (
    <div
      role="status"
      className={`rounded-card border border-l-4 border-outline-soft bg-surface px-6 py-4 ${sellToday ? 'border-l-error' : 'border-l-positive'}`}
    >
      <p className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">
        Recomendación {headCount > 1 ? `por cabeza · lote de ${headCount}` : 'para este animal'}
      </p>
      <p className="mt-1 font-headline text-2xl font-extrabold tracking-tight">
        {sellToday
          ? `Vender hoy (${formatMoney(best.netSaleValue)} netos por cabeza)`
          : `Mantener ${best.days} días más (${formatMoney(best.incrementalMargin, { signed: true })} por cabeza)`}
      </p>
      {!sellToday && headCount > 1 && (
        <p className="font-headline font-bold text-positive">{formatMoney(bestMarginForAllHeads, { signed: true })} en todo el lote</p>
      )}
      <p className="mt-2 text-ink-muted">
        Para que esperar 30 días empate con vender hoy, la GDP tiene que ser de al menos{' '}
        <strong className="text-ink">{formatGain(breakEvenDailyGainKg)}</strong>. La GDP usada es {formatGain(dailyGainKg)} (
        {gap >= 0 ? `${gap.toFixed(2)} por encima` : `${Math.abs(gap).toFixed(2)} por debajo`}).
        {!sellToday && ` Llegaría a ${formatKg(best.projectedWeightKg)}.`}
      </p>
    </div>
  );
}

export function ScenarioCards({ result }: { result: SaleSimulationResult }) {
  return (
    // Columns follow the space the cards get (a container query), not the screen: beside the inputs, three
    // columns only fit from 40rem up (about 200px a card); below that the cards stack instead of overflowing.
    <div className="@container">
      <div className="grid gap-4 @min-[40rem]:grid-cols-3">
        {result.scenarios.map((scenario) => (
          <ScenarioCard key={scenario.days} scenario={scenario} isBest={scenario.days === result.best.days} />
        ))}
      </div>
    </div>
  );
}

function ScenarioCard({ scenario, isBest }: { scenario: SaleScenario; isBest: boolean }) {
  const today = scenario.days === 0;
  const negative = scenario.incrementalMargin < 0;
  const chip = isBest
    ? { text: 'Óptimo', className: 'bg-positive-soft text-positive-ink' }
    : negative
      ? { text: 'Pierde', className: 'bg-error-soft text-error' }
      : { text: 'Alternativa', className: 'bg-surface-low text-ink-muted' };

  return (
    <article
      className={`space-y-3 rounded-card border bg-surface p-4 ${isBest ? 'border-2 border-positive' : 'border-outline-soft'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h3 className="whitespace-nowrap font-headline font-extrabold">{today ? 'Vender hoy' : `Esperar ${scenario.days} días`}</h3>
        <span className={`whitespace-nowrap rounded-md px-2 py-0.5 font-headline text-xs font-semibold ${chip.className}`}>{chip.text}</span>
      </div>
      <div>
        <p className="font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {today ? 'Ingreso neto' : 'Margen extra por cabeza'}
        </p>
        <p
          className={`font-mono text-2xl font-semibold tabular-nums ${today ? '' : negative ? 'text-error' : 'text-positive'}`}
        >
          {today ? formatMoney(scenario.netSaleValue) : formatMoney(scenario.incrementalMargin, { signed: true })}
        </p>
      </div>
      <dl className="space-y-1 text-sm">
        <Row label="Peso" value={formatKg(scenario.projectedWeightKg)} />
        <Row label="Precio" value={`${formatMoney(scenario.pricePerKg)}/kg`} />
        <Row label="Venta neta" value={formatMoney(scenario.netSaleValue)} />
        <Row label="Ración" value={formatMoney(scenario.feedCost)} />
      </dl>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2 border-b border-outline-soft pb-1 last:border-b-0">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-mono font-bold tabular-nums">{value}</dd>
    </div>
  );
}
