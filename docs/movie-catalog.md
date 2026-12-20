# Cinema catalogue

The in-app Cinema screen uses the TMDB API for movie discovery metadata, artwork, genres, vote averages, vote counts and credits. The app server proxies requests so the TMDB read token is never bundled into the web or Android client.

## Server configuration

Set the server-side environment variable:

`TMDB_API_READ_ACCESS_TOKEN`

Create a TMDB account, open account settings → API, register an API application and copy its API Read Access Token. Add it to the Northflank service's runtime environment/secrets, then restart the service. Do not prefix this variable with `VITE_`, put it in GitHub source, or expose it to the browser.

Without the token, the API returns `MOVIE_CATALOG_NOT_CONFIGURED` and the screen shows a setup message instead of fabricated sample titles or ratings.

## Data and playback

- TMDB supplies discovery results, poster/backdrop images, localized titles and overviews, genres, ratings/vote counts, runtime and credits.
- The app does not host films or claim that a title is free to watch.
- The **Open in Lampa** action opens `https://lampa.mx`. Availability, playback and any terms are controlled by Lampa; the app does not construct undocumented title-specific Lampa URLs.
- Watchlist and recently viewed IDs are stored locally on the device.

## Licensing and attribution

TMDB's free developer API is limited to non-commercial use and requires attribution. The catalogue displays the approved TMDB logo and the required notice:

> This product uses the TMDB API but is not endorsed or certified by TMDB.

If Mess&Anger is operated as a commercial product or the catalogue contributes to revenue, obtain written confirmation or a commercial license from TMDB before enabling this integration in production. See [TMDB API FAQ](https://developer.themoviedb.org/docs/faq) and [API getting started](https://developer.themoviedb.org/docs/getting-started).

## Reliability

The server caches metadata for five minutes and rate-limits catalogue requests. A TMDB outage or missing server token produces an explicit unavailable/setup state; the app does not silently substitute made-up ratings or unverified streaming sources.
