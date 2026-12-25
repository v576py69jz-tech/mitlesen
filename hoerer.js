/* Spracherkennung des Browsers (Chrome, Edge, Safari) mit denselben Aufrufen wie die von Claude.
   Die Browser liefern sehr verschieden: Chrome in kurzen festen Stücken, Safari auf iPhone und iPad oft als ein
   einziges, immer längeres Zwischenergebnis. Darum wird hier selbst gezählt, welche Wörter schon weitergegeben sind. */
(function (g) {
  const SR = g.SpeechRecognition || g.webkitSpeechRecognition;
  const teile = t => t.trim().split(/\s+/).filter(Boolean), einfach = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  g.browserDiktat = () => {
    if (!SR) return null; const h = { p: [], f: [], s: [], neustarts: 0 }, ruf = (w, x) => h[w].forEach(fn => fn(x)); let r = null, will = false, sprache = 'de-DE', pause = 250, laeuft = false, angefragt = null, weg = 0, offen = [];
    const fest = w => { if (w.length) ruf('f', { text: w.join(' ') }); };
    function lies(e) {
      let alles = [], sicher = 0, vorher = '';
      for (let i = 0; i < e.results.length; i++) {
        const t = e.results[i][0].transcript, k = einfach(t); if (!k) continue;
        if (vorher && k.startsWith(vorher)) alles = teile(t); else alles = alles.concat(teile(t));   // manche Browser wiederholen den Anfang in jedem Ergebnis
        vorher = einfach(alles.join(' ')); if (e.results[i].isFinal) sicher = alles.length;
      }
      if (alles.length < weg - 3) { fest(offen); weg = 0; }   // Safari fängt nach einer Pause wieder bei null an
      if (sicher > weg) { fest(alles.slice(weg, sicher)); weg = sicher; }
      offen = alles.slice(weg); if (offen.length > 28) { fest(offen.slice(0, -6)); weg += offen.length - 6; offen = offen.slice(-6); }
      ruf('p', { text: offen.join(' ') });
    }
    function schluss(code) { will = false; laeuft = false; angefragt?.nein({ code }); angefragt = null; ruf('s', { state: 'idle', reason: code }); }
    /* Safari ab Version 27 hört nach einem Neustart oft eine Weile nichts. Laut Fehlerbericht (WebKit 321436) hilft eine kurze, fast stumme Sprachausgabe davor. */
    const v = +(navigator.userAgent.match(/Version\/(\d+)/) || [])[1], traege = v >= 27 && navigator.maxTouchPoints > 1;
    function wieder() {
      h.neustarts++; if (!traege || !g.speechSynthesis) return auf(); let los = false; const weiter = () => { if (los) return; los = true; if (will) try { auf(); } catch { schluss('upstream_error'); } };
      try { const u = new SpeechSynthesisUtterance('m'); u.volume = 0.01; u.rate = 2; u.lang = sprache; u.onend = u.onerror = weiter; g.speechSynthesis.cancel(); g.speechSynthesis.speak(u); } catch {} setTimeout(weiter, 1200);
    }
    function auf() {
      const ich = r = new SR(); weg = 0; offen = []; r.lang = sprache; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; const start = Date.now();
      r.onstart = () => { if (!laeuft) { laeuft = true; ruf('s', { state: 'listening' }); } angefragt?.ja(); angefragt = null; };
      r.onresult = e => { if (ich === r) { pause = 250; lies(e); } };
      r.onerror = e => { const code = { 'not-allowed': 'not_granted', 'service-not-allowed': 'dienst_aus', 'audio-capture': 'kein_mikro', 'language-not-supported': 'sprache', network: 'netz' }[e.error]; if (code && (code !== 'netz' || pause > 2000)) schluss(code); };
      /* Der Browser beendet die Erkennung von selbst nach einer Weile: sofort neu starten, offene Wörter sichern */
      r.onend = () => { if (ich !== r) return; fest(offen); offen = []; if (!will) { if (laeuft) { laeuft = false; ruf('s', { state: 'idle', reason: 'stopped' }); } return; } if (Date.now() - start > 4000) pause = 250; setTimeout(() => { if (will) try { wieder(); } catch { schluss('upstream_error'); } }, pause); pause = Math.min(4000, pause * 1.6); };
      r.start();
    }
    return { browser: true, get neustarts() { return h.neustarts; }, start: o => new Promise((ja, nein) => { if (will) return ja(); will = true; pause = 250; h.neustarts = 0; sprache = { de: 'de-DE', en: 'en-US' }[o?.language || 'de'] || o.language; angefragt = { ja, nein }; ruf('s', { state: 'starting' }); try { auf(); } catch { schluss('upstream_error'); } }), stop: async () => { will = false; try { r?.stop(); } catch {} if (!laeuft) ruf('s', { state: 'idle', reason: 'stopped' }); }, active: () => will, onPartial: f => h.p.push(f), onFinal: f => h.f.push(f), onState: f => h.s.push(f) };
  };
})(window);
