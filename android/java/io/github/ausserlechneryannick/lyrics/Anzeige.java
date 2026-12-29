package io.github.ausserlechneryannick.lyrics;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.RoundedCorner;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Das ganze Spotify: sein Handy-Webplayer in einer WebView, darüber legt app.js den Glas-Look, die Bibliothek und die Lyrics-Anzeige. */
public class Anzeige extends Activity {
    static final String LYRICS = "lyrics";
    private static final String HOST = "open.spotify.com", START = "https://" + HOST + "/";
    static Anzeige offen; // für die Mediensteuerung in Wiedergabe
    private WebView web;
    private FrameLayout rahmen;
    private View deckel;
    private String frueh, app, raender = "";
    private boolean bereit, gross, spielt, lyricsGewuenscht, fremd;

    @Override protected void onCreate(Bundle alt) {
        super.onCreate(alt);
        offen = this;
        frueh = lies("frueh.js");
        app = lies("app.js");
        lyricsGewuenscht = getIntent().getBooleanExtra(LYRICS, false);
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

    private void baueWeb() {
        bereit = false;
        rahmen.removeAllViews();
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // das nächste Lied startet ohne Fingertipp
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString().replace("; wv", "").replaceAll("Version/\\S+ ", "")); // Spotify spielt nur in bekannten Browsern
        web.addJavascriptInterface(new Handy(), "Handy");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) { // Kopierschutz für die Wiedergabe, sonst nichts
                boolean kopierschutz = START.equals(r.getOrigin().toString()) && java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID);
                if (kopierschutz) r.grant(new String[] {PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID}); else r.deny();
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap b) {
                bereit = gross = false;
                vollbild();
                fremd = !HOST.equals(Uri.parse(url).getHost());
                rahmen.requestApplyInsets();
                if (fremd) { zeige(); return; }
                v.evaluateJavascript(frueh, null);
                v.evaluateJavascript("document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', () => {" + app + "}) : (() => {" + app + "})()", null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest a) {
                if (!a.isForMainFrame() || darf(a.getUrl())) return false;
                oeffne(new Intent(Intent.ACTION_VIEW, a.getUrl()));
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest a, WebResourceError e) {
                if (!a.isForMainFrame()) return;
                v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='margin:0;height:100vh;display:grid;place-content:center;justify-items:center;gap:22px;background:#0a0912;color:#fff;font:17px sans-serif;text-align:center'>Keine Verbindung zu Spotify"
                    + "<a href='" + START + "' style='padding:14px 26px;border-radius:99px;background:#fff;color:#000;font-weight:700;text-decoration:none'>Nochmal versuchen</a>", "text/html", "utf-8", null);
                zeige();
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                rahmen.removeAllViews();
                v.destroy();
                Wiedergabe.setze(Anzeige.this, null);
                baueWeb();
                return true;
            }
        });
        rahmen.addView(web);
        ImageView zeichen = new ImageView(this); // deckt den ungestalteten Webplayer zu, bis app.js fertig ist
        zeichen.setImageResource(R_VORN());
        FrameLayout d = new FrameLayout(this);
        d.setBackgroundColor(Color.BLACK);
        int breit = (int) (190 * getResources().getDisplayMetrics().density);
        d.addView(zeichen, new FrameLayout.LayoutParams(breit, breit, Gravity.CENTER));
        deckel = d;
        rahmen.addView(d);
        d.postDelayed(this::zeige, 12000);
        web.loadUrl(START);
    }
    private int R_VORN() { return getResources().getIdentifier("vorn", "drawable", getPackageName()); }
    private void zeige() {
        View d = deckel;
        deckel = null;
        if (d != null) d.animate().alpha(0).setDuration(260).withEndAction(() -> rahmen.removeView(d));
    }
    /** Spotify selbst und die Anmeldung über Google, Facebook oder Apple bleiben in der App, alles andere öffnet der Browser. */
    private static boolean darf(Uri u) {
        String h = String.valueOf(u.getHost());
        return "https".equals(u.getScheme()) && (h.equals(HOST) || h.equals("accounts.spotify.com") || h.equals("challenge.spotify.com") || h.equals("accounts.google.com") || h.equals("appleid.apple.com") || h.equals("www.facebook.com") || h.equals("m.facebook.com"));
    }
    private String lies(String name) {
        try (InputStream ein = getAssets().open(name)) {
            ByteArrayOutputStream aus = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            for (int n; (n = ein.read(b)) > 0; ) aus.write(b, 0, n);
            return aus.toString("UTF-8");
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }
    void rufe(String js) { if (bereit) web.evaluateJavascript(js, null); }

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
        if (gross && spielt) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (gross) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars());
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | (gross ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION : 0));
    }
    @Override public void onWindowFocusChanged(boolean da) { super.onWindowFocusChanged(da); if (da) vollbild(); }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (!i.getBooleanExtra(LYRICS, false)) return;
        if (bereit) rufe("gkOeffne()"); else lyricsGewuenscht = true;
    }
    @Override public void onBackPressed() {
        if (!bereit) { zurueck(); return; }
        web.evaluateJavascript("gkZurueck()", r -> { if (!"true".equals(r)) zurueck(); });
    }
    private void zurueck() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); } // die Musik läuft weiter
    @Override protected void onStop() { super.onStop(); CookieManager.getInstance().flush(); } // sonst wäre die Anmeldung nach einem Absturz weg
    @Override protected void onDestroy() {
        super.onDestroy();
        if (offen == this) offen = null;
        Wiedergabe.setze(this, null);
        web.destroy();
    }
    private void oeffne(Intent i) {
        try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (RuntimeException e) { Toast.makeText(this, "Dafür ist keine App installiert", Toast.LENGTH_LONG).show(); }
    }

    /** Aufrufe aus app.js. Android ruft sie auf einem eigenen Faden auf, fremde Seiten (Anmeldung) bekommen keine Wirkung. */
    private class Handy {
        private void tu(Runnable r) { runOnUiThread(() -> { if (HOST.equals(Uri.parse(String.valueOf(web.getUrl())).getHost())) r.run(); }); }
        @JavascriptInterface public void bereit() {
            tu(() -> {
                bereit = true;
                rufe(raender);
                if (lyricsGewuenscht) rufe("gkOeffne()");
                lyricsGewuenscht = false;
                web.postDelayed(Anzeige.this::zeige, 120);
            });
        }
        @JavascriptInterface public void hinweis(String t) { tu(() -> Toast.makeText(Anzeige.this, t, Toast.LENGTH_LONG).show()); }
        @JavascriptInterface public void anzeige(boolean an) { tu(() -> { gross = an; vollbild(); }); }
        @JavascriptInterface public void zustand(String lied) {
            tu(() -> {
                try {
                    JSONObject o = lied.isEmpty() ? null : new JSONObject(lied);
                    spielt = o != null && o.getBoolean("spielt");
                    Wiedergabe.setze(Anzeige.this, o);
                    vollbild();
                } catch (JSONException e) {
                    throw new IllegalStateException(e);
                }
            });
        }
    }
}
