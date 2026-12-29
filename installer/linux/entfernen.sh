#!/usr/bin/env bash
# Nimmt Lyrisma wieder aus Spotify heraus. Spicetify und andere Erweiterungen bleiben.
set -u
PATH="$PATH:$HOME/.spicetify"
command -v spicetify >/dev/null || { echo "Spicetify ist nicht installiert, also gibt es nichts zu entfernen."; exit 0; }
spicetify config extensions lyrisma.js- >/dev/null
rm -f "$(spicetify path userdata | tail -n1)/Extensions/lyrisma.js"
spicetify -n apply </dev/null >/dev/null 2>&1 || spicetify -n backup apply </dev/null || { echo "Spicetify meldet einen Fehler, siehe oben." >&2; exit 1; }
echo "Lyrisma ist entfernt. Spotify bitte einmal ganz schließen und neu öffnen."
