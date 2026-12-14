import { beforeEach, describe, expect, it, vi } from 'vitest';
import { average, countMarks, loadMarks, marksText, putMark } from '../src/tees';

const fix = (lat: number, acc: number) => ({ lat, lon: -46.9, acc });

describe('average', () => {
  it('leaves the weak fixes out', () => expect(average([fix(-22.92, 4), fix(-22.94, 5), fix(-30, 14)])).toEqual({ lat: -22.93, lon: -46.9, acc: 4 }));
  it('refuses a weak signal and silence', () => { expect(average([fix(-22.9, 30)])).toBeUndefined(); expect(average([])).toBeUndefined(); });
});

describe('marks', () => {
  beforeEach(() => { const kept = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }); });
  it('are kept, replaced, undone and written one per line', () => {
    const mark = { ...fix(-22.9232887, 3.6), day: '2026-12-14' };
    putMark(10, 'azul', mark); putMark(2, 'branco', mark); putMark(2, 'azul', mark); putMark(2, 'azul', { ...mark, acc: 5 });
    expect(countMarks(loadMarks())).toBe(3);
    expect(marksText(loadMarks()).split('\n').slice(1)).toEqual(['2 azul -22.923289 -46.900000 5 2026-12-14', '2 branco -22.923289 -46.900000 4 2026-12-14', '10 azul -22.923289 -46.900000 4 2026-12-14']);
    putMark(2, 'azul');
    expect(countMarks(loadMarks())).toBe(2);
  });
});
