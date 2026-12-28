/* Hält die ganze App auf dem Gerät bereit, damit sie ohne Internet startet und blättert.
   Stand und TEILE setzt werkzeug/stand.js. Neue Fassungen werden erst komplett geladen, dann getauscht. */
const STAND = '20261228-2137', LAGER = 'freihand-' + STAND, SCHRIFTEN = 'freihand-schriften';
const TEILE = ['farben.js?v=20261228-2137', 'schrift.js?v=20261228-2137', 'motor.js?v=20261228-2137', 'thema.js?v=20261228-2137', 'mitleser.js?v=20261228-2137', 'skript.js?v=20261228-2137', 'claude-slides.js?v=20261228-2137', 'pptx-formen.js?v=20261228-2137', 'pptx-bewegung.js?v=20261228-2137', 'pptx.js?v=20261228-2137', 'spielen.js?v=20261228-2137', 'einlesen.js?v=20261228-2137', 'hoerer.js?v=20261228-2137', 'aufnahme.js?v=20261228-2137', 'app.js?v=20261228-2137', 'neu.js?v=20261228-2137'];
const FEST = ['fremd/pdf.js', 'fremd/pdf-worker.js', 'fremd/zip.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const APP_SCHRIFT = 'https://fonts.googleapis.com/css2?family=Inter:wght@400..600&family=Jost:wght@400..700&display=swap';
const istSchrift = u => u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';

async function lege(lager, ablage, adresse, cache) {
  const a = await fetch(adresse, { cache }); if (!a.ok) throw new Error(adresse + ' ' + a.status); await lager.put(ablage, a);
}
/* Schriften sind schön, aber kein Grund zu scheitern: ohne sie nimmt der Browser eine eigene */
async function holeSchriften() {
  try {
    const l = await caches.open(SCHRIFTEN); if (await l.match(APP_SCHRIFT)) return;
    const a = await fetch(APP_SCHRIFT, { mode: 'cors' }); if (!a.ok) return; const css = await a.clone().text();
    const latein = css.split('/*').filter(b => /^\s*latin(-ext)?\s*\*\//.test(b)).join(' ');
    await Promise.all([...new Set([...(latein || css).matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]))].map(async u => { const d = await fetch(u, { mode: 'cors' }); if (d.ok) await l.put(u, d); }));
    await l.put(APP_SCHRIFT, a);
  } catch {}
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const l = await caches.open(LAGER);
  await lege(l, './', 'index.html?s=' + STAND, 'reload');
  if (!(await (await l.match('./')).text()).includes(`data-stand="${STAND}"`)) throw new Error('Seite noch nicht auf diesem Stand');
  await Promise.all([...TEILE.map(t => lege(l, t, t, 'reload')), ...FEST.map(t => lege(l, t, t, 'no-cache'))]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (n.startsWith('freihand-') && n !== LAGER && n !== SCHRIFTEN) await caches.delete(n);
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => { if (e.data === 'schriften') e.waitUntil(holeSchriften()); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (istSchrift(u)) {
    e.respondWith((async () => {
      const l = await caches.open(SCHRIFTEN), da = await l.match(r.url); if (da) return da;
      const a = await fetch(r.url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(r)); if (a.ok) await l.put(r.url, a.clone()); return a;
    })()); return;
  }
  const wurzel = new URL('./', self.registration.scope); if (u.origin !== wurzel.origin || !u.pathname.startsWith(wurzel.pathname) || u.pathname.endsWith('/stand.txt')) return;
  e.respondWith((async () => {
    const l = await caches.open(LAGER), start = u.pathname === wurzel.pathname || u.pathname === wurzel.pathname + 'index.html';
    return (await l.match(r.mode === 'navigate' && start ? wurzel.href : r.url)) || fetch(r);
  })());
});
