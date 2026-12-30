#!/usr/bin/env bash
# Baut die drei Archive für den PC und die APK für die Releases nach dist/. Für die APK siehe android/bau.sh
set -euo pipefail
cd "$(dirname "$0")"
node bau.mjs
version=$(node -p 'require("./package.json").version')
rm -rf dist/linux dist/windows dist/macos dist/*.tar.gz dist/*.zip dist/*.apk
for system in linux windows macos; do
  ziel=dist/$system/Lyrisma
  mkdir -p "$ziel"
  cp -r "installer/$system/." dist/lyrisma.js lizenzen LICENSE "$ziel/"
done
tar -C dist/linux --owner=0 --group=0 -czf "dist/Lyrisma-$version-Linux.tar.gz" Lyrisma
cp installer/linux/*.sh dist/macos/Lyrisma/ # dieselben Skripte laufen unter macOS
(cd dist/windows && zip -qr "../Lyrisma-$version-Windows.zip" Lyrisma)
(cd dist/macos && zip -qr "../Lyrisma-$version-macOS.zip" Lyrisma)
rm -rf dist/linux dist/windows dist/macos
android/bau.sh 2>&1 | grep -v deprecat | tail -1
ls -l dist
