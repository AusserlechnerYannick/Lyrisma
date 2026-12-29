#!/usr/bin/env bash
# Baut die beiden Archive für die Releases nach dist/
set -euo pipefail
cd "$(dirname "$0")"
node bau.mjs
version=$(node -p 'require("./package.json").version')
rm -rf dist/linux dist/windows dist/*.tar.gz dist/*.zip
for system in linux windows; do
  ziel=dist/$system/Glasklang
  mkdir -p "$ziel"
  cp -r "installer/$system/." dist/glasklang.js lizenzen "$ziel/"
done
tar -C dist/linux --owner=0 --group=0 -czf "dist/Glasklang-$version-Linux.tar.gz" Glasklang
(cd dist/windows && zip -qr "../Glasklang-$version-Windows.zip" Glasklang)
rm -rf dist/linux dist/windows
ls -l dist
