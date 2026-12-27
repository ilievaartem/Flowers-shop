export type History<T> = { past: readonly T[]; present: T; future: readonly T[] };

const DEPTH = 80;

export const startHistory = <T>(present: T): History<T> => ({ past: [], present, future: [] });

/** Record a new state. Same reference means nothing changed, so nothing is recorded. */
export function commit<T>(h: History<T>, next: T): History<T> {
  if (next === h.present) return h;
  return { past: [...h.past, h.present].slice(-DEPTH), present: next, future: [] };
}

export function undo<T>(h: History<T>): History<T> {
  const previous = h.past.at(-1);
  if (previous === undefined) return h;
  return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] };
}

export function redo<T>(h: History<T>): History<T> {
  const [next, ...rest] = h.future;
  if (next === undefined) return h;
  return { past: [...h.past, h.present], present: next, future: rest };
}
