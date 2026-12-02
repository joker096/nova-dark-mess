import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  isOnionUrl,
  normalizeTorEndpoint,
  describeTransport,
  checkTorRunning,
  createTorFetch,
  TAURI_TOR_COMMAND,
  TAURI_TOR_CHECK_COMMAND,
} from './tor';

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock('@tauri-apps/api/core', () => ({ invoke: invokeMock }));

beforeEach(() => {
  invokeMock.mockReset();
});

afterEach(() => {
  vi.resetModules();
});

describe('Tor URL validation', () => {
  it('identifies valid .onion URLs', () => {
    expect(isOnionUrl('http://abc234.onion/api')).toBe(true);
    expect(isOnionUrl('http://abc234.onion:8080/path')).toBe(true);
    expect(isOnionUrl('https://abc234.onion/api')).toBe(true); // isOnionUrl only checks hostname
    expect(isOnionUrl('http://very-long-onion-address-that-is-56-characters-long.onion')).toBe(true);
  });

  it('rejects non-onion URLs', () => {
    expect(isOnionUrl('http://example.com')).toBe(false);
    expect(isOnionUrl('not-a-url')).toBe(false);
    expect(isOnionUrl('')).toBe(false);
  });
});

describe('Tor endpoint normalization', () => {
  it('normalizes string input', () => {
    const endpoint = normalizeTorEndpoint('http://abc234.onion/api/');
    expect(endpoint.url).toBe('http://abc234.onion/api');
    expect(endpoint.socksPort).toBeUndefined();
  });

  it('normalizes object input with socksPort', () => {
    const endpoint = normalizeTorEndpoint({ url: 'http://abc234.onion/api/', socksPort: 9051 });
    expect(endpoint.url).toBe('http://abc234.onion/api');
    expect(endpoint.socksPort).toBe(9051);
  });

  it('throws on non-onion URLs', () => {
    expect(() => normalizeTorEndpoint('http://example.com')).toThrow('.onion');
    // https onion URLs pass isOnionUrl check but will be rejected by createTorFetch
    const endpoint = normalizeTorEndpoint({ url: 'https://abc234.onion' });
    expect(endpoint.url).toBe('https://abc234.onion');
  });
});

describe('Transport description', () => {
  it('describes tor with custom socks port', () => {
    expect(describeTransport({ url: 'http://abc234.onion', socksPort: 9051 }))
      .toBe('tor (socks 9051) → http://abc234.onion');
  });

  it('describes tor with default system proxy', () => {
    expect(describeTransport({ url: 'http://abc234.onion', socksPort: undefined }))
      .toBe('tor (system proxy) → http://abc234.onion');
    expect(describeTransport({ url: 'http://abc234.onion', socksPort: 0 }))
      .toBe('tor (system proxy) → http://abc234.onion');
  });
});

describe('checkTorRunning', () => {
  it('probes Tor via Tauri command', async () => {
    invokeMock.mockResolvedValue({ ok: true, port: 9050, error: undefined });

    const result = await checkTorRunning({ invoke: invokeMock });

    expect(result).toEqual({ ok: true, port: 9050, error: undefined });
    expect(invokeMock).toHaveBeenCalledWith(TAURI_TOR_CHECK_COMMAND, { socksPort: 9050 });
  });

  it('uses custom socks port', async () => {
    invokeMock.mockResolvedValue({ ok: true, port: 9051, error: undefined });

    await checkTorRunning({ socksPort: 9051, invoke: invokeMock });

    expect(invokeMock).toHaveBeenCalledWith(TAURI_TOR_CHECK_COMMAND, { socksPort: 9051 });
  });

  it('handles Tor not running', async () => {
    invokeMock.mockResolvedValue({ ok: false, port: 9050, error: 'Connection refused' });

    const result = await checkTorRunning({ invoke: invokeMock });

    expect(result).toEqual({ ok: false, port: 9050, error: 'Connection refused' });
  });

  it('throws on invalid response', async () => {
    invokeMock.mockResolvedValue(null);

    await expect(checkTorRunning({ invoke: invokeMock })).rejects.toThrow('invalid response');
  });

  it('throws on malformed response', async () => {
    invokeMock.mockResolvedValue({ ok: 'yes', port: '9050' });

    await expect(checkTorRunning({ invoke: invokeMock })).rejects.toThrow('invalid response');
  });
});

describe('createTorFetch', () => {
  it('creates fetch-like function', () => {
    const torFetch = createTorFetch({ invoke: invokeMock });
    expect(typeof torFetch).toBe('function');
  });

  it('rejects non-onion URLs', async () => {
    const torFetch = createTorFetch({ invoke: invokeMock });

    await expect(torFetch('http://example.com/api')).rejects.toThrow('.onion');
  });

  it('rejects HTTPS onion URLs', async () => {
    const torFetch = createTorFetch({ invoke: invokeMock });

    await expect(torFetch('https://abc234.onion/api')).rejects.toThrow('http:// .onion endpoints only');
  });

  it('rejects unsupported HTTP methods', async () => {
    const torFetch = createTorFetch({ invoke: invokeMock });

    await expect(torFetch('http://abc234.onion/api', { method: 'PUT' }))
      .rejects.toThrow('does not support PUT');
  });

  it('rejects non-string body', async () => {
    const torFetch = createTorFetch({ invoke: invokeMock });

    await expect(torFetch('http://abc234.onion/api', { 
      method: 'POST', 
      body: { key: 'value' } as unknown as string 
    })).rejects.toThrow('string request bodies');
  });

  it('makes GET request through Tauri command', async () => {
    invokeMock.mockResolvedValue({ status: 200, body: '{"result": "ok"}' });
    const torFetch = createTorFetch({ invoke: invokeMock });

    const response = await torFetch('http://abc234.onion/api/test');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ result: 'ok' });
    expect(invokeMock).toHaveBeenCalledWith(TAURI_TOR_COMMAND, expect.objectContaining({
      request: expect.objectContaining({
        url: 'http://abc234.onion/api/test',
        method: 'GET',
        socksPort: 9050,
      }),
    }));
  });

  it('makes POST request with body', async () => {
    invokeMock.mockResolvedValue({ status: 201, body: '{"created": true}' });
    const torFetch = createTorFetch({ invoke: invokeMock });

    const response = await torFetch('http://abc234.onion/api/create', {
      method: 'POST',
      body: '{"data": "test"}',
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ created: true });
    expect(invokeMock).toHaveBeenCalledWith(TAURI_TOR_COMMAND, expect.objectContaining({
      request: expect.objectContaining({
        url: 'http://abc234.onion/api/create',
        method: 'POST',
        body: '{"data": "test"}',
      }),
    }));
  });

  it('handles 204 No Content response', async () => {
    invokeMock.mockResolvedValue({ status: 204, body: '' });
    const torFetch = createTorFetch({ invoke: invokeMock });

    const response = await torFetch('http://abc234.onion/api/test', { method: 'GET' });
    expect(response.status).toBe(204);
  });

  it('handles Tauri command errors', async () => {
    invokeMock.mockRejectedValue(new Error('Tor bridge failed'));
    const torFetch = createTorFetch({ invoke: invokeMock });

    await expect(torFetch('http://abc234.onion/api')).rejects.toThrow('Tor bridge failed');
  });

  it('handles invalid Tauri response', async () => {
    invokeMock.mockResolvedValue(null);
    const torFetch = createTorFetch({ invoke: invokeMock });

    await expect(torFetch('http://abc234.onion/api')).rejects.toThrow('invalid response');
  });

  it('uses custom socks port', async () => {
    invokeMock.mockResolvedValue({ status: 200, body: '{}' });
    const torFetch = createTorFetch({ socksPort: 9051, invoke: invokeMock });

    await torFetch('http://abc234.onion/api');

    expect(invokeMock).toHaveBeenCalledWith(TAURI_TOR_COMMAND, expect.objectContaining({
      request: expect.objectContaining({ socksPort: 9051 }),
    }));
  });
});