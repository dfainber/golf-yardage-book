import { addCardStyle, esc, firstName, openPlayers, othersOf } from '../../../shared/cartao.js';
import { editCell, newStats, scoreFeedback, statRows, stepStat, type Stat } from '../../../shared/score-edit.js';
import { patchRound } from '../db';
import { setTheirs, theirScores, totals, type Round } from '../round';
import type { Gross } from '../whs';
import { openOver } from './history';

const receives = (strokes: number): string => {
  if (strokes === 0) return 'Sem golpe neste buraco';
  const n = Math.abs(strokes);
  return `Você ${strokes > 0 ? 'recebe' : 'devolve'} ${n} ${n === 1 ? 'golpe' : 'golpes'}`;
};

// Players are numbered 0 for me, then the others in the order of OTHERS.
const scoreOf = (round: Round, who: number, i: number): Gross => (who ? theirScores(round)[who - 1][i] : round.scores[i]);
let picked = 0; // whose "picked up" and "clear" are: the last one touched on this hole
addEventListener('hashchange', () => { picked = 0; });

/** The − score + rows, mine and one for each of the others, and what can be done to them. Shared by the score and the map screens. */
export function steppers(round: Round, i: number): string {
  addCardStyle();
  const others = othersOf(round.people, theirScores(round)), players = [{ who: 0, name: round.people?.me || 'Você' }, ...others.map((o) => ({ who: o.k + 1, name: o.name }))];
  if (!players.some((p) => p.who === picked)) picked = 0;
  const now = scoreOf(round, picked, i), whose = others.length ? `<small>${esc(firstName(players.find((p) => p.who === picked)!.name))}</small>` : '';
  return `<div class="steppers ${others.length > 1 ? 'many' : others.length ? 'two' : ''}">
    ${players.map((p) => `${others.length ? `<p${p.who === picked ? ' class="picked"' : ''}>${esc(p.name)}</p>` : ''}${stepper(round, i, p.who, others.length ? `${esc(p.name)}: ` : '')}`).join('')}
    ${others.length ? '' : '<button class="add-player">+ Marcar também outro jogador</button>'}
    <div class="edits"><button data-do="pickup" data-who="${picked}" aria-pressed="${now === 'X'}">Bola levantada${whose}</button><button data-do="clear" data-who="${picked}" ${now === null ? 'disabled' : ''}>Limpar${whose}</button><button data-undo disabled>Desfazer</button></div>
    ${statRows(round.stats, i)}</div>`;
}

function stepper(round: Round, i: number, who: number, name: string): string {
  const { par } = round.holes[i], score = scoreOf(round, who, i);
  const note = score === null ? 'toque = par' : who ? '' : `${totals(round).points[i]} ${totals(round).points[i] === 1 ? 'pt' : 'pts'}`;
  return `<div class="stepper">
    <button data-do="minus" data-who="${who}" aria-label="${name}menos um golpe">−</button>
    <button data-do="par" data-who="${who}" class="score" aria-live="polite" aria-label="${name}${score === null ? `sem score. Toque para marcar o par, ${par}` : score === 'X' ? 'bola levantada' : `${score} golpes`}">${score ?? '–'}${note && `<small>${note}</small>`}</button>
    <button data-do="plus" data-who="${who}" aria-label="${name}mais um golpe">+</button>
  </div>`;
}

const feedback = scoreFeedback();
let screen: { round: Round; hash: string; redraw: () => void } | undefined; // the one to bring up to date after saving

function refresh(id: string, data?: Round): void {
  if (screen?.round.id !== id || screen.hash !== location.hash) return; // by now another page may be open
  if (data) Object.assign(screen.round, data);
  const on = document.activeElement instanceof HTMLElement ? Object.entries(document.activeElement.dataset) : [];
  screen.redraw();
  if (on.length) document.querySelector<HTMLElement>(on.map(([key, value]) => `[data-${key}="${value}"]`).join(''))?.focus(); // the redraw dropped the focus
}

/** Changes one value of the round as it is on the phone now, so two open pages never wipe each other's scores. */
async function save<T>(id: string, what: string, read: (r: Round) => T, write: (r: Round, value: T) => void, change: (old: T) => T, expected?: T): Promise<void> {
  try {
    const { data, edited } = await patchRound(id, (latest) => editCell(latest, read, write, change, expected));
    const undoing = expected !== undefined;
    if (edited) feedback.saved(undoing ? `${what}: desfeito` : `${what}: salvo neste aparelho`, undoing ? undefined : () => void save(id, what, read, write, () => edited.previous, edited.value));
    else if (undoing) feedback.saved(`${what}: já tinha mudado, não desfiz`);
    refresh(id, data);
  } catch {
    feedback.failed('Não consegui salvar. Anote em outro lugar e toque de novo.');
  }
}

const CHANGE: Record<string, (old: Gross, par: number) => Gross> = {
  minus: (old, par) => Math.max(1, (typeof old === 'number' ? old : par) - 1),
  plus: (old, par) => Math.min(99, (typeof old === 'number' ? old : par) + 1),
  par: (old, par) => old ?? par,
  pickup: (old) => (old === 'X' ? null : 'X'),
  clear: () => null,
};

export function wireScore(root: HTMLElement, round: Round, i: number, redraw: () => void): void {
  screen = { round, hash: location.hash, redraw };
  feedback.connect(root);
  root.querySelector('.add-player')?.addEventListener('click', () => {
    openOver(openPlayers, round, redraw);
    document.querySelector<HTMLElement>('#fed [name=marks]')?.focus();
  });
  const what = `Buraco ${i + 1}`;
  root.querySelectorAll<HTMLElement>('[data-do]').forEach((button) => button.addEventListener('click', () => {
    const who = picked = Number(button.dataset.who);
    void save(round.id, what, (r) => scoreOf(r, who, i), (r, value) => { if (who) setTheirs(r, who - 1, i, value); else r.scores[i] = value; }, (old) => CHANGE[button.dataset.do!](old, round.holes[i].par));
  }));
  root.querySelectorAll<HTMLElement>('[data-stat]').forEach((button) => button.addEventListener('click', () => {
    const key = button.dataset.stat as Stat;
    void save(round.id, what, (r) => r.stats?.[key][i] ?? null, (r, value) => { (r.stats ??= newStats())[key][i] = value; }, (old) => stepStat(old, Number(button.dataset.by)));
  }));
}

export function showHole(app: HTMLElement, round: Round, n: number): void {
  const i = n - 1;
  const hole = round.holes[i];
  const t = totals(round);
  const card = `#/r/${round.id}/cartao`;

  app.innerHTML = `
    <section class="hole">
      <header><h1>Buraco ${n}</h1><a class="back" href="#/r/${round.id}/${n}/mapa">Mapa</a><a class="back" href="${card}">Cartão</a></header>
      <p class="facts"><b>Par ${hole.par}</b> <b>${hole.yards} jd</b> <b>Índice ${hole.si}</b></p>
      <p class="receives">${receives(t.strokes[i])}</p>
      ${steppers(round, i)}
      <p class="saved" role="status"></p>
      <dl class="totals">
        <div><dt>Golpes</dt><dd>${t.gross ?? '—'}</dd></div>
        <div><dt>Net</dt><dd>${t.net ?? '—'}</dd></div>
        <div><dt>Pontos</dt><dd>${t.stableford}</dd></div>
      </dl>
      <nav class="pair">
        <a class="button" href="#/r/${round.id}/${n === 1 ? 18 : n - 1}">‹ ${n === 1 ? 18 : n - 1}</a>
        <a class="button primary" href="${t.played === 18 ? card : `#/r/${round.id}/${n === 18 ? 1 : n + 1}`}">${t.played === 18 ? 'Ver cartão' : `${n === 18 ? 1 : n + 1} ›`}</a>
      </nav>
    </section>`;

  wireScore(app, round, i, () => showHole(app, round, n));
}
