#!/usr/bin/env bash
# Baut die beiden Archive und die APK für die Releases nach dist/. Für die APK siehe android/bau.sh
set -euo pipefail
cd "$(dirname "$0")"
node bau.mjs
version=$(node -p 'require("./package.json").version')
rm -rf dist/linux dist/windows dist/*.tar.gz dist/*.zip dist/*.apk
for system in linux windows; do
  ziel=dist/$system/Glasklang
  mkdir -p "$ziel"
  cp -r "installer/$system/." dist/glasklang.js lizenzen "$ziel/"
done
tar -C dist/linux --owner=0 --group=0 -czf "dist/Glasklang-$version-Linux.tar.gz" Glasklang
(cd dist/windows && zip -qr "../Glasklang-$version-Windows.zip" Glasklang)
rm -rf dist/linux dist/windows
android/bau.sh 2>&1 | grep -v deprecat | tail -1
ls -l dist
