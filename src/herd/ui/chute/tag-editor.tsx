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
 * Enter, or leaving the field, goes to the exact tag (or the only match): the iPhone number pad has no Enter key.
 * Otherwise the matches stay listed as large buttons, and a tag nothing matches is marked as an error.
 * Escape, or leaving the field empty, puts the tag back, on the same animal.
 */
export function TagEditor({ animal, animals, tagRef, onJump, onCorrect }: TagEditorProps) {
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState('');
  // Left with a tag nothing matches: an error until the text changes.
  const [unmatched, setUnmatched] = useState(false);
  // Escape gives the focus back to the tag, so a keyboard user does not lose their place.
  const refocus = useRef(false);
  const statusId = useId();
  const container = useRef<HTMLDivElement>(null);
  // Whether the last press was on a listed match: Safari never focuses a tapped button, so the blur alone cannot
  // tell a tap on a match, whose click picks it, from a tap on the page.
  const pressedMatch = useRef(false);

  useEffect(() => {
    if (!editing) return;
    pressedMatch.current = false;
    const putBack = () => {
      setEditing(false);
      setQuery('');
      setUnmatched(false);
    };
    // A button outside (Guardar, ±0,5, Anterior) puts the tag back on the press, before its click acts, so the card
    // shows the animal it acts on; also when the field was already left, with the matches or the error showing.
    const onPress = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const inside = !!target && !!container.current?.contains(target);
      pressedMatch.current = inside && !!target && isAction(target);
      if (target && !inside && isAction(target)) putBack();
    };
    // Moving on to another field (the weight box) with nothing settled puts the tag back, so the card shows again
    // the animal the weight is for. This covers a list left open after a tap on the page, too.
    const onFocusElsewhere = (event: globalThis.FocusEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target && !container.current?.contains(target) && isField(target)) putBack();
    };
    document.addEventListener('pointerdown', onPress, true);
    document.addEventListener('focusin', onFocusElsewhere);
    return () => {
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('focusin', onFocusElsewhere);
    };
  }, [editing]);

  useEffect(() => {
    if (!editing && refocus.current) {
      refocus.current = false;
      tagRef.current?.focus();
    }
  }, [editing, tagRef]);

  const close = () => {
    setEditing(false);
    setQuery('');
    setUnmatched(false);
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
      const chosen = chosenOf(matches, wanted);
      if (chosen) pick(chosen);
    }
  };

  // Tapping outside the field and its matches settles what was typed, as Enter does. A button reached outside
  // (by Tab, as a press already put the tag back) puts the tag back instead: its click would act on an animal
  // nobody saw.
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const onMatch = pressedMatch.current;
    pressedMatch.current = false;
    // A tap on a listed match: its click picks it, whatever the text settles on.
    if (onMatch || event.currentTarget.contains(event.relatedTarget)) return;
    const action = event.relatedTarget instanceof Element && isAction(event.relatedTarget);
    const chosen = chosenOf(matches, wanted);
    if (!wanted || action) close();
    else if (chosen) pick(chosen);
    else if (matches.length === 0) setUnmatched(true);
  };

  return (
    // The card under it swipes: a finger on the field or its matches is typing or picking, never a swipe.
    <div ref={container} className="space-y-2" onBlur={handleBlur} onPointerDown={(event) => event.stopPropagation()}>
      <input
        type="text"
        autoFocus
        aria-label="Ir a caravana"
        aria-describedby={statusId}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setUnmatched(false);
        }}
        onKeyDown={handleKeyDown}
        aria-invalid={unmatched}
        inputMode={numericTags ? 'numeric' : 'text'}
        enterKeyHint="go"
        autoComplete="off"
        placeholder={`#${animal.tag}`}
        className={`min-h-16 w-full rounded-control border-2 bg-surface px-3 font-mono text-5xl font-bold tabular-nums text-ink placeholder:text-ink-muted ${unmatched ? 'border-error' : 'border-ink'}`}
      />
      <p id={statusId} role="status" className={`text-sm font-semibold empty:hidden ${unmatched ? 'text-error' : 'text-ink-muted'}`}>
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

/** A field that takes typing. */
function isField(element: Element): boolean {
  return element.matches('input, textarea, select, [contenteditable="true"]');
}

/** A control whose click acts at once. A disabled one does nothing, so it is not. */
function isAction(element: Element): boolean {
  return element.closest('button:not(:disabled), a[href], [role="button"]:not([aria-disabled="true"])') !== null;
}

/** The animal the typed tag settles on: the exact tag, or the only match. None while several match. */
function chosenOf(matches: AnimalOverview[], wanted: string): AnimalOverview | undefined {
  const [first] = matches;
  if (!first) return undefined;
  return first.tag.toLowerCase() === wanted || matches.length === 1 ? first : undefined;
}

/** What the search found, said aloud and shown above the list. */
function describeMatches(typed: string, total: number, shown: number): string {
  if (total === 0) return `Ninguna caravana coincide con ${typed}.`;
  if (total === 1) return '1 caravana coincide.';
  if (shown < total) return `Mostrando ${shown} de ${total} caravanas. Seguí escribiendo para acotar.`;
  return `${total} caravanas coinciden.`;
}
