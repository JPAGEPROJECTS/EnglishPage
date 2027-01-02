package com.jpage.idiomas;

import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;

import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static final String EXTRA_RUTA = "ruta";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(IdiomasPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        aplicarNoche();

        // Atrás: vuelve a la página anterior; en el inicio, sale de la app.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView w = getBridge() != null ? getBridge().getWebView() : null;
                if (w != null && w.canGoBack()) w.goBack();
                else { setEnabled(false); getOnBackPressedDispatcher().onBackPressed(); setEnabled(true); }
            }
        });

        abrirRuta(getIntent());
        Reminders.programar(this);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        abrirRuta(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        aplicarNoche();
    }

    @Override
    public void onConfigurationChanged(Configuration nueva) {
        super.onConfigurationChanged(nueva);
        aplicarNoche();
    }

    /** "Oscuro de noche": iconos claros en las barras y fondo oscuro del WebView (sin destello al navegar). */
    void aplicarNoche() {
        boolean noche = Noche.activa(this);
        boolean sistemaOscuro = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
            == Configuration.UI_MODE_NIGHT_YES;
        WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        barras.setAppearanceLightStatusBars(!noche && !sistemaOscuro);
        barras.setAppearanceLightNavigationBars(!noche && !sistemaOscuro);
        WebView w = getBridge() != null ? getBridge().getWebView() : null;
        if (w != null) w.setBackgroundColor(noche ? 0xFF15120E : 0xFFFAF7F0);
    }

    @Override
    public void onPause() {
        super.onPause();
        WidgetUpdater.actualizarTodo(this);
    }

    /** Abre una página concreta (desde el widget, una notificación o un acceso directo). */
    private void abrirRuta(Intent intent) {
        if (intent == null || getBridge() == null) return;
        String ruta = intent.getStringExtra(EXTRA_RUTA);
        if (ruta == null) {
            Uri d = intent.getData();
            if (d != null && "idiomas".equals(d.getScheme())) ruta = d.getHost() + (d.getPath() == null ? "" : d.getPath());
        }
        if (ruta == null || ruta.isEmpty() || ruta.contains("..") || ruta.contains(":")) return;
        intent.removeExtra(EXTRA_RUTA);
        intent.setData(null);
        String base = getBridge().getLocalUrl();
        if (!base.endsWith("/")) base += "/";
        final String url = base + ruta;
        getBridge().getWebView().post(() -> getBridge().getWebView().loadUrl(url));
    }
}
