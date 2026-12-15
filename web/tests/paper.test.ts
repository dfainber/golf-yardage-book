import { describe, expect, it } from 'vitest';
import { cardDate, cell, check, dateDoubt, tidy, unusual } from '../src/paper';

const A = [5, 5, 4, 5, 4, 4, 3, 5, 5]; // a real card: 40 out

describe('card read from a photo', () => {
  it('the sum on the paper catches a wrong digit', () => {
    expect(check('Ida', A, 40).good).toBe(true);
    expect(check('Ida', [5, 5, 9, 5, 4, 4, 3, 5, 5], 40)).toEqual({ good: false, text: 'Ida: soma 45, mas no papel está 40. Confira.' });
    expect(check('Ida', [5, null, 4, 5, 4, 4, 3, 5, 5], 40).text).toContain('falta 1 buraco');
    expect(check('Ida', [undefined, ...A.slice(1)], 40).good).toBe(false);
    expect(check('Ida', A, null)).toMatchObject({ good: true });
  });
  it('cells take a score, X or nothing', () => expect(['5', ' x ', 'lp', '', '0', '20', '19', 'a'].map(cell)).toEqual([5, 'X', 'X', null, undefined, undefined, 19, undefined]));
  it('scores out of 3 to 7 are shown to be checked', () => expect([2, 3, 7, 8, 10, 'X', null].map((n) => unusual(n as never))).toEqual([true, false, false, true, true, false, false]));
  it('dates as people write them', () => {
    expect(cardDate('13/10/19', '2026-12-14')).toBe('2019-10-13');
    expect(cardDate('24/5', '2026-12-14')).toBe('2026-05-24');
    expect(cardDate('24/5', '2026-03-01')).toBe('2025-05-24');
    expect(['31/2/26', 'ontem', null].map((d) => cardDate(d, '2026-12-14'))).toEqual([null, null, null]);
    expect(['20/12/26', '10/12/28', '14/12/26'].map((d) => cardDate(d, '2026-12-14'))).toEqual(['2025-12-20', '2026-12-10', '2026-12-14']); // never in the future
    expect(cardDate('5/6/98', '2026-12-14')).toBe('1998-06-05'); // an old card, not 2098
    expect(['20/12', '30/11', '3/1'].map((d) => cardDate(d, '2027-01-05'))).toEqual(['2026-12-20', '2026-11-30', '2027-01-03']); // in January, December is last year's
    const told = (d: string | null) => dateDoubt(d, cardDate(d, '2026-12-14') ?? '2026-12-14', '2026-12-14');
    expect([told('12/12/26'), told('12/12'), told('13/10/19'), told(null)].map((t) => t.slice(0, 12))).toEqual(['', '', 'Este cartão ', 'Não li a dat']);
  });
  it('nothing strange gets in', () => {
    const holes = [...A, 4, 0, 13, 'y', 'LP', 4, 4, 4, 4];
    expect(tidy({ players: [{ name: ' Ana ', holes, out: 40, in_: -1, total: 1e9, doubt: [3, 40] }] }).players[0]).toEqual({ name: 'Ana', holes: [...A, 4, null, null, null, 'X', 4, 4, 4, 4], out: 40, in_: null, total: null, doubt: [3] });
    expect(tidy({ players: [{ holes: [5, 5] }] }).players[0].holes).toEqual(Array(18).fill(null));
    expect(tidy('no').players).toEqual([]);
    expect(tidy({ number: 123, scorer: ' Bia ', date: '', players: [] })).toEqual({ number: null, scorer: 'Bia', date: null, tee: null, players: [] });
  });
});
