/** Tee positions measured on the course with the phone's GPS. They stay on that phone and leave it as text; nothing on the site changes by itself. */
import club from '@course/club.json';

export interface Fix { lat: number; lon: number; acc: number } // acc in metres
export interface Mark extends Fix { day: string }
export type Marks = Record<string, Record<string, Mark>>; // hole -> tee name -> mark

export const TEE_LIST = Object.entries(club.tees).map(([name, { key, color }]) => ({ name, key, color }));
export const WORST = 15; // metres; weaker than this is not worth keeping

/** The mean of the better fixes; undefined when the signal is too weak. */
export function average(fixes: Fix[]): Fix | undefined {
  const best = Math.min(...fixes.map((f) => f.acc));
  if (!(best <= WORST)) return undefined;
  const good = fixes.filter((f) => f.acc <= best * 1.5), mean = (pick: (f: Fix) => number) => good.reduce((s, f) => s + pick(f), 0) / good.length;
  return { lat: mean((f) => f.lat), lon: mean((f) => f.lon), acc: best };
}

const KEY = 'tee-marks';
export const loadMarks = (): Marks => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
};
/** Keeps one mark, or takes it away. Throws when the phone cannot save. */
export function putMark(hole: number, tee: string, mark?: Mark): void {
  const all = loadMarks(), { [tee]: _, ...rest } = all[hole] ?? {};
  localStorage.setItem(KEY, JSON.stringify({ ...all, [hole]: mark ? { ...rest, [tee]: mark } : rest }));
}

export const countMarks = (marks: Marks): number => Object.values(marks).reduce((n, tees) => n + Object.keys(tees).length, 0);

/** One line per tee, read back by livrinho/ferramentas/tees.py: hole, tee, latitude, longitude, precision in metres, day. */
export const marksText = (marks: Marks): string =>
  [`Tees ${club.id}`, ...Object.entries(marks).flatMap(([hole, tees]) =>
    TEE_LIST.filter(({ name }) => tees[name]).map(({ name }) => { const m = tees[name]; return `${hole} ${name} ${m.lat.toFixed(6)} ${m.lon.toFixed(6)} ${Math.round(m.acc)} ${m.day}`; }))].join('\n');
