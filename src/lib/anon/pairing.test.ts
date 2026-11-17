import { describe, it, expect } from 'vitest';
import { InMemoryAnonRelay } from './relay';
import {
  acceptInvitation,
  contactFromOffer,
  createInvitation,
  receiveContactMessages,
  receiveInboxMessages,
  sendContactMessage,
} from './pairing';
import { decodeInvite, encodeInvite } from './session';

describe('anonymous contact pairing', () => {
  it('pairs two independent one-way inbox queues', async () => {
    const relay = new InMemoryAnonRelay();
    const alice = await createInvitation(relay, 'http://localhost');
    expect(alice).not.toBeNull();

    const invite = decodeInvite(encodeInvite(alice!.invite));
    expect(invite).not.toBeNull();

    const bob = await acceptInvitation(relay, invite!);
    expect(bob).not.toBeNull();
    expect(bob!.offerSent).toBe(true);

    const bobInbox = bob!.contact.inbox;
    expect(bobInbox.queueId).not.toBe(alice!.inbox.queueId);
    expect(bob!.contact.peerInvite.queueId).toBe(alice!.inbox.queueId);

    const aliceMessages = await receiveInboxMessages(relay, alice!.inbox);
    expect(aliceMessages).toHaveLength(1);
    expect(aliceMessages[0].offer?.queueId).toBe(bobInbox.queueId);

    const aliceContact = contactFromOffer(alice!.inbox, aliceMessages[0].offer!);
    expect(aliceContact).not.toBeNull();
    expect(aliceContact!.peerInvite.queueId).toBe(bobInbox.queueId);
    expect(aliceContact!.peerInvite.queueId).not.toBe(alice!.inbox.queueId);

    await sendContactMessage(relay, aliceContact!, 'hello bob');
    const forBob = await receiveContactMessages(relay, bob!.contact);
    expect(forBob.map((message) => message.body)).toEqual(['hello bob']);

    await sendContactMessage(relay, bob!.contact, 'hello alice');
    const forAlice = await receiveContactMessages(relay, aliceContact!);
    expect(forAlice.map((message) => message.body)).toEqual(['hello alice']);
  });

  it('rejects expired invites', async () => {
    const relay = new InMemoryAnonRelay();
    const alice = await createInvitation(relay, 'http://localhost');
    const expired = { ...alice!.invite, expiresAt: Date.now() - 1 };
    expect(decodeInvite(encodeInvite(expired))).toBeNull();
    await expect(acceptInvitation(relay, expired)).resolves.toBeNull();
  });

  it('rejects non-HTTPS relay URLs outside localhost', async () => {
    const relay = new InMemoryAnonRelay();
    await expect(createInvitation(relay, 'http://relay.example')).resolves.toBeNull();
  });

  it('rejects a contact offer that points at the local queue', async () => {
    const relay = new InMemoryAnonRelay();
    const alice = await createInvitation(relay, 'http://localhost');
    expect(contactFromOffer(alice!.inbox, alice!.invite)).toBeNull();
  });
});
