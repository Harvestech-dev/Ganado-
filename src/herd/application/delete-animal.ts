import { canDelete } from '../domain/animal';
import { findAnimalOrThrow } from './lookups';
import type { HerdStore } from './ports';

export class AnimalNotDeletableError extends Error {
  constructor(animalId: string) {
    super(`Animal has history and must be exited instead of deleted: ${animalId}`);
    this.name = 'AnimalNotDeletableError';
  }
}

export interface DeleteAnimalCommand {
  readonly animalId: string;
}

/** Removes a loading mistake: an active animal with no weighing besides its entry one. */
export const deleteAnimal =
  ({ animals, weighings, atomically }: Pick<HerdStore, 'animals' | 'weighings' | 'atomically'>) =>
  ({ animalId }: DeleteAnimalCommand): Promise<void> =>
    // One unit: a weighing taken meanwhile cannot be deleted unseen, and the animal never loses only half its data.
    atomically(async () => {
      const animal = await findAnimalOrThrow(animals, animalId);
      if (!canDelete(animal, await weighings.findByAnimalIds([animalId]))) throw new AnimalNotDeletableError(animalId);
      await animals.remove(animalId);
      await weighings.removeByAnimal(animalId);
    });
