import './style.css';
import { getRound } from './db';
import { showCard, showHistory, showNewRound, today } from './ui/history';
import { leaveMap, showCourse, showMap } from './ui/map';
import { showHole } from './ui/score';

const app = document.querySelector<HTMLElement>('#app')!;
const RESUME = 'resume'; // last round screen, so a killed app reopens on the same hole

const holeOf = (text?: string): number | undefined => (Number(text) >= 1 && Number(text) <= 18 ? Number(text) : undefined);

async function route(): Promise<void> {
  leaveMap();
  if (!location.hash) {
    const saved = localStorage.getItem(RESUME);
    const round = saved ? await getRound(saved.split('/')[2]) : undefined;
    if (saved && round?.date === today()) return location.replace(saved);
  }

  const [, view, id, screen, tab] = location.hash.split('/');
  const round = view === 'r' ? await getRound(id) : undefined;
  if (round) localStorage.setItem(RESUME, location.hash);
  else localStorage.removeItem(RESUME);

  const hole = Number(screen);
  if (round && hole >= 1 && hole <= round.holes.length) tab === 'mapa' ? showMap(app, hole, round) : showHole(app, round, hole);
  else if (view === 'mapa' && Number(id) >= 1 && Number(id) <= 18) showMap(app, Number(id));
  else if (view === 'campo') showCourse(app, undefined, holeOf(id));
  else if (round && screen === 'campo') showCourse(app, round, holeOf(tab));
  else if (round) showCard(app, round);
  else if (view === 'nova') await showNewRound(app);
  else await showHistory(app);
  scrollTo(0, 0);
}

const start = () =>
  route().catch((error: unknown) => {
    console.error(error);
    app.textContent = 'Não consegui abrir os dados salvos neste aparelho. Feche e abra o app de novo.';
  });

addEventListener('hashchange', start);
void start();
