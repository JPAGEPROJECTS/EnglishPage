// Daily training engine shared by the English and Italian courses.
// Needs PAROLE, LEZIONI, ESCENAS and Progreso loaded first, plus window.JUEGO_CFG.
(function () {
  const CFG = window.JUEGO_CFG; // { key, lang, nombre, lessonUrl(i) }
  const K = CFG.key + '-juego';
  const root = document.getElementById('juego');
  const $ = s => root.querySelector(s);
  const $$ = s => [...root.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ico = (n, c) => `<svg class="ico ${c || ''}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
  const rnd = n => Math.floor(Math.random() * n);
  const mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fecha = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const haceDias = n => { const d = new Date(); d.setDate(d.getDate() - n); return fecha(d); };
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;

  // ================= State =================
  const base = () => ({ xp: 0, meta: 30, largo: 10, sonido: true, hablar: true, dias: {}, coronas: {}, errores: {}, logros: {}, record: { reto: 0, combo: 0 }, escenas: {} });
  let S;
  try { S = Object.assign(base(), JSON.parse(localStorage.getItem(K) || '{}')); } catch (e) { S = base(); }
  const guardar = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };
  const dia = (k = fecha()) => S.dias[k] || (S.dias[k] = { xp: 0, sesiones: 0, perfectas: 0, aciertos: 0, escucha: 0, habladas: 0, combo: 0, conv: 0, reto: 0, errores: 0, hechas: [], cofre: 0 });

  // ================= Content =================
  const limpiarTitulo = s => String(s).replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').trim();
  const primera = s => String(s).split(/\s+\/\s+|\s+—\s+|\s*\(/)[0].trim();
  const item = (t, es, pr, ex, exEs, say) => ({ t, es, pr: pr || '', ex: ex || '', exEs: exEs || '', say: say || primera(t) });
  const PALABRAS = [];
  Object.keys(PAROLE).forEach(nivel => PAROLE[nivel].forEach(c => c.words.forEach(w => PALABRAS.push(Object.assign(item(w[0], w[2], w[1], w[3], w[4]), { nivel, cat: c.cat })))));

  const UNIDADES = LEZIONI.map((l, i) => ({
    i, id: l.id, nivel: l.level || '', titulo: limpiarTitulo(l.title),
    vocab: (l.vocab || []).filter(v => v[0] && v[1]).map(v => item(v[0], v[1], v[2], '', '', v[3])),
    frases: (l.phrases || []).filter(p => p[0] && p[1]).map(p => item(p[0], p[1], p[3] || '', '', '', p[4])),
    quiz: l.quiz || []
  }));
  const coronas = u => S.coronas[u.id] || 0;
  const actual = () => UNIDADES.find(u => coronas(u) < 1) || UNIDADES.slice().sort((a, b) => coronas(a) - coronas(b))[0];

  // ================= Audio =================
  let voz = null;
  const elegirVoz = () => { const vs = speechSynthesis.getVoices(); voz = vs.find(v => v.lang === CFG.lang) || vs.find(v => v.lang && v.lang.startsWith(CFG.lang.slice(0, 2))) || null; };
  if ('speechSynthesis' in window) { elegirVoz(); speechSynthesis.onvoiceschanged = elegirVoz; }
  function decir(t, lento) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(t).replace(/\s*\/\s*/g, ', '));
    u.lang = CFG.lang; u.rate = lento ? 0.55 : 0.9; if (voz) u.voice = voz;
    speechSynthesis.speak(u);
  }
  let ctx = null;
  function tono(tipo) {
    if (navigator.vibrate) navigator.vibrate(tipo === 'mal' ? [40, 40, 40] : 25);
    if (!S.sonido) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const notas = { bien: [660, 880], mal: [220, 165], fin: [523, 659, 784, 1047] }[tipo];
      notas.forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.09;
        o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.2);
      });
    } catch (e) {}
  }

  // ================= Text matching =================
  const CONTRACCIONES = [[/\bcan't\b/g, 'cannot'], [/\bwon't\b/g, 'will not'], [/n't\b/g, ' not'], [/'m\b/g, ' am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will']];
  function norm(s) {
    let t = String(s).toLowerCase().replace(/[’‘]/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (CFG.lang.startsWith('en')) CONTRACCIONES.forEach(([a, b]) => { t = t.replace(a, b); });
    return t.replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, CFG.lang.startsWith('en') ? '' : ' ').replace(/\s+/g, ' ').trim();
  }
  function distancia(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let p = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; }
    }
    return d[b.length];
  }
  const casi = (a, b) => a === b || (b.length > 4 && distancia(a, b) <= 1);

  // Word by word score of what the recogniser heard against the target sentence.
  function puntuar(objetivo, oido) {
    const o = norm(objetivo).split(' ').filter(Boolean), h = norm(oido).split(' ').filter(Boolean);
    let j = 0;
    const res = o.map(w => {
      for (let k = j; k < Math.min(h.length, j + 4); k++) if (h[k] === w) { j = k + 1; return [w, 2]; }
      for (let k = j; k < Math.min(h.length, j + 3); k++) if (w.length > 2 && distancia(h[k], w) <= Math.ceil(w.length / 4)) { j = k + 1; return [w, 1]; }
      return [w, 0];
    });
    return { res, pct: Math.round(res.reduce((n, r) => n + r[1], 0) / Math.max(1, res.length * 2) * 100) };
  }
  const SONIDOS = [
    [/th/, 'th: pon la punta de la lengua entre los dientes (think, this).'],
    [/^s[ptkmnl]/, 's inicial: no digas “es”; empieza directo en la s (school, start).'],
    [/ed$/, '-ed final: suena /t/, /d/ o /id/; no pronuncies la e de más (worked, played).'],
    [/v/, 'v: el labio de abajo toca los dientes; no es una b (very, have).'],
    [/^h/, 'h: es un soplo suave, no la omitas (house, have).'],
    [/sh|ch/, 'sh / ch: sh es continua (she), ch empieza con un golpe (cheap).'],
    [/i|ee/, 'i corta y larga: ship / sheep, live / leave.']
  ];
  const SONIDOS_IT = [
    [/gli/, 'gli: como “li” pegando la lengua al paladar (famiglia).'],
    [/gn/, 'gn: suena como ñ (bagno).'],
    [/c[ei]/, 'ce / ci: suena “che / chi” (cena, ciao).'],
    [/ch/, 'che / chi: suena “ke / ki” (chiave).'],
    [/(.)\1/, 'Consonantes dobles: alárgalas (notte, nonna).'],
    [/z/, 'z: suena “ts” o “dz” (pizza, zero).']
  ];
  const consejos = res => {
    const mal = res.filter(r => r[1] < 2).map(r => r[0]);
    return (CFG.lang.startsWith('en') ? SONIDOS : SONIDOS_IT).filter(([re]) => mal.some(w => re.test(w))).slice(0, 2).map(x => x[1]);
  };

  let recActivo = null;
  function escuchar(alOir, alFin) {
    if (!Rec) return alFin('');
    if (recActivo) { try { recActivo.abort(); } catch (e) {} }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const r = new Rec(); let texto = '', fin = false;
    r.lang = CFG.lang; r.interimResults = true; r.continuous = false;
    const cerrar = err => { if (fin) return; fin = true; if (recActivo === r) recActivo = null; alFin(texto, err); };
    r.onresult = ev => { texto = [...Array(ev.results.length).keys()].map(i => ev.results[i][0].transcript).join(' '); alOir(texto); };
    r.onerror = ev => cerrar(ev.error);
    r.onend = () => cerrar();
    recActivo = r;
    try { r.start(); } catch (e) { cerrar('start'); }
  }

  // ================= XP, missions, achievements =================
  const nivelXP = xp => Math.floor((Math.sqrt(1 + 8 * xp / 60) - 1) / 2) + 1;
  const xpNivel = n => 60 * (n - 1) * n / 2;
  const RANGOS = ['Novato', 'Explorador', 'Conversador', 'Fluido', 'Avanzado', 'Maestro'];
  const rango = n => RANGOS[Math.min(RANGOS.length - 1, Math.floor((n - 1) / 4))];

  const MISIONES = [
    { id: 'xp', txt: () => `Gana ${S.meta + 10} XP`, meta: () => S.meta + 10, val: d => d.xp, icono: 'zap' },
    { id: 'ses', txt: () => 'Completa 2 sesiones', meta: () => 2, val: d => d.sesiones, icono: 'target' },
    { id: 'combo', txt: () => 'Encadena 8 aciertos seguidos', meta: () => 8, val: d => d.combo, icono: 'flame' },
    { id: 'perf', txt: () => 'Termina una sesión sin errores', meta: () => 1, val: d => d.perfectas, icono: 'star' },
    { id: 'oido', txt: () => 'Acierta 5 ejercicios de escucha', meta: () => 5, val: d => d.escucha, icono: 'ear' },
    { id: 'voz', txt: () => 'Di 3 frases en voz alta', meta: () => 3, val: d => d.habladas, icono: 'mic', voz: true },
    { id: 'conv', txt: () => 'Completa una conversación', meta: () => 1, val: d => d.conv, icono: 'message-circle' },
    { id: 'reto', txt: () => 'Juega un contrarreloj', meta: () => 1, val: d => d.reto, icono: 'timer' }
  ];
  function misionesHoy() {
    let h = [...(fecha() + CFG.key)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
    const pool = MISIONES.filter(m => !m.voz || (Rec && S.hablar)), out = [];
    while (out.length < 3) { out.push(pool.splice(h % pool.length, 1)[0]); h = (h * 1103515245 + 12345) >>> 0; }
    return out;
  }
  const LOGROS = [
    ['primera', 'Primer paso', 'Completa tu primera sesión', 'sparkles', () => Object.values(S.dias).some(d => d.sesiones)],
    ['racha3', 'Tres seguidos', '3 días de racha', 'flame', () => Progreso.racha() >= 3],
    ['racha7', 'Semana completa', '7 días de racha', 'flame', () => Progreso.racha() >= 7],
    ['racha30', 'Imparable', '30 días de racha', 'trophy', () => Progreso.racha() >= 30],
    ['xp500', '500 XP', 'Suma 500 XP', 'zap', () => S.xp >= 500],
    ['xp2000', '2000 XP', 'Suma 2000 XP', 'medal', () => S.xp >= 2000],
    ['combo15', 'En llamas', '15 aciertos seguidos', 'target', () => S.record.combo >= 15],
    ['reto20', 'Relámpago', '20 aciertos en contrarreloj', 'timer', () => S.record.reto >= 20],
    ['charla5', 'Buen conversador', 'Completa 5 conversaciones distintas', 'message-circle', () => Object.keys(S.escenas).length >= 5],
    ['corona10', 'Diez coronas', 'Gana 10 coronas en el camino', 'crown', () => Object.values(S.coronas).reduce((a, b) => a + b, 0) >= 10],
    ['palabras100', 'Cien en la memoria', '100 tarjetas en tu repaso', 'brain', () => Progreso.totalRepaso() >= 100]
  ];
  let avisos = [];
  function revisar() {
    const d = dia();
    misionesHoy().forEach(m => {
      if (!d.hechas.includes(m.id) && m.val(d) >= m.meta()) { d.hechas.push(m.id); avisos.push(['check', 'Misión cumplida: ' + m.txt()]); }
    });
    LOGROS.forEach(([id, nombre, , icono, ok]) => { if (!S.logros[id] && ok()) { S.logros[id] = fecha(); avisos.push([icono, 'Logro: ' + nombre]); } });
    guardar();
  }
  function ganar(xp) {
    const d = dia(), antes = d.xp, n0 = nivelXP(S.xp);
    d.xp += xp; S.xp += xp;
    Progreso.marcarActividad(0);
    if (antes < S.meta && d.xp >= S.meta) avisos.push(['target', 'Meta diaria cumplida']);
    if (nivelXP(S.xp) > n0) avisos.push(['trophy', `Subiste al nivel ${nivelXP(S.xp)}`]);
    guardar();
  }
  function toasts() {
    revisar();
    avisos.splice(0).forEach(([i, t], n) => setTimeout(() => {
      const e = document.createElement('div');
      e.className = 'j-toast'; e.setAttribute('role', 'status'); e.innerHTML = ico(i) + `<span>${esc(t)}</span>`;
      e.style.bottom = `calc(env(safe-area-inset-bottom, 0px) + ${20 + (n % 3) * 58}px)`;
      document.body.appendChild(e); setTimeout(() => e.remove(), 3200);
    }, n * 250));
  }

  // ================= Errors notebook =================
  const clave = it => it.t.toLowerCase();
  function fallo(it) {
    if (!it) return;
    const e = S.errores[clave(it)] || Object.assign({}, it, { n: 0 });
    e.n = 2; S.errores[clave(it)] = e;
    Progreso.responder({ it: it.t, es: it.es, pr: it.pr, say: it.say }, false);
  }
  function acierto(it) {
    if (!it) return;
    const e = S.errores[clave(it)];
    if (e && --e.n <= 0) delete S.errores[clave(it)];
    const c = { it: it.t, es: it.es, pr: it.pr, say: it.say };
    if (!Progreso.enRepaso(it.t)) Progreso.agregar(c);
    else if (Progreso.pendientes().some(p => p.it.toLowerCase() === clave(it))) Progreso.responder(c, true);
  }

  // ================= Exercise builders =================
  const distintos = (correcto, pool, campo, n) => {
    const vistos = new Set([norm(correcto[campo])]), out = [];
    for (const x of mezclar(pool)) { const v = norm(x[campo]); if (v && !vistos.has(v)) { vistos.add(v); out.push(x); if (out.length === n) break; } }
    return out;
  };
  const palabrasDe = s => s.split(/\s+/).filter(Boolean);
  const sinPuntos = s => palabrasDe(s.replace(/[.,;:!?¿¡"“”…]+/g, ' '));
  const paraFichas = it => { const n = palabrasDe(it.t).length; return n >= 3 && n <= 10 && !/[\/—(]/.test(it.t); };
  const huecoDe = it => {
    const p = primera(it.t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^\\p{L}])(${p})(?![\\p{L}])`, 'iu');
    return it.ex && re.test(it.ex) ? it.ex.replace(re, '$1_____') : null;
  };
  function ejercicio(it, pool, forzar) {
    const tipos = ['elegir', 'inversa', 'escucha'];
    if (it.t.length <= 28) tipos.push('dictado');
    if (paraFichas(it)) tipos.push('fichas', 'fichas');
    if (huecoDe(it)) tipos.push('hueco', 'hueco');
    if (Rec && S.hablar && palabrasDe(it.t).length >= 2) tipos.push('hablar');
    let tipo = forzar && tipos.includes(forzar) ? forzar : tipos[rnd(tipos.length)];
    if (pool.length < 4 && ['elegir', 'inversa', 'escucha', 'hueco'].includes(tipo)) tipo = 'dictado';
    return { tipo, it, pool };
  }
  function sesionUnidad(u) {
    const items = u.vocab.concat(u.frases), pool = items.concat(PALABRAS.filter(p => !u.nivel || p.nivel === u.nivel));
    const elegidos = mezclar(items).slice(0, Math.max(4, S.largo - 3));
    const q = elegidos.map(it => ejercicio(it, pool));
    mezclar(u.quiz).slice(0, Math.max(2, S.largo - q.length - 1)).forEach(x => q.push({ tipo: 'quiz', quiz: x }));
    const lista = mezclar(q);
    const pares = distintos({ es: '' }, u.vocab, 'es', 4);
    if (pares.length === 4) lista.splice(rnd(lista.length), 0, { tipo: 'pares', items: pares });
    const nuevas = elegidos.filter(it => !Progreso.enRepaso(it.t)).slice(0, 3).map(it => ({ tipo: 'nueva', it }));
    return nuevas.concat(lista);
  }
  function sesionDiaria() {
    const u = actual(), nivel = u.nivel || Object.keys(PAROLE)[0];
    const delNivel = PALABRAS.filter(p => p.nivel === nivel);
    const todos = new Map(PALABRAS.concat(...UNIDADES.map(x => x.vocab.concat(x.frases))).map(x => [clave(x), x]));
    const repaso = mezclar(Progreso.pendientes()).map(c => todos.get(c.it.toLowerCase()) || item(c.it, c.es, c.pr, '', '', c.say));
    const fallos = mezclar(Object.values(S.errores));
    const nuevo = mezclar(u.vocab.concat(u.frases, delNivel).filter(x => !Progreso.enRepaso(x.t)));
    const elegidos = [], vistos = new Set();
    const meter = (lista, n) => lista.forEach(x => { if (n > 0 && !vistos.has(clave(x))) { vistos.add(clave(x)); elegidos.push(x); n--; } });
    meter(fallos, Math.round(S.largo * 0.25)); meter(repaso, Math.round(S.largo * 0.35));
    meter(nuevo, S.largo - elegidos.length - 1); meter(mezclar(delNivel), S.largo - elegidos.length - 1);
    const pool = delNivel.concat(u.vocab, u.frases);
    const q = mezclar(elegidos.map(it => ejercicio(it, pool)));
    if (u.quiz.length) q.push({ tipo: 'quiz', quiz: u.quiz[rnd(u.quiz.length)] });
    const nuevas = elegidos.filter(x => !Progreso.enRepaso(x.t)).slice(0, 2).map(it => ({ tipo: 'nueva', it }));
    return nuevas.concat(q);
  }
  const poolNivel = () => { const u = actual(); return PALABRAS.filter(p => !u.nivel || p.nivel === u.nivel).concat(u.vocab, u.frases); };

  // ================= Navigation =================
  let reloj = null;
  function parar() {
    clearInterval(reloj);
    if (recActivo) { try { recActivo.abort(); } catch (e) {} recActivo = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    document.onkeydown = null;
  }
  function abrir(vista) { history[location.hash ? 'replaceState' : 'pushState']({}, '', '#' + vista); }
  function volver() { parar(); location.hash ? history.back() : hub(); }
  window.addEventListener('popstate', () => { parar(); hub(); });
  const barra = (titulo, pct) => `<div class="j-bar"><button class="j-x" id="salir" aria-label="Salir">${ico('x')}</button>
    ${pct == null ? `<strong>${esc(titulo)}</strong>` : `<div class="bar" aria-label="Avance"><div style="width:${pct}%"></div></div><span class="j-combo" id="combo"></span>`}</div>`;
  const pintar = html => { root.innerHTML = html; window.scrollTo(0, 0); const s = $('#salir'); if (s) s.onclick = volver; };

  // ================= Hub =================
  function hub() {
    parar();
    const d = dia(), n = nivelXP(S.xp), racha = Progreso.estadoRacha(), pct = Math.min(100, Math.round(d.xp / S.meta * 100));
    const ms = misionesHoy(), completas = ms.every(m => d.hechas.includes(m.id));
    const u = actual(), errores = Object.keys(S.errores).length;
    const semana = [6, 5, 4, 3, 2, 1, 0].map(i => ({ k: haceDias(i), xp: (S.dias[haceDias(i)] || {}).xp || 0 }));
    const esta = semana.reduce((a, b) => a + b.xp, 0);
    const pasada = [13, 12, 11, 10, 9, 8, 7].reduce((a, i) => a + ((S.dias[haceDias(i)] || {}).xp || 0), 0);
    const tope = Math.max(S.meta, ...semana.map(x => x.xp));
    const falta = Math.max(0, S.meta - d.xp);
    const modo = (id, icono, t, sub) => `<button class="j-mode" data-modo="${id}">${ico(icono)}<strong>${t}</strong><small>${sub}</small></button>`;
    pintar(`
      <div class="j-head">
        <div class="j-ring" style="--p:${pct}"><div><b>${d.xp}</b><small>/ ${S.meta} XP</small></div></div>
        <div>
          <div class="kicker">Nivel ${n} · ${rango(n)}</div>
          <h1>Tu entrenamiento</h1>
          <p class="j-sub">${falta ? `Te faltan <b>${falta} XP</b> para la meta de hoy.` : 'Meta de hoy cumplida. Lo que sumes ahora es extra.'}</p>
          <div class="j-chips"><span>${ico('flame')} ${racha.racha} ${racha.racha === 1 ? 'día' : 'días'}</span><span>${ico('snowflake')} ${racha.congeladores}</span><span>${ico('zap')} ${S.xp} XP</span></div>
          <div class="bar j-lvl" title="Progreso de nivel"><div style="width:${(S.xp - xpNivel(n)) / (xpNivel(n + 1) - xpNivel(n)) * 100}%"></div></div>
        </div>
      </div>

      <button class="j-go" id="go">${ico('play')}<span><strong>${d.sesiones ? 'Otra sesión' : 'Empezar la sesión de hoy'}</strong><small>Repaso, errores y algo nuevo · ${Math.round(S.largo * 0.4)} min aprox.</small></span>${ico('chevron-right')}</button>

      <h2 class="j-h">Misiones de hoy</h2>
      <div class="card j-mis">${ms.map(m => { const v = Math.min(m.val(d), m.meta()), ok = d.hechas.includes(m.id); return `
        <div class="j-m${ok ? ' ok' : ''}">${ico(ok ? 'check' : m.icono)}<div><span>${m.txt()}</span><div class="bar"><div style="width:${ok ? 100 : v / m.meta() * 100}%"></div></div></div><small>${ok ? m.meta() : v}/${m.meta()}</small></div>`; }).join('')}
        <button class="btn j-chest" id="cofre" ${completas && !d.cofre ? '' : 'disabled'}>${ico('gift')} ${d.cofre ? `Cofre abierto: +${d.cofre} XP` : completas ? 'Abrir el cofre' : 'Cumple las 3 para abrir el cofre'}</button>
      </div>

      <h2 class="j-h">Modos</h2>
      <div class="j-modes">
        ${modo('pron', 'mic', 'Pronunciación', 'Nota palabra por palabra')}
        ${modo('charla', 'message-circle', 'Conversaciones', `${Object.keys(S.escenas).length}/${ESCENAS.length} completadas`)}
        ${modo('oido', 'ear', 'Solo oído', 'Escucha y escribe')}
        ${modo('reto', 'timer', 'Contrarreloj', `60 s · récord ${S.record.reto}`)}
        ${modo('errores', 'rotate-ccw', 'Mis errores', errores ? `${errores} por corregir` : 'Sin errores pendientes')}
        ${modo('logros', 'trophy', 'Logros', `${Object.keys(S.logros).length}/${LOGROS.length}`)}
      </div>

      <h2 class="j-h">Tu semana</h2>
      <div class="card">
        <div class="j-week">${semana.map(x => `<div><i class="${x.xp >= S.meta ? 'full' : ''}" style="height:${Math.max(4, x.xp / tope * 100)}%"></i><small>${'DLMMJVS'[new Date(x.k + 'T12:00').getDay()]}</small></div>`).join('')}</div>
        <p class="j-sub">${esta} XP en 7 días${pasada ? ` · los 7 anteriores: ${pasada} XP. ${esta >= pasada ? 'Vas ganándote a ti mismo.' : `Te faltan ${pasada - esta} para superarte.`}` : '. La próxima semana competirás contra este número.'}</p>
      </div>

      <h2 class="j-h">Camino</h2>
      <p class="j-sub">Cada unidad tiene 3 coronas. Ganas una al terminarla con 80 % o más.</p>
      <ol class="j-path">${UNIDADES.map((x, i) => `<li style="--x:${[0, 1, 2, 1][i % 4]}">
        <button class="j-node${coronas(x) ? ' done' : ''}${x === u ? ' now' : ''}" data-u="${i}">
          <span class="j-dot">${coronas(x) >= 3 ? ico('crown') : coronas(x) ? ico('check') : i + 1}</span>
          <span class="j-name"><strong>${esc(x.titulo)}</strong><small>${x.nivel ? x.nivel + ' · ' : ''}${coronas(x)}/3 coronas${x === u ? ' · sigues aquí' : ''}</small></span>
        </button></li>`).join('')}</ol>

      <h2 class="j-h">Ajustes</h2>
      <div class="card j-set">
        <label>Meta diaria<select id="meta">${[[10, 'Suave · 10 XP'], [30, 'Normal · 30 XP'], [50, 'Seria · 50 XP'], [80, 'Intensa · 80 XP']].map(([v, t]) => `<option value="${v}" ${S.meta === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Largo de la sesión<select id="largo">${[[6, 'Corta'], [10, 'Normal'], [16, 'Larga']].map(([v, t]) => `<option value="${v}" ${S.largo === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="j-check"><input type="checkbox" id="hablar" ${S.hablar ? 'checked' : ''}> Ejercicios de hablar${Rec ? '' : ' (este navegador no tiene micrófono)'}</label>
        <label class="j-check"><input type="checkbox" id="sonido" ${S.sonido ? 'checked' : ''}> Sonidos de acierto y error</label>
      </div>`);

    $('#go').onclick = () => jugar(sesionDiaria(), { titulo: 'Sesión de hoy' });
    $('#cofre').onclick = () => { d.cofre = 20 + 5 * rnd(5); ganar(d.cofre); tono('fin'); toasts(); hub(); };
    $$('[data-u]').forEach(b => b.onclick = () => { const x = UNIDADES[+b.dataset.u]; unidad(x); });
    $$('[data-modo]').forEach(b => b.onclick = () => ({ pron: pronunciar, charla: listaEscenas, oido: soloOido, reto: contrarreloj, errores: misErrores, logros: verLogros })[b.dataset.modo]());
    ['meta', 'largo'].forEach(id => $('#' + id).onchange = e => { S[id] = +e.target.value; guardar(); hub(); });
    ['hablar', 'sonido'].forEach(id => $('#' + id).onchange = e => { S[id] = e.target.checked; guardar(); hub(); });
  }

  function unidad(u) {
    abrir('unidad');
    pintar(`${barra(u.titulo)}
      <div class="card"><div class="kicker">Unidad ${u.i + 1}${u.nivel ? ' · ' + u.nivel : ''}</div><h2>${esc(u.titulo)}</h2>
      <p class="j-sub">${u.vocab.length} palabras, ${u.frases.length} frases y ${u.quiz.length} preguntas. Coronas: ${coronas(u)}/3.</p>
      <div class="btn-row"><a class="btn ghost" href="${CFG.lessonUrl(u.i)}">${ico('book-open')} Ver la clase</a><button class="btn" id="go">${ico('play')} Practicar</button></div></div>`);
    $('#go').onclick = () => jugar(sesionUnidad(u), { titulo: u.titulo, unidad: u });
  }

  function misErrores() {
    const l = Object.values(S.errores);
    abrir('errores');
    if (!l.length) {
      pintar(`${barra('Mis errores')}<div class="card j-empty">${ico('circle-check')}<p>No tienes errores pendientes. Lo que falles en cualquier sesión aparecerá aquí para practicarlo.</p></div>`);
      return;
    }
    const pool = l.concat(poolNivel());
    jugar(mezclar(l).slice(0, S.largo).map(it => ejercicio(it, pool)), { titulo: 'Mis errores' });
  }

  function soloOido() {
    const cortos = mezclar(poolNivel().filter(x => x.t.length <= 34)).slice(0, S.largo);
    jugar(cortos.map((it, i) => ({ tipo: i % 2 ? 'dictado' : 'escucha', it, pool: poolNivel() })), { titulo: 'Solo oído' });
  }

  // ================= Session runner =================
  function jugar(lista, op) {
    abrir('sesion');
    if (!lista.length) return volver();
    parar();
    const cola = lista.slice(), inicio = Date.now();
    const total = lista.filter(e => e.tipo !== 'nueva').length;
    let pos = 0, combo = 0, maxCombo = 0, bien = 0, intentos = 0, xp = 0;

    function seguir() { pos++; pos < cola.length ? mostrar() : fin(); }

    function calificar(e, ok, correcta) {
      const d = dia();
      if (!e.repetido) { intentos++; if (ok) bien++; }
      if (ok) {
        combo++; maxCombo = Math.max(maxCombo, combo); d.aciertos++;
        if (e.tipo === 'escucha' || e.tipo === 'dictado') d.escucha++;
        if (e.tipo === 'hablar') d.habladas++;
        let g = e.repetido ? 1 : 2; if (combo % 5 === 0) g += 2;
        xp += g; ganar(g); acierto(e.it);
      } else {
        combo = 0; fallo(e.it);
        if (!e.repetido) cola.push(Object.assign({}, e, { repetido: true }));
      }
      d.combo = Math.max(d.combo, combo); S.record.combo = Math.max(S.record.combo, combo);
      tono(ok ? 'bien' : 'mal'); toasts();
      const f = $('#fb');
      f.className = 'j-fb ' + (ok ? 'ok' : 'bad');
      f.innerHTML = `<strong>${ico(ok ? 'check' : 'x')} ${ok ? ['Bien', 'Muy bien', 'Exacto', 'Así es'][rnd(4)] : 'Casi. La respuesta era:'}</strong>
        ${correcta ? `<p>${correcta}</p>` : ''}${!ok && !e.repetido ? '<small>Volverá a salir al final.</small>' : ''}<button class="btn" id="next">Continuar</button>`;
      $('#next').onclick = seguir; $('#next').focus();
      if (combo >= 3) $('#combo').innerHTML = ico('flame') + combo;
      $$('.j-ans button, .j-ans input').forEach(x => x.disabled = true);
    }

    function mostrar() {
      parar();
      const e = cola[pos], it = e.it;
      const hechos = cola.slice(0, pos).filter(x => x.tipo !== 'nueva' && !x.repetido).length;
      const pct = Math.min(96, Math.round(hechos / Math.max(1, total) * 100));
      const audio = t => `<button class="play" data-say="${esc(t)}" aria-label="Escuchar">${ico('volume-2')}</button>`;
      const lento = t => `<button class="play" data-say="${esc(t)}" data-slow="1" aria-label="Escuchar despacio">${ico('turtle')}</button>`;
      const frame = (titulo, cuerpo) => {
        pintar(`${barra(op.titulo, pct)}<div class="j-ex"><h2>${titulo}</h2>${cuerpo}</div><div id="fb" aria-live="polite"></div>`);
        if (combo >= 3) $('#combo').innerHTML = ico('flame') + combo;
        $$('[data-say]').forEach(b => b.onclick = () => decir(b.dataset.say, !!b.dataset.slow));
      };
      const opciones = (ops, buena, correcta) => {
        $$('.j-ans .opt').forEach((b, i) => b.onclick = () => {
          b.classList.add(i === buena ? 'ok' : 'bad'); if (i !== buena) $$('.j-ans .opt')[buena].classList.add('ok');
          calificar(e, i === buena, correcta);
        });
        document.onkeydown = ev => { const b = $$('.j-ans .opt')[+ev.key - 1]; if (b && !b.disabled) b.click(); };
      };
      const htmlOps = ops => `<div class="j-ans opts">${ops.map(o => `<button class="opt">${esc(o)}</button>`).join('')}</div>`;
      const respuesta = it && `<b>${esc(it.t)}</b> · ${esc(it.es)}`;

      if (e.tipo === 'nueva') {
        frame('Nueva para ti', `<div class="card j-new">${audio(it.say)}<div class="j-big">${esc(it.t)}</div>${it.pr ? `<div class="pron">/${esc(it.pr)}/</div>` : ''}<div class="es">${esc(it.es)}</div>${it.ex ? `<p class="j-ex-s">${esc(it.ex)}<br><small>${esc(it.exEs)}</small></p>` : ''}</div><button class="btn j-wide" id="ok">Entendido</button>`);
        $('#ok').onclick = seguir; decir(it.say);
      } else if (e.tipo === 'elegir' || e.tipo === 'inversa' || e.tipo === 'escucha' || e.tipo === 'hueco') {
        const campo = e.tipo === 'elegir' ? 'es' : 't';
        const ops = mezclar([it, ...distintos(it, e.pool, campo, 3)]), buena = ops.indexOf(it);
        const texto = ops.map(o => e.tipo === 'hueco' ? primera(o.t) : o[campo]);
        if (e.tipo === 'elegir') frame('¿Qué significa?', `<div class="j-prompt">${audio(it.say)}<span>${esc(it.t)}</span></div>${htmlOps(texto)}`);
        if (e.tipo === 'inversa') frame(`¿Cómo se dice en ${CFG.nombre}?`, `<div class="j-prompt"><span>${esc(it.es)}</span></div>${htmlOps(texto)}`);
        if (e.tipo === 'escucha') frame('¿Qué escuchaste?', `<div class="j-prompt">${audio(it.say)}${lento(it.say)}</div>${htmlOps(texto)}`);
        if (e.tipo === 'hueco') frame('Completa la frase', `<div class="j-prompt"><span>${esc(huecoDe(it))}<small>${esc(it.exEs)}</small></span></div>${htmlOps(texto)}`);
        opciones(texto, buena, e.tipo === 'hueco' ? esc(it.ex) : respuesta);
        if (e.tipo === 'elegir' || e.tipo === 'escucha') decir(it.say);
      } else if (e.tipo === 'dictado') {
        frame('Escribe lo que oyes', `<div class="j-prompt">${audio(it.say)}${lento(it.say)}<span><small>Significa: ${esc(it.es)}</small></span></div>
          <form class="j-ans"><input id="in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Tu respuesta" placeholder="Escribe aquí"><button class="btn j-wide">Comprobar</button></form>`);
        $('form').onsubmit = ev => {
          ev.preventDefault(); const v = norm($('#in').value); if (!v) return;
          calificar(e, casi(v, norm(it.say)) || casi(v, norm(it.t)), respuesta);
        };
        decir(it.say); $('#in').focus();
      } else if (e.tipo === 'fichas') {
        const meta = sinPuntos(it.t);
        const extra = mezclar(e.pool.filter(x => x !== it).flatMap(x => sinPuntos(x.t))).filter(w => !meta.includes(w) && /^[\p{L}']+$/u.test(w)).slice(0, 2);
        frame('Ordena la frase', `<div class="j-prompt"><span>${esc(it.es)}</span></div>
          <div class="j-ans"><div class="j-line" id="linea"></div><div class="j-bank" id="banco">${mezclar(meta.concat(extra)).map(w => `<button class="j-tile">${esc(w)}</button>`).join('')}</div><button class="btn j-wide" id="chk" disabled>Comprobar</button></div>`);
        $$('.j-tile').forEach(b => b.onclick = () => {
          (b.parentNode.id === 'banco' ? $('#linea') : $('#banco')).appendChild(b);
          $('#chk').disabled = !$('#linea').children.length;
        });
        $('#chk').onclick = () => {
          const v = [...$('#linea').children].map(b => b.textContent).join(' ');
          calificar(e, norm(v) === norm(it.t), respuesta); decir(it.say);
        };
      } else if (e.tipo === 'quiz') {
        const q = e.quiz;
        frame('Pregunta de la clase', `<div class="j-prompt">${q.say ? audio(q.say) : ''}<span>${esc(q.q)}</span></div>` +
          (q.opts ? htmlOps(q.opts) : `<form class="j-ans"><input id="in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Tu respuesta" placeholder="Escribe aquí"><button class="btn j-wide">Comprobar</button></form>`));
        if (q.opts) opciones(q.opts, q.a, esc(q.opts[q.a]));
        else $('form').onsubmit = ev => { ev.preventDefault(); const v = norm($('#in').value); if (v) calificar(e, q.fill.some(f => norm(f) === v), esc(q.fill[0])); };
      } else if (e.tipo === 'pares') {
        const col = (l, f) => `<div>${mezclar(l).map(x => `<button class="opt" data-k="${e.items.indexOf(x)}" data-c="${f}">${esc(x[f])}</button>`).join('')}</div>`;
        frame('Une las parejas', `<div class="j-ans j-pairs">${col(e.items, 't')}${col(e.items, 'es')}</div>`);
        let sel = null, faltan = e.items.length, errores = 0;
        $$('.j-pairs .opt').forEach(b => b.onclick = () => {
          if (b.dataset.c === 't') decir(e.items[+b.dataset.k].say);
          if (!sel || sel.dataset.c === b.dataset.c) { if (sel) sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
          const a = sel; sel = null; a.classList.remove('sel');
          if (a.dataset.k === b.dataset.k) { [a, b].forEach(x => { x.classList.add('ok'); x.disabled = true; }); if (!--faltan) calificar(e, errores < 2, ''); }
          else { errores++; tono('mal'); [a, b].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 500); }); }
        });
      } else if (e.tipo === 'hablar') {
        frame('Dilo en voz alta', `<div class="j-prompt">${audio(it.say)}${lento(it.say)}<span>${esc(it.t)}<small>${esc(it.es)}</small></span></div>
          <div class="j-ans"><button class="j-mic" id="mic" aria-label="Hablar">${ico('mic')}</button><div class="j-heard" id="oido">Toca el micrófono y habla.</div><button class="btn ghost j-wide" id="skip">Ahora no puedo hablar</button></div>`);
        let tries = 0;
        $('#mic').onclick = () => {
          $('#mic').classList.add('rec'); $('#oido').textContent = 'Escuchando…';
          escuchar(t => { if ($('#oido')) $('#oido').textContent = t; }, (t, err) => {
            if (!$('#mic') || $('#mic').disabled) return;
            $('#mic').classList.remove('rec');
            if (!t) { $('#oido').textContent = err === 'not-allowed' ? 'Permite el micrófono para este ejercicio.' : 'No te escuché. Intenta otra vez.'; return; }
            const r = puntuar(it.say, t); tries++;
            $('#oido').innerHTML = marcas(r);
            if (r.pct >= 70 || tries >= 3) { $('#skip').hidden = true; calificar(e, r.pct >= 70, `${r.pct} % entendido`); }
          });
        };
        $('#skip').onclick = () => { cola.splice(pos, 1); pos--; seguir(); };
      }
    }

    function fin() {
      parar();
      const d = dia(), pct = intentos ? Math.round(bien / intentos * 100) : 100;
      const extra = 5 + (pct === 100 ? 5 : 0);
      xp += extra; d.sesiones++; if (pct === 100) d.perfectas++;
      let corona = false;
      if (op.unidad && pct >= 80 && coronas(op.unidad) < 3) { S.coronas[op.unidad.id] = coronas(op.unidad) + 1; corona = true; }
      ganar(extra); tono('fin');
      const seg = Math.round((Date.now() - inicio) / 1000);
      pintar(`<div class="j-end">${ico(corona ? 'crown' : pct === 100 ? 'star' : 'circle-check', 'j-hero')}
        <h1>${pct === 100 ? 'Sesión perfecta' : 'Sesión terminada'}</h1>
        <p class="j-sub">${corona ? 'Ganaste una corona en esta unidad.' : op.unidad && pct < 80 ? 'Con 80 % ganas la corona. Te quedó cerca.' : d.xp >= S.meta ? 'Ya cumpliste la meta de hoy.' : `Te faltan ${S.meta - d.xp} XP para la meta.`}</p>
        <div class="j-stats"><div><b>+${xp}</b><span>XP</span></div><div><b>${pct}%</b><span>a la primera</span></div><div><b>${maxCombo}</b><span>mejor combo</span></div><div><b>${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}</b><span>tiempo</span></div></div>
        <button class="btn j-wide" id="mas">${ico('play')} Una más</button><button class="btn ghost j-wide" id="casa">Volver al inicio</button></div>`);
      $('#mas').onclick = () => jugar(op.unidad ? sesionUnidad(op.unidad) : sesionDiaria(), op.unidad ? op : { titulo: 'Sesión de hoy' });
      $('#casa').onclick = volver;
      toasts();
    }
    mostrar();
  }

  const marcas = r => r.res.map(([w, n]) => `<span class="w${n}">${esc(w)}</span>`).join(' ');

  // ================= Pronunciation lab =================
  function pronunciar() {
    abrir('pron');
    const u = actual();
    const lista = mezclar(u.frases.concat(poolNivel().filter(x => x.ex).map(x => item(x.ex, x.exEs))).filter(x => palabrasDe(x.t).length >= 3 && palabrasDe(x.t).length <= 14 && !/[\/—]/.test(x.t))).slice(0, 8);
    let i = 0; const notas = [];
    function frase() {
      parar();
      if (i >= lista.length) {
        const media = notas.length ? Math.round(notas.reduce((a, b) => a + b, 0) / notas.length) : 0;
        pintar(`${barra('Pronunciación')}<div class="j-end">${ico('mic', 'j-hero')}<h1>${notas.length ? media + ' %' : 'Listo'}</h1><p class="j-sub">${notas.length ? `Promedio de ${notas.length} frases.` : 'No se grabó ninguna frase.'}</p><button class="btn j-wide" id="mas">Otras frases</button></div>`);
        $('#mas').onclick = pronunciar; return;
      }
      const it = lista[i]; let mejor = 0;
      pintar(`${barra('Pronunciación', i / lista.length * 100)}<div class="j-ex"><h2>Frase ${i + 1} de ${lista.length}</h2>
        <div class="j-prompt"><button class="play" id="a" aria-label="Escuchar">${ico('volume-2')}</button><button class="play" id="b" aria-label="Escuchar despacio">${ico('turtle')}</button><span>${esc(it.t)}<small>${esc(it.es)}</small></span></div>
        ${Rec ? `<button class="j-mic" id="mic" aria-label="Grabar">${ico('mic')}</button><div class="j-heard" id="oido">Escucha, toca el micrófono y repite.</div><div id="nota"></div>` : '<p class="j-sub">Este navegador no permite usar el micrófono. Escucha y repite en voz alta; en la app Android o en Chrome verás tu nota.</p>'}
        <button class="btn j-wide" id="sig">Siguiente</button></div>`);
      $('#a').onclick = () => decir(it.say); $('#b').onclick = () => decir(it.say, true);
      $('#sig').onclick = () => { if (mejor) notas.push(mejor); i++; frase(); };
      if (Rec) $('#mic').onclick = () => {
        $('#mic').classList.add('rec'); $('#oido').textContent = 'Escuchando…';
        escuchar(t => { if ($('#oido')) $('#oido').textContent = t; }, (t, err) => {
          if (!$('#mic')) return;
          $('#mic').classList.remove('rec');
          if (!t) { $('#oido').textContent = err === 'not-allowed' ? 'Permite el micrófono.' : 'No te escuché. Intenta otra vez.'; return; }
          const r = puntuar(it.say, t);
          $('#oido').innerHTML = marcas(r);
          $('#nota').innerHTML = `<div class="j-score">${r.pct}<small>%</small></div>${consejos(r.res).map(c => `<p class="j-tip">${ico('lightbulb')} ${esc(c)}</p>`).join('')}<p class="j-sub">La nota sale de lo que el reconocedor de voz entendió. Verde: claro. Ámbar: parecido. Rojo: no se entendió.</p>`;
          if (r.pct >= 70 && mejor < 70) { const d = dia(); d.habladas++; ganar(3); acierto(null); tono('bien'); toasts(); }
          mejor = Math.max(mejor, r.pct);
        });
      };
      decir(it.say);
    }
    frase();
  }

  // ================= Conversations =================
  function listaEscenas() {
    abrir('charla'); parar();
    pintar(`${barra('Conversaciones')}<p class="j-sub">Situaciones reales: responde como si estuvieras ahí.</p>
      <div class="j-scenes">${ESCENAS.map((s, i) => `<button class="j-scene" data-s="${i}">${ico(s.icono)}<span><strong>${esc(s.titulo)}</strong><small>${s.nivel} · ${esc(s.rol)}</small></span>${S.escenas[s.id] ? `<em>${S.escenas[s.id]}%</em>` : ico('chevron-right')}</button>`).join('')}</div>`);
    $$('[data-s]').forEach(b => b.onclick = () => charlar(ESCENAS[+b.dataset.s]));
  }
  function charlar(esc_) {
    let t = 0, bien = 0, fallos = 0, primeraVez = true;
    pintar(`${barra(esc_.titulo)}<p class="j-sub">${esc(esc_.rol)}</p><div class="j-chat" id="chat"></div><div id="resp"></div>`);
    $('#salir').onclick = listaEscenas;
    const burbuja = (quien, txt, es) => {
      const e = document.createElement('div'); e.className = 'j-msg ' + quien;
      e.innerHTML = `<button class="play" aria-label="Escuchar">${ico('volume-2')}</button><div><p>${esc(txt)}</p><small>${esc(es)}</small></div>`;
      e.querySelector('.play').onclick = () => decir(txt);
      e.querySelector('div').onclick = () => e.classList.toggle('ver');
      $('#chat').appendChild(e); return e;
    };
    function turno() {
      if (t >= esc_.turnos.length) return fin();
      const x = esc_.turnos[t]; primeraVez = true;
      burbuja('npc', x.n[0], x.n[1]); decir(x.n[0]);
      $('#resp').innerHTML = `<div class="opts">${mezclar(x.o).map(o => `<button class="opt" data-i="${x.o.indexOf(o)}">${esc(o[0])}</button>`).join('')}</div><p class="j-sub">Toca una burbuja para ver la traducción.</p>`;
      $('#resp').scrollIntoView({ block: 'end', behavior: 'smooth' });
      $$('#resp .opt').forEach(b => b.onclick = () => {
        const o = x.o[+b.dataset.i];
        if (!o[2]) {
          primeraVez = false; fallos++; b.classList.add('bad'); b.disabled = true; tono('mal');
          b.insertAdjacentHTML('afterend', `<p class="j-tip">${ico('lightbulb')} ${esc(o[3])}</p>`);
          return;
        }
        if (primeraVez) bien++;
        ganar(primeraVez ? 3 : 1); tono('bien'); toasts();
        burbuja('yo', o[0], o[1]); decir(o[0]); t++;
        $('#resp').innerHTML = `<button class="btn j-wide" id="sig">Continuar</button>`;
        $('#sig').onclick = turno; $('#sig').scrollIntoView({ block: 'end', behavior: 'smooth' });
      });
    }
    function fin() {
      const pct = Math.round(bien / esc_.turnos.length * 100);
      S.escenas[esc_.id] = Math.max(pct, S.escenas[esc_.id] || 0); dia().conv++; ganar(5); tono('fin');
      $('#resp').innerHTML = `<div class="card j-end">${ico('circle-check', 'j-hero')}<h2>Conversación completada</h2><p class="j-sub">${pct} % a la primera. ${fallos ? 'Repítela mañana para fijar las respuestas.' : 'Perfecta.'}</p><button class="btn j-wide" id="otra">Elegir otra</button></div>`;
      $('#otra').onclick = listaEscenas; $('#resp').scrollIntoView({ block: 'end', behavior: 'smooth' }); toasts();
    }
    turno();
  }

  // ================= Time attack =================
  function contrarreloj() {
    abrir('reto'); parar();
    const pool = poolNivel().filter(x => x.t.length < 40 && x.es.length < 50);
    pintar(`${barra('Contrarreloj')}<div class="j-end">${ico('timer', 'j-hero')}<h1>60 segundos</h1><p class="j-sub">Elige el significado. Un error resta 3 segundos. Tu récord: ${S.record.reto}.</p><button class="btn j-wide" id="go">Empezar</button></div>`);
    $('#go').onclick = () => {
      let t = 60, n = 0;
      pintar(`${barra('Contrarreloj')}<div class="j-ex"><div class="j-clock"><b id="t">60</b><span id="n">0 aciertos</span></div><div id="q"></div></div>`);
      const terminar = () => {
        parar();
        const nuevo = n > S.record.reto; if (nuevo) S.record.reto = n;
        dia().reto++; ganar(n); tono('fin');
        pintar(`${barra('Contrarreloj')}<div class="j-end">${ico(nuevo ? 'trophy' : 'timer', 'j-hero')}<h1>${n}</h1><p class="j-sub">${nuevo ? 'Nuevo récord.' : `Tu récord es ${S.record.reto}.`} +${n} XP</p><button class="btn j-wide" id="mas">Otra vez</button></div>`);
        $('#mas').onclick = contrarreloj; toasts();
      };
      const pregunta = () => {
        const it = pool[rnd(pool.length)], ops = mezclar([it, ...distintos(it, pool, 'es', 3)]);
        $('#q').innerHTML = `<div class="j-prompt"><span>${esc(it.t)}</span></div><div class="opts">${ops.map(o => `<button class="opt">${esc(o.es)}</button>`).join('')}</div>`;
        $$('#q .opt').forEach((b, i) => b.onclick = () => {
          const ok = ops[i] === it; b.classList.add(ok ? 'ok' : 'bad'); tono(ok ? 'bien' : 'mal');
          if (ok) { n++; $('#n').textContent = n + ' aciertos'; acierto(it); } else { t = Math.max(0, t - 3); fallo(it); $$('#q .opt')[ops.indexOf(it)].classList.add('ok'); }
          $$('#q .opt').forEach(x => x.disabled = true);
          setTimeout(() => { if ($('#q')) pregunta(); }, ok ? 220 : 800);
        });
      };
      reloj = setInterval(() => { t--; if ($('#t')) $('#t').textContent = Math.max(0, t); if (t <= 0) terminar(); }, 1000);
      pregunta();
    };
  }

  function verLogros() {
    abrir('logros'); parar();
    pintar(`${barra('Logros')}<div class="j-scenes">${LOGROS.map(([id, nombre, desc, icono]) => `<div class="j-scene${S.logros[id] ? ' got' : ' off'}">${ico(S.logros[id] ? icono : 'lock')}<span><strong>${nombre}</strong><small>${desc}</small></span></div>`).join('')}</div>`);
  }

  if (location.hash) history.replaceState({}, '', location.pathname);
  Progreso.contarTiempo();
  revisar(); avisos = [];
  hub();
})();
