import club from '@course/club.json';
import { addCardStyle, addPlayers, esc, firstName, knownPlayers, lastPeople, numberRow, openFederation, openPlayers, openSend, othersOf, paperCard, peopleFields, rememberPeople, scoreRow, sendFile, sum, wirePeople, type People, type Sheet } from '../../../shared/cartao.js';
import { statLists, statSwitch, wireStatSwitch } from '../../../shared/score-edit.js';
import { offline } from '../../../shared/campo.js';
import { makeBackup, missing, readBackup } from '../backup';
import { allRounds, deleteRound, patchRound, restoreRounds, saveRound } from '../db';
import { allNotes, saveNotes } from '../memory';
import { canRead, dropPhoto, photoOf } from '../paper';
import maps from '@course/map.json';
import { BASE, decimal, handicapText, newRound, parseHi, TEES, theirScores, toCsv, totals, type Round, type Tee } from '../round';
import type { Gross } from '../whs';

declare const __VERSION__: string; // when it was built, to tell an old copy on the phone
export const today = (): string => new Date().toLocaleDateString('sv-SE'); // local YYYY-MM-DD
const dateText = (date: string) => date.split('-').reverse().join('/');
const who = (name: string, id?: string) => `${esc(name)}${id ? ` (nº ${esc(id)})` : ''}`;
const dash = (x: number | string | null) => (x === null || x === '' ? '—' : x);

async function removeRound(round: Round): Promise<boolean> {
  if (!confirm(`Apagar a rodada de ${dateText(round.date)}? Não dá para desfazer.`)) return false;
  await deleteRound(round.id);
  void dropPhoto(round.id);
  return true;
}

/** Everything the app opens without the network. */
const FILES = () => ['/index.html', ...maps.holes.map((_, i) => `/mapa/${String(i + 1).padStart(2, '0')}.webp`), ...[...document.querySelectorAll<HTMLScriptElement>('script[type=module][src]')].map((s) => s.src), ...[...document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')].map((l) => l.href)];

const BACKUP = 'backup'; // when the last copy was made

/** Reads a copy and adds what this phone does not have. Returns what to tell the person. */
async function restore(file: File): Promise<string> {
  const data = file.size < 5_000_000 ? readBackup(await file.text()) : null;
  if (!data) return 'Este arquivo não é uma cópia de segurança deste app.';
  const add = missing(await allRounds(), data.rounds), bad = data.refused ? ` ${data.refused} com defeito ${data.refused === 1 ? 'ficou' : 'ficaram'} de fora.` : '';
  await restoreRounds(add);
  saveNotes({ ...data.notes, ...allNotes() });
  addPlayers(data.players);
  const same = data.rounds.length - add.length;
  return `${add.length === 1 ? '1 rodada restaurada' : `${add.length} rodadas restauradas`}${same ? `; ${same} já ${same === 1 ? 'estava' : 'estavam'} aqui` : ''}.${bad}`;
}

export async function showHistory(app: HTMLElement, message = ''): Promise<void> {
  const rounds = await allRounds(), notes = allNotes();
  const copied = localStorage.getItem(BACKUP) ?? '', unsaved = rounds.filter((r) => r.updatedAt > copied).length;
  const install = (window as { showInstall?(): void }).showInstall; // shared/instalar.html, only in the browser
  app.innerHTML = `
    <h1>${esc(club.short)} GPS</h1>
    ${install ? '<button id="to-install">Instalar no celular</button>' : ''}
    <a class="button primary" href="#/nova">Nova rodada</a>
    <a class="button maps" id="paper" href="#/papel" hidden>Ler cartão de papel</a>
    <p class="hint" id="offline" role="status"></p>
    <a class="button maps" href="#/campo">Mapa do campo</a>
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
    <section class="backup"><h2>Cópia de segurança</h2>
      <p>${copied ? `Última: ${new Date(copied).toLocaleDateString('pt-BR')}. ` : ''}${unsaved ? `<b>${unsaved} ${unsaved === 1 ? 'rodada' : 'rodadas'} sem cópia.</b> ` : ''}Rodadas, anotações e jogadores ficam só neste aparelho. Mande a cópia para o seu e-mail ou Drive.</p>
      ${rounds.length || Object.keys(notes).length ? '<button id="backup">Guardar cópia</button>' : ''}
      <label class="button">Restaurar cópia<input id="restore" type="file" accept=".txt,.json,text/plain,application/json"></label>
      <p id="backup-message" role="status">${message}</p></section>
    <p class="version">Versão de ${__VERSION__}<br>Contamos só quantas vezes o app é aberto e a cidade aproximada, sem saber por quem.</p>`;

  offline(app.querySelector('#offline')!, FILES());
  void canRead().then((yes) => app.querySelector('#paper')?.toggleAttribute('hidden', !yes));
  app.querySelector('#to-install')?.addEventListener('click', () => install?.());

  app.querySelectorAll<HTMLElement>('.trash').forEach((button) => button.addEventListener('click', async () => {
    const round = rounds.find((r) => r.id === button.dataset.id)!;
    if (await removeRound(round)) await showHistory(app);
    else button.parentElement!.scrollTo({ left: 0, behavior: 'smooth' });
  }));

  app.querySelector('#backup')?.addEventListener('click', async () => {
    const at = new Date().toISOString(); // .txt: phones do not let a site share .json
    const file = new File([makeBackup({ rounds, notes, players: knownPlayers() })], `${club.id}-copia-${today()}.txt`, { type: 'text/plain' });
    if (!(await sendFile(file))) return;
    localStorage.setItem(BACKUP, at);
    await showHistory(app, 'Cópia feita.');
  });
  app.querySelector<HTMLInputElement>('#restore')!.addEventListener('change', async (event) => {
    const [file] = (event.target as HTMLInputElement).files ?? [];
    if (!file) return;
    const told = await restore(file).catch(() => 'Não consegui restaurar. Nada do que já estava aqui mudou.');
    await showHistory(app, told);
    app.querySelector('#backup-message')!.scrollIntoView({ block: 'center' });
  });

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
  const tee: Tee = last?.tee ?? BASE;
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
      ${statSwitch()}
      <p class="hint" id="offline" role="status"></p>
      <button class="primary">Começar</button>
    </form>`;

  offline(app.querySelector('#offline')!, FILES());
  wireStatSwitch(app);
  const hi = app.querySelector<HTMLInputElement>('[name=hi]')!;
  let typed = false;
  hi.addEventListener('input', () => { typed = true; });
  wirePeople(app, people, (names) => {
    const before = people.me;
    people = names;
    if (names.me === before || typed) return;
    const theirs = rounds.find((r) => r.people?.me?.trim().toLowerCase() === names.me.toLowerCase()); // another player on this phone: not the last one's handicap
    if (theirs || last?.people?.me) hi.value = theirs ? handicapText(theirs.hi, decimal(theirs.hi)) : '';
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
export function openOver(sheet: Sheet, round: Round, done: () => void): void {
  const t = totals(round), here = location.hash; // by the time it is saved, another page may be open
  let saving = Promise.resolve();
  sheet({
    club,
    date: dateText(round.date),
    tee: TEES[round.tee].toLowerCase(),
    par: round.holes.map((h) => h.par),
    si: round.holes.map((h) => h.si),
    handicap: `Handicap Index ${handicapText(round.hi, decimal(round.hi))} · Course Handicap ${handicapText(t.ch, String(t.ch))}`,
    mine: round.scores,
    theirs: theirScores(round),
    people: round.people ?? lastPeople(),
    save: (people, move) => {
      saving = patchRound(round.id, (latest) => {
        latest.people = people;
        if (move) [latest.other, ...latest.more] = move(theirScores(latest)) as [Gross[], ...Gross[][]];
        return true;
      }).then(({ data }) => { Object.assign(round, data); });
    },
    done: () => void saving.then(() => { if (location.hash === here) done(); }, () => alert('Não consegui salvar os nomes. Tente de novo.')),
  });
}

export function showCard(app: HTMLElement, round: Round): void {
  const t = totals(round);
  const next = round.scores.indexOf(null), marker = round.people?.marker || round.people?.marks, others = othersOf(round.people, theirScores(round));
  const par = round.holes.map((h) => h.par);
  addCardStyle();
  app.innerHTML = `
    <header class="links"><a class="back" href="#/">‹ Rodadas</a><a class="back" href="#/nova">Nova rodada</a></header>
    <h1>${dateText(round.date)} · ${TEES[round.tee]}</h1>
    <p>Handicap Index ${handicapText(round.hi, decimal(round.hi))} · Course Handicap ${handicapText(t.ch, String(t.ch))} · recebe ${handicapText(t.ph, String(t.ph))} (95%)</p>
    ${round.people?.me || marker ? `<p>${who(round.people!.me || 'Você', round.people!.meId)}${marker ? ` · Marcador: ${who(marker, round.people!.markerId)}` : ''}</p>` : ''}
    <dl class="totals">
      <div><dt>Golpes</dt><dd>${dash(t.gross)}</dd></div>
      <div><dt>Net</dt><dd>${dash(t.net)}</dd></div>
      <div><dt>Pontos</dt><dd>${t.stableford}</dd></div>
      <div><dt>Ajustado</dt><dd>${dash(t.ags)}</dd></div>
      <div><dt>Diferencial</dt><dd>${dash(decimal(t.differential))}</dd></div>
    </dl>
    ${next < 0 ? '' : `<p>${t.played === 17 ? 'Falta 1 buraco' : `Faltam ${18 - t.played} buracos`}. Ajustado e diferencial saem com os 18.</p>`}
    <div class="acts">${next < 0 ? '' : `<a class="button primary" href="#/r/${round.id}/${next + 1}/mapa">Continuar no buraco ${next + 1}</a>`}
    <button id="send" class="maps">Enviar o cartão</button>
    <div class="pair maps"><button id="players">Jogadores</button><button id="federation">Federação</button></div></div>
    ${paperCard([
      numberRow('Par', par), numberRow('Índice', round.holes.map((h) => h.si), false), numberRow('Recebe', t.strokes.map((n) => n || null)),
      scoreRow(round.people?.me ? firstName(round.people.me) : 'Você', round.scores, par),
      numberRow('Pontos', round.scores.map((s, i) => (s === null ? null : t.points[i]))),
      ...statLists(round.stats).map(([label, list]) => numberRow(label, list)),
      ...others.map((o) => scoreRow(firstName(o.name), o.scores, par)),
    ], (i) => `<a href="#/r/${round.id}/${i + 1}" aria-label="Editar buraco ${i + 1}">${i + 1}</a>`)}
    <p class="hint">Toque num buraco para corrigir. Com o celular deitado, os 18 aparecem lado a lado.</p>
    ${others.map((o) => `<p>${esc(o.name)}: <b>${sum(o.scores) || '—'}</b> golpes</p>`).join('')}
    ${round.scores.includes('X') ? '<p>X = bola levantada: 0 ponto, e conta como net double bogey no ajustado.</p>' : ''}
    ${t.differential === null ? '' : '<p class="hint">Diferencial sem o ajuste do dia (PCC), que só a Federação calcula.</p>'}
    ${statSwitch()}
    <button id="delete" class="danger">Apagar rodada</button>`;
  wireStatSwitch(app, () => showCard(app, round));

  app.querySelector('.paper')!.addEventListener('click', (event) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-hole]');
    if (cell) location.hash = `#/r/${round.id}/${Number(cell.dataset.hole) + 1}`;
  });

  app.querySelector('#send')!.addEventListener('click', async () => {
    const photo = await photoOf(round.id); // of the paper card: it goes with whatever is sent
    openOver((card) => openSend({ ...card, photo }), round, () => showCard(app, round));
  });
  for (const [id, sheet] of [['players', openPlayers], ['federation', openFederation]] as const) app.querySelector(`#${id}`)!.addEventListener('click', () => openOver(sheet, round, () => showCard(app, round)));

  app.querySelector('#delete')!.addEventListener('click', async () => {
    if (await removeRound(round)) location.hash = '#/';
  });
}
