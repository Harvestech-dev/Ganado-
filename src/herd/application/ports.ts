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
  /** Animals of the lot in chute order. */
  findByLot(lotId: string): Promise<Animal[]>;
  findById(id: string): Promise<Animal | null>;
}

/** Append-only: weighings are never edited, so offline devices can sync them without conflicts. */
export interface WeighingRepository {
  findByAnimalIds(animalIds: readonly string[]): Promise<Weighing[]>;
  add(weighing: Weighing): Promise<void>;
}

export interface HerdStore {
  readonly lots: LotRepository;
  readonly animals: AnimalRepository;
  readonly weighings: WeighingRepository;
}

export interface HerdSnapshot {
  readonly lots: readonly Lot[];
  readonly animals: readonly Animal[];
  readonly weighings: readonly Weighing[];
}

export type Clock = () => Date;
export type IdGenerator = () => string;
