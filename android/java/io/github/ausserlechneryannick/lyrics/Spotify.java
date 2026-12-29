package io.github.ausserlechneryannick.lyrics;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.media.MediaMetadata;
import android.media.browse.MediaBrowser;
import android.media.session.MediaController;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.view.KeyEvent;
import java.time.LocalDate;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Steuert die installierte Spotify-App über Androids Mediensteuerung. Ton, Downloads und Tonqualität bleiben ganz bei ihr. */
final class Spotify extends MediaController.Callback {
    static final String PAKET = "com.spotify.music";
    private static Spotify eins;
    static synchronized Spotify von(Context c) { if (eins == null) eins = new Spotify(c.getApplicationContext()); return eins; }

    private final Context app;
    private final Handler faden = new Handler(Looper.getMainLooper());
    private final Runnable melder = this::melde;
    private MediaController c;
    private MediaBrowser browser;
    private long spieltSeit; // für die Hörminuten
    private Spotify(Context app) { this.app = app; }

    /** Die Mediensitzung von Spotify, null wenn es gerade keine gibt. */
    void nimm(MediaController neu) {
        if (c != null && neu != null && c.getSessionToken().equals(neu.getSessionToken())) return;
        if (c != null) c.unregisterCallback(this);
        c = neu;
        if (c != null) c.registerCallback(this, faden);
        melde();
    }
    /** Von der Liste der aktiven Sitzungen. Eine über den Dienst geholte bleibt, auch wenn sie dort gerade fehlt. */
    void ausListe(MediaController neu) { if (neu != null || browser == null || !browser.isConnected()) nimm(neu); }
    @Override public void onPlaybackStateChanged(PlaybackState s) { bald(); }
    @Override public void onMetadataChanged(MediaMetadata m) { bald(); }
    @Override public void onSessionDestroyed() { nimm(null); }
    private void bald() { faden.removeCallbacks(melder); faden.postDelayed(melder, 50); } // Lied, Bild und Stand kommen einzeln an
    private void melde() {
        zaehle();
        if (Anzeige.offen != null) Anzeige.offen.rufe("gkZustand(" + stand() + ")");
        Widget.male(app);
    }

    boolean spielt() { PlaybackState s = c == null ? null : c.getPlaybackState(); return s != null && (s.getState() == PlaybackState.STATE_PLAYING || s.getState() == PlaybackState.STATE_BUFFERING); }
    String feld(String name) { MediaMetadata m = c == null ? null : c.getMetadata(); CharSequence t = m == null ? null : m.getText(name); return t == null ? "" : t.toString(); }
    Bitmap cover() {
        MediaMetadata m = c == null ? null : c.getMetadata();
        if (m == null) return null;
        Bitmap b = m.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
        if (b == null) b = m.getBitmap(MediaMetadata.METADATA_KEY_ART);
        return b != null ? b : m.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON);
    }
    JSONObject stand() {
        JSONObject o = new JSONObject();
        try {
            PlaybackState s = c == null ? null : c.getPlaybackState();
            MediaMetadata m = c == null ? null : c.getMetadata();
            o.put("da", c != null);
            if (m == null) return o;
            Bitmap b = cover();
            long ms = s == null ? 0 : s.getPosition();
            if (s != null && s.getState() == PlaybackState.STATE_PLAYING) ms += (long) ((SystemClock.elapsedRealtime() - s.getLastPositionUpdateTime()) * s.getPlaybackSpeed());
            o.put("id", feld(MediaMetadata.METADATA_KEY_MEDIA_ID)).put("titel", feld(MediaMetadata.METADATA_KEY_TITLE)).put("wer", feld(MediaMetadata.METADATA_KEY_ARTIST)).put("album", feld(MediaMetadata.METADATA_KEY_ALBUM))
                .put("bild", b == null ? "" : Anzeige.START + "cover/" + b.getGenerationId() + ".jpg").put("dauer", m.getLong(MediaMetadata.METADATA_KEY_DURATION)).put("ms", Math.max(0, ms)).put("spielt", spielt());
        } catch (JSONException e) { throw new IllegalStateException(e); }
        return o;
    }

    /** Weckt Spotify im Hintergrund. Lässt es uns an seine Sitzung, geht die Steuerung auch ohne Benachrichtigungszugriff. */
    void wecke() {
        if (c != null || browser != null) return;
        List<ResolveInfo> d = app.getPackageManager().queryIntentServices(new Intent("android.media.browse.MediaBrowserService").setPackage(PAKET), 0);
        if (d.isEmpty()) return;
        browser = new MediaBrowser(app, new ComponentName(PAKET, d.get(0).serviceInfo.name), new MediaBrowser.ConnectionCallback() {
            @Override public void onConnected() { if (c == null) nimm(new MediaController(app, browser.getSessionToken())); }
            @Override public void onConnectionFailed() { schlafe(); }
        }, null);
        try { browser.connect(); } catch (RuntimeException e) { Log.w("Lyrisma", "Spotify lässt sich nicht wecken", e); browser = null; }
    }
    void schlafe() { if (browser != null) { MediaBrowser b = browser; browser = null; b.disconnect(); } }
    /** Wie der Knopf am Kopfhörer: startet Spotify auch dann, wenn es noch keine Sitzung hat. */
    private void druecke() {
        Intent i = new Intent(Intent.ACTION_MEDIA_BUTTON).setPackage(PAKET);
        for (ResolveInfo r : app.getPackageManager().queryBroadcastReceivers(i, 0)) {
            for (int art : new int[] {KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP})
                app.sendOrderedBroadcast(new Intent(i).setClassName(PAKET, r.activityInfo.name).putExtra(Intent.EXTRA_KEY_EVENT, new KeyEvent(art, KeyEvent.KEYCODE_MEDIA_PLAY)), null);
            return;
        }
    }

    boolean befehl(String name, long ms) {
        if (c == null) { if (!name.equals("spiele") && !name.equals("wechsle")) return false; druecke(); return true; }
        MediaController.TransportControls t = c.getTransportControls();
        switch (name) {
            case "wechsle": if (spielt()) t.pause(); else t.play(); return true;
            case "spiele": t.play(); return true;
            case "pause": t.pause(); return true;
            case "weiter": t.skipToNext(); return true;
            case "zurueck": t.skipToPrevious(); return true;
            case "stelle": t.seekTo(ms); return true;
            case "schlange": t.skipToQueueItem(ms); return true;
            case "mischen": return eigene("SHUFFLE", t);
            case "wiederholen": return eigene("REPEAT", t);
            default: return false;
        }
    }
    private boolean eigene(String wort, MediaController.TransportControls t) { // Spotifys Zusatzknöpfe
        PlaybackState s = c.getPlaybackState();
        if (s != null) for (PlaybackState.CustomAction a : s.getCustomActions()) if (a.getAction().toUpperCase().contains(wort)) { t.sendCustomAction(a, null); return true; }
        return false;
    }
    /** Startet einen Song ohne Internet. Kann die Sitzung das nicht, öffnet sich Spotify auf der passenden Seite. */
    String spieleUri(String uri) {
        PlaybackState s = c == null ? null : c.getPlaybackState();
        if (s != null && (s.getActions() & PlaybackState.ACTION_PLAY_FROM_URI) != 0) { c.getTransportControls().playFromUri(Uri.parse(uri), new Bundle()); return "sitzung"; }
        return oeffne(uri) ? "app" : "";
    }
    boolean oeffne(String uri) {
        Intent i = uri.isEmpty() ? app.getPackageManager().getLaunchIntentForPackage(PAKET) : new Intent(Intent.ACTION_VIEW, Uri.parse(uri)).setPackage(PAKET);
        if (i == null) return false;
        try { (Anzeige.offen != null ? Anzeige.offen : app).startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; }
        catch (RuntimeException e) { Log.w("Lyrisma", "Spotify öffnet " + uri + " nicht", e); return false; }
    }
    boolean installiert() { try { app.getPackageManager().getPackageInfo(PAKET, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; } }

    String schlange() {
        JSONArray a = new JSONArray();
        List<MediaSession.QueueItem> q = c == null ? null : c.getQueue();
        try {
            if (q != null) for (MediaSession.QueueItem i : q) a.put(new JSONObject().put("nr", i.getQueueId()).put("uri", String.valueOf(i.getDescription().getMediaId())).put("name", String.valueOf(i.getDescription().getTitle())).put("zusatz", i.getDescription().getSubtitle() == null ? "" : i.getDescription().getSubtitle().toString()));
        } catch (JSONException e) { throw new IllegalStateException(e); }
        return a.toString();
    }
    /** Was die Sitzung kann, für das Protokoll in den Einstellungen. */
    String kann() {
        PlaybackState s = c == null ? null : c.getPlaybackState();
        if (s == null) return "keine Sitzung";
        StringBuilder t = new StringBuilder("Aktionen " + s.getActions() + ", eigene:");
        for (PlaybackState.CustomAction a : s.getCustomActions()) t.append(' ').append(a.getAction());
        return t.append(", Kennung \"").append(feld(MediaMetadata.METADATA_KEY_MEDIA_ID)).append('"').toString();
    }

    // Hörminuten je Tag, gezählt seit der Installation von Lyrisma
    private SharedPreferences minuten() { return app.getSharedPreferences("hoeren", Context.MODE_PRIVATE); }
    private void zaehle() {
        long jetzt = SystemClock.elapsedRealtime();
        if (spieltSeit > 0) { String tag = LocalDate.now().toString(); minuten().edit().putLong(tag, minuten().getLong(tag, 0) + jetzt - spieltSeit).apply(); }
        spieltSeit = spielt() ? jetzt : 0;
    }
    String gehoert() { zaehle(); return new JSONObject(minuten().getAll()).toString(); }
}
