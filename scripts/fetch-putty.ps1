# Scarica plink.exe e pscp.exe di PuTTY (client legacy per apparati vecchi) in src-tauri/resources,
# verificandoli con le somme SHA-256 pubblicate per la stessa versione. Senza, LightTerm funziona lo
# stesso ma non può collegarsi agli apparati che richiedono SSH-1 o chiavi DSA.
$ErrorActionPreference = 'Stop'
$version = '0.85'
$base = "https://the.earth.li/~sgtatham/putty/$version"
$dest = Join-Path $PSScriptRoot '..\src-tauri\resources'
$sums = (Invoke-WebRequest "$base/sha256sums" -UseBasicParsing).Content -split "`n"
foreach ($f in 'plink', 'pscp') {
  $out = Join-Path $dest "$f.exe"
  Invoke-WebRequest "$base/w64/$f.exe" -OutFile $out -UseBasicParsing
  $want = ($sums | Where-Object { $_ -match " w64/$f\.exe$" }) -replace ' .*$', ''
  $got = (Get-FileHash $out -Algorithm SHA256).Hash.ToLower()
  if (-not $want -or $got -ne $want.Trim().ToLower()) { Remove-Item $out; throw "$f.exe: SHA-256 non corrisponde" }
  Write-Host "$f.exe $version OK"
}
