// @vitest-environment jsdom
import { useRef, type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { scrollToReveal, useKeyboardReveal } from './use-keyboard-reveal';

describe('scrollToReveal', () => {
  const visible = { top: 0, height: 400 };

  it('scrolls down just enough to show the bottom of the target above the keyboard, with a margin', () => {
    expect(scrollToReveal({ top: 380, bottom: 560 }, visible, 16)).toBe(176);
  });

  it('does not scroll when the target is already in view', () => {
    expect(scrollToReveal({ top: 100, bottom: 300 }, visible, 16)).toBe(0);
  });

  it('never scrolls the top of the target out of view, when it does not fit', () => {
    expect(scrollToReveal({ top: 300, bottom: 900 }, visible, 16)).toBe(284);
  });

  it('counts where the visible area starts, once the page was already moved by the keyboard', () => {
    expect(scrollToReveal({ top: 380, bottom: 560 }, { top: 100, height: 400 }, 16)).toBe(76);
  });
});

/** A visual viewport that a test can shrink, as the phone keyboard does. */
function fakeViewport(height: number) {
  const viewport = Object.assign(new EventTarget(), { height, offsetTop: 0 });
  vi.stubGlobal('visualViewport', viewport);
  return viewport;
}

function Box() {
  const target = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useKeyboardReveal(target, field);
  return (
    <div ref={target} data-testid="target">
      <input ref={field} aria-label="Peso" />
    </div>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useKeyboardReveal', () => {
  /** Renders the box with the target `top`/`bottom` px from the top of the visible area, the page scrolled `scrollY`. */
  function renderBox(extra?: ReactNode) {
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    vi.stubGlobal('scrollY', 0);
    render(
      <>
        <Box />
        {extra}
      </>,
    );
    const place = (top: number, bottom: number) =>
      vi.spyOn(screen.getByTestId('target'), 'getBoundingClientRect').mockReturnValue({ top, bottom } as DOMRect);
    return { scrollTo, place };
  }

  it('scrolls the target above the keyboard when it opens over the focused field', () => {
    const viewport = fakeViewport(800);
    const { scrollTo, place } = renderBox();
    place(380, 560);

    screen.getByLabelText('Peso').focus();
    viewport.height = 400;
    viewport.dispatchEvent(new Event('resize'));

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 176 }));
  });

  it('aims at the same place on every resize of the keyboard animation, so a scroll under way never adds up', () => {
    const viewport = fakeViewport(400);
    const { scrollTo, place } = renderBox();
    place(380, 560);
    screen.getByLabelText('Peso').focus();
    viewport.dispatchEvent(new Event('resize'));

    // Halfway through the smooth scroll: the page moved 100 px, so the target sits 100 px higher.
    vi.stubGlobal('scrollY', 100);
    place(280, 460);
    viewport.dispatchEvent(new Event('resize'));

    expect(scrollTo.mock.calls.map(([options]) => options.top)).toEqual([176, 176]);
  });

  it('checks once the focus settles, when the keyboard was already open and no resize comes', () => {
    vi.useFakeTimers();
    fakeViewport(400);
    const { scrollTo, place } = renderBox();
    place(380, 560);

    screen.getByLabelText('Peso').focus();
    expect(scrollTo).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 176 }));
    vi.useRealTimers();
  });

  it('leaves the page alone when the keyboard opens for another field', () => {
    const viewport = fakeViewport(800);
    const { scrollTo, place } = renderBox(<input aria-label="Caravana" />);
    place(380, 560);

    screen.getByLabelText('Caravana').focus();
    viewport.height = 400;
    viewport.dispatchEvent(new Event('resize'));

    expect(scrollTo).not.toHaveBeenCalled();
  });
});
