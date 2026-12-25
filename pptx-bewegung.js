/* Liest PowerPoints Zeitleiste. PowerPoint speichert jede Animation als Bewegungsdaten (Position, Größe, Drehung,
   Maske, Farbe über die Zeit). Die werden hier nachgerechnet, nicht durch ähnliche Effekte ersetzt. */
(function (g) {
  const { kinder, kind, tief, zahl } = g.XMLHILFE, W = Math.PI / 180;
  const zeit = (e, a, x) => { const v = e && e.getAttribute(a); return v == null ? x : v === 'indefinite' ? Infinity : +v || 0; };
  const warte = c => { const d = kind(c, 'stCondLst', 'cond')?.getAttribute('delay'); return d && d !== 'indefinite' ? +d || 0 : 0; };

  /* Rechnet Ausdrücke wie „1+#ppt_h/2“ oder „#ppt_w*sin(2.5*pi*$)“, ohne Code auszuführen */
  function rechne(text, V) {
    const s = String(text).replace(/\s+/g, ''); let i = 0; const F = { abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sqrt: Math.sqrt, exp: Math.exp, ln: Math.log, ceil: Math.ceil, floor: Math.floor, min: Math.min, max: Math.max, rand: x => x * .5, deg: x => x / W, rad: x => x * W };
    const summe = () => { let a = mal(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], b = mal(); a = o === '+' ? a + b : a - b; } return a; };
    const mal = () => { let a = hoch(); while (s[i] === '*' || s[i] === '/' || s[i] === '%') { const o = s[i++], b = hoch(); a = o === '*' ? a * b : o === '/' ? (b ? a / b : 0) : a % b; } return a; };
    const hoch = () => { const a = eins(); if (s[i] === '^') { i++; return a ** hoch(); } return a; };
    const eins = () => {
      if (s[i] === '-') { i++; return -hoch(); } if (s[i] === '+') { i++; return hoch(); } if (s[i] === '(') { i++; const a = summe(); i++; return a; } if (s[i] === '$') { i++; return V.$ || 0; }
      const z = /^\d*\.?\d+(?:e[+-]?\d+)?/i.exec(s.slice(i)); if (z) { i += z[0].length; return +z[0]; } const n = /^#?[a-z_]+(?:\.[a-z]+)?/i.exec(s.slice(i)); if (!n) { i++; return 0; } i += n[0].length; const k = n[0].replace('#', '').toLowerCase();
      if (s[i] === '(') { const a = []; do { i++; a.push(summe()); } while (s[i] === ',' && i < s.length); i++; return (F[k] || (x => x))(...a); } return k === 'pi' ? Math.PI : k === 'e' ? Math.E : V[k] ?? 0;
    };
    const e = summe(); return isFinite(e) ? e : 0;
  }

  /* Welcher Teil ist beim Anteil q schon zu sehen? Vielecke in Anteilen der Fläche */
  const kasten = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], zufall = n => { const p = Array.from({ length: n }, (_, i) => i); let s = 7; for (let i = n - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } return p; }, Z48 = zufall(48), Z96 = zufall(96);
  const strahl = (a, b) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 9)); return [[.5, .5], ...Array.from({ length: n + 1 }, (_, i) => { const w = (a + (b - a) * i / n - 90) * W; return [.5 + .75 * Math.cos(w), .5 + .75 * Math.sin(w)]; })]; };
  function maske(filter, q) {
    const [, n, a = ''] = /^(\w+)(?:\(([^)]*)\))?/.exec(filter) || [, ''], rein = /^in/i.test(a), v = /vert/i.test(a), h = q / 2, um = (f, r) => rein ? [kasten(-.2, -.2, 1.2, 1.2), f(r * (1 - q)).reverse()] : [f(r * q)];
    switch (n) {
      case 'wipe': case 'slide': { const s = a.toLowerCase().replace(/^from/, '').replace('top', 'up').replace('bottom', 'down'); return [s === 'left' ? kasten(0, 0, q, 1) : s === 'right' ? kasten(1 - q, 0, 1, 1) : s === 'up' ? kasten(0, 0, 1, q) : kasten(0, 1 - q, 1, 1)]; }
      case 'barn': return v ? rein ? [kasten(0, 0, h, 1), kasten(1 - h, 0, 1, 1)] : [kasten(.5 - h, 0, .5 + h, 1)] : rein ? [kasten(0, 0, 1, h), kasten(0, 1 - h, 1, 1)] : [kasten(0, .5 - h, 1, .5 + h)];
      case 'box': return um(r => kasten(.5 - r, .5 - r, .5 + r, .5 + r), .5); case 'circle': return um(r => Array.from({ length: 48 }, (_, i) => [.5 + r * Math.cos(i * 7.5 * W), .5 + r * Math.sin(i * 7.5 * W)]), .7072); case 'diamond': return um(r => [[.5, .5 - r], [.5 + r, .5], [.5, .5 + r], [.5 - r, .5]], 1);
      case 'plus': return rein ? [kasten(0, 0, h, h), kasten(1 - h, 0, 1, h), kasten(0, 1 - h, h, 1), kasten(1 - h, 1 - h, 1, 1)] : [[[.5 - h, 0], [.5 + h, 0], [.5 + h, .5 - h], [1, .5 - h], [1, .5 + h], [.5 + h, .5 + h], [.5 + h, 1], [.5 - h, 1], [.5 - h, .5 + h], [0, .5 + h], [0, .5 - h], [.5 - h, .5 - h]]];
      case 'blinds': return Array.from({ length: 6 }, (_, i) => /vert/i.test(a) ? kasten(i / 6, 0, (i + q) / 6, 1) : kasten(0, i / 6, 1, (i + q) / 6));
      case 'checkerboard': { const p = []; for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const s = x + (y % 2) / 2, l = Math.max(0, s / 6), r = Math.min(1, (s + q) / 6); if (r > l) p.push(/down/i.test(a) ? kasten(y / 8, l, (y + 1) / 8, r) : kasten(l, y / 8, r, (y + 1) / 8)); } return p; }
      case 'randombar': return Z48.slice(0, Math.round(q * 48)).map(i => /vert/i.test(a) ? kasten(i / 48, 0, (i + 1.02) / 48, 1) : kasten(0, i / 48, 1, (i + 1.02) / 48));
      case 'dissolve': case 'pixelate': return Z96.slice(0, Math.round(q * 96)).map(i => { const x = i % 12, y = i / 12 | 0; return kasten(x / 12, y / 8, (x + 1.02) / 12, (y + 1.02) / 8); });
      case 'strips': return Array.from({ length: 16 }, (_, i) => { const u = /up/i.test(a) ? 15 - i : i, b = Math.max(0, Math.min(1, 2 * q - u / 15)); return /left/i.test(a) ? kasten(1 - b, i / 16, 1, (i + 1.02) / 16) : kasten(0, i / 16, b, (i + 1.02) / 16); });
      case 'wedge': return [strahl(-180 * q, 180 * q)]; case 'wheel': { const k = Math.max(1, parseInt(a) || 1); return Array.from({ length: k }, (_, i) => strahl(i * 360 / k, (i + q) * 360 / k)); }
    }
    return null;
  }
  const aussen = v => v <= 0 ? -6 : v >= 1 ? 106 : +(v * 100).toFixed(2), punkt = p => aussen(p[0]) + '% ' + aussen(p[1]) + '%';
  /* Mehrere Vielecke in einem Zug: hin und auf demselben Weg zurück, das hinterlässt keine Fläche */
  const schnitt = p => { p = (p || []).filter(q => q.length); if (!p.length) return 'polygon(0% 0%,0% 0%,0% 0%)'; const s = p[0][0]; return 'polygon(nonzero,' + p.flatMap((q, i) => i ? [...q, q[0], s] : [...q, q[0]]).map(punkt).join(',') + ')'; };
  g.maskenRahmen = (filter, rein) => { const n = /^(dissolve|pixelate|checker|random)/.test(filter) ? 16 : 24; return Array.from({ length: n + 1 }, (_, i) => ({ clipPath: schnitt(maske(filter, rein ? i / n : 1 - i / n)) })); };

  /* Bewegungspfad: Punkte mit gleichmäßigem Abstand, in Anteilen der Folie */
  function pfad(text) {
    const t = (text || '').match(/[a-z]|-?\d*\.?\d+(?:e[+-]?\d+)?/gi) || [], P = []; let i = 0, x = 0, y = 0, sx = 0, sy = 0, b = 'M'; const n = () => +t[i++] || 0;
    while (i < t.length) {
      if (/[a-z]/i.test(t[i])) b = t[i++]; const rel = b >= 'a', X = rel ? x : 0, Y = rel ? y : 0, u = b.toUpperCase();
      if (u === 'M') { x = X + n(); y = Y + n(); sx = x; sy = y; P.push([x, y]); b = rel ? 'l' : 'L'; } else if (u === 'L') { x = X + n(); y = Y + n(); P.push([x, y]); }
      else if (u === 'C') { const c = [X + n(), Y + n(), X + n(), Y + n(), X + n(), Y + n()]; for (let k = 1; k <= 16; k++) { const q = k / 16, r = 1 - q; P.push([r * r * r * x + 3 * r * r * q * c[0] + 3 * r * q * q * c[2] + q * q * q * c[4], r * r * r * y + 3 * r * r * q * c[1] + 3 * r * q * q * c[3] + q * q * q * c[5]]); } x = c[4]; y = c[5]; }
      else if (u === 'Z') { x = sx; y = sy; P.push([x, y]); } else if (u === 'E') break; else i++;
    }
    if (!P.length) P.push([0, 0]); const L = [0]; for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const ges = L[L.length - 1];
    return q => { const z = q * ges; let k = 1; while (k < P.length - 1 && L[k] < z) k++; if (P.length < 2 || !ges) return P[P.length - 1]; const f = Math.max(0, Math.min(1, (z - L[k - 1]) / (L[k] - L[k - 1] || 1))); return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * f, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * f]; };
  }
  const sanft = (u, a, z) => { if (!a && !z) return u; const v = 1 / (1 - a / 2 - z / 2); return u < a ? v * u * u / (2 * a) : u <= 1 - z ? v * (u - a / 2) : 1 - v * (1 - u) ** 2 / (2 * z); };
  const VERHALTEN = ['set', 'anim', 'animEffect', 'animScale', 'animRot', 'animMotion', 'animClr', 'cmd'];

  /* S: Folie, doku: gezeichnete Folie, farbe: Farbknoten zu CSS, bw/bh: Foliengröße in Pixeln */
  g.liesBewegung = (S, doku, farbe, bw, bh) => {
    const suche = n => kind(S, n) || kinder(S, 'AlternateContent').map(a => kind(a, 'Choice', n) || kind(a, 'Fallback', n)).find(Boolean) || null, T = suche('timing'), alle = tief(T, 'cTn'), haupt = alle.find(c => c.getAttribute('nodeType') === 'mainSeq'), fehlt = new Set(); let lfd = 0;
    const stand = {}, start = { rein: [], raus: [], mit: [], text: '' }, bau = [], geteilt = new Map(), smart = {}, smartNr = {};
    for (const z of tief(haupt, 'spTgt')) if (tief(z, 'dgm').length) { const i = z.getAttribute('spid'), k = tief(z, 'dgm')[0].getAttribute('id') + tief(z, 'dgm')[0].getAttribute('bldStep'); (smart[i] = smart[i] || new Set()).add(k); }

    const ziel = c => {
      const z = tief(c, 'spTgt')[0]; if (!z) return null; const id = z.getAttribute('spid'), b = `[data-s="${+id}"]`, pr = tief(z, 'pRg')[0]; if (!doku.querySelector(b)) return null;
      if (pr) return { id, wahl: Array.from({ length: zahl(pr, 'end') - zahl(pr, 'st') + 1 }, (_, i) => `${b} [data-p="${zahl(pr, 'st') + i}"]`).filter(w => doku.querySelector(w)) }; if (kind(z, 'bg')) return { id, wahl: [`${b}>[data-b]`] };
      const ch = tief(z, 'chart')[0]; if (ch && ch.getAttribute('bldStep') && doku.querySelector(b + ' [data-r]')) { const s = zahl(ch, 'seriesIdx', -1), k = zahl(ch, 'categoryIdx', -1), w = `${b} ${s < 0 && k < 0 ? '[data-r="gitter"]' : (s >= 0 ? `[data-r="${s}"]` : '') + (k >= 0 ? `[data-c="${k}"]` : '')}`; return { id, wahl: doku.querySelector(w) ? [w] : [] }; }
      const dg = tief(z, 'dgm')[0]; if (dg) { const n = doku.querySelectorAll(b + ' [data-t]').length, m = smart[id].size, k = dg.getAttribute('id') + dg.getAttribute('bldStep'), j = [...smart[id]].indexOf(k); if (n && m > 1) return { id, wahl: Array.from({ length: n }, (_, i) => i).filter(i => Math.min(m - 1, Math.floor(i * m / n)) === j).map(i => `${b} [data-t="${i}"]`) }; }
      return { id, wahl: [b] };
    };
    /* Text in Buchstaben oder Wörter zerlegen, damit sie einzeln kommen können */
    const teile = (w, art) => { for (const e of doku.querySelectorAll(w)) { if (geteilt.has(e)) continue; geteilt.set(e, 1); const wk = doku.createTreeWalker(e, 4), t = []; while (wk.nextNode()) if (wk.currentNode.data.trim() && !wk.currentNode.parentElement.closest('svg')) t.push(wk.currentNode); for (const n of t) { const f = doku.createDocumentFragment(); for (const x of n.data.split(/(\s+)/)) { if (!x.trim()) { f.append(x); continue; } const s = doku.createElement('span'); s.setAttribute('style', 'display:inline-block;white-space:nowrap'); if (art === 'wd') { s.setAttribute('data-z', ''); s.textContent = x; } else for (const b of x) { const q = doku.createElement('span'); q.setAttribute('data-z', ''); q.setAttribute('style', 'display:inline-block'); q.textContent = b; s.append(q); } f.append(s); } n.replaceWith(f); } } };

    function effekt(c, ab, st) {
      const klasse = c.getAttribute('presetClass'), art = klasse === 'entr' ? 'rein' : klasse === 'exit' ? 'raus' : 'mit', Z = ziel(c), film = tief(c, 'cmd')[0];
      if (film) { const id = tief(film, 'spTgt')[0]?.getAttribute('spid'), b = film.getAttribute('cmd') || ''; if (id && doku.querySelector(`[data-s="${+id}"] video`)) st.mit.push({ wahl: `[data-s="${+id}"] video`, film: /^play/.test(b) ? 'an' : /^toggle/.test(b) ? 'um' : 'aus', opt: { delay: ab, duration: 0 }, n: lfd++ }); if (klasse === 'mediacall') return 0; }
      if (!Z || !Z.wahl.length) return 0; const el = doku.querySelector(Z.wahl[0]), obj = doku.querySelector(`[data-s="${+Z.id}"]`), px = n => parseFloat(obj.style[n]) || 0;
      const w0 = (px('width') || 1) / bw, h0 = (px('height') || 1) / bh, x0 = px('left') / bw + w0 / 2, y0 = px('top') / bh + h0 / 2, V = { ppt_x: x0, ppt_y: y0, ppt_w: w0, ppt_h: h0, ppt_r: 0, r: 0 }, basis = stand[Z.id] || (stand[Z.id] = { x: 0, y: 0, sx: 1, sy: 1, rot: 0 });
      const B = VERHALTEN.flatMap(n => tief(c, n)).filter(e => e.localName !== 'cmd').map(e => { const cb = kind(e, 'cBhvr'), t = kind(cb, 'cTn'); let d = warte(t), p = e.parentElement; while (p && p !== c) { if (p.localName === 'cTn') d += warte(p); p = p.parentElement; } const D = e.localName === 'set' ? zeit(t, 'dur', 1) : zeit(t, 'dur', 500), rep = zeit(t, 'repeatCount', 1000) / 1000; return { e, art: e.localName, d, D: isFinite(D) ? Math.max(1, D) : 1, tf: (t?.getAttribute('tmFilter') || '').split(';').map(q => q.split(',').map(Number)).filter(q => q.length === 2 && q.every(v => !isNaN(v))), a: zahl(t, 'accel') / 1e5, z: zahl(t, 'decel') / 1e5, rev: t?.getAttribute('autoRev') === '1' || t?.getAttribute('autoRev') === 'true', rep: rep || 1, hold: t?.getAttribute('fill') === 'hold' || t?.getAttribute('fill') === 'freeze' || !isFinite(D), n: tief(cb, 'attrName').map(q => q.textContent)[0] || '' }; }).sort((a, b) => a.d - b.d);
      const ewigB = B.some(b => !isFinite(b.rep)); let L = 1; for (const b of B) L = Math.max(L, b.d + (b.art === 'set' ? (b.hold ? 0 : b.D) : b.D * (b.rev ? 2 : 1) * (isFinite(b.rep) ? b.rep : 1)));
      const kurve = (b, p) => { const f = b.tf; if (!f.length) return p; let k = 1; while (k < f.length - 1 && f[k][0] < p) k++; const m = f[k - 1], o = f[Math.min(k, f.length - 1)]; return m[1] + (o[1] - m[1]) * Math.max(0, Math.min(1, (p - m[0]) / (o[0] - m[0] || 1))); };
      const anteil = (b, t) => { let u = t - b.d; if (u < 0) return null; const eins = b.D * (b.rev ? 2 : 1), ges = eins * (isFinite(b.rep) ? b.rep : 1); if (u >= ges - .001) { if (u > ges + .5 && !b.hold) return null; return kurve(b, sanft(b.rev ? 0 : (b.rep % 1 || 1), b.a, b.z)); } u = (u % eins) / b.D; return kurve(b, sanft(u > 1 ? 2 - u : u, b.a, b.z)); };
      const wertVon = (q, V) => { const v = q && q.firstElementChild; if (!v) return 0; const x = v.getAttribute('val'); return v.localName === 'strVal' ? rechne(x, V) : +x || 0; };
      for (const b of B) {
        const e = b.e; if (b.art === 'anim') { const tv = tief(kind(e, 'tavLst'), 'tav').map(q => ({ t: zahl(q, 'tm') / 1e5, f: q.getAttribute('fmla'), v: wertVon(kind(q, 'val'), V) })), von = e.getAttribute('from'), zu = e.getAttribute('to'), um = e.getAttribute('by'), grund = b.n in V ? V[b.n] : b.n === 'style.opacity' ? 1 : 0, a = von != null ? rechne(von, V) : um != null ? 0 : grund; b.rel = um != null && von == null; b.disk = e.getAttribute('calcmode') === 'discrete'; b.tv = tv; b.wert = p => { if (!tv.length) return a + ((zu != null ? rechne(zu, V) : a + rechne(um || 0, V)) - a) * p; let k = 1; while (k < tv.length - 1 && tv[k].t < p) k++; const m = tv[k - 1], o = tv[Math.min(k, tv.length - 1)], q = o === m ? 0 : Math.max(0, Math.min(1, (p - m.t) / (o.t - m.t || 1))), x = b.disk ? (p >= o.t ? o.v : m.v) : m.v + (o.v - m.v) * q; return m.f ? rechne(m.f, { ...V, $: x }) : x; }; }
        else if (b.art === 'animEffect') { const f = (e.getAttribute('filter') || '').split(';')[0].trim(); b.f = f; b.raus = e.getAttribute('transition') === 'out'; b.dicht = f === 'image' ? parseFloat(/opacity:\s*([\d.]+)/.exec(e.getAttribute('prLst') || '')?.[1] ?? 1) : null; if (f !== 'image' && f !== 'fade' && !maske(f, .5)) b.f = 'fade'; }
        else if (b.art === 'animScale') { const q = n => { const k = kind(e, n); return k ? [zahl(k, 'x', 1e5) / 1e5, zahl(k, 'y', 1e5) / 1e5] : null; }, von = q('from') || [1, 1], zu = q('to') || (q('by') || [1, 1]).map((v, i) => von[i] * v); b.wert = p => [von[0] + (zu[0] - von[0]) * p, von[1] + (zu[1] - von[1]) * p]; }
        else if (b.art === 'animRot') { const f = zahl(e, 'from') / 60000, zu = e.getAttribute('to') != null ? zahl(e, 'to') / 60000 : f + zahl(e, 'by') / 60000; b.wert = p => f + (zu - f) * p; } else if (b.art === 'animMotion') { const t = e.getAttribute('path'), um = kind(e, 'by') || kind(e, 'to'); b.wert = t ? pfad(t) : p => [zahl(um, 'x') / 1e5 * p, zahl(um, 'y') / 1e5 * p]; }
      }
      const nutzt = { translate: false, scale: false, rotate: false, opacity: art !== 'mit', clip: false }, farben = [];
      for (const b of B) { if (/^ppt_[xy]$/.test(b.n) || b.art === 'animMotion') nutzt.translate = true; if (/^ppt_[wh]$/.test(b.n) || b.art === 'animScale') nutzt.scale = true; if (b.art === 'animRot' || (b.art === 'anim' && /rotation|^r$|ppt_r/.test(b.n))) nutzt.rotate = true; if (b.n === 'style.visibility' || b.n === 'style.opacity' || b.f === 'fade' || b.f === 'image') nutzt.opacity = true; else if (b.f) nutzt.clip = true; }
      const lage = t => {
        const s = { x: x0, y: y0, w: w0, h: h0, rot: 0, op: 1, da: art === 'rein' ? 0 : 1, clip: 'none', m: null, sx: 1, sy: 1 };
        for (const b of B) {
          if (b.art === 'set') { if (t < b.d - 1e-6 || (!b.hold && t >= b.d + b.D)) continue; const v = kind(b.e, 'to')?.firstElementChild?.getAttribute('val'); if (b.n === 'style.visibility') s.da = v === 'visible' ? 1 : 0; else if (b.n === 'style.opacity') s.op = +v || 0; else if (/rotation|^r$/.test(b.n)) s.rot = +v || 0; continue; }
          const p = anteil(b, t); if (p == null) continue;
          if (b.art === 'anim') { const v = b.wert(p), k = { ppt_x: 'x', ppt_y: 'y', ppt_w: 'w', ppt_h: 'h', 'style.opacity': 'op' }[b.n]; if (k) s[k] = b.rel ? s[k] + v : v; else if (/rotation|^r$|ppt_r/.test(b.n)) s.rot = b.rel ? s.rot + v : v; }
          else if (b.art === 'animEffect') { const q = b.raus ? 1 - p : p; if (b.f === 'fade') s.op *= q; else if (b.f === 'image') s.op = b.dicht; else if (q < 1) s.clip = schnitt(maske(b.f, q)); } else if (b.art === 'animScale') { const v = b.wert(p); s.sx *= v[0]; s.sy *= v[1]; } else if (b.art === 'animRot') s.rot += b.wert(p); else if (b.art === 'animMotion') s.m = b.wert(p);
        }
        return { x: (s.x - x0) * bw + (s.m ? s.m[0] * bw : basis.x), y: (s.y - y0) * bh + (s.m ? s.m[1] * bh : basis.y), sx: basis.sx * s.sx * s.w / w0, sy: basis.sy * s.sy * s.h / h0, rot: basis.rot + s.rot, op: Math.max(0, Math.min(1, s.op * s.da)), clip: s.clip };
      };
      /* Zeitpunkte: jede Stützstelle, dazwischen etwa 30 Bilder pro Sekunde. Überflüssige fallen danach weg. */
      const zp = new Set([0, L]); for (const b of B) { if (b.art === 'set') { zp.add(b.d).add(Math.max(0, b.d - .01)); if (!b.hold) zp.add(b.d + b.D).add(b.d + b.D - .01); continue; } const eins = b.D * (b.rev ? 2 : 1); for (let k = 0; k < (isFinite(b.rep) ? Math.min(b.rep, 20) : 1); k++) { const s = b.d + k * eins; zp.add(s); if (k) zp.add(s - .01); if (!b.hold) zp.add(s + b.D * (b.rev ? 2 : 1) + .6); if (b.rev) zp.add(s + b.D); for (const v of b.tf) zp.add(s + v[0] * b.D); for (const v of b.tv || []) { zp.add(s + v.t * b.D); if (b.disk) zp.add(s + v.t * b.D - .01); } } if (b.d) zp.add(b.d - .01); }
      const grob = B.some(b => /^(dissolve|pixelate|checker|random)/.test(b.f || '')), n = Math.min(grob ? 18 : 140, Math.ceil(L / 33)); for (let i = 1; i < n; i++) zp.add(L * i / n);
      let P = [...zp].filter(t => t >= 0 && t <= L).sort((a, b) => a - b).map(t => ({ t, ...lage(t) })); const F = [['x', .4], ['y', .4], ['sx', .003], ['sy', .003], ['rot', .15], ['op', .004]].filter(([k]) => nutzt[{ x: 'translate', y: 'translate', sx: 'scale', sy: 'scale', rot: 'rotate', op: 'opacity' }[k]]);
      const behalten = new Set([0, P.length - 1]), sieb = (a, b) => { if (b - a < 2) return; let m = 0, wo = -1; for (let i = a + 1; i < b; i++) { const q = (P[i].t - P[a].t) / (P[b].t - P[a].t || 1); let f = nutzt.clip && P[i].clip !== P[a].clip ? 2 + Math.min(i - a, b - i) : 0; for (const [k, tol] of F) f = Math.max(f, Math.abs(P[i][k] - P[a][k] - (P[b][k] - P[a][k]) * q) / tol); if (f > m) { m = f; wo = i; } } if (m > 1) { behalten.add(wo); sieb(a, wo); sieb(wo, b); } }; sieb(0, P.length - 1); P = P.filter((_, i) => behalten.has(i));
      const ende = lage(L + 1), kf = P.map(p => { const o = { offset: Math.min(1, +(p.t / L).toFixed(5)) }; if (nutzt.translate) o.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`; if (nutzt.scale) o.scale = `${p.sx.toFixed(4)} ${p.sy.toFixed(4)}`; if (nutzt.rotate) o.rotate = p.rot.toFixed(2) + 'deg'; if (nutzt.opacity) o.opacity = +p.op.toFixed(3); if (nutzt.clip) o.clipPath = p.clip; return o; });
      if (nutzt.clip) for (let i = 0; i < kf.length; i++) if (kf[i].clipPath === 'none') kf[i].clipPath = 'polygon(nonzero,-6% -6%,106% -6%,106% 106%,-6% 106%,-6% -6%)';
      if (art !== 'rein' && kf.length) { const l = { ...kf[kf.length - 1], offset: 1 }; if (nutzt.translate) l.translate = `${ende.x.toFixed(1)}px ${ende.y.toFixed(1)}px`; if (nutzt.scale) l.scale = `${ende.sx.toFixed(4)} ${ende.sy.toFixed(4)}`; if (nutzt.rotate) l.rotate = ende.rot.toFixed(2) + 'deg'; if (nutzt.opacity && art === 'mit') l.opacity = +ende.op.toFixed(3); kf.push(l); }
      /* Wiederholung, Hin und Her und Beschleunigung des ganzen Effekts */
      const rev = /^(1|true)$/.test(c.getAttribute('autoRev') || ''), rR = zeit(c, 'repeatCount', 1000) / 1000 || 1, rD = zeit(c, 'repeatDur', null), rep = ewigB || rR === Infinity || rD === Infinity ? 1e6 : rD ? rD / L : rR, a = zahl(c, 'accel') / 1e5, z = zahl(c, 'decel') / 1e5; if (a || z) { const uk = u => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; sanft(m, a, z) < u ? lo = m : hi = m; } return +hi.toFixed(5); }; kf.forEach(k => k.offset = uk(k.offset)); }
      const tempo = zahl(c, 'spd', 1e5) / 1e5, dauer = L / (tempo > 0 ? tempo : 1), opt = { duration: +dauer.toFixed(1), delay: ab, easing: 'linear', fill: art === 'rein' ? 'backwards' : 'both', iterations: rep * (rev ? 2 : 1), direction: rev ? 'alternate' : 'normal' };
      const it = kind(c, 'iterate'), je = it && /^(lt|wd)$/.test(it.getAttribute('type') || '') ? it.getAttribute('type') : null, sta = je ? (kind(it, 'tmPct') ? zahl(kind(it, 'tmPct'), 'val') / 1e5 * dauer : zeit(kind(it, 'tmAbs'), 'val', 50)) : 0; let zahlZ = 0; if (je) for (const w of Z.wahl) { teile(w, je); zahlZ = Math.max(zahlZ, doku.querySelectorAll(w + ' [data-z]').length); }
      if (Object.values(nutzt).some(Boolean)) for (const w of Z.wahl) st[art].push({ wahl: w, kf, opt, n: lfd++, ...(je && zahlZ ? { staffel: +sta.toFixed(1) } : {}) });
      /* Farben und Schriftschnitt: gehören an Text, Fläche oder Linie, nicht an den Kasten */
      for (const b of B) {
        const eig = { 'style.color': ['span', 'color'], fillcolor: ['[data-g]', 'backgroundColor'], 'fill.color': ['[data-g]', 'backgroundColor'], 'stroke.color': ['[data-l]', 'stroke'], 'style.fontWeight': ['span', 'fontWeight'], 'style.fontStyle': ['span', 'fontStyle'], 'style.textDecorationUnderline': ['span', 'textDecoration'] }[b.n]; if (!eig || !/^(set|animClr)$/.test(b.art)) continue;
        const zu = kind(b.e, 'to'), hsl = tief(kind(b.e, 'by'), 'hsl')[0], o = { duration: b.D, delay: ab + b.d, easing: 'linear', fill: b.hold ? 'both' : 'none', iterations: (isFinite(b.rep) ? b.rep : 1e6) * (b.rev ? 2 : 1), direction: b.rev ? 'alternate' : 'normal' }; let v = null; if (zu) { const cl = tief(zu, 'clrVal')[0] || zu; v = farbe(cl); if (!v) { const s = zu.firstElementChild?.getAttribute('val'); v = eig[1] === 'textDecoration' ? (s === 'true' ? 'underline' : 'none') : /^[\w -]+$/.test(s || '') ? s : null; } }
        for (const w of Z.wahl) { if (v) farben.push({ wahl: `${w} ${eig[0]}`, kf: b.art === 'set' ? [{ [eig[1]]: v }, { [eig[1]]: v }] : [{ [eig[1]]: v }], opt: o, n: lfd++ }); else if (hsl) farben.push({ wahl: `${w} ${eig[0]}`, kf: [{ filter: 'none' }, { filter: `brightness(${Math.max(0, 1 + zahl(hsl, 'l') / 1e5).toFixed(2)}) saturate(${Math.max(0, 1 + zahl(hsl, 's') / 1e5).toFixed(2)})` }], opt: o, n: lfd++ }); }
      }
      st.mit.push(...farben.filter(f => doku.querySelector(f.wahl)));
      if (art === 'mit') { if (nutzt.translate) { basis.x = ende.x; basis.y = ende.y; } if (nutzt.scale) { basis.sx = ende.sx; basis.sy = ende.sy; } if (nutzt.rotate) basis.rot = ende.rot; }
      if (art === 'rein') for (const w of Z.wahl) st.text += '\n' + [...new Set([...doku.querySelectorAll(w)].map(q => q.hasAttribute('data-r') ? q.getAttribute('data-n') || '' : q.querySelector('svg [data-r]') ? [...new Set([...q.querySelectorAll('[data-r]')].map(x => x.getAttribute('data-n')))].join('\n') : q.querySelector('p') ? [...q.querySelectorAll('p')].map(x => x.textContent.trim().replace(/^[•▪●■❑❖➢✓–—‣◦-]\s*/, '')).filter(Boolean).join('\n') : q.textContent.trim()))].join('\n');
      return dauer * (rep < 1e5 ? rep * (rev ? 2 : 1) : 1) + sta * zahlZ;
    }
    const lies = (par, erster, st) => {
      const mit = tief(par, 'cTn').filter(c => c.getAttribute('presetClass')); if (!mit.length) return null; const auto = erster && mit[0].getAttribute('nodeType') !== 'clickEffect'; st = auto ? start : st; let ende = 0, gruppe = 0, letzter = 0;
      for (const c of mit) { let d = warte(c), p = c.parentElement, mitte = 0; while (p && p !== par) { if (p.localName === 'cTn' && p.parentElement !== par) mitte += warte(p); p = p.parentElement; } if (c.getAttribute('nodeType') === 'afterEffect') { if (!mitte && c !== mit[0] && gruppe < ende) mitte = ende; } else if (!mitte) mitte = letzter; gruppe = letzter = mitte; ende = Math.max(ende, mitte + d + effekt(c, mitte + d, st)); } return auto;
    };
    const leer = () => ({ rein: [], raus: [], mit: [], text: '' }), voll = s => s.rein.length || s.raus.length || s.mit.length;
    kinder(kind(haupt, 'childTnLst'), 'par').forEach((p, i) => { const st = leer(); if (lies(p, i === 0, st) === false && voll(st)) bau.push(st); });
    /* Auslöser auf Objekten: kommen als weitere Klicks am Ende. Bei Videos nur, wenn sie sonst nie starten würden. */
    for (const q of alle.filter(c => c.getAttribute('nodeType') === 'interactiveSeq')) for (const p of kinder(kind(q, 'childTnLst'), 'par')) { const st = leer(); lies(p, false, st); if (!voll(st)) continue; const nurFilm = !st.rein.length && !st.raus.length && st.mit.every(x => x.film); if (nurFilm) { const schon = [start, ...bau].flatMap(s => s.mit).some(x => x.film && st.mit.some(y => y.wahl === x.wahl)); if (schon) continue; st.mit.forEach(x => x.film = 'an'); } else fehlt.add('Auslöser auf Objekten kommen als normale Klicks am Ende der Folie'); bau.push(st); }
    for (const m of tief(T, 'cMediaNode')) { const id = tief(m, 'spTgt')[0]?.getAttribute('spid'), v = id && doku.querySelector(`[data-s="${+id}"] video`); if (!v) continue; if (zeit(kind(m, 'cTn'), 'repeatCount', 1000) === Infinity) v.setAttribute('loop', ''); if (m.getAttribute('mute') === '1') v.setAttribute('muted', ''); }
    for (const v of doku.querySelectorAll('[data-s] video')) { const w = `[data-s="${v.closest('[data-s]').getAttribute('data-s')}"] video`; if (![start, ...bau].some(s => s.mit.some(x => x.film && x.wahl === w))) bau.push({ ...leer(), mit: [{ wahl: w, film: 'an', opt: { delay: 0, duration: 0 }, n: lfd++ }] }); }
    for (const s of bau) if (!s.text.trim() && s.mit.length) s.text = [...new Set(s.mit.filter(x => !x.film).map(x => x.wahl.replace(/ (span|\[data-[gl]\])$/, '')))].map(w => doku.querySelector(w)?.textContent.trim() || '').join('\n');
    return { start, bau, wechsel: uebergang(suche('transition'), fehlt), fehlt: [...fehlt] };
  };

  const RICHT = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1], lu: [-1, -1], ru: [1, -1], ld: [-1, 1], rd: [1, 1] };
  function uebergang(t, fehlt) {
    if (!t) return { art: 'cut', dauer: 0 }; const e = [...t.children].find(c => !/^(sndAc|extLst)$/.test(c.localName)), d = [...t.attributes].find(a => a.localName === 'dur'), dauer = Math.min(20000, d ? +d.value || 1 : { fast: 500, med: 750, slow: 1000 }[t.getAttribute('spd') || 'fast'] || 500);
    if (zahl(t, 'advTm') && t.getAttribute('advClick') === '0') fehlt.add('Folien wechseln nicht nach Zeit, sondern wenn du weitersprichst'); if (!e) return { art: 'cut', dauer: 0 };
    let art = e.localName, dir = e.getAttribute('dir') || ''; const o = e.getAttribute('orient') || (/vert|horz/.test(dir) ? dir : ''), V = o === 'vert' ? 'Vertical' : 'Horizontal', R = RICHT[dir] || (art === 'wipe' || art === 'push' || art === 'cover' || art === 'pull' ? RICHT.l : null), x = { dauer };
    if (art === 'prstTrans') art = e.getAttribute('prst') || art;
    switch (art) {
      case 'cut': return e.getAttribute('thruBlk') === '1' ? { art: 'schwarz', dauer: 200 } : { art: 'cut', dauer: 0 }; case 'fade': return { art: e.getAttribute('thruBlk') === '1' ? 'schwarz' : 'fade', ...x }; case 'morph': return { art: 'morph', ...x };
      case 'push': case 'pan': case 'conveyor': case 'ferris': case 'gallery': if (/conveyor|ferris|gallery/.test(art)) fehlt.add(`Übergang „${art}“ kommt als Schieben`); return { art: 'push', r: R || RICHT.l, ...x }; case 'cover': return { art: 'cover', r: R, ...x }; case 'pull': return { art: 'pull', r: R, ...x };
      case 'wipe': return { art: 'maske', f: `wipe(${{ l: 'right', r: 'left', u: 'down', d: 'up' }[dir || 'l']})`, ...x }; case 'split': case 'doors': return { art: 'maske', f: `barn(${dir === 'in' && art === 'split' ? 'in' : 'out'}${art === 'doors' && !o ? 'Vertical' : V})`, ...x };
      case 'circle': case 'diamond': case 'plus': case 'wedge': return { art: 'maske', f: art === 'wedge' ? art : art + '(out)', ...x }; case 'zoom': return { art: 'maske', f: `box(${dir === 'in' ? 'in' : 'out'})`, ...x }; case 'wheel': case 'wheelReverse': return { art: 'maske', f: `wheel(${zahl(e, 'spokes', 4)})`, ...x };
      case 'blinds': return { art: 'maske', f: `blinds(${dir === 'vert' ? 'vertical' : 'horizontal'})`, ...x }; case 'checker': return { art: 'maske', f: `checkerboard(${dir === 'vert' ? 'down' : 'across'})`, ...x }; case 'comb': case 'randomBar': return { art: 'maske', f: `randombar(${dir === 'vert' ? 'vertical' : 'horizontal'})`, ...x }; case 'dissolve': return { art: 'maske', f: 'dissolve', ...x };
      case 'strips': return { art: 'maske', f: `strips(${{ lu: 'upLeft', ru: 'upRight', ld: 'downLeft', rd: 'downRight' }[dir] || 'upLeft'})`, ...x }; case 'newsflash': return { art: 'dreh', ...x }; case 'flythrough': case 'warp': return { art: 'flug', aus: dir === 'out', ...x }; case 'flash': return { art: 'blitz', ...x }; case 'reveal': return { art: 'schwarz', ...x };
      case 'flip': case 'switch': case 'prism': return { art: 'wuerfel', flach: art !== 'prism', r: dir === 'r' ? 1 : -1, ...x };
    }
    fehlt.add(`Übergang „${art}“ kommt als Überblendung`); return { art: 'fade', ...x };
  }
  g.rechnePpt = rechne;
})(window);
