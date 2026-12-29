#!/usr/bin/env bash
# Baut die beiden Archive und die APK für die Releases nach dist/. Für die APK siehe android/bau.sh
set -euo pipefail
cd "$(dirname "$0")"
node bau.mjs
version=$(node -p 'require("./package.json").version')
rm -rf dist/linux dist/windows dist/*.tar.gz dist/*.zip dist/*.apk
for system in linux windows; do
  ziel=dist/$system/Lyrisma
  mkdir -p "$ziel"
  cp -r "installer/$system/." dist/lyrisma.js lizenzen "$ziel/"
done
tar -C dist/linux --owner=0 --group=0 -czf "dist/Lyrisma-$version-Linux.tar.gz" Lyrisma
(cd dist/windows && zip -qr "../Lyrisma-$version-Windows.zip" Lyrisma)
rm -rf dist/linux dist/windows
android/bau.sh 2>&1 | grep -v deprecat | tail -1
ls -l dist
