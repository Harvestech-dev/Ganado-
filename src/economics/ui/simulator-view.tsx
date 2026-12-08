import { useId, useMemo, useState, type ReactNode } from 'react';
import type { SaleSimulationResult, SimulateSaleCommand } from '../application/simulate-sale';
import { InvalidSimulationError } from '../domain/sale-simulation';
import { Panel } from '../../shared/ui/panel';
import { MarginChart } from './margin-chart';
import { NumberField } from './number-field';
import {
  COST_PRESETS,
  DEFAULT_MARKET,
  DEFAULT_SALE_EXPENSES_PCT,
  MARKET_PRESETS,
  SALE_CHANNELS,
} from './presets';
import { ScenarioCards, SimulationVerdict } from './simulation-results';

/** What can be simulated: the lot average or a single animal. Built by the app shell from herd data. */
export interface SimulationSubject {
  readonly id: string;
  readonly label: string;
  readonly weightKg: number;
  readonly dailyGainKg: number;
  readonly headCount: number;
  /** Heading of the selector group it is listed under; consecutive subjects with the same group share one. */
  readonly group?: string;
  /** Short visual of the subject's state, shown next to the selector while it is selected. */
  readonly badge?: ReactNode;
}

interface SimulatorViewProps {
  subjects: SimulationSubject[];
  /** The daily cost configured for the lot: the starting point; diet presets are what-if alternatives. */
  lotDailyCost: number;
  simulate(command: SimulateSaleCommand): SaleSimulationResult;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Container: owns the simulator inputs and asks the use case for the result on every change. */
export function SimulatorView({ subjects, lotDailyCost, simulate }: SimulatorViewProps) {
  const first = subjects[0];
  const [subjectId, setSubjectId] = useState(first?.id ?? '');
  const [weightKg, setWeightKg] = useState(Math.round(first?.weightKg ?? 0));
  const [dailyGainKg, setDailyGainKg] = useState(round2(first?.dailyGainKg ?? 0));
  const [priceTodayPerKg, setPriceToday] = useState(DEFAULT_MARKET.priceTodayPerKg);
  const [priceIn30DaysPerKg, setPriceIn30Days] = useState(DEFAULT_MARKET.priceIn30DaysPerKg);
  const [dailyCostPerHead, setDailyCost] = useState(lotDailyCost);
  const [saleExpensesPct, setSaleExpensesPct] = useState(DEFAULT_SALE_EXPENSES_PCT);

  const subject = subjects.find((s) => s.id === subjectId) ?? first;

  const outcome = useMemo(() => {
    if (!subject) return null;
    try {
      const command = { weightKg, dailyGainKg, priceTodayPerKg, priceIn30DaysPerKg, dailyCostPerHead, saleExpensesPct };
      return { result: simulate({ ...command, headCount: subject.headCount }) };
    } catch (error) {
      if (error instanceof InvalidSimulationError) return { error: 'Revisá los valores: hay algún dato vacío, en cero o fuera de rango.' };
      throw error;
    }
  }, [simulate, subject, weightKg, dailyGainKg, priceTodayPerKg, priceIn30DaysPerKg, dailyCostPerHead, saleExpensesPct]);

  if (!subject) return <p className="text-center text-ink-muted">No hay animales para simular.</p>;

  const selectSubject = (id: string) => {
    const next = subjects.find((s) => s.id === id);
    if (!next) return;
    setSubjectId(id);
    setWeightKg(Math.round(next.weightKg));
    setDailyGainKg(round2(next.dailyGainKg));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-headline text-2xl font-extrabold tracking-tight">Simulador económico: vender hoy o seguir engordando</h2>
        <p className="mt-1 max-w-prose text-ink-muted">
          Cruza la ganancia diaria con el costo de alimentación y los precios de venta. Los precios cargados son valores de ejemplo, no
          cotizaciones de mercado.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Panel title="Supuestos">
          <div className="space-y-5">
            <SubjectSelect subjects={subjects} selected={subject} onSelect={selectSubject} />

            <NumberField label="Peso actual" value={weightKg} min={150} max={600} step={1} unit="kg" onChange={setWeightKg} />
            <NumberField label="GDP proyectada" value={dailyGainKg} min={-0.5} max={1.5} step={0.01} unit="kg/día" onChange={setDailyGainKg} />

            <PresetGroup label="Categoría de mercado (precios de ejemplo)">
              {MARKET_PRESETS.map((preset) => (
                <PresetButton
                  key={preset.label}
                  active={preset.priceTodayPerKg === priceTodayPerKg && preset.priceIn30DaysPerKg === priceIn30DaysPerKg}
                  onClick={() => {
                    setPriceToday(preset.priceTodayPerKg);
                    setPriceIn30Days(preset.priceIn30DaysPerKg);
                  }}
                >
                  {preset.label}
                </PresetButton>
              ))}
            </PresetGroup>
            <NumberField label="Precio de venta hoy" value={priceTodayPerKg} min={2000} max={8000} step={50} unit="$/kg vivo" onChange={setPriceToday} />
            <NumberField
              label="Precio estimado a 30 días"
              value={priceIn30DaysPerKg}
              min={2000}
              max={8000}
              step={50}
              unit="$/kg vivo"
              onChange={setPriceIn30Days}
            />

            <PresetGroup label="Costo de alimentación">
              <PresetButton active={dailyCostPerHead === lotDailyCost} onClick={() => setDailyCost(lotDailyCost)}>
                Costo del lote
              </PresetButton>
              {COST_PRESETS.map((preset) => (
                <PresetButton
                  key={preset.label}
                  active={preset.dailyCostPerHead === dailyCostPerHead && dailyCostPerHead !== lotDailyCost}
                  onClick={() => setDailyCost(preset.dailyCostPerHead)}
                >
                  {preset.label}
                </PresetButton>
              ))}
            </PresetGroup>
            <NumberField label="Costo diario de ración y sanidad" value={dailyCostPerHead} min={0} max={6000} step={50} unit="$/cab/día" onChange={setDailyCost} />

            <label className="block space-y-1.5">
              <span className="block font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">
                Canal de venta (comisión, flete y merma)
              </span>
              <select
                value={saleExpensesPct}
                onChange={(e) => setSaleExpensesPct(Number(e.target.value))}
                className="min-h-11 w-full rounded-control border border-outline bg-surface px-3"
              >
                {SALE_CHANNELS.map((channel) => (
                  <option key={channel.label} value={channel.saleExpensesPct}>
                    {channel.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Panel>

        <div className="space-y-6">
          {outcome && 'result' in outcome && outcome.result ? (
            <>
              <SimulationVerdict result={outcome.result} dailyGainKg={dailyGainKg} />
              <ScenarioCards result={outcome.result} />
              <MarginChart curve={outcome.result.marginCurve} bestDays={outcome.result.best.days} />
            </>
          ) : (
            <p role="alert" className="rounded-control border border-error bg-error-soft px-6 py-3 font-headline font-bold text-error">
              {outcome && 'error' in outcome ? outcome.error : ''}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function PresetGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <span className="block font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function PresetButton({ active, onClick, children }: { active: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-10 rounded-control border px-3 font-headline text-sm font-semibold transition-colors ${
        active ? 'border-primary bg-primary-soft text-primary-ink' : 'border-outline-soft bg-surface text-ink-muted hover:bg-surface-low'
      }`}
    >
      {children}
    </button>
  );
}

/** Subjects in their groups, keeping the order they came in. */
function groupSubjects(subjects: SimulationSubject[]) {
  const groups: Array<{ label?: string; subjects: SimulationSubject[] }> = [];
  for (const subject of subjects) {
    const last = groups.at(-1);
    if (last && last.label === subject.group) last.subjects.push(subject);
    else groups.push({ label: subject.group, subjects: [subject] });
  }
  return groups;
}

interface SubjectSelectProps {
  subjects: SimulationSubject[];
  selected: SimulationSubject;
  onSelect(id: string): void;
}

/** Native select (works with every phone's picker), with the selected subject's badge as its description. */
function SubjectSelect({ subjects, selected, onSelect }: SubjectSelectProps) {
  const badgeId = useId();
  const option = (s: SimulationSubject) => (
    <option key={s.id} value={s.id}>
      {s.label}
    </option>
  );

  return (
    <div className="space-y-1.5">
      <label className="block space-y-1.5">
        <span className="block font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">Animal o lote</span>
        <select
          value={selected.id}
          onChange={(e) => onSelect(e.target.value)}
          aria-describedby={selected.badge ? badgeId : undefined}
          className="min-h-11 w-full rounded-control border border-outline bg-surface px-3"
        >
          {groupSubjects(subjects).map(({ label, subjects: inGroup }) =>
            label ? (
              <optgroup key={label} label={label}>
                {inGroup.map(option)}
              </optgroup>
            ) : (
              inGroup.map(option)
            ),
          )}
        </select>
      </label>
      {selected.badge && <p id={badgeId}>{selected.badge}</p>}
    </div>
  );
}
