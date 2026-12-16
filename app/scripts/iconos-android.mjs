// Convierte iconos Lucide (SVG de trazo) en VectorDrawable de Android para los widgets.
// Salida: android/app/src/main/res/drawable/ic_w_<nombre>.xml (trazo blanco: el color se pone con tint).
// Uso: node scripts/iconos-android.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LUCIDE = path.join(APP, 'node_modules/lucide-static/icons');
const RES = path.join(APP, 'android/app/src/main/res/drawable');
const ICONOS = ['flame', 'check', 'hourglass', 'snowflake', 'play', 'library-big', 'timer', 'circle-dashed', 'arrow-right', 'eye', 'book-open'];

const num = (a, k) => parseFloat((a.match(new RegExp(`\\b${k}="([^"]+)"`)) || [])[1] || 0);
function aPath(tag, a) {
  switch (tag) {
    case 'path': return a.match(/\bd="([^"]+)"/)[1];
    case 'line': return `M${num(a, 'x1')} ${num(a, 'y1')}L${num(a, 'x2')} ${num(a, 'y2')}`;
    case 'polyline': case 'polygon': {
      const p = a.match(/points="([^"]+)"/)[1].trim().split(/[\s,]+/);
      let d = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`;
      return tag === 'polygon' ? d + 'Z' : d;
    }
    case 'circle': {
      const cx = num(a, 'cx'), cy = num(a, 'cy'), r = num(a, 'r');
      return `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;
    }
    case 'rect': {
      const x = num(a, 'x'), y = num(a, 'y'), w = num(a, 'width'), h = num(a, 'height'), r = num(a, 'rx');
      if (!r) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
      return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}` +
        `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    }
  }
  throw new Error('elemento no soportado: ' + tag);
}

for (const n of ICONOS) {
  const svg = fs.readFileSync(path.join(LUCIDE, n + '.svg'), 'utf8');
  const paths = [...svg.matchAll(/<(path|line|polyline|polygon|circle|rect)\b([^>]*)\/?>/g)].map(([, t, a]) =>
    `    <path android:pathData="${aPath(t, a)}" android:strokeColor="#FFFFFFFF" android:strokeWidth="2" ` +
    `android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="#00000000" />`);
  const xml = `<?xml version="1.0" encoding="utf-8"?>\n<!-- Generado desde Lucide (${n}) por scripts/iconos-android.mjs -->\n` +
    `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" ` +
    `android:viewportWidth="24" android:viewportHeight="24">\n${paths.join('\n')}\n</vector>\n`;
  fs.writeFileSync(path.join(RES, `ic_w_${n.replace(/-/g, '_')}.xml`), xml);
}
console.log('Iconos de widget:', ICONOS.join(', '));
