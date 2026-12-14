import maps from '@course/map.json';
import course from '@course/card.json';
import { toMap, yards, type HoleMap, type P } from '../geo';
import { average, countMarks, loadMarks, marksText, putMark, TEE_LIST, type Fix, type Mark } from '../tees';
import { today } from './history';

const SECONDS = 10; // standing still on the tee
const title = (s: string) => s[0].toUpperCase() + s.slice(1);

/** For whoever looks after the course: stand on each tee, touch its colour, send the list at the end. Reached only by its link, #/tees. */
export function showTees(app: HTMLElement, n: number): void {
  const h = maps.holes[n - 1] as unknown as HoleMap, hole = course.holes[n - 1];
  const prev = n === 1 ? 18 : n - 1, next = n === 18 ? 1 : n + 1;
  let here: Fix | undefined, taking: { tee: string; fixes: Fix[] } | undefined;

  app.innerHTML = `<section class="tees">
    <header><a href="#/tees/${prev}" aria-label="Buraco ${prev}">‹</a><h1><select aria-label="Escolher o buraco">${course.holes.map((_, i) => `<option value="${i + 1}"${i + 1 === n ? ' selected' : ''}></option>`).join('')}</select><small>Tees · par ${hole.par}</small></h1><a href="#/tees/${next}" aria-label="Buraco ${next}">›</a></header>
    <svg role="img" aria-label="Os tees do buraco ${n}"><image href="mapa/${String(n).padStart(2, '0')}.webp" width="${maps.width}" height="${maps.height}"/><g></g></svg>
    <p>Pare na placa do tee (sem placa, no meio dele) e toque na cor.</p>
    <div class="pair">${TEE_LIST.map(({ name, color }) => `<button data-tee="${name}"><i style="background:${color}"></i><span></span></button>`).join('')}</div>
    <p class="said" role="status"></p>
    <button class="undo" hidden>Desfazer</button>
    <button class="primary send"></button>
  </section>`;

  const svg = app.querySelector('svg')!, layer = svg.querySelector('g')!, said = app.querySelector('.said')!;
  const undo = app.querySelector<HTMLButtonElement>('.undo')!, send = app.querySelector<HTMLButtonElement>('.send')!;
  const pick = app.querySelector('select')!;
  pick.addEventListener('change', () => { location.hash = `#/tees/${pick.value}`; });
  const buttons = [...app.querySelectorAll<HTMLButtonElement>('[data-tee]')];
  const at = (f: Fix): P => toMap(h, f.lat, f.lon);

  const draw = () => {
    const marks = loadMarks(), mine = marks[n] ?? {}, all = countMarks(marks), total = TEE_LIST.length * course.holes.length;
    const pts = [...Object.values(h.tees), ...Object.values(mine).map(at).filter((p) => yards(h, p, h.tees.white) < 250)], pad = 22 / h.yd;
    const x0 = Math.min(...pts.map((p) => p[0])) - pad, x1 = Math.max(...pts.map((p) => p[0])) + pad, y0 = Math.min(...pts.map((p) => p[1])) - pad, y1 = Math.max(...pts.map((p) => p[1])) + pad;
    svg.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    const px = Math.max((x1 - x0) / (svg.clientWidth || 1), (y1 - y0) / (svg.clientHeight || 1));
    const dot = (p: P, r: number, fill: string, stroke: string, width: number) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r * px}" fill="${fill}" stroke="${stroke}" stroke-width="${width * px}"/>`;
    layer.innerHTML = TEE_LIST.map(({ name, key, color }) => {
      const old = h.tees[key as keyof typeof h.tees], mark = mine[name];
      return mark ? `<path d="M${old}L${at(mark)}" stroke="#000" stroke-width="${2 * px}"/>${dot(old, 5, color, '#000', 1)}${dot(at(mark), 11, color, '#000', 3)}` : dot(old, 7, color, '#000', 1.5);
    }).join('') + (here ? dot(at(here), 8, '#1d6fe0', '#fff', 3) : '');
    [...pick.options].forEach((o, i) => { const done = Object.keys(marks[i + 1] ?? {}).length; o.textContent = `Buraco ${i + 1}${done ? ` · ${done === TEE_LIST.length ? '✓' : `${done} de ${TEE_LIST.length}`}` : ''}`; });
    buttons.forEach((b) => {
      const name = b.dataset.tee!, mark = mine[name];
      b.disabled = !!taking;
      b.classList.toggle('done', !!mark);
      b.querySelector('span')!.textContent = taking?.tee === name ? 'Parado…' : `${title(name)}${mark ? ' ✓' : ''}`;
    });
    send.disabled = !all || !!taking;
    send.textContent = `Enviar marcas (${all} de ${total})`;
  };

  const took = ({ coords }: GeolocationPosition) => {
    here = { lat: coords.latitude, lon: coords.longitude, acc: coords.accuracy };
    taking?.fixes.push(here);
    draw();
  };
  const failed = (e: GeolocationPositionError) => { if (e.code === e.PERMISSION_DENIED && svg.isConnected) said.textContent = 'GPS bloqueado. Libere a localização para este site nas configurações do navegador.'; };
  const options = { enableHighAccuracy: true, maximumAge: 0, timeout: SECONDS * 1000 };
  const watch = navigator.geolocation.watchPosition((p) => { if (svg.isConnected) took(p); else navigator.geolocation.clearWatch(watch); }, failed, options);

  const offerUndo = (tee: string, before?: Mark) => {
    undo.hidden = false;
    undo.onclick = () => { putMark(n, tee, before); undo.hidden = true; said.textContent = `${title(tee)}: desfeito.`; draw(); };
  };

  buttons.forEach((b) => b.addEventListener('click', () => {
    const tee = b.dataset.tee!, { key } = TEE_LIST.find((t) => t.name === tee)!;
    taking = { tee, fixes: [] };
    undo.hidden = true;
    said.textContent = `${title(tee)}: fique parado ${SECONDS} segundos.`;
    navigator.geolocation.getCurrentPosition((p) => { if (svg.isConnected && taking) took(p); }, failed, options); // the watch may be asleep after the screen was off
    draw();
    setTimeout(() => {
      const fix = average(taking!.fixes), weak = taking!.fixes.length > 0;
      taking = undefined;
      if (!svg.isConnected) return; // left for another hole: nothing is kept
      if (!fix) said.textContent = weak ? `${title(tee)}: sinal de GPS fraco, não marquei. Espere um pouco e toque de novo.` : `${title(tee)}: o GPS não respondeu, não marquei. Confira se a localização está ligada e toque de novo.`;
      else {
        const before = loadMarks()[n]?.[tee], moved = Math.round(yards(h, at(fix), h.tees[key as keyof typeof h.tees]));
        try {
          putMark(n, tee, { ...fix, day: today() });
          said.textContent = `${title(tee)} marcado, a ${moved} ${moved === 1 ? 'jarda' : 'jardas'} do ponto que está no mapa.${moved > 60 ? ` É longe: confira se é mesmo o buraco ${n}.` : ''}`;
          offerUndo(tee, before);
        } catch { said.textContent = 'Não consegui guardar neste celular.'; }
      }
      draw();
    }, SECONDS * 1000);
  }));

  send.addEventListener('click', async () => {
    const text = marksText(loadMarks());
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      said.textContent = 'Lista copiada. Cole na conversa com quem lhe mandou este link.';
    } catch (e) { if ((e as Error).name !== 'AbortError') said.textContent = 'Não consegui enviar. As marcas continuam guardadas neste celular.'; }
  });
  draw();
}
