package io.github.framsudo.planner;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Montre les notifications à l'heure, même quand l'appli est fermée.
 * La page prépare la liste ([{t: "2026-12-29T08:00", d: jour à ouvrir, ti: titre, tx: texte}], dans l'ordre), ici on garde la liste et on met un seul réveil, pour la prochaine.
 */
public class Notifs extends BroadcastReceiver {
    static final String JOUR = "jour";
    private static final String CANAL = "rappels", SONNE = "io.github.framsudo.planner.SONNE";
    private static final long TARD = 6 * 3600 * 1000L; // téléphone éteint à l'heure dite : on la montre encore pendant 6 heures

    @Override
    public void onReceive(Context c, Intent i) { passe(c); }

    static synchronized void garde(Context c, String liste) {
        prefs(c).edit().putString("liste", liste).apply();
        programme(c, System.currentTimeMillis());
    }

    static boolean permis(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        if (!n.areNotificationsEnabled()) return false;
        NotificationChannel k = n.getNotificationChannel(CANAL);
        return k == null || k.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    /** Montre ce qui est dû depuis la dernière fois, puis règle le réveil suivant. */
    private static synchronized void passe(Context c) {
        long mnt = System.currentTimeMillis(), vu = Math.max(prefs(c).getLong("vu", 0), mnt - TARD);
        if (vu > mnt) vu = mnt - 60000; // l'heure du téléphone a reculé
        JSONArray l = liste(c);
        for (int k = 0; k < l.length(); k++) {
            JSONObject o = l.optJSONObject(k);
            long t = quand(o);
            if (t > vu && t <= mnt) montre(c, 2 + (o.optString("t") + o.optString("ti")).hashCode() & 0x7fffffff, o.optString("ti"), o.optString("tx"), o.optString("d"));
        }
        prefs(c).edit().putLong("vu", mnt).apply();
        programme(c, mnt);
    }

    private static void programme(Context c, long mnt) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Notifs.class).setAction(SONNE), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        JSONArray l = liste(c);
        long t = 0;
        for (int k = 0; k < l.length(); k++) {
            long x = quand(l.optJSONObject(k));
            if (x > mnt && (t == 0 || x < t)) t = x;
        }
        if (t == 0) { a.cancel(p); return; }
        if (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
    }

    static void montre(Context c, int id, String titre, String texte, String jour) {
        if (!permis(c)) return;
        NotificationManager n = c.getSystemService(NotificationManager.class);
        boolean fr = "fr".equals(Locale.getDefault().getLanguage());
        n.createNotificationChannel(new NotificationChannel(CANAL, fr ? "Rappels" : "Reminders", NotificationManager.IMPORTANCE_HIGH));
        Intent i = new Intent(c, Principale.class).setAction(Intent.ACTION_VIEW).putExtra(JOUR, jour).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent p = PendingIntent.getActivity(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        n.notify(id, new Notification.Builder(c, CANAL).setSmallIcon(R.drawable.notif).setColor(Color.rgb(255, 64, 88)).setContentTitle(titre).setContentText(texte.replace("\n", ", "))
            .setStyle(new Notification.BigTextStyle().bigText(texte)).setContentIntent(p).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER).build());
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("notifs", Context.MODE_PRIVATE); }

    private static JSONArray liste(Context c) {
        try { return new JSONArray(prefs(c).getString("liste", "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    // l'heure est celle du téléphone : 8 h reste 8 h, même en voyage
    private static long quand(JSONObject o) {
        try { return LocalDateTime.parse(o.optString("t")).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(); } catch (RuntimeException e) { return 0; }
    }
}
