import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Typography } from '../../lib/ui';
import { useBotSession } from '../../hooks/useBotSession';
import type { InstalledBot } from '../../lib/bots/runtime';
import {
  IconTrendingUp as TrendingUp,
  IconDeviceFloppy as HardDrive,
  IconChartBar as BarChart,
  IconMessageCircle as MessageSquare,
  IconTerminal as Terminal,
  IconBug as Bug,
  IconRefresh as Refresh,
  IconArrowUpRight as ArrowUpRight,
  IconArrowDownRight as ArrowDownRight,
  IconClock as Clock,
  IconKey as Key,
  IconLock as Lock,
  IconRotate as Rotate,
  IconCopy as Copy,
  IconArrowLeft as ArrowLeft,
  IconActivity as Activity,
  IconEye as Eye,
  IconEyeOff as EyeOff,
} from '@tabler/icons-react';

export const BotAnalyticsScreen: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { t } = useLanguage();
  const { session } = useBotSession();
  const [selectedBotId, setSelectedBotId] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'all'>('week');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const bots = useMemo(() => session?.listBots() || [], [session]);

  const selectedBot = useMemo(() => bots.find(b => b.manifest.id === selectedBotId), [bots, selectedBotId]);

  const analytics = selectedBot?.analytics;

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleRotateWebhookSecret = async () => {
    if (!selectedBot || !selectedBot.manifest.gatewayUrl) return;
    if (!window.confirm(t('bot.confirmRotateWebhook', { defaultValue: 'Rotate webhook secret? This will invalidate the current secret and generate a new one. Notify your gateway.' }))) return;

    try {
      const newSecret = crypto.getRandomValues(new Uint8Array(32));
      const secretHex = Array.from(newSecret, b => b.toString(16).padStart(2, '0')).join('');
      
      // In a real implementation, this would call the gateway's rotation endpoint
      // For now, we update the local registry
      const storage = (session as any).storage;
      if (storage) {
        const registry = await storage.load();
        const bot = registry.bots.find((b: typeof registry.bots[0]) => b.manifest.id === selectedBotId);
        if (bot) {
          bot.webhookSecret = secretHex;
          bot.webhookSecretRotatedAt = new Date().toISOString();
          await storage.save(registry);
        }
      }
      // Trigger re-render
      setSelectedBotId(null);
      setTimeout(() => setSelectedBotId(selectedBotId!), 0);
    } catch (err) {
      console.error('Failed to rotate webhook secret:', err);
    }
  };

  const handleCopySecret = async () => {
    if (!selectedBot?.webhookSecret) return;
    try {
      await navigator.clipboard.writeText(selectedBot.webhookSecret);
    } catch {
      /* ignore */
    }
  };

  if (!selectedBot) {
    return (
      <div className="flex-1 bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] overflow-y-auto p-6 md:p-8 custom-scrollbar">
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={onBack}
            className="md:hidden flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition active:scale-95 cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/20">
              <BarChart className="w-6 h-6" />
            </div>
            <Typography.Display size="lg" as="h1" className="tracking-tight">
              {t('bot.analyticsTitle', { defaultValue: 'Bot Analytics' })}
            </Typography.Display>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-16 text-center">
          <BarChart className="w-16 h-16 text-[var(--nova-text-muted)] mb-4" />
          <Typography.Title size="lg" as="h2" className="mb-2">
            {t('bot.selectBotForAnalytics', { defaultValue: 'Select a bot to view analytics' })}
          </Typography.Title>
          <p className="text-[var(--nova-text-secondary)] max-w-md">
            {t('bot.selectBotDesc', { defaultValue: 'Choose a bot from the list to see its activity metrics, command usage, and webhook configuration.' })}
          </p>
        </div>
      </div>
    );
  }

  const now = Date.now();
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const monthAgo = now - 30 * 24 * 60 * 60 * 1000;

  const filteredActivity = useMemo(() => {
    if (!analytics?.dailyActivity) return [];
    const cutoff = timeframe === 'week' ? weekAgo : timeframe === 'month' ? monthAgo : 0;
    return Object.entries(analytics.dailyActivity)
      .filter(([date]) => new Date(date).getTime() >= cutoff)
      .map(([date, stats]) => ({ date, ...stats }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [analytics, timeframe]);

  const maxMessages = useMemo(() => Math.max(1, ...filteredActivity.map(d => d.sent + d.received)), [filteredActivity]);

  const totalCommands = useMemo(() => Object.values(analytics?.commandsInvoked || {}).reduce((a, b) => a + b, 0), [analytics?.commandsInvoked]);

  const statsCards = useMemo(() => [
    {
      title: t('bot.analyticsMessagesSent', { defaultValue: 'Messages Sent' }),
      value: String(analytics?.messagesSent || 0),
      icon: MessageSquare,
      color: 'from-cyan-500 to-blue-600',
    },
    {
      title: t('bot.analyticsMessagesReceived', { defaultValue: 'Messages Received' }),
      value: String(analytics?.messagesReceived || 0),
      icon: MessageSquare,
      color: 'from-emerald-500 to-teal-600',
    },
    {
      title: t('bot.analyticsCommandsInvoked', { defaultValue: 'Commands Invoked' }),
      value: String(totalCommands),
      icon: Terminal,
      color: 'from-purple-500 to-indigo-600',
    },
    {
      title: t('bot.analyticsCallbacks', { defaultValue: 'Callbacks Answered' }),
      value: String(analytics?.callbacksAnswered || 0),
      icon: BarChart,
      color: 'from-amber-500 to-orange-600',
    },
  ], [analytics, totalCommands]);

  const lastActivity = analytics?.lastActivityAt ? new Date(analytics.lastActivityAt).toLocaleString() : t('bot.analyticsNever', { defaultValue: 'Never' });

  return (
    <div className="flex-1 bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] overflow-y-auto p-6 md:p-8 custom-scrollbar">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="md:hidden flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition active:scale-95 cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/20">
              <BarChart className="w-6 h-6" />
            </div>
            <Typography.Display size="lg" as="h1" className="tracking-tight">
              {t('bot.analyticsTitle', { defaultValue: 'Bot Analytics' })}
            </Typography.Display>
          </div>
          <p className="text-[var(--nova-text-secondary)] text-sm mt-1">
            @{selectedBot.manifest.username} · {selectedBot.manifest.name}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            className={`flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition-all ${isRefreshing ? 'animate-spin text-[var(--nova-accent-color)]' : ''}`}
            title={t('analytics.refresh')}
            aria-label={t('analytics.refresh')}
          >
            <Refresh className="w-4 h-4" />
          </button>

          <div className="flex items-center p-1 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] text-xs font-medium">
            {(['week', 'month', 'all'] as const).map(tf => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-lg transition-all capitalize ${
                  timeframe === tf
                    ? 'bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] shadow-md shadow-[var(--nova-accent-color)]/25 font-semibold'
                    : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
                }`}
                aria-label={t(`analytics.${tf}`)}
              >
                {t(`analytics.${tf}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statsCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="relative p-5 rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] shadow-lg hover:border-[var(--nova-border-color)] transition-all group"
            >
              <div className="flex items-start justify-between">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${card.color} text-[var(--nova-text-primary)] shadow-lg`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <Typography.Display size="md" as="p">{card.value}</Typography.Display>
                <p className="text-xs text-[var(--nova-text-secondary)] font-medium mt-0.5">{card.title}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div>
              <Typography.Title size="lg" as="h2" className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[var(--nova-accent-color)]" />
                {t('bot.analyticsActivity', { defaultValue: 'Activity (Last 30 Days)' })}
              </Typography.Title>
              <p className="text-xs text-[var(--nova-text-secondary)]">
                {t('bot.analyticsActivityDesc', { defaultValue: 'Daily messages sent and received' })}
              </p>
            </div>
          </div>

          <div className="h-64 flex items-end justify-between gap-3 pt-6 px-2">
            {filteredActivity.length > 0 ? (
              filteredActivity.map((item, idx) => {
                const total = item.sent + item.received;
                const heightPercent = Math.max(8, Math.round((total / maxMessages) * 100));
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                    <Typography.Label className="opacity-0 group-hover:opacity-100 transition-opacity bg-[var(--nova-surface-high)] px-2 py-0.5 rounded text-[var(--nova-accent-color)]">
                      {total}
                    </Typography.Label>
                    <div className="w-full bg-[var(--nova-surface-high)] rounded-t-xl overflow-hidden h-full flex items-end p-1">
                      <div className="w-full h-full flex items-end gap-1">
                        <div
                          style={{ height: `${Math.max(4, Math.round((item.sent / (total || 1)) * heightPercent))}%` }}
                          className="w-full rounded-t-lg bg-gradient-to-t from-cyan-500 to-blue-600"
                          title={`${t('bot.analyticsSent', { defaultValue: 'Sent' })}: ${item.sent}`}
                        ></div>
                        <div
                          style={{ height: `${Math.max(4, Math.round((item.received / (total || 1)) * heightPercent))}%` }}
                          className="w-full rounded-t-lg bg-gradient-to-t from-emerald-500 to-teal-600"
                          title={`${t('bot.analyticsReceived', { defaultValue: 'Received' })}: ${item.received}`}
                        ></div>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[var(--nova-text-secondary)]">
                      {new Date(item.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-[var(--nova-text-muted)]">
                <p>{t('bot.analyticsNoData', { defaultValue: 'No activity data for this period' })}</p>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)] shadow-lg flex flex-col justify-between">
          <div>
            <Typography.Title size="lg" as="h2" className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-[var(--nova-accent-color)]" />
              {t('bot.analyticsStatus', { defaultValue: 'Status' })}
            </Typography.Title>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]">
                <span className="text-[var(--nova-text-secondary)] font-medium">{t('bot.analyticsLastActivity', { defaultValue: 'Last Activity' })}</span>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/20 font-semibold">{lastActivity}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]">
                <span className="text-[var(--nova-text-secondary)] font-medium">{t('bot.analyticsErrors', { defaultValue: 'Errors' })}</span>
                <span className={`px-2.5 py-1 rounded-lg font-semibold ${(analytics?.errors || 0) > 0 ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                  {analytics?.errors || 0}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]">
                <span className="text-[var(--nova-text-secondary)] font-medium">{t('bot.analyticsInlineQueries', { defaultValue: 'Inline Queries' })}</span>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/20 font-semibold">{analytics?.inlineQueriesAnswered || 0}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[var(--nova-border-color)]">
            <Typography.Title size="sm" as="h3" className="mb-2">{t('bot.analyticsCommandsBreakdown', { defaultValue: 'Top Commands' })}</Typography.Title>
            <div className="space-y-2">
              {Object.entries(analytics?.commandsInvoked || {}).length > 0 ? (
                Object.entries(analytics?.commandsInvoked || {})
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 5)
                  .map(([cmd, count]) => (
                    <div key={cmd} className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]">
                      <span className="text-xs font-mono text-[var(--nova-accent-color)]">/{cmd}</span>
                      <span className="text-xs font-semibold text-[var(--nova-text-primary)]">{count}</span>
                    </div>
                  ))
              ) : (
                <p className="text-xs text-[var(--nova-text-muted)] text-center py-4">{t('bot.analyticsNoCommands', { defaultValue: 'No commands invoked yet' })}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedBot.manifest.gatewayUrl && (
        <div className="p-6 rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <Typography.Title size="lg" as="h2" className="flex items-center gap-2">
              <Key className="w-5 h-5 text-amber-400" />
              {t('bot.webhookSecret', { defaultValue: 'Webhook Secret' })}
            </Typography.Title>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSecret(!showSecret)}
                className="p-1.5 rounded-lg text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] transition"
                aria-label={showSecret ? t('common.hide') : t('common.show')}
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button
                onClick={handleCopySecret}
                className="p-1.5 rounded-lg text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] transition"
                aria-label={t('common.copy')}
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                onClick={handleRotateWebhookSecret}
                className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 font-medium text-xs hover:bg-amber-500/25 transition flex items-center gap-1"
              >
                <Rotate className="w-3.5 h-3.5" />
                {t('bot.rotateWebhook', { defaultValue: 'Rotate Secret' })}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <Typography.Caption className="text-[var(--nova-text-secondary)] mb-1">{t('bot.webhookSecretValue', { defaultValue: 'Secret Value' })}</Typography.Caption>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border-color)] font-mono text-sm">
                <span className="flex-1 break-all text-[var(--nova-text-primary)]">
                  {showSecret ? selectedBot.webhookSecret : '••••••••••••••••••••••••••••••••'}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]">
              <div>
                <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.webhookLastRotated', { defaultValue: 'Last Rotated' })}</Typography.Caption>
                <Typography.Caption className="text-[var(--nova-text-primary)] font-mono">
                  {selectedBot.webhookSecretRotatedAt ? new Date(selectedBot.webhookSecretRotatedAt).toLocaleString() : t('bot.never', { defaultValue: 'Never' })}
                </Typography.Caption>
              </div>
              <div>
                <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.webhookGateway', { defaultValue: 'Gateway URL' })}</Typography.Caption>
                <a href={selectedBot.manifest.gatewayUrl!} target="_blank" rel="noopener noreferrer" className="text-[var(--nova-accent-color)] truncate max-w-xs block hover:underline">
                  {selectedBot.manifest.gatewayUrl}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 md:hidden">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-white font-medium shadow-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('common.back')}
        </button>
      </div>
    </div>
  );
};

export default BotAnalyticsScreen;