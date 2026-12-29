package io.github.ausserlechneryannick.lyrics;

import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.service.quicksettings.TileService;

/** Kachel in den Schnelleinstellungen: öffnet die Lyrics-Anzeige. */
public class Kachel extends TileService {
    @Override public void onClick() {
        Intent i = new Intent(this, Anzeige.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(Anzeige.ZIEL, Anzeige.LYRICS);
        unlockAndRun(() -> {
            if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(PendingIntent.getActivity(this, 1, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            else startActivityAndCollapse(i);
        });
    }
}
