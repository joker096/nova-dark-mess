/**
 * Site Gateway API client for the Messenger app.
 * Talks to server/site-gateway (REST + WS). Owner auth via Bearer token.
 */

const GATEWAY_URL = (import.meta.env.VITE_SITE_GATEWAY_URL || 'http://localhost:8081').replace(/\/+$/, '');
const OWNER_TOKEN = (import.meta.env.VITE_SITE_OWNER_TOKEN || '').trim();

function headers(extra: Record<string, string> = {}) {
  return { 'Content-Type': 'application/json', ...(OWNER_TOKEN ? { Authorization: 'Bearer ' + OWNER_TOKEN } : {}), ...extra };
}

export interface Site {
  id: string;
  owner_user_id: string;
  name: string;
  domains: string[];
  site_pubkey: string;
  settings: Record<string, any>;
  created_at: string;
}

export interface Thread {
  id: string;
  site_id: string;
  guest_id: string;
  status: string;
  last_page_url?: string;
  created_at: string;
  last_message_at: string;
}

export interface Message {
  id: string;
  thread_id: string;
  sender: 'guest' | 'owner' | 'bot';
  ciphertext: string;
  nonce: string;
  ephemeral_pubkey: string;
  created_at: string;
  delivered_at?: string;
  read_at?: string;
}

export async function fetchSites(): Promise<Site[]> {
  const r = await fetch(`${GATEWAY_URL}/v1/owner/sites`, { headers: headers() });
  if (!r.ok) throw new Error('fetch sites failed');
  const j = await r.json();
  return j.sites ?? [];
}

export async function createSite(data: { name: string; domains: string[]; owner_user_id: string; settings?: Record<string, any> }): Promise<{ site_id: string; site_pubkey: string; site_private_key: string; snippet: string }> {
  const r = await fetch(`${GATEWAY_URL}/v1/sites`, { method: 'POST', headers: headers(), body: JSON.stringify(data) });
  if (!r.ok) throw new Error('create site failed');
  return r.json();
}

export async function fetchThreads(siteId: string): Promise<Thread[]> {
  const r = await fetch(`${GATEWAY_URL}/v1/owner/threads?site=${encodeURIComponent(siteId)}`, { headers: headers() });
  if (!r.ok) throw new Error('fetch threads failed');
  const j = await r.json();
  return j.threads ?? [];
}

export async function fetchMessages(threadId: string, after?: string): Promise<Message[]> {
  const url = `${GATEWAY_URL}/v1/owner/messages?thread=${encodeURIComponent(threadId)}${after ? '&after=' + encodeURIComponent(after) : ''}`;
  const r = await fetch(url, { headers: headers() });
  if (!r.ok) throw new Error('fetch messages failed');
  const j = await r.json();
  return j.messages ?? [];
}

export async function sendMessage(threadId: string, ciphertext: string, nonce: string, ephemeralPubKey: string): Promise<{ message_id: string }> {
  const r = await fetch(`${GATEWAY_URL}/v1/owner/messages`, {
    method: 'POST', headers: headers(),
    body: JSON.stringify({ thread_id: threadId, ciphertext, nonce, ephemeral_pubkey: ephemeralPubKey }),
  });
  if (!r.ok) throw new Error('send message failed');
  return r.json();
}

export function connectWs(token: string, onMessage: (data: any) => void): WebSocket {
  const url = `${GATEWAY_URL.replace(/^http/, 'ws')}/v1/owner/ws?token=${encodeURIComponent(token)}`;
  const ws = new WebSocket(url);
  ws.onmessage = (ev) => { try { onMessage(JSON.parse(ev.data)); } catch {} };
  return ws;
}

export function subscribeSites(ws: WebSocket, siteIds: string[]) {
  ws.send(JSON.stringify({ type: 'subscribe', site_ids: siteIds }));
}
