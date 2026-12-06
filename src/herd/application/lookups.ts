import type { Animal } from '../domain/animal';
import type { Lot } from '../domain/lot';
import type { AnimalRepository, LotRepository } from './ports';

export class LotNotFoundError extends Error {
  constructor(lotId: string) {
    super(`Lot not found: ${lotId}`);
    this.name = 'LotNotFoundError';
  }
}

export class AnimalNotFoundError extends Error {
  constructor(animalId: string) {
    super(`Animal not found: ${animalId}`);
    this.name = 'AnimalNotFoundError';
  }
}

export async function findLotOrThrow(lots: LotRepository, lotId: string): Promise<Lot> {
  const lot = await lots.findById(lotId);
  if (!lot) throw new LotNotFoundError(lotId);
  return lot;
}

export async function findAnimalOrThrow(animals: AnimalRepository, animalId: string): Promise<Animal> {
  const animal = await animals.findById(animalId);
  if (!animal) throw new AnimalNotFoundError(animalId);
  return animal;
}
