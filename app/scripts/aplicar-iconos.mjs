// Recorre las páginas del sitio y:
// 1. Inserta <script src=".../icons/iconos.js"> en el <head> (si no está).
// 2. Cambia los emojis del HTML estático por su icono SVG (los de <script> los convierte iconos.js al vuelo).
// Es idempotente: se puede volver a correr.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAPA, PUNTOS } from './iconos.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.resolve(APP, '..');
const EXCLUIR = new Set(['.git', '.github', '.claude', 'app', 'node_modules']);
const RE = /\p{RI}\p{RI}|[0-9#*]️?⃣|\u{1F51F}|\p{Extended_Pictographic}(?:️|\p{EMod})?(?:‍\p{Extended_Pictographic}(?:️|\p{EMod})?)*/gu;
const BANDERAS = new Set(['IT', 'GB', 'US', 'ES', 'PA']);

function icono(e) {
  const k = e.replace(/️/g, '').replace(/\p{EMod}/gu, '');
  const cp = [...k];
  if (cp.length === 2 && /\p{RI}/u.test(cp[0])) {
    const cod = cp.map(c => String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 65)).join('');
    return BANDERAS.has(cod) ? `<svg class="ico ico-flag" viewBox="0 0 24 16" aria-hidden="true"><use href="#f-${cod}"></use></svg>` : '';
  }
  if (k === '\u{1F51F}') return '<span class="ico-num">10</span>';
  if (/⃣$/.test(k)) return `<span class="ico-num">${k[0]}</span>`;
  if (PUNTOS[k]) return `<svg class="ico ico-dot" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="${PUNTOS[k]}"></circle></svg>`;
  const n = MAPA[k] || MAPA[k.split('‍')[0]];
  return n ? `<svg class="ico" aria-hidden="true"><use href="#i-${n}"></use></svg>` : '';
}
const quitar = s => s.replace(RE, '').replace(/ {2,}/g, ' ');

const htmls = [];
(function buscar(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (EXCLUIR.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) buscar(p); else if (e.name.endsWith('.html')) htmls.push(p);
  }
})(SITE);

let total = 0;
for (const f of htmls) {
  let html = fs.readFileSync(f, 'utf8');
  const antes = html;
  const rel = path.relative(path.dirname(f), SITE).split(path.sep).join('/');
  const src = (rel ? rel + '/' : '') + 'icons/iconos.js';
  if (!html.includes('icons/iconos.js') && /<head[^>]*>/i.test(html)) {
    html = html.replace(/<meta charset="[^"]*">/i, m => `${m}\n<script src="${src}"></script>`);
    if (!html.includes('icons/iconos.js')) html = html.replace(/<head[^>]*>/i, h => `${h}\n<script src="${src}"></script>`);
  }
  // Partes: bloques que no se tocan, etiquetas (solo atributos) y texto
  const partes = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<title>[\s\S]*?<\/title>|<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->|<[^>]+>)/i);
  let n = 0;
  html = partes.map((p, i) => {
    if (i % 2 === 0) return p.replace(RE, e => { n++; return icono(e); });
    if (/^<title>/i.test(p)) return quitar(p);
    if (/^<(script|style|svg|!--)/i.test(p)) return p;
    return p.replace(/(\s(?:title|aria-label|placeholder|alt|content)=")([^"]*)"/g, (all, a, v) => a + quitar(v).trim() + '"');
  }).join('');
  total += n;
  if (html !== antes) { fs.writeFileSync(f, html); console.log(`${path.relative(SITE, f)}: ${n} emojis`); }
}
console.log(`Listo: ${htmls.length} páginas, ${total} emojis cambiados en el HTML estático.`);
