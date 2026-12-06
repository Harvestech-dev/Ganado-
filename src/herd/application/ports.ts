import type { Animal } from '../domain/animal';
import type { Lot } from '../domain/lot';
import type { Weighing } from '../domain/weighing';

// Output ports: persistence is an infrastructure detail (memory, IndexedDB today; an API later).

export interface LotRepository {
  findById(id: string): Promise<Lot | null>;
  /** Replaces the stored lot with the same id. */
  save(lot: Lot): Promise<void>;
}

export interface AnimalRepository {
  /** Animals of the lot in chute order, exited ones included. */
  findByLot(lotId: string): Promise<Animal[]>;
  /** Every animal of the establishment, to check that tags and RFIDs are unique. */
  findAll(): Promise<Animal[]>;
  findById(id: string): Promise<Animal | null>;
  add(animal: Animal): Promise<void>;
  /** Replaces the stored animal with the same id. */
  save(animal: Animal): Promise<void>;
  /** Only for loading mistakes; animals with history are exited, never removed. */
  remove(id: string): Promise<void>;
}

/** Append-only: weighings are never edited, so offline devices can sync them without conflicts. */
export interface WeighingRepository {
  findByAnimalIds(animalIds: readonly string[]): Promise<Weighing[]>;
  add(weighing: Weighing): Promise<void>;
  /** The only exception to append-only: removes the weighings of an animal deleted as a loading mistake. */
  removeByAnimal(animalId: string): Promise<void>;
}

export interface HerdStore {
  readonly lots: LotRepository;
  readonly animals: AnimalRepository;
  readonly weighings: WeighingRepository;
  /**
   * Runs `work` as one unit: either all its writes are kept or, if it throws, none are (the error is rethrown).
   * Units run one at a time, so a check followed by a write (a unique tag, for instance) is not interleaved.
   * Not reentrant: never call it from inside another unit.
   */
  atomically<T>(work: () => Promise<T>): Promise<T>;
}

export interface HerdSnapshot {
  readonly lots: readonly Lot[];
  readonly animals: readonly Animal[];
  readonly weighings: readonly Weighing[];
}

export type Clock = () => Date;
export type IdGenerator = () => string;
