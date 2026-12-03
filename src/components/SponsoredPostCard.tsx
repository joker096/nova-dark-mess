import React, { useEffect, useRef, useState } from 'react';
import {IconArrowUpRight as ArrowUpRight, IconMusic as AudioLines, IconBan as Ban, IconEyeOff as EyeOff, IconFlag as Flag, IconInfoCircle as Info, IconShieldCheck as ShieldCheck, IconSparkles as Sparkles, IconX as X} from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { toSafeExternalUrl } from '../lib/security/safeUrl';
import {
  AD_PREFS_CHANGED_EVENT,
  blockAdvertiser,
  dismissAd,
  isAdDismissed,
  isAdvertiserBlocked,
  recordAdEvent} from '../lib/ads/localAds';
import type { AdCampaign } from '../lib/ads/types';
import type { ModerationReport } from '../types/moderation';
import { ReportSheet } from './ReportSheet';
import { Typography } from '../lib/ui';
import { getAdDisclosure, getErid, requiresEridDisplay } from '../lib/ads/erid';
import { ADS_ENABLED } from '../lib/features';

interface SponsoredPostCardProps {
  campaign: AdCampaign;
  onDismissed?: () => void;
  onReported?: (report: ModerationReport) => void;
}

/**
 * Native sponsored card shown between channel posts. It deliberately has no
 * overlay, autoplay or media viewer, and carries a visible ad label, a "why
 * this ad" explanation, hide and report actions.
 */
export const SponsoredPostCard: React.FC<SponsoredPostCardProps> = ({
  campaign,
  onDismissed,
  onReported,
}) => {
  if (!ADS_ENABLED) return null;
  const { t } = useLanguage();
  const cardRef = useRef<HTMLElement | null>(null);
  const impressionSent = useRef(false);
  const [hidden, setHidden] = useState(
    () => isAdDismissed(campaign.id) || isAdvertiserBlocked(campaign.advertiserId),
  );
  const [whyOpen, setWhyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const whyDialogRef = useFocusTrap<HTMLDivElement>(whyOpen, () => setWhyOpen(false));

  useEffect(() => {
    if (hidden || !cardRef.current || typeof IntersectionObserver === 'undefined') return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.intersectionRatio >= 0.5 && !impressionSent.current) {
          timer = window.setTimeout(() => {
            if (impressionSent.current) return;
            impressionSent.current = true;
            recordAdEvent('impression', campaign.id);
          }, 1000);
        } else if (timer) {
          window.clearTimeout(timer);
          timer = undefined;
        }
      },
      { threshold: [0, 0.5, 1] },
    );
    observer.observe(cardRef.current);
    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [campaign.id, hidden]);

  useEffect(() => {
    if (!whyOpen && !reportOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setWhyOpen(false);
      setReportOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [whyOpen, reportOpen]);

  // Settings can reset the local ad preferences while the feed stays mounted;
  // reflect that immediately instead of waiting for a remount.
  useEffect(() => {
    const refresh = () =>
      setHidden(isAdDismissed(campaign.id) || isAdvertiserBlocked(campaign.advertiserId));
    window.addEventListener(AD_PREFS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(AD_PREFS_CHANGED_EVENT, refresh);
  }, [campaign.id, campaign.advertiserId]);

  if (hidden) return null;

  const hide = () => {
    dismissAd(campaign.id);
    setHidden(true);
    setWhyOpen(false);
    onDismissed?.();
  };

  const openDestination = () => {
    recordAdEvent('click', campaign.id);
    const destination = toSafeExternalUrl(campaign.destinationUrl);
    if (!destination) return;
    window.open(destination, '_blank', 'noopener,noreferrer');
  };

  const handleReported = (report: ModerationReport) => {
    if (report.blockAdvertiser) blockAdvertiser(campaign.advertiserId);
    recordAdEvent('report', campaign.id);
    setReportOpen(false);
    setHidden(true);
    onReported?.(report);
  };

  return (
    <>
      <article
        ref={cardRef}
        aria-label={`${t('ads.label')}: ${campaign.headline}`}
        data-testid="sponsored-post-card"
        className="relative overflow-hidden rounded-[20px] border border-[var(--nova-border-color)]/40 bg-[var(--nova-surface-high)]/95 shadow-md shadow-black/50"
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${campaign.accent}99, transparent)`,
          }}
        />

        <div className="flex items-center gap-2.5 px-4 pt-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-primary)] shadow-inner"
            style={{
              background: `linear-gradient(135deg, ${campaign.accent}66, ${campaign.accent}22)`,
              border: `1px solid ${campaign.accent}44`,
            }}
          >
            <AudioLines className="h-4 w-4" style={{ color: campaign.accent }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="truncate text-xs font-semibold text-[var(--nova-text-primary)]/90">
                {campaign.advertiserName}
              </span>
              <span className="shrink-0 rounded-full border border-[var(--nova-accent-color)]/35 bg-[var(--nova-accent-color)]/15 px-1.5 py-px nova-caption font-bold uppercase tracking-wider text-[var(--nova-accent-color)]">
                {t('ads.label')}
              </span>
              {requiresEridDisplay() && getErid(campaign) && (
                <span className="shrink-0 rounded-full border border-[var(--nova-text-muted)]/30 bg-[var(--nova-overlay-weak)] px-1.5 py-px nova-caption font-medium text-[var(--nova-text-muted)]">
                  ЕРИД: {getErid(campaign)}
                </span>
              )}
            </div>
            <p className="truncate nova-caption text-[var(--nova-text-primary)]/35">{campaign.category}</p>
          </div>
          <button
            type="button"
            onClick={hide}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-primary)]/30 transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)]/80"
            aria-label={t('ads.hideAd')}
            title={t('ads.hideAd')}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="px-4 pt-3">
          <div className="relative flex h-[88px] items-center justify-between overflow-hidden rounded-2xl border border-[var(--nova-border-color)]/40 bg-[var(--nova-surface-high)] px-4">
            <div
              className="absolute -right-10 -top-16 h-44 w-44 rounded-full opacity-30 blur-2xl"
              style={{ background: campaign.accent }}
            />
            <div
              className="absolute right-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full border opacity-20"
              style={{ borderColor: campaign.accent }}
            />
            <div
              className="absolute right-16 top-1/2 h-16 w-16 -translate-y-1/2 rounded-full border opacity-30"
              style={{ borderColor: campaign.accent }}
            />
            <div className="relative min-w-0">
              <p className="flex items-center gap-1 nova-caption font-semibold uppercase tracking-[0.18em] text-[var(--nova-text-primary)]/35">
                <Sparkles className="h-2.5 w-2.5" style={{ color: campaign.accent }} />
                {t('ads.nativeLabel')}
              </p>
              <p className="mt-1 text-lg font-bold tracking-tight text-[var(--nova-text-primary)]">
                {campaign.advertiserName}
              </p>
              <p className="nova-caption text-[var(--nova-text-primary)]/35">{campaign.headline}</p>
            </div>
            <AudioLines
              className="relative h-11 w-11 shrink-0 opacity-80"
              style={{ color: campaign.accent }}
            />
          </div>

          <Typography.Title size="md" as="h3" className="mt-3 leading-snug">
            {campaign.headline}
          </Typography.Title>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#a0a5b2]">
            {campaign.body}
          </p>

          <button
            type="button"
            onClick={openDestination}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-overlay-weak)] px-3.5 py-1.5 nova-caption font-semibold text-[var(--nova-text-primary)]/90 transition hover:bg-[var(--nova-overlay-medium)] active:scale-[0.98]"
          >
            {campaign.ctaLabel}
            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[var(--nova-border-color)]/40 px-4 py-2">
          <button
            type="button"
            onClick={() => setWhyOpen(true)}
            className="inline-flex items-center gap-1 rounded-full py-1 nova-caption font-medium text-[var(--nova-text-primary)]/35 transition hover:text-[var(--nova-text-primary)]/65"
          >
            <Info className="h-3 w-3" />
            {t('ads.whyThisAd')}
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 nova-caption font-medium text-[var(--nova-text-primary)]/35 transition hover:bg-red-500/10 hover:text-red-300"
            >
              <Flag className="h-3 w-3" />
              {t('ads.reportAd')}
            </button>
            <button
              type="button"
              onClick={hide}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 nova-caption font-medium text-[var(--nova-text-primary)]/35 transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)]/70"
            >
              <EyeOff className="h-3 w-3" />
              {t('ads.hideAd')}
            </button>
          </div>
        </div>
      </article>

      {whyOpen && (
        <div
          className="fixed inset-0 z-[94] flex items-end justify-center bg-black/75 p-2 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setWhyOpen(false)}
          data-testid="ad-disclosure-sheet"
        >
          <div
            ref={whyDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('ads.whyTitle')}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-[26px] border border-[var(--nova-border-color)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--nova-border-color)] p-4">
              <div className="flex items-center gap-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]">
                  <Info className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-bold">{t('ads.whyTitle')}</h4>
              </div>
              <button
                type="button"
                onClick={() => setWhyOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)]/60"
                aria-label={t('common.close')}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <p className="nova-caption leading-relaxed text-[var(--nova-text-primary)]/60">{t('ads.whyBody')}</p>
              <ul className="space-y-1.5 nova-caption text-[var(--nova-text-primary)]/55">
                {[1, 2, 3].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    {t(`ads.whyPoint${item}`)}
                  </li>
                ))}
              </ul>
              <div className="rounded-2xl border border-[var(--nova-border-color)] bg-[var(--nova-overlay-weak)] p-3 nova-caption leading-relaxed text-[var(--nova-text-primary)]/35">
                {t('ads.whyContext', { advertiser: campaign.advertiserName })}
              </div>
              {requiresEridDisplay() && getErid(campaign) && (
                <div className="rounded-2xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 p-3 nova-caption leading-relaxed text-[var(--nova-accent-color)]">
                  <strong>{t('ads.eridLabel', { defaultValue: 'ERID' })}:</strong> {getErid(campaign)}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={hide}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-overlay-weak)] px-3 py-2.5 nova-caption font-semibold text-[var(--nova-text-primary)]/80 transition hover:bg-[var(--nova-overlay-medium)]"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  {t('ads.hideAd')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWhyOpen(false);
                    setReportOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-400/20 bg-red-400/10 px-3 py-2.5 nova-caption font-semibold text-red-300 transition hover:bg-red-400/15"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {t('ads.reportAd')}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  blockAdvertiser(campaign.advertiserId);
                  setWhyOpen(false);
                  setHidden(true);
                  onDismissed?.();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 nova-caption font-medium text-[var(--nova-text-primary)]/35 transition hover:text-[var(--nova-text-primary)]/65"
              >
                <Ban className="h-3.5 w-3.5" />
                {t('ads.blockAdvertiser')}
              </button>
            </div>
          </div>
        </div>
      )}

      {reportOpen && (
        <ReportSheet
          target={{
            type: 'ad',
            id: campaign.id,
            advertiserId: campaign.advertiserId,
            title: `${campaign.advertiserName} — ${campaign.headline}`,
          }}
          onClose={() => setReportOpen(false)}
          onSubmitted={handleReported}
        />
      )}
    </>
  );
};













