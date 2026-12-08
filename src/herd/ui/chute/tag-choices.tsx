import type { AnimalOverview } from '../../application/animal-overview';

interface TagChoicesProps {
  /** Names the list for screen readers, e.g. "Caravanas pendientes". */
  label: string;
  animals: AnimalOverview[];
  onPick(animal: AnimalOverview): void;
}

/**
 * Tags to jump to, as large buttons: the search results and the pending list.
 * An animal already weighed today says so in words, not only in a quieter style, so it reads in sunlight.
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
            <span className="font-headline text-xl font-extrabold tabular-nums">#{animal.tag}</span>
            {animal.breed && <span className="text-xs font-semibold"> {animal.breed}</span>}
            {animal.weighedToday && <span className="text-xs font-bold text-positive-ink"> ✓ Pesado hoy</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
