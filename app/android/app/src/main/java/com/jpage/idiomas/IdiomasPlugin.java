package com.jpage.idiomas;

import android.Manifest;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

/** Funciones nativas que usan las páginas: voz, micrófono, progreso, recordatorios y widgets. */
@CapacitorPlugin(
    name = "IdiomasNative",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO }),
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class IdiomasPlugin extends Plugin {

    // ================= Voz =================
    private TextToSpeech tts;
    private boolean ttsListo = false;
    private final List<PluginCall> esperandoTts = new ArrayList<>();
    private final Map<String, PluginCall> hablando = new HashMap<>();
    private final AtomicInteger contador = new AtomicInteger();

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            ttsListo = status == TextToSpeech.SUCCESS;
            List<PluginCall> cola;
            synchronized (esperandoTts) { cola = new ArrayList<>(esperandoTts); esperandoTts.clear(); }
            for (PluginCall c : cola) {
                if (c.getMethodName().equals("getVoices")) getVoices(c); else speak(c);
            }
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { terminar(id, null); }
            @Override public void onError(String id) { terminar(id, "error"); }
            @Override public void onError(String id, int code) { terminar(id, "error " + code); }
            @Override public void onStop(String id, boolean interrupted) { terminar(id, null); }
        });
        Reminders.programar(getContext());
    }

    private void terminar(String id, String error) {
        PluginCall c;
        synchronized (hablando) { c = hablando.remove(id); }
        if (c == null) return;
        if (error == null) c.resolve(); else c.reject(error);
    }

    private boolean esperar(PluginCall call) {
        if (ttsListo || tts == null) return false;
        synchronized (esperandoTts) { esperandoTts.add(call); }
        return true;
    }

    @PluginMethod
    public void speak(PluginCall call) {
        if (esperar(call)) return;
        if (!ttsListo) { call.reject("No hay motor de voz"); return; }
        String texto = call.getString("text", "");
        String lang = call.getString("lang", "es-ES");
        String nombre = call.getString("voice", "");
        float rate = call.getFloat("rate", 1f), pitch = call.getFloat("pitch", 1f);

        Voice elegida = null;
        if (nombre != null && !nombre.isEmpty()) {
            Set<Voice> vs = tts.getVoices();
            if (vs != null) for (Voice v : vs) if (v.getName().equals(nombre)) { elegida = v; break; }
        }
        if (elegida != null) tts.setVoice(elegida);
        else tts.setLanguage(Locale.forLanguageTag(lang.replace('_', '-')));
        tts.setSpeechRate(Math.max(0.1f, Math.min(rate, 4f)));
        tts.setPitch(Math.max(0.1f, Math.min(pitch, 2f)));

        String id = "u" + contador.incrementAndGet();
        synchronized (hablando) { hablando.put(id, call); }
        Bundle params = new Bundle();
        if (tts.speak(texto, TextToSpeech.QUEUE_ADD, params, id) != TextToSpeech.SUCCESS) terminar(id, "speak falló");
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        if (tts != null) tts.stop();
        List<PluginCall> pend;
        synchronized (hablando) { pend = new ArrayList<>(hablando.values()); hablando.clear(); }
        for (PluginCall c : pend) c.resolve();
        call.resolve();
    }

    @PluginMethod
    public void getVoices(PluginCall call) {
        if (esperar(call)) return;
        JSArray arr = new JSArray();
        if (ttsListo) {
            Set<Voice> vs = null;
            try { vs = tts.getVoices(); } catch (Exception ignored) { }
            List<Voice> lista = vs == null ? new ArrayList<>() : new ArrayList<>(vs);
            // Primero las voces locales y de mejor calidad
            lista.sort((a, b) -> {
                int r = Boolean.compare(a.isNetworkConnectionRequired(), b.isNetworkConnectionRequired());
                return r != 0 ? r : Integer.compare(b.getQuality(), a.getQuality());
            });
            for (Voice v : lista) {
                if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                JSObject o = new JSObject();
                o.put("name", v.getName());
                o.put("lang", v.getLocale().toLanguageTag());
                o.put("local", !v.isNetworkConnectionRequired());
                arr.put(o);
            }
        }
        JSObject r = new JSObject();
        r.put("voices", arr);
        call.resolve(r);
    }

    @PluginMethod
    public void openTtsSettings(PluginCall call) {
        try {
            getActivity().startActivity(new Intent("com.android.settings.TTS_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) {
            getActivity().startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS));
        }
        call.resolve();
    }

    // ================= Micrófono =================
    private SpeechRecognizer rec;

    @PluginMethod
    public void startListening(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "micPermiso");
            return;
        }
        empezarEscucha(call);
    }

    @PermissionCallback
    private void micPermiso(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) empezarEscucha(call);
        else call.reject("Sin permiso de micrófono");
    }

    private void empezarEscucha(PluginCall call) {
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("Este teléfono no tiene reconocimiento de voz (instala la app de Google)");
            return;
        }
        String lang = call.getString("lang", "en-US");
        boolean parcial = Boolean.TRUE.equals(call.getBoolean("partial", false));
        int max = call.getInt("max", 1);
        getActivity().runOnUiThread(() -> {
            destruirRec();
            rec = SpeechRecognizer.createSpeechRecognizer(getContext());
            final SpeechRecognizer este = rec;
            rec.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle b) { emit("sttStart", new JSObject()); }
                @Override public void onBeginningOfSpeech() { emit("sttSpeech", new JSObject()); }
                @Override public void onRmsChanged(float v) { }
                @Override public void onBufferReceived(byte[] b) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onEvent(int t, Bundle b) { }
                @Override public void onPartialResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (r != null && !r.isEmpty()) { JSObject o = new JSObject(); o.put("text", r.get(0)); emit("sttPartial", o); }
                }
                @Override public void onResults(Bundle b) {
                    if (este != rec) return;
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    JSObject o = new JSObject();
                    o.put("alternatives", new JSArray(r == null ? new ArrayList<String>() : r));
                    emit("sttResult", o);
                    emit("sttEnd", new JSObject());
                    destruirRec();
                }
                @Override public void onError(int error) {
                    if (este != rec) return;
                    JSObject o = new JSObject();
                    o.put("error", error(error));
                    emit("sttError", o);
                    emit("sttEnd", new JSObject());
                    destruirRec();
                }
            });
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang)
                .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, parcial)
                .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, Math.max(1, max))
                .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
            try {
                rec.startListening(i);
                call.resolve();
            } catch (Exception e) {
                destruirRec();
                call.reject("No se pudo iniciar el micrófono");
            }
        });
    }

    private static String error(int e) {
        switch (e) {
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: return "no-speech";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: return "not-allowed";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
            case SpeechRecognizer.ERROR_SERVER: return "network";
            case SpeechRecognizer.ERROR_AUDIO:
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: return "audio-capture";
            case SpeechRecognizer.ERROR_CLIENT: return "aborted";
            case 12: case 13: return "language-not-supported";
            default: return "network";
        }
    }

    private void emit(String ev, JSObject data) { notifyListeners(ev, data); }

    private void destruirRec() {
        if (rec != null) { try { rec.destroy(); } catch (Exception ignored) { } rec = null; }
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        getActivity().runOnUiThread(() -> { if (rec != null) rec.stopListening(); });
        call.resolve();
    }

    @PluginMethod
    public void cancelListening(PluginCall call) {
        getActivity().runOnUiThread(() -> { if (rec != null) rec.cancel(); destruirRec(); });
        call.resolve();
    }

    // ================= Oscuro de noche =================
    @PluginMethod
    public void setNight(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        Noche.guardar(getContext(), on, call.getInt("from", 20 * 60), call.getInt("to", 6 * 60));
        Reminders.programar(getContext());
        WidgetUpdater.actualizarTodo(getContext());
        getActivity().runOnUiThread(() -> {
            if (getActivity() instanceof MainActivity) ((MainActivity) getActivity()).aplicarNoche();
        });
        call.resolve();
    }

    // ================= Progreso, widget y recordatorios =================
    @PluginMethod
    public void saveStats(PluginCall call) {
        String json = call.getString("json", "{}");
        Stats.guardar(getContext(), json);
        Stats s = Stats.cargar(getContext());
        WidgetUpdater.actualizarTodo(getContext());
        Reminders.revisarLogros(getContext(), s);
        if (!s.rachaEnRiesgo() && s.algoHoy()) {
            NotificationManagerCompat nm = NotificationManagerCompat.from(getContext());
            nm.cancel(Reminders.ID_DIARIO);
            nm.cancel(Reminders.ID_TARDE);
            nm.cancel(Reminders.ID_INSISTIR);
        }
        call.resolve();
    }

    @PluginMethod
    public void getSummary(PluginCall call) {
        Stats s = Stats.cargar(getContext());
        JSObject r = new JSObject();
        r.put("itStreak", s.it.racha); r.put("itToday", s.it.hoyActivo);
        r.put("engStreak", s.eng.racha); r.put("engToday", s.eng.hoyActivo);
        r.put("minutesToday", s.minutosHoy()); r.put("due", s.pendientes());
        call.resolve(r);
    }

    @PluginMethod
    public void getSettings(PluginCall call) {
        JSObject r = new JSObject();
        r.put("enabled", Reminders.activo(getContext()));
        r.put("late", Reminders.tarde(getContext()));
        r.put("milestones", Reminders.logros(getContext()));
        r.put("hour", Reminders.hora(getContext()));
        r.put("minute", Reminders.minuto(getContext()));
        r.put("insist", Reminders.insistir(getContext()));
        r.put("every", Reminders.cadaHoras(getContext()));
        r.put("tone", Reminders.tono(getContext()));
        r.put("permission", Reminders.permiso(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void setSettings(PluginCall call) {
        boolean cambioIntervalo = call.getInt("every", Reminders.cadaHoras(getContext())) != Reminders.cadaHoras(getContext());
        Reminders.prefs(getContext()).edit()
            .putBoolean("rem_insist", Boolean.TRUE.equals(call.getBoolean("insist", true)))
            .putInt("rem_every", call.getInt("every", 3))
            .putString("rem_tone", call.getString("tone", "motivador"))
            .putBoolean("rem_on", Boolean.TRUE.equals(call.getBoolean("enabled", true)))
            .putBoolean("rem_late", Boolean.TRUE.equals(call.getBoolean("late", true)))
            .putBoolean("rem_milestones", Boolean.TRUE.equals(call.getBoolean("milestones", true)))
            .putInt("rem_hour", call.getInt("hour", 19))
            .putInt("rem_min", call.getInt("minute", 0))
            .apply();
        Reminders.programar(getContext());
        if (cambioIntervalo) Reminders.programarInsistencia(getContext(), true);
        requestNotifications(call);
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notifPermiso");
            return;
        }
        notifPermiso(call);
    }

    @PermissionCallback
    private void notifPermiso(PluginCall call) {
        Reminders.programar(getContext());
        JSObject r = new JSObject();
        r.put("permission", Reminders.permiso(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void testNotification(PluginCall call) {
        Stats s = Stats.cargar(getContext());
        String[] m = Reminders.mensaje(getContext(), s);
        Reminders.mostrar(getContext(), Reminders.ID_PRUEBA, Reminders.CH_RECORDATORIO, m[0], m[1], "app-ajustes.html");
        JSObject r = new JSObject();
        r.put("permission", Reminders.permiso(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void pinWidget(PluginCall call) {
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        String kind = call.getString("kind", "small");
        Class<?> cls = "wide".equals(kind) ? WidgetWide.class : "words".equals(kind) ? WidgetWords.class : WidgetSmall.class;
        boolean ok = false;
        if (m.isRequestPinAppWidgetSupported()) ok = m.requestPinAppWidget(new ComponentName(getContext(), cls), null, null);
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }

    @PluginMethod
    public void openExternal(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url"))));
            call.resolve();
        } catch (Exception e) { call.reject("No se pudo abrir"); }
    }

    @Override
    protected void handleOnDestroy() {
        destruirRec();
        if (tts != null) { tts.stop(); tts.shutdown(); }
    }
}
