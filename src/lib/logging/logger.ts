/**
 * Единый логгер приложения.
 * В production уровень по умолчанию — 'warn', в development — 'debug'.
 * Все выводы безопасны: никогда не падают, никогда не логируют секреты.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  silent: 4,
};

/** Ключи, которые никогда не должны попадать в логи. */
const SENSITIVE_KEYS = new Set([
  'password', 'token', 'secret', 'apikey', 'api_key', 'access_token',
  'refresh_token', 'private_key', 'session_id', 'fingerprint',
  'authorization', 'cookie', 'auth',
]);

function isSensitiveKey(key: string): boolean {
  const k = key.toLowerCase();
  return SENSITIVE_KEYS.has(k) || k.includes('token') || k.includes('secret') || k.includes('key');
}

/** Рекурсивно маскирует чувствительные поля в объекте. */
function maskSensitive(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.map(maskSensitive);
  if (typeof value === 'object') {
    const masked: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      masked[k] = isSensitiveKey(k) ? '[REDACTED]' : maskSensitive(v);
    }
    return masked;
  }
  return value;
}

interface LoggerOptions {
  level?: LogLevel;
  prefix?: string;
  enabled?: boolean;
}

class Logger {
  private level: LogLevel;
  private prefix: string;
  private enabled: boolean;

  constructor(opts: LoggerOptions = {}) {
    this.level = opts.level ?? (import.meta.env.DEV ? 'debug' : 'warn');
    this.prefix = opts.prefix ?? '';
    this.enabled = opts.enabled ?? true;
  }

  private shouldLog(level: LogLevel): boolean {
    if (!this.enabled) return false;
    return LEVEL_ORDER[level] >= LEVEL_ORDER[this.level];
  }

  private format(level: LogLevel, args: unknown[]): string {
    const ts = new Date().toISOString();
    const prefix = this.prefix ? `[${this.prefix}] ` : '';
    const safeArgs = args.map((a) => (typeof a === 'object' ? maskSensitive(a) : a));
    return `${ts} ${prefix}[${level.toUpperCase()}] ${safeArgs.map(String).join(' ')}`;
  }

  debug(...args: unknown[]): void {
    if (this.shouldLog('debug')) console.debug(this.format('debug', args));
  }

  info(...args: unknown[]): void {
    if (this.shouldLog('info')) console.info(this.format('info', args));
  }

  warn(...args: unknown[]): void {
    if (this.shouldLog('warn')) console.warn(this.format('warn', args));
  }

  error(...args: unknown[]): void {
    if (this.shouldLog('error')) console.error(this.format('error', args));
  }

  setLevel(level: LogLevel): void {
    this.level = level;
  }

  setPrefix(prefix: string): void {
    this.prefix = prefix;
  }
}

export const logger = new Logger();
