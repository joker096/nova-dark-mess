import React, { useCallback, useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { useSecurity } from '../../../hooks/useSecurity';
import {
  SettingsSection,
  SettingsTile,
} from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import { IconInfoCircle as InfoIcon, IconCopy as CopyIcon, IconExternalLink as ExternalLinkIcon, IconGitBranch as GitBranchIcon, IconShieldCheck as ShieldCheckIcon, IconBug as BugIcon, IconHeart as HeartIcon, IconSparkles as SparklesIcon, IconChevronRight as ChevronRightIcon, IconRefresh as RefreshIcon, IconFingerprint as FingerprintIcon, IconLoader as LoaderIcon } from '@tabler/icons-react';

export const AboutTab = React.memo(function AboutTab() {
  const { t } = useLanguage();
  const { state: _state } = useSettings();
  const { identity } = useSecurity();
  const [aboutMsg, setAboutMsg] = useState<string | null>(null);
  const [updateState, setUpdateState] = useState<'idle' | 'checking' | 'update' | 'latest' | 'error'>('idle');

  const copyAppLink = useCallback(() => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setAboutMsg(t('about.copyAppLinkCopied'));
    } catch { /* noop */ }
  }, []);

  const copyFingerprint = useCallback(() => {
    const fp = identity?.fingerprint ?? '';
    if (!fp) return;
    try {
      navigator.clipboard.writeText(fp);
      setAboutMsg(t('about.fingerprintCopied'));
    } catch { /* noop */ }
  }, [identity]);

  const checkForUpdates = useCallback(async () => {
    setUpdateState('checking');
    // Simulate update check
    await new Promise((r) => setTimeout(r, 1500));
    // Mock: randomly show update available or latest
    if (Math.random() > 0.5) {
      setUpdateState('update');
      setAboutMsg(t('about.updateAvailable'));
    } else {
      setUpdateState('latest');
      setTimeout(() => setUpdateState('idle'), 2000);
    }
  }, []);

  const openGitHub = useCallback(() => {
    window.open('https://github.com/nova-messenger/nova-dark-messenger', '_blank', 'noopener,noreferrer');
  }, []);

  const openPrivacy = useCallback(() => {
    window.open('/privacy.html', '_blank', 'noopener,noreferrer');
  }, []);

  const openSecurity = useCallback(() => {
    window.open('/security.html', '_blank', 'noopener,noreferrer');
  }, []);

  const reportBug = useCallback(() => {
    window.open('https://github.com/nova-messenger/nova-dark-messenger/issues/new', '_blank', 'noopener,noreferrer');
  }, []);

  return (
    <>
      <SettingsSection
        title={t('settings.about')}
        icon={<InfoIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <div className="p-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] space-y-3">
              <div className="flex items-center gap-3">
                <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                <InfoIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <Typography.Label>{t('settings.version')}</Typography.Label>
                <Typography.Caption>{t('about.version', { version: '1.0.59' })}</Typography.Caption>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--nova-border-subtle)]">
              <button
                type="button"
                onClick={copyFingerprint}
                disabled={!identity?.fingerprint}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] hover:bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)] font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FingerprintIcon className="w-4 h-4" />
                <Typography.Body size="sm">{t('about.copyFingerprint')}</Typography.Body>
              </button>
              <button
                type="button"
                onClick={checkForUpdates}
                disabled={updateState === 'checking'}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] hover:bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)] font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updateState === 'checking' && <LoaderIcon className="w-4 h-4 animate-spin" />}
                {updateState !== 'checking' && <RefreshIcon className="w-4 h-4" />}
                <span>
                  {updateState === 'checking' ? t('about.checkingUpdates') :
                   updateState === 'update' ? t('about.updateAvailable') :
                   updateState === 'latest' ? t('about.latestVersion') :
                   t('about.checkUpdates')}
                </span>
              </button>
            </div>
          </div>
          <SettingsTile
            icon={<GitBranchIcon className="w-4 h-4" />}
            label={t('about.sourceCode')}
            description={t('about.sourceCodeDesc')}
            onClick={openGitHub}
            badge={<ExternalLinkIcon className="w-4 h-4" />}
            testId="settings-github"
          />
          <SettingsTile
            icon={<ShieldCheckIcon className="w-4 h-4" />}
            label={t('about.privacyPolicy')}
            description={t('about.privacyPolicyDesc')}
            onClick={openPrivacy}
            badge={<ExternalLinkIcon className="w-4 h-4" />}
            testId="settings-privacy"
          />
          <SettingsTile
            icon={<BugIcon className="w-4 h-4" />}
            label={t('about.reportBug')}
            description={t('about.reportBugDesc')}
            onClick={reportBug}
            badge={<ExternalLinkIcon className="w-4 h-4" />}
            testId="settings-report-bug"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('about.legalCompliance')}
        icon={<ShieldCheckIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<ShieldCheckIcon className="w-4 h-4" />}
            label={t('about.termsOfService')}
            description={t('about.termsOfServiceDesc')}
            onClick={() => window.open('/terms.html', '_blank', 'noopener,noreferrer')}
            badge={<ExternalLinkIcon className="w-4 h-4" />}
            testId="settings-terms"
          />
          <SettingsTile
            icon={<InfoIcon className="w-4 h-4" />}
            label={t('about.licenses')}
            description={t('about.licensesDesc')}
            onClick={() => window.open('/licenses.html', '_blank', 'noopener,noreferrer')}
            badge={<ExternalLinkIcon className="w-4 h-4" />}
            testId="settings-licenses"
          />
          <SettingsTile
            icon={<SecurityIcon className="w-4 h-4" />}
            label={t('about.security')}
            description={t('about.securityDesc')}
            onClick={openSecurity}
            badge={<ExternalLinkIcon className="w-4 h-4" />}
            testId="settings-security"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('about.community')}
        icon={<HeartIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<SparklesIcon className="w-4 h-4" />}
            label={t('about.discordCommunity')}
            description={t('about.discordCommunityDesc')}
            onClick={() => window.open('https://discord.gg/nova-messenger', '_blank', 'noopener,noreferrer')}
            badge={<ExternalLinkIcon className="w-4 h-4" />}
            testId="settings-discord"
          />
          <SettingsTile
            icon={<HeartIcon className="w-4 h-4" />}
            label={t('about.contribute')}
            description={t('about.contributeDesc')}
            onClick={() => window.open('https://github.com/nova-messenger/nova-dark-messenger/blob/main/CONTRIBUTING.md', '_blank', 'noopener,noreferrer')}
            badge={<ExternalLinkIcon className="w-4 h-4" />}
            testId="settings-contribute"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('about.appInfo')}
        icon={<InfoIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<CopyIcon className="w-4 h-4" />}
            label={t('about.copyAppLink')}
            description={t('about.copyAppLinkDesc')}
            onClick={copyAppLink}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-copy-link"
          />
          <div className="px-1 py-2 text-center border-t border-[var(--nova-border-subtle)]">
            <Typography.Caption>{t('about.appVersion', { version: '1.0.59' })}</Typography.Caption>
            <Typography.Caption className="mt-1">{t('about.builtWith')}</Typography.Caption>
            <Typography.Caption className="mt-1">{t('about.copyright')}</Typography.Caption>
          </div>
        </div>
      </SettingsSection>

      {aboutMsg && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color)]/50 text-[var(--nova-text-primary)] text-xs px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <SparklesIcon className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
          <span>{aboutMsg}</span>
        </div>
      )}
    </>
  );
});

import { IconShield as SecurityIcon } from '@tabler/icons-react';