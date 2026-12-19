# Free Nova relay on Cloudflare Workers

This Worker hosts two independent services on one free `workers.dev` address:

- **Anonymous HTTP inbox relay**: `/api/anon/queues`, `/enqueue`, `/poll`,
  `/ack`, `/queues/delete`. Every queue is a separate SQLite-backed Durable
  Object, storing only fixed-size end-to-end encrypted packet blobs, hashed
  capability tokens and expiry metadata.
- **P2P/WebRTC signaling**: `/api/signaling` WebSocket. Signed Ed25519
  registration and message signatures are verified before forwarding. SDP and
  ICE metadata are relayed; chat plaintext and media are not stored here.

Both use the same independent hostname and can be used as one entry in the
app's existing standby-relay invite format. This is a real HTTP queue endpoint,
not just a signaling socket. It does not implement the optional proxy-hop
(`/api/anon/route`/`hop`) or push wake-up endpoints; configure direct HTTPS
relay mode for this Worker.

## Deploy

1. Create/sign in to Cloudflare and enable the free `workers.dev` subdomain.
2. Add GitHub Actions secrets:
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_API_TOKEN` with Workers Scripts Edit permission.
3. Run **Actions → Deploy free Cloudflare queue + signaling relay → Run workflow**.
4. Wrangler prints a URL similar to
   `https://nova-mess-relay.<account-subdomain>.workers.dev`.
5. Probe `https://<host>/api/health`; expect `ok: true` and service
   `nova-anon-queue-and-signaling-relay`.
6. Add GitHub repository Variables:
   - `VITE_ANON_RELAY_URL`: primary queue relay URL.
   - `VITE_ANON_RELAY_FALLBACK_URLS`: comma-separated independent standby queue
     relay URLs.
   - `VITE_SIGNALING_URL`: `wss://<primary-host>/api/signaling`.
   - `VITE_SIGNALING_FALLBACK_URLS`: comma-separated additional signaling
     WebSocket URLs.
7. Android release workflow probes both queue and signaling endpoints and
   refuses a release unless each role has at least two healthy hostnames.

For the strongest provider diversity, keep the other relay on an independently
operated server/provider. A second URL on the same Cloudflare account is not
independent from a Cloudflare-wide or workers.dev block.

## Free-tier limits

Cloudflare Free currently includes 100,000 Durable Object requests/day,
13,000 GB-seconds/day and 5 GB total SQLite storage. This is a small-launch
quota, not unlimited capacity or a production SLA. The Worker has not been
deployed until the GitHub workflow completes using configured Cloudflare
credentials. An account-specific workers.dev hostname cannot be guessed or
reserved by this repository.
