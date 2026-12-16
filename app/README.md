# App Android "Idiomas"

La app envuelve el sitio (la raíz del repo) con Capacitor y añade funciones nativas:

- **Widgets**: *Racha* (2×2: racha de italiano e inglés y estado de hoy) y *Resumen* (4×2: racha, últimos 7 días, congeladores, minutos, repasos y botones Estudiar / Repasar). Iconos vectoriales, sin emojis.
- **Notificaciones**: recordatorio diario (hora configurable, solo si no estudiaste), último aviso a las 21:30 si la racha está en riesgo, y celebración de logros (3, 7, 14, 30, 50, 100… días).
- **Voz y micrófono nativos**: `app-native.js` reemplaza `speechSynthesis` y `SpeechRecognition` (el WebView de Android no los trae) por el TextToSpeech y el reconocedor de voz de Android.
- **Sin internet**: las páginas, las fuentes y los iconos van dentro del APK.
- **Actualizaciones**: la app compara su versión con `descargas/version.json` de la web y, si hay una nueva, muestra el aviso "Actualizar" en el inicio (y en Ajustes). Descarga `descargas/Idiomas.apk` en el navegador y se instala encima conservando el progreso.
- **Accesos directos** (mantén presionado el ícono): Italiano, English, Inglés en familia, Repasar.
- **Ajustes** (engranaje en el inicio): actualizaciones, recordatorios, notificación de prueba, añadir widgets.

## Publicar una versión nueva

Requiere Node, JDK 21 y el SDK de Android.

```
cd app
npm install
npm run publicar      # sube versionCode, arma www/, compila y firma el APK
cd ..
git add -A && git commit -m "..." && git push
```

`npm run publicar` deja el APK en `descargas/Idiomas.apk` (botón "Descargar app para Android" del inicio) y en `app/dist/`, y escribe `descargas/version.json` con la versión (fecha de compilación UTC). Al hacer push, GitHub Pages lo publica y las apps instaladas ven el aviso de actualización.

Solo para probar sin publicar: `npm run sync` y `cd android && gradlew.bat assembleRelease`.

## Iconos (sin emojis)

Las páginas no muestran emojis: `icons/iconos.js` trae un sprite de iconos [Lucide](https://lucide.dev) (licencia ISC) y cambia cualquier emoji por su icono, también el contenido que generan los `.js` de datos (el emoji queda en un `<desc>` invisible para no romper los ejercicios).

- `scripts/iconos.mjs` — mapa emoji → icono y generador de `icons/iconos.js`. Si un emoji nuevo no tiene icono, se quita: añádelo al `MAPA`.
- `scripts/aplicar-iconos.mjs` — inserta `iconos.js` en cada página y cambia los emojis del HTML estático.
- `scripts/iconos-android.mjs` — convierte iconos Lucide en VectorDrawable para los widgets.
- `npm run iconos` corre los tres.

## Firma

La llave está en `app/keystore/` (no se sube a git). **Guárdala en un lugar seguro**: sin ella no se pueden instalar actualizaciones encima de la app (habría que desinstalar y se perdería el progreso).

## Archivos propios de la app

- `scripts/build-web.mjs` — arma `www/` desde el sitio, inyecta el puente y la versión, y guarda las fuentes.
- `scripts/publicar.mjs` — versión, compilación firmada y copia a `descargas/`.
- `web-extra/app-native.js` — puente JS ↔ Android (voz, micrófono, progreso, actualizaciones).
- `web-extra/app-ajustes.html` — pantalla de ajustes.
- `android/app/src/main/java/com/jpage/idiomas/` — plugin nativo, cálculo de racha, widgets y recordatorios.
