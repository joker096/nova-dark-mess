import React, { useEffect, useState } from 'react';
import { Check, Copy, ShieldCheck, Share2 } from 'lucide-react';
import { NovaModal } from '../lib/ui/NovaModal';
import { useLanguage } from '../context/LanguageContext';
import { createInviteUrl } from '../lib/deeplinks';

interface ContactShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactName: string;
  contactId: string;
  onShared?: (contactId: string, method: 'native' | 'clipboard') => void;
}

export const ContactShareModal: React.FC<ContactShareModalProps> = ({
  isOpen,
  onClose,
  contactId,
  contactName,
  onShared,
}) => {
  const { t } = useLanguage();
  const [consentGiven, setConsentGiven] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setConsentGiven(false);
      setCopied(false);
      setCopiedLink(false);
    }
  }, [isOpen]);

  const inviteUrl = /^nova_pk_[0-9a-f]{16}$/i.test(contactId)
    ? createInviteUrl({ fingerprint: contactId })
    : null;

  const copyContactId = async () => {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
      await navigator.clipboard.writeText(contactId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Keep the copy action available without reporting a false success.
    }
  };

  const copyNovaLink = async (): Promise<boolean> => {
    if (!inviteUrl || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return false;
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
      return true;
    } catch {
      return false;
    }
  };

  const handleShare = async () => {
    if (!inviteUrl) return;
    const link = inviteUrl;
    const method: 'native' | 'clipboard' =
      typeof navigator !== 'undefined' && typeof navigator.share === 'function'
        ? 'native'
        : 'clipboard';
    if (method === 'native') {
      try {
        await navigator.share({
          title: t('contact.shareTitle', 'Share contact'),
          url: link,
        });
      } catch (error) {
        // AbortError means the user dismissed the system share sheet. Do not
        // silently copy the link or mark the contact as shared on cancellation.
        if (error instanceof Error && error.name === 'AbortError') return;
        return;
      }
    } else {
      // Clipboard is a fallback only when the native share API is unavailable.
      if (!(await copyNovaLink())) return;
    }
    onShared?.(contactId, method);
    onClose();
  };

  return (
    <NovaModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('contact.shareTitle', 'Share contact')}
      maxWidth="sm"
    >
      <div className="nova-contact-share-content space-y-4">
        <div className="nova-contact-share-note flex items-center gap-3 p-3 rounded-[10px] border">
          <ShieldCheck className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0" />
          <div>
            <p className="text-xs font-semibold text-[var(--nova-text-primary)]">{t('contact.idOnly', 'ID only')}</p>
            <p className="text-[11px] text-[var(--nova-text-muted)]">
              {t('contact.idOnlyDesc', 'Only the contact ID is shared. No phone, email, or other personal data is revealed.')}
            </p>
          </div>
        </div>

        <div className="nova-contact-share-id-card rounded-[10px] p-3 space-y-3">
          <div>
            <p className="nova-contact-share-label text-[11px] font-semibold text-[var(--nova-text-muted)] uppercase tracking-wider mb-1">
              {t('contact.contactId', 'Contact ID')}
            </p>
            <div className="flex items-center gap-2">
              <span className="nova-contact-share-value flex-1 min-w-0 truncate text-xs text-[var(--nova-text-primary)] font-mono px-2.5 py-1.5 rounded border">
                {contactId}
              </span>
              <button
                type="button"
                onClick={() => void copyContactId()}
                data-testid="contact-share-copy-id"
                className="nova-contact-share-copy h-11 w-11 min-h-11 min-w-11 shrink-0 rounded-[8px] flex items-center justify-center border text-[10px] font-semibold text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] cursor-pointer"
                title={t('common.copy')}
                aria-label={t('common.copy')}
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[var(--nova-accent-color)]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {inviteUrl && <div>
            <p className="nova-contact-share-label text-[11px] font-semibold text-[var(--nova-text-muted)] uppercase tracking-wider mb-1">
              {t('contact.appLink', 'App Link')}
            </p>
            <div className="flex items-center gap-2">
              <span className="nova-contact-share-value flex-1 min-w-0 truncate text-xs text-[var(--nova-text-primary)] font-mono px-2.5 py-1.5 rounded border">
                {inviteUrl}
              </span>
              <button
                type="button"
                onClick={() => void copyNovaLink()}
                data-testid="contact-share-copy-link"
                className="nova-contact-share-copy h-11 w-11 min-h-11 min-w-11 shrink-0 rounded-[8px] flex items-center justify-center border text-[10px] font-semibold text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] cursor-pointer"
                title={t('common.copy')}
                aria-label={t('common.copy')}
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 text-[var(--nova-accent-color)]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>}
        </div>

        <label
          htmlFor="contact-share-consent"
          className="nova-contact-share-consent flex items-center gap-3 min-h-[44px] cursor-pointer select-none"
        >
          <input
            id="contact-share-consent"
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            data-testid="contact-share-consent"
            className="nova-contact-share-checkbox w-5 h-5 rounded border text-[var(--nova-accent-color)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] cursor-pointer accent-[var(--nova-accent-color)]"
          />
          <span className="text-[11px] text-[var(--nova-text-secondary)]">
            {t('contact.consent', 'I agree to share only this contact ID')}
          </span>
        </label>

        {!inviteUrl && <p className="text-xs text-amber-300">{t('gettingStarted.inviteUnavailable')}</p>}

        <div className="nova-contact-share-actions flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            data-testid="contact-share-cancel"
            className="nova-contact-share-action flex-1 min-h-11 px-3 py-2 rounded-[8px] border text-xs font-semibold text-[var(--nova-text-secondary)] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            data-testid="contact-share-submit"
            disabled={!consentGiven || !inviteUrl}
            className="nova-contact-share-action flex-1 min-h-11 px-3 py-2 rounded-[8px] bg-[var(--nova-accent-color)] text-xs font-semibold text-[var(--nova-text-on-accent)] disabled:opacity-40 disabled:pointer-events-none transition-colors duration-150 motion-reduce:transition-none hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] cursor-pointer"
          >
            <Share2 className="w-4 h-4 mr-1" />
            {t('contact.share', 'Share')}
          </button>
        </div>
      </div>
    </NovaModal>
  );
};

ContactShareModal.displayName = 'ContactShareModal';
