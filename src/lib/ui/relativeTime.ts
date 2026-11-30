import { useLanguage } from '../../context/LanguageContext';
import { TFunction } from 'i18next';

/**
 * Format a timestamp as a relative time string (e.g., "2 min ago", "Yesterday 10:35", "Oct 28 14:20")
 * Uses the current language for localization.
 */
export function formatRelativeTime(timestamp: number, t: TFunction): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  const date = new Date(timestamp);
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Less than 1 minute
  if (diffSec < 60) {
    return t('relativeTime.justNow', { defaultValue: 'Just now' });
  }

  // Less than 1 hour
  if (diffMin < 60) {
    return t('relativeTime.minutesAgo', { count: diffMin });
  }

  // Less than 24 hours - show "X hours ago"
  if (diffHour < 24) {
    return t('relativeTime.hoursAgo', { count: diffHour });
  }

  // Yesterday
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const msgDate = new Date(timestamp);
  msgDate.setHours(0, 0, 0, 0);

  if (msgDate.getTime() === yesterday.getTime()) {
    return `${t('relativeTime.yesterday', { defaultValue: 'Yesterday' })} ${timeStr}`;
  }

  // Within the last week - show day name
  if (diffDay < 7) {
    const dayNames = [
      t('relativeTime.sunday', { defaultValue: 'Sun' }),
      t('relativeTime.monday', { defaultValue: 'Mon' }),
      t('relativeTime.tuesday', { defaultValue: 'Tue' }),
      t('relativeTime.wednesday', { defaultValue: 'Wed' }),
      t('relativeTime.thursday', { defaultValue: 'Thu' }),
      t('relativeTime.friday', { defaultValue: 'Fri' }),
      t('relativeTime.saturday', { defaultValue: 'Sat' }),
    ];
    return `${dayNames[date.getDay()]} ${timeStr}`;
  }

  // Older - show date
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${timeStr}`;
}

/**
 * Hook version for use in React components
 */
export function useRelativeTime(): (timestamp: number) => string {
  const { t } = useLanguage();
  return (timestamp: number) => formatRelativeTime(timestamp, t);
}