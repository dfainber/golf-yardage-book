import club from '@course/club.json';
import type { People, Player } from '../../shared/cartao.js';
import { readStats } from '../../shared/score-edit.js';
import type { Notes } from './memory';
import { TEES, type Round } from './round';
import type { Gross } from './whs';

const APP = `golf-${club.id}`;
export interface Backup { rounds: Round[]; notes: Notes; players: Player[] }

export const makeBackup = (data: Backup): string => JSON.stringify({ app: APP, version: 1, savedAt: new Date().toISOString(), ...data });

type Json = Record<string, unknown>;
const object = (x: unknown): x is Json => typeof x === 'object' && x !== null && !Array.isArray(x);
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const text = (x: unknown, max = 80): string => (typeof x === 'string' ? x.slice(0, max) : '');
const between = (x: unknown, min: number, max: number): x is number => typeof x === 'number' && x >= min && x <= max;
const gross = (x: unknown): x is Gross => x === null || x === 'X' || (Number.isInteger(x) && between(x, 1, 99));
const eighteen = (x: unknown): x is Gross[] => Array.isArray(x) && x.length === 18 && x.every(gross);

function round(x: unknown): Round | undefined {
  if (!object(x) || typeof x.id !== 'string' || !/^[\w-]{1,64}$/.test(x.id) || typeof x.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return;
  if (typeof x.tee !== 'string' || !Object.hasOwn(TEES, x.tee) || !between(x.hi, -10, 54) || !between(x.allowance, 0, 1) || !between(x.rating, 50, 90) || !between(x.slope, 55, 155) || !between(x.par, 54, 80)) return;
  const holes = list(x.holes).flatMap((h) => (object(h) && between(h.par, 3, 6) && between(h.si, 1, 18) && between(h.yards, 1, 999) ? [{ par: h.par, si: h.si, yards: h.yards }] : []));
  if (holes.length !== 18 || !eighteen(x.scores)) return;
  const p = x.people, people: People | undefined = object(p) ? { me: text(p.me), meId: text(p.meId), marks: text(p.marks), marker: text(p.marker), markerId: text(p.markerId), third: text(p.third), fourth: text(p.fourth), email: text(p.email) } : undefined;
  const stats = readStats(x.stats);
  return { id: x.id, date: x.date, tee: x.tee as Round['tee'], hi: x.hi, allowance: x.allowance, rating: x.rating, slope: x.slope, par: x.par, holes, scores: x.scores, ...(eighteen(x.other) && { other: x.other }), ...(Array.isArray(x.more) && x.more.length === 2 && x.more.every(eighteen) && { more: x.more }), ...(people && { people }), ...(stats && { stats }), updatedAt: text(x.updatedAt) };
}

/** The file may come from anywhere: only known fields with sane values get in. null when it is not a backup of this app. */
export function readBackup(file: string): (Backup & { refused: number }) | null {
  let data: unknown;
  try { data = JSON.parse(file); } catch { return null; }
  if (!object(data) || data.app !== APP || !Array.isArray(data.rounds)) return null;
  const rounds = data.rounds.map(round).filter((r) => r !== undefined);
  const notes = Object.fromEntries(Object.entries(object(data.notes) ? data.notes : {}).flatMap(([hole, note]) => (/^([1-9]|1[0-8])$/.test(hole) && text(note) ? [[hole, text(note, 200)]] : [])));
  const players = list(data.players).flatMap((p) => (object(p) && text(p.name) ? [{ name: text(p.name), id: text(p.id) }] : []));
  return { rounds, notes, players, refused: data.rounds.length - rounds.length };
}

/** What to write: rounds this phone does not have, or has in an older state. Nothing newer is ever replaced. */
export const missing = (here: Round[], file: Round[]): Round[] => {
  const known = new Map(here.map((r) => [r.id, r.updatedAt]));
  return file.filter((r) => !known.has(r.id) || r.updatedAt > known.get(r.id)!);
};
