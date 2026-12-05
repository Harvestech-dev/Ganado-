import { changeAnimalDetails, type Animal, type AnimalDetails } from '../domain/animal';
import { findAnimalOrThrow } from './lookups';
import type { HerdStore } from './ports';

export interface UpdateAnimalCommand {
  readonly animalId: string;
  readonly details: AnimalDetails;
}

export const updateAnimal =
  ({ animals }: Pick<HerdStore, 'animals'>) =>
  async ({ animalId, details }: UpdateAnimalCommand): Promise<Animal> => {
    const animal = await findAnimalOrThrow(animals, animalId);
    const updated = changeAnimalDetails(animal, details, await animals.findAll());
    await animals.save(updated);
    return updated;
  };
