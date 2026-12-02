# Nova Dark Messenger — Next Improvement Plan (Q1 2027+)

## Executive Summary

All current roadmap items (§1–§9) are complete. This plan defines the next phase: **platform maturity, ecosystem growth, and enterprise readiness**.

---

## 1. Platform Maturity (Q1 2027)

### 1.1 iOS Release (P0)
| Task | Effort | Dependencies |
|------|--------|--------------|
| macOS build runner in CI | 1 wk | GitHub macOS runners / self-hosted Mac |
| Xcode project config & signing | 2 wks | Apple Developer Program |
| TestFlight beta program | 1 wk | App Store Connect |
| App Store submission & review | 2 wks | Guidelines compliance (no PII, E2EE) |
| Push (APNs) production certs | 1 day | Apple Developer Console |

**Blocker**: Requires macOS hardware. Consider GitHub macOS runners ($0.08/min) or MacStadium.

### 1.2 Desktop Installers & Distribution (P1)
| Platform | Format | Tooling |
|----------|--------|---------|
| Windows | MSI + MSIX | `tauri-bundler`, WiX |
| macOS | DMG + pkg | `create-dmg`, `productsign` |
| Linux | AppImage + Flatpak + Snap | `appimage-builder`, `flatpak-builder` |

Add to CI: matrix build → artifacts → GitHub Releases (auto on tag).

### 1.3 Auto-Update Production (P1)
- Configure `tauri-plugin-updater` endpoints (GitHub Releases)
- Sign updates with `minisign` / `cosign`
- Staged rollout (canary → 10% → 100%)
- Delta updates (binary diff)

---

## 2. Advanced P2P & Scalability (Q1–Q2 2027)

### 2.1 DHT / Relay for Large Groups (P1)
| Component | Status | Next Steps |
|-----------|--------|------------|
| WebRTC mesh | ✅ 1:1, ≤10 | Keep for small groups |
| DHT (Kademlia) | 🟡 Partial (`dht.ts`) | Finish routing table, iterative lookup, bucket refresh |
| TURN/STUN relay | ✅ `httpRelay.ts` | Add ICE candidate pooling, geo-distributed TURN |
| Hybrid topology | 🔲 | Mesh for ≤10, DHT+relay for >10, auto-switch |

**Target**: 50+ peer group calls, 200+ member group chats.

### 2.2 Connection Quality & Resilience (P2)
- Bandwidth estimation (REMB/GCC)
- Simulcast / SVC for video
- Jitter buffer tuning
- Automatic fallback: P2P → TURN → relay
- Connection health telemetry (local only)

### 2.3 Offline-First Sync (P2)
- CRDT-based message sync (already have `crdt.ts`)
- Conflict resolution UI
- Selective sync (media on-demand)
- Background fetch (WorkManager / BGTask)

---

## 3. Bot Ecosystem Growth (Q1–Q2 2027)

### 3.1 Bot Platform Polish (P1)
| Feature | Status | Notes |
|---------|--------|-------|
| Local bot runtime (L1) | ✅ | `BotRuntime`, `BotContext` |
| Gateway bot (L2/L3) | ✅ | `packages/bot-gateway` |
| Telegram API compat | ✅ | grammY/telegraf work |
| Bot Store (local catalog) | ✅ | `BotStoreModal`, `catalog.ts` |
| **Bot discovery UI** | 🔲 | Decentralized: DHT-based manifest gossip |
| Bot analytics (per-bot) | ✅ | Dashboard in AdvancedTab |
| Webhook secret rotation | ✅ | UI + API |
| **Bot monetization** | 🔲 | Stars payments, revenue share |

### 3.2 Mini Apps Platform (P2)
- Origin allowlist management UI
- `postMessage` bridge SDK (npm package)
- Mini App manifest schema + validator
- In-app Mini App store (decentralized)
- Payment bridge (Stars → bot)

### 3.3 Developer Experience (P2)
- Bot CLI (`nova-bot create|build|deploy`)
- TypeScript SDK with full types
- Local test harness (mock P2P, fake users)
- Documentation site (TypeDoc + guides)

---

## 4. Collaboration & Productivity (Q2 2027)

### 4.1 Documents & Whiteboard (P1)
| Feature | Status |
|---------|--------|
| CRDT text (Yjs/automerge) | ✅ `crdt.ts` op-based |
| Document list / editor | ✅ `DocumentEditor`, `DocumentsScreen` |
| **Real-time cursors / presence** | 🔲 |
| **Whiteboard (Excalidraw-style)** | 🔲 |
| **Spreadsheets (CRDT grid)** | 🔲 |
| Export (PDF, MD, HTML) | 🔲 |
| Comments / threads on docs | 🔲 |

### 4.2 Task & Project Management (P2)
- Kanban board per group/channel
- Issue tracker (linked to messages)
- Due dates, assignees, labels
- GitHub/GitLab sync (optional)

---

## 5. Privacy & Security Hardening (Ongoing)

### 5.1 Third-Party Audits (P0)
| Audit | Timeline | Budget |
|-------|----------|--------|
| Crypto implementation (X3DH, Double Ratchet, Sender Keys) | Q1 2027 | $30–50k |
| P2P transport (WebRTC, relay, DHT) | Q2 2027 | $20–30k |
| Bot runtime sandbox | Q2 2027 | $15–25k |
| Full app pentest | Q3 2027 | $40–60k |

Publish summary reports (no findings details).

### 5.2 Advanced Privacy Features (P1)
- **Plausible deniability**: Fake password → decoy vault
- **Panic wipe**: Shake/shortcut → instant data destruction
- **Disappearing messages v2**: Per-chat default + per-message override
- **Screenshot detection** (where OS allows): Flag in UI
- **Contact verification**: QR code / Safety Number comparison UI

### 5.3 Post-Quantum Readiness (P2)
- Hybrid KEM (X25519 + ML-KEM-768) — already in `postQuantum.ts`
- Signal PQXDH migration path
- NIST standard tracking

---

## 6. Internationalization & Accessibility (Q1 2027)

### 6.1 Real Screen Reader Testing (P0)
| Screen Reader | Platform | Status |
|---------------|----------|--------|
| NVDA | Windows | 🔲 Manual test |
| JAWS | Windows | 🔲 Manual test |
| VoiceOver | macOS / iOS | 🔲 Requires macOS |
| TalkBack | Android | 🔲 Device test |
| Orca | Linux | 🔲 Manual test |

Add to CI: accessibility lint (`eslint-plugin-jsx-a11y`), but manual testing essential.

### 6.2 RTL & Complex Scripts (P1)
- Arabic, Hebrew, Persian UI mirroring
- Complex text shaping (HarfBuzz via WASM or native)
- Vertical text (Mongolian, Japanese) — later

### 6.3 New Locales (P2)
Priority: Spanish, French, German, Portuguese, Chinese (Simp/Trad), Japanese, Korean, Turkish, Vietnamese, Indonesian, Hindi, Bengali.

Target: 30+ locales by end of 2027.

---

## 7. Performance & Bundle Optimization (Q1 2027)

### 7.1 Bundle Size Targets
| Metric | Current | Target |
|--------|---------|--------|
| JS bundle (gz) | ~450 KB | <300 KB |
| CSS (gz) | ~80 KB | <50 KB |
| Initial load (TTI) | ~2.5s | <1.5s |
| Memory (idle) | ~120 MB | <80 MB |

### 7.2 Optimization Strategies
- Route-based code splitting (React.lazy + Suspense)
- Dynamic imports for heavy features (PhotoEditor, VideoCall, CRDT)
- Tree-shake unused icons (`@tabler/icons-react` → individual imports)
- WASM for crypto (already using noble/wasm)
- Service Worker precaching (Vite PWA plugin)

### 7.3 Startup Time
- Lazy-load non-critical stores
- Defer IndexedDB init until needed
- Preconnect to relay/TURN
- Splash screen → interactive in <500ms

---

## 8. Enterprise & Compliance (Q2–Q3 2027)

### 8.1 Admin Controls (P1)
- Organization workspace (multi-device, multi-user)
- Centralized policy: disallowed features, retention, export
- Audit log export (JSON/CSV)
- SCIM provisioning (optional)

### 8.2 Compliance Exports (P2)
- GDPR Art. 15/20: Full data export (encrypted)
- Legal hold: Prevent deletion for specific chats
- Message retention policies (auto-delete after N days)
- eDiscovery search (local-only, encrypted index)

### 8.3 SSO / SAML / OIDC (P3)
- Enterprise identity provider integration
- Just-in-time provisioning
- Device trust (MDM integration)

---

## 9. Community & Growth (Ongoing)

### 9.1 Open Source Health
- Contributor guide updates (good first issues)
- Monthly triage + release cadence
- Security policy (SECURITY.md) + responsible disclosure
- Sponsorship / funding transparency

### 9.2 Documentation Site
- Deploy TypeDoc to `docs.nova.messenger` (GitHub Pages / Netlify)
- Guides: Getting Started, Bot Development, Mini Apps, Crypto Deep Dive
- Interactive API playground (Swagger for bot HTTP API)

### 9.3 Localization Platform
- Crowdin / Weblate integration
- Automated PR on translation updates
- Context screenshots for translators

---

## 10. Timeline Summary (2027)

| Quarter | Focus | Key Deliverables |
|---------|-------|------------------|
| **Q1** | Platform maturity | iOS TestFlight, desktop installers, auto-update, real a11y testing |
| **Q2** | P2P scale + Bot ecosystem | DHT/relay for >10 peers, bot discovery, Mini Apps store |
| **Q3** | Collaboration + Security audit | Whiteboard, cursors, crypto audit report |
| **Q4** | Enterprise + i18n | Admin controls, compliance exports, 30 locales |

---

## 11. Resource Estimates

| Area | Dev Weeks | External Cost |
|------|-----------|---------------|
| iOS release | 6 | $99/yr Apple Dev + CI minutes |
| Desktop installers | 3 | — |
| DHT/relay scale | 8 | TURN hosting (~$50/mo) |
| Bot discovery | 4 | — |
| Whiteboard | 6 | — |
| Security audits | — | $100–150k total |
| i18n (30 locales) | 4 | Crowdin (~$50/mo) |
| Performance | 4 | — |
| Enterprise features | 8 | — |
| **Total** | **~43 weeks** | **~$100–200k** |

---

## 12. Success Metrics (2027)

| Metric | Target |
|--------|--------|
| Monthly active users | 10k+ |
| iOS / Android parity | 100% feature parity |
| Group call participants | 50+ stable |
| Bot ecosystem | 50+ community bots |
| Security audit | 0 critical, <5 high |
| Accessibility score | WCAG 2.1 AA |
| Bundle size (gz) | <300 KB |
| Crash-free sessions | >99.9% |
| Localization coverage | 30 languages |

---

## 13. Non-Goals (Explicit)

- ❌ Centralized user directory / social graph
- ❌ Cloud message backup (violates E2EE)
- ❌ Algorithmic feed / engagement optimization
- ❌ Cryptocurrency / token / NFT integration
- ❌ Ads / tracking / analytics beyond local bot metrics
- ❌ Server-side content moderation (client-only tools)

---

*Generated 2026-12-02. This plan extends `IMPROVEMENT_PLAN.md` and `docs/product-improvement-plan.md` which are both 100% complete.*