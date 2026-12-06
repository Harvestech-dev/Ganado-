import { InvalidAnimalError, type ExitReason } from '../../domain/animal';
import { InvalidWeightError } from '../../domain/weighing';
import type { RegisterAnimalExitCommand } from '../../application/register-animal-exit';
import { parseDateInput, toDateInput } from '../../../shared/ui/date';
import { parseDecimal } from '../../../shared/ui/number';
import { INVALID_WEIGHT_MESSAGE } from './labels';

export interface ExitFormValues {
  readonly reason: ExitReason | '';
  readonly date: string;
  /** Only used for a sale. */
  readonly exitWeightKg: string;
}

export type ExitFormField = keyof ExitFormValues;

export const emptyExitForm = (today: Date): ExitFormValues => ({ reason: '', date: toDateInput(today), exitWeightKg: '' });

/** An unchosen reason is passed as is: the domain rejects it and names the field. */
export function toExitCommand(animalId: string, values: ExitFormValues): RegisterAnimalExitCommand {
  const weighed = values.reason === 'sale' && values.exitWeightKg.trim() !== '';
  return {
    animalId,
    reason: values.reason as ExitReason,
    date: parseDateInput(values.date),
    ...(weighed && { exitWeightKg: parseDecimal(values.exitWeightKg) }),
  };
}

export function exitErrorField(error: unknown): { field: ExitFormField; message: string } | null {
  if (error instanceof InvalidWeightError) return { field: 'exitWeightKg', message: INVALID_WEIGHT_MESSAGE };
  if (error instanceof InvalidAnimalError && error.field === 'exitReason') return { field: 'reason', message: 'Elegí el motivo de la baja.' };
  if (error instanceof InvalidAnimalError && error.field === 'exitDate') {
    return { field: 'date', message: 'La fecha no puede ser anterior a su última pesada ni posterior a hoy.' };
  }
  return null;
}
