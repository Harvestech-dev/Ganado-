import type { ChangeEvent } from 'react';
import { ChoiceField } from '../../../shared/ui/choice-field';
import { TextField } from '../../../shared/ui/text-field';
import { useForm } from '../../../shared/ui/use-form';
import { errorField, type AnimalFormField, type AnimalFormValues } from './animal-form';
import { COMMON_BREEDS, SEX_OPTIONS } from './labels';

interface AnimalEditorProps {
  mode: 'register' | 'edit';
  initial: AnimalFormValues;
  /** Throws the domain errors; the editor shows them next to their field. */
  onSubmit(values: AnimalFormValues): Promise<void>;
  onCancel(): void;
}

type TextFieldName = Exclude<AnimalFormField, 'sex'>;

/** Form to register an animal or correct its details. Entry date and weight only exist when registering. */
export function AnimalEditor({ mode, initial, onSubmit, onCancel }: AnimalEditorProps) {
  const form = useForm(initial, { submit: onSubmit, toFieldError: errorField });

  const field = (name: TextFieldName) => ({
    id: `animal-${name}`,
    value: form.values[name],
    error: form.errorFor(name),
    inputRef: form.register(name),
    onChange: (e: ChangeEvent<HTMLInputElement>) => form.set(name, e.target.value),
  });

  return (
    <form noValidate onSubmit={form.handleSubmit} className="space-y-6">
      <TextField {...field('tag')} label="Caravana" autoComplete="off" autoFocus={mode === 'register'} />
      <TextField {...field('rfid')} label="RFID (opcional)" help="Caravana electrónica: 15 dígitos." inputMode="numeric" autoComplete="off" />
      <ChoiceField
        id="animal-sex"
        legend={mode === 'edit' && initial.sex === '' ? 'Sexo (opcional: hoy figura sin dato)' : 'Sexo'}
        options={SEX_OPTIONS}
        value={form.values.sex}
        onChange={(sex) => form.set('sex', sex)}
        error={form.errorFor('sex')}
        inputRef={form.register('sex')}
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
          disabled={form.saving}
          className="min-h-14 rounded-control bg-primary px-8 font-headline text-lg font-extrabold text-on-primary shadow-lift transition-colors hover:bg-primary-hover active:translate-y-0.5 disabled:opacity-60"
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
          {form.failed && 'No se pudo guardar. Probá de nuevo.'}
        </p>
      </div>
    </form>
  );
}
