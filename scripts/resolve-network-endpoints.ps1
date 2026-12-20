# Resolve the production API, anonymous queue, and signaling endpoints for Android builds.
# GitHub Actions supplies repository Variables through the environment; stale
# mess.cvr.name entries are replaced before Vite embeds configuration in APK/AAB.

$ErrorActionPreference = 'Stop'

if (-not $env:GITHUB_ENV) {
  throw 'GITHUB_ENV is missing; this script must run inside GitHub Actions.'
}

function Test-RetiredRelayUrl([string]$Value) {
  if ([string]::IsNullOrWhiteSpace($Value)) { return $false }
  try {
    $hostName = ([Uri]$Value.Trim()).DnsSafeHost.ToLowerInvariant()
    return $hostName -eq 'mess.cvr.name' -or $hostName.EndsWith('.mess.cvr.name')
  } catch {
    return $false
  }
}

function Get-RelayHost([string]$Value) {
  try {
    return ([Uri]$Value.Trim()).DnsSafeHost.ToLowerInvariant()
  } catch {
    return ''
  }
}

function Assert-HttpsBaseUrl([string]$Value, [string]$Label) {
  $endpoint = [Uri]$Value
  if (-not $endpoint.IsAbsoluteUri -or $endpoint.Scheme -ne 'https' -or $endpoint.AbsolutePath -notin @('', '/')) {
    throw "$Label must be an absolute HTTPS base URL without a path: $Value"
  }
}

$apiBase = if ($env:VITE_NOVA_API_URL) { $env:VITE_NOVA_API_URL.Trim() } else { '' }
if (-not $apiBase -or (Test-RetiredRelayUrl $apiBase)) {
  $apiBase = 'https://130.49.175.224.nip.io'
}
Assert-HttpsBaseUrl $apiBase 'Application API'
$apiBase = $apiBase.TrimEnd('/')

try {
  $apiHealth = Invoke-RestMethod -Uri "$apiBase/api/health" -Method Get -TimeoutSec 15
} catch {
  throw "Application API health check failed for $apiBase/api/health : $($_.Exception.Message)"
}
if (-not $apiHealth.ok) {
  throw "Application API did not return ok=true: $apiBase/api/health"
}

$apiFallbacks = @(
  $env:VITE_NOVA_API_FALLBACK_URLS -split ',' |
    ForEach-Object { $_.Trim() } |
    Where-Object {
      $_ -and
      -not (Test-RetiredRelayUrl $_) -and
      (Get-RelayHost $_) -ne (Get-RelayHost $apiBase)
    }
)
if ($apiFallbacks.Count -eq 0) {
  if ((Get-RelayHost $apiBase) -eq 'p01--profound-hill--97yk4ph4sg85.code.run') {
    $apiFallbacks = @('https://130.49.175.224.nip.io')
  } else {
    $apiFallbacks = @('https://p01--profound-hill--97yk4ph4sg85.code.run')
  }
}
foreach ($fallback in $apiFallbacks) {
  Assert-HttpsBaseUrl $fallback 'Application API fallback'
  try {
    $fallbackHealth = Invoke-RestMethod -Uri "$($fallback.TrimEnd('/'))/api/health" -Method Get -TimeoutSec 15
  } catch {
    throw "Application API fallback health check failed for $fallback/api/health : $($_.Exception.Message)"
  }
  if (-not $fallbackHealth.ok) {
    throw "Application API fallback did not return ok=true: $fallback/api/health"
  }
}

# Remote Mini Apps are disabled by default. Only explicitly configured HTTPS
# origins are exported to Vite and Tauri; retired public hosts are not accepted.
$miniAppOrigins = @(
  $env:VITE_MINI_APP_ORIGINS -split ',' |
    ForEach-Object { $_.Trim() } |
    Where-Object { $_ }
)
$validatedMiniAppOrigins = @()
foreach ($origin in $miniAppOrigins) {
  if (Test-RetiredRelayUrl $origin) { continue }
  $parsedOrigin = [Uri]$origin
  if (
    -not $parsedOrigin.IsAbsoluteUri -or
    $parsedOrigin.Scheme -ne 'https' -or
    $parsedOrigin.UserInfo -or
    $parsedOrigin.AbsolutePath -notin @('', '/') -or
    $parsedOrigin.Query -or
    $parsedOrigin.Fragment
  ) {
    throw "Mini App origin must be a dedicated HTTPS origin without credentials or path: $origin"
  }
  if ($validatedMiniAppOrigins -notcontains $parsedOrigin.GetLeftPart([System.UriPartial]::Authority)) {
    $validatedMiniAppOrigins += $parsedOrigin.GetLeftPart([System.UriPartial]::Authority)
  }
}
$miniAppOriginList = $validatedMiniAppOrigins -join ','
$miniAppCspList = $validatedMiniAppOrigins -join ' '
"VITE_MINI_APP_ORIGINS=$miniAppOriginList" >> $env:GITHUB_ENV
"MINI_APP_ORIGINS=$miniAppCspList" >> $env:GITHUB_ENV

$queuePrimary = if ($env:VITE_ANON_RELAY_URL) { $env:VITE_ANON_RELAY_URL.Trim() } else { '' }
if (-not $queuePrimary -or (Test-RetiredRelayUrl $queuePrimary)) {
  $queuePrimary = 'https://130.49.175.224.nip.io'
}
Assert-HttpsBaseUrl $queuePrimary 'Anonymous queue primary'

$queueFallbacks = @(
  $env:VITE_ANON_RELAY_FALLBACK_URLS -split ',' |
    ForEach-Object { $_.Trim() } |
    Where-Object {
      $_ -and
      -not (Test-RetiredRelayUrl $_) -and
      (Get-RelayHost $_) -ne (Get-RelayHost $queuePrimary)
    }
)
if ($queueFallbacks.Count -eq 0) {
  if ((Get-RelayHost $queuePrimary) -eq 'p01--profound-hill--97yk4ph4sg85.code.run') {
    $queueFallbacks = @('https://130.49.175.224.nip.io')
  } else {
    $queueFallbacks = @('https://p01--profound-hill--97yk4ph4sg85.code.run')
  }
}
foreach ($fallback in $queueFallbacks) {
  Assert-HttpsBaseUrl $fallback 'Anonymous queue fallback'
}

$signalPrimary = if ($env:VITE_SIGNALING_URL) { $env:VITE_SIGNALING_URL.Trim() } else { '' }
if (-not $signalPrimary -or (Test-RetiredRelayUrl $signalPrimary)) {
  $signalPrimary = 'wss://' + (Get-RelayHost $queuePrimary) + '/api/signaling'
}

$signalFallbacks = @(
  $env:VITE_SIGNALING_FALLBACK_URLS -split ',' |
    ForEach-Object { $_.Trim() } |
    Where-Object {
      $_ -and
      -not (Test-RetiredRelayUrl $_) -and
      (Get-RelayHost $_) -ne (Get-RelayHost $signalPrimary)
    }
)
if ($signalFallbacks.Count -eq 0) {
  $signalFallbacks = @('wss://' + (Get-RelayHost $queueFallbacks[0]) + '/api/signaling')
}

foreach ($endpoint in @($signalPrimary) + @($signalFallbacks)) {
  $parsed = [Uri]$endpoint
  if (-not $parsed.IsAbsoluteUri -or $parsed.Scheme -notin @('wss', 'https') -or $parsed.AbsolutePath -ne '/api/signaling') {
    throw "Signaling endpoint must use WSS/HTTPS and end in /api/signaling: $endpoint"
  }
  if (Test-RetiredRelayUrl $endpoint) {
    throw "Retired relay host is not allowed for signaling: $endpoint"
  }
}

@(
  "VITE_NOVA_API_URL=$apiBase"
  "VITE_NOVA_API_FALLBACK_URLS=$($apiFallbacks -join ',')"
  "VITE_ANON_RELAY_URL=$queuePrimary"
  "VITE_ANON_RELAY_FALLBACK_URLS=$($queueFallbacks -join ',')"
  "VITE_SIGNALING_URL=$signalPrimary"
  "VITE_SIGNALING_FALLBACK_URLS=$($signalFallbacks -join ',')"
) | Add-Content -LiteralPath $env:GITHUB_ENV -Encoding utf8

Write-Host "Resolved application API: $apiBase"
Write-Host "Resolved application API fallback(s): $($apiFallbacks -join ',')"
Write-Host "Resolved anonymous relay primary: $queuePrimary"
Write-Host "Resolved anonymous relay fallback(s): $($queueFallbacks -join ',')"
Write-Host "Resolved signaling primary: $signalPrimary"
Write-Host "Resolved signaling fallback(s): $($signalFallbacks -join ',')"
