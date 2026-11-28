import React from 'react';
import { IconInbox, IconSearch, IconUsers, IconWifiOff, IconMessage2, IconChannel, IconFolder, IconX, IconRefresh } from '@tabler/icons-react';

export type EmptyStateVariant = 'default' | 'search' | 'no-results' | 'no-connection' | 'no-chats' | 'no-contacts' | 'no-messages' | 'no-media' | 'no-channels' | 'no-folders' | 'no-bots';

interface EmptyStateProps {
  variant?: EmptyStateVariant;
  title?: string;
  description?: string;
  illustration?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
    icon?: React.ReactNode;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  fullScreen?: boolean;
}

const VARIANT_DEFAULTS: Record<EmptyStateVariant, {
  icon: React.ReactNode;
  titleKey: string;
  descKey: string;
}> = {
  default: { icon: <IconInbox className="w-12 h-12" />, titleKey: 'emptyState.default.title', descKey: 'emptyState.default.desc' },
  search: { icon: <IconSearch className="w-12 h-12" />, titleKey: 'emptyState.search.title', descKey: 'emptyState.search.desc' },
  'no-results': { icon: <IconSearch className="w-12 h-12" />, titleKey: 'emptyState.noResults.title', descKey: 'emptyState.noResults.desc' },
  'no-connection': { icon: <IconWifiOff className="w-12 h-12" />, titleKey: 'emptyState.noConnection.title', descKey: 'emptyState.noConnection.desc' },
  'no-chats': { icon: <IconMessage2 className="w-12 h-12" />, titleKey: 'emptyState.noChats.title', descKey: 'emptyState.noChats.desc' },
  'no-contacts': { icon: <IconUsers className="w-12 h-12" />, titleKey: 'emptyState.noContacts.title', descKey: 'emptyState.noContacts.desc' },
  'no-messages': { icon: <IconMessage2 className="w-12 h-12" />, titleKey: 'emptyState.noMessages.title', descKey: 'emptyState.noMessages.desc' },
  'no-media': { icon: <IconChannel className="w-12 h-12" />, titleKey: 'emptyState.noMedia.title', descKey: 'emptyState.noMedia.desc' },
  'no-channels': { icon: <IconChannel className="w-12 h-12" />, titleKey: 'emptyState.noChannels.title', descKey: 'emptyState.noChannels.desc' },
  'no-folders': { icon: <IconFolder className="w-12 h-12" />, titleKey: 'emptyState.noFolders.title', descKey: 'emptyState.noFolders.desc' },
  'no-bots': { icon: <IconInbox className="w-12 h-12" />, titleKey: 'emptyState.noBots.title', descKey: 'emptyState.noBots.desc' },
};

export function EmptyState({
  variant = 'default',
  title,
  description,
  illustration,
  action,
  secondaryAction,
  className = '',
  fullScreen = false,
}: EmptyStateProps) {
  const { t } = useLanguage();
  const defaults = VARIANT_DEFAULTS[variant];

  return (
    <div
      className={`
        flex flex-col items-center justify-center text-center px-6
        ${fullScreen ? 'fixed inset-0 z-40' : 'flex-1'}
        ${className}
      `}
      role="status"
      aria-live="polite"
    >
      <div className="nova-empty-state space-y-4 max-w-sm w-full">
        <div
          className="nova-empty-state-illustration flex items-center justify-center w-20 h-20 mx-auto rounded-2xl bg-[var(--nova-overlay-medium)] text-[var(--nova-text-tertiary)]"
          aria-hidden="true"
        >
          {illustration ?? defaults.icon}
        </div>

        <div className="space-y-1.5">
          <h3 className="nova-empty-state-title text-lg font-semibold text-[var(--nova-text-primary)]">
            {title ?? t(defaults.titleKey)}
          </h3>
          <p className="nova-empty-state-desc text-sm text-[var(--nova-text-secondary)]">
            {description ?? t(defaults.descKey)}
          </p>
        </div>

        {(action || secondaryAction) && (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-2 w-full">
            {action && (
              <button
                type="button"
                onClick={action.onClick}
                className={`
                  nova-empty-state-cta flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition
                  ${action.variant === 'secondary'
                    ? 'bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-strong)]'
                    : 'bg-[var(--nova-accent-color)] text-white hover:opacity-90'}
                `}
              >
                {action.icon}
                {action.label}
              </button>
            )}
            {secondaryAction && (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="px-4 py-2.5 rounded-xl font-medium text-sm text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition"
              >
                {secondaryAction.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyStateIllustration({ variant = 'default', className = '' }: { variant?: EmptyStateVariant; className?: string }) {
  const defaults = VARIANT_DEFAULTS[variant];
  return <div className={`w-20 h-20 mx-auto rounded-2xl bg-[var(--nova-overlay-medium)] text-[var(--nova-text-tertiary)] flex items-center justify-center ${className}`} aria-hidden="true">{defaults.icon}</div>;
}

import { useLanguage } from '../../context/LanguageContext';

export default EmptyState;