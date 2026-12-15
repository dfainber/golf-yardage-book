// Score card pieces shared by the GPS app (imported) and the yardage book (pasted in by livrinho/tela.py): marks, who marks whom, and the screen to type the round at the federation.
const css = `
.mark.l { position: relative; display: inline-block; width: 30px; height: 30px; margin: -3px -2px; color: transparent; font-size: 16px; line-height: 30px; text-align: center; vertical-align: middle; }
.mark.l svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; fill: none; stroke-linecap: round; stroke-linejoin: round; }
/* the card as on paper: holes across, one line per player; the two nines side by side when the phone is lying down */
.paper { display: flex; flex-direction: column; gap: 16px; margin: 12px 0; }
.paper table { flex: 1; width: 100%; margin: 0; border-collapse: collapse; table-layout: fixed; background: #fff; color: #000; text-align: center; font-variant-numeric: tabular-nums; }
.paper th, .paper td { height: 24px; padding: 0; border: 1px solid #0f3d2e40; font-size: 14px; font-weight: 500; }
.paper th:first-child { width: 54px; padding-left: 2px; overflow: hidden; text-align: left; font-size: 11px; font-weight: 700; white-space: nowrap; text-overflow: ellipsis; }
.paper .sum { width: 32px; background: #e7e8da; font-weight: 700; }
.paper thead th, .paper thead .sum { height: 44px; background: #0f3d2e; color: #fff; font-size: 12px; font-weight: 700; }
.paper thead :is(a, button) { display: grid; place-items: center; width: 100%; min-height: 44px; margin: 0; padding: 0; border: 0; border-radius: 0; background: none; color: #fff; font: 700 17px/1 system-ui, sans-serif; text-decoration: none; }
.paper .score th, .paper .score td { height: 40px; }
.paper .score td { font-size: 17px; cursor: pointer; }
.paper .mark.l { width: 27px; height: 27px; line-height: 27px; }
.paper .sum .mark.l { width: 32px; height: 32px; margin: -4px; }
.mark.d { display: inline-grid; place-items: center; width: 34px; height: 34px; box-sizing: border-box; border: 2px solid transparent; font-size: 20px; font-weight: 600; line-height: 1; }
.mark.d.under { border-color: #c2500a; border-radius: 50%; }
.mark.d.over { border-color: #0f3d2e; border-radius: 4px; }
.mark.d i { display: grid; place-items: center; width: 100%; height: 100%; box-sizing: border-box; border: inherit; border-radius: inherit; font-style: normal; }
.mark.d.x2 { padding: 1px; }
.mark.d.more { position: relative; }
.mark.d.more::after { content: '+'; position: absolute; top: -9px; right: -8px; width: 15px; height: 15px; border-radius: 50%; background: #0f3d2e; color: #fff; font-size: 14px; font-weight: 700; line-height: 14px; text-align: center; }
.paper .mark.d { width: 25px; height: 25px; border-width: 1.5px; font-size: 16px; vertical-align: middle; }
.paper .mark.d.more::after { top: -8px; right: -5px; width: 12px; height: 12px; font-size: 12px; line-height: 11px; }
@media (min-width: 640px) { .paper { flex-direction: row; gap: 8px; } .paper th:first-child { width: 64px; font-size: 12px; } }
#fed { width: min(460px, 94vw); max-height: 94dvh; overflow: auto; scroll-padding-bottom: 72px; box-sizing: border-box; margin: auto; padding: 16px; border: 0; border-radius: 20px; background: #fdf9ea; color: #0f3d2e; font: 500 16px/1.35 system-ui, sans-serif; }
#fed::backdrop { background: #0009; }
#fed h2 { margin: 0 0 8px; font-size: 20px; outline: none; }
#fed h2 + p, #fed p { margin: 8px 0; }
#fed h3 { margin: 20px 0 0; font-size: 18px; }
#fed [hidden] { display: none; }
#fed label { display: block; margin-top: 8px; font-size: 14px; font-weight: 600; }
#fed input, #fed select { display: block; width: 100%; min-height: 44px; box-sizing: border-box; margin-top: 2px; padding: 8px 12px; border: 2px solid #0f3d2e80; border-radius: 10px; background: #fff; color: #000; font: inherit; font-size: 17px; }
#fed hr { margin: 16px 0; border: 0; border-top: 2px solid #0f3d2e33; }
#fed dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 0; }
#fed dd { margin: 0; font-weight: 700; }
#fed ol { display: grid; grid-template-columns: repeat(9, 1fr); gap: 4px; margin: 12px 0; padding: 0; list-style: none; text-align: center; }
#fed li { border-radius: 6px; background: #fff; font-size: 22px; font-weight: 700; line-height: 1.3; padding-bottom: 2px; }
#fed li small { display: block; background: #0f3d2e; color: #fdf9ea; border-radius: 6px 6px 0 0; font-size: 12px; }
#fed button, #fed .go-fed { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; box-sizing: border-box; margin-top: 8px; padding: 8px; border: 2px solid #0f3d2e; border-radius: 12px; background: #fff; color: #0f3d2e; font: inherit; font-weight: 700; text-decoration: none; }
#fed .send { background: #f07f1e; border-color: #f07f1e; color: #000; font-size: 18px; }
.people { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
.people p { margin: 0; font-size: 14px; }
.people [hidden] { display: none; }
.people .both { display: grid; grid-template-columns: 1.7fr 1fr; gap: 8px; align-items: end; }
.people .even { grid-template-columns: 1fr 1fr; }
.people label, #fed .people label { display: block; margin: 0; font-size: 14px; font-weight: 600; }
.people input:not([type="radio"]) { min-height: 48px; margin-top: 2px; padding: 8px 10px; font-size: 18px; }
.people .chips, #fed .chips { display: flex; flex-wrap: wrap; gap: 6px; }
.people .chips button, #fed .chips button { width: auto; min-height: 44px; margin: 0; padding: 4px 14px; border-width: 1px; border-radius: 22px; font-size: 15px; }
.people summary { min-height: 32px; font-size: 14px; text-decoration: underline; cursor: pointer; }
.edits { display: grid; grid-template-columns: 1.4fr 1fr 1.1fr; gap: 8px; margin-top: 12px; }
.edits button { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 48px; padding: 4px; font-size: 16px; line-height: 1.15; }
.edits small { font-size: 12px; font-weight: 600; }
.picked::before { content: '▸ '; }
.many .edits, .many .stats-of { grid-column: 1 / -1; margin-top: 4px; }
.stats-of { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; margin-top: 8px; }
.stats-of div { display: grid; grid-template-columns: 44px 1fr 44px; align-items: center; text-align: center; }
.stats-of span { grid-column: span 3; font-size: 14px; font-weight: 600; }
.stats-of button { width: 44px; min-height: 44px; margin: 0; padding: 0; border: 2px solid #0f3d2e; border-radius: 12px; background: #fff; color: #0f3d2e; font: 700 24px/1 system-ui, sans-serif; }
.stats-of output { font-size: 24px !important; font-weight: 700; line-height: 1; }
@media (max-height: 500px) { .stats-of div { grid-template-columns: 1fr 44px 44px 44px; } .stats-of span { grid-column: auto; text-align: left; } }
.stat-switch { display: flex !important; align-items: center; gap: 12px; min-height: 48px; font-size: 16px; font-weight: 600; }
.stat-switch input { width: 24px !important; height: 24px; min-height: 0 !important; margin: 0; accent-color: #0f3d2e; }
.saved { min-height: 20px; margin: 6px 0 0; font-size: 14px; line-height: 20px; text-align: center; }
.saved.error { color: #b91c1c; font-size: 16px; font-weight: 700; }
#fed .shut { position: sticky; bottom: -8px; background: #0f3d2e; color: #fdf9ea; box-shadow: 0 0 0 8px #fdf9ea; }`;

/** Names come from people: never straight into HTML. */
export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const firstName = (name) => String(name ?? '').trim().split(/\s+/)[0].slice(0, 8);

/** As on paper: a box for a bogey, two for a double, two and a small + for anything worse; a circle for a birdie, two for anything better. */
export function shape(score, par) {
  if (typeof score !== 'number' || !score || score === par) return { kind: '', times: 0, more: false };
  return { kind: score < par ? 'under' : 'over', times: Math.min(2, Math.abs(score - par)), more: score - par > 2 };
}
// Scores as if written by hand, in pencil: the same strokes for the screen (SVG) and for the picture (Path2D), in a box of 30 x 30. Points of each digit from 0 to 100.
const LEAD = '#2b2b33', INK = { under: '#c8202b', over: '#1d4fa8' }; // circles in red pencil, boxes in blue
const DIGITS = {
  0: ['50,2 22,18 12,52 24,88 50,98 78,84 88,48 74,14 46,3'],
  1: ['30,24 56,2 53,50 50,99'],
  2: ['16,24 34,4 64,3 80,24 66,52 36,78 12,97 48,92 90,95'],
  3: ['18,10 48,1 76,14 70,36 42,47 72,54 84,76 62,97 32,97 12,84'],
  4: ['36,2 24,30 12,60 50,61 92,56', '70,28 66,62 62,101'],
  5: ['30,6 26,28 22,46 50,38 78,50 82,74 62,95 34,98 12,86', '30,6 56,6 84,2'],
  6: ['70,2 40,22 20,54 20,82 42,98 70,92 80,70 62,54 36,60 21,76'],
  7: ['12,8 48,7 88,3 64,44 44,100'],
  8: ['72,16 48,2 24,14 30,36 58,52 80,74 62,97 32,96 18,76 38,54 66,36 74,17'],
  9: ['78,24 54,4 26,14 20,36 42,50 70,38 79,20 76,56 66,100'],
  X: ['12,6 48,50 90,97', '86,3 50,48 10,99'],
};
const random = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 - 0.5; };
/** A soft line through the points (Catmull-Rom). */
const soft = (p) => p.slice(1).reduce((d, b, i) => { const a = p[i], o = p[i - 1] ?? a, n = p[i + 2] ?? b, f = (v) => v.toFixed(1); return `${d}C${f(a[0] + (b[0] - o[0]) / 6)} ${f(a[1] + (b[1] - o[1]) / 6)} ${f(b[0] - (n[0] - a[0]) / 6)} ${f(b[1] - (n[1] - a[1]) / 6)} ${f(b[0])} ${f(b[1])}`; }, `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`);

/** [path, width, opacity, colour] of each stroke. The same score on the same hole always comes out the same. */
export function pencil(score, { kind, times, more }, seed) {
  const r = random(seed * 7919 + 13), out = []; for (let i = 0; i < 4; i++) r();
  let ink = LEAD; const stroke = (pts, w) => { out.push([soft(pts), w, 0.88, ink]); out.push([soft(pts.map(([x, y]) => [x + r() * 0.7, y + r() * 0.7])), w * 0.55, 0.5, ink]); }; // a second, lighter pass: the grain of the lead
  const text = String(score), h = kind ? (times > 1 ? 11.5 : 12.5) : 14, w = h * (text.length > 1 ? (kind ? 0.46 : 0.52) : 0.64), gap = w * 1.22, tilt = r() * 0.14, x0 = 15 - ((text.length - 1) * gap + w) / 2 + r(), y0 = 15 - h / 2 + r();
  [...text].forEach((c, k) => DIGITS[c].forEach((s) => stroke(s.split(' ').map((p) => { const [x, y] = p.split(',').map(Number); return [x0 + k * gap + (x / 100) * w - ((y - 50) / 100) * h * tilt + r() * 0.5, y0 + (y / 100) * h + r() * 0.5]; }), 1.9)));
  if (kind) ink = INK[kind];
  for (let n = 0; n < times; n++) {
    const R = times > 1 ? 10.6 + n * 2.9 : 11.8;
    if (kind === 'under') { const start = r() * 2 - 2, wide = 1 + r() * 0.1; stroke(Array.from({ length: 14 }, (_, i) => { const a = start + (i / 13) * 6.75, q = R * (1 + (i / 13 - 0.5) * 0.08); return [15 + Math.cos(a) * q * wide + r() * 0.35, 15 + Math.sin(a) * q / wide + r() * 0.35]; }), 1.15); }
    else { const c = [[-R, -R], [R, -R], [R, R], [-R, R]].map(([x, y]) => [15 + x + r() * 1.2, 15 + y + r() * 1.2]); c.forEach((a, i) => { const b = c[(i + 1) % 4], over = 0.06 + Math.abs(r()) * 0.1, dx = b[0] - a[0], dy = b[1] - a[1]; stroke([[a[0] - dx * over * 0.5, a[1] - dy * over * 0.5], [a[0] + dx / 2 + r() * 0.7, a[1] + dy / 2 + r() * 0.7], [b[0] + dx * over, b[1] + dy * over]], 1.15); }); }
  }
  if (more) { stroke([[31.6, -5], [31.4, 2]], 1.7); stroke([[28.1, -1.4], [35, -1.6]], 1.7); }
  return out;
}
const hand = (name) => [...String(name)].reduce((n, c) => n + c.charCodeAt(0), 0) * 31; // each player's row in its own hand
/** One score, boxed or circled. The text stays under the drawing, for whoever listens to the screen. */
/** Which look the scores have: false brings back the printed one (kept in case people prefer it). */
export const look = { pencil: true };
function printed(score, par) {
  const { kind, times, more } = shape(score, par), inner = Math.max(0, times - 1);
  return `<span class="mark d ${kind} x${times}${more ? ' more' : ''}">${'<i>'.repeat(inner)}${score || ''}${'</i>'.repeat(inner)}</span>`;
}
export const mark = (score, par, seed = 0) => (!look.pencil ? printed(score, par) : score ? `<span class="mark l">${score}<svg viewBox="0 0 30 30" aria-hidden="true">${pencil(score, shape(score, par), seed).map(([d, w, o, ink]) => `<path d="${d}" stroke="${ink}" stroke-width="${w.toFixed(2)}" opacity="${o}"/>`).join('')}</svg></span>` : '');

/** A camera, filled, with the lens in the club's orange: before the label of the buttons that take a photo. */
export const camera = '<svg viewBox="0 0 30 24" width="1.4em" height="1.12em" aria-hidden="true" style="flex:none;margin-right:.45em;vertical-align:-.22em"><path fill="currentColor" opacity=".85" fill-rule="evenodd" d="M4 6h5l2-3h8l2 3h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM15 8a6 6 0 1 0 0 12a6 6 0 1 0 0-12z"/><circle cx="15" cy="14" r="3.6" fill="#f07f1e"/></svg>';

export function addCardStyle() {
  if (document.getElementById('card-style')) return;
  const style = document.createElement('style');
  style.id = 'card-style'; style.textContent = css;
  document.head.prepend(style); // each app's own rules win
}

const NOBODY = { me: '', meId: '', marks: '', marker: '', markerId: '', third: '', fourth: '', email: '' };
/** Whose scores I keep besides mine; their lists always come in this order. */
export const OTHERS = ['marks', 'third', 'fourth'];
export const othersOf = (people, theirs) => OTHERS.flatMap((key, k) => (people?.[key] ? [{ k, name: people[key], scores: theirs[k] }] : []));
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const memory = () => { try { return { last: {}, players: [], ...JSON.parse(localStorage.getItem('people')) }; } catch { return { last: {}, players: [] }; } };

/** Names of the last round, to start the next one with. */
export const lastPeople = () => ({ ...NOBODY, ...memory().last });

/** Keeps the names on this phone: the last round's, and everybody who has played, latest first. */
export function rememberPeople(people) {
  let { players } = memory();
  const add = (name, id) => { if (name) players = [{ name, id: id || players.find((p) => same(p.name, name))?.id || '' }, ...players.filter((p) => !same(p.name, name))]; };
  add(people.fourth); add(people.third); add(people.marker, people.markerId); add(people.marks, people.marker ? '' : people.markerId); add(people.me, people.meId);
  try { localStorage.setItem('people', JSON.stringify({ last: people, players: players.slice(0, 30) })); } catch { /* no storage: typed again next time */ }
}

/** Everybody remembered on this phone; `addPlayers` brings the ones of a backup, without changing who is already here. */
export const knownPlayers = () => memory().players;
export function addPlayers(list) {
  const { last, players } = memory();
  localStorage.setItem('people', JSON.stringify({ last, players: [...players, ...list.filter((p) => !players.some((q) => same(p.name, q.name)))].slice(0, 30) }));
}

const IDS = { me: 'meId', marks: 'markerId', marker: 'markerId' };
/** A name was typed or picked: its number comes along, and never stays with somebody else. */
export function rename(people, key, name, players) {
  const id = IDS[key], now = { ...people, [key]: name }, known = players.find((p) => same(p.name, name));
  if (key === 'marks' && now.marker) return now; // the number is the other person's
  if (known?.id) now[id] = known.id;
  else if (!name || players.some((p) => p.id && p.id === now[id])) now[id] = '';
  return now;
}

/** Remembered players to offer under a field: while typing, only the names or numbers that match. */
export function suggest(players, taken, typed = '') {
  const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = plain(typed.trim());
  return players.filter((p) => !taken.some((name) => same(p.name, name)) && (!q || p.id.startsWith(q) || plain(p.name).split(/\s+/).some((_, i, words) => words.slice(i).join(' ').startsWith(q)))).slice(0, 6);
}

/** Fields for the player and the marker, used by the new round and by the sending screen. */
export function peopleFields(people) {
  const field = (key, label) => `<label>${label}<input name="${key}" value="${esc(people[key])}" autocomplete="off" maxlength="40"></label>`;
  return `<div class="people">
    <div class="both">${field('me', 'Seu nome')}${field('meId', 'Nº Federação')}</div><div class="chips" data-for="me"></div>
    <div class="both">${field('marks', 'Marcador')}${field('markerId', 'Nº Federação')}</div><div class="chips" data-for="marks"></div>
    <p>Você marca o score do marcador e ele marca o seu.</p>
    <div class="both even">${field('third', '3º jogador')}${field('fourth', '4º jogador')}</div><div class="chips" data-for="third"></div>
    <details ${people.marker ? 'open' : ''}><summary>Quem marca você é outra pessoa?</summary>${field('marker', 'Nome de quem marca você (o nº acima é dele)')}</details></div>`;
}
/** `changed` gets the names, and the key when a remembered player was picked. */
export function wirePeople(root, people, changed) {
  let now = { ...NOBODY, ...people };
  const KEYS = ['me', 'meId', 'marks', 'markerId', 'marker', 'third', 'fourth'];
  const { players } = memory(), input = (key) => root.querySelector(`.people [name="${key}"]`);
  const chips = (typing) => {
    for (const key of ['me', 'marks', 'third']) {
      const here = typing && (typing === key || typing === IDS[key] || (key === 'third' && typing === 'fourth'));
      const full = key === 'third' && now.third && now.fourth && !here;
      const others = full ? [] : suggest(players, [now.me, ...OTHERS.map((k) => now[k])], here ? now[typing] : '');
      root.querySelector(`[data-for="${key}"]`).innerHTML = others.map((p) => `<button type="button" data-name="${esc(p.name)}">${esc(p.name)}</button>`).join('') + (key === 'marks' && now.marks ? '<button type="button" data-name="">Sem marcador</button>' : '') + (key === 'third' && (now.third || now.fourth) ? '<button type="button" data-name="">Sem 3º e 4º</button>' : '');
    }
  };
  let slot = 'third'; // the one being typed, or the first empty one, takes the name picked
  const show = (typing) => { for (const key of KEYS) if (key !== typing) input(key).value = now[key]; chips(typing); };
  for (const key of KEYS) {
    input(key).addEventListener('input', (e) => { if (key === 'third' || key === 'fourth') slot = key; const value = e.target.value.trim(); now = IDS[key] ? rename(now, key, value, players) : { ...now, [key]: value }; show(key); changed(now); });
  }
  root.querySelectorAll('[data-for]').forEach((list) => list.addEventListener('click', (e) => {
    const name = e.target.closest('[data-name]')?.dataset.name, key = list.dataset.for;
    if (name === undefined) return;
    if (key === 'third') { now = name ? { ...now, [slot]: name } : { ...now, third: '', fourth: '' }; }
    else now = rename(name ? now : { ...now, marker: '' }, key, name, players);
    slot = now.third ? 'fourth' : 'third';
    show(); changed(now, key);
  }));
  if (now.third) slot = 'fourth';
  chips();
}

/** null with a picked-up ball (X): those holes have no gross total. */
export const sum = (list) => (list.includes('X') ? null : list.reduce((a, b) => a + (b || 0), 0));

/** One line of the card: a player's scores, or numbers such as par and index (`adds` false: no sum). */
export const scoreRow = (label, scores, par) => ({ label, score: true, values: scores, cells: scores.map((s, i) => mark(s, par[i], hand(label) + i)), adds: true });
export const numberRow = (label, values, adds = true) => ({ label, values, cells: values.map((v) => v ?? ''), adds });
/** The card as on paper. `hole(i)` is the link or button over each column. */
export function paperCard(rows, hole) {
  const total = (r, from) => { const n = (r.adds && sum(r.values.slice(from, from + 9))) || ''; return r.score && look.pencil ? mark(n, n, hand(r.label) + from + 18) : n; };
  const nine = (name, from) => `<table><thead><tr><th scope="col">Buraco</th>${[...Array(9).keys()].map((k) => `<th scope="col">${hole(from + k)}</th>`).join('')}<th scope="col" class="sum">${name}</th></tr></thead><tbody>${rows.map((r) => `<tr${r.score ? ' class="score"' : ''}><th scope="row">${esc(r.label)}</th>${r.cells.slice(from, from + 9).map((c, k) => `<td data-hole="${from + k}">${c}</td>`).join('')}<td class="sum">${total(r, from)}</td></tr>`).join('')}</tbody></table>`;
  return `<div class="paper">${nine('Ida', 0)}${nine('Volta', 9)}</div>`;
}

const person = (name, id) => `${name || '–'}${id ? ` (nº ${id})` : ''}`;
/** The card of one player: 'me' or one of OTHERS; anything else is everybody's. The handicap is mine and does not go with the others. */
export function cardOf(card, key) {
  const { people, theirs } = card, k = OTHERS.indexOf(key);
  if (key === 'me') return { ...card, people: { ...people, marks: '', third: '', fourth: '', marker: people.marker || people.marks } };
  if (k < 0 || !people[key]) return card;
  const marked = key === 'marks', id = marked && !people.marker ? people.markerId : memory().players.find((p) => same(p.name, people[key]))?.id;
  return { ...card, handicap: '', mine: theirs[k], people: { ...NOBODY, me: people[key], meId: id || '', marker: marked ? people.me : '', markerId: marked ? people.meId : '' } };
}

/** The card as text, for the e-mail: one line per hole, with everybody's score. */
export function cardText({ club, date, tee, par, handicap, mine, theirs, people }) {
  const players = [{ name: people.me, scores: mine }, ...othersOf(people, theirs)], alone = players.length === 1;
  const line = (label, value) => `${label}: ${players.map((p) => `${alone ? '' : `${firstName(p.name) || 'Jogador'} `}${value(p.scores) || '-'}`).join(', ')}`;
  const nine = (name, from) => [...par.slice(from, from + 9).map((n, k) => line(`Buraco ${from + k + 1} (par ${n})`, (list) => list[from + k])), line(name, (list) => sum(list.slice(from, from + 9))), ''];
  return [club.name, `Data: ${date}`, `Tee: ${tee}`, ...(handicap ? [handicap] : []), 'Volta para Handicap: Sim', `Jogador: ${person(people.me, people.meId)}`, `Marcador: ${person(people.marker || people.marks, people.markerId)}`, '',
    ...nine('Ida', 0), ...nine('Volta', 9), line('Total', sum)].join('\n');
}

/** The whole card as a picture: to send to the marker or attach at the federation. */
export function cardImage({ club, date, tee, par, si, handicap, mine, theirs, people }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = 1600, rows = 1 + othersOf(people, theirs).length, H = 520 + rows * 84;
  c.width = W; c.height = H;
  const font = (size, weight = 600) => { g.font = `${weight} ${size}px system-ui, sans-serif`; };
  const write = (text, x, y, size, color = '#0f3d2e', align = 'center', weight = 600, max) => { font(size, weight); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, x, y, max); };
  g.fillStyle = '#fdf9ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#0f3d2e'; g.fillRect(0, 0, W, 110);
  write(club.name.toUpperCase(), 45, 55, 40, '#f07f1e', 'left', 700); write(`${date} · tee ${tee}`, W - 45, handicap ? 38 : 55, 32, '#fdf9ea', 'right'); if (handicap) write(handicap, W - 45, 80, 26, '#fdf9ea', 'right');
  const X = [45, 275]; // left edges: label, 9 holes, out, 9 holes, in, total
  for (let k = 0; k < 21; k++) X.push(X[k + 1] + (k === 9 || k === 19 ? 76 : k === 20 ? 84 : 58));
  const mid = (k) => (X[k + 1] + X[k + 2]) / 2; // k: 0-8 out, 9 = out total, 10-18 in, 19 = in total, 20 = total
  const line = (label, cells, y, h, paint, adds = true) => {
    write(label, X[0] + 10, y + h / 2, 26, '#0f3d2e', 'left', 700, 210);
    const all = [...cells.slice(0, 9), (adds && sum(cells.slice(0, 9))) || '', ...cells.slice(9), (adds && sum(cells.slice(9))) || '', (adds && sum(cells)) || ''];
    all.forEach((v, k) => { if (k === 9 || k >= 19) { g.fillStyle = '#0f3d2e14'; g.fillRect(X[k + 1], y, X[k + 2] - X[k + 1], h); } paint(v, mid(k), y + h / 2, k); });
    g.strokeStyle = '#0f3d2e55'; g.lineWidth = 2; g.strokeRect(X[0], y, X[22] - X[0], h);
  };
  let y = 140;
  g.fillStyle = '#0f3d2e'; g.fillRect(X[0], y, X[22] - X[0], 50); write('Buraco', X[0] + 10, y + 25, 26, '#fdf9ea', 'left', 700);
  [...Array(9).keys()].map((i) => i + 1).concat('Ida', [...Array(9).keys()].map((i) => i + 10), 'Volta', 'Total').forEach((v, k) => write(v, mid(k), y + 25, 24, '#fdf9ea'));
  y += 50; const small = (v, x, cy) => write(v, x, cy, 24);
  line('Par', par, y, 50, small); y += 50; line('Índice', si, y, 50, small, false); y += 50;
  const draw = (v, s, x, cy, size, seed) => {
    g.save(); g.translate(x - size / 2, cy - size / 2); g.scale(size / 30, size / 30); g.lineCap = g.lineJoin = 'round';
    for (const [d, w, o, ink] of pencil(v, s, seed)) { g.strokeStyle = ink; g.lineWidth = w; g.globalAlpha = o; g.stroke(new Path2D(d)); }
    g.restore();
  };
  const scores = (label, list) => {
    line(label, list.map((v) => v || ''), y, 84, (v, x, cy, k) => {
      const total = k === 9 || k >= 19;
      if (!look.pencil) {
        const s = total ? { times: 0 } : shape(v, par[k < 9 ? k : k - 1]);
        write(v, x, cy, total ? 34 : 30, '#000', 'center', 700);
        g.lineWidth = 2.5; g.strokeStyle = s.kind === 'under' ? '#c2500a' : '#0f3d2e';
        for (let n = 0; n < s.times; n++) { const r = 25 - n * 5; g.beginPath(); if (s.kind === 'under') g.arc(x, cy, r, 0, 7); else g.rect(x - r, cy - r, 2 * r, 2 * r); g.stroke(); }
        if (s.more) { g.fillStyle = '#0f3d2e'; g.beginPath(); g.arc(x + 25, cy - 25, 10, 0, 7); g.fill(); write('+', x + 25, cy - 25, 20, '#fff', 'center', 700); }
        return;
      }
      if (v) draw(v, total ? shape(v, v) : shape(v, par[k < 9 ? k : k - 1]), x, cy, total ? 62 : 56, hand(firstName(label)) + k);
    });
    y += 84;
  };
  scores(people.me || 'Jogador', mine); othersOf(people, theirs).forEach((o) => scores(o.name, o.scores));
  const marker = people.marker || people.marks; y += 96;
  for (const [x, who] of [[45, `Jogador: ${people.me || ''}${people.meId ? ` (nº ${people.meId})` : ''}`], [830, `Marcador: ${marker || ''}${people.markerId ? ` (nº ${people.markerId})` : ''}`]]) { g.fillStyle = '#0f3d2e'; g.fillRect(x, y, 725, 2); write(who, x, y + 26, 24, '#0f3d2e', 'left', 600, 725); }
  write('Para conferência. O cartão oficial é o da Federação ou o do torneio.', W / 2, H - 28, 22);
  return c;
}

/** Hands a file to the phone's own share sheet, or downloads it. false when the person gave up. */
export async function sendFile(file, ...more) {
  const files = [file, ...more];
  if (navigator.canShare?.({ files })) { try { await navigator.share({ files }); return true; } catch (error) { if (error.name === 'AbortError') return false; } }
  for (const one of files) { const link = document.createElement('a'); link.href = URL.createObjectURL(one); link.download = one.name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 60000); }
  return true;
}

/** A sheet over the card. `done` runs when it closes; `leave` takes the place of closing at the button. */
function openSheetOf(title, html, done, leave) {
  addCardStyle();
  document.getElementById('fed')?.remove();
  const box = document.createElement('dialog');
  box.id = 'fed'; box.setAttribute('aria-labelledby', 'fed-title');
  box.innerHTML = `<h2 id="fed-title" tabindex="-1" autofocus>${title}</h2>${html}<button class="shut" type="button">Pronto</button>`;
  box.querySelector('.shut').addEventListener('click', () => (leave ?? (() => box.close()))());
  box.addEventListener('close', () => { box.remove(); done(); });
  document.body.append(box); box.showModal(); box.scrollTop = 0;
  return (selector) => box.querySelector(selector);
}
const holesLeft = (list) => { const n = list.filter((s) => !s).length; return n === 1 ? 'Falta 1 buraco' : n ? `Faltam ${n} buracos` : ''; };
const sendImage = (card, photo) => cardImage(card).toBlob((blob) => void sendFile(new File([blob], `cartao-${card.club.id}-${card.date.split('/').reverse().join('-')}.png`, { type: 'image/png' }), ...(photo ? [photo] : [])));

/** Scores go with the person, not with the place. `from[k]`: whose old list place k gets, null for a new one; `ask`: places where somebody new finds scores already there. */
export function seats(before, after, theirs) {
  const old = OTHERS.map((key) => before[key] || ''), now = OTHERS.map((key) => after[key] || ''), stays = now.map((name, k) => same(name, old[k]));
  const was = now.map((name, k) => (!name || stays[k] ? -1 : old.findIndex((o, j) => !stays[j] && same(o, name))));
  const from = now.map((_, k) => (was[k] >= 0 ? was[k] : was.includes(k) ? null : k));
  return { from, ask: now.flatMap((name, k) => (name && !stays[k] && was[k] < 0 && from[k] === k && theirs[k].some(Boolean) ? [k] : [])) };
}

/** Who plays and who marks whom. `save` gets the names as they change and, at the end, how to move the lists of scores if somebody changed place. */
export function openPlayers({ people, theirs, save, done }) {
  const before = { ...NOBODY, ...people }, fresh = [];
  let now = before;
  const $ = openSheetOf('Jogadores', peopleFields(now), () => {
    const from = seats(before, now, theirs).from.map((j, k) => (fresh.includes(k) ? null : j));
    save(now, from.some((j, k) => j !== k) ? (lists) => from.map((j, k) => (j === null ? lists[k].map(() => null) : lists[j])) : undefined);
    rememberPeople(now); done();
  }, () => ask(seats(before, now, theirs).ask));
  const box = $('.people').parentElement;
  const ask = ([k, ...rest]) => {
    if (k === undefined) return box.close();
    const n = theirs[k].filter(Boolean).length, old = before[OTHERS[k]], name = esc(now[OTHERS[k]]);
    box.innerHTML = `<h2 id="fed-title" tabindex="-1">De quem é o score?</h2><p>Já há <b>${n} ${n === 1 ? 'buraco marcado' : 'buracos marcados'}</b>${old ? ` para ${esc(old)}` : ' nesse lugar'}.</p>
      <button type="button" data-new="">${old ? 'Só corrigi o nome' : `São de ${name}`}: manter</button><button type="button" data-new="1">${name} é outra pessoa: começar do zero</button>`;
    box.onclick = (e) => { const b = e.target.closest('[data-new]'); if (!b) return; if (b.dataset.new) fresh.push(k); ask(rest); };
    $('h2').focus();
  };
  // a name that moves somebody's scores is saved only with them, at the end: dying halfway never leaves names and scores swapped
  wirePeople(box, now, (names) => { now = { ...names, email: now.email }; if (seats(before, now, theirs).from.every((j, k) => j === k)) save(now); });
}

/** The card as a picture or an e-mail, of everybody or of one player. */
export function openSend({ people, save, done, photo, ...rest }) {
  let now = { ...NOBODY, ...people };
  const others = othersOf(now, rest.theirs), left = holesLeft(rest.mine);
  const $ = openSheetOf('Enviar o cartão', `${left ? `<p><b>${left}</b> no seu score.</p>` : ''}${now.me ? '' : '<p>O cartão vai sem o seu nome. Para pôr, feche e toque em <b>Jogadores</b>.</p>'}
    <label class="whose" ${others.length ? '' : 'hidden'}>De quem<select name="whose"><option value="all">Todos os jogadores</option><option value="me">${now.me ? `Só ${esc(now.me)}` : 'Só o meu'}</option>${others.map((o) => `<option value="${OTHERS[o.k]}">Só ${esc(o.name)}</option>`).join('')}</select></label>
    ${rest.club.email ? `${photo ? `<button class="go-fed to-club" type="button">Enviar para o clube</button><p>Vão a foto e o cartão escrito. Escolha o seu e-mail e cole em "Para" o endereço, já copiado: <b>${esc(rest.club.email)}</b></p>` : `<a class="go-fed mail club">Enviar para o clube</a><p>Abre o seu e-mail com o cartão escrito, para ${esc(rest.club.email)}. Confira e toque em enviar.</p>`}<hr>` : ''}
    <button class="send" type="button">Enviar em imagem</button><p>${photo ? 'Vão a foto e o cartão desenhado, por ' : ''}WhatsApp, e-mail ou outro app do celular.</p>${photo ? '' : `<hr>
    <label>E-mail de outra pessoa (fica guardado)<input name="email" type="email" inputmode="email" autocomplete="off" maxlength="80" value="${esc(now.email)}"></label>
    <a class="go-fed mail">Escrever e-mail com o score</a>`}`, () => { rememberPeople(now); done(); });
  const chosen = () => cardOf({ ...rest, people: now }, $('[name=whose]').value);
  const title = ({ club, date, people: { me } }) => `Cartão ${club.name} ${date}${me ? ` - ${me}` : ''}`;
  const mail = (to, card) => `mailto:${encodeURIComponent(to).replace('%40', '@')}?subject=${encodeURIComponent(title(card))}&body=${encodeURIComponent(cardText(card).replace(/\n/g, '\r\n'))}`;
  const write = () => { const card = chosen(); for (const [a, to] of [[$('.mail:not(.club)'), now.email], [$('.mail.club'), rest.club.email]]) if (a) a.href = mail(to, card); };
  write();
  $('.to-club')?.addEventListener('click', async () => { // a mailto link takes no attachment: the photo goes by the phone's own share sheet
    const card = chosen();
    navigator.clipboard?.writeText(rest.club.email).catch(() => {});
    if (navigator.canShare?.({ files: [photo] })) return void navigator.share({ files: [photo], title: title(card), text: cardText(card) }).catch(() => {});
    await sendFile(photo); location.href = mail(rest.club.email, card); // on a computer the photo is downloaded, to attach by hand
  });
  $('[name=whose]').addEventListener('change', write);
  $('[name=email]')?.addEventListener('input', (e) => { now = { ...now, email: e.target.value.trim() }; write(); save(now); });
  $('.send').addEventListener('click', () => sendImage(chosen(), photo));
}

/** The round ready to be typed at my.cbgolfe.com.br. */
export function openFederation({ people, done, ...rest }) {
  const { club, date, tee, mine } = rest, now = { ...NOBODY, ...people }, left = holesLeft(mine), half = (from) => sum(mine.slice(from, from + 9)) || '–';
  const marker = [now.marker || now.marks, now.markerId && `nº ${now.markerId}`].filter(Boolean).join(', ');
  const $ = openSheetOf('Lançar na Federação', `<a class="go-fed" href="https://my.cbgolfe.com.br" target="_blank" rel="noopener noreferrer">Abrir my.cbgolfe.com.br</a>
    <h3>1. Antes de jogar</h3><p>Em <b>Cartões</b>, toque em <b>Registrar Novo Cartão</b>:</p>
    <dl><dt>Data</dt><dd>${esc(date)}</dd><dt>Horário</dt><dd>o da sua saída</dd><dt>Campo</dt><dd>${esc(club.name)}</dd><dt>Tee</dt><dd>${esc(tee)}</dd><dt>Buracos</dt><dd>18</dd><dt>Volta para Handicap</dt><dd>Sim</dd></dl>
    <h3>2. Marcador</h3><p class="who">${esc(marker) || 'Feche e preencha em <b>Jogadores</b>.'}</p><button class="copy-id" type="button" ${now.markerId ? '' : 'hidden'}>Copiar o nº de filiação</button>
    <h3>3. Score</h3><p>Em <b>Resultados</b>, digite buraco a buraco:</p>
    <ol>${mine.map((s, i) => `<li><small>${i + 1}</small>${s || '–'}</li>`).join('')}</ol>
    <p>${mine.some(Boolean) ? `Ida ${half(0)} + volta ${half(9)} = <b>${sum(mine) ?? '–'}</b>${left ? `. <b>${left}.</b>` : ''}` : 'Os números aparecem aqui quando você marcar o cartão.'}</p>
    ${mine.includes('X') ? '<p>X é bola levantada: confira com o clube como lançar.</p>' : ''}
    <button class="picture" type="button">Cartão em imagem, para anexar</button>
    <h3>4. Envio</h3><p>Em <b>Cartões</b>, toque em <b>Enviar</b>. Quem aprova é o clube.</p>`, done);
  $('.copy-id').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(now.markerId); $('.copy-id').textContent = 'Copiado ✓'; } catch { $('.copy-id').textContent = 'Não consegui copiar'; }
  });
  $('.picture').addEventListener('click', () => sendImage(cardOf({ ...rest, people: now }, 'me')));
}
