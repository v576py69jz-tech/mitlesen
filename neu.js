/* Hält die App auf dem Gerät bereit (sw.js) und holt neue Fassungen von selbst.
   Neu geladen wird nur auf der Startseite und nur, solange dort noch nichts angetippt wurde:
   sonst würde es mitten ins Öffnen einer Datei platzen. */
(function () {
  const zeile = document.getElementById('stand'), hier = zeile?.dataset.stand, start = () => ['', '#auswahl', '#einstieg'].includes(location.hash); if (!hier) return;
  const sw = navigator.serviceWorker; let faellig = false, beruehrt = false, weg = 0;
  for (const n of ['pointerdown', 'keydown', 'drop']) addEventListener(n, () => { beruehrt = true; }, true);
  const lade = () => { if (start() && !beruehrt) location.reload(); else faellig = true; };
  const fertig = r => new Promise((ja, nein) => {
    const w = r.installing || r.waiting; if (!w) return ja(!!r.active);
    const sieh = () => { if (w.state === 'activated') ja(true); else if (w.state === 'redundant') nein(new Error('abgebrochen')); }; w.addEventListener('statechange', sieh); sieh();
  });
  async function melde() {
    const r = await sw.ready; if (!(await caches.has('freihand-' + hier))) return;
    r.active.postMessage('schriften'); zeile.textContent = zeile.textContent.replace(/ · .*$/, '') + ' · auch ohne Internet bereit';
  }
  async function pruefe() {
    try {
      const a = await fetch('stand.txt?' + Date.now(), { cache: 'no-store' }); if (!a.ok) return; const da = (await a.text()).trim();
      if (!/^\d{8}-\d{4}$/.test(da) || da <= hier || sessionStorage.getItem('neu') === da) return;
      const r = sw && await sw.getRegistration();
      if (r) { await r.update(); await fertig(r); if (!(await caches.has('freihand-' + da))) return; } else await fetch(location.pathname, { cache: 'reload' });
      sessionStorage.setItem('neu', da); lade();
    } catch {}
  }
  if (sw) sw.register('sw.js', { updateViaCache: 'none' }).then(fertig).then(melde).catch(() => {});
  pruefe(); document.addEventListener('visibilitychange', () => {
    if (document.hidden) { weg = Date.now(); return; } if (!start()) return;
    if (Date.now() - weg > 60000) beruehrt = false; /* länger weg: war kein Dateifenster */
    if (faellig && !beruehrt) location.reload(); else pruefe();
  });
})();
