/* Aufnahmen: zu jeder Folie, wann sie dran war und was gesagt wurde, auf Wunsch mit Ton. Alles bleibt in diesem Browser.
   Gespeichert wird laufend, damit bei einem Absturz höchstens ein paar Sekunden fehlen. */
(function (g) {
  let db = null; const auf = new Promise(ja => { try { const r = indexedDB.open('freihand-aufnahmen', 1); r.onupgradeneeded = () => { r.result.createObjectStore('liste', { keyPath: 'id' }); r.result.createObjectStore('ton', { autoIncrement: true }).createIndex('a', 'a'); }; r.onsuccess = () => { db = r.result; ja(); }; r.onerror = () => ja(); setTimeout(ja, 1500); } catch { ja(); } });
  const tu = async (wo, art, f) => { await auf; if (!db) return null; return new Promise(ja => { try { const t = db.transaction(wo, art), r = f(t.objectStore(wo)); t.oncomplete = () => ja(r?.result ?? true); t.onerror = t.onabort = () => ja(null); } catch { ja(null); } }); };
  const ARTEN = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];
  let m = null;   // die laufende Aufnahme
  const zeit = () => m.vorher + (m.seit ? Date.now() - m.seit : 0);
  const satz = () => { const w = m.satz.slice(m.weg); if (w.length) m.a.abschnitte.at(-1).text += (m.a.abschnitte.at(-1).text ? ' ' : '') + w.join(' '); };
  const merke = () => { m.a.dauer = zeit(); return tu('liste', 'readwrite', s => s.put(structuredClone(m.a))); };
  async function mikro(ich) {
    if (!navigator.mediaDevices?.getUserMedia || !g.MediaRecorder) throw { code: 'kein_mikro' };
    let strom; try { strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, autoGainControl: true, noiseSuppression: true } }); } catch (e) { throw { code: e?.name === 'NotFoundError' || e?.name === 'NotReadableError' ? 'kein_mikro' : 'not_granted' }; }
    if (m !== ich) { strom.getTracks().forEach(t => t.stop()); return; }
    const typ = ARTEN.find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(strom, { ...(typ ? { mimeType: typ } : {}), audioBitsPerSecond: 64000 }), a = ich.a.id;
    r.ondataavailable = e => { if (e.data.size) ich.schreibt = ich.schreibt.then(() => tu('ton', 'readwrite', s => s.add({ a, b: e.data }))); };
    ich.strom = strom; ich.r = r; r.start(4000); if (!ich.seit) r.pause(); ich.a.ton = (r.mimeType || typ || 'audio/mp4').split(';')[0]; ich.a.tonAb = zeit();
  }
  g.Mitschnitt = {
    get an() { return !!m; },
    /* Beginnt eine Aufnahme oder setzt sie nach einer Pause fort */
    async weiter({ deck, titel, art, folie, ton, plan }) {
      if (!m) { m = { a: { id: 'a' + Date.now().toString(36), deck, titel, art, plan, t: Date.now(), dauer: 0, ton: '', abschnitte: [{ ...folie, ab: 0, text: '' }] }, vorher: 0, seit: 0, satz: [], weg: 0, schreibt: Promise.resolve() }; m.uhr = setInterval(() => m?.seit && merke(), 5000); }
      const ich = m; if (!ich.seit) ich.seit = Date.now(); if (ich.r) { if (ich.r.state === 'paused') { ich.strom.getTracks().forEach(t => { t.enabled = true; }); ich.r.resume(); } } else if (ton && !ich.versucht) { ich.versucht = true; await mikro(ich); }
    },
    pause() { if (!m?.seit) return; m.vorher = zeit(); m.seit = 0; if (m.r?.state === 'recording') { m.r.pause(); m.strom.getTracks().forEach(t => { t.enabled = false; }); } merke(); },
    folie(f) { if (!m || m.a.abschnitte.at(-1).nr === f.nr) return; satz(); m.weg = m.satz.length; const jetzt = zeit(), l = m.a.abschnitte.at(-1); if (jetzt - l.ab < 700 && !l.text) Object.assign(l, f); else m.a.abschnitte.push({ ...f, ab: jetzt, text: '' }); },
    hoere(text, fest) { if (!m) return; m.satz = text.trim().split(/\s+/).filter(Boolean); m.weg = Math.min(m.weg, m.satz.length); if (fest) { satz(); m.satz = []; m.weg = 0; } },
    /* Gibt die fertige Aufnahme zurück, oder null, wenn nichts Brauchbares dabei war */
    async ende() {
      if (!m) return null; const ich = m; satz(); ich.a.dauer = zeit(); clearInterval(ich.uhr); m = null;
      if (ich.r && ich.r.state !== 'inactive') { await new Promise(ja => { ich.r.onstop = ja; setTimeout(ja, 3000); try { ich.r.stop(); } catch { ja(); } }); } ich.strom?.getTracks().forEach(t => t.stop()); await ich.schreibt;
      const worte = ich.a.abschnitte.reduce((s, x) => s + x.text.split(/\s+/).filter(Boolean).length, 0);
      if (ich.a.dauer < 4000 || (worte < 3 && !ich.a.ton)) { await this.loesche(ich.a.id); return null; }
      await tu('liste', 'readwrite', s => s.put(ich.a)); return ich.a;
    },
    alle: async () => (await tu('liste', 'readonly', s => s.getAll()) || []).sort((a, b) => b.t - a.t),
    sichere: a => tu('liste', 'readwrite', s => s.put(a)),
    ton: async a => { const t = await tu('ton', 'readonly', s => s.index('a').getAll(a.id)); return Array.isArray(t) && t.length ? new Blob(t.map(x => x.b), { type: a.ton }) : null; },
    async loesche(id) { await tu('liste', 'readwrite', s => s.delete(id)); await tu('ton', 'readwrite', s => { s.index('a').openKeyCursor(IDBKeyRange.only(id)).onsuccess = e => { const c = e.target.result; if (c) { s.delete(c.primaryKey); c.continue(); } }; }); }
  };
})(window);
