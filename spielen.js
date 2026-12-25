/* Spielt Folien ab: Klick-Animationen, Animationen beim Öffnen, Videos und Übergänge */
(function (g) {
  const ruhe = () => matchMedia('(prefers-reduced-motion:reduce)').matches, EWIG = 1e5;
  const folge = s => s ? [...(s.rein || []).map(x => [x, 1]), ...(s.raus || []).map(x => [x, -1]), ...(s.mit || []).map(x => [x, 0])].sort((a, b) => (a[0].opt?.delay || 0) - (b[0].opt?.delay || 0) || (a[0].n || 0) - (b[0].n || 0)) : [];
  function film(v, wie, stumm) { if (wie === 'aus' || (wie === 'um' && !v.paused)) { v.pause(); return; } v.style.opacity = 1; v.muted = stumm || v.hasAttribute('muted'); v.play().catch(() => { if (stumm) return; v.muted = true; v.play().catch(() => {}); addEventListener('pointerdown', () => { v.muted = false; }, { once: true }); }); }
  g.stoppeFilme = e => e.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });

  /* Bringt die Folie einer Bühne auf Klick-Stand k. Ein Schritt vorwärts bewegt sich, alles andere springt. */
  g.spieleStufe = (b, f, k) => {
    const alt = b.k; if (alt === k) return; b.k = k; const s = b.s, schritte = [folge(f.start), ...(f.bau || []).map(folge)], sanft = !b.ruhig && !ruhe(), weiter = sanft && (alt < 0 ? k === 0 : alt === k - 1), vor = alt < 0 ? b.vor || 0 : 0;
    const el = x => { try { return x.wahl ? [...s.querySelectorAll(x.wahl)] : [s.querySelector(`[data-frame-id="${CSS.escape(x.id)}"]`)].filter(Boolean); } catch { return []; } }, sicht = (e, an) => e.classList.toggle('unsichtbar', !an);
    const lauf = (x, ab) => { const a = []; for (const e of el(x)) (x.staffel != null ? [...e.querySelectorAll('[data-z]')] : [e]).forEach((q, i) => { try { a.push(q.animate(x.kf, { ...x.opt, delay: (x.opt?.delay || 0) + ab + i * (x.staffel || 0) })); } catch {} }); return a; };
    const laenge = x => (x.opt?.duration || 0) * (x.opt?.iterations < EWIG ? x.opt.iterations : 1) + (x.staffel ? Math.max(0, ...el(x).map(e => e.querySelectorAll('[data-z]').length - 1)) * x.staffel : 0);
    const spaeter = (t, tun) => { if (t <= 0) return tun(); const q = { tun }; q.uhr = setTimeout(() => { b.uhren.delete(q); tun(); }, t); b.uhren.add(q); }; b.uhren = b.uhren || new Set(); const wapi = () => (s.getAnimations?.({ subtree: true }) || []).filter(a => !(a instanceof CSSAnimation) && a.effect?.target !== s);

    if (!weiter) {
      if (alt >= 0) wapi().forEach(a => a.cancel()); b.uhren.forEach(q => clearTimeout(q.uhr)); b.uhren.clear(); s.querySelectorAll('video').forEach(v => v.pause());
    } else if (alt >= 0 && f.start) { b.uhren.forEach(q => { clearTimeout(q.uhr); q.tun(); }); b.uhren.clear(); wapi().forEach(a => { if ((a.effect.getTiming().iterations || 1) < EWIG) try { a.finish(); } catch {} }); }   // wie in PowerPoint: Der nächste Klick beendet, was noch läuft
    if (!weiter || alt < 0) {
      const da = new Map(), fest = weiter ? [] : schritte.slice(0, k + 1); for (const st of schritte) for (const [x, r] of st) if (r) for (const e of el(x)) if (!da.has(e)) da.set(e, r < 0);
      for (const st of fest) for (const [x, r] of st) { if (r) { for (const e of el(x)) da.set(e, r > 0); continue; } if (x.film) continue; if (x.opt?.iterations >= EWIG) { if (sanft) lauf(x, 0); continue; } lauf({ ...x, opt: { ...x.opt, delay: 0 } }, 0).forEach(a => { try { a.finish(); } catch {} }); } da.forEach((an, e) => sicht(e, an));
      if (!weiter) return;
    }
    for (const [x, r] of schritte[k] || []) {
      const ab = vor + (x.opt?.delay || 0); if (x.film) { spaeter(ab, () => el(x).forEach(v => film(v, x.film, b.stumm))); continue; }
      if (r > 0) spaeter(ab, () => el(x).forEach(e => sicht(e, true))); const a = lauf(x, vor); if (r < 0) spaeter(ab + laenge(x), () => { el(x).forEach(e => sicht(e, false)); if (f.start) a.forEach(q => q.cancel()); });
    }
    if (alt < 0) (f.ankunft || []).forEach(x => lauf(x, 0));
  };

  const lage = e => ({ l: parseFloat(e.style.left) || 0, t: parseFloat(e.style.top) || 0, w: parseFloat(e.style.width) || 0, h: parseFloat(e.style.height) || 0 }), dreh = e => +(/rotate\((-?[\d.]+)deg/.exec(e.style.transform)?.[1] || 0);
  const text = e => [...e.querySelectorAll('p')].map(p => p.textContent.trim()).join('\n').trim(), sorte = e => e.dataset.f || '', bildVon = e => e.querySelector('img')?.getAttribute('src') || '';
  /* Morphen: gleiche Objekte wandern an ihren neuen Platz, der Rest blendet über */
  function morphe(alt, neu, dauer) {
    const A = alt.firstElementChild, N = neu.firstElementChild, o = { duration: dauer, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'backwards' }, sichtbar = e => !e.classList.contains('unsichtbar'), von = [...A.children].filter(e => e.dataset.s && sichtbar(e)), frei = new Set(von), paar = new Map(), ziele = [...N.children].filter(e => e.dataset.s);
    const finde = (e, regel) => { if (paar.has(e)) return; for (const a of frei) if (regel(a, e)) { paar.set(e, a); frei.delete(a); return; } }, name = e => e.dataset.n || '';
    for (const r of [(a, e) => name(e).startsWith('!!') && name(a) === name(e), (a, e) => sorte(a) === sorte(e) && name(a) === name(e) && a.dataset.s === e.dataset.s && (text(a) === text(e) || !text(e)), (a, e) => bildVon(e) && bildVon(a) === bildVon(e), (a, e) => text(e) && sorte(a) === sorte(e) && text(a) === text(e), (a, e) => sorte(a) === sorte(e) && name(a) === name(e) && a.dataset.s === e.dataset.s]) ziele.forEach(e => finde(e, r));
    const reste = [], grundAlt = document.createElement('div'); grundAlt.setAttribute('style', `position:absolute;inset:0;background:${A.style.background}`); if (A.style.background !== N.style.background) reste.push(grundAlt);
    const fest = [...N.children].filter(e => !e.dataset.s).map(e => e.outerHTML); for (const e of A.children) if (!e.dataset.s && !fest.includes(e.outerHTML)) reste.push(e.cloneNode(true)); const festAlt = [...A.children].filter(e => !e.dataset.s).map(e => e.outerHTML); for (const e of N.children) if (!e.dataset.s && !festAlt.includes(e.outerHTML)) e.animate([{ opacity: 0 }, {}], o);
    for (const a of frei) reste.push(a.cloneNode(true));
    for (const e of ziele) {
      const a = paar.get(e); if (!a) { if (sichtbar(e)) e.animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, {}], o); continue; }
      const p = lage(a), q = lage(e), ka = {}, ke = {}; if (e.localName !== 'svg') { Object.assign(ka, { left: p.l + 'px', top: p.t + 'px', width: p.w + 'px', height: p.h + 'px' }); Object.assign(ke, { left: q.l + 'px', top: q.t + 'px', width: q.w + 'px', height: q.h + 'px' }); } else { ka.translate = `${p.l + p.w / 2 - q.l - q.w / 2}px ${p.t + p.h / 2 - q.t - q.h / 2}px`; ke.translate = '0px 0px'; ka.scale = `${p.w / (q.w || 1) || 1} ${p.h / (q.h || 1) || 1}`; ke.scale = '1 1'; }
      let d = dreh(a) - dreh(e); d = ((d + 180) % 360 + 360) % 360 - 180; if (d) { ka.rotate = d + 'deg'; ke.rotate = '0deg'; } e.animate([ka, ke], o);
      const ga = a.querySelector('[data-g]'), ge = e.querySelector('[data-g]'); if (ga && ge) { const x = getComputedStyle(ga), y = getComputedStyle(ge); ge.animate([{ backgroundColor: x.backgroundColor, borderRadius: x.borderRadius, ...(x.clipPath !== 'none' && y.clipPath !== 'none' ? { clipPath: x.clipPath } : {}) }, { backgroundColor: y.backgroundColor, borderRadius: y.borderRadius, ...(x.clipPath !== 'none' && y.clipPath !== 'none' ? { clipPath: y.clipPath } : {}) }], o); }
      const sa = [...a.querySelectorAll('p,p span')], se = [...e.querySelectorAll('p,p span')], gleich = text(a) === text(e) && sa.length === se.length, wechselt = !gleich || (bildVon(a) !== bildVon(e)) || (a.querySelector('svg') && a.querySelector('svg').outerHTML !== e.querySelector('svg')?.outerHTML && sorte(a) !== sorte(e));
      if (gleich) se.forEach((x, i) => { const u = sa[i].style, v = x.style; if (u.fontSize !== v.fontSize || u.color !== v.color) x.animate([{ fontSize: u.fontSize, ...(u.color ? { color: u.color } : {}) }, { fontSize: v.fontSize, ...(v.color ? { color: v.color } : {}) }], o); });
      if (wechselt) { const c = a.cloneNode(true); c.removeAttribute('data-s'); e.before(c); c.animate([ka, ke], { ...o, fill: 'both' }); c.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, fill: 'both' }); e.animate([{ opacity: 0 }, {}], o); setTimeout(() => c.remove(), dauer); }
    }
    N.prepend(...reste); for (const c of reste) { c.removeAttribute('data-s'); c.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: dauer * .6, fill: 'both' }); setTimeout(() => c.remove(), dauer); } alt.style.visibility = 'hidden';
  }

  /* Übergang von der alten zur neuen Folie. Gibt die Dauer zurück. */
  g.spieleWechsel = (alt, neu, w) => {
    const D = w.dauer || 0; if (ruhe() || w.art === 'cut' || !D) { alt.remove(); return 0; } const o = { duration: D, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }, pz = (r, k) => `${r[0] * k}% ${r[1] * k}%`, an = (e, kf, x) => e.animate(kf, { ...o, ...x }), oben = () => { alt.style.zIndex = 2; };
    switch (w.art) {
      case 'morph': morphe(alt, neu, D); break;
      case 'push': an(neu, [{ translate: pz(w.r, -100) }, { translate: '0% 0%' }]); an(alt, [{ translate: '0% 0%' }, { translate: pz(w.r, 100) }]); break;
      case 'cover': an(neu, [{ translate: pz(w.r, -100) }, { translate: '0% 0%' }]); break; case 'pull': oben(); an(alt, [{ translate: '0% 0%' }, { translate: pz(w.r, 100) }]); break;
      case 'maske': an(neu, g.maskenRahmen(w.f, true), { easing: 'linear' }); break;
      case 'schwarz': an(alt, [{ filter: 'brightness(1)' }, { filter: 'brightness(0)' }], { duration: D / 2, easing: 'linear' }); an(neu, [{ opacity: 0, filter: 'brightness(0)' }, { opacity: 0, filter: 'brightness(0)', offset: .499 }, { opacity: 1, filter: 'brightness(0)', offset: .5 }, { opacity: 1, filter: 'brightness(1)' }], { easing: 'linear' }); break;
      case 'blitz': an(neu, [{ opacity: 0, filter: 'brightness(9)' }, { opacity: 1, filter: 'brightness(9)', offset: .3 }, { opacity: 1, filter: 'brightness(1)' }]); break;
      case 'dreh': an(neu, [{ scale: '0', rotate: '-720deg' }, { scale: '1', rotate: '0deg' }]); break;
      case 'flug': an(neu, [{ opacity: 0, scale: w.aus ? '1.6' : '.5' }, { opacity: 1, scale: '1' }]); an(alt, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: w.aus ? '.5' : '1.6' }]); break;
      case 'wuerfel': { const t = (q, r) => w.flach ? `perspective(3000px) rotateY(${q}deg)` : `perspective(3000px) translateX(${r}%) rotateY(${q}deg)`; if (w.flach) { an(alt, [{ transform: t(0) }, { transform: t(90 * w.r) }], { duration: D / 2, easing: 'ease-in' }); an(neu, [{ transform: t(-90 * w.r) }, { transform: t(0) }], { delay: D / 2, duration: D / 2, easing: 'ease-out' }); } else { alt.style.transformOrigin = w.r < 0 ? '100% 50%' : '0% 50%'; neu.style.transformOrigin = w.r < 0 ? '0% 50%' : '100% 50%'; an(alt, [{ transform: t(0, 0) }, { transform: t(90 * w.r, 100 * w.r) }]); an(neu, [{ transform: t(-90 * w.r, -100 * w.r) }, { transform: t(0, 0) }]); } break; }
      default: an(neu, [{ opacity: 0 }, { opacity: 1 }], { easing: 'linear' });
    }
    setTimeout(() => { g.stoppeFilme(alt); alt.remove(); neu.getAnimations().forEach(a => a.cancel()); }, D + 30); return D;
  };
})(window);
