# Movie Catalog — TMDB integration and deployment

The Movie Catalog uses TMDB for movie search, popular titles, genres, posters, ratings, descriptions, credits and regional watch-provider metadata. TMDB does **not** host or stream the movies.

## Secret placement

Set this variable only in the Northflank service's **Environment → Runtime variables**:

- `TMDB_API_READ_ACCESS_TOKEN`

Use the TMDB **API Read Access Token**. Do not prefix it with `VITE_`, add it to a client `.env`, GitHub Actions variables, Android/iOS configuration, or any browser bundle. The Node server reads it from `process.env` and sends it to TMDB as an `Authorization: Bearer ...` header.

The sample `.env.example` entry is intentionally empty. It documents the name only.

## Server routes

The relay exposes these fixed, read-only endpoints under `/api/movies`:

| Route | Purpose |
|---|---|
| `GET /status` | Makes a real request to TMDB configuration and reports configured/reachable status without returning a secret |
| `GET /region` | Estimates the visitor country from the public IP and returns only a country code |
| `GET /popular?page=&language=&region=` | Popular movies |
| `GET /search?query=&page=&language=` | Search by title |
| `GET /genres?language=` | Movie genre names |
| `GET /discover?page=&genre=&language=&region=` | Discover movies by genre |
| `GET /:id?language=` | Movie details, credits and videos |
| `GET /:id/providers?region=` | Regional watch-provider data |

The proxy rejects invalid inputs, uses fixed upstream paths, times out slow upstream requests, caches read responses in memory, and applies a per-IP request limit. It does not accept arbitrary TMDB URLs.

## Client and bot boundary

The client calls only the Nova server's `/api/movies/*` endpoints. The TMDB token never reaches the client.

The bot runtime exposes the narrow `movieCatalog` capability only to the first-party `movie_catalog` bot. Other local bots retain their no-network boundary. If the API is unavailable, the bot falls back to its curated offline list.

The catalogue country is selected separately for each app account. On first use, the server estimates the visitor's country from the public IP address via the IPWhois.io free endpoint and returns only the two-letter country code to the app. The lookup is approximate and can be affected by VPNs, mobile carriers and corporate proxies. No GPS permission is requested.

The visitor IP is sent to IPWhois.io solely for the country lookup. The application does not return the IP, city or coordinates to the client or persist them in its database; it keeps only an in-memory SHA-256-keyed cache of the country code for up to 24 hours. If automatic lookup fails, the catalogue remains usable with the configured fallback country (`GE` by default). Users can select a different country manually; the selection is saved locally for that app account and takes priority until the user switches back to automatic detection.

The IPWhois.io free endpoint currently allows 1,000 requests per day, permits commercial use, and has no uptime SLA. The server cache reduces repeat lookups. For larger deployments, provision a paid plan or a self-hosted country database. Provider availability and viewing links are territory-dependent and may change.

## Per-account country detection

The server exposes `GET /api/movies/region`. It validates the client address as a public IP before calling the IPWhois.io free endpoint with the `success,country_code` field filter. The public endpoint's documented limit is 1,000 requests/day and it allows commercial use, but has no uptime SLA.

For a service exposed through Northflank's public HTTP/S ingress, set the server-only runtime variable `NORTHFLANK_PUBLIC_INGRESS=1`. Northflank documents that it overwrites `X-Envoy-External-Address` with the connecting client's IP. The Movie Catalog proxy trusts this header only when the flag is enabled; it does not parse the client-controlled `X-Forwarded-For` chain. Leave the flag unset or `0` for local development, internal/VPC-only traffic, or non-Northflank deployments. If a CDN or another proxy sits in front of Northflank, this header identifies that proxy rather than the original visitor. Do not enable this flag when requests can bypass Northflank's public ingress.

The response contains only `{ countryCode, source: "ip" }`. Failures are non-fatal: the app keeps loading the catalogue with the configured fallback country (`GE` by default), while the user can select another country manually. Users can later switch between their manual selection and automatic detection. The manual choice is keyed by the local app account ID in device storage.

## Lampa.mx links

Movie cards provide an external Lampa.mx catalogue link. This is a link to the catalogue homepage, not a verified title-specific stream URL. The app does not host video and does not claim that a particular title is available for free or in every region. TMDB watch-provider metadata is presented separately with a link to TMDB's provider information.

Internet Archive links are excluded from the movie-card actions.

## Deployment

1. Keep the masked `TMDB_API_READ_ACCESS_TOKEN` runtime variable in Northflank.
2. Deploy a revision containing this PR. A restart of the existing older revision is not sufficient: its server code does not include the TMDB routes.
3. Verify the running service without displaying its secret:

   ```sh
   curl -i https://p01--profound-hill--97yk4ph4sg85.code.run/api/movies/status
   ```

   Success is HTTP 200 with `{"ok":true,"provider":"tmdb","configured":true,"reachable":true}`. A 503 `TMDB_NOT_CONFIGURED` means the variable is missing from the running process; `TMDB_AUTH_FAILED` means TMDB rejected it.

4. Verify real data:

   ```sh
   curl -fsS 'https://p01--profound-hill--97yk4ph4sg85.code.run/api/movies/search?query=The%20Matrix&language=en-US'
   ```

5. Build the app with the Nova API base/fallback configured to include this Northflank host. The current sample `VITE_NOVA_API_FALLBACK_URLS` already lists it.

## TMDB attribution and licensing

The Movie Catalog's `/about` command displays TMDB's required attribution sentence, links to TMDB, and uses the approved blue-long SVG logo from TMDB's official Logos & Attribution page. The logo is displayed without modifications and remains less prominent than the app's own mark.

The Developer API is available for non-commercial use with attribution. A product whose primary purpose is to generate revenue is considered commercial by TMDB and requires a commercial license or written agreement. Do not enable commercial use solely on the basis of a developer API token.

Official documentation:
- [Application authentication](https://developer.themoviedb.org/docs/authentication-application)
- [TMDB FAQ: attribution and licensing](https://developer.themoviedb.org/docs/faq)
- [TMDB logos and attribution](https://www.themoviedb.org/about/logos-attribution)
- [Movie search and details workflow](https://developer.themoviedb.org/docs/search-and-query-for-details)

## Native app catalogue screen

The app includes a dedicated Movies screen rather than requiring users to open the Movie Catalog bot. It is available from the desktop navigation rail and the mobile primary navigation. The screen provides:

- A responsive poster grid with TMDB ratings and release years.
- Search, genre filters and paginated results backed by the same server proxy.
- A detail view with synopsis, genres, runtime, director, cast and trailer link when supplied by TMDB.
- Watch-provider metadata for the configured country code, with provider availability linked to TMDB.
- A separate Lampa.mx homepage link; this is not represented as a title-specific stream link.

The screen follows the messenger's existing theme tokens and supports Russian and English copy. The catalogue does not stream or host video.
