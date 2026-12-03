# Further Improvements Plan - nova-dark-messenger

## Executive Summary
Post-UI/UX overhaul, this plan addresses code optimization, security hardening, crypto payment robustness, and test coverage gaps identified during the audit.

---

## 1. Code Optimization

### 1.1 Bundle Size Reduction
| Target | Current | Target | Action |
|--------|---------|--------|--------|
| react-vendor | 203 KB (63 KB gzip) | <150 KB | Code-split React, lazy-load heavy deps |
| screen-chat | 243 KB (57 KB gzip) | <200 KB | Split ChatScreen into smaller chunks |
| screen-channel | 265 KB (58 KB gzip) | <200 KB | Split ChannelScreen |
| CSS | 244 KB (34 KB gzip) | <200 KB | Purge unused Tailwind, extract critical CSS |

### 1.2 Runtime Performance
- [ ] Add `React.memo` to all pure presentational components (NovaAvatar, NovaButton, NovaIconButton, etc.)
- [ ] Virtualize ALL lists (already done with VirtualizedList)
- [ ] Add `useMemo`/`useCallback` for expensive computations in ChatScreen, ChannelScreen
- [ ] Lazy-load heavy icons (Tabler icons) via dynamic import
- [ ] Debounce search/filter inputs (300ms)
- [ ] Memoize expensive selectors in Zustand stores

### 1.3 Code Quality
- [ ] Remove 206 TypeScript errors (legacy codebase issues)
- [ ] Replace all `any` types with proper generics
- [ ] Add strict null checks where missing
- [ ] Consolidate duplicate logic (Avatar/NovaAvatar already done)
- [ ] Remove unused imports/dead code

---

## 2. Security Hardening

### 2.1 Cryptographic Security
| Area | Status | Action |
|------|--------|--------|
| Identity keys (Ed25519/X25519) | ✅ Noble curves | Add key rotation schedule |
| Double Ratchet (AES-GCM + HKDF) | ✅ Classical | Add ratchet step limit enforcement |
| Post-Quantum (ML-KEM-768) | ✅ Hybrid PQ | Add PQ key rotation |
| Safety Numbers | ✅ HKDF-SHA256 | Add QR code integrity check |
| Constant-time compare | ✅ Implemented | Audit all secret comparisons |

### 2.2 License/Payment Security
- [ ] **Rate limiting** on `/api/premium/*` endpoints (prevent abuse)
- [ ] **Replay protection** for license activation (nonce-based)
- [ ] **License revocation** support (server-side)
- [ ] **Device binding** enforcement (already present)
- [ ] **Gift code brute-force protection** (rate limit + exponential backoff)
- [ ] **License tamper detection** (signature verification on every `isPremium()` call)
- [ ] **Secure storage** for private keys (Web Crypto API + IndexedDB encrypted)

### 2.3 Network Security
- [ ] **Certificate pinning** for API endpoints (Tauri + Web)
- [ ] **CSP headers** (already have CSP, audit for completeness)
- [ ] **HSTS** enforcement (production)
- [ ] **Referrer policy** strict
- [ ] **Permissions policy** for camera/mic/location

### 2.4 Client-Side Security
- [ ] **XSS prevention** - audit all `dangerouslySetInnerHTML` uses
- [ ] **Content sanitization** for user-generated content (markdown, links)
- [ ] **Clipboard API** restrictions for sensitive data
- [ ] **DevTools detection** for sensitive screens (optional)
- [ ] **Root/jailbreak detection** (Tauri/Android)

---

## 3. Crypto Payment Robustness

### 3.1 Premium/Subscription Flow
- [ ] **Idempotent checkout** - prevent duplicate orders
- [ ] **Webhook verification** for payment confirmations (HMAC)
- [ ] **Graceful degradation** when payment provider unavailable
- [ ] **Partial refunds** support
- [ ] **Subscription management** (cancel, pause, resume)
- [ ] **Family/shared plans** support
- [ ] **Promo codes** with expiration/usage limits
- [ ] **Analytics** for conversion funnel (privacy-preserving)

### 3.2 Gift Code System
- [ ] **Gift code expiration** (configurable TTL)
- [ ] **Bulk gift purchases** (discount tiers)
- [ ] **Gift code transfer** between devices
- [ ] **Gift analytics** (sent/redeemed/expired)
- [ ] **Anti-fraud** - limit gift codes per device/day

### 3.3 Crypto-Specific
- [ ] **Multi-currency support** (USDC, USDT, BTC, ETH)
- [ ] **On-chain verification** for crypto payments
- [ ] **Lightning Network** support (BTC)
- [ ] **Gasless transactions** (account abstraction)
- [ ] **Audit trail** for all transactions (immutable log)

---

## 4. Missing Tests - Priority Order

### 4.1 High Priority - Core Crypto
| File | Missing Tests | Priority |
|------|---------------|----------|
| `identity.ts` | Mnemonic validation, key derivation, signing/verification, pre-key creation, SPK verification | P0 |
| `ratchet.ts` (classical) | X3DH handshake, ratchet steps, chain key derivation, skipped message keys | P0 |
| `ratchet.ts` (PQ) | Already tested in ratchet.pq.test.ts | - |
| `postQuantum.ts` | ML-KEM keygen, encapsulation, decapsulation, encoding | P0 |
| `aes.ts` | Encryption/decryption, GCM auth tag verification | P0 |
| `postQuantum.ts` | ML-KEM-768 keygen, encap, decap | P0 |

### 4.2 High Premium/License
| File | Missing Tests | Priority |
|------|---------------|----------|
| `premium.ts` | License tampering, replay attacks, clock skew, grace period edge cases | P0 |
| `premium.ts` | Concurrent checkout prevention, order resumption edge cases | P1 |
| `gifts.ts` | Gift code validation, expiry, bulk purchase | P1 |

### 4.3 Medium - Security/Network
| File | Missing Tests | Priority |
|------|---------------|----------|
| `SecurityContext.tsx` | P2P connection, key agreement, session resumption | P1 |
| `ratchet.ts` (classical) | Out-of-order delivery, replay protection | P1 |
| `senderKeys.ts` | Group key rotation, member add/remove | P2 |
| `postQuantum.ts` | ML-KEM edge cases (invalid ciphertext, key reuse) | P2 |

### 4.4 Medium - UI/Components
| Component | Missing Tests | Priority |
|-----------|---------------|----------|
| `NovaModal` | Focus trap, ESC close, portal cleanup | P2 |
| `NovaToast` | Stacking, auto-dismiss, undo action | P2 |
| `NovaSearchField` | Debounce, clear button, keyboard nav | P2 |
| `VoiceMemoInput` | Recording states, cancel/lock/send flows | P2 |
| `VideoPlayer` | Playback controls, fullscreen, PiP | P2 |
| `BottomNav` | Swipe gestures, FAB, badge updates | P2 |

### 4.4 Low - Integration/E2E
| Flow | Missing Tests | Priority |
|------|---------------|----------|
| Full premium purchase | User journey: trial → pay → activate → use feature | P2 |
| Gift code flow | Sender purchase → recipient redeem → activate | P2 |
| P2P connection | Two devices connect, exchange keys, send msg | P2 |
| Group chat | Sender keys, member add/remove, history sync | P3 |

---

## 5. Implementation Order (Next 4 Weeks)

| Week | Focus | Deliverables |
|------|-------|--------------|
| 1 | **Crypto Test Coverage** | identity.ts, ratchet.ts (classical), postQuantum.ts, aes.ts tests |
| 2 | **Premium/License Security** | License tampering tests, replay protection, rate limiting |
| 3 | **Component Test Coverage** | NovaModal, NovaToast, VoiceMemoInput, VideoPlayer |
| 4 | **E2E Integration** | Full premium flow, gift code flow, P2P connection |

---

## 6. Success Metrics

| Metric | Current | Target |
|--------|---------|--------|
| Crypto test coverage | ~30% | >90% |
| Premium test coverage | ~60% | >90% |
| Component test coverage | ~50% | >80% |
| E2E critical flows | 3/10 | 10/10 |
| TypeScript strict mode | 206 errors | 0 errors |
| Bundle size | 200 KB gzip | <150 KB gzip |
| Security audit score | Unknown | A+ |

---

## 7. Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Payment provider API changes | High | Abstract behind interface, versioned API |
| ML-KEM library updates | Medium | Pin versions, test vectors |
| License key leakage | High | Short expiry, device binding, rotation |
| XSS via user content | High | Sanitize all inputs, CSP strict |
| Regulatory (crypto payments) | Medium | Legal review, KYC/AML hooks ready |

---

## 8. Quick Wins (This Week)

1. **Add identity.ts tests** - 50% of crypto surface
2. **Add license tampering tests** - critical for payment security
3. **Fix 206 TypeScript errors** - enable strict mode
4. **Add NovaModal/NovaToast tests** - high-use components
4. **Add rate limiting** to premium API endpoints

---

## 9. Notes

- **Reference implementations**: Signal Protocol (Double Ratchet), MLS (Message Layer Security), NIST PQC standards
- **Test vectors**: Use NIST CAVP for AES/ML-KEM, RFC 8032 for Ed25519
- **CI/CD**: Add security scan (npm audit, Snyk), dependency check
- **Documentation**: Update ARCHITECTURE.md with crypto flow diagrams