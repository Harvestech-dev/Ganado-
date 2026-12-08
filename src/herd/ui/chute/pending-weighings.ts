type InLine = { weighedToday: boolean };

/** The animals still to weigh today, in line order. */
export const pendingOf = <A extends InLine>(animals: A[]): A[] => animals.filter((animal) => !animal.weighedToday);

/**
 * Where to go after weighing the animal at `current`: the next one not weighed today, wrapping around to the
 * start of the line. The current animal counts as weighed even before the line reloads. Null when none is left.
 */
export function nextPendingIndex(animals: InLine[], current: number): number | null {
  for (let step = 1; step < animals.length; step++) {
    const candidate = (current + step) % animals.length;
    if (!animals[candidate].weighedToday) return candidate;
  }
  return null;
}
