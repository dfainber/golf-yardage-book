import type { Round } from './round';

const KEY = 'notes'; // hole number -> my own note, only on this phone
const MAX = 200;
export type Notes = Record<string, string>;

export const allNotes = (): Notes => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
};
export const saveNotes = (notes: Notes): void => localStorage.setItem(KEY, JSON.stringify(notes));
export const saveNote = (hole: number, text: string): void => {
  const { [hole]: _, ...rest } = allNotes(), note = text.trim().slice(0, MAX);
  saveNotes(note ? { ...rest, [hole]: note } : rest);
};

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** How `me` has played a hole before. A picked-up ball has no score; a round without a name counts as mine. */
export const holeStats = (rounds: Round[], i: number, me: string, current?: string): { average: number; best: number; count: number } | undefined => {
  const scores = rounds
    .filter((r) => r.id !== current && (!me || !r.people?.me || same(r.people.me, me)))
    .map((r) => r.scores[i])
    .filter((s) => typeof s === 'number');
  if (!scores.length) return undefined;
  return { average: scores.reduce((a, b) => a + b, 0) / scores.length, best: Math.min(...scores), count: scores.length };
};
