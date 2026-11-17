# Nova Dark Messenger — Anonymity Roadmap

Last updated: 2026-11-17

This roadmap turns the proposed anonymous-messenger architecture into an
implementable plan. It is intentionally incremental: each phase must ship
with tests and must not break the existing secure-messaging baseline.

**Implementation status:** see §2.1. The phases below are the target, not a
description of what is finished.

## 0. Scope and non-goals

Goal: make it so that neither a relay nor a passive network observer can
learn who talks to whom, when users are online, or message sizes — while
keeping the project’s core constraints:

- no phone/email/PII registration;
- no message content or identity stored by relays;
- local-first encrypted storage;
- open, auditable cryptography.

Non-goals for the first iterations:

- hiding metadata from a global active adversary that controls both proxy
  and destination relay;
- full anonymity against a compromised endpoint device;
- hiding the fact that a push notification was delivered (Apple/Google see it).

## 1. Baseline: what already exists

- E2EE 1:1: X3DH + Double Ratchet (`src/lib/crypto/ratchet.ts`).
- Hybrid post-quantum X3DH: ML-KEM-768 (`src/lib/crypto/postQuantum.ts`).
- Sealed sender (`src/lib/messaging/sealedSender.ts`).
- Optional padding/cover traffic/jitter (`src/lib/network/metadataMinimization.ts`).
- P2P mesh relay with TTL/dedup (`src/lib/p2p/relay.ts`).
- Offline queue + store-and-forward (`src/lib/network/offlineQueue.ts`, `offlineRelay.ts`).
- Sender Keys groups (`src/lib/crypto/senderKeys.ts`, `src/lib/p2p/groupManager.ts`).
- Opt-in presence hashing (`docs/presence-privacy.md`).

## 2. Target architecture (summary)

```text
Alice                                                Bob
  | (Bob->Alice queue on relay R1)   (Alice->Bob queue on relay R2)
  |                                                          |
  |-- sealed E2EE --> proxy P --> R2 (Bob's queue) <-- poll -|
  |   proxy knows Alice IP, not recipient/content            |
  |                                                          |
  <- poll -- R1 (Alice's queue) <-- proxy P' <-- sealed E2EE-|
```

Key rules:

1. No global account ID. One invite creates one contact and one pair of
   one-way queues with separate keys.
2. Each queue has separate sender-side and recipient-side IDs.
3. Relay commands are signed by the queue key, not by an account.
4. Fixed-size padded packets for messages, receipts and control commands.
5. Relay stores ciphertext only until ACK or TTL, then deletes it.
6. Proxy hides sender IP from destination relay.
7. Recipient polls through proxy or Tor.
8. Optional dummy traffic and jitter.

## 2.1 Implementation status (2026-11-16; proxy hop + pairing updated 2026-11-17)

The repository contains an uncommitted v1 scaffold under `src/lib/anon/` plus
server endpoints in `server.js`. The scaffold proves protocol mechanics in unit
tests; it is not wired into the app and does not meet Phase B/C acceptance.

| Area | Current state | Blocker / missing |
|---|---|---|
| Packet framing | `src/lib/anon/packet.ts` implements 4/16/64 KiB profiles with random padding; tests pass. | No golden vectors. |
| IDs and tokens | `src/lib/anon/ids.ts` generates 16-byte queue IDs and 32-byte tokens; `pairing.ts` creates independent inbox queues. | Legacy raw queue can still be shared by sender and recipient. |
| Relay core | `src/lib/anon/relay.ts` has in-memory queues, TTL, ACK, delete and signed-command checks. | RAM only; no HTTP integration tests. |
| Command signing | `src/lib/anon/signing.js` + `signing.d.ts` implement Ed25519 queue keys, canonical command signing, signature verification, timestamp and nonce replay checks; tests pass. | Legacy queues remain unsigned; invite holders can still sign. |
| HTTP relay | `server.js` implements direct `/api/anon/*`, sealed `/api/anon/route` (including create), and `/api/anon/hop`. | RAM only; bearer tokens plus Ed25519 command signatures; ACK/delete not rate-limited. |
| Sealed payload | `src/lib/anon/session.ts` puts sealed-sender JSON into fixed packets. | Invite `expiresAt` not enforced; no sender authentication. |
| Proxy hop | `src/lib/anon/proxy.ts` seals commands and queue creation to a pinned relay X25519 key; the proxy forwards opaque envelopes. | No failover; direct create/legacy queue bypass it; routing-key pinning is config-only. |
| Spam controls | `src/lib/anon/spam.js` + `spam.d.ts` provide PoW; `server.js` verifies the first-contact challenge and marks it used. | No one-time invites, block lists, or reputation. |
| Groups | `src/lib/anon/groups.ts` is a fan-out helper. | No MLS, no key rotation, not wired to the transport. |
| Push | `src/lib/anon/push.ts` has types and a sanitizer only. | No notification server or push transport. |
| Multi-relay | `src/lib/anon/relays.ts` has selection/rotation helpers. | No migration, failover, or app configuration. |
| Tor/mixnet | `src/lib/anon/tor.ts` validates `.onion` endpoints. | No native SOCKS wiring, mixnet, or UX. |
| Fuzzing | `src/lib/anon/fuzz.test.ts` covers packet parsing. | No relay-command fuzzing or independent audit. |
| App integration | None. No imports of `src/lib/anon` outside that directory and its tests. | No invite UX, settings, storage, or message pipeline. |
| Threat model | Not updated for the anonymous queue layer. | Add before public relay use. |

Current phase status: A-B partial (protocol, fixed packets, sealed session,
relay server, client transport, transport factory, inbox pairing, Ed25519 queue
command signing); C partial
(sealed routing envelope hides queue metadata and create credentials from the
proxy; no failover); D partial (fixed framing + jitter + dummy-traffic scheduler); E partial (fan-out helper wired to
AnonTransport); F stub (types/sanitizer only); G partial (rate limits +
first-contact PoW verified server-side; one-time invites missing); H helper
(selection/rotation, no migration); I partial (Tor endpoint selector); J
partial (fuzz + docs).

## 3. Phase A — Protocol specification and test vectors (no UI)

Deliverables:

- `docs/anonymity-protocol.md` with exact packet format, queue commands,
  IDs, signatures, ACK, TTL and error codes.
- TypeScript types for `QueueId`, `SenderQueueToken`, `RecipientQueueToken`,
  `SealedPacket`, `RelayCommand`.
- Golden test vectors for padding, packet serialization and queue IDs.
- Threat-model update listing what each phase protects against.

Acceptance:

- Protocol document reviewed internally.
- Unit tests for serialization/padding pass.
- No app-visible behavior changes yet; the server-side `/api/anon/*` scaffold
  exists but is not wired to the client.

## 4. Phase B — v1 anonymous 1:1 (single self-hosted relay)

Implement:

- Per-contact queue pair creation from an invite.
- One-way queue abstraction:
  - sender can enqueue;
  - recipient can poll/ACK/delete;
  - relay cannot link sender and recipient.
- Separate sender/recipient queue IDs.
- Queue-key (Ed25519) signed relay commands.
- Sealed sender payload inside queue packet.
- Fixed-size packet padding (recommended baseline: 16 KiB or 4 KiB profile).
- Relay storage with TTL (14-21 days max) and delete-on-ACK.
- No IP/account logs; RAM or encrypted disk only.
- Basic spam controls: queue creation limits, one-time invites, PoW on first
  contact.

Files likely touched:

- new `src/lib/anon/queue*.ts`
- new `src/lib/anon/packet*.ts`
- new `src/lib/anon/relayClient*.ts`
- server-side relay implementation (thin stateless service)
- tests under `src/lib/anon/__tests__`

Acceptance:

- Two clients can exchange messages through one relay.
- Relay DB/storage contains only queue ID, ciphertext, TTL and ACK state.
- Packet sizes are constant for text/receipt/control messages.
- Sender and recipient queue IDs are not equal and have no shared ID; timing/IP
  correlation remains outside the proxy/Tor model.
- ACK removes stored ciphertext.

Status (2026-11-17): partial. Transport, fixed packets, sealed sender, TTL,
ACK, rate limits, independent inbox pairing (`pairing.ts`), Ed25519 queue
command signatures, first-contact PoW, and sealed create via proxy exist. Not
met: one-time invites, app integration, durable storage; direct mode still
leaks IP.

## 5. Phase C — IP hiding (two-hop delivery)

Implement:

- Proxy relay hop between sender and destination relay.
- Sender -> proxy -> destination relay routing.
- Proxy knows sender IP but not destination queue.
- Destination relay knows queue but not sender IP.
- Recipient polling through proxy or Tor.
- Configurable proxy list and failover.
- Jitter on send/poll and randomized batching.

Acceptance:

- Destination relay logs do not contain sender IP.
- Proxy logs do not contain destination queue ID or content.
- Polling cadence has jitter and does not reveal exact message timing.

Status (2026-11-17): partial. Proxy commands and queue creation are sealed to a
pinned relay X25519 key, so the proxy sees only the relay id and opaque
envelopes; the relay enforces timestamp/nonce replay checks. Not met: no
proxy-list failover; the direct create endpoint remains; routing key
distribution/pinning is manual; timing correlation remains.

## 6. Phase D — Metadata hardening

Implement:

- Mandatory fixed-size framing for all relay traffic.
- Chunking for files into the same fixed block size.
- Dummy traffic mode (battery-aware, opt-in by default off).
- Cover traffic scheduler.
- Padding for receipts and control commands.
- Constant-time-ish client send scheduling where feasible.
- Metadata audit tests (packet size assertions).

Acceptance:

- All relay-bound packets have identical length within a profile.
- File chunks use the same block size.
- Dummy traffic can be enabled/disabled in settings.
- Tests assert no variable-length relay packets.

Status (2026-11-16): partial. Fixed framing and packet-size tests exist. File
chunking, receipt/control padding, integrated dummy traffic and the full
metadata audit are missing.

## 7. Phase E — Groups

Implement:

- Small groups (<= ~50-100): client fan-out, one copy per participant queue.
- Relay learns only separate queue writes, not group membership.
- MLS for group key management (OpenMLS/WASM or pure-JS equivalent).
- Large groups: separate per-participant queues on a group relay, no roster
  disclosure.
- Key rotation on member removal.

Acceptance:

- Group messages are delivered through per-member queues.
- Relay cannot identify group membership or size beyond traffic volume.
- Member removal rotates group keys.

Status (2026-11-16): partial. Fan-out helper exists and is wired to an
`AnonTransport`; sealed per-member copies work. Missing: MLS, group relay,
key rotation, app integration.

## 8. Phase F — Push notifications (least leaky possible)

Implement:

- Separate notification server receiving only push token + queue ID.
- Empty push: "check relay", no sender/content.
- Optional UnifiedPush on Android.
- Foreground/background fetch strategy and battery trade-offs.
- Document Apple/Google visibility as residual risk.

Acceptance:

- Push payload contains no message content or sender identity.
- Token and queue ID are the only server-side notification data.

Status (2026-11-16): stub. Push types and sanitizer only; no notification
server, push transport, or UnifiedPush integration.

## 9. Phase G — Spam and abuse resistance without identity

Implement:

- Queue creation rate limits.
- One-time invites with expiry and single use.
- Proof-of-work for first contact.
- Local block lists.
- Optional relay-side reputation based on queue behavior, not identity.
- Abuse reporting that does not deanonymize users.

Acceptance:

- Spammers cannot create unlimited queues cheaply.
- Blocked senders cannot bypass local filters.
- No phone/email/account required.

Status (2026-11-17): partial. Server rate limits exist. First-contact PoW is
generated by `pairing.ts`, carried in the invite, and verified server-side on
the first enqueue; the relay marks the challenge used. One-time invites, block
lists, relay reputation, and abuse reporting are still missing.

## 10. Phase H — Multi-relay and rotation

Implement:

- Client supports multiple relays/operators/jurisdictions.
- Default relay selection strategy.
- Queue migration/rotation between relays.
- User can add self-hosted relay.
- Compromise resistance: proxy + destination relay must both be compromised.

Acceptance:

- Queues can move between relays without changing contact identity.
- Client can operate with at least two relays.
- Relay outage degrades gracefully.

Status (2026-11-17): partial. Relay selection and rotation predicates
exist; inbox rotation is wired through `rotateInbox`. No queue migration,
failover, or app configuration yet.

## 11. Phase I — Optional strong anonymity transports

Implement:

- Tor transport option.
- Optional mixnet integration (Nym or equivalent).
- Dummy traffic profiles for high-security mode.
- Clear UX warnings about battery/cost.

Acceptance:

- Tor mode routes relay traffic through Tor.
- Mixnet mode is optional and documented.
- Users can choose privacy/performance trade-off.

Status (2026-11-16): partial. Tor endpoint validation exists (`tor.ts`); no
native SOCKS transport, mixnet, or UX yet.

## 12. Phase J — Verification, audit and release

Implement:

- Independent protocol audit.
- Reproducible relay builds.
- Public server source and build instructions.
- Security tests for timing, packet size and storage.
- Fuzzing for packet parser and relay commands.
- Red-team review of metadata leaks.
- Documentation of residual risks in `privacy.html` and in-app.

Acceptance:

- Audit report published or summarized.
- Relay build is reproducible.
- All critical/high findings fixed or documented.
- Residual risks clearly disclosed.

Status (2026-11-16): partial. Fuzz tests for packet parser, protocol doc and
roadmap exist; no independent audit, reproducible relay build, or red-team.

## 13. Suggested delivery order

1. Phase A — spec and types.
2. Phase B — v1 single-relay anonymous 1:1.
3. Phase D (minimum padding) — before any public relay use.
4. Phase C — proxy hop.
5. Phase F — push.
6. Phase E — groups.
7. Phase G — spam controls.
8. Phase H — multi-relay.
9. Phase I — Tor/mixnet.
10. Phase J — audit and hardening.

The current scaffold was built out of order (proxy before metadata hardening);
treat this list as a plan, not a record of what happened.

## 14. Mapping to current code

- Keep existing crypto primitives as the inner E2EE layer.
- Replace mesh relay delivery with queue-based relay protocol for anonymous mode.
- Keep sealed sender as the inner confidentiality layer.
- Reuse offline queue concepts, but make queue IDs and ACK semantics explicit.
- Reuse presence hashing, but make presence fully opt-in and document timing leaks.
- Keep current non-anonymous mode as a compatibility/fallback until v1 is stable.
- The `src/lib/anon/*` scaffold is not imported by the app; it currently proves
  protocol mechanics in unit tests only.
- `server.js` already exposes v1 queue and proxy endpoints, but they are
  in-memory and are not part of a production deployment yet.

## 15. Residual risks to state honestly

- Global passive observer can correlate timing despite padding/jitter.
- Compromise of both proxy and destination relay collapses two-hop protection.
- Invite channel itself is metadata.
- Push providers see notification events.
- Device compromise bypasses all protections.
- Traffic volume can reveal group size.

### Implementation-specific risks (current scaffold)

- The proxy sees the destination relay id, request timing, and envelope sizes,
  but not queue ids, bearer tokens, or packet contents; routing-key pinning is
  client config.
- Relay responses are not end-to-end authenticated, so a malicious proxy can
  drop or fabricate them (availability/DoS).
- The direct `/api/anon/queues` path bypasses the proxy; use `ProxyAnonTransport`
  sealed create instead.
- Legacy raw queue use shares one ID. `pairing.ts` uses independent queues, but
  timing/IP correlation remains without proxy/Tor.
- Relay queues live in RAM only.
- Queue-key signatures bind commands to the queue, token, action, timestamp and
  nonce, but do not authenticate a person: an invite carries the signing key, so
  any invite holder can inject messages.
- Sealed sender provides confidentiality but not sender authentication.
- Invite expiry is enforced in `pairing.ts`/`decodeInvite`, but direct transport
  configuration can still bypass invite validation.
