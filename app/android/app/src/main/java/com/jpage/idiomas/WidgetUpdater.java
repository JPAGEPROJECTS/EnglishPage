package com.jpage.idiomas;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** Dibuja los dos widgets (racha pequeño y resumen grande) con los datos de Stats. */
public class WidgetUpdater {

    public static PendingIntent abrir(Context ctx, String ruta, int code) {
        Intent i = new Intent(ctx, MainActivity.class)
            .setAction(Intent.ACTION_VIEW)
            .putExtra(MainActivity.EXTRA_RUTA, ruta)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void actualizarTodo(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        Stats s = Stats.cargar(ctx);
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, WidgetSmall.class))) m.updateAppWidget(id, pequeno(ctx, s));
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, WidgetWide.class))) m.updateAppWidget(id, grande(ctx, s));
        WidgetWords.actualizar(ctx);
    }

    // Colores de res/values(-night)/colors_widget.xml: siguen el tema claro/oscuro del teléfono.
    // Con "Oscuro de noche" activo se usan las variantes *_noche (ver scripts/noche-android.mjs).
    static int OK, AVISO, TENUE;
    static boolean NOCHE;
    static void colores(Context ctx) {
        NOCHE = Noche.activa(ctx);
        OK = ctx.getColor(NOCHE ? R.color.wn_ok : R.color.w_ok);
        AVISO = ctx.getColor(NOCHE ? R.color.wn_warn : R.color.w_warn);
        TENUE = ctx.getColor(NOCHE ? R.color.wn_muted : R.color.w_muted);
    }
    static final int[] DIAS_IT = { R.id.it_d0, R.id.it_d1, R.id.it_d2, R.id.it_d3, R.id.it_d4, R.id.it_d5, R.id.it_d6 };
    static final int[] DIAS_ENG = { R.id.eng_d0, R.id.eng_d1, R.id.eng_d2, R.id.eng_d3, R.id.eng_d4, R.id.eng_d5, R.id.eng_d6 };

    static String estado(Stats.Curso c) {
        if (!c.empezado) return "Empieza hoy";
        if (c.hoyActivo) return "Listo";
        return c.racha > 0 ? "Falta hoy" : "Nueva racha";
    }

    /** Pinta el estado de hoy (icono + texto + color) de un curso en el widget grande. */
    static void estado(RemoteViews v, int ico, int txt, Stats.Curso c) {
        int color = c.hoyActivo ? OK : (c.racha > 0 ? AVISO : TENUE);
        v.setImageViewResource(ico, c.hoyActivo ? R.drawable.ic_w_check : (c.racha > 0 ? R.drawable.ic_w_hourglass : R.drawable.ic_w_circle_dashed));
        v.setInt(ico, "setColorFilter", color);
        v.setTextViewText(txt, estado(c));
        v.setTextColor(txt, color);
    }

    static final int[] DIAS_TOTAL = { R.id.t_d0, R.id.t_d1, R.id.t_d2, R.id.t_d3, R.id.t_d4, R.id.t_d5, R.id.t_d6 };
    static final int[] DIBUJO = { R.drawable.w_day_missed, R.drawable.w_day_done, R.drawable.w_day_frozen, R.drawable.w_day_today, R.drawable.w_day_future };
    static final int[] DIBUJO_NOCHE = { R.drawable.w_day_missed_noche, R.drawable.w_day_done_noche, R.drawable.w_day_frozen_noche,
        R.drawable.w_day_today_noche, R.drawable.w_day_future_noche };

    /** Semana de lunes a domingo, de izquierda a derecha. */
    static void semana(RemoteViews v, int[] ids, int[] dias) { semana(v, ids, dias, false); }

    static void semana(RemoteViews v, int[] ids, int[] dias, boolean noche) {
        for (int i = 0; i < 7; i++) v.setImageViewResource(ids[i], (noche ? DIBUJO_NOCHE : DIBUJO)[dias[i]]);
    }

    /** Gris mientras falte hoy; naranja, rojo u oro según lo larga que sea la racha. */
    static int colorLlama(int racha, boolean hecha) {
        return !hecha ? R.color.w_flame_off : racha >= 30 ? R.color.w_flame_gold : racha >= 7 ? R.color.w_flame_hot : R.color.w_flame;
    }

    static void llama(Context ctx, RemoteViews v, int id, Stats.Curso c) {
        int color = colorLlama(c.racha, c.hoyActivo);
        if (NOCHE) color = color == R.color.w_flame_off ? R.color.wn_flame_off : color == R.color.w_flame_gold ? R.color.wn_flame_gold
            : color == R.color.w_flame_hot ? R.color.wn_flame_hot : R.color.wn_flame;
        v.setInt(id, "setColorFilter", ctx.getColor(color));
    }

    static String extra(Stats.Curso c) {
        String hielo = c.congeladores == 0 ? "sin congeladores" : c.congeladores + (c.congeladores == 1 ? " congelador" : " congeladores");
        return hielo + "  ·  " + c.minutosHoy + " min";
    }

    /** Muestra el icono de estado del widget pequeño: check si ya estudiaste, reloj de arena si falta. */
    static void marca(RemoteViews v, int id, Stats.Curso c) {
        if (c.hoyActivo || c.racha > 0) {
            v.setViewVisibility(id, android.view.View.VISIBLE);
            v.setImageViewResource(id, c.hoyActivo ? R.drawable.ic_w_check : R.drawable.ic_w_hourglass);
            v.setInt(id, "setColorFilter", c.hoyActivo ? OK : AVISO);
        } else v.setViewVisibility(id, android.view.View.INVISIBLE);
    }

    static RemoteViews pequeno(Context ctx, Stats s) {
        colores(ctx);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), NOCHE ? R.layout.widget_small_noche : R.layout.widget_small);
        v.setTextViewText(R.id.it_racha, String.valueOf(s.it.racha));
        v.setTextViewText(R.id.eng_racha, String.valueOf(s.eng.racha));
        marca(v, R.id.it_estado, s.it);
        marca(v, R.id.eng_estado, s.eng);
        llama(ctx, v, R.id.it_llama, s.it);
        llama(ctx, v, R.id.eng_llama, s.eng);
        semana(v, DIAS_TOTAL, s.semanaTotal(), NOCHE);
        boolean riesgo = s.rachaEnRiesgo();
        v.setTextViewText(R.id.pie, riesgo ? "Estudia hoy para no perderla" : s.algoHoy() ? s.minutosHoy() + " min hoy" : "Empieza hoy");
        v.setTextColor(R.id.pie, riesgo ? AVISO : TENUE);
        v.setOnClickPendingIntent(R.id.fila_it, abrir(ctx, "italiano/index.html", 201));
        v.setOnClickPendingIntent(R.id.fila_eng, abrir(ctx, "english/index.html", 202));
        v.setOnClickPendingIntent(R.id.raiz, abrir(ctx, "index.html", 200));
        return v;
    }

    static RemoteViews grande(Context ctx, Stats s) {
        colores(ctx);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), NOCHE ? R.layout.widget_wide_noche : R.layout.widget_wide);
        v.setTextViewText(R.id.min_hoy, s.minutosHoy() + " min");
        v.setTextViewText(R.id.por_repasar, s.pendientes() + " por repasar");

        v.setTextViewText(R.id.it_racha, String.valueOf(s.it.racha));
        estado(v, R.id.it_estado_ico, R.id.it_estado, s.it);
        semana(v, DIAS_IT, s.it.semana, NOCHE);
        llama(ctx, v, R.id.it_llama, s.it);
        v.setTextViewText(R.id.it_extra, extra(s.it));

        v.setTextViewText(R.id.eng_racha, String.valueOf(s.eng.racha));
        estado(v, R.id.eng_estado_ico, R.id.eng_estado, s.eng);
        semana(v, DIAS_ENG, s.eng.semana, NOCHE);
        llama(ctx, v, R.id.eng_llama, s.eng);
        v.setTextViewText(R.id.eng_extra, extra(s.eng));

        v.setOnClickPendingIntent(R.id.col_it, abrir(ctx, "italiano/index.html", 211));
        v.setOnClickPendingIntent(R.id.col_eng, abrir(ctx, "english/index.html", 212));
        v.setOnClickPendingIntent(R.id.btn_estudiar, abrir(ctx, Reminders.rutaSugerida(s), 213));
        String repaso = s.it.pendientes >= s.eng.pendientes ? "italiano/repaso.html" : "english/review.html";
        v.setOnClickPendingIntent(R.id.btn_repasar, abrir(ctx, repaso, 214));
        v.setOnClickPendingIntent(R.id.cabecera, abrir(ctx, "index.html", 210));
        return v;
    }
}
