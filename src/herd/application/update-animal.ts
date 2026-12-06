import { changeAnimalDetails, type Animal, type AnimalDetails } from '../domain/animal';
import { findAnimalOrThrow } from './lookups';
import type { HerdStore } from './ports';

export interface UpdateAnimalCommand {
  readonly animalId: string;
  readonly details: AnimalDetails;
}

export const updateAnimal =
  ({ animals, atomically }: Pick<HerdStore, 'animals' | 'atomically'>) =>
  ({ animalId, details }: UpdateAnimalCommand): Promise<Animal> =>
    // One unit, so another change cannot take the tag or RFID between the uniqueness check and the save.
    atomically(async () => {
      const animal = await findAnimalOrThrow(animals, animalId);
      const updated = changeAnimalDetails(animal, details, await animals.findAll());
      await animals.save(updated);
      return updated;
    });
