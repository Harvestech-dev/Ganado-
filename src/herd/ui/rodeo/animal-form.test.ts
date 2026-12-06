import { describe, expect, it } from 'vitest';
import { emptyAnimalForm, errorField, toDetails, toEntry, toFormValues } from './animal-form';
import { InvalidAnimalError } from '../../domain/animal';
import { InvalidWeightError } from '../../domain/weighing';

const today = new Date(2026, 11, 6, 10);

describe('animal form', () => {
  it('starts empty, entering today', () => {
    expect(emptyAnimalForm(today)).toEqual({
      tag: '',
      rfid: '',
      breed: '',
      sex: '',
      origin: '',
      entryDate: '2026-12-06',
      entryWeightKg: '',
    });
  });

  it('turns the values into details, leaving an unchosen sex as null so the domain rejects it', () => {
    const values = { ...emptyAnimalForm(today), tag: '140', breed: 'Brangus', sex: 'female' as const, origin: 'La Paz' };
    expect(toDetails(values)).toEqual({ tag: '140', rfid: '', breed: 'Brangus', sex: 'female', origin: 'La Paz' });
    expect(toDetails(emptyAnimalForm(today)).sex).toBeNull();
  });

  it('reads the entry day and the weight with a decimal comma', () => {
    expect(toEntry({ ...emptyAnimalForm(today), entryDate: '2026-11-30', entryWeightKg: '280,5' })).toEqual({
      entryDate: new Date(2026, 10, 30),
      entryWeightKg: 280.5,
    });
  });

  it('fills the form from an animal to correct it, with an unknown sex left unchosen', () => {
    const animal = { tag: '101', rfid: null, breed: 'Hereford', sex: null, origin: 'Remate', entryDate: new Date(2026, 9, 20) };
    expect(toFormValues(animal)).toEqual({
      tag: '101',
      rfid: '',
      breed: 'Hereford',
      sex: '',
      origin: 'Remate',
      entryDate: '2026-10-20',
      entryWeightKg: '',
    });
  });

  it('maps a rejection to the field to highlight', () => {
    expect(errorField(new InvalidAnimalError('rfid', 'duplicate'))).toEqual({ field: 'rfid', message: 'Este RFID ya está registrado en otro animal.' });
    expect(errorField(new InvalidWeightError(0))).toEqual({ field: 'entryWeightKg', message: 'El peso tiene que ser mayor a 0 kg.' });
    expect(errorField(new Error('boom'))).toBeNull();
  });
});
