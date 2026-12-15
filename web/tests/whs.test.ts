import { describe, expect, it } from 'vitest';
import course from '@course/card.json';
import realRound from './real-round.json';
import fpg from './fpg-course-handicap.json';
import {
  type Gross,
  adjustedGross,
  courseHandicap,
  courseHandicapExact,
  netScore,
  playingHandicap,
  scoreDifferential,
  stableford,
  strokesOnHole,
} from '../src/whs';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const ALL_SI = Array.from({ length: 18 }, (_, i) => i + 1);
const siWith = (ph: number, strokes: number) => ALL_SI.filter((si) => strokesOnHole(ph, si) === strokes);

describe('card data', () => {
  it('adds up to the printed totals', () => {
    expect(sum(course.holes.map((h) => h.par))).toBe(course.par);
    expect(course.holes.map((h) => h.si).sort((a, b) => a - b)).toEqual(ALL_SI);
    for (const tee of ['blue', 'white', 'yellow'] as const) {
      const yards = course.holes.map((h) => h.yards[tee]);
      expect(sum(yards.slice(0, 9))).toBe(course.tees[tee].out);
      expect(sum(yards.slice(9))).toBe(course.tees[tee].in);
    }
  });
});

describe('real round 2020-09-27, white tee (hypothetical HI 10.0, slope 113)', () => {
  const round = realRound;
  const cr = course.tees.white.rating;
  const holes = course.holes.map((h, i) => ({ ...h, gross: round.scores[i] }));
  const ch = courseHandicap(10, 113, cr, course.par);
  const ph = playingHandicap(courseHandicapExact(10, 113, cr, course.par));

  it('gross is 76 (41 + 35)', () => {
    expect(cr).toBe(71);
    expect([sum(round.scores.slice(0, 9)), sum(round.scores.slice(9)), sum(round.scores)]).toEqual([41, 35, 76]);
  });
  it('CH 8, PH 8', () => expect([ch, ph]).toEqual([8, 8]));
  it('receives strokes on SI 1 to 8', () => {
    expect(holes.filter((h) => strokesOnHole(ph, h.si) === 1).map((h) => h.n)).toEqual([2, 4, 8, 9, 12, 14, 15, 17]);
  });
  it('Stableford 41', () => {
    const points = holes.map((h) => stableford(h.par, strokesOnHole(ph, h.si), h.gross));
    expect(points).toEqual([1, 2, 3, 2, 2, 1, 2, 3, 2, 2, 3, 3, 2, 4, 3, 2, 3, 1]);
    expect(sum(points)).toBe(41);
  });
  it('net 68', () => expect(netScore(76, ph)).toBe(68));
  it('AGS 76, differential 5.0', () => {
    expect(adjustedGross(holes, ch)).toBe(76);
    expect(scoreDifferential(76, cr, 113)).toBe(5);
  });
});

describe('strokesOnHole', () => {
  it('PH 0: none', () => expect(siWith(0, 0)).toEqual(ALL_SI));
  it('PH 18: one everywhere', () => expect(siWith(18, 1)).toEqual(ALL_SI));
  it('PH 20: two on SI 1 and 2, one elsewhere', () => {
    expect(siWith(20, 2)).toEqual([1, 2]);
    expect(siWith(20, 1)).toHaveLength(16);
  });
  it('PH -2: gives back on SI 17 and 18 only', () => {
    expect(siWith(-2, -1)).toEqual([17, 18]);
    expect(siWith(-2, 0)).toHaveLength(16);
  });
  it('always distributes exactly PH strokes', () => {
    for (let ph = -20; ph <= 54; ph++) expect(sum(ALL_SI.map((si) => strokesOnHole(ph, si)))).toBe(ph);
  });
});

describe('unfinished holes and caps', () => {
  it('no gross scores 0 points', () => expect(stableford(4, 2, null)).toBe(0));
  it('never goes below 0 points', () => expect(stableford(4, 0, 9)).toBe(0));
  it('9 on a par 3 without strokes counts 5 in the AGS', () =>
    expect(adjustedGross([{ par: 3, si: 17, gross: 9 }], 8)).toBe(5));
  it('net double bogey even past par + 5, for who has an index (Rule 3.1b)', () => {
    const par4 = (gross: Gross, ch: number) => adjustedGross([{ par: 4, si: 1, gross }], ch);
    expect([par4('X', 54), par4('X', 66), par4(12, 66), par4('X', 10)]).toEqual([9, 10, 10, 7]);
  });
  it('no AGS while a hole has no score', () =>
    expect(adjustedGross([{ par: 3, si: 17, gross: null }], 8)).toBeNull());
});

describe('rounding', () => {
  it('rounds .5 up, also for negatives', () => {
    expect(courseHandicap(10.5, 113, 73, 73)).toBe(11);
    expect(courseHandicap(-1.5, 113, 73, 73)).toBe(-1);
    expect(scoreDifferential(70.95, 71, 113)).toBe(0);
  });
  it('applies the allowance to the unrounded course handicap (Rule 6.2a)', () => {
    const exact = courseHandicapExact(11.6, 113, 71, 73); // 9.6 -> CH 10
    expect(playingHandicap(exact)).toBe(9); // 9.12; from the rounded 10 it would be 9.5 -> 10
  });
});

describe('official FPG course handicap tables (2020)', () => {
  it.each(['blue', 'white', 'yellow', 'red'] as const)('%s: matches every Handicap Index', (tee) => {
    const { slope, rating } = course.tees[tee];
    const wrong: string[] = [];
    let checked = 0;
    for (const [from, to, expected] of fpg[tee]) {
      for (let tenths = Math.round(from * 10); tenths <= Math.round(to * 10); tenths++, checked++) {
        const got = courseHandicap(tenths / 10, slope, rating, course.par);
        if (got !== expected) wrong.push(`HI ${tenths / 10}: ${got}, table says ${expected}`);
      }
    }
    expect(wrong).toEqual([]);
    expect(checked).toBe(591); // +5.0 to 54.0
  });
});
