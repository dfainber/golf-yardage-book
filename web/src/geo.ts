/** Distances on the hole map. Points are millimetres on the drawing; `yd` is how many yards one millimetre is worth. */
import type { Tee } from './round';

export type P = [number, number];
export interface Hazard { kind: 'sand' | 'water'; pts: P[]; island?: P[] } // the 12th green is an island
export interface HoleMap {
  yd: number;
  origin: P; // lat, lon
  affine: [number, number, number, number, number, number]; // x = a·dlat + b·dlon + c, y = d·dlat + e·dlon + f
  tees: Record<Tee, P>;
  line: P[]; // bends of the line of play and the middle of the green, without the tee
  green: P[];
  hazards: Hazard[];
}

export const toMap = (h: HoleMap, lat: number, lon: number): P => {
  const [a, b, c, d, e, f] = h.affine;
  const y = lat - h.origin[0], x = lon - h.origin[1];
  return [a * y + b * x + c, d * y + e * x + f];
};

const gap = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const yards = (h: HoleMap, a: P, b: P): number => gap(a, b) * h.yd;
export const middle = (h: HoleMap): P => h.line[h.line.length - 1];

/** What is left of the line of play from `me`: the bends already passed are dropped. */
export const ahead = (h: HoleMap, me: P): P[] => {
  const mid = middle(h), left = gap(me, mid);
  return [me, ...h.line.slice(0, -1).filter((p) => gap(p, mid) < left - 5 / h.yd && gap(p, me) > 15 / h.yd), mid];
};

/** Where a path enters and leaves a polygon, in path order. */
export const crossings = (path: P[], polygon: P[]): P[] => {
  const found: P[] = [];
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], dx = path[i][0] - ax, dy = path[i][1] - ay;
    const at: number[] = [];
    polygon.forEach(([cx, cy], j) => {
      const [ex, ey] = polygon[(j + 1) % polygon.length];
      const ux = ex - cx, uy = ey - cy, det = dx * uy - dy * ux;
      if (!det) return;
      const t = ((cx - ax) * uy - (cy - ay) * ux) / det, s = ((cx - ax) * dy - (cy - ay) * dx) / det;
      if (t >= 0 && t <= 1 && s >= 0 && s < 1) at.push(t);
    });
    at.sort((a, b) => a - b).forEach((t) => found.push([ax + t * dx, ay + t * dy]));
  }
  return found;
};

/** Front, middle and back of the green along the shot from `me`. */
export const greenYards = (h: HoleMap, me: P): { front: number; mid: number; back: number } => {
  const mid = middle(h), d = gap(me, mid) || 1;
  const far: P = [mid[0] + ((mid[0] - me[0]) / d) * 99, mid[1] + ((mid[1] - me[1]) / d) * 99];
  const hit = crossings([me, far], h.green).map((p) => yards(h, me, p));
  return { front: hit.length > 1 ? hit[0] : 0, mid: yards(h, me, mid), back: hit[hit.length - 1] ?? 0 }; // on the green: front is behind
};

export interface Reach { kind: Hazard['kind']; near: number; far: number; at: P }

/** Hazards between `me` and the green, with the distance to reach and to clear each one. */
export const hazardsAhead = (h: HoleMap, me: P): Reach[] => {
  const mid = middle(h), left = yards(h, me, mid), path = ahead(h, me);
  return h.hazards.flatMap(({ kind, pts, island = [] }): Reach[] => {
    const cross = [...crossings(path, pts), ...crossings(path, island)];
    if (cross.length % 2) return []; // standing in it
    const use = kind === 'water' && cross.length ? cross : pts; // sand: the whole bunker, even when the line only clips it
    const by = [...use].sort((a, b) => gap(me, a) - gap(me, b));
    const near = yards(h, me, by[0]), far = yards(h, me, by[by.length - 1]);
    if ((kind === 'water' ? far : near) < 20 || near > 280 || yards(h, by[by.length - 1], mid) > left - 10) return [];
    return [{ kind, near, far, at: use === cross ? [(by[0][0] + by[by.length - 1][0]) / 2, (by[0][1] + by[by.length - 1][1]) / 2] : by[0] }];
  });
};
