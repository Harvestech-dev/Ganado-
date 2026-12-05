import { useRef, useState, type FormEvent } from 'react';
import type { UpdateLotSettingsCommand } from '../../application/update-lot-settings';
import { InvalidLotSettingsError, type Lot, type LotSettings } from '../../domain/lot';
import { Panel } from '../../../shared/ui/panel';
import { fromFormValues, toFormValues, type LotSettingsFormValues } from './lot-settings-form';

interface LotSettingsViewProps {
  lot: Lot;
  onSave(command: UpdateLotSettingsCommand): Promise<Lot>;
}

type Field = keyof LotSettings;

const FIELDS: ReadonlyArray<{ field: Field; label: string; unit: string; help: string; error: string }> = [
  {
    field: 'targetDailyGainKg',
    label: 'Meta de ganancia diaria (GDP)',
    unit: 'kg/día',
    help: 'Contra esta meta se calcula el peso esperado y el estado de cada animal.',
    error: 'La meta tiene que ser mayor a 0 y de hasta 3 kg/día.',
  },
  {
    field: 'dailyCostPerHead',
    label: 'Costo diario de ración y sanidad',
    unit: '$/cab/día',
    help: 'Punto de partida del simulador económico.',
    error: 'El costo tiene que ser un número igual o mayor a 0.',
  },
  {
    field: 'maxWeightDeviation',
    label: 'Desvío máximo de pesaje',
    unit: '%',
    help: 'Si un peso se aleja más que esto del esperado, la manga pide confirmarlo antes de guardar.',
    error: 'El desvío tiene que estar entre 1% y 50%.',
  },
];

type Status = { kind: 'saved' } | { kind: 'invalid'; field: Field } | { kind: 'failed' } | null;

/** Container: lets the administrator change the lot settings. */
export function LotSettingsView({ lot, onSave }: LotSettingsViewProps) {
  const [values, setValues] = useState<LotSettingsFormValues>(() => toFormValues(lot));
  const [status, setStatus] = useState<Status>(null);
  const inputs = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const saved = await onSave({ lotId: lot.id, ...fromFormValues(values) });
      setValues(toFormValues(saved));
      setStatus({ kind: 'saved' });
    } catch (error) {
      if (!(error instanceof InvalidLotSettingsError)) return setStatus({ kind: 'failed' });
      setStatus({ kind: 'invalid', field: error.field });
      inputs.current[error.field]?.focus();
    }
  };

  const change = (field: Field, text: string) => {
    setValues((prev) => ({ ...prev, [field]: text }));
    setStatus(null);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Panel title={`Configuración · ${lot.name}`} lede="Valores que define el administrador del lote. Se aplican apenas se guardan.">
        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {FIELDS.map(({ field, label, unit, help, error }) => {
            const invalid = status?.kind === 'invalid' && status.field === field;
            const id = `lot-${field}`;
            return (
              <div key={field} className="space-y-2">
                <label htmlFor={id} className="block font-headline text-base font-bold text-ink">
                  {label}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    ref={(el) => {
                      inputs.current[field] = el;
                    }}
                    id={id}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={values[field]}
                    onChange={(e) => change(field, e.target.value)}
                    aria-invalid={invalid}
                    aria-describedby={`${id}-help${invalid ? ` ${id}-error` : ''}`}
                    className={`min-h-14 w-40 rounded-control border-2 bg-surface px-4 text-right font-headline text-2xl font-extrabold tabular-nums text-ink ${
                      invalid ? 'border-error' : 'border-ink'
                    }`}
                  />
                  <span className="font-headline text-lg font-bold text-ink">{unit}</span>
                </div>
                <p id={`${id}-help`} className="text-base text-ink-muted">
                  {help}
                </p>
                {invalid && (
                  <p id={`${id}-error`} className="flex items-center gap-2 font-bold text-error">
                    <span aria-hidden="true">✕</span> {error}
                  </p>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-4 border-t border-outline-soft pt-6">
            <button
              type="submit"
              className="min-h-14 rounded-control bg-positive px-8 font-headline text-lg font-extrabold text-white shadow-lift transition-colors hover:bg-positive-hover active:translate-y-0.5"
            >
              Guardar configuración
            </button>
            <p role="status" className="font-headline font-bold">
              {status?.kind === 'saved' && <span className="text-positive-ink">✓ Configuración guardada</span>}
              {status?.kind === 'failed' && <span className="text-error">No se pudo guardar. Probá de nuevo.</span>}
            </p>
          </div>
        </form>
      </Panel>
    </div>
  );
}
