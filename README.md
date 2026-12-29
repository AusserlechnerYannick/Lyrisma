# Lyrisma

Erweiterung für die Spotify-App am PC (Linux und Windows) und eine eigene App für Android. Am PC öffnet ein Klick in der Spotify-Leiste eine Vollbild-Anzeige mit bewegtem Albumcover oder Canvas-Video, animierten Lyrics und einem Leuchtrand im Takt. Dazu bekommt ganz Spotify einen Look aus dunklem Glas in den Farben des Albums, abschaltbar in den Einstellungen.

## Installieren

Alle Pakete liegen unter [Releases](../../releases). Spotify muss installiert, einmal geöffnet und angemeldet sein.

**Linux:** `Lyrisma-…-Linux.tar.gz` entpacken und im Ordner `./install.sh` starten.

**Windows:** `Lyrisma-…-Windows.zip` ganz entpacken und `Installieren.bat` doppelklicken, nicht als Administrator. Meldet Windows „Der Computer wurde durch Windows geschützt“: auf „Weitere Informationen“ und „Trotzdem ausführen“ klicken. Spotify muss von [spotify.com](https://www.spotify.com/download/windows/) stammen, nicht aus dem Microsoft Store.

Der Installer nutzt [Spicetify](https://spicetify.app). Fehlt es, bietet er an, es mit dem offiziellen Skript zu holen.

**Nach einem Spotify-Update** ist die Erweiterung am PC weg. Dann den Installer einfach noch einmal starten.

**Entfernen:** `./entfernen.sh` oder `Entfernen.bat`. Spicetify und andere Erweiterungen bleiben.

## Android

Die App ist das ganze Spotify im Glas-Look: Startseite, Suche, Bibliothek, Playlists, Alben und Wiedergabe, dazu die Lyrics-Anzeige im Vollbild.

`Lyrisma-…-Android.apk` am Handy öffnen und installieren (ab Android 10). Beim ersten Start mit dem eigenen Spotify-Konto anmelden, am besten mit E-Mail. Google lässt die Anmeldung in fremden Apps oft nicht zu.

- **Lyrics öffnen:** „Lyrics“ in der unteren Leiste oder in der großen Wiedergabe-Ansicht, oder die Kachel in den Schnelleinstellungen. Nach unten wischen schließt sie.
- **Musik:** spielt in der App selbst und läuft im Hintergrund weiter, mit Steuerung am Sperrbildschirm. Aus der App-Übersicht gewischt ist sie aus.
- **Installation blockiert (Samsung):** Einstellungen → Sicherheit und Datenschutz → Automatischer Blocker kurz ausschalten.

Darunter läuft der offizielle Webplayer von Spotify. Darum gibt es keine Downloads für offline, und was Spotify ohne Premium im Browser einschränkt, ist auch hier eingeschränkt. Das Passwort geht nur an die Anmeldeseite von Spotify.

## Bedienen

| Taste | Wirkung |
|---|---|
| Funkel-Symbol in der Leiste oder Alt+G | Anzeige öffnen, Alt+G schließt sie auch |
| Leertaste | Pause und weiter |
| Pfeil links, rechts | 5 Sekunden springen |
| F | Vollbild ein und aus |
| Esc | Einstellungen oder Anzeige schließen |

In der Listenansicht springt ein Klick auf eine Zeile dorthin. Die Knöpfe erscheinen, sobald sich die Maus bewegt.

Mit **„Neben dem Cover“** stehen die Lyrics links und das Cover bleibt rechts scharf sichtbar, am Handy hochkant darüber. Umschalten: Knopf neben „Einstellungen“.

**Einstellungen** (Knopf in der Anzeige): Stil, Ansicht, Größe, Dicke, Schrift, Farbe und Position der Lyrics, Zeitversatz je Song, Bewegung, Hintergrund, Uhr, Leuchtrand, Glas-Look von Spotify, Lyrics-Quellen.

## Lyrics

Gesucht wird bei Spotify, [LRCLIB](https://lrclib.net), [lrc.red](https://lrc.red) und zuletzt bei Genius. Kennt eine Quelle die Zeit jedes Wortes, erscheint jedes Wort genau dann. Kennt sie nur die Zeit der Zeile, werden die Wörter nach Silben verteilt. Genius liefert Text ohne Zeiten, der dann mit dem Song mitläuft.

Genius braucht einen eigenen, kostenlosen Schlüssel: auf [genius.com/api-clients](https://genius.com/api-clients) anmelden, einen Client anlegen, „Generate Access Token“ klicken und das Ergebnis in den Einstellungen bei „Genius-Schlüssel“ einfügen.

**Datenschutz:** Titel, Interpret, Album und Länge gehen an diese Dienste, aber nur solange die Anzeige offen ist. Jede Quelle lässt sich einzeln abschalten. Einstellungen und Schlüssel bleiben auf dem eigenen Gerät.

## Wenn etwas nicht passt

- **Kein Symbol in der Leiste:** Installer erneut starten, danach Spotify ganz schließen und öffnen.
- **Spotify zeigt beim Start „Something went wrong“:** Spotify einmal neu starten. Das passiert Spicetify bei sehr neuen Spotify-Versionen gelegentlich.
- **Lyrics zu früh oder zu spät:** in den Einstellungen „Zeitversatz“ für diesen Song verschieben.

Getestet mit Spicetify 2.46.7 und Spotify 1.3.12 (Linux). Der Windows-Installer und die Oberfläche von Spotify 1.3.14 für Windows wurden unter Linux geprüft, nicht auf einem echten Windows-PC. Die Android-App wurde in einem Emulator mit den Maßen des Galaxy S24 geprüft, ohne angemeldetes Konto.

## Selbst bauen

Braucht nur Node.js, keine Pakete.

```sh
node bau.mjs         # dist/lyrisma.js
node --test test/    # Tests
./pakete.sh          # alle Pakete für die Releases
```

Die APK baut `android/bau.sh` nur mit den Android-Werkzeugen, ohne Gradle. Sie braucht einen eigenen Schlüssel zum Unterschreiben, siehe Kopf des Skripts.

Enthalten sind die Schrift [Inter](https://rsms.me/inter/) (SIL OFL 1.1) und Symbole von [Phosphor](https://phosphoricons.com) (MIT), Lizenztexte im Ordner `lizenzen`.
