import { InvalidAnimalError, type AnimalDetails, type AnimalSex } from '../../domain/animal';
import { InvalidWeightError } from '../../domain/weighing';
import type { AnimalIdentity } from '../../application/animal-overview';
import { parseDateInput, toDateInput } from '../../../shared/ui/date';
import { parseDecimal } from '../../../shared/ui/number';
import { INVALID_WEIGHT_MESSAGE } from './labels';

/** What the animal form shows: text as typed. Entry fields are only used when registering. */
export interface AnimalFormValues {
  readonly tag: string;
  readonly rfid: string;
  readonly breed: string;
  readonly sex: AnimalSex | '';
  readonly origin: string;
  readonly entryDate: string;
  readonly entryWeightKg: string;
}

export type AnimalFormField = keyof AnimalFormValues;

export const emptyAnimalForm = (today: Date): AnimalFormValues => ({
  tag: '',
  rfid: '',
  breed: '',
  sex: '',
  origin: '',
  entryDate: toDateInput(today),
  entryWeightKg: '',
});

export const toFormValues = (animal: Omit<AnimalIdentity, 'id'>): AnimalFormValues => ({
  tag: animal.tag,
  rfid: animal.rfid ?? '',
  breed: animal.breed ?? '',
  sex: animal.sex ?? '',
  origin: animal.origin ?? '',
  entryDate: toDateInput(animal.entryDate),
  entryWeightKg: '',
});

/** An unchosen sex becomes null: the domain rejects it for new animals, and only accepts it for an animal whose sex is still unknown. */
export const toDetails = (values: AnimalFormValues): AnimalDetails => ({
  tag: values.tag,
  rfid: values.rfid,
  breed: values.breed,
  sex: values.sex || null,
  origin: values.origin,
});

export const toEntry = (values: AnimalFormValues) => ({
  entryDate: parseDateInput(values.entryDate),
  entryWeightKg: parseDecimal(values.entryWeightKg),
});

const MESSAGES: Record<string, string> = {
  'tag:invalid': 'Ingresá la caravana, de hasta 12 caracteres.',
  'tag:duplicate': 'Ya hay un animal activo con esta caravana.',
  'rfid:invalid': 'El RFID tiene que tener 15 dígitos.',
  'rfid:duplicate': 'Este RFID ya está registrado en otro animal.',
  'sex:invalid': 'Elegí el sexo del animal.',
  'entryDate:invalid': 'La fecha de ingreso no puede ser posterior a hoy.',
};

/** Which field a rejection belongs to, and what to tell the user next to it. Null for unexpected errors. */
export function errorField(error: unknown): { field: AnimalFormField; message: string } | null {
  if (error instanceof InvalidWeightError) return { field: 'entryWeightKg', message: INVALID_WEIGHT_MESSAGE };
  if (error instanceof InvalidAnimalError && error.field !== 'exitDate' && error.field !== 'exitReason') {
    return { field: error.field, message: MESSAGES[`${error.field}:${error.reason}`] ?? 'Revisá este dato.' };
  }
  return null;
}
