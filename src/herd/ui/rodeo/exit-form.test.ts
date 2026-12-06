import { describe, expect, it } from 'vitest';
import { InvalidAnimalError } from '../../domain/animal';
import { InvalidWeightError } from '../../domain/weighing';
import { emptyExitForm, exitErrorField, toExitCommand } from './exit-form';

const today = new Date(2026, 11, 6, 10);

describe('exit form', () => {
  it('starts without a reason, leaving today', () => {
    expect(emptyExitForm(today)).toEqual({ reason: '', date: '2026-12-06', exitWeightKg: '' });
  });

  it('keeps the exit weight of a sale, read with a decimal comma', () => {
    expect(toExitCommand('a1', { reason: 'sale', date: '2026-12-05', exitWeightKg: '331,5' })).toEqual({
      animalId: 'a1',
      reason: 'sale',
      date: new Date(2026, 11, 5),
      exitWeightKg: 331.5,
    });
  });

  it('leaves the weight out when blank or when the exit is not a sale', () => {
    expect(toExitCommand('a1', { reason: 'sale', date: '2026-12-05', exitWeightKg: ' ' }).exitWeightKg).toBeUndefined();
    expect(toExitCommand('a1', { reason: 'death', date: '2026-12-05', exitWeightKg: '300' }).exitWeightKg).toBeUndefined();
  });

  it('maps a rejection to the field to highlight', () => {
    expect(exitErrorField(new InvalidAnimalError('exitReason', 'invalid'))).toEqual({ field: 'reason', message: 'Elegí el motivo de la baja.' });
    expect(exitErrorField(new InvalidAnimalError('exitDate', 'invalid'))).toEqual({
      field: 'date',
      message: 'La fecha no puede ser anterior a su última pesada ni posterior a hoy.',
    });
    expect(exitErrorField(new InvalidWeightError(-1))).toEqual({ field: 'exitWeightKg', message: 'El peso tiene que ser mayor a 0 kg.' });
    expect(exitErrorField(new Error('boom'))).toBeNull();
  });
});
