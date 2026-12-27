package io.github.framsudo.planner;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;

/** Le planner dans une fenêtre Android. L'interface vient de l'APK, aucun site n'est chargé. */
public class Principale extends Activity {
    // l'adresse que Google réserve à cet usage : rien ne part sur le réseau, chaque demande est servie depuis l'APK
    private static final String HOTE = "appassets.androidplatform.net";
    private static final String ORIGINE = "https://" + HOTE + "/";
    private static final int CHOISIR = 1, ENREGISTRER = 2;

    private WebView web;
    private Maj maj;
    private ValueCallback<Uri[]> attendFichier;
    private String aEcrire;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(11, 8, 10));
        FrameLayout cadre = new FrameLayout(this);
        cadre.setBackgroundColor(Color.rgb(11, 8, 10));
        cadre.addView(web);
        // la page reste entre les barres du téléphone et au-dessus du clavier
        cadre.setOnApplyWindowInsetsListener((v, i) -> {
            v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
            return i.consumeSystemWindowInsets();
        });
        setContentView(cadre);
        maj = new Maj(this, (e, x) -> runOnUiThread(() -> { if (web != null) web.evaluateJavascript("self.MAJ_ETAT&&MAJ_ETAT(" + org.json.JSONObject.quote(e) + "," + org.json.JSONObject.quote(x) + ")", null); }));

        WebSettings r = web.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);
        r.setDatabaseEnabled(true);
        r.setAllowFileAccess(false);
        r.setTextZoom(100);
        web.addJavascriptInterface(new Pont(), "Pont");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Fenetre());
        web.loadUrl(ORIGINE);
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (!HOTE.equals(u.getHost())) return null;
            String f = u.getPath() == null || u.getPath().equals("/") ? "index.html" : u.getPath().substring(1);
            try {
                InputStream s = getAssets().open("appli/" + f);
                return new WebResourceResponse(type(f), "utf-8", 200, "OK", Collections.singletonMap("Cache-Control", "no-cache"), s);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", Collections.<String, String>emptyMap(), new java.io.ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            if (HOTE.equals(q.getUrl().getHost())) return false;
            dehors(q.getUrl());
            return true;
        }

        private String type(String f) {
            String x = f.substring(f.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
            switch (x) {
                case "html": return "text/html";
                case "js": return "text/javascript";
                case "png": return "image/png";
                case "woff2": return "font/woff2";
                case "webmanifest": return "application/manifest+json";
                default: return "application/octet-stream";
            }
        }
    }

    private void dehors(Uri u) {
        if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { dit("Aucun navigateur", "No browser"); }
    }

    private class Fenetre extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> suite, FileChooserParams p) {
            if (attendFichier != null) attendFichier.onReceiveValue(null);
            attendFichier = suite;
            // tous les types : selon l'appli de fichiers, un .json n'est pas reconnu comme tel
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            try { startActivityForResult(i, CHOISIR); return true; } catch (ActivityNotFoundException e) { attendFichier = null; return false; }
        }
    }

    /** Ce que la page peut demander au téléphone. */
    private class Pont {
        @JavascriptInterface
        public String nom() { return Build.MODEL; }

        @JavascriptInterface
        public void installe() { runOnUiThread(() -> maj.lance()); }

        @JavascriptInterface
        public void enregistre(String nom, String type, String texte) {
            runOnUiThread(() -> {
                aEcrire = texte;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, nom);
                try { startActivityForResult(i, ENREGISTRER); } catch (ActivityNotFoundException e) { aEcrire = null; dit("Aucune appli de fichiers", "No file app"); }
            });
        }
    }

    @Override
    protected void onActivityResult(int quoi, int resultat, Intent d) {
        super.onActivityResult(quoi, resultat, d);
        Uri u = resultat == RESULT_OK && d != null ? d.getData() : null;
        if (quoi == CHOISIR && attendFichier != null) {
            // la page n'a pas accès aux fichiers du téléphone, sauf à celui qui vient d'être choisi
            attendFichier.onReceiveValue(u == null ? null : new Uri[] {u});
            attendFichier = null;
        } else if (quoi == ENREGISTRER) {
            String t = aEcrire;
            aEcrire = null;
            if (u == null || t == null) return;
            new Thread(() -> {
                try (OutputStream s = getContentResolver().openOutputStream(u, "wt")) {
                    s.write(t.getBytes(StandardCharsets.UTF_8));
                    runOnUiThread(() -> dit("Fichier enregistré", "File saved"));
                } catch (Exception e) {
                    runOnUiThread(() -> dit("Le fichier n'a pas pu être enregistré", "The file could not be saved"));
                }
            }).start();
        }
    }

    private void dit(String fr, String en) {
        Toast.makeText(this, "fr".equals(Locale.getDefault().getLanguage()) ? fr : en, Toast.LENGTH_SHORT).show();
    }

    // retour : ferme la fenêtre ouverte, puis revient à l'accueil, puis quitte
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("self.RETOUR?RETOUR():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() { maj.ferme(); ((FrameLayout) web.getParent()).removeAllViews(); web.destroy(); web = null; super.onDestroy(); }
}
