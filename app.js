{
const SEITE = '';
const alsApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), fremdIOS = iOS && /CriOS|FxiOS|EdgiOS|OPT\//.test(navigator.userAgent), geraet = navigator.maxTouchPoints > 1 && !/iPhone/.test(navigator.userAgent) ? 'iPad' : 'iPhone';
const IN_SAFARI = `Öffne die Seite in Safari. Andere Browser dürfen auf dem ${geraet} oft nicht mithören. Die Präsentation musst du dort einmal neu reinlegen.`;
const MIKRO = {
  not_granted: alsApp ? 'Vom Home-Bildschirm aus gibt es hier kein Mikrofon. Öffne die Seite in Safari.' : fremdIOS ? IN_SAFARI : iOS ? 'Safari darf das Mikrofon nicht nutzen. Tippe links in der Adresszeile auf das Seitenmenü, dann „Website-Einstellungen“ und erlaube das Mikrofon.' : 'Das Mikrofon ist für diese Seite gesperrt. Erlaube es über das Symbol links in der Adresszeile.',
  dienst_aus: fremdIOS ? IN_SAFARI : iOS ? 'Die Spracherkennung ist ausgeschaltet. Geh in Einstellungen, Allgemein, Tastatur und schalte „Diktierfunktion aktivieren“ ein.' : 'Dieser Browser lässt keine Spracherkennung zu. Nimm Chrome oder Edge.',
  kein_mikro: 'Ich finde kein Mikrofon. Trenne Kopfhörer oder schließ andere Apps, die es gerade nutzen.', netz: 'Die Spracherkennung erreicht das Internet nicht. Prüfe die Verbindung und tippe noch einmal.', sprache: 'Dieser Browser erkennt hier kein Deutsch.' };
const $ = id => document.getElementById(id), sicher = (f, x) => { try { return f(); } catch { return x; } };
const neu = (n, o = {}, ...k) => { const e = Object.assign(document.createElement(n), o); e.append(...k); return e; };
const GRUND = `*{margin:0}section{width:1920px;height:1080px;position:absolute;left:0;top:0;overflow:hidden;box-sizing:border-box;isolation:isolate}
h1{font-size:96px}h2{font-size:64px}p,h1,h2,li{overflow-wrap:break-word;text-wrap:pretty}
.flaeche{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0}
.unsichtbar{visibility:hidden!important}.blende{animation:blende 350ms ease both}@keyframes blende{from{opacity:0}to{opacity:1}}
.ruhig *{animation:none!important}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;

/* ---- Ablage im Browser. Fällt sie aus, lebt alles bis zum Schließen der Seite. ---- */
const DECKS = new Map(); let db = null;
const dbAuf = new Promise(ja => { try { const r = indexedDB.open('mitlesen', 1); r.onupgradeneeded = () => r.result.createObjectStore('decks', { keyPath: 'id' }); r.onsuccess = () => { db = r.result; ja(); }; r.onerror = () => ja(); setTimeout(ja, 1500); } catch { ja(); } });
const dbTu = (art, f) => new Promise(ja => { if (!db) return ja(null); try { const t = db.transaction('decks', art), r = f(t.objectStore('decks')); t.oncomplete = () => ja(r.result); t.onerror = t.onabort = () => ja(null); } catch { ja(null); } });
const ohneAdr = d => { const { adr, ...r } = d; return r; };
async function sichere(d) { DECKS.set(d.id, d); if (!d.fest) await dbTu('readwrite', s => s.put(ohneAdr(d))); }
function bildAdr(d) { return d.adr || (d.adr = (d.bilder || []).map(b => URL.createObjectURL(b))); }

let V = null, TEILE = [], motor = null, z = { d: '', i: 0, v: 0 }, start0 = 0, wortStand = 0, fremd = null;

/* Eine Bühne zeigt eine Folie, abgeschirmt vom Rest der Seite */
class Buehne {
  constructor(el, ruhig) {
    const s = el.shadowRoot || el.attachShadow({ mode: 'open' }); this.st = neu('style'); this.f = neu('div', { className: 'flaeche' + (ruhig ? ' ruhig' : '') }); s.replaceChildren(this.st, this.f); this.ruhig = ruhig; this.leer();
    const mass = () => { const k = el.clientWidth / 1920; if (k) this.f.style.transform = `scale(${k})`; }; this.ro = new ResizeObserver(mass); this.ro.observe(el); mass();
  }
  leer() { this.d = null; this.nr = -1; this.f.replaceChildren(); }
  zeige(d, nr, klick) {
    if (!d || !d.folien[nr]) return this.leer();
    if (this.d !== d) { this.leer(); this.d = d; this.st.textContent = GRUND + (d.css || ''); }
    if (this.nr !== nr) {
      const adr = bildAdr(d), alt = [...this.f.children], h = neu('div'); h.append(...new DOMParser().parseFromString(d.folien[nr].html, 'text/html').body.children); const g_saeubere = x => { saeubern(x); for (const e of x.querySelectorAll('[src^="bild:"]')) e.setAttribute('src', adr[+e.getAttribute('src').slice(5)] || ''); for (const e of x.querySelectorAll('[style*="bild:"]')) e.setAttribute('style', e.getAttribute('style').replace(/bild:(\d+)/g, (_, n) => adr[+n] || '')); };
      g_saeubere(h); const s = h.firstElementChild; if (!this.ruhig && alt.length) s.classList.add('blende'); this.f.append(s); this.nr = nr; this.s = s; this.k = -1;
      this.ruhig ? alt.forEach(a => a.remove()) : setTimeout(() => alt.forEach(a => a.remove()), 400);
    }
    this.stufe(d.folien[nr], klick);
  }
}
/* Animationen einer Folie auf Klick-Stand k bringen: ein Schritt vorwärts bewegt sich, alles andere springt */
Buehne.prototype.stufe = function (f, k) {
  const bau = f.bau || [], alt = this.k, sanft = !this.ruhig && !matchMedia('(prefers-reduced-motion:reduce)').matches, el = x => this.s.querySelector(x.wahl || `[data-frame-id="${CSS.escape(x.id)}"]`), spiel = x => { const e = el(x); if (e) try { e.animate(x.kf, x.opt); } catch {} }; if (alt === k) return; this.k = k;
  if (alt !== k - 1 || alt < 0) this.s.getAnimations?.({ subtree: true }).forEach(a => a instanceof CSSAnimation || a.cancel());
  const da = new Map(); bau.forEach((b, n) => { for (const x of b.rein) { const e = el(x); if (e && !da.has(e)) da.set(e, false); if (e && n < k) da.set(e, true); } for (const x of b.raus) { const e = el(x); if (e && !da.has(e)) da.set(e, true); if (e && n < k) da.set(e, false); } });
  const geht = new Set(); if (sanft && alt === k - 1 && alt >= 0) { bau[k - 1].rein.forEach(spiel); for (const x of bau[k - 1].raus) { const e = el(x); if (e) { geht.add(e); spiel(x); setTimeout(() => this.k >= k && !da.get(e) && e.classList.add('unsichtbar'), (x.opt.duration || 0) + (x.opt.delay || 0)); } } }
  if (sanft && alt < 0 && k === 0) (f.ankunft || []).forEach(spiel); da.forEach((an, e) => { if (!geht.has(e)) e.classList.toggle('unsichtbar', !an); });
};
const B = {}; const buehne = (id, ruhig) => B[id] || (B[id] = new Buehne($(id), ruhig));

/* ---- Ansichten ---- */
const ANSICHTEN = ['auswahl', 'einstieg', 'vorbereiten', 'regie', 'leinwand'];
const wo = () => { const h = location.hash.slice(1); return ANSICHTEN.includes(h) ? h : 'auswahl'; }, leinwand = () => wo() === 'leinwand';
function ansicht() {
  let a = wo(); if (a === 'vorbereiten' && !V) a = 'auswahl'; if (a === 'regie' && !V && !fremd) a = 'auswahl';
  for (const n of ANSICHTEN) $(n).hidden = n !== a;
  if (a !== 'einstieg') uebungAus(); if (a === 'einstieg') zeigeSchritt(); zu(); if (a === 'auswahl') { zeigeFarben('farbwahl'); zeigeListe(); } if (a === 'vorbereiten') zeigeVorbereitung(); if (a === 'regie' || a === 'leinwand') zeichne(true); meldung();
}
const gehe = h => { if (location.hash === '#' + h) ansicht(); else location.hash = h; };

/* ---- Auswahl ---- */
function worteGesamt(d) { return d.folien.reduce((s, f) => s + (f.auto === false ? 0 : (f.teile.join(' ').trim() || f.probe?.text || '').split(/\s+/).filter(Boolean).length), 0); }
function zustand(d) {
  const pf = d.folien.filter(f => f.auto !== false), s = pf.filter(f => f.teile.join('').trim()).length, p = pf.filter(f => !f.teile.join('').trim() && f.probe).length, n = pf.length, da = s + p;
  return { n, s, p, da, bereit: da >= n * 0.7, text: da === 0 ? 'Ohne Skript' : da < n * 0.7 ? `${da} von ${n} Folien haben Text` : p > s ? 'Geprobt, bereit' : 'Mit Skript, bereit' };
}
function zeigeListe() {
  const l = $('liste'); l.replaceChildren(); if (DECKS.size) l.append(neu('h2', { textContent: 'Deine Präsentationen' }));
  for (const d of [...DECKS.values()].sort((a, b) => b.t - a.t)) {
    const f = neu('div', { className: 'folie' }), b = neu('button', { onclick: () => { nimmDeck(d); gehe('vorbereiten'); } }, f, neu('span', {}, neu('b', { textContent: d.titel }), neu('small', { textContent: `${d.folien.length} Folien. ${zustand(d).text}` })));
    schriften(d); l.append(b); new Buehne(f, true).zeige(d, 0, 9);
  }
  $('fern').hidden = !fremd; if (fremd) $('fern').textContent = `Auf deinem anderen Gerät läuft „${fremd.titel}“. Hier fernsteuern`;
}
let laedt = false;
async function nimmDateien(fl, zuDeck) {
  const dateien = [...fl]; if (!dateien.length || laedt) return; laedt = true; const m = $(zuDeck ? 'vormeldung' : 'auswahlmeldung'); const sagen = t => { m.hidden = !t; m.textContent = t; };
  try {
    const { deck, hinweise } = await einlesen(dateien, zuDeck, sagen); await sichere(deck); if (deck.adr) delete deck.adr; nimmDeck(deck, true); sagen('');
    if (wo() !== 'vorbereiten') gehe('vorbereiten'); else zeigeVorbereitung(); $('vormeldung').hidden = !hinweise.length; $('vormeldung').textContent = hinweise.join('\n'); $('vorbereiten').scrollTop = 0;
  } catch (e) { sagen(e?.text || 'Diese Datei konnte ich nicht lesen. Exportiere die Präsentation als PDF und versuch es noch einmal.'); if (!e?.text) console.error(e); }
  laedt = false;
}
const linkId = t => (t.match(/docs\.google\.com\/presentation\/(?:u\/\d+\/)?d\/([\w-]{20,})/) || [])[1];
$('glink').oninput = () => { const id = linkId($('glink').value); $('gladen').hidden = !id; if (id) $('gladen').href = `https://docs.google.com/presentation/d/${id}/export/pptx`; $('ghinweis').textContent = id ? 'Lädt die Präsentation als PowerPoint auf dein Gerät. Leg die Datei dann oben rein.' : ''; };
let zuWem = null; const waehle = d => { zuWem = d; $('datei').value = ''; $('datei').click(); };
$('datei').onchange = e => nimmDateien(e.target.files, zuWem); $('ablage').onclick = () => waehle(null);
addEventListener('dragover', e => { e.preventDefault(); $('ablage').classList.add('drauf'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('ablage').classList.remove('drauf'); });
addEventListener('drop', e => { e.preventDefault(); $('ablage').classList.remove('drauf'); if (['auswahl', 'vorbereiten'].includes(wo())) nimmDateien(e.dataTransfer.files, wo() === 'vorbereiten' && V && !V.fest ? V : null); });
$('fern').onclick = () => { V = null; motor = null; z = { d: fremd.d, i: fremd.i, v: fremd.v }; gehe('regie'); };

/* ---- Farbe der App ---- */
const STIMMUNG = { anthrazit: 'zurückhaltend', loden: 'klassisch, ruhig', marine: 'sachlich', bordeaux: 'warm', petrol: 'frisch', espresso: 'persönlich' };
function zeigeFarben(id) {
  $(id).replaceChildren(...Object.entries(FARBEN).map(([k, f]) => { const i = neu('i'); i.style.background = f[2]; i.style.setProperty('--a', f[5]); const b = neu('button', { onclick: () => { setzeFarbe(k, true); zeigeFarben(id); [...$(id).children][Object.keys(FARBEN).indexOf(k)].focus(); } }, i, neu('span', {}, f[0], neu('small', { textContent: k === farbeJetzt ? 'ausgewählt' : STIMMUNG[k] }))); b.setAttribute('aria-pressed', String(k === farbeJetzt)); return b; }));
}

/* ---- Sichern: eine Datei mit Folien, Text, Stichworten und Generalprobe ---- */
const alsText = b => new Promise((ja, nein) => { const r = new FileReader(); r.onload = () => ja(r.result); r.onerror = nein; r.readAsDataURL(b); });
async function sicherAlsDatei(d) {
  const { id, adr, ...r } = d, blob = new Blob([JSON.stringify({ art: 'mitlesen', fassung: 1, deck: { ...r, bilder: await Promise.all((d.bilder || []).map(alsText)) } })], { type: 'application/octet-stream' }), a = neu('a', { href: URL.createObjectURL(blob), download: (d.titel.replace(/[^\p{L}\p{N}._ -]+/gu, ' ').trim().slice(0, 80) || 'Präsentation') + '.mitlesen' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  $('vormeldung').hidden = false; $('vormeldung').textContent = `Gesichert mit Folien, Text und Stichworten. ${iOS ? 'Die Datei liegt in der App „Dateien“ unter Downloads.' : 'Die Datei liegt in deinen Downloads.'} Auf einem anderen Gerät legst du sie auf der Startseite rein.`;
}

/* ---- Einstieg ---- */
let schritt = 0, uebung = null; const UEBSATZ = 'Ich rede einfach los und am Ende kommt die nächste Folie.';
const merkEinstieg = () => sicher(() => localStorage.setItem('mitlesen-gesehen', '1')), gemalt = (art, text) => neu(art, { className: 'gemalt' }, schreibe(text));
const SCHRITTE = [
  () => [gemalt('h1', 'Schön, dass du da bist!'), gemalt('p', 'Du sprichst, die Folien blättern von selbst.'), neu('p', { textContent: 'Fünf kurze Schritte, dann kannst du loslegen.' })],
  () => [gemalt('h1', 'Leg deine Folien rein'), gemalt('p', 'Stichpunkte gehen auch.'), neu('p', { textContent: 'Es gehen PowerPoint, Google Slides, PDF und Claude Slides, aus Keynote über den Export als PowerPoint. Dein Skript oder deine Stichpunkte legst du als Word- oder Textdatei dazu. Mit Skript blättert die App am genauesten, mit Stichpunkten ein paar Wörter später.' })],
  () => { const knopf = neu('button', { className: 'haupt', textContent: 'Mikrofon an', onclick: () => uebungAn(true) }), ohne = neu('button', { textContent: 'Ohne Mikrofon ansehen', onclick: () => uebungAn(false) }); return [gemalt('h1', 'Lies das mal laut vor:'), neu('div', { id: 'uebung' }, neu('div', { className: 'fuell' }), neu('p', {}, schreibe(UEBSATZ))), neu('p', { id: 'uebungtext', role: 'status', textContent: fremdIOS ? IN_SAFARI : 'Die Fläche füllt sich mit dem, was ich verstehe. So siehst du gleich, ob dein Mikrofon geht.' }), neu('div', { className: 'reihe' }, knopf, ohne)]; },
  () => [gemalt('h1', 'Nur du siehst deinen Text'), neu('div', { className: 'zwei' }, neu('div', {}, neu('b', { textContent: 'Du' }), neu('p', { textContent: 'Skript oder Stichpunkte, die nächste Folie, die Auslöser und die Uhr. Was du gesagt hast, wird dunkler.' })), neu('div', {}, neu('b', { textContent: 'Publikum' }), neu('span', { className: 'gross', textContent: 'nur die Folie' }))), neu('p', { textContent: iOS ? `Tippe beim Vortragen auf „Leinwand“. Zeigt der Beamer einfach dein ${geraet}, nimm „Nur die Folie“. Manche iPads können den Beamer als zweiten Bildschirm nutzen, dann behältst du deinen Text vor dir.` : 'Tippe beim Vortragen auf „Leinwand“ und zieh das neue Fenster auf den Beamer. Stell den Bildschirm vorher auf „Erweitern“, nicht auf „Duplizieren“.' })],
  () => { setTimeout(() => $('efarben') && zeigeFarben('efarben')); return [gemalt('h1', 'Welche Farbe magst du?'), neu('div', { className: 'farbwahl', id: 'efarben' }), neu('p', { textContent: 'Du kannst sie auf der Startseite jederzeit ändern. Deine Präsentationen bleiben in diesem Browser, niemand sonst sieht sie.' })]; }];
function zeigeSchritt() { uebungAus(); $('schritt').replaceChildren(...SCHRITTE[schritt]()); $('schritt').scrollTop = 0; $('punkte').textContent = `${schritt + 1} von ${SCHRITTE.length}`; $('ezurueck').textContent = schritt ? 'Zurück' : 'Überspringen'; $('eweiter').textContent = schritt < SCHRITTE.length - 1 ? 'Weiter' : 'Los geht’s'; }
$('eweiter').onclick = () => { if (schritt < SCHRITTE.length - 1) { schritt++; zeigeSchritt(); } else { merkEinstieg(); schritt = 0; gehe('auswahl'); } };
$('ezurueck').onclick = () => { if (schritt) { schritt--; zeigeSchritt(); } else { merkEinstieg(); gehe('auswahl'); } }; $('hilfe').onclick = () => { schritt = 0; gehe('einstieg'); };
const uebText = t => { const e = $('uebungtext'); if (e) e.textContent = t; };
function uebungAn(mitMik) {
  uebungAus(); $('uebung').classList.remove('fertig'); document.querySelector('#uebung p').replaceChildren(schreibe(UEBSATZ)); const w = [...document.querySelectorAll('#uebung .wort')];
  const stand = n => { w.forEach((e, i) => e.classList.toggle('weg', i < n)); const f = document.querySelector('#uebung .fuell'); if (f) f.style.transform = `scaleX(${n / w.length})`; }; stand(0);
  const ende = () => { stand(w.length); $('uebung').classList.add('fertig'); document.querySelector('#uebung p').replaceChildren(schreibe('Genau so!')); uebText(mitMik ? 'Dein Mikrofon funktioniert. In diesem Moment käme die nächste Folie.' : 'In diesem Moment käme die nächste Folie.'); uebungAus(); };
  uebung = { m: new Motor([{ text: UEBSATZ, auto: true }, { text: 'zzzz', auto: true }], ende), stand, mitMik, zeit: Date.now() };
  if (!mitMik) { let n = 0; uebung.uhr = setInterval(() => { stand(++n); if (n >= w.length) ende(); }, 330); return; }
  if (!dikt) { uebText('Dieser Browser kann nicht mithören. Nimm Safari auf iPhone und iPad, sonst Chrome oder Edge.'); uebung = null; return; }
  uebText('Mikrofon startet …'); const ich = uebung; if (dStand === 'idle') dikt.start(sprache).then(() => uebung === ich && uebText('Ich höre zu.')).catch(e => { if (e.code !== 'stopped') uebText(MIKRO[e.code] || 'Das Mikrofon startet nicht. Tippe noch einmal.'); if (uebung === ich) uebungAus(); });
  uebung.uhr = setInterval(() => { if (uebung && Date.now() - uebung.zeit > 12000) uebText(fremdIOS ? 'Hier kommt nichts an. ' + IN_SAFARI : 'Ich höre nichts. Sprich lauter, oder trenne Kopfhörer. Du kannst auch einfach weitergehen.'); uebung?.m.takt(performance.now()); }, 500);
}
function uebungAus() { if (!uebung) return; clearInterval(uebung.uhr); const m = uebung.mitMik; uebung = null; if (m && dStand !== 'idle') dikt?.stop().catch(() => {}); }

/* ---- Vorbereitung ---- */
/* Auslöser: die Wörter, an denen Folie n erkannt wird, so geschrieben wie auf der Folie */
function ausloeser(n, wieviele) {
  const f = V.folien[n], quelle = [(f.worte || []).join(' '), f.teile.join(' '), f.titel, f.text].join(' '), alle = motorWoerter(quelle), aus = [];
  for (const t of motor.thema.ausloeser(n, 14)) { const x = alle.find(w => w.t === t); if (x) aus.push({ t, s: quelle.slice(x.a, x.b) }); }
  const gut = aus.filter(x => /^[\p{Lu}\d]/u.test(x.s) || x.t.length > 9); return (gut.length > 2 ? gut : aus).slice(0, wieviele);   // Hauptwörter sagen dir mehr
}
const zeigeAusloeser = n => { const w = ausloeser(n, 7); return w.length ? 'Daran erkenne ich die Folie: ' + w.map(x => x.s).join(', ') : 'Diese Folie hat zu wenig Text. Trag unten Wörter ein, die du dort sicher sagst.'; };
let loeschen = 0;
function zeigeVorbereitung() {
  const d = V, q = zustand(d); $('vtitel').textContent = d.titel; if (!laedt) $('vormeldung').hidden = true;
  const stich = d.folien.filter(f => f.teile.some(t => istStich(t))).length;
  $('vstand').textContent = stich > q.n * 0.4 ? `${stich} von ${q.n} Folien haben Stichpunkte. Sprich frei: Ich hake ab, was du gesagt hast, und blättere, sobald du zum nächsten Thema kommst. Das geschieht einige Wörter nach dem Wechsel. Früher geht es mit „nächste Folie“ oder der Pfeiltaste.` : q.bereit ? (q.p > q.s ? `Ich kenne deine Generalprobe und weiß, was du zu ${q.da} von ${q.n} Folien sagst. Sprich ruhig frei, es muss nicht wörtlich stimmen.` : `${q.da} von ${q.n} Folien haben Text. Ich folge deinem Skript und blättere am Ende jeder Folie.`)
    : `${q.da ? `${q.n - q.da} Folien haben` : 'Diese Präsentation hat'} kein Skript. Ich höre dir zu und erkenne am Inhalt der Folien, wo du bist. Bei Folien mit wenig Text bin ich dabei unsicher, dann blätterst du nach. Mit Skript, Notizen oder einer Generalprobe wird es deutlich genauer.`;
  const t = $('tun'), k = (text, f, haupt) => t.append(neu('button', { textContent: text, onclick: f, className: haupt ? 'haupt' : '' })); t.replaceChildren();
  k('Vortragen', () => { setze(0); start0 = 0; gehe('regie'); }, true);
  if (!d.fest) { k('Skript oder PDF dazulegen', () => waehle(d)); }
  if (!d.fest) k(q.p ? 'Neu proben' : 'Generalprobe', probeStart); k('Alle Präsentationen', () => gehe('auswahl'));
  if (!d.fest) k('Als Datei sichern', () => sicherAlsDatei(d));
  if (!d.fest) k(loeschen === d.id ? 'Wirklich löschen?' : 'Löschen', async () => { if (loeschen !== d.id) { loeschen = d.id; zeigeVorbereitung(); return; } loeschen = 0; DECKS.delete(d.id); await dbTu('readwrite', s => s.delete(d.id)); V = null; motor = null; gehe('auswahl'); });
  const l = $('folienliste'); l.replaceChildren();
  d.folien.forEach((f, n) => {
    const bild = neu('div', { className: 'folie' }), r = neu('div'); l.append(neu('div', { className: 'zeile' }, bild, r)); const id = 'text' + n, ausProbe = !f.teile.join('').trim() && f.probe;
    const sicht = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { sicht.disconnect(); new Buehne(bild, true).zeige(d, n, 9); } }, { root: $('vorbereiten'), rootMargin: '600px' }); sicht.observe(bild);
    if (d.fest) { r.append(neu('label', { textContent: `Folie ${n + 1}` + (f.auto === false ? ', blätterst du selbst' : '') }), neu('p', { textContent: f.teile.join('\n') })); return; }
    const ta = neu('textarea', { id, value: ausProbe ? f.probe.text : f.teile.join('\n[Klick]\n').replace(/^(\s*\[Klick\]\s*)+$/, ''), placeholder: 'Was sagst du hier? Stichpunkte reichen, ein Punkt pro Zeile. Oder lass die Generalprobe mitschreiben.' });
    ta.onchange = async () => { const w = ta.value.trim(); if (ausProbe) f.probe = w ? { text: w, woerter: w.split(/\s+/).length } : null; else { f.teile = aufKlicks(w, f); f.von = w ? 'von dir' : ''; } await sichere(d); const i = z.i; nimmDeck(d, true); z.i = i; const o = $('vorbereiten').scrollTop; const aktiv = document.activeElement?.id; zeigeVorbereitung(); $('vorbereiten').scrollTop = o; if (aktiv) $(aktiv)?.focus(); };
    r.append(neu('label', { htmlFor: id, textContent: `Folie ${n + 1}` + (f.bau?.length ? ` mit ${f.bau.length} ${f.bau.length > 1 ? 'Klicks' : 'Klick'}` : '') + (ausProbe ? ', aus der Generalprobe' : f.von ? ', ' + ({ Notizen: 'aus den Notizen', Skript: 'aus dem Skript' }[f.von] || f.von) : '') + (f.teile.some(t => istStich(t)) ? ', Stichpunkte' : '') }), ta);
    if (n && f.auto !== false && !ausProbe && (!f.teile.join('').trim() || f.teile.some(t => istStich(t)))) {
      const e = neu('input', { id: 'worte' + n, value: (f.worte || []).join(', '), placeholder: 'Eigene Wörter dazu, mit Komma getrennt' });
      e.onchange = async () => { f.worte = e.value.split(/[,;]/).map(s => s.trim()).filter(Boolean); await sichere(d); nimmDeck(d, true); p.textContent = zeigeAusloeser(n); };
      const p = neu('p', { className: 'erkannt', textContent: zeigeAusloeser(n) }); r.append(p, neu('label', { htmlFor: e.id, className: 'unsichtbar', textContent: `Eigene Auslöser für Folie ${n + 1}` }), e);
    }
  });
}

/* ---- Präsentation in den Mitleser laden ---- */
const geladen = new Set();
function schriften(d) { for (const u of d.links || []) if (!geladen.has(u) && /^https:\/\/fonts\.googleapis\.com\//.test(u)) { geladen.add(u); document.head.append(neu('link', { rel: 'stylesheet', href: u })); } for (const s of d.schriften || []) { const k = d.id + s.name + s.weight + s.style; if (geladen.has(k)) continue; geladen.add(k); try { new FontFace(s.name, `url(${s.daten})`, { weight: s.weight, style: s.style }).load().then(f => document.fonts.add(f)).catch(() => {}); } catch {} } }
function nimmDeck(d, frisch) {
  if (V === d && motor && !frisch) return; if (probe) probeAus(); lern = null; V = d; fremd = null; schriften(d);
  motor = new Mitleser(d.folien, (i, g) => setze(i, g)); motor.art = sicher(() => localStorage.getItem('mitlesen-art'), '') === 'beginn' ? 'beginn' : 'ende'; TEILE = motor.teile; Object.values(B).forEach(b => b.leer());
  z = { d: d.id, i: 0, v: z.v + 1 }; baueSkript(); sende();
}

/* Skript mit einem Element je Wort */
const W = [], abs = [];
function baueSkript() {
  const box = $('skript'); box.textContent = ''; W.length = abs.length = 0; wortStand = 0;
  TEILE.forEach((t, i) => {
    const p = neu('p'), s = neu('section', { onclick: () => setze(i) }, neu('b', { textContent: t.klick ? 'Klick' : `Folie ${t.folie + 1}` + (t.probe ? ', so hast du es geprobt' : '') }), p); let a = 0; const von = W.length;
    if (t.auto && !t.stich) for (const w of motorWoerter(t.text)) { p.append(t.text.slice(a, w.a)); const e = neu('i', { textContent: t.text.slice(w.a, w.b) }); p.append(e); W.push(e); a = w.b; }
    if (t.stich) { p.append(...motor.punkte[i].map(x => neu('span', { className: 'punkt', textContent: x.text }))); abs.push({ s, von }); box.append(s); return; }
    p.append(t.text.slice(a)); if (!t.text.trim()) p.append(t.klick ? V.folien[t.folie].bau[t.klick - 1]?.text.trim() || 'Animation' : V.folien[t.folie].titel || 'Ohne Text'); abs.push({ s, von }); box.append(s);
  });
}
function stelle(n, roll) {
  const alt = wortStand; wortStand = n; for (let k = Math.min(alt, n); k < Math.max(alt, n) && k < W.length; k++) W[k].classList.toggle('weg', k < n);
  document.querySelector('#skript i.hier')?.classList.remove('hier'); const t = TEILE[z.i], e = W[n]; if (e && t.auto && t.text.trim()) e.classList.add('hier');
  const ziel = n > abs[z.i].von && e ? e : abs[z.i].s, box = $('skript'); if ($('regie').hidden) return; const ab = ziel.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight * .32;
  if (roll || Math.abs(ab) > box.clientHeight * .12) box.scrollTo({ top: box.scrollTop + ab, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
/* Was schon gesagt ist: Stichpunkte abhaken, gehörte Auslöser aufleuchten lassen */
function zeigeGehoertes() {
  if (!V || wo() !== 'regie') return; motor.punkte.forEach((p, i) => { if (p) [...abs[i].s.querySelectorAll('.punkt')].forEach((e, k) => e.classList.toggle('weg', p[k].da)); });
  const h = motorWoerter(zuletzt.join(' ')).map(x => x.t); for (const e of $('stichwort').querySelectorAll('[data-t]')) e.classList.toggle('da', h.some(w => themaPasst(e.dataset.t, w)));
}
let zuletzt = [], vorher = [];
function zeichne(roll) {
  if (fremd && !V) { $('skript').replaceChildren(neu('section', { className: 'da' }, neu('p', { textContent: `„${fremd.titel}“ liegt auf deinem anderen Gerät. Hier blätterst du nur.` }))); $('nr').textContent = `Folie ${fremd.f} von ${fremd.fn}`; $('danach').hidden = $('jetzt').hidden = true; $('uhr').textContent = ''; return; }
  if (!V) { B.gross?.leer(); return; } const t = TEILE[z.i], n = TEILE[z.i + 1]; $('danach').hidden = $('jetzt').hidden = false;
  if (leinwand()) { buehne('gross').zeige(V, t.folie, t.klick); return; } if (wo() !== 'regie') return;
  buehne('jetzt').zeige(V, t.folie, t.klick); buehne('gleich', true).zeige(V, n ? n.folie : -1, n ? n.klick : 0); $('gleich').hidden = !n; abs.forEach((a, i) => a.s.classList.toggle('da', i === z.i));
  $('nr').textContent = `Folie ${t.folie + 1} von ${V.folien.length}`; const wo2 = weiterBei(t, n); $('danachart').textContent = wo2[0]; $('stichwort').replaceChildren(...(Array.isArray(wo2[1]) ? wo2[1].flatMap((x, k) => [k ? ', ' : '', neu('span', { textContent: x.s })]) : [wo2[1]])); if (Array.isArray(wo2[1])) [...$('stichwort').children].forEach((e, k) => { e.dataset.t = wo2[1][k].t; }); zeigeGehoertes(); $('hinweis').textContent = (V.folien[t.folie].hinweis || []).join('\n');
  stelle(Math.max(motor.stand, abs[z.i].von), roll); zeit();
}
function weiterBei(t, n) {
  if (!n) return ['Letzte Folie', '']; if (!t.auto || !n.auto) return ['Hier blätterst du selbst', '']; if (lern) return ['Als Nächstes', '']; const kurz = (s, ende) => { const w = s.trim().split(/\s+/); return ende ? (w.length > 6 ? '… ' : '') + w.slice(-6).join(' ') : w.slice(0, 7).join(' ') + (w.length > 7 ? ' …' : ''); };
  if (t.text.trim() && !t.probe && !t.stich && motor.art === 'ende') return ['Weiter nach den Worten', `„${kurz(t.text, true)}“`]; if (n.text.trim() && !n.stich) return [n.probe ? 'Weiter, sobald du etwa so anfängst' : 'Weiter bei den Worten', `„${kurz(n.text)}“`];
  if (n.klick && V.folien[n.folie].bau[n.klick - 1]?.text.trim()) return ['Weiter, sobald du davon sprichst', (V.folien[n.folie].bau[n.klick - 1]?.text || '').trim().split('\n').slice(0, 2).join(', ')]; const b = ausloeser(n.folie, 4); return b.length ? ['Weiter, sobald du davon sprichst', b] : ['Diese Folie hat keinen Text', 'Sag „nächste Folie“ oder blättere selbst'];
}

/* ---- Stand teilen: Regie, Leinwand und Handy zeigen immer dasselbe ---- */
const kanal = sicher(() => new BroadcastChannel('mitlesen'), null); let raum = null, gesendet = 0, spaeter;
function sende() {
  if (!z.d) return; const t = V && TEILE[z.i], p = { d: z.d, i: z.i, v: z.v, h: hoert(), w: V ? motor.stand : 0, n: V ? TEILE.length : fremd?.n || 0, f: t ? t.folie + 1 : 0, fn: V ? V.folien.length : fremd?.fn || 0, titel: (V ? V.titel : fremd?.titel || '').slice(0, 120) };
  sicher(() => kanal?.postMessage(p)); raum?.presence({ lage: p }).catch(() => {}); gesendet = Date.now(); sicher(() => sessionStorage.setItem('mitlesen', JSON.stringify({ ...z, t: Date.now() })));
}
function sendeWort() { clearTimeout(spaeter); const d = 250 - (Date.now() - gesendet); d <= 0 ? sende() : spaeter = setTimeout(sende, d); }
let fernHoert = 0;
async function nimm(p) {
  if (!p || typeof p.d !== 'string' || !Number.isInteger(p.i) || !Number.isInteger(p.v) || p.i < 0) return; if (p.h) fernHoert = Date.now();
  const mein = V && p.d === V.id;
  if (!mein) {
    if (wo() === 'vorbereiten' || (V && wo() === 'regie' && p.v <= z.v)) return;
    if (!DECKS.has(p.d) && db) { const d = await dbTu('readonly', s => s.get(p.d)); if (d) DECKS.set(d.id, d); }
    if (DECKS.has(p.d)) { if (wo() === 'auswahl') return; nimmDeckStill(DECKS.get(p.d), p); return; }
    if (!Number.isInteger(p.n) || !p.n || (fremd && fremd.d === p.d && p.v < z.v)) return; if (wo() === 'leinwand') { sicher(() => kanal?.postMessage({ brauche: p.d })); return; }
    fremd = { d: p.d, i: p.i, v: p.v, n: p.n, f: p.f | 0 || (fremd?.f || 1), fn: p.fn | 0, titel: String(p.titel || 'Präsentation').slice(0, 120) }; if (!V && p.v >= z.v) z = { d: p.d, i: p.i, v: p.v }; ansicht(); return;
  }
  if (!TEILE[p.i]) return;
  if (p.v > z.v || (p.v === z.v && p.i > z.i)) { lernWechsel(p.i); z = { d: p.d, i: p.i, v: p.v }; motor.geheZu(z.i); if (probe) probeAb(); zeichne(); }
  if (p.h && !hoert() && p.v === z.v && Number.isInteger(p.w) && p.w >= 0 && p.w <= W.length) { motor.stand = p.w; if (wo() === 'regie') stelle(p.w); }
  meldung();
}
function nimmDeckStill(d, p) { nimmDeck(d); z = { d: p.d, i: Math.min(p.i, TEILE.length - 1), v: p.v }; motor.geheZu(z.i); zeichne(true); meldung(); }
if (kanal) kanal.onmessage = e => {
  const m = e.data; if (!m) return; if (m.frage) { if (V && z.v) sende(); return; }
  if (m.brauche) { if (V && m.brauche === V.id) sicher(() => kanal.postMessage({ deck: ohneAdr(V), lage: { ...z } })); return; }
  if (m.deck) { if (leinwand() && !DECKS.has(m.deck.id)) { DECKS.set(m.deck.id, m.deck); nimmDeckStill(m.deck, m.lage); } return; } nimm(m);
};
function setze(i, vomMotor) {
  if (!V) { if (!fremd || i < 0 || i >= fremd.n) return; z = { d: fremd.d, i, v: z.v + 1 }; fremd.i = i; fremd.v = z.v; sende(); return; }
  if (i < 0 || i >= TEILE.length) return; lernWechsel(i); z = { d: V.id, i, v: z.v + 1 }; if (!vomMotor) { motor.geheZu(i); if (probe) probeAb(); } if (!start0 && i) start0 = Date.now(); zeichne(); sende(); meldung();
}

/* ---- Generalprobe: mitschreiben, was zu welcher Folie gesagt wird ---- */
let lern = null;
function probeStart() { if (probe) probeAus(); lern = { d: V, m: V.folien.map(() => []), satz: [], weg: 0 }; motor.halten = true; setze(0); start0 = 0; gehe('regie'); meldung(); if (dikt && dStand === 'idle') mikAn(); }
function lernWechsel(i) { if (!lern || !V || !TEILE[i] || TEILE[i].folie === TEILE[z.i].folie) return; lern.m[TEILE[z.i].folie].push(...lern.satz.slice(lern.weg)); lern.weg = lern.satz.length; }
async function probeEnde() {
  const l = lern; if (!l) return; l.m[TEILE[z.i].folie].push(...l.satz.slice(l.weg)); lern = null; motor.halten = false; if (dStand !== 'idle') mikAus(); let n = 0;
  l.m.forEach((w, i) => { if (w.length >= 3) { n++; l.d.folien[i].probe = { text: w.join(' '), woerter: w.length }; } }); await sichere(l.d); nimmDeck(l.d, true); gehe('vorbereiten'); zeigeVorbereitung();
  $('vormeldung').hidden = false; $('vormeldung').textContent = n ? `Mitgeschrieben zu ${n} von ${l.d.folien.length} Folien. Falsch verstandene Wörter kannst du unten ändern, musst du aber nicht.` : 'Ich habe nichts gehört. War das Mikrofon an?';
}

/* ---- Mikrofon: Die Plattform wandelt Sprache in Text, die Seite bekommt nur die Wörter ---- */
let startZeit = 0, wortZeit = 0, dikt = null, dStand = 'idle', will = false, sprache = { language: 'de' }, fehler = '', probe = null, dGeprueft = false;
const hoert = () => dStand === 'listening' || !!probe;
function hoeren(text, fest) {
  if (text) { const still = Date.now() - wortZeit > 12000; wortZeit = Date.now(); if (still) meldung(); }
  if (uebung) { if (text) { const u = uebung; u.zeit = Date.now(); fest ? u.m.fertig(text, performance.now()) : u.m.hoere(text, performance.now()); if (uebung === u) u.stand(u.m.stand); } return; }
  if (!V || (!text && !fest)) return; $('gehoert').textContent = 'Gehört: … ' + text.trim().split(/\s+/).slice(-7).join(' ');
  if (lern) { lern.satz = text.trim().split(/\s+/).filter(Boolean); if (fest) { lern.m[TEILE[z.i].folie].push(...lern.satz.slice(lern.weg)); lern.satz = []; lern.weg = 0; } return; }
  const vor = motor.stand; fest ? motor.fertig(text, performance.now()) : motor.hoere(text, performance.now()); { const w = text.trim().split(/\s+/); zuletzt = vorher.concat(w).slice(-14); if (fest) vorher = w.slice(-14); } zeigeGehoertes(); if (motor.stand !== vor) { if (wo() === 'regie') stelle(Math.max(motor.stand, abs[z.i].von)); sendeWort(); }
}
function mikAn() {
  if (!dikt || dStand !== 'idle' || !V) return; will = true; fehler = ''; if (!start0) start0 = Date.now();
  dikt.start(sprache).catch(e => {
    if (e.code === 'unavailable' && sprache) { sprache = undefined; fehler = 'Noch einmal auf „Mikrofon an“ tippen.'; }
    else fehler = (dikt.browser && MIKRO[e.code]) || { no_gesture: 'Tippe auf „Mikrofon an“.', not_granted: alsApp ? 'Vom Home-Bildschirm aus gibt es hier kein Mikrofon. Öffne die Seite in Safari oder Chrome.' : 'Das Mikrofon ist für diese Seite gesperrt. Erlaube es über das Schloss in der Adresszeile oder im Menü „Permissions“.', dismissed: 'Die Mikrofon-Frage wurde geschlossen. Tippe noch einmal.', unavailable: 'Die Spracherkennung ist für dein Konto nicht verfügbar.', rate_limited: 'Gerade nutzt etwas anderes die Spracherkennung. Kurz warten, dann noch einmal.' }[e.code] || (e.code === 'stopped' ? '' : 'Das Mikrofon ist ausgefallen. Tippe noch einmal.');
    will = false; meldung();
  });
}
function mikAus() { will = false; dikt?.stop().catch(() => {}); meldung(); }
const mikSchalter = () => { probe && probeAus(); dStand === 'idle' ? mikAn() : mikAus(); };
/* Fällt das Mikrofon mitten im Vortrag aus, startet es bei der nächsten Taste oder Berührung wieder */
function wiederAn() { if (will && dikt && dStand === 'idle') mikAn(); }

function meldung() {
  const an = hoert(), fern = !an && Date.now() - fernHoert < 4000, t = V && TEILE[z.i]; let m;
  if (!V) m = fremd ? 'Fernbedienung' : leinwand() ? 'Öffne in der Regie eine Präsentation, dann erscheint sie hier.' : ''; else if (fehler) m = fehler;
  else if (lern) m = dStand === 'listening' ? 'Generalprobe: Sprich und blättere selbst, ich schreibe mit.' : dikt ? 'Generalprobe: Schalte das Mikrofon an und fang an.' : 'Für die Generalprobe brauchst du ein Mikrofon. Öffne die Seite am Laptop in Chrome oder Edge.';
  else if (t && !t.auto) m = 'Dein Skript ist zu Ende. Ab hier blätterst du selbst.'; else if (probe) m = 'Probelauf: Dein Text läuft schneller durch, mit eingebauten Hörfehlern.'; else if (dStand === 'starting') m = Date.now() - startZeit < 5000 ? 'Mikrofon startet …' : fremdIOS || alsApp ? IN_SAFARI : 'Das Mikrofon startet nicht. Erlaube es, falls der Browser fragt, oder lade die Seite neu.';
  else if (an && dikt?.neustarts && iOS && !probe && Date.now() - wortZeit > 9000) m = 'Safari hört gerade nichts. Das kann bis zu einer Minute dauern. Blättere so lange selbst.';
  else if (an && dikt?.browser && !probe && Date.now() - wortZeit > 12000) m = fremdIOS ? 'Hier kommt nichts an. ' + IN_SAFARI : 'Hier kommt nichts an. Sprich lauter, oder trenne Kopfhörer, falls das Mikrofon dort hängt.';
  else if (an) m = motor.halten ? 'Ich höre zu, halte aber die Folie.' : 'Ich höre zu und blättere mit.'; else if (will) m = 'Mikrofon ist ausgefallen. Drück irgendeine Taste, dann geht es weiter.'; else if (fern) m = 'Das andere Fenster hört zu.';
  else if (!dGeprueft) m = 'Mikrofon wird geprüft …'; else m = dikt ? 'Bereit.' : window.claude ? 'Fernbedienung. Mithören geht nur am Laptop in Chrome oder Edge.' : 'Dieser Browser kann nicht mithören. Nimm Chrome, Edge oder Safari.';
  $('meldung').textContent = $('lmeldung').textContent = m; $('leiste').classList.toggle('an', an); $('lrueck').hidden = $('lvor').hidden = !V; for (const b of [$('mik'), $('lmik')]) { b.hidden = (dGeprueft && !dikt) || !V; b.disabled = !dikt; b.textContent = dStand === 'idle' ? 'Mikrofon an' : 'Mikrofon aus'; } if (!an) $('gehoert').textContent = '';
  $('probe').textContent = probe ? 'Probelauf beenden' : 'Probelauf'; $('probe').classList.toggle('ist', !!probe); $('probe').hidden = !!lern || !V || !W.length || TEILE.some(t => t.stich); $('lernen').hidden = !V || V.fest; $('lernen').textContent = lern ? 'Probe fertig' : 'Generalprobe'; $('lernen').classList.toggle('ist', !!lern);
  for (const n of ['halt', 'anfang']) $(n).hidden = !V || !!lern; $('art').parentElement.hidden = !V || !!lern; $('zurleinwand').hidden = !V; $('halt').classList.toggle('ist', !!motor?.halten && !lern); $('halt').setAttribute('aria-pressed', !!motor?.halten);
}
function zeit() { const s = start0 ? Math.floor((Date.now() - start0) / 1000) : 0, rest = Math.ceil((W.length - wortStand) / 130); $('uhr').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` + (TEILE[z.i]?.auto && W.length && !lern && !TEILE.some(t => t.stich) ? `, noch etwa ${rest} Min.` : ''); }

/* ---- Probelauf: spielt den Text als schlecht verstandene Sprache ein ---- */
let pStrom = [], pSatz = [], pNr = 0;
function probeAb() { pStrom = TEILE.slice(z.i).filter(t => t.auto).flatMap(t => t.text.split(/\s+/).filter(Boolean)); pSatz = []; motor.vergiss(); pNr = 0; }
function probeAn() {
  if (!TEILE[z.i].auto) setze(0); probeAb(); if (!start0) start0 = Date.now();
  probe = setInterval(() => { if (!pStrom.length) { hoeren(pSatz.join(' '), true); probeAus(); return; } const w = pStrom.shift(); pNr++; pSatz.push(pNr % 11 === 0 ? 'hallo' : w); const satz = pSatz, voll = satz.length >= 22; if (pNr % 13 !== 0 || voll) hoeren(satz.join(' '), voll); if (voll && pSatz === satz) pSatz = []; }, 130); meldung();
}
function probeAus() { clearInterval(probe); probe = null; motor?.vergiss(); meldung(); sende(); }

/* ---- Bedienung ---- */
const vor = () => setze(z.i + 1), zurueck = () => setze(z.i - 1);
function vollbild() {
  const e = $('leinwand'), an = document.fullscreenElement || document.webkitFullscreenElement, nein = () => { $('lmeldung').textContent = iOS ? 'Vollbild geht hier nicht. Leg die Seite über „Teilen“ auf den Home-Bildschirm.' : 'Vollbild geht hier nicht. Drück F11.'; };
  try { const r = an ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e); r?.catch?.(nein); } catch { nein(); }
}
/* Der Bildschirm bleibt beim Vortragen an */
let wachSperre = null; async function wachHalten() { if (document.hidden || !['regie', 'leinwand'].includes(wo()) || (wachSperre && !wachSperre.released)) return; try { wachSperre = await navigator.wakeLock.request('screen'); } catch {} }
document.addEventListener('visibilitychange', wachHalten); addEventListener('pointerdown', wachHalten);
/* Kleine Blätter über der Leiste */
function zu(ausser) { for (const [k, b] of [['zeigen', 'publikum'], ['mehr', 'neben']]) if (b !== ausser) { $(b).hidden = true; $(k).setAttribute('aria-expanded', 'false'); } }
for (const [k, b] of [['zeigen', 'publikum'], ['mehr', 'neben']]) { $(k).onclick = () => { zu(b); $(b).hidden = !$(b).hidden; $(k).setAttribute('aria-expanded', String(!$(b).hidden)); }; $(b).addEventListener('click', e => { if (e.target.closest('button,a')) zu(); }); }
addEventListener('pointerdown', e => { if (!e.target.closest?.('.blatt,#zeigen,#mehr')) zu(); });
$('nurfolie').onclick = () => { gehe('leinwand'); wachHalten(); }; if (iOS) $('fenstertext').textContent = `Nur wenn dein ${geraet} den Beamer als zweiten Bildschirm nutzt. Zieh das Fenster dorthin, dein Text bleibt hier.`;
function halten() { if (lern || !motor) return; motor.halten = !motor.halten; if (!motor.halten) motor.pruefe(); meldung(); }
$('vor').onclick = vor; $('rueck').onclick = zurueck; $('mik').onclick = $('lmik').onclick = mikSchalter; $('halt').onclick = halten; $('lernen').onclick = () => lern ? probeEnde() : probeStart();
$('probe').onclick = () => { if (!V) return; if (dStand !== 'idle') mikAus(); probe ? probeAus() : probeAn(); }; $('anfang').onclick = () => { start0 = 0; setze(0); zeichne(true); };
$('zurueckliste').onclick = () => { if (lern) { lern = null; motor.halten = false; } if (probe) probeAus(); if (dStand !== 'idle') mikAus(); gehe('auswahl'); };
$('art').onchange = e => { motor.art = e.target.value; sicher(() => localStorage.setItem('mitlesen-art', motor.art)); zeichne(); }; $('voll').onclick = vollbild; $('lvor').onclick = vor; $('lrueck').onclick = zurueck; $('zurregie').onclick = () => gehe(V || fremd ? 'regie' : 'auswahl');
if (window.claude?.use) $('zurleinwand').href = SEITE + '#leinwand'; else { $('zurleinwand').href = '#leinwand'; if (alsApp) $('zurleinwand').removeAttribute('target'); }
addEventListener('hashchange', ansicht); addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && e.detail && !$('regie').hidden) b.blur(); }); addEventListener('pointerdown', wiederAn, true);
addEventListener('keydown', e => {
  if (!['regie', 'leinwand'].includes(wo()) || e.ctrlKey || e.metaKey || e.altKey || /^(SELECT|TEXTAREA|INPUT)$/.test(e.target.tagName)) return; const k = e.key; if ((k === ' ' || k === 'Enter') && e.target.closest?.('button,a')) return; wiederAn();
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) vor(); else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) zurueck(); else if (/^m$/i.test(k)) mikSchalter(); else if (/^h$/i.test(k)) halten(); else if (/^f$/i.test(k) && leinwand()) vollbild(); else return; e.preventDefault();
});
let ruhe; const wach = () => { $('leinwand').classList.remove('still'); clearTimeout(ruhe); ruhe = setTimeout(() => V && $('leinwand').classList.add('still'), 2500); }; $('leinwand').addEventListener('pointermove', wach); $('leinwand').addEventListener('pointerdown', wach); wach();
/* Auf der Leinwand wischen blättert */
let wisch = null; $('leinwand').addEventListener('touchstart', e => { wisch = e.touches.length === 1 && !e.target.closest('#lbar') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true }); $('leinwand').addEventListener('touchend', e => { if (!wisch) return; const x = e.changedTouches[0].clientX - wisch[0], y = e.changedTouches[0].clientY - wisch[1]; wisch = null; if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y) * 1.5) x < 0 ? vor() : zurueck(); });

(async () => {
  await dbAuf; for (const d of await dbTu('readonly', s => s.getAll()) || []) DECKS.set(d.id, d); sicher(() => navigator.storage?.persist?.());
  if (!window.claude && !location.hash && !sicher(() => localStorage.getItem('mitlesen-gesehen'), '1')) gehe('einstieg');
  const alt = sicher(() => JSON.parse(sessionStorage.getItem('mitlesen')), null); if (alt && Date.now() - alt.t < 3 * 36e5 && DECKS.has(alt.d) && wo() !== 'auswahl') { nimmDeck(DECKS.get(alt.d)); if (TEILE[alt.i]) { z = { d: alt.d, i: alt.i, v: alt.v | 0 }; motor.geheZu(z.i); } }
  if (V) $('art').value = motor.art; else $('art').value = sicher(() => localStorage.getItem('mitlesen-art'), '') === 'beginn' ? 'beginn' : 'ende'; ansicht(); sicher(() => kanal?.postMessage({ frage: 1 })); document.fonts?.ready.then(() => V && zeichne(true));
  setInterval(() => { if (V && !lern) motor.takt(performance.now()); if (V) zeit(); if (!hoert() && fernHoert && Date.now() - fernHoert > 4000) { fernHoert = 0; meldung(); } }, 250); setInterval(() => { if (hoert()) sende(); if (dStand !== 'idle') meldung(); }, 2000);
})();
(async () => {
  const c = window.claude; if (!c?.use) { dikt = browserDiktat(); dGeprueft = true; diktatAn(); return; }
  c.use('room').then(r => { if (!r) return; raum = r; if (V && z.v) sende(); r.onPeers(ch => { for (const p of ch.peers) if (p.isMe && !p.sameTab) nimm(p.presence?.lage); }, () => { raum = null; }); }).catch(() => {});
  dikt = await c.use('dictation').catch(() => null); dGeprueft = true; diktatAn();
})();
function diktatAn() {
  if (dikt) { dikt.onPartial(e => hoeren(e.text, false)); dikt.onFinal(e => hoeren(e.text, true)); dikt.onState(({ state, reason }) => { dStand = state; if (state === 'starting') { startZeit = Date.now(); wortZeit = 0; } if (state === 'listening') wortZeit = Date.now(); if (state === 'idle' && MIKRO[reason] && dikt.browser) { fehler = MIKRO[reason]; will = false; } if (state === 'idle') { if (['stopped', 'viewer_stopped', 'not_granted', 'unavailable'].includes(reason)) will = false; sende(); } if (state === 'listening') wachHalten(); meldung(); }); }
  meldung();
}
}
