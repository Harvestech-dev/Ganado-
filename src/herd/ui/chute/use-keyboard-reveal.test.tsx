// @vitest-environment jsdom
import { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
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
  it('scrolls the target above the keyboard when it opens over the focused field', () => {
    const viewport = fakeViewport(800);
    const scrollBy = vi.fn();
    vi.stubGlobal('scrollBy', scrollBy);
    render(<Box />);
    vi.spyOn(screen.getByTestId('target'), 'getBoundingClientRect').mockReturnValue({ top: 380, bottom: 560 } as DOMRect);

    screen.getByLabelText('Peso').focus();
    viewport.height = 400;
    viewport.dispatchEvent(new Event('resize'));

    expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ top: 176 }));
  });

  it('leaves the page alone when the keyboard opens for another field', () => {
    const viewport = fakeViewport(800);
    const scrollBy = vi.fn();
    vi.stubGlobal('scrollBy', scrollBy);
    render(
      <>
        <Box />
        <input aria-label="Caravana" />
      </>,
    );
    vi.spyOn(screen.getByTestId('target'), 'getBoundingClientRect').mockReturnValue({ top: 380, bottom: 560 } as DOMRect);

    fireEvent.focus(screen.getByLabelText('Caravana'));
    screen.getByLabelText('Caravana').focus();
    viewport.height = 400;
    viewport.dispatchEvent(new Event('resize'));

    expect(scrollBy).not.toHaveBeenCalled();
  });
});
