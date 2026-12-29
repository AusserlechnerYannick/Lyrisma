#!/usr/bin/env bash
# Baut die APK nur mit den Android-Werkzeugen, ohne Gradle. Braucht ANDROID_HOME (Build-Tools 35, Plattform 35) und Java.
# Unterschrieben wird mit SCHLUESSEL (.jks) und dessen Passwortdatei SCHLUESSEL.pass. --test baut eine Fassung zum Untersuchen.
set -euo pipefail
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-$HOME/Android/Sdk} w=$sdk/build-tools/35.0.1 rahmen=$sdk/platforms/android-35/android.jar
schluessel=${SCHLUESSEL:-$HOME/.config/lyrics-app/schluessel.jks}
[ -f "$schluessel" ] || { echo "Schlüssel fehlt: $schluessel"; exit 1; }
version=$(node -p 'require("../package.json").version'); IFS=. read -r a b c <<<"$version"
node ../bau.mjs
bau=$(mktemp -d); trap 'rm -rf "$bau"' EXIT
mkdir -p "$bau/klassen" "$bau/gen" ../dist
"$w/aapt2" compile --dir res -o "$bau/res.zip"
"$w/aapt2" link -o "$bau/roh.apk" -I "$rahmen" --manifest AndroidManifest.xml --java "$bau/gen" -A ../dist/android --min-sdk-version 29 --target-sdk-version 35 \
  --version-code $((a * 10000 + b * 100 + c)) --version-name "$version" $([ "${1:-}" = --test ] && echo --debug-mode) "$bau/res.zip"
find java "$bau/gen" -name '*.java' -print0 | xargs -0 javac -Xlint:-options -Xlint:deprecation -nowarn --release 11 -cp "$rahmen" -d "$bau/klassen"
find "$bau/klassen" -name '*.class' -print0 | xargs -0 "$w/d8" --release --min-api 29 --lib "$rahmen" --output "$bau"
(cd "$bau" && zip -q roh.apk classes.dex)
"$w/zipalign" -f 4 "$bau/roh.apk" "$bau/fertig.apk"
ziel="../dist/Lyrisma-$version-Android$([ "${1:-}" = --test ] && echo -test || true).apk"
"$w/apksigner" sign --ks "$schluessel" --ks-pass "file:$schluessel.pass" --out "$ziel" "$bau/fertig.apk"
rm -f "$ziel.idsig"; ls -l "$ziel"
