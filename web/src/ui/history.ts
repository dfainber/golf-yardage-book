import club from '@course/club.json';
import { addCardStyle, esc, firstName, lastPeople, mark, openFederation, peopleFields, rememberPeople, wirePeople, type People } from '../../../shared/cartao.js';
import { allRounds, deleteRound, saveRound } from '../db';
import { decimal, handicapText, newRound, parseHi, TEES, toCsv, totals, type Round, type Tee } from '../round';

declare const __VERSION__: string; // when it was built, to tell an old copy on the phone
export const today = (): string => new Date().toLocaleDateString('sv-SE'); // local YYYY-MM-DD
const dateText = (date: string) => date.split('-').reverse().join('/');
const who = (name: string, id?: string) => `${esc(name)}${id ? ` (nº ${esc(id)})` : ''}`;
const dash = (x: number | string | null) => (x === null || x === '' ? '—' : x);

async function removeRound(round: Round): Promise<boolean> {
  if (!confirm(`Apagar a rodada de ${dateText(round.date)}? Não dá para desfazer.`)) return false;
  await deleteRound(round.id);
  return true;
}

export async function showHistory(app: HTMLElement): Promise<void> {
  const rounds = await allRounds();
  const install = (window as { showInstall?(): void }).showInstall; // shared/instalar.html, only in the browser
  app.innerHTML = `
    <h1>${esc(club.short)} GPS</h1>
    ${install ? '<button id="to-install">Instalar no celular</button>' : ''}
    <a class="button primary" href="#/nova">Nova rodada</a>
    <a class="button maps" href="#/mapa/1">Ver os 18 buracos</a>
    ${rounds.length ? '' : '<p>Nenhuma rodada ainda.</p>'}
    <ul class="rounds">${rounds
      .map((r) => {
        const t = totals(r);
        return `<li><a href="#/r/${r.id}/cartao">
          <strong>${dateText(r.date)} · ${TEES[r.tee]}</strong>
          <span>${t.played < 18 ? `${t.played} de 18 buracos · ` : ''}Golpes ${dash(t.gross)} · Net ${dash(t.net)} · ${t.stableford} pts · Dif. ${dash(decimal(t.differential))}</span>
        </a><button class="trash" data-id="${r.id}" aria-label="Apagar a rodada de ${dateText(r.date)}"><svg width="26" height="28" viewBox="0 0 26 28" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M3 7h20M9 7V3h8v4M5 7l1.500 18h13L21 7M10.500 12v8M15.500 12v8"/></svg></button></li>`;
      })
      .join('')}</ul>
    ${rounds.length ? '<p class="hint">Para apagar, deslize a rodada para a esquerda.</p><button id="csv">Exportar CSV</button>' : ''}
    <p class="version">Versão de ${__VERSION__}</p>`;

  app.querySelector('#to-install')?.addEventListener('click', () => install?.());

  app.querySelectorAll<HTMLElement>('.trash').forEach((button) => button.addEventListener('click', async () => {
    const round = rounds.find((r) => r.id === button.dataset.id)!;
    if (await removeRound(round)) await showHistory(app);
    else button.parentElement!.scrollTo({ left: 0, behavior: 'smooth' });
  }));

  app.querySelector('#csv')?.addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([toCsv(rounds)], { type: 'text/csv' }));
    link.download = `${club.id}-${today()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  });
}

export async function showNewRound(app: HTMLElement): Promise<void> {
  const rounds = await allRounds(), [last] = rounds;
  let people: People = lastPeople();
  addCardStyle();
  const tee: Tee = last?.tee ?? 'white';
  app.innerHTML = `
    <a class="back" href="#/">‹ Rodadas</a>
    <h1>Nova rodada</h1>
    <form>
      ${peopleFields(people)}
      <label>Data <input name="date" type="date" required value="${today()}"></label>
      <fieldset><legend>Tee</legend>${Object.entries(TEES)
        .map(([id, name]) => `<label class="option"><input type="radio" name="tee" value="${id}" ${id === tee ? 'checked' : ''}> ${name}</label>`)
        .join('')}</fieldset>
      <label>Handicap Index
        <input name="hi" required autocomplete="off" inputmode="text" placeholder="10,4" aria-describedby="hi-help"
          value="${last ? handicapText(last.hi, decimal(last.hi)) : ''}"></label>
      <p id="hi-help" role="alert">Para handicap plus, use +1,2.</p>
      <button class="primary">Começar</button>
    </form>`;

  wirePeople(app, people, (names, picked) => {
    people = names;
    if (picked !== 'me') return;
    const theirs = rounds.find((r) => r.people?.me === names.me); // another player on this phone: not the last one's handicap
    app.querySelector<HTMLInputElement>('[name=hi]')!.value = theirs ? handicapText(theirs.hi, decimal(theirs.hi)) : '';
  });

  app.querySelector('form')!.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const hi = parseHi(String(data.get('hi')));
    if (hi === null) {
      const help = app.querySelector('#hi-help')!;
      help.className = 'error';
      help.textContent = 'Handicap inválido. Use um número de 0 a 54 com até uma casa, como 10,4. Plus: +1,2.';
      return;
    }
    const round = newRound(String(data.get('date')), data.get('tee') as Tee, hi);
    round.people = people;
    rememberPeople(people);
    await saveRound(round);
    void navigator.storage?.persist?.(); // ask the browser not to evict the rounds
    location.hash = `#/r/${round.id}/1/mapa`;
  });
}

/** Names, marker and sending. `done` redraws the screen that opened it. */
export function openPlayers(round: Round, done: () => void): void {
  const here = location.hash; // by the time it is saved, another page may be open
  let saving = Promise.resolve();
  openFederation({
    club,
    date: dateText(round.date),
    tee: TEES[round.tee].toLowerCase(),
    par: round.holes.map((h) => h.par),
    mine: round.scores,
    theirs: round.other ?? round.holes.map(() => null),
    people: round.people ?? lastPeople(),
    save: (people) => { round.people = people; saving = saveRound(round); },
    done: () => void saving.then(() => { if (location.hash === here) done(); }, () => alert('Não consegui salvar os nomes. Tente de novo.')),
  });
}

export function showCard(app: HTMLElement, round: Round): void {
  const t = totals(round);
  const next = round.scores.indexOf(null), marks = round.people?.marks;
  addCardStyle();
  app.innerHTML = `
    <header class="links"><a class="back" href="#/">‹ Rodadas</a><a class="back" href="#/nova">Nova rodada</a></header>
    <h1>${dateText(round.date)} · ${TEES[round.tee]}</h1>
    <p>Handicap Index ${handicapText(round.hi, decimal(round.hi))} · Course Handicap ${handicapText(t.ch, String(t.ch))} · recebe ${handicapText(t.ph, String(t.ph))} (95%)</p>
    ${round.people?.me || marks ? `<p>${who(round.people!.me || 'Você', round.people!.meId)}${marks ? ` · Marcador: ${who(round.people!.marker || marks, round.people!.markerId)}` : ''}</p>` : ''}
    <dl class="totals">
      <div><dt>Golpes</dt><dd>${dash(t.gross)}</dd></div>
      <div><dt>Net</dt><dd>${dash(t.net)}</dd></div>
      <div><dt>Pontos</dt><dd>${t.stableford}</dd></div>
      <div><dt>Ajustado</dt><dd>${dash(t.ags)}</dd></div>
      <div><dt>Diferencial</dt><dd>${dash(decimal(t.differential))}</dd></div>
    </dl>
    ${next < 0 ? '' : `<p>Faltam ${18 - t.played} buracos. Ajustado e diferencial saem com os 18.</p>
    <a class="button primary" href="#/r/${round.id}/${next + 1}/mapa">Continuar no buraco ${next + 1}</a>`}
    <button id="federation" class="maps">Jogadores e envio do cartão</button>
    <table>
      <thead><tr><th>Buraco</th><th>Par</th><th>SI</th><th>Recebe</th><th>Golpes</th><th>Pts</th>${marks ? `<th>${esc(firstName(marks))}</th>` : ''}</tr></thead>
      <tbody>${round.holes
        .map((h, i) => {
          const score = round.scores[i];
          return `<tr><td><a href="#/r/${round.id}/${i + 1}" aria-label="Editar buraco ${i + 1}">${i + 1}</a></td>
            <td>${h.par}</td><td>${h.si}</td><td>${t.strokes[i] || ''}</td><td>${score === null ? '—' : mark(score, h.par)}</td><td>${score === null ? '' : t.points[i]}</td>${marks ? `<td>${mark(round.other?.[i] ?? null, h.par)}</td>` : ''}</tr>`;
        })
        .join('')}</tbody>
    </table>
    ${marks ? `<p>${esc(marks)}: <b>${(round.other ?? []).reduce<number>((a, s) => a + (typeof s === 'number' ? s : 0), 0) || '—'}</b> golpes</p>` : ''}
    ${round.scores.includes('X') ? '<p>X = bola levantada: 0 ponto, e conta como net double bogey no ajustado.</p>' : ''}
    <button id="delete" class="danger">Apagar rodada</button>`;

  app.querySelector('#federation')!.addEventListener('click', () => openPlayers(round, () => showCard(app, round)));

  app.querySelector('#delete')!.addEventListener('click', async () => {
    if (await removeRound(round)) location.hash = '#/';
  });
}
