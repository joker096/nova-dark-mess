import React from 'react';
import type { PrivacyScope } from '../../lib/social/socialPrivacy';
import type { NotificationLevel } from '../../lib/notifications/notificationPrefs';
import { useLanguage } from '../../context/LanguageContext';

export const SettingsSectionHeader: React.FC<{ icon: React.ReactNode; title: string; id?: string }> = ({ icon, title, id }) => (
  <div id={id} data-settings-section={id} data-testid="settings-section-header" className="nova-settings-section-header scroll-mt-16 flex min-w-0 items-start gap-2 px-1 pt-3 pb-1 first:pt-0">
    <div className="nova-settings-section-icon w-6 h-6 shrink-0 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
      {icon}
    </div>
    <span data-testid="settings-section-header-title" className="min-w-0 flex-1 whitespace-normal break-words text-[12px] font-semibold uppercase tracking-wider leading-tight text-[var(--nova-text-muted)]">{title}</span>
  </div>
);

export const SettingsToggleRow: React.FC<{ label: string; enabled: boolean; onToggle: () => void }> = ({
  label,
  enabled,
  onToggle,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    onClick={onToggle}
    className="nova-settings-toggle-row w-full min-w-0 min-h-11 flex items-center justify-between gap-3 py-1.5 px-2 rounded-[10px] hover:bg-[var(--nova-overlay-weak)] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] group cursor-pointer"
  >
    <span className="min-w-0 whitespace-normal break-words leading-tight text-[13px] text-[var(--nova-text-primary)] group-hover:text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none">{label}</span>
    <span
      className={`relative w-9 h-5 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none flex items-center px-0.5 ${
        enabled ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'
      }`}
    >
      <span
        className={`w-4 h-4 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 motion-reduce:transition-none ${
          enabled ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </span>
  </button>
);

export const PrivacyScopeSelector: React.FC<{ value: PrivacyScope; onChange: (v: PrivacyScope) => void }> = ({
  value,
  onChange,
}) => {
  const { t } = useLanguage();
  const scopes: { value: PrivacyScope; label: string }[] = [
    { value: 'everyone', label: t('settings.scopeEveryone') },
    { value: 'contacts', label: t('settings.scopeContacts') },
    { value: 'nobody', label: t('settings.scopeNobody') },
  ];

  return (
    <div data-testid="privacy-scope-selector" className="nova-settings-choice-grid grid w-full min-w-0 grid-cols-2 gap-1 sm:flex sm:w-auto sm:shrink-0">
      {scopes.map((scope) => (
        <button
          key={scope.value}
          type="button"
          onClick={() => onChange(scope.value)}
          aria-pressed={value === scope.value}
          className={`min-h-11 min-w-0 px-2 py-2 text-[11px] sm:px-3 sm:text-xs rounded-[8px] font-medium whitespace-normal text-center leading-tight transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] cursor-pointer ${
            scope.value === 'nobody' ? 'col-span-2 w-1/2 justify-self-center sm:col-span-1 sm:w-auto' : ''
          } ${
            value === scope.value
              ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] shadow-sm'
              : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
          }`}
        >
          {scope.label}
        </button>
      ))}
    </div>
  );
};

export const NotificationLevelSelector: React.FC<{ value: NotificationLevel; onChange: (v: NotificationLevel) => void }> = ({
  value,
  onChange,
}) => {
  const { t } = useLanguage();
  const levels: { value: NotificationLevel; label: string }[] = [
    { value: 'all', label: t('settings.notificationAll') },
    { value: 'mentions', label: t('settings.notificationMentions') },
    { value: 'none', label: t('settings.notificationNone') },
  ];

  return (
    <div data-testid="notification-level-selector" className="nova-settings-choice-grid grid w-full min-w-0 grid-cols-2 gap-1 sm:flex sm:w-auto sm:shrink-0">
      {levels.map((level) => (
        <button
          key={level.value}
          type="button"
          onClick={() => onChange(level.value)}
          aria-pressed={value === level.value}
          className={`min-h-11 min-w-0 px-2 py-2 text-[11px] sm:px-3 sm:text-xs rounded-[8px] font-medium whitespace-normal text-center leading-tight transition-colors duration-150 motion-reduce:transition-none cursor-pointer ${
            level.value === 'none' ? 'col-span-2 w-1/2 justify-self-center sm:col-span-1 sm:w-auto' : ''
          } ${
            value === level.value
              ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] shadow-sm'
              : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
          }`}
        >
          {level.label}
        </button>
      ))}
    </div>
  );
};
