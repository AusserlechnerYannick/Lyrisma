#!/bin/bash
# Zum Doppelklicken: nimmt Lyrisma wieder aus Spotify heraus und lässt das Fenster offen
cd "$(dirname "$0")" && bash ./entfernen.sh
echo; read -rsn1 -p "Zum Beenden eine Taste drücken …"; echo
