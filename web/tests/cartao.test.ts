import { beforeEach, expect, test, vi } from 'vitest';
import { numberRow, paperCard, scoreRow, cardText, lastPeople, rememberPeople, rename, shape, suggest } from '../../shared/cartao.js';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
});
const players = () => JSON.parse(store.get('people')!).players;
const nobody = { me: '', meId: '', marks: '', marker: '', markerId: '', third: '', fourth: '', email: '' };

test('boxes and circles stop at two', () => {
  expect(shape(5, 4)).toEqual({ kind: 'over', times: 1, more: false });
  expect(shape(6, 4)).toEqual({ kind: 'over', times: 2, more: false });
  expect(shape(7, 4)).toEqual({ kind: 'over', times: 2, more: true });
  expect(shape(3, 5)).toEqual({ kind: 'under', times: 2, more: false });
  expect(shape('X', 4).times).toBe(0);
});

test('next round starts with the last names, and earlier players are kept once', () => {
  expect(lastPeople()).toEqual(nobody);
  rememberPeople({ ...nobody, me: 'Ana', meId: '1', marks: 'Beto', markerId: '2' });
  rememberPeople({ ...nobody, me: 'ana', marks: 'Caio', markerId: '3' });
  expect(lastPeople().marks).toBe('Caio');
  expect(players()).toEqual([{ name: 'ana', id: '1' }, { name: 'Caio', id: '3' }, { name: 'Beto', id: '2' }]);
});

test('when somebody else marks me, the number is theirs', () => {
  rememberPeople({ ...nobody, me: 'Ana', marks: 'Beto', marker: 'Caio', markerId: '3' });
  expect(players()).toEqual([{ name: 'Ana', id: '' }, { name: 'Beto', id: '' }, { name: 'Caio', id: '3' }]);
});

test('a federation number never stays with another name', () => {
  const known = [{ name: 'Beto', id: '2' }, { name: 'Caio', id: '3' }], now = { ...nobody, marks: 'Beto', markerId: '2' };
  expect(rename(now, 'marks', 'caio', known).markerId).toBe('3');
  expect(rename(now, 'marks', 'Davi', known).markerId).toBe('');
  expect(rename({ ...now, markerId: '77' }, 'marks', 'Betu', known).markerId).toBe('77'); // typed for a new player: keep
  expect(rename(now, 'marks', '', known).markerId).toBe('');
});

test('typing offers the players that match, by any name or by number', () => {
  const known = [{ name: 'João da Silva', id: '123' }, { name: 'Beto Souza', id: '456' }, { name: 'Ana', id: '' }];
  const names = (typed: string, taken: string[] = []) => suggest(known, taken, typed).map((p) => p.name);
  expect(names('joao')).toEqual(['João da Silva']);
  expect(names('da si')).toEqual(['João da Silva']);
  expect(names('s')).toEqual(['João da Silva', 'Beto Souza']);
  expect(names('45')).toEqual(['Beto Souza']);
  expect(names('zzz')).toEqual([]);
  expect(names('', ['ana'])).toEqual(['João da Silva', 'Beto Souza']);
});

test('card as text', () => {
  const card = { club: { id: 'x', name: 'Campo' }, date: '12/12/2026', tee: 'branco', par: Array(18).fill(4), si: Array(18).fill(1), handicap: 'Handicap Index 10,0', mine: [...Array(17).fill(4), 5], theirs: [Array(18).fill(null), Array(18).fill(null), Array(18).fill(5)], people: { ...nobody, me: 'Ana', meId: '1', marks: 'Beto', fourth: 'Davi' } };
  expect(cardText(card)).toContain('Tee: branco\nHandicap Index 10,0\n');
  expect(cardText(card)).toContain('Jogador: Ana (nº 1)\nIda: 4 4 4 4 4 4 4 4 4 = 36\nVolta: 4 4 4 4 4 4 4 4 5 = 37\nTotal: 73');
  expect(cardText(card)).toMatch(/Score de Beto\n[^]*Score de Davi\nIda: 5 5 5 5 5 5 5 5 5 = 45\n[^]*Total: 90$/);
});

test('the card as on paper: two nines, one line per player, with their sums', () => {
  const par = Array(18).fill(4), html = paperCard([numberRow('SI', par, false), scoreRow('<Ana>', [...Array(9).fill(5), 'X', ...Array(8).fill(null)], par)], (i) => `[${i}]`);
  expect(html.match(/<table>/g)).toHaveLength(2);
  expect(html).toContain('[17]');
  expect(html).not.toContain('<Ana');
  expect(html.match(/Ana/g)).toHaveLength(2);
  expect([...html.matchAll(/<td class="sum">(\d*)</g)].map((m) => m[1])).toEqual(['', '45', '', '']);
});
