const DEFAULT_CORS_ORIGINS = [
  'tauri://localhost',
  'http://tauri.localhost',
  'https://tauri.localhost',
  'https://app.130.49.175.224.nip.io',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:1420',
  'http://127.0.0.1:1420',
];

const APP_ORIGIN = 'https://app.130.49.175.224.nip.io';

function isRetiredAppOrigin(origin) {
  try {
    const hostname = new URL(origin).hostname.toLowerCase();
    return hostname === 'mess.cvr.name' || hostname.endsWith('.mess.cvr.name');
  } catch {
    return false;
  }
}

/**
 * Explicit operator CORS origins extend the built-in application origin.
 * The deployed app origin must remain reachable for browser failover even
 * when CORS_ORIGINS is set for Tauri or a custom local environment.
 */
export function corsOriginsFromEnv(configuredOrigins) {
  const configured = typeof configuredOrigins === 'string' && configuredOrigins.trim()
    ? configuredOrigins.split(',')
    : DEFAULT_CORS_ORIGINS;
  return new Set(
    [...configured, APP_ORIGIN]
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean)
      .filter((origin) => !isRetiredAppOrigin(origin)),
  );
}
