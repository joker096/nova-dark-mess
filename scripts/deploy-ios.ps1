#!/usr/bin/env pwsh
# =============================================================================
# deploy-ios.ps1 — Сборка iOS IPA для Nova Dark Messenger
# ВАЖНО: iOS-сборка возможна ТОЛЬКО на macOS (Xcode 16+).
# Использует APPLE_ID, TEAM_ID, PROVISIONING_PROFILE, SIGNING_CERTIFICATE из secrets.
# =============================================================================
param(
  [Parameter(Mandatory = $true)]
  [string]$Version,

  [Parameter(Mandatory = $true)]
  [string]$AppleId,

  [Parameter(Mandatory = $true)]
  [string]$TeamId,

  [Parameter(Mandatory = $true)]
  [string]$ProvisioningProfile,

  [Parameter(Mandatory = $true)]
  [string]$SigningCertificate,

  [string]$CertificatePassword = '',

  [switch]$SkipTests,
  [switch]$SkipLint
)

$ErrorActionPreference = 'Stop'
$ROOT = Resolve-Path (Join-Path $PSScriptRoot '..')
$TAURI_CONF = Join-Path $ROOT 'src-tauri\tauri.conf.json'
$CARGO_TOML = Join-Path $ROOT 'src-tauri\Cargo.toml'
$RELEASE_NOTES = Join-Path $ROOT 'RELEASE_NOTES.md'
$ARTIFACTS = Join-Path $ROOT 'dist\ios'
$IOS_PROJECT_DIR = Join-Path $ROOT 'src-tauri\gen\ios'
$XCODE_PROJECT = Join-Path $IOS_PROJECT_DIR 'NovaMessenger.xcodeproj'
$XCODE_WORKSPACE = Join-Path $IOS_PROJECT_DIR 'NovaMessenger.xcworkspace'

Write-Host "╔════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  Nova Dark Messenger — iOS Deploy                              ║" -ForegroundColor Cyan
Write-Host "║  Версия: $Version                                              ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan

# ── 0. Проверка macOS ──────────────────────────────────────────────
if (-not $IsMacOS) {
  Write-Error "iOS-сборка НЕ поддерживается на Windows/Linux. Требуется macOS с Xcode 16+."
  exit 1
}

# ── 1. Проверка секретов ───────────────────────────────────────────
Write-Host "`n[1/8] Проверка секретов подписи..." -ForegroundColor Yellow
if (-not $AppleId -or -not $TeamId -or -not $ProvisioningProfile -or -not $SigningCertificate) {
  Write-Error "Отсутствуют обязательные параметры подписи: APPLE_ID, TEAM_ID, PROVISIONING_PROFILE, SIGNING_CERTIFICATE"
  exit 1
}
Write-Host "   APPLE_ID: $AppleId" -ForegroundColor Green
Write-Host "   TEAM_ID: $TeamId" -ForegroundColor Green
Write-Host "   PROVISIONING_PROFILE: [скрыт]" -ForegroundColor Green
Write-Host "   SIGNING_CERTIFICATE: [скрыт]" -ForegroundColor Green

# ── 2. Установка сертификата и профиля ─────────────────────────────
Write-Host "`n[2/8] Установка сертификата и provisioning profile..." -ForegroundColor Yellow

# Создаем временный keychain
$KEYCHAIN_NAME = "nova-build-$PID.keychain"
$KEYCHAIN_PASSWORD = [System.Guid]::NewGuid().ToString()
$KEYCHAIN_PATH = Join-Path $env:HOME "Library/Keychains/$KEYCHAIN_NAME"

security create-keychain -p "$KEYCHAIN_PASSWORD" "$KEYCHAIN_PATH"
security default-keychain -s "$KEYCHAIN_PATH"
security unlock-keychain -p "$KEYCHAIN_PASSWORD" "$KEYCHAIN_PATH"
security set-keychain-settings -t 3600 -l "$KEYCHAIN_PATH"

# Импорт сертификата (.p12)
$CERT_PATH = Join-Path $env:RUNNER_TEMP "signing-cert.p12"
$certBytes = [Convert]::FromBase64String($SigningCertificate.Trim())
[IO.File]::WriteAllBytes($CERT_PATH, $certBytes)
Write-Host "   Сертификат записан в $CERT_PATH"

$certImportArgs = @(
  'import', $CERT_PATH,
  '-k', "$KEYCHAIN_PATH",
  '-P', $CertificatePassword,
  '-T', '/usr/bin/codesign',
  '-T', '/usr/bin/security',
  '-T', '/usr/bin/xcodebuild'
)
security @certImportArgs
if ($LASTEXITCODE -ne 0) {
  Write-Error "Failed to import signing certificate"
  exit 1
}
Write-Host "   ✅ Сертификат импортирован в keychain"

# Установка provisioning profile (.mobileprovision)
$PROFILE_PATH = Join-Path $env:RUNNER_TEMP "profile.mobileprovision"
$profileBytes = [Convert]::FromBase64String($ProvisioningProfile.Trim())
[IO.File]::WriteAllBytes($PROFILE_PATH, $profileBytes)
Write-Host "   Provisioning profile записан в $PROFILE_PATH"

$PROFILES_DIR = Join-Path $env:HOME "Library/MobileDevice/Provisioning Profiles"
New-Item -ItemType Directory -Force -Path $PROFILES_DIR | Out-Null
$PROFILE_UUID = (security cms -D -i $PROFILE_PATH | plutil -extract UUID xml1 -o - - | xmllint --xpath 'string(//string)' -)
$DEST_PROFILE = Join-Path $PROFILES_DIR "$PROFILE_UUID.mobileprovision"
Copy-Item -LiteralPath $PROFILE_PATH -Destination $DEST_PROFILE -Force
Write-Host "   ✅ Provisioning profile установлен: $PROFILE_UUID"

# ── 3. Ченджлог ────────────────────────────────────────────────────
Write-Host "`n[3/8] Запись ченджлога..." -ForegroundColor Yellow
& (Join-Path $PSScriptRoot 'release-notes.ps1') -Version $Version -Channel 'iOS' -App 'iOS'

# ── 4. Обновление версий ───────────────────────────────────────────
Write-Host "`n[4/8] Обновление версий..." -ForegroundColor Yellow
$conf = Get-Content $TAURI_CONF -Raw | ConvertFrom-Json
$conf.version = $Version
$conf | ConvertTo-Json -Depth 10 | Set-Content $TAURI_CONF

$cargo = Get-Content $CARGO_TOML -Raw
$cargo -replace '^version = ".*"$', "version = `"$Version`"" | Set-Content $CARGO_TOML
Write-Host "   Версия установлена: $Version" -ForegroundColor Green

# ── 5. Проверка кода ───────────────────────────────────────────────
if (-not $SkipLint) {
  Write-Host "`n[5/8] Lint (tsc)..." -ForegroundColor Yellow
  & npm --prefix $ROOT run lint
  if ($LASTEXITCODE -ne 0) { Write-Error "Lint не прошёл."; exit 1 }
  Write-Host "   Lint OK" -ForegroundColor Green
} else {
  Write-Host "`n[5/8] Lint пропущен." -ForegroundColor Gray
}

if (-not $SkipTests) {
  Write-Host "`n[6/8] Тесты (vitest)..." -ForegroundColor Yellow
  & npm --prefix $ROOT test -- --run
  if ($LASTEXITCODE -ne 0) { Write-Error "Тесты не прошли."; exit 1 }
  Write-Host "   Тесты OK" -ForegroundColor Green
} else {
  Write-Host "`n[6/8] Тесты пропущены." -ForegroundColor Gray
}

# ── 7. Настройка Xcode проекта для подписи ─────────────────────────
Write-Host "`n[7/8] Настройка Xcode проекта..." -ForegroundColor Yellow

# Определяем bundle identifier из tauri.conf.json
$BUNDLE_ID = 'com.messanger.e2e'

# Обновляем настройки подписи в project.pbxproj
$PBXPROJ_PATH = Join-Path $XCODE_PROJECT 'project.pbxproj'
if (-not (Test-Path -LiteralPath $PBXPROJ_PATH)) {
  Write-Error "project.pbxproj не найден: $PBXPROJ_PATH"
  exit 1
}

# Читаем project.pbxproj
$pbxproj = Get-Content -LiteralPath $PBXPROJ_PATH -Raw

# Находим и заменяем настройки подписи для Release конфигурации
# Используем регулярные выражения для обновления PROVISIONING_PROFILE_SPECIFIER, DEVELOPMENT_TEAM, CODE_SIGN_IDENTITY
$pbxproj = $pbxproj -replace 'PROVISIONING_PROFILE_SPECIFIER\s*=\s*[^;]*;', "PROVISIONING_PROFILE_SPECIFIER = `"$PROFILE_UUID`";"
$pbxproj = $pbxproj -replace 'DEVELOPMENT_TEAM\s*=\s*[^;]*;', "DEVELOPMENT_TEAM = $TeamId;"
$pbxproj = $pbxproj -replace 'CODE_SIGN_STYLE\s*=\s*[^;]*;', "CODE_SIGN_STYLE = Manual;"
$pbxproj = $pbxproj -replace 'CODE_SIGN_IDENTITY\s*=\s*[^;]*;', "CODE_SIGN_IDENTITY = `"Apple Distribution`";"

# Записываем обратно
$pbxproj | Set-Content -LiteralPath $PBXPROJ_PATH -Encoding UTF8
Write-Host "   ✅ project.pbxproj обновлен с настройками подписи"

# Также обновляем Info.plist если нужно
$INFO_PLIST = Join-Path $IOS_PROJECT_DIR 'NovaMessenger\Info.plist'
if (Test-Path -LiteralPath $INFO_PLIST) {
  Write-Host "   Info.plist найден: $INFO_PLIST"
}

# ── 8. Сборка iOS через Tauri (который вызовет xcodebuild) ──────────
Write-Host "`n[8/8] Сборка Tauri iOS..." -ForegroundColor Yellow

New-Item -ItemType Directory -Force -Path $ARTIFACTS | Out-Null

# Tauri сам вызовет xcodebuild с правильными настройками из project.pbxproj
& npx tauri ios build --release --cwd $ROOT
if ($LASTEXITCODE -ne 0) { Write-Error "Tauri iOS сборка не удалась."; exit 1 }

# Поиск IPA
$srcIpa = Join-Path $ROOT 'src-tauri\gen\ios\app\build\Release-iphoneos\Nova Dark Messenger.ipa'
if (Test-Path $srcIpa) {
  $dstIpa = Join-Path $ARTIFACTS "NovaDarkMessenger-$Version.ipa"
  Copy-Item $srcIpa -Destination $dstIpa -Force
  Write-Host "   ✅ IPA: $dstIpa" -ForegroundColor Green
} else {
  # Попробуем найти в других местах
  $ipas = Get-ChildItem -LiteralPath (Join-Path $ROOT 'src-tauri\gen\ios') -Recurse -Filter '*.ipa' -File -ErrorAction SilentlyContinue
  if ($ipas.Count -gt 0) {
    $dstIpa = Join-Path $ARTIFACTS "NovaDarkMessenger-$Version.ipa"
    Copy-Item $ipas[0].FullName -Destination $dstIpa -Force
    Write-Host "   ✅ IPA найден и скопирован: $dstIpa" -ForegroundColor Green
  } else {
    Write-Warning "IPA не найден по ожидаемым путям. Проверьте src-tauri\gen\ios\"
  }
}

# Очистка временного keychain
security delete-keychain "$KEYCHAIN_PATH" 2>$null || true
Remove-Item -LiteralPath $CERT_PATH -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $PROFILE_PATH -Force -ErrorAction SilentlyContinue

Write-Host "`n╔════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  iOS сборка ГОТОВА (v$Version)                                 ║" -ForegroundColor Cyan
Write-Host "║  Артефакты: $ARTIFACTS                                         ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan