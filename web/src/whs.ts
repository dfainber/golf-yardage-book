// World Handicap System rules. Pure functions, no I/O.

// WHS rounds .5 up (toward +infinity, also for negatives), which is what Math.round does.
// The epsilon absorbs binary noise such as 1.005 * 100 = 100.49999999999999.
const round = (x: number): number => Math.round(x + 1e-9) + 0; // + 0 turns -0 into 0

export const courseHandicapExact = (hi: number, slope: number, cr: number, par: number): number =>
  (hi * slope) / 113 + (cr - par);

export const courseHandicap = (hi: number, slope: number, cr: number, par: number): number =>
  round(courseHandicapExact(hi, slope, cr, par));

/** Pass the UNROUNDED course handicap (Rule 6.2a): rounding twice can shift the result by one stroke. */
export const playingHandicap = (chExact: number, allowance = 0.95): number => round(chExact * allowance);

/** Negative on the holes where a plus handicap gives strokes back (SI 18 first). */
export const strokesOnHole = (handicap: number, si: number): number => {
  const base = Math.floor(handicap / 18);
  return base + (si <= handicap - base * 18 ? 1 : 0);
};

/** null: no score yet. 'X': ball picked up. */
export type Gross = number | null | 'X';

export const stableford = (par: number, strokes: number, gross: Gross): number =>
  typeof gross !== 'number' ? 0 : Math.max(0, 2 + par + strokes - gross);

export const netScore = (gross: number, ph: number): number => gross - ph;

export interface HoleScore {
  par: number;
  si: number;
  gross: Gross;
}

/** Net double bogey per hole (cap, and score of a picked-up ball), using the COURSE handicap, however many strokes it gives (Rule 3.1b; par + 5 is only for who has no index yet, and here everybody has one). null while any hole has no score. */
export const adjustedGross = (holes: HoleScore[], ch: number): number | null => {
  let total = 0;
  for (const { par, si, gross } of holes) {
    if (gross === null) return null;
    const netDoubleBogey = par + 2 + strokesOnHole(ch, si);
    total += gross === 'X' ? netDoubleBogey : Math.min(gross, netDoubleBogey);
  }
  return total;
};

export const scoreDifferential = (ags: number, cr: number, slope: number, pcc = 0): number =>
  round((113 / slope) * (ags - cr - pcc) * 10) / 10;
