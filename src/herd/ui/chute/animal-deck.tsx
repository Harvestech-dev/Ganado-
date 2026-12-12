import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import type { AnimalOverview } from '../../application/animal-overview';
import { AnimalCard } from './animal-card';

/** How many animals waiting next in line peek behind the card on top. */
export const WAITING_SHOWN = 2;

/** Each waiting card sits this much lower and smaller than the one in front of it. */
const STEP_DOWN_PX = 10;
const STEP_SCALE = 0.05;
/** Dragging the top card this far towards the next animal brings the waiting cards one step forward. */
const STEP_FORWARD_PX = 120;
/** The top card tilts with the drag, up to a limit, as a card held by one corner. */
const TILT_DEG_PER_PX = 0.05;
const MAX_TILT_DEG = 12;

/** How the animal on top got there: a swipe to the next one (it rises from the deck) or back (it returns on top). */
export type DeckArrival = 'next' | 'previous';

/** The card that was on top before a swipe to the next animal, flying off from where the finger left it. */
export interface LeavingCard {
  animal: AnimalOverview;
  offsetPx: number;
}

interface AnimalDeckProps {
  animal: AnimalOverview;
  /** The tag on the card on top: the tag editor, so the operator can jump to another animal from it. */
  tag: ReactNode;
  /** The next animal in line, shown on the first card waiting behind. */
  next: AnimalOverview | undefined;
  /** How many animals wait behind; past the next one, only their count shows, as blank cards. */
  waiting: number;
  offsetPx: number;
  dragging: boolean;
  swipeHandlers: HTMLAttributes<HTMLDivElement>;
  arrival: DeckArrival | null;
  leaving: LeavingCard | null;
  onLeft(): void;
}

const tilt = (offsetPx: number) => Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, offsetPx * TILT_DEG_PER_PX));

/**
 * Presentational: the animal on top of a deck, the next ones in line peeking behind it.
 * Only the card on top is read and focused; the waiting cards and the one flying off are decoration.
 */
export function AnimalDeck({ animal, tag, next, waiting, offsetPx, dragging, swipeHandlers, arrival, leaving, onLeft }: AnimalDeckProps) {
  // Share of a step the waiting cards have come forward, while dragging towards the next animal.
  const forward = Math.min(Math.max(-offsetPx, 0) / STEP_FORWARD_PX, 1);
  const settle = dragging ? '' : 'motion-safe:transition-transform';

  return (
    <div className="relative" style={{ paddingBottom: Math.min(waiting, WAITING_SHOWN) * STEP_DOWN_PX }}>
      {Array.from({ length: Math.min(waiting, WAITING_SHOWN) }, (_, i) => {
        const depth = i + 1 - forward;
        // The first card waiting is the next animal, so a drag reveals it; the ones further back are left blank.
        const showsNext = i === 0 && next;
        return (
          <div
            key={i}
            data-testid="deck-waiting"
            inert
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 origin-bottom overflow-hidden rounded-control ${
              showsNext ? '' : 'border border-outline-soft bg-surface-container'
            } ${settle}`}
            style={{
              bottom: Math.min(waiting, WAITING_SHOWN) * STEP_DOWN_PX,
              zIndex: WAITING_SHOWN - i,
              transform: `translateY(${depth * STEP_DOWN_PX}px) scale(${1 - depth * STEP_SCALE})`,
            }}
          >
            {showsNext && <AnimalCard animal={next} className="h-full" />}
          </div>
        );
      })}

      {/*
        Keyed by animal: each animal gets a fresh card, upright where it belongs. Reusing the dragged one would
        make the animal a swipe brought glide back from where the finger left it, instead of rising from the deck.
      */}
      <div
        key={animal.id}
        {...swipeHandlers}
        className={`relative z-10 origin-bottom touch-pan-y ${dragging ? 'select-none' : settle}`}
        style={{ transform: offsetPx ? `translateX(${offsetPx}px) rotate(${tilt(offsetPx)}deg)` : undefined }}
      >
        <div
          className={
            arrival === 'next' ? 'motion-safe:animate-deck-rise' : arrival === 'previous' ? 'motion-safe:animate-deck-return' : undefined
          }
        >
          <AnimalCard animal={animal} tag={tag} className="shadow-lift" />
        </div>
      </div>

      {leaving && (
        <div
          key={leaving.animal.id}
          data-testid="deck-leaving"
          inert
          aria-hidden="true"
          // Only its own flight ends it; animations inside the card bubble up here too.
          onAnimationEnd={(event) => event.target === event.currentTarget && onLeft()}
          className="pointer-events-none absolute inset-x-0 top-0 z-20 origin-bottom motion-safe:animate-deck-leave motion-reduce:hidden"
          style={{ '--deck-from-x': `${leaving.offsetPx}px`, '--deck-from-tilt': `${tilt(leaving.offsetPx)}deg` } as CSSProperties}
        >
          <AnimalCard animal={leaving.animal} />
        </div>
      )}
    </div>
  );
}
