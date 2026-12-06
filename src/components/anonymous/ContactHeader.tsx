import React from 'react';
import {
  IconPhone as Phone,
  IconVideo as Video,
  IconGift as Gift,
  IconBell as Bell,
  IconBellOff as BellOff,
  IconFlag as Flag,
  IconBlocks as Block,
  IconReport as Report,
} from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface ContactHeaderProps {
  selectedContact: any;
  selectedContactBlocked: boolean;
  selectedContactRateLimited: boolean;
  reportCategory: string;
  setReportCategory: (category: string) => void;
  isConfigured: boolean;
  isBusy: boolean;
  language: string;
  onStartCall: (mode: 'voice' | 'video') => void;
  onGiftPremium: () => void;
  onToggleBlock: () => void;
  onReport: () => void;
  onUnblockRateLimit: () => void;
  t: TFunction<'translation', undefined>;
}

export const ContactHeader: React.FC<ContactHeaderProps> = ({
  selectedContact,
  selectedContactBlocked,
  selectedContactRateLimited,
  reportCategory,
  setReportCategory,
  isConfigured,
  isBusy,
  language,
  onStartCall,
  onGiftPremium,
  onToggleBlock,
  onReport,
  onUnblockRateLimit,
  t,
}) => {
  if (!selectedContact) return null;

  const name = selectedContact.contact.peerInvite.displayName?.trim() || `Contact ${selectedContact.id.slice(-6)}`;

  return (
    <div className="space-y-2 border-b border-white/10 p-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onStartCall('voice')}
          disabled={isBusy || selectedContactBlocked || !isConfigured}
          title={language === 'ru' ? 'Аудиозвонок' : 'Voice call'}
          aria-label={language === 'ru' ? 'Аудиозвонок' : 'Voice call'}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-white/70 hover:bg-white/10 disabled:opacity-40"
        >
          <Phone className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onStartCall('video')}
          disabled={isBusy || selectedContactBlocked || !isConfigured}
          title={language === 'ru' ? 'Видеозвонок' : 'Video call'}
          aria-label={language === 'ru' ? 'Видеозвонок' : 'Video call'}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-white/70 hover:bg-white/10 disabled:opacity-40"
        >
          <Video className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onGiftPremium}
          disabled={isBusy || selectedContactBlocked || !isConfigured}
          className="flex items-center gap-1.5 rounded-xl border border-[var(--nova-accent-color)]/40 px-3 py-2 text-xs text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/10 disabled:opacity-40"
        >
          <Gift className="h-4 w-4" />
          {t('anonymous.giftPremium')}
        </button>
        <select
          aria-label={t('anonymous.reportCategory')}
          value={reportCategory}
          onChange={(event) => setReportCategory(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#181a22] px-2 py-2 text-xs text-white"
        >
          <option value="spam">{t('anonymous.reportCategorySpam')}</option>
          <option value="harassment">{t('anonymous.reportCategoryHarassment')}</option>
          <option value="illegal">{t('anonymous.reportCategoryIllegal')}</option>
        </select>
        <button
          type="button"
          onClick={onToggleBlock}
          className="rounded-xl border border-white/10 px-3 py-2 text-xs hover:bg-white/10"
        >
          {t(selectedContactBlocked ? 'anonymous.unblock' : 'anonymous.block')}
        </button>
        <button
          type="button"
          onClick={onReport}
          disabled={isBusy}
          className="rounded-xl border border-white/10 px-3 py-2 text-xs hover:bg-white/10 disabled:opacity-50"
        >
          {t('anonymous.report')}
        </button>
      </div>
      <Typography.Caption className="text-white/40">{t('anonymous.reportPrivacy')}</Typography.Caption>
    </div>
  );
};