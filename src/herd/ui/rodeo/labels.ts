import type { AnimalSex, ExitReason } from '../../domain/animal';

export const SEX_OPTIONS: ReadonlyArray<{ value: AnimalSex; label: string }> = [
  { value: 'male', label: 'Macho' },
  { value: 'female', label: 'Hembra' },
];

export const sexLabel = (sex: AnimalSex | null) => SEX_OPTIONS.find((o) => o.value === sex)?.label ?? 'Sexo sin dato';

export const EXIT_REASON_OPTIONS: ReadonlyArray<{ value: ExitReason; label: string }> = [
  { value: 'sale', label: 'Venta' },
  { value: 'death', label: 'Muerte' },
  { value: 'transfer', label: 'Transferencia' },
];

export const exitReasonLabel = (reason: ExitReason) => EXIT_REASON_OPTIONS.find((o) => o.value === reason)?.label ?? reason;

/** Suggestions only: any breed can be typed. */
export const COMMON_BREEDS = ['Aberdeen Angus', 'Brangus', 'Braford', 'Hereford', 'Shorthorn', 'Cruza'];

export const INVALID_WEIGHT_MESSAGE = 'El peso tiene que ser mayor a 0 kg.';
