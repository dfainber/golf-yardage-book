import { describe, expect, it } from 'vitest';
import realRound from './real-round.json'; // out of data/: whatever is there ends up in the public bundle
import { handicapText, newRound, parseHi, setTheirs, theirScores, toCsv, totals, type Round } from '../src/round';
import type { Gross } from '../src/whs';

const played = (scores: Gross[]): Round => ({ ...newRound('2020-09-27', 'white', 10), scores: [...scores] });
const real = realRound.scores;

describe('totals, white tee with the official slope', () => {
  it('full round: net equals gross minus playing handicap', () => {
    expect(totals(played(real))).toMatchObject({ ch: 10, ph: 9, played: 18, gross: 76, net: 67, ags: 76, differential: 4.2 });
  });
  it('empty round has no totals', () => {
    expect(totals(newRound('2020-09-27', 'white', 10))).toMatchObject({ played: 0, gross: null, net: null, stableford: 0, ags: null, differential: null });
  });
  it('partial round: running net counts only strokes received on played holes', () => {
    const t = totals(played([6, 5, ...Array(16).fill(null)])); // SI 9 and 5, both receive with PH 9
    expect(t).toMatchObject({ played: 2, gross: 11, net: 9, differential: null });
  });
  it('picked-up ball: 0 points, net double bogey in the AGS, no gross', () => {
    const scores: Gross[] = [...real];
    scores[2] = 'X'; // par 3, SI 17, no stroke: counts 5 instead of the real 2
    const t = totals(played(scores));
    expect(t.points[2]).toBe(0);
    expect(t).toMatchObject({ gross: null, net: null, ags: 79, differential: 6.7 });
  });
});

it('reads Handicap Index as typed', () => {
  expect(['10,4', '10.4', '0', '54', '+1,2', '-1,2'].map(parseHi)).toEqual([10.4, 10.4, 0, 54, -1.2, -1.2]);
  expect(['', 'abc', '54,1', '10,45', '+11', '1e1'].map(parseHi)).toEqual([null, null, null, null, null, null]);
  expect(handicapText(-1.2, '-1,2')).toBe('+1,2');
});

it('CSV opens in Brazilian Excel: BOM, semicolons, decimal comma', () => {
  const [header, row] = toCsv([played(real)]).split('\r\n');
  expect(header.startsWith('﻿data;tee;hi')).toBe(true);
  expect(row).toMatch(/^2020-09-27;Branco;10,0;71,0;134;10;9;76;67;\d+;76;4,2;6;5;2;/);
  expect(row.split(';')).toHaveLength(header.split(';').length);
});

it('each of the others has a list of their own', () => {
  const r = newRound('2026-01-01', 'white', 10);
  setTheirs(r, 2, 0, 7);
  setTheirs(r, 0, 0, 4);
  expect(theirScores(r).map((list) => list[0])).toEqual([4, null, 7]);
  expect(theirScores(r).every((list) => list.length === 18)).toBe(true);
});
