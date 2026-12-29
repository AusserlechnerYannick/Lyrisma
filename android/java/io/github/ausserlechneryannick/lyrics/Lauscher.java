package io.github.ausserlechneryannick.lyrics;

import android.content.ComponentName;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.service.notification.NotificationListenerService;
import java.util.List;

/** Android gibt die Mediensteuerung nur Apps mit Benachrichtigungszugriff. Die Benachrichtigungen selbst sind im Manifest abgewählt und werden nicht gelesen. */
public class Lauscher extends NotificationListenerService {
    private final MediaSessionManager.OnActiveSessionsChangedListener horcher = this::waehle;
    private void waehle(List<MediaController> alle) {
        MediaController spotify = null;
        if (alle != null) for (MediaController c : alle) if (Spotify.PAKET.equals(c.getPackageName())) { spotify = c; break; }
        Spotify.von(this).ausListe(spotify);
    }
    @Override public void onListenerConnected() {
        MediaSessionManager m = getSystemService(MediaSessionManager.class);
        ComponentName ich = new ComponentName(this, Lauscher.class);
        try { m.addOnActiveSessionsChangedListener(horcher, ich); waehle(m.getActiveSessions(ich)); }
        catch (SecurityException e) { android.util.Log.w("Lyrisma", "Zugriff ist wieder weg", e); }
        if (Anzeige.offen != null) Anzeige.offen.rufe("gkZugriff()");
    }
    @Override public void onListenerDisconnected() { getSystemService(MediaSessionManager.class).removeOnActiveSessionsChangedListener(horcher); }
}
