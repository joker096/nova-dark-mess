# Nova Offline Neighbourhood Mesh — roadmap & product positioning

Status: **planned / not shipped**  
Last reviewed: 2026-12-27  
Purpose: one source of truth for engineering scope and future website, blog, press, store and social copy.

## One-sentence product vision

Nova is being designed to let nearby devices exchange end-to-end encrypted messages directly over local radio links, without requiring internet access or central messaging infrastructure; when enabled, participating devices can help forward opaque encrypted packets across a bounded multi-hop neighbourhood mesh.

## What this is — and what it is not

This is a planned native device-to-device transport, not the existing Mesh Map. The current Mesh Map visualizes nodes/links and can render an offline map canvas; it does not create Bluetooth/Wi-Fi radio links. The current BroadcastChannel is local to compatible tabs/WebViews on one device/origin. Existing WebRTC, signaling and HTTP relay paths are not proof of off-grid phone-to-phone delivery.

The intended future behavior:

- Nearby devices discover one another using supported local radio APIs.
- Two contacts establish an authenticated connection and exchange existing end-to-end encrypted protocol packets.
- If the destination is not directly reachable, devices whose owners explicitly enabled forwarding can carry the unchanged ciphertext to another hop.
- Messages can wait in an encrypted local outbox until a route becomes available.
- No central relay, internet access point, cloud service, DNS, mobile data, STUN/TURN or push provider is required in “Nearby only” mode.
- A router forwards packets; it does not become a chat participant and cannot decrypt message content.

The feature will not make communication possible when there is no radio path or participating device. Background execution is controlled by iOS/Android and cannot be promised as permanently active.

## Why it can be a meaningful Nova differentiator

Most mainstream messaging services are designed around internet connectivity and provider-operated infrastructure. Nova's roadmap adds a second operating mode: local, infrastructure-independent delivery between physically reachable devices, with optional multi-hop forwarding by nearby users.

The differentiator is the combination, not a claim that no other product has ever implemented a mesh:

1. **Same identity and conversation model.** The intended offline path reuses Nova's device identity and verified peer relationships rather than creating disposable offline-only accounts.
2. **Same end-to-end security model.** The payload stays protected by the existing end-to-end encryption layer; intermediate nodes carry ciphertext only.
3. **No mandatory central relay in nearby mode.** The radio path is designed to work with internet access and server endpoints unavailable.
4. **Community-assisted reach.** Opted-in phones can extend local reach through multi-hop store-carry-forward, subject to real radio links and OS availability.
5. **Local-first delivery.** Encrypted outbox and retry allow a message to wait until a peer or route becomes reachable.

Do not say “first”, “only”, “the biggest range”, “unblockable” or “untraceable” unless a separate, documented competitive and security review supports that exact claim.

## Technology direction

### Android

- BLE is the discovery/control candidate; it can announce a rotating service identifier and initiate the authenticated handshake with low radio duty cycle.
- Wi-Fi Direct and Wi-Fi Aware are candidate data transports. Wi-Fi Direct links supported devices without an access point; Wi-Fi Aware supports discovery and direct links on compatible hardware. Device support, permissions, concurrency and OEM behavior vary.
- Evaluate both on physical devices before choosing the default. The native Android adapter must use supported platform APIs and runtime permission flows.

### iOS

- Evaluate Apple's Network framework with peer-to-peer Wi-Fi enabled and Bonjour browsing/listening.
- Do not build new functionality on Multipeer Connectivity: Apple has deprecated it and recommends moving to Network framework.
- iOS background scheduling and radio access are system-controlled. Initial acceptance should focus on an active/foreground session and clearly disclose later background limitations.
- Test interoperability with Android hardware early. Separate platform-specific discovery does not automatically guarantee cross-platform discovery.

### Shared protocol

- Keep P2PManager, existing ratchet state, group Sender Keys, contact fingerprints and message lifecycle as the security/application boundary.
- Add a native transport abstraction below P2P message delivery. The offline transport carries versioned binary envelopes and does not define a second cryptographic protocol.
- Support a first-ever offline session by exchanging the recipient's signed PreKeyBundle over the authenticated local transport. Verify its signature and identity binding exactly as in the online path; consume one-time prekeys atomically and reject stale/replayed bundles. Do not silently create a demo peer or downgrade the cryptographic handshake when no bundle is available.
- Use rotating discovery identifiers, then verify the long-term fingerprint inside an authenticated handshake.
- Do not put the stable recipient fingerprint in every multi-hop routing header. M0 must design and review an epoch-scoped opaque destination token derived from authenticated peer/session material (including a bootstrap rule for first contact); routers should forward the token without learning a reusable contact identifier. Do not simply reuse the current fingerprint-valued RelayEnvelope.destination for public radio forwarding.
- Multi-hop forwarding is bounded by TTL, hop count, expiry, quotas, replay protection and duplicate suppression. Delivery is complete only after the recipient durably commits the message.
- Routers must be explicitly opted in and have controls for battery, queue limits, unknown peers and relay participation.

## M1 implementation contract — Android direct 1:1

M1 is the first milestone that may be described as actual offline messaging, but only after the device acceptance gates below pass. Keep the scope deliberately narrow: two Android phones, one verified contact, one foreground session, text payloads only, no relay and no multi-hop.

### Existing code integration gap — close before M1 transport wiring

The current generic transport facade is not yet a peer-addressable offline transport:

- `TransportManager.send(data)` writes to one currently selected backend and accepts no recipient or authenticated peer-session identifier. Its `onMessage(handler)` callback returns bytes but no authenticated peer context.
- `P2PManager.initialize()` currently calls `ensurePreKeys()` and then unconditionally awaits `signaling.connect()` before marking the manager initialized. M1 needs a split initialization contract: local identity/crypto/prekey-store readiness must be possible with no network, while online prekey publication/request processing remains an explicit signalling capability. A Nearby-only start must not implicitly open a signalling connection.
- `P2PManager.dispatchPayloadUnlocked()` currently sends in this order: per-peer WebRTC data channel, `relay.send(peer.fingerprint, payload)`, then global `transportManager.send(data)`. The latter two are not Nearby-only. Add an explicit delivery policy to the dispatch decision: strict Nearby-only messages must use the authenticated peer-bound link and must fail closed / stay in the durable outbox when that link is unavailable; they must never fall through to relay, global backend failover, or an online signalling path.
- The same policy must be applied when retrying and flushing pending payloads after reconnect/restart. A generic `resumePendingDeliveries()` must not silently turn a Nearby-only outbox item into an internet delivery; persist the route requirement with the queued envelope or its durable metadata and test the restart path.
- `P2PManager` does not subscribe to `TransportManager.onMessage()` for inbound packets.
- `TransportManager.onMessage(handler)` currently returns `void` and only appends the callback to an internal handler list; there is no corresponding unsubscribe/remove-listener API. A per-session subscription added without changing this contract would leave stale callbacks behind after Nearby stops or a peer is removed.
- Consequently, registering the BLE/Wi-Fi backend as another generic fallback would not by itself provide a safe two-way peer link. A successful generic send must not be interpreted as proof that the intended verified contact received the ciphertext.
- A BLE scan result or ephemeral discovery handle is not an authenticated peer identity. The native link must bind its remote endpoint to the identity established by the handshake before it can carry an existing-contact P2P packet.

Before M1 can be wired into `P2PManager`, define a peer-bound transport contract (or equivalent adapter) that:
1. associates each live data link with the verified peer fingerprint and the authenticated session that established that binding;
2. sends bytes to that specific peer, rather than to a global "current backend";
3. delivers incoming bytes together with the adapter's authenticated peer-session context, and rejects unbound or ambiguous sources;
4. routes authenticated Double Ratchet envelopes into the existing `P2PManager` receive path (`handleRawPayload` / `handleIncomingPayload`), preserving sender/recipient checks, receive locks, replay protection, durable commit and ACK ordering;
5. has explicit subscribe/unsubscribe and close semantics tied to peer removal, Nearby session stop, Activity lifecycle and transport loss; and
6. exposes an explicit Nearby-only policy that disables WebRTC/relay/internet fallback for messages labelled Nearby-only. Never silently deliver such a message over a server path.

The handshake itself remains a separate authenticated protocol step: no application message may be accepted merely because a radio socket or BLE discovery candidate exists. Keep the transport API and its tests separate from the existing cryptographic implementation; do not introduce plaintext message callbacks or duplicate ratchet state.

### Connection sequence

1. The user explicitly opens Nearby mode. The app checks Bluetooth and the required runtime permissions, explains the foreground-only session, and starts discovery only after consent.
2. BLE discovery exposes a rotating, short-lived service/session identifier. A scan result is an untrusted candidate, never an authenticated contact.
3. The phones negotiate a direct data link using the selected Android transport adapter. Evaluate Wi-Fi Direct and Wi-Fi Aware on the same device matrix before choosing a default; do not treat a capability flag as proof that a usable link can be formed. Record the selected transport and failure reason without recording stable radio identifiers.
4. Over that link, run the existing Nova identity verification and session establishment. For first contact, exchange the signed PreKeyBundle, validate its signature and identity binding, and consume one-time prekeys atomically. For an existing contact, verify the expected fingerprint and reject key changes or stale/replayed handshake material.
5. Only after the authenticated session is established may the adapter pass versioned encrypted message envelopes to the existing P2P/message lifecycle. The transport must not create a parallel plaintext message path or bypass ratchet state, durable storage, receipts or deduplication.
6. Show clear states for discovering, connecting, verifying, connected, sending, delivered, failed and stopped. Stop scanning and advertising when the user ends the session or the Activity backgrounds/destroys.

### M1 non-goals and invariants

- No multi-hop, store-and-forward, background scanning, files, group traffic or iOS implementation in M1.
- No server, DNS, STUN/TURN, relay fallback or internet dependency in Nearby-only mode. If a direct link cannot be made, report that honestly; do not silently switch to the internet path.
- No stable fingerprint, account ID, display name, phone number or raw Bluetooth address in public discovery data or diagnostic logs.
- Preserve the existing P2P cryptographic boundary. A radio connection alone is not trust; no message is accepted before the authenticated handshake succeeds.
- Frame/chunk transport payloads within negotiated platform limits, enforce strict maximum envelope size and timeouts, and fail closed on malformed, oversized, unauthenticated or replayed input.
- Treat disconnects and process death as interrupted transport, not message delivery. A delivered receipt is emitted only after the existing recipient-side durable commit succeeds.

### M1 acceptance gates

- **Offline proof:** two physical Android phones exchange a real encrypted text message with mobile data, internet Wi-Fi, VPN and relay endpoints unavailable. Capture device/build/API/transport details for the test record.
- **Identity proof:** a first-contact handshake and an already-verified-contact handshake both succeed; an unexpected fingerprint, invalid signature, stale/replayed bundle and malformed envelope are rejected.
- **Lifecycle proof:** permission denial/revocation, Bluetooth off, transport negotiation failure, app background/foreground, screen lock and radio interruption produce recoverable, explicit states and stop radio activity when required.
- **Delivery proof:** sender UI distinguishes sent-to-transport from recipient durable delivery; duplicate packets do not create duplicate messages; no ACK is sent before durable commit.
- **Compatibility proof:** repeat on more than one Android device family and record Wi-Fi Direct/Aware support and selected path. Emulator success is necessary for regression coverage but never substitutes for radio tests.
- **Privacy proof:** inspect BLE advertisements and application logs to confirm that no stable identity or message content is exposed before authentication.

M1 is not complete until all gates are recorded as passed. A successful BLE scan or a connected socket alone is not an offline messaging release.

## Range and reliability: what can be said honestly

There is no universal maximum visibility radius for stock phones. Range changes with radio technology, phone models, antenna layout, obstacles, walls, crowds, interference, power state, local radio rules and operating-system scheduling.

Multi-hop can enlarge the connected area only when real participating devices form a working chain. If A can reach B and B can reach C, A may be able to deliver to C through B; it does not mean A can reach C directly. No kilometre/city-wide range figure should be published for standard phone radios without repeatable field measurements.

Long-range LoRa/Meshtastic or other external radio hardware may be studied as a separate accessory ecosystem. It must not be described as a normal-phone capability.

## Public claims matrix

| Topic | Safe wording before release | Wording to avoid |
|---|---|---|
| Offline messaging | “Planned: nearby direct messaging without internet.” | “Works offline today.” |
| Multi-hop | “Planned opt-in forwarding by nearby participating devices.” | “Unlimited range” / “whole city mesh.” |
| Encryption | “Designed to carry Nova's end-to-end encrypted packets unchanged through routers.” | “Routers see nothing at all.” They can observe radio and routing metadata. |
| Censorship resilience | “Adds a local communication path that does not depend on internet relays when peers are within radio reach.” | “Government-proof”, “unblockable”, “impossible to censor.” |
| Privacy | “Intermediate nodes cannot decrypt message contents when end-to-end session and keys are valid.” | “Untraceable” or “no metadata.” |
| Availability | “Works when compatible nearby devices are present and radio/OS conditions allow.” | “Always-on, guaranteed delivery.” |
| Current Mesh Map | “A visualization of mesh nodes and links.” | “The app already creates an offline radio mesh.” |

## Future article draft — publication only after implementation and testing

**A messenger that can keep talking nearby, even when the internet cannot**

Nova is being built around a simple idea: conversations should not always depend on a distant server. The planned Offline Neighbourhood Mesh will let compatible phones discover one another over local radio links and exchange end-to-end encrypted messages without mobile data, internet access or a central relay.

When two people are not within direct radio range, nearby participants who have explicitly chosen to help can forward the encrypted packet to the next device. Those phones act like couriers: they transport the packet but cannot read its contents. A message can also wait securely on the sender's device until a suitable route appears.

This is not unlimited-distance communication. The reachable area depends on the phones, radios, obstacles and the number of participating devices. The goal is more modest and more useful: give people another way to stay connected locally when internet infrastructure is unavailable.

**Editorial rule:** keep this article in future tense until the release gates in the roadmap are met on physical devices. Then replace “planned” with only the exact tested device/platform capabilities.


## Русскоязычный черновик для сайта — публиковать только после выпуска

**Nova Mesh: общение рядом, даже когда интернет недоступен**

Мы проектируем Nova так, чтобы связь между людьми не всегда зависела от подключения к интернету. Будущая функция Offline Neighbourhood Mesh позволит совместимым телефонам обнаруживать друг друга по локальным беспроводным каналам и обмениваться сквозно зашифрованными сообщениями без мобильного интернета, точки доступа и центрального relay-сервера.

Когда собеседники не находятся в прямой зоне радиосвязи, участвующие в сети устройства смогут добровольно передавать зашифрованный пакет дальше — от одного телефона к другому. Такие устройства будут работать как курьеры: пересылать пакет, не получая возможности прочитать содержимое переписки. Если адресат временно недоступен, сообщение сможет дождаться следующей подходящей встречи устройств.

Это не бесконечная дальность и не обещание связи в любой точке. Реальное покрытие будет зависеть от моделей телефонов, радиоканала, препятствий и количества устройств, которые согласились участвовать в передаче. Наша цель — добавить ещё один способ оставаться на связи поблизости, когда обычная интернет-инфраструктура недоступна.

**Важно:** сейчас это планируемая функция, а не возможность уже выпущенной версии Nova. Публиковать этот текст можно только после выполнения аппаратных критериев приёмки из дорожной карты. После выпуска описание нужно уточнить по фактически проверенным устройствам, платформам и режимам работы.

## Короткие формулировки для будущих каналов

- **Сайт / feature card:** «Планируемая автономная связь поблизости: прямой обмен зашифрованными сообщениями и добровольная многоузловая пересылка без интернета».
- **Социальная публикация:** «А если интернет пропадёт? Мы проектируем Nova Mesh — способ обмениваться зашифрованными сообщениями между совместимыми телефонами поблизости, а при необходимости передавать пакеты через добровольно подключённые устройства».
- **Короткий слоган:** «Связь рядом. Даже без интернета». Использовать только после выпуска и с пояснением условий доступности.
- **Месседж о приватности:** «Промежуточные устройства пересылают зашифрованный пакет, а не читают вашу переписку». Публиковать после проверки маршрутизируемого формата, управления ключами и независимого аудита.

### Запрещённые до доказательства формулировки

Не использовать «работает уже сейчас», «не блокируется», «не отслеживается», «невозможно отключить», «неограниченная дальность», «работает везде» или фиксированные километры без повторяемых полевых испытаний и точного описания условий.


## Launch checklist for website, stores and social channels

- [ ] Engineering milestones M0–M6 in ROADMAP.md are completed to the relevant release scope.
- [ ] Physical-device test matrix published: Android↔Android, iOS↔iOS and Android↔iOS separately.
- [ ] “Nearby only” network capture proves no internet, DNS, signaling, push or HTTP relay dependency.
- [ ] Three-node forwarding demo demonstrates that the middle router cannot decrypt content.
- [ ] Field range results state device models, radio, environment, line-of-sight/obstacles, hop count and test method.
- [ ] Battery and background behavior are measured and described honestly by OS.
- [ ] Threat model covers presence, timing, routing metadata, malicious forwarders, replay and denial-of-service.
- [ ] Store listing, website, screenshots, privacy policy and help text distinguish current functionality from planned functionality.
- [ ] No comparative “first/only/best/unblockable/untraceable” claim without substantiation.

## Technical references consulted

- Android Developers — Wi-Fi Direct: https://developer.android.com/develop/connectivity/wifi/wifi-direct
- Android Developers — Wi-Fi Aware: https://developer.android.com/develop/connectivity/wifi/wifi-aware
- Apple Developer — Choosing the right networking API: https://developer.apple.com/documentation/technotes/tn3151-choosing-the-right-networking-api
- Apple Developer — Moving from Multipeer Connectivity to Network framework: https://developer.apple.com/documentation/technotes/tn3213-moving-from-multipeer-connectivity-to-network-framework

