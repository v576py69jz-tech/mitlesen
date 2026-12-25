/* Holt eine neue Fassung von selbst, auch wenn der Browser noch die alte gespeichert hat.
   Nur beim Öffnen und auf der Startseite, nie mitten im Vortrag. */
(function () {
  const hier = document.getElementById('stand')?.dataset.stand, start = () => ['', '#auswahl', '#einstieg'].includes(location.hash); if (!hier) return;
  async function pruefe(beimOeffnen) {
    try {
      const t0 = Date.now(), a = await fetch('stand.txt?' + t0, { cache: 'no-store' }); if (!a.ok) return; const da = (await a.text()).trim();
      if (!/^\d{8}-\d{4}$/.test(da) || da <= hier || sessionStorage.getItem('neu') === da) return;
      sessionStorage.setItem('neu', da); await fetch(location.pathname, { cache: 'reload' });
      if (start() || (beimOeffnen && Date.now() - t0 < 4000)) location.reload(); else sessionStorage.removeItem('neu');
    } catch {}
  }
  pruefe(true); document.addEventListener('visibilitychange', () => { if (!document.hidden && start()) pruefe(false); });
})();
