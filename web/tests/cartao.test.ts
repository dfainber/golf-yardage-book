import { beforeEach, expect, test, vi } from 'vitest';
import { cardText, lastPeople, rememberPeople, rename, shape, suggest } from '../../shared/cartao.js';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
});
const players = () => JSON.parse(store.get('people')!).players;
const nobody = { me: '', meId: '', marks: '', marker: '', markerId: '', email: '' };

test('boxes and circles stop at two', () => {
  expect(shape(5, 4)).toEqual({ kind: 'over', times: 1 });
  expect(shape(9, 4)).toEqual({ kind: 'over', times: 2 });
  expect(shape(3, 5)).toEqual({ kind: 'under', times: 2 });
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
  const card = { club: { id: 'x', name: 'Campo' }, date: '12/12/2026', tee: 'branco', par: Array(18).fill(4), mine: [...Array(17).fill(4), 5], theirs: Array(18).fill(null), people: { ...nobody, me: 'Ana', meId: '1', marks: 'Beto' } };
  expect(cardText(card)).toContain('Jogador: Ana (nº 1)\nIda: 4 4 4 4 4 4 4 4 4 = 36\nVolta: 4 4 4 4 4 4 4 4 5 = 37\nTotal: 73');
});
