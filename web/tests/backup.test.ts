import { expect, test } from 'vitest';
import { makeBackup, missing, readBackup } from '../src/backup';
import { holeStats } from '../src/memory';
import { newRound, type Round } from '../src/round';

const round = (first: Round['scores'][number], me = '', updatedAt = '2026-01-01T00:00:00.000Z'): Round => {
  const r = { ...newRound('2026-01-01', 'white', 10.4), updatedAt };
  r.scores[0] = first;
  if (me) r.people = { me, meId: '1', marks: '', marker: '', markerId: '', third: '', fourth: 'Davi', email: '' };
  return r;
};
const file = (change: (data: any) => void, r = round(5, 'Ana')) => {
  const data = JSON.parse(makeBackup({ rounds: [r], notes: { 3: 'curto' }, players: [{ name: 'Ana', id: '1' }] }));
  change(data);
  return readBackup(JSON.stringify(data));
};

test('a backup comes back exactly as it went', () => {
  const r = { ...round('X', 'Ana'), other: Array(18).fill(4), more: [Array(18).fill(null), Array(18).fill(6)], stats: { putts: [0, ...Array(17).fill(2)], penalties: Array(18).fill(null) } };
  expect(readBackup(makeBackup({ rounds: [r], notes: { 3: 'curto' }, players: [{ name: 'Ana', id: '1' }] }))).toEqual({ rounds: [r], notes: { 3: 'curto' }, players: [{ name: 'Ana', id: '1' }], refused: 0 });
});

test('anything that is not a backup of this app is refused', () => {
  for (const text of ['', 'oi', '[]', 'null', '{"app":"golf-outro","rounds":[]}', '{"rounds":[]}']) expect(readBackup(text)).toBeNull();
});

test('broken or hostile rounds stay out, the others get in', () => {
  const bad: ((r: any) => void)[] = [(r) => { r.id = '"><img src=x>'; }, (r) => { r.scores[0] = '<b>'; }, (r) => { r.scores.pop(); }, (r) => { r.tee = 'toString'; }, (r) => { r.hi = '10'; }, (r) => { r.holes[4].yards = '<i>'; }, (r) => { r.date = '1/1/2026'; }];
  for (const spoil of bad) expect(file((d) => spoil(d.rounds[0]))).toMatchObject({ rounds: [], refused: 1 });
  expect(file((d) => { d.rounds.push(null); d.notes['19'] = 'x'; d.notes['1'] = 7; d.rounds[0].extra = 1; })).toMatchObject({ rounds: [{ date: '2026-01-01' }], refused: 1, notes: { 3: 'curto' } });
});

test('restoring never replaces something newer on the phone', () => {
  const old = round(5), newer = { ...old, updatedAt: '2026-02-01T00:00:00.000Z' }, other = round(4);
  expect(missing([newer], [old, other])).toEqual([other]);
  expect(missing([old], [newer])).toEqual([newer]);
  expect(missing([old], [old])).toEqual([]);
});

test('hole average: only my finished holes, without the round being played', () => {
  const now = round(9, 'Ana'), rounds = [now, round(5, 'ana'), round(6), round('X', 'Ana'), round(null, 'Ana'), round(3, 'Beto')];
  expect(holeStats(rounds, 0, 'Ana', now.id)).toEqual({ average: 5.5, best: 5, count: 2 });
  expect(holeStats(rounds, 1, 'Ana')).toBeUndefined();
});
