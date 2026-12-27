package io.github.framsudo.planner;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.json.JSONArray;
import org.json.JSONObject;

/** Mise à jour, seulement quand on la demande : télécharge l'APK, vérifie son empreinte, puis Android demande de confirmer. */
class Maj {
    interface Suivi { void dit(String etat, String valeur); }

    private static final String API = "https://api.github.com/repos/Fram-sudo/planner/releases/latest";
    private static final String BASE = "https://github.com/Fram-sudo/planner/releases/download/";
    private static final String ACTION = "io.github.framsudo.planner.INSTALLATION";

    private final Activity a;
    private final Suivi suivi;
    private volatile boolean occupe;

    private final BroadcastReceiver reponse = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent demande = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (demande != null) a.startActivity(demande);
            } else if (s == PackageInstaller.STATUS_FAILURE_ABORTED) suivi.dit("annule", "");
            else if (s != PackageInstaller.STATUS_SUCCESS) suivi.dit("installation", String.valueOf(i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)));
        }
    };

    Maj(Activity a, Suivi suivi) {
        this.a = a;
        this.suivi = suivi;
        IntentFilter f = new IntentFilter(ACTION);
        if (Build.VERSION.SDK_INT >= 33) a.registerReceiver(reponse, f, Context.RECEIVER_NOT_EXPORTED);
        else a.registerReceiver(reponse, f);
    }

    void ferme() { a.unregisterReceiver(reponse); }

    void lance() {
        if (occupe) return;
        if (!a.getPackageManager().canRequestPackageInstalls()) {
            suivi.dit("autorise", "");
            a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName())));
            return;
        }
        occupe = true;
        new Thread(() -> {
            try { installe(); } catch (IOException e) { suivi.dit("reseau", ""); } catch (Exception e) { suivi.dit("installation", String.valueOf(e.getMessage())); } finally { occupe = false; }
        }).start();
    }

    private static HttpURLConnection ouvre(String u) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", "Planner");
        if (c.getResponseCode() != 200) throw new IOException("réponse " + c.getResponseCode());
        return c;
    }

    private static int[] nums(String v) {
        String[] p = v.replaceFirst("^v", "").split("\\.");
        return new int[] {Integer.parseInt(p[0]), Integer.parseInt(p[1]), Integer.parseInt(p[2])};
    }

    static boolean plusRecente(String x, String y) {
        int[] p = nums(x), q = nums(y);
        for (int i = 0; i < 3; i++) if (p[i] != q[i]) return p[i] > q[i];
        return false;
    }

    private void installe() throws Exception {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        try (InputStream e = ouvre(API).getInputStream()) {
            byte[] t = new byte[16384];
            for (int n; (n = e.read(t)) > 0; ) o.write(t, 0, n);
        }
        JSONObject j = new JSONObject(new String(o.toByteArray(), StandardCharsets.UTF_8)), apk = null;
        String ici = a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionName;
        if (!plusRecente(j.getString("tag_name"), ici)) { suivi.dit("ajour", ""); return; }
        JSONArray l = j.getJSONArray("assets");
        for (int i = 0; i < l.length(); i++) if ("Planner-android.apk".equals(l.getJSONObject(i).getString("name"))) apk = l.getJSONObject(i);
        if (apk == null || !apk.optString("digest").startsWith("sha256:") || !apk.getString("browser_download_url").startsWith(BASE)) { suivi.dit("installation", "APK absent"); return; }

        PackageInstaller p = a.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams q = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        q.setAppPackageName(a.getPackageName());
        int id = p.createSession(q);
        PackageInstaller.Session s = p.openSession(id);
        boolean parti = false;
        try {
            long taille = Math.max(1, apk.getLong("size")), fait = 0;
            int dit = -1;
            MessageDigest h = MessageDigest.getInstance("SHA-256");
            try (InputStream e = ouvre(apk.getString("browser_download_url")).getInputStream(); OutputStream w = s.openWrite("planner", 0, -1)) {
                byte[] t = new byte[65536];
                for (int n; (n = e.read(t)) > 0; ) {
                    w.write(t, 0, n);
                    h.update(t, 0, n);
                    fait += n;
                    int c = (int) (fait * 100 / taille);
                    if (c != dit) suivi.dit("telecharge", String.valueOf(dit = c));
                }
                s.fsync(w);
            }
            StringBuilder x = new StringBuilder();
            for (byte b : h.digest()) x.append(String.format("%02x", b));
            if (!apk.getString("digest").equals("sha256:" + x)) { suivi.dit("empreinte", ""); return; }
            suivi.dit("installe", "");
            int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            s.commit(PendingIntent.getBroadcast(a, id, new Intent(ACTION).setPackage(a.getPackageName()), f).getIntentSender());
            parti = true;
        } finally {
            if (!parti) s.abandon();
            s.close();
        }
    }
}
