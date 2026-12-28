package com.jpage.idiomas;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;

/**
 * Progreso guardado por la parte web (localStorage) y copiado aquí para el widget y las notificaciones.
 * La racha se calcula igual que en progress.js / progreso.js (con congeladores), así que el widget
 * sigue siendo correcto aunque no abras la app en varios días.
 */
public class Stats {
    static final String PREFS = "idiomas";
    static final String K_JSON = "stats_json";
    static final int MAX_CONG = 2, DIAS_RECARGA = 7;

    public static class Curso {
        public int racha, mejor, congeladores = MAX_CONG, minutosHoy, minutosTotal, pendientes, lecciones;
        public boolean hoyActivo, empezado;
        /** semana actual de lunes (0) a domingo (6): estado de cada día */
        public int[] semana = new int[7];
    }

    public static final int FALLADO = 0, HECHO = 1, CONGELADO = 2, HOY = 3, FUTURO = 4;

    public Curso it = new Curso(), eng = new Curso();
    public int famA1, famA2;

    public static String hoy(Calendar c) {
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    public static String hoy() { return hoy(Calendar.getInstance()); }

    public static Stats cargar(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Stats s = new Stats();
        try {
            JSONObject o = new JSONObject(p.getString(K_JSON, "{}"));
            s.it = curso(o.optJSONObject("it"));
            s.eng = curso(o.optJSONObject("eng"));
            JSONObject fam = o.optJSONObject("fam");
            if (fam != null) { s.famA1 = fam.optInt("a1"); s.famA2 = fam.optInt("a2"); }
        } catch (Exception ignored) { }
        return s;
    }

    public static void guardar(Context ctx, String json) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(K_JSON, json).apply();
    }

    private static Curso curso(JSONObject o) {
        Curso c = new Curso();
        if (o == null) return c;
        JSONObject dias = o.optJSONObject("dias");
        List<String> fechas = new ArrayList<>();
        java.util.Map<String, Double> min = new java.util.HashMap<>();
        if (dias != null) {
            Iterator<String> it = dias.keys();
            while (it.hasNext()) {
                String k = it.next();
                if (k.matches("\\d{4}-\\d{2}-\\d{2}")) { fechas.add(k); min.put(k, dias.optDouble(k, 0)); }
            }
        }
        Collections.sort(fechas);
        String hoyK = hoy();
        c.hoyActivo = min.containsKey(hoyK);
        c.empezado = !fechas.isEmpty();
        double total = 0;
        for (double v : min.values()) total += v;
        c.minutosTotal = (int) Math.round(total);
        c.minutosHoy = (int) Math.round(min.containsKey(hoyK) ? min.get(hoyK) : 0);

        java.util.Set<String> congelados = new java.util.HashSet<>();
        if (!fechas.isEmpty()) {
            int racha = 0, cong = MAX_CONG, cuenta = 0, mejor = 0;
            Calendar d = parse(fechas.get(0));
            for (int guard = 0; guard < 20000; guard++) {
                String k = hoy(d);
                if (min.containsKey(k)) {
                    racha++; cuenta++;
                    if (cuenta >= DIAS_RECARGA) { if (cong < MAX_CONG) cong++; cuenta = 0; }
                    if (racha > mejor) mejor = racha;
                } else if (!k.equals(hoyK)) {
                    if (racha > 0 && cong > 0) { cong--; congelados.add(k); }
                    else if (racha > 0) { racha = 0; cuenta = 0; }
                }
                if (k.compareTo(hoyK) >= 0) break;
                d.add(Calendar.DAY_OF_MONTH, 1);
            }
            c.racha = racha; c.mejor = mejor; c.congeladores = cong;
        }
        Calendar d = Calendar.getInstance();
        d.add(Calendar.DAY_OF_MONTH, -((d.get(Calendar.DAY_OF_WEEK) + 5) % 7));
        for (int i = 0; i < 7; i++) {
            String k = hoy(d);
            c.semana[i] = min.containsKey(k) ? HECHO : congelados.contains(k) ? CONGELADO
                : k.equals(hoyK) ? HOY : k.compareTo(hoyK) > 0 ? FUTURO : FALLADO;
            d.add(Calendar.DAY_OF_MONTH, 1);
        }
        JSONArray due = o.optJSONArray("due");
        if (due != null) for (int i = 0; i < due.length(); i++) if (due.optString(i, "9999").compareTo(hoyK) <= 0) c.pendientes++;
        c.lecciones = o.optInt("lecciones");
        return c;
    }

    private static Calendar parse(String k) {
        String[] p = k.split("-");
        Calendar c = Calendar.getInstance();
        c.clear();
        c.set(Integer.parseInt(p[0]), Integer.parseInt(p[1]) - 1, Integer.parseInt(p[2]));
        return c;
    }

    /** Semana de cualquiera de los dos idiomas: basta uno para marcar el día. */
    public int[] semanaTotal() {
        int[] s = new int[7];
        for (int i = 0; i < 7; i++) {
            int a = it.semana[i], b = eng.semana[i];
            s[i] = a == HECHO || b == HECHO ? HECHO : a == CONGELADO || b == CONGELADO ? CONGELADO : it.empezado ? a : b;
        }
        return s;
    }

    public int minutosHoy() { return it.minutosHoy + eng.minutosHoy; }
    public int pendientes() { return it.pendientes + eng.pendientes; }
    public int mejorRacha() { return Math.max(it.racha, eng.racha); }
    public boolean algoHoy() { return it.hoyActivo || eng.hoyActivo; }
    /** Hay alguna racha viva que todavía no se ha "cuidado" hoy */
    public boolean rachaEnRiesgo() { return (it.racha > 0 && !it.hoyActivo) || (eng.racha > 0 && !eng.hoyActivo); }
}
