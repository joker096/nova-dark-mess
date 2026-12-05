import React from 'react';
import { NovaModal, Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface ContactEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactDraft: {
    name: string;
    nickname: string;
    phone: string;
  };
  setContactDraft: React.Dispatch<React.SetStateAction<{ name: string; nickname: string; phone: string }>>;
  onSave: () => void;
  t: TFunction<'translation', undefined>;
}

export const ContactEditModal: React.FC<ContactEditModalProps> = ({
  isOpen,
  onClose,
  contactDraft,
  setContactDraft,
  onSave,
  t,
}) => {
  return (
    <NovaModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('profile.editContact')}
      maxWidth="sm"
    >
      <div className="space-y-4">
        <label htmlFor="contact-edit-name" className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('profile.name')}</span>
          <input
            id="contact-edit-name"
            value={contactDraft.name}
            onChange={(e) => setContactDraft((prev) => ({ ...prev, name: e.target.value }))}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
          />
        </label>
        <label htmlFor="contact-edit-nickname" className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('profile.nickname')}</span>
          <input
            id="contact-edit-nickname"
            value={contactDraft.nickname}
            onChange={(e) => setContactDraft((prev) => ({ ...prev, nickname: e.target.value }))}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
          />
        </label>
        <label htmlFor="contact-edit-phone" className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('profile.phone')}</span>
          <input
            id="contact-edit-phone"
            value={contactDraft.phone}
            onChange={(e) => setContactDraft((prev) => ({ ...prev, phone: e.target.value }))}
            inputMode="tel"
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
          />
        </label>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className="flex-1 min-h-[44px] rounded-xl bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] text-sm font-semibold hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer">
            {t('common.cancel')}
          </button>
          <button type="button" onClick={onSave} className="flex-1 min-h-[44px] rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-sm font-semibold hover:opacity-90 transition cursor-pointer">
            {t('common.save')}
          </button>
        </div>
      </div>
    </NovaModal>
  );
};