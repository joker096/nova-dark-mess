/**
 * Mess&Anger — Sites feature.
 * Single screen managing three views: sites list → threads → chat.
 * E2EE via X25519 (same as widget). Site private key stored in localStorage.
 */

import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAccount } from '../../hooks/useAccount';
import { ArrowLeft, Plus, Lock, ShieldAlert, CheckCheck, Clock, MessageSquare } from 'lucide-react';
import {
  fetchSites, createSite, fetchThreads, fetchMessages, sendMessage, connectWs, subscribeSites,
  type Site, type Thread, type Message,
} from './sitesApi';
import { x25519 } from '@noble/curves/ed25519.js';

function b64u(bytes: Uint8Array): string {
  return btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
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
  wizardForm: { name: string; domains: string; greeting: string; color: string; language: string; position: string },
  setWizardForm: (f: { name: string; domains: string; greeting: string; color: string; language: string; position: string }) => void,
  onClose: () => void,
  onSubmit: (e: React.FormEvent) => void,
  t: any
) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
    <div className="w-full max-w-md bg-[#151621] border border-white/15 rounded-3xl shadow-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
      {step === 1 ? (
        <>
          <h2 className="font-semibold text-white text-lg">{t('sites.wizard.title')}</h2>
          <form onSubmit={onSubmit} className="mt-4 space-y-3">
            <div>
              <label className="text-[11px] text-[#8c919d] block mb-1">{t('sites.wizard.name')}</label>
              <input value={wizardForm.name} onChange={(e) => setWizardForm({ ...wizardForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm" />
            </div>
            <div>
              <label className="text-[11px] text-[#8c919d] block mb-1">{t('sites.wizard.domains')}</label>
              <input value={wizardForm.domains} onChange={(e) => setWizardForm({ ...wizardForm, domains: e.target.value })} placeholder="http://localhost:3000, https://example.com" className="w-full px-3 py-2 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm" />
              <p className="text-[10px] text-[#8c919d] mt-1">{t('sites.wizard.domainsHint')}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-[#8c919d] block mb-1">{t('sites.wizard.color')}</label>
                <input type="color" value={wizardForm.color} onChange={(e) => setWizardForm({ ...wizardForm, color: e.target.value })} className="w-full h-10 rounded-lg border-none bg-transparent cursor-pointer" />
              </div>
              <div>
                <label className="text-[11px] text-[#8c919d] block mb-1">{t('sites.wizard.language')}</label>
                <select value={wizardForm.language} onChange={(e) => setWizardForm({ ...wizardForm, language: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm">
                  <option value="en">English</option>
                  <option value="ru">Русский</option>
                </select>
              </div>
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-[#8c919d] hover:text-white text-sm">{t('common.cancel')}</button>
              <button type="submit" disabled={!wizardForm.name.trim()} className="px-4 py-2 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] text-white text-xs font-semibold disabled:opacity-50">{t('sites.wizard.create')}</button>
            </div>
          </form>
        </>
      ) : (
        <>
          <h2 className="font-semibold text-white text-lg">{t('sites.wizard.created')}</h2>
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[#8c919d] text-xs">{t('sites.wizard.siteId')}:</span>
              <code className="text-xs text-[#8c919d] truncate">{wizardSite?.site_id}</code>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#8c919d] text-xs">{t('sites.wizard.pubkey')}:</span>
              <code className="text-xs text-[#8c919d] truncate">{wizardSite?.site_pubkey}</code>
            </div>
          </div>
          <div className="mt-3">
            <label className="text-[11px] text-[#8c919d] block mb-1">{t('sites.wizard.snippet')}</label>
            <div className="flex gap-2">
              <input value={wizardSite?.snippet} readOnly className="flex-1 px-3 py-2 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white text-xs focus:outline-none" />
              <button onClick={() => { navigator.clipboard.writeText(wizardSite?.snippet || ''); }} className="px-4 py-2 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] text-white text-xs font-semibold">{t('common.copy')}</button>
            </div>
          </div>
          <button onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white text-xs font-semibold hover:bg-white/[0.1]">{t('common.close')}</button>
        </>
      )}
    </div>
  </div>
);

export default function SitesScreen({
  onBack,
}: { onBack: () => void }) {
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
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [wizardForm, setWizardForm] = useState({
    name: '', domains: '', greeting: 'Hello! How can I help?', color: '#007aff', language: 'en', position: 'bottom-right',
  });
  const [wizardSite, setWizardSite] = useState<{ site_id: string; site_pubkey: string; snippet: string } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const sitePrivKeyRef = useRef<Uint8Array | null>(null);

  /* ───── load sites ───── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const list = await fetchSites();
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
    if (!selectedSite) { setThreads([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchThreads(selectedSite.id);
        if (!cancelled) setThreads(list);
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [selectedSite]);

  /* ───── messages + WS for selected thread ───── */
  useEffect(() => {
    if (!selectedThread) { setMessages([]); sitePrivKeyRef.current = null; return; }
    let cancelled = false;
    const load = async () => {
      try {
        const list = await fetchMessages(selectedThread.id);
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
        const stored = localStorage.getItem('mwa_site_priv_' + selectedSite!.id);
        if (stored && !sitePrivKeyRef.current) sitePrivKeyRef.current = fromB64u(stored);
      } catch {}
    };
    load();

    const token = (import.meta.env.VITE_SITE_OWNER_TOKEN || 'dev-token-123');
    const ws = connectWs(token, (data) => {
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

  /* ───── crypto ───── */
  async function ensureSiteKey(site: Site): Promise<Uint8Array> {
    if (sitePrivKeyRef.current) return sitePrivKeyRef.current;
    const stored = localStorage.getItem('mwa_site_priv_' + site.id);
    if (stored) {
      sitePrivKeyRef.current = fromB64u(stored);
      return sitePrivKeyRef.current;
    }
    const pair = x25519.utils.randomSecretKey();
    sitePrivKeyRef.current = pair;
    try { localStorage.setItem('mwa_site_priv_' + site.id, b64u(pair)); } catch {}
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
        settings: { color: wizardForm.color, greeting: wizardForm.greeting, language: wizardForm.language, position: wizardForm.position },
      });
      setWizardSite(created);
      setWizardStep(2);
    } catch (err: any) {
      setError(err.message || 'Failed to create site');
    }
  }

  const wizardContent = wizardModal(
    wizardStep, wizardSite, wizardForm, setWizardForm, closeWizard, handleWizardSubmit, t
  );

  /* ───── render ───── */
  if (view === 'sites') {
    return (
      <>
        <div className="h-full flex flex-col bg-[#0c0d11] text-white">
          <header className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06] shrink-0">
            <button onClick={onBack} className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.08]">
              <ArrowLeft size={18} />
            </button>
            <h1 className="font-semibold text-[15px]">{t('sites.title')}</h1>
          </header>
          <main className="flex-1 overflow-y-auto p-4">
            {loading && <div className="text-center py-10 text-[#8c919d] text-xs">{t('common.loading')}</div>}
            {error && <div className="p-4 rounded-xl bg-red/10 border border-red/30 text-red text-xs">{error}</div>}
            {!loading && !error && sites.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <Lock className="w-12 h-12 text-[#8c919d] mb-3" />
                <h3 className="font-semibold text-white mb-2">{t('sites.noSites')}</h3>
                <p className="text-[#8c919d] text-xs max-w-xs">{t('sites.noSitesDesc')}</p>
                <button onClick={openWizard} className="mt-4 px-4 py-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-white text-xs font-semibold hover:opacity-90">
                  {t('sites.connectSite')}
                </button>
              </div>
            )}
            {!loading && !error && sites.length > 0 && (
              <div className="space-y-2">
                {sites.map((site) => (
                  <button
                    key={site.id}
                    onClick={() => { setSelectedSite(site); setView('threads'); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-left transition"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white truncate">{site.name}</div>
                      <div className="text-[11px] text-[#8c919d] truncate">{site.domains.join(', ')}</div>
                    </div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  </button>
                ))}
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
        <div className="h-full flex flex-col bg-[#0c0d11] text-white">
          <header className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06] shrink-0">
            <button onClick={() => { setSelectedSite(null); setView('sites'); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.08]">
              <ArrowLeft size={18} />
            </button>
            <h1 className="font-semibold text-[15px] truncate flex-1">{selectedSite?.name}</h1>
            <button onClick={openWizard} className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.08]">
              <Plus size={16} />
            </button>
          </header>
          <main className="flex-1 overflow-y-auto p-4">
            {threads.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <MessageSquare className="w-12 h-12 text-[#8c919d] mb-3" />
                <h3 className="font-semibold text-white mb-2">{t('sites.noThreads')}</h3>
                <p className="text-[#8c919d] text-xs">{t('sites.noThreadsDesc')}</p>
              </div>
            )}
            <div className="space-y-2">
              {threads.map((th) => (
                <button
                  key={th.id}
                  onClick={() => { setSelectedThread(th); setView('chat'); }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-left transition"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-white truncate">{t('sites.guestChat', { site: selectedSite!.name })}</div>
                    <div className="text-[11px] text-[#8c919d] truncate">{fmtTime(th.last_message_at || th.created_at)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    {th.status === 'open' ? null : <Lock size={14} className="text-[#8c919d]" />}
                  </div>
                </button>
              ))}
            </div>
          </main>
        </div>
        {wizardOpen && wizardContent}
      </>
    );
  }

  /* view === 'chat' */
  return (
    <>
      <div className="h-full flex flex-col bg-[#090a0e] text-white">
        <header className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06] shrink-0">
          <button onClick={() => { setSelectedThread(null); setView('threads'); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.08]">
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-[15px] truncate">{t('sites.guestChat', { site: selectedSite!.name })}</div>
            <div className="text-[11px] text-[#8c919d]">{online ? t('sites.online') : t('sites.offline')}</div>
          </div>
          {!online && <ShieldAlert className="w-5 h-5 text-[#8c919d]" />}
        </header>
        <main className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col gap-3">
            {messages.map((m) => {
              const mine = m.sender === 'owner';
              const text = m.plainText ?? (m.decryptError ? '[не удалось расшифровать]' : '…');
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${mine ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white rounded-tr-none' : 'bg-white/[0.08] text-white rounded-tl-none'}`}>
                    {text}
                    <div className="text-[10px] opacity-60 mt-1">{fmtTime(m.created_at)} {m.delivered_at ? <CheckCheck size={10} className="ml-1 inline" /> : <Clock size={10} className="ml-1 inline text-[#8c919d]" />}</div>
                  </div>
                </div>
              );
            })}
          </div>
          {!online && <div className="text-center py-4 text-[#8c919d] text-xs">{t('sites.ownerOffline')}</div>}
        </main>
        <form onSubmit={handleSend} className="p-4 border-t border-white/[0.06] bg-[#0c0d11] shrink-0">
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('sites.typeMessage')}
              className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/[0.1] text-white placeholder-[#8c919d] focus:outline-none focus:border-[var(--nova-accent-color,#ff4e18)] text-sm"
              disabled={!online}
            />
            <button type="submit" disabled={!input.trim() || sending || !online} className="px-4 py-2.5 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-white text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90">
              {t('common.send') || 'Send'}
            </button>
          </div>
        </form>
      </div>
      {wizardOpen && wizardContent}
    </>
  );
}
