# Baut Glasklang über Spicetify in Spotify ein (oder mit -Entfernen wieder aus).
# Nach einem Spotify-Update einfach erneut starten. Läuft ab Windows PowerShell 5.1.
param([switch]$Entfernen)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

function Sag($text) { Write-Host "`n$text" -ForegroundColor Cyan }
function Raus($text) { Write-Host "`n$text" -ForegroundColor Red; exit 1 }
function Suche-Spicetify {
  $c = Get-Command spicetify -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($c) { return $c.Source }
  $p = Join-Path $env:LOCALAPPDATA 'spicetify\spicetify.exe'
  if (Test-Path -LiteralPath $p) { return $p }
}
# Ruft Spicetify auf, sammelt die Ausgabe und meldet, ob es geklappt hat
$protokoll = ''
function Spice([string[]]$befehl) {
  $alt = $ErrorActionPreference; $ErrorActionPreference = 'Continue' # sonst bricht PowerShell 5.1 bei jeder Warnung ab
  $script:protokoll += ($null | & $script:spicetify @befehl 2>&1 | Out-String)
  $ErrorActionPreference = $alt
  return ($LASTEXITCODE -eq 0)
}

$ich = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if ($ich.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { Raus 'Bitte normal doppelklicken, nicht "Als Administrator ausführen". Spicetify verweigert sonst die Arbeit.' }

$spicetify = Suche-Spicetify
$spotify = Join-Path $env:APPDATA 'Spotify'
if ($spicetify -and -not (Test-Path -LiteralPath "$spotify\Spotify.exe")) {
  $anders = & $spicetify config spotify_path | Select-Object -Last 1
  if ($anders) { $spotify = "$anders".Trim() }
}

if ($Entfernen) {
  if (-not $spicetify) { Sag 'Spicetify ist nicht installiert, also gibt es nichts zu entfernen.'; exit 0 }
}
elseif (-not (Test-Path -LiteralPath "$spotify\Spotify.exe")) {
  if (Get-Command Get-AppxPackage -ErrorAction SilentlyContinue) {
    if (Get-AppxPackage -Name 'SpotifyAB.SpotifyMusic') { Raus "Du hast Spotify aus dem Microsoft Store. Spicetify kommt mit dieser Fassung nur teilweise zurecht.`nBitte deinstallieren und von https://www.spotify.com/download/windows/ neu installieren, einmal öffnen, anmelden und dann hier erneut starten." }
  }
  Raus "Spotify nicht gefunden. Bitte von https://www.spotify.com/download/windows/ installieren, einmal öffnen, anmelden und dann hier erneut starten."
}
else {
  if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'glasklang.js'))) { Raus 'glasklang.js fehlt. Bitte die ZIP-Datei zuerst ganz entpacken und Installieren.bat im entpackten Ordner starten.' }
  if (-not (Test-Path -LiteralPath "$env:APPDATA\Spotify\prefs") -and -not $anders) { Raus 'Bitte Spotify einmal öffnen, anmelden und dann hier erneut starten.' }
  if (-not $spicetify) {
    Sag 'Spicetify fehlt. Dieses Programm bringt Erweiterungen in Spotify (https://spicetify.app).'
    if ((Read-Host 'Jetzt mit dem offiziellen Skript installieren? [J/n]') -match '^[nN]') { Raus 'Abgebrochen. Ohne Spicetify geht es nicht.' }
    & powershell -NoProfile -ExecutionPolicy Bypass -Command 'Invoke-WebRequest -UseBasicParsing https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | Invoke-Expression'
    $spicetify = Suche-Spicetify
    if (-not $spicetify) { Raus 'Spicetify ließ sich nicht installieren.' }
  }
}

$lief = @(Get-Process Spotify -ErrorAction SilentlyContinue).Count -gt 0
if ($lief) { Sag 'Spotify wird kurz geschlossen und danach wieder geöffnet.'; Get-Process Spotify -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep -Seconds 2 }

$daten = "$(& $spicetify path userdata | Select-Object -Last 1)".Trim()
$datei = Join-Path $daten 'Extensions\glasklang.js'
if ($Entfernen) {
  Sag 'Nehme Glasklang aus Spotify heraus ...'
  $ok = Spice 'config', 'extensions', 'glasklang.js-'
  if (Test-Path -LiteralPath $datei) { Remove-Item -LiteralPath $datei }
}
else {
  Sag 'Baue Glasklang in Spotify ein ...'
  New-Item -ItemType Directory -Force -Path (Split-Path $datei) | Out-Null
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'glasklang.js') -Destination $datei -Force
  $ok = Spice 'config', 'extensions', 'glasklang.js'
}
# "backup apply" klappt bei frischem oder aktualisiertem Spotify, "apply" bei einem, das schon angepasst ist
if ($ok) { $ok = Spice '-n', 'backup', 'apply'; if (-not $ok) { $ok = Spice '-n', 'apply' } }
if (-not $ok) { Write-Host $protokoll; Raus 'Spicetify meldet einen Fehler, siehe oben.' }

if ($lief) { Start-Process -FilePath "$spotify\Spotify.exe" }
if ($Entfernen) { Sag 'Glasklang ist entfernt.' }
else { Sag 'Fertig.'; Write-Host 'Öffnen: Funkel-Symbol unten rechts in der Spotify-Leiste oder Alt+G.' }
