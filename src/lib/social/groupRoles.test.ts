/// <reference types="vitest/globals" />

import { describe, expect, it } from 'vitest';
import {
  canInvite,
  canPin,
  canWrite,
  defaultGroupPermissions,
  loadGroupPermissions,
  loadGroupRoles,
  mergeGroupRoles,
  removeMemberRole,
  saveGroupPermissions,
  saveGroupRoles,
  setMemberRole,
} from './groupRoles';

describe('groupRoles', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults: admins have everything, members can write', () => {
    const perms = defaultGroupPermissions();
    expect(canWrite(perms, 'admin')).toBe(true);
    expect(canInvite(perms, 'admin')).toBe(true);
    expect(canPin(perms, 'admin')).toBe(true);
    expect(canWrite(perms, 'member')).toBe(true);
    expect(canInvite(perms, 'member')).toBe(false);
    expect(canPin(perms, 'member')).toBe(false);
  });

  it('load/save permissions round-trip', () => {
    saveGroupPermissions('g1', {
      admin: new Set(['write', 'pin']),
      member: new Set(),
    });
    const loaded = loadGroupPermissions('g1');
    expect(canWrite(loaded, 'admin')).toBe(true);
    expect(canInvite(loaded, 'admin')).toBe(false);
    expect(canPin(loaded, 'admin')).toBe(true);
    expect(canWrite(loaded, 'member')).toBe(false);
  });

  it('unknown storage falls back to defaults', () => {
    localStorage.setItem('nova_group_perms_g1', 'not json');
    expect(loadGroupPermissions('g1')).toEqual(defaultGroupPermissions());
  });

  it('mergeGroupRoles persists roles alongside permissions', () => {
    saveGroupRoles('g1', { alice: 'admin' });
    saveGroupPermissions('g1', {
      admin: new Set(['write']),
      member: new Set(),
    });
    const merged = mergeGroupRoles('g1', { alice: 'admin' }, { bob: 'member' });
    expect(merged.bob).toBe('member');
    expect(loadGroupRoles('g1').bob).toBe('member');
    expect(canWrite(loadGroupPermissions('g1'), 'member')).toBe(false);
  });

  it('setMemberRole and removeMemberRole persist', () => {
    saveGroupRoles('g1', { alice: 'admin' });
    const next = setMemberRole('g1', 'bob', 'member');
    expect(next.bob).toBe('member');
    const removed = removeMemberRole('g1', 'alice');
    expect(removed.alice).toBeUndefined();
    expect(loadGroupRoles('g1').alice).toBeUndefined();
  });
});
