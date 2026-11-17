#!/usr/bin/env pwsh
# =============================================================================
# deploy-android.ps1 — Сборка Android AAB / APK для Nova Dark Messenger
# Использование: .\scripts\deploy-android.ps1 -Version 1.0.1 -Channel release
# =============================================================================
param(
  [Parameter(Mandatory = $true)]
  [string]$Version,

  [Parameter(Mandatory = $true)]
  [ValidateSet('release','debug')]
  [string]$Channel = 'release',

  # Keystore selection order: explicit args > keystore.properties >
  # ANDROID_KEYSTORE_PATH/KEYSTORE_PATH > canonical upload.jks.
  # Passwords are never logged.
  [string]$KeystorePath = '',
  [string]$KeystorePassword = '',
  [string]$KeyAlias = '',
  [string]$KeyPassword = '',

  [switch]$SkipTests,
  [switch]$SkipLint
)

$ErrorActionPreference = 'Stop'
$ROOT = Resolve-Path (Join-Path $PSScriptRoot '..')
$TAURI_CONF = Join-Path $ROOT 'src-tauri\tauri.conf.json'
$CARGO_TOML = Join-Path $ROOT 'src-tauri\Cargo.toml'
$RELEASE_NOTES = Join-Path $ROOT 'RELEASE_NOTES.md'
$ANDROID_DIR = Join-Path $ROOT 'src-tauri\gen\android'
$KEYSTORE_PROPS = Join-Path $ANDROID_DIR 'keystore.properties'
$DEFAULT_KEYSTORE = Join-Path $ANDROID_DIR 'keystore\upload.jks'
$ARTIFACTS = Join-Path $ROOT 'dist\android'

$keystoreProps = @{}
if (Test-Path -LiteralPath $KEYSTORE_PROPS) {
  Get-Content -LiteralPath $KEYSTORE_PROPS | ForEach-Object {
    if ($_ -match '^\s*([^#=]+?)\s*=\s*(.*)$') {
      $keystoreProps[$matches[1]] = $matches[2].Trim()
    }
  }
}

$propsStoreFile = $keystoreProps['storeFile']
$propsKeystorePath = $null
if ($propsStoreFile) {
  $propsKeystorePath = if ([IO.Path]::IsPathRooted($propsStoreFile)) {
    $propsStoreFile
  } else {
    Join-Path $ANDROID_DIR $propsStoreFile
  }
  $propsKeystorePath = [IO.Path]::GetFullPath($propsKeystorePath)
}

if ((Test-Path -LiteralPath $KEYSTORE_PROPS) -and -not $propsStoreFile -and -not $KeystorePath) {
  Write-Error "keystore.properties не содержит storeFile. Пересоздайте файл через 'npm run android:keystore'."
  exit 1
}

if ($KeystorePath) {
  $resolvedKeystorePath = $KeystorePath
} elseif ($propsKeystorePath) {
  if (-not (Test-Path -LiteralPath $propsKeystorePath)) {
    Write-Error "keystore.properties указывает на отсутствующий файл: $propsKeystorePath. Восстановите ключ или удалите properties."
    exit 1
  }
  $resolvedKeystorePath = $propsKeystorePath
} elseif ($env:ANDROID_KEYSTORE_PATH) {
  $resolvedKeystorePath = $env:ANDROID_KEYSTORE_PATH
} elseif ($env:KEYSTORE_PATH) {
  $resolvedKeystorePath = $env:KEYSTORE_PATH
} else {
  $resolvedKeystorePath = $DEFAULT_KEYSTORE
}
if (-not [IO.Path]::IsPathRooted($resolvedKeystorePath)) {
  $resolvedKeystorePath = Join-Path $ROOT $resolvedKeystorePath
}
$resolvedKeystorePath = [IO.Path]::GetFullPath($resolvedKeystorePath)

$selectedUsesProps = $propsKeystorePath -and ($resolvedKeystorePath -eq $propsKeystorePath)

$resolvedKeystorePassword = if ($KeystorePassword) {
  $KeystorePassword
} elseif ($selectedUsesProps -and $keystoreProps['storePassword']) {
  $keystoreProps['storePassword']
} elseif ($env:ANDROID_KEYSTORE_PASSWORD) {
  $env:ANDROID_KEYSTORE_PASSWORD
} elseif ($env:KEYSTORE_PASSWORD) {
  $env:KEYSTORE_PASSWORD
} else {
  ''
}

$resolvedKeyAlias = if ($KeyAlias) {
  $KeyAlias
} elseif ($selectedUsesProps -and $keystoreProps['keyAlias']) {
  $keystoreProps['keyAlias']
} elseif ($env:ANDROID_KEY_ALIAS) {
  $env:ANDROID_KEY_ALIAS
} elseif ($env:KEY_ALIAS) {
  $env:KEY_ALIAS
} else {
  'upload'
}

$resolvedKeyPassword = if ($KeyPassword) {
  $KeyPassword
} elseif ($selectedUsesProps -and $keystoreProps['keyPassword']) {
  $keystoreProps['keyPassword']
} elseif ($env:ANDROID_KEY_PASSWORD) {
  $env:ANDROID_KEY_PASSWORD
} elseif ($env:KEY_PASSWORD) {
  $env:KEY_PASSWORD
} else {
  $resolvedKeystorePassword
}

Write-Host "╔════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  Nova Dark Messenger — Android Deploy ($Channel)              ║" -ForegroundColor Cyan
Write-Host "║  Версия: $Version                                              ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan

# ── 1. Проверка окружения ─────────────────────────────────────────
Write-Host "`n[1/7] Проверка окружения..." -ForegroundColor Yellow

$javaOk = $false
$javaVer = ''
try {
  # java -version prints to stderr; cmd /c captures it without PS NativeCommandError noise.
  $javaVer = cmd /c 'java -version 2>&1' | Out-String
  if ($LASTEXITCODE -eq 0 -and $javaVer -match 'version "(1\.8|17|19|21|22|23)[.\"]') { $javaOk = $true }
} catch {}
if (-not $javaOk) {
  Write-Error "Java JDK не найден. Установите JDK 17 или 21 и добавьте в PATH."
  exit 1
}
Write-Host "   Java OK: $javaVer" -ForegroundColor Green

if (-not $env:ANDROID_HOME) {
  Write-Error "Переменная ANDROID_HOME не задана. Установите Android SDK и задайте ANDROID_HOME."
  exit 1
}
Write-Host "   ANDROID_HOME: $env:ANDROID_HOME" -ForegroundColor Green

$cmdlineTools = Join-Path $env:ANDROID_HOME 'cmdline-tools\latest\bin\sdkmanager.bat'
if (-not (Test-Path $cmdlineTools)) {
  Write-Warning "sdkmanager не найден. Установите Android SDK Command-line Tools."
}

if ($Channel -eq 'release') {
  Write-Host "   Upload key: $resolvedKeystorePath (alias: $resolvedKeyAlias)" -ForegroundColor Green
  if (-not (Test-Path -LiteralPath $resolvedKeystorePath)) {
    Write-Error "Keystore не найден: $resolvedKeystorePath. Создайте его через 'npm run android:keystore' или задайте ANDROID_KEYSTORE_PATH."
    exit 1
  }
  if (-not $resolvedKeystorePassword) {
    Write-Error "Пароль keystore не задан. Задайте ANDROID_KEYSTORE_PASSWORD или KEYSTORE_PASSWORD."
    exit 1
  }
  $keytoolCheck = & keytool -list -keystore $resolvedKeystorePath -storepass $resolvedKeystorePassword -alias $resolvedKeyAlias 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Error "Не удалось открыть keystore/alias '$resolvedKeyAlias'. Проверьте путь, пароль и alias."
    exit 1
  }
  # Export the canonical names consumed by app/build.gradle.kts, so Gradle
  # signs the release bundle with the same key this script verifies.
  $env:ANDROID_KEYSTORE_PATH = $resolvedKeystorePath
  $env:ANDROID_KEYSTORE_PASSWORD = $resolvedKeystorePassword
  $env:ANDROID_KEY_ALIAS = $resolvedKeyAlias
  $env:ANDROID_KEY_PASSWORD = $resolvedKeyPassword
}

# ── 2. Ченджлог ────────────────────────────────────────────────────
Write-Host "`n[2/7] Запись ченджлога..." -ForegroundColor Yellow
& (Join-Path $PSScriptRoot 'release-notes.ps1') -Version $Version -Channel $Channel -App 'Android'

# ── 3. Обновление версий ───────────────────────────────────────────
Write-Host "`n[3/7] Обновление версий (tauri.conf.json, Cargo.toml)..." -ForegroundColor Yellow
$conf = Get-Content $TAURI_CONF -Raw | ConvertFrom-Json
$conf.version = $Version
$conf | ConvertTo-Json -Depth 10 | Set-Content $TAURI_CONF

$cargo = Get-Content $CARGO_TOML -Raw
$cargo -replace '^version = ".*"$', "version = `"$Version`"" | Set-Content $CARGO_TOML
Write-Host "   Версия установлена: $Version" -ForegroundColor Green

# ── 4. Проверка кода ───────────────────────────────────────────────
if (-not $SkipLint) {
  Write-Host "`n[4/7] Lint (tsc)..." -ForegroundColor Yellow
  & npm --prefix $ROOT run lint
  if ($LASTEXITCODE -ne 0) { Write-Error "Lint не прошёл."; exit 1 }
  Write-Host "   Lint OK" -ForegroundColor Green
} else {
  Write-Host "`n[4/7] Lint пропущен." -ForegroundColor Gray
}

if (-not $SkipTests) {
  Write-Host "`n[5/7] Тесты (vitest)..." -ForegroundColor Yellow
  & npm --prefix $ROOT test -- --run
  if ($LASTEXITCODE -ne 0) { Write-Error "Тесты не прошли."; exit 1 }
  Write-Host "   Тесты OK" -ForegroundColor Green
} else {
  Write-Host "`n[5/7] Тесты пропущены." -ForegroundColor Gray
}

# ── 6. Сборка фронтенда + Tauri ────────────────────────────────────
Write-Host "`n[6/7] Сборка фронтенда и Tauri Android..." -ForegroundColor Yellow
  & npm --prefix $ROOT run build
if ($LASTEXITCODE -ne 0) { Write-Error "Сборка фронтенда не удалась."; exit 1 }

$tauriArgs = @()
if ($Channel -eq 'debug') { $tauriArgs += @('--debug') }

Push-Location $ROOT
try {
  $tauriBin = Join-Path $ROOT 'node_modules\.bin\tauri.cmd'
  & $tauriBin android build @tauriArgs
  if ($LASTEXITCODE -ne 0) { Write-Error "Tauri Android сборка не удалась."; exit 1 }
  Write-Host "   Tauri сборка завершена." -ForegroundColor Green
} finally {
  Pop-Location
}

# ── 7. Подпись и артефакты ─────────────────────────────────────────
Write-Host "`n[7/7] Подготовка артефактов..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path $ARTIFACTS | Out-Null

# Tauri/Gradle may emit AABs under bundle/universalRelease (not bundle/release),
# so discover the newest artifact instead of assuming one hard-coded path.
$bundleRoot = Join-Path $ROOT 'src-tauri\gen\android\app\build\outputs\bundle'
$apkRoot = Join-Path $ROOT 'src-tauri\gen\android\app\build\outputs\apk'

$srcAab = Get-ChildItem -LiteralPath $bundleRoot -Recurse -Filter '*.aab' -File -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -match 'release' } |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1

$apkFolder = if ($Channel -eq 'release') { '\\release\\' } else { '\\debug\\' }
$srcApk = Get-ChildItem -LiteralPath $apkRoot -Recurse -Filter '*.apk' -File -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -match $apkFolder -and $_.Name -notmatch 'unsigned' } |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1

function Get-CertificateSha256([object[]]$lines) {
  $line = $lines | Select-String -Pattern 'SHA256:' | Select-Object -First 1
  if (-not $line) { return $null }
  return (($line.Line -replace '^.*SHA256:\s*', '').Trim()).ToUpperInvariant()
}

if ($Channel -eq 'release') {
  if (-not $srcAab) {
    Write-Error "AAB не найден в $bundleRoot. Tauri/Gradle не создал release bundle."
    exit 1
  }

  $keyOut = & keytool -list -v -keystore $resolvedKeystorePath -storepass $resolvedKeystorePassword -alias $resolvedKeyAlias 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Error "Не удалось прочитать сертификат upload-ключа."
    exit 1
  }
  $keyFingerprint = Get-CertificateSha256 $keyOut

  $certOut = & keytool -printcert -jarfile $srcAab.FullName 2>&1
  $printCertExit = $LASTEXITCODE
  $artifactFingerprint = if ($printCertExit -eq 0) { Get-CertificateSha256 $certOut } else { $null }

  if (-not $artifactFingerprint) {
    Write-Warning "Gradle оставил AAB неподписанным. Подписываю upload-ключом."
    $jarsignerArgs = @(
      '-sigalg', 'SHA256withRSA',
      '-digestalg', 'SHA-256',
      '-keystore', $resolvedKeystorePath,
      '-storepass', $resolvedKeystorePassword,
      '-keypass', $resolvedKeyPassword,
      $srcAab.FullName,
      $resolvedKeyAlias
    )
    & jarsigner @jarsignerArgs
    if ($LASTEXITCODE -ne 0) {
      Write-Error "Подпись AAB не удалась."
      exit 1
    }
    $certOut = & keytool -printcert -jarfile $srcAab.FullName 2>&1
    $artifactFingerprint = Get-CertificateSha256 $certOut
  }

  if ($artifactFingerprint -ne $keyFingerprint) {
    Write-Error "AAB подписан не тем ключом. artifact=$artifactFingerprint expected=$keyFingerprint. Проверьте ANDROID_KEYSTORE_* / keystore.properties; не переподписывайте Play-релиз чужим ключом."
    exit 1
  }

  & jarsigner -verify $srcAab.FullName 2>&1 | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Write-Error "jarsigner не подтвердил подпись AAB."
    exit 1
  }

  $dstAab = Join-Path $ARTIFACTS "NovaDarkMessenger-$Version.aab"
  Copy-Item -LiteralPath $srcAab.FullName -Destination $dstAab -Force
  Write-Host "   AAB подписан ($artifactFingerprint): $dstAab" -ForegroundColor Green

  $dstApk = Join-Path $ARTIFACTS "NovaDarkMessenger-$Version.apk"
  if ($srcApk) {
    Copy-Item -LiteralPath $srcApk.FullName -Destination $dstApk -Force
    Write-Host "   APK: $dstApk" -ForegroundColor Green
  } else {
    Write-Warning "Release APK не найден; AAB готов."
  }
} else {
  $dstApk = Join-Path $ARTIFACTS "NovaDarkMessenger-$Version-debug.apk"
  if ($srcApk) {
    Copy-Item -LiteralPath $srcApk.FullName -Destination $dstApk -Force
    Write-Host "   Debug APK: $dstApk" -ForegroundColor Green
  } else {
    Write-Error "Debug APK не найден в $apkRoot."
    exit 1
  }
}

Write-Host "`n╔════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  Android сборка ГОТОВА ($Channel, v$Version)                    ║" -ForegroundColor Cyan
Write-Host "║  Артефакты: $ARTIFACTS                                          ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
