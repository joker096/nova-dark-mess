import React, { useState, useRef } from 'react';
import { Copy, Check, Palette, GitBranch, Terminal, FileCode2, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { sanitizeHtml } from '../lib/security/sanitize';
import { ScrollableRow } from '../lib/ui/ScrollableRow';
import { useFocusTrap } from '../lib/ui/useFocusTrap';

export const DesignTokensModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'repo' | 'tokens' | 'patch'>('repo');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const tokensTabRef = useRef<HTMLDivElement>(null);
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  const copyCode = (code: string, key: string) => {
    navigator.clipboard.writeText(code);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const tokens = [
    { label: 'Crimson — Default Accent', hex: '#9f1239', role: 'Canonical brand preset; dark highlight #f24646, light accent #881337' },
    { label: 'Sapphire — User Preset', hex: '#2C5EA8', role: 'Optional blue accent preset; light variant #234F91' },
    { label: 'Amethyst — User Preset', hex: '#7A4BB8', role: 'Optional violet accent preset; light variant #683CA3' },
    { label: 'Emerald — User Preset', hex: '#1E825E', role: 'Optional green accent preset; light variant #176E4E' },
    { label: 'Smoked Obsidian Canvas', hex: '#0c0a09', role: 'Canonical dark application canvas' },
    { label: 'Warm Ivory Canvas', hex: '#fafaf9', role: 'Canonical light application canvas' },
    { label: 'Graphite Surface', hex: '#1c1917', role: 'Dark cards and base content surfaces' },
    { label: 'Raised Graphite Surface', hex: '#292524', role: 'Dark elevated cards, inputs and composer surfaces' },
    { label: 'Porcelain Surface', hex: '#ffffff', role: 'Light cards and base content surfaces' },
    { label: 'Raised Ivory Surface', hex: '#f5f5f4', role: 'Light elevated cards, inputs and composer surfaces' },
    { label: 'Relay Utility Accent — Dark', hex: '#C7923E', role: 'Amber transport/relay state; light-theme variant #966619. Independent from brand presets' },
    { label: 'Relay Utility Accent — Light', hex: '#966619', role: 'Accessible light-theme transport/relay tone; independent from brand presets' },
  ];
  // Specific replacement for joker096/neumorphic-ui/src/styles/messenger.css
  const repoMessengerCssReplacement = `/* ==========================================================================
   Mess&Anger Obsidian Glass & Burgundy Theme Override for joker096/neumorphic-ui
   File: src/styles/messenger.css
   ========================================================================== */

/* 1. Обновите блок переменных в начале src/styles/messenger.css: */
[data-theme="dark"] {
  --msg-bg-main: #0c0a09;
  --msg-bg-secondary: #1c1917;
  --msg-bg-panel: rgba(41, 37, 36, 0.94);
  --msg-bg-panel-hover: rgba(56, 49, 47, 0.95);
  --msg-bg-input: #292524;
  --msg-bg-composer: rgba(41, 37, 36, 0.94);
  --msg-glass-blur: 8px;
  --msg-glass-saturate: 120%;
  --msg-border: rgba(255, 255, 255, 0.07);
  --msg-border-soft: rgba(255, 255, 255, 0.04);
  --msg-border-hover: rgba(255, 255, 255, 0.16);
  --msg-ring: rgba(136, 19, 55, 0.3);
  --msg-text-primary: #ffffff;
  --msg-text-secondary: #d6d3d1;
  --msg-text-muted: #a8a29e;
  --msg-accent: #881337;
  --msg-accent-dark: #9f1239;
  --msg-accent-soft: rgba(136, 19, 55, 0.16);
  --msg-on-accent: #ffffff;
  --msg-unread: #881337;
  --msg-radius-sm: 4px;
  --msg-radius-md: 8px;
  --msg-radius-lg: 10px;
  --msg-radius-xl: 14px;
  --msg-radius-msg: 12px;
  --msg-radius-msg-tail-out: 4px;
  --msg-radius-msg-tail-in: 4px;
}

/* 2. Замените стили .message и .message.outgoing: */
.message {
  align-self: flex-start;
  max-width: 82%;
  box-sizing: border-box;
  padding: 12px 16px;
  font-size: 14.5px;
  line-height: 1.45;
  color: #f5f5f4;
  background: #292524;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px 12px 12px 4px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
}

.message.outgoing {
  align-self: flex-end;
  background: linear-gradient(135deg, #b61b45 0%, #9f1239 100%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 12px 12px 4px 12px;
  color: #ffffff;
  box-shadow: 0 6px 20px rgba(136, 19, 55, 0.28);
}

.message.outgoing .message-meta {
  color: rgba(255, 255, 255, 0.85);
}`;

  // Specific replacement for joker096/neumorphic-ui/src/styles/tokens.css
  const repoTokensReplacement = `/* ==========================================================================
   Mess&Anger Typography & Palette Overrides for joker096/neumorphic-ui
   File: src/styles/tokens.css
   ========================================================================== */

:root {
  /* Замена устаревших шрифтов Libre Caslon / Karla на современный гротеск */
  --font-family-display: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-family-body: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-weight-display: 700;
  --font-weight-body-regular: 400;
  --font-weight-body-medium: 500;
  --font-weight-body-semibold: 600;

  /* Убираем тяжелые неоморфные тени */
  --neo-shadow-out: 0 4px 16px rgba(0, 0, 0, 0.4);
  --neo-shadow-in: none;
  --neo-shadow-inset: none;
}

[data-theme="dark"] {
  --bg-primary: #0c0a09;
  --bg-secondary: #1c1917;
  --bg-tertiary: #292524;
  --bg-elevated: #292524;
  --text-primary: #f5f5f4;
  --text-secondary: #d6d3d1;
  --text-tertiary: #a8a29e;
  --border-color: rgba(255, 255, 255, 0.06);
  --accent: #9f1239;
  --accent-rgb: 159, 18, 57;
  --accent-soft: rgba(159, 18, 57, 0.15);
  --accent2: #C7923E;
  --story-ring-unseen: #9f1239;
  --story-ring-seen: #57534e;
}`;

  const gitPatchSnippet = `diff --git a/src/styles/tokens.css b/src/styles/tokens.css
--- a/src/styles/tokens.css
+++ b/src/styles/tokens.css
@@ -2,4 +2,4 @@
-:root {
-  --font-family-display: "Libre Caslon Text", serif;
-  --font-family-body: "Karla", sans-serif;
+:root {
+  --font-family-display: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
+  --font-family-body: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
@@ -182,10 +182,10 @@
 [data-theme="dark"] {
-  --bg-primary: #1a1a1a;
-  --bg-secondary: #222222;
-  --accent: #f97316;
+  --bg-primary: #0c0a09;
+  --bg-secondary: #1c1917;
+  --bg-elevated: #292524;
+  --accent: #9f1239;
   --border-color: rgba(255, 255, 255, 0.06);
 }
diff --git a/src/styles/messenger.css b/src/styles/messenger.css
--- a/src/styles/messenger.css
+++ b/src/styles/messenger.css
@@ -22,8 +22,8 @@
 [data-theme="dark"] {
-  --msg-bg-main: #1a1a1a;
-  --msg-bg-input: rgba(255, 255, 255, 0.08);
-  --msg-accent: #f97316;
+  --msg-bg-main: #0c0a09;
+  --msg-bg-input: #292524;
+  --msg-accent: #881337;
-  --msg-radius-msg: 22px;
+  --msg-radius-msg: 12px;
 }`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 animate-in fade-in">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('designTokens.subtitle')}
        className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="p-5 border-b border-[var(--nova-border-subtle)] flex items-center justify-between bg-[var(--nova-surface)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--nova-accent-color)] flex items-center justify-center text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-bold text-[var(--nova-text-primary)] flex items-center gap-2">
                <span>{t('designTokens.subtitle')}</span>
                <span className="text-[10px] font-mono bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] px-2 py-0.5 rounded-full border border-[var(--nova-accent-color)]/40">
                  {t('designTokens.readyToApply')}
                </span>
              </h2>
              <p className="text-xs text-[var(--nova-text-secondary)]">
                {t('designTokens.description')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] flex items-center justify-center text-sm transition"
            aria-label={t('common.close')}
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <ScrollableRow ref={tokensTabRef} wheelScroll={true} gap="2" data-testid="tokens-tabs" className="px-5 pt-3 pb-2 border-b border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]">
          <button
            onClick={() => setActiveTab('repo')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'repo'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/25'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>{t('designTokens.tabRepo')}</span>
          </button>

          <button
            onClick={() => setActiveTab('patch')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'patch'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/25'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>{t('designTokens.tabPatch')}</span>
          </button>

          <button
            onClick={() => setActiveTab('tokens')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'tokens'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/25'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{t('designTokens.tabTokens')}</span>
          </button>
        </ScrollableRow>

        {/* Scrollable Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6">
          {activeTab === 'repo' && (
            <div className="space-y-6">
              <div className="p-4 bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-2xl flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] flex items-center justify-center shrink-0 mt-0.5">
                  <FileCode2 className="w-4 h-4" />
                </div>
                <div className="text-xs text-[var(--nova-text-muted)] space-y-1">
                  <p className="font-semibold text-[var(--nova-text-primary)] text-sm">{t('designTokens.architectureTitle')}</p>
                  <p dangerouslySetInnerHTML={{ __html: sanitizeHtml(t('designTokens.architectureDesc'), { allowTags: true }) }} />
                  <p>{t('designTokens.architectureDesc2')}</p>
                </div>
              </div>

              {/* Step 1: src/styles/messenger.css */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-[var(--nova-text-primary)] uppercase tracking-wider flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-[11px] flex items-center justify-center">1</span>
                    <span>{t('designTokens.step1Title')}</span>
                  </h3>
                  <button
                    onClick={() => copyCode(repoMessengerCssReplacement, 'msg-css')}
                    className="flex items-center gap-1.5 px-3 py-1 bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-xs text-[var(--nova-text-primary)] rounded-lg transition"
                  >
                    {copiedKey === 'msg-css' ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'msg-css' ? t('designTokens.copied') : t('designTokens.copyCode')}</span>
                  </button>
                </div>
                <pre className="bg-[var(--nova-canvas)] p-4 rounded-2xl border border-[var(--nova-border-subtle)] text-[11px] text-[var(--nova-text-muted)] overflow-x-auto font-mono">
                  <code>{repoMessengerCssReplacement}</code>
                </pre>
              </div>

              {/* Step 2: src/styles/tokens.css */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-[var(--nova-text-primary)] uppercase tracking-wider flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-[11px] flex items-center justify-center">2</span>
                    <span>{t('designTokens.step2Title')}</span>
                  </h3>
                  <button
                    onClick={() => copyCode(repoTokensReplacement, 'tokens-css')}
                    className="flex items-center gap-1.5 px-3 py-1 bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-xs text-[var(--nova-text-primary)] rounded-lg transition"
                  >
                    {copiedKey === 'tokens-css' ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'tokens-css' ? t('designTokens.copied') : t('designTokens.copyCode')}</span>
                  </button>
                </div>
                <pre className="bg-[var(--nova-canvas)] p-4 rounded-2xl border border-[var(--nova-border-subtle)] text-[11px] text-[var(--nova-text-muted)] overflow-x-auto font-mono">
                  <code>{repoTokensReplacement}</code>
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'patch' && (
            <div className="space-y-4">
              <div className="text-xs text-[var(--nova-text-muted)]">
                <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(t('designTokens.patchInstruction'), { allowTags: true }) }} />
                <div className="my-2 p-2.5 bg-[var(--nova-canvas)] rounded-xl font-mono text-[var(--nova-text-primary)] flex items-center justify-between border border-[var(--nova-border-subtle)]">
                  <code>git apply nova.patch</code>
                  <button
                    onClick={() => copyCode('git apply nova.patch', 'cmd')}
                    className="text-xs text-[var(--nova-accent-color)] hover:underline"
                  >
                    {copiedKey === 'cmd' ? t('designTokens.copied') : t('designTokens.copy')}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-[var(--nova-text-primary)]">{t('designTokens.patchContent')}</span>
                <button
                  onClick={() => copyCode(gitPatchSnippet, 'patch-file')}
                  className="flex items-center gap-1.5 px-3 py-1 bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-xs text-[var(--nova-text-primary)] rounded-lg transition"
                >
                    {copiedKey === 'patch-file' ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'patch-file' ? t('designTokens.copied') : t('designTokens.copyPatch')}</span>
                </button>
              </div>
              <pre className="bg-[var(--nova-canvas)] p-4 rounded-2xl border border-[var(--nova-border-subtle)] text-[11px] text-[var(--nova-text-muted)] overflow-x-auto font-mono">
                <code>{gitPatchSnippet}</code>
              </pre>
            </div>
          )}

          {activeTab === 'tokens' && (
            <div className="space-y-6">
              {/* Color Palette */}
              <div>
                <h3 className="text-xs font-bold text-[var(--nova-text-primary)] uppercase tracking-wider mb-3">
                  {t('designTokens.tokensTitle')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {tokens.map((tok, i) => (
                    <div
                      key={i}
                      className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] p-3 rounded-2xl flex flex-col justify-between"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div
                          className="w-8 h-8 rounded-xl border border-[var(--nova-border-subtle)] shadow-sm shrink-0"
                          style={{ backgroundColor: tok.hex }}
                        />
                        <div>
                          <div className="text-xs font-semibold text-[var(--nova-text-primary)]">{tok.label}</div>
                          <div className="text-[11px] font-mono text-[var(--nova-accent-color)]">{tok.hex}</div>
                        </div>
                      </div>
                      <p className="text-[11px] text-[var(--nova-text-muted)] leading-tight">{tok.role}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--nova-border-subtle)] flex items-center justify-between bg-[var(--nova-surface)]">
          <span className="text-xs text-[var(--nova-text-secondary)]">
            {t('designTokens.footerNote')}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[var(--nova-accent-color)] hover:bg-[var(--nova-action-color-hover)] text-[var(--nova-on-accent)] font-semibold text-xs transition cursor-pointer"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
