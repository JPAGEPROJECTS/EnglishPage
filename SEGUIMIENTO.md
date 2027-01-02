# Seguimiento de EnglishPage (Idiomas)

Pendientes y estado de tareas abiertas. Lo más reciente arriba.
Para publicar una versión: `cd app && node scripts/publicar.mjs`, luego commit + push a `origin/main`.

## 02/01/2027 — Oscuro de noche

- Opción en Ajustes, Apariencia (en la web, al final del inicio). Apagada de fábrica; de 20:00 a 6:00, horas editables.
- Lógica web en `noche.js` (toda página nueva debe cargarlo al final del `<head>`); en Android, `Noche.java` para barras y widgets.
- Los widgets usan copias `*_noche` generadas por `app/scripts/noche-android.mjs` (lo corre `publicar.mjs`; no editarlas a mano).
- APK versionCode 8 compilado, sin publicar. Pendiente: commit + push y probar en el teléfono (barras, widgets, alarmas).

## Hecho el 2026-12-24: entrenamiento diario (English e Italiano)

- [x] `english/train.html` e `italiano/allenamento.html`, con motor común en `juego/`.
- [x] Sesión diaria adaptativa (repaso, errores y contenido nuevo) con 9 tipos de ejercicio.
- [x] XP, niveles, meta diaria, 3 misiones con cofre, combos, logros y semana contra ti mismo.
- [x] Camino de unidades con 3 coronas, cuaderno de errores, contrarreloj y solo oído.
- [x] Laboratorio de pronunciación y conversaciones (8 en inglés, 6 en italiano).
- [x] Probado en Chrome sin interfaz a 390x844.
- [ ] Probar en el teléfono la voz y el micrófono dentro de la app (la nota de pronunciación no se ha probado con voz real).
- [ ] Revisar las frases de las conversaciones (redactadas por Claude).
- [ ] Posible siguiente paso: mostrar XP y meta del día en los widgets.

## Hecho el 2026-12-16

- [x] Rediseño sin emojis: iconos Lucide en sprite (`icons/iconos.js`, generado por `app/scripts/iconos.mjs`), hub nuevo "papel cálido con tinta terracota", tokens y modo oscuro en Family, Italiano y English.
- [x] Descarga y actualización de la app como en ProDo: `descargas/Idiomas.apk` + `descargas/version.json`; aviso de actualización en el inicio y en Ajustes.
- [x] Widgets Racha y Resumen rehechos (tema claro/oscuro). Arreglo: `<View>` no está permitido en widgets, se cambió por `FrameLayout`.
- [x] Widget nuevo **Palabras por repasar** (4×2): palabra pendiente; al tocar, significado + ejemplo; botones Siguiente y Repasar. Sin pendientes: "Palabra del día".
- [x] Avisos insistentes: si no has hecho la racha, notificación con frases meme cada N horas (1, 2, 3, 4 o 6; por defecto 3). Silencio de 23:00 a 8:00. Se configura en Ajustes, Recordatorios.

## Pendiente

- [ ] Probar en el teléfono los tres widgets (Racha, Resumen, Palabras) y los avisos insistentes: nada de esto se ha visto en un dispositivo real.
- [ ] Instalar una vez la APK nueva desde la web (la versión vieja no tenía el buscador de actualizaciones). Si un widget queda en blanco, quitarlo y volver a ponerlo.
- [ ] Revisar si el aviso insistente llega a la hora en teléfonos con ahorro de batería agresivo (sin permiso de alarmas exactas usa alarmas inexactas, con hasta 15 min de margen).

## 28/12/2026 — Racha visual, avisos nuevos y estándar de apps

- Semana de lunes a domingo con checks: inicio, estadísticas de cada curso, widgets y notificaciones.
- Llama rellena: gris si falta hoy; naranja, roja (7 días) u oro (30 días).
- Metas y medallas (3 a 365 días) y celebración con la primera actividad del día.
- El protector de racha son los congeladores que ya existían (máximo 2).
- Avisos con llama, racha y semana; tono a elegir en Ajustes (amable, motivador, estricto, con memes). Por defecto: motivador.
- Botón de actualizar y "Más apps nuestras" (`estandar-apps.js`, ver `C:/JPROJECTS/ESTANDAR_APK.md`).

Publicado en GitHub Pages. Pendiente: probar en el S25.
