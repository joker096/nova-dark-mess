import { describe, it, expect } from 'vitest';
import { registerPush, fetchPushHint, sanitizePushRegistration } from './push';

function mockFetch(payload: unknown, status = 200) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init: init || {} });
    return { ok: status >= 200 && status < 300, status, json: async () => payload } as Response;
  }) as typeof fetch;
  return { fn, calls };
}

describe('push registration', () => {
  it('registers a push token with a queue id', async () => {
    const { fn, calls } = mockFetch({ ok: true });
    const ok = await registerPush({ baseUrl: 'https://relay.example', fetchImpl: fn }, 'push-token-123', 'q_0123456789abcdef0123456789abcdef');
    expect(ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://relay.example/api/anon/push/register');
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({
      pushToken: 'push-token-123',
      queueId: 'q_0123456789abcdef0123456789abcdef',
    });
  });

  it('returns false on a failed registration', async () => {
    const { fn } = mockFetch({ ok: false, reason: 'INVALID_QUEUE_ID' }, 400);
    const ok = await registerPush({ baseUrl: 'https://relay.example', fetchImpl: fn }, 'push-token-123', 'not-a-queue-id');
    expect(ok).toBe(false);
  });

  it('fetches an empty push hint', async () => {
    const { fn, calls } = mockFetch({ ok: true, queueId: 'q_0123456789abcdef0123456789abcdef', hint: '' });
    const hint = await fetchPushHint({ baseUrl: 'https://relay.example', fetchImpl: fn }, 'push-token-123');
    expect(hint).toEqual({ queueId: 'q_0123456789abcdef0123456789abcdef' });
    expect(calls[0].url).toContain('/api/anon/push/hint?pushToken=push-token-123');
  });

  it('returns null when the hint is not found', async () => {
    const { fn } = mockFetch({ ok: false, reason: 'PUSH_TOKEN_NOT_FOUND' }, 404);
    const hint = await fetchPushHint({ baseUrl: 'https://relay.example', fetchImpl: fn }, 'push-token-123');
    expect(hint).toBeNull();
  });
});

describe('push registration sanitizer', () => {
  it('accepts a valid registration', () => {
    const reg = sanitizePushRegistration({ pushToken: 'token', queueId: 'q_0123456789abcdef0123456789abcdef' });
    expect(reg).toEqual({ pushToken: 'token', queueId: 'q_0123456789abcdef0123456789abcdef' });
  });

  it('rejects bad inputs', () => {
    expect(sanitizePushRegistration({ pushToken: '', queueId: 'q_x' })).toBeNull();
    expect(sanitizePushRegistration({ pushToken: 'token', queueId: 'bad-queue-id' })).toBeNull();
    expect(sanitizePushRegistration(null)).toBeNull();
    expect(sanitizePushRegistration({ pushToken: 'token', queueId: 'q_0123456789abcdef0123456789abcdef', extra: 'nope' })).toEqual({
      pushToken: 'token',
      queueId: 'q_0123456789abcdef0123456789abcdef',
    });
  });
});
