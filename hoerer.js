/* Spracherkennung des Browsers (Chrome, Edge, Safari) mit denselben Aufrufen wie die von Claude */
(function (g) {
  const SR = g.SpeechRecognition || g.webkitSpeechRecognition;
  g.browserDiktat = () => {
    if (!SR) return null; const h = { p: [], f: [], s: [] }, ruf = (w, x) => h[w].forEach(fn => fn(x)); let r = null, will = false, sprache = 'de-DE', pause = 250, zuletzt = '', laeuft = false, angefragt = null;
    function auf() {
      r = new SR(); r.lang = sprache; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
      r.onstart = () => { pause = 250; if (!laeuft) { laeuft = true; ruf('s', { state: 'listening' }); } angefragt?.ja(); angefragt = null; };
      r.onresult = e => { let offen = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) { zuletzt = ''; ruf('f', { text: t }); } else offen += t + ' '; } if (offen.trim() || zuletzt) { zuletzt = offen.trim(); ruf('p', { text: zuletzt }); } };
      r.onerror = e => { if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) { will = false; const code = e.error === 'audio-capture' ? 'upstream_error' : 'not_granted'; angefragt?.nein({ code }); angefragt = null; laeuft = false; ruf('s', { state: 'idle', reason: code }); } };
      /* Der Browser beendet die Erkennung von selbst nach einer Weile: sofort neu starten, offene Wörter sichern */
      r.onend = () => { if (zuletzt) { const t = zuletzt; zuletzt = ''; ruf('f', { text: t }); } if (!will) { if (laeuft) { laeuft = false; ruf('s', { state: 'idle', reason: 'stopped' }); } return; } setTimeout(() => { if (will) try { auf(); } catch {} }, pause); pause = Math.min(4000, pause * 1.6); };
      r.start();
    }
    return { browser: true, start: o => new Promise((ja, nein) => { if (will) return ja(); will = true; sprache = o?.language === 'en' ? 'en-US' : o?.language || 'de-DE'; if (sprache === 'de') sprache = 'de-DE'; angefragt = { ja, nein }; ruf('s', { state: 'starting' }); try { auf(); } catch { will = false; ruf('s', { state: 'idle', reason: 'upstream_error' }); nein({ code: 'upstream_error' }); } }), stop: async () => { will = false; try { r?.stop(); } catch {} if (!laeuft) ruf('s', { state: 'idle', reason: 'stopped' }); }, active: () => will, onPartial: f => h.p.push(f), onFinal: f => h.f.push(f), onState: f => h.s.push(f) };
  };
})(window);
