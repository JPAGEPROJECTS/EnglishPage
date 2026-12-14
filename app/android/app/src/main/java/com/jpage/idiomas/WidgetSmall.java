package com.jpage.idiomas;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** Widget pequeño: racha de italiano y de inglés. */
public class WidgetSmall extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        Stats s = Stats.cargar(ctx);
        for (int id : ids) m.updateAppWidget(id, WidgetUpdater.pequeno(ctx, s));
        Reminders.programar(ctx);
    }
}
