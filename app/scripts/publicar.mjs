// Compila el APK firmado y lo deja listo para publicar en la web (GitHub Pages):
//   descargas/Idiomas.apk   → botón "Descargar app para Android" del inicio
//   descargas/version.json  → la app lo consulta para avisar de actualizaciones
// Después: git add -A && git commit && git push (Pages publica solo).
// Uso: cd app && npm run publicar
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.resolve(APP, '..');
const WIN = process.platform === 'win32';
const correr = (cmd, opts = {}) => { console.log(`\n> ${cmd}`); execSync(cmd, { stdio: 'inherit', cwd: APP, ...opts }); };

// 1. Versión = fecha de compilación (UTC), p. ej. 202612151830. Se compara como texto.
const d = new Date();
const z = n => String(n).padStart(2, '0');
const version = `${d.getUTCFullYear()}${z(d.getUTCMonth() + 1)}${z(d.getUTCDate())}${z(d.getUTCHours())}${z(d.getUTCMinutes())}`;

// 2. Sube versionCode (Android solo instala encima si es mayor) y pone versionName legible
const gradle = path.join(APP, 'android/app/build.gradle');
let g = fs.readFileSync(gradle, 'utf8');
const code = Number((g.match(/versionCode (\d+)/) || [])[1] || 0) + 1;
g = g.replace(/versionCode \d+/, `versionCode ${code}`).replace(/versionName "[^"]*"/, `versionName "${version}"`);
fs.writeFileSync(gradle, g);
console.log(`Versión ${version} (versionCode ${code})`);

// 3. Iconos, sitio → www y proyecto Android
correr('node scripts/iconos.mjs');
correr('node scripts/iconos-android.mjs');
correr('node scripts/noche-android.mjs');
correr('node scripts/noche.test.mjs');
correr('node scripts/build-web.mjs', { env: { ...process.env, APP_VERSION: version } });
correr('npx cap sync android');

// 4. Gradle (Capacitor 9 necesita JDK 21)
const jdk = process.env.JAVA_HOME_APK || [
  'C:/Program Files/Java/jdk-21.0.10', 'C:/Program Files/Java/jdk-21', 'C:/Program Files/Android/Android Studio/jbr',
  '/usr/lib/jvm/java-21-openjdk', '/usr/lib/jvm/java-21-openjdk-amd64',
].find(c => fs.existsSync(c));
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || path.join(process.env.LOCALAPPDATA || os.homedir(), 'Android', 'Sdk');
correr(`${WIN ? '.\\gradlew.bat' : './gradlew'} assembleRelease --no-daemon`, {
  cwd: path.join(APP, 'android'),
  env: { ...process.env, ...(jdk ? { JAVA_HOME: jdk } : {}), ANDROID_HOME: sdk },
});

// 5. Copias: entregable local y descarga de la web
const apk = path.join(APP, 'android/app/build/outputs/apk/release/app-release.apk');
if (!fs.existsSync(apk)) throw new Error('No se generó el APK firmado (¿falta app/keystore/keystore.properties?)');
fs.mkdirSync(path.join(APP, 'dist'), { recursive: true });
fs.copyFileSync(apk, path.join(APP, 'dist/Idiomas.apk'));
fs.mkdirSync(path.join(SITE, 'descargas'), { recursive: true });
fs.copyFileSync(apk, path.join(SITE, 'descargas/Idiomas.apk'));
fs.writeFileSync(path.join(SITE, 'descargas/version.json'), JSON.stringify({ version, versionCode: code }) + '\n');
const mb = (fs.statSync(apk).size / 1048576).toFixed(1);
console.log(`\nAPK listo (${mb} MB): descargas/Idiomas.apk y app/dist/Idiomas.apk — versión ${version}.`);
console.log('Falta: commit + push para que GitHub Pages publique la descarga.');
