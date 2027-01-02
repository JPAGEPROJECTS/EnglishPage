// Variantes "de noche" de los widgets: el lanzador resuelve values/values-night según el sistema, así que
// para "Oscuro de noche" se generan copias que usan siempre los colores oscuros (wn_*).
// Salida: values/colors_widget_noche.xml, drawable/*_noche.xml y layout/widget_*_noche.xml (no editar a mano).
// Uso: node scripts/noche-android.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RES = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'android/app/src/main/res');
const AVISO = '<!-- Generado por scripts/noche-android.mjs: no editar a mano. -->';

const oscuros = fs.readFileSync(path.join(RES, 'values-night/colors_widget.xml'), 'utf8');
const colores = [...oscuros.matchAll(/<color name="w_(\w+)">([^<]+)<\/color>/g)]
  .map(m => `    <color name="wn_${m[1]}">${m[2]}</color>`);
fs.writeFileSync(path.join(RES, 'values/colors_widget_noche.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n${AVISO}\n<resources>\n${colores.join('\n')}\n</resources>\n`);

const leer = (dir, f) => fs.readFileSync(path.join(RES, dir, f), 'utf8');
const originales = dir => fs.readdirSync(path.join(RES, dir)).filter(f => f.endsWith('.xml') && !f.endsWith('_noche.xml'));
const dibujos = originales('drawable').filter(f => leer('drawable', f).includes('@color/w_')).map(f => f.slice(0, -4));

function convertir(dir, f) {
  let x = leer(dir, f).replace(/@color\/w_/g, '@color/wn_');
  for (const d of dibujos) x = x.replace(new RegExp(`@drawable/${d}(?![\\w])`, 'g'), `@drawable/${d}_noche`);
  x = x.replace(/^(<\?xml[^>]*\?>)?/, m => `${m}\n${AVISO}\n`).replace(/^\n/, '');
  fs.writeFileSync(path.join(RES, dir, f.replace(/\.xml$/, '_noche.xml')), x);
}
dibujos.forEach(d => convertir('drawable', d + '.xml'));
const layouts = originales('layout').filter(f => f.startsWith('widget_'));
layouts.forEach(f => convertir('layout', f));
console.log(`Noche: ${colores.length} colores, ${dibujos.length} dibujos y ${layouts.length} widgets.`);
