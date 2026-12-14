import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// everything about the course is in courses/<name>; tsconfig.json points the types at one of them
const course = new URL(`../courses/${process.env.COURSE ?? 'guariroba'}/`, import.meta.url);
const club = JSON.parse(readFileSync(new URL('club.json', course), 'utf8'));
const drawn = readFileSync(new URL('public/mapa/course.txt', import.meta.url), 'utf8').trim();
if (drawn !== club.id) throw new Error(`public/mapa is of ${drawn}, not ${club.id}: run livrinho/app.py and icone_gps.py`);

/** The source is written in the colours of shared/colors.json; each is changed for the club's own. livrinho/holes.py does the same. */
const shades: Record<string, string[]> = JSON.parse(readFileSync(new URL('../shared/colors.json', import.meta.url), 'utf8'));
const own = new Map(Object.entries(shades).flatMap(([name, all]) => (club.colors[name] === all[0] ? [] : all.map((c): [string, string] => [c, club.colors[name]]))));
const skin = (text: string): string => (own.size ? text.replace(new RegExp([...own.keys()].join('|'), 'g'), (c) => own.get(c)!) : text);
const clubColors: Plugin = {
  name: 'club-colors',
  enforce: 'pre',
  transform: (code, id) => (own.size && /[\\/](src|shared)[\\/][^?]*\.(ts|js|css)(\?|$)/.test(id) ? { code: skin(code), map: null } : undefined),
  transformIndexHtml: { order: 'post', handler: skin },
};

/** The install card of shared/instalar.html on the home page, and alone with a log at /teste/. */
function installCard(): Plugin {
  const fill: Record<string, string> = {
    NAME: `${club.short} GPS`,
    TEXT: 'Distâncias pelo GPS e cartão de score. Instale no celular: abre em tela cheia e funciona sem internet no campo.',
    LATER: 'Usar sem instalar',
    EXTRA: '',
    WHEN: "!location.search.includes('rodadas') && !location.hash.startsWith('#/tees')", // also when the tab comes back to an open round; not over the rounds, when the book asks for them, nor for who only marks the tees
    REGISTER: '', // vite-plugin-pwa does it
  };
  const card = () => readFileSync(new URL('../shared/instalar.html', import.meta.url), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, key: string) => fill[key]);
  const head = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Teste de instalação</title><link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><script src="/registerSW.js" defer></script>';
  return {
    name: 'install-card',
    transformIndexHtml: (html) => html.replace('<!--install-->', card).replaceAll('{{GPS}}', `${club.short} GPS`),
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'teste/index.html', source: skin(head + card()) }); },
  };
}

export default defineConfig({
  server: { fs: { allow: ['..'] } }, // courses/ and shared/ live at the repo root
  resolve: { alias: { '@course': fileURLToPath(course).replace(/[\\/]$/, '') } },
  define: { __VERSION__: JSON.stringify(new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) },
  plugins: [
    clubColors,
    installCard(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      workbox: {
        importScripts: ['refresh.js'],
        globPatterns: ['**/*.{js,css,html,webp}'], // the maps must work without signal
        globIgnores: ['teste/**'],
        navigateFallbackDenylist: [/^\/teste/],
      },
      manifest: {
        name: `${club.short} GPS`,
        short_name: `${club.short} GPS`,
        lang: 'pt-BR',
        display: 'fullscreen',
        background_color: club.colors.accent,
        theme_color: skin('#14532d'),
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-round.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
