/// <reference types="vitest/globals" />

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  loadGroupAdminLog,
  saveGroupAdminLog,
  addGroupAdminLogEntry,
  clearGroupAdminLog,
  getGroupAdminLogStats,
  formatAdminAction,
  formatAdminLogTime,
  type GroupAdminLogEntry,
  type AdminActionType,
} from './groupAdminLog';

const TEST_CHAT_ID = 'test_chat_123';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
});

describe('groupAdminLog', () => {
  it('returns empty array for non-existent chat', () => {
    const log = loadGroupAdminLog('nonexistent');
    expect(log).toEqual([]);
  });

  it('adds and retrieves log entries', () => {
    addGroupAdminLogEntry(TEST_CHAT_ID, {
      action: 'promote',
      actor: 'admin_fp',
      actorName: 'Admin User',
      target: 'member_fp',
      targetName: 'Member User',
    });

    const log = loadGroupAdminLog(TEST_CHAT_ID);
    expect(log).toHaveLength(1);
    expect(log[0].action).toBe('promote');
    expect(log[0].actor).toBe('admin_fp');
    expect(log[0].target).toBe('member_fp');
    expect(log[0].id).toBeDefined();
    expect(log[0].timestamp).toBe(Date.now());
  });

  it('persists entries across loads', () => {
    addGroupAdminLogEntry(TEST_CHAT_ID, {
      action: 'ban',
      actor: 'admin_fp',
      target: 'member_fp',
    });

    // Simulate fresh load
    const log = loadGroupAdminLog(TEST_CHAT_ID);
    expect(log).toHaveLength(1);
    expect(log[0].action).toBe('ban');
  });

  it('limits entries to MAX_LOG_ENTRIES', () => {
    // Add more than MAX_LOG_ENTRIES (500)
    for (let i = 0; i < 510; i++) {
      addGroupAdminLogEntry(TEST_CHAT_ID, {
        action: 'mute',
        actor: 'admin_fp',
        target: `member_${i}`,
      });
    }

    const log = loadGroupAdminLog(TEST_CHAT_ID);
    expect(log.length).toBe(500);
    // Should keep the most recent
    expect(log[0].target).toBe('member_10');
  });

  it('clears log for a chat', () => {
    addGroupAdminLogEntry(TEST_CHAT_ID, {
      action: 'promote',
      actor: 'admin_fp',
    });

    clearGroupAdminLog(TEST_CHAT_ID);

    const log = loadGroupAdminLog(TEST_CHAT_ID);
    expect(log).toHaveLength(0);
  });

  it('returns stats for log', () => {
    addGroupAdminLogEntry(TEST_CHAT_ID, { action: 'promote', actor: 'a' });
    addGroupAdminLogEntry(TEST_CHAT_ID, { action: 'promote', actor: 'a' });
    addGroupAdminLogEntry(TEST_CHAT_ID, { action: 'ban', actor: 'a' });
    addGroupAdminLogEntry(TEST_CHAT_ID, { action: 'mute', actor: 'a' });

    const stats = getGroupAdminLogStats(TEST_CHAT_ID);
    expect(stats.total).toBe(4);
    expect(stats.byAction.promote).toBe(2);
    expect(stats.byAction.ban).toBe(1);
    expect(stats.byAction.mute).toBe(1);
  });

  it('formats admin action for display', () => {
    // Mock translation function that returns the key, so we test the fallback
    const mockT = (key: string) => key;
    
    // With mock that returns key, it returns the key itself
    expect(formatAdminAction('promote', mockT)).toBe('group.adminLog.action.promote');
    
    // Test with a function that returns defaultValue
    const mockTWithDefault = (key: string, opts?: { defaultValue: string }) => opts?.defaultValue || key;
    expect(formatAdminAction('promote', mockTWithDefault)).toBe('Promote');
    expect(formatAdminAction('invite_regenerate', mockTWithDefault)).toBe('Invite Regenerate');
    expect(formatAdminAction('slow_mode_change', mockTWithDefault)).toBe('Slow Mode Change');
  });

  it('formats log time relatively', () => {
    // Just now
    expect(formatAdminLogTime(Date.now())).toBe('Just now');
    
    // 5 minutes ago
    expect(formatAdminLogTime(Date.now() - 5 * 60 * 1000)).toBe('5m ago');
    
    // 3 hours ago
    expect(formatAdminLogTime(Date.now() - 3 * 60 * 60 * 1000)).toBe('3h ago');
    
    // 2 days ago
    expect(formatAdminLogTime(Date.now() - 2 * 24 * 60 * 60 * 1000)).toBe('2d ago');
    
    // 10 days ago (should show date)
    const oldDate = formatAdminLogTime(Date.now() - 10 * 24 * 60 * 60 * 1000);
    expect(oldDate).not.toBe('Just now');
    expect(oldDate).not.toMatch(/^[0-9]+[mhd] ago$/);
  });

  it('includes metadata in entries', () => {
    addGroupAdminLogEntry(TEST_CHAT_ID, {
      action: 'permissions_change',
      actor: 'admin_fp',
      metadata: { write: false, invite: true, pin: false },
    });

    const log = loadGroupAdminLog(TEST_CHAT_ID);
    expect(log[0].metadata).toEqual({ write: false, invite: true, pin: false });
  });

  it('handles entries without optional fields', () => {
    addGroupAdminLogEntry(TEST_CHAT_ID, {
      action: 'group_create',
      actor: 'admin_fp',
    });

    const log = loadGroupAdminLog(TEST_CHAT_ID);
    expect(log[0].target).toBeUndefined();
    expect(log[0].targetName).toBeUndefined();
    expect(log[0].actorName).toBeUndefined();
    expect(log[0].metadata).toBeUndefined();
  });
});