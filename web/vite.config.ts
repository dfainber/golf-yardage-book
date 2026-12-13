import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// everything about the course is in courses/<name>; tsconfig.json points the types at one of them
const course = new URL(`../courses/${process.env.COURSE ?? 'guariroba'}/`, import.meta.url);
const club = JSON.parse(readFileSync(new URL('club.json', course), 'utf8'));

/** The install card of shared/instalar.html on the home page, and alone with a log at /teste/. */
function installCard(): Plugin {
  const fill: Record<string, string> = {
    NAME: `${club.short} GPS`,
    TEXT: 'Distâncias pelo GPS e cartão de score. Instale no celular: abre em tela cheia e funciona sem internet no campo.',
    LATER: 'Usar sem instalar',
    EXTRA: '',
    WHEN: 'true', // also when the tab comes back to an open round
    REGISTER: '', // vite-plugin-pwa does it
  };
  const card = () => readFileSync(new URL('../shared/instalar.html', import.meta.url), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, key: string) => fill[key]);
  const head = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Teste de instalação</title><link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><script src="/registerSW.js" defer></script>';
  return {
    name: 'install-card',
    transformIndexHtml: (html) => html.replace('<!--install-->', card).replaceAll('{{GPS}}', `${club.short} GPS`),
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'teste/index.html', source: head + card() }); },
  };
}

export default defineConfig({
  server: { fs: { allow: ['..'] } }, // courses/ and shared/ live at the repo root
  resolve: { alias: { '@course': fileURLToPath(course).replace(/[\\/]$/, '') } },
  define: { __VERSION__: JSON.stringify(new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) },
  plugins: [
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
        background_color: '#f07f1e',
        theme_color: '#14532d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-round.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
