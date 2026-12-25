/* Nimmt beliebige Dateien an und macht daraus eine Präsentation. Alles bleibt im Browser. */
(function (g) {
  const skriptLaden = src => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = src; s.onload = ja; s.onerror = () => nein(new Error('laden')); document.head.append(s); });
  const adresse = p => new URL(p, document.baseURI).href; let pdfjs = null;
  async function pdfOeffnen(datei) {
    if (!pdfjs) { pdfjs = await import(adresse('fremd/pdf.js')); pdfjs.GlobalWorkerOptions.workerSrc = adresse('fremd/pdf-worker.js'); }
    return pdfjs.getDocument({ data: new Uint8Array(await datei.arrayBuffer()), useSystemFonts: true }).promise;
  }
  /* Zeilen nach ihrer Lage auf der Seite zusammensetzen: PDFs speichern Wörter oft in anderer Reihenfolge */
  async function seitenText(s) {
    const z = []; for (const i of (await s.getTextContent()).items) {
      if (!('str' in i) || !i.str.trim()) continue; const y = i.transform[5], h = Math.hypot(i.transform[2], i.transform[3]) || 10; let q = null;
      for (let k = z.length - 1; k >= 0 && !q; k--) if (Math.abs(z[k].y - y) < Math.max(2, Math.min(h, z[k].h) * 0.45)) q = z[k];
      if (!q) z.push(q = { y, h, w: [] }); q.w.push({ x: i.transform[4], b: i.width, t: i.str }); q.h = Math.max(q.h, h);
    }
    return z.sort((a, b) => b.y - a.y).map(q => { let t = '', ende = null; for (const w of q.w.sort((a, b) => a.x - b.x)) { if (ende != null && w.x - ende > q.h * 0.12 && !/\s$/.test(t) && !/^\s/.test(w.t)) t += ' '; t += w.t; ende = w.x + w.b; } return { y: q.y, h: q.h, t: t.replace(/\s+/g, ' ').trim() }; }).filter(x => x.t);
  }
  async function pdfFolien(pdf, melden) {
    const folien = [], bilder = [], c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false });
    for (let n = 1; n <= pdf.numPages; n++) {
      melden(n, pdf.numPages); const s = await pdf.getPage(n), v0 = s.getViewport({ scale: 1 }), v = s.getViewport({ scale: Math.min(1920 / v0.width, 1080 / v0.height) });
      c.width = Math.round(v.width); c.height = Math.round(v.height); await s.render({ canvasContext: x, canvas: c, viewport: v, intent: 'print' }).promise;
      bilder.push(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9))); const z = await seitenText(s), gr = Math.max(0, ...z.map(q => q.h)), t = z.filter(q => q.h > gr * 0.9).slice(0, 3).map(q => q.t).join(' ');
      folien.push({ html: `<section style="background:#000"><img alt="" src="bild:${n - 1}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain"></section>`, titel: t.length < 120 ? t : z[0].t, text: z.map(q => q.t).join('\n'), notiz: '' }); s.cleanup();
    }
    return { folien, bilder };
  }
  async function pdfText(pdf) { let t = ''; for (let n = 1; n <= pdf.numPages; n++) t += (await seitenText(await pdf.getPage(n))).map(q => q.t).join('\n') + '\n'; return t.replace(/(\p{L})-\n(\p{Ll})/gu, '$1$2'); }
  async function docxText(datei) { const z = await g.JSZip.loadAsync(datei), d = new DOMParser().parseFromString(await z.file('word/document.xml').async('string'), 'application/xml'); return [...d.getElementsByTagNameNS('*', 'p')].map(p => [...p.getElementsByTagNameNS('*', '*')].map(e => e.localName === 't' ? e.textContent : e.localName === 'br' ? '\n' : e.localName === 'tab' ? ' ' : '').join('')).join('\n'); }

  /* Anmerkungen in eckigen Klammern sind für dich, nicht zum Vorlesen. [Klick] bleibt als Marke stehen. */
  function trennen(t) { const hinweis = [], worte = []; const rede = t.replace(/\[(?:stichworte?|stichwörter|schlagworte?|auslöser)\s*:\s*([^\]]+)\]/gi, (m, x) => (worte.push(...x.split(/[,;\n]/).map(s => s.trim()).filter(Boolean)), '')).replace(/\[([^\]]{3,})\]/g, (m, x) => /^(klick|click)/i.test(x) ? m : (hinweis.push(x), '')).replace(/^(?:Falls jemand (?:nach)?fragt|Nur falls)[^\n]*$/gim, m => (hinweis.push(m), '')); return { rede: rede.replace(/\n{2,}/g, '\n').trim(), hinweis, worte }; }

  /* Gesicherte Datei wieder öffnen. Sie kann von jemand anderem kommen, deshalb wird nur Bekanntes übernommen. */
  async function gesichert(d) {
    const nein = { text: `„${d.name}“ ist keine gesicherte Präsentation oder beschädigt.` }; let q; try { q = JSON.parse(await d.text()); } catch { throw nein; }
    const x = q?.art === 'mitlesen' && q.deck; if (!x || !Array.isArray(x.folien) || !x.folien.length) throw nein;
    const s = (t, n = 2e5) => typeof t === 'string' ? t.slice(0, n) : '', liste = (a, f) => Array.isArray(a) ? a.map(f) : [], bilder = [];
    for (const b of liste(x.bilder, String)) { const m = b.match(/^data:((?:image|video|audio)\/[\w.+-]+);base64,/); try { bilder.push(new Blob([Uint8Array.from(atob(b.slice(m[0].length)), c => c.charCodeAt(0))], { type: m[1] })); } catch { bilder.push(new Blob([])); } }
    const bewegt = a => liste(a, b => ({ ...(b.wahl == null ? { id: String(b.id) } : { wahl: String(b.wahl) }), kf: b.kf, opt: b.opt, n: +b.n || 0, ...(b.staffel != null ? { staffel: +b.staffel || 0 } : {}), ...(/^(an|aus|um)$/.test(b.film) ? { film: b.film } : {}) })), stufe = b => ({ rein: bewegt(b.rein), raus: bewegt(b.raus), mit: bewegt(b.mit), text: s(b.text) });
    const deck = { id: 'p' + Date.now().toString(36), titel: s(x.titel, 200) || 'Präsentation', css: s(x.css, 2e6).replace(/@import[^;]*;?/gi, '').replace(/url\(\s*(['"]?)(?!data:)[^)]*\)/gi, 'none'), bilder, links: liste(x.links, String).filter(u => u.startsWith('https://fonts.googleapis.com/')), schriften: liste(x.schriften, f => ({ name: s(f.name, 99), weight: s(String(f.weight ?? ''), 20), style: s(f.style, 20), daten: s(f.daten, 5e6) })).filter(f => /^data:[\w/+.-]+;base64,[A-Za-z0-9+/=]*$/.test(f.daten)), t: Date.now(),
      folien: x.folien.map(f => { const bau = liste(f.bau, stufe), teile = liste(f.teile, t => s(t)); while (teile.length < bau.length + 1) teile.push(''); return { html: s(f.html, 5e6), titel: s(f.titel, 2000), text: s(f.text), bau, teile: teile.slice(0, bau.length + 1), ankunft: bewegt(f.ankunft), ...(f.start ? { start: stufe(f.start) } : {}), ...(f.wechsel ? { wechsel: { art: s(f.wechsel.art, 20), dauer: Math.min(20000, +f.wechsel.dauer || 0), f: s(f.wechsel.f, 40), r: f.wechsel.r, flach: !!f.wechsel.flach, aus: !!f.wechsel.aus } } : {}), von: s(f.von, 40), hinweis: liste(f.hinweis, h => s(h)), worte: liste(f.worte, w => s(w, 80)), auto: f.auto !== false, probe: f.probe?.text ? { text: s(f.probe.text), woerter: +f.probe.woerter || 1 } : null }; }) };
    return { deck, hinweise: ['Geöffnet mit Text, Stichworten und Generalprobe.'] };
  }
  /* deck: vorhandene Präsentation, zu der etwas dazukommt, oder null */
  async function einlesen(dateien, deck, sagen) {
    let gemischt = false, pdfF = null, ppt = null, cl = null, skript = '', name = ''; const hin = [], hoch = [];
    for (const d of dateien) if (/\.(freihand|mitlesen)(\.json)?$/i.test(d.name)) return gesichert(d);
    for (const d of dateien) {
      const e = d.name.split('.').pop().toLowerCase(); sagen(`Lese „${d.name}“ …`);
      if (['pptx', 'potx', 'ppsx', 'pptm', 'docx'].includes(e) && !g.JSZip) await skriptLaden(adresse('fremd/zip.js'));
      if (e === 'pdf') {
        const pdf = await pdfOeffnen(d).catch(x => { throw { text: x?.name === 'PasswordException' ? `„${d.name}“ ist mit einem Passwort geschützt. Speichere die Datei ohne Passwort.` : `„${d.name}“ lässt sich nicht als PDF öffnen.` }; }), s = (await pdf.getPage(1)).getViewport({ scale: 1 });
        if (s.width > s.height * 1.02) { pdfF = await pdfFolien(pdf, (a, b) => sagen(`Folie ${a} von ${b} …`)); name = d.name; } else hoch.push([d, pdf]);
      } else if (e === 'html' || e === 'htm') { cl = await g.liesClaude(await d.text()); if (!cl) throw { text: `„${d.name}“ ist kein Export aus Claude Slides. Wähle dort Export, „Web page (.html)“.` }; name = d.name; }
      else if (e === 'key') {
        if (!g.JSZip) await skriptLaden(adresse('fremd/zip.js')); const z = await g.JSZip.loadAsync(d).catch(() => null), v = z && z.file(/QuickLook\/Preview\.pdf$/i)[0]; if (!v) throw { text: 'Diese Keynote-Datei enthält keine lesbaren Folien, Apple hält das Format geschlossen. So geht es: In Keynote „Exportieren“, dann „PowerPoint“ wählen und die neue Datei hier reinlegen. Notizen und einfache Klick-Animationen kommen mit.' };
        pdfF = await pdfFolien(await pdfOeffnen(new Blob([await v.async('arraybuffer')])), (a, b) => sagen(`Folie ${a} von ${b} …`)); name = d.name; hin.push('Aus Keynote habe ich nur die Bilder der Folien. Für Notizen und Animationen exportiere zusätzlich als PowerPoint.');
      } else if (['pptx', 'potx', 'ppsx', 'pptm'].includes(e)) { ppt = await g.liesPptx(d, (a, b) => sagen(`Folie ${a} von ${b} …`)).catch(() => { throw { text: `„${d.name}“ konnte ich nicht lesen. Exportiere sie als PDF und leg die PDF hier rein.` }; }); name = name || d.name; }
      else if (['txt', 'md'].includes(e)) skript += (await d.text()) + '\n'; else if (e === 'docx') skript += (await docxText(d)) + '\n';
      else throw { text: { ppt: 'Das alte Format .ppt kann ich nicht lesen. Speichere als .pptx oder PDF.', odp: 'Speichere die Präsentation als PDF oder .pptx.', doc: 'Das alte Format .doc kann ich nicht lesen. Speichere als .docx.' }[e] || `Mit „${d.name}“ kann ich nichts anfangen. Es gehen Claude Slides (.html), PowerPoint, Keynote und PDF, dazu Skripte als PDF, Word oder Text.` };
    }
    for (const [d, pdf] of hoch) if (deck || pdfF || ppt || cl) skript += await pdfText(pdf) + '\n'; else { pdfF = await pdfFolien(pdf, (a, b) => sagen(`Seite ${a} von ${b} …`)); name = d.name; }
    if (!pdfF && !ppt && !cl && !deck) throw { text: 'Das ist nur Text ohne Folien. Leg die Präsentation als PDF oder PowerPoint dazu.' };

    /* PDF zu einer Präsentation mit Animationen: genaue Bilder für alle Folien ohne Animation, der Rest bleibt beweglich */
    const bewegtSich = f => f.bau?.length || f.start?.rein.length || f.start?.raus.length || f.start?.mit.length || f.wechsel?.art === 'morph';
    const mische = (folien, bilder) => { const ab = bilder.length; bilder.push(...pdfF.bilder); let n = 0; folien.forEach((f, i) => { if (!bewegtSich(f) && f.wechsel?.art !== 'morph' && folien[i + 1]?.wechsel?.art !== 'morph') { f.html = pdfF.folien[i].html.replace(/bild:(\d+)/g, (_, q) => 'bild:' + (+q + ab)); n++; } }); hin.push(`${n} Folien zeigen jetzt das genaue Bild aus der PDF. Folien mit Klick-Animationen bleiben nachgezeichnet, damit sie sich bewegen.`); };
    const passt = f => pdfF && f.length === pdfF.folien.length && f.some(bewegtSich);
    if (deck && pdfF && !ppt && !cl && passt(deck.folien)) { deck.bilder = [...(deck.bilder || [])]; mische(deck.folien, deck.bilder); deck.t = Date.now(); pdfF = null; }
    else if (ppt && passt(ppt.folien)) { mische(ppt.folien, ppt.bilder); pdfF = null; gemischt = true; }
    if (pdfF || ppt || cl) {
      const alt = deck, bewegt = cl || (ppt && ppt.folien.some(f => bewegtSich(f) || (f.wechsel && f.wechsel.art !== 'cut')) ? ppt : null), basis = bewegt || pdfF || ppt;
      if (pdfF && ppt && basis === pdfF) notizen(basis.folien, ppt.folien);
      deck = { id: alt ? alt.id : 'p' + Date.now().toString(36), titel: alt ? alt.titel : (cl?.titel || name.replace(/\.[^.]+$/, '')).replace(/[_]+/g, ' '), css: '', bilder: basis.bilder, schriften: cl?.schriften || [], links: (cl || basis)?.links || [], t: Date.now(), folien: basis.folien.map(f => { const { rede, hinweis, worte } = trennen(f.notiz || ''), x = { html: f.html, titel: f.titel, text: f.text, bau: f.bau || [], ankunft: f.ankunft || [], ...(f.start ? { start: f.start } : {}), ...(f.wechsel ? { wechsel: f.wechsel } : {}), von: rede ? 'Notizen' : '', hinweis, worte, auto: true }; x.teile = g.aufKlicks(rede, x); return x; }) };
      if (alt) { const a = alt.folien.map(f => ({ titel: f.titel, text: f.text, notiz: f.teile.join('\n[Klick]\n'), von: f.von, probe: f.probe, worte: f.worte })); notizen(deck.folien, a, true); }
      const nB = deck.folien.reduce((s, f) => s + f.bau.length, 0); const nS = deck.folien.filter(f => f.start && (f.start.rein.length || f.start.raus.length || f.start.mit.length)).length, nW = deck.folien.filter(f => f.wechsel && f.wechsel.art !== 'cut').length, teile = [nB && `${nB} Klicks mit Animationen`, nS && `${nS} Folien mit Animationen beim Öffnen`, nW && `${nW} Übergänge`].filter(Boolean); if (teile.length) hin.push(`Übernommen: ${teile.join(', ')}.`); if (basis === ppt) { if (ppt.fehlt.length) hin.push('Anders als in PowerPoint: ' + ppt.fehlt.join('; ') + '.'); if (!gemischt) hin.push('Klick die Folien einmal durch. Weicht das Bild ab, leg die Präsentation zusätzlich als PDF dazu.'); }
    }
    if (skript.trim()) { const r = g.verteile(skript, deck.folien); r.texte.forEach((t, i) => { if (t) { const f = deck.folien[i], q = trennen(t); f.teile = g.aufKlicks(q.rede, f); f.von = 'Skript'; if (q.hinweis.length) f.hinweis = q.hinweis; if (q.worte.length) f.worte = q.worte; } }); const st = r.texte.filter(t => t && g.istStich(t)).length; if (st > r.texte.filter(Boolean).length / 2) hin.push('Das sind Stichpunkte. Ich warte also nicht auf den Wortlaut, sondern erkenne am Inhalt, wo du bist.'); hin.push(r.art === 'folien' ? 'Das Skript ist nach deinen Folien-Überschriften verteilt.' : 'Dein Skript hat keine Überschriften wie „Folie 3:“. Ich habe es nach Inhalt verteilt. Prüfe unten, ob jede Folie ihren Text hat.'); }
    return { deck, hinweise: hin };
  }
  /* Notizen einer zweiten Fassung übernehmen: gleiche Anzahl nach Nummer, sonst nach ähnlichstem Text */
  function notizen(ziel, quelle, alles) {
    const W = f => new Set(g.motorWoerter(f.titel + ' ' + f.text).map(x => x.t)), q = quelle.map(W); let ab = 0;
    ziel.forEach((f, i) => { let j = i; if (ziel.length !== quelle.length) { const w = W(f); let best = 0; j = -1; for (let k = ab; k < q.length; k++) { let n = 0; for (const x of w) if (q[k].has(x)) n++; const s = n / Math.max(3, w.size, q[k].size); if (s > best + 0.05) { best = s; j = k; } } if (best < 0.4) j = -1; else ab = j + 1; }
      const s = quelle[j]; if (!s) return; if (alles) { if (s.notiz.replace(/\[Klick\]/g, '').trim() && !f.teile.join('').trim()) { f.teile = g.aufKlicks(s.notiz, f); f.von = s.von; } if (s.probe) f.probe = s.probe; if (s.worte?.length && !f.worte?.length) f.worte = s.worte; } else f.notiz = s.notiz; });
  }
  g.einlesen = einlesen;
})(window);
