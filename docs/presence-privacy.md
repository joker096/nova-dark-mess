# Presence privacy

How "who is online" works and what the relay can and cannot learn.

## Defaults

- **Sharing is off.** Unless you enable Settings → Privacy → *Share presence
  with relay*, the app never sends a heartbeat and never queries
  `/api/presence`. The mesh map then shows only what is known locally (your own
  GPS fix, live-location broadcasts you received, open WebRTC rooms).
- **Hashing is on** when sharing is enabled. The fingerprint never leaves the
  device in raw form; see below.
- **TTL is 2 minutes** (`normal`), with 45 s and 5 min presets.

## What is transmitted

With sharing enabled, each heartbeat (once per minute) sends:

- the presence identifier (raw fingerprint or the `ph1.` hash);
- the Ed25519 signing public key and signature proving control of that key;
- the requested TTL and a signed timestamp.

The server verifies that the public key derives the supplied raw fingerprint or
hashed presence identifier, verifies the signature and rejects stale or
replayed heartbeats. It rate-limits writes and reads, caps the in-memory map at
5,000 entries and removes expired entries. It stores no presence history.

No name or message content is sent. The network connection itself necessarily
exposes the source IP address to the relay operator.

## Hashing and its limit

`presenceIdFor` computes
`SHA-256("nova-presence:" + fingerprint)` and sends the first 32 hex
characters prefixed with `ph1.`. The public key is also sent so the server
can verify proof of possession. Because the account fingerprint is derived
from that public key, the relay operator can derive the underlying fingerprint
from the request.

Therefore hashing obscures the identifier in the presence list and from
casual inspection, but **does not provide anonymity or unlinkability from the
relay operator**. A relay operator can correlate the heartbeat with the
identity fingerprint. Treat presence sharing as disclosure of online timing
and identity metadata to the relay. Sharing remains opt-in and off by default.
If that disclosure is unacceptable, leave sharing off.

Peers that know a contact fingerprint can still calculate the hashed presence
identifier locally and match it against the relay list. Unknown hashed IDs are
not resolved into new identities by the client.

## TTL trade-off

| Preset | Window | Effect |
|---|---|---|
| Short (45 s) | relay forgets you ~45 s after the last heartbeat | smallest exposure window, but a peer leaving the app briefly disappears from others' maps |
| Normal (2 min) | default | matches the 60 s heartbeat with slack |
| Long (5 min) | resists brief connectivity gaps | largest window in which the relay (not peers) knows you were online |

The server clamps any requested TTL into 45 s – 5 min, so a malicious client
cannot request "keep me listed forever".

## Metadata trade-off (summary)

Presence is the one feature where the relay learns *something* about timing:
that some id was online at time T, from your IP. Hashing removes the identity
link; opt-in removes the data entirely; a short TTL shrinks the window. If you
need none of that, leave sharing off — everything else in the app works
without it.
