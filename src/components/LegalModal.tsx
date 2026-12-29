import React from 'react';
import { X, ExternalLink, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getLegalDocument, type LegalDocId } from '../lib/legal';
import { useFocusTrap } from '../lib/ui/useFocusTrap';

interface LegalModalProps {
  docId: LegalDocId;
  onClose: () => void;
}

/**
 * Offline copy of the hosted legal page. Works with no network so the links in
 * Settings never fall through to a "coming soon" message.
 */
export const LegalModal: React.FC<LegalModalProps> = ({ docId, onClose }) => {
  const { t } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose);
  const doc = getLegalDocument(docId);

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-180 motion-reduce:animate-none"
      onClick={onClose}
      data-testid={`legal-modal-${docId}`}
    >
      <div
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
        className="nova-legal-modal w-full max-w-lg rounded-t-[14px] sm:rounded-[14px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] shadow-2xl flex flex-col max-h-[min(88dvh,720px)] overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={doc.title}
      >
        <div className="nova-legal-modal-header flex items-center justify-between gap-3 border-b p-3 sm:p-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="nova-legal-modal-icon w-9 h-9 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-[var(--nova-text-primary)] leading-tight truncate">{doc.title}</h3>
              <p className="text-[10px] text-[var(--nova-text-muted)]">
                {t('legal.lastUpdated')}: {doc.updated}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="nova-legal-modal-close min-h-11 min-w-11 h-11 w-11 rounded-lg bg-[var(--nova-surface-elevated)] hover:bg-[var(--nova-surface-hover)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div data-testid="legal-modal-content" className="nova-legal-modal-content min-h-0 p-3 sm:p-4 space-y-3 overflow-y-auto overscroll-contain no-scrollbar text-[12px] leading-relaxed text-[var(--nova-text-secondary)]">
          <p className="nova-legal-modal-summary rounded-lg border p-3 text-[var(--nova-text-primary)]">
            {doc.summary}
          </p>
          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h4 className="text-[12.5px] font-semibold text-[var(--nova-text-primary)]">{section.heading}</h4>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc pl-5 space-y-1">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="nova-legal-modal-footer border-t p-3 flex items-center justify-between gap-2 shrink-0">
          <a
            href={doc.url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--nova-accent-color)] hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {t('legal.openOnline')}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="nova-legal-modal-footer-action min-h-11 px-4 py-2 rounded-lg bg-[var(--nova-surface-elevated)] hover:bg-[var(--nova-surface-hover)] text-xs font-semibold text-[var(--nova-text-secondary)] transition cursor-pointer"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalModal;
