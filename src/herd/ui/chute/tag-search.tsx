import { useId, useState, type KeyboardEvent } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { findByTag, normalizeTagQuery } from './find-by-tag';

const MAX_SHOWN = 6;

interface TagSearchProps {
  animals: AnimalOverview[];
  onPick(animal: AnimalOverview): void;
}

/**
 * Jumps to any animal by its tag, because animals rarely enter the chute in tag order.
 * Enter goes to the exact tag (or the only match); otherwise the matches are listed as large buttons.
 */
export function TagSearch({ animals, onPick }: TagSearchProps) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const statusId = useId();
  const matches = findByTag(animals, query);
  const shown = matches.slice(0, MAX_SHOWN);
  const wanted = normalizeTagQuery(query);
  // Numeric keyboard on phones when every tag is a number, the usual case; letters stay reachable otherwise.
  const numericTags = animals.every((animal) => /^\d+$/.test(animal.tag));

  const pick = (animal: AnimalOverview) => {
    setQuery('');
    onPick(animal);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setQuery('');
    } else if (event.key === 'Enter') {
      const [first] = matches;
      const exact = first && first.tag.toLowerCase() === wanted;
      if (first && (exact || matches.length === 1)) pick(first);
    }
  };

  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={inputId} className="block font-headline text-xs font-semibold uppercase tracking-wider text-ink-muted">
        Ir a caravana
      </label>
      <input
        id={inputId}
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
        inputMode={numericTags ? 'numeric' : 'text'}
        enterKeyHint="go"
        autoComplete="off"
        placeholder="Ej.: 120"
        aria-describedby={statusId}
        className="min-h-14 w-full rounded-control border-2 border-outline-soft bg-surface px-4 font-headline text-xl font-bold tabular-nums text-ink placeholder:font-semibold placeholder:text-ink-muted"
      />
      <p id={statusId} role="status" className="text-sm font-semibold text-ink-muted empty:hidden">
        {wanted && describeMatches(query.trim(), matches.length, shown.length)}
      </p>
      {shown.length > 0 && (
        <ul aria-label="Caravanas encontradas" className="grid grid-cols-2 gap-2">
          {shown.map((animal) => (
            <li key={animal.id}>
              <button
                type="button"
                onClick={() => pick(animal)}
                className="flex min-h-14 w-full flex-col items-start justify-center rounded-control border-2 border-primary bg-primary-soft px-4 py-2 text-left text-primary-ink hover:bg-surface-low"
              >
                <span className="font-headline text-xl font-extrabold tabular-nums">#{animal.tag}</span>
                {animal.breed && <span className="text-xs font-semibold"> {animal.breed}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** What the search found, said aloud and shown above the list. */
function describeMatches(typed: string, total: number, shown: number): string {
  if (total === 0) return `Ninguna caravana coincide con ${typed}.`;
  if (total === 1) return '1 caravana coincide.';
  if (shown < total) return `Mostrando ${shown} de ${total} caravanas. Seguí escribiendo para acotar.`;
  return `${total} caravanas coinciden.`;
}
