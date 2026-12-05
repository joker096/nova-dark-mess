import React from 'react';
import { IconKey as Key, IconLink as Link2, IconShieldCheck as ShieldCheck, IconPhone as Phone, IconQrcode as QrCode, IconCopy as Copy, IconCheck as Check, IconEdit as Edit, IconX as X } from '@tabler/icons-react';
import { NovaIconButton, Typography, TOUCH_TARGET } from '../../../lib/ui';
import { useFocusTrap } from '../../../lib/ui/useFocusTrap';
import { LazyMedia } from '../../../LazyMedia';
import { QRCode } from 'qrcode';
import type { TFunction } from 'i18next';
import type { ContactOverride } from '../../../lib/contacts/contactOverrides';

interface ContactDetailsCardProps {
  profile: {
    nickname: string;
    phone: string;
    name: string;
  };
  isOwnProfile: boolean;
  profileId: string;
  identity: any;
  p2pManager: any;
  ownHandle: string | null;
  linkedDeviceCount: number;
  safetyEmoji: string;
  editingField: 'nickname' | 'phone' | null;
  setEditingField: (field: 'nickname' | 'phone' | null) => void;
  fieldDraft: string;
  setFieldDraft: (value: string) => void;
  phoneRevealed: boolean;
  setPhoneRevealed: (value: boolean) => void;
  saveField: () => void;
  cancelEdit: () => void;
  openQr: () => void;
  copyToClipboard: (text: string, field: string, message?: string) => void;
  copiedField: string | null;
  setShowSafetyModal: (value: boolean) => void;
  setShowDeviceLinkModal: (value: boolean) => void;
  applyContactPatch: (patch: ContactOverride) => void;
  t: TFunction<'translation', undefined>;
}

export const ContactDetailsCard: React.FC<ContactDetailsCardProps> = ({
  profile,
  isOwnProfile,
  profileId,
  identity,
  p2pManager,
  ownHandle,
  linkedDeviceCount,
  safetyEmoji,
  editingField,
  setEditingField,
  fieldDraft,
  setFieldDraft,
  phoneRevealed,
  setPhoneRevealed,
  saveField,
  cancelEdit,
  openQr,
  copyToClipboard,
  copiedField,
  setShowSafetyModal,
  setShowDeviceLinkModal,
  applyContactPatch,
  t,
}) => {
  return (
    <div className="px-5 mb-4">
      <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] rounded-[20px] p-4 space-y-4 shadow-md shadow-black/50">
        <div className="h-[1px] bg-[var(--nova-overlay-weak)]" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color)] font-semibold text-sm shrink-0">@</div>
            <div>
              <p className="nova-caption text-[var(--nova-text-muted)] font-normal leading-tight">{t('profile.nickname')}</p>
              <p className="text-sm font-semibold text-[var(--nova-text-primary)] tracking-wide mt-0.5">{profile.nickname}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {editingField === 'nickname' ? (
              <>
                <input value={fieldDraft} onChange={(e) => setFieldDraft(e.target.value)} autoFocus className="w-32 px-2 py-1.5 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] nova-caption text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]" />
                <button onClick={saveField} className="p-1.5 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] hover:opacity-90 transition cursor-pointer" title={t('common.save')}>
                  <Check className="w-3 h-3" />
                </button>
                <button onClick={cancelEdit} className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer" title={t('common.cancel')}>
                  <X className="w-3 h-3" />
                </button>
              </>
            ) : (
              <>
                <button onClick={() => { setFieldDraft(profile.nickname); setEditingField('nickname'); }} className="p-2.5 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer" title={t('common.edit')}>
                  <Edit className="w-4 h-4" />
                </button>
                {isOwnProfile && identity?.fingerprint && (
                  <button onClick={openQr} className="p-2.5 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer" title={t('common.contact')}>
                    <QrCode className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {isOwnProfile && ownHandle && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color)] font-semibold text-sm shrink-0">@</div>
              <div>
                <p className="nova-caption text-[var(--nova-text-muted)] font-normal leading-tight">{t('profile.handle')}</p>
                <p className="text-sm font-semibold text-[var(--nova-text-primary)] tracking-wide mt-0.5 truncate max-w-[200px]">{ownHandle}</p>
              </div>
            </div>
            <button onClick={() => copyToClipboard(ownHandle, 'handle')} className="p-2.5 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer" title={t('common.copy')} aria-label={t('common.copy')}>
              {copiedField === 'handle' ? <Check className="w-4 h-4 text-[var(--nova-accent-color)]" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        )}

        {isOwnProfile && identity && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color)] font-semibold text-sm shrink-0">
                <Key className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <p className="nova-caption text-[var(--nova-text-muted)] font-normal leading-tight">{t('profile.cryptoId')}</p>
                <p className="text-sm font-semibold text-[var(--nova-text-primary)] tracking-wide mt-0.5 truncate max-w-[200px]">{"nova_pk_" + identity.fingerprint.slice(0, 8) + "..." + identity.fingerprint.slice(-8)}</p>
              </div>
            </div>
            <button onClick={() => copyToClipboard(identity.fingerprint, 'fingerprint')} className="p-2.5 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer" title={t('common.copy')} aria-label={t('common.copy')}>
              {copiedField === 'fingerprint' ? <Check className="w-4 h-4 text-[var(--nova-accent-color)]" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        )}

        {isOwnProfile && identity && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color)] font-semibold text-sm shrink-0">
                <Link2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <p className="nova-caption text-[var(--nova-text-muted)] font-normal leading-tight">{t('profile.linkedDevices')}</p>
                <p className="text-sm font-semibold text-[var(--nova-text-primary)] tracking-wide mt-0.5">
                  {1 + linkedDeviceCount === 1 ? t('profile.deviceOne') : t('profile.devicesMany', { count: 1 + linkedDeviceCount })}
                </p>
              </div>
            </div>
            <button onClick={() => setShowDeviceLinkModal(true)} className="min-h-[44px] px-3 py-2 rounded-xl bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)] text-xs font-semibold hover:bg-[var(--nova-accent-color)]/25 transition cursor-pointer" title={t('profile.linkDevice')} aria-label={t('profile.linkDevice')}>
              {t('profile.linkDevice')}
            </button>
          </div>
        )}

        {isOwnProfile && identity && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color)] font-semibold text-sm shrink-0">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <p className="nova-caption text-[var(--nova-text-muted)] font-normal leading-tight flex items-center gap-1">
                  {t('profile.safetyNumber')}
                  {!p2pManager && (
                    <span className="nova-caption font-bold text-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/10 px-2 py-0.5 rounded">DEMO</span>
                  )}
                </p>
                <p className="text-sm font-semibold text-[var(--nova-text-primary)] tracking-wide mt-0.5">{safetyEmoji}</p>
              </div>
            </div>
            <button onClick={() => setShowSafetyModal(true)} className="p-2.5 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer" title={t('profile.safetyNumber')} aria-label={t('profile.safetyNumber')}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7z" /></svg>
            </button>
          </div>
        )}

        <div className="h-[1px] bg-[var(--nova-overlay-weak)]" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] shrink-0">
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
            </div>
            <div>
              <p className="nova-caption text-[var(--nova-text-muted)] font-normal leading-tight">{t('profile.additionalPhone')}</p>
              <p className={`text-sm font-semibold tracking-wide mt-0.5 transition-all duration-200 ${phoneRevealed ? 'text-[var(--nova-text-secondary)]' : 'text-transparent bg-clip-text bg-gradient-to-r from-[var(--nova-overlay-strong)] via-[var(--nova-overlay-medium)] to-[var(--nova-overlay-strong)]'}`}
                onDoubleClick={() => {
                  if (profile.phone && profile.phone !== '—') {
                    setPhoneRevealed(!phoneRevealed);
                  }
                }}
                title={phoneRevealed ? 'Double-click to hide' : 'Double-click to reveal'}
              >
                {phoneRevealed ? profile.phone : profile.phone?.replace(/./g, '●') || '—'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {editingField === 'phone' ? (
              <>
                <input value={fieldDraft} onChange={(e) => setFieldDraft(e.target.value)} autoFocus inputMode="numeric" className="w-32 px-2 py-1.5 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] nova-caption text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]" />
                <button onClick={saveField} className="p-1.5 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] hover:opacity-90 transition cursor-pointer" title={t('common.save')}>
                  <Check className="w-3 h-3" />
                </button>
                <button onClick={cancelEdit} className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer" title={t('common.cancel')}>
                  <X className="w-3 h-3" />
                </button>
              </>
            ) : (
              <>
                <button onClick={() => { setFieldDraft(profile.phone || ''); setEditingField('phone'); }} className="p-2.5 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer" title={t('common.edit')}>
                  <Edit className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
        <div className="h-[1px] bg-[var(--nova-overlay-weak)]" />
      </div>
    </div>
  );
};