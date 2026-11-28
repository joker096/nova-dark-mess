import { describe, it, expect } from 'vitest';
import {
  GIFT_CODE_PATTERN,
  GIFT_MESSAGE_PREFIX,
  decodeGiftClaimed,
  decodeGiftMessage,
  encodeGiftMessage,
  getGiftPlan,
  markGiftMessage,
  maskGiftCode,
} from './gifts';

const CODE = `NOVA-GIFT-${'A'.repeat(32)}`;

describe('gifts: wire format', () => {
  it('round-trips a gift payload inside the E2EE text', () => {
    const encoded = encodeGiftMessage({
      messageId: 'gift-1',
      code: CODE,
      plan: 'premium_90',
      days: 90,
      note: 'Happy birthday',
    });

    expect(encoded.startsWith(GIFT_MESSAGE_PREFIX)).toBe(true);
    expect(decodeGiftMessage(encoded)).toEqual({
      messageId: 'gift-1',
      code: CODE,
      plan: 'premium_90',
      days: 90,
      note: 'Happy birthday',
    });
  });

  it('takes the term from the plan instead of trusting the payload', () => {
    const forged =
      GIFT_MESSAGE_PREFIX +
      JSON.stringify({ v: 1, id: 'gift-2', code: CODE, plan: 'premium', days: 3650 });

    expect(decodeGiftMessage(forged)?.days).toBe(30);
  });

  it('ignores ordinary text and malformed payloads', () => {
    expect(decodeGiftMessage('hello')).toBeNull();
    expect(decodeGiftMessage(`${GIFT_MESSAGE_PREFIX}{`)).toBeNull();
    expect(
      decodeGiftMessage(
        GIFT_MESSAGE_PREFIX + JSON.stringify({ v: 1, id: 'x', code: 'nope', plan: 'premium' }),
      ),
    ).toBeNull();
    expect(
      decodeGiftMessage(
        GIFT_MESSAGE_PREFIX + JSON.stringify({ v: 1, id: 'x', code: CODE, plan: 'premium_999' }),
      ),
    ).toBeNull();
  });

  it('caps the optional note', () => {
    const decoded = decodeGiftMessage(
      encodeGiftMessage({ messageId: 'gift-3', code: CODE, plan: 'premium', days: 30, note: 'x'.repeat(500) }),
    );
    expect(decoded?.note?.length).toBe(200);
  });

  it('never shows the whole code', () => {
    const masked = maskGiftCode(CODE);
    expect(masked).toContain(CODE.slice(-4));
    expect(masked).not.toContain('AAAAAAAA');
  });

  it('round-trips the claim marker without leaking the code', () => {
    const marker = markGiftMessage('gift-1');
    expect(marker).not.toContain('NOVA-GIFT');
    expect(decodeGiftClaimed(marker)).toBe('gift-1');
    expect(decodeGiftClaimed('plain text')).toBeNull();
  });

  it('exposes the three supported terms', () => {
    expect(getGiftPlan('premium')?.days).toBe(30);
    expect(getGiftPlan('premium_90')?.days).toBe(90);
    expect(getGiftPlan('premium_365')?.days).toBe(365);
    expect(getGiftPlan('premium_999')).toBeNull();
  });

  it('keeps the code pattern in sync with the server', () => {
    expect(CODE).toMatch(GIFT_CODE_PATTERN);
    expect(`NOVA-GIFT-${'A'.repeat(31)}`).not.toMatch(GIFT_CODE_PATTERN);
  });
});
