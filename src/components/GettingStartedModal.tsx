import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen, ContactRound, Fingerprint, ShieldCheck, Users, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useFocusTrap } from '../lib/ui/useFocusTrap';

interface GettingStartedModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddContact: () => void;
}

/** A short, replayable first-run guide. The same guide is available from the chat-list help button. */
export const GettingStartedModal: React.FC<GettingStartedModalProps> = ({
  isOpen,
  onClose,
  onAddContact,
}) => {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const dialogRef = useFocusTrap<HTMLElement>(isOpen, onClose);

  useEffect(() => {
    if (isOpen) setStep(0);
  }, [isOpen]);

  if (!isOpen) return null;

  const steps = [
    { title: t('gettingStarted.step1Title'), body: t('gettingStarted.step1Body'), Icon: ShieldCheck },
    { title: t('gettingStarted.step2Title'), body: t('gettingStarted.step2Body'), Icon: Fingerprint },
    { title: t('gettingStarted.step3Title'), body: t('gettingStarted.step3Body'), Icon: ContactRound },
    { title: t('gettingStarted.step4Title'), body: t('gettingStarted.step4Body'), Icon: Users },
  ];
  const active = steps[step];
  const StepIcon = active.Icon;
  const isLast = step === steps.length - 1;

  return (
    <div
      className={`fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-md'} ${reduceMotion ? '' : 'animate-in fade-in duration-200'}`}
      onClick={onClose}
      data-testid="getting-started-backdrop"
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="getting-started-title"
        data-testid="getting-started-dialog"
        onClick={(event) => event.stopPropagation()}
        className={`w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-5 shadow-2xl ${reduceMotion ? '' : 'animate-in slide-in-from-bottom-3 sm:zoom-in-95 duration-200'}`}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
            <BookOpen className="h-4 w-4 text-[var(--nova-accent-color)]" />
            {t('gettingStarted.eyebrow')}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--nova-text-muted)] transition motion-reduce:transition-none hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 flex items-center gap-1.5" aria-hidden="true">
          {steps.map((item, index) => (
            <span
              key={item.title}
              className={`h-1.5 flex-1 rounded-full transition-colors motion-reduce:transition-none ${index <= step ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'}`}
            />
          ))}
        </div>

        <div className="min-h-[230px]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)]">
            <StepIcon className="h-7 w-7" />
          </div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
            {t('gettingStarted.stepLabel', { current: step + 1, total: steps.length })}
          </p>
          <h2 id="getting-started-title" className="mb-3 text-xl font-bold text-[var(--nova-text-primary)]">
            {active.title}
          </h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--nova-text-secondary)]">
            {active.body}
          </p>
        </div>

        {step === 1 && (
          <button
            type="button"
            onClick={onAddContact}
            className="nova-action-cta mb-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--nova-accent-color)] px-4 py-2 text-sm font-semibold transition motion-reduce:transition-none hover:brightness-110"
          >
            <Fingerprint className="h-4 w-4" />
            {t('gettingStarted.addFirstContact')}
          </button>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[var(--nova-border-subtle)] pt-4">
          <button
            type="button"
            data-testid="getting-started-skip"
            onClick={() => step === 0 ? onClose() : setStep((current) => current - 1)}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-3 text-sm font-medium text-[var(--nova-text-secondary)] transition motion-reduce:transition-none hover:bg-[var(--nova-overlay-medium)]"
          >
            <ArrowLeft className="h-4 w-4" />
            {step === 0 ? t('gettingStarted.skip') : t('gettingStarted.back')}
          </button>
          <button
            type="button"
            onClick={() => isLast ? onClose() : setStep((current) => current + 1)}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--nova-overlay-medium)] px-4 text-sm font-semibold text-[var(--nova-text-primary)] transition motion-reduce:transition-none hover:bg-[var(--nova-overlay-strong)]"
          >
            {isLast ? t('gettingStarted.finish') : t('gettingStarted.next')}
            {!isLast && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </section>
    </div>
  );
};

GettingStartedModal.displayName = 'GettingStartedModal';
