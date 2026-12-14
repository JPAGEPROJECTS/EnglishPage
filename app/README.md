# App Android "Idiomas"

La app envuelve el sitio (la raíz del repo) con Capacitor y añade funciones nativas:

- **Widgets**: *Racha* (2×2: racha de italiano e inglés, ✓ / ⏳ de hoy) y *Resumen* (4×2: racha, semana, congeladores, minutos, repasos, botones Estudiar/Repasar).
- **Notificaciones**: recordatorio diario (hora configurable, solo si no estudiaste), último aviso a las 21:30 si la racha está en riesgo, y celebración de logros (3, 7, 14, 30, 50, 100… días).
- **Voz y micrófono nativos**: `app-native.js` reemplaza `speechSynthesis` y `SpeechRecognition` (el WebView de Android no los trae) por el TextToSpeech y el reconocedor de voz de Android.
- **Sin internet**: las páginas y las fuentes van dentro del APK.
- **Accesos directos** (mantén presionado el ícono): Italiano, English, Inglés en familia, Repasar.
- **Ajustes** (⚙️ en el inicio): recordatorios, notificación de prueba, añadir widgets.

## Compilar

Requiere Node, JDK 21 y el SDK de Android.

```
cd app
npm install
npm run sync                      # copia el sitio a www/ y al proyecto Android
cd android && gradlew.bat assembleRelease
```

El APK queda en `android/app/build/outputs/apk/release/app-release.apk`.
Cada vez que cambies páginas del sitio, vuelve a correr `npm run sync` y compila. Sube `versionCode` en `android/app/build.gradle` para instalar encima.

## Firma

La llave está en `app/keystore/` (no se sube a git). **Guárdala en un lugar seguro**: sin ella no se pueden instalar actualizaciones encima de la app (habría que desinstalar y se perdería el progreso).

## Archivos propios de la app

- `scripts/build-web.mjs` — arma `www/` desde el sitio, inyecta el puente y guarda las fuentes.
- `web-extra/app-native.js` — puente JS ↔ Android (voz, micrófono, progreso).
- `web-extra/app-ajustes.html` — pantalla de ajustes.
- `android/app/src/main/java/com/jpage/idiomas/` — plugin nativo, cálculo de racha, widgets y recordatorios.
