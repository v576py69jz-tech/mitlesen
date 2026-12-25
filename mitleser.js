/* Verbindet beide Verfahren: Der Motor folgt dem Wortlaut (Skript, Notizen oder Generalprobe),
   die Themenerkennung springt ein, wenn es keinen Wortlaut gibt oder frei gesprochen wird. */
(function (g) {
  class Mitleser {
    /* folien: [{titel, text, teile:[...], worte:[...], probe, auto}]; probe = Mitschrift der Generalprobe */
    constructor(folien, melden) {
      this.melden = melden || (() => {}); this.teile = []; this.folien = folien;
      folien.forEach((f, n) => f.teile.forEach((text, klick) => {
        const probe = !text.trim() && klick === 0 && f.probe; this.teile.push({ text: probe ? f.probe.text : text, stich: !probe && g.istStich(text), klick, folie: n, auto: f.auto !== false, probe: !!probe });
      }));
      /* Wörter der Teile, die ein Klick einblendet */
      this.klickWorte = folien.map(f => { const alle = g.themaBegriffe([{ text: f.text, titel: '' }, ...(f.bau || []).map(b => ({ text: b.text, titel: '' }))]); return alle.slice(1).map((b, i) => { b.zeilen = f.bau[i].text.split('\n').map(z => { const w = g.motorWoerter(z).map(x => x.t); return b.filter(x => w.some(y => g.motorGleich(x.t, y))); }).filter(z => z.length); return b; }); }); this.kVor = []; this.kWeg = 0; this.kSatz = [];
      /* Stichpunkte: jeder Punkt einzeln, damit sichtbar wird, was schon gesagt ist */
      this.punkte = this.teile.map(t => t.stich ? g.stichZeilen(t.text).map(text => ({ text, da: false, w: g.motorWoerter(text).map(x => x.t).filter(x => !g.themaLeer(x)) })) : null);
      const stich = folien.map((f, n) => this.teile.filter(t => t.folie === n && t.stich).map(t => t.text).join('\n')), wort = folien.map((f, n) => this.teile.filter(t => t.folie === n && !t.stich && !t.probe).map(t => t.text).join(' '));
      this.motor = new g.Motor(this.teile.map(t => t.stich ? { ...t, text: '' } : t), (i, grund) => this.neu(i, grund, 'motor'));
      this.thema = new g.Thema(folien.map((f, n) => ({ titel: f.titel, text: f.text, worte: f.worte, stich: stich[n], notiz: wort[n] + ' ' + (f.probe ? f.probe.text : ''), dauer: stich[n] ? 0 : f.probe ? f.probe.woerter : g.motorWoerter(wort[n]).length })), (f, grund) => this.vorschlag(f, grund)); this.zaehle();
    }
    get jetzt() { return this.motor.jetzt; }
    get stand() { return this.motor.stand; } set stand(x) { this.motor.stand = x; }
    get art() { return this.motor.art; } set art(x) { this.motor.art = x; }
    get halten() { return this.motor.halten; } set halten(x) { this.motor.halten = x; }
    neu(i, grund) { this.kLeer(); if (this.teile[i].folie !== this.thema.jetzt) this.thema.geheZu(this.teile[i].folie); this.melden(i, grund); }
    vorschlag(f, grund) {
      if (this.halten) return false; const t = this.teile[this.jetzt]; let ziel;
      if (grund === 'befehl') ziel = this.jetzt + (f > t.folie ? 1 : -1);
      else {
        const worte = this.motor.teile[this.jetzt].ende - this.motor.teile[this.jetzt].start;
        if (!t.auto || (worte >= 8 && this.motor.offen < (t.probe ? 5 : 30))) return false;   // Wortlaut führt noch
        ziel = this.teile.findIndex(x => x.folie === f);
      }
      if (!this.teile[ziel] || (grund !== 'befehl' && !this.teile[ziel].auto)) return false;
      this.motor.springe(ziel); this.kLeer(); this.melden(ziel, grund);
      if (this.teile[ziel].folie !== f) { this.thema.leeren(); return false; }
    }
    /* Abhaken: ein Punkt gilt als gesagt, wenn genug seiner Wörter dicht beieinander gefallen sind */
    zaehle() { this.thema.punkte = this.folien.map((f, n) => { let a = 0, d = 0; this.teile.forEach((t, i) => { if (t.folie === n) for (const p of this.punkte[i] || []) { a++; d += p.da; } }); return a ? d / a : null; }); }
    hakeAb(text, fest) {
      const h = g.motorWoerter(text).map(x => x.t).slice(this.kWeg), f = this.teile[this.jetzt].folie, alle = (this.pVor || []).concat(h).slice(-24); let neu = false;
      this.teile.forEach((t, i) => { if (t.folie === f) for (const p of this.punkte[i] || []) if (!p.da && p.w.length) { const n = p.w.filter(x => alle.some(y => g.themaPasst(x, y))).length; if (n >= Math.max(1, Math.ceil(p.w.length * 0.5)) || n >= 3) p.da = neu = true; } });
      if (fest) this.pVor = alle.slice(-16); if (neu) this.zaehle(); return neu;
    }
    kLeer() { this.pVor = []; this.kVor = []; this.kWeg = this.kSatz.length; }
    /* Kein Skript zu diesem Klick: einblenden, sobald von diesem Teil die Rede ist */
    klick(text, fest) {
      this.kSatz = g.motorWoerter(text).map(x => x.t); const t = this.teile[this.jetzt], K = this.klickWorte[t.folie], ende = this.motor.teile[this.jetzt];
      if (!this.halten && t.auto && t.klick < K.length && (ende.ende - ende.start < 8 || this.motor.offen >= 25)) {
        const h = [...new Set(this.kVor.concat(this.kSatz.slice(this.kWeg)).slice(-14))], wert = b => { if (b.zeilen?.length > 1) { const e = b.zeilen.map(z => wert(z)); return [Math.max(...e.map(x => x[0])), Math.max(...e.map(x => x[1]))]; } if (!b.length) return [0, 0]; let s = 0, n = 0, a = 0; for (const x of b) { a += x.g; let m = 0; for (const w of h) m = Math.max(m, g.themaPasst(x.t, w)); if (m) { s += m * x.g; n++; } } return [s / a, n]; };
        const [q, n] = wert(K[t.klick]), b = K[t.klick + 1] ? wert(K[t.klick + 1]) : [0, 0]; let ziel = 0; if (n >= 2 || q >= 0.45) ziel = 1; else if (b[1] >= 2 && b[0] >= 0.4) ziel = 2;
        if (ziel) { const i = this.jetzt + ziel; this.motor.springe(i); this.kLeer(); this.melden(i, 'inhalt'); }
      }
      if (fest) { this.kVor = this.kVor.concat(this.kSatz.slice(this.kWeg)).slice(-14); this.kSatz = []; this.kWeg = 0; }
    }
    geheZu(i) { const f = this.teile[i].folie; this.teile.forEach((t, k) => { if (t.folie >= f) for (const p of this.punkte[k] || []) p.da = false; }); this.zaehle(); this.motor.geheZu(i); this.kLeer(); this.thema.geheZu(this.teile[i].folie); }
    hoere(text, zeit) { this.motor.hoere(text, zeit); this.hakeAb(text, false); this.klick(text, false); this.thema.hoere(text, false); }
    fertig(text, zeit) { this.motor.fertig(text, zeit); this.hakeAb(text, true); this.klick(text, true); this.thema.hoere(text, true); }
    takt(zeit) { this.motor.takt(zeit); }
    pruefe() { this.motor.pruefe(); }
    vergiss() { const m = this.motor; m.satz = []; m.vor = []; m.weg = 0; m.seit = 0; this.kVor = []; this.kSatz = []; this.kWeg = 0; this.thema.leeren(); }
  }
  g.Mitleser = Mitleser;
})(typeof window === 'undefined' ? globalThis : window);
