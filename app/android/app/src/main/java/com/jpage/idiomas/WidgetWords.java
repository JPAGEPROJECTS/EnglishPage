package com.jpage.idiomas;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Widget "Palabras" (4×2): una palabra pendiente de repaso. Al tocarla muestra el significado
 * y un ejemplo de uso; "Siguiente" pasa a la próxima. Si no hay nada pendiente, enseña palabras del día.
 */
public class WidgetWords extends AppWidgetProvider {
    static final String VER = "com.jpage.idiomas.PALABRA_VER", SIGUIENTE = "com.jpage.idiomas.PALABRA_SIGUIENTE";
    static final String K_IDX = "palabra_idx", K_VER = "palabra_ver";

    static class Palabra { String l, w, pr, es, ex, exEs, due; }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, dibujar(ctx));
        Reminders.programar(ctx);
    }

    @Override
    public void onReceive(Context ctx, Intent i) {
        String a = i.getAction();
        if (VER.equals(a) || SIGUIENTE.equals(a)) {
            SharedPreferences p = ctx.getSharedPreferences(Stats.PREFS, Context.MODE_PRIVATE);
            if (VER.equals(a)) p.edit().putBoolean(K_VER, !p.getBoolean(K_VER, false)).apply();
            else p.edit().putInt(K_IDX, p.getInt(K_IDX, 0) + 1).putBoolean(K_VER, false).apply();
            actualizar(ctx);
            return;
        }
        super.onReceive(ctx, i);
    }

    static void actualizar(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, WidgetWords.class));
        if (ids.length == 0) return;
        RemoteViews v = dibujar(ctx);
        for (int id : ids) m.updateAppWidget(id, v);
    }

    static List<Palabra> leer(JSONArray a) {
        List<Palabra> r = new ArrayList<>();
        if (a == null) return r;
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null || o.optString("w").isEmpty()) continue;
            Palabra p = new Palabra();
            p.l = o.optString("l", "eng"); p.w = o.optString("w"); p.pr = o.optString("pr");
            p.es = o.optString("es"); p.ex = o.optString("ex"); p.exEs = o.optString("exEs"); p.due = o.optString("due");
            r.add(p);
        }
        return r;
    }

    static PendingIntent accion(Context ctx, String a, int code) {
        Intent i = new Intent(ctx, WidgetWords.class).setAction(a);
        return PendingIntent.getBroadcast(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static RemoteViews dibujar(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(Stats.PREFS, Context.MODE_PRIVATE);
        List<Palabra> rep = new ArrayList<>(), dia = new ArrayList<>();
        try {
            JSONObject o = new JSONObject(p.getString(Stats.K_JSON, "{}"));
            String hoy = Stats.hoy();
            for (Palabra x : leer(o.optJSONArray("rep"))) if (!x.due.isEmpty() && x.due.compareTo(hoy) <= 0) rep.add(x);
            dia = leer(o.optJSONArray("dia"));
        } catch (Exception ignored) { }

        RemoteViews v = new RemoteViews(ctx.getPackageName(), Noche.activa(ctx) ? R.layout.widget_words_noche : R.layout.widget_words);
        boolean pendientes = !rep.isEmpty();
        List<Palabra> lista = pendientes ? rep : dia;
        v.setOnClickPendingIntent(R.id.btn_repasar, WidgetUpdater.abrir(ctx, "index.html", 230));

        if (lista.isEmpty()) {
            v.setTextViewText(R.id.etiqueta, "PALABRAS");
            v.setTextViewText(R.id.contador, "");
            v.setViewVisibility(R.id.bandera, View.GONE);
            v.setTextViewText(R.id.palabra, "Sin palabras todavía");
            v.setViewVisibility(R.id.pron, View.GONE);
            v.setTextViewText(R.id.pista, "Abre la app y añade palabras a tu repaso desde Palabras");
            v.setViewVisibility(R.id.pista, View.VISIBLE);
            v.setViewVisibility(R.id.respuesta, View.GONE);
            v.setViewVisibility(R.id.btn_siguiente, View.GONE);
            v.setOnClickPendingIntent(R.id.cuerpo, WidgetUpdater.abrir(ctx, "index.html", 231));
            return v;
        }

        int n = lista.size(), idx = Math.floorMod(p.getInt(K_IDX, 0), n);
        boolean ver = p.getBoolean(K_VER, false);
        Palabra w = lista.get(idx);
        boolean it = "it".equals(w.l);

        v.setTextViewText(R.id.etiqueta, pendientes ? "POR REPASAR" : "PALABRA DEL DÍA");
        v.setTextViewText(R.id.contador, n > 1 ? (idx + 1) + " de " + n : "");
        v.setViewVisibility(R.id.bandera, View.VISIBLE);
        v.setImageViewResource(R.id.bandera, it ? R.drawable.flag_it : R.drawable.flag_gb);
        v.setContentDescription(R.id.bandera, it ? "Italiano" : "Inglés");
        v.setTextViewText(R.id.palabra, w.w);
        v.setViewVisibility(R.id.pron, w.pr.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.pron, w.pr);

        v.setViewVisibility(R.id.pista, ver ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.pista, w.ex.isEmpty() ? "Toca para ver el significado" : "Toca para ver el significado y un ejemplo");
        v.setViewVisibility(R.id.respuesta, ver ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.significado, w.es);
        v.setViewVisibility(R.id.ejemplo, w.ex.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.ejemplo, w.ex);
        v.setViewVisibility(R.id.ejemplo_es, w.exEs.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.ejemplo_es, w.exEs);

        v.setViewVisibility(R.id.btn_siguiente, n > 1 ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.cuerpo, accion(ctx, VER, 232));
        v.setOnClickPendingIntent(R.id.btn_siguiente, accion(ctx, SIGUIENTE, 233));
        v.setOnClickPendingIntent(R.id.btn_repasar, WidgetUpdater.abrir(ctx,
            pendientes ? (it ? "italiano/repaso.html" : "english/review.html") : (it ? "italiano/parole.html" : "english/words.html"), 234));
        v.setTextViewText(R.id.btn_repasar_txt, pendientes ? "Repasar" : "Ver más");
        return v;
    }
}
