// ARCHIVO GENERADO por app/scripts/iconos.mjs. No lo edites a mano: cambia la plantilla o el mapa.
// Iconos Lucide (ISC) en un sprite SVG + conversión de emojis a iconos en toda la página.
// - Window.Ico.svg('flame') devuelve el SVG de un icono.
// - Cualquier emoji que aparezca en la página (en el HTML o generado por los .js de datos) se cambia
//   por su icono. El emoji queda dentro de <desc> para no alterar textContent (las comprobaciones
//   de los ejercicios siguen funcionando), pero no se ve.
(function () {
  if (window.Ico) return;
  var SPRITE = /*SPRITE*/;
  var MAPA = /*MAPA*/;
  var PUNTOS = /*PUNTOS*/;
  var BANDERAS = { IT: 1, GB: 1, US: 1, ES: 1, PA: 1 };
  var RE = /\p{RI}\p{RI}|[0-9#*]️?⃣|\u{1F51F}|\p{Extended_Pictographic}(?:️|\p{EMod})?(?:‍\p{Extended_Pictographic}(?:️|\p{EMod})?)*/gu;
  var PRUEBA = new RegExp(RE.source, 'u');
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function svg(nombre, cls, desc) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false">' +
      (desc ? '<desc>' + esc(desc) + '</desc>' : '') + '<use href="#i-' + nombre + '"></use></svg>';
  }

  // Devuelve el HTML que reemplaza a un emoji ('' si no tiene equivalente: se quita)
  function html(e) {
    var k = e.replace(/️/g, '').replace(/\p{EMod}/gu, '');
    var cp = [...k];
    if (cp.length === 2 && /\p{RI}/u.test(cp[0])) {
      var cod = cp.map(function (c) { return String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 65); }).join('');
      return BANDERAS[cod] ? '<svg class="ico ico-flag" viewBox="0 0 24 16" aria-hidden="true"><desc>' + e + '</desc><use href="#f-' + cod + '"></use></svg>' : '';
    }
    if (k === '\u{1F51F}') return '<span class="ico-num">10</span>';
    if (/⃣$/.test(k)) return '<span class="ico-num">' + k[0] + '</span>';
    if (PUNTOS[k]) return '<svg class="ico ico-dot" viewBox="0 0 24 24" aria-hidden="true"><desc>' + e + '</desc><circle cx="12" cy="12" r="8" fill="' + PUNTOS[k] + '"></circle></svg>';
    var n = MAPA[k] || MAPA[k.split('‍')[0]];
    return n ? svg(n, '', e) : '';
  }
  var quitar = function (s) { return String(s).replace(RE, '').replace(/\s{2,}/g, ' ').trim(); };

  var SALTAR = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 0 };
  var SOLO_TEXTO = { OPTION: 1, TITLE: 1, OPTGROUP: 1 };
  var ATRIBUTOS = ['title', 'aria-label', 'placeholder', 'alt'];

  function textoNodo(t) {
    var p = t.parentNode;
    if (!p || !PRUEBA.test(t.data)) return;
    if (p.namespaceURI === 'http://www.w3.org/2000/svg' || SALTAR[p.nodeName] || p.closest && p.closest('svg')) return;
    if (SOLO_TEXTO[p.nodeName]) { t.data = quitar(t.data); return; }
    var tmp = document.createElement('span');
    tmp.innerHTML = esc(t.data).replace(RE, html);
    var frag = document.createDocumentFragment();
    while (tmp.firstChild) frag.appendChild(tmp.firstChild);
    p.replaceChild(frag, t);
  }
  function atributos(el) {
    for (var i = 0; i < ATRIBUTOS.length; i++) {
      var v = el.getAttribute(ATRIBUTOS[i]);
      if (v && PRUEBA.test(v)) el.setAttribute(ATRIBUTOS[i], quitar(v));
    }
    if (el.nodeName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && PRUEBA.test(el.value)) el.value = quitar(el.value);
  }
  function convertir(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { textoNodo(raiz); return; }
    if (raiz.nodeType !== 1 && raiz.nodeType !== 11) return;
    if (raiz.nodeType === 1) { if (SALTAR[raiz.nodeName]) return; atributos(raiz); }
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var textos = [], n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 1) atributos(n);
      else if (PRUEBA.test(n.data)) textos.push(n);
    }
    textos.forEach(textoNodo);
  }

  // Estilo base de los iconos (los tamaños siguen al texto: 1em)
  var css = '.ico{width:1.1em;height:1.1em;flex:none;display:inline-block;vertical-align:-.17em;fill:none;stroke:currentColor;' +
    'stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;overflow:visible}' +
    '.ico-flag{width:1.35em;height:.9em;vertical-align:-.08em;border-radius:3px;stroke:none;box-shadow:0 0 0 1px rgba(0,0,0,.12)}' +
    '.ico-dot{stroke:rgba(0,0,0,.18);stroke-width:1}' +
    '.ico-num{display:inline-grid;place-items:center;min-width:1.35em;height:1.35em;padding:0 .3em;border-radius:.4em;' +
    'font-size:.8em;font-weight:800;font-variant-numeric:tabular-nums;line-height:1;vertical-align:.08em;' +
    'box-shadow:inset 0 0 0 1.5px currentColor}';

  function montar() {
    if (document.getElementById('ico-sprite')) return;
    var d = document.createElement('div');
    d.id = 'ico-sprite'; d.hidden = true; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0">' + SPRITE + '</svg>';
    document.body.insertBefore(d, document.body.firstChild);
    convertir(document.body);
    if (document.title && PRUEBA.test(document.title)) document.title = quitar(document.title);
    new MutationObserver(function (lista) {
      for (var i = 0; i < lista.length; i++) {
        var m = lista[i];
        if (m.type === 'characterData') textoNodo(m.target);
        else if (m.type === 'attributes') atributos(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) convertir(m.addedNodes[j]);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  }
  var st = document.createElement('style'); st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);

  // Los avisos del navegador tampoco llevan emojis
  ['alert', 'confirm', 'prompt'].forEach(function (f) {
    var o = window[f];
    if (o) window[f] = function (m) { var a = [].slice.call(arguments); a[0] = quitar(m == null ? '' : m); return o.apply(window, a); };
  });

  window.Ico = { svg: svg, html: html, quitar: quitar, convertir: convertir, RE: RE };
})();
