import { useEffect, useState } from 'react';

/** Día (light) or Noche (dark), the two palettes of the brand. */
export type ColorScheme = 'light' | 'dark';

type SchemeStorage = Pick<Storage, 'getItem' | 'setItem'>;

const STORAGE_KEY = 'ganado:color-scheme';

/** Read lazily: some browsers throw just for touching localStorage when it is disabled. */
const browserStorage = (): SchemeStorage => window.localStorage;

/** The scheme chosen on this device. Día is the default: it has the most contrast in direct sunlight. */
export function loadColorScheme(storage: () => SchemeStorage = browserStorage): ColorScheme {
  try {
    return storage().getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveColorScheme(scheme: ColorScheme, storage: () => SchemeStorage = browserStorage): void {
  try {
    storage().setItem(STORAGE_KEY, scheme);
  } catch {
    // Without storage the choice still applies until the page closes.
  }
}

/** The palette follows data-theme on <html> (see index.css). */
export function applyColorScheme(scheme: ColorScheme, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = scheme;
}

/** The current scheme and a setter that applies it to the page and remembers it on this device. */
export function useColorScheme(): [ColorScheme, (scheme: ColorScheme) => void] {
  const [scheme, setScheme] = useState(() => loadColorScheme());

  useEffect(() => applyColorScheme(scheme), [scheme]);

  const choose = (next: ColorScheme) => {
    saveColorScheme(next);
    setScheme(next);
  };

  return [scheme, choose];
}
