# Multi-stage Dockerfile for Nova Dark Messenger
# Builds frontend, Rust backend, and creates minimal production images

# =============================================================================
# Stage 1: Frontend Builder (Node.js)
# =============================================================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package*.json ./
COPY packages/widget/package*.json ./packages/widget/

# Install dependencies
RUN npm ci --prefer-offline --no-audit --progress=false

# Copy source code
COPY . .

# Build frontend
RUN npm run build

# =============================================================================
# Stage 2: Rust Builder (Desktop & Mobile)
# =============================================================================
FROM rust:1.95-bookworm AS rust-builder

WORKDIR /app

# Install system dependencies for Tauri
RUN apt-get update && apt-get install -y \
    libwebkit2gtk-4.1-dev \
    libayatana-appindicator3-dev \
    librsvg2-dev \
    libssl-dev \
    libgtk-3-dev \
    libsoup2.4-dev \
    libjavascriptcoregtk-4.1-dev \
    pkg-config \
    curl \
    wget \
    && rm -rf /var/lib/apt/lists/*

# Install Tauri CLI
RUN cargo install tauri-cli --version 3.0.0-alpha.6

# Copy Cargo files
COPY src-tauri/Cargo.toml src-tauri/Cargo.lock ./src-tauri/
COPY src-tauri/build.rs ./src-tauri/

# Create dummy source to cache dependencies
RUN mkdir -p src-tauri/src && echo "fn main() {}" > src-tauri/src/main.rs
RUN cd src-tauri && cargo build --release 2>/dev/null || true

# Copy actual source
COPY src-tauri/src ./src-tauri/src
COPY src-tauri/gen ./src-tauri/gen
COPY src-tauri/icons ./src-tauri/icons
COPY src-tauri/tauri.conf.json ./src-tauri/

# Copy built frontend
COPY --from=frontend-builder /app/dist ./dist

# Build Tauri app for current platform
ARG TARGET=desktop
RUN cd src-tauri && \
    if [ "$TARGET" = "android" ]; then \
        cargo tauri build --target aarch64-linux-android --release; \
    elif [ "$TARGET" = "ios" ]; then \
        cargo tauri build --target aarch64-apple-ios --release; \
    else \
        cargo tauri build --release; \
    fi

# =============================================================================
# Stage 3: Android APK Builder
# =============================================================================
FROM rust:1.95-bookworm AS android-builder

WORKDIR /app

# Install Android SDK and NDK
ENV ANDROID_HOME=/opt/android-sdk
ENV ANDROID_NDK_HOME=/opt/android-ndk
ENV PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_NDK_HOME

RUN apt-get update && apt-get install -y \
    openjdk-17-jdk \
    wget \
    unzip \
    && rm -rf /var/lib/apt/lists/*

# Download Android command line tools
RUN mkdir -p $ANDROID_HOME/cmdline-tools && \
    wget -q https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -O /tmp/cmdline-tools.zip && \
    unzip -q /tmp/cmdline-tools.zip -d $ANDROID_HOME/cmdline-tools && \
    mv $ANDROID_HOME/cmdline-tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest && \
    rm /tmp/cmdline-tools.zip

# Accept licenses and install SDK components
RUN yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses && \
    $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager \
        "platforms;android-34" \
        "build-tools;34.0.0" \
        "ndk;27.0.12077973" \
        "cmake;3.22.1"

# Install Rust Android targets
RUN rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android

# Copy source
COPY src-tauri ./src-tauri
COPY --from=frontend-builder /app/dist ./dist

# Build Android APK/AAB
RUN cd src-tauri && cargo tauri android build --release

# =============================================================================
# Stage 4: Production Runtime (Desktop - Linux)
# =============================================================================
FROM debian:bookworm-slim AS desktop-runtime

WORKDIR /app

# Install runtime dependencies
RUN apt-get update && apt-get install -y \
    libwebkit2gtk-4.1-0 \
    libayatana-appindicator3-1 \
    librsvg2-common \
    libgtk-3-0 \
    libsoup2.4-1 \
    libjavascriptcoregtk-4.1-0 \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy built application
COPY --from=rust-builder /app/src-tauri/target/release/bundle/deb/*.deb /tmp/
RUN dpkg -i /tmp/*.deb && rm /tmp/*.deb

# Create non-root user
RUN useradd -m -u 1000 -s /bin/bash nova && \
    chown -R nova:nova /app

USER nova

ENTRYPOINT ["nova-dark-messenger"]

# =============================================================================
# Stage 5: Production Runtime (Android)
# =============================================================================
FROM scratch AS android-artifacts

# Copy APK and AAB for distribution
COPY --from=android-builder /app/src-tauri/target/release/bundle/*.apk /app/
COPY --from=android-builder /app/src-tauri/target/release/bundle/*.aab /app/

# =============================================================================
# Stage 6: Server/Relay (Optional - for P2P infrastructure)
# =============================================================================
FROM node:20-alpine AS relay-server

WORKDIR /app

COPY server.js package*.json ./
RUN npm ci --omit=dev --prefer-offline --no-audit --progress=false

EXPOSE 3000 8080

CMD ["node", "server.js"]

# =============================================================================
# Build arguments for multi-platform builds
# =============================================================================
# Usage:
#   docker build --target desktop-runtime -t nova-messenger:desktop .
#   docker build --target android-builder -t nova-messenger:android .
#   docker build --target relay-server -t nova-messenger:relay .