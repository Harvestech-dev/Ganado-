// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FloatingNotice, SUCCESS_SHOWN_MS } from './floating-notice';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('FloatingNotice', () => {
  it('closes a success on its own after a few seconds', () => {
    const onClose = vi.fn();
    render(<FloatingNotice notice={{ kind: 'success', text: 'Caravana #104 registrada: 385 kg' }} onClose={onClose} />);

    act(() => vi.advanceTimersByTime(SUCCESS_SHOWN_MS - 1));
    expect(onClose).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps an error until the operator taps it', () => {
    const onClose = vi.fn();
    render(<FloatingNotice notice={{ kind: 'error', text: 'No se pudo guardar la pesada' }} onClose={onClose} />);

    act(() => vi.advanceTimersByTime(SUCCESS_SHOWN_MS * 10));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /No se pudo guardar la pesada/ }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('floats over the page in a live region that is there before any notice, so each one is announced', () => {
    render(<FloatingNotice notice={null} onClose={vi.fn()} />);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('status')).toHaveClass('fixed');
  });
});
