/* Liest den Web-Export aus Claude Slides („Web page (.html)“): Folien, Notizen und jede Animation */
(function (g) {
  const TAGS = new Set('section div p span b strong i em u s small sub sup br hr h1 h2 h3 h4 h5 h6 ul ol li blockquote img figure figcaption table colgroup col thead tbody tfoot tr td th svg g path rect circle ellipse line polyline polygon text tspan defs lineargradient radialgradient stop clippath mask use video'.split(' '));
  const ATTR = /^(style|class|id|dir|lang|role|alt|width|height|colspan|rowspan|span|viewbox|preserveaspectratio|d|fill|fill-rule|clip-rule|fill-opacity|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray|stroke-opacity|opacity|transform|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|points|offset|stop-color|stop-opacity|gradientunits|gradienttransform|clip-path|mask|text-anchor|font-size|font-weight|font-family|vector-effect|aria-label|aria-hidden|data-[spngbftrclz]|data-frame-id|playsinline|preload|loop|muted|stroke-linejoin)$/i;
  /* Dateien kommen von außen: nur bekannte Elemente und Eigenschaften übernehmen, nichts Ausführbares, nichts Nachgeladenes */
  function saeubern(e) {
    for (const k of [...e.childNodes]) { if (k.nodeType === 3) continue; if (k.nodeType !== 1 || !TAGS.has(k.localName.toLowerCase())) { k.remove(); continue; } saeubern(k); }
    for (const a of [...e.attributes]) {
      const n = a.name.toLowerCase(); if (n === 'src' && /^(img|video)$/.test(e.localName)) { if (!/^bild:\d+$/.test(a.value)) e.removeAttribute(a.name); continue; } if (n === 'href' || n === 'xlink:href') { if (!/^#[\w-]+$/.test(a.value)) e.removeAttribute(a.name); continue; }
      if (!ATTR.test(n)) { e.removeAttribute(a.name); continue; } if (/url\(/i.test(a.value)) { const w = a.value.replace(/url\(\s*(['"]?)(?!bild:\d|#)[^)]*\)/gi, 'none'); e.setAttribute(a.name, w); } if (/expression\(|javascript:/i.test(a.value)) e.removeAttribute(a.name);
    }
    return e;
  }
  const RAHMEN = { fade: [{ opacity: 0 }, { opacity: 1 }], rise: [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], pop: [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], wipe: [{ clipPath: 'inset(-40px 100% -40px -40px)' }, { clipPath: 'inset(-40px)' }] };

  async function liesClaude(text) {
    const D = new DOMParser().parseFromString(text, 'text/html'), S = [...D.querySelectorAll('[data-document-role="page"]')]; if (!S.length) return null;
    let mo = {}; try { mo = JSON.parse(D.getElementById('deck-motion').textContent); } catch {} const bilder = [], nr = new Map();
    const bild = async u => { if (nr.has(u)) return nr.get(u); const b = await (async () => { const [k, d] = [u.slice(5, u.indexOf(',')), u.slice(u.indexOf(',') + 1)], roh = /;base64/i.test(k) ? atob(d) : unescape(d), a = Uint8Array.from(roh, c => c.charCodeAt(0)); return new Blob([a], { type: k.split(';')[0] || 'image/png' }); })(); bilder.push(b); nr.set(u, bilder.length - 1); return bilder.length - 1; };
    const folien = [];
    for (const [i, s] of S.entries()) {
      const f = s.querySelector('.slide') || s; for (const m of f.querySelectorAll('img')) { const u = m.getAttribute('src') || ''; if (u.startsWith('data:image/')) m.setAttribute('src', 'bild:' + await bild(u)); else m.remove(); }
      for (const e of f.querySelectorAll('[style*="url("]')) { let st = e.getAttribute('style'); for (const m of st.match(/url\((["']?)data:image\/[^)]*\)/g) || []) st = st.replace(m, `url(bild:${await bild(m.replace(/^url\(["']?|["']?\)$/g, ''))})`); e.setAttribute('style', st); }
      const w = +f.getAttribute('data-canvas-width') || mo.w || 1920, h = +f.getAttribute('data-canvas-height') || mo.h || 1080, k = Math.min(1920 / w, 1080 / h), M = (mo.slides || [])[i] || {}, titel = s.getAttribute('data-label') || '', notiz = s.getAttribute('data-speaker-notes') || '';
      saeubern(f); const texte = [...f.querySelectorAll('[data-frame-id]')].filter(e => !e.parentElement.closest('[data-frame-id]')).map(e => zeilen(e)).filter(Boolean), finde = id => f.querySelector(`[data-frame-id="${CSS.escape(String(id).split('\0')[0])}"]`);
      const plan = (e, n) => { const p = (M.plays || []).find(q => q.key === e.id && q.step === n)?.spec, t = e.timing || {}; return { id: String(e.id).split('\0')[0], kf: rahmen(p ? p.keyframes : RAHMEN[e.effect] || RAHMEN.fade), opt: zeitplan(p ? p.options : { duration: t.duration || 400, delay: t.delay || 0, easing: t.easing }) }; };
      const bau = []; (M.steps || []).forEach((q, n) => { if (!n) return; const st = { rein: [], raus: [], text: '' }; for (const e of q.events || []) { const z = finde(e.id); if (!z) continue; (e.dir === 'out' ? st.raus : st.rein).push(plan(e, n)); if (e.dir !== 'out') st.text += '\n' + zeilen(z); } if (q.auto && bau.length) { const v = bau[bau.length - 1]; v.rein.push(...st.rein.map(x => ({ ...x, opt: { ...x.opt, delay: (x.opt.delay || 0) + 500 } }))); v.raus.push(...st.raus); v.text += st.text; } else bau.push(st); });
      const ankunft = (M.arrivals || []).filter(a => finde(a.key) && a.keyframes).map(a => ({ id: String(a.key).split('\0')[0], kf: rahmen(a.keyframes), opt: zeitplan(a.options || {}) }));
      f.setAttribute('style', (f.getAttribute('style') || '') + ';position:absolute;inset:0'); f.className = '';
      folien.push({ html: `<section style="background:#000"><div style="position:absolute;transform-origin:0 0;width:${w}px;height:${h}px;left:${((1920 - w * k) / 2).toFixed(1)}px;top:${((1080 - h * k) / 2).toFixed(1)}px;transform:scale(${k.toFixed(5)})">${f.outerHTML}</div></section>`, titel, text: texte.join('\n'), notiz, bau, ankunft });
    }
    const css = [...D.querySelectorAll('style')].map(e => e.textContent).join('\n'), schriften = [];
    for (const b of css.match(/@font-face\s*\{[^}]*\}/g) || []) { const n = b.match(/font-family:\s*["']?([^;"']+)/), u = b.match(/url\(["']?(data:(?:font|application)\/[^"')]+)/), w = b.match(/font-weight:\s*([\d ]+)/), s = b.match(/font-style:\s*(\w+)/); if (n && u) schriften.push({ name: n[1].trim(), daten: u[1], weight: w ? w[1].trim() : 'normal', style: s ? s[1] : 'normal' }); }
    const links = [...new Set([...D.querySelectorAll('link[rel=stylesheet]')].map(l => l.getAttribute('href') || '').filter(h => /^https:\/\/fonts\.googleapis\.com\/css2?\?/.test(h)))];
    return { folien, bilder, schriften, links, titel: D.title };
  }
  const zeilen = e => { const h = [...e.querySelectorAll('*')].filter(x => ![...x.childNodes].some(c => c.nodeType === 1 && !/^(span|b|strong|i|em|u|br|s|sub|sup)$/.test(c.localName)) && x.textContent.trim() && !/^(span|b|strong|i|em|u|s|sub|sup)$/.test(x.localName)); return (h.length ? h.map(x => x.textContent.trim()).join('\n') : e.textContent.trim()); };
  const ERLAUBT = new Set(['offset', 'easing', 'composite', 'opacity', 'transform', 'clipPath', 'filter', 'translate', 'scale', 'rotate', 'transformOrigin', 'width', 'height', 'color', 'backgroundColor', 'letterSpacing', 'strokeDashoffset']);
  const rahmen = k => (Array.isArray(k) ? k : []).slice(0, 40).map(r => Object.fromEntries(Object.entries(r).filter(([n, v]) => ERLAUBT.has(n) && !/url\(/i.test(String(v)))));
  const zeitplan = o => ({ duration: Math.min(8000, +o.duration || 400), delay: Math.min(8000, Math.max(0, +o.delay || 0)), easing: /^[\w-]+(\([\d., -]+\))?$/.test(o.easing || '') ? o.easing : 'ease', fill: 'both', iterations: Math.min(20, +o.iterations || 1), direction: /^(normal|reverse|alternate|alternate-reverse)$/.test(o.direction) ? o.direction : 'normal' });
  g.liesClaude = liesClaude; g.saeubern = saeubern; g.RAHMEN = RAHMEN;
})(window);
