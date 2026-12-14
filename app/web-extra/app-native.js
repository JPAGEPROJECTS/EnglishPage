// Puente entre las páginas web y Android (solo actúa dentro de la app).
// - Voz: reemplaza speechSynthesis con el TextToSpeech de Android (el WebView no trae voces).
// - Micrófono: reemplaza SpeechRecognition con el reconocedor de voz de Android.
// - Progreso: manda rachas, minutos y repasos a Android para el widget y las notificaciones.
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const N = window.capacitorExports.registerPlugin('IdiomasNative');
  window.IdiomasNative = N;
  document.documentElement.classList.add('en-app');

  // ================= Voz (Text-to-Speech) =================
  class Utterance {
    constructor(text) {
      this.text = text || ''; this.lang = ''; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null;
      this.onstart = this.onend = this.onerror = this.onboundary = this.onpause = this.onresume = null;
      this._l = {};
    }
    addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }
    removeEventListener(t, f) { this._l[t] = (this._l[t] || []).filter(x => x !== f); }
    _fire(t, extra) {
      const ev = Object.assign({ type: t, utterance: this, target: this, charIndex: 0, elapsedTime: 0 }, extra || {});
      try { if (typeof this['on' + t] === 'function') this['on' + t](ev); } catch (e) { console.error(e); }
      (this._l[t] || []).forEach(f => { try { f(ev); } catch (e) { console.error(e); } });
    }
  }
  let voces = [];
  const cola = [];
  let hablando = null, generacion = 0;
  const synth = {
    get speaking() { return !!hablando; },
    get pending() { return cola.length > 0; },
    paused: false,
    onvoiceschanged: null,
    _l: {},
    addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); },
    removeEventListener(t, f) { this._l[t] = (this._l[t] || []).filter(x => x !== f); },
    getVoices() { return voces.slice(); },
    speak(u) { cola.push(u); if (!hablando) siguiente(); },
    cancel() {
      generacion++;
      const q = cola.splice(0);
      const actual = hablando; hablando = null;
      N.stopSpeaking().catch(() => {});
      if (actual) actual._fire('end');
      q.forEach(u => u._fire('end'));
    },
    pause() {}, resume() {}
  };
  function siguiente() {
    const u = cola.shift();
    if (!u) { hablando = null; return; }
    hablando = u;
    const g = generacion;
    u._fire('start');
    const texto = String(u.text || '').trim();
    const fin = (err) => {
      if (g !== generacion || hablando !== u) return; // cancelado
      hablando = null;
      if (err) u._fire('error', { error: 'synthesis-failed' });
      u._fire('end');
      siguiente();
    };
    if (!texto) { setTimeout(() => fin(), 0); return; }
    N.speak({
      text: texto,
      lang: (u.voice && u.voice.lang) || u.lang || document.documentElement.lang || 'es-ES',
      voice: u.voice ? u.voice.name : '',
      rate: Number(u.rate) || 1,
      pitch: Number(u.pitch) || 1
    }).then(() => fin(), () => fin(true));
  }
  function cargarVoces() {
    N.getVoices().then(r => {
      voces = (r.voices || []).map((v, i) => ({ name: v.name, lang: v.lang, voiceURI: v.name, localService: !!v.local, default: i === 0 }));
      const ev = { type: 'voiceschanged' };
      if (typeof synth.onvoiceschanged === 'function') synth.onvoiceschanged(ev);
      (synth._l.voiceschanged || []).forEach(f => f(ev));
    }).catch(() => {});
  }
  try {
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true, writable: true });
  } catch (e) { window.speechSynthesis = synth; window.SpeechSynthesisUtterance = Utterance; }
  cargarVoces();
  setTimeout(cargarVoces, 1500);
  // Al salir de la página se calla (como en el navegador)
  addEventListener('pagehide', () => synth.cancel());

  // ================= Micrófono (Speech Recognition) =================
  let activo = null;
  class Recognition {
    constructor() {
      this.lang = ''; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1;
      this.onresult = this.onerror = this.onend = this.onstart = this.onspeechstart = this.onspeechend = this.onaudiostart = this.onaudioend = this.onnomatch = null;
      this._l = {}; this._finales = []; this._vivo = false;
    }
    addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }
    removeEventListener(t, f) { this._l[t] = (this._l[t] || []).filter(x => x !== f); }
    _fire(t, extra) {
      const ev = Object.assign({ type: t, target: this }, extra || {});
      try { if (typeof this['on' + t] === 'function') this['on' + t](ev); } catch (e) { console.error(e); }
      (this._l[t] || []).forEach(f => { try { f(ev); } catch (e) { console.error(e); } });
    }
    start() {
      if (this._vivo) throw new DOMException('already started', 'InvalidStateError');
      if (activo && activo !== this) activo.abort();
      activo = this; this._vivo = true; this._finales = [];
      if (window.speechSynthesis) speechSynthesis.cancel();
      N.startListening({
        lang: this.lang || document.documentElement.lang || 'en-US',
        partial: !!this.interimResults,
        max: Math.max(1, this.maxAlternatives | 0)
      }).catch(err => {
        if (activo !== this) return;
        this._fire('error', { error: /permis/i.test(String(err && err.message)) ? 'not-allowed' : 'service-not-allowed', message: String(err && err.message) });
        this._terminar();
      });
    }
    stop() { if (this._vivo) N.stopListening().catch(() => {}); }
    abort() {
      if (!this._vivo) return;
      N.cancelListening().catch(() => {});
      this._fire('error', { error: 'aborted' });
      this._terminar();
    }
    _terminar() {
      if (!this._vivo) return;
      this._vivo = false;
      if (activo === this) activo = null;
      this._fire('end');
    }
    _resultado(alts, esFinal) {
      const res = alts.map(t => ({ transcript: t, confidence: 0.9 }));
      res.isFinal = esFinal;
      res.item = i => res[i];
      const lista = this._finales.slice();
      if (esFinal) { this._finales.push(res); lista.push(res); }
      else lista.push(res);
      lista.item = i => lista[i];
      this._fire('result', { results: lista, resultIndex: lista.length - 1 });
    }
  }
  N.addListener('sttStart', () => { if (activo) { activo._fire('start'); activo._fire('audiostart'); } });
  N.addListener('sttSpeech', () => { if (activo) activo._fire('speechstart'); });
  N.addListener('sttPartial', d => { if (activo && activo.interimResults && d.text) activo._resultado([d.text], false); });
  N.addListener('sttResult', d => { if (activo) { if ((d.alternatives || []).length) activo._resultado(d.alternatives, true); else activo._fire('nomatch'); } });
  N.addListener('sttError', d => { if (activo) activo._fire('error', { error: d.error || 'network', message: d.error }); });
  N.addListener('sttEnd', () => { if (activo) { activo._fire('speechend'); activo._fire('audioend'); activo._terminar(); } });
  try {
    Object.defineProperty(window, 'SpeechRecognition', { value: Recognition, configurable: true, writable: true });
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: Recognition, configurable: true, writable: true });
  } catch (e) { window.SpeechRecognition = window.webkitSpeechRecognition = Recognition; }

  // ================= Progreso → widget y notificaciones =================
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } };
  const fechasRepaso = k => Object.values(leer(k, {})).map(c => c && c.due).filter(Boolean);
  const cuenta = k => Object.values(leer(k, {})).filter(Boolean).length;
  let ultimo = '';
  function sincronizar(forzar) {
    const datos = {
      it: { dias: leer('it-dias', {}), due: fechasRepaso('it-srs'), lecciones: Object.keys(leer('it-scores', {})).length },
      eng: { dias: leer('eng-dias', {}), due: fechasRepaso('eng-srs'), lecciones: Object.keys(leer('eng-scores', {})).length },
      fam: { a1: cuenta('en-a1'), a2: cuenta('en-a2') }
    };
    const json = JSON.stringify(datos);
    if (!forzar && json === ultimo) return;
    ultimo = json;
    N.saveStats({ json }).catch(() => {});
  }
  let t = null;
  const pronto = () => { clearTimeout(t); t = setTimeout(() => sincronizar(false), 800); };
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    setItem.call(this, k, v);
    if (/^(it|eng|en)-/.test(k)) pronto();
  };
  addEventListener('load', () => {
    sincronizar(true);
    // La primera vez, pide permiso para los recordatorios (Android 13+)
    try {
      if (!localStorage.getItem('app-notif-pedido')) {
        localStorage.setItem('app-notif-pedido', '1');
        setTimeout(() => N.requestNotifications().catch(() => {}), 1500);
      }
    } catch (e) {}
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sincronizar(false); });
  setInterval(() => sincronizar(false), 60000);

  // ================= Detalles de la app =================
  // Botón de ajustes (notificaciones y widget) en la pantalla de inicio
  addEventListener('DOMContentLoaded', () => {
    const p = location.pathname.replace(/\/+$/, '/');
    if (p === '/' || p === '/index.html') {
      const a = document.createElement('a');
      a.href = 'app-ajustes.html'; a.textContent = '⚙️'; a.title = 'Ajustes de la app';
      a.setAttribute('aria-label', 'Ajustes de la app');
      a.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px;z-index:50;width:44px;height:44px;' +
        'border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:22px;text-decoration:none;' +
        'background:rgba(127,127,127,.15);backdrop-filter:blur(6px)';
      document.body.appendChild(a);
    }
    // Enlaces externos: se abren en el navegador del teléfono
    document.addEventListener('click', e => {
      const l = e.target.closest && e.target.closest('a[href^="http"]');
      if (l && new URL(l.href).host !== location.host) { e.preventDefault(); N.openExternal({ url: l.href }).catch(() => {}); }
    }, true);
  });
})();
