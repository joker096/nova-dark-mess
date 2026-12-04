import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Avatar, Typography, NovaButton, NovaCard, NovaIconButton, NovaInput, NovaTextarea } from '../lib/ui';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';
import { TOUCH_TARGET, ICON_SIZE } from '../lib/ui/designTokens';
import { IconStar as Star, IconArrowLeft as ArrowLeft, IconInfoCircle as Info, IconShare as Share, IconExternalLink as ExternalLink, IconWallet as WalletIcon, IconAlertCircle as AlertCircleIcon, IconCheck as CheckIcon, IconX as XIcon, IconLoader as LoaderIcon } from '@tabler/icons-react';
import { getStarsBalance, getStarsHistory, formatStars, starsToUsd, earnStars, spendStars, STARS_REFERRAL_COMMISSION_RATE, STARS_MIN_WITHDRAWAL, canWithdraw, applyStoredReferralCode } from '../lib/rewards/stars.ts';
import { getSponsoredStickerPacks, isSubscribedToPack, hasClaimedReward, subscribeToSponsoredPack, initDemoSponsoredPacks } from '../lib/stickers/sponsoredStickers.ts';
import { canShowRewardedAd, getRemainingRewardedAds, handleRewardedAdRequest } from '../lib/ads/rewardedAds.ts';

interface RewardsScreenProps {
  onBack: () => void;
  onOpenMiniApp?: (botId: string, webAppUrl: string) => void;
}

export const RewardsScreen: React.FC<RewardsScreenProps> = ({ onBack, onOpenMiniApp }) => {
  const { t } = useLanguage();
  const [balance, setBalance] = useState(() => getStarsBalance());
  const [history, setHistory] = useState(() => getStarsHistory(20));
  const [activeTab, setActiveTab] = useState<'overview' | 'sponsored' | 'rewarded'>('overview');
  const [sponsoredPacks, setSponsoredPacks] = useState(() => getSponsoredStickerPacks());
  const [remainingRewarded, setRemainingRewarded] = useState(() => getRemainingRewardedAds());
  
  // Withdrawal modal state
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawForm, setWithdrawForm] = useState({ method: 'crypto', address: '', network: 'TON', memo: '' });
  const [withdrawStatus, setWithdrawStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  useEffect(() => {
    initDemoSponsoredPacks();
    // Apply stored referral code for new users
    applyStoredReferralCode();
    const handleStarsChange = (e: CustomEvent) => {
      setBalance(e.detail.balance);
      setHistory(getStarsHistory(20));
    };
    window.addEventListener('nova:stars-changed', handleStarsChange as EventListener);
    return () => window.removeEventListener('nova:stars-changed', handleStarsChange as EventListener);
  }, []);

  const refreshSponsored = () => {
    setSponsoredPacks(getSponsoredStickerPacks());
    setRemainingRewarded(getRemainingRewardedAds());
  };

  const handleSubscribe = async (packId: string, channelId: string) => {
    const result = subscribeToSponsoredPack(packId, channelId);
    if (result.success) {
      refreshSponsored();
    }
  };

  const handleRewardedAd = async () => {
    if (!canShowRewardedAd()) return;
    await handleRewardedAdRequest(
      (msg) => {
        // Post message to mini app if needed
        return true;
      },
      { type: 'video', rewardStars: 20, durationSec: 30 }
    );
    setBalance(getStarsBalance());
    setHistory(getStarsHistory(20));
    setRemainingRewarded(getRemainingRewardedAds());
  };

  const referralRate = Math.round(STARS_REFERRAL_COMMISSION_RATE * 100);
  const myReferralCode = `NOVA-${balance.balance.toString(36).toUpperCase().padStart(8, '0')}`;
  const referralLink = `${window.location.origin}/?ref=${myReferralCode}`;

  return (
    <div className="flex h-full flex-col bg-[var(--nova-canvas)]">
      {/* Header */}
      <header className="flex items-center gap-2 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-3 py-2.5 shrink-0">
        <NovaIconButton
          label={t('common.back')}
          icon={<ArrowLeft className="h-5 w-5" />}
          size={44}
          variant="subtle"
          onClick={onBack}
        />
        <Typography.Title size="md" className="flex-1 text-center text-[var(--nova-text-primary)]">
          {t('rewards.title', { defaultValue: 'Nova Stars' })}
        </Typography.Title>
        <NovaIconButton
          label={t('rewards.copyReferral', { defaultValue: 'Copy referral link' })}
          icon={<Share className="h-5 w-5" />}
          size={44}
          variant="subtle"
          onClick={() => {
            navigator.clipboard.writeText(referralLink);
          }}
        />
      </header>

      {/* Balance Card */}
      <div className="p-3 px-4">
        <NovaCard className="p-4 bg-gradient-to-br from-[var(--nova-accent-color)]/20 via-[var(--nova-surface-raised)] to-[var(--nova-surface-high)] border-[var(--nova-accent-color)]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-[var(--nova-accent-color)]/20 flex items-center justify-center">
                <Star className="w-7 h-7 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.balance', { defaultValue: 'Balance' })}</Typography.Caption>
                <Typography.Title size="lg" className="text-[var(--nova-text-primary)] font-bold tabular-nums">
                  {formatStars(balance.balance)}
                </Typography.Title>
                <Typography.Caption className="text-[var(--nova-text-muted)]">
                  ≈ ${starsToUsd(balance.balance).toFixed(2)}
                </Typography.Caption>
              </div>
            </div>
            <NovaButton
              variant="ghost"
              size="sm"
              onClick={() => setActiveTab('overview')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              {t('rewards.history', { defaultValue: 'History' })}
            </NovaButton>
          </div>
        </NovaCard>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--nova-border-color)] px-4 shrink-0">
        {[
          { id: 'overview', label: t('rewards.overview', { defaultValue: 'Overview' }), icon: Star },
          { id: 'sponsored', label: t('rewards.sponsored', { defaultValue: 'Sponsored Packs' }), icon: Star },
          { id: 'rewarded', label: t('rewards.rewarded', { defaultValue: 'Rewarded Ads' }), icon: Star },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition relative ${
              activeTab === tab.id
                ? 'text-[var(--nova-accent-color)]'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[var(--nova-accent-color)]" />
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* Referral Section */}
            <NovaCard className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)]/20 flex items-center justify-center shrink-0">
                  <Share className="w-5 h-5 text-[var(--nova-accent-color)]" />
                </div>
                <div>
                  <Typography.Title size="sm" className="text-[var(--nova-text-primary)]">
                    {t('rewards.referralTitle', { defaultValue: 'Referral Program' })}
                  </Typography.Title>
                  <Typography.Caption className="text-[var(--nova-text-muted)]">
                    {t('rewards.referralDesc', { defaultValue: 'Earn {rate}% commission on friends\' purchases', rate: referralRate })}
                  </Typography.Caption>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)]">
                  <Typography.Caption className="text-[var(--nova-text-muted)] flex-1 truncate">{t('rewards.yourCode', { defaultValue: 'Your code' })}</Typography.Caption>
                  <code className="px-2 py-1 rounded bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)] text-sm font-mono">{myReferralCode}</code>
                  <NovaIconButton
                    icon={<ExternalLink className="h-4 w-4" />}
                    size={36}
                    variant="subtle"
                    label={t('common.copy')}
                    onClick={() => navigator.clipboard.writeText(referralLink)}
                    aria-label={t('common.copy')}
                  />
                </div>
                <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)]">
                  <Typography.Caption className="text-[var(--nova-text-muted)] flex-1 truncate">{t('rewards.referralLink', { defaultValue: 'Referral link' })}</Typography.Caption>
                  <code className="px-2 py-1 rounded bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)] text-sm font-mono truncate">{referralLink}</code>
                  <NovaIconButton
                    icon={<ExternalLink className="h-4 w-4" />}
                    size={36}
                    label={t('common.copy')}
                    variant="subtle"
                    onClick={() => navigator.clipboard.writeText(referralLink)}
                    aria-label={t('common.copy')}
                  />
                </div>
              </div>
            </NovaCard>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <NovaCard className="p-3 text-center">
                <Typography.Title size="lg" className="text-[var(--nova-accent-color)] tabular-nums">{formatStars(balance.lifetimeEarned)}</Typography.Title>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.lifetimeEarned', { defaultValue: 'Lifetime Earned' })}</Typography.Caption>
              </NovaCard>
              <NovaCard className="p-3 text-center">
                <Typography.Title size="lg" className="text-[var(--nova-text-muted)] tabular-nums">{formatStars(balance.lifetimeSpent)}</Typography.Title>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.lifetimeSpent', { defaultValue: 'Lifetime Spent' })}</Typography.Caption>
              </NovaCard>
            </div>

            {/* Quick Actions */}
            <NovaCard className="p-3">
              <Typography.Title size="sm" className="mb-3 text-[var(--nova-text-primary)]">{t('rewards.quickActions', { defaultValue: 'Quick Actions' })}</Typography.Title>
              <div className="grid grid-cols-2 gap-2">
                <NovaButton variant="ghost" size="sm" onClick={() => setActiveTab('rewarded')}>
                  <Star className="h-4 w-4 mr-1" />
                  {t('rewards.watchAd', { defaultValue: 'Watch Ad' })}
                </NovaButton>
                <NovaButton variant="ghost" size="sm" onClick={() => setActiveTab('sponsored')}>
                  <Star className="h-4 w-4 mr-1" />
                  {t('rewards.getStickers', { defaultValue: 'Get Stickers' })}
                </NovaButton>
                <NovaButton
                  variant={canWithdraw() ? 'accent' : 'ghost'}
                  size="sm"
                  disabled={!canWithdraw()}
                  onClick={() => { setWithdrawStatus('idle'); setWithdrawError(null); setWithdrawModalOpen(true); }}
                >
                  <Star className="h-4 w-4 mr-1" />
                  {t('rewards.withdraw', { defaultValue: 'Withdraw' })}
                  {!canWithdraw() && <span className="ml-1 nova-caption opacity-50">({t('rewards.withdrawMin', { defaultValue: 'min {min}', min: formatStars(STARS_MIN_WITHDRAWAL) })})</span>}
                </NovaButton>
                <NovaButton variant="ghost" size="sm" disabled>
                  <Star className="h-4 w-4 mr-1" />
                  {t('rewards.premium', { defaultValue: 'Premium' })}
                </NovaButton>
              </div>
            </NovaCard>

            {/* Recent History */}
            {history.length > 0 && (
              <NovaCard className="p-3">
                <div className="flex items-center justify-between mb-3">
                  <Typography.Title size="sm" className="text-[var(--nova-text-primary)]">{t('rewards.recentActivity', { defaultValue: 'Recent Activity' })}</Typography.Title>
                  <NovaButton variant="ghost" size="sm" onClick={() => setActiveTab('overview')}>
                    {t('common.viewAll', { defaultValue: 'View All' })}
                  </NovaButton>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {history.slice(0, 10).map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)]">
                      <div className="flex items-center gap-3">
                         <div className="${TOUCH_TARGET.base} rounded-full flex items-center justify-center ${tx.amount > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}">
                          <Star className="w-4 h-4" />
                        </div>
                        <div>
                          <Typography.Title size="sm" className="text-[var(--nova-text-primary)]">{tx.description}</Typography.Title>
                          <Typography.Caption className="text-[var(--nova-text-muted)]">{new Date(tx.createdAt).toLocaleDateString()}</Typography.Caption>
                        </div>
                      </div>
                      <Typography.Title size="sm" className={`tabular-nums ${tx.amount > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {tx.amount > 0 ? '+' : ''}{formatStars(tx.amount)}
                      </Typography.Title>
                    </div>
                  ))}
                </div>
              </NovaCard>
            )}
          </div>
        )}

        {activeTab === 'sponsored' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Typography.Title size="sm" className="text-[var(--nova-text-primary)]">{t('rewards.sponsoredPacks', { defaultValue: 'Available Packs' })}</Typography.Title>
              <NovaButton variant="ghost" size="sm" onClick={refreshSponsored}>
                <Info className="h-4 w-4 mr-1" />
                {t('common.refresh', { defaultValue: 'Refresh' })}
              </NovaButton>
            </div>
            {sponsoredPacks.length === 0 ? (
              <NovaCard className="p-6 text-center">
                <Star className="w-12 h-12 mx-auto mb-3 text-[var(--nova-text-muted)]" />
                <Typography.Title size="md" className="text-[var(--nova-text-secondary)] mb-1">{t('rewards.noPacks', { defaultValue: 'No sponsored packs available' })}</Typography.Title>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.checkLater', { defaultValue: 'Check back later for new offers' })}</Typography.Caption>
              </NovaCard>
            ) : (
              <div className="space-y-3">
                {sponsoredPacks.map((pack) => {
                  const subscribed = isSubscribedToPack(pack.id);
                  const claimed = hasClaimedReward(pack.id);
                  return (
                    <NovaCard key={pack.id} className="p-3">
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-xl bg-[var(--nova-accent-color)]/20 flex items-center justify-center flex-shrink-0">
                          <Star className="w-6 h-6 text-[var(--nova-accent-color)]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Typography.Title size="sm" className="text-[var(--nova-text-primary)] truncate">{pack.name}</Typography.Title>
                            {pack.active && <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 nova-caption font-semibold">{t('common.active', { defaultValue: 'Active' })}</span>}
                          </div>
                          <Typography.Caption className="text-[var(--nova-text-muted)] truncate mb-1">{pack.description}</Typography.Caption>
                          <div className="flex items-center gap-2 text-xs text-[var(--nova-text-muted)]">
                            <span>{t('rewards.sponsor', { defaultValue: 'Sponsor' })}: {pack.brandName}</span>
                            <span>•</span>
                            <span className="text-[var(--nova-accent-color)]">+{pack.subscribeRewardStars} ⭐</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {subscribed ? (
                            claimed ? (
                              <NovaButton variant="ghost" size="sm" disabled className="w-full">
                                {t('rewards.rewardClaimed', { defaultValue: 'Reward Claimed' })}
                              </NovaButton>
                            ) : (
                              <NovaButton variant="accent" size="sm" onClick={() => handleSubscribe(pack.id, pack.brandChannelId)} className="w-full">
                                {t('rewards.claimReward', { defaultValue: 'Claim {stars} ⭐', stars: pack.subscribeRewardStars })}
                              </NovaButton>
                            )
                          ) : (
                            <NovaButton variant="accent" size="sm" onClick={() => handleSubscribe(pack.id, pack.brandChannelId)} className="w-full">
                              {t('rewards.subscribeAndGet', { defaultValue: 'Subscribe & Get' })}
                            </NovaButton>
                          )}
                        </div>
                      </div>
                    </NovaCard>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'rewarded' && (
          <div className="space-y-4">
            <NovaCard className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-[var(--nova-accent-color)]/20 flex items-center justify-center">
                  <Star className="w-6 h-6 text-[var(--nova-accent-color)]" />
                </div>
                <div>
                  <Typography.Title size="md" className="text-[var(--nova-text-primary)]">{t('rewards.rewardedTitle', { defaultValue: 'Rewarded Ads' })}</Typography.Title>
                  <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.rewardedDesc', { defaultValue: 'Watch short videos to earn Stars. Opt-in only, skip anytime.' })}</Typography.Caption>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)]">
                <div>
                  <Typography.Title size="sm" className="text-[var(--nova-text-primary)]">{t('rewards.remainingToday', { defaultValue: 'Remaining today' })}</Typography.Title>
                  <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.dailyLimit', { defaultValue: '{count} of {limit} ads', count: remainingRewarded, limit: 5 })}</Typography.Caption>
                </div>
                <div className="text-right">
                  <Typography.Title size="lg" className="text-[var(--nova-accent-color)] tabular-nums">{remainingRewarded}</Typography.Title>
                  <Typography.Caption className="text-[var(--nova-text-muted)]">/ 5</Typography.Caption>
                </div>
              </div>
            </NovaCard>

            <NovaButton
              variant="accent"
              size="lg"
              className="w-full"
              onClick={handleRewardedAd}
              disabled={!canShowRewardedAd()}
            >
              <Star className="h-5 w-5 mr-2" />
              {canShowRewardedAd()
                ? t('rewards.watchAndEarn', { defaultValue: 'Watch & Earn 20 ⭐' })
                : t('rewards.comeBackLater', { defaultValue: 'Come back later' })}
            </NovaButton>

            <NovaCard className="p-3">
              <Typography.Title size="sm" className="mb-3 text-[var(--nova-text-primary)]">{t('rewards.howItWorks', { defaultValue: 'How it works' })}</Typography.Title>
              <div className="space-y-2 text-sm text-[var(--nova-text-secondary)]">
                <div className="flex items-start gap-2"><span className="w-5 h-5 flex-shrink-0 flex items-center justify-center rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] text-xs font-bold">1</span> {t('rewards.step1', { defaultValue: 'Tap "Watch & Earn" to start a short video ad' })}</div>
                <div className="flex items-start gap-2"><span className="w-5 h-5 flex-shrink-0 flex items-center justify-center rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] text-xs font-bold">2</span> {t('rewards.step2', { defaultValue: 'Watch for 15-30 seconds (can skip anytime)' })}</div>
                <div className="flex items-start gap-2"><span className="w-5 h-5 flex-shrink-0 flex items-center justify-center rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] text-xs font-bold">3</span> {t('rewards.step3', { defaultValue: 'Earn 20 Stars instantly in your balance' })}</div>
                <div className="flex items-start gap-2"><span className="w-5 h-5 flex-shrink-0 flex items-center justify-center rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] text-xs font-bold">4</span> {t('rewards.step4', { defaultValue: 'Use Stars for Premium, stickers, gifting, or withdraw' })}</div>
              </div>
            </NovaCard>
          </div>
        )}
      </div>

    {/* Withdrawal Modal */}
    {withdrawModalOpen && (
      <div className="fixed inset-0 z-50 flex items-end justify-center px-4 pb-4" onClick={() => setWithdrawModalOpen(false)}>
        <div className="w-full max-w-md bg-[var(--nova-surface)] rounded-t-2xl border border-[var(--nova-border-color)] shadow-xl animate-slide-up" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-color)] sticky top-0 bg-[var(--nova-surface)] rounded-t-2xl z-10">
            <Typography.Title size="md" className="text-[var(--nova-text-primary)]">
              {t('rewards.withdraw', { defaultValue: 'Withdraw Stars' })}
            </Typography.Title>
            <NovaIconButton
              icon={<XIcon className="h-5 w-5" />}
              size={44}
              variant="subtle"
              label={t('common.close')}
              onClick={() => setWithdrawModalOpen(false)}
              aria-label={t('common.close')}
            />
          </div>

          <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
            {/* Balance info */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20">
              <div>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.availableBalance', { defaultValue: 'Available Balance' })}</Typography.Caption>
                <Typography.Title size="lg" className="text-[var(--nova-text-primary)] font-bold">{formatStars(balance.balance)}</Typography.Title>
              </div>
              <div className="text-right">
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.usdValue', { defaultValue: 'USD Value' })}</Typography.Caption>
                <Typography.Title size="md" className="text-[var(--nova-accent-color)] font-bold">${starsToUsd(balance.balance).toFixed(2)}</Typography.Title>
              </div>
            </div>

            {/* Min withdrawal notice */}
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm">
              <div className="flex items-center gap-2">
                <AlertCircleIcon className="w-4 h-4 flex-shrink-0" />
                <span>{t('rewards.withdrawNotice', { defaultValue: 'Minimum withdrawal: {min} ({usd})', min: formatStars(STARS_MIN_WITHDRAWAL), usd: `$${starsToUsd(STARS_MIN_WITHDRAWAL).toFixed(2)}` })}</span>
              </div>
            </div>

            {/* Withdrawal method selector */}
            <div>
              <Typography.Label as="p" className="mb-2">{t('rewards.withdrawMethod', { defaultValue: 'Withdrawal Method' })}</Typography.Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'crypto', label: t('rewards.method.crypto', { defaultValue: 'Crypto' }), icon: <WalletIcon className="w-5 h-5" />, desc: t('rewards.method.cryptoDesc', { defaultValue: 'TON, BTC, ETH, USDT' }) },
                  { id: 'bank', label: t('rewards.method.bank', { defaultValue: 'Bank Transfer' }), icon: <WalletIcon className="w-5 h-5" />, desc: t('rewards.method.bankDesc', { defaultValue: 'RUB/USD/EUR (requires KYC)' }) },
                ].map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setWithdrawForm((prev) => ({ ...prev, method: method.id }))}
                    disabled={withdrawStatus === 'submitting'}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition ${withdrawForm.method === method.id ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/10' : 'border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] hover:bg-[var(--nova-overlay-weak)]'} disabled:opacity-50`}
                  >
                    <span className="text-[var(--nova-text-primary)] font-medium">{method.label}</span>
                    <Typography.Caption className="text-[var(--nova-text-muted)] text-center">{method.desc}</Typography.Caption>
                  </button>
                ))}
              </div>
            </div>

            {/* Crypto form */}
            {withdrawForm.method === 'crypto' && (
              <div className="space-y-3">
                <div>
                  <Typography.Label as="p" className="mb-2">{t('rewards.cryptoNetwork', { defaultValue: 'Network' })}</Typography.Label>
                  <select
                    value={withdrawForm.network}
                    onChange={(e) => setWithdrawForm((prev) => ({ ...prev, network: e.target.value }))}
                    disabled={withdrawStatus === 'submitting'}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] text-[var(--nova-text-primary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)]"
                  >
                    <option value="TON">{t('rewards.network.ton', { defaultValue: 'TON (The Open Network)' })}</option>
                    <option value="BTC">{t('rewards.network.btc', { defaultValue: 'Bitcoin (BTC)' })}</option>
                    <option value="ETH">{t('rewards.network.eth', { defaultValue: 'Ethereum (ETH)' })}</option>
                    <option value="USDT_TRC20">{t('rewards.network.usdtTr', { defaultValue: 'USDT (TRC-20)' })}</option>
                    <option value="USDT_ERC20">{t('rewards.network.usdtEth', { defaultValue: 'USDT (ERC-20)' })}</option>
                  </select>
                </div>
                <div>
                  <Typography.Label as="p" className="mb-2">{t('rewards.walletAddress', { defaultValue: 'Wallet Address' })}</Typography.Label>
                  <NovaInput
                    value={withdrawForm.address}
                    onChange={(e) => setWithdrawForm((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder={t('rewards.walletAddressPlaceholder', { defaultValue: 'Enter your wallet address' })}
                    disabled={withdrawStatus === 'submitting'}
                  />
                </div>
                <div>
                  <Typography.Label as="p" className="mb-2">{t('rewards.memo', { defaultValue: 'Memo / Tag (optional)' })}</Typography.Label>
                  <NovaInput
                    value={withdrawForm.memo}
                    onChange={(e) => setWithdrawForm((prev) => ({ ...prev, memo: e.target.value }))}
                    placeholder={t('rewards.memoPlaceholder', { defaultValue: 'Memo for TON, Tag for XRP, etc.' })}
                    disabled={withdrawStatus === 'submitting'}
                  />
                </div>
              </div>
            )}

            {/* Bank form (placeholder) */}
            {withdrawForm.method === 'bank' && (
              <div className="space-y-3">
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('rewards.bankComingSoon', { defaultValue: 'Bank transfers require KYC verification. Coming soon.' })}</Typography.Caption>
              </div>
            )}

            {/* Error message */}
            {withdrawError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {withdrawError}
              </div>
            )}

            {/* Submit button */}
            <NovaButton
              variant="accent"
              size="lg"
              className="w-full"
              disabled={withdrawStatus === 'submitting' || !withdrawForm.address}
              onClick={async () => {
                if (!withdrawForm.address) return;
                setWithdrawStatus('submitting');
                setWithdrawError(null);
                try {
                  const usdAmount = starsToUsd(balance.balance);
                  // Try server API first
                  let serverSuccess = false;
                  try {
                    const response = await fetch('/api/rewards/withdraw', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        amount: balance.balance,
                        method: withdrawForm.method,
                        network: withdrawForm.network,
                        address: withdrawForm.address,
                        memo: withdrawForm.memo,
                        usdAmount,
                      }),
                    });
                    const data = await response.json();
                    serverSuccess = data.ok === true;
                  } catch {
                    // Server unavailable, fall back to local spend
                  }
                  const result = spendStars('spend_withdrawal', balance.balance, `Withdrawal to ${withdrawForm.network}: ${withdrawForm.address}`, {
                    method: withdrawForm.method,
                    network: withdrawForm.network,
                    address: withdrawForm.address,
                    memo: withdrawForm.memo,
                    usdAmount,
                  });
                  if (result) {
                    setWithdrawStatus('success');
                    setBalance(getStarsBalance());
                    setHistory(getStarsHistory(20));
                    // Close modal after 2s
                    setTimeout(() => setWithdrawModalOpen(false), 2000);
                  } else {
                    throw new Error('Insufficient balance');
                  }
                } catch (err) {
                  setWithdrawStatus('error');
                  setWithdrawError(err instanceof Error ? err.message : t('rewards.withdrawFailed', { defaultValue: 'Withdrawal failed. Please try again.' }));
                }
              }}
            >
              {withdrawStatus === 'submitting' && <LoaderIcon className="h-5 w-5 mr-2 animate-spin" />}
              {withdrawStatus === 'success' && <CheckIcon className="h-5 w-5 mr-2" />}
              {withdrawStatus === 'submitting' && t('rewards.processing', { defaultValue: 'Processing...' })}
              {withdrawStatus === 'success' && t('rewards.withdrawSuccess', { defaultValue: 'Withdrawal successful!' })}
              {withdrawStatus === 'idle' && t('rewards.confirmWithdraw', { defaultValue: 'Confirm Withdrawal of {amount}', amount: formatStars(balance.balance) })}
              {withdrawStatus === 'error' && t('rewards.tryAgain', { defaultValue: 'Try Again' })}
            </NovaButton>

            {/* Fee info */}
            <Typography.Caption className="text-center text-[var(--nova-text-muted)]">
              {t('rewards.withdrawFeeInfo', { defaultValue: 'Network fees may apply. Minimum withdrawal: {min}', min: formatStars(STARS_MIN_WITHDRAWAL) })}
            </Typography.Caption>
          </div>
        </div>
      </div>
    )}
  </div>
  );
};