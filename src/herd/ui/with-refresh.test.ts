import { describe, expect, it, vi } from 'vitest';
import { tryRefresh, withRefresh } from './with-refresh';

describe('withRefresh', () => {
  it('reports a saved change as saved when only the reload fails, and says the screen is out of date', async () => {
    const reloadError = new Error('reload failed');
    const onRefreshFailed = vi.fn();
    const deleteAnimal = vi.fn(async () => undefined);
    const registerWeighing = vi.fn(async () => ({ tag: '140', weightKg: 312 }));
    const wrap = withRefresh(() => Promise.reject(reloadError), onRefreshFailed);

    await expect(wrap(deleteAnimal)({ animalId: 'a1' })).resolves.toBeUndefined();
    await expect(wrap(registerWeighing)({ animalId: 'a1', weightKg: 312 })).resolves.toEqual({ tag: '140', weightKg: 312 });
    expect(onRefreshFailed).toHaveBeenCalledTimes(2);
    expect(onRefreshFailed).toHaveBeenCalledWith(reloadError);
  });

  it('reloads after a change and returns its result', async () => {
    const calls: string[] = [];
    const onRefreshFailed = vi.fn();
    const wrap = withRefresh(async () => void calls.push('refresh'), onRefreshFailed);

    const result = await wrap(async (command: { animalId: string }) => {
      calls.push(`change ${command.animalId}`);
      return 'saved';
    })({ animalId: 'a1' });

    expect(result).toBe('saved');
    expect(calls).toEqual(['change a1', 'refresh']);
    expect(onRefreshFailed).not.toHaveBeenCalled();
  });

  it('passes a refused change through untouched and does not reload', async () => {
    const refusal = new Error('not deletable');
    const refresh = vi.fn(async () => undefined);
    const onRefreshFailed = vi.fn();

    await expect(withRefresh(refresh, onRefreshFailed)(() => Promise.reject(refusal))({})).rejects.toBe(refusal);
    expect(refresh).not.toHaveBeenCalled();
    expect(onRefreshFailed).not.toHaveBeenCalled();
  });
});

describe('tryRefresh', () => {
  it('reports a failed load instead of leaving it unhandled, so the screen can offer to retry', async () => {
    const loadError = new Error('lot read failed');
    const onRefreshFailed = vi.fn();

    await expect(tryRefresh(() => Promise.reject(loadError), onRefreshFailed)).resolves.toBeUndefined();
    expect(onRefreshFailed).toHaveBeenCalledWith(loadError);
  });

  it('reports nothing when the load succeeds', async () => {
    const onRefreshFailed = vi.fn();

    await tryRefresh(async () => undefined, onRefreshFailed);
    expect(onRefreshFailed).not.toHaveBeenCalled();
  });
});
