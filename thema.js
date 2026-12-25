/* Themenerkennung: blättert ohne Skript. Jede Folie hat gewichtete Begriffe (Folientext, Notizen, Stichworte).
   Daraus wird laufend geschätzt, über welche Folie gerade gesprochen wird. */
(function (g) {
  const MEHR = new Set(('welche welcher welches jeder jede jedes alle alles viel viele wenig etwas nichts dort dabei darum deshalb deswegen gerade ganz gar gibt geben geht gehen gehoert machen macht mache gemacht kommen kommt sagen sagt sage gesagt moechte moechten wollen will wuerde koennen konnte koennte muss muessen soll sollen sollte darf bin bist seid waren worden wurde wurden habe hatte hatten andere anderen anderer anderes eigene eigenen neue neuen neuer gut gute guten besser ersten erste zweite dritte letzte mein meine meinen dein deine deinen deiner euer eure euch dich mich mir dir ihm ihn ihnen ihre ihren sondern waehrend zwischen ohne gegen durch seit darauf davon daran dazu daher heute mal beispiel beispielsweise zum folie seite quelle prozent the and of to in is are was were be been a an it its this that these those for with on at by from as or but not you we they he she i my our your their have has had do does did will would can could should there here what which who when where jeden jedem genauso wirklich natuerlich einfach irgendwie ziemlich fast besonders how why so just very also about into than then them us me').split(' '));
  const leer = t => g.motorFuell.has(t) || MEHR.has(t) || (t.length < 3 && !/^\d{2,}$/.test(t)) || /^\d$/.test(t);
  const UEBER = [/\bnaechste(n|r)? (folie|punkt|thema)\b/, /\b(kommen|kommt) (wir|ich) (nun |jetzt |dann |damit |also )*(zu|zum|zur|auf)\b/, /\b(damit|und|jetzt|nun) (kommen|kommt|komme) (wir|ich)\b/, /\bals (naechstes|letztes|zweites|drittes|viertes|fuenftes)\b/, /\b(schauen|sehen|gucken|blicken) wir uns\b/, /\bweiter geht es\b/, /\b(erstens|zweitens|drittens|viertens|fuenftens|abschliessend|zusammenfassend|zusammengefasst)\b/, /\bzum (schluss|abschluss|naechsten)\b/, /\bfassen wir\b/, /\bdoch (was|warum|wie|woran|wer)\b/];
  const VOR = /\b(naechste folie( bitte)?|weiter zur naechsten( folie)?|bitte weiter(blaettern)?)$/, RUECK = /\b(vorherige folie|eine folie zurueck|folie zurueck|zurueck zur letzten folie)$/;

  const K = { selten: 600, sicher: 0.96, normal: 90, weit: 3, ueber: 6, offen: 0.3, durch: 3, stich: 1.3, neben: 0.4, sicherStich: 0.985, punkteOffen: 0.25, punkteDurch: 5 };
  /* folien: [{titel, text, notiz, worte:[...]}] → je Folie [{t, g}] */
  function begriffe(folien) {
    const roh = folien.map(f => {
      const m = new Map(), dazu = (text, wert) => {
        for (const w of g.motorWoerter(text || '')) {
          if (leer(w.t)) continue; let k = w.t;
          for (const x of m.keys()) if (g.motorGleich(x, k)) { k = x; break; }
          m.set(k, Math.max(m.get(k) || 0, wert));
        }
      };
      dazu(f.titel, 1.25); dazu((f.worte || []).join(' '), 1.15); dazu(f.stich, K.stich); dazu(f.text, f.stich ? K.neben : 1); dazu(f.notiz, 0.8);
      return m;
    });
    // Begriffe, die auf vielen Folien stehen, verraten wenig
    return roh.map(m => [...m].map(([t, wert]) => {
      let n = 0; for (const a of roh) for (const k of a.keys()) if (g.motorGleich(k, t)) { n++; break; }
      return { t, g: wert * Math.max(0.12, 1 - Math.log(n) / Math.log(Math.max(4, folien.length * 0.45))) };
    }).filter(x => x.g > 0.1));
  }
  function passt(a, b) {
    const m = g.motorGleich(a, b); if (m) return m;
    const [k, l] = a.length < b.length ? [a, b] : [b, a], s = g.motorStamm(k);   // Teile zusammengesetzter Wörter
    return s.length >= 5 && !/^\d/.test(s) && (l.startsWith(s) || l.endsWith(k)) ? 0.7 : 0;
  }

  /* Wahrscheinlichkeitsmodell: Bei jedem Wort wird neu geschätzt, auf welcher Folie du gerade bist.
     Eingang: wie gut das Wort zu jeder Folie passt, und wie lange diese Folie üblicherweise dauert. */
  class Thema {
    constructor(folien, melden) {
      this.b = begriffe(folien); this.melden = melden || (() => {}); this.merk = new Map(); this.jetzt = 0; this.leeren();
      this.summe = this.b.map(b => b.reduce((s, x) => s + x.g, 0));
      this.anteil = this.summe.map(s => Math.min(0.5, s / 55));      // wie viel der Rede die Begriffe abdecken
      this.dauer = folien.map(f => f.dauer || 0);
    }
    leeren() { this.fest = { p: [1], n: 0, zuletzt: [], alt: [], schub: 0, da: [] }; this.weg = 0; this.wort = []; }
    geheZu(i) { const alle = this.wort.length; this.jetzt = i; this.leeren(); this.weg = alle; this.wort = Array(alle).fill(''); }
    /* Die Wörter, an denen Folie i am sichersten zu erkennen ist, im Vergleich zur Folie davor */
    ausloeser(i, n = 5) { if (!this.b[i]?.length) return []; return this.b[i].map(x => ({ t: x.t, w: this.passung(i, x.t) / (i ? this.passung(i - 1, x.t) : 1) })).filter(x => x.w > 1.5).sort((a, b) => b.w - a.w).slice(0, n).map(x => x.t); }
    /* Um wie viel wahrscheinlicher ist dieses Wort auf Folie i als irgendwo sonst? */
    passung(i, w) {
      const k = i + '|' + w; let r = this.merk.get(k); if (r !== undefined) return r;
      let m = 0; for (const x of this.b[i]) m = Math.max(m, passt(x.t, w) * x.g);
      const a = this.anteil[i]; r = (1 - a) + (m ? a * m / Math.max(4, this.summe[i]) * K.selten : 0);
      if (this.merk.size > 40000) this.merk.clear(); this.merk.set(k, r); return r;
    }
    wechsel(i, n) {
      const d = this.dauer[i]; if (!d) return 1 / K.normal;
      const x = n / d; return x < 0.35 ? 0.0004 : x < 0.7 ? 0.004 : x < 1 ? 0.02 : 0.05;
    }
    schritt(z, w) {
      const j = this.jetzt; z.n++; z.zuletzt.push(w); if (z.zuletzt.length > 9) z.zuletzt.shift();
      const satz = z.zuletzt.join(' ');
      if (VOR.test(satz)) return { zu: j + 1, grund: 'befehl' }; if (RUECK.test(satz)) return { zu: j - 1, grund: 'befehl' };
      const neu = UEBER.some(r => r.test(satz)); const uebergang = neu && !z.schub; z.schub = neu ? 6 : Math.max(0, z.schub - 1);
      // Wie viel der aktuellen Folie ist schon besprochen? Je mehr, desto eher kommt die nächste
      if (!leer(w)) this.b[j].forEach((x, q) => { if (!z.da.includes(q) && passt(x.t, w)) z.da.push(q); });
      const erledigt = this.summe[j] ? z.da.reduce((s, q) => s + this.b[j][q].g, 0) / this.summe[j] : 1, fertig = this.punkte?.[j] != null ? (this.punkte[j] < 0.4 ? K.punkteOffen : this.punkte[j] > 0.8 ? K.punkteDurch : 1) : this.dauer[j] ? 1 : erledigt < 0.15 ? K.offen : erledigt > 0.5 ? K.durch : 1;
      const bis = Math.min(this.b.length - 1, j + K.weit), p = z.p; while (p.length < bis - j + 1) p.push(0);
      for (let k = bis - j; k > 0; k--) { const h = Math.min(0.5, this.wechsel(j + k - 1, k === 1 ? z.n : 40) * (uebergang ? K.ueber : 1) * (k === 1 ? fertig : 1)); p[k] += p[k - 1] * h; p[k - 1] *= 1 - h; }
      if (!leer(w)) {
        const doppelt = z.alt.some(x => x === w || g.motorGleich(x, w)); z.alt.push(w); if (z.alt.length > 12) z.alt.shift();
        for (let k = 0; k < p.length; k++) { const f = this.passung(j + k, w); p[k] *= doppelt ? Math.pow(f, 0.35) : f; }
      }
      let s = 0; for (const x of p) s += x; for (let k = 0; k < p.length; k++) p[k] = Math.max(p[k] / s, 1e-9);
      if (z.n < 4) return null;
      let best = 0; for (let k = 1; k < p.length; k++) if (p[k] > p[best]) best = k;
      if (best && 1 - p[0] > (this.punkte?.[j] != null ? K.sicherStich : K.sicher) && (best === 1 || p[best] > 0.93)) return { zu: j + best, grund: 'thema' };
      return null;
    }
    /* text: alles seit dem letzten festen Stück; fest: Stück ist endgültig */
    hoere(text, fest) {
      const w = g.motorWoerter(text).map(x => x.t); this.wort = w; const f = this.fest;
      const z = { p: [...f.p], n: f.n, zuletzt: [...f.zuletzt], alt: [...f.alt], schub: f.schub, da: [...f.da] };
      for (let k = this.weg; k < w.length; k++) {
        const r = this.schritt(z, w[k]);
        if (r && this.b[r.zu] && this.melden(r.zu, r.grund) !== false) { this.jetzt = r.zu; this.leeren(); this.wort = w; this.weg = k + 1; if (fest) this.hoere(text, true); return; }
      }
      this.pegel = 1 - z.p[0];
      if (fest) { this.fest = z; this.weg = 0; this.wort = []; }
    }
  }
  Thema.K = K;
  g.Thema = Thema; g.themaBegriffe = begriffe; g.themaPasst = passt; g.themaLeer = leer;
})(typeof window === 'undefined' ? globalThis : window);
