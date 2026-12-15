import { beforeEach, expect, test, vi } from 'vitest';
import { cardOf, numberRow, paperCard, scoreRow, cardText, lastPeople, look, mark, rememberPeople, rename, shape, suggest } from '../../shared/cartao.js';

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
  const lines = cardText(card).split('\n');
  expect(lines).toContain('Jogador: Ana (nº 1)');
  expect(lines).toContain('Buraco 1 (par 4): Ana 4, Beto -, Davi 5');
  expect(lines).toContain('Buraco 18 (par 4): Ana 5, Beto -, Davi 5');
  expect(lines).toContain('Volta: Ana 37, Beto -, Davi 45');
  expect(lines.at(-1)).toBe('Total: Ana 73, Beto -, Davi 90');
  expect(cardText({ ...card, people: { ...nobody, me: 'Ana' } })).toContain('\nBuraco 18 (par 4): 5\nVolta: 37\n');
});

test('the card as on paper: two nines, one line per player, with their sums', () => {
  const par = Array(18).fill(4), html = paperCard([numberRow('SI', par, false), scoreRow('<Ana>', [...Array(9).fill(5), 'X', ...Array(8).fill(null)], par)], (i) => `[${i}]`);
  expect(html.match(/<table>/g)).toHaveLength(2);
  expect(html).toContain('[17]');
  expect(html).not.toContain('<Ana');
  expect(html.match(/Ana/g)).toHaveLength(2);
  expect([...html.matchAll(/<td class="sum">(?:<span class="mark l">)?(\d*)</g)].map((m) => m[1])).toEqual(['', '45', '', '']);
});

test('the card of one player only', () => {
  const nine = (n: number) => Array(18).fill(n);
  const card = { club: { id: 'x', name: 'Campo' }, date: '', tee: '', par: nine(4), si: nine(1), handicap: 'HI 10', mine: nine(4), theirs: [nine(5), nine(6), nine(7)], people: { ...nobody, me: 'Ana', meId: '1', marks: 'Beto', markerId: '2', third: 'Caio' } };
  expect(cardOf(card, 'all')).toBe(card);
  expect(cardOf(card, 'fourth')).toBe(card);
  expect(cardText(cardOf(card, 'me'))).toMatch(/HI 10\n[^]*Jogador: Ana \(nº 1\)\nMarcador: Beto \(nº 2\)\n[^]*Total: 72$/);
  const beto = cardText(cardOf(card, 'marks'));
  expect(beto).toMatch(/Jogador: Beto \(nº 2\)\nMarcador: Ana \(nº 1\)\n[^]*Buraco 1 \(par 4\): 5\n[^]*Total: 90$/);
  expect(beto).not.toContain('HI 10');
  expect(cardText(cardOf(card, 'third'))).toMatch(/Jogador: Caio\nMarcador: –\n[^]*Total: 108$/);
});

test('every score can be written in pencil, and always comes out the same', () => {
  for (const s of [...Array(19).keys()].map((n) => n + 1).concat(40, 126)) for (const par of [3, 4, 5, s]) expect(mark(s, par, 7)).toMatch(new RegExp(`^<span class="mark l">${s}<svg.*</svg></span>$`));
  expect(mark('X', 4, 7)).toContain('>X<svg');
  expect(mark(null, 4)).toBe('');
  expect(mark(6, 4, 7)).toBe(mark(6, 4, 7));
  expect(mark(6, 4, 7)).not.toBe(mark(6, 4, 8));
  expect(mark(6, 4, 7)).not.toContain('NaN');
});

test('the printed look is still there, one switch away', () => {
  look.pencil = false;
  try {
    expect(mark(7, 4)).toBe('<span class="mark d over x2 more"><i>7</i></span>');
    expect(mark(3, 4)).toBe('<span class="mark d under x1">3</span>');
    expect(paperCard([scoreRow('Ana', Array(18).fill(5), Array(18).fill(4))], String)).toContain('<td class="sum">45</td>');
  } finally { look.pencil = true; }
});
