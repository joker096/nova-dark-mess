# Free Nova signaling relay (Cloudflare Workers)

This service is an independent WebSocket signaling endpoint for establishing
P2P WebRTC connections. It does **not** store chat messages or attachments:
message contents continue to travel over the end-to-end encrypted P2P channel.
The signaling service sees connection IPs, public-key fingerprints, timing and
the SDP/ICE connection metadata, as described in the app's security model.

## What it provides

- `GET /api/health` — live health probe.
- `GET /api/signaling` with a WebSocket upgrade — signed, rate-limited P2P
  signaling compatible with `P2PSignalingClient`.
- A hibernatable SQLite-backed Durable Object keeps WebSocket sessions alive
  while the object is idle; sockets are tagged by verified fingerprint.
- Ed25519 identity proof and per-socket replay protection are checked before
  forwarding messages. Payloads are opaque to the relay.

This is a signaling relay, not the HTTP anonymous-queue API at
`/api/anon/*`. Anonymous inboxes still need their configured HTTP relays.

## Deploy to the free `workers.dev` hostname

1. Create or sign in to a Cloudflare account and enable its free Workers
   `workers.dev` subdomain.
2. In GitHub repository settings, add Actions secrets:
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit)
3. Run **Actions → Deploy free Cloudflare signaling relay → Run workflow** on
   the branch containing this worker.
4. Wrangler prints a URL similar to
   `https://nova-mess-relay.<account-subdomain>.workers.dev`.
5. Add these GitHub repository Variables for Android release builds:
   - `VITE_SIGNALING_URL` =
     `wss://nova-mess-relay.<account-subdomain>.workers.dev/api/signaling`
   - `VITE_SIGNALING_FALLBACK_URLS` =
     `wss://mess.cvr.name/api/signaling`
6. Rebuild the Android release. The client tries the primary endpoint first and
   rotates through fallbacks after a connection failure or disconnect.

No Cloudflare custom domain is required. The `workers.dev` address is free,
but belongs to Cloudflare's domain and infrastructure; it is not immune to a
country-wide Cloudflare block. Keep fallback endpoints on independent providers
when they become available.

## Free-tier limits and operational caveats

Cloudflare's free Durable Objects plan currently includes 100,000 requests per
day, 13,000 GB-seconds per day, and 5 GB of SQLite storage. The Worker uses a
single signaling hub for the initial low-volume launch, so it is not an
unlimited or high-scale relay. Requests over free limits can fail. The free
plan has no production SLA; monitor `/api/health` and retain another provider
as a backup.

The Worker has not been deployed by this repository change: deployment requires
the account ID and API token above. Until that deployment succeeds and the
health endpoint returns `ok: true`, do not put its placeholder URL into a
release build.
