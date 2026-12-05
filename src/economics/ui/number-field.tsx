import { useId } from 'react';

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange(value: number): void;
}

/** Slider for quick exploration plus a numeric box for exact values. */
export function NumberField({ label, value, min, max, step, unit, onChange }: NumberFieldProps) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-headline text-xs font-bold uppercase tracking-wide text-ink-muted">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : min}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-2 flex-1 cursor-pointer accent-primary"
        />
        <div className="flex items-center gap-1.5">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            step={step}
            value={Number.isFinite(value) ? value : ''}
            onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
            className="min-h-11 w-28 rounded-control border-2 border-outline bg-surface px-3 text-right font-headline font-bold tabular-nums"
          />
          <span className="w-16 text-sm text-ink-muted">{unit}</span>
        </div>
      </div>
    </div>
  );
}
