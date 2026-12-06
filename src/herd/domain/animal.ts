import { startOfDay } from './calendar';
import type { Weighing } from './weighing';

export type AnimalSex = 'male' | 'female';
export const EXIT_REASONS = ['sale', 'death', 'transfer'] as const;
export type ExitReason = (typeof EXIT_REASONS)[number];

export interface AnimalExit {
  readonly reason: ExitReason;
  readonly date: Date;
}

/** What can be typed and corrected about an animal. Entry date and weight live in its first weighing. */
export interface AnimalDetails {
  /** Ear tag number ("caravana"). */
  readonly tag: string;
  /** Electronic id, 15 digits (spaces allowed for reading). */
  readonly rfid?: string;
  readonly breed?: string;
  /** Null only for animals loaded before sex was recorded. */
  readonly sex: AnimalSex | null;
  /** Origin or supplier. */
  readonly origin?: string;
}

export interface Animal extends AnimalDetails {
  readonly id: string;
  readonly lotId: string;
  /** Present once the animal left the lot; its history is kept. */
  readonly exit?: AnimalExit;
}

export type AnimalField = 'tag' | 'rfid' | 'sex' | 'entryDate' | 'exitReason' | 'exitDate';

export class InvalidAnimalError extends Error {
  constructor(
    readonly field: AnimalField,
    readonly reason: 'invalid' | 'duplicate',
  ) {
    super(`${reason === 'duplicate' ? 'Duplicate' : 'Invalid'} ${field}`);
    this.name = 'InvalidAnimalError';
  }
}

export class AnimalAlreadyExitedError extends Error {
  constructor(animalId: string) {
    super(`Animal already exited: ${animalId}`);
    this.name = 'AnimalAlreadyExitedError';
  }
}

const MAX_TAG_LENGTH = 12;
const RFID_DIGITS = /^\d{15}$/;

/** Chute order: by tag, comparing numbers as numbers ("99" before "100"). */
export const byTag = (a: Animal, b: Animal) => a.tag.localeCompare(b.tag, undefined, { numeric: true });

export const isActive = (animal: Animal) => animal.exit === undefined;

const rfidDigits = (rfid: string) => rfid.replace(/\s/g, '');
const optional = (text: string | undefined) => (text?.trim() ? text.trim() : undefined);

/** `sexMayStayUnknown`: only an animal loaded before sex was recorded may keep it unknown; new animals must have it. */
function normalizeDetails(input: AnimalDetails, sexMayStayUnknown = false): AnimalDetails {
  const tag = input.tag.trim();
  const rfid = optional(input.rfid);
  if (!tag || tag.length > MAX_TAG_LENGTH) throw new InvalidAnimalError('tag', 'invalid');
  if (rfid !== undefined && !RFID_DIGITS.test(rfidDigits(rfid))) throw new InvalidAnimalError('rfid', 'invalid');
  if (input.sex === null && !sexMayStayUnknown) throw new InvalidAnimalError('sex', 'invalid');

  const breed = optional(input.breed);
  const origin = optional(input.origin);
  // Absent optional fields are left out, so stored records stay minimal.
  return { tag, sex: input.sex, ...(rfid && { rfid }), ...(breed && { breed }), ...(origin && { origin }) };
}

/** A tag is unique among active animals (it may be reused after an exit); an RFID is unique for life. */
function assertUnique(details: AnimalDetails, others: readonly Animal[]) {
  if (others.some((other) => isActive(other) && other.tag === details.tag)) throw new InvalidAnimalError('tag', 'duplicate');
  const rfid = details.rfid && rfidDigits(details.rfid);
  if (rfid && others.some((other) => other.rfid && rfidDigits(other.rfid) === rfid)) throw new InvalidAnimalError('rfid', 'duplicate');
}

export function createAnimal(input: { id: string; lotId: string; details: AnimalDetails; existing: readonly Animal[] }): Animal {
  const details = normalizeDetails(input.details);
  assertUnique(details, input.existing);
  return { id: input.id, lotId: input.lotId, ...details };
}

/** `herd` may include the animal itself: it is never compared with itself. */
export function changeAnimalDetails(animal: Animal, input: AnimalDetails, herd: readonly Animal[]): Animal {
  const details = normalizeDetails(input, animal.sex === null);
  assertUnique(
    details,
    herd.filter((other) => other.id !== animal.id),
  );
  const { id, lotId, exit } = animal;
  return { id, lotId, ...details, ...(exit && { exit }) };
}

/** An entry or exit date is a calendar day between `earliest` (if any) and today, both included. */
function isDayWithin(date: Date, today: Date, earliest?: Date): boolean {
  const day = startOfDay(date);
  return day <= startOfDay(today) && (!earliest || day >= startOfDay(earliest));
}

export function assertEntryDate(date: Date, today: Date): void {
  if (Number.isNaN(date.getTime()) || !isDayWithin(date, today)) throw new InvalidAnimalError('entryDate', 'invalid');
}

/** The exit day is between the animal's last weighing (it was still in the lot then) and today, both included. */
export function exitAnimal(animal: Animal, exit: AnimalExit, context: { lastWeighedAt: Date; today: Date }): Animal {
  if (!isActive(animal)) throw new AnimalAlreadyExitedError(animal.id);
  if (!EXIT_REASONS.includes(exit.reason)) throw new InvalidAnimalError('exitReason', 'invalid');
  if (Number.isNaN(exit.date.getTime()) || !isDayWithin(exit.date, context.today, context.lastWeighedAt)) {
    throw new InvalidAnimalError('exitDate', 'invalid');
  }
  return { ...animal, exit };
}

/** Real deletion is only for loading mistakes: an active animal with no weighing besides its entry one. */
export const canDelete = (animal: Animal, weighings: readonly Weighing[]) => isActive(animal) && weighings.length <= 1;
