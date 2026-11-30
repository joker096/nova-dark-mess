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
  COLLECTIBLE_GIFT_MESSAGE_PREFIX,
  COLLECTIBLE_GIFT_CODE_PATTERN,
  decodeCollectibleGiftMessage,
  encodeCollectibleGiftMessage,
} from './gifts';

const CODE = `NOVA-GIFT-${'A'.repeat(32)}`;
const COLLECTIBLE_CODE = 'NOVA-COLLECTIBLE-abcd1234-0001-abc123';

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

describe('collectible gifts: wire format (G3)', () => {
  it('round-trips a collectible gift payload inside the E2EE text', () => {
    const encoded = encodeCollectibleGiftMessage({
      messageId: 'collectible-1',
      code: COLLECTIBLE_CODE,
      seriesId: 'genesis-series',
      seriesName: 'Genesis Collection',
      serialNumber: 1,
      rarity: 'legendary',
      occasion: 'just-because',
      plan: 'premium_365',
      note: 'Congratulations!',
    });

    expect(encoded.startsWith(COLLECTIBLE_GIFT_MESSAGE_PREFIX)).toBe(true);
    expect(decodeCollectibleGiftMessage(encoded)).toEqual({
      messageId: 'collectible-1',
      code: COLLECTIBLE_CODE,
      seriesId: 'genesis-series',
      seriesName: 'Genesis Collection',
      serialNumber: 1,
      rarity: 'legendary',
      occasion: 'just-because',
      plan: 'premium_365',
      note: 'Congratulations!',
    });
  });

  it('ignores ordinary text and malformed payloads', () => {
    expect(decodeCollectibleGiftMessage('hello')).toBeNull();
    expect(decodeCollectibleGiftMessage(`${COLLECTIBLE_GIFT_MESSAGE_PREFIX}{`)).toBeNull();
    expect(
      decodeCollectibleGiftMessage(
        COLLECTIBLE_GIFT_MESSAGE_PREFIX + JSON.stringify({ v: 1, id: 'x', code: 'nope', seriesId: 's', seriesName: 'S', serialNumber: 1, rarity: 'common', occasion: 'just-because', plan: 'premium' }),
      ),
    ).toBeNull();
    expect(
      decodeCollectibleGiftMessage(
        COLLECTIBLE_GIFT_MESSAGE_PREFIX + JSON.stringify({ v: 1, id: 'x', code: COLLECTIBLE_CODE, seriesId: 's', seriesName: 'S', serialNumber: 1, rarity: 'invalid', occasion: 'just-because', plan: 'premium' }),
      ),
    ).toBeNull();
    expect(
      decodeCollectibleGiftMessage(
        COLLECTIBLE_GIFT_MESSAGE_PREFIX + JSON.stringify({ v: 1, id: 'x', code: COLLECTIBLE_CODE, seriesId: 's', seriesName: 'S', serialNumber: 1, rarity: 'common', occasion: 'invalid', plan: 'premium' }),
      ),
    ).toBeNull();
  });

  it('caps the optional note', () => {
    const decoded = decodeCollectibleGiftMessage(
      encodeCollectibleGiftMessage({ messageId: 'collectible-2', code: COLLECTIBLE_CODE, seriesId: 's', seriesName: 'S', serialNumber: 1, rarity: 'common', occasion: 'just-because', plan: 'premium', note: 'x'.repeat(500) }),
    );
    expect(decoded?.note?.length).toBe(200);
  });

  it('validates collectible gift code pattern', () => {
    expect(COLLECTIBLE_CODE).toMatch(COLLECTIBLE_GIFT_CODE_PATTERN);
    expect(`NOVA-COLLECTIBLE-abcd1234-001-abc`).not.toMatch(COLLECTIBLE_GIFT_CODE_PATTERN); // serial too short
    expect(`NOVA-COLLECTIBLE-abcd1234-0001-`).not.toMatch(COLLECTIBLE_GIFT_CODE_PATTERN); // missing random suffix
  });

  it('validates all rarity values', () => {
    const rarities = ['common', 'rare', 'epic', 'legendary'] as const;
    for (const rarity of rarities) {
      const encoded = encodeCollectibleGiftMessage({
        messageId: 'c-1',
        code: COLLECTIBLE_CODE,
        seriesId: 's',
        seriesName: 'S',
        serialNumber: 1,
        rarity,
        occasion: 'just-because',
        plan: 'premium',
      });
      expect(decodeCollectibleGiftMessage(encoded)?.rarity).toBe(rarity);
    }
  });

  it('validates all occasion values', () => {
    const occasions = ['birthday', 'holiday', 'anniversary', 'congrats', 'just-because'] as const;
    for (const occasion of occasions) {
      const encoded = encodeCollectibleGiftMessage({
        messageId: 'c-1',
        code: COLLECTIBLE_CODE,
        seriesId: 's',
        seriesName: 'S',
        serialNumber: 1,
        rarity: 'common',
        occasion,
        plan: 'premium',
      });
      expect(decodeCollectibleGiftMessage(encoded)?.occasion).toBe(occasion);
    }
  });
});
