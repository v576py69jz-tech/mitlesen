/* Verteilt ein durchgehendes Skript auf Folien: nach Überschriften wie „Folie 3:“, sonst nach Inhalt */
(function (g) {
  const saetze = t => t.replace(/\r/g, '').split(/(?<=[.!?:…“"])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  /* Stichpunkte oder ausformuliert? Umbrochene Zeilen einer PDF gehören vorher wieder zusammen. */
  const PUNKT = /^\s*(?:[-–—•·*▪◦‣►>✓]|\d{1,2}[.)])\s+/;
  const zeilen = t => { const aus = [], roh = t.replace(/\r/g, '').split('\n').map(s => s.trim()).filter(Boolean), lang = roh.map(z => z.split(/\s+/).length).sort((a, b) => a - b)[roh.length >> 1] > 7; for (const z of roh) { if ((roh.length < 4 ? /[.!?]$/.test(z) : lang) && aus.length && !PUNKT.test(z) && (/^\p{Ll}/u.test(z) && aus[aus.length - 1].split(/\s+/).length > 8)) aus[aus.length - 1] += ' ' + z; else aus.push(z); } return aus; };
  function istStich(t) {
    const Z = zeilen(t.replace(/\[(?:klick|click)[^\]]*\]/gi, '\n')); if (!Z.length) return false; let da = 0, alle = 0, fuell = 0, worte = 0;
    for (const z of Z) { const w = g.motorWoerter(z), n = w.length || 1, f = w.filter(x => g.motorFuell.has(x.t)).length; alle += n; worte += w.length; fuell += f; if ((PUNKT.test(z) && n <= 18) || (n <= 12 && !/[.!?…]["“”»«)]*$/.test(z)) || (n <= 6 && f / n < 0.35)) da += n; }
    return da / alle >= 0.6 && fuell / Math.max(1, worte) < (da === alle && Z.length > 1 ? 0.6 : 0.45);
  }
  const ohnePunkte = Z => { const nummern = Z.filter(z => /^\d{1,2}[.)]\s/.test(z)).length > 1; return Z.map(z => (nummern || !/^\d/.test(z) ? z.replace(PUNKT, '') : z).trim()).filter(Boolean); };
  const KOPF = /^\s*(?:Folien?|Slides?)\s*(\d{1,3})\s*(?:(?:-|–|—|bis|und|\+)\s*(\d{1,3}))?\s*(?:[:.)–-]\s*(.*))?$/i;
  /* Reihenfolge bleibt, jede Folie bekommt ein zusammenhängendes Stück */
  function nachInhalt(S, folien, naht = ' ') {
    const N = folien.length, M = S.length; if (!M) return folien.map(() => ''); if (N === 1) return [S.join(naht)];
    const B = g.themaBegriffe(folien), len = S.map(s => s.split(/\s+/).length), ges = len.reduce((a, b) => a + b, 0), W = S.map(s => g.motorWoerter(s).map(x => x.t).filter(t => !g.motorFuell.has(t)));
    const punkt = W.map(w => B.map(b => { let s = 0; for (const x of b) { let m = 0; for (const t of w) m = Math.max(m, g.themaPasst(x.t, t)); s += m * x.g; } return s; }));
    const best = Array.from({ length: M }, () => Array(N).fill(-1e9)), weg = Array.from({ length: M }, () => Array(N).fill(0)); let bisher = 0;
    for (let i = 0; i < M; i++) {
      bisher += len[i] / 2; const ort = bisher / ges * N; bisher += len[i] / 2;
      for (let j = 0; j < N; j++) {
        let v = -1e9, z = 0;
        if (i === 0) v = -j * 0.8; else for (let k = Math.max(0, j - 3); k <= j; k++) { const q = best[i - 1][k] - (j - k > 1 ? (j - k - 1) * 0.8 : 0); if (q > v) { v = q; z = k; } }
        best[i][j] = v + punkt[i][j] - 0.04 * Math.abs(ort - j - 0.5); weg[i][j] = z;
      }
    }
    let j = 0; for (let k = 1; k < N; k++) if (best[M - 1][k] - (N - 1 - k) * 0.8 > best[M - 1][j] - (N - 1 - j) * 0.8) j = k;
    const aus = folien.map(() => []); for (let i = M - 1; i >= 0; i--) { aus[j].unshift(S[i]); j = weg[i][j]; }
    return aus.map(a => a.join(naht));
  }
  /* Bei Stichpunkten bleibt ein Block zwischen zwei Leerzeilen zusammen, wenn es ungefähr einen Block je Folie gibt */
  function stuecke(t, folien) {
    if (!istStich(t)) return [saetze(t), folien]; const bl = t.replace(/\r/g, '').split(/\n\s*\n/).map(b => ohnePunkte(zeilen(b)).join('\n')).filter(Boolean), z = ohnePunkte(zeilen(t));
    return [bl.length >= folien.length * 0.6 && bl.length <= folien.length * 1.3 && z.length > bl.length ? bl : z, folien, '\n'];
  }
  function verteile(text, folien) {
    const N = folien.length, bl = []; let akt = null;
    for (const z of text.replace(/\r/g, '').split('\n')) {
      const m = z.match(KOPF);
      if (m && +m[1] >= 1 && +m[1] <= N && (!m[3] || m[3].length < 400)) { akt = { a: +m[1] - 1, b: Math.min(N, +(m[2] || m[1])) - 1, t: [] }; if (akt.b < akt.a) akt.b = akt.a; if (m[3]) akt.t.push(m[3]); bl.push(akt); }
      else if (akt) akt.t.push(z);
    }
    const voll = bl.filter(b => b.t.join('').trim());
    if (voll.length >= 2) {
      const aus = folien.map(() => '');
      for (const b of voll) { const t = b.t.join('\n').trim(); if (b.a === b.b) aus[b.a] = (aus[b.a] + '\n' + t).trim(); else nachInhalt(...stuecke(t, folien.slice(b.a, b.b + 1))).forEach((x, k) => { aus[b.a + k] = (aus[b.a + k] + '\n' + x).trim(); }); }
      return { texte: aus.map(t => istStich(t) ? ohnePunkte(zeilen(t)).join('\n') : t.replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/\n+/g, '\n').trim()), art: 'folien' };
    }
    return { texte: nachInhalt(...stuecke(text, folien)), art: 'inhalt' };
  }
  /* Text einer Folie auf ihre Klicks aufteilen: nach Marken wie [Klick], sonst nach Inhalt der eingeblendeten Teile */
  function aufKlicks(text, folie) {
    const n = (folie.bau || []).length; if (!n) return [text.replace(/\s*\[(?:klick|click)[^\]]*\]\s*/gi, '\n').trim()];
    const s = text.split(/\s*\[(?:klick|click)[^\]]*\]\s*/i); if (s.length === n + 1) return s.map(x => x.trim()); const ganz = s.join('\n').trim(); if (!ganz) return Array(n + 1).fill('');
    const rest = folie.bau.map(b => b.text).join(' '), vorn = folie.text.split('\n').filter(z => !rest.includes(z)).join('\n');
    return nachInhalt(...stuecke(ganz, [{ titel: folie.titel, text: vorn }, ...folie.bau.map(b => ({ titel: '', text: b.text }))]));
  }
  g.verteile = verteile; g.istStich = istStich; g.stichZeilen = t => ohnePunkte(zeilen(t)); g.aufKlicks = aufKlicks;
})(typeof window === 'undefined' ? globalThis : window);
