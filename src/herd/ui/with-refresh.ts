/**
 * Wraps a change so it reloads the lot once it is done, so every screen shows the new state.
 * A failed reload does not turn a saved change into a failure (the user would redo it): it is reported apart.
 */
export const withRefresh =
  (refresh: () => Promise<void>, onRefreshFailed: (error: unknown) => void) =>
  <C, R>(action: (command: C) => Promise<R>) =>
  async (command: C): Promise<R> => {
    const result = await action(command);
    try {
      await refresh();
    } catch (error) {
      onRefreshFailed(error);
    }
    return result;
  };
