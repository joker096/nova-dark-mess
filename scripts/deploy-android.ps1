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
  # ANDROID_KEYSTORE_PATH/KEYSTORE_PATH > play-upload-key.jks (the only key).
  # Passwords are never logged.
  [string]$KeystorePath = '',
  [string]$KeystorePassword = '',
  [string]$KeyAlias = '',
  [string]$KeyPassword = '',

  [switch]$SkipTests,
  [switch]$SkipLint,

  # Play rejects any AAB signed with another key, so the build refuses to run on
  # a foreign key unless you pass -AllowKeyChange (only after requesting an
  # upload key reset in Play).
  [switch]$AllowKeyChange
)

$ErrorActionPreference = 'Stop'
if ($Version -notmatch '^\d+\.\d+\.\d+$') {
  throw "Version must use semantic x.y.z format; received '$Version'."
}
$ROOT = Resolve-Path (Join-Path $PSScriptRoot '..')
$PACKAGE_JSON = Join-Path $ROOT 'package.json'
$TAURI_CONF = Join-Path $ROOT 'src-tauri\tauri.conf.json'
$CARGO_TOML = Join-Path $ROOT 'src-tauri\Cargo.toml'
$RELEASE_NOTES = Join-Path $ROOT 'RELEASE_NOTES.md'
$ANDROID_DIR = Join-Path $ROOT 'src-tauri\gen\android'
if ($Channel -eq 'release') {
  $currentPackageVersion = (Get-Content -LiteralPath $PACKAGE_JSON -Raw | ConvertFrom-Json).version
  try {
    $requestedVersion = [version]$Version
    $currentVersion = [version]$currentPackageVersion
  } catch {
    throw "Cannot compare release version '$Version' with package.json version '$currentPackageVersion'."
  }
  if ($requestedVersion -le $currentVersion) {
    throw "Release version $Version must be greater than package.json version $currentPackageVersion to avoid a duplicate or downgraded Google Play versionCode."
  }
}

$KEYSTORE_PROPS = Join-Path $ANDROID_DIR 'keystore.properties'
$DEFAULT_KEYSTORE = Join-Path $ROOT 'play-upload-key.jks'
$ARTIFACTS = Join-Path $ROOT 'dist\android'

# Google Play upload key (alias `messandanger`). This is the ONLY keystore in
# the project: Play ties every future upload to this SHA-1.
$EXPECTED_UPLOAD_SHA1 = '5E:1B:A8:21:E0:80:EE:36:C8:27:FE:CE:9E:83:59:F4:AC:46:90:E4'
$EXPECTED_UPLOAD_SHA256 = '13:36:84:83:A8:79:06:AD:1A:61:97:86:91:03:9A:BA:DE:F0:70:E7:1C:9B:52:8E:E4:73:A2:73:A3:9F:86:3D'
$EXPECTED_UPLOAD_ALIAS = 'messandanger'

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
    # Relative storeFile is resolved the same way Gradle's rootProject.file()
    # does it: against src-tauri/gen/android, NOT the app/ module dir.
    Join-Path $ANDROID_DIR $propsStoreFile
  }
  $propsKeystorePath = [IO.Path]::GetFullPath($propsKeystorePath)
}

if ((Test-Path -LiteralPath $KEYSTORE_PROPS) -and -not $propsStoreFile -and -not $KeystorePath) {
  Write-Error "keystore.properties не содержит storeFile. Восстановите файл: storeFile=../../../play-upload-key.jks, alias messandanger."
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
