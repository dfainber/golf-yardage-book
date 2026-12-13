import { esc, openPlayers, othersOf } from '../../../shared/cartao.js';
import { saveRound } from '../db';
import { setTheirs, theirScores, totals, type Round } from '../round';
import type { Gross } from '../whs';
import { openOver } from './history';

const receives = (strokes: number): string => {
  if (strokes === 0) return 'Sem golpe neste buraco';
  const n = Math.abs(strokes);
  return `Você ${strokes > 0 ? 'recebe' : 'devolve'} ${n} ${n === 1 ? 'golpe' : 'golpes'}`;
};

/** The − score + rows: mine and one for each of the others. Shared by the score and the map screens. */
export function steppers(round: Round, i: number): string {
  const others = othersOf(round.people, theirScores(round));
  if (!others.length) return `<div class="steppers">${stepper(round, i)}<button class="add-player">+ Marcar também outro jogador</button></div>`;
  const { par } = round.holes[i];
  return `<div class="steppers ${others.length > 1 ? 'many' : 'two'}"><p>${esc(round.people!.me || 'Você')}</p>${stepper(round, i)}${others.map((o) => {
    const score = o.scores[i], name = esc(o.name);
    return `<p>${name}</p>
    <div class="stepper">
      <button data-do="minus" data-who="${o.k}" aria-label="${name}: menos um golpe">−</button>
      <button data-do="par" data-who="${o.k}" class="score" aria-live="polite" aria-label="${name}: ${score === null ? `sem score. Toque para marcar o par, ${par}` : `${score} golpes`}">${score ?? '–'}${score === null ? '<small>toque = par</small>' : ''}</button>
      <button data-do="plus" data-who="${o.k}" aria-label="${name}: mais um golpe">+</button>
    </div>`;
  }).join('')}</div>`;
}

function stepper(round: Round, i: number): string {
  const { par } = round.holes[i], score = round.scores[i];
  return `<div class="stepper">
    <button data-do="minus" aria-label="Menos um golpe">−</button>
    <button data-do="par" class="score" aria-live="polite" aria-label="${score === null ? `Sem score. Toque para marcar o par, ${par}` : score === 'X' ? 'Bola levantada' : `${score} golpes`}">
      ${score ?? '–'}<small>${score === null ? 'toque = par' : `${totals(round).points[i]} ${totals(round).points[i] === 1 ? 'pt' : 'pts'}`}</small></button>
    <button data-do="plus" aria-label="Mais um golpe">+</button>
  </div>`;
}

export function wireScore(root: HTMLElement, round: Round, i: number, redraw: () => void): void {
  root.querySelector('.add-player')?.addEventListener('click', () => {
    openOver(openPlayers, round, redraw);
    document.querySelector<HTMLElement>('#fed [name=marks]')?.focus();
  });
  const { par } = round.holes[i];
  const set = async (value: Gross, action: string, who?: string) => {
    if (who) setTheirs(round, Number(who), i, value);
    else round.scores[i] = value;
    const saving = saveRound(round);
    redraw();
    root.querySelector<HTMLElement>(`[data-do="${action}"]${who ? `[data-who="${who}"]` : ':not([data-who])'}`)?.focus(); // the redraw dropped the focus
    try {
      await saving;
    } catch {
      const error = document.querySelector('#save-error');
      if (error) error.textContent = 'Não consegui salvar. Anote este buraco e toque de novo.';
    }
  };

  const actions = (score: Gross, from = typeof score === 'number' ? score : par): Record<string, () => Gross> => ({
    minus: () => Math.max(1, from - 1),
    plus: () => from + 1,
    par: () => (score === null ? par : score),
    pickup: () => (score === 'X' ? null : 'X'),
    clear: () => null,
  });
  root.querySelectorAll<HTMLElement>('[data-do]').forEach((button) =>
    button.addEventListener('click', () => {
      const { who } = button.dataset, action = button.dataset.do!;
      void set(actions(who ? theirScores(round)[Number(who)][i] : round.scores[i])[action](), action, who);
    }),
  );
}

export function showHole(app: HTMLElement, round: Round, n: number): void {
  const i = n - 1;
  const hole = round.holes[i];
  const score = round.scores[i];
  const t = totals(round);
  const card = `#/r/${round.id}/cartao`;

  app.innerHTML = `
    <section class="hole">
      <header><h1>Buraco ${n}</h1><a class="back" href="#/r/${round.id}/${n}/mapa">Mapa</a><a class="back" href="${card}">Cartão</a></header>
      <p class="facts"><b>Par ${hole.par}</b> <b>${hole.yards} jd</b> <b>Índice ${hole.si}</b></p>
      <p class="receives">${receives(t.strokes[i])}</p>
      ${steppers(round, i)}
      <div class="pair">
        <button data-do="pickup" aria-pressed="${score === 'X'}">Levantei a bola</button>
        <button data-do="clear" ${score === null ? 'disabled' : ''}>Limpar</button>
      </div>
      <dl class="totals">
        <div><dt>Golpes</dt><dd>${t.gross ?? '—'}</dd></div>
        <div><dt>Net</dt><dd>${t.net ?? '—'}</dd></div>
        <div><dt>Pontos</dt><dd>${t.stableford}</dd></div>
      </dl>
      <nav class="pair">
        <a class="button" href="#/r/${round.id}/${n === 1 ? 18 : n - 1}">‹ ${n === 1 ? 18 : n - 1}</a>
        <a class="button primary" href="${t.played === 18 ? card : `#/r/${round.id}/${n === 18 ? 1 : n + 1}`}">${t.played === 18 ? 'Ver cartão' : `${n === 18 ? 1 : n + 1} ›`}</a>
      </nav>
      <p id="save-error" class="error" role="alert"></p>
    </section>`;

  wireScore(app, round, i, () => showHole(app, round, n));
}
