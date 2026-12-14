package com.jpage.idiomas;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** Widget grande: racha, semana, congeladores, minutos y repasos de cada idioma. */
public class WidgetWide extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        Stats s = Stats.cargar(ctx);
        for (int id : ids) m.updateAppWidget(id, WidgetUpdater.grande(ctx, s));
        Reminders.programar(ctx);
    }
}
