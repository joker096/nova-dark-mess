# Security Audit RFP — Nova Dark Messenger

**Project**: Nova Dark Messenger  
**Version**: 1.0.73 (audit target: 1.1.0)  
**Date**: 2026-12-02  
**Budget**: $100,000 – $150,000 total  
**Timeline**: Q1 2027 (start) → Q2 2027 (reports)

---

## 1. Project Overview

Nova Dark Messenger is a privacy-first, end-to-end encrypted messenger with:
- **P2P architecture** (WebRTC mesh, DHT relay, TURN fallback)
- **Local-first bots** (L1 runtime) + gateway bots (L2/L3)
- **Desktop (Tauri) + Android** targets; iOS planned
- **No central message server** — all E2EE, no cloud backup
- **Rust (core/crypto) + TypeScript/React (UI)**

**Repository**: https://github.com/joker096/nova-dark-mess  
**Branch**: `andromity/ux-audit-fixes` (audit target)

---

## 2. Audit Scope

### 2.1 Cryptographic Implementation (P0 — $30–50k)

| Component | Files | Description |
|-----------|-------|-------------|
| **X3DH / Double Ratchet** | `src/lib/crypto/*.ts` | Session establishment, message encryption, ratcheting |
| **Sender Keys (group)** | `src/lib/crypto/senderKeys.ts` | Group message encryption |
| **Post-Quantum Hybrid KEM** | `src/lib/crypto/postQuantum.ts` | X25519 + ML-KEM-768 |
| **Key Storage** | `src-tauri/src/keychain.rs` | Android Keystore / iOS Keychain / Linux secret-service |
| **Identity Keys** | `src/lib/crypto/identity.ts` | Long-term identity, pre-key rotation |

**Deliverables**: 
- Correctness of protocol implementation vs. Signal spec
- Side-channel resistance (timing, memory)
- Key lifecycle (generation, rotation, deletion)
- Post-quantum hybrid construction review

### 2.2 P2P Transport & DHT (P0 — $20–30k)

| Component | Files | Description |
|-----------|-------|-------------|
| **WebRTC Mesh** | `src/lib/p2p/webrtc.ts` | Direct P2P, ICE, DTLS-SRTP |
| **DHT (Kademlia)** | `src/lib/p2p/dht.ts` | Routing table, FIND_NODE, STORE, relay |
| **TURN/STUN Relay** | `src/lib/p2p/httpRelay.ts` | HTTP relay, TURN fallback |
| **Scaling Manager** | `src/lib/p2p/groupCall.ts` | Mesh → Relay → SFU switching |
| **Mobile P2P** | `src-tauri/src/p2p/*.rs` | Android JNI, foreground service |

**Deliverables**:
- Memory safety (Rust) / type safety (TS) in signaling
- Amplification attack resistance (DHT)
- Relay traffic confidentiality (E2EE preserved)
- DoS resistance (connection limits, rate limiting)

### 2.3 Bot Runtime Sandbox (P0 — $15–25k)

| Component | Files | Description |
|-----------|-------|-------------|
| **L1 Local Runtime** | `src/lib/bots/runtime.ts` | Module loader, permission enforcement |
| **Permission System** | `src/lib/bots/types.ts` | BotPermission, requestedPermissions |
| **Gateway Bots (L2/L3)** | `packages/bot-gateway/` | HTTP API, webhook signature verification |
| **Bot Discovery** | `src/lib/bots/discovery.ts` | DHT manifest gossip, signature verification |

**Deliverables**:
- Sandbox escape prevention (no `eval`, no FS access beyond API)
- Permission enforcement correctness
- Webhook replay protection
- Manifest signature verification

### 2.4 Full Application Pentest (P1 — $40–60k)

| Area | Focus |
|------|-------|
| **Desktop (Tauri)** | IPC command validation, CSP, updater signature verification |
| **Android** | Manifest permissions, intent handling, keystore usage |
| **React UI** | XSS via message rendering, CSP bypass, prototype pollution |
| **IndexedDB/Storage** | Data isolation, encryption at rest |
| **Deep Links** | `nova://` scheme handling, input validation |
| **Push Notifications** | Payload encryption, token handling |

---

## 3. Out of Scope

- Third-party dependencies (noble, libsignal, etc.) — assume upstream audited
- iOS build (not yet available)
- Server-side components (none exist — P2P only)
- Operational security (key management processes, CI/CD)

---

## 4. Deliverables & Format

| Deliverable | Format | Deadline |
|-------------|--------|----------|
| **Kickoff meeting** | Video call | Week 1 |
| **Interim findings (crypto)** | Encrypted PDF | Week 4 |
| **Interim findings (P2P)** | Encrypted PDF | Week 6 |
| **Interim findings (Bot)** | Encrypted PDF | Week 8 |
| **Final pentest report** | Encrypted PDF | Week 12 |
| **Remediation verification** | Video call + diff review | Week 14 |
| **Public summary (no findings)** | Markdown | Week 14 |

All reports encrypted with project PGP key (provided at kickoff).

---

## 5. Evaluation Criteria

| Criterion | Weight |
|-----------|--------|
| **Relevant experience** (Signal, Matrix, Tox, Briar, Session, P2P messengers) | 30% |
| **Methodology clarity** (white-box, gray-box, tooling) | 20% |
| **Team size & availability** (Q1 2027 start) | 15% |
| **Cost & payment schedule** | 15% |
| **Communication & reporting quality** | 10% |
| **Open-source friendliness** (public summary allowed) | 10% |

---

## 6. Submission Requirements

Please include in your proposal:

1. **Company/team background** — prior messenger/crypto audits
2. **Team composition** — names, roles, relevant CVs
3. **Methodology** — tools, custom scripts, manual review ratio
4. **Timeline** — detailed weekly plan for 12–14 weeks
5. **Cost breakdown** — per component (crypto, P2P, bot, pentest)
6. **Payment terms** — milestones, retainer, holdback
7. **NDA & liability** — your standard terms
7. **References** — 2–3 clients for similar work

---

## 7. Contact & Submission

**Submit to**: security@nova.messenger (PGP: `0x...`)  
**Deadline**: 2026-12-20  
**Decision**: 2026-12-31  
**Kickoff**: 2027-01-15

Questions welcome before submission.

---

## 8. Appendix: Key Files for Pre-Review

```
src/lib/crypto/
  aes.ts, identity.ts, postQuantum.ts, senderKeys.ts, ratchet.ts
src/lib/p2p/
  dht.ts, webrtc.ts, httpRelay.ts, groupCall.ts, signaling.ts
src/lib/bots/
  runtime.ts, types.ts, discovery.ts
src-tauri/src/
  lib.rs, keychain.rs, p2p/*.rs
```

---

*Generated 2026-12-02 as part of NEXT_IMPROVEMENT_PLAN.md execution.*