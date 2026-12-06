import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ChoiceField } from '../../../shared/ui/choice-field';
import { TextField } from '../../../shared/ui/text-field';
import { errorField, type AnimalFormField, type AnimalFormValues } from './animal-form';
import { COMMON_BREEDS, SEX_OPTIONS } from './labels';

interface AnimalEditorProps {
  mode: 'register' | 'edit';
  initial: AnimalFormValues;
  /** Throws the domain errors; the editor shows them next to their field. */
  onSubmit(values: AnimalFormValues): Promise<void>;
  onCancel(): void;
}

type FieldError = { field: AnimalFormField; message: string };
type TextFieldName = Exclude<AnimalFormField, 'sex'>;

/** Form to register an animal or correct its details. Entry date and weight only exist when registering. */
export function AnimalEditor({ mode, initial, onSubmit, onCancel }: AnimalEditorProps) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<FieldError | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const inputs = useRef<Partial<Record<AnimalFormField, HTMLInputElement | null>>>({});

  const set = <K extends AnimalFormField>(field: K, value: AnimalFormValues[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (error?.field === field) setError(null);
    setFailed(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSubmit(values);
    } catch (caught) {
      const rejected = errorField(caught);
      setError(rejected);
      setFailed(!rejected);
      if (rejected) inputs.current[rejected.field]?.focus();
    } finally {
      setSaving(false);
    }
  };

  const field = (name: TextFieldName) => ({
    id: `animal-${name}`,
    value: values[name],
    error: error?.field === name ? error.message : null,
    inputRef: (el: HTMLInputElement | null) => {
      inputs.current[name] = el;
    },
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(name, e.target.value),
  });

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      <TextField {...field('tag')} label="Caravana" autoComplete="off" autoFocus={mode === 'register'} />
      <TextField {...field('rfid')} label="RFID (opcional)" help="Caravana electrónica: 15 dígitos." inputMode="numeric" autoComplete="off" />
      <ChoiceField
        id="animal-sex"
        legend="Sexo"
        options={SEX_OPTIONS}
        value={values.sex}
        onChange={(sex) => set('sex', sex)}
        error={error?.field === 'sex' ? error.message : null}
        inputRef={(el) => {
          inputs.current.sex = el;
        }}
      />
      <TextField {...field('breed')} label="Raza (opcional)" list="animal-breeds" autoComplete="off" />
      <datalist id="animal-breeds">
        {COMMON_BREEDS.map((breed) => (
          <option key={breed} value={breed} />
        ))}
      </datalist>
      <TextField {...field('origin')} label="Origen o proveedor (opcional)" autoComplete="off" />

      {mode === 'register' && (
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField {...field('entryDate')} label="Fecha de ingreso" type="date" />
          <TextField
            {...field('entryWeightKg')}
            label="Peso de ingreso"
            unit="kg"
            size="number"
            inputMode="decimal"
            autoComplete="off"
            help="Queda como su primera pesada."
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-outline-soft pt-6">
        <button
          type="submit"
          disabled={saving}
          className="min-h-14 rounded-control bg-positive px-8 font-headline text-lg font-extrabold text-white shadow-lift transition-colors hover:bg-positive-hover active:translate-y-0.5 disabled:opacity-60"
        >
          {mode === 'register' ? 'Registrar animal' : 'Guardar cambios'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-14 rounded-control border-2 border-outline bg-surface px-6 font-headline text-lg font-bold text-ink hover:bg-surface-low"
        >
          Cancelar
        </button>
        <p role="status" className="font-headline font-bold text-error">
          {failed && 'No se pudo guardar. Probá de nuevo.'}
        </p>
      </div>
    </form>
  );
}
