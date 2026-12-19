import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

/**
 * Live group delivery: a real BotGateway runs in the page (same BroadcastChannel
 * signaling/relay as the app), is attached to the Echo bot via NovaFather, is
 * added to the Thailand group, and must receive the group message over the
 * encrypted 1:1 session the client opens for bot peers.
 */
test('gateway bot receives a group message through the encrypted peer session', async ({ app, screen, browser }) => {
  await browser.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: 'e2e', path: 'create' }),
    );
  });
  await app.open('/');
  await expect(screen.getByRole('button', { name: 'Settings' })).toBeVisible();

  const fingerprint = await browser.evaluate(async () => {
    const w = window;
    const { createAnonymousIdentity } = await import('/src/lib/crypto/identity.ts');
    const { BotGateway } = await import('/packages/bot-gateway/src/index.ts');
    const identity = await createAnonymousIdentity();
    w.__novaBotReceived = [];
    w.__novaBotErrors = [];
    const gateway = new BotGateway({
      identity,
      onGroupMessage: (groupId, senderFingerprint, plaintext) => {
        w.__novaBotReceived.push({ groupId, senderFingerprint, plaintext });
      },
      onError: (error) => {
        w.__novaBotErrors.push(String(error));
      },
    });
    await gateway.initialize();
    await gateway.joinGroup('thailand', [], { distribute: false });
    w.__novaBotGateway = gateway;
    return gateway.fingerprint;
  });

  // The local MeshRelay bus intentionally does not accept unicast delivery
  // without a direct peer route. Pair the app and gateway relay endpoints here
  // so this E2E exercises the encrypted ratchet/session path, not a fake
  // BroadcastChannel unicast shortcut.
  const directRoute = await browser.evaluate(async () => {
    const deadline = Date.now() + 5000;
    const w = window as Window & {
      __novaP2PManager?: { identity: { fingerprint: string }; relay: any };
      __novaBotGateway?: { fingerprint: string; p2p: { relay: any } };
    };
    while (!w.__novaP2PManager && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    const appP2P = w.__novaP2PManager;
    const gateway = w.__novaBotGateway;
    if (!appP2P || !gateway) throw new Error('App P2P manager or BotGateway was not initialized');
    const botP2P = gateway.p2p;
    appP2P.relay.addDirectPeer(gateway.fingerprint, (envelope: unknown) => {
      botP2P.relay.receive(envelope);
      return true;
    });
    botP2P.relay.addDirectPeer(appP2P.identity.fingerprint, (envelope: unknown) => {
      appP2P.relay.receive(envelope);
      return true;
    });
    return { appFingerprint: appP2P.identity.fingerprint, botFingerprint: gateway.fingerprint };
  });
  expect(directRoute.botFingerprint).toBe(fingerprint);

  // Attach the live fingerprint to Echo through the product path NovaFather
  // uses, so the app's own bot session (not only this test's import) is updated.
  await screen.getByRole('button', { name: 'Settings' }).click();
  await screen.getByTestId('settings-bots-open').click();
  await expect(screen.getByText('Echo Bot')).toBeVisible();
  await screen.getByRole('button', { name: 'Install bot' }).nth(1).click();
  await screen.getByRole('button', { name: 'Grant all' }).click();
  await expect(screen.getByText('Echo Bot').first()).toBeVisible();
  await screen.getByRole('button', { name: 'Open chat' }).first().click();
  const botInput = screen.getByRole('textbox', 'Type a message...');
  await botInput.fill('/setpeer');
  await botInput.press('Enter');
  await screen.getByRole('button', { name: /Echo Bot/ }).first().click();
  await botInput.fill(fingerprint);
  await botInput.press('Enter');
  await expect(screen.getByText(`✅ Peer fingerprint set: ${fingerprint}`).first()).toBeVisible();

  // Open Thailand and add the gateway; the app registers it as a bot peer.
  await browser.evaluate(() => {
    window.location.hash = '#nova://chat/thailand';
  });
  await expect(screen.getByText('Thailand Trip').first()).toBeVisible();
  await screen.getByRole('button', { name: 'Chat actions' }).first().click();
  await screen.getByRole('button', { name: 'Group members' }).click();
  await screen.getByLabel('Member fingerprint').fill(fingerprint);
  await screen.getByRole('button', { name: 'Add member' }).click();
  const registeredBotPeers = await browser.evaluate(() => {
    const roster = JSON.parse(localStorage.getItem('nova_bot_group_peers') ?? '{}');
    return Array.isArray(roster.thailand) ? roster.thailand : [];
  });
  expect(registeredBotPeers).toContain(fingerprint);
  await screen.getByRole('button', { name: 'Close' }).first().click();

  // The first frame asks the gateway for its prekey bundle; once that lands the
  // next group frame must go through the encrypted 1:1 session.
  const groupInput = screen.getByRole('textbox', 'Type a message...');
  await groupInput.fill('warm up the session');
  await groupInput.press('Enter');
  await new Promise((resolve) => setTimeout(resolve, 2000));
  await groupInput.fill('hello from the group');
  await groupInput.press('Enter');

  const received = await browser.evaluate(async () => {
    const w = window;
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      if (w.__novaBotReceived.some((frame) => frame.plaintext === 'hello from the group')) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    return {
      received: w.__novaBotReceived,
      errors: w.__novaBotErrors,
      groupErrors: (w as Window & { __novaGroupErrors?: string[] }).__novaGroupErrors ?? [],
      p2pErrors: (w as Window & {
        __novaP2PErrors?: Array<{ message: string; peerFingerprint?: string }>;
      }).__novaP2PErrors ?? [],
    };
  });
  const hello = received.received.find((frame) => frame.plaintext === 'hello from the group');
  if (!hello) {
    throw new Error(`Gateway did not receive the group message. Diagnostics: ${JSON.stringify(received)}`);
  }
  expect(hello.senderFingerprint).toBeTruthy();
});
