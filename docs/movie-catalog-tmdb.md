# Northflank TMDB API proxy deployment

This change adds a read-only TMDB API proxy to the existing Relay server image. It does not replace or alter the P2P, WebSocket signaling, anonymous relay, queue, backup, or health routes.

## Runtime secret

Set `TMDB_API_READ_ACCESS_TOKEN` in the Northflank service's **Environment → Runtime variables**. Keep the value masked. Do not use a `VITE_` prefix and do not place the token in the client build, GitHub repository, or Android/iOS configuration.

The server reads the value only from `process.env.TMDB_API_READ_ACCESS_TOKEN` and sends it to TMDB as an `Authorization: Bearer` header. The example env file contains an empty placeholder only.

## Read-only routes

All endpoints are mounted under `/api/movies`:

| Route | Purpose |
|---|---|
| `GET /status` | Calls TMDB configuration and reports whether the proxy is configured and reachable |
| `GET /popular?page=&language=&region=` | Popular films |
| `GET /search?query=&page=&language=` | Search by title |
| `GET /genres?language=` | Genre list |
| `GET /discover?page=&genre=&language=&region=` | Discover by genre |
| `GET /:id?language=` | Movie details, credits and videos |
| `GET /:id/providers?region=` | Regional watch-provider data |

The proxy validates query values, uses fixed upstream TMDB paths, times out requests, caches successful read responses in memory and applies a per-IP request limit. It does not accept arbitrary upstream URLs and does not return the token or raw upstream error details.

## Deployment and smoke checks

1. Merge this server-only PR into the branch currently configured as the Northflank service source, then deploy the new revision. Restarting a container built from the old Relay-only image will not add the routes.
2. Keep the existing Relay/P2P environment variables and persistent volume unchanged.
3. Keep `TRUST_PROXY=1` for the Northflank public ingress (the Docker image sets this default). Northflank appends the connecting client IP to the right side of `X-Forwarded-For`; Express trusts exactly one ingress hop so the per-IP limiter sees the client address. For a direct host with no trusted reverse proxy, override it to `0`. Do not trust every forwarded hop.
4. Check the proxy without exposing any secret:

   ```sh
   curl -i https://p01--profound-hill--97yk4ph4sg85.code.run/api/movies/status
   ```

   Expected success: HTTP 200 and `{"ok":true,"provider":"tmdb","configured":true,"reachable":true}`. `TMDB_NOT_CONFIGURED` means the runtime variable is absent from the running process; `TMDB_AUTH_FAILED` means TMDB rejected the stored token; `TMDB_UPSTREAM_UNAVAILABLE` means the process could not reach TMDB.

5. Verify a real search response:

   ```sh
   curl -fsS 'https://p01--profound-hill--97yk4ph4sg85.code.run/api/movies/search?query=The%20Matrix&language=en-US'
   ```

6. Only after those checks pass should the app/client build be pointed at this API host. The client must never receive the TMDB token.

The Docker healthcheck remains `/api/health`; it deliberately measures Relay process health independently of the external TMDB service.

## TMDB attribution and licensing

The Movie Catalog client must display TMDB attribution and link to TMDB. The Developer API is available for non-commercial use with attribution; products whose primary purpose is to generate revenue require a commercial license or written agreement. A developer token alone does not grant commercial-use permission.

Official documentation:
- https://developer.themoviedb.org/docs/authentication-application
- https://developer.themoviedb.org/docs/faq
- https://www.themoviedb.org/about/logos-attribution
- https://developer.themoviedb.org/docs/search-and-query-for-details
