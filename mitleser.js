/* Verbindet beide Verfahren: Der Motor folgt dem Wortlaut (Skript, Notizen oder Generalprobe),
   die Themenerkennung springt ein, wenn es keinen Wortlaut gibt oder frei gesprochen wird. */
(function (g) {
  class Mitleser {
    /* folien: [{titel, text, teile:[...], worte:[...], probe, auto}]; probe = Mitschrift der Generalprobe */
    constructor(folien, melden) {
      this.melden = melden || (() => {}); this.teile = []; this.folien = folien;
      folien.forEach((f, n) => f.teile.forEach((text, klick) => {
        const probe = !text.trim() && klick === 0 && f.probe; this.teile.push({ text: probe ? f.probe.text : text, klick, folie: n, auto: f.auto !== false, probe: !!probe });
      }));
      /* Wörter der Teile, die ein Klick einblendet */
      this.klickWorte = folien.map(f => { const alle = g.themaBegriffe([{ text: f.text, titel: '' }, ...(f.bau || []).map(b => ({ text: b.text, titel: '' }))]); return alle.slice(1).map((b, i) => { b.zeilen = f.bau[i].text.split('\n').map(z => { const w = g.motorWoerter(z).map(x => x.t); return b.filter(x => w.some(y => g.motorGleich(x.t, y))); }).filter(z => z.length); return b; }); }); this.kVor = []; this.kWeg = 0; this.kSatz = [];
      this.motor = new g.Motor(this.teile, (i, grund) => this.neu(i, grund, 'motor'));
      this.thema = new g.Thema(folien.map(f => ({ titel: f.titel, text: f.text, worte: f.worte, notiz: f.teile.join(' ') + ' ' + (f.probe ? f.probe.text : ''), dauer: f.probe ? f.probe.woerter : g.motorWoerter(f.teile.join(' ')).length })), (f, grund) => this.vorschlag(f, grund));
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
    kLeer() { this.kVor = []; this.kWeg = this.kSatz.length; }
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
    geheZu(i) { this.motor.geheZu(i); this.kLeer(); this.thema.geheZu(this.teile[i].folie); }
    hoere(text, zeit) { this.motor.hoere(text, zeit); this.klick(text, false); this.thema.hoere(text, false); }
    fertig(text, zeit) { this.motor.fertig(text, zeit); this.klick(text, true); this.thema.hoere(text, true); }
    takt(zeit) { this.motor.takt(zeit); }
    pruefe() { this.motor.pruefe(); }
    vergiss() { const m = this.motor; m.satz = []; m.vor = []; m.weg = 0; m.seit = 0; this.kVor = []; this.kSatz = []; this.kWeg = 0; this.thema.leeren(); }
  }
  g.Mitleser = Mitleser;
})(typeof window === 'undefined' ? globalThis : window);
