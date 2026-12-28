/* Die sechs Farbwelten. Beim Vorbereiten hell oder dunkel, je nach Einstellung oder Gerät, beim Vortragen immer dunkel. Standard ist Anthrazit, weil es am wenigsten Farbe hat.
   Der Akzent gehört dem Mikrofon: Er zeigt, dass zugehört wird und was verstanden wurde. */
(function (g) {
  //            Name                 Dunkel     Dunkel 2   Hell       Hell 2     Akzent     Grund      Fläche     Text       Text 2
  const F = {
    anthrazit: ['Anthrazit & Kupfer', '#15171A', '#2F3439', '#F0EFEC', '#BABBB9', '#CB9370', '#F9F9F8', '#E7E7E5', '#181A1C', '#5C6064'],
    loden: ['Loden & Camel', '#0E1E19', '#2D3A2E', '#EFE7D9', '#B9BFB2', '#C4A574', '#FAF9F6', '#EAE4D8', '#16211C', '#5A615B'],
    marine: ['Marine & Silber', '#0D1828', '#22354E', '#EBF0F5', '#B1BECC', '#A9B7C6', '#F8F9FB', '#E1E7EE', '#121B27', '#546170'],
    bordeaux: ['Bordeaux & Rosé', '#230C12', '#581E2B', '#F6EAE4', '#D2B8B1', '#CF9D89', '#FBF8F6', '#F1E4DF', '#241214', '#6C5552'],
    petrol: ['Petrol & Messing', '#082122', '#1B4548', '#E8F0EE', '#AEC3C0', '#D0AB63', '#F8FAF9', '#DFE9E7', '#0F2021', '#52655F'],
    espresso: ['Espresso & Eisblau', '#1D130E', '#48342A', '#F3ECE3', '#C9BBAC', '#93B1C1', '#FBF9F6', '#EDE5DB', '#201712', '#66584C'] };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, p) => '#' + rgb(a).map((x, i) => Math.round(x * p + rgb(b)[i] * (1 - p)).toString(16).padStart(2, '0')).join(''), durch = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
  const lies = () => { try { const n = localStorage.getItem('mitlesen-farbe'); return F[n] ? n : 'anthrazit'; } catch { return 'anthrazit'; } }; let vortrag = false, kopf = '';
  const system = g.matchMedia('(prefers-color-scheme: dark)'), modus = () => { try { const m = localStorage.getItem('mitlesen-modus'); return m === 'hell' || m === 'dunkel' ? m : 'auto'; } catch { return 'auto'; } };
  function male() {
    const hellAn = !vortrag && (g.modusJetzt === 'hell' || (g.modusJetzt === 'auto' && !system.matches));
    const [, dunkel, dunkel2, hell, hell2, akzent, grund, flaeche, text, text2] = F[g.farbeJetzt], s = document.documentElement.style;
    const v = hellAn ? { grund, flaeche, text, leise: text2, gesagt: text2, tief: flaeche, knopf: dunkel2, knopftext: hell, glas: durch(grund, .66), blatt: durch(grund, .93), rand: 'rgba(255,255,255,.7)', schatten: 'rgba(0,0,0,.16)' }
      : { grund: dunkel, flaeche: mix(dunkel2, dunkel, .6), text: hell, leise: mix(hell2, dunkel, .82), gesagt: mix(hell2, dunkel, .5), tief: dunkel, knopf: hell, knopftext: dunkel, glas: durch(mix(dunkel2, hell2, .9), .66), blatt: durch(dunkel2, .94), rand: 'rgba(255,255,255,.14)', schatten: 'rgba(0,0,0,.35)' };
    Object.assign(v, { akzent, tinte: dunkel, dunkel, dunkel2, hell, hell2, linie: hellAn ? mix(text, grund, .16) : mix(hell2, dunkel, .24) }); for (const k in v) s.setProperty('--' + k, v[k]); s.colorScheme = hellAn ? 'light' : 'dark'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', kopf === 'leinwand' ? '#000000' : kopf === 'einstieg' ? v.grund : dunkel2);
  }
  g.FARBEN = F; g.farbeJetzt = lies(); g.setzeFarbe = (n, merken) => { if (!F[n]) return; g.farbeJetzt = n; male(); if (merken) try { localStorage.setItem('mitlesen-farbe', n); } catch {} };
  g.modusJetzt = modus(); g.setzeModus = m => { g.modusJetzt = m; male(); try { localStorage.setItem('mitlesen-modus', m); } catch {} };
  g.setzeVortrag = (an, seite) => { vortrag = an; kopf = seite; male(); }; vortrag = /#(regie|leinwand)/.test(location.hash); male(); system.addEventListener?.('change', male);
  addEventListener('storage', e => { if (e.key === 'mitlesen-farbe') g.setzeFarbe(lies()); if (e.key === 'mitlesen-modus') { g.modusJetzt = modus(); male(); } });
})(window);
