package com.jpage.idiomas;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.widget.RemoteViews;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import java.util.Calendar;

/** Recordatorios diarios, aviso de última hora, logros y el refresco de medianoche del widget. */
public class Reminders extends BroadcastReceiver {
    static final String CH_RECORDATORIO = "recordatorio", CH_LOGROS = "logros";
    static final String A_DIARIO = "com.jpage.idiomas.DIARIO", A_TARDE = "com.jpage.idiomas.TARDE", A_MEDIANOCHE = "com.jpage.idiomas.MEDIANOCHE",
        A_INSISTIR = "com.jpage.idiomas.INSISTIR", A_NOCHE = "com.jpage.idiomas.NOCHE";
    static final int ID_DIARIO = 1, ID_TARDE = 2, ID_LOGRO = 3, ID_PRUEBA = 4, ID_INSISTIR = 5;
    static final int[] HITOS = {3, 7, 14, 30, 50, 100, 150, 200, 365, 500, 1000};

    // ---------- Ajustes ----------
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(Stats.PREFS, Context.MODE_PRIVATE); }
    static boolean activo(Context c) { return prefs(c).getBoolean("rem_on", true); }
    static boolean tarde(Context c) { return prefs(c).getBoolean("rem_late", true); }
    static boolean logros(Context c) { return prefs(c).getBoolean("rem_milestones", true); }
    static int hora(Context c) { return prefs(c).getInt("rem_hour", 19); }
    static int minuto(Context c) { return prefs(c).getInt("rem_min", 0); }
    /** Insistir cada N horas mientras no hayas estudiado hoy (fuera de las horas de silencio). */
    static boolean insistir(Context c) { return prefs(c).getBoolean("rem_insist", true); }
    static int cadaHoras(Context c) { return Math.max(1, Math.min(12, prefs(c).getInt("rem_every", 3))); }
    static final int SILENCIO_DESDE = 23, SILENCIO_HASTA = 8; // no molestar de 23:00 a 8:00

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent.getAction();
        if (a == null) return;
        switch (a) {
            case A_DIARIO: avisoDiario(ctx); break;
            case A_TARDE: avisoTarde(ctx); break;
            case A_MEDIANOCHE: WidgetUpdater.actualizarTodo(ctx); break;
            case A_INSISTIR: prefs(ctx).edit().remove("ins_next").apply(); avisoInsistente(ctx); break;
            default: break; // BOOT_COMPLETED, actualización de la app, cambio de hora
        }
        programar(ctx);
        WidgetUpdater.actualizarTodo(ctx);
    }

    // ---------- Programación ----------
    static PendingIntent pi(Context ctx, String action, int code) {
        Intent i = new Intent(ctx, Reminders.class).setAction(action);
        return PendingIntent.getBroadcast(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static long proxima(int h, int m) {
        Calendar c = Calendar.getInstance();
        c.set(Calendar.HOUR_OF_DAY, h); c.set(Calendar.MINUTE, m); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= System.currentTimeMillis() + 5000) c.add(Calendar.DAY_OF_MONTH, 1);
        return c.getTimeInMillis();
    }

    static void alarma(Context ctx, long cuando, PendingIntent p) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        am.cancel(p);
        // Exacta si el sistema lo permite; si no, inexacta (puede llegar un poco tarde).
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
            try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, p); return; } catch (SecurityException ignored) { }
        }
        am.setWindow(AlarmManager.RTC_WAKEUP, cuando, 15 * 60 * 1000L, p);
    }

    static void cancelar(Context ctx, PendingIntent p) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(p);
    }

    public static void programar(Context ctx) {
        crearCanales(ctx);
        if (activo(ctx)) alarma(ctx, proxima(hora(ctx), minuto(ctx)), pi(ctx, A_DIARIO, 10));
        else cancelar(ctx, pi(ctx, A_DIARIO, 10));
        if (tarde(ctx)) alarma(ctx, proxima(21, 30), pi(ctx, A_TARDE, 11));
        else cancelar(ctx, pi(ctx, A_TARDE, 11));
        alarma(ctx, proxima(0, 1), pi(ctx, A_MEDIANOCHE, 12));
        programarInsistencia(ctx, false);
        programarNoche(ctx);
    }

    /** Redibuja los widgets al empezar y al terminar "Oscuro de noche". */
    static void programarNoche(Context ctx) {
        int desde = Noche.desde(ctx), hasta = Noche.hasta(ctx);
        if (Noche.encendido(ctx) && desde != hasta) {
            alarma(ctx, proxima(desde / 60, desde % 60), pi(ctx, A_NOCHE, 14));
            alarma(ctx, proxima(hasta / 60, hasta % 60), pi(ctx, A_NOCHE, 15));
        } else {
            cancelar(ctx, pi(ctx, A_NOCHE, 14));
            cancelar(ctx, pi(ctx, A_NOCHE, 15));
        }
    }

    /** Siguiente aviso insistente: dentro de N horas; si cae en horas de silencio, a las 8:00. */
    static void programarInsistencia(Context ctx, boolean reiniciar) {
        SharedPreferences p = prefs(ctx);
        PendingIntent pi = pi(ctx, A_INSISTIR, 13);
        if (!insistir(ctx)) { cancelar(ctx, pi); p.edit().remove("ins_next").apply(); return; }
        long ahora = System.currentTimeMillis(), guardada = p.getLong("ins_next", 0);
        // Si ya hay uno programado en el futuro, se respeta (abrir la app no debe ir retrasándolo).
        if (!reiniciar && guardada > ahora && guardada - ahora <= cadaHoras(ctx) * 3600_000L) { alarma(ctx, guardada, pi); return; }
        Calendar c = Calendar.getInstance();
        c.add(Calendar.HOUR_OF_DAY, cadaHoras(ctx));
        int h = c.get(Calendar.HOUR_OF_DAY);
        if (h >= SILENCIO_DESDE || h < SILENCIO_HASTA) {
            if (h >= SILENCIO_DESDE) c.add(Calendar.DAY_OF_MONTH, 1);
            c.set(Calendar.HOUR_OF_DAY, SILENCIO_HASTA); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0);
        }
        p.edit().putLong("ins_next", c.getTimeInMillis()).apply();
        alarma(ctx, c.getTimeInMillis(), pi);
    }

    // ---------- Notificaciones ----------
    static void crearCanales(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        NotificationChannel r = new NotificationChannel(CH_RECORDATORIO, "Recordatorios de estudio", NotificationManager.IMPORTANCE_DEFAULT);
        r.setDescription("Te recuerda estudiar para no perder la racha");
        NotificationChannel l = new NotificationChannel(CH_LOGROS, "Logros", NotificationManager.IMPORTANCE_DEFAULT);
        l.setDescription("Celebra tus rachas de 7, 30, 100… días");
        nm.createNotificationChannel(r);
        nm.createNotificationChannel(l);
    }

    static boolean permiso(Context ctx) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        return NotificationManagerCompat.from(ctx).areNotificationsEnabled();
    }

    static void mostrar(Context ctx, int id, String canal, String titulo, String texto, String ruta) {
        if (!permiso(ctx)) return;
        crearCanales(ctx);
        Stats s = Stats.cargar(ctx);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, canal)
            .setSmallIcon(R.drawable.ic_stat_idiomas)
            .setColor(0xFFE8590C)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(vista(ctx, R.layout.n_racha, s, titulo, texto))
            .setCustomBigContentView(vista(ctx, R.layout.n_racha_big, s, titulo, texto))
            .setAutoCancel(true)
            .setContentIntent(WidgetUpdater.abrir(ctx, ruta, 100 + id));
        try { NotificationManagerCompat.from(ctx).notify(id, b.build()); } catch (SecurityException ignored) { }
    }

    /** Llama con la racha, el mensaje y, desplegada, la semana de lunes a domingo. */
    static RemoteViews vista(Context ctx, int layout, Stats s, String titulo, String texto) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), layout);
        Stats.Curso c = s.it.racha >= s.eng.racha ? s.it : s.eng;
        v.setTextViewText(R.id.n_racha, String.valueOf(c.racha));
        v.setInt(R.id.n_llama, "setColorFilter", ctx.getColor(WidgetUpdater.colorLlama(c.racha, c.hoyActivo)));
        v.setTextViewText(R.id.n_titulo, titulo);
        v.setTextViewText(R.id.n_texto, texto);
        if (layout == R.layout.n_racha_big) WidgetUpdater.semana(v, WidgetUpdater.DIAS_TOTAL, s.semanaTotal());
        return v;
    }

    /** "amable", "motivador", "estricto" o "memes". */
    static String tono(Context c) { return prefs(c).getString("rem_tone", "motivador"); }

    /** Título y texto según el tono; %d es la racha más larga en juego. */
    static final String[][][] MENSAJES = {
        { // amable
            {"Un ratito de idiomas", "Cuando puedas, cinco minutos. Tu racha de %d te espera."},
            {"Sin prisa, pero hoy", "Una clase corta basta para mantener los %d días."},
            {"Aquí sigo", "Un repaso rápido y queda guardado el día."},
        },
        { // motivador
            {"Vas por %d, no pares", "Cinco minutos y la llama se enciende otra vez."},
            {"Hoy puede ser el día %d más uno", "Ya hiciste lo difícil: empezar. Sigue."},
            {"Poco a poco se habla", "Una lección ahora y esta semana se ve completa."},
        },
        { // estricto
            {"Todavía no estudiaste", "Tu racha de %d se pierde si lo dejas. Hazlo ahora."},
            {"Sin excusas", "Son cinco minutos. Abre la clase."},
            {"Último recordatorio amable", "%d días de trabajo no se tiran por pereza."},
        },
    };

    static String[] mensaje(Context ctx, Stats s) {
        SharedPreferences p = prefs(ctx);
        String tono = tono(ctx);
        String[][] lista = tono.equals("memes") ? RUEGOS : MENSAJES[tono.equals("amable") ? 0 : tono.equals("estricto") ? 2 : 1];
        int ultimo = p.getInt("ruego_ultimo", -1), i;
        do { i = (int) (Math.random() * lista.length); } while (i == ultimo && lista.length > 1);
        p.edit().putInt("ruego_ultimo", i).apply();
        int racha = Math.max(s.it.racha, s.eng.racha);
        if (racha == 0 && !tono.equals("memes")) return new String[] { "Empieza tu racha hoy", "Una clase de cinco minutos enciende la llama." };
        String n = String.valueOf(racha);
        return new String[] { lista[i][0].replace("%d", n), lista[i][1].replace("%d", n) };
    }

    static String rachas(Stats s) {
        StringBuilder sb = new StringBuilder();
        if (s.it.racha > 0 && !s.it.hoyActivo) sb.append("Italiano: ").append(s.it.racha).append(s.it.racha == 1 ? " día" : " días");
        if (s.eng.racha > 0 && !s.eng.hoyActivo) {
            if (sb.length() > 0) sb.append(" · ");
            sb.append("Inglés: ").append(s.eng.racha).append(s.eng.racha == 1 ? " día" : " días");
        }
        return sb.toString();
    }

    /** Ruta del curso que más conviene abrir */
    static String rutaSugerida(Stats s) {
        if (s.it.racha > 0 && !s.it.hoyActivo) return s.it.pendientes > 0 ? "italiano/repaso.html" : "italiano/index.html";
        if (s.eng.racha > 0 && !s.eng.hoyActivo) return s.eng.pendientes > 0 ? "english/review.html" : "english/index.html";
        if (s.it.pendientes > 0) return "italiano/repaso.html";
        if (s.eng.pendientes > 0) return "english/review.html";
        return "index.html";
    }

    static void avisoDiario(Context ctx) {
        if (!activo(ctx)) return;
        Stats s = Stats.cargar(ctx);
        String repaso = s.pendientes() > 0 ? " Tienes " + s.pendientes() + (s.pendientes() == 1 ? " palabra" : " palabras") + " para repasar." : "";
        if (s.rachaEnRiesgo()) {
            String[] m = mensaje(ctx, s);
            mostrar(ctx, ID_DIARIO, CH_RECORDATORIO, m[0], m[1] + " " + rachas(s) + "." + repaso, rutaSugerida(s));
        } else if (!s.algoHoy()) {
            String[] frases = {
                "¿5 minutos de idiomas hoy?", "Hoy es buen día para practicar", "Un poquito cada día hace la diferencia"
            };
            String t = frases[Calendar.getInstance().get(Calendar.DAY_OF_YEAR) % frases.length];
            mostrar(ctx, ID_DIARIO, CH_RECORDATORIO, t,
                "Abre una clase, escucha unas frases o repasa vocabulario." + repaso, rutaSugerida(s));
        } else if (s.pendientes() >= 10) {
            mostrar(ctx, ID_DIARIO, CH_RECORDATORIO, "Repaso pendiente",
                "¡Ya estudiaste hoy! Si te sobran 3 minutos, tienes " + s.pendientes() + " palabras esperando.", rutaSugerida(s));
        }
    }

    /** Frases para rogarte que estudies. Título y texto. */
    static final String[][] RUEGOS = {
        {"Por favor papoi", "Unos minutitos de idiomas y te dejo en paz. Lo prometo."},
        {"Hazlo por mí, skibidi sigma", "Un sigma no deja la racha para mañana."},
        {"No es apropiado de un JoJo", "Un JoJo de verdad ya habría hecho su lección. ORA ORA ORA."},
        {"Una diva nunca perdería su racha", "Las divas estudian, se hidratan y siguen brillando."},
        {"Olha a mensagem, caraio", "Bora estudar, a racha não se cuida sozinha."},
        {"Papoi, te lo ruego", "Estoy de rodillas. Cinco minutos nada más."},
        {"Bro, la racha", "La racha está temblando. Haz algo."},
        {"Mamma mia, ancora niente?", "Ni una palabra en todo el día. Il tuo italiano piange."},
        {"Me estás ignorando, ¿verdad?", "Ya van varios avisos. La racha no se cuida sola."},
        {"Aura -1000", "Perder la racha baja el aura. Recupérala en cinco minutos."},
        {"Esto no es muy sigma de tu parte", "Los sigmas estudian en silencio. Te toca."},
        {"La racha te extraña", "Te está esperando con flores. No la dejes plantada."},
        {"Yare yare daze", "Otra vez sin estudiar. Una lección rapidita y listo."},
        {"Eres mi villano favorito, pero estudia", "Hasta los villanos repasan vocabulario."},
        {"Slay, pero primero la lección", "Servir aura requiere constancia. Cinco minutos."},
        {"No me hagas esto", "He visto rachas morir por menos. Abre la app."},
        {"POV: tu racha a punto de morir", "Y tú scrolleando. Una lección y la salvas."},
        {"Che cosa fai?", "La tua serie è in pericolo. Andiamo."},
        {"Bestie, la racha", "Te lo digo con cariño: estudia ya."},
        {"Te queda poquito", "Pero hoy todavía no cuenta. Una clase y a dormir tranquilo."},
        {"Ni el más NPC deja la racha", "Demuestra que eres el personaje principal."},
        {"Papoi, no seas así", "Cinco minutos y te mando memes en vez de súplicas."},
        {"Es tu momento, rey", "La corona se gana practicando. Hoy toca."},
        {"Skibidi estudio time", "Abre la app, haz una lección y listo el pollo."},
    };

    static void avisoInsistente(Context ctx) {
        if (!insistir(ctx)) return;
        Stats s = Stats.cargar(ctx);
        if (!s.rachaEnRiesgo() && s.algoHoy()) return; // ya estudiaste hoy
        String[] m = mensaje(ctx, s);
        String r = rachas(s);
        mostrar(ctx, ID_INSISTIR, CH_RECORDATORIO, m[0], m[1] + (r.isEmpty() ? "" : " (" + r + ")"), rutaSugerida(s));
    }

    static void avisoTarde(Context ctx) {
        if (!tarde(ctx)) return;
        Stats s = Stats.cargar(ctx);
        if (!s.rachaEnRiesgo()) return;
        int cong = Math.min(s.it.racha > 0 && !s.it.hoyActivo ? s.it.congeladores : 9,
                            s.eng.racha > 0 && !s.eng.hoyActivo ? s.eng.congeladores : 9);
        String extra = cong > 0
            ? " Si no, se gastará un congelador (te quedan " + cong + ")."
            : " ¡Ya no te quedan congeladores: la racha volvería a 0!";
        mostrar(ctx, ID_TARDE, CH_RECORDATORIO, "Últimas horas para tu racha", rachas(s) + "." + extra, rutaSugerida(s));
    }

    /** Llamado cada vez que la web guarda progreso: celebra hitos nuevos de racha */
    static void revisarLogros(Context ctx, Stats s) {
        SharedPreferences p = prefs(ctx);
        revisar(ctx, p, "it", "¡Fantastico!", "italiano", s.it.racha, "italiano/index.html");
        revisar(ctx, p, "eng", "Amazing!", "inglés", s.eng.racha, "english/index.html");
    }

    private static void revisar(Context ctx, SharedPreferences p, String k, String titulo, String idioma, int racha, String ruta) {
        int ya = p.getInt("hito_" + k, 0);
        int hito = 0;
        for (int h : HITOS) if (racha >= h) hito = h;
        if (racha < ya) { p.edit().putInt("hito_" + k, hito).apply(); return; } // racha reiniciada
        if (hito > ya) {
            p.edit().putInt("hito_" + k, hito).apply();
            if (logros(ctx)) mostrar(ctx, ID_LOGRO, CH_LOGROS, titulo + " " + hito + " días de racha",
                "Llevas " + racha + " días seguidos estudiando " + idioma + ". ¡Sigue así!", ruta);
        }
    }
}
