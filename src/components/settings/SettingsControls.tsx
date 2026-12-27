import React from 'react';
import type { PrivacyScope } from '../../lib/social/socialPrivacy';
import type { NotificationLevel } from '../../lib/notifications/notificationPrefs';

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
    className="nova-settings-toggle-row w-full min-w-0 min-h-11 flex items-center justify-between gap-3 py-2 px-2 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group cursor-pointer"
  >
    <span className="min-w-0 whitespace-normal break-words leading-tight text-[13px] text-[var(--nova-text-primary)] group-hover:text-[var(--nova-text-primary)] transition">{label}</span>
    <span
      className={`relative w-9 h-5 shrink-0 rounded-full transition-colors duration-200 flex items-center px-0.5 ${
        enabled ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'
      }`}
    >
      <span
        className={`w-4 h-4 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${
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
  const scopes: { value: PrivacyScope; label: string }[] = [
    { value: 'everyone', label: 'Everyone' },
    { value: 'contacts', label: 'My Contacts' },
    { value: 'nobody', label: 'Nobody' },
  ];

  return (
    <div data-testid="privacy-scope-selector" className="nova-settings-choice-grid grid w-full min-w-0 grid-cols-3 gap-1 sm:flex sm:w-auto sm:shrink-0">
      {scopes.map((scope) => (
        <button
          key={scope.value}
          type="button"
          onClick={() => onChange(scope.value)}
          className={`min-h-11 min-w-0 px-1 py-2 text-[11px] sm:px-3 sm:text-xs rounded-lg font-medium whitespace-normal break-words text-center leading-tight transition cursor-pointer ${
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
  const levels: { value: NotificationLevel; label: string }[] = [
    { value: 'all', label: 'All Messages' },
    { value: 'mentions', label: 'Mentions Only' },
    { value: 'none', label: 'None' },
  ];

  return (
    <div data-testid="notification-level-selector" className="nova-settings-choice-grid grid w-full min-w-0 grid-cols-3 gap-1 sm:flex sm:w-auto sm:shrink-0">
      {levels.map((level) => (
        <button
          key={level.value}
          type="button"
          onClick={() => onChange(level.value)}
          className={`min-h-11 min-w-0 px-1 py-2 text-[11px] sm:px-3 sm:text-xs rounded-lg font-medium whitespace-normal break-words text-center leading-tight transition cursor-pointer ${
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
