import React, { useState } from 'react';
import { Check, Copy, ShieldCheck, Share2 } from 'lucide-react';
import { NovaModal } from '../lib/ui/NovaModal';
import { useLanguage } from '../context/LanguageContext';
import { createInviteUrl } from '../lib/deeplinks';

interface ContactShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactName: string;
  contactId: string;
  onShared?: (contactId: string) => void;
}

/** One action, one universal link. Opening it adds this identity to the receiver's chats. */
export const ContactShareModal: React.FC<ContactShareModalProps> = ({
  isOpen,
  onClose,
  contactId,
  contactName,
  onShared,
}) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const canonicalContactId = /^nova_pk_[0-9a-f]{16}$/i.test(contactId) ? contactId.toLowerCase() : null;
  const inviteUrl = canonicalContactId
    ? createInviteUrl({ fingerprint: canonicalContactId }, true)
    : null;

  const shareInvite = async () => {
    if (!canonicalContactId || !inviteUrl || sharing) return;
    setSharing(true);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: t('contact.shareTitle', 'Share contact'),
            text: contactName,
            url: inviteUrl,
          });
          onShared?.(canonicalContactId);
          onClose();
          return;
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') return;
        }
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
        setCopied(true);
        onShared?.(canonicalContactId);
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <NovaModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('contact.shareTitle', 'Share contact')}
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-[var(--fixed-white-10)] bg-[var(--fixed-white-5)] p-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--nova-accent-color)]" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--fixed-white-100)]">
              {t('contact.idOnly', 'Private contact link')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#868b98]">
              {t('contact.idOnlyDesc', 'The link contains your Nova ID only. No phone number or email is shared.')}
            </p>
          </div>
        </div>

        {inviteUrl ? (
          <>
            <div className="flex min-w-0 items-center gap-2 rounded-lg border border-[var(--fixed-white-10)] bg-[#101118] px-3 py-2">
              <span className="min-w-0 flex-1 break-all font-mono text-xs text-[var(--fixed-white-80)]">
                {inviteUrl}
              </span>
              {copied && <Check className="h-4 w-4 shrink-0 text-[var(--nova-accent-color)]" aria-label={t('common.copied', 'Copied')} />}
            </div>
            <button
              type="button"
              onClick={() => void shareInvite()}
              disabled={sharing}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--nova-accent-color)] px-4 py-2 text-sm font-semibold text-[var(--fixed-white-100)] transition hover:brightness-110 disabled:opacity-50"
            >
              {copied ? <Copy className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
              {copied ? t('common.copied', 'Copied') : t('contact.share', 'Share contact')}
            </button>
          </>
        ) : (
          <p role="alert" className="text-xs text-amber-300">
            {t('gettingStarted.inviteUnavailable', 'This profile has no shareable Nova ID.')}
          </p>
        )}
      </div>
    </NovaModal>
  );
};

ContactShareModal.displayName = 'ContactShareModal';
