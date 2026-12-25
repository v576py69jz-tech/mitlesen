/* Der Motor liest mit: Er vergleicht, was gesagt wird, mit dem Skript und meldet, wann die nächste Folie dran ist.
   Kein Zugriff auf Mikrofon oder Seite, deshalb einzeln testbar. */
(function (g) {
  const FUELL = new Set(('der die das den dem des ein eine einen einem einer eines und oder aber auch als an am auf aus bei beim bis da dabei damit dann dass denn doch du er es fuer hat haben ich ihr im in ist ja kann man mehr mit nach nicht noch nun nur ob schon sehr sein seine seinen sich sie sind so ueber um uns unser unsere unseren von vor war was weil wenn wer wie wir wird werden wo zu zum zur diese dieser dieses diesen immer hier jetzt also eigentlich quasi').split(' '));
  const EINER = { null: 0, ein: 1, eins: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwoelf: 12, dreizehn: 13, vierzehn: 14, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 };
  const ZEHNER = { zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };

  function zahl(w) {
    if (/^\d+$/.test(w)) return +w;
    if (w === 'ein') return null;
    const klein = s => {
      if (s === '') return 0;
      if (s in EINER) return EINER[s];
      if (s in ZEHNER) return ZEHNER[s];
      const m = s.match(/^(ein|zwei|drei|vier|fuenf|sechs|sieben|acht|neun)und(.+)$/);
      return m && m[2] in ZEHNER ? EINER[m[1]] + ZEHNER[m[2]] : null;
    };
    const teil = (s, wort, mal) => {
      const i = s.indexOf(wort);
      if (i < 0) return null;
      const a = i ? klein(s.slice(0, i)) : 1, b = zahl0(s.slice(i + wort.length).replace(/^und/, ''));
      return a == null || b == null ? null : a * mal + b;
    };
    const zahl0 = s => { let r = teil(s, 'tausend', 1000); if (r == null) r = teil(s, 'hundert', 100); return r == null ? klein(s) : r; };
    return zahl0(w);
  }
  function glatt(s) {
    return s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  }
  /* Text in Wörter: [{t: vergleichbare Form, a, b: Stelle im Text}] */
  function woerter(text) {
    const aus = [], re = /[\p{L}\p{N}]+/gu; let m;
    while ((m = re.exec(text))) {
      let t = glatt(m[0]); const z = zahl(t);
      aus.push({ t: z == null ? t : String(z), a: m.index, b: m.index + m[0].length });
    }
    return aus;
  }
  const stamm = w => w.length > 4 ? w.replace(/(en|er|es|em|e|n|s|t)$/, '') : w;
  function abstand(a, b) {
    let v = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const n = [i];
      for (let j = 1; j <= b.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      v = n;
    }
    return v[b.length];
  }
  const merk = new Map();
  function gleich(a, b) {
    if (a === b) return 1;
    if (a.length < 4 || b.length < 4 || /^\d/.test(a) || /^\d/.test(b)) return 0;
    const k = a + '|' + b; let r = merk.get(k);
    if (r !== undefined) return r;
    if (stamm(a) === stamm(b)) r = 0.9;
    else { const l = Math.max(a.length, b.length), d = Math.abs(a.length - b.length) > 3 ? l : abstand(a, b); r = l >= 5 && d / l <= 0.26 ? 0.75 : 0; }
    if (merk.size > 60000) merk.clear();
    merk.set(k, r); return r;
  }
  const luecke = n => n <= 30 ? 0.1 * n : 3 + 0.03 * (n - 30);

  /* teile: [{text, auto}] in Reihenfolge, ein Teil je Folie und Klick */
  class Motor {
    constructor(teile, melden) {
      this.melden = melden || (() => {});
      this.w = []; this.teile = teile.map((p, i) => {
        const start = this.w.length;
        for (const x of p.auto === false ? [] : woerter(p.text)) this.w.push({ t: x.t, teil: i });
        return { start, ende: this.w.length, auto: p.auto !== false, probe: !!p.probe };   // probe: Mitschrift, deren Ende nichts beweist
      });
      const oft = new Map(); for (const x of this.w) oft.set(x.t, (oft.get(x.t) || 0) + 1);
      for (const x of this.w) x.g = FUELL.has(x.t) ? 0.2 : Math.max(0.4, 1 - Math.log(oft.get(x.t)) / Math.log(60));
      this.art = 'ende'; this.halten = false; this.jetzt = 0; this.letzte = 0; this.weg = 0; this.satz = [];
      this.vor = []; // letzte Wörter des vorigen Satzstücks
      this.offen = 0; this.anker = this.stand = 0; this.seit = 0; // seit: Wörter gehört, ohne die Stelle zu finden
    }
    /* Von Hand geblättert: ab hier neu mitlesen, bereits Gesagtes zählt nicht mehr */
    geheZu(i) { this.jetzt = i; this.anker = this.stand = this.teile[i].start; this.weg = this.satz.length; this.vor = []; this.seit = 0; this.offen = 0; }
    /* Die Themenerkennung hat geblättert: neue Stelle, aber Gehörtes darf zur neuen Folie gehören */
    springe(i) { this.jetzt = i; this.anker = this.stand = this.teile[i].start; this.seit = 0; this.offen = 0; }
    hoere(text, zeit) {
      const n = woerter(text).map(x => x.t);
      if (n.length !== this.satz.length || n.some((t, i) => t !== this.satz[i])) this.letzte = zeit;
      this.satz = n; this.pruefe();
    }
    fertig(text, zeit) {
      this.hoere(text, zeit);
      const r = this.suche();
      // Die letzten acht Wörter bleiben als Zusammenhang stehen, damit ein Schnitt mitten im Satz nicht stört
      const h = this.vor.concat(this.satz.slice(this.weg)), alt = h.length - 8;
      let q = r && r.kette; while (q && q.i + r.ab >= alt) q = q.z;
      if (alt > 0) {
        if (q) { this.anker = q.s + 1; this.vor = h.slice(alt); this.seit = Math.max(0, alt - 1 - q.i - r.ab); }
        else { this.vor = h.slice(alt); this.seit += alt; }
      } else this.vor = h;
      this.weg = 0; this.satz = [];
    }
    /* beste Kette aus passenden Wörtern ab dem Anker */
    suche() {
      const ganz = this.vor.concat(this.satz.slice(this.weg)), h = ganz.slice(-90), T = this.teile;
      let bis = this.jetzt; while (bis < T.length - 1 && T[bis + 1].auto && (bis < this.jetzt + 3 || T[bis].ende < this.anker + this.seit * 1.3 + 40)) bis++;
      const P = []; let best = null;
      for (let i = 0; i < h.length; i++) for (let s = this.anker; s < T[bis].ende; s++) {
        const m = gleich(h[i], this.w[s].t); if (!m) continue;
        const wert = m * this.w[s].g, grenze = (von, ds) => ds >= 3 && this.w[s].teil !== von ? 0.6 : 0;
        // Wer länger nicht erkannt wurde, ist vermutlich weiter: dann kostet Abstand weniger
        const d0 = s - this.anker, d1 = Math.max(0, d0 - this.seit * 1.3) + 0.12 * Math.min(d0, this.seit * 1.3);
        let p = { i, s, w: wert, v: wert - luecke(d1) - (d0 >= 3 && this.w[s].teil !== this.jetzt ? 0.6 : 0), z: null };
        for (let k = P.length - 1; k >= 0; k--) {
          const q = P[k]; if (q.i >= i) continue; if (q.s >= s) continue;
          const ds = s - q.s - 1, dh = i - q.i - 1, v = q.v + wert - luecke(ds) - 0.08 * Math.min(dh, 15) - grenze(this.w[q.s].teil, ds);
          if (v > p.v) { p.v = v; p.z = q; }
        }
        if (p.v < -5) continue;
        P.push(p); if (!best || p.v > best.v) best = p;
      }
      if (!best || best.v < 0.6) return null;
      // Einzelne Zufallstreffer zählen nicht: letzte Stelle suchen, an der die Treffer dicht liegen
      const dicht = p => { let n = 0; for (let q = p; q && q.i > p.i - 7; q = q.z) n++; return n; };
      const soll = p => Math.min(4, this.w[p.s].teil === this.jetzt ? Math.max(2, T[this.jetzt].ende - T[this.jetzt].start - 1) : 4);
      while (best && dicht(best) < soll(best)) best = best.z;
      if (!best) return null;
      const teil = this.w[best.s].teil, E = T[teil].ende; let imTeil = 0, zahlTeil = 0, hinten = 0;
      for (let q = best; q; q = q.z) if (this.w[q.s].teil === teil) { imTeil += q.w; zahlTeil++; if (q.s >= E - 6) hinten++; }
      return { ende: best.s, kette: best, ab: ganz.length - h.length, frisch: h.length - 1 - best.i, teil, imTeil, zahlTeil, hinten };
    }
    pruefe() {
      const r = this.suche();
      this.offen = this.seit + (r ? r.frisch : this.vor.length + this.satz.length - this.weg);  // zuletzt gehört, aber nicht im Skript gefunden
      if (!r) return;
      const t = this.teile[this.jetzt];
      if (r.teil > this.jetzt) {
        const weit = r.teil - this.jetzt;
        if (!this.halten && r.zahlTeil >= (weit > 1 ? 4 : 2) && r.imTeil >= (weit > 1 ? 2.4 : 1)) return this.weiter(r.teil, weit > 1 ? 'sprung' : 'anfang', r.ende + 1);
        return;
      }
      if (r.teil < this.jetzt) return;
      this.stand = Math.max(this.stand, r.ende + 1);
      const laenge = t.ende - t.start;
      const n = this.teile[this.jetzt + 1], kurz = n && n.ende - n.start <= 5;
      if ((this.art === 'ende' || kurz) && !t.probe && !this.halten && this.stand >= t.ende - (laenge > 6 ? 1 : 0) && r.hinten >= Math.min(2, laenge)) this.weiter(this.jetzt + 1, 'ende');
    }
    /* regelmäßig aufrufen: Sprechpause kurz vor dem Ende zählt als Ende */
    takt(zeit) {
      const t = this.teile[this.jetzt], l = t.ende - t.start, rest = t.ende - this.stand;
      if (this.art !== 'ende' || this.halten || !l || zeit - this.letzte < (t.probe ? 2600 : 1400)) return;
      if (rest <= 5 && this.stand - t.start >= 0.4 * l) this.weiter(this.jetzt + 1, 'pause');
    }
    weiter(i, grund, stand) {
      if (i >= this.teile.length || !this.teile[i].auto) return;
      this.jetzt = i; this.stand = stand || this.teile[i].start; this.melden(i, grund);
      if (stand) { const t = this.teile[i]; if (this.art === 'ende' && this.stand >= t.ende) this.pruefe(); }
    }
  }
  g.Motor = Motor; g.motorWoerter = woerter; g.motorGleich = gleich; g.motorStamm = stamm; g.motorFuell = FUELL;
})(typeof window === 'undefined' ? globalThis : window);
