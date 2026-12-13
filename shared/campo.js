// The whole course as a menu, shared by the GPS app (imported) and the yardage book (pasted in by livrinho/tela.py): a tap goes to the closest hole.
const courseCss = `
.course { display: block; width: 100%; height: auto; border-radius: 12px; cursor: pointer; font-family: system-ui, sans-serif; -webkit-tap-highlight-color: transparent; }
.course [data-hole] { outline: none; }
.course [data-hole] circle { fill: #0f3d2e; stroke: #fff; stroke-width: .5; }
.course [data-hole] text { fill: #fff; font-size: 4.9px; font-weight: 800; text-anchor: middle; }
.course .now circle { fill: #f07f1e; }
.course .now text { fill: #000; }
.course [data-hole]:focus-visible circle { stroke: #000; stroke-width: 1.2; }
.course .here { fill: #1d6fe0; stroke: #fff; stroke-width: .8; }
`;

/** The hole whose line of play is closest to a point of the drawing, or 0 when nothing is within `reach`. */
export function closestHole(routes, [x, y], reach) {
  let best = 0, least = reach;
  routes.forEach((route, i) => route.slice(1).forEach(([bx, by], k) => {
    const [ax, ay] = route[k], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const far = Math.hypot(ax + t * dx - x, ay + t * dy - y);
    if (far < least) { least = far; best = i + 1; }
  }));
  return best;
}

/** A position on the drawing, or undefined when it is outside. */
export function onCourse(map, lat, lon) {
  const world = 256 * 2 ** map.z, x = (((lon + 180) / 360) * world - map.x0) * map.k, y = (((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * world - map.y0) * map.k;
  return x >= 0 && x <= map.width && y >= 0 && y <= map.height ? [x, y] : undefined;
}

/** Draws the course inside `box`; `pick` gets the number of the hole touched. `mark` paints the hole one is at, `here` the blue dot. */
export function courseMenu(box, map, pick) {
  if (!document.getElementById('course-css')) { const style = document.createElement('style'); style.id = 'course-css'; style.textContent = courseCss; document.head.append(style); }
  box.innerHTML = `<svg class="course" viewBox="0 0 ${map.width} ${map.height}" role="group" aria-label="Mapa do campo: toque num buraco">${map.svg}</svg>`;
  const svg = box.firstElementChild, number = (e) => Number(e.target.closest('[data-hole]')?.dataset.hole ?? 0);
  svg.addEventListener('click', (e) => {
    const r = svg.getBoundingClientRect(), px = map.width / r.width;
    const hole = number(e) || closestHole(map.routes, [(e.clientX - r.left) * px, (e.clientY - r.top) * px], 28 * px);
    if (hole) pick(hole);
  });
  svg.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && number(e)) { e.preventDefault(); pick(number(e)); } });
  return {
    mark(hole) { svg.querySelectorAll('[data-hole]').forEach((g) => { const now = Number(g.dataset.hole) === hole; g.classList.toggle('now', now); g.toggleAttribute('aria-current', now); }); },
    here(point) { svg.querySelector('.here')?.remove(); if (point) svg.insertAdjacentHTML('beforeend', `<circle class="here" cx="${point[0]}" cy="${point[1]}" r="2.4"/>`); },
  };
}

/** Says whether every one of `files` is kept on this phone, and looks again while they are still coming. */
export async function offline(line, files, tries = 20) {
  const kept = async () => !!(await navigator.serviceWorker?.getRegistration())?.active && (await Promise.all(files.map((f) => caches.match(f, { ignoreSearch: true })))).every(Boolean);
  const ready = await kept().catch(() => false);
  line.textContent = ready ? '✓ Guardado neste celular: funciona sem internet.' : tries ? 'Guardando para funcionar sem internet…' : 'Ainda não funciona sem internet. Abra com sinal antes de ir para o campo.';
  if (!ready && tries) setTimeout(() => { if (line.isConnected) void offline(line, files, tries - 1); }, 1500);
}
