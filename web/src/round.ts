import type { People } from '../../shared/cartao.js';
import type { Stats } from '../../shared/score-edit.js';
import course from '@course/card.json';
import club from '@course/club.json';
import {
  adjustedGross,
  courseHandicap,
  courseHandicapExact,
  playingHandicap,
  scoreDifferential,
  stableford,
  strokesOnHole,
  type Gross,
} from './whs';

export type Tee = keyof typeof course.tees;
/** The tees that have a book, in the order of the card; BASE is the one the holes are drawn from. */
const played = Object.entries(club.tees).filter(([name]) => club.books.includes(name));
export const TEES = Object.fromEntries(played.map(([name, { key }]) => [key, name[0].toUpperCase() + name.slice(1)])) as Record<Tee, string>;
export const BASE = played.find(([name]) => name === club.books[0])![1].key as Tee;

/** Self-contained: copies rating, slope and holes, so a new scorecard never changes past rounds. */
export interface Round {
  id: string;
  date: string; // YYYY-MM-DD
  tee: Tee;
  hi: number; // negative = plus handicap
  allowance: number;
  rating: number;
  slope: number;
  par: number;
  holes: { par: number; si: number; yards: number }[];
  scores: Gross[];
  other?: Gross[]; // the player I mark
  more?: Gross[][]; // the third and the fourth
  people?: People;
  stats?: Stats; // my putts and penalties, when I write them down
  updatedAt: string;
}

export const newRound = (date: string, tee: Tee, hi: number): Round => ({
  id: crypto.randomUUID(),
  date,
  tee,
  hi,
  allowance: 0.95,
  rating: course.tees[tee].rating,
  slope: course.tees[tee].slope,
  par: course.par,
  holes: course.holes.map((h) => ({ par: h.par, si: h.si, yards: h.yards[tee] })),
  scores: course.holes.map(() => null),
  updatedAt: '',
});

/** Scores of the others, in the order of OTHERS. */
export const theirScores = (r: Round): Gross[][] => [r.other, r.more?.[0], r.more?.[1]].map((list) => list ?? r.holes.map(() => null));
export const setTheirs = (r: Round, k: number, i: number, value: Gross): void => {
  const lists = theirScores(r);
  lists[k][i] = value;
  [r.other, ...r.more] = lists as [Gross[], ...Gross[][]];
};

export const totals = (r: Round) => {
  const ch = courseHandicap(r.hi, r.slope, r.rating, r.par);
  const ph = playingHandicap(courseHandicapExact(r.hi, r.slope, r.rating, r.par), r.allowance);
  const strokes = r.holes.map((h) => strokesOnHole(ph, h.si));
  const points = r.holes.map((h, i) => stableford(h.par, strokes[i], r.scores[i]));
  const played = r.scores.filter((s) => s !== null).length;

  // A picked-up ball has no gross score, so the round has no gross or net total either.
  let gross: number | null = played ? 0 : null;
  let net = gross;
  r.scores.forEach((s, i) => {
    if (s === 'X') gross = net = null;
    else if (s !== null && gross !== null && net !== null) {
      gross += s;
      net += s - strokes[i];
    }
  });

  const ags = adjustedGross(r.holes.map((h, i) => ({ ...h, gross: r.scores[i] })), ch);
  return {
    ch,
    ph,
    strokes,
    points,
    played,
    gross,
    net,
    stableford: points.reduce((a, b) => a + b, 0),
    ags,
    differential: ags === null ? null : scoreDifferential(ags, r.rating, r.slope),
  };
};

/** Accepts "10,4", "10.4" and plus handicaps as "+1,2" or "-1,2". null if invalid. */
export const parseHi = (text: string): number | null => {
  const m = /^([+-]?)(\d{1,2}(?:[.,]\d)?)$/.exec(text.trim());
  if (!m) return null;
  const value = Number(m[2].replace(',', '.'));
  if (m[1]) return value <= 10 ? 0 - value : null;
  return value <= 54 ? value : null;
};

export const decimal = (x: number | null): string => (x === null ? '' : x.toFixed(1).replace('.', ','));
/** Golf notation: a plus handicap (negative number) is written "+2". */
export const handicapText = (x: number, text: string): string => (x < 0 ? text.replace('-', '+') : text);

/** Semicolons, decimal commas and a BOM: opens directly in Brazilian Excel. */
export const toCsv = (rounds: Round[]): string => {
  const header = ['data', 'tee', 'hi', 'course_rating', 'slope', 'ch', 'ph', 'gross', 'net', 'stableford', 'ags', 'differential'];
  const rows = rounds.map((r) => {
    const t = totals(r);
    return [
      r.date, TEES[r.tee], decimal(r.hi), decimal(r.rating), r.slope, t.ch, t.ph,
      t.gross ?? '', t.net ?? '', t.stableford, t.ags ?? '', decimal(t.differential),
      ...r.scores.map((s) => s ?? ''),
    ];
  });
  return '﻿' + [[...header, ...course.holes.map((h) => `b${h.n}`)], ...rows].map((row) => row.join(';')).join('\r\n') + '\r\n';
};
