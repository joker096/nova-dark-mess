import { deriveIdentityFromMnemonic, createSignedPreKey } from '../src/lib/crypto/identity';
import { createOutboundRatchetSession, ratchetEncryptMessage } from '../src/lib/crypto/ratchet';

const MNEMONIC_A = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const MNEMONIC_B = 'legal winner thank year wave sausage worth useful legal winner thank yellow';

const alice = deriveIdentityFromMnemonic(MNEMONIC_A);
const bob = deriveIdentityFromMnemonic(MNEMONIC_B);
const signedPreKey = createSignedPreKey(bob, 1);

const bundle = {
  identityKey: bob.publicKey,
  signingKey: bob.signingPublicKey,
  fingerprint: bob.fingerprint,
  signedPreKey: {
    keyId: signedPreKey.keyId,
    publicKey: signedPreKey.publicKey,
    signature: signedPreKey.signature,
  },
};

async function test() {
  const { state: aliceState, header } = await createOutboundRatchetSession(alice, bundle);
  console.log('aliceState:', aliceState);
  console.log('header:', header);
  
  const { payload, state: nextState } = await ratchetEncryptMessage(
    aliceState,
    'hello',
    alice.fingerprint,
    bob.fingerprint,
    header,
  );
  console.log('nextState:', nextState);
}

test().catch(console.error);