import { expect, test } from 'vitest';
import { cardText, seats, sum } from '../../shared/cartao.js';
import { editCell, readStats, stepStat } from '../../shared/score-edit.js';

const people = (marks = '', third = '', fourth = '') => ({ me: 'Ana', marks, marker: '', markerId: '', third, fourth });
const none = Array(18).fill(null), five = [5, ...Array(17).fill(null)];

test('undo puts the old value back, unless somebody changed it since', () => {
  const card = { n: 4 }, read = (c: typeof card) => c.n, write = (c: typeof card, v: number) => { c.n = v; };
  expect(editCell(card, read, write, (n) => n + 1)).toEqual({ previous: 4, value: 5 });
  expect(editCell(card, read, write, (n) => n)).toBeUndefined();
  card.n = 7;
  expect(editCell(card, read, write, () => 4, 5)).toBeUndefined();
  expect(editCell(card, read, write, () => 4, 7)).toEqual({ previous: 7, value: 4 });
});

test('scores go with the person', () => {
  const same = { from: [0, 1, 2], ask: [] };
  expect(seats(people('Beto'), people('beto '), [five, none, none])).toEqual(same);
  expect(seats(people('Beto'), people('Caio'), [none, none, none])).toEqual(same);
  expect(seats(people('Beto'), people('Caio'), [five, none, none])).toEqual({ from: [0, 1, 2], ask: [0] }); // corrected name or somebody else?
  expect(seats(people(), people('Caio'), [five, none, none]).ask).toEqual([0]); // left behind by a player taken out
  expect(seats(people('Beto'), people(), [five, none, none])).toEqual(same);
  expect(seats(people('Beto', 'Caio'), people('Caio', 'Beto'), [five, none, none])).toEqual({ from: [1, 0, 2], ask: [] });
  expect(seats(people('Beto', 'Caio'), people('Davi', 'Beto'), [five, five, none])).toEqual({ from: [null, 0, 2], ask: [] });
  expect(seats(people('Beto', 'Caio'), people('Beto', 'Beto'), [five, five, none])).toEqual({ from: [0, 1, 2], ask: [1] });
});

test('a picked-up ball leaves no gross total', () => {
  expect([sum([4, null, 5]), sum([4, 'X', 5])]).toEqual([9, null]);
  const lines = cardText({ club: { id: 'x', name: 'Campo' }, date: '', tee: '', par: Array(18).fill(4), si: Array(18).fill(1), mine: ['X', ...Array(17).fill(4)], theirs: [none, none, none], people: people() }).split('\n');
  expect(lines).toContain('Buraco 1 (par 4): X');
  expect(lines).toContain('Ida: -');
  expect(lines).toContain('Volta: 36');
  expect(lines.at(-1)).toBe('Total: -');
});

test('putts: zero is an answer, below it nothing was written', () => {
  expect([stepStat(null, 1), stepStat(1, 1), stepStat(null, -1), stepStat(1, -1), stepStat(0, -1)]).toEqual([1, 2, 0, 0, null]);
  expect(readStats({ putts: [0, 2, -1, 'x'] })).toEqual({ putts: [0, 2, ...Array(16).fill(null)], penalties: none });
  expect(readStats(null)).toBeUndefined();
});
