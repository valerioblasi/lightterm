# Scarica busybox-w32 (la "mini Linux" di LightTerm, ~700 KB) in src-tauri/resources.
# Fonte: https://frippery.org/busybox/  (Ron Yorston, licenza GPLv2)
$ErrorActionPreference = 'Stop'
$dest = Join-Path $PSScriptRoot '..\src-tauri\resources\busybox.exe'
if (Test-Path $dest) { Write-Host "busybox.exe gia' presente"; exit 0 }

$urls = @(
  'https://frippery.org/files/busybox/busybox64u.exe',  # 64 bit, supporto UTF-8
  'https://frippery.org/files/busybox/busybox64.exe'
)
foreach ($u in $urls) {
  try {
    Write-Host "Scarico $u"
    Invoke-WebRequest -Uri $u -OutFile $dest -UseBasicParsing
    Write-Host "OK -> $dest"
    exit 0
  } catch {
    Write-Warning "Non riuscito: $($_.Exception.Message)"
  }
}
throw 'Impossibile scaricare busybox-w32'
