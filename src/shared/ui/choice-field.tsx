import type { Ref } from 'react';
import { FieldError } from './text-field';

interface ChoiceFieldProps<T extends string> {
  id: string;
  legend: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | '';
  onChange(value: T): void;
  error?: string | null;
  /** Receives the first option, to move the focus here when the field is invalid. */
  inputRef?: Ref<HTMLInputElement>;
}

/** Single choice as large buttons (real radio inputs, so keyboard and screen readers work as usual). */
export function ChoiceField<T extends string>({ id, legend, options, value, onChange, error, inputRef }: ChoiceFieldProps<T>) {
  return (
    <fieldset className="space-y-2" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="font-headline text-base font-bold text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((option, index) => (
          <label
            key={option.value}
            className={`inline-flex min-h-14 cursor-pointer items-center gap-2 rounded-control border-2 px-5 font-headline text-lg font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
              value === option.value ? 'border-primary-ink bg-primary-soft text-primary-ink' : error ? 'border-error bg-surface' : 'border-outline bg-surface'
            }`}
          >
            <input
              ref={index === 0 ? inputRef : undefined}
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              aria-invalid={Boolean(error)}
              className="size-5 accent-primary"
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </fieldset>
  );
}
