import type { ColorScheme } from './color-scheme';

interface ColorSchemeSwitchProps {
  readonly scheme: ColorScheme;
  onChange(next: ColorScheme): void;
}

/**
 * Sun/moon switch for the Noche palette. Visually small (36×64px track), but the button
 * around it keeps a 44×72px touch target (WCAG 2.5.5), so it still works with gloves.
 */
export function ColorSchemeSwitch({ scheme, onChange }: ColorSchemeSwitchProps) {
  const night = scheme === 'dark';
  const iconInk = (active: boolean) => (active ? 'text-on-primary' : 'text-ink-muted');

  return (
    <button
      type="button"
      role="switch"
      aria-checked={night}
      aria-label="Modo noche"
      title="Modo noche"
      onClick={() => onChange(night ? 'light' : 'dark')}
      className="inline-flex h-11 shrink-0 items-center rounded-full px-1"
    >
      <span className="relative flex h-9 w-16 items-center justify-between rounded-full border-2 border-outline bg-surface-container p-0.5">
        <span
          aria-hidden="true"
          className={`absolute left-0.5 top-0.5 size-7 rounded-full bg-primary transition-transform duration-200 motion-reduce:transition-none ${night ? 'translate-x-7' : 'translate-x-0'}`}
        />
        <span className={`relative flex size-7 items-center justify-center ${iconInk(!night)}`}>
          <SunIcon />
        </span>
        <span className={`relative flex size-7 items-center justify-center ${iconInk(night)}`}>
          <MoonIcon />
        </span>
      </span>
    </button>
  );
}

function SunIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  );
}
