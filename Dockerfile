# Relay + read-only TMDB Movie Catalog API image for Northflank and Docker.
# The client and Tauri build are not included.
FROM node:22-alpine AS runtime

WORKDIR /app
# Northflank public ingress is the single trusted hop; this keeps req.ip per-client.
# Override TRUST_PROXY=0 when running without a trusted reverse proxy.
ENV NODE_ENV=production TRUST_PROXY=1 NORTHFLANK_PUBLIC_INGRESS=1

COPY package.json package-lock.json ./
# The repo's prepare script installs local git hooks and is meaningless in an
# image; skip lifecycle scripts and install only runtime dependencies.
RUN npm ci --omit=dev --ignore-scripts

COPY server.js ./
COPY server/moviesApi.js ./server/moviesApi.js
COPY src/lib/anon ./src/lib/anon
# The promotional site is hosted separately; this Northflank image is the API/Relay runtime.
# Keep the server's optional static middleware, but do not copy a directory absent from this branch.

RUN mkdir -p receipts /data
# Mount a persistent volume at /data on hosts that support one (Northflank,
# Docker). Without a volume the container still runs, but a recreated container
# starts with empty queues.
ENV ANON_STATE_DB_PATH=/data/anon-state.sqlite
VOLUME ["/data"]
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
