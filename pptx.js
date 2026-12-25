/* Liest PowerPoint-Dateien: Text, Notizen und eine nachgezeichnete Ansicht jeder Folie */
(function (g) {
  const kinder = (e, n) => e ? [...e.children].filter(c => c.localName === n) : [], kind = (e, ...w) => { for (const n of w) e = e && [...e.children].find(c => c.localName === n); return e || null; };
  const tief = (e, n) => e ? [...e.getElementsByTagNameNS('*', n)] : [], zahl = (e, a, x = 0) => { const v = e && e.getAttribute(a); return v == null || v === '' ? x : +v; };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PRST = { white: 'FFFFFF', black: '000000', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', orange: 'FFA500' };
  const li = y => { y /= 255; return y <= .04045 ? y / 12.92 : ((y + .055) / 1.055) ** 2.4; }, nl = y => 255 * (y <= .0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - .055);
  const FORM = { triangle: '50% 0,100% 100%,0 100%', rtTriangle: '0 0,100% 100%,0 100%', diamond: '50% 0,100% 50%,50% 100%,0 50%', rightArrow: '0 25%,60% 25%,60% 0,100% 50%,60% 100%,60% 75%,0 75%', leftArrow: '100% 25%,40% 25%,40% 0,0 50%,40% 100%,40% 75%,100% 75%', upArrow: '25% 100%,25% 40%,0 40%,50% 0,100% 40%,75% 40%,75% 100%', downArrow: '25% 0,25% 60%,0 60%,50% 100%,100% 60%,75% 60%,75% 0', chevron: '0 0,75% 0,100% 50%,75% 100%,0 100%,25% 50%', homePlate: '0 0,80% 0,100% 50%,80% 100%,0 100%', hexagon: '25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%', parallelogram: '25% 0,100% 0,75% 100%,0 100%' };

  async function liesPptx(datei, melden) {
    const zip = await g.JSZip.loadAsync(datei), P = new DOMParser(), cache = {}, bilder = [], bildNr = {};
    const xml = async p => p in cache ? cache[p] : (cache[p] = zip.file(p) ? P.parseFromString(await zip.file(p).async('string'), 'application/xml').documentElement : null);
    const pfad = (von, ziel) => { if (ziel[0] === '/') return ziel.slice(1); const t = von.split('/').slice(0, -1); for (const s of ziel.split('/')) s === '..' ? t.pop() : s !== '.' && t.push(s); return t.join('/'); };
    const rels = async p => { const i = p.lastIndexOf('/'), r = await xml(p.slice(0, i) + '/_rels' + p.slice(i) + '.rels'), m = {}; for (const e of kinder(r, 'Relationship')) m[e.getAttribute('Id')] = { typ: e.getAttribute('Type').split('/').pop(), ziel: e.getAttribute('TargetMode') === 'External' ? null : pfad(p, e.getAttribute('Target')) }; return m; };
    const pres = await xml('ppt/presentation.xml'); if (!pres) throw new Error('keine Präsentation');
    const gr = kind(pres, 'sldSz'), B = zahl(gr, 'cx', 12192000), H = zahl(gr, 'cy', 6858000), k = Math.min(1920 / B, 1080 / H), prel = await rels('ppt/presentation.xml');
    const bild = async p => {
      if (!p || !zip.file(p)) return null; if (p in bildNr) return bildNr[p]; const typ = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp', bmp: 'image/bmp' }[p.split('.').pop().toLowerCase()];
      if (!typ) return bildNr[p] = null; bilder.push(new Blob([await zip.file(p).async('arraybuffer')], { type: typ })); return bildNr[p] = bilder.length - 1;
    };
    const folien = [], ids = kinder(kind(pres, 'sldIdLst'), 'sldId').map(e => e.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || e.getAttribute('r:id')); let ungenau = false;

    for (let nr = 0; nr < ids.length; nr++) {
      melden && melden(nr + 1, ids.length);
      const sp = prel[ids[nr]].ziel, S = await xml(sp); if (!S || S.getAttribute('show') === '0') continue;
      const sr = await rels(sp), lp = Object.values(sr).find(r => r.typ === 'slideLayout')?.ziel, L = lp && await xml(lp), lr = lp ? await rels(lp) : {}, mp = Object.values(lr).find(r => r.typ === 'slideMaster')?.ziel, M = mp && await xml(mp), mr = mp ? await rels(mp) : {}, T = await xml(Object.values(mr).find(r => r.typ === 'theme')?.ziel || 'ppt/theme/theme1.xml');
      const schema = {}; for (const c of kind(T, 'themeElements', 'clrScheme')?.children || []) { const f = c.firstElementChild; schema[c.localName] = f.getAttribute('lastClr') || f.getAttribute('val'); }
      const karte = kind(M, 'clrMap'), schrift = a => { const f = kind(T, 'themeElements', 'fontScheme', a, 'latin'); return f && f.getAttribute('typeface'); };
      const farbe = (e, ph) => {   // <a:solidFill> oder Farbknoten → css
        if (!e) return null; const c = /Clr$/.test(e.localName) ? e : [...e.children].find(x => /Clr$/.test(x.localName)); if (!c) return null; let h;
        if (c.localName === 'srgbClr') h = c.getAttribute('val'); else if (c.localName === 'sysClr') h = c.getAttribute('lastClr') || '000000'; else if (c.localName === 'prstClr') h = PRST[c.getAttribute('val')] || '808080';
        else if (c.localName === 'schemeClr') { let v = c.getAttribute('val'); if (v === 'phClr') return ph || null; v = (karte && karte.getAttribute(v)) || { tx1: 'dk1', tx2: 'dk2', bg1: 'lt1', bg2: 'lt2' }[v] || v; h = schema[v]; }
        if (!/^[0-9a-f]{6}$/i.test(h || '')) return null; let r = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), a = 1;
        for (const x of c.children) { const v = zahl(x, 'val') / 1e5; if (x.localName === 'lumMod') r = r.map(y => y * v); if (x.localName === 'lumOff') r = r.map(y => y + 255 * v); if (x.localName === 'shade') r = r.map(y => nl(li(y) * v)); if (x.localName === 'tint') r = r.map(y => nl(1 - (1 - li(y)) * v)); if (x.localName === 'alpha') a = v; }
        return `rgba(${r.map(y => Math.max(0, Math.min(255, Math.round(y)))).join(',')},${a})`;
      };
      const fuellung = async (pr, rel, ph) => {
        if (!pr) return null; if (kind(pr, 'noFill')) return 'none'; const s = kind(pr, 'solidFill'); if (s) return farbe(s, ph);
        const v = kind(pr, 'gradFill'); if (v) { const st = tief(v, 'gs').map(x => [zahl(x, 'pos') / 1000, farbe(x, ph)]).filter(x => x[1]).sort((a, b) => a[0] - b[0]), w = zahl(kind(v, 'lin'), 'ang', 5400000) / 60000 + 90; return st.length ? `linear-gradient(${w}deg,${st.map(x => x[1] + ' ' + x[0] + '%').join(',')})` : null; }
        const b = kind(pr, 'blipFill'); if (b) { const id = tief(b, 'blip')[0]?.getAttribute('r:embed'), n = await bild(rel[id]?.ziel); return n == null ? null : `url(bild:${n}) center/cover`; } return null;
      };
      const phVon = e => tief(kind(e, 'nvSpPr') || kind(e, 'nvPicPr') || kind(e, 'nvGraphicFramePr'), 'ph')[0];
      const erbe = ph => { if (!ph) return []; const t = ph.getAttribute('type') || 'body', i = ph.getAttribute('idx'), aus = [], art = x => ({ ctrTitle: 'title', subTitle: 'body', obj: 'body' }[x] || x);
        const fl = tief(kind(L, 'cSld', 'spTree'), 'sp').filter(phVon), a = fl.find(s => i && phVon(s).getAttribute('idx') === i) || fl.find(s => (phVon(s).getAttribute('type') || 'body') === t); if (a) aus.push(a);
        const m = tief(kind(M, 'cSld', 'spTree'), 'sp').filter(phVon).find(s => art(phVon(s).getAttribute('type') || 'body') === art(a ? phVon(a).getAttribute('type') || t : t)); if (m) aus.push(m); return aus; };
      const lage = x => { const o = kind(x, 'off'), e = kind(x, 'ext'); return o && e ? { x: zahl(o, 'x'), y: zahl(o, 'y'), w: zahl(e, 'cx'), h: zahl(e, 'cy'), r: zahl(x, 'rot') / 60000, fh: x.getAttribute('flipH') === '1', fv: x.getAttribute('flipV') === '1' } : null; };
      const textSammlung = [];
      const textkasten = (tb, erben, ph, w, grundfarbe) => {
        const typ = ph ? ph.getAttribute('type') || 'body' : 'andere', tst = kind(M, 'txStyles', /itle$/i.test(typ) && typ !== 'subTitle' ? 'titleStyle' : ph && !/^(dt|ftr|sldNum)$/.test(typ) ? 'bodyStyle' : 'otherStyle');
        const listen = [kind(tb, 'lstStyle'), ...erben.map(e => kind(e, 'txBody', 'lstStyle')), tst, kind(pres, 'defaultTextStyle')], bp = [tb, ...erben.map(e => kind(e, 'txBody'))].map(e => kind(e, 'bodyPr')).filter(Boolean);
        const bpa = (a, x) => { for (const b of bp) if (b.getAttribute(a) != null) return b.getAttribute(a); return x; }, passend = kind(bp[0], 'normAutofit'), fs = passend ? zahl(passend, 'fontScale', 1e5) / 1e5 : 1, ls = passend ? zahl(passend, 'lnSpcReduction', 0) / 1e5 : 0; let html = '', ganz = [], maxSz = 0, zaehl = {}, pn = -1;
        for (const p of kinder(tb, 'p')) { pn++;
          const pp = kind(p, 'pPr'), lvl = zahl(pp, 'lvl'), st = [pp, ...listen.map(l => kind(l, `lvl${lvl + 1}pPr`))].filter(Boolean), pa = (a, x) => { for (const s of st) if (s.getAttribute(a) != null) return s.getAttribute(a); return x; }, pk = n => { for (const s of st) { const c = kind(s, n); if (c) return c; } return null; };
          let zeile = '', roh = '', gross = 0, ton = 'inherit';
          for (const r of p.children) {
            if (r.localName === 'br') { zeile += '<br>'; roh += ' '; continue; } if (r.localName !== 'r' && r.localName !== 'fld') continue; const t = kind(r, 't')?.textContent || ''; roh += t;
            const rp = [kind(r, 'rPr'), ...st.map(s => kind(s, 'defRPr'))].filter(Boolean), ra = (a, x) => { for (const s of rp) if (s.getAttribute(a) != null) return s.getAttribute(a); return x; }, rk = n => { for (const s of rp) { const c = kind(s, n); if (c) return c; } return null; };
            const sz = +ra('sz', 1800) * 127 * k * fs; gross = Math.max(gross, sz); let f = rk('latin')?.getAttribute('typeface') || '+mn-lt'; f = f === '+mj-lt' ? schrift('majorFont') : f === '+mn-lt' ? schrift('minorFont') : f; f = (f || 'Arial').replace(/[^\p{L}\p{N} -]/gu, '');
            zeile += `<span style="font-size:${sz.toFixed(1)}px;font-family:'${f}',Calibri,Carlito,Arial,sans-serif;font-weight:${/^(1|true)$/.test(ra('b', '0')) ? 700 : 400};${/^(1|true)$/.test(ra('i', '0')) ? 'font-style:italic;' : ''}${ra('u', 'none') !== 'none' ? 'text-decoration:underline;' : ''}${ra('cap', '') === 'all' ? 'text-transform:uppercase;' : ''}color:${ton = farbe(kind(kind(r, 'rPr'), 'solidFill')) || (!ph && grundfarbe) || farbe(rk('solidFill')) || 'rgba(0,0,0,1)'}">${esc(t)}</span>`;
          }
          const buC = pk('buChar'), buN = pk('buAutoNum'), ohne = (() => { for (const s of st) for (const c of s.children) { if (c.localName === 'buNone') return true; if (/^bu(Char|AutoNum)$/.test(c.localName)) return false; } return true; })(), ml = +pa('marL', 0) * k, ind = +pa('indent', 0) * k; let bu = '';
          if (!ohne && roh.trim()) { zaehl[lvl] = (zaehl[lvl] || 0) + 1; bu = `<span style="display:inline-block;width:${Math.max(0, -ind).toFixed(1)}px;font-size:${gross.toFixed(1)}px;text-indent:0;color:${farbe(pk('buClr')) || ton}">${buN ? zaehl[lvl] + '.' : esc(/[\uf000-\uf0ff]/.test(buC?.getAttribute('char') || '') ? '•' : buC?.getAttribute('char') || '•')}</span>`; }
          const ab = kind(pk('lnSpc'), 'spcPct'), vor = kind(pk('spcBef'), 'spcPts'), vorP = kind(pk('spcBef'), 'spcPct'); if (!gross) gross = +(kind(p, 'endParaRPr')?.getAttribute('sz') || 1800) * 127 * k * fs;
          html += `<p data-p="${pn}" style="margin:0;margin-top:${(html ? vor ? zahl(vor, 'val') * 127 * k : vorP ? zahl(vorP, 'val') / 1e5 * gross : 0 : 0).toFixed(1)}px;padding-left:${ml.toFixed(1)}px;text-indent:${(bu || ind > 0 ? ind : 0).toFixed(1)}px;text-align:${{ ctr: 'center', r: 'right', just: 'justify' }[pa('algn', 'l')] || 'left'};line-height:${(1.2 * (ab ? zahl(ab, 'val', 1e5) / 1e5 : 1) * (1 - ls)).toFixed(3)};font-size:${gross.toFixed(1)}px">${bu}${zeile || '&nbsp;'}</p>`;
          if (roh.trim()) { ganz.push(roh.trim()); maxSz = Math.max(maxSz, gross); }
        }
        if (ganz.length && !/^(dt|ftr|sldNum)$/.test(typ)) textSammlung.push({ typ, t: ganz.join('\n'), sz: maxSz });
        const i = (a, x) => (+bpa(a, x) * k).toFixed(1); return `<div style="position:absolute;inset:0;box-sizing:border-box;padding:${i('tIns', 45720)}px ${i('rIns', 91440)}px ${i('bIns', 45720)}px ${i('lIns', 91440)}px;display:flex;flex-direction:column;justify-content:${{ ctr: 'center', b: 'flex-end' }[bpa('anchor', 't')] || 'flex-start'};${bpa('wrap', 'square') === 'none' ? 'white-space:nowrap;' : ''}">${html}</div>`;
      };
      const strich = v => Math.max(1, v).toFixed(1);
      const zeichne = async (baum, rel, tf, vorlage) => {
        let aus = '';
        for (const e of baum.children) {
          const n = e.localName; if (!['sp', 'pic', 'grpSp', 'cxnSp', 'graphicFrame', 'AlternateContent'].includes(n)) continue;
          if (n === 'AlternateContent') { const c = kind(e, 'Fallback') || kind(e, 'Choice'); if (c) aus += await zeichne(c, rel, tf, vorlage); ungenau = true; continue; }
          const ph = phVon(e), cid = [...e.children].map(q => kind(q, 'cNvPr')).find(Boolean)?.getAttribute('id'), mk = !vorlage && cid ? ` data-s="${+cid}"` : ''; if (vorlage && ph) continue; const pr = kind(e, 'spPr') || kind(e, 'grpSpPr'), erben = erbe(ph); let l = lage(kind(pr, 'xfrm') || kind(e, 'xfrm')); if (!l) for (const x of erben) if ((l = lage(kind(x, 'spPr', 'xfrm')))) break; if (!l) continue;
          if (n === 'grpSp') { const x = kind(pr, 'xfrm'), co = kind(x, 'chOff'), ce = kind(x, 'chExt'), sx = l.w / (zahl(ce, 'cx') || 1), sy = l.h / (zahl(ce, 'cy') || 1); aus += `<div${mk} style="position:absolute;inset:0">` + await zeichne(e, rel, { x: tf.x + l.x * tf.sx - zahl(co, 'x') * sx * tf.sx, y: tf.y + l.y * tf.sy - zahl(co, 'y') * sy * tf.sy, sx: tf.sx * sx, sy: tf.sy * sy }, vorlage) + '</div>'; continue; }
          const x = (tf.x + l.x * tf.sx) * k, y = (tf.y + l.y * tf.sy) * k, w = l.w * tf.sx * k, h = l.h * tf.sy * k, dreh = l.r || l.fh || l.fv ? `transform:rotate(${l.r}deg) scale(${l.fh ? -1 : 1},${l.fv ? -1 : 1});` : '', kasten = `position:absolute;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;`;
          if (n === 'graphicFrame') {
            const tb = tief(e, 'tbl')[0]; if (!tb) { ungenau = true; aus += `<div${mk} style="${kasten}background:rgba(128,128,128,.25);display:grid;place-items:center;font:28px Arial;color:#777">Diagramm: nur in der PDF sichtbar</div>`; continue; }
            const sp = tief(kind(tb, 'tblGrid'), 'gridCol').map(c => zahl(c, 'w')), su = sp.reduce((a, b) => a + b, 0) || 1, hell = farbe(P.parseFromString('<a xmlns="x"><schemeClr val="accent1"/></a>', 'text/xml').documentElement) || '#888'; let t = ''; const alles = [];
            for (const [ri, r] of kinder(tb, 'tr').entries()) { t += `<tr style="height:${(zahl(r, 'h') * k).toFixed(1)}px">`; for (const c of kinder(r, 'tc')) { if (c.getAttribute('hMerge') || c.getAttribute('vMerge')) continue; const f = await fuellung(kind(c, 'tcPr'), rel), kopf = ri === 0 && zahl(kind(tb, 'tblPr'), 'firstRow'), n0 = textSammlung.length, x = kind(c, 'txBody') ? textkasten(kind(c, 'txBody'), [], null, 0, kopf && !f ? '#fff' : null) : ''; alles.push(...textSammlung.splice(n0).map(q => q.t)); t += `<td colspan="${zahl(c, 'gridSpan', 1)}" rowspan="${zahl(c, 'rowSpan', 1)}" style="border:1px solid rgba(128,128,128,.5);vertical-align:${{ ctr: 'middle', b: 'bottom' }[kind(c, 'tcPr')?.getAttribute('anchor')] || 'top'};padding:0;background:${f || (kopf ? hell : 'transparent')}">${x.replace('position:absolute;inset:0;', '')}</td>`; } t += '</tr>'; }
            if (alles.length) textSammlung.push({ typ: 'tabelle', t: alles.join('\n'), sz: 0 }); aus += `<div${mk} style="${kasten}"><table style="width:100%;border-collapse:collapse;table-layout:fixed;border:0"><colgroup>${sp.map(c => `<col style="width:${(c / su * 100).toFixed(2)}%">`).join('')}</colgroup>${t}</table></div>`; continue;
          }
          if (n === 'pic') {
            const bf = kind(e, 'blipFill'), nrB = await bild(rel[kind(bf, 'blip')?.getAttribute('r:embed')]?.ziel); if (nrB == null) { ungenau = true; continue; } const s = kind(bf, 'srcRect'), a = ['l', 't', 'r', 'b'].map(q => zahl(s, q) / 1e5), bw = 100 / (1 - a[0] - a[2] || 1), bh = 100 / (1 - a[1] - a[3] || 1);
            aus += `<div${mk} style="${kasten}overflow:hidden;${kind(pr, 'prstGeom')?.getAttribute('prst') === 'ellipse' ? 'border-radius:50%;' : ''}${dreh}"><img alt="" src="bild:${nrB}" style="position:absolute;max-width:none;left:${(-a[0] * bw).toFixed(3)}%;top:${(-a[1] * bh).toFixed(3)}%;width:${bw.toFixed(3)}%;height:${bh.toFixed(3)}%"></div>`; continue;
          }
          const stil = kind(e, 'style'), art = kind(pr, 'prstGeom')?.getAttribute('prst') || (kind(pr, 'custGeom') ? 'frei' : 'rect'), ln = kind(pr, 'ln'), lnR = kind(stil, 'lnRef'), lf = kind(ln, 'noFill') ? null : farbe(kind(ln, 'solidFill')) || (lnR && zahl(lnR, 'idx') ? farbe(lnR) : null), lw = Math.max(1, zahl(ln, 'w', 9525) * k);
          if (n === 'cxnSp' || art === 'line') { aus += `<svg${mk} style="${kasten.replace(/width:.*$/, '')}width:${strich(w)}px;height:${strich(h)}px;overflow:visible;${dreh}" width="${strich(w)}" height="${strich(h)}"><line x1="0" y1="0" x2="${w.toFixed(1)}" y2="${h.toFixed(1)}" stroke="${lf || '#888'}" stroke-width="${lw.toFixed(1)}"/></svg>`; continue; }
          let f = await fuellung(pr, rel); if (f == null) for (const q of erben) if ((f = await fuellung(kind(q, 'spPr'), rel)) != null) break; const fr = kind(stil, 'fillRef'); if (f == null && fr && zahl(fr, 'idx')) f = farbe(fr); if (f === 'none') f = null; let form = '';
          if (art === 'frei') { const pf = tief(pr, 'path')[0], pw = zahl(pf, 'w') || l.w, phh = zahl(pf, 'h') || l.h; let d = ''; for (const c of pf?.children || []) { const pt = tief(c, 'pt').map(q => zahl(q, 'x') + ' ' + zahl(q, 'y')).join(' '); d += { moveTo: 'M', lnTo: 'L', cubicBezTo: 'C', quadBezTo: 'Q', close: 'Z' }[c.localName] ? ({ moveTo: 'M', lnTo: 'L', cubicBezTo: 'C', quadBezTo: 'Q', close: 'Z' }[c.localName] + pt) : ''; } form = `<svg style="position:absolute;inset:0;width:100%;height:100%;overflow:visible" viewBox="0 0 ${pw} ${phh}" preserveAspectRatio="none"><path d="${d}" fill="${/gradient|url/.test(f || '') ? '#888' : f || 'none'}" ${lf ? `stroke="${lf}" stroke-width="${lw.toFixed(1)}" vector-effect="non-scaling-stroke"` : ''}/></svg>`; f = null; }
          else if (!/^(rect|roundRect|ellipse|flowChart.*|snip.*|round.*|textNoShape)$/.test(art) && !FORM[art] && (f || lf)) ungenau = true;
          const flaeche = f || (lf && art !== 'frei') ? `<div style="position:absolute;inset:0;box-sizing:border-box;${f ? `background:${f};` : ''}${lf ? `border:${lw.toFixed(1)}px solid ${lf};` : ''}${art === 'ellipse' ? 'border-radius:50%;' : /^round/.test(art) ? `border-radius:${(Math.min(w, h) * 0.1667).toFixed(1)}px;` : ''}${FORM[art] ? `clip-path:polygon(${FORM[art]});` : ''}"></div>` : '';
          const tx = kind(e, 'txBody'), hatText = tx && tief(tx, 't').some(q => q.textContent.trim()), leerePh = ph && !hatText; const t = hatText ? textkasten(tx, erben, ph, w, farbe(kind(stil, 'fontRef')) || null) : '';
          if (leerePh && !flaeche) continue; aus += `<div${mk} style="${kasten}${l.r ? `transform:rotate(${l.r}deg);` : ''}">${form || flaeche}${art === 'ellipse' && t ? `<div style="position:absolute;inset:0 14.6%">${t}</div>` : t}</div>`;
        }
        return aus;
      };
      const grund = async (x, rel) => { const b = kind(x, 'cSld', 'bg'); if (!b) return null; const p = kind(b, 'bgPr'); return p ? fuellung(p, rel) : farbe(kind(b, 'bgRef')); };
      const bg = await grund(S, sr) || await grund(L, lr) || await grund(M, mr) || '#fff', eins = { x: 0, y: 0, sx: 1, sy: 1 }; let innen = '';
      if (S.getAttribute('showMasterSp') !== '0') { if (M && L?.getAttribute('showMasterSp') !== '0') innen += await zeichne(kind(M, 'cSld', 'spTree'), mr, eins, true); if (L) innen += await zeichne(kind(L, 'cSld', 'spTree'), lr, eins, true); }
      textSammlung.length = 0; innen += await zeichne(kind(S, 'cSld', 'spTree'), sr, eins, false);
      const np = Object.values(sr).find(r => r.typ === 'notesSlide')?.ziel, N = np && await xml(np), notiz = N ? tief(N, 'sp').filter(s => phVon(s)?.getAttribute('type') === 'body').flatMap(s => kinder(kind(s, 'txBody'), 'p')).map(p => [...p.children].map(r => r.localName === 'br' ? '\n' : kind(r, 't')?.textContent || '').join('')).join('\n').trim() : '';
      /* Klick-Animationen: jeder Klick mit seinen Ein- und Ausblendungen */
      const bau = [], doku = new DOMParser().parseFromString(innen, 'text/html'), haupt = tief(kind(S, 'timing'), 'cTn').find(c => c.getAttribute('nodeType') === 'mainSeq'), W = g.RAHMEN;
      for (const kl of kinder(kind(haupt, 'childTnLst'), 'par')) {
        const st = { rein: [], raus: [], text: '' }, ersteArt = tief(kl, 'cTn').find(c => c.getAttribute('presetClass'))?.getAttribute('nodeType'); let warten = 0;
        for (const c of tief(kl, 'cTn')) {
          const art = c.getAttribute('presetClass'); if (art !== 'entr' && art !== 'exit') continue; const ziel = tief(c, 'spTgt')[0]; if (!ziel) continue; const id = +ziel.getAttribute('spid'), pr = tief(ziel, 'pRg')[0], nr = +c.getAttribute('presetID'), dauer = Math.max(1, ...tief(c, 'cTn').map(x => +x.getAttribute('dur') || 0));
          if (c.getAttribute('nodeType') === 'afterEffect') warten += 450; const delay = warten + (+(kind(c, 'stCondLst', 'cond')?.getAttribute('delay')) || 0), f = nr === 1 ? W.fade : [22, 18, 16, 3, 4, 5, 21].includes(nr) ? W.wipe : [2, 7, 12, 37, 42, 47, 48, 49].includes(nr) ? W.rise : [6, 23, 31, 45, 49, 50, 53].includes(nr) ? W.pop : W.fade;
          const p = pr ? Array.from({ length: +pr.getAttribute('end') - +pr.getAttribute('st') + 1 }, (_, q) => +pr.getAttribute('st') + q) : [null];
          for (const a of p) { const wahl = a == null ? `[data-s="${id}"]` : `[data-s="${id}"] [data-p="${a}"]`, el = doku.querySelector(wahl); if (!el) continue; const x = { wahl, kf: art === 'exit' ? [...f].reverse() : f, opt: { duration: nr === 1 ? 1 : Math.min(3000, Math.max(200, dauer)), delay, easing: 'ease', fill: 'both' } }; if (art === 'exit') st.raus.push(x); else { st.rein.push(x); st.text += '\n' + el.textContent; } }
        }
        if (!st.rein.length && !st.raus.length) continue; if (ersteArt && ersteArt !== 'clickEffect' && !bau.length) { continue; } bau.push(st);
      }
      const t = textSammlung.find(x => /itle$/i.test(x.typ) && x.typ !== 'subTitle') || [...textSammlung].sort((a, b) => b.sz - a.sz)[0], bw = B * k, bh = H * k;
      folien.push({ html: `<section style="background:#000"><div style="position:absolute;overflow:hidden;left:${((1920 - bw) / 2).toFixed(1)}px;top:${((1080 - bh) / 2).toFixed(1)}px;width:${bw.toFixed(1)}px;height:${bh.toFixed(1)}px;background:${bg}">${innen}</div></section>`, titel: t ? t.t.split('\n')[0] : '', text: textSammlung.map(x => x.t).join('\n'), notiz, bau });
    }
    return { folien, bilder, ungenau };
  }
  g.liesPptx = liesPptx;
})(window);
