/* Die sechs Farbwelten. Standard ist Anthrazit, weil es am wenigsten Farbe hat. */
(function (g) {
  const F = {
    anthrazit: ['Anthrazit & Kupfer', '#15171A', '#2F3439', '#F0EFEC', '#BABBB9', '#CB9370', '#582517'],
    loden: ['Loden & Camel', '#0E1E19', '#2D3A2E', '#EFE7D9', '#B9BFB2', '#C4A574', '#5B2027'],
    marine: ['Marine & Silber', '#0D1828', '#22354E', '#EBF0F5', '#B1BECC', '#A9B7C6', '#58202E'],
    bordeaux: ['Bordeaux & Rosé', '#230C12', '#581E2B', '#F6EAE4', '#D2B8B1', '#CF9D89', '#1D2C42'],
    petrol: ['Petrol & Messing', '#082122', '#1B4548', '#E8F0EE', '#AEC3C0', '#D0AB63', '#42203B'],
    espresso: ['Espresso & Eisblau', '#1D130E', '#48342A', '#F3ECE3', '#C9BBAC', '#93B1C1', '#20374A'] };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, p) => '#' + rgb(a).map((x, i) => Math.round(x * p + rgb(b)[i] * (1 - p)).toString(16).padStart(2, '0')).join(''), durch = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
  const lies = () => { try { const n = localStorage.getItem('mitlesen-farbe'); return F[n] ? n : 'anthrazit'; } catch { return 'anthrazit'; } };
  function setze(n, merken) {
    if (!F[n]) return; const [, dunkel, dunkel2, hell, hell2, akzent, kontrast] = F[n], s = document.documentElement.style;
    const v = { dunkel, dunkel2, hell, hell2, akzent, kontrast, leise: mix(hell2, dunkel, .82), gesagt: mix(hell2, dunkel, .52), tief: mix(dunkel, '#000000', .4), feld: mix(dunkel2, dunkel, .45), glas: durch(mix(dunkel2, hell2, .86), .66), blatt: durch(dunkel2, .9), glasAn: durch(akzent, .84) };
    for (const k in v) s.setProperty('--' + k, v[k]); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dunkel);
    g.farbeJetzt = n; if (merken) try { localStorage.setItem('mitlesen-farbe', n); } catch {}
  }
  g.FARBEN = F; g.setzeFarbe = setze; setze(lies()); addEventListener('storage', e => { if (e.key === 'mitlesen-farbe') setze(lies()); });
})(window);
