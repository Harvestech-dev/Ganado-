import type { InputHTMLAttributes, Ref } from 'react';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className' | 'size'> {
  id: string;
  label: string;
  /** Shown after the input ("kg", "%"). */
  unit?: string;
  help?: string;
  error?: string | null;
  inputRef?: Ref<HTMLInputElement>;
  /** `number`: short, right aligned, large digits. `text`: full width. */
  size?: 'number' | 'text';
}

/**
 * Accessible field for outdoor use: visible label, help and error next to the input (linked with aria-describedby),
 * a 56px tall input with a strong border, and the error marked with an icon and text, never color alone.
 */
export function TextField({ id, label, unit, help, error, inputRef, size = 'text', ...input }: TextFieldProps) {
  const describedBy = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-headline text-base font-bold text-ink">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input
          {...input}
          ref={inputRef}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`min-h-14 rounded-control border-2 bg-surface px-4 font-headline text-ink ${error ? 'border-error' : 'border-ink'} ${
            size === 'number' ? 'font-mono w-40 text-right text-2xl font-semibold tabular-nums' : 'w-full min-w-0 text-xl font-bold'
          }`}
        />
        {unit && <span className="font-headline text-lg font-bold text-ink">{unit}</span>}
      </div>
      {help && (
        <p id={`${id}-help`} className="text-base text-ink-muted">
          {help}
        </p>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message?: string | null }) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-center gap-2 font-bold text-error">
      <span aria-hidden="true">✕</span> {message}
    </p>
  );
}
