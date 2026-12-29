@echo off
chcp 65001 >nul
title Glasklang
if not exist "%~dp0install.ps1" (
  echo Bitte die ZIP-Datei zuerst ganz entpacken: Rechtsklick, "Alle extrahieren".
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
echo.
pause
