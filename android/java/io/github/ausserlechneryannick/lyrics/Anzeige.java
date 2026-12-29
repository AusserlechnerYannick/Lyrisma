package io.github.ausserlechneryannick.lyrics;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

/** Vollbild-Anzeige: eine WebView mit der gemeinsamen Anzeige, gespeist aus Spotifys Mediensitzung. */
public class Anzeige extends Activity {
    private static final String SPOTIFY = "com.spotify.music", HOST = "appassets.androidplatform.net";
    private WebView web;
    private MediaSessionManager sitzungen;
    private ComponentName lauscher;
    private MediaController spieler;
    private boolean bereit, horcht;
    private volatile Bitmap cover;
    private int coverNr, coverWert;

    @Override protected void onCreate(Bundle alt) {
        super.onCreate(alt);
        sitzungen = getSystemService(MediaSessionManager.class);
        lauscher = new ComponentName(this, Lauscher.class);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(p);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        baueWeb();
    }

    private void baueWeb() {
        bereit = false;
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Handy(), "Handy");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest a) {
                return HOST.equals(a.getUrl().getHost()) ? eigene(a.getUrl().getPath()) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest a) {
                oeffne(new Intent(Intent.ACTION_VIEW, a.getUrl())); // fremde Seiten nie in der App, sie hätten sonst Zugriff auf "Handy"
                return true;
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                v.destroy();
                baueWeb();
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private WebResourceResponse eigene(String pfad) {
        try {
            if (pfad.startsWith("/cover/")) {
                Bitmap b = cover;
                if (b == null) return fehlt();
                ByteArrayOutputStream aus = new ByteArrayOutputStream();
                b.compress(Bitmap.CompressFormat.JPEG, 95, aus);
                return new WebResourceResponse("image/jpeg", null, new ByteArrayInputStream(aus.toByteArray()));
            }
            String art = pfad.endsWith(".js") ? "text/javascript" : "text/html";
            return new WebResourceResponse(art, "utf-8", getAssets().open(pfad.substring(1)));
        } catch (IOException e) {
            return fehlt();
        }
    }
    private static WebResourceResponse fehlt() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
    }

    // ---- Spotifys Mediensitzung
    private final MediaSessionManager.OnActiveSessionsChangedListener wechsel = this::waehle;
    private final MediaController.Callback horcher = new MediaController.Callback() {
        @Override public void onMetadataChanged(MediaMetadata m) { sende(); }
        @Override public void onPlaybackStateChanged(PlaybackState z) { sende(); }
        @Override public void onSessionDestroyed() { waehle(null); }
    };

    @Override protected void onStart() { super.onStart(); verbinde(); }
    @Override protected void onStop() {
        super.onStop();
        if (horcht) sitzungen.removeOnActiveSessionsChangedListener(wechsel);
        horcht = false;
        if (spieler != null) spieler.unregisterCallback(horcher);
        spieler = null;
    }
    private void verbinde() {
        if (!getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(lauscher)) { sende(); return; }
        if (!horcht) sitzungen.addOnActiveSessionsChangedListener(wechsel, lauscher);
        horcht = true;
        waehle(sitzungen.getActiveSessions(lauscher));
    }
    private void waehle(List<MediaController> alle) {
        if (spieler != null) spieler.unregisterCallback(horcher);
        spieler = null;
        if (alle != null) for (MediaController c : alle) if (SPOTIFY.equals(c.getPackageName())) { spieler = c; break; }
        if (spieler != null) spieler.registerCallback(horcher);
        sende();
    }

    private static String text(MediaMetadata m, String... namen) {
        for (String n : namen) { CharSequence t = m.getText(n); if (t != null && t.length() > 0) return t.toString(); }
        return "";
    }
    private String bild(MediaMetadata m) {
        for (String n : new String[] {MediaMetadata.METADATA_KEY_ALBUM_ART, MediaMetadata.METADATA_KEY_ART, MediaMetadata.METADATA_KEY_DISPLAY_ICON}) {
            Bitmap b = m.getBitmap(n);
            if (b == null) continue;
            if (b.getConfig() == Bitmap.Config.HARDWARE) b = b.copy(Bitmap.Config.ARGB_8888, false);
            int[] punkte = new int[256]; // Spotify schickt dasselbe Bild oft mehrmals, nur ein anderes zählt als neu
            Bitmap.createScaledBitmap(b, 16, 16, true).getPixels(punkte, 0, 16, 0, 0, 16, 16);
            int wert = Arrays.hashCode(punkte) * 31 + b.getWidth();
            if (wert != coverWert) { coverWert = wert; coverNr++; }
            cover = b;
            return "https://" + HOST + "/cover/" + coverNr;
        }
        return text(m, MediaMetadata.METADATA_KEY_ALBUM_ART_URI, MediaMetadata.METADATA_KEY_ART_URI, MediaMetadata.METADATA_KEY_DISPLAY_ICON_URI);
    }
    /** Schickt Lied, Stelle und Zustand an die Anzeige. */
    private void sende() {
        if (!bereit) return;
        MediaMetadata m = spieler == null ? null : spieler.getMetadata();
        PlaybackState z = spieler == null ? null : spieler.getPlaybackState();
        boolean spielt = z != null && z.getState() == PlaybackState.STATE_PLAYING;
        String art = !horcht ? "zugriff" : m == null ? "leer" : "";
        try {
            JSONObject o = new JSONObject().put("spielt", spielt);
            float tempo = z != null && z.getPlaybackSpeed() > 0 ? z.getPlaybackSpeed() : 1;
            long ms = z == null ? 0 : Math.max(0, z.getPosition());
            if (spielt && z.getLastPositionUpdateTime() > 0) ms += (long) ((SystemClock.elapsedRealtime() - z.getLastPositionUpdateTime()) * tempo);
            o.put("ms", ms).put("tempo", tempo).put("lied", m == null ? JSONObject.NULL : new JSONObject()
                .put("id", text(m, MediaMetadata.METADATA_KEY_MEDIA_ID))
                .put("titel", text(m, MediaMetadata.METADATA_KEY_TITLE, MediaMetadata.METADATA_KEY_DISPLAY_TITLE))
                .put("wer", text(m, MediaMetadata.METADATA_KEY_ARTIST, MediaMetadata.METADATA_KEY_ALBUM_ARTIST, MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE))
                .put("album", text(m, MediaMetadata.METADATA_KEY_ALBUM))
                .put("dauer", Math.max(0, m.getLong(MediaMetadata.METADATA_KEY_DURATION)))
                .put("bild", bild(m)));
            web.evaluateJavascript("gkZustand(" + o + ");gkStart('" + art + "')", null);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        if (spielt) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    // ---- Vollbild und Zurück
    @Override public void onWindowFocusChanged(boolean da) {
        super.onWindowFocusChanged(da);
        if (!da) return;
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.gkZurueck ? gkZurueck() : false", r -> { if (!"true".equals(r)) finish(); });
    }
    private void oeffne(Intent i) {
        try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (RuntimeException e) { Toast.makeText(this, "Dafür ist keine App installiert", Toast.LENGTH_LONG).show(); }
    }

    /** Befehle der Anzeige. Android ruft sie auf einem eigenen Faden auf. */
    private class Handy {
        @JavascriptInterface public void bereit() { runOnUiThread(() -> { bereit = true; verbinde(); }); }
        @JavascriptInterface public void hinweis(String t) { runOnUiThread(() -> Toast.makeText(Anzeige.this, t, Toast.LENGTH_LONG).show()); }
        @JavascriptInterface public void befehl(String name, long ms) {
            runOnUiThread(() -> {
                if (spieler == null) return;
                MediaController.TransportControls t = spieler.getTransportControls();
                switch (name) {
                    case "spiele": t.play(); break;
                    case "pause": t.pause(); break;
                    case "weiter": t.skipToNext(); break;
                    case "zurueck": t.skipToPrevious(); break;
                    case "stelle": t.seekTo(ms); break;
                }
            });
        }
        @JavascriptInterface public void erlaube() {
            runOnUiThread(() -> oeffne(Build.VERSION.SDK_INT >= 30
                ? new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, lauscher.flattenToString())
                : new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
        }
        @JavascriptInterface public void appInfo() { runOnUiThread(() -> oeffne(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)))); }
        @JavascriptInterface public void spotify() {
            runOnUiThread(() -> {
                Intent i = getPackageManager().getLaunchIntentForPackage(SPOTIFY);
                oeffne(i != null ? i : new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + SPOTIFY)));
            });
        }
    }
}
