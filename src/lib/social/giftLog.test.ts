/// <reference types="vitest/globals" />

import { describe, expect, it } from 'vitest';
import {
  getReceivedGifts,
  getSentGifts,
  logReceivedGift,
  logSentGift,
  markGiftClaimed,
} from './giftLog';

describe('giftLog', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts empty', () => {
    expect(getSentGifts()).toEqual([]);
    expect(getReceivedGifts()).toEqual([]);
  });

  it('logs a sent gift and dedups by messageId', () => {
    const id = logSentGift({
      messageId: 'm1',
      peer: 'fp-alice',
      peerName: 'Alice',
      plan: 'premium',
      days: 30,
      status: 'unclaimed',
    })[0].id;
    expect(getSentGifts()).toHaveLength(1);
    logSentGift({
      messageId: 'm1',
      peer: 'fp-alice',
      peerName: 'Alice',
      plan: 'premium',
      days: 30,
      status: 'unclaimed',
      id,
    });
    expect(getSentGifts()).toHaveLength(1);
  });

  it('logs received gifts independently', () => {
    logReceivedGift({
      messageId: 'm2',
      peer: 'fp-bob',
      peerName: 'Bob',
      plan: 'premium_90',
      days: 90,
      note: 'Happy birthday',
      status: 'unclaimed',
    });
    expect(getSentGifts()).toHaveLength(0);
    expect(getReceivedGifts()).toHaveLength(1);
    expect(getReceivedGifts()[0].note).toBe('Happy birthday');
  });

  it('marks a gift as claimed', () => {
    const entry = logSentGift({
      messageId: 'm3',
      peer: 'fp-carol',
      plan: 'premium_365',
      days: 365,
      status: 'unclaimed',
    })[0];
    markGiftClaimed('sent', entry.messageId);
    expect(getSentGifts()[0].status).toBe('claimed');
    expect(getSentGifts()[0].claimedAt).toBeDefined();
  });
});
