export interface Weighing {
  readonly id: string;
  readonly animalId: string;
  readonly weightKg: number;
  readonly weighedAt: Date;
}

export class InvalidWeightError extends Error {
  constructor(weightKg: number) {
    super(`Invalid weight: ${weightKg} kg. Weight must be a positive number.`);
    this.name = 'InvalidWeightError';
  }
}

export function createWeighing(props: Weighing): Weighing {
  if (!Number.isFinite(props.weightKg) || props.weightKg <= 0) throw new InvalidWeightError(props.weightKg);
  return { ...props };
}
