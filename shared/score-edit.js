// What both apps do when a score is marked: change one value at a time, say whether it was saved, undo, and the optional putts and penalties.

/** Changes one value of a card. With `expected`, only when it is still that one: an undo never wipes a later change. */
export function editCell(card, read, write, change, expected) {
  const previous = read(card);
  if (expected !== undefined && previous !== expected) return undefined;
  const value = change(previous);
  if (value === previous) return undefined;
  write(card, value);
  return { previous, value };
}

/** The line under the score and its undo button. Both stay until the next change, and the text says which hole it is about. */
export function scoreFeedback() {
  let root, text = '', failed = false, undo;
  const paint = () => {
    if (!root) return;
    const line = root.querySelector('.saved'), button = root.querySelector('[data-undo]');
    line.textContent = text; line.classList.toggle('error', failed);
    button.disabled = !undo;
  };
  return {
    connect(where) {
      root = where;
      root.querySelector('[data-undo]').onclick = () => { const back = undo; undo = undefined; paint(); back?.(); };
      paint();
    },
    saved(message, back) { text = message; failed = false; undo = back; paint(); },
    failed(message) { text = message; failed = true; paint(); },
  };
}

/** What can be done to the score of `who`, the last player touched; `name` only when there is more than one. */
export const editButtons = (who, score, name) => {
  const whose = name ? `<small>${name}</small>` : '';
  return `<div class="edits"><button type="button" data-do="pickup" data-who="${who}" aria-pressed="${score === 'X'}">Bola levantada${whose}</button><button type="button" data-do="clear" data-who="${who}" ${score ? '' : 'disabled'}>Limpar${whose}</button><button type="button" data-undo disabled>Desfazer</button></div>`;
};

// Putts and penalty strokes: mine only, off until asked for, and never added to the score.
const STATS = { putts: 'Putts', penalties: 'Penalidades' };
export const statsOn = () => { try { return localStorage.getItem('stats') === '1'; } catch { return false; } };
const none = () => Array(18).fill(null);
export const newStats = () => ({ putts: none(), penalties: none() });
export function readStats(value) {
  if (!value || typeof value !== 'object') return undefined;
  const read = (list) => none().map((_, i) => (Number.isInteger(list?.[i]) && list[i] >= 0 && list[i] <= 19 ? list[i] : null));
  return { putts: read(value.putts), penalties: read(value.penalties) };
}
/** Zero is an answer, so below zero is "not written down". */
export const stepStat = (value, by) => (by > 0 ? Math.min(19, (value ?? 0) + 1) : value === null ? 0 : value ? value - 1 : null);
export const statRows = (stats, i) => (statsOn() ? `<div class="stats-of">${Object.entries(STATS).map(([key, label]) =>
  `<div><span>${label}</span><button type="button" data-stat="${key}" data-by="-1" aria-label="${label}: menos um">−</button><output aria-live="polite">${stats?.[key][i] ?? '–'}</output><button type="button" data-stat="${key}" data-by="1" aria-label="${label}: mais um">+</button></div>`).join('')}</div>` : '');
export const statSwitch = () => `<label class="stat-switch"><input type="checkbox" ${statsOn() ? 'checked' : ''}> Anotar meus putts e penalidades</label>`;
/** Lines of the card. */
export const statLists = (stats) => (statsOn() ? [['Putts', (stats ?? newStats()).putts], ['Penal.', (stats ?? newStats()).penalties]] : []);
/** Off only hides: what was written stays. */
export const wireStatSwitch = (root, changed) => root.querySelector('.stat-switch input').addEventListener('change', (e) => {
  try { localStorage.setItem('stats', e.target.checked ? '1' : '0'); } catch { e.target.checked = false; }
  changed?.();
});
