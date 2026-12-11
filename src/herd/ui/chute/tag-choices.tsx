import type { AnimalOverview } from '../../application/animal-overview';

interface TagChoicesProps {
  /** Names the list for screen readers, e.g. "Caravanas encontradas". */
  label: string;
  animals: AnimalOverview[];
  onPick(animal: AnimalOverview): void;
}

/**
 * Tags to pick, as large buttons. A pending animal is a jump; one already weighed today is a correction,
 * and says so in words, not only in a quieter style, so it reads in sunlight.
 */
export function TagChoices({ label, animals, onPick }: TagChoicesProps) {
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-2">
      {animals.map((animal) => (
        <li key={animal.id}>
          <button
            type="button"
            onClick={() => onPick(animal)}
            className={`flex min-h-14 w-full flex-col items-start justify-center rounded-control border-2 px-4 py-2 text-left hover:bg-surface-low ${
              animal.weighedToday ? 'border-outline-soft bg-surface text-ink-muted' : 'border-primary bg-primary-soft text-primary-ink'
            }`}
          >
            <span className="font-mono text-xl font-semibold tabular-nums">#{animal.tag}</span>
            {animal.breed && <span className="text-xs font-semibold"> {animal.breed}</span>}
            {animal.weighedToday && <span className="text-xs font-bold text-ink"> ✓ Ya pesado hoy · ✎ Corregir</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
