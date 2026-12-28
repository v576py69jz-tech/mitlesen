{
const SEITE = '';
const alsApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), fremdIOS = iOS && /CriOS|FxiOS|EdgiOS|OPT\//.test(navigator.userAgent), geraet = navigator.maxTouchPoints > 1 && !/iPhone/.test(navigator.userAgent) ? 'iPad' : 'iPhone';
const IN_SAFARI = `Öffne die Seite in Safari. Andere Browser dürfen auf dem ${geraet} oft nicht mithören. Die Präsentation musst du dort einmal neu reinlegen.`;
const MIKRO = {
  not_granted: alsApp ? 'Vom Home-Bildschirm aus gibt es hier kein Mikrofon. Öffne die Seite in Safari.' : fremdIOS ? IN_SAFARI : iOS ? 'Safari darf das Mikrofon nicht nutzen. Tippe links in der Adresszeile auf das Seitenmenü, dann „Website-Einstellungen“ und erlaube das Mikrofon.' : 'Das Mikrofon ist für diese Seite gesperrt. Erlaube es über das Symbol links in der Adresszeile.',
  dienst_aus: fremdIOS ? IN_SAFARI : iOS ? 'Die Spracherkennung ist ausgeschaltet. Geh in Einstellungen, Allgemein, Tastatur und schalte „Diktierfunktion aktivieren“ ein.' : 'Dieser Browser lässt keine Spracherkennung zu. Nimm Chrome oder Edge.',
  kein_mikro: 'Ich finde kein Mikrofon. Trenne Kopfhörer oder schließ andere Apps, die es gerade nutzen.', netz: 'Die Spracherkennung erreicht das Internet nicht. Blättere von Hand oder tippe noch einmal, wenn die Verbindung steht.', sprache: 'Dieser Browser erkennt hier kein Deutsch.' };
const $ = id => document.getElementById(id), sicher = (f, x) => { try { return f(); } catch { return x; } };
const neu = (n, o = {}, ...k) => { const e = Object.assign(document.createElement(n), o); e.append(...k); return e; };
const GRUND = `*{margin:0}section{width:1920px;height:1080px;position:absolute;left:0;top:0;overflow:hidden;box-sizing:border-box;isolation:isolate}
h1{font-size:96px}h2{font-size:64px}p,h1,h2,li{overflow-wrap:break-word;text-wrap:pretty}
.flaeche{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0}
.unsichtbar{visibility:hidden!important}.blende{animation:blende 350ms ease both}@keyframes blende{from{opacity:0}to{opacity:1}}
.ruhig *{animation:none!important}.ruhig>section[style="background:#000"]{background:none!important}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;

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
    const s = el.shadowRoot || el.attachShadow({ mode: 'open' }); this.st = neu('style'); this.f = neu('div', { className: 'flaeche' + (ruhig ? ' ruhig' : '') }); s.replaceChildren(this.st, this.f); this.ruhig = ruhig; this.stumm = el.id !== 'gross'; this.leer();
    const mass = () => { const k = el.clientWidth / 1920; if (k) this.f.style.transform = `scale(${k})`; }; this.ro = new ResizeObserver(mass); this.ro.observe(el); mass();
  }
  leer() { stoppeFilme(this.f); this.d = null; this.nr = -1; this.f.replaceChildren(); }
  zeige(d, nr, klick) {
    if (!d || !d.folien[nr]) return this.leer();
    if (this.d !== d) { this.leer(); this.d = d; this.st.textContent = GRUND + (d.css || ''); }
    if (this.nr !== nr) {
      const adr = bildAdr(d), alt = [...this.f.children], h = neu('div'); h.append(...new DOMParser().parseFromString(d.folien[nr].html, 'text/html').body.children); const g_saeubere = x => { saeubern(x); for (const e of x.querySelectorAll('[src^="bild:"]')) e.setAttribute('src', adr[+e.getAttribute('src').slice(5)] || ''); for (const e of x.querySelectorAll('[style*="bild:"]')) e.setAttribute('style', e.getAttribute('style').replace(/bild:(\d+)/g, (_, n) => adr[+n] || '')); };
      g_saeubere(h); const s = h.firstElementChild, w = d.folien[nr].wechsel, vorher = alt[alt.length - 1], weiter = !this.ruhig && w && vorher && nr === this.nr + 1; if (this.uhren) { this.uhren.forEach(q => clearTimeout(q.uhr)); this.uhren.clear(); } if (!this.ruhig) for (const v of s.querySelectorAll('video')) v.preload = 'auto';
      if (!this.ruhig && alt.length && !w) s.classList.add('blende'); this.f.append(s); this.nr = nr; this.s = s; this.k = -1; this.vor = 0;
      if (weiter) { alt.slice(0, -1).forEach(a => a.remove()); this.vor = spieleWechsel(vorher, s, w); } else { alt.forEach(stoppeFilme); this.ruhig || w ? alt.forEach(a => a.remove()) : setTimeout(() => alt.forEach(a => a.remove()), 400); }
    }
    spieleStufe(this, d.folien[nr], klick);
  }
}
const B = {}; const buehne = (id, ruhig) => B[id] || (B[id] = new Buehne($(id), ruhig));

/* ---- Ansichten ---- */
const ANSICHTEN = ['auswahl', 'aufnahmen', 'aufnahme', 'einstieg', 'vorbereiten', 'regie', 'leinwand'];
const wo = () => { const h = location.hash.slice(1); return ANSICHTEN.includes(h) ? h : 'auswahl'; }, leinwand = () => wo() === 'leinwand';
function ansicht() {
  let a = wo(); if (a === 'vorbereiten' && !V) a = 'auswahl'; if (a === 'regie' && !V && !fremd) a = 'auswahl'; if (a === 'aufnahme' && !A) a = 'aufnahmen';
  for (const n of ANSICHTEN) $(n).hidden = n !== a; setzeVortrag(['regie', 'leinwand'].includes(a), a); zeigeOben(a);
  if (a !== 'einstieg') uebungAus(); if (a === 'einstieg') zeigeSchritt(); zu(); if (a === 'auswahl') zeigeListe(); if (a === 'aufnahmen') zeigeAufnahmen(); if (a === 'aufnahme') zeigeAufnahme(); else tonWeg(); if (!['regie', 'leinwand'].includes(a)) schliesseAufnahme(); if (a === 'vorbereiten') zeigeVorbereitung(); if (a === 'regie' || a === 'leinwand') zeichne(true); if (a === 'leinwand') wach(); meldung();
}
/* Rückweg und Regler: auf den Unterseiten oben, auf den beiden Hauptseiten und beim Vortragen unten */
function zeigeOben(a) {
  const haupt = ['auswahl', 'aufnahmen'].includes(a); $('oben').hidden = ['einstieg', 'leinwand'].includes(a); $('oben').className = haupt ? 'start' : a === 'regie' ? 'vortrag' : ''; $('akopf').hidden = $('reiter').hidden = !haupt; $('akopf').textContent = a === 'aufnahmen' ? 'Aufnahmen' : 'Präsentationen'; [...$('reiter').children].forEach(x => x.hash === '#' + a ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  $('zurueck').hidden = haupt; $('zurueck').textContent = a === 'regie' ? 'Beenden' : a === 'aufnahme' ? (lesen ? 'Auswertung' : 'Aufnahmen') : 'Präsentationen';
}
const gehe = h => { if (location.hash === '#' + h) ansicht(); else location.hash = h; };

/* ---- Auswahl ---- */
function worteGesamt(d) { return d.folien.reduce((s, f) => s + (f.auto === false ? 0 : (f.teile.join(' ').trim() || f.probe?.text || '').split(/\s+/).filter(Boolean).length), 0); }
function zustand(d) {
  const pf = d.folien.filter(f => f.auto !== false), s = pf.filter(f => f.teile.join('').trim()).length, p = pf.filter(f => !f.teile.join('').trim() && f.probe).length, n = pf.length, da = s + p;
  return { n, s, p, da, bereit: da >= n * 0.7, kurz: da < n * 0.4 ? 'ohne Skript' : d.folien.filter(f => f.teile.some(t => istStich(t))).length > n * 0.4 ? 'mit Stichpunkten' : p > s ? 'geprobt' : 'mit Skript', text: da === 0 ? 'Ohne Skript' : da < n * 0.7 ? `${da} von ${n} Folien haben Text` : p > s ? 'Geprobt, bereit' : 'Mit Skript, bereit' };
}
/* Geplante Dauer: dein Text in ruhigem Tempo, 130 Wörter in der Minute. Nur wenn er ausformuliert und fast vollständig ist. */
const TEMPO = 130 / 60000, istStichDeck = d => d.folien.filter(f => f.teile.some(t => istStich(t))).length > d.folien.filter(f => f.auto !== false).length * 0.4;
const planbar = d => zustand(d).bereit && !istStichDeck(d), minuten = ms => { const n = Math.max(1, Math.round(ms / 60000)); return `${n} ${n === 1 ? 'Minute' : 'Minuten'}`; };
const planVon = d => planbar(d) ? d.folien.map(f => f.auto === false ? null : Math.round((f.teile.join(' ').trim() || f.probe?.text || '').split(/\s+/).filter(Boolean).length / TEMPO)) : null;
const dauerVon = d => planbar(d) ? minuten(worteGesamt(d) / TEMPO) : '';
/* Der letzte Vortrag steht oben */
const benutzt = () => sicher(() => JSON.parse(localStorage.getItem('freihand-zuletzt')), null) || {}, merkeZuletzt = d => { const b = benutzt(); b[d.id] = Date.now(); for (const k in b) if (!DECKS.has(k)) delete b[k]; sicher(() => localStorage.setItem('freihand-zuletzt', JSON.stringify(b))); };
/* Mitten im Vortrag rausgegangen? Dann geht es dort weiter. */
const mitten = d => V === d && z.d === d.id && z.i > 0 && z.i < TEILE.length - 1, weiterText = () => `Weiter ab Folie ${TEILE[z.i].folie + 1}`;
function trageVor(d, vonVorn) { nimmDeck(d); merkeZuletzt(d); if (vonVorn || !mitten(d)) { setze(0); start0 = 0; } gehe('regie'); }
function zeigeListe() {
  const l = $('liste'), b = benutzt(), wann = d => Math.max(d.t || 0, b[d.id] || 0), alle = [...DECKS.values()].sort((x, y) => wann(y) - wann(x)), auf = d => { nimmDeck(d); gehe('vorbereiten'); };
  const folien = d => zahl(d.folien.length, 'Folie', 'Folien'), titel = (d, klein) => neu('button', { className: 'titelzeile', onclick: () => auf(d) }, neu('span', { textContent: d.titel }), neu('small', { textContent: klein }));
  $('ablage').hidden = alle.length > 0; $('neuedatei').className = alle.length ? 'wichtig zweit' : 'wichtig'; l.replaceChildren(); if (alle.length) {
    const [d, ...rest] = alle, f = neu('div', { className: 'folie' }), bild = neu('button', { className: 'bild', ariaLabel: `„${d.titel}“ öffnen`, onclick: () => auf(d) }, f); schriften(d); requestAnimationFrame(() => new Buehne(f, true).zeige(d, 0, 999));
    l.append(neu('div', { id: 'erste' }, bild, titel(d, `${dauerVon(d) ? dauerVon(d) + ', ' : ''}${folien(d)}${dauerVon(d) ? '' : ', ' + zustand(d).kurz}`), neu('button', { className: 'wichtig', textContent: mitten(d) ? weiterText() : 'Vortragen', onclick: () => trageVor(d) })));
    if (rest.length) l.append(neu('div', { className: 'zeilen' }, ...rest.map(d => titel(d, dauerVon(d) || `${folien(d)}, ${zustand(d).kurz}`))));
  }
  $('fern').hidden = !fremd; if (fremd) $('fern').textContent = `Auf deinem anderen Gerät läuft „${fremd.titel}“. Hier fernsteuern`;
}
let laedt = false;
async function nimmDateien(fl, zuDeck) {
  const dateien = [...fl]; if (!dateien.length || laedt) return; laedt = true; const m = $(zuDeck ? 'vormeldung' : 'auswahlmeldung'); const sagen = t => { m.hidden = !t; m.textContent = t; };
  try {
    const { deck, hinweise } = await einlesen(dateien, zuDeck, sagen); await sichere(deck); if (deck.adr) delete deck.adr; nimmDeck(deck, true); sagen('');
    if (wo() !== 'vorbereiten') { gehe('vorbereiten'); await new Promise(r => setTimeout(r, 80)); } else zeigeVorbereitung(); $('vormeldung').hidden = !hinweise.length; $('vormeldung').textContent = hinweise.join('\n'); $('vrollt').scrollTop = 0;
  } catch (e) { sagen(e?.text || 'Diese Datei konnte ich nicht lesen. Exportiere die Präsentation als PDF und versuch es noch einmal.'); if (!e?.text) console.error(e); }
  laedt = false;
}
const linkId = t => (t.match(/docs\.google\.com\/presentation\/(?:u\/\d+\/)?d\/([\w-]{20,})/) || [])[1];
$('glink').oninput = () => { const id = linkId($('glink').value); $('gladen').hidden = !id; if (id) $('gladen').href = `https://docs.google.com/presentation/d/${id}/export/pptx`; $('ghinweis').textContent = id ? 'Lädt die Präsentation als PowerPoint auf dein Gerät. Leg die Datei dann über „Neue Präsentation“ rein.' : ''; };
let zuWem = null; const waehle = d => { zuWem = d; $('datei').value = ''; $('datei').click(); };
$('datei').onchange = e => nimmDateien(e.target.files, zuWem); $('ablage').onclick = $('neuedatei').onclick = () => waehle(null);
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drauf'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drauf'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drauf'); if (['auswahl', 'vorbereiten'].includes(wo())) nimmDateien(e.dataTransfer.files, wo() === 'vorbereiten' && V && !V.fest ? V : null); });
$('fern').onclick = () => { V = null; motor = null; z = { d: fremd.d, i: fremd.i, v: fremd.v }; gehe('regie'); };

/* ---- Farbe der App ---- */
/* Eine Reihe zum Auswählen, auch mit den Pfeiltasten */
function gruppe(kasten, liste, jetzt, nimm) {
  const alle = liste.map(([k, ...inhalt]) => { const b = neu('button', { type: 'button', tabIndex: k === jetzt ? 0 : -1, onclick: () => { for (const x of alle) { x.setAttribute('aria-checked', String(x === b)); x.tabIndex = x === b ? 0 : -1; } nimm(k); } }, ...inhalt); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === jetzt)); return b; });
  kasten.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const b = alle[(alle.indexOf(document.activeElement) + d + alle.length) % alle.length]; b.focus(); b.click(); }; kasten.replaceChildren(...alle);
}
const artJetzt = () => sicher(() => localStorage.getItem('mitlesen-art'), '') === 'beginn' ? 'beginn' : 'ende';

/* ---- Einstellungen: ein Blatt für alles. Was gerade offen ist, steht oben. ---- */
function zeigeEinstellungen() {
  const a = wo(), vortrag = a === 'regie'; $('neben').hidden = !vortrag; $('mehrtun').hidden = a !== 'vorbereiten' || !V || V.fest; $('artblock').hidden = vortrag && (!V || !!lern); for (const e of document.querySelectorAll('.nurruhig')) e.hidden = vortrag; loeschen = 0;
  gruppe($('art'), [['ende', 'am Satzende'], ['beginn', 'beim nächsten Satz']], artJetzt(), k => { sicher(() => localStorage.setItem('mitlesen-art', k)); if (motor) { motor.art = k; if (wo() === 'regie') zeichne(); } });
  $('recblock').hidden = (vortrag && dStand !== 'idle') || a === 'aufnahme'; $('aufblock').hidden = a !== 'aufnahme'; if (a !== 'regie' && a === 'aufnahme') $('artblock').hidden = true;
  const recText = () => { const r = recJetzt(); $('rectext').textContent = r === 'aus' ? 'Es wird nichts aufgenommen.' : r === 'text' ? 'Schreibt mit, was du zu welcher Folie sagst und wie lange sie dran ist. Bleibt auf diesem Gerät.' : SAFARI ? 'Safari gibt das Mikrofon nur einem: Mit „Ton“ nehme ich dich auf, höre aber nicht zu. Du blätterst dann selbst.' : 'Nimmt Ton und Text auf und blättert dabei weiter. Bleibt auf diesem Gerät.'; }; recText();
  gruppe($('rec'), [['text', 'Mitschrift'], ...(kannTon ? [['ton', 'Ton']] : []), ['aus', 'Nichts']], recJetzt(), k => { sicher(() => localStorage.setItem('freihand-aufnahme', k)); recText(); waehleOhr(); meldung(); if (wo() === 'aufnahmen') zeigeAufnahmen(); });
  if (a === 'aufnahme') {
    const x = A, b = neu('button', { type: 'button', className: 'eintrag', textContent: 'Aufnahme löschen', onclick: async () => { if (loeschen !== x.id) { loeschen = x.id; b.textContent = 'Wirklich löschen?'; return; } loeschen = 0; tonWeg(); await Mitschnitt.loesche(x.id); A = null; gehe('aufnahmen'); } });
    $('aufblock').lastElementChild.replaceChildren(b); $('aname').value = x.titel; $('aname').onchange = async () => { const n = $('aname').value.trim(); if (!n) return; x.titel = n; $('atitel').textContent = n; await Mitschnitt.sichere(x); };
  }
  gruppe($('licht'), [['auto', 'Automatisch'], ['hell', 'Hell'], ['dunkel', 'Dunkel']], modusJetzt, setzeModus);
  gruppe($('farbwahl'), Object.entries(FARBEN).map(([k, f]) => { const m = neu('span', { className: 'muster', textContent: 'F' }); m.setAttribute('aria-hidden', 'true'); m.style.cssText = `background:${f[2]};color:${f[3]};box-shadow:inset 0 -17px ${f[5]}`; return [k, m, neu('span', { textContent: f[0] })]; }), farbeJetzt, k => setzeFarbe(k, true));
  if (!$('mehrtun').hidden) {
    const d = V, q = zustand(d), l = $('mehrtun').lastElementChild, k = (text, klein, f) => { const b = neu('button', { type: 'button', className: 'eintrag', onclick: f }, neu('span', {}, text, ...(klein ? [neu('small', { textContent: klein })] : []))); l.append(b); return b; }; l.replaceChildren();
    k('Skript oder Stichpunkte dazulegen', 'Oder eine neue Fassung der Folien', () => { zu(); waehle(d); }); k(q.p ? 'Noch einmal proben' : 'Generalprobe', 'Du sprichst und blätterst selbst, ich lerne mit', () => { zu(); probeStart(); }); k('Als Datei sichern', 'Für ein anderes Gerät oder zum Weitergeben', () => { zu(); sicherAlsDatei(d); });
    const weg = k('Löschen', '', async () => { if (loeschen !== d.id) { loeschen = d.id; weg.textContent = 'Wirklich löschen?'; return; } loeschen = 0; DECKS.delete(d.id); await dbTu('readwrite', s => s.delete(d.id)); V = null; motor = null; gehe('auswahl'); });
  }
}
$('rad').onclick = () => { zeigeEinstellungen(); meldung(); $('einstell').showModal(); document.querySelector('.blattmitte').scrollTop = 0; };
$('einstell').addEventListener('click', e => { if (e.target === $('einstell')) zu(); });   // neben das Blatt getippt

/* ---- Sichern: eine Datei mit Folien, Text, Stichworten und Generalprobe ---- */
const alsText = b => new Promise((ja, nein) => { const r = new FileReader(); r.onload = () => ja(r.result); r.onerror = nein; r.readAsDataURL(b); });
const WO_LIEGT = iOS ? 'Die Datei liegt in der App „Dateien“ unter Downloads.' : 'Die Datei liegt in deinen Downloads.';
function gib(blob, name, endung) { const a = neu('a', { href: URL.createObjectURL(blob), download: (name.replace(/[^\p{L}\p{N}._ -]+/gu, ' ').trim().slice(0, 80) || 'Freihand') + endung }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function sicherAlsDatei(d) {
  const { id, adr, ...r } = d; gib(new Blob([JSON.stringify({ art: 'mitlesen', fassung: 1, deck: { ...r, bilder: await Promise.all((d.bilder || []).map(alsText)) } })], { type: 'application/octet-stream' }), d.titel, '.freihand');
  $('vormeldung').hidden = false; $('vormeldung').textContent = `Gesichert mit Folien, Text und Stichworten. ${WO_LIEGT} Auf einem anderen Gerät legst du sie auf der Startseite rein.`;
}

/* ---- Aufnahmen: was du wann zu welcher Folie gesagt hast, auf Wunsch mit Ton ---- */
/* Safari gibt das Mikrofon nur einem: der Spracherkennung oder der Tonaufnahme. Dort heißt „Ton“ deshalb: von Hand blättern. */
const SAFARI = iOS || /^((?!Chrom|Edg|Android|Firefox).)*Safari/.test(navigator.userAgent), kannTon = !window.claude && !!window.MediaRecorder && !!navigator.mediaDevices;
const recJetzt = () => { const r = sicher(() => localStorage.getItem('freihand-aufnahme'), ''); return r === 'aus' || (r === 'ton' && kannTon) ? r : 'text'; };
const folieJetzt = () => { const t = TEILE[z.i]; return { nr: t.folie, titel: V.folien[t.folie].titel || '' }; };
const uhrzeit = ms => { const s = Math.round(ms / 1000), h = Math.floor(s / 3600); return (h ? h + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };
const wann = t => { const d = new Date(t), tag = x => new Date(Date.now() - x * 864e5).toDateString(); return (d.toDateString() === tag(0) ? 'Heute' : d.toDateString() === tag(1) ? 'Gestern' : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })) + ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr'; };
const zahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`, folienZahl = a => new Set(a.abschnitte.map(x => x.nr)).size;
async function nimmAuf() { if (!V || V.fest || probe || uebung || recJetzt() === 'aus') return; const ich = V; try { await Mitschnitt.weiter({ deck: V.id, titel: V.titel, art: lern ? 'Generalprobe' : 'Vortrag', folie: folieJetzt(), ton: recJetzt() === 'ton' && !(SAFARI && !dikt?.ton), plan: lern ? null : planVon(V) }); } catch (e) { if (dikt?.ton) throw e; } }
async function schliesseAufnahme() { if (!Mitschnitt.an) return; const a = await Mitschnitt.ende(); if (!a) return; if (wo() === 'aufnahmen') zeigeAufnahmen(); if (wo() === 'vorbereiten' && $('vormeldung').hidden) { $('vormeldung').hidden = false; $('vormeldung').textContent = `${a.ton ? 'Ton' : 'Mitschrift'} gesichert, ${uhrzeit(a.dauer)} Minuten. Du findest sie unter „Aufnahmen“.`; } }
let A = null, lesen = false, tonAdr = '';
async function zeigeAufnahmen() {
  const l = await Mitschnitt.alle(); if (wo() !== 'aufnahmen') return;
  $('aufliste').replaceChildren(l.length ? neu('div', { className: 'zeilen' }, ...l.map(a => neu('button', { className: 'titelzeile aufn', onclick: () => { A = a; lesen = false; gehe('aufnahme'); } }, neu('span', { textContent: a.titel }), neu('small', { textContent: `${a.art === 'Vortrag' ? '' : a.art + ', '}${wann(a.t)}, ${spanne(a.dauer)}${a.ton ? ', mit Ton' : ''}` }))))
    : neu('div', { className: 'leer' }, neu('p', { textContent: recJetzt() === 'aus' ? 'Aufnehmen ist gerade ausgeschaltet. Du kannst es in den Einstellungen wieder anschalten.' : 'Sobald beim Vortragen das Mikrofon an ist, schreibe ich mit. Danach siehst du hier, was du zu welcher Folie gesagt hast und wie lange sie dran war.' }), neu('button', { className: 'neben', textContent: 'Aufnahme einstellen', onclick: () => $('rad').click() })));
}
const bis = (a, i) => a.abschnitte[i + 1]?.ab ?? a.dauer;
function tonWeg() { $('ton').pause(); if (tonAdr) { URL.revokeObjectURL(tonAdr); tonAdr = ''; $('ton').removeAttribute('src'); $('ton').load(); } }
/* Dauer in Worten: „40 Sekunden“, „eine Minute“, „2:10 Minuten“ */
const spanne = ms => { const s = Math.round(ms / 1000); return s < 55 ? zahl(s, 'Sekunde', 'Sekunden') : s < 75 ? 'eine Minute' : s < 100 ? s + ' Sekunden' : s < 600 && s % 60 ? uhrzeit(ms) + ' Minuten' : minuten(ms); }, kurzSpanne = ms => ms < 99500 ? Math.round(ms / 1000) + ' Sek.' : uhrzeit(ms) + ' Min.';
const WORT = ['', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf'];
/* Eine Aussage und die Stellen, an denen es lag. Verglichen wird nur, wenn der Vortrag fast ganz war und es einen Text gibt. */
function werteAus(a, d) {
  const je = new Map(); a.abschnitte.forEach((x, i) => { const e = je.get(x.nr) || { nr: x.nr, i, titel: x.titel, ist: 0 }; e.ist += Math.max(0, bis(a, i) - x.ab); je.set(x.nr, e); });
  const plan = a.art === 'Vortrag' ? a.plan || (d && planVon(d)) : null, mit = [...je.values()].filter(e => plan?.[e.nr] != null), soll = mit.reduce((s, e) => s + plan[e.nr], 0), ist = mit.reduce((s, e) => s + e.ist, 0), ganz = !!plan && soll > 0 && mit.length >= plan.filter(x => x != null).length * 0.9, kopf = wann(a.t) + '. ';
  if (!ganz) { const l = [...je.values()].sort((x, y) => y.ist - x.ist), n = Math.round(a.dauer / 60000); return { aussage: a.dauer < 55000 ? spanne(a.dauer) + ' gesprochen' : `${WORT[n] || n} ${n === 1 ? 'Minute' : 'Minuten'} gesprochen`, stand: kopf + (d ? `${folienZahl(a)} von ${d.folien.length} Folien.` : zahl(folienZahl(a), 'Folie', 'Folien') + '.'), worum: 'Am längsten hier', stellen: l.length > 1 && l[0].ist > 999 ? l.filter(e => e.ist > 999).map(e => ({ ...e, ms: e.ist })) : [] }; }
  const n = Math.round(Math.abs(ist - soll) / 60000), mehr = ist >= soll, gew = Math.max(1, Math.round(ist / 60000)) + (mehr ? -n : n), l = mit.map(e => ({ ...e, ms: (e.ist - plan[e.nr]) * (mehr ? 1 : -1) })).filter(e => e.ms > 5000).sort((x, y) => y.ms - x.ms);
  return { aussage: n ? `${WORT[n] || n} ${n === 1 ? 'Minute' : 'Minuten'} ${mehr ? 'länger' : 'kürzer'} als geplant` : 'Genau in der Zeit', stand: `${kopf}${minuten(ist)}${!n || gew < 1 ? '' : `, geplant ${gew === 1 ? 'war' : 'waren'} ${gew}`}.`, worum: mehr ? 'Am meisten hier' : 'Am schnellsten hier', wenig: !mehr, stellen: l };
}
const folienbild = (d, nr, root) => { const f = neu('div', { className: 'folie' }), s = new IntersectionObserver(e => { if (e.some(y => y.isIntersecting)) { s.disconnect(); new Buehne(f, true).zeige(d, nr, 999); } }, { root, rootMargin: '600px' }); s.observe(f); return f; };
const nameVon = (x, d) => (x.titel || d?.folien[x.nr]?.titel || '').replace(/\s+/g, ' ').trim() || `Folie ${x.nr + 1}`;
async function zeigeAufnahme(ziel = -1) {
  const a = A, d = DECKS.get(a.deck), k = (t, f, art) => neu('button', { textContent: t, onclick: f, className: art }), sag = t => { $('ameldung').hidden = false; $('ameldung').textContent = t; $('arollt').scrollTop = 0; }; tonWeg(); if (d) schriften(d);
  $('auswertung').hidden = lesen; $('mitschrift').hidden = !lesen; $('ameldung').hidden = true; $('arollt').scrollTop = 0; $('spieler').hidden = true; $('atun').hidden = false;
  if (!lesen) {
    const w = werteAus(a, d), nach = i => { lesen = true; zeigeOben('aufnahme'); zeigeAufnahme(i); }, [erste, ...rest] = w.stellen; $('aaussage').textContent = w.aussage; $('atitel').textContent = a.titel; $('astand').textContent = (a.art === 'Vortrag' ? '' : a.art + ', ') + w.stand;
    $('stellen').replaceChildren(...(erste ? [neu('p', { className: 'worum', textContent: `${w.worum}, ${spanne(erste.ms)}${w.wenig ? ' weniger' : ''}:` }), neu('button', { ariaLabel: `Mitschrift zu „${nameVon(erste, d)}“`, onclick: () => nach(erste.i) }, ...(d?.folien[erste.nr] ? [folienbild(d, erste.nr, $('arollt'))] : [neu('span', { textContent: nameVon(erste, d) })])), ...rest.slice(0, 3).map(e => neu('button', { className: 'stelle', onclick: () => nach(e.i) }, neu('span', { textContent: nameVon(e, d) }), neu('span', { textContent: kurzSpanne(e.ms) })))] : []));
    $('atun').replaceChildren(k(a.ton ? 'Anhören' : 'Mitschrift ansehen', () => nach(-1), 'wichtig')); return;
  }
  const spring = i => { stelleStelle(i); zeilen[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (tonAdr) { $('ton').currentTime = Math.max(0, (a.abschnitte[i].ab - (a.tonAb || 0)) / 1000); $('ton').play().catch(() => {}); } };
  const zeilen = a.abschnitte.map((x, i) => { const r = neu('div', {}, neu('h3', {}, neu('button', { onclick: () => spring(i) }, nameVon(x, d), neu('small', { textContent: `Folie ${x.nr + 1}, ab ${uhrzeit(x.ab)}, ${spanne(bis(a, i) - x.ab)}` }))), neu('p', { textContent: x.text || (a.ton ? '' : 'Nichts verstanden.') })); return d?.folien[x.nr] ? neu('div', { className: 'zeile' }, folienbild(d, x.nr, $('arollt')), r) : neu('div', { className: 'zeile ohne' }, r); });
  $('abschnitte').replaceChildren(...zeilen); const stelleStelle = i => zeilen.forEach((b, k) => b.classList.toggle('ist', k === i)); if (ziel >= 0) { stelleStelle(ziel); zeilen[ziel].scrollIntoView({ block: 'start' }); }
  const text = a.abschnitte.some(x => x.text); let ton = null;
  const schrift = () => { gib(new Blob(['\ufeff' + `${a.titel}\n${wann(a.t)}, ${uhrzeit(a.dauer)} Minuten\n\n` + a.abschnitte.map(x => `Folie ${x.nr + 1}${x.titel ? ', ' + x.titel.replace(/\s+/g, ' ') : ''} (${uhrzeit(x.ab)})\n${x.text}\n`).join('\n')], { type: 'text/plain;charset=utf-8' }), a.titel + ' Mitschrift', '.txt'); sag('Mitschrift gesichert. ' + WO_LIEGT); };
  $('atun').replaceChildren(...(text ? [k('Mitschrift sichern', schrift, a.ton ? 'neben' : 'wichtig')] : [])); $('atun').hidden = !text && !a.ton; if (!a.ton) return;
  ton = await Mitschnitt.ton(a); if (A !== a || !lesen || wo() !== 'aufnahme') return; if (!ton) { sag('Der Ton zu dieser Aufnahme fehlt.'); return; }
  $('atun').append(k('Ton sichern', () => { gib(ton, a.titel, a.ton.includes('mp4') ? '.m4a' : '.webm'); sag('Ton gesichert. ' + WO_LIEGT); }, 'wichtig'));
  const t = $('ton'), zeig = () => { const jetzt = t.currentTime * 1000 + (a.tonAb || 0); $('azeit').textContent = `${uhrzeit(Math.min(jetzt, a.dauer))} von ${uhrzeit(a.dauer)}`; $('aspiel').textContent = t.paused ? 'Abspielen' : 'Anhalten'; if (!t.paused) stelleStelle(a.abschnitte.findLastIndex(x => x.ab <= jetzt + 50)); };
  tonAdr = URL.createObjectURL(ton); t.src = tonAdr; t.ontimeupdate = t.onplay = t.onpause = t.onseeked = zeig; $('aspiel').onclick = () => t.paused ? t.play().catch(() => sag('Der Ton lässt sich hier nicht abspielen. Sichere ihn und öffne ihn in einer anderen App.')) : t.pause(); $('spieler').hidden = false; zeig();
}
/* Nur Ton: verhält sich für den Rest der App wie die Spracherkennung, liefert aber keine Wörter */
const nurTon = kannTon && (() => { const s = []; let an = false; const ruf = x => s.forEach(f => f(x)); return { browser: true, ton: true, start: async () => { ruf({ state: 'starting' }); try { await nimmAuf(); an = true; ruf({ state: 'listening' }); } catch (e) { await Mitschnitt.ende(); ruf({ state: 'idle', reason: e?.code || 'kein_mikro' }); throw e?.code ? e : { code: 'kein_mikro' }; } }, stop: async () => { an = false; ruf({ state: 'idle', reason: 'stopped' }); }, active: () => an, onPartial() {}, onFinal() {}, onState: f => s.push(f) }; })();
let ohr = null; const waehleOhr = () => { if (dStand === 'idle' && dGeprueft) dikt = nurTon && recJetzt() === 'ton' && (SAFARI || !ohr) && !lern && wo() !== 'einstieg' ? nurTon : ohr; };

/* ---- Einstieg ---- */
let schritt = 0, uebung = null; const UEBSATZ = 'Ich rede einfach los und am Ende kommt die nächste Folie.';
const merkEinstieg = () => sicher(() => localStorage.setItem('mitlesen-gesehen', '1')), gemalt = (art, text) => neu(art, { className: 'gemalt' }, schreibe(text));
const SCHRITTE = [
  () => [gemalt('h1', 'Schön, dass du da bist!'), gemalt('p', 'Du sprichst, die Folien blättern von selbst.')],
  () => { const knopf = neu('button', { className: 'mik', textContent: 'Mikrofon an', onclick: () => uebungAn(true) }), ohne = neu('button', { textContent: 'Ohne Mikrofon ansehen', onclick: () => uebungAn(false) }); return [gemalt('h1', 'Lies das mal laut vor:'), neu('div', { id: 'uebung' }, neu('p', {}, schreibe(UEBSATZ))), neu('p', { id: 'uebungtext', role: 'status', textContent: fremdIOS ? IN_SAFARI : 'Was ich verstehe, wird markiert.' }), neu('div', { className: 'reihe' }, knopf, ohne)]; },
  () => [gemalt('h1', 'Nur du siehst deinen Text'), gemalt('p', 'Die anderen sehen nur die Folie.'), neu('p', { textContent: iOS ? `Beim Vortragen in den Einstellungen unten rechts: Spiegelt der Beamer dein ${geraet}, nimm „Nur die Folie zeigen“. Kann dein iPad einen zweiten Bildschirm nutzen, nimm das zweite Fenster.` : 'Beim Vortragen in den Einstellungen unten rechts das zweite Fenster öffnen und auf den Beamer ziehen. Der Bildschirm muss auf „Erweitern“ stehen.' })]];
function zeigeSchritt() { uebungAus(); $('schritt').replaceChildren(...SCHRITTE[schritt]()); $('schritt').scrollTop = 0; $('punkte').textContent = `${schritt + 1} von ${SCHRITTE.length}`; $('ezurueck').textContent = schritt ? 'Zurück' : 'Überspringen'; $('eweiter').textContent = schritt < SCHRITTE.length - 1 ? 'Weiter' : 'Los geht’s'; }
$('eweiter').onclick = () => { if (schritt < SCHRITTE.length - 1) { schritt++; zeigeSchritt(); } else { merkEinstieg(); schritt = 0; gehe('auswahl'); } };
$('ezurueck').onclick = () => { if (schritt) { schritt--; zeigeSchritt(); } else { merkEinstieg(); gehe('auswahl'); } }; $('einfuehrung').onclick = () => { schritt = 0; gehe('einstieg'); };
const uebText = t => { const e = $('uebungtext'); if (e) e.textContent = t; };
function uebungAn(mitMik) {
  uebungAus(); $('uebung').classList.remove('fertig'); document.querySelector('#uebung p').replaceChildren(schreibe(UEBSATZ)); const w = [...document.querySelectorAll('#uebung .wort')];
  const stand = n => { w.forEach((e, i) => e.classList.toggle('weg', i < n)); }; stand(0);
  const ende = () => { stand(w.length); $('uebung').classList.add('fertig'); document.querySelector('#uebung p').replaceChildren(schreibe('Genau so!')); uebText(mitMik ? 'Dein Mikrofon funktioniert. Jetzt käme die nächste Folie.' : 'Jetzt käme die nächste Folie.'); uebungAus(); };
  uebung = { m: new Motor([{ text: UEBSATZ, auto: true }, { text: 'zzzz', auto: true }], ende), stand, mitMik, zeit: Date.now() };
  if (!mitMik) { let n = 0; uebung.uhr = setInterval(() => { stand(++n); if (n >= w.length) ende(); }, 330); return; }
  waehleOhr(); if (!dikt) { uebText('Dieser Browser kann nicht mithören. Nimm Safari auf iPhone und iPad, sonst Chrome oder Edge.'); uebung = null; return; }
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
const zeigeAusloeser = n => { const w = ausloeser(n, 7); return w.length ? 'Ich blättere hierher bei: ' + w.map(x => x.s).join(', ') : 'Hier fehlt mir ein Anhaltspunkt. Welche Wörter sagst du an dieser Stelle?'; };
let loeschen = 0;
function zeigeVorbereitung() {
  const d = V, q = zustand(d); $('vtitel').textContent = d.titel; if (!laedt) $('vormeldung').hidden = true;
  const stich = d.folien.filter(f => f.teile.some(t => istStich(t))).length;
  $('vstand').textContent = (stich > q.n * 0.4 ? 'Mit Stichpunkten. Ich blättere, sobald du zum nächsten Thema kommst.' : q.bereit ? (q.p > q.s ? 'Geprobt. Ich weiß, was du zu den Folien sagst.' : 'Mit Skript. Ich blättere am Ende jeder Folie.') : q.da ? `${q.n - q.da} Folien haben noch keinen Text. Dort richte ich mich nach dem Folieninhalt und bin unsicherer.` : 'Ohne Skript richte ich mich nach dem Folieninhalt und bin oft unsicher. Schon ein paar Stichpunkte helfen.') + (d.fest ? '' : ' Tippe in einen Text, um ihn zu ändern.');
  $('kopf').hidden = q.bereit || stich > q.n * 0.4; $('dazu').hidden = d.fest; $('dazu').onclick = () => waehle(d);
  const k = (text, f, art) => neu('button', { textContent: text, onclick: f, className: art });
  $('tun').replaceChildren(neu('span', { className: 'dauer', textContent: dauerVon(d) || (istStichDeck(d) ? 'Mit Stichpunkten' : '') }), ...(mitten(d) ? [k('Von vorn', () => trageVor(d, true), 'neben'), k(weiterText(), () => trageVor(d), 'wichtig')] : [k('Vortragen', () => trageVor(d), 'wichtig')]), k('Fertig', () => document.activeElement?.blur(), 'wichtig fertig'));
  const l = $('folienliste'); l.replaceChildren();
  d.folien.forEach((f, n) => {
    const bild = neu('div', { className: 'folie' }), r = neu('div'); l.append(neu('div', { className: 'zeile' }, bild, r)); const id = 'text' + n, ausProbe = !f.teile.join('').trim() && f.probe;
    const sicht = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { sicht.disconnect(); new Buehne(bild, true).zeige(d, n, 999); } }, { root: $('vrollt'), rootMargin: '600px' }); sicht.observe(bild);
    if (d.fest) { r.append(neu('label', { textContent: `Folie ${n + 1}` + (f.auto === false ? ', blätterst du selbst' : '') }), neu('p', { textContent: f.teile.join('\n') })); return; }
    const ta = neu('textarea', { id, value: ausProbe ? f.probe.text : f.teile.join('\n[Klick]\n').replace(/^(\s*\[Klick\]\s*)+$/, ''), placeholder: 'Was sagst du hier? Stichpunkte reichen.' });
    ta.onchange = async () => { const w = ta.value.trim(); if (ausProbe) f.probe = w ? { text: w, woerter: w.split(/\s+/).length } : null; else { f.teile = aufKlicks(w, f); f.von = w ? 'von dir' : ''; } await sichere(d); const i = z.i; nimmDeck(d, true); z.i = i; const o = $('vrollt').scrollTop; const aktiv = document.activeElement?.id; zeigeVorbereitung(); $('vrollt').scrollTop = o; if (aktiv) $(aktiv)?.focus(); };
    r.append(neu('label', { htmlFor: id, className: 'unsichtbar', textContent: `Text zu Folie ${n + 1}` }), ta);
    if (n && f.auto !== false && !ausProbe && (!f.teile.join('').trim() || f.teile.some(t => istStich(t)))) {
      const e = neu('input', { id: 'worte' + n, value: (f.worte || []).join(', '), placeholder: 'weitere Wörter, mit Komma' });
      e.onchange = async () => { f.worte = e.value.split(/[,;]/).map(s => s.trim()).filter(Boolean); await sichere(d); nimmDeck(d, true); p.textContent = zeigeAusloeser(n); };
      const p = neu('p', { className: 'erkannt', textContent: zeigeAusloeser(n) }); r.append(neu('div', { className: 'ausl' + (ausloeser(n, 3).length ? '' : ' leer') }, p, neu('label', { htmlFor: e.id, className: 'unsichtbar', textContent: `Eigene Auslöser für Folie ${n + 1}` }), e));
    }
  });
}

/* ---- Präsentation in den Mitleser laden ---- */
const geladen = new Set();
function schriften(d) { for (const u of d.links || []) if (!geladen.has(u) && /^https:\/\/fonts\.googleapis\.com\//.test(u)) { geladen.add(u); document.head.append(neu('link', { rel: 'stylesheet', href: u })); } for (const s of d.schriften || []) { const k = d.id + s.name + s.weight + s.style; if (geladen.has(k)) continue; geladen.add(k); try { new FontFace(s.name, `url(${s.daten})`, { weight: s.weight, style: s.style }).load().then(f => document.fonts.add(f)).catch(() => {}); } catch {} } }
function nimmDeck(d, frisch) {
  if (V === d && motor && !frisch) return; if (probe) probeAus(); lern = null; V = d; fremd = null; schriften(d);
  motor = new Mitleser(d.folien, (i, g) => setze(i, g)); motor.art = artJetzt(); TEILE = motor.teile; Object.values(B).forEach(b => b.leer());
  z = { d: d.id, i: 0, v: z.v + 1 }; baueSkript(); sende();
}

/* Skript mit einem Element je Wort */
const W = [], abs = []; let worte = [], mitPlan = false;
function baueSkript() {
  const box = $('skript'); box.textContent = ''; W.length = abs.length = 0; wortStand = 0; mitPlan = planbar(V); worte = TEILE.map(t => t.auto ? motorWoerter(t.text).length : 0);
  TEILE.forEach((t, i) => {
    const p = neu('p'), s = neu('section', { onclick: () => setze(i) }, neu('b', { textContent: t.klick ? '' : String(t.folie + 1) }), p); let a = 0; const von = W.length;
    if (t.auto && !t.stich) for (const w of motorWoerter(t.text)) { p.append(t.text.slice(a, w.a)); const b = w.b + t.text.slice(w.b).match(/^[^\s\p{L}\p{N}]*/u)[0].length, e = neu('i', { textContent: t.text.slice(w.a, b) }); p.append(e); W.push(e); a = b; }   // Satzzeichen gehören zum Wort davor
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
  if (fremd && !V) { $('skript').replaceChildren(neu('section', { className: 'da' }, neu('p', { textContent: `„${fremd.titel}“ liegt auf deinem anderen Gerät. Hier blätterst du nur.` }))); $('nr').textContent = `Folie ${fremd.f} von ${fremd.fn}`; $('danach').hidden = $('jetzt').hidden = true; $('uhr').textContent = $('rest').textContent = ''; $('linie').style.transform = `scaleX(${fremd.fn > 1 ? (fremd.f - 1) / (fremd.fn - 1) : 0})`; return; }
  if (!V) { B.gross?.leer(); return; } const t = TEILE[z.i], n = TEILE[z.i + 1]; $('danach').hidden = $('jetzt').hidden = false;
  if (leinwand()) { buehne('gross').zeige(V, t.folie, t.klick); return; } if (wo() !== 'regie') return;
  buehne('jetzt').zeige(V, t.folie, t.klick); buehne('gleich', true).zeige(V, n ? n.folie : -1, n ? n.klick : 0); $('gleich').hidden = !n; abs.forEach((a, i) => { a.s.classList.toggle('da', i === z.i); a.s.classList.toggle('vorbei', i < z.i); });
  $('nr').textContent = `Folie ${t.folie + 1} von ${V.folien.length}`; const wo2 = weiterBei(t, n); $('danach').className = t.text.trim() && !t.stich ? 'klar' : ''; $('danachart').textContent = wo2[0]; $('stichwort').replaceChildren(...(Array.isArray(wo2[1]) ? wo2[1].flatMap((x, k) => [k ? ', ' : '', neu('span', { textContent: x.s })]) : [wo2[1]])); if (Array.isArray(wo2[1])) [...$('stichwort').children].forEach((e, k) => { e.dataset.t = wo2[1][k].t; }); zeigeGehoertes(); $('hinweis').textContent = (V.folien[t.folie].hinweis || []).join('\n');
  stelle(Math.max(motor.stand, abs[z.i].von), roll); zeit();
}
function weiterBei(t, n) {
  if (!n) return ['Letzte Folie', '']; if (!t.auto || !n.auto) return ['Hier blätterst du selbst', '']; if (lern) return ['Als Nächstes', '']; const kurz = (s, ende) => { const w = s.trim().split(/\s+/); return ende ? (w.length > 6 ? '… ' : '') + w.slice(-6).join(' ') : w.slice(0, 7).join(' ') + (w.length > 7 ? ' …' : ''); };
  if (t.text.trim() && !t.probe && !t.stich && motor.art === 'ende') return ['Weiter nach', `„${kurz(t.text, true)}“`]; if (n.text.trim() && !n.stich) return [n.probe ? 'Weiter etwa bei' : 'Weiter bei', `„${kurz(n.text)}“`];
  if (n.klick && V.folien[n.folie].bau[n.klick - 1]?.text.trim()) return ['Weiter bei', (V.folien[n.folie].bau[n.klick - 1]?.text || '').trim().split('\n').slice(0, 2).join(', ')]; const b = ausloeser(n.folie, 4); return b.length ? ['Weiter bei', b] : ['Diese Folie hat keinen Text', 'Sag „nächste Folie“ oder blättere selbst'];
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
  if (p.v > z.v || (p.v === z.v && p.i > z.i)) { lernWechsel(p.i); z = { d: p.d, i: p.i, v: p.v }; Mitschnitt.folie(folieJetzt()); motor.geheZu(z.i); if (probe) probeAb(); zeichne(); }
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
  if (i < 0 || i >= TEILE.length) return; lernWechsel(i); z = { d: V.id, i, v: z.v + 1 }; Mitschnitt.folie(folieJetzt()); if (!vomMotor) { motor.geheZu(i); if (probe) probeAb(); } if (!start0 && i) start0 = Date.now(); zeichne(); sende(); meldung();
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
  if (!V || (!text && !fest)) return; $('gehoert').textContent = '… ' + text.trim().split(/\s+/).slice(-7).join(' ');
  if (!probe) Mitschnitt.hoere(text, fest); if (lern) { lern.satz = text.trim().split(/\s+/).filter(Boolean); if (fest) { lern.m[TEILE[z.i].folie].push(...lern.satz.slice(lern.weg)); lern.satz = []; lern.weg = 0; } return; }
  const vor = motor.stand; fest ? motor.fertig(text, performance.now()) : motor.hoere(text, performance.now()); { const w = text.trim().split(/\s+/); zuletzt = vorher.concat(w).slice(-14); if (fest) vorher = w.slice(-14); } zeigeGehoertes(); if (motor.stand !== vor) { if (wo() === 'regie') stelle(Math.max(motor.stand, abs[z.i].von)); sendeWort(); }
}
function mikAn() {
  waehleOhr();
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
  else if (an && dikt?.browser && !dikt.ton && !probe && Date.now() - wortZeit > 12000) m = fremdIOS ? 'Hier kommt nichts an. ' + IN_SAFARI : 'Hier kommt nichts an. Sprich lauter, oder trenne Kopfhörer, falls das Mikrofon dort hängt.';
  else if (an && dikt?.ton && !probe) m = 'Ich nehme deinen Ton auf. Blättere selbst.'; else if (an) m = motor.halten ? 'Ich höre zu, halte aber die Folie.' : 'Ich höre zu.'; else if (will) m = 'Mikrofon ist ausgefallen. Drück irgendeine Taste, dann geht es weiter.'; else if (fern) m = 'Das andere Fenster hört zu.';
  else if (!dGeprueft) m = 'Mikrofon wird geprüft …'; else m = dikt ? '' : window.claude ? 'Fernbedienung. Mithören geht nur am Laptop in Chrome oder Edge.' : 'Dieser Browser kann nicht mithören. Nimm Chrome, Edge oder Safari.';
  $('meldung').textContent = $('lmeldung').textContent = m; $('meldung').className = m === 'Ich höre zu.' ? 'ok' : ''; $('lage').className = m && m !== 'Ich höre zu.' ? 'sagt' : ''; $('regie').className = V && !W.length ? 'ohnetext' : ''; $('lmik').classList.toggle('an', an); $('leiste').classList.toggle('an', an); $('lrueck').hidden = $('lvor').hidden = !V; for (const b of [$('mik'), $('lmik')]) { b.hidden = (dGeprueft && !dikt) || !V; b.disabled = !dikt; b.textContent = dikt?.ton ? (dStand === 'idle' ? 'Aufnehmen' : 'Aufnahme aus') : dStand === 'idle' ? 'Mikrofon an' : 'Mikrofon aus'; } if (!an) $('gehoert').textContent = '';
  const zweizeilig = (id, a, b) => $(id).replaceChildren(neu('span', {}, a, neu('small', { textContent: b }))); zweizeilig('probe', probe ? 'Probelauf beenden' : 'Probelauf', 'Spielt dein Skript ab, als würdest du sprechen'); $('probe').classList.toggle('ist', !!probe); $('probe').hidden = !!lern || !V || !W.length || TEILE.some(t => t.stich); $('lernen').hidden = !V || V.fest; zweizeilig('lernen', lern ? 'Generalprobe abschließen' : 'Generalprobe', lern ? 'Speichert, was du zu welcher Folie gesagt hast' : 'Du sprichst und blätterst selbst, ich lerne mit'); $('lernen').classList.toggle('ist', !!lern);
  for (const n of ['halt', 'anfang']) $(n).hidden = !V || !!lern; $('zurleinwand').hidden = !V; $('halt').classList.toggle('ist', !!motor?.halten && !lern); $('halt').setAttribute('aria-pressed', !!motor?.halten);
}
/* Wie lange noch: aus den Wörtern, die im Skript noch kommen. Ohne ausformulierten Text steht da, wie lange du schon sprichst. */
function zeit() {
  const s = start0 ? Math.floor((Date.now() - start0) / 1000) : 0, uhr = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, t = TEILE[z.i], ges = worte.reduce((a, b) => a + b, 0), text = mitPlan && !lern && ges > 0 && t?.auto;
  const offen = text ? worte.slice(z.i + 1).reduce((a, b) => a + b, 0) + (t.stich ? worte[z.i] : Math.max(0, abs[z.i].von + worte[z.i] - Math.max(wortStand, abs[z.i].von))) : 0;
  const setz = (id, x) => { if ($(id).textContent !== x) $(id).textContent = x; }, n = Math.max(1, Math.round(offen / 130));
  setz('rest', !text ? uhr : offen <= 0 ? 'Am Ende' : n === 1 ? 'Noch eine Minute' : `Noch ${n} Minuten`); setz('uhr', text ? `, seit ${uhr}` : ''); $('linie').style.transform = `scaleX(${text ? 1 - offen / ges : TEILE.length > 1 ? z.i / (TEILE.length - 1) : 0})`;
}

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
function zu() { if ($('einstell').open) $('einstell').close(); }
$('neben').addEventListener('click', e => { if (e.target.closest('button,a')) zu(); });
$('nurfolie').onclick = () => { gehe('leinwand'); wachHalten(); }; if (iOS) $('fenstertext').textContent = 'Nur wenn der Beamer als zweiter Bildschirm läuft';
function halten() { if (lern || !motor) return; motor.halten = !motor.halten; if (!motor.halten) motor.pruefe(); meldung(); }
$('vor').onclick = vor; $('rueck').onclick = zurueck; $('mik').onclick = $('lmik').onclick = mikSchalter; $('halt').onclick = halten; $('lernen').onclick = () => lern ? probeEnde() : probeStart();
$('probe').onclick = () => { if (!V) return; if (dStand !== 'idle') mikAus(); probe ? probeAus() : probeAn(); }; $('anfang').onclick = () => { start0 = 0; setze(0); zeichne(true); };
$('zurueck').onclick = () => { if (wo() === 'aufnahme' && lesen) { lesen = false; zeigeOben('aufnahme'); zeigeAufnahme(); return; } if (wo() !== 'regie') { gehe(wo() === 'aufnahme' ? 'aufnahmen' : 'auswahl'); return; } const fertig = V && !lern && z.i === TEILE.length - 1; if (lern) { lern = null; motor.halten = false; } if (probe) probeAus(); if (dStand !== 'idle') mikAus(); if (fertig && Mitschnitt.an) { Mitschnitt.ende().then(a => { if (a) { A = a; lesen = false; } gehe(a ? 'aufnahme' : 'vorbereiten'); }); return; } gehe(V ? 'vorbereiten' : 'auswahl'); };
$('voll').onclick = vollbild; $('lvor').onclick = vor; $('lrueck').onclick = zurueck; $('zurregie').onclick = () => gehe(V || fremd ? 'regie' : 'auswahl');
if (window.claude?.use) $('zurleinwand').href = SEITE + '#leinwand'; else { $('zurleinwand').href = '#leinwand'; if (alsApp) $('zurleinwand').removeAttribute('target'); }
addEventListener('hashchange', ansicht); addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && e.detail && !$('regie').hidden) b.blur(); }); addEventListener('pointerdown', wiederAn, true);
addEventListener('keydown', e => {
  if (!['regie', 'leinwand'].includes(wo()) || e.ctrlKey || e.metaKey || e.altKey || /^(SELECT|TEXTAREA|INPUT)$/.test(e.target.tagName)) return; const k = e.key; if ($('einstell').open && !/^Page/.test(k)) return; if ((k === ' ' || k === 'Enter') && e.target.closest?.('button,a')) return; wiederAn();
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) vor(); else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) zurueck(); else if (/^m$/i.test(k)) mikSchalter(); else if (/^h$/i.test(k)) halten(); else if (/^f$/i.test(k) && leinwand()) vollbild(); else return; e.preventDefault();
});
let ruhe; const wach = () => { $('leinwand').classList.remove('still'); clearTimeout(ruhe); ruhe = setTimeout(() => V && $('leinwand').classList.add('still'), 2500); }; $('leinwand').addEventListener('pointermove', wach); $('leinwand').addEventListener('pointerdown', wach); wach();
/* Auf der Leinwand wischen blättert */
let wisch = null; $('leinwand').addEventListener('touchstart', e => { wisch = e.touches.length === 1 && !e.target.closest('#lbar') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true }); $('leinwand').addEventListener('touchend', e => { if (!wisch) return; const x = e.changedTouches[0].clientX - wisch[0], y = e.changedTouches[0].clientY - wisch[1]; wisch = null; if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y) * 1.5) x < 0 ? vor() : zurueck(); });

(async () => {
  await dbAuf; for (const d of await dbTu('readonly', s => s.getAll()) || []) DECKS.set(d.id, d); sicher(() => navigator.storage?.persist?.());
  if (!window.claude && !location.hash && !sicher(() => localStorage.getItem('mitlesen-gesehen'), '1')) gehe('einstieg');
  const alt = sicher(() => JSON.parse(sessionStorage.getItem('mitlesen')), null); if (alt && Date.now() - alt.t < 3 * 36e5 && DECKS.has(alt.d) && wo() !== 'auswahl') { nimmDeck(DECKS.get(alt.d)); if (TEILE[alt.i]) { z = { d: alt.d, i: alt.i, v: alt.v | 0 }; motor.geheZu(z.i); } }
  ansicht(); sicher(() => kanal?.postMessage({ frage: 1 })); document.fonts?.ready.then(() => V && zeichne(true));
  setInterval(() => { if (V && !lern) motor.takt(performance.now()); if (V) zeit(); if (!hoert() && fernHoert && Date.now() - fernHoert > 4000) { fernHoert = 0; meldung(); } }, 250); setInterval(() => { if (hoert()) sende(); if (dStand !== 'idle') meldung(); }, 2000);
})();
(async () => {
  const c = window.claude; if (!c?.use) { ohr = dikt = browserDiktat(); dGeprueft = true; diktatAn(); return; }
  c.use('room').then(r => { if (!r) return; raum = r; if (V && z.v) sende(); r.onPeers(ch => { for (const p of ch.peers) if (p.isMe && !p.sameTab) nimm(p.presence?.lage); }, () => { raum = null; }); }).catch(() => {});
  ohr = dikt = await c.use('dictation').catch(() => null); dGeprueft = true; diktatAn();
})();
function diktatAn() {
  for (const o of [ohr, nurTon]) if (o) { o.onPartial(e => hoeren(e.text, false)); o.onFinal(e => hoeren(e.text, true)); o.onState(({ state, reason }) => { dStand = state; if (state === 'starting') { startZeit = Date.now(); wortZeit = 0; } if (state === 'listening') wortZeit = Date.now(); if (state === 'idle' && MIKRO[reason] && o.browser) { fehler = MIKRO[reason]; will = false; } if (state === 'idle') { if (['stopped', 'viewer_stopped', 'not_granted', 'unavailable'].includes(reason)) will = false; sende(); } if (state === 'listening') { wachHalten(); if (!dikt.ton) nimmAuf(); } if (state === 'idle') Mitschnitt.pause(); meldung(); }); }
  meldung();
}
}
