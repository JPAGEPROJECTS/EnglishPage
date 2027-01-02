package com.jpage.idiomas;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.Calendar;

/** "Oscuro de noche": ajuste que manda la web (noche.js), para las barras del sistema y los widgets. */
final class Noche {
    static final String K_ON = "noche_on", K_DESDE = "noche_desde", K_HASTA = "noche_hasta";

    private Noche() { }

    /** ¿Cae el minuto (desde medianoche) en [desde, hasta)? Puede cruzar la medianoche; iguales = nunca. */
    static boolean esDeNoche(int minuto, int desde, int hasta) {
        if (desde == hasta) return false;
        return desde < hasta ? minuto >= desde && minuto < hasta : minuto >= desde || minuto < hasta;
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(Stats.PREFS, Context.MODE_PRIVATE); }
    static boolean encendido(Context c) { return prefs(c).getBoolean(K_ON, false); }
    static int desde(Context c) { return prefs(c).getInt(K_DESDE, 20 * 60); }
    static int hasta(Context c) { return prefs(c).getInt(K_HASTA, 6 * 60); }

    static void guardar(Context c, boolean on, int desde, int hasta) {
        prefs(c).edit().putBoolean(K_ON, on).putInt(K_DESDE, desde).putInt(K_HASTA, hasta).apply();
    }

    /** ¿Toca verse oscuro ahora por el horario? */
    static boolean activa(Context c) {
        Calendar ahora = Calendar.getInstance();
        int minuto = ahora.get(Calendar.HOUR_OF_DAY) * 60 + ahora.get(Calendar.MINUTE);
        return encendido(c) && esDeNoche(minuto, desde(c), hasta(c));
    }
}
