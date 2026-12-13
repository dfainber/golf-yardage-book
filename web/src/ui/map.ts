import overview from '@course/course-map.json';
import maps from '@course/map.json';
import course from '@course/card.json';
import { ahead, greenYards, hazardsAhead, middle, toMap, yards, type HoleMap, type P, type Reach } from '../geo';
import { allRounds } from '../db';
import { allNotes, holeStats, saveNote } from '../memory';
import { BASE, decimal, TEES, type Round } from '../round';
import { steppers, wireScore } from './score';
import { courseMenu, onCourse } from '../../../shared/campo.js';
import { esc, lastPeople } from '../../../shared/cartao.js';

const { width, height } = maps;
let watch: number | undefined;

// The phone turns the screen off as usual. Back on, the position is the one of the last shot: ask again at once.
let wake: (() => void) | undefined;
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake?.(); });

export function leaveMap(): void {
  wake = undefined;
  if (watch !== undefined) navigator.geolocation.clearWatch(watch);
  watch = undefined;
}

const text = (x: number, y: number, s: number | string, size: number, cls: string) =>
  `<text x="${x}" y="${y + size * 0.36}" font-size="${size}" text-anchor="middle" class="${cls}">${s}</text>`;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));

interface Box { left: number; right: number; bottom: number }
/** Tags beside the hazards, on the outer side, pushed apart and kept below whatever is `over` the map (numbers, buttons) and off the line of play. `px` is one screen pixel in map units. */
function tags(h: HoleMap, me: P, px: number, [vx, vy, vw, vh]: number[], over: Box[]): string {
  const w = 78 * px, tall = 26 * px, step = tall + 4 * px, path = ahead(h, me);
  const inside = ([x, y]: P) => x > vx && x < vx + vw && y > vy && y < vy + vh;
  const lineAt = (y: number) => { // x of the line of play at that height
    const i = Math.max(1, path.findIndex((p) => p[1] < y)), a = path[i - 1], b = path[i];
    return a[0] + (b[1] === a[1] ? 0 : clamp((y - a[1]) / (b[1] - a[1]), 0, 1) * (b[0] - a[0]));
  };
  const isRight = (r: Reach) => r.at[0] >= lineAt(r.at[1]);
  const found = hazardsAhead(h, me).filter((r) => inside(r.at)).sort((a, b) => a.at[1] - b.at[1]);
  const leaders: string[] = [], labels: string[] = []; // every label over every leader
  for (const right of [true, false]) {
    const put = found.filter((r) => isRight(r) === right).map((r) => ({ r, y: r.at[1] }));
    for (let i = put.length - 1, y = vy + vh; i >= 0; i--) y = put[i].y = Math.min(put[i].y, y - step); // up from the bottom
    let last = vy;
    for (const { r, y: wanted } of put) { // then down from what is over the map
      const beside = (y: number) => { // off the line all along the height of the tag
        const line = [y - tall / 2, y, y + tall / 2].map(lineAt), gap = 8 * px;
        return clamp(right ? Math.max(r.at[0] + 18 * px, Math.max(...line) + gap) : Math.min(r.at[0] - 18 * px, Math.min(...line) - gap) - w, vx + 6 * px, vx + vw - w - 6 * px);
      };
      let y = Math.max(wanted, vy + tall, last + step), x = beside(y);
      for (const o of [...over].sort((a, b) => a.bottom - b.bottom)) if (x < o.right && x + w > o.left && y - tall / 2 < o.bottom + 6 * px) x = beside(y = o.bottom + tall / 2 + 6 * px);
      last = y;
      const label = r.far - r.near > 120 ? `${Math.round(r.near)}+` : `${Math.round(r.near)}–${Math.round(r.far)}`;
      leaders.push(`<path d="M${r.at}L${right ? x : x + w} ${y}" class="leader" stroke-width="${1.5 * px}"/>`);
      labels.push(`<rect x="${x}" y="${y - tall / 2}" width="${w}" height="${tall}" rx="${6 * px}" class="tag ${r.kind}" stroke-width="${px}"/>${text(x + w / 2, y, label, 17 * px, r.kind)}`);
    }
  }
  return [...leaders, ...labels].join('');
}

/** Clean view: only the map and the numbers, and the browser's own bars gone too where it allows (not on the iPhone: there, only from the icon). */
const inBrowser = matchMedia('(display-mode: browser)').matches;
function clean(on: boolean): void {
  document.body.classList.toggle('clean', on);
  const button = document.querySelector('.full');
  if (button) { button.textContent = on ? '✕' : '⛶'; button.setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Tela cheia'); }
  if (on && inBrowser && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  if (!on && document.fullscreenElement) void document.exitFullscreen();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) clean(false); }); // left with the phone's back gesture

/** All 18 holes: a tap opens the map of a hole. `from` is the hole one came from. */
export function showCourse(app: HTMLElement, round?: Round, from?: number): void {
  const link = (n: number) => (round ? `#/r/${round.id}/${n}/mapa` : `#/mapa/${n}`);
  const [back, label] = from ? [link(from), `Buraco ${from}`] : round ? [`#/r/${round.id}/cartao`, 'Cartão'] : ['#/', 'Início'];
  app.innerHTML = `<header class="links"><a class="back" href="${back}">‹ ${label}</a></header><h1>O campo</h1><div class="whole"></div><p class="hint">Toque num buraco para abrir o mapa dele.</p><p class="hint" id="where" role="status"></p>`;
  const menu = courseMenu(app.querySelector('.whole')!, overview, (n) => { location.hash = link(n); }), say = (s: string) => { app.querySelector('#where')!.textContent = s; };
  if (from) menu.mark(from);
  if (!('geolocation' in navigator)) return;
  watch = navigator.geolocation.watchPosition(({ coords }) => {
    const here = onCourse(overview, coords.latitude, coords.longitude);
    menu.here(here);
    say(here ? 'O ponto azul é você.' : 'Você está fora do campo.');
  }, (error) => say(error.code === error.PERMISSION_DENIED ? 'GPS bloqueado: sem o ponto azul.' : 'Sem sinal de GPS.'), { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}

export function showMap(app: HTMLElement, n: number, round?: Round): void {
  const h = maps.holes[n - 1] as unknown as HoleMap, hole = course.holes[n - 1], tee = round?.tee ?? BASE, i = n - 1;
  const link = (k: number) => (round ? `#/r/${round.id}/${k}/mapa` : `#/mapa/${k}`), prev = n === 1 ? 18 : n - 1, next = n === 18 ? 1 : n + 1;
  const fromTee = `tee ${TEES[tee].toLowerCase()}`, mid = middle(h);
  let me: P = h.tees[tee], onHole = false, lost = false, heard = 0, target: P | undefined, view = [0, 0, width, height];

  app.innerHTML = `
    <section class="map">
      <svg role="img" aria-label="Mapa do buraco ${n}. Toque ou arraste para medir até um ponto."><image href="mapa/${String(n).padStart(2, '0')}.webp" width="${width}" height="${height}"/><g></g></svg>
      <div class="top"><a href="${round ? `#/r/${round.id}/cartao` : '#/'}">‹ ${round ? 'Cartão' : 'Início'}</a><button class="full"></button></div>
      <div class="green"><dl></dl><p class="gps" role="status"></p></div>
      <button class="clear" hidden>Limpar ✕</button>
      ${import.meta.env.DEV ? '<label class="sim">Simular caminhada <input type="range" min="0" max="100" value="0"></label>' : ''}
      <button class="memory"></button>
      <nav class="bar">
        <a href="${link(prev)}" aria-label="Buraco ${prev}">‹</a>
        <h1><a class="pick" href="${round ? `#/r/${round.id}/campo/${n}` : `#/campo/${n}`}" aria-label="Buraco ${n}. Escolher outro no mapa do campo">${n}</a><small>Par ${hole.par}<br>Índice ${hole.si}<br>${hole.yards[tee]} jd</small></h1>
        ${round ? '<button class="open"></button>' : '<span></span>'}
        <a href="${link(next)}" aria-label="Buraco ${next}">›</a>
      </nav>
      ${round ? `<dialog class="sheet" aria-label="Score do buraco ${n}"><h2>Buraco ${n} · par ${hole.par}</h2><div class="steppers"></div>
        <p class="saved" role="status"></p>
        <div class="pair"><button class="close">Voltar ao mapa</button><a class="button primary" href="${link(next)}">Buraco ${next} ›</a></div></dialog>` : ''}
      <dialog class="sheet note" aria-label="Memória do buraco ${n}"><h2>Buraco ${n}</h2><p class="stats"></p>
        <label>Sua anotação<textarea maxlength="200" rows="4" placeholder="Ex.: sair pela esquerda; atrás do green é fora"></textarea></label>
        <p class="error" role="alert"></p>
        <button class="primary done">Pronto</button></dialog>
    </section>`;

  const svg = app.querySelector('svg')!, layer = svg.querySelector('g')!;
  const panel = app.querySelector('.green')!, numbers = panel.querySelector('dl')!, gps = panel.querySelector('.gps')!, clear = app.querySelector<HTMLButtonElement>('.clear')!;

  const draw = () => {
    if (!svg.clientHeight) return;
    const aspect = svg.clientWidth / svg.clientHeight, g = greenYards(h, me);
    const near = (onHole || lost) && g.mid < 220; // close to the green the whole hole is useless: frame the player and the green
    const xs = (near ? [me, mid] : [me, ...h.line, ...h.green]).map((p) => p[0]), left = Math.min(...xs), right = Math.max(...xs);
    const tall = near ? Math.max(Math.abs(me[1] - mid[1]) * 1.5, 70 / h.yd) : height;
    const vw = Math.max(Math.min(tall, height) * aspect, right - left + 8 + (near ? 40 / h.yd : 0)), vh = vw / aspect;
    const fit = (centre: number, size: number, max: number) => (size >= max ? (max - size) / 2 : clamp(centre - size / 2, 0, max - size));
    view = [fit((left + right) / 2, vw, width), fit(near ? (me[1] + mid[1]) / 2 : height / 2, vh, height), vw, vh];
    svg.setAttribute('viewBox', view.join(' '));

    const px = vw / svg.clientWidth, path = target ? [me, target, mid] : ahead(h, me), d = `M${path.map((p) => p.join(' ')).join('L')}`;
    const pill = (a: P, b: P, cls: string) => {
      const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
      return `<rect x="${x - 29 * px}" y="${y - 17 * px}" width="${58 * px}" height="${34 * px}" rx="${17 * px}" class="pill ${cls}"/>${text(x, y, Math.round(yards(h, a, b)), 23 * px, cls)}`;
    };
    panel.classList.toggle('left', mid[0] > view[0] + vw * 0.55); // never over the green
    numbers.innerHTML = ([['Fundo', g.back, ''], ['Meio', g.mid, 'mid'], ['Frente', g.front, '']] as const).map(([k, v, c]) => `<div class="${c}"><dt>${k}</dt><dd>${v && !lost ? Math.round(v) : '—'}</dd></div>`).join('');
    clear.hidden = !target;
    const page = svg.getBoundingClientRect(), taken = [panel, ...app.querySelectorAll('.top > *')].map((e) => e.getBoundingClientRect())
      .map((box) => ({ left: view[0] + (box.left - page.left) * px, right: view[0] + (box.right - page.left) * px, bottom: view[1] + (box.bottom - page.top) * px }));
    layer.innerHTML = `<path d="${d}" class="halo" stroke-width="${5 * px}"/><path d="${d}" class="play" stroke-width="${2.5 * px}"/>
      <path d="M${mid}v${-30 * px}l${18 * px} ${6 * px} ${-18 * px} ${6 * px}" class="flag" stroke-width="${1.5 * px}"/>
      ${target ? `<circle cx="${target[0]}" cy="${target[1]}" r="${25 * px}" class="target-edge" stroke-width="${7 * px}"/><circle cx="${target[0]}" cy="${target[1]}" r="${25 * px}" class="target" stroke-width="${4 * px}"/><circle cx="${target[0]}" cy="${target[1]}" r="${2.5 * px}"/>
        ${lost ? '' : pill(me, target, 'you')}${pill(target, mid, 'left')}` : lost ? '' : tags(h, me, px, view, taken)}
      <circle cx="${me[0]}" cy="${me[1]}" r="${9 * px}" class="me${onHole ? ' live' : ''}" stroke-width="${3 * px}"/>`;
  };

  const say = (message: string, cls = '') => { gps.innerHTML = message; gps.className = `gps ${cls}`; draw(); }; // `message` is always ours
  /** No position to trust. Whoever was already out on the hole gets no numbers, rather than old ones or the tee's. */
  const without = (why: string) => {
    lost ||= onHole; onHole = false;
    say(lost ? `${why}<br>sem distância` : `${why}<br>${fromTee}`, 'bad');
  };
  const place = (p: P, accuracy: number) => {
    const here = p[0] > -8 && p[0] < width + 8 && p[1] > -8 && p[1] < height + 8;
    heard = Date.now();
    if (here && accuracy > 50) return without('GPS fraco');
    onHole = here; lost = false;
    me = onHole ? p : h.tees[tee];
    if (onHole) say(`GPS ±${Math.round(accuracy)} m`, accuracy > 15 ? 'bad' : 'live');
    else say(`do ${fromTee}`);
  };

  // tap puts the target, drag moves it, tap on it takes it away
  let grabbed = false, moved = false;
  const at = (event: PointerEvent): P => {
    const box = svg.getBoundingClientRect();
    return [view[0] + ((event.clientX - box.left) / box.width) * view[2], view[1] + ((event.clientY - box.top) / box.height) * view[3]];
  };
  svg.addEventListener('pointerdown', (event) => {
    const p = at(event);
    grabbed = !!target && Math.hypot(p[0] - target[0], p[1] - target[1]) < 32 * (view[2] / svg.clientWidth);
    moved = false;
    svg.setPointerCapture(event.pointerId);
    if (!grabbed) { target = p; draw(); }
  });
  svg.addEventListener('pointermove', (event) => {
    if (!svg.hasPointerCapture(event.pointerId)) return;
    const p = at(event);
    if (!moved && target && Math.hypot(p[0] - target[0], p[1] - target[1]) < 8 * (view[2] / svg.clientWidth)) return; // a shaky finger is not a drag
    moved = true; target = p; draw();
  });
  svg.addEventListener('pointerup', () => { if (grabbed && !moved) { target = undefined; draw(); } });

  const memory = app.querySelector<HTMLButtonElement>('.memory')!, noteSheet = app.querySelector<HTMLDialogElement>('.note')!, note = noteSheet.querySelector('textarea')!;
  let stats: ReturnType<typeof holeStats>;
  const remember = () => {
    const mine = allNotes()[n] ?? '', over = stats ? stats.average - hole.par : 0;
    memory.innerHTML = stats || mine
      ? `${stats ? `<b>Sua média ${decimal(stats.average)}</b>` : ''}${stats && mine ? ' · ' : ''}${esc(mine)}`
      : '+ Anotação deste buraco';
    noteSheet.querySelector('.stats')!.innerHTML = stats
      ? `Sua média: <b>${decimal(stats.average)}</b> (${over > 0.05 ? '+' : over < -0.05 ? '−' : ''}${decimal(Math.abs(over))} do par) · melhor: <b>${stats.best}</b> · ${stats.count} ${stats.count === 1 ? 'rodada' : 'rodadas'}`
      : 'Sua média aparece aqui depois da primeira rodada.';
  };
  remember();
  allRounds().then((rounds) => { stats = holeStats(rounds, i, round?.people?.me || lastPeople().me, round?.id); remember(); }, () => { /* the map works without it */ });
  memory.addEventListener('click', () => { note.value = allNotes()[n] ?? ''; noteSheet.showModal(); });
  note.addEventListener('input', () => {
    const error = noteSheet.querySelector('.error')!;
    try { saveNote(n, note.value); error.textContent = ''; } catch { error.textContent = 'Não consegui salvar a anotação neste aparelho.'; }
    remember();
  });
  noteSheet.querySelector('.done')!.addEventListener('click', () => noteSheet.close());
  noteSheet.addEventListener('click', (event) => { if (event.target === noteSheet && event.clientY < noteSheet.getBoundingClientRect().top) noteSheet.close(); });

  if (round) {
    const sheet = app.querySelector<HTMLDialogElement>('.sheet:not(.note)')!, open = app.querySelector('.open')!;
    const score = () => {
      const s = round.scores[i];
      open.innerHTML = s === null ? 'Marcar<br>score' : `<b>${s}</b>`;
      open.setAttribute('aria-label', s === null ? 'Marcar score' : `Score ${s}. Toque para mudar`);
      sheet.querySelector('.steppers')!.outerHTML = steppers(round, i);
      wireScore(sheet, round, i, score);
    };
    score();
    open.addEventListener('click', () => sheet.showModal());
    sheet.querySelector('.close')!.addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', (event) => { if (event.clientY < sheet.getBoundingClientRect().top) sheet.close(); }); // tap on the map behind
  }

  app.querySelector('.full')!.addEventListener('click', () => clean(!document.body.classList.contains('clean')));
  clean(document.body.classList.contains('clean'));
  clear.addEventListener('click', () => { target = undefined; draw(); });
  say(`buscando GPS<br>${fromTee}`);
  new ResizeObserver(draw).observe(svg);

  app.querySelector<HTMLInputElement>('.sim input')?.addEventListener('input', (event) => {
    leaveMap();
    const path = [h.tees[tee], ...h.line], legs = path.slice(1).map((p, k) => yards(h, path[k], p));
    let go = (Number((event.target as HTMLInputElement).value) / 100) * legs.reduce((a, b) => a + b, 0), k = 0;
    while (k < legs.length - 1 && go > legs[k]) go -= legs[k++];
    const t = go / legs[k];
    place([path[k][0] + t * (path[k + 1][0] - path[k][0]), path[k][1] + t * (path[k + 1][1] - path[k][1])], 4);
  });

  if (!('geolocation' in navigator)) return say(`sem GPS<br>${fromTee}`, 'bad');
  const listen = () => {
    if (watch !== undefined) navigator.geolocation.clearWatch(watch);
    watch = navigator.geolocation.watchPosition(
      ({ coords }) => place(toMap(h, coords.latitude, coords.longitude), coords.accuracy),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) without('GPS bloqueado');
        else if (!onHole) without('sem sinal'); // with a position, its age decides, below
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 },
    );
  };
  wake = () => {
    if (onHole) without('buscando GPS');
    listen();
  };
  listen();
  // Standing still, some phones stop reporting: ask again, and give the position up only if nothing comes.
  const ageing = setInterval(() => {
    if (!svg.isConnected) return clearInterval(ageing);
    const age = Date.now() - heard;
    if (!onHole || watch === undefined || age < 20_000) return;
    if (age > 40_000) without('sem sinal'); else listen();
  }, 5000);
}
