/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it } from 'vitest';
import { NICKNAME_TOO_SHORT_ERROR } from './account';
import {
  MULTI_ACCOUNT_STORAGE_KEY,
  addAccount,
  updateAccountProfile,
} from './multiAccount';

const accountInput = (id: string, nickname: string) => ({
  version: 1 as const,
  id,
  displayName: 'Nova user',
  nickname,
  phone: '',
  avatar: '',
  status: 'Online',
  createdAt: 1,
});

describe('multi-account nickname validation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('rejects short nicknames when adding an account', () => {
    expect(() => addAccount(accountInput('short-account', '@tiny'))).toThrow(NICKNAME_TOO_SHORT_ERROR);
  });

  it('rejects short nicknames when editing an account', () => {
    const account = addAccount(accountInput('valid-account', '@valid_name'));
    expect(() => updateAccountProfile(account.id, { nickname: '@tiny' })).toThrow(NICKNAME_TOO_SHORT_ERROR);
  });

  it('preserves an existing legacy short nickname when another field changes', () => {
    const legacy = {
      ...accountInput('legacy-account', '@old'),
      isPrimary: false,
      addedAt: 1,
      lastUsedAt: 1,
    };
    localStorage.setItem(MULTI_ACCOUNT_STORAGE_KEY, JSON.stringify([legacy]));

    const updated = updateAccountProfile('legacy-account', { displayName: 'Legacy user' });

    expect(updated?.nickname).toBe('@old');
    expect(updated?.displayName).toBe('Legacy user');
  });
});
