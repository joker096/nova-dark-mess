import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import compression from 'vite-plugin-compression';
import { visualizer } from 'rollup-plugin-visualizer';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * CSP is injected here instead of being hard-coded in index.html so dev can
 * allow Vite's inline/eval tooling while production builds do not.
 *
 * Production: uses a generated nonce for inline scripts (removes 'unsafe-inline')
 * Dev: keeps 'unsafe-inline' + 'unsafe-eval' for HMR
 * Tauri: adds its own CSP header with nonce for bootstrap script.
 */
/**
 * Tailwind v4 upgrades every translucent palette color to `color-mix(in oklab, …)`
 * inside an `@supports` block, while the plain rule already carries an equivalent
 * hex-with-alpha fallback. In this app that enhancement is ~75 KB of duplicate
 * declarations (480 blocks); dropping the blocks keeps the exact colors that
 * every browser without color-mix support already renders.
 */
function stripColorMixSupports(): Plugin {
  return {
    name: 'strip-colormix-supports',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      for (const item of Object.values(bundle)) {
        if (item.type !== 'asset' || !item.fileName.endsWith('.css')) continue;
        const css = typeof item.source === 'string' ? item.source : new TextDecoder().decode(item.source);
        let out = '';
        let cursor = 0;
        for (;;) {
          const start = css.indexOf('@supports', cursor);
          if (start === -1) {
            out += css.slice(cursor);
            break;
          }
          out += css.slice(cursor, start);
          // Find the block body end, skipping braces inside strings and comments.
          let depth = 0;
          let end = -1;
          let quote = '';
          for (let i = start; i < css.length; i++) {
            const ch = css[i];
            if (quote) {
              if (ch === '\\') i++;
              else if (ch === quote) quote = '';
              continue;
            }
            if (ch === '"' || ch === "'") quote = ch;
            else if (ch === '/' && css[i + 1] === '*') {
              const close = css.indexOf('*/', i + 2);
              if (close !== -1) i = close + 1;
            } else if (ch === '{') depth++;
            else if (ch === '}' && --depth === 0) {
              end = i;
              break;
            }
          }
          if (end === -1) {
            out += css.slice(start);
            break;
          }
          const block = css.slice(start, end + 1);
          if (!block.includes('color-mix(')) out += block;
          cursor = end + 1;
        }
        if (out !== css) item.source = out;
      }
    },
  };
}

/** Mini App hosts are an operator allowlist, never an arbitrary per-bot host. */
function miniAppFrameOrigins(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((value) => {
      try {
        const url = new URL(value.trim());
        if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password) {
          return null;
        }
        return url.origin;
      } catch {
        return null;
      }
    })
    .filter((origin): origin is string => Boolean(origin));
}

function buildCspBase(miniAppOrigins: string, isDev: boolean): string {
  const styleSrc = isDev
    ? "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com"
    : "style-src 'self' https://fonts.googleapis.com";
  return [
    "default-src 'self'",
    styleSrc,
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https: asset: http://asset.localhost",
    "media-src 'self' blob: https: asset: http://asset.localhost",
    "frame-src 'self' blob:" + miniAppOrigins,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

/**
 * Network access the renderer needs: Tauri IPC, the signaling socket (wss),
 * Google Drive / cloud OAuth and translation APIs (https), plus data: for the
 * asset cache.
 *
 * This must be part of the meta tag injected into index.html as well as the
 * Tauri CSP header: Tauri enforces both policies and the intersection wins, so
 * a meta tag without connect-src re-blocks everything the header allows.
 */
const PROD_CONNECT_SRC =
  "connect-src 'self' ipc: http://ipc.localhost https://ipc.localhost https: wss: data:";
const DEV_CONNECT_SRC =
  "connect-src 'self' ipc: http://ipc.localhost https://ipc.localhost http: https: ws: wss: data:";

function buildCsp(miniAppOrigins: string, nonce?: string, isDev?: boolean): string {
  const scriptSrc = nonce
    ? `script-src 'self' 'nonce-${nonce}' blob:`
    : "script-src 'self' 'unsafe-inline' blob:";
  const connectSrc = isDev ?? !nonce ? DEV_CONNECT_SRC : PROD_CONNECT_SRC;
  return `${buildCspBase(miniAppOrigins, isDev ?? !nonce)}; ${scriptSrc}; ${connectSrc}`;
}

function generateNonce(): string {
  // Generate a random base64 nonce (128 bits = 16 bytes = 24 base64 chars)
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array));
}

function cspPlugin(prodCsp: string, devCsp: string): Plugin {
  let prodNonce: string | undefined;
  return {
    name: 'nova-csp',
    configResolved() {
      // Generate nonce once at build time for production
      prodNonce = generateNonce();
    },
    transformIndexHtml(html, ctx) {
      const isDev = !!ctx.server;
      const nonce = isDev ? undefined : prodNonce;
      const frameOrigins = prodCsp.match(/frame-src 'self' blob:([^;]+)/)?.[1]?.trim() ?? '';
      const csp = isDev ? devCsp : buildCsp(frameOrigins, nonce);

      let transformedHtml = html;

      // Remove any existing CSP meta tag to avoid duplicates
      transformedHtml = transformedHtml.replace(
        /<meta http-equiv="Content-Security-Policy"[^>]*>/g,
        ''
      );

      // Inject new CSP meta tag at the start of head
      transformedHtml = transformedHtml.replace(
        '<head>',
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}">`
      );

      // Add nonce to inline scripts in production
      if (!isDev && nonce) {
        // Add nonce to all inline script tags (those without src and without type="module")
        transformedHtml = transformedHtml.replace(
          /<script(?![^>]*\b(src|type="module")[^>]*)>/g,
          `<script nonce="${nonce}">`
        );
      }

      return transformedHtml;
    },
  };
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const frameOrigins = miniAppFrameOrigins(env.VITE_MINI_APP_ORIGINS ?? 'https://mess.cvr.name')
    .map((origin) => ` ${origin}`)
    .join('');
  const sharedCsp = buildCspBase(frameOrigins, false);
  // Production CSP: no 'unsafe-inline' for scripts (uses nonce), dev CSP: allows inline/eval for HMR
  const prodCsp = `${buildCspBase(frameOrigins, false)}; script-src 'self' 'unsafe-inline' blob:; ${PROD_CONNECT_SRC}`;
  const devCsp = `${buildCspBase(frameOrigins, true)}; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; ${DEV_CONNECT_SRC}`;

  const isBuild = command === 'build';
  const isAnalyze = process.env.ANALYZE === 'true';

  return {
    plugins: [
      react(),
      tailwindcss(),
      stripColorMixSupports(),
      cspPlugin(prodCsp, devCsp),
      // Service Worker for offline caching and faster loads (production only)
      isBuild && VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'robots.txt'],
        manifest: {
          name: 'Nova Dark Messenger',
          short_name: 'Nova',
          description: 'Secure decentralized messenger',
          theme_color: '#090a0e',
          background_color: '#090a0e',
          display: 'standalone',
          scope: '/',
          start_url: '/',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          globIgnores: ['**/stats.html', '**/admin/**', '**/advertiser/**'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'images-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
          ],
        },
      }),
      // Gzip + Brotli compression for production
      isBuild && compression({ algorithm: 'gzip', ext: '.gz', threshold: 1024 }),
      isBuild && compression({ algorithm: 'brotliCompress', ext: '.br', threshold: 1024 }),
      // Bundle analyzer (run with ANALYZE=true npm run build)
      isAnalyze && visualizer({ open: true, filename: 'dist/stats.html', gzipSize: true, brotliSize: true }),
    ].filter(Boolean),
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
        '@shared': path.resolve(import.meta.dirname, 'src/shared'),
      },
    },
    build: {
      cssCodeSplit: true,
      // Vite emits <link rel=modulepreload> for every dynamic import of the
      // entry chunk, which made startup fetch all heavy screens (ChatScreen,
      // AnonymousMessenger, MeshMap, ...). The screens are lazy on purpose;
      // their chunks load on navigation instead of blocking first paint.
      modulePreload: false,
      // Prevent externalization of @tauri-apps/api and its submodules
      // They should be bundled, not externalized
      noExternal: ['@tauri-apps/api'],
      rollupOptions: {
        input: {
          main: path.resolve(import.meta.dirname, 'index.html'),
          admin: path.resolve(import.meta.dirname, 'admin.html'),
          advertiser: path.resolve(import.meta.dirname, 'advertiser.html'),
        },
        output: {
          // Stable chunk names for long-term caching
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
          // Manual chunk splitting for better caching and smaller initial payload
          manualChunks: (id: string) => {
            // Tabler icons - single chunk
            if (/node_modules[\\/]@tabler[\\/]icons-react[\\/]/.test(id)) {
              return 'icons';
            }
            // i18next - separate chunk
            if (/node_modules[\\/]i18next[\\/]/.test(id) || /node_modules[\\/]react-i18next[\\/]/.test(id)) {
              return 'i18n';
            }
            // React core - separate chunk
            if (/node_modules[\\/]react[\\/]/.test(id) || /node_modules[\\/]react-dom[\\/]/.test(id)) {
              return 'react-vendor';
            }
            // Tauri API - separate chunk
            if (/node_modules[\\/]@tauri-apps[\\/]api[\\/]/.test(id)) {
              return 'tauri';
            }
            // Crypto libraries (noble) - separate chunk
            if (/node_modules[\\/]@noble[\\/]/.test(id)) {
              return 'crypto';
            }
            // State management
            if (/node_modules[\\/]zustand[\\/]/.test(id)) {
              return 'state';
            }
            // UI libraries
            if (/node_modules[\\/]@radix-ui[\\/]/.test(id)) {
              return 'radix';
            }
            // Date/time
            if (/node_modules[\\/]date-fns[\\/]/.test(id)) {
              return 'date-fns';
            }
            // Heavy utility libraries
            if (/node_modules[\\/]lodash[\\/]/.test(id)) {
              return 'lodash';
            }
            // Screens - lazy load separately
            if (/src[\\/]components[\\/]ChatScreen\.tsx/.test(id)) {
              return 'screen-chat';
            }
            if (/src[\\/]components[\\/]AnonymousMessengerScreen\.tsx/.test(id)) {
              return 'screen-anon';
            }
            if (/src[\\/]components[\\/]MeshMap\.tsx/.test(id)) {
              return 'screen-meshmap';
            }
            if (/src[\\/]components[\\/]ChannelScreen\.tsx/.test(id)) {
              return 'screen-channel';
            }
            if (/src[\\/]components[\\/]ChatsScreen\.tsx/.test(id)) {
              return 'screen-chats';
            }
            if (/src[\\/]components[\\/]DocumentsScreen\.tsx/.test(id)) {
              return 'screen-docs';
            }
            if (/src[\\/]components[\\/]SettingsModalTabbed\.tsx/.test(id)) {
              return 'screen-settings';
            }
            if (/src[\\/]components[\\/]ProfileScreen\.tsx/.test(id)) {
              return 'screen-profile';
            }
            if (/src[\\/]components[\\/]AnalyticsScreen\.tsx/.test(id)) {
              return 'screen-analytics';
            }
            if (/src[\\/]components[\\/]RewardsScreen\.tsx/.test(id)) {
              return 'screen-rewards';
            }
            if (/src[\\/]components[\\/]SitesScreen\.tsx/.test(id)) {
              return 'screen-sites';
            }
            if (/src[\\/]components[\\/]OnboardingWizard\.tsx/.test(id)) {
              return 'screen-onboarding';
            }
            // Crypto modules
            if (/src[\\/]lib[\\/]crypto/.test(id)) {
              return 'lib-crypto';
            }
            // P2P modules
            if (/src[\\/]lib[\\/]p2p/.test(id)) {
              return 'lib-p2p';
            }
            // Bots modules
            if (/src[\\/]lib[\\/]bots/.test(id)) {
              return 'lib-bots';
            }
            // Collab modules
            if (/src[\\/]lib[\\/]collab/.test(id)) {
              return 'lib-collab';
            }
            // Network/privacy modules
            if (/src[\\/]lib[\\/]network/.test(id) || /src[\\/]lib[\\/]privacy/.test(id)) {
              return 'lib-network';
            }
            // Storage modules
            if (/src[\\/]lib[\\/]storage/.test(id)) {
              return 'lib-storage';
            }
            // UI components
            if (/src[\\/]lib[\\/]ui/.test(id)) {
              return 'lib-ui';
            }
            // Hooks
            if (/src[\\/]hooks/.test(id)) {
              return 'hooks';
            }
            // Security context is crypto-heavy; keep it in its own chunk so the
            // rest of the context bundle (settings, language, bots) stays small.
            if (/src[\\/]context[\\/]SecurityContext\.tsx/.test(id)) {
              return 'context-security';
            }
            // Context
            if (/src[\\/]context/.test(id)) {
              return 'context';
            }
            // Default: let Rolldown decide
            return undefined;
          },
        },
      },
      // Enable minification
      minify: 'esbuild',
      esbuild: {
        drop: ['console', 'debugger'],
        pure: ['console.log'],
      },
      // Speed up builds: size reporting is duplicated by vite-plugin-compression.
      reportCompressedSize: false,
      // Reduce chunk size warnings
      chunkSizeWarningLimit: 300,
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      // Fail loudly if 3000 is taken instead of drifting to another port: Tauri's
      // devUrl, Playwright and e2e.config.ts all hardcode 3000.
      strictPort: true,
      hmr:
        process.env.DISABLE_HMR === 'true'
          ? false
          : process.env.TAURI_DEV_HOST
            // Mobile dev (`tauri android dev`): the WebView page comes from
            // http://tauri.localhost via Tauri's dev proxy, so the HMR client
            // cannot derive a reachable socket from the page origin. Connect
            // straight to the host Tauri picked (LAN IP, or 127.0.0.1 when the
            // port is forwarded with `adb reverse`).
            ? { protocol: 'ws', host: process.env.TAURI_DEV_HOST, port: 3000 }
            // Browser/desktop: no fixed host/port, reuse the served origin.
            : { protocol: 'ws' },
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': { target: 'http://127.0.0.1:8080', changeOrigin: true },
      },
      // SPA fallback: serve index.html for all non-asset routes
      fs: {
        strict: false,
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          // Skip API routes, assets, and Vite internal requests
          if (
            req.url?.startsWith('/api') ||
            req.url?.startsWith('/@') ||
            req.url?.startsWith('/src') ||
            req.url?.includes('.') ||
            req.url?.startsWith('/node_modules') ||
            req.url?.startsWith('/icons') ||
            req.url?.startsWith('/fonts') ||
            req.url?.startsWith('/manifest') ||
            req.url?.startsWith('/robots') ||
            req.url?.startsWith('/favicon')
          ) {
            return next();
          }
          // For all other routes (SPA routes), serve index.html
          req.url = '/';
          next();
        });
      },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}', 'packages/**/*.test.{ts,tsx}'],
      setupFiles: ['./src/test/setup.ts'],
      globals: true,
      pool: 'threads',
      maxConcurrency: Math.max(1, require('os').cpus().length - 1),
      isolate: true,
      sequence: {
        shuffle: true,
      },
    },
  };
});