package io.github.ausserlechneryannick.lyrics;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Log;
import android.view.Gravity;
import android.view.RoundedCorner;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Locale;
import java.util.List;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/** Die Oberfläche. Sie liegt ganz in der APK und holt nur Daten von Spotify, gespielt wird in der Spotify-App (siehe Spotify.java). */
public class Anzeige extends Activity {
    static final String ZIEL = "ziel", LYRICS = "gkOeffne()", DAZU = "gkDazu()", GROSS = "gkGross()";
    static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/";
    private static final String SPOTIFY = "https://open.spotify.com/";
    static Anzeige offen;
    private WebView web, quelle;
    private FrameLayout rahmen;
    private View deckel;
    private String raender = "", danach = "";
    private boolean bereit, gross, wach, fremd, sichtbar;

    @Override protected void onCreate(Bundle alt) {
        super.onCreate(alt);
        offen = this;
        merke(getIntent());
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(p);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        rahmen = new FrameLayout(this);
        rahmen.setBackgroundColor(0xff121212);
        setContentView(rahmen);
        rahmen.setOnApplyWindowInsetsListener((v, i) -> { passeAn(i); return i; });
        baueWeb();
    }

    private WebView neuesWeb() {
        WebView w = new WebView(this);
        w.setBackgroundColor(Color.BLACK);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString().replace("; wv", "").replaceAll("Version/\\S+ ", "")); // die Anmeldung nimmt nur bekannte Browser
        return w;
    }
    private void baueWeb() {
        bereit = false;
        rahmen.removeAllViews();
        web = neuesWeb();
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false); // stumme Canvas-Videos
        web.addJavascriptInterface(new Handy(), "Handy");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest a) {
                return HOST.equals(a.getUrl().getHost()) ? eigeneDatei(String.valueOf(a.getUrl().getPath())) : null;
            }
            @Override public void onPageStarted(WebView v, String url, Bitmap b) {
                bereit = gross = false;
                vollbild();
                fremd = !HOST.equals(Uri.parse(url).getHost());
                v.setSystemGestureExclusionRects(List.of());
                rahmen.requestApplyInsets();
                if (fremd) zeige();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest a) {
                if (!a.isForMainFrame()) return false;
                String h = String.valueOf(a.getUrl().getHost());
                if (h.equals("open.spotify.com") || h.equals("www.spotify.com")) { CookieManager.getInstance().flush(); v.loadUrl(START); return true; } // Anmeldung fertig
                if (darf(a.getUrl())) return false;
                oeffne(new Intent(Intent.ACTION_VIEW, a.getUrl()));
                return true;
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                quelle = null;
                rahmen.removeAllViews();
                v.destroy();
                baueWeb();
                return true;
            }
        });
        rahmen.addView(web);
        ImageView zeichen = new ImageView(this);
        zeichen.setImageResource(R.drawable.vorn);
        FrameLayout d = new FrameLayout(this);
        d.setBackgroundColor(Color.BLACK);
        int breit = (int) (190 * getResources().getDisplayMetrics().density);
        d.addView(zeichen, new FrameLayout.LayoutParams(breit, breit, Gravity.CENTER));
        deckel = d;
        rahmen.addView(d);
        d.postDelayed(this::zeige, 6000);
        web.loadUrl(START);
    }
    private void zeige() {
        View d = deckel;
        deckel = null;
        if (d != null) d.animate().alpha(0).setDuration(180).withEndAction(() -> rahmen.removeView(d));
    }
    /** Die Anmeldung über Spotify, Google, Facebook oder Apple bleibt in der App, alles andere öffnet der Browser. */
    private static boolean darf(Uri u) {
        String h = String.valueOf(u.getHost());
        return "https".equals(u.getScheme()) && (h.equals(HOST) || h.equals("accounts.spotify.com") || h.equals("challenge.spotify.com") || h.equals("accounts.google.com") || h.equals("appleid.apple.com") || h.equals("www.facebook.com") || h.equals("m.facebook.com"));
    }
    private WebResourceResponse eigeneDatei(String pfad) {
        try {
            if (pfad.startsWith("/cover/")) {
                Bitmap b = Spotify.von(this).cover();
                if (b == null) return leer(404);
                ByteArrayOutputStream aus = new ByteArrayOutputStream();
                b.compress(Bitmap.CompressFormat.JPEG, 92, aus);
                return new WebResourceResponse("image/jpeg", null, new ByteArrayInputStream(aus.toByteArray()));
            }
            if (pfad.equals("/")) return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
            if (pfad.equals("/app.js")) return new WebResourceResponse("text/javascript", "utf-8", getAssets().open("app.js"));
        } catch (IOException e) { Log.w("Lyrisma", "Datei fehlt: " + pfad, e); }
        return leer(404);
    }
    private static WebResourceResponse leer(int nr) { return new WebResourceResponse("text/plain", "utf-8", nr, "leer", new HashMap<>(), new ByteArrayInputStream(new byte[0])); }
    void rufe(String js) { if (bereit) web.evaluateJavascript(js, null); }

    // ---- Zugang zu den Daten: Spotifys eigene Webseite lädt kurz unsichtbar, ihre Anfragen tragen das Token
    private SharedPreferences ablage() { return getSharedPreferences("zugang", MODE_PRIVATE); }
    private boolean angemeldet() { String k = CookieManager.getInstance().getCookie(SPOTIFY); return k != null && k.contains("sp_dc="); }
    private String zugang() {
        SharedPreferences a = ablage();
        boolean passt = a.getBoolean("an", false) == angemeldet(); // nach An- oder Abmelden gilt das alte Token nicht mehr
        try { return new JSONObject().put("auth", passt ? a.getString("auth", "") : "").put("client", a.getString("client", "")).put("seit", a.getLong("seit", 0)).put("an", angemeldet()).toString(); }
        catch (JSONException e) { throw new IllegalStateException(e); }
    }
    private void holeZugang() {
        if (quelle != null) return;
        WebView q = quelle = neuesWeb();
        q.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest a) {
                String h = String.valueOf(a.getUrl().getHost()), art = String.valueOf(a.getUrl().getPath());
                String auth = kopf(a.getRequestHeaders(), "authorization"), client = kopf(a.getRequestHeaders(), "client-token");
                if (h.endsWith(".spotify.com") && auth.startsWith("Bearer ") && !client.isEmpty()) runOnUiThread(() -> zugangDa(q, auth, client));
                return h.endsWith("scdn.co") || art.endsWith(".woff2") || art.endsWith(".css") || h.contains("cookielaw") || h.contains("google") ? leer(204) : null; // nur das Nötige laden
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { return true; } // das große WebView baut neu
        });
        q.loadUrl(SPOTIFY);
        q.postDelayed(() -> zugangDa(q, "", ""), 25000);
    }
    private static String kopf(Map<String, String> k, String name) { for (Map.Entry<String, String> e : k.entrySet()) if (e.getKey().equalsIgnoreCase(name)) return e.getValue(); return ""; }
    private void zugangDa(WebView q, String auth, String client) {
        if (quelle != q) return;
        quelle = null;
        q.stopLoading();
        q.destroy();
        if (!auth.isEmpty()) ablage().edit().putString("auth", auth).putString("client", client).putLong("seit", System.currentTimeMillis()).putBoolean("an", angemeldet()).apply();
        rufe("gkZugang(" + (auth.isEmpty() ? "null" : zugang()) + ")");
    }

    /** Ränder für Statusleiste, Kameraloch, Gestenleiste und die echten Bildschirmecken, in CSS-Pixeln. */
    private void passeAn(WindowInsets i) {
        float dichte = getResources().getDisplayMetrics().density;
        int oben, unten, tastatur = 0, ecke = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets r = i.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            oben = r.top;
            unten = r.bottom;
            tastatur = i.getInsets(WindowInsets.Type.ime()).bottom;
        } else {
            oben = i.getStableInsetTop();
            unten = i.getStableInsetBottom();
        }
        if (Build.VERSION.SDK_INT >= 31) {
            RoundedCorner k = i.getRoundedCorner(RoundedCorner.POSITION_TOP_LEFT);
            if (k != null) ecke = k.getRadius();
        }
        FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) web.getLayoutParams();
        int rand = fremd ? oben : 0, fuss = Math.max(tastatur, fremd ? unten : 0); // Anmeldeseiten kennen unsere Ränder nicht
        if (p.bottomMargin != fuss || p.topMargin != rand) { p.topMargin = rand; p.bottomMargin = fuss; web.setLayoutParams(p); }
        raender = String.format(Locale.ROOT, "gkRaender(%.1f,%.1f,%.1f,%b)", oben / dichte, tastatur > 0 ? 0f : unten / dichte, ecke / dichte, tastatur > 0);
        rufe(raender);
    }
    /** In der Lyrics-Anzeige sind die Systemleisten weg und der Bildschirm bleibt an, solange Musik läuft. */
    private void vollbild() {
        if (gross && wach) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (gross) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars());
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | (gross ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION : 0));
    }
    @Override public void onWindowFocusChanged(boolean da) { super.onWindowFocusChanged(da); if (da) vollbild(); }
    private void merke(Intent i) { String z = i.getStringExtra(ZIEL); if (LYRICS.equals(z) || DAZU.equals(z) || GROSS.equals(z)) danach = z; } // nur Bekanntes ausführen, die Activity ist für alle offen
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); merke(i); if (bereit && !danach.isEmpty()) { rufe(danach); danach = ""; } }
    @Override public void onBackPressed() {
        if (!bereit) { if (fremd) { if (web.canGoBack()) web.goBack(); else web.loadUrl(START); } else moveTaskToBack(true); return; }
        web.evaluateJavascript("gkZurueck()", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }
    @Override protected void onStart() { super.onStart(); sichtbar = true; web.onResume(); if (zugriff()) Spotify.von(this).wecke(); rufe("gkDa(true)"); }
    @Override protected void onStop() { super.onStop(); sichtbar = false; rufe("gkDa(false)"); web.postDelayed(() -> { if (!sichtbar) web.onPause(); }, 300); Spotify.von(this).schlafe(); CookieManager.getInstance().flush(); }
    @Override protected void onDestroy() { super.onDestroy(); if (offen == this) offen = null; if (quelle != null) quelle.destroy(); web.destroy(); }
    private boolean zugriff() { String l = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners"); return l != null && l.contains(getPackageName() + "/"); }
    private void oeffne(Intent i) {
        try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (RuntimeException e) { Toast.makeText(this, "Dafür ist keine App installiert", Toast.LENGTH_LONG).show(); }
    }

    /** Aufrufe aus app.js. Fremde Seiten (Anmeldung) sehen das Objekt auch, bekommen aber nichts und bewirken nichts. */
    private class Handy {
        private void tu(Runnable r) { runOnUiThread(() -> { if (!fremd) r.run(); }); }
        private Spotify spotify() { return Spotify.von(Anzeige.this); }
        @JavascriptInterface public void bereit() { tu(() -> { bereit = true; rufe(raender); rufe("gkZustand(" + spotify().stand() + ")"); if (!danach.isEmpty()) rufe(danach); danach = ""; web.postDelayed(Anzeige.this::zeige, 60); }); }
        @JavascriptInterface public String zugang() { return fremd ? "{}" : Anzeige.this.zugang(); }
        @JavascriptInterface public void neuerZugang() { tu(Anzeige.this::holeZugang); }
        @JavascriptInterface public void anmelden() { tu(() -> web.loadUrl("https://accounts.spotify.com/login?continue=" + Uri.encode(SPOTIFY))); }
        @JavascriptInterface public void abmelden() { tu(() -> { ablage().edit().clear().apply(); CookieManager.getInstance().removeAllCookies(x -> web.loadUrl(START)); }); }
        @JavascriptInterface public boolean zugriff() { return Anzeige.this.zugriff(); }
        @JavascriptInterface public void zugriffOeffnen() {
            tu(() -> oeffne(Build.VERSION.SDK_INT >= 30 ? new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, new ComponentName(Anzeige.this, Lauscher.class).flattenToString()) : new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
        }
        @JavascriptInterface public void appInfo() { tu(() -> oeffne(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())))); }
        @JavascriptInterface public boolean spotifyDa() { return spotify().installiert(); }
        @JavascriptInterface public String geraet() { return Build.MODEL + "\n" + Settings.Global.getString(getContentResolver(), Settings.Global.DEVICE_NAME); }
        @JavascriptInterface public void gemerkt(String titel, boolean an) { tu(() -> Widget.gemerkt(Anzeige.this, an ? titel : "")); }
        @JavascriptInterface public void wecke() { tu(() -> spotify().wecke()); }
        @JavascriptInterface public void befehl(String name, double ms) { tu(() -> { if (!spotify().befehl(name, (long) ms)) rufe("gkGingNicht('" + (name.matches("[a-z]+") ? name : "") + "')"); }); }
        @JavascriptInterface public void spieleUri(String uri) { tu(() -> { if (uri.startsWith("spotify:")) rufe("gkWeg('" + spotify().spieleUri(uri) + "')"); }); }
        @JavascriptInterface public void inSpotify(String uri) { tu(() -> { if (uri.isEmpty() || uri.startsWith("spotify:") || uri.startsWith("https://open.spotify.com/") || uri.startsWith("https://spotify.link/") || uri.startsWith("https://spotify.app.link/")) { if (!spotify().oeffne(uri)) Toast.makeText(Anzeige.this, "Spotify ist nicht installiert", Toast.LENGTH_LONG).show(); } }); }
        @JavascriptInterface public void imBrowser(String url) { tu(() -> { if (url.startsWith("https://")) oeffne(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }); }
        @JavascriptInterface public void teile(String url) { tu(() -> oeffne(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, url), null))); }
        @JavascriptInterface public void kopiere(String text) { tu(() -> { getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Lyrisma", text)); Toast.makeText(Anzeige.this, "Kopiert", Toast.LENGTH_SHORT).show(); }); }
        @JavascriptInterface public String schlange() { return fremd ? "[]" : spotify().schlange(); }
        @JavascriptInterface public String gehoert() { return fremd ? "{}" : spotify().gehoert(); }
        @JavascriptInterface public String kann() { return fremd ? "" : spotify().kann(); }
        @JavascriptInterface public void anzeige(boolean an) { tu(() -> { gross = an; vollbild(); }); }
        /** In diesem Streifen (CSS-Pixel) gehört Wischen ab dem Rand der App, sonst nähme es die Zurück-Geste. */
        @JavascriptInterface public void randfrei(double oben, double unten) {
            float d = getResources().getDisplayMetrics().density;
            tu(() -> web.setSystemGestureExclusionRects(unten > oben ? List.of(new Rect(0, (int) (oben * d), web.getWidth(), (int) (unten * d))) : List.of()));
        }
        @JavascriptInterface public void wach(boolean an) { tu(() -> { wach = an; vollbild(); }); }
    }
}
