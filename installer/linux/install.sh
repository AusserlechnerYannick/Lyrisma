#!/usr/bin/env bash
# Baut Glasklang über Spicetify in Spotify ein. Nach einem Spotify-Update einfach erneut starten.
set -u
hier=$(cd "$(dirname "$0")" && pwd)
sag() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
raus() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" != 0 ] || raus "Bitte ohne sudo starten. Falls nötig, fragt das Skript selbst nach dem Passwort."
[ -f "$hier/glasklang.js" ] || raus "glasklang.js fehlt. Bitte das ganze Archiv entpacken und install.sh darin starten."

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

sag "Baue Glasklang in Spotify ein …"
mkdir -p "$daten/Extensions" && cp "$hier/glasklang.js" "$daten/Extensions/glasklang.js" || raus "Konnte nicht nach $daten/Extensions kopieren."
protokoll=$(mktemp); trap 'rm -f "$protokoll"' EXIT
# "backup apply" klappt bei frischem oder aktualisiertem Spotify, "apply" bei einem, das schon angepasst ist
{ spicetify config extensions glasklang.js && { spicetify -n backup apply || spicetify -n apply; }; } </dev/null >"$protokoll" 2>&1 \
  || { cat "$protokoll"; raus "Spicetify meldet einen Fehler, siehe oben."; }

sag "Fertig."
if pgrep -x spotify >/dev/null; then echo "Spotify bitte einmal ganz schließen und neu öffnen."; fi
echo "Öffnen: Funkel-Symbol unten rechts in der Spotify-Leiste oder Alt+G."
