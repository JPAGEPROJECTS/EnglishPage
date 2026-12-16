// Prepara la carpeta www/ de la app a partir del sitio web (la raíz del repo).
// - Copia todas las páginas tal cual (el sitio sigue siendo la fuente única).
// - Inyecta capacitor.js + app-native.js en cada HTML (voz nativa, micrófono, widget, notificaciones).
// - Guarda las fuentes de Google dentro de la app para que funcione sin internet.
// - Cambia sw.js por uno vacío: en la app los archivos ya vienen dentro del APK.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.resolve(APP, '..');
const WWW = path.join(APP, 'www');
const EXCLUIR = new Set(['.git', '.github', '.claude', 'app', 'node_modules', 'descargas', '.gitignore', 'CLAUDE.md', 'README.md']);

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });

function copiar(src, dst) {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (EXCLUIR.has(e.name)) continue;
    const a = path.join(src, e.name), b = path.join(dst, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copiar(a, b); }
    else fs.copyFileSync(a, b);
  }
}
copiar(SITE, WWW);

// Archivos propios de la app
// La versión del APK (fecha de compilación) la pasa scripts/publicar.mjs; vacía en compilaciones de prueba.
const VERSION_APP = process.env.APP_VERSION || '';
for (const f of fs.readdirSync(path.join(APP, 'web-extra'))) {
  const dst = path.join(WWW, f);
  if (f.endsWith('.js')) fs.writeFileSync(dst, fs.readFileSync(path.join(APP, 'web-extra', f), 'utf8').replace('__APP_VERSION__', VERSION_APP));
  else fs.copyFileSync(path.join(APP, 'web-extra', f), dst);
}
fs.copyFileSync(path.join(APP, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(WWW, 'capacitor.js'));
fs.writeFileSync(path.join(WWW, 'sw.js'),
  "// En la app no hace falta caché: todo viene dentro del APK.\n" +
  "self.addEventListener('install', () => self.skipWaiting());\n" +
  "self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.map(c => caches.delete(c)))).then(() => self.registration.unregister())));\n");

// ---------- Fuentes de Google sin internet ----------
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
const fuentes = new Map(); // url original -> ruta local del css (desde www)
async function localizarFuente(url, n) {
  const css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text();
  if (!css.includes('@font-face')) throw new Error('CSS de fuentes inválido');
  fs.mkdirSync(path.join(WWW, 'fonts'), { recursive: true });
  let out = css;
  for (const m of new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)\s'"]+/g) || [])) {
    const nombre = m.split('/').slice(-3).join('-').replace(/[^a-zA-Z0-9._-]/g, '');
    const dst = path.join(WWW, 'fonts', nombre);
    if (!fs.existsSync(dst)) fs.writeFileSync(dst, Buffer.from(await (await fetch(m)).arrayBuffer()));
    out = out.split(m).join(nombre);
  }
  const cssName = `fonts/fonts-${n}.css`;
  fs.writeFileSync(path.join(WWW, cssName), out);
  return cssName;
}

const htmls = [];
(function buscar(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) buscar(p); else if (e.name.endsWith('.html')) htmls.push(p);
  }
})(WWW);

for (const f of htmls) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"/g)) {
    const url = m[1].replace(/&amp;/g, '&');
    if (!fuentes.has(url)) {
      try { fuentes.set(url, await localizarFuente(url, fuentes.size + 1)); }
      catch (e) { console.warn('  (sin internet para fuentes, se dejan en línea)', e.message); fuentes.set(url, null); }
    }
  }
}

let n = 0;
for (const f of htmls) {
  let html = fs.readFileSync(f, 'utf8');
  const rel = path.relative(path.dirname(f), WWW).split(path.sep).join('/');
  const pre = rel ? rel + '/' : '';
  html = html.replace(/href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"/g, (all, u) => {
    const local = fuentes.get(u.replace(/&amp;/g, '&'));
    return local ? `href="${pre}${local}"` : all;
  });
  html = html.replace(/<link rel="preconnect"[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*/g, '');
  const inject = `<script src="${pre}capacitor.js"></script><script src="${pre}app-native.js"></script>`;
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, h => h + '\n' + inject) : inject + html;
  fs.writeFileSync(f, html);
  n++;
}
console.log(`www listo: ${n} páginas, ${[...fuentes.values()].filter(Boolean).length} hojas de fuentes locales.`);
