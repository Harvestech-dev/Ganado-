import { describe, expect, it } from 'vitest';
import {
  AnimalAlreadyExitedError,
  canDelete,
  changeAnimalDetails,
  createAnimal,
  exitAnimal,
  InvalidAnimalError,
  isActive,
  type Animal,
} from './animal';
import type { Weighing } from './weighing';

const TODAY = new Date(2026, 11, 5, 10);
const animal = (overrides: Partial<Animal> = {}): Animal => ({ id: 'a1', lotId: 'lot-1', tag: '101', sex: 'male', ...overrides });
const details = { tag: ' 140 ', rfid: '032 0000 10148140', breed: ' Brangus ', sex: 'female' as const, origin: ' Estancia La Paz ' };

describe('createAnimal', () => {
  it('keeps the trimmed details and drops blank optional fields', () => {
    expect(createAnimal({ id: 'a2', lotId: 'lot-1', details, existing: [] })).toEqual({
      id: 'a2',
      lotId: 'lot-1',
      tag: '140',
      rfid: '032 0000 10148140',
      breed: 'Brangus',
      sex: 'female',
      origin: 'Estancia La Paz',
    });
    expect(createAnimal({ id: 'a2', lotId: 'lot-1', details: { tag: '140', rfid: ' ', breed: '', sex: 'male', origin: '' }, existing: [] })).toEqual(
      { id: 'a2', lotId: 'lot-1', tag: '140', sex: 'male' },
    );
  });

  it.each([
    ['tag', { tag: '  ' }],
    ['tag', { tag: '1234567890123' }],
    ['rfid', { rfid: '032 0000 1014814' }],
    ['rfid', { rfid: '03200001014814A' }],
    ['sex', { sex: null }],
  ] as const)('rejects an invalid %s', (field, change) => {
    const attempt = () => createAnimal({ id: 'a2', lotId: 'lot-1', details: { ...details, ...change }, existing: [] });
    expect(attempt).toThrow(InvalidAnimalError);
    expect(attempt).toThrow(expect.objectContaining({ field, reason: 'invalid' }));
  });

  it('rejects a tag already used by an active animal, but allows reusing the tag of an exited one', () => {
    const active = animal({ tag: '140' });
    const exited = animal({ id: 'old', tag: '140', exit: { reason: 'sale', date: new Date(2026, 5, 1) } });

    expect(() => createAnimal({ id: 'a2', lotId: 'lot-1', details, existing: [active] })).toThrow(
      expect.objectContaining({ field: 'tag', reason: 'duplicate' }),
    );
    expect(() => createAnimal({ id: 'a2', lotId: 'lot-1', details, existing: [exited] })).not.toThrow();
  });

  it('rejects an RFID already used by any animal, even exited, ignoring spaces', () => {
    const exited = animal({ id: 'old', tag: '999', rfid: '032000010148140', exit: { reason: 'death', date: new Date(2026, 5, 1) } });

    expect(() => createAnimal({ id: 'a2', lotId: 'lot-1', details, existing: [exited] })).toThrow(
      expect.objectContaining({ field: 'rfid', reason: 'duplicate' }),
    );
  });
});

describe('changeAnimalDetails', () => {
  it('applies the corrections and keeps identity, lot and exit', () => {
    const current = animal({ sex: null });

    expect(changeAnimalDetails(current, { ...details, tag: '101' }, [current])).toEqual({
      id: 'a1',
      lotId: 'lot-1',
      tag: '101',
      rfid: '032 0000 10148140',
      breed: 'Brangus',
      sex: 'female',
      origin: 'Estancia La Paz',
    });
  });

  it('lets an animal loaded before sex was recorded keep it unknown, but never clears a known sex', () => {
    const unknown = animal({ sex: null });

    expect(changeAnimalDetails(unknown, { tag: '105', sex: null }, [unknown])).toEqual({ id: 'a1', lotId: 'lot-1', tag: '105', sex: null });
    expect(() => changeAnimalDetails(animal(), { tag: '101', sex: null }, [animal()])).toThrow(
      expect.objectContaining({ field: 'sex', reason: 'invalid' }),
    );
  });

  it('checks uniqueness against the other animals only', () => {
    const current = animal();
    const other = animal({ id: 'a2', tag: '102' });

    expect(() => changeAnimalDetails(current, { ...details, tag: '101' }, [current, other])).not.toThrow();
    expect(() => changeAnimalDetails(current, { ...details, tag: '102' }, [current, other])).toThrow(
      expect.objectContaining({ field: 'tag', reason: 'duplicate' }),
    );
  });
});

describe('exitAnimal', () => {
  const lastWeighedAt = new Date(2026, 9, 20);

  it('records the reason and the date, and the animal is no longer active', () => {
    const exited = exitAnimal(animal(), { reason: 'sale', date: new Date(2026, 11, 5) }, { lastWeighedAt, today: TODAY });

    expect(exited.exit).toEqual({ reason: 'sale', date: new Date(2026, 11, 5) });
    expect(isActive(exited)).toBe(false);
    expect(isActive(animal())).toBe(true);
  });

  it('accepts the day of the last weighing and today, and rejects dates outside them', () => {
    const exit = (date: Date) => () => exitAnimal(animal(), { reason: 'death', date }, { lastWeighedAt, today: TODAY });

    expect(exit(new Date(2026, 9, 20))).not.toThrow();
    expect(exit(new Date(2026, 11, 5, 23))).not.toThrow();
    expect(exit(new Date(2026, 9, 19))).toThrow(expect.objectContaining({ field: 'exitDate', reason: 'invalid' }));
    expect(exit(new Date(2026, 11, 6))).toThrow(expect.objectContaining({ field: 'exitDate', reason: 'invalid' }));
  });

  it('requires a known reason', () => {
    const exit = () => exitAnimal(animal(), { reason: '' as never, date: TODAY }, { lastWeighedAt, today: TODAY });
    expect(exit).toThrow(expect.objectContaining({ field: 'exitReason', reason: 'invalid' }));
  });

  it('cannot exit twice', () => {
    const exited = animal({ exit: { reason: 'transfer', date: new Date(2026, 11, 1) } });

    expect(() => exitAnimal(exited, { reason: 'sale', date: TODAY }, { lastWeighedAt, today: TODAY })).toThrow(AnimalAlreadyExitedError);
  });
});

describe('canDelete', () => {
  const weighing = (id: string, weighedAt: Date): Weighing => ({ id, animalId: 'a1', weightKg: 300, weighedAt });

  it('allows deleting an active animal with only its entry weighing', () => {
    expect(canDelete(animal(), [weighing('w1', new Date(2026, 11, 5, 8))])).toBe(true);
  });

  it('refuses once the animal has any other weighing, even the same day, or has exited', () => {
    expect(canDelete(animal(), [weighing('w1', new Date(2026, 11, 5, 8)), weighing('w2', new Date(2026, 11, 5, 9))])).toBe(false);
    expect(canDelete(animal(), [weighing('w1', new Date(2026, 10, 5)), weighing('w2', new Date(2026, 11, 5))])).toBe(false);
    expect(canDelete(animal({ exit: { reason: 'sale', date: TODAY } }), [weighing('w1', new Date(2026, 10, 5))])).toBe(false);
  });
});
