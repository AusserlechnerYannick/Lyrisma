package io.github.ausserlechneryannick.lyrics;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.media.MediaMetadata;
import android.widget.RemoteViews;

/** 4x1 für den Startbildschirm: was läuft, dazu Zurück, Pause, Weiter und zur Playlist hinzufügen. */
public class Widget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { male(c); }
    @Override public void onReceive(Context c, Intent i) {
        String a = String.valueOf(i.getAction());
        if (a.startsWith("gk.")) Spotify.von(c).befehl(a.substring(3), 0); else super.onReceive(c, i);
    }
    private static String gemerkt = ""; // Titel des Songs, der schon in einer Playlist ist. Das weiß nur die App, darum ohne sie das Plus
    static void gemerkt(Context c, String titel) { if (!titel.equals(gemerkt)) { gemerkt = titel; male(c); } }
    static void male(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        ComponentName ich = new ComponentName(c, Widget.class);
        if (m.getAppWidgetIds(ich).length == 0) return;
        Spotify s = Spotify.von(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        String titel = s.feld(MediaMetadata.METADATA_KEY_TITLE);
        v.setTextViewText(R.id.titel, titel.isEmpty() ? "Nichts läuft" : titel);
        v.setTextViewText(R.id.wer, titel.isEmpty() ? "Tippen öffnet Lyrisma" : s.feld(MediaMetadata.METADATA_KEY_ARTIST));
        Bitmap b = s.cover();
        if (b == null) { v.setImageViewResource(R.id.cover, R.drawable.funke); v.setImageViewResource(R.id.grund, R.color.nacht); }
        else { v.setImageViewBitmap(R.id.cover, Bitmap.createScaledBitmap(b, 160, 160, true)); v.setImageViewBitmap(R.id.grund, verschwommen(b)); }
        v.setImageViewResource(R.id.pause, s.spielt() ? R.drawable.pause : R.drawable.play);
        v.setContentDescription(R.id.pause, s.spielt() ? "Pause" : "Abspielen");
        boolean da = !titel.isEmpty() && titel.equals(gemerkt);
        v.setImageViewResource(R.id.dazu, da ? R.drawable.haken : R.drawable.dazu);
        v.setContentDescription(R.id.dazu, da ? "In einer Playlist, Auswahl öffnen" : "Zur Playlist hinzufügen");
        v.setOnClickPendingIntent(R.id.zurueck, tue(c, "zurueck"));
        v.setOnClickPendingIntent(R.id.pause, tue(c, "wechsle"));
        v.setOnClickPendingIntent(R.id.weiter, tue(c, "weiter"));
        v.setOnClickPendingIntent(R.id.dazu, oeffne(c, Anzeige.DAZU, 2));
        v.setOnClickPendingIntent(R.id.flaeche, oeffne(c, Anzeige.GROSS, 3));
        m.updateAppWidget(ich, v);
    }
    private static PendingIntent tue(Context c, String name) { return PendingIntent.getBroadcast(c, 0, new Intent(c, Widget.class).setAction("gk." + name), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
    private static PendingIntent oeffne(Context c, String was, int nr) { return PendingIntent.getActivity(c, nr, new Intent(c, Anzeige.class).putExtra(Anzeige.ZIEL, was), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
    /** Stark verkleinert und wieder vergrößert sieht das Cover aus wie hinter Milchglas. */
    private static Bitmap verschwommen(Bitmap b) {
        Bitmap winzig = Bitmap.createScaledBitmap(Bitmap.createScaledBitmap(b, 24, 24, true), 5, 3, true), aus = Bitmap.createBitmap(200, 50, Bitmap.Config.ARGB_8888);
        Canvas l = new Canvas(aus);
        l.drawBitmap(winzig, null, new android.graphics.Rect(-20, -20, 220, 70), new Paint(Paint.FILTER_BITMAP_FLAG));
        l.drawColor(Color.argb(120, 8, 8, 14));
        return aus;
    }
}
