import React, { useRef } from 'react';
import { IconCopy as Copy } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';
import type { RelaySettings } from '../../components/AnonymousMessengerScreen';

interface AdvancedSettingsProps {
  advancedOpen: boolean;
  setAdvancedOpen: (open: boolean) => void;
  settingsForm: RelaySettings;
  setSettingsForm: React.Dispatch<React.SetStateAction<RelaySettings>>;
  isBusy: boolean;
  relayCheck: { ok: boolean; message: string } | null;
  saveSettings: (event: React.FormEvent) => void;
  checkRelayConnection: () => Promise<void>;
  defaultRelayUrl: () => string;
  relayUrlInputRef: React.RefObject<HTMLInputElement>;
  advancedSettingsRef: React.RefObject<HTMLDetailsElement>;
  advancedSummaryRef: React.RefObject<HTMLElement>;
  localModePanelRef: React.RefObject<HTMLDivElement>;
  t: TFunction<'translation', undefined>;
}

export const AdvancedSettings: React.FC<AdvancedSettingsProps> = ({
  advancedOpen,
  setAdvancedOpen,
  settingsForm,
  setSettingsForm,
  isBusy,
  relayCheck,
  saveSettings,
  checkRelayConnection,
  defaultRelayUrl,
  relayUrlInputRef,
  advancedSettingsRef,
  advancedSummaryRef,
  localModePanelRef,
  t,
}) => {
  const handleClose = () => {
    setAdvancedOpen(false);
    if (advancedSettingsRef.current) advancedSettingsRef.current.open = false;
    window.setTimeout(() => {
      const target = localModePanelRef.current ?? advancedSummaryRef.current;
      target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      target?.focus();
    }, 0);
  };

  return (
    <details
      ref={advancedSettingsRef}
      open={advancedOpen}
      onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
      className="rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-3"
    >
      <summary
        ref={advancedSummaryRef}
        className="min-h-6 cursor-pointer py-1 text-xs font-medium text-white/70"
      >
        {t('anonymous.advanced')}
      </summary>
      <form onSubmit={saveSettings} className="mt-3 space-y-2" hidden={!advancedOpen}>
        <p className="text-xs leading-relaxed text-white/50">{t('anonymous.advancedNote')}</p>
        <button
          type="button"
          onClick={() => {
            setSettingsForm((current: RelaySettings) => ({
              ...current,
              relayUrl: defaultRelayUrl(),
              extraRelays: '',
              proxyUrl: '',
              relayId: '',
              relayPublicKey: '',
              pushToken: '',
              tor: false,
            }));
          }}
          className="w-full rounded-xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 px-3 py-2 text-xs font-medium text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/20"
        >
          {t('anonymous.useDefaultRelay')}
        </button>
        {([
          ['relayUrl', t('anonymous.relayUrl'), 'https://relay.example'],
          ['extraRelays', t('anonymous.extraRelays'), 'https://relay2.example, https://relay3.example'],
          ['proxyUrl', t('anonymous.proxyUrl'), 'https://proxy.example'],
          ['relayId', t('anonymous.relayId'), 'relay-main'],
          ['relayPublicKey', t('anonymous.relayKey'), 'base64url X25519 key'],
          ['pushToken', t('anonymous.pushToken'), 'unifiedpush-endpoint-or-token'],
        ] as const).map(([field, label, placeholder]) => (
          <label key={field} className="block space-y-1 text-xs text-white/60">
            <span>{label}</span>
            <input
              ref={field === 'relayUrl' ? { current: null } : undefined}
              value={String(settingsForm[field as keyof typeof settingsForm])}
                onChange={(event) => {
                  setSettingsForm((current: RelaySettings) => ({ ...current, [field]: event.target.value }));
                }}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-black/30 rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/40 transition-all duration-200 focus:outline-none"
            />
          </label>
        ))}
        <Typography.Caption className="leading-relaxed text-white/45">{t('anonymous.pushTokenHint')}</Typography.Caption>
        <label className="flex items-center gap-2 text-xs text-white/60">
          <input
            type="checkbox"
            checked={settingsForm.tor}
            onChange={(event) => {
              setSettingsForm((current: RelaySettings) => ({ ...current, tor: event.target.checked }));
            }}
            className="h-4 w-4 rounded border-white/20 bg-black/30"
          />
          <span>{t('anonymous.torRouting')}</span>
        </label>
        <Typography.Caption className="leading-relaxed text-white/45">{t('anonymous.torHint')}</Typography.Caption>
        <button
          type="button"
          onClick={() => void checkRelayConnection()}
          disabled={isBusy}
          className="w-full rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10 disabled:opacity-50"
        >
          {isBusy ? t('anonymous.checkingRelay') : t('anonymous.checkRelay')}
        </button>
        {relayCheck && (
          <p
            role="status"
            className={`break-words text-xs ${relayCheck.ok ? 'text-emerald-300' : 'text-red-300'}`}
          >
            {relayCheck.message}
          </p>
        )}
        <button
          type="submit"
          disabled={isBusy}
          className="w-full rounded-xl bg-white/10 px-3 py-2 text-sm font-medium hover:bg-white/15 disabled:opacity-50"
        >
          {t('anonymous.saveSettings')}
        </button>
        <button
          type="button"
          onClick={handleClose}
          className="w-full rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-white/60 hover:bg-white/5"
        >
          {t('anonymous.closeSettings')}
        </button>
      </form>
    </details>
  );
};

function handleClose() {
  // This is a placeholder - the actual close logic is in the component
}