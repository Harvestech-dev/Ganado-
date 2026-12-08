import { ChoiceField } from '../../../shared/ui/choice-field';
import { TextField } from '../../../shared/ui/text-field';
import { useForm } from '../../../shared/ui/use-form';
import { exitErrorField, type ExitFormValues } from './exit-form';
import { EXIT_REASON_OPTIONS } from './labels';

interface ExitEditorProps {
  initial: ExitFormValues;
  onSubmit(values: ExitFormValues): Promise<void>;
  onCancel(): void;
}

/** Exit with reason and date; a sale may record the exit weight. */
export function ExitEditor({ initial, onSubmit, onCancel }: ExitEditorProps) {
  const form = useForm(initial, { submit: onSubmit, toFieldError: exitErrorField });

  return (
    <form noValidate onSubmit={form.handleSubmit} className="space-y-6">
      <ChoiceField
        id="exit-reason"
        legend="Motivo"
        options={EXIT_REASON_OPTIONS}
        value={form.values.reason}
        onChange={(reason) => form.set('reason', reason)}
        error={form.errorFor('reason')}
        inputRef={form.register('reason')}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          id="exit-date"
          label="Fecha de baja"
          type="date"
          value={form.values.date}
          onChange={(e) => form.set('date', e.target.value)}
          error={form.errorFor('date')}
          inputRef={form.register('date')}
        />
        {form.values.reason === 'sale' && (
          <TextField
            id="exit-weight"
            label="Peso de venta (opcional)"
            unit="kg"
            size="number"
            inputMode="decimal"
            autoComplete="off"
            help="Queda como su última pesada."
            value={form.values.exitWeightKg}
            onChange={(e) => form.set('exitWeightKg', e.target.value)}
            error={form.errorFor('exitWeightKg')}
            inputRef={form.register('exitWeightKg')}
          />
        )}
      </div>
      <p className="text-base text-ink-muted">El animal sale de la manga y de los indicadores del lote. Su historial se conserva.</p>
      <div className="flex flex-wrap items-center gap-3 border-t border-outline-soft pt-6">
        <button
          type="submit"
          disabled={form.saving}
          className="min-h-14 rounded-control bg-ink px-8 font-headline text-lg font-extrabold text-surface shadow-lift active:translate-y-0.5 disabled:opacity-60"
        >
          Dar de baja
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
