import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { useKeyboardReveal } from './use-keyboard-reveal';
import { toKg, type WeightInput } from './weight-input';

const STEP_KG = 0.5;

interface WeightEntryProps {
  input: WeightInput;
  /** Where the weight shown came from, while nobody touched it (e.g. "Sugerido: esperado hoy"). */
  origin: string;
  submitLabel: string;
  inputRef: RefObject<HTMLInputElement | null>;
  /** The text the phone keyboard left in the box; the editing rules decide what it means. */
  onType(raw: string): void;
  onNudge(deltaKg: number): void;
  onSubmit(): void;
  /** Shown instead of the save button while a flagged weight waits for the operator's decision. */
  confirmation?: ReactNode;
}

/**
 * The weight box, typed on the phone's own numeric keyboard without a comma (three digits are whole kilos, a fourth is the decimal), between ±0,5 buttons.
 * A form, so the keyboard's Ir key saves as the button does.
 */
export function WeightEntry({ input, origin, submitLabel, inputRef, onType, onNudge, onSubmit, confirmation }: WeightEntryProps) {
  const inputId = useId();
  const originId = useId();
  const untouched = input.source === 'suggested';
  // Zeros alone ("0", "000") are no weight: a zero typed first stays shown, as it starts a weight under 100 kg.
  const ready = toKg(input) > 0;
  // The weight box and its save button stay above the phone keyboard: on an iPhone the numeric keyboard has no
  // key to save, so the button is how the weight is confirmed.
  const form = useRef<HTMLFormElement>(null);
  useKeyboardReveal(form, inputRef);

  return (
    <form
      ref={form}
      aria-label="Ingreso de peso"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!confirmation && ready) onSubmit();
      }}
      className="flex flex-col gap-4 rounded-card border-2 border-ink bg-surface p-4 sm:p-6"
    >
      <label htmlFor={inputId} className="font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">
        Peso actual
      </label>

      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-2">
        <StepButton label="Restar medio kilo" onClick={() => onNudge(-STEP_KG)}>
          −0,5
        </StepButton>
        <div className="@container flex min-w-0 flex-col items-center justify-center rounded-control border-2 border-ink bg-surface-low px-2 py-3">
          <span className="flex w-full items-baseline justify-center gap-1 sm:gap-2">
            {/* Container query: the number scales with the box itself, so it never overflows between the ±0,5 buttons. */}
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              inputMode="numeric"
              enterKeyHint="go"
              autoComplete="off"
              value={input.text}
              placeholder="0"
              aria-describedby={untouched ? originId : undefined}
              onChange={(event) => onType(event.target.value)}
              onFocus={(event) => event.target.select()}
              className={`w-full min-w-0 bg-transparent text-right font-mono text-[min(3rem,20cqw)] font-bold leading-none tabular-nums placeholder:text-ink-muted ${
                untouched ? 'text-ink-muted' : 'text-ink'
              }`}
            />
            <span className="font-headline text-[min(1.5rem,10cqw)] font-extrabold text-ink-muted">kg</span>
          </span>
          {/* Kept in place once typed over, hidden, so the save button below never jumps. */}
          <span id={originId} aria-hidden={!untouched} className={`mt-1 text-center text-xs font-bold text-ink-muted ${untouched ? '' : 'invisible'}`}>
            {origin}
          </span>
        </div>
        <StepButton label="Sumar medio kilo" onClick={() => onNudge(STEP_KG)}>
          +0,5
        </StepButton>
      </div>
      {confirmation ?? (
        <button
          type="submit"
          disabled={!ready}
          className="flex min-h-[74px] w-full items-center justify-center gap-2 rounded-control bg-primary px-5 py-3 text-center font-headline text-xl font-extrabold leading-tight text-balance text-on-primary shadow-lift transition-colors hover:bg-primary-hover active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitLabel}
        </button>
      )}
    </form>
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
