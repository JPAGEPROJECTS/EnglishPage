// Genera icons/iconos.js: sprite de iconos Lucide (solo los que se usan) + mapa emoji → icono.
// Las páginas no muestran emojis: iconos.js los cambia por SVG al vuelo (también en el contenido
// que generan los .js de datos) y aplicar-iconos.mjs los cambia en el HTML estático.
// Uso: node scripts/iconos.mjs   (después de cambiar MAPA)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.resolve(APP, '..');
const LUCIDE = path.join(APP, 'node_modules/lucide-static/icons');

// emoji (sin FE0F) → nombre de icono Lucide
export const MAPA = {
  '▶': 'play', '🔊': 'volume-2', '💡': 'lightbulb', '⏱': 'timer', '🗣': 'speech', '🎮': 'gamepad-2',
  '📖': 'book-open', '🔥': 'flame', '❄': 'snowflake', '🎭': 'drama', '🎤': 'mic', '🏠': 'house',
  '🎉': 'party-popper', '🔁': 'repeat', '📚': 'library-big', '❓': 'circle-help', '🧩': 'puzzle',
  '🔗': 'link', '📝': 'notebook-pen', '📅': 'calendar', '🌟': 'sparkles', '💼': 'briefcase',
  '🎓': 'graduation-cap', '🧠': 'brain', '🎧': 'headphones', '🏆': 'trophy', '❤': 'heart',
  '🎂': 'cake', '🎨': 'palette', '🎯': 'target', '🧱': 'blocks', '🧒': 'baby', '🤝': 'handshake',
  '👀': 'eye', '🏷': 'tag', '✍': 'pen-line', '🍳': 'egg-fried', '📰': 'newspaper', '👤': 'user',
  '🚫': 'ban', '✅': 'circle-check', '📱': 'smartphone', '🍽': 'utensils', '📺': 'tv', '🔍': 'search',
  '⏰': 'alarm-clock', '🧑': 'user', '🕐': 'clock', '👕': 'shirt', '🎬': 'clapperboard', '⚽': 'goal',
  '⏳': 'hourglass', '🙈': 'eye-off', '✏': 'pencil', '👋': 'hand', '😄': 'laugh', '🏃': 'footprints',
  '👩': 'user-round', '📍': 'map-pin', '🗺': 'map', '🛒': 'shopping-cart', '🗓': 'calendar-days',
  '🎵': 'music', '🃏': 'layers', '✨': 'sparkles', '⚠': 'triangle-alert', '💬': 'message-circle',
  '⭐': 'star', '😊': 'smile', '🙋': 'hand', '📞': 'phone', '👨': 'user', '👪': 'users',
  '📸': 'camera', '🌳': 'tree-deciduous', '⬆': 'arrow-up', '🧹': 'brush', '🧾': 'receipt',
  '🏖': 'tree-palm', '🔄': 'refresh-cw', '🧰': 'wrench', '🚀': 'rocket', '🚶': 'footprints',
  '📊': 'chart-column', '📘': 'book', '↔': 'arrow-left-right', '⏹': 'square',
  '👨‍👩‍👦‍👦': 'users', '☀': 'sun', '🌙': 'moon', '🙏': 'heart-handshake', '🔢': 'hash', '🍎': 'apple',
  '👦': 'user-round', '🤔': 'message-circle-question', '🛏': 'bed', '🏡': 'house', '💯': 'badge-check',
  '📆': 'calendar-range', '🥇': 'medal', '🐶': 'dog', '🔑': 'key-round', '🪞': 'scan-face', '😴': 'bed-double',
  '😋': 'smile-plus', '🚌': 'bus', '🛍': 'shopping-bag', '👩‍🏫': 'presentation', '✈': 'plane',
  '🧭': 'compass', '📧': 'mail', '🔧': 'wrench', '💭': 'cloud', '🌦': 'cloud-sun-rain', '💪': 'biceps-flexed',
  '👨‍👩': 'users', '🔜': 'fast-forward', '😎': 'glasses', '🌍': 'globe', '🚗': 'car', '🌈': 'rainbow',
  '👧': 'user-round', '👵': 'user-round', '👴': 'user', '👶': 'baby', '👉': 'pointer', '👨‍👦': 'users',
  '🛋': 'sofa', '🚿': 'shower-head', '🧊': 'snowflake', '💵': 'banknote', '➕': 'plus', '➖': 'minus',
  '🌸': 'flower', '🍂': 'leaf', '🏅': 'medal', '🧍': 'person-standing', '🥈': 'medal', '💎': 'gem',
  '🌅': 'sunrise', '⏪': 'rewind', '😠': 'angry', '👨‍👩‍👦': 'users', '🍗': 'drumstick', '☕': 'coffee',
  '👔': 'shirt', '👟': 'footprints', '🧦': 'shirt', '📏': 'ruler', '👮': 'shield', '🎒': 'backpack',
  '🏢': 'building-2', '💰': 'piggy-bank', '🏥': 'hospital', '🥤': 'cup-soda', '📷': 'camera',
  '🔮': 'wand-sparkles', '🔔': 'bell', '⚙': 'settings', '👂': 'ear', '👆': 'pointer', '👏': 'thumbs-up',
  '🤓': 'glasses', '🌤': 'cloud-sun', '🌆': 'sunset', '🙂': 'smile', '😅': 'laugh', '🏐': 'volleyball',
  '🖐': 'hand', '👨‍👩‍👧‍👦': 'users', '👩‍🦱': 'user-round', '👨‍🦱': 'user', '🚪': 'door-open',
  '🪟': 'app-window', '🪑': 'armchair', '⬇': 'arrow-down', '🎱': 'circle-dot', '💘': 'heart',
  '🌱': 'sprout', '🌷': 'flower-2', '🌻': 'flower', '🎃': 'ghost', '🍁': 'leaf', '🎄': 'tree-pine',
  '🎈': 'party-popper', '😃': 'smile', '🌞': 'sun', '🤗': 'heart-handshake', '🐢': 'turtle', '🟰': 'equal',
  '🌊': 'waves', '🍷': 'wine', '🖍': 'highlighter', '💑': 'users', '🧑‍🤝‍🧑': 'users', '👫': 'users',
  '🪜': 'trending-up', '🧺': 'shopping-basket', '🛁': 'bath', '🗑': 'trash-2', '🪙': 'coins',
  '💳': 'credit-card', '🌇': 'sunset', '🥉': 'medal', '😢': 'frown', '🥵': 'thermometer-sun',
  '🤒': 'thermometer', '😰': 'frown', '⏭': 'skip-forward', '⏮': 'skip-back', '🪥': 'sparkle',
  '🥣': 'soup', '🍲': 'soup', '🍔': 'sandwich', '🍞': 'croissant', '🥚': 'egg', '🐟': 'fish',
  '🍚': 'wheat', '🫘': 'bean', '🥗': 'salad', '🍌': 'banana', '🥛': 'milk', '🧃': 'cup-soda',
  '💧': 'droplet', '🍰': 'cake-slice', '🍕': 'pizza', '🤢': 'frown', '👅': 'smile-plus', '📋': 'clipboard',
  '👖': 'shirt', '🩳': 'shirt', '👗': 'shirt', '👞': 'footprints', '🧥': 'shirt', '🧢': 'hard-hat',
  '👜': 'shopping-bag', '👈': 'pointer', '👍': 'thumbs-up', '👨‍⚕': 'stethoscope', '👩‍⚕': 'stethoscope',
  '👨‍🍳': 'chef-hat', '🚕': 'car-taxi-front', '💻': 'laptop', '👮‍♂': 'shield', '🧑‍🔧': 'wrench',
  '🧑‍💼': 'briefcase', '🕵': 'search', '🏙': 'building-2', '🏫': 'school', '🏦': 'landmark', '💊': 'pill',
  '⛪': 'church', '🚏': 'signpost', '🏬': 'store', '⬅': 'arrow-left', '➡': 'arrow-right',
  '🤸': 'person-standing', '🎸': 'guitar', '🏊': 'waves', '🚴': 'bike', '💃': 'music', '🔂': 'repeat-1',
  '📔': 'notebook', '🎆': 'sparkles', '🤞': 'clover', '🌧': 'cloud-rain', '🐕': 'dog', '🛌': 'bed-double',
  '🧂': 'cooking-pot', '🧈': 'cooking-pot', '🥄': 'utensils', '🌶': 'flame', '🧣': 'shirt', '🩲': 'shirt',
  '🩱': 'shirt', '🧤': 'hand', '🎽': 'shirt', '💸': 'banknote', '🦺': 'hard-hat', '🚦': 'traffic-cone',
  '🌉': 'landmark', '⛽': 'fuel', '🏟': 'landmark', '📮': 'mailbox', '♟': 'crown', '🏀': 'circle-dot',
  '🎣': 'fish', '🏕': 'tent', '🎁': 'gift', '🙌': 'hand', '⌛': 'hourglass', 'ℹ': 'info', '🔤': 'type',
  '🧗': 'mountain', '🛠': 'hammer', '🤖': 'bot', '🔬': 'microscope', '🌎': 'globe', '🔀': 'shuffle',
  '↗': 'arrow-up-right', '↘': 'arrow-down-right', '⏩': 'fast-forward', '✋': 'hand', '🏁': 'flag',
  '🔼': 'chevron-up', '🍿': 'popcorn', '📻': 'radio', '🦉': 'bird', '🎩': 'wand-sparkles', '📕': 'book',
  '🤬': 'angry', '🧸': 'toy-brick', '😉': 'smile', '🤌': 'hand', '😤': 'angry', '🙄': 'meh',
  '🍝': 'utensils', '🩺': 'stethoscope', '💶': 'euro', '🐱': 'cat', '⚡': 'zap', '📌': 'pin',
  '🕒': 'clock', '✔': 'check', '✖': 'x', '❌': 'circle-x', '⬜': 'square', '📣': 'megaphone',
  '🎲': 'dices', '🔒': 'lock', '🔓': 'lock-open', '🏳': 'flag', '🧪': 'flask-conical', '🎙': 'mic',
  '📈': 'trending-up', '📉': 'trending-down', '🕹': 'gamepad-2', '🧘': 'person-standing', '💤': 'bed-double',
};

// Puntos de color (vocabulario de colores, semáforos)
export const PUNTOS = {
  '🔴': '#d64545', '🟢': '#2f9e5b', '🟡': '#e6b422', '🔵': '#2f6fd6', '🟠': '#e8742a', '🟣': '#8a4fc7',
  '🩷': '#e87aa8', '⚫': '#1d1d1d', '⚪': '#f2f2f2', '🟤': '#8a5a3b', '🩶': '#9a9a9a', '🌑': '#2b2b33',
};

// Banderas dibujadas (viewBox 0 0 24 16)
const BANDERAS = {
  IT: '<rect width="8" height="16" fill="#1f8a4c"/><rect x="8" width="8" height="16" fill="#f4f1ea"/><rect x="16" width="8" height="16" fill="#cd2b37"/>',
  GB: '<rect width="24" height="16" fill="#1f3f8f"/><path d="M0 0L24 16M24 0L0 16" stroke="#f4f1ea" stroke-width="3.2"/><path d="M0 0L24 16M24 0L0 16" stroke="#c8102e" stroke-width="1.2"/><path d="M12 0V16M0 8H24" stroke="#f4f1ea" stroke-width="5"/><path d="M12 0V16M0 8H24" stroke="#c8102e" stroke-width="2.6"/>',
  US: '<rect width="24" height="16" fill="#f4f1ea"/><path d="M0 1.23h24M0 3.69h24M0 6.15h24M0 8.62h24M0 11.08h24M0 13.54h24" stroke="#b22234" stroke-width="1.23"/><path d="M0 16h24" stroke="#b22234" stroke-width="1.23"/><rect width="10.5" height="8.6" fill="#2b3a7a"/>',
  ES: '<rect width="24" height="16" fill="#c60b1e"/><rect y="4" width="24" height="8" fill="#ffc400"/>',
  PA: '<rect width="24" height="16" fill="#f4f1ea"/><rect x="12" width="12" height="8" fill="#d21034"/><rect y="8" width="12" height="8" fill="#005293"/><circle cx="6" cy="4" r="1.8" fill="#005293"/><circle cx="18" cy="12" r="1.8" fill="#d21034"/>',
};

// Iconos que usan las propias páginas aunque no vengan de un emoji
const EXTRA = ['download', 'x', 'check', 'arrow-left', 'arrow-right', 'chevron-right', 'settings', 'refresh-cw',
  'smartphone', 'flame', 'snowflake', 'timer', 'library-big', 'bell', 'layout-grid', 'info', 'circle-check',
  'triangle-alert', 'share', 'square-plus', 'languages', 'volume-2', 'mic', 'play', 'book-open',
  'dumbbell', 'turtle', 'gift', 'lock', 'rotate-ccw', 'crown', 'ear', 'message-circle', 'target', 'zap', 'star', 'trophy', 'medal', 'brain',
  'sparkles', 'lightbulb', 'party-popper', 'briefcase', 'utensils', 'plane', 'stethoscope', 'users', 'phone', 'banknote', 'coffee', 'bed-double', 'signpost', 'pill'];

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const nombres = [...new Set([...Object.values(MAPA), ...EXTRA])].sort();
  const faltan = nombres.filter(n => !fs.existsSync(path.join(LUCIDE, n + '.svg')));
  if (faltan.length) { console.error('Iconos que no existen en Lucide:', faltan.join(', ')); process.exit(1); }
  const simbolos = nombres.map(n => {
    const svg = fs.readFileSync(path.join(LUCIDE, n + '.svg'), 'utf8');
    const cuerpo = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
      .replace(/\s*\n\s*/g, '').replace(/\s+\/>/g, '/>');
    return `<symbol id="i-${n}" viewBox="0 0 24 24">${cuerpo}</symbol>`;
  }).join('') + Object.entries(BANDERAS).map(([k, v]) => `<symbol id="f-${k}" viewBox="0 0 24 16">${v}</symbol>`).join('');

  const plantilla = fs.readFileSync(path.join(APP, 'scripts/iconos.plantilla.js'), 'utf8');
  const salida = plantilla
    .replace('/*SPRITE*/', JSON.stringify(simbolos))
    .replace('/*MAPA*/', JSON.stringify(MAPA))
    .replace('/*PUNTOS*/', JSON.stringify(PUNTOS));
  fs.writeFileSync(path.join(SITE, 'icons/iconos.js'), salida);
  console.log(`icons/iconos.js: ${nombres.length} iconos, ${Object.keys(BANDERAS).length} banderas, ${(salida.length / 1024).toFixed(1)} KB`);
}
