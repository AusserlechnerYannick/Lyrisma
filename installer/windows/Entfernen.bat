@echo off
chcp 65001 >nul
title Glasklang entfernen
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" -Entfernen
echo.
pause
