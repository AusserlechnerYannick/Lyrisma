package io.github.ausserlechneryannick.lyrics;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/** Hält die Musik im Hintergrund am Leben und zeigt sie in Benachrichtigung und Sperrbildschirm, dort lässt sie sich auch steuern. */
public class Wiedergabe extends Service {
    private static final String KANAL = "wiedergabe";
    private static JSONObject lied;
    private static Wiedergabe laeuft;
    private MediaSession sitzung;
    private Bitmap cover;
    private String coverVon = "";

    /** Neuer Stand aus dem Webplayer, null beendet den Dienst. */
    static void setze(Context c, JSONObject neu) {
        lied = neu;
        if (neu == null) { c.stopService(new Intent(c, Wiedergabe.class)); return; }
        if (laeuft != null) laeuft.zeige();
        else if (neu.optBoolean("spielt")) {
            try { c.startForegroundService(new Intent(c, Wiedergabe.class)); }
            catch (IllegalStateException e) { android.util.Log.w("Lyrisma", "Dienst darf im Hintergrund nicht starten", e); }
        }
    }

    @Override public void onCreate() {
        super.onCreate();
        laeuft = this;
        NotificationChannel k = new NotificationChannel(KANAL, "Wiedergabe", NotificationManager.IMPORTANCE_LOW);
        getSystemService(NotificationManager.class).createNotificationChannel(k);
        sitzung = new MediaSession(this, "Lyrisma");
        sitzung.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { befehl("spiele", 0); }
            @Override public void onPause() { befehl("pause", 0); }
            @Override public void onSkipToNext() { befehl("weiter", 0); }
            @Override public void onSkipToPrevious() { befehl("zurueck", 0); }
            @Override public void onSeekTo(long ms) { befehl("stelle", ms); }
        });
        sitzung.setSessionActivity(oeffnen());
        sitzung.setActive(true);
    }
    @Override public int onStartCommand(Intent i, int f, int id) {
        if (i != null && i.getAction() != null) befehl(i.getAction(), 0);
        zeige();
        return START_NOT_STICKY;
    }
    private static void befehl(String name, long ms) { if (Anzeige.offen != null) Anzeige.offen.rufe("gkBefehl('" + name + "'," + ms + ")"); }

    private void zeige() {
        JSONObject l = lied == null ? new JSONObject() : lied;
        boolean spielt = l.optBoolean("spielt");
        String bild = l.optString("bild");
        if (!bild.equals(coverVon)) { coverVon = bild; cover = null; ladeCover(bild); }
        sitzung.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, l.optString("titel")).putString(MediaMetadata.METADATA_KEY_ARTIST, l.optString("wer"))
            .putString(MediaMetadata.METADATA_KEY_ALBUM, l.optString("album")).putLong(MediaMetadata.METADATA_KEY_DURATION, l.optLong("dauer")).putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, cover).build());
        sitzung.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_SEEK_TO)
            .setState(spielt ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, l.optLong("ms"), spielt ? 1 : 0).build());
        Notification n = new Notification.Builder(this, KANAL).setSmallIcon(getResources().getIdentifier("funke", "drawable", getPackageName())).setLargeIcon(cover)
            .setContentTitle(l.optString("titel")).setContentText(l.optString("wer")).setContentIntent(oeffnen()).setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(spielt)
            .addAction(knopf(android.R.drawable.ic_media_previous, "Zurück", "zurueck")).addAction(spielt ? knopf(android.R.drawable.ic_media_pause, "Pause", "pause") : knopf(android.R.drawable.ic_media_play, "Abspielen", "spiele"))
            .addAction(knopf(android.R.drawable.ic_media_next, "Weiter", "weiter")).setStyle(new Notification.MediaStyle().setMediaSession(sitzung.getSessionToken()).setShowActionsInCompactView(0, 1, 2)).build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK); else startForeground(1, n);
    }
    private Notification.Action knopf(int symbol, String name, String tut) {
        PendingIntent p = PendingIntent.getService(this, tut.hashCode(), new Intent(this, Wiedergabe.class).setAction(tut), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Action.Builder(Icon.createWithResource(this, symbol), name, p).build();
    }
    private PendingIntent oeffnen() { return PendingIntent.getActivity(this, 0, new Intent(this, Anzeige.class), PendingIntent.FLAG_IMMUTABLE); }
    private void ladeCover(String adresse) {
        if (!adresse.startsWith("https://")) return;
        new Thread(() -> {
            try {
                HttpURLConnection v = (HttpURLConnection) new URL(adresse).openConnection();
                v.setConnectTimeout(8000);
                v.setReadTimeout(8000);
                try (InputStream ein = v.getInputStream()) {
                    Bitmap b = BitmapFactory.decodeStream(ein);
                    new Handler(Looper.getMainLooper()).post(() -> { if (laeuft == this && adresse.equals(coverVon) && b != null) { cover = b; zeige(); } });
                } finally { v.disconnect(); }
            } catch (java.io.IOException e) {
                android.util.Log.w("Lyrisma", "Cover für die Benachrichtigung fehlt", e);
            }
        }).start();
    }
    @Override public void onTaskRemoved(Intent i) { stopSelf(); if (Anzeige.offen != null) Anzeige.offen.finishAndRemoveTask(); } // aus der Übersicht gewischt heißt aus
    @Override public void onDestroy() { super.onDestroy(); laeuft = null; sitzung.release(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
