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
    }

    static String estado(Stats.Curso c) {
        if (!c.empezado) return "Empieza hoy";
        if (c.hoyActivo) return "✓ Hoy listo";
        return c.racha > 0 ? "⏳ Falta hoy" : "Nueva racha hoy";
    }

    static String semana(Stats.Curso c) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 7; i++) {
            if (i > 0) sb.append(' ');
            sb.append(c.semana[i] < 0 ? "❄" : c.semana[i] > 0 ? "●" : (i == 6 ? "◌" : "○"));
        }
        return sb.toString();
    }

    static String hielo(Stats.Curso c) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < c.congeladores; i++) sb.append("❄️");
        return sb.length() == 0 ? "sin ❄️" : sb.toString();
    }

    static RemoteViews pequeno(Context ctx, Stats s) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_small);
        v.setTextViewText(R.id.it_racha, String.valueOf(s.it.racha));
        v.setTextViewText(R.id.eng_racha, String.valueOf(s.eng.racha));
        v.setTextViewText(R.id.it_estado, s.it.hoyActivo ? "✓" : (s.it.racha > 0 ? "⏳" : ""));
        v.setTextViewText(R.id.eng_estado, s.eng.hoyActivo ? "✓" : (s.eng.racha > 0 ? "⏳" : ""));
        v.setTextViewText(R.id.pie, s.rachaEnRiesgo() ? "¡Estudia hoy!" : s.algoHoy() ? "⏱ " + s.minutosHoy() + " min hoy" : "Racha 🔥");
        v.setOnClickPendingIntent(R.id.fila_it, abrir(ctx, "italiano/index.html", 201));
        v.setOnClickPendingIntent(R.id.fila_eng, abrir(ctx, "english/index.html", 202));
        v.setOnClickPendingIntent(R.id.raiz, abrir(ctx, "index.html", 200));
        return v;
    }

    static RemoteViews grande(Context ctx, Stats s) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_wide);
        v.setTextViewText(R.id.cabecera, "⏱ " + s.minutosHoy() + " min hoy  ·  📚 " + s.pendientes() + " por repasar");

        v.setTextViewText(R.id.it_racha, "🔥 " + s.it.racha);
        v.setTextViewText(R.id.it_estado, estado(s.it));
        v.setTextViewText(R.id.it_semana, semana(s.it));
        v.setTextViewText(R.id.it_extra, hielo(s.it) + "  ·  " + s.it.minutosHoy + " min");

        v.setTextViewText(R.id.eng_racha, "🔥 " + s.eng.racha);
        v.setTextViewText(R.id.eng_estado, estado(s.eng));
        v.setTextViewText(R.id.eng_semana, semana(s.eng));
        v.setTextViewText(R.id.eng_extra, hielo(s.eng) + "  ·  " + s.eng.minutosHoy + " min");

        v.setInt(R.id.it_estado, "setTextColor", s.it.hoyActivo ? 0xFF69DB7C : 0xFFFFA94D);
        v.setInt(R.id.eng_estado, "setTextColor", s.eng.hoyActivo ? 0xFF69DB7C : 0xFFFFA94D);

        v.setOnClickPendingIntent(R.id.col_it, abrir(ctx, "italiano/index.html", 211));
        v.setOnClickPendingIntent(R.id.col_eng, abrir(ctx, "english/index.html", 212));
        v.setOnClickPendingIntent(R.id.btn_estudiar, abrir(ctx, Reminders.rutaSugerida(s), 213));
        String repaso = s.it.pendientes >= s.eng.pendientes ? "italiano/repaso.html" : "english/review.html";
        v.setOnClickPendingIntent(R.id.btn_repasar, abrir(ctx, repaso, 214));
        v.setOnClickPendingIntent(R.id.cabecera, abrir(ctx, "index.html", 210));
        return v;
    }
}
