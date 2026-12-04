/**
 * Mess&Anger — Sites feature.
 * Single screen managing three views: sites list → threads → chat.
 * E2EE via X25519 (same as widget). Site private key stored in localStorage.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  useLanguage, SUPPORTED_LANGUAGES } from '../../context/LanguageContext';
import { useAccount } from '../../hooks/useAccount';
import { useSitePrefsStore } from '../../hooks/useSitePrefsStore';
import { IconArrowLeft as ArrowLeft, IconPlus as Plus, IconLock as Lock, IconChecks as CheckCheck2, IconClock as Clock, IconX as X, IconBan as Ban, IconBell as Bell, IconRobot as Bot, IconChartBar as BarChart3, IconLink as Link2, IconMessageCircle as MessageSquare, IconDotsVertical as MoreVertical, IconShieldExclamation as ShieldExclamation } from '@tabler/icons-react';
import {
  fetchSites, createSite, fetchThreads, fetchMessages, sendMessage, closeThread, blockGuest,
  fetchNotifications, fetchUnreadNotifications, markNotificationRead, type Notification,
  fetchStats, type DailyStat,
  createBotTokenApi, fetchBotTokens, deleteBotTokenApi, updateSiteSettings, type BotToken,
  buildOAuthAuthorizeUrl, generateCodeVerifier,
  connectWs, subscribeSites, getOwnerToken, setOwnerToken,
  type Site, type Thread, type Message} from './sitesApi';
import { cachedFetch, invalidateCachePrefix } from '../../lib/api';
import { x25519 } from '@noble/curves/ed25519.js';
import { HandoffPrompt, type SiteHandoff } from './HandoffPrompt';
import { Typography } from '../../lib/ui';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';

function b64u(bytes: Uint8Array): string {
  return btoa(String.fromCharCode.apply(null, Array.from(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64u(s: string): Uint8Array {
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}
function ab2str(buf: ArrayBuffer): string { return new TextDecoder().decode(buf); }
function str2ab(str: string): Uint8Array { return new TextEncoder().encode(str); }
function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

type View = 'sites' | 'threads' | 'chat';

interface DecryptedMessage extends Message {
  plainText?: string;
  decryptError?: boolean;
}

const wizardModal = (
  step: 1 | 2,
  wizardSite: { site_id: string; site_pubkey: string; snippet: string } | null,
  wizardForm: { name: string; domains: string; greeting: string; color: string; language: string; position: string; dnd: boolean; dndStart: string; dndEnd: string },
  setWizardForm: (f: { name: string; domains: string; greeting: string; color: string; language: string; position: string; dnd: boolean; dndStart: string; dndEnd: string }) => void,
  onClose: () => void,
  onSubmit: (e: React.FormEvent) => void,
  t: any
) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
    <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
      {step === 1 ? (
        <>
          <h2 className="font-semibold text-[var(--nova-text-primary)] text-lg">{t('sites.wizard.title')}</h2>
          <form onSubmit={onSubmit} className="mt-4 space-y-3">
            <div>
              <Typography.Label className="text-[var(--nova-text-muted)] block mb-1">{t('sites.wizard.name')}</Typography.Label>
              <input value={wizardForm.name} onChange={(e) => setWizardForm({ ...wizardForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm" />
            </div>
            <div>
              <Typography.Label className="text-[var(--nova-text-muted)] block mb-1">{t('sites.wizard.domains')}</Typography.Label>
              <input value={wizardForm.domains} onChange={(e) => setWizardForm({ ...wizardForm, domains: e.target.value })} placeholder="http://localhost:3000, https://example.com" className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm" />
              <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">{t('sites.wizard.domainsHint')}</Typography.Caption>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Typography.Label className="text-[var(--nova-text-muted)] block mb-1">{t('sites.wizard.color')}</Typography.Label>
                <input type="color" value={wizardForm.color} onChange={(e) => setWizardForm({ ...wizardForm, color: e.target.value })} className="w-full h-11 rounded-lg border-none bg-transparent cursor-pointer" />
              </div>
              <div>
                <Typography.Label className="text-[var(--nova-text-muted)] block mb-1">{t('sites.wizard.language')}</Typography.Label>
                <select value={wizardForm.language} onChange={(e) => setWizardForm({ ...wizardForm, language: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm">
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>{lang.nativeName}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-[var(--nova-border)]">
              <input type="checkbox" checked={wizardForm.dnd} onChange={(e) => setWizardForm({ ...wizardForm, dnd: e.target.checked })} className="rounded bg-[var(--nova-surface-raised)] border-[var(--nova-border-strong)] text-[var(--nova-accent-color)] focus:ring-0" />
              <Typography.Label className="text-[#8c919d] cursor-pointer">{t('sites.wizard.dnd')}</Typography.Label>
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-primary)] text-sm">{t('common.cancel')}</button>
              <button type="submit" disabled={!wizardForm.name.trim()} className="px-4 py-2 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] text-white text-xs font-semibold disabled:opacity-50">{t('sites.wizard.create')}</button>
            </div>
          </form>
        </>
      ) : (
        <>
          <h2 className="font-semibold text-[var(--nova-text-primary)] text-lg">{t('sites.wizard.created')}</h2>
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[var(--nova-text-tertiary)] text-xs">{t('sites.wizard.siteId')}:</span>
              <code className="text-xs text-[var(--nova-text-tertiary)] truncate">{wizardSite?.site_id}</code>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[var(--nova-text-tertiary)] text-xs">{t('sites.wizard.pubkey')}:</span>
              <code className="text-xs text-[var(--nova-text-tertiary)] truncate">{wizardSite?.site_pubkey}</code>
            </div>
          </div>
          <div className="mt-3">
            <Typography.Label className="text-[var(--nova-text-tertiary)] block mb-1">{t('sites.wizard.snippet')}</Typography.Label>
            <div className="flex gap-2">
              <input value={wizardSite?.snippet} readOnly className="flex-1 px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] focus:outline-none" />
              <Typography.Label as="button" onClick={() => { navigator.clipboard.writeText(wizardSite?.snippet || ''); }} className="px-4 py-2 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-on-accent)]">{t('common.copy')}</Typography.Label>
            </div>
          </div>
          <Typography.Label as="button" onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-surface-hover)]">{t('common.close')}</Typography.Label>
        </>
      )}
    </div>
  </div>
);

export default function SitesScreen({
  onBack,
  siteHandoff = null,
  onHandoffDone,
}: {
  onBack: () => void;
  siteHandoff?: SiteHandoff | null;
  onHandoffDone?: () => void;
}) {
  const { t } = useLanguage();
  const { account } = useAccount();

  const [view, setView] = useState<View>('sites');
  const [sites, setSites] = useState<Site[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [messages, setMessages] = useState<DecryptedMessage[]>([]);
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [selectedThread, setSelectedThread] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [online, setOnline] = useState(false);
  const [handoffNotice, setHandoffNotice] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [wizardForm, setWizardForm] = useState({
    name: '', domains: '', greeting: 'Hello! How can I help?', color: '#007aff', language: 'en', position: 'bottom-right',
    dnd: false, dndStart: '22:00', dndEnd: '08:00',
  });
  const [wizardSite, setWizardSite] = useState<{ site_id: string; site_pubkey: string; snippet: string } | null>(null);

  const [actionsOpen, setActionsOpen] = useState(false);
  const [blockConfirm, setBlockConfirm] = useState(false);
  const [closeConfirm, setCloseConfirm] = useState(false);
  const [mutating, setMutating] = useState(false);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);

  const [stats, setStats] = useState<DailyStat[]>([]);
  const [statsDays, setStatsDays] = useState<7 | 30>(7);
  const [statsPanelOpen, setStatsPanelOpen] = useState(false);

  const [botPanelOpen, setBotPanelOpen] = useState(false);
  const [botSiteId, setBotSiteId] = useState('');
  const [botWebhookUrl, setBotWebhookUrl] = useState('');
  const [botSecret, setBotSecret] = useState('');
  const [botTokens, setBotTokens] = useState<BotToken[]>([]);
  const [oauthUrl, setOauthUrl] = useState('');
  const [oauthShowing, setOauthShowing] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const sitePrivKeyRef = useRef<Uint8Array | null>(null);

  /* ───── owner token (runtime, never baked into the bundle) ───── */
  const [needToken, setNeedToken] = useState(() => !getOwnerToken());
  const [tokenDraft, setTokenDraft] = useState('');
  const [tokenError, setTokenError] = useState('');

  async function saveOwnerToken() {
    const token = tokenDraft.trim();
    if (!token) return;
    setOwnerToken(token);
    setTokenError('');
    setLoading(true);
    try {
      const list = await fetchSites();
      setSites(list);
      setError(null);
      setNeedToken(false);
    } catch {
      setOwnerToken('');
      setTokenError('Не удалось авторизоваться. Проверьте токен.');
    } finally {
      setLoading(false);
    }
  }

  /* ───── load sites ───── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const list = await cachedFetch('sites:list', fetchSites, { ttl: 60_000 });
        if (!cancelled) setSites(list);
      } catch (err: any) {
        if (!cancelled) setError(err.message || 'Failed to load sites');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /* ───── threads for selected site ───── */
  useEffect(() => {
    if (!selectedSite) { setThreads([]); setNotifications([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const list = await cachedFetch(`threads:${selectedSite.id}`, () => fetchThreads(selectedSite.id), { ttl: 30_000 });
        if (!cancelled) setThreads(list);
        const notes = await cachedFetch(`notifications:${selectedSite.id}`, () => fetchNotifications(selectedSite.id), { ttl: 15_000 });
        if (!cancelled) setNotifications(notes);
        if (!cancelled) setUnreadCount(notes.filter((n) => !n.read).length);
        const st = await cachedFetch(`stats:${selectedSite.id}`, () => fetchStats(selectedSite.id), { ttl: 60_000 });
        if (!cancelled) setStats(st);
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [selectedSite]);

  /* ───── crypto ───── */
  const { getSiteKey, setSiteKey } = useSitePrefsStore();

  async function ensureSiteKey(site: Site): Promise<Uint8Array> {
    if (sitePrivKeyRef.current) return sitePrivKeyRef.current;
    const stored = getSiteKey(site.id);
    if (stored) {
      sitePrivKeyRef.current = fromB64u(stored);
      return sitePrivKeyRef.current;
    }
    const pair = x25519.utils.randomSecretKey();
    sitePrivKeyRef.current = pair;
    try { setSiteKey(site.id, b64u(pair)); } catch { /* ignore */ }
    return pair;
  }

  async function decryptMessage(m: Message): Promise<string> {
    const priv = await ensureSiteKey(selectedSite!);
    const shared = x25519.getSharedSecret(priv, fromB64u(m.ephemeral_pubkey)) as BufferSource;
    const keyMaterial = await crypto.subtle.importKey('raw', shared, 'HKDF-SHA256', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey(
      { name: 'HKDF-SHA256', salt: str2ab('site-gateway-v1') as BufferSource, info: str2ab(selectedThread!.id) as BufferSource, hash: 'SHA-256' },
      keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
    );
    const iv = fromB64u(m.nonce) as BufferSource;
    const ct = fromB64u(m.ciphertext) as BufferSource;
    return ab2str(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct));
  }

  /* ───── unread count (all sites) ───── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const j = await cachedFetch('unread:all', fetchUnreadNotifications, { ttl: 10_000 });
        if (!cancelled) setUnreadCount(j.count);
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, []);

  /* ───── messages + WS for selected thread ───── */
  useEffect(() => {
    if (!selectedThread) { setMessages([]); sitePrivKeyRef.current = null; return; }
    let cancelled = false;
    const load = async () => {
      try {
        const list = await cachedFetch(`messages:${selectedThread.id}`, () => fetchMessages(selectedThread.id), { ttl: 15_000 });
        const decrypted: DecryptedMessage[] = [];
        for (const m of list) {
          const dm = m as DecryptedMessage;
          try {
            dm.plainText = await decryptMessage(m);
          } catch {
            dm.decryptError = true;
            dm.plainText = '[не удалось расшифровать]';
          }
          decrypted.push(dm);
        }
        if (!cancelled) setMessages(decrypted);
        const stored = getSiteKey(selectedSite!.id);
        if (stored && !sitePrivKeyRef.current) sitePrivKeyRef.current = fromB64u(stored);
      } catch { /* ignore */ }
    };
    load();

    const token = getOwnerToken();
    if (!token) return;
    const ws = connectWs(token, (data) => {
      if (data.type === 'notification') {
        if (!cancelled) setNotifications(prev => [data as Notification, ...prev]);
        if (!cancelled) setUnreadCount(prev => prev + 1);
        return;
      }
      if (data.type === 'thread.closed' && data.thread_id === selectedThread!.id) {
        if (!cancelled) { setSelectedThread(null); setView('threads'); }
        return;
      }
      if (data.type === 'thread.new' && view === 'threads') {
        if (!cancelled) setNotifications(prev => [data as Notification, ...prev]);
        if (!cancelled) setUnreadCount(prev => prev + 1);
        return;
      }
      if (data.type === 'message.new' && data.thread_id === selectedThread!.id) {
        const dm: DecryptedMessage = { ...data, plainText: undefined, decryptError: false };
        if (!cancelled) setMessages(prev => [...prev, dm]);
        if (!cancelled) setThreads(prev => prev.map(t => t.id === selectedThread!.id ? { ...t, last_message_at: data.created_at } : t));
      }
      if (data.type === 'connected') {
        if (!cancelled) setOnline(true);
        subscribeSites(ws, [selectedSite!.id]);
      }
    });
    wsRef.current = ws;
    return () => { cancelled = true; ws.close(); };
  }, [selectedThread]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !selectedThread || !online) return;
    setSending(true);
    try {
      const pair = x25519.utils.randomSecretKey();
      const shared = x25519.getSharedSecret(pair, fromB64u(selectedSite!.site_pubkey)) as BufferSource;
      const keyMaterial = await crypto.subtle.importKey('raw', shared, 'HKDF-SHA256', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey(
        { name: 'HKDF-SHA256', salt: str2ab('site-gateway-v1') as BufferSource, info: str2ab(selectedThread.id) as BufferSource, hash: 'SHA-256' },
        keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
      );
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, str2ab(input.trim()) as BufferSource);
      const ctArr = new Uint8Array(ct);
      const ephemPub = new Uint8Array(x25519.getPublicKey(pair));
      await sendMessage(selectedThread.id, b64u(ctArr), b64u(iv), b64u(ephemPub));
      invalidateCachePrefix(`messages:${selectedThread.id}`);
      invalidateCachePrefix(`threads:${selectedSite!.id}`);
      setInput('');
    } catch (err: any) {
      setError(err.message || 'Send failed');
    } finally {
      setSending(false);
    }
  }

  function openWizard() {
    setWizardStep(1);
    setWizardSite(null);
    setWizardOpen(true);
  }

  function closeWizard() {
    setWizardOpen(false);
    setWizardStep(1);
    setWizardSite(null);
  }

  async function handleWizardSubmit(e: React.FormEvent) {
    e.preventDefault();
    const domains = wizardForm.domains.split(',').map((d) => d.trim()).filter(Boolean);
    if (!wizardForm.name.trim() || domains.length === 0) return;
    try {
      const created = await createSite({
        name: wizardForm.name.trim(),
        domains,
        owner_user_id: account.id,
        settings: { color: wizardForm.color, greeting: wizardForm.greeting, language: wizardForm.language, position: wizardForm.position, dnd: { enabled: wizardForm.dnd, start: wizardForm.dndStart, end: wizardForm.dndEnd } },
      });
      invalidateCachePrefix('sites:');
      setWizardSite(created);
      setWizardStep(2);
    } catch (err: any) {
      setError(err.message || 'Failed to create site');
    }
  }

  async function doCloseThread() {
    if (!selectedThread || !selectedSite) return;
    setMutating(true);
    try {
      await closeThread(selectedThread.id);
      invalidateCachePrefix(`sites:threads:${selectedSite.id}`);
      invalidateCachePrefix(`sites:list`);
      invalidateCachePrefix(`stats:${selectedSite.id}`);
      setCloseConfirm(false);
      setSelectedThread(null);
      setView('threads');
    } catch (err: any) {
      setError(err.message || 'Failed to close thread');
    } finally {
      setMutating(false);
    }
  }

  async function doBlockGuest() {
    if (!selectedThread || !selectedSite) return;
    setMutating(true);
    try {
      await blockGuest(selectedThread.guest_id);
      invalidateCachePrefix(`sites:threads:${selectedSite.id}`);
      invalidateCachePrefix(`sites:list`);
      invalidateCachePrefix(`stats:${selectedSite.id}`);
      setBlockConfirm(false);
      setSelectedThread(null);
      setView('threads');
    } catch (err: any) {
      setError(err.message || 'Failed to block guest');
    } finally {
      setMutating(false);
    }
  }

  async function markAsRead(id: string) {
    try {
      await markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* ignore */ }
  }

  async function openBotPanel(site: Site) {
    setBotSiteId(site.id);
    setBotWebhookUrl((site.settings && site.settings.bot_webhook_url) || '');
    setBotSecret((site.settings && site.settings.bot_secret) || '');
    try {
      const tokens = await fetchBotTokens(site.id);
      setBotTokens(tokens);
    } catch { /* ignore */ }
    setBotPanelOpen(true);
  }

  async function saveBotConfig() {
    if (!botSiteId) return;
    try {
      await updateSiteSettings(botSiteId, { bot_webhook_url: botWebhookUrl, bot_secret: botSecret });
      setBotPanelOpen(false);
    } catch (err: any) {
      setError(err.message || 'Failed to save bot config');
    }
  }

  async function revokeBotToken(token: string) {
    try {
      await deleteBotTokenApi(token);
      setBotTokens(botTokens.filter((t) => t.token !== token));
    } catch { /* ignore */ }
  }

  async function createOAuthLink() {
    if (!selectedSite) return;
    const verifier = await generateCodeVerifier();
    const state = await generateCodeVerifier();
    const redirectUri = window.location.origin + '/oauth-callback';
    const url = await buildOAuthAuthorizeUrl(selectedSite.id, redirectUri, state, verifier, 'notify');
    setOauthUrl(url);
    setOauthShowing(true);
  }

  const wizardContent = wizardModal(
    wizardStep, wizardSite, wizardForm, setWizardForm, closeWizard, handleWizardSubmit, t
  );

  /* ───── render ───── */
  if (needToken) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 p-6 bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
        <Lock className="w-12 h-12 text-[var(--nova-text-tertiary)]" />
        <Typography.Title size="md">{t('sites.title')}</Typography.Title>
        <Typography.Body size="sm" className="text-[var(--nova-text-tertiary)] max-w-xs text-center">
          Введите токен владельца, выданный сервером шлюза. Он хранится только на этом устройстве.
        </Typography.Body>
        <input
          type="password"
          value={tokenDraft}
          onChange={(e) => setTokenDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') saveOwnerToken(); }}
          placeholder="Owner token"
          aria-label="Owner token"
          className="w-full max-w-xs px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border-strong)] text-sm outline-none focus:border-[var(--nova-accent-color)]"
        />
        {tokenError && <Typography.Label className="text-[var(--nova-danger)]">{tokenError}</Typography.Label>}
        <button
          onClick={saveOwnerToken}
          className="px-4 py-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-on-accent)] text-xs font-semibold hover:opacity-90"
        >
          Сохранить
        </button>
      </div>
    );
  }

  if (view === 'sites') {
    return (
      <>
        <HandoffPrompt
          handoff={siteHandoff}
          onDone={() => onHandoffDone?.()}
          onOpened={() => setHandoffNotice(true)}
        />
        {handoffNotice && (
          <div className="px-4 py-2 text-xs text-[var(--nova-text-tertiary)]" role="status">
            Переписка с сайта перенесена в мессенджер
          </div>
        )}
        <div className="h-full flex flex-col bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
          <header className="flex items-center gap-2 px-4 py-3 border-b border-[var(--nova-border-strong)] shrink-0">
            <button onClick={onBack} className={`${COMPOSER_BUTTON.base} rounded-lg flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`} aria-label={t('common.back')}>
              <ArrowLeft size={18} />
            </button>
            <Typography.Title size="md">{t('sites.title')}</Typography.Title>
            <button onClick={() => setNotifPanelOpen(!notifPanelOpen)} className={`${COMPOSER_BUTTON.base} rounded-lg flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)] relative ${unreadCount > 0 ? 'text-[var(--nova-accent-color)]' : ''}`} aria-label={t('sites.notifications')}>
              <Bell size={18} />
              {unreadCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#ff4e18]" aria-hidden="true" />}
            </button>
          </header>
          <main className="flex-1 overflow-y-auto p-4">
            {loading && <Typography.Body size="sm" className="text-center py-10 text-[#8c919d]">{t('common.loading')}</Typography.Body>}
            {error && <Typography.Body size="sm" className="p-4 rounded-xl bg-red/10 border border-red/30 text-red">{error}</Typography.Body>}
            {!loading && !error && sites.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <Lock className="w-12 h-12 text-[var(--nova-text-tertiary)] mb-3" />
                <Typography.Title size="sm" className="mb-2">{t('sites.noSites')}</Typography.Title>
                <Typography.Body size="sm" className="text-[var(--nova-text-tertiary)] max-w-xs">{t('sites.noSitesDesc')}</Typography.Body>
                <Typography.Label as="button" onClick={openWizard} className="mt-4 px-4 py-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-on-accent)] hover:opacity-90">
                  {t('sites.connectSite')}
                </Typography.Label>
              </div>
            )}
            {!loading && !error && sites.length > 0 && sites.some((s) => s.confirmed) && (
              <div className="space-y-2">
                {sites.map((site) => (
                  <button
                    key={site.id}
                    onClick={() => { setSelectedSite(site); setView('threads'); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-[var(--nova-border-strong)] bg-[var(--nova-surface-raised)] hover:bg-[var(--nova-surface-hover)] text-left transition"
                  >
                    <div className="flex-1 min-w-0">
                      <Typography.Title size="sm" className="truncate">{site.name}</Typography.Title>
                      <Typography.Caption className="text-[var(--nova-text-tertiary)] truncate">{site.domains.join(', ')}</Typography.Caption>
                    </div>
                    <div className="w-2 h-2 rounded-full bg-[var(--nova-online)]" aria-hidden="true" />
                    <button onClick={(e) => { e.stopPropagation(); openBotPanel(site); }} className="w-6 h-6 rounded-lg flex items-center justify-center text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]" aria-label={t('sites.manageBot')}>
                      <Bot size={16} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); createOAuthLink(); }} className="w-6 h-6 rounded-lg flex items-center justify-center text-[var(--nova-text-tertiary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-surface-raised)]" aria-label={t('sites.createOAuthLink')}>
                      <Link2 size={16} />
                    </button>
                  </button>
                ))}
              </div>
            )}
            {!loading && !error && sites.length > 0 && !sites.some((s) => s.confirmed) && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <ShieldExclamation className="w-12 h-12 text-[#ff4e18] mb-3" />
                <Typography.Title size="sm" className="mb-2">{t('sites.notConfirmed')}</Typography.Title>
                <Typography.Body size="sm" className="text-[var(--nova-text-tertiary)] max-w-xs text-center">{t('sites.notConfirmedDesc')}</Typography.Body>
                <Typography.Label as="button" onClick={openWizard} className="mt-4 px-4 py-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-on-accent)] hover:opacity-90">
                  {t('sites.connectSite')}
                </Typography.Label>
              </div>
            )}
          </main>
        </div>
        {wizardOpen && wizardContent}
      </>
    );
  }

  if (view === 'threads') {
    return (
      <>
      <div className="h-full flex flex-col bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
        <header className="flex items-center gap-2 px-4 py-3 border-b border-[var(--nova-border-strong)] shrink-0">
          <button onClick={() => { setSelectedSite(null); setView('sites'); }} className={`${COMPOSER_BUTTON.base} rounded-lg flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`} aria-label={t('common.back')}>
              <ArrowLeft size={18} />
            </button>
            <Typography.Title size="md" className="truncate flex-1">{selectedSite?.name}</Typography.Title>
            <button onClick={openWizard} className={`${COMPOSER_BUTTON.base} rounded-lg flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`} aria-label={t('sites.connectSite')}>
              <Plus size={16} />
            </button>
            <button onClick={() => setNotifPanelOpen(!notifPanelOpen)} className={`${COMPOSER_BUTTON.base} rounded-lg flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)] relative ${unreadCount > 0 ? 'text-[var(--nova-accent-color)]' : ''}`} aria-label={t('sites.notifications')}>
              <Bell size={18} />
              {unreadCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#ff4e18]" aria-hidden="true" />}
            </button>
              <button onClick={() => { setStatsPanelOpen(!statsPanelOpen); }} className={`${COMPOSER_BUTTON.base} rounded-lg flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`} aria-label={t('sites.analytics')}>
              <BarChart3 size={18} />
            </button>
          </header>
          <main className="flex-1 overflow-y-auto p-4">
            {threads.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <MessageSquare className="w-12 h-12 text-[var(--nova-text-tertiary)] mb-3" />
                <Typography.Title size="sm" className="mb-2">{t('sites.noThreads')}</Typography.Title>
                <Typography.Body size="sm" className="text-[var(--nova-text-tertiary)]">{t('sites.noThreadsDesc')}</Typography.Body>
              </div>
            )}
            <div className="space-y-2">
              {threads.map((th) => (
                <button
                  key={th.id}
                  onClick={() => { setSelectedThread(th); setView('chat'); }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[var(--nova-border-strong)] bg-[var(--nova-surface-raised)] hover:bg-[var(--nova-surface-hover)] text-left transition"
                >
                  <div className="flex-1 min-w-0">
                    <Typography.Title size="sm" className="truncate">{t('sites.guestChat', { site: selectedSite!.name })}</Typography.Title>
                    <Typography.Caption className="text-[var(--nova-text-tertiary)] truncate">{fmtTime(th.last_message_at || th.created_at)}</Typography.Caption>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[var(--online)]" aria-hidden="true" />
                    {th.status === 'open' ? null : <Lock size={14} className="text-[var(--nova-text-tertiary)]" />}
                  </div>
                </button>
              ))}
            </div>
          </main>
        </div>
        {wizardOpen && wizardContent}
        {notifPanelOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setNotifPanelOpen(false)}>
            <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
              <Typography.Title size="md">{t('sites.notificationsTitle')}</Typography.Title>
              {notifications.length === 0 ? (
                <Typography.Body size="sm" className="text-center py-8 text-[#8c919d]">{t('sites.notificationsEmpty')}</Typography.Body>
              ) : (
                <div className="space-y-2">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => { markAsRead(n.id); setNotifPanelOpen(false); }}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl ${!n.read ? 'bg-[var(--nova-surface-raised)] border border-[var(--nova-border-strong)]' : 'bg-[var(--nova-surface-raised)]/30'} cursor-pointer hover:bg-[var(--nova-surface-hover)] transition`}
                    >
                      <div className="w-2 h-2 rounded-full bg-[var(--nova-accent-color)]" aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <Typography.Body size="sm" className="font-medium text-[var(--nova-text-primary)] truncate">{n.preview || t('sites.notificationNew')}</Typography.Body>
                        <Typography.Caption className="text-[var(--nova-text-tertiary)]">{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Typography.Caption>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Typography.Label as="button" onClick={() => setNotifPanelOpen(false)} className="w-full px-4 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border-strong)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-surface-hover)]">{t('common.close')}</Typography.Label>
            </div>
          </div>
        )}
        {statsPanelOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setStatsPanelOpen(false)}>
            <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <Typography.Title size="md">{t('sites.statsTitle')}</Typography.Title>
                <div className="flex gap-2">
                  <Typography.Label as="button" onClick={() => setStatsDays(7)} className={`px-3 py-1 rounded-lg ${statsDays === 7 ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)]' : 'bg-[var(--nova-surface-raised)] text-[var(--nova-text-tertiary)] border border-[var(--nova-border)]'}`}>7 {t('sites.statsDays')}</Typography.Label>
                  <Typography.Label as="button" onClick={() => setStatsDays(30)} className={`px-3 py-1 rounded-lg ${statsDays === 30 ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)]' : 'bg-[var(--nova-surface-raised)] text-[var(--nova-text-tertiary)] border border-[var(--nova-border)]'}`}>30 {t('sites.statsDays')}</Typography.Label>
                </div>
              </div>
              {stats.length === 0 ? (
                <Typography.Body size="sm" className="text-center py-8 text-[#8c919d]">{t('sites.statsEmpty')}</Typography.Body>
              ) : (
                <div className="space-y-2">
                  {stats.slice(0, statsDays).map((s) => (
                    <div key={s.date} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
                      <div>
                        <Typography.Caption className="text-[var(--nova-text-tertiary)]">{s.date}</Typography.Caption>
                        <Typography.Label className="text-[var(--nova-text-primary)]">{t('sites.statsLoaded', { count: s.loaded })}</Typography.Label>
                      </div>
                      <div className="flex gap-2 text-[var(--nova-text-tertiary)]">
                        <Typography.Caption>{t('sites.statsOpened', { count: s.opened })}</Typography.Caption>
                        <Typography.Caption>{t('sites.statsFirstMsg', { count: s.first_message })}</Typography.Caption>
                        <Typography.Caption>{t('sites.statsOwnerReplied', { count: s.owner_replied })}</Typography.Caption>
                        <Typography.Caption>{t('sites.statsHandoffCompleted', { count: s.handoff_completed })}</Typography.Caption>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Typography.Label as="button" onClick={() => setStatsPanelOpen(false)} className="w-full px-4 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-surface-hover)]">{t('common.close')}</Typography.Label>
            </div>
          </div>
        )}
        {botPanelOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setBotPanelOpen(false)}>
            <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
              <Typography.Title size="md">{t('sites.botTitle')}</Typography.Title>
              <form onSubmit={(e) => { e.preventDefault(); saveBotConfig(); }} className="mt-4 space-y-3">
                <div>
                  <Typography.Label className="text-[var(--nova-text-tertiary)] block mb-1">{t('sites.botWebhookUrl')}</Typography.Label>
                  <input value={botWebhookUrl} onChange={(e) => setBotWebhookUrl(e.target.value)} placeholder="https://your-server.com/webhook" className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm" />
                </div>
                <div>
                  <Typography.Label className="text-[var(--nova-text-tertiary)] block mb-1">{t('sites.botSecret')}</Typography.Label>
                  <input value={botSecret} onChange={(e) => setBotSecret(e.target.value)} placeholder="random-secret" className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm" />
                  <Typography.Caption className="text-[var(--nova-text-tertiary)] mt-1">{t('sites.botSecretHint')}</Typography.Caption>
                </div>
                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setBotPanelOpen(false)}
                    className="px-4 py-2 rounded-lg text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-primary)]"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-on-accent)]"
                  >
                    {t('sites.botSave')}
                  </button>
                </div>
              </form>
              <div className="mt-4 border-t border-[var(--nova-border)] pt-3 space-y-2">
                <Typography.Caption className="text-[var(--nova-text-tertiary)]">{t('sites.botTokens')}</Typography.Caption>
                {botTokens.length === 0 ? (
                  <Typography.Body size="sm" className="text-center py-4 text-[var(--nova-text-tertiary)]">{t('sites.botTokensEmpty')}</Typography.Body>
                ) : (
                  <div className="space-y-1">
                    {botTokens.map((bt) => (
                      <div key={bt.token} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
                        <Typography.Caption className="text-[var(--nova-text-tertiary)] truncate">{bt.token}</Typography.Caption>
                        <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); revokeBotToken(bt.token); }}
                        className="text-[var(--danger)] hover:underline"
                      >
                        {t('sites.botRevoke')}
                      </button>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const t = await createBotTokenApi(botSiteId);
                      setBotTokens([...botTokens, t]);
                    } catch { /* ignore */ }
                  }}
                  className="w-full px-4 py-2 rounded-lg border border-[var(--nova-border-strong)] text-[var(--nova-text-tertiary)] hover:bg-[var(--nova-surface-raised)]"
                >
                  {t('sites.botCreateToken')}
                </button>
              </div>
            </div>
          </div>
        )}
        {oauthShowing && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setOauthShowing(false)}>
            <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
              <Typography.Title size="md">{t('sites.oauthTitle')}</Typography.Title>
              <Typography.Body size="sm" className="text-[var(--nova-text-tertiary)]">{t('sites.oauthDesc')}</Typography.Body>
              <div className="bg-[var(--nova-canvas)] border border-[var(--nova-border)] rounded-lg p-3 text-[var(--nova-text-tertiary)] break-all mb-3">{oauthUrl}</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { navigator.clipboard.writeText(oauthUrl); setOauthShowing(false); }}
                  className="flex-1 px-4 py-2 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-on-accent)]"
                >
                  {t('sites.oauthCopy')}
                </button>
                <button
                  type="button"
                  onClick={() => setOauthShowing(false)}
                  className="px-4 py-2 rounded-lg text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-primary)]"
                >
                  {t('common.close')}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  /* view === 'chat' */
  return (
    <>
      <div className="h-full flex flex-col bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
        <header className="flex items-center gap-2 px-4 py-3 border-b border-[var(--nova-border-strong)] shrink-0">
          <button onClick={() => { setSelectedThread(null); setView('threads'); }} className={`${COMPOSER_BUTTON.base} rounded-lg flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`} aria-label={t('common.back')}>
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <Typography.Title size="md" className="truncate">{t('sites.guestChat', { site: selectedSite!.name })}</Typography.Title>
            <Typography.Caption className="text-[var(--nova-text-tertiary)]">{online ? t('sites.online') : t('sites.offline')}</Typography.Caption>
          </div>
          {!online && <ShieldExclamation className="w-5 h-5 text-[var(--nova-text-tertiary)]" />}
          <button onClick={() => setActionsOpen(!actionsOpen)} className={`${COMPOSER_BUTTON.base} rounded-lg flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`} aria-label={t('sites.threadActions')}>
            <MoreVertical size={18} />
          </button>
          {actionsOpen && (
            <div className="absolute right-4 top-14 w-48 bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-xl shadow-[var(--shadow-2)] p-2">
              <button onClick={() => { setActionsOpen(false); setCloseConfirm(true); }} className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-[var(--nova-text-tertiary)] hover:bg-[var(--nova-surface-raised)] rounded-lg">
                <Ban size={14} className="shrink-0" />
                {t('sites.actionCloseThread')}
              </button>
              <button onClick={() => { setActionsOpen(false); setBlockConfirm(true); }} className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-[var(--nova-text-tertiary)] hover:bg-[var(--nova-surface-raised)] rounded-lg">
                <X size={14} className="shrink-0" />
                {t('sites.actionBlockGuest')}
              </button>
            </div>
          )}
        </header>
        <main className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col gap-3">
            {messages.map((m) => {
              const mine = m.sender === 'owner';
              const text = m.plainText ?? (m.decryptError ? '[не удалось расшифровать]' : '…');
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${mine ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] rounded-tr-none' : 'bg-[var(--nova-surface)] text-[var(--nova-text-primary)] rounded-tl-none'}`}>
                    {text}
                    <Typography.Caption className="opacity-60 mt-1">{fmtTime(m.created_at)} {m.delivered_at ? <CheckCheck2 size={10} className="ml-1 inline" /> : <Clock size={10} className="ml-1 inline text-[#8c919d]" />}</Typography.Caption>
                  </div>
                </div>
              );
            })}
          </div>
          {!online && <div className="text-center py-4 text-[#8c919d] text-xs">{t('sites.ownerOffline')}</div>}
        </main>
        <form onSubmit={handleSend} className="p-4 border-t border-[var(--nova-border-strong)] bg-[var(--nova-canvas)] shrink-0">
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('sites.typeMessage')}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm"
              disabled={!online}
            />
            <button type="submit" disabled={!input.trim() || sending || !online} className="px-4 py-2.5 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-on-accent)] text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90">
              {t('common.send') || 'Send'}
            </button>
          </div>
        </form>
      </div>
      {wizardOpen && wizardContent}
      {closeConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setCloseConfirm(false)}>
          <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-[var(--nova-text-primary)]">{t('sites.confirmCloseTitle')}</h3>
            <p className="text-[var(--nova-text-tertiary)] text-xs">{t('sites.confirmCloseBody')}</p>
            <div className="flex gap-2">
              <button onClick={() => setCloseConfirm(false)} className="px-4 py-2 rounded-lg text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-primary)] text-xs">{t('common.cancel')}</button>
              <button onClick={doCloseThread} disabled={mutating} className="px-4 py-2 rounded-lg bg-[var(--nova-danger-soft)] border border-[var(--nova-danger)] text-[var(--nova-danger)] text-xs font-semibold disabled:opacity-50">{t('sites.actionCloseThread')}</button>
            </div>
          </div>
        </div>
      )}
      {blockConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setBlockConfirm(false)}>
          <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-[var(--nova-text-primary)]">{t('sites.confirmBlockTitle')}</h3>
            <p className="text-[var(--nova-text-tertiary)] text-xs">{t('sites.confirmBlockBody')}</p>
            <div className="flex gap-2">
              <button onClick={() => setBlockConfirm(false)} className="px-4 py-2 rounded-lg text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-primary)] text-xs">{t('common.cancel')}</button>
              <button onClick={doBlockGuest} disabled={mutating} className="px-4 py-2 rounded-lg bg-[var(--nova-danger-soft)] border border-[var(--nova-danger)] text-[var(--nova-danger)] text-xs font-semibold disabled:opacity-50">{t('sites.actionBlockGuest')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}






















