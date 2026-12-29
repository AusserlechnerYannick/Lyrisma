#!/usr/bin/env bash
# Baut Lyrisma über Spicetify in Spotify ein, unter Linux und macOS. Nach einem Spotify-Update einfach erneut starten.
set -u
mac=; lief=; [ "$(uname)" != Darwin ] || mac=1
hier=$(cd "$(dirname "$0")" && pwd)
sag() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
raus() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" != 0 ] || raus "Bitte ohne sudo starten. Falls nötig, fragt das Skript selbst nach dem Passwort."
[ -f "$hier/lyrisma.js" ] || raus "lyrisma.js fehlt. Bitte das ganze Archiv entpacken und install.sh darin starten."

PATH="$PATH:$HOME/.spicetify"
if ! command -v spicetify >/dev/null; then
  sag "Spicetify fehlt. Dieses Programm bringt Erweiterungen in Spotify (https://spicetify.app)."
  read -rp "Jetzt mit dem offiziellen Skript installieren? [J/n] " antwort
  case "$antwort" in [nN]*) raus "Abgebrochen. Ohne Spicetify geht es nicht." ;; esac
  curl -fsSL https://raw.githubusercontent.com/spicetify/cli/main/install.sh | sh
  command -v spicetify >/dev/null || raus "Spicetify ließ sich nicht installieren."
fi

spotify=$(spicetify config spotify_path 2>/dev/null | tail -n1)
daten=$(spicetify path userdata 2>/dev/null | tail -n1)
[ -d "$spotify/Apps" ] || raus "Spicetify findet Spotify nicht. Bitte Spotify installieren, einmal öffnen und anmelden. Liegt es an einem besonderen Ort, hilft https://spicetify.app/docs/advanced-usage/installation"
[ -n "$daten" ] || raus "Spicetify liefert keinen Datenordner. Bitte 'spicetify' einmal im Terminal starten."
case "$spotify" in /snap/*|/var/lib/snapd/*) raus "Die Snap-Fassung von Spotify lässt sich nicht verändern. Bitte Spotify als normales Paket installieren." ;; esac

if [ ! -w "$spotify" ] || [ ! -w "$spotify/Apps" ]; then
  sag "Spotify liegt in $spotify und gehört dem System. Dein Benutzer braucht dort Schreibrecht, dafür kommt jetzt die Passwortabfrage."
  sudo chown "$(id -un)" "$spotify" && sudo chown -R "$(id -un)" "$spotify/Apps" || raus "Ohne Schreibrecht geht es nicht."
fi

if [ -n "$mac" ]; then
  [ -f "$HOME/Library/Application Support/Spotify/prefs" ] || raus "Bitte Spotify einmal öffnen, anmelden und dann hier erneut starten."
  # macOS schützt Programme vor Änderungen durch andere, auch wenn die Dateien dem Benutzer gehören
  if ! touch "$spotify/Apps/.lyrisma" 2>/dev/null; then
    open 'x-apple.systempreferences:com.apple.preference.security?Privacy_AppBundles'
    raus "macOS lässt das Terminal Spotify nicht ändern. In den Systemeinstellungen unter „Datenschutz & Sicherheit“, „App-Verwaltung“ das Terminal einschalten, das Terminal ganz beenden und dann hier erneut starten."
  fi
  rm -f "$spotify/Apps/.lyrisma"
  if pgrep -x Spotify >/dev/null; then
    sag "Spotify wird kurz geschlossen und danach wieder geöffnet."
    lief=1; pkill -x Spotify
    for _ in 1 2 3 4 5 6 7 8 9 10; do pgrep -x Spotify >/dev/null || break; sleep 1; done
  fi
fi

sag "Baue Lyrisma in Spotify ein …"
mkdir -p "$daten/Extensions" && cp "$hier/lyrisma.js" "$daten/Extensions/lyrisma.js" || raus "Konnte nicht nach $daten/Extensions kopieren."
protokoll=$(mktemp); trap 'rm -f "$protokoll"' EXIT
# "backup apply" klappt bei frischem oder aktualisiertem Spotify, "apply" bei einem, das schon angepasst ist
{ spicetify config extensions lyrisma.js && { spicetify -n backup apply || spicetify -n apply; }; } </dev/null >"$protokoll" 2>&1 \
  || { cat "$protokoll"; raus "Spicetify meldet einen Fehler, siehe oben."; }

sag "Fertig."
if [ -n "$lief" ]; then open -a "${spotify%/Contents/Resources}"; fi
if pgrep -x spotify >/dev/null; then echo "Spotify bitte einmal ganz schließen und neu öffnen."; fi
echo "Öffnen: Funkel-Symbol unten rechts in der Spotify-Leiste oder $([ -n "$mac" ] && echo 'Option+G (⌥G)' || echo 'Alt+G')."
