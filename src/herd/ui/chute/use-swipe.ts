import { useRef, useState, type MouseEvent, type PointerEvent } from 'react';

/** Share of the card's width a finger has to drag it to change animal, and the least distance whatever the width. */
const SHARE_OF_WIDTH = 0.25;
const MIN_DISTANCE_PX = 60;
/** A quick flick changes animal too, as long as it covers a few fingertips. */
const FLICK_SPEED_PX_PER_MS = 0.5;
const FLICK_MIN_PX = 30;
/** With no animal on that side, the card gives only a little, to show there is nothing there. */
const EDGE_RESISTANCE = 0.3;
/** A finger that moves less than this is a tap, so the button under it (the tag) still works. */
const TAP_SLOP_PX = 10;

export type SwipeDirection = 'previous' | 'next';

interface SwipeOptions {
  canPrevious: boolean;
  canNext: boolean;
  /** `offsetPx` is where the finger left the card, so its exit can start from there. */
  onSwipe(direction: SwipeDirection, offsetPx: number): void;
}

interface Drag {
  pointerId: number;
  x: number;
  startedAt: number;
  width: number;
}

/**
 * Horizontal swipe for touch and pen; the mouse keeps selecting text. Vertical scrolling stays with the browser
 * (the element needs `touch-action: pan-y`), which cancels the drag when the finger goes up or down.
 */
export function useSwipe({ canPrevious, canNext, onSwipe }: SwipeOptions) {
  const drag = useRef<Drag | null>(null);
  // The browser may still send a click when a drag ends on a button: the drag already did what the finger meant.
  const swallowClick = useRef(false);
  const [offsetPx, setOffsetPx] = useState(0);
  const [dragging, setDragging] = useState(false);

  const allowed = (dx: number) => (dx > 0 ? canPrevious : canNext);

  const end = () => {
    drag.current = null;
    setDragging(false);
    setOffsetPx(0);
  };

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (drag.current) return;
      swallowClick.current = false;
      if (event.pointerType === 'mouse') return;
      drag.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        startedAt: performance.now(),
        width: event.currentTarget.getBoundingClientRect().width,
      };
      setDragging(true);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (drag.current?.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.current.x;
      setOffsetPx(allowed(dx) ? dx : dx * EDGE_RESISTANCE);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const started = drag.current;
      if (started?.pointerId !== event.pointerId) return;
      end();
      const dx = event.clientX - started.x;
      const distance = Math.abs(dx);
      swallowClick.current = distance >= TAP_SLOP_PX;
      const speed = distance / Math.max(performance.now() - started.startedAt, 1);
      const farEnough = distance >= Math.max(MIN_DISTANCE_PX, started.width * SHARE_OF_WIDTH);
      const flicked = distance >= FLICK_MIN_PX && speed >= FLICK_SPEED_PX_PER_MS;
      if ((farEnough || flicked) && allowed(dx)) onSwipe(dx > 0 ? 'previous' : 'next', dx);
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (drag.current?.pointerId === event.pointerId) end();
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      // Only a pointer's click counts taps; one from the keyboard or a screen reader (detail 0) always gets through.
      if (!swallowClick.current || event.detail === 0) return;
      swallowClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  return { offsetPx, dragging, handlers };
}
