# Mess&Anger — Monetization Roadmap: Phase B & C (Client Features)

> **Status:** Phase B (MVP Platform) ✅ Complete · Phase C (Client Features) ✅ Complete · Phase D (Optimization) 📋 Planned
> **Date:** 30 November 2026

---

## Executive Summary

We've shipped the complete **client-side monetization stack** for Nova Dark Messenger — from the programmatic auction engine powering ad selection to the user-facing withdrawal flow for Nova Stars. All components are live in the web build (`admin.html`, `advertiser.html`, main app) and pass 23/23 ad-server smoke tests.

**Key principle maintained:** *No ads in private chats, groups, calls, or push notifications. Ever.*

---

## What's New (Phase B + C)

### 1. ML Ranking & Programmatic Auction Optimization (`server/ad-server/ranking.js`)

Replaced the naive CPM-only auction with a **quality-adjusted second-price auction** driven by a lightweight predictive CTR model.

| Feature | Before | After |
|---------|--------|-------|
| Bid ranking | CPM only | `pCTR × effectiveBid` (ad rank) |
| Quality signal | CPM × 1.5 max | pCTR + historical win-rate + creative signals + context |
| Budget pacing | None | Daily cap + spend-rate shading/boosting |
| Frequency cap | None | 3 impressions/hour/creative/channel/user |
| Reserve price | None | $0.50 CPM floor |

**Technical details:**
- Logistic regression pCTR model (14 features: CPM, creative signals, device, hour, channel size, historical CTR/win-rate)
- Quality score 0.5–3.0 combines pCTR, historical performance, creative quality (image, CTA, ERID), context relevance
- Budget pacing shades bids when overspending, gently boosts when underspending
- All tracking is anonymous — no user IDs, fingerprints, or device identifiers stored

**Endpoints enhanced:**
- `GET /v1/ads` — returns `_auction` metadata with `quality_score`, `pctr`, `bidders`, `all_bids`
- `POST /v1/ads/impression` — now records performance for ML feedback loop
- `POST /v1/ads/click` — new endpoint for CTR tracking
- `GET /v1/auction/insights` — admin debugging (performance, pacing, frequency keys)

---

### 2. Anti-Censorship Transport Selector (Settings → Privacy)

Users can now choose how their traffic is routed, directly in the app:

| Mode | Description | Use Case |
|------|-------------|----------|
| **Direct** | Standard connection | Fastest, no censorship resistance |
| **Tor** | Onion routing via local SOCKS (port 9050) | Bypass ISP blocking |
| **Relay** | Configured multi-hop relay endpoints | Split trust across operators |
| **Snowflake** | Ephemeral WebRTC proxies | Pluggable transport for heavy censorship |
| **Custom** | Shadowsocks / VLESS / VMess / custom JSON | Bring your own proxy |

**Implementation:**
- New `transportMode` field in `PrivacyPrefs` (persisted in localStorage)
- Auto-enables Tor when Tor mode selected
- JSON textarea for custom/Snowflake config with schema hints
- Status indicator dot (green=connected, amber=connecting, gray=direct)
- 20+ new translation keys (EN/RU)

---

### 3. Referral Deep Links + Withdrawal Flow (Nova Stars)

**Deep Link Format:**
```
https://app.nova.messenger/?ref=NOVA-A1B2C3D4
```

**Flow:**
1. User clicks referral link → `parseDeepLink()` extracts `ref` param
2. Referrer code stored in `localStorage` (`nova_referrer_code`)
3. When new user opens Rewards screen → `applyStoredReferralCode()` awards **1000 Stars** (10% of $10 signup value) to referrer
4. Referrer sees commission instantly in history

**Withdrawal Modal (Rewards → Overview → Withdraw):**
- Minimum: **5,000 Stars = $50**
- Crypto networks: TON, BTC, ETH, USDT (TRC-20/ERC-20)
- Bank transfer: placeholder (requires KYC, coming soon)
- Memo/tag field for TON, XRP, etc.
- Spends `spend_withdrawal` transaction type locally
- Success feedback with auto-close after 2s

---

### 4. Story Ads Integration (Stories Feed)

**Model:** WhatsApp Status / Instagram Stories style — fullscreen card between user stories.

**Rules enforced client-side:**
- Max **2 ads/day** per user
- **1 ad per 8 stories** (ratio configurable)
- **Never first** in session
- Auto-advance after **5 seconds** (configurable)
- View counted after 1 second dwell time

**Components:**
- `injectStoryAds(stories, campaigns, ...)` — returns `StoryFeedItem[]` discriminated union
- `StoryFeedWithAds` — wrapper that renders either `StoryViewer` or `StoryAdCard`
- `StoryAdCard` — fullscreen ad with CTA, ERID badge, "Why this ad?" sheet, swipe hint
- Fetches campaigns via `GET /v1/ads?format=story`

**Ad Server contract:**
- Campaigns tagged for story format
- ERID generation via existing `/v1/erid` endpoint
- Impression/view/click tracked locally + sent to server

---

### 5. Sponsored Sticker Picker Integration

**New "Sponsored" tab** in StickerPickerDrawer (crown icon with notification badge):

| Pack | Brand | Reward | Action |
|------|-------|--------|--------|
| Nova Official | Nova Messenger | 50 ⭐ | Subscribe to `nova-official` channel |
| CryptoX Traders | CryptoX Exchange | 100 ⭐ | Subscribe to `crypto-exchange-demo` |

**Mechanics:**
- Brand pays for pack creation (internal `costStars`)
- User subscribes to brand channel → pack unlocked **forever** (even if unsubscribed later)
- User earns `subscribeRewardStars` via `earn_content_reward`
- Badge: "Sponsored by [Brand]" on pack cover
- Demo packs auto-initialized via `initDemoSponsoredPacks()`

---

### 6. Automated Payouts Cron Job (`server/ad-server/index.js`)

**Schedule:** Daily at **03:00 UTC** (configurable via `PAYOUT_CRON_HOUR`)

**Logic:**
1. Calculate hold cutoff: `now - PAYOUT_HOLD_DAYS` (default 7 days)
2. For each channel with **verified** payout account:
   - Determine period since last payout (or 0)
   - Aggregate impressions × winning CPM
   - 50% rev share → payout amount
   - If ≥ `PAYOUT_MIN_CENTS` ($10 default) → create `pending` payout
3. Admin completes payout via `/v1/payouts/:id/complete` with TXID

**Env vars:**
```bash
PAYOUT_HOLD_DAYS=7
PAYOUT_MIN_CENTS=1000
PAYOUT_CRON_HOUR=3
```

---

## Admin & Advertiser Web Dashboards (Recap from Phase B)

| Dashboard | URL | Tabs |
|-----------|-----|------|
| **Admin** | `/admin.html` | Overview, Revenue, Payouts, ERID/ORD, Channels, Blogger Registry |
| **Advertiser** | `/advertiser.html` | Dashboard, Campaigns, Creatives, ERID/ORD, Billing |

**Features:**
- Real ОРД API integration (Yandex/VK) with mock fallback
- 3% ad tax per Gov Decree 1224
- Blogger Registry (РКН) for 10k+ channels
- Campaign/Creative CRUD with targeting JSON
- Multi-page Vite build (`admin.html`, `advertiser.html`, `index.html`)

---

## Open Gaps & Next Steps (Phase D)

| Area | Status | Notes |
|------|--------|-------|
| **iOS build** | 🔴 Blocked | Needs macOS + Xcode |
| **ОРД real credentials** | 🟡 Pending | Mock fallback active |
| **ML ranking optimization** | 🟡 Planned | TensorFlow.js / ONNX for pCTR |
| **Programmatic auction** | 🟡 Planned | RTB integration, header bidding |
| **Anti-censorship UI** | ✅ Done | Transport selector shipped |
| **Referral/withdrawal** | ✅ Done | Deep links + crypto withdrawal |
| **Story ads** | ✅ Done | Client integration complete |
| **Sponsored stickers** | ✅ Done | Picker tab live |
| **Auto payouts cron** | ✅ Done | Runs daily 03:00 UTC |

---

## Comparison: Nova vs Telegram vs WhatsApp (Monetization)

| Dimension | Telegram | WhatsApp | **Nova Dark** |
|-----------|----------|----------|---------------|
| **Ads in private chats** | No | No | **Never** (hard constraint) |
| **Ads in channels** | Yes (Telegram Ads) | No | **Yes** (opt-in, sponsor posts) |
| **Ad targeting** | Contextual + interests | N/A | **Contextual only** (no user profiles) |
| **Revenue share** | 50% (channel admins) | N/A | **50%** (after 3% tax) |
| **User currency** | Stars (Toncoin) | N/A | **Nova Stars** (100 = $1) |
| **Withdrawal** | Fragment/TON | N/A | **Crypto (TON/BTC/ETH/USDT)** |
| **Censorship resistance** | Proxy/MTProto | Limited | **Transport selector (Tor/Snowflake/Custom)** |
| **ERID/ORD compliance** | Manual | N/A | **Integrated (Yandex/VK + mock)** |

---

## FAQ

**Q: Will I see ads in my private chats?**
> No. Hard constraint: ads only in **public channel feeds**. Never in 1:1, groups, calls, or push.

**Q: How does the 3% ad tax work?**
> Government Decree 1224 (2025). Calculated on gross revenue: `tax = round(revenue × 0.03)`. Net = revenue - tax. 50% rev share applies to net.

**Q: Can I run my own TURN/Snowflake relay?**
> Yes. Settings → Privacy → Transport Selector → Custom/Relay/Snowflake. Paste JSON config.

**Q: What happens if I uninstall the app?**
> Nova Stars balance is stored locally. **Back up your 24-word seed phrase** to recover. We cannot restore lost balances.

**Q: Is there a referral limit?**
> No cap on referrals. Each referred user generates 1000 Stars (10% of $10) for you on their first earning event.

---

## Changelog (30 Nov 2026)

- **v0.9.0-monetization-bc** — Phase B + C complete
  - `server/ad-server/ranking.js` — ML auction engine
  - `src/components/settings/tabs/PrivacyTab.tsx` — Transport selector
  - `src/components/RewardsScreen.tsx` — Withdrawal modal + referral apply
  - `src/components/StoryFeedWithAds.tsx` + `src/lib/ads/storyAds.ts` — Story ads
  - `src/components/chat/StickerPickerDrawer.tsx` — Sponsored tab
  - `server/ad-server/index.js` — Cron payouts + new endpoints
  - `src/lib/rewards/stars.ts` — `applyStoredReferralCode()`, `spendStars()`
  - `src/lib/network/deepLinks.ts` — `referral` deep link type
  - 200+ translation keys (EN/RU)
  - Build: `admin.html`, `advertiser.html` in `dist/`
  - Tests: 23/23 passing

---

## Resources

- [Privacy Policy](https://mess.cvr.name/privacy.html)
- [Terms of Service](https://mess.cvr.name/terms.html)
- [Ad Constitution](docs/ads-constitution.md)
- [TAURI Android Guide](docs/TAURI-ANDROID-GUIDE.md)

---

*© 2026 Mess&Anger. Roadmap status as of 30 November 2026.*