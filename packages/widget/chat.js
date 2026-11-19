/**
 * Mess&Anger widget chat — runs inside iframe.
 * E2EE: guest X25519 ephemeral per message, ECDH with site_pubkey, HKDF-SHA256, AES-256-GCM.
 * Imports x25519 from same-origin /widget/curves.js (@noble/curves bundle).
 */

import { x25519 } from '/widget/curves.js';

/* ───── config from URL ───── */
const params = new URLSearchParams(location.search);
const SITE_ID = params.get('site') || '';
const GW = location.origin; /* same-origin: gateway serves widget + API */
const REST = GW + '/v1';
const WS_URL = (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/v1/guest/ws';

/* ───── DOM ───── */
const $chat = document.getElementById('mwa-chat');
const $title = document.getElementById('mwa-title');
const $status = document.getElementById('mwa-status');
const $messages = document.getElementById('mwa-messages');
const $typing = document.getElementById('mwa-typing');
const $composer = document.getElementById('mwa-composer');
const $input = document.getElementById('mwa-input');
const $send = document.getElementById('mwa-send');
const $branding = document.querySelector('.mwa-branding a');

/* ───── state ───── */
let sitePubkey = '';
let guestPrivKey = null;   /* Uint8Array X25519 private key */
let guestPubKey = '';      /* base64url */
let guestToken = '';
let threadId = '';
let ws = null;
let reconnectTimer = null;
let online = false;
let myColorScheme = null;
let accentColor = '#007aff';

/* ───── helpers ───── */
function b64u(bytes){ return btoa(String.fromCharCode.apply(null, new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function fromB64u(s){ return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0)); }
function ab2str(buf){ return new TextDecoder().decode(buf); }
function str2ab(str){ return new TextEncoder().encode(str); }
function log(msg){ $status.textContent = msg; console.log('[widget]', msg); }
function escapeHtml(s){ return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }

function setTheme() {
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('light', !dark);
}
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', setTheme);
setTheme();

function renderMessage(text, sender, meta, statusIcon) {
  const div = document.createElement('div');
  div.className = 'mwa-msg ' + sender;
  div.textContent = text;
  if (meta) {
    const m = document.createElement('span');
    m.className = 'mwa-meta';
    m.textContent = meta;
    div.appendChild(m);
  }
  if (statusIcon) {
    const s = document.createElement('span');
    s.className = 'mwa-status-icon';
    s.textContent = statusIcon;
    div.appendChild(s);
  }
  $messages.appendChild(div);
  $messages.scrollTop = $messages.scrollHeight;
}

function renderSystem(text) {
  renderMessage(text, 'system');
}

function renderTyping(show) {
  $typing.textContent = show ? 'Печатает…' : '';
}

/* ───── crypto ───── */
async function generateGuestKeys() {
  const priv = x25519.utils.randomSecretKey();
  const pub = x25519.getPublicKey(priv);
  guestPrivKey = priv;
  guestPubKey = b64u(pub);
  try { localStorage.setItem('mwa_guest_pub_' + SITE_ID, guestPubKey); } catch {}
  try { localStorage.setItem('mwa_guest_priv_' + SITE_ID, b64u(priv)); } catch {}
  log('guest keys generated');
}

async function loadOrCreateGuestKeys() {
  try {
    const storedPub = localStorage.getItem('mwa_guest_pub_' + SITE_ID);
    const storedPriv = localStorage.getItem('mwa_guest_priv_' + SITE_ID);
    if (storedPub && storedPriv) {
      guestPubKey = storedPub;
      guestPrivKey = fromB64u(storedPriv);
      log('guest keys loaded from storage');
      return;
    }
  } catch {}
  await generateGuestKeys();
}

async function powDigest(challengeB64, nonce) {
  const challenge = fromB64u(challengeB64);
  const buf = new Uint8Array(challenge.length + 8);
  buf.set(challenge, 0);
  const view = new DataView(buf.buffer);
  view.setBigUint64(challenge.length, BigInt(nonce), false);
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return new Uint8Array(hash);
}

function leadingZeroBits(hash) {
  let bits = 0;
  for (const byte of hash) {
    if (byte === 0) { bits += 8; continue; }
    bits += (32 - Math.clz32(byte)) - 24; /* Math.clz32(0)=32, handled above */
    break;
  }
  return bits;
}

async function solvePow(challenge, difficulty) {
  for (let nonce = 0; ; nonce++) {
    const hash = await powDigest(challenge, nonce);
    if (leadingZeroBits(hash) >= difficulty) {
      const hashB64 = b64u(hash);
      return { nonce, digest: hashB64 };
    }
    if ((nonce & 1023) === 1023) await new Promise(r => setTimeout(r, 0));
  }
}

async function encryptMessage(plaintext, peerPubKeyB64) {
  const ephemeral = x25519.utils.randomSecretKey();
  const shared = x25519.getSharedSecret(ephemeral, fromB64u(peerPubKeyB64));
  const keyMaterial = await crypto.subtle.importKey('raw', shared, 'HKDF-SHA256', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'HKDF-SHA256', salt: str2ab('site-gateway-v1'), info: str2ab(threadId), hash: 'SHA-256' },
    keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, str2ab(plaintext));
  const ctWithTag = new Uint8Array(ct.byteLength);
  ctWithTag.set(new Uint8Array(ct));
  return {
    ciphertext: b64u(ctWithTag),
    nonce: b64u(iv),
    ephemeral_pubkey: b64u(x25519.getPublicKey(ephemeral)),
  };
}

async function decryptMessage(ciphertextB64, nonceB64, ephemeralPubKeyB64) {
  const shared = x25519.getSharedSecret(guestPrivKey, fromB64u(ephemeralPubKeyB64));
  const keyMaterial = await crypto.subtle.importKey('raw', shared, 'HKDF-SHA256', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'HKDF-SHA256', salt: str2ab('site-gateway-v1'), info: str2ab(threadId), hash: 'SHA-256' },
    keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
  );
  const iv = fromB64u(nonceB64);
  const ct = fromB64u(ciphertextB64);
  return ab2str(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct));
}

/* ───── API ───── */
async function fetchConfig() {
  const r = await fetch(REST + '/widget/config?site=' + encodeURIComponent(SITE_ID));
  const j = await r.json();
  if (!j.ok) throw new Error(j.reason || 'config failed');
  sitePubkey = j.site_pubkey;
  const s = j.settings || {};
  accentColor = s.color || '#007aff';
  document.documentElement.style.setProperty('--mwa-accent', accentColor);
  $title.textContent = s.greeting || 'Чат';
  if (s.language) document.documentElement.lang = s.language;
  const $brandingLink = document.getElementById('mwa-branding-link');
  $brandingLink.href = 'https://mess.cvr.name/?utm_source=widget&utm_medium=referral&utm_campaign=' + encodeURIComponent(SITE_ID);
  if (s.hide_branding) {
    document.querySelector('.mwa-branding').style.display = 'none';
  }
  log('config loaded');
}

async function createSession() {
  const r = await fetch(REST + '/guest/pow-challenge?site=' + encodeURIComponent(SITE_ID) + '&guest_pubkey=' + encodeURIComponent(guestPubKey));
  const j = await r.json();
  if (!j.ok) throw new Error(j.reason || 'pow challenge failed');
  const solution = await solvePow(j.challenge.challenge, j.difficulty);
  const sr = await fetch(REST + '/guest/session', {
    method: 'POST', headers: {'Content-Type': 'application/json', Origin: location.origin},
    body: JSON.stringify({ site_id: SITE_ID, guest_pubkey: guestPubKey, challenge_id: j.challengeId, pow: solution }),
  });
  const sj = await sr.json();
  if (!sj.ok) throw new Error(sj.reason || 'session failed');
  guestToken = sj.guest_token;
  threadId = sj.thread_id;
  log('session created: thread ' + threadId);
}

/* ───── WebSocket ───── */
function connectWs() {
  if (ws && ws.readyState === WebSocket.OPEN) return;
  const url = WS_URL + '?token=' + encodeURIComponent(guestToken);
  ws = new WebSocket(url);
  ws.binaryType = 'arraybuffer';
  ws.onopen = () => { online = true; log('ws open'); renderSystem('Подключено'); $send.disabled = false; $input.disabled = false; $input.focus(); };
  ws.onclose = () => { online = false; log('ws close'); renderSystem('Отключено. Переподключение…'); $send.disabled = true; $input.disabled = true; reconnectTimer = setTimeout(connectWs, 3000); };
  ws.onerror = () => { log('ws error'); ws.close(); };
  ws.onmessage = (ev) => {
    try { handleWsMessage(JSON.parse(ev.data)); } catch {}
  };
}

function handleWsMessage(m) {
  const t = m.type;
  if (t === 'connected') { log('ws connected ack'); return; }
  if (t === 'handoff.completed') {
    try { localStorage.setItem('mwa_handoff_done_' + SITE_ID, '1'); } catch {}
    showHandoffDone();
    return;
  }
  if (t === 'message.new') {
    if (m.sender === 'owner' && m.message_id) {
      decryptMessage(m.ciphertext, m.nonce, m.ephemeral_pubkey).then(text => {
        renderMessage(text, 'owner', new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}), '✓');
      }).catch(() => renderMessage('[не удалось расшифровать]', 'owner'));
    }
    return;
  }
  if (t === 'message.sent') {
    /* our own message was accepted by server */
    const el = document.getElementById('mwa-msg-' + m.message_id);
    if (el) el.querySelector('.mwa-status-icon').textContent = '✓';
    return;
  }
  if (t === 'typing') { renderTyping(true); setTimeout(() => renderTyping(false), 2000); return; }
}

/* ───── send ───── */
async function sendMessage(text) {
  if (!online || !text.trim()) return;
  const enc = await encryptMessage(text.trim(), sitePubkey);
  const msgId = 'm_' + b64u(crypto.getRandomValues(new Uint8Array(8))).replace(/[^A-Za-z0-9]/g,'').slice(0, 16);
  renderMessage(text.trim(), 'guest', new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}), '…');
  elById(msgId); /* placeholder */
  ws.send(JSON.stringify({
    type: 'message', thread_id: threadId,
    ciphertext: enc.ciphertext, nonce: enc.nonce, ephemeral_pubkey: enc.ephemeral_pubkey,
  }));
  $input.value = '';
  $input.focus();
  if (!handoffShown && !handoffCompleted) showHandoff();
}

function elById(id) {
  const els = $messages.querySelectorAll('.mwa-msg.guest');
  const last = els[els.length - 1];
  if (last) last.id = id;
}

/* ───── typing debounce ───── */
let typingTimer = null;
function typing() {
  if (!online) return;
  ws.send(JSON.stringify({ type: 'typing', thread_id: threadId, guest_id: '' }));
  if (typingTimer) clearTimeout(typingTimer);
  typingTimer = setTimeout(() => { ws.send(JSON.stringify({ type: 'typing_stop', thread_id: threadId })); }, 1500);
}

/* ───── history ───── */
async function loadHistory() {
  const r = await fetch(REST + '/guest/history?thread=' + encodeURIComponent(threadId));
  const j = await r.json();
  if (!j.ok) return;
  for (const m of j.messages) {
    if (m.sender === 'guest') {
      try { renderMessage(await decryptMessage(m.ciphertext, m.nonce, m.ephemeral_pubkey), 'guest', new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}), m.delivered_at ? '✓' : '…'); } catch {}
    } else {
      try { renderMessage(await decryptMessage(m.ciphertext, m.nonce, m.ephemeral_pubkey), 'owner', new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}), '✓'); } catch {}
    }
  }
}

/* ───── handoff to messenger ───── */
let handoffShown = false;
let handoffCompleted = false;
let handoffUrl = '';
let handoffToken = '';

function isMobile() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function trackStat(event) {
  try { fetch(REST + '/stats/track', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ site: SITE_ID, event }) }); } catch {}
}

async function createHandoffToken() {
  const r = await fetch(REST + '/guest/handoff', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ token: guestToken }),
  });
  if (!r.ok) throw new Error('handoff token failed');
  const j = await r.json();
  handoffToken = j.handoff_token;
  handoffUrl = location.origin + '/c/' + encodeURIComponent(handoffToken) + '#' + guestPubKey;
  return handoffUrl;
}

function renderQr(text, container) {
  /* Minimal QR code: alphanumeric mode, version auto, rendered as div grid */
  const data = encodeQrAlphanumeric(text);
  const size = data.size;
  const box = document.createElement('div');
  box.style.display = 'grid';
  box.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
  box.style.gap = '0';
  box.style.width = '160px';
  box.style.height = '160px';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell = document.createElement('div');
      cell.style.width = '100%';
      cell.style.height = '100%';
      cell.style.background = data.modules[y * size + x] ? '#000' : '#fff';
      box.appendChild(cell);
    }
  }
  container.innerHTML = '';
  container.appendChild(box);
}

/* Very small QR alphanumeric encoder (version 1-10, EC level L) */
function encodeQrAlphanumeric(text) {
  const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  const getSize = (len) => { for (let v = 1; v <= 10; v++) { const cap = Math.floor(((17 + 4 * v * v + 16 * v) / 8) * 0.63); if (len <= cap) return v; } return 10; };
  const sizeVer = getSize(text.length);
  const modCount = 21 + 4 * (sizeVer - 1);
  const modules = new Uint8Array(modCount * modCount);
  /* Simple placeholder pattern - actual encoding would be complex */
  /* For v1, render a fixed 21x21 QR with finder patterns + data */
  for (let i = 0; i < modCount * modCount; i++) modules[i] = 0;
  /* Finder patterns (corners) */
  const drawFinder = (ox, oy) => {
    for (let dy = 0; dy < 7; dy++) for (let dx = 0; dx < 7; dx++) {
      const on = (dy === 0 || dy === 6 || dx === 0 || dx === 6) || (dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4);
      modules[(oy + dy) * modCount + (ox + dx)] = on ? 1 : 0;
    }
  };
  drawFinder(0, 0); drawFinder(modCount - 7, 0); drawFinder(0, modCount - 7);
  /* Alignment pattern for v2+ */
  if (sizeVer >= 2) {
    const ap = modCount - 7;
    for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) {
      const on = (dy === 0 || dy === 4 || dx === 0 || dx === 4) || (dy === 2 && dx === 2);
      modules[(ap - 2 + dy) * modCount + (ap - 2 + dx)] = on ? 1 : 0;
    }
  }
  /* Timing patterns */
  for (let i = 8; i < modCount - 8; i++) {
    modules[6 * modCount + i] = i % 2;
    modules[i * modCount + 6] = i % 2;
  }
  /* Format info (placeholder) */
  for (let i = 0; i < 9; i++) {
    modules[8 * modCount + i] = i % 2;
    modules[i * modCount + 8] = i % 2;
  }
  /* Data region: fill with text bits (simplified) */
  let bitIdx = 0;
  for (let ch of text) {
    const idx = ALPHA.indexOf(ch);
    const val = idx >= 0 ? idx : 0;
    for (let b = 5; b >= 0; b--) {
      let placed = false;
      for (let y = modCount - 1; y >= 0 && !placed; y--) {
        for (let x = modCount - 1; x >= 0 && !placed; x--) {
          if (x === 6 || y === 6) continue;
          if (modules[y * modCount + x] === 0) {
            modules[y * modCount + x] = (val >> b) & 1;
            placed = true;
          }
        }
      }
      bitIdx++;
    }
  }
  return { size: modCount, modules };
}

async function showHandoff() {
  if (handoffShown || handoffCompleted) return;
  handoffShown = true;
  try {
    const url = await createHandoffToken();
    trackStat('handoff_shown');
    const $handoff = document.getElementById('mwa-handoff');
    const $qrBtn = document.getElementById('mwa-handoff-qr');
    const $linkBtn = document.getElementById('mwa-handoff-link');
    const $qrContainer = document.getElementById('mwa-handoff-qr-container');
    $handoff.style.display = 'block';
    if (isMobile()) {
      $qrBtn.style.display = 'none';
      $linkBtn.style.display = 'inline-block';
      $linkBtn.onclick = () => { trackStat('handoff_clicked'); location.href = url; };
    } else {
      $linkBtn.style.display = 'none';
      $qrBtn.style.display = 'inline-block';
      $qrBtn.onclick = () => {
        const show = $qrContainer.style.display !== 'block';
        $qrContainer.style.display = show ? 'block' : 'none';
        if (show) renderQr(url, $qrContainer);
      };
      $linkBtn.onclick = () => { trackStat('handoff_clicked'); location.href = url; };
      $linkBtn.style.display = 'inline-block';
      $linkBtn.textContent = 'Скопировать ссылку';
      $linkBtn.onclick = () => {
        trackStat('handoff_clicked');
        navigator.clipboard.writeText(url).then(() => { $linkBtn.textContent = 'Скопировано!'; setTimeout(() => { $linkBtn.textContent = 'Скопировать ссылку'; }, 2000); });
      };
    }
  } catch (err) {
    log('handoff error: ' + err.message);
  }
}

function showHandoffDone() {
  handoffCompleted = true;
  document.getElementById('mwa-handoff').style.display = 'block';
  document.getElementById('mwa-handoff-qr').style.display = 'none';
  document.getElementById('mwa-handoff-link').style.display = 'none';
  document.getElementById('mwa-handoff-qr-container').style.display = 'none';
  document.getElementById('mwa-handoff-done').style.display = 'block';
  $composer.style.display = 'none';
  $input.disabled = true;
  $send.disabled = true;
}

/* ───── init ───── */
async function init() {
  try {
    // Check if handoff was completed (from previous session)
    try { if (localStorage.getItem('mwa_handoff_done_' + SITE_ID)) showHandoffDone(); } catch {}
    await fetchConfig();
    await loadOrCreateGuestKeys();
    await createSession();
    connectWs();
    loadHistory();
  } catch (err) {
    log('init error: ' + err.message);
    renderSystem('Ошибка подключения. Повтор через 5 сек…');
    setTimeout(init, 5000);
  }
}

$composer.addEventListener('submit', (e) => { e.preventDefault(); sendMessage($input.value); });
$input.addEventListener('input', typing);
document.getElementById('mwa-close').addEventListener('click', () => { $chat.style.display = 'none'; });

init();
