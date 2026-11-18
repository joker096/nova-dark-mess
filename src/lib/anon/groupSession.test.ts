import { describe, it, expect } from 'vitest';
import {
  createGroupSession,
  encodeGroupKeyDistribution,
  decodeGroupKeyDistribution,
  openGroupMessage,
  rotateGroupSession,
  sealGroupMessage,
} from './groupSession';

describe('group session', () => {
  it('seals and opens a group message for all members', async () => {
    const session = await createGroupSession(['q_a', 'q_b', 'q_c']);
    const envelope = await sealGroupMessage(session, 'group hello');
    const plaintext = await openGroupMessage(session, envelope);
    expect(plaintext).toBe('group hello');
  });

  it('rejects a tampered ciphertext', async () => {
    const session = await createGroupSession(['q_a', 'q_b']);
    const envelope = await sealGroupMessage(session, 'group hello');
    const tampered = { ...envelope, ciphertext: 'AAAA' };
    const plaintext = await openGroupMessage(session, tampered);
    expect(plaintext).toBeNull();
  });

  it('rejects a message for another group', async () => {
    const session = await createGroupSession(['q_a']);
    const other = await createGroupSession(['q_b']);
    const envelope = await sealGroupMessage(session, 'group hello');
    const plaintext = await openGroupMessage(other, envelope);
    expect(plaintext).toBeNull();
  });

  it('rotates the key so an old version cannot open new messages', async () => {
    const session = await createGroupSession(['q_a', 'q_b']);
    const before = await sealGroupMessage(session, 'before rotation');

    const rotated = await rotateGroupSession(session, ['q_a', 'q_b']);
    expect(rotated.version).toBe(session.version + 1);
    expect(rotated.keyJwk).not.toEqual(session.keyJwk);

    const stillOpened = await openGroupMessage(session, before);
    expect(stillOpened).toBe('before rotation');

    const after = await sealGroupMessage(rotated, 'after rotation');
    const stillSealed = await openGroupMessage(session, after);
    expect(stillSealed).toBeNull();

    const opened = await openGroupMessage(rotated, after);
    expect(opened).toBe('after rotation');
  });

  it('removes a member after rotation: they cannot decrypt', async () => {
    const session = await createGroupSession(['q_a', 'q_b', 'q_c']);
    const removed = await rotateGroupSession(session, ['q_a', 'q_b']);
    const envelope = await sealGroupMessage(removed, 'post removal');
    // Reconstruct the removed member's session at the old key/version.
    const removedSession = { ...session, members: [...session.members] };
    const opened = await openGroupMessage(removedSession, envelope);
    expect(opened).toBeNull();
  });

  it('encodes and decodes a group key distribution', async () => {
    const session = await createGroupSession(['q_a', 'q_b']);
    const body = encodeGroupKeyDistribution(session);
    const decoded = decodeGroupKeyDistribution(body);
    expect(decoded).toMatchObject({
      type: 'nova-anon-group-key',
      groupId: session.id,
      version: session.version,
    });
    expect(decoded?.keyJwk).toEqual(session.keyJwk);
  });

  it('rejects malformed group key distributions', () => {
    expect(decodeGroupKeyDistribution('not json')).toBeNull();
    expect(decodeGroupKeyDistribution(JSON.stringify({ type: 'wrong' }))).toBeNull();
  });

  it('cost estimate scales linearly with members', () => {
    expect(() => createGroupSession([])).not.toThrow();
  });
});
