import { useRef, useState, type FormEvent } from 'react';

export interface FieldError<F extends string> {
  readonly field: F;
  readonly message: string;
}

interface FormOptions<V, F extends string> {
  /** Saves the values. Throws the domain errors that `toFieldError` knows how to place. */
  submit(values: V): Promise<void>;
  /** Which field an error belongs to, or null for unexpected errors (shown as a general failure). */
  toFieldError(error: unknown): FieldError<F> | null;
}

/**
 * Form state shared by the editors: values, the error of one field (focused so screen readers announce it),
 * a general failure and a saving flag that prevents double submits.
 */
export function useForm<V extends Record<F, unknown>, F extends string>(initial: V, { submit, toFieldError }: FormOptions<V, F>) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<FieldError<F> | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const inputs = useRef<Partial<Record<F, HTMLInputElement | null>>>({});

  const set = <K extends F>(field: K, value: V[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setError((prev) => (prev?.field === field ? null : prev));
    setFailed(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await submit(values);
    } catch (caught) {
      const rejected = toFieldError(caught);
      setError(rejected);
      setFailed(!rejected);
      if (rejected) inputs.current[rejected.field]?.focus();
    } finally {
      setSaving(false);
    }
  };

  return {
    values,
    set,
    saving,
    failed,
    handleSubmit,
    errorFor: (field: F) => (error?.field === field ? error.message : null),
    /** Ref for the input to focus when `field` is rejected. */
    register: (field: F) => (el: HTMLInputElement | null) => {
      inputs.current[field] = el;
    },
  };
}
