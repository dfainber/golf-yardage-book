// Part of the service worker. The phone opens the version it had saved; when a new one takes over, show it right away.
// Only on updates: on the first visit there is no page under an older worker.
const updating = !!self.registration.active;
self.addEventListener('activate', (event) => {
  if (!updating) return;
  event.waitUntil(
    self.clients
      .claim()
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((pages) => { for (const page of pages) page.navigate(page.url).catch(() => {}); }), // not awaited: the page waits for this worker
  );
});
