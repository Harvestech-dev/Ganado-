import type { ReactNode } from 'react';
import { KEYS, type Key, type WeightInput } from './weight-input';

const STEP_KG = 0.5;
const KEY_LABELS: Partial<Record<Key, string>> = { DEL: 'Borrar' };

interface WeightKeypadProps {
  input: WeightInput;
  onKey(key: Key): void;
  onNudge(deltaKg: number): void;
  onSubmit(): void;
  /** Shown instead of the save button while a flagged weight waits for the operator's decision. */
  confirmation?: ReactNode;
}

export function WeightKeypad({ input, onKey, onNudge, onSubmit, confirmation }: WeightKeypadProps) {
  return (
    <section aria-label="Ingreso de peso" className="flex flex-col gap-4 rounded-card border-2 border-ink bg-surface p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <span className="font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">Peso actual</span>
        <button
          type="button"
          onClick={() => onKey('C')}
          className="min-h-11 rounded-control px-3 font-headline text-sm font-semibold text-ink-muted hover:bg-surface-low"
        >
          Limpiar
        </button>
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-2">
        <StepButton label="Restar medio kilo" onClick={() => onNudge(-STEP_KG)}>
          −0,5
        </StepButton>
        {/* Container query: the number scales with the box itself, so it never overflows between the ±0,5 buttons. */}
        <div className="@container flex min-w-0 flex-col items-center justify-center rounded-control border-2 border-ink bg-surface-low px-2 py-3">
          <span className="flex items-baseline gap-1 whitespace-nowrap sm:gap-2">
            <output
              aria-live="polite"
              className={`font-mono text-[min(3rem,23cqw)] font-bold leading-none tabular-nums ${input.source === 'suggested' || !input.text ? 'text-ink-muted' : 'text-ink'}`}
            >
              {input.text || '000'}
            </output>
            <span className="font-headline text-[min(1.5rem,11.5cqw)] font-extrabold text-ink-muted">kg</span>
          </span>
          {input.source === 'suggested' && <span className="mt-1 text-center text-xs font-bold text-ink-muted">Sugerido: esperado hoy</span>}
        </div>
        <StepButton label="Sumar medio kilo" onClick={() => onNudge(STEP_KG)}>
          +0,5
        </StepButton>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {KEYS.map((key) => {
          const utility = key === 'DEL';
          return (
            <button
              key={key}
              type="button"
              onClick={() => onKey(key)}
              className={`inline-flex min-h-16 items-center justify-center rounded-control border-2 border-outline font-headline shadow-key transition-transform active:translate-y-0.5 active:shadow-none ${
                utility ? 'bg-surface-low text-lg font-bold' : 'font-mono bg-surface text-3xl font-semibold tabular-nums hover:bg-surface-low'
              }`}
            >
              {KEY_LABELS[key] ?? key}
            </button>
          );
        })}
      </div>

      {confirmation ?? (
      <button
        type="button"
        disabled={!input.text}
        onClick={onSubmit}
        className="flex min-h-[74px] w-full items-center justify-center gap-2 rounded-control bg-primary font-headline text-xl font-extrabold text-on-primary shadow-lift transition-colors hover:bg-primary-hover active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Guardar y pasar al siguiente →
      </button>
      )}
    </section>
  );
}

function StepButton({ label, onClick, children }: { label: string; onClick(): void; children: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="min-h-16 min-w-12 rounded-control border-2 border-outline bg-primary-soft px-2 font-mono text-lg font-semibold sm:min-w-20 sm:px-3 sm:text-xl tabular-nums text-primary-ink shadow-key transition-transform hover:bg-surface-high active:translate-y-0.5 active:shadow-none"
    >
      {children}
    </button>
  );
}
