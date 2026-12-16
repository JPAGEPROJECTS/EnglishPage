# Seguimiento de EnglishPage (Idiomas)

Pendientes y estado de tareas abiertas. Lo más reciente arriba.
Para publicar una versión: `cd app && node scripts/publicar.mjs`, luego commit + push a `origin/main`.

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
