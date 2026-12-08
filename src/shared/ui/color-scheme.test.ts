import { describe, expect, it } from 'vitest';
import { loadColorScheme, saveColorScheme } from './color-scheme';

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

const unavailable = () => {
  throw new Error('storage disabled');
};

describe('color scheme preference', () => {
  it('starts in Día when nothing was chosen', () => {
    const storage = memoryStorage();

    expect(loadColorScheme(() => storage)).toBe('light');
  });

  it('remembers the chosen scheme', () => {
    const storage = memoryStorage();

    saveColorScheme('dark', () => storage);

    expect(loadColorScheme(() => storage)).toBe('dark');
  });

  it('falls back to Día when the stored value is not a scheme', () => {
    const storage = memoryStorage({ 'ganado:color-scheme': 'sepia' });

    expect(loadColorScheme(() => storage)).toBe('light');
  });

  it('keeps working when the browser blocks storage', () => {
    expect(loadColorScheme(unavailable)).toBe('light');
    expect(() => saveColorScheme('dark', unavailable)).not.toThrow();
  });
});
