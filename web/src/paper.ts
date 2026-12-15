/** A paper card read from a photo: what the server found, checked against the totals written on the card. */
import type { Gross } from './whs';

export interface ReadPlayer { name: string | null; holes: Gross[]; out: number | null; in_: number | null; total: number | null; doubt: number[] }
export interface ReadCard { number: string | null; scorer: string | null; date: string | null; tee: string | null; players: ReadPlayer[] }

/** The server may have no reader, and without signal there is none. */
export const canRead = async (): Promise<boolean> => (await fetch('/cartao').catch(() => undefined))?.status === 204;

const whole = (x: unknown, max: number): number | null => (Number.isInteger(x) && (x as number) >= 1 && (x as number) <= max ? (x as number) : null);
/** Only sane values get in, and nobody writes more than 12 on a hole; a list that has not 18 holes cannot be placed, so it comes empty. */
export function tidy(data: unknown): ReadCard {
  const card = (data ?? {}) as Partial<ReadCard>, text = (x: unknown) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, 40) : null);
  const players = (Array.isArray(card.players) ? card.players : []).slice(0, 4).map((p): ReadPlayer => {
    const holes = Array.isArray(p?.holes) && p.holes.length === 18 ? p.holes.map((n) => (typeof n === 'string' ? cell(n) ?? null : whole(n, 12))) : Array<null>(18).fill(null);
    return { name: text(p?.name), holes, out: whole(p?.out, 171), in_: whole(p?.in_, 171), total: whole(p?.total, 342), doubt: (Array.isArray(p?.doubt) ? p.doubt : []).filter((n) => whole(n, 18)) };
  });
  return { number: text(card.number), scorer: text(card.scorer), date: text(card.date), tee: text(card.tee), players };
}

/** "13/10/19" or "24/5" as YYYY-MM-DD, never in the future: without a year, or with one still to come (misread), it is the last time that day passed. null when it is not a day. */
export function cardDate(text: string | null, today: string): string | null {
  const m = /^(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{4}|\d{2}))?$/.exec(text?.trim() ?? '');
  if (!m) return null;
  const day = (year: number) => `${year}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, now = Number(today.slice(0, 4));
  const yy = Number(m[3]), written = m[3] ? day(m[3].length > 2 ? yy : 2000 + yy > now + 20 ? 1900 + yy : 2000 + yy) : ''; // 98 is 1998; 27 or 28 is a slip, and gives this year's day
  const found = written && written <= today ? written : day(now) <= today ? day(now) : day(now - 1);
  const at = new Date(`${found}T12:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === found && found <= today ? found : null;
}

/** What to say under the date; nothing when it was read and is recent. */
export function dateDoubt(read: string | null, used: string, today: string): string {
  if (!cardDate(read, today)) return 'Não li a data no cartão; pus a de hoje. Confira.';
  return Date.parse(today) - Date.parse(used) > 30 * 864e5 ? 'Este cartão tem mais de um mês. Confira a data.' : '';
}

/** One cell as typed: empty, 1 to 19, X or LP (both: picked up); undefined when it is none of these. */
export const cell = (text: string): Gross | undefined => {
  const t = text.trim().toUpperCase();
  return t === '' ? null : t === 'X' || t === 'LP' ? 'X' : /^([1-9]|1\d)$/.test(t) ? Number(t) : undefined;
};

/** Out of the usual 3 to 7: likely a misread digit, so it is shown to be checked. */
export const unusual = (n: Gross): boolean => typeof n === 'number' && (n < 3 || n > 7);

export interface Check { good: boolean; text: string }
/** Nine holes, or all of them, against the total written on the card. */
export function check(label: string, scores: (Gross | undefined)[], written: number | null): Check {
  if (scores.includes(undefined)) return { good: false, text: `${label}: há um número que não vale. Use 1 a 19, ou X para bola levantada.` };
  const empty = scores.filter((s) => s === null).length;
  if (empty) return { good: false, text: `${label}: ${empty === 1 ? 'falta 1 buraco' : `faltam ${empty} buracos`}.` };
  if (scores.includes('X')) return { good: true, text: `${label}: com X não há soma.` };
  const sum = (scores as number[]).reduce((a, b) => a + b, 0);
  if (written === null) return { good: true, text: `${label}: ${sum}. Sem total do papel para comparar.` };
  return sum === written ? { good: true, text: `${label}: ${sum} ✓ bate com o papel` } : { good: false, text: `${label}: soma ${sum}, mas no papel está ${written}. Confira.` };
}

// the photo stays on this phone, beside the round; it is not in the backup
const PHOTOS = 'card-photos', at = (id: string) => `/foto/${id}`;
export const keepPhoto = async (id: string, photo: Blob): Promise<void> => (await caches.open(PHOTOS)).put(at(id), new Response(photo));
export const dropPhoto = async (id: string): Promise<void> => { try { await (await caches.open(PHOTOS)).delete(at(id)); } catch { /* none kept */ } };
export const photoOf = async (id: string): Promise<File | undefined> => {
  try {
    const found = await (await caches.open(PHOTOS)).match(at(id));
    return found && new File([await found.blob()], 'cartao-de-papel.jpg', { type: 'image/jpeg' });
  } catch { return undefined; }
};
