import { describe, expect, it } from 'vitest';
import maps from '@course/map.json';
import course from '@course/card.json';
import { ahead, crossings, greenYards, hazardsAhead, middle, toMap, yards, type HoleMap, type P } from '../src/geo';

const holes = maps.holes as unknown as HoleMap[];
const hole = (n: number) => holes[n - 1];

/** Great-circle distance in yards, independent of the drawing. */
const haversine = ([la1, lo1]: P, [la2, lo2]: P) => {
  const r = Math.PI / 180;
  const a = Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
  return (2 * 6371008.8 * Math.asin(Math.sqrt(a))) / 0.9144;
};

describe('GPS to map', () => {
  it('distances on the drawing match the globe on every hole', () => {
    holes.forEach((h) => {
      const a: P = [h.origin[0] + 0.0012, h.origin[1] - 0.0015], b: P = [h.origin[0] - 0.0007, h.origin[1] + 0.0011];
      expect(Math.abs(yards(h, toMap(h, ...a), toMap(h, ...b)) - haversine(a, b))).toBeLessThan(2);
    });
  });
  it('the origin is the white tee', () => {
    holes.forEach((h) => expect(yards(h, toMap(h, ...h.origin), h.tees.white)).toBeLessThan(1));
  });
});

describe('distances', () => {
  it('par 3 from the white tee agrees with the card', () => {
    [3, 7, 13, 16].forEach((n) => expect(Math.abs(greenYards(hole(n), hole(n).tees.white).mid - course.holes[n - 1].yards.white)).toBeLessThan(10));
  });
  it('front < middle < back from every tee', () => {
    holes.forEach((h) => Object.values(h.tees).forEach((t) => {
      const g = greenYards(h, t);
      expect(g.front).toBeGreaterThan(0);
      expect(g.front).toBeLessThan(g.mid);
      expect(g.mid).toBeLessThan(g.back);
    }));
  });
  it('on the green there is no front', () => {
    expect(greenYards(hole(1), middle(hole(1))).front).toBe(0);
  });
  it('same carries as the printed book, white tee', () => {
    const water = (n: number) => hazardsAhead(hole(n), hole(n).tees.white).filter((z) => z.kind === 'water').map((z) => [z.near, z.far]);
    [[7, 114, 168], [13, 43, 151], [6, 135, 159]].forEach(([n, near, far]) => {
      const [z] = water(n);
      expect(Math.abs(z[0] - near)).toBeLessThan(3);
      expect(Math.abs(z[1] - far)).toBeLessThan(3);
    });
  });
  it('water that starts right in front of the tee is shown, as in the book', () => {
    const [z] = hazardsAhead(hole(13), hole(13).tees.yellow).filter((x) => x.kind === 'water');
    expect(Math.abs(z.near - 18)).toBeLessThan(3);
    expect(Math.abs(z.far - 125)).toBeLessThan(3);
  });
  it('the island green: the water in front of it is measured up to the island', () => {
    const h = hole(12), mid = middle(h), me = h.line[0];
    const [z] = hazardsAhead(h, me).filter((x) => x.kind === 'water');
    expect(Math.abs(yards(h, me, mid) - z.far - 22)).toBeLessThan(3);
    expect(Math.abs(yards(h, me, mid) - z.near - 63)).toBeLessThan(3);
  });
  it('hazards and bends left behind disappear', () => {
    const h = hole(6), [bend] = h.line, mid = middle(h);
    const past: P = [(bend[0] + mid[0]) / 2, (bend[1] + mid[1]) / 2];
    expect(ahead(h, h.tees.white)).toHaveLength(3);
    expect(ahead(h, past)).toEqual([past, mid]);
    expect(hazardsAhead(h, past).some((z) => z.kind === 'water')).toBe(false);
  });
  it('a path through a square crosses it twice', () => {
    expect(crossings([[-1, 1], [9, 1]], [[0, 0], [2, 0], [2, 2], [0, 2]])).toEqual([[0, 1], [2, 1]]);
  });
});
