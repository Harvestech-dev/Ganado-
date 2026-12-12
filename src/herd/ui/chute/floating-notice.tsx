import { useEffect } from 'react';

export type Notice = { kind: 'success' | 'error'; text: string };

/** A success fades on its own; an error waits for the operator, so it is never missed. */
export const SUCCESS_SHOWN_MS = 3000;

/**
 * The outcome of a save, floating over the top of the screen so the layout never moves; the phone keyboard
 * covers the bottom. Tapping it closes it. The live region is always there, so screen readers announce each one.
 */
export function FloatingNotice({ notice, onClose }: { notice: Notice | null; onClose(): void }) {
  useEffect(() => {
    if (notice?.kind !== 'success') return;
    const timer = setTimeout(onClose, SUCCESS_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [notice, onClose]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      {notice && (
        <button
          type="button"
          onClick={onClose}
          className={`pointer-events-auto flex min-h-14 max-w-xl items-center gap-3 rounded-control border-2 px-6 py-3 text-left font-headline font-bold shadow-lift ${
            notice.kind === 'success' ? 'border-positive bg-positive-soft text-positive-ink' : 'border-error bg-error-soft text-error'
          }`}
        >
          <span>{notice.text}</span>
          <span aria-hidden="true" className="text-xl leading-none">
            ×
          </span>
        </button>
      )}
    </div>
  );
}
