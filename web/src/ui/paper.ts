import club from '@course/club.json';
import course from '@course/card.json';
import { camera, esc, knownPlayers, sendFile, type People } from '../../../shared/cartao.js';
import { allRounds, saveRound } from '../db';
import { cardDate, cell, check, dateDoubt, keepPhoto, unusual, type ReadCard, type ReadPlayer } from '../paper';
import { BASE, decimal, handicapText, newRound, parseHi, setTheirs, TEES, type Tee } from '../round';
import { today } from './history';

const SIDE = 2000; // pixels of the longest side: enough for pencil, small enough for the signal on the course
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file), k = Math.min(1, SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k); canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no picture'))), 'image/jpeg', 0.85));
}

/** Takes the photo of the paper card and sends it to the club, as it is: nothing is read. */
export function showPaper(app: HTMLElement): void {
  app.innerHTML = `<a class="back" href="#/">‹ Rodadas</a><h1>Cartão de papel para o clube</h1>
    <p>Fotografe o cartão aberto e assinado, com os 18 buracos e os totais na foto.</p>
    <label class="button primary choose">${camera}Tirar ou escolher a foto<input type="file" accept="image/*"></label>
    <p id="said" role="status"></p><img id="shot" alt="Foto do cartão de papel" hidden>
    <button id="to-club" class="primary" hidden>Enviar para o clube</button>
    <p id="how" hidden>Ao tocar em Enviar, o endereço do clube fica copiado: no e-mail, cole em "Para". <b>${esc(club.email)}</b></p>`;
  const said = app.querySelector('#said')!, input = app.querySelector('input')!, shot = app.querySelector<HTMLImageElement>('#shot')!, send = app.querySelector<HTMLButtonElement>('#to-club')!;
  let photo: File | undefined;
  input.addEventListener('change', async () => {
    const [file] = input.files ?? [];
    if (!file) return;
    said.className = ''; said.textContent = '';
    try { photo = new File([await shrink(file)], `cartao-de-papel-${today()}.jpg`, { type: 'image/jpeg' }); }
    catch { said.className = 'error'; said.textContent = 'Não consegui abrir esta foto. Tente outra.'; return; }
    if (shot.src) URL.revokeObjectURL(shot.src);
    shot.src = URL.createObjectURL(photo); shot.hidden = send.hidden = false; app.querySelector<HTMLElement>('#how')!.hidden = false;
  });
  send.addEventListener('click', async () => { // a mailto link takes no attachment: the photo goes by the phone's own share sheet
    if (!photo) return;
    navigator.clipboard?.writeText(club.email).catch(() => {});
    const title = `Cartão ${club.name} ${today().split('-').reverse().join('/')}`;
    if (navigator.canShare?.({ files: [photo] })) return void navigator.share({ files: [photo], title, text: title }).catch(() => {});
    await sendFile(photo); location.href = `mailto:${club.email}?subject=${encodeURIComponent(title)}`; // on a computer the photo is downloaded, to attach by hand
  });
}

// shortcut: the reader (POST /cartao and this check) is not reachable from the app since 2026-12-14; bring it back by calling review() from showPaper when a key is set.
/** The photo on top and every number below it, to be corrected; the sums are compared with the ones on the paper. */
export async function review(app: HTMLElement, photo: Blob, card: ReadCard): Promise<void> {
  const rounds = await allRounds(), known = knownPlayers(), picture = URL.createObjectURL(photo);
  const marked = card.tee?.toLowerCase() ?? '', tee = marked in TEES ? marked : rounds[0]?.tee ?? BASE;
  const hiOf = (name: string) => { const r = name ? rounds.find((x) => same(x.people?.me ?? '', name)) : rounds[0]; return r ? handicapText(r.hi, decimal(r.hi)) : ''; };
  const id = (name = '') => known.find((p) => same(p.name, name))?.id ?? '';
  const date = cardDate(card.date, today()) ?? today(), doubt = dateDoubt(card.date, date, today());
  const nine = (p: ReadPlayer, from: number) => `<div class="nine">${p.holes.slice(from, from + 9).map((n, k) => {
    const i = from + k;
    return `<label>${i + 1}<input data-hole="${i}" class="${n === null || unusual(n) || p.doubt.includes(i + 1) ? 'doubt' : ''}" value="${n ?? ''}" inputmode="numeric" autocomplete="off" maxlength="2" aria-label="Buraco ${i + 1}, par ${course.holes[i].par}"></label>`;
  }).join('')}</div>`;
  app.innerHTML = `<a class="back" href="#/">‹ Rodadas</a><h1>Confira o cartão</h1>
    <div class="photo" tabindex="0" role="group" aria-label="Foto do cartão; arraste para ver o resto"><img src="${picture}" alt="Foto do cartão de papel"></div>
    <p>Toque num número para corrigir. Amarelo: confira, porque o leitor não leu, ficou em dúvida ou o número é raro (menos de 3 ou mais de 7). X: levantou a bola.</p>
    <form>${card.players.map((p, j) => `<fieldset class="read" data-player="${j}">
        <label>${j ? `Jogador ${j + 1}` : 'Jogador'}<input name="name${j}" value="${esc(p.name ?? '')}" maxlength="40" autocomplete="off"></label>
        ${nine(p, 0)}<p class="check" role="status"></p>${nine(p, 9)}<p class="check" role="status"></p><p class="check" role="status"></p>
        <button type="button" class="lift" disabled>Levantou a bola: toque antes no buraco</button>
        ${card.players.length > 1 ? '<button type="button" class="drop">Tirar este jogador</button>' : ''}</fieldset>`).join('')}
      <label>Nº Federação do primeiro jogador (Nº)<input name="number" value="${esc(card.number ?? id(card.players[0].name ?? ''))}" maxlength="20" autocomplete="off"></label>
      <label>Marcador, quem anotou o cartão (Scorer)<input name="scorer" value="${esc(card.scorer ?? card.players[1]?.name ?? '')}" maxlength="40" autocomplete="off"></label>
      <label>Data (Date)<input name="date" type="date" required max="${today()}" value="${date}"></label>
      ${doubt ? `<p class="error">${doubt}</p>` : ''}
      <label>Tee<select name="tee">${Object.entries(TEES).map(([id, name]) => `<option value="${id}" ${id === tee ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
      ${marked in course.tees && !(marked in TEES) ? '<p class="error">O tee marcado no papel ainda não existe no app.</p>' : ''}
      <label>Handicap Index do primeiro jogador<input name="hi" required autocomplete="off" inputmode="text" placeholder="10,4" value="${hiOf(card.players[0].name ?? '')}"></label>
      <p id="trouble" class="error" role="alert"></p>
      <button class="primary">Salvar a rodada</button></form>`;
  scrollTo(0, 0);
  const img = app.querySelector<HTMLImageElement>('.photo img')!, form = app.querySelector('form')!, trouble = app.querySelector('#trouble')!;
  img.decode().then(() => { const box = img.parentElement!; box.scrollTop = (img.clientHeight - box.clientHeight) / 2; }, () => {}); // the scores are near the middle
  const boxes = () => [...form.querySelectorAll<HTMLElement>('.read')];
  const scores = (box: HTMLElement) => [...box.querySelectorAll<HTMLInputElement>('[data-hole]')].map((x) => cell(x.value));
  const tell = (box: HTMLElement) => {
    const p = card.players[Number(box.dataset.player)], s = scores(box), lines = box.querySelectorAll('.check');
    [check('Ida', s.slice(0, 9), p.out), check('Volta', s.slice(9), p.in_), check('Total', s, p.total)].forEach(({ good, text }, k) => { lines[k].className = `check ${good ? 'good' : 'bad'}`; lines[k].textContent = text; });
  };
  boxes().forEach(tell);
  form.addEventListener('input', (e) => {
    const field = e.target as HTMLInputElement, box = field.closest<HTMLElement>('.read');
    if (!box || field.dataset.hole === undefined) return;
    field.classList.toggle('doubt', typeof (cell(field.value) ?? undefined) === 'undefined');
    tell(box);
  });
  form.addEventListener('focusin', (e) => { const field = e.target as HTMLInputElement; if (field.dataset.hole === undefined) return;
    field.select();
    const lift = field.closest('.read')!.querySelector<HTMLButtonElement>('.lift')!; // the number keys of a phone have no X
    lift.disabled = false; lift.textContent = `Buraco ${Number(field.dataset.hole) + 1}: levantou a bola (X)`;
    lift.onclick = () => { field.value = 'X'; field.dispatchEvent(new Event('input', { bubbles: true })); };
  });
  form.addEventListener('click', (e) => {
    const drop = (e.target as HTMLElement).closest('.drop');
    if (!drop) return;
    drop.closest('.read')!.remove();
    if (boxes().length === 1) form.querySelector('.drop')?.remove();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form), hi = parseHi(String(data.get('hi'))), lists = boxes().map(scores);
    if (lists.some((list) => list.includes(undefined))) { trouble.textContent = 'Há um número que não vale. Use 1 a 19, ou X para bola levantada.'; return; }
    if (hi === null) { trouble.textContent = 'Handicap inválido. Use um número de 0 a 54 com até uma casa, como 10,4. Plus: +1,2.'; return; }
    const names = boxes().map((box, j) => String(data.get(`name${box.dataset.player}`)).trim() || (j ? `Jogador ${j + 1}` : ''));
    const scorer = String(data.get('scorer')).trim(), marker = same(scorer, names[1] ?? '') ? '' : scorer; // the second player already is the marker, unless it is somebody else
    const people: People = { me: names[0], meId: String(data.get('number')).trim(), marks: names[1] ?? '', marker, markerId: id(scorer), third: names[2] ?? '', fourth: names[3] ?? '', email: '' };
    const round = newRound(String(data.get('date')), data.get('tee') as Tee, hi);
    round.people = people;
    lists.forEach((list, j) => list.forEach((s, i) => { if (j) setTheirs(round, j - 1, i, s ?? null); else round.scores[i] = s ?? null; }));
    try { await saveRound(round); } catch { trouble.textContent = 'Não consegui salvar neste celular. Tente de novo.'; return; }
    await keepPhoto(round.id, photo).catch(() => {}); // without it the card still goes, only written
    URL.revokeObjectURL(picture);
    location.hash = `#/r/${round.id}/cartao`;
  });
}
