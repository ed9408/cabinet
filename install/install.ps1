# Instalador de cabinet para Windows.
#   irm https://raw.githubusercontent.com/ed9408/cabinet/main/install/install.ps1 | iex
# Variables opcionales: CABINET_VERSION, CABINET_INSTALL_DIR, CABINET_REPO, CABINET_BASE_URL
$ErrorActionPreference = 'Stop'

$Repo = if ($env:CABINET_REPO) { $env:CABINET_REPO } else { 'ed9408/cabinet' }
$Version = if ($env:CABINET_VERSION) { $env:CABINET_VERSION } else { 'latest' }
$InstallDir = if ($env:CABINET_INSTALL_DIR) { $env:CABINET_INSTALL_DIR } else { Join-Path $env:LOCALAPPDATA 'cabinet\bin' }

if (-not [Environment]::Is64BitOperatingSystem) { throw 'cabinet requiere Windows de 64 bits.' }
$Asset = 'cabinet-windows-x64.exe'

$Base = if ($env:CABINET_BASE_URL) { $env:CABINET_BASE_URL }
        elseif ($Version -eq 'latest') { "https://github.com/$Repo/releases/latest/download" }
        else { "https://github.com/$Repo/releases/download/$Version" }

$Tmp = Join-Path ([IO.Path]::GetTempPath()) ("cabinet-" + [Guid]::NewGuid())
New-Item -ItemType Directory -Force $Tmp | Out-Null
try {
  Write-Host "→ Descargando $Asset ($Version)"
  Invoke-WebRequest "$Base/$Asset" -OutFile (Join-Path $Tmp $Asset) -UseBasicParsing
  Invoke-WebRequest "$Base/checksums.txt" -OutFile (Join-Path $Tmp 'checksums.txt') -UseBasicParsing

  $Line = Get-Content (Join-Path $Tmp 'checksums.txt') | Where-Object { $_ -match " $([regex]::Escape($Asset))$" }
  if (-not $Line) { throw "No hay checksum para $Asset." }
  $Expected = ($Line -split ' ')[0]
  $Actual = (Get-FileHash (Join-Path $Tmp $Asset) -Algorithm SHA256).Hash.ToLower()
  if ($Expected -ne $Actual) { throw "El checksum de $Asset no coincide." }

  New-Item -ItemType Directory -Force $InstallDir | Out-Null
  Move-Item -Force (Join-Path $Tmp $Asset) (Join-Path $InstallDir 'cabinet.exe')
} finally {
  Remove-Item -Recurse -Force $Tmp -ErrorAction SilentlyContinue
}

$UserPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (-not (($UserPath -split ';') -contains $InstallDir)) {
  [Environment]::SetEnvironmentVariable('Path', "$UserPath;$InstallDir", 'User')
  Write-Host "  Se añadió $InstallDir al PATH del usuario. Abre una nueva terminal."
}
Write-Host "✔ cabinet instalado en $InstallDir\cabinet.exe"
