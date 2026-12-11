import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { findByTag, normalizeTagQuery } from './find-by-tag';
import { TagChoices } from './tag-choices';

const MAX_SHOWN = 6;

interface TagEditorProps {
  /** The animal on the card: its tag is what shows while nobody types. */
  animal: AnimalOverview;
  /** Every animal of the line, pending or weighed today. */
  animals: AnimalOverview[];
  /** The tag button, so the chute can move the focus to it after a jump. */
  tagRef: RefObject<HTMLButtonElement | null>;
  /** Goes to an animal still to weigh. */
  onJump(animal: AnimalOverview): void;
  /** Opens the correction of an animal already weighed today. */
  onCorrect(animal: AnimalOverview): void;
}

/**
 * The tag on the card on top, which turns into a field when tapped: animals rarely enter the chute in tag order.
 * Enter goes to the exact tag (or the only match); otherwise the matches are listed as large buttons.
 * Escape or leaving the field puts the tag back, on the same animal.
 */
export function TagEditor({ animal, animals, tagRef, onJump, onCorrect }: TagEditorProps) {
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState('');
  // Escape gives the focus back to the tag, so a keyboard user does not lose their place.
  const refocus = useRef(false);
  const statusId = useId();

  useEffect(() => {
    if (!editing && refocus.current) {
      refocus.current = false;
      tagRef.current?.focus();
    }
  }, [editing, tagRef]);

  const close = () => {
    setEditing(false);
    setQuery('');
  };

  if (!editing) {
    return (
      <button
        ref={tagRef}
        type="button"
        aria-label={`Cambiar caravana, actual ${animal.tag}`}
        onClick={() => setEditing(true)}
        className="-mx-2 inline-flex max-w-full items-baseline gap-3 rounded-control px-2 text-left hover:bg-surface-container"
      >
        <span className="font-mono text-6xl font-bold leading-none tabular-nums">#{animal.tag}</span>
        <span aria-hidden="true" className="text-2xl text-ink-muted">
          ✎
        </span>
      </button>
    );
  }

  const matches = findByTag(animals, query);
  const shown = matches.slice(0, MAX_SHOWN);
  const wanted = normalizeTagQuery(query);
  // Numeric keyboard on phones when every tag is a number, the usual case; letters stay reachable otherwise.
  const numericTags = animals.every((each) => /^\d+$/.test(each.tag));

  const pick = (picked: AnimalOverview) => {
    close();
    if (picked.weighedToday) onCorrect(picked);
    else onJump(picked);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      refocus.current = true;
      close();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const [first] = matches;
      const exact = first && first.tag.toLowerCase() === wanted;
      if (first && (exact || matches.length === 1)) pick(first);
    }
  };

  // Tapping anywhere outside the field and its matches puts the tag back.
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) close();
  };

  return (
    // The card under it swipes: a finger on the field or its matches is typing or picking, never a swipe.
    <div className="space-y-2" onBlur={handleBlur} onPointerDown={(event) => event.stopPropagation()}>
      <input
        type="text"
        autoFocus
        aria-label="Ir a caravana"
        aria-describedby={statusId}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
        inputMode={numericTags ? 'numeric' : 'text'}
        enterKeyHint="go"
        autoComplete="off"
        placeholder={`#${animal.tag}`}
        className="min-h-16 w-full rounded-control border-2 border-ink bg-surface px-3 font-mono text-5xl font-bold tabular-nums text-ink placeholder:text-ink-muted"
      />
      <p id={statusId} role="status" className="text-sm font-semibold text-ink-muted empty:hidden">
        {wanted && describeMatches(query.trim(), matches.length, shown.length)}
      </p>
      {shown.length > 0 && (
        // Pressing a match must not take the focus out of the field: Safari never focuses a tapped button, so the
        // blur would close the editor, and drop the list, before the tap lands on it. Mousedown is enough for fingers
        // too: touch browsers move the focus on the mousedown they emulate after the tap, not on pointerdown.
        <div onMouseDown={(event) => event.preventDefault()}>
          <TagChoices label="Caravanas encontradas" animals={shown} onPick={pick} />
        </div>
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
