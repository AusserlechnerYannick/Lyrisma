# Lyrisma

Erweiterung für die Spotify-App am PC (Linux, Windows und macOS) und eine eigene App für Android. Am PC öffnet ein Klick in der Spotify-Leiste eine Vollbild-Anzeige mit bewegtem Albumcover oder Canvas-Video, animierten Lyrics und einem Leuchtrand im Takt. Dazu bekommt ganz Spotify einen Look aus dunklem Glas in den Farben des Albums, abschaltbar in den Einstellungen.

## Installieren

Alle Pakete liegen unter [Releases](../../releases). Spotify muss installiert, einmal geöffnet und angemeldet sein.

**Linux:** `Lyrisma-…-Linux.tar.gz` entpacken und im Ordner `./install.sh` starten.

**Windows:** `Lyrisma-…-Windows.zip` ganz entpacken und `Installieren.bat` doppelklicken, nicht als Administrator. Meldet Windows „Der Computer wurde durch Windows geschützt“: auf „Weitere Informationen“ und „Trotzdem ausführen“ klicken. Spotify muss von [spotify.com](https://www.spotify.com/download/windows/) stammen, nicht aus dem Microsoft Store.

**macOS** (Apple-Chip und Intel): Spotify muss von [spotify.com](https://www.spotify.com/download/mac/) stammen.

1. `Lyrisma-…-macOS.zip` doppelklicken, daraus wird der Ordner `Lyrisma`.
2. „Terminal“ öffnen (⌘+Leertaste, „Terminal“ tippen, Eingabe).
3. `bash` und ein Leerzeichen tippen, die Datei `install.sh` aus dem Ordner in das Terminal-Fenster ziehen, Eingabe drücken.
4. Fragt das Skript nach Spicetify: Eingabe drücken. Die Frage nach dem „Marketplace“ kann man mit `n` ablehnen, Lyrisma braucht ihn nicht.
5. Spotify öffnen, dann das Funkel-Symbol unten rechts oder Option+G (⌥G).

- **„macOS lässt das Terminal Spotify nicht ändern“:** Systemeinstellungen → Datenschutz & Sicherheit → App-Verwaltung → Terminal einschalten. Das Terminal mit ⌘Q beenden und ab Schritt 2 wiederholen.
- **Lieber doppelklicken:** `Installieren.command` macht dasselbe. macOS blockiert die Datei beim ersten Mal, weil sie nicht bei Apple angemeldet ist. Dann Systemeinstellungen → Datenschutz & Sicherheit → ganz unten „Dennoch öffnen“.

Der Installer nutzt [Spicetify](https://spicetify.app). Fehlt es, bietet er an, es mit dem offiziellen Skript zu holen.

**Nach einem Spotify-Update** ist die Erweiterung am PC weg. Dann den Installer einfach noch einmal starten.

**Entfernen:** `./entfernen.sh` (Linux), `Entfernen.bat` (Windows) oder `entfernen.sh` wie oben ins Terminal ziehen (macOS). Spicetify und andere Erweiterungen bleiben.

## Android

Eine eigene Oberfläche im Glas-Look, aufgebaut wie Spotify: Start, Suche, Bibliothek, Playlists mit Suche und Sortierung, Alben, Künstler, Podcasts, große Wiedergabe mit Lyrics, Zuletzt gehört, Hörstatistik und Abo. Dazu ein 4x1-Widget und eine Kachel für die Lyrics.

**Den Ton spielt die installierte Spotify-App.** Lyrisma steuert sie nur. Darum gelten die eigenen Downloads und die dort gewählte Tonqualität, nichts wird doppelt geladen, und am Sperrbildschirm erscheint Spotifys eigene Anzeige.

1. `Lyrisma-…-Android.apk` am Handy öffnen und installieren (ab Android 10).
2. In Lyrisma bei Spotify anmelden, am besten mit E-Mail. Google lässt die Anmeldung in fremden Apps oft nicht zu. Das Passwort geht nur an die Anmeldeseite von Spotify.
3. „Zugriff erlauben“ antippen und den Schalter bei Lyrisma einschalten. Android nennt das Benachrichtigungszugriff und gibt nur damit die Steuerung einer anderen App frei. Lyrisma liest keine Benachrichtigungen.

- **Schalter ist grau:** Einstellungen → Apps → Lyrisma → oben rechts ⋮ → „Eingeschränkte Einstellungen zulassen“, dann Schritt 3 wiederholen.
- **Installation blockiert (Samsung):** Einstellungen → Sicherheit und Datenschutz → Automatischer Blocker kurz ausschalten.
- **Lyrics:** Mikrofon-Knopf in der großen Wiedergabe. Ihr Aussehen stellt man dort unter „Einstellungen“ ein.
- **Zur Playlist hinzufügen:** Der Plus-Knopf öffnet die Auswahl der Playlists, ganz oben stehen die Lieblingssongs. Ist der Song schon in einer davon, steht statt dem Plus ein Haken.
- **Album oder Playlist in die Warteschlange:** lange darauf drücken, oder auf ihrer Seite die drei Punkte antippen. Mehr als 100 eingereihte Songs behält Spotify nicht, Lyrisma sagt, wie viele hineingepasst haben.
- **Widget:** lange auf den Startbildschirm drücken → Widgets → Lyrisma.
- **Jam:** unten auf „Jam“ tippen. „Jam erstellen“ startet ihn in der Spotify-App, zum Beitreten den Einladungslink einfügen.
- **Mit Freunden vergleichen:** in der Hörstatistik. Öffnet die Hörstatistik der Spotify-App, denn die Daten deiner Freunde gibt Spotify nur dort heraus.
- **Offline-Backup:** steht oben in der Bibliothek und in der Suche. Die Songs darin zeigt Lyrisma erst, wenn die Liste einmal mit Internet lief, die ganze Liste öffnet „In Spotify öffnen“.
- **Ohne Internet:** schon geöffnete Seiten bleiben da. Lässt Spotify den Start eines Songs von außen nicht zu, öffnet sich die Spotify-App an dieser Stelle.
- **Etwas geht nicht:** Einstellungen → „Protokoll kopieren“. Darin stehen keine Zugangsdaten.

Lyrisma ist kein Produkt von Spotify und nutzt deren Web-Schnittstellen, die sich jederzeit ändern können.

## Bedienen

| Taste | Wirkung |
|---|---|
| Funkel-Symbol in der Leiste oder Alt+G (Mac: Option+G) | Anzeige öffnen, dieselbe Taste schließt sie auch |
| Leertaste | Pause und weiter |
| Pfeil links, rechts | 5 Sekunden springen |
| F | Vollbild ein und aus |
| Esc | Einstellungen oder Anzeige schließen |

Die Lyrics gibt es in drei Stilen, der Knopf „Aa“ wechselt durch:

- **Wort für Wort:** Buchstaben fliegen ein, die Zeile bleibt in der Mitte.
- **Plakat** (nur am PC): riesige, schräge Blockbuchstaben über dem Cover. Wichtige Wörter werden groß, die Ansicht fährt mit und am Ende wischt alles weg.
- **Liste:** alle Zeilen untereinander, die aktuelle leuchtet.

In der Listenansicht springt ein Klick auf eine Zeile dorthin. Die Knöpfe erscheinen, sobald sich die Maus bewegt.

Mit **„Neben dem Cover“** stehen die Lyrics links und das Cover bleibt rechts scharf sichtbar, am Handy hochkant darüber. Umschalten: Knopf neben „Einstellungen“.

**Einstellungen** (Knopf in der Anzeige): Stil, Ansicht, Größe, Dicke, Schrift, Farbe, Position und Einflug der Lyrics (gerade, im Bogen oder aus der Tiefe, mit einstellbarer Weite), Zeitversatz je Song, Bewegung, Hintergrund, Uhr, Leuchtrand, Glas-Look von Spotify, Lyrics-Quellen.

## Lyrics

Gesucht wird bei Spotify, [LRCLIB](https://lrclib.net), [lrc.red](https://lrc.red) und zuletzt bei Genius. Kennt eine Quelle die Zeit jedes Wortes, erscheint jedes Wort genau dann. Kennt sie nur die Zeit der Zeile, werden die Wörter nach Silben verteilt. Genius liefert Text ohne Zeiten, der dann mit dem Song mitläuft.

Genius braucht einen eigenen, kostenlosen Schlüssel: auf [genius.com/api-clients](https://genius.com/api-clients) anmelden, einen Client anlegen, „Generate Access Token“ klicken und das Ergebnis in den Einstellungen bei „Genius-Schlüssel“ einfügen.

**Datenschutz:** Titel, Interpret, Album und Länge gehen an diese Dienste, aber nur solange die Anzeige oder am Handy die große Wiedergabe offen ist. Jede Quelle lässt sich einzeln abschalten. Einstellungen und Schlüssel bleiben auf dem eigenen Gerät.

## Wenn etwas nicht passt

- **Kein Symbol in der Leiste:** Installer erneut starten, danach Spotify ganz schließen und öffnen.
- **Spotify zeigt beim Start „Something went wrong“:** Spotify einmal neu starten. Das passiert Spicetify bei sehr neuen Spotify-Versionen gelegentlich.
- **Lyrics zu früh oder zu spät:** in den Einstellungen „Zeitversatz“ für diesen Song verschieben.

Getestet mit Spicetify 2.46.7 und Spotify 1.3.12 (Linux). Der Windows-Installer und die Oberfläche von Spotify 1.3.14 für Windows wurden unter Linux geprüft, nicht auf einem echten Windows-PC. Einbau, Neustart und Entfernen unter macOS liefen auf echten Macs mit Apple-Chip und Intel (Spotify 1.3.14), dort aber ohne Anmeldung, die Anzeige selbst wurde auf dem Mac also noch nicht gesehen. Die Android-App wurde in einem Emulator mit den Maßen des Galaxy S24 geprüft, mit nachgestelltem Konto und nachgestellter Spotify-App.

## Selbst bauen

Braucht nur Node.js, keine Pakete.

```sh
node bau.mjs         # dist/lyrisma.js
node --test test/    # Tests
./pakete.sh          # alle Pakete für die Releases
```

Die APK baut `android/bau.sh` nur mit den Android-Werkzeugen, ohne Gradle. Sie braucht einen eigenen Schlüssel zum Unterschreiben, siehe Kopf des Skripts.

## Lizenz

[MIT](LICENSE): Jeder darf den Code nutzen, ändern und weitergeben, solange der Lizenztext dabei bleibt. Ohne Gewähr.

Enthalten sind die Schrift [Inter](https://rsms.me/inter/) (SIL OFL 1.1) und Symbole von [Phosphor](https://phosphoricons.com) (MIT), Lizenztexte im Ordner `lizenzen`.
