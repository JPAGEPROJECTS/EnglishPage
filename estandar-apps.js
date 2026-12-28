// Shared by every web-based app: update notice and "more apps". Source: C:/JPROJECTS/estandar-apk.
// It takes colors and fonts from the page, so it follows each app's theme.
(function () {
  "use strict";
  var BASE = "https://prodo-one.vercel.app/descargas/";
  var CACHE = "estandar-apps";
  var CSS =
    ".eapps{display:grid;gap:10px;text-align:left}" +
    ".eapps h2{font-size:1.05rem;margin:14px 0 0}" +
    ".eapps p{margin:0;font-size:.9rem;opacity:.75}" +
    ".eapps-row{display:flex;align-items:center;gap:12px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);border-radius:12px;padding:10px 12px}" +
    ".eapps-row>div{flex:1;min-width:0}.eapps-row b{display:block}" +
    ".eapps button{min-height:44px;min-width:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid currentColor;border-radius:10px;background:transparent;color:inherit;font:inherit;font-weight:600;padding:0 14px;cursor:pointer}" +
    ".eapps svg{width:20px;height:20px;flex:none}" +
    ".eapps-toast{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:flex;align-items:center;gap:8px;background:#201d1a;color:#f3eee6;border-radius:14px;padding:10px 10px 10px 16px;box-shadow:0 8px 30px rgba(0,0,0,.35);font:600 15px/1.3 system-ui,sans-serif}" +
    ".eapps-toast span{flex:1}" +
    ".eapps-toast button{min-height:44px;min-width:44px;border:0;border-radius:10px;font:inherit;cursor:pointer;background:#f3eee6;color:#201d1a;padding:0 14px}" +
    ".eapps-toast button.eapps-x{background:transparent;color:inherit;padding:0}" +
    ".eapps-toast svg{width:20px;height:20px}";
  var DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>';
  var CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  function native() {
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  /** Package and versionCode of the installed app, or null on the web. */
  function installed() {
    var app = native() && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!app) return Promise.resolve(null);
    return app.getInfo().then(function (i) { return { id: i.id, code: Number(i.build) }; }, function () { return null; });
  }

  var pending;
  function catalog() {
    pending = pending || fetch(BASE + "apps.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (json) {
        try { localStorage.setItem(CACHE, JSON.stringify(json)); } catch (e) { /* private mode */ }
        return json.apps;
      })
      .catch(function () {
        pending = null;
        try { return JSON.parse(localStorage.getItem(CACHE)).apps; } catch (e) { return []; }
      });
    return pending;
  }

  function download(app) {
    var url = BASE + app.file;
    // Outside the app's own host, Capacitor hands the address to the browser.
    if (native()) window.location.href = url;
    else window.open(url, "_blank", "noopener");
  }

  function style() {
    if (document.getElementById("eapps-css")) return;
    var s = document.createElement("style");
    s.id = "eapps-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === "html") node.innerHTML = props[k];
      else if (k === "onclick") node.addEventListener("click", props[k]);
      else if (k === "text") node.textContent = props[k];
      else node.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  function row(app, label, button) {
    return el("div", { class: "eapps-row" }, [
      el("div", {}, [el("b", { text: app.name }), el("p", { text: label })]),
      el("button", { type: "button", "aria-label": button + " " + app.name, html: DOWNLOAD, onclick: function () { download(app); } }),
    ]);
  }

  /** Fills [target] with the update card and the other apps. */
  function mount(target) {
    style();
    var box = el("section", { class: "eapps", "aria-busy": "true" }, [el("p", { text: "Buscando apps…" })]);
    target.appendChild(box);
    Promise.all([catalog(), installed()]).then(function (both) {
      var apps = both[0], me = both[1];
      box.textContent = "";
      box.removeAttribute("aria-busy");
      if (!apps.length) {
        box.appendChild(el("p", { text: "Sin conexión. Las apps recomendadas aparecen cuando haya internet." }));
        return;
      }
      var mine = me && apps.filter(function (a) { return a.id === me.id; })[0];
      if (mine) {
        box.appendChild(el("h2", { text: "Actualización" }));
        var newer = mine.versionCode > me.code;
        box.appendChild(row(mine, newer ? "Versión " + mine.version + " disponible" : "Tienes la última versión", newer ? "Actualizar" : "Volver a descargar"));
      }
      box.appendChild(el("h2", { text: "Más apps nuestras" }));
      apps.forEach(function (a) {
        if (!me || a.id !== me.id) box.appendChild(row(a, a.description, "Descargar"));
      });
    });
    return box;
  }

  /** A dismissible notice when a newer build is published. */
  function notify() {
    if (window.IdiomasApp) return; // that app already shows its own notice
    Promise.all([catalog(), installed()]).then(function (both) {
      var me = both[1];
      var mine = me && both[0].filter(function (a) { return a.id === me.id; })[0];
      if (!mine || mine.versionCode <= me.code || document.querySelector(".eapps-toast")) return;
      style();
      var toast = el("div", { class: "eapps-toast", role: "status" }, [
        el("span", { text: "Hay una versión nueva" }),
        el("button", { type: "button", text: "Actualizar", onclick: function () { download(mine); } }),
        el("button", { type: "button", class: "eapps-x", "aria-label": "Cerrar aviso", html: CLOSE, onclick: function () { toast.remove(); } }),
      ]);
      document.body.appendChild(toast);
    });
  }

  window.EstandarApps = { mount: mount, notify: notify };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", notify);
  else notify();
})();
