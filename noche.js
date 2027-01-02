// "Oscuro de noche": entre las horas elegidas la página usa su modo oscuro.
// Se carga al final del <head> (después de los estilos) para que no haya destello claro.
// No cambia el tema del sistema: fuera del rango vuelve a mandar prefers-color-scheme.
(function (raiz) {
  'use strict';
  const CLAVE = 'noche';
  const DEF = { on: false, desde: '20:00', hasta: '06:00' };

  /** ¿Cae `min` (desde medianoche) en [desde, hasta)? Puede cruzar la medianoche; iguales = nunca. */
  function esDeNoche(min, desde, hasta) {
    if (desde === hasta) return false;
    return desde < hasta ? min >= desde && min < hasta : min >= desde || min < hasta;
  }
  const aMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
  const texto12 = t => {
    const n = aMin(t), h = Math.floor(n / 60);
    return `${(h + 11) % 12 + 1}:${String(n % 60).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = { esDeNoche, aMin, texto12 }; return; }

  const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
  function leer() {
    let a = null;
    try { a = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) {}
    a = a || {};
    return { on: a.on === true, desde: HORA.test(a.desde) ? a.desde : DEF.desde, hasta: HORA.test(a.hasta) ? a.hasta : DEF.hasta };
  }
  const activa = a => { const d = new Date(); return a.on && esDeNoche(d.getHours() * 60 + d.getMinutes(), aMin(a.desde), aMin(a.hasta)); };

  const originales = new WeakMap();
  function medios(lista, medio, noche) {
    let original = originales.get(medio);
    if (original === undefined) { original = medio.mediaText; originales.set(medio, original); }
    const oscuro = /prefers-color-scheme:\s*dark/.test(original), claro = /prefers-color-scheme:\s*light/.test(original);
    if (oscuro) lista.push([medio, noche ? 'all' : original]);
    else if (claro) lista.push([medio, noche ? 'not all' : original]);
  }
  function recorrer(reglas, noche, cambios) {
    for (const r of reglas) {
      if (r.media && r.cssRules) medios(cambios, r.media, noche);
      if (r.cssRules) recorrer(r.cssRules, noche, cambios);
    }
  }

  let enviado = '';
  function aplicar() {
    const a = leer(), noche = activa(a);
    const cambios = [];
    for (const hoja of document.styleSheets) {
      try { recorrer(hoja.cssRules, noche, cambios); } catch (e) { /* hojas de otro dominio (fuentes) */ }
    }
    cambios.forEach(([medio, valor]) => { if (medio.mediaText !== valor) medio.mediaText = valor; });
    document.querySelectorAll('meta[name="theme-color"][media]').forEach(m => {
      let original = m.dataset.media;
      if (original === undefined) original = m.dataset.media = m.getAttribute('media');
      m.setAttribute('media', !noche ? original : /dark/.test(original) ? 'all' : 'not all');
    });
    document.documentElement.classList.toggle('noche', noche);
    // En la app: barras del sistema y widgets
    const N = raiz.IdiomasNative;
    const estado = `${a.on}|${a.desde}|${a.hasta}|${noche}`;
    if (N && N.setNight && estado !== enviado) {
      enviado = estado;
      N.setNight({ on: a.on, from: aMin(a.desde), to: aMin(a.hasta) }).catch(() => {});
    }
  }

  let reloj = null;
  function ciclo() {
    clearTimeout(reloj);
    aplicar();
    reloj = setTimeout(ciclo, 60000 - (Date.now() % 60000) + 50);
  }

  function guardar(cambio) {
    const a = Object.assign(leer(), cambio);
    try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch (e) {}
    ciclo();
    return a;
  }

  /** Controles del ajuste dentro de `el` (usa los tokens de la página). */
  function montar(el) {
    const css = document.createElement('style');
    css.textContent =
      '.nk{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-lg,20px);padding:4px 16px}' +
      '.nk-fila{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:60px;padding:10px 0}' +
      '.nk-fila+.nk-fila{border-top:1px solid var(--line)}.nk-fila[hidden]{display:none}' +
      '.nk-fila span{flex:1;font-weight:600;font-size:15px}.nk-fila small{display:block;color:var(--muted);font-weight:400;font-size:13px}' +
      '.nk input[type=checkbox]{appearance:none;-webkit-appearance:none;flex:0 0 52px;width:52px;height:32px;margin:0;cursor:pointer;' +
      'background:radial-gradient(circle at 16px 50%,#fff 12px,transparent 13px),linear-gradient(var(--line-2),var(--line-2));border-radius:99px}' +
      '.nk input[type=checkbox]:checked{background:radial-gradient(circle at 36px 50%,#fff 12px,transparent 13px),linear-gradient(var(--accent),var(--accent))}' +
      '.nk input[type=time]{font:600 16px var(--f-body,sans-serif);min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid var(--line-2);background:var(--surface-2);color:var(--text)}';
    document.head.appendChild(css);
    el.innerHTML =
      '<div class="nk">' +
      '<label class="nk-fila"><span>Oscuro de noche<small id="nk-ayuda"></small></span><input type="checkbox" id="nk-on" role="switch"></label>' +
      '<label class="nk-fila nk-hora"><span>Desde</span><input type="time" id="nk-desde"></label>' +
      '<label class="nk-fila nk-hora"><span>Hasta</span><input type="time" id="nk-hasta"></label>' +
      '</div>';
    const $ = id => el.querySelector('#' + id);
    const pintar = () => {
      const a = leer();
      $('nk-on').checked = a.on; $('nk-desde').value = a.desde; $('nk-hasta').value = a.hasta;
      $('nk-ayuda').textContent = a.desde === a.hasta ? 'Las dos horas son iguales: no se activa.'
        : `De ${texto12(a.desde)} a ${texto12(a.hasta)} la app se ve oscura.`;
      el.querySelectorAll('.nk-hora').forEach(f => { f.hidden = !a.on; });
    };
    $('nk-on').addEventListener('change', e => { guardar({ on: e.target.checked }); pintar(); });
    ['desde', 'hasta'].forEach(k => $('nk-' + k).addEventListener('change', e => {
      if (HORA.test(e.target.value)) guardar({ [k]: e.target.value });
      pintar();
    }));
    pintar();
    // Aplica también a los estilos recién añadidos
    aplicar();
  }

  raiz.Noche = { montar, aplicar };
  ciclo();
  document.addEventListener('DOMContentLoaded', aplicar);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ciclo(); });
  addEventListener('pageshow', ciclo);
  addEventListener('storage', e => { if (e.key === CLAVE) ciclo(); });
})(typeof window !== 'undefined' ? window : globalThis);
