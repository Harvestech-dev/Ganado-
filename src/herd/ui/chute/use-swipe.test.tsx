// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSwipe, type SwipeDirection } from './use-swipe';

const CARD_WIDTH_PX = 800;
let now = 0;

beforeEach(() => {
  now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});

afterEach(() => vi.restoreAllMocks());

function Card({
  canPrevious = true,
  canNext = true,
  onSwipe,
  onTap,
}: {
  canPrevious?: boolean;
  canNext?: boolean;
  onSwipe(direction: SwipeDirection): void;
  onTap(): void;
}) {
  const { offsetPx, handlers } = useSwipe({ canPrevious, canNext, onSwipe });
  return (
    <div data-testid="card" data-offset={offsetPx} {...handlers}>
      <button type="button" onClick={onTap}>
        #101
      </button>
    </div>
  );
}

/** Renders an 800px-wide card and returns it with the spies that record each swipe and each tap on its button. */
function renderCard(props: { canPrevious?: boolean; canNext?: boolean } = {}) {
  const onSwipe = vi.fn();
  const onTap = vi.fn();
  render(<Card {...props} onSwipe={onSwipe} onTap={onTap} />);
  const card = screen.getByTestId('card');
  vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({ width: CARD_WIDTH_PX } as DOMRect);
  return { card, onSwipe, onTap, button: screen.getByRole('button') };
}

const at = (clientX: number, pointerId = 1, pointerType = 'touch') => ({ pointerId, pointerType, clientX, clientY: 300 });

/** Drags `dx` pixels from x = 400 over `ms` milliseconds and lifts the finger. */
function drag(card: HTMLElement, dx: number, ms: number, pointerType = 'touch') {
  fireEvent.pointerDown(card, at(400, 1, pointerType));
  now += ms;
  fireEvent.pointerMove(card, at(400 + dx, 1, pointerType));
  fireEvent.pointerUp(card, at(400 + dx, 1, pointerType));
}

describe('useSwipe', () => {
  it('needs a slow drag across a quarter of the card width to change animal', () => {
    const { card, onSwipe } = renderCard();

    drag(card, -150, 1000);
    expect(onSwipe).not.toHaveBeenCalled();

    drag(card, -210, 1000);
    expect(onSwipe).toHaveBeenCalledExactlyOnceWith('next', -210);

    drag(card, 210, 1000);
    expect(onSwipe).toHaveBeenLastCalledWith('previous', 210);
  });

  it('changes animal on a quick flick of a few fingertips, not on a slow one', () => {
    const { card, onSwipe } = renderCard();

    drag(card, -40, 500);
    expect(onSwipe).not.toHaveBeenCalled();

    drag(card, -40, 50);
    expect(onSwipe).toHaveBeenCalledExactlyOnceWith('next', -40);
  });

  it('ignores the mouse', () => {
    const { card, onSwipe } = renderCard();

    drag(card, -300, 100, 'mouse');

    expect(onSwipe).not.toHaveBeenCalled();
    expect(card).toHaveAttribute('data-offset', '0');
  });

  it('follows the finger, and drops the drag when the browser takes over to scroll', () => {
    const { card, onSwipe } = renderCard();

    fireEvent.pointerDown(card, at(400));
    fireEvent.pointerMove(card, at(250));
    expect(card).toHaveAttribute('data-offset', '-150');

    fireEvent.pointerCancel(card, at(250));
    expect(card).toHaveAttribute('data-offset', '0');
    fireEvent.pointerUp(card, at(100));
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('ignores a second finger while the first one drags', () => {
    const { card, onSwipe } = renderCard();

    fireEvent.pointerDown(card, at(400, 1));
    fireEvent.pointerDown(card, at(400, 2));
    fireEvent.pointerMove(card, at(100, 2));
    fireEvent.pointerUp(card, at(100, 2));

    expect(card).toHaveAttribute('data-offset', '0');
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('gives only a little with no animal on that side, and does not change animal', () => {
    const { card, onSwipe } = renderCard({ canNext: false });

    fireEvent.pointerDown(card, at(400));
    fireEvent.pointerMove(card, at(100));
    expect(card).toHaveAttribute('data-offset', '-90');
    fireEvent.pointerUp(card, at(100));

    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('lets a tap through to the button under the finger, but not the click a drag ends with', () => {
    const { button, onTap } = renderCard();

    // A click a finger makes counts its taps (detail ≥ 1); one from the keyboard or a screen reader counts none.
    drag(button, -150, 1000);
    fireEvent.click(button, { detail: 1 });
    expect(onTap).not.toHaveBeenCalled();

    drag(button, 0, 100);
    fireEvent.click(button, { detail: 1 });
    expect(onTap).toHaveBeenCalledOnce();
  });

  it('never swallows a click from the keyboard or a screen reader, even right after a drag', () => {
    const { button, onTap } = renderCard();

    drag(button, -150, 1000);
    fireEvent.click(button, { detail: 0 });

    expect(onTap).toHaveBeenCalledOnce();
  });

  it('lets the next click through when a drag ended with none', () => {
    const { button, onTap } = renderCard();

    drag(button, -150, 1000);

    fireEvent.pointerDown(button, at(400, 1, 'mouse'));
    fireEvent.click(button);
    expect(onTap).toHaveBeenCalledOnce();
  });
});
