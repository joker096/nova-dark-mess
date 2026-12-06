/**
 * Group join requests, stored on-device per group.
 *
 * An invite link is not membership: the invited device asks to join, and an
 * admin approves or declines. There is no server, so both sides keep the same
 * little ledger (requester fingerprints, display names, decision) and exchange
 * the request/decision over the group transport. Until an admin approves, the
 * invited device is not an admin and cannot edit the roster.
 */

export type JoinRequestStatus = 'pending' | 'approved' | 'rejected';

export type GroupMembership = 'pending' | 'member' | 'rejected';

export interface GroupJoinRequest {
  fingerprint: string;
  name?: string;
  status: JoinRequestStatus;
  createdAt: number;
}

import { getStore } from '@/lib/state';

function getGroupJoinStore(): any {
  const store = getStore('groupJoin');
  if (!store) {
    // Fallback to localStorage if store not initialized
    return null;
  }
  return store;
}

function getRequestsFromStore(chatId: string): Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }> {
  const store = getGroupJoinStore() as any;
  if (!store) {
    // Fallback to localStorage
    const REQUESTS_KEY_PREFIX = 'nova_group_join_requests_';
    try {
      const raw = localStorage.getItem(`nova_group_join_requests_${chatId}`);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
  const state = store.getState();
  return (state.requests?.[chatId]) || [];
}

function saveRequestsToStore(chatId: string, requests: Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }>) {
  const store = getGroupJoinStore();
  if (!store) {
    const REQUESTS_KEY_PREFIX = 'nova_group_join_requests_';
    try {
      localStorage.setItem(`nova_group_join_requests_${chatId}`, JSON.stringify(requests));
    } catch {}
    return;
  }
  store.setState((prev: any) => ({
    ...prev,
    requests: {
      ...prev.requests,
      [chatId]: requests,
    },
  }));
}

function getMembershipFromStore(chatId: string): 'pending' | 'member' | 'rejected' | null {
  const store = getGroupJoinStore();
  if (!store) {
    const MEMBERSHIP_KEY_PREFIX = 'nova_group_membership_';
    try {
      const value = localStorage.getItem(`nova_group_membership_${chatId}`);
      return value === 'pending' || value === 'member' || value === 'rejected' ? value : null;
    } catch {
      return null;
    }
  }
  const state = store.getState();
  return state.membership?.[chatId] || null;
}

function setMembershipInStore(chatId: string, membership: 'pending' | 'member' | 'rejected') {
  const store = getGroupJoinStore();
  if (!store) {
    try {
      localStorage.setItem(`nova_group_membership_${chatId}`, membership);
    } catch {}
    return;
  }
  store.setState((prev: any) => ({
    ...prev,
    membership: {
      ...prev.membership,
      [chatId]: membership,
    },
  }));
}

function sanitize(value: unknown): Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }> {
  if (!Array.isArray(value)) return [];
  const requests: Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }> = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { fingerprint, name, status, createdAt } = entry as Record<string, unknown>;
    if (typeof fingerprint !== 'string' || !fingerprint) continue;
    if (status !== 'pending' && status !== 'approved' && status !== 'rejected') continue;
    requests.push({
      fingerprint,
      ...(typeof name === 'string' && name ? { name } : {}),
      status,
      createdAt: typeof createdAt === 'number' ? createdAt : 0,
    });
  }
  return requests;
}

export function loadJoinRequests(chatId: string): Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }> {
  const requests = getRequestsFromStore(chatId);
  return requests.filter((r) => r.status === 'pending' || r.status === 'approved' || r.status === 'rejected');
}

export function saveJoinRequests(chatId: string, requests: Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }>): void {
  const store = getGroupJoinStore();
  if (!store) {
    try {
      localStorage.setItem(`nova_group_join_requests_${chatId}`, JSON.stringify(requests));
    } catch {}
    return;
  }
  store.setState((prev: any) => ({
    ...prev,
    requests: {
      ...prev.requests,
      [chatId]: requests,
    },
  }));
}

export function upsertJoinRequest(
  chatId: string,
  request: { fingerprint: string; name?: string; status?: 'pending' | 'approved' | 'rejected' },
): Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }> {
  if (!request.fingerprint) return loadJoinRequests(chatId);
  const requests = loadJoinRequests(chatId);
  const existing = requests.find((entry) => entry.fingerprint === request.fingerprint);
  const next: { fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number } = {
    fingerprint: request.fingerprint,
    ...(request.name ?? existing?.name ? { name: request.name ?? existing?.name } : {}),
    status: request.status ?? 'pending',
    createdAt: existing?.createdAt ?? Date.now(),
  };
  const merged = existing
    ? requests.map((entry) => (entry.fingerprint === request.fingerprint ? next : entry))
    : [...requests, next];
  saveJoinRequests(chatId, merged);
  return merged;
}

export function setJoinRequestStatus(
  chatId: string,
  fingerprint: string,
  status: 'pending' | 'approved' | 'rejected',
): Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }> {
  const requests = loadJoinRequests(chatId);
  if (!requests.some((entry) => entry.fingerprint === fingerprint)) return requests;
  const next = requests.map((entry) =>
    entry.fingerprint === fingerprint ? { ...entry, status } : entry,
  );
  saveJoinRequests(chatId, next);
  return next;
}

export function getPendingJoinRequests(chatId: string): Array<{ fingerprint: string; name?: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number }> {
  return loadJoinRequests(chatId).filter((entry) => entry.status === 'pending');
}

export function getGroupMembership(chatId: string): 'pending' | 'member' | 'rejected' | null {
  return getMembershipFromStore(chatId);
}

export function setGroupMembership(chatId: string, membership: 'pending' | 'member' | 'rejected'): void {
  setMembershipInStore(chatId, membership);
}

export function markJoinPending(chatId: string): void {
  setGroupMembership(chatId, 'pending');
}