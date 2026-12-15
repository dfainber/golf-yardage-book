import './style.css';
import { allRounds, getRound } from './db';
import { showCard, showHistory, showNewRound, today } from './ui/history';
import { leaveMap, showCourse, showMap } from './ui/map';
import { showPaper } from './ui/paper';
import { showHole } from './ui/score';
import { showTees } from './ui/tees';

const app = document.querySelector<HTMLElement>('#app')!;
const RESUME = 'resume', DAY = 'resume-day'; // last screen of today's round or hole map, so a killed app reopens on the same hole

const holeOf = (text?: string): number | undefined => (Number(text) >= 1 && Number(text) <= 18 ? Number(text) : undefined);

async function route(): Promise<void> {
  leaveMap();
  if (!location.hash) {
    const saved = localStorage.getItem(RESUME);
    if (saved?.startsWith('#/mapa/') && localStorage.getItem(DAY) === today()) return location.replace(saved);
    const round = saved ? await getRound(saved.split('/')[2]) : undefined;
    if (saved && round?.date === today()) return location.replace(saved);
  }

  const [, view, id, screen, tab] = location.hash.split('/');
  const round = view === 'r' ? await getRound(id) : undefined;
  if (round || view === 'mapa') { localStorage.setItem(RESUME, location.hash); localStorage.setItem(DAY, today()); }
  else localStorage.removeItem(RESUME);

  const hole = Number(screen);
  if (round && hole >= 1 && hole <= round.holes.length) tab === 'mapa' ? showMap(app, hole, round) : showHole(app, round, hole);
  else if (view === 'mapa' && Number(id) >= 1 && Number(id) <= 18) showMap(app, Number(id));
  else if (view === 'campo') showCourse(app, undefined, holeOf(id));
  else if (round && screen === 'campo') showCourse(app, round, holeOf(tab));
  else if (round) showCard(app, round);
  else if (view === 'tees') showTees(app, holeOf(id) ?? 1);
  else if (view === 'papel') await showPaper(app);
  else if (view === 'nova') await showNewRound(app);
  else await showHistory(app);
  scrollTo(0, 0);
}

const start = () =>
  route().catch((error: unknown) => {
    console.error(error);
    app.textContent = 'Não consegui abrir os dados salvos neste aparelho. Feche e abra o app de novo.';
  });

/** A new version took over (public/refresh.js): show it, but never in the middle of typing, marking or taking the photo of the card. */
async function renew(): Promise<void> {
  if (document.querySelector('dialog[open], form, .choose input')) { setTimeout(renew, 5000); return; }
  await allRounds().catch(() => {}); // waits for a score still being saved
  location.reload();
}
navigator.serviceWorker?.addEventListener('message', ({ data }) => { if (data === 'new-version') void renew(); });

addEventListener('hashchange', start);
void start();
