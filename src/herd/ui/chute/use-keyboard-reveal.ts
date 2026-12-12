import { useEffect, type RefObject } from 'react';

/** Room left between the target and the keyboard. */
const MARGIN_PX = 16;
/** When the keyboard was already open (moving from another field), no resize comes: check once it settles. */
const SETTLE_MS = 300;

interface Span {
  top: number;
  bottom: number;
}

/**
 * How far to scroll down so `target` ends above the keyboard: the visible area starts at `visible.top` and is
 * `visible.height` tall. Never so far that the top of the target leaves the view, when it does not fit.
 */
export function scrollToReveal(target: Span, visible: { top: number; height: number }, margin = MARGIN_PX): number {
  const hidden = target.bottom + margin - (visible.top + visible.height);
  if (hidden <= 0) return 0;
  return Math.max(0, Math.min(hidden, target.top - visible.top - margin));
}

/**
 * Phones do not always scroll a focused field above their keyboard (iOS Safari leaves the chute's weight box
 * under it). While `field` has the focus, keeps `target` (the field with its save button) in view above the
 * keyboard, read off the visual viewport, which shrinks to the space the keyboard leaves.
 */
export function useKeyboardReveal(target: RefObject<HTMLElement | null>, field: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    const input = field.current;
    if (!viewport || !input) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const reveal = () => {
      if (document.activeElement !== input || !target.current) return;
      const by = scrollToReveal(target.current.getBoundingClientRect(), { top: viewport.offsetTop, height: viewport.height });
      if (by > 0) {
        const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        // An absolute place, not a relative step: the keyboard animation sends several resizes while a smooth
        // scroll is still moving, and steps would add up past the target. The place stays the same on each call.
        window.scrollTo({ top: window.scrollY + by, behavior: smooth ? 'smooth' : 'auto' });
      }
    };
    const onFocus = () => {
      clearTimeout(timer);
      timer = setTimeout(reveal, SETTLE_MS);
    };

    viewport.addEventListener('resize', reveal);
    input.addEventListener('focus', onFocus);
    return () => {
      clearTimeout(timer);
      viewport.removeEventListener('resize', reveal);
      input.removeEventListener('focus', onFocus);
    };
  }, [target, field]);
}
