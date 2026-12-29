#!/bin/bash
# Zum Doppelklicken: baut Lyrisma in Spotify ein und lässt das Fenster offen
cd "$(dirname "$0")" && bash ./install.sh
echo; read -rsn1 -p "Zum Beenden eine Taste drücken …"; echo
