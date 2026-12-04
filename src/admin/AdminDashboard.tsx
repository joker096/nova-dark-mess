import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { TFunction } from 'i18next';
import { Typography, NovaCard, NovaButton, NovaInput, NovaSelect } from '../lib/ui';
import { TOUCH_TARGET } from '../lib/ui/designTokens';
import {
  IconLayoutDashboard as DashboardIcon,
  IconCurrencyDollar as RevenueIcon,
  IconCreditCard,
  IconShieldCheck as EridIcon,
  IconSettings as SettingsIcon,
  IconUsers,
  IconArrowLeft as ArrowLeftIcon,
  IconRefresh as RefreshIcon,
  IconDownload as DownloadIcon,
  IconFilter as FilterIcon,
  IconCalendar as CalendarIcon,
  IconAlertCircle as AlertIcon,
  IconCheck as CheckIcon,
  IconX as XIcon,
  IconEdit as EditIcon,
  IconTrash as TrashIcon,
  IconPlus as PlusIcon,
  IconSearch as SearchIcon,
  IconExternalLink as ExternalLinkIcon,
  IconInfoCircle as InfoIcon,
  IconClock,
  IconEye,
  IconMouse,
  IconChartBar,
  IconCurrencyDollar,
} from '@tabler/icons-react';

interface Channel {
  id: string;
  name: string;
  subscribers: number;
  isVerified: boolean;
  payoutAccountId?: string;
}

interface PayoutAccount {
  id: string;
  channelId: string;
  type: 'crypto' | 'bank';
  details: Record<string, string>;
  status: 'pending' | 'verified' | 'rejected';
  createdAt: string;
}

interface Payout {
  id: string;
  channelId: string;
  periodFrom: number;
  periodTo: number;
  grossRevenueCents: number;
  taxCents: number;
  netRevenueCents: number;
  adminShareCents: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  txid?: string;
  createdAt: string;
  completedAt?: string;
}

interface ERIDRecord {
  creativeId: string;
  campaignId: string;
  advertiserName: string;
  erid: string;
  status: 'registered' | 'mock';
  createdAt: string;
}

interface AdStats {
  impressions: number;
  clicks: number;
  ctr: number;
  revenueCents: number;
  estimatedPayoutCents: number;
  period: { from: number; to: number };
}

interface TaxCalculation {
  revenue_cents: number;
  tax_cents: number;
  net_cents: number;
  rate: number;
}

const AD_SERVER_URL = import.meta.env.VITE_AD_SERVER_URL || 'http://localhost:8080';
const ADMIN_TOKEN = import.meta.env.VITE_AD_ADMIN_TOKEN || '';

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T | null> {
  try {
    const res = await fetch(`${AD_SERVER_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ADMIN_TOKEN}`,
        ...options.headers,
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    return await res.json() as T;
  } catch {
    return null;
  }
}

const formatCurrency = (cents: number) => {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 2,
  }).format(cents / 100);
};

const formatDate = (timestamp: number | string) => {
  const date = typeof timestamp === 'string' ? new Date(timestamp) : new Date(timestamp);
  return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'verified': case 'completed': case 'registered': return 'text-green-400';
    case 'pending': case 'processing': return 'text-yellow-400';
    case 'rejected': case 'failed': return 'text-red-400';
    default: return 'text-gray-400';
  }
};

const getStatusLabel = (status: string, t: TFunction) => {
  const labels: Record<string, string> = {
    pending: t('admin.status.pending', { defaultValue: 'Pending' }),
    verified: t('admin.status.verified', { defaultValue: 'Verified' }),
    rejected: t('admin.status.rejected', { defaultValue: 'Rejected' }),
    processing: t('admin.status.processing', { defaultValue: 'Processing' }),
    completed: t('admin.status.completed', { defaultValue: 'Completed' }),
    failed: t('admin.status.failed', { defaultValue: 'Failed' }),
    registered: t('admin.status.registered', { defaultValue: 'Registered' }),
    mock: t('admin.status.mock', { defaultValue: 'Mock' }),
    not_required: t('admin.status.notRequired', { defaultValue: 'Not Required' }),
  };
  return labels[status] || status;
};

const StatCard: React.FC<{
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
}> = ({ title, value, icon, trend }) => (
  <NovaCard className="p-4">
    <div className="flex items-start justify-between">
      <div>
        <Typography.Caption className="text-[var(--nova-text-muted)]">{title}</Typography.Caption>
        <Typography.Title size="lg" className="mt-1 font-bold tabular-nums">{value}</Typography.Title>
        <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">{trend}</Typography.Caption>
      </div>
      <div className="w-12 h-12 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center shrink-0">
        {icon}
      </div>
    </div>
  </NovaCard>
);

const MetricCard: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
}> = ({ label, value, icon }) => (
  <div className="p-4 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-color)]/50">
    <div className="flex items-center gap-3">
      <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-overlay-weak)] flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <Typography.Caption className="text-[var(--nova-text-muted)]">{label}</Typography.Caption>
        <Typography.Title size="lg" className="font-bold tabular-nums">{value}</Typography.Title>
      </div>
    </div>
  </div>
);

const OverviewTab: React.FC<{
  channels: Channel[];
  stats: AdStats | null;
  taxInfo: TaxCalculation | null;
  payouts: Payout[];
  formatCurrency: (cents: number) => string;
  t: TFunction;
}> = ({ channels, stats, taxInfo, payouts, formatCurrency, t }) => {
  const totalRevenue = stats?.revenueCents || 0;
  const totalPayouts = payouts.filter(p => p.status === 'completed').reduce((sum, p) => sum + p.adminShareCents, 0);
  const pendingPayouts = payouts.filter(p => p.status === 'pending' || p.status === 'processing').reduce((sum, p) => sum + p.adminShareCents, 0);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('admin.overview.totalRevenue', { defaultValue: 'Total Revenue' })}
          value={formatCurrency(totalRevenue)}
          icon={<IconCurrencyDollar className="w-6 h-6 text-green-400" />}
          trend={t('admin.overview.last30Days', { defaultValue: 'Last 30 days' })}
        />
        <StatCard
          title={t('admin.overview.totalPaidOut', { defaultValue: 'Total Paid Out' })}
          value={formatCurrency(totalPayouts)}
          icon={<IconCreditCard className="w-6 h-6 text-blue-400" />}
          trend={t('admin.overview.allTime', { defaultValue: 'All time' })}
        />
        <StatCard
          title={t('admin.overview.pendingPayouts', { defaultValue: 'Pending Payouts' })}
          value={formatCurrency(pendingPayouts)}
          icon={<IconClock className="w-6 h-6 text-yellow-400" />}
          trend={t('admin.overview.awaitingProcessing', { defaultValue: 'Awaiting processing' })}
        />
        <StatCard
          title={t('admin.overview.activeChannels', { defaultValue: 'Active Channels' })}
          value={channels.length.toString()}
          icon={<IconUsers className="w-6 h-6 text-purple-400" />}
          trend={t('admin.overview.withMonetization', { defaultValue: 'With monetization' })}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NovaCard className="p-4">
          <div className="flex items-center justify-between mb-4">
            <Typography.Title size="md">{t('admin.overview.recentPayouts', { defaultValue: 'Recent Payouts' })}</Typography.Title>
          </div>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {payouts.slice(0, 5).length === 0 ? (
              <div className="text-center py-8 text-[var(--nova-text-muted)]">
                {t('admin.overview.noPayouts', { defaultValue: 'No payouts yet' })}
              </div>
            ) : (
              payouts.slice(0, 5).map(payout => (
                <div key={payout.id} className="flex items-center justify-between py-2 border-b border-[var(--nova-border-color)]/50 last:border-0">
                  <div>
                    <Typography.Body size="sm" className="font-medium">{payout.channelId}</Typography.Body>
                    <Typography.Caption className="text-[var(--nova-text-muted)]">{formatDate(payout.createdAt)}</Typography.Caption>
                  </div>
                  <div className="text-right">
                    <Typography.Body size="sm" className="font-medium">{formatCurrency(payout.adminShareCents)}</Typography.Body>
                    <span className={`ml-2 px-2 py-0.5 rounded text-xs ${getStatusColor(payout.status)}`}>
                      {getStatusLabel(payout.status, t)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </NovaCard>

        <NovaCard className="p-4">
          <div className="flex items-center justify-between mb-4">
            <Typography.Title size="md">{t('admin.overview.taxSummary', { defaultValue: 'Tax Summary (3%)' })}</Typography.Title>
          </div>
          {taxInfo ? (
            <div className="space-y-3">
              <div className="flex justify-between">
                <Typography.Body>{t('admin.overview.grossRevenue', { defaultValue: 'Gross Revenue' })}</Typography.Body>
                <Typography.Body className="font-medium">{formatCurrency(taxInfo.revenue_cents)}</Typography.Body>
              </div>
              <div className="flex justify-between text-red-400">
                <Typography.Body>{t('admin.overview.adTax', { defaultValue: 'Ad Tax (3%)' })}</Typography.Body>
                <Typography.Body className="font-medium">{formatCurrency(taxInfo.tax_cents)}</Typography.Body>
              </div>
              <div className="flex justify-between border-t border-[var(--nova-border-color)]/50 pt-3">
                <Typography.Body className="font-semibold">{t('admin.overview.netRevenue', { defaultValue: 'Net Revenue' })}</Typography.Body>
                <Typography.Body className="font-semibold text-green-400">{formatCurrency(taxInfo.net_cents)}</Typography.Body>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-[var(--nova-text-muted)]">
              {t('admin.overview.selectChannel', { defaultValue: 'Select a channel to see tax details' })}
            </div>
          )}
        </NovaCard>
      </div>
    </div>
  );
};

const RevenueTab: React.FC<{
  channels: Channel[];
  selectedChannel: string;
  stats: AdStats | null;
  taxInfo: TaxCalculation | null;
  dateRange: { from: number; to: number };
  setDateRange: React.Dispatch<React.SetStateAction<{ from: number; to: number }>>;
  formatCurrency: (cents: number) => string;
  formatDate: (timestamp: number | string) => string;
  t: TFunction;
  loadData: () => void;
}> = ({ channels, selectedChannel, stats, taxInfo, dateRange, setDateRange, formatCurrency, formatDate, t, loadData }) => {
  const channel = channels.find(c => c.id === selectedChannel);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {channel && (
        <NovaCard className="p-4">
          <div className="flex items-center justify-between mb-4">
            <Typography.Title size="md">{t('admin.revenue.channelDetails', { defaultValue: 'Channel Details' })}</Typography.Title>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.revenue.name', { defaultValue: 'Name' })}</Typography.Caption>
              <Typography.Body className="font-medium">{channel.name}</Typography.Body>
            </div>
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.revenue.subscribers', { defaultValue: 'Subscribers' })}</Typography.Caption>
              <Typography.Body className="font-medium tabular-nums">{channel.subscribers.toLocaleString()}</Typography.Body>
            </div>
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.revenue.verified', { defaultValue: 'Verified' })}</Typography.Caption>
              <Typography.Body className="font-medium">{channel.isVerified ? t('common.yes', { defaultValue: 'Yes' }) : t('common.no', { defaultValue: 'No' })}</Typography.Body>
            </div>
          </div>
        </NovaCard>
      )}

      <NovaCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <Typography.Title size="md">{t('admin.revenue.period', { defaultValue: 'Period' })}</Typography.Title>
          <div className="flex items-center gap-4">
            <NovaInput
              type="date"
              value={new Date(dateRange.from).toISOString().split('T')[0]}
              onChange={e => setDateRange({ ...dateRange, from: new Date(e.target.value).getTime() })}
              className="w-40"
            />
            <Typography.Body className="text-[var(--nova-text-muted)]">—</Typography.Body>
            <NovaInput
              type="date"
              value={new Date(dateRange.to).toISOString().split('T')[0]}
              onChange={e => setDateRange({ ...dateRange, to: new Date(e.target.value).getTime() })}
              className="w-40"
            />
            <NovaButton size="sm" onClick={loadData} leftIcon={<RefreshIcon className="w-4 h-4" />}>
              {t('common.apply', { defaultValue: 'Apply' })}
            </NovaButton>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <MetricCard
              label={t('admin.revenue.impressions', { defaultValue: 'Impressions' })}
              value={stats.impressions.toLocaleString()}
              icon={<IconEye className="w-5 h-5 text-blue-400" />}
            />
            <MetricCard
              label={t('admin.revenue.clicks', { defaultValue: 'Clicks' })}
              value={stats.clicks.toLocaleString()}
              icon={<IconMouse className="w-5 h-5 text-green-400" />}
            />
            <MetricCard
              label={t('admin.revenue.ctr', { defaultValue: 'CTR' })}
              value={`${stats.ctr.toFixed(2)}%`}
              icon={<IconChartBar className="w-5 h-5 text-purple-400" />}
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Typography.Title size="sm" className="mb-3">{t('admin.revenue.revenue', { defaultValue: 'Revenue' })}</Typography.Title>
            <div className="space-y-3">
              <div className="flex justify-between p-3 rounded-xl bg-[var(--nova-surface)]">
                <Typography.Body>{t('admin.revenue.gross', { defaultValue: 'Gross Revenue' })}</Typography.Body>
                <Typography.Body className="font-medium">{formatCurrency(stats?.revenueCents || 0)}</Typography.Body>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[var(--nova-surface)] text-red-400">
                <Typography.Body>{t('admin.revenue.tax', { defaultValue: 'Ad Tax (3%)' })}</Typography.Body>
                <Typography.Body className="font-medium">{formatCurrency(taxInfo?.tax_cents || 0)}</Typography.Body>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30">
                <Typography.Body className="font-semibold">{t('admin.revenue.net', { defaultValue: 'Net Revenue' })}</Typography.Body>
                <Typography.Body className="font-semibold text-green-400">{formatCurrency(taxInfo?.net_cents || 0)}</Typography.Body>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[var(--nova-surface)]">
                <Typography.Body>{t('admin.revenue.adminShare', { defaultValue: 'Admin Share (50%)' })}</Typography.Body>
                <Typography.Body className="font-medium text-blue-400">{formatCurrency(stats?.estimatedPayoutCents || 0)}</Typography.Body>
              </div>
            </div>
          </div>

          <div>
            <Typography.Title size="sm" className="mb-3">{t('admin.revenue.payoutCalculation', { defaultValue: 'Payout Calculation' })}</Typography.Title>
            <div className="space-y-2 text-sm">
              <div className="font-mono text-xs bg-[var(--nova-surface)] p-3 rounded-xl space-y-1">
                <div>{t('admin.revenue.calc1', { defaultValue: 'Gross Revenue × 0.5 = Admin Share' })}</div>
                <div>{t('admin.revenue.calc2', { defaultValue: 'Gross Revenue × 0.03 = Tax (Gov. Decree 1224)' })}</div>
                <div>{t('admin.revenue.calc3', { defaultValue: 'Net = Gross - Tax' })}</div>
              </div>
            </div>
          </div>
        </div>
      </NovaCard>
    </div>
  );
};

const PayoutsTab: React.FC<{
  payouts: Payout[];
  payoutAccounts: PayoutAccount[];
  channels: Channel[];
  formatCurrency: (cents: number) => string;
  formatDate: (timestamp: number | string) => string;
  t: TFunction;
}> = ({ payouts, payoutAccounts, channels, formatCurrency, formatDate, t }) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPayout, setNewPayout] = useState({ channelId: '', periodFrom: '', periodTo: '' });

  const filteredPayouts = payouts.filter(p => filterStatus === 'all' || p.status === filterStatus);

  const handleCreatePayout = async () => {
    if (!newPayout.channelId || !newPayout.periodFrom || !newPayout.periodTo) return;
    try {
      await fetch(`${AD_SERVER_URL}/v1/payouts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ADMIN_TOKEN}` },
        body: JSON.stringify({
          channel_id: newPayout.channelId,
          period_from: new Date(newPayout.periodFrom).getTime(),
          period_to: new Date(newPayout.periodTo).getTime(),
        }),
      });
      setShowCreateModal(false);
      setNewPayout({ channelId: '', periodFrom: '', periodTo: '' });
    } catch (error) {
      console.error('Failed to create payout:', error);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Typography.Title size="lg">{t('admin.payouts.title', { defaultValue: 'Payouts' })}</Typography.Title>
        <NovaButton onClick={() => setShowCreateModal(true)} leftIcon={<PlusIcon className="w-4 h-4" />}>
          {t('admin.payouts.create', { defaultValue: 'Create Payout' })}
        </NovaButton>
      </div>

      <NovaCard className="p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <NovaSelect
            value={filterStatus}
            onChange={setFilterStatus}
            options={[
              { value: 'all', label: t('admin.filters.all', { defaultValue: 'All' }) },
              { value: 'pending', label: t('admin.status.pending', { defaultValue: 'Pending' }) },
              { value: 'processing', label: t('admin.status.processing', { defaultValue: 'Processing' }) },
              { value: 'completed', label: t('admin.status.completed', { defaultValue: 'Completed' }) },
              { value: 'failed', label: t('admin.status.failed', { defaultValue: 'Failed' }) },
            ]}
            className="w-40"
          />
        </div>
      </NovaCard>

      <NovaCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.channel', { defaultValue: 'Channel' })}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.period', { defaultValue: 'Period' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.gross', { defaultValue: 'Gross' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.tax', { defaultValue: 'Tax (3%)' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.net', { defaultValue: 'Net' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.adminShare', { defaultValue: 'Admin Share' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.status', { defaultValue: 'Status' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.txid', { defaultValue: 'TXID' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.payouts.created', { defaultValue: 'Created' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('common.actions', { defaultValue: 'Actions' })}</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayouts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-[var(--nova-text-muted)]">
                    {t('admin.payouts.empty', { defaultValue: 'No payouts found' })}
                  </td>
                </tr>
              ) : (
                filteredPayouts.map(payout => (
                  <tr key={payout.id} className="border-b border-[var(--nova-border-color)]/50 hover:bg-[var(--nova-overlay-weak)]">
                    <td className="px-4 py-3">
                      <Typography.Body size="sm" className="font-medium">{payout.channelId}</Typography.Body>
                      <Typography.Caption className="text-[var(--nova-text-muted)]">{channels.find(c => c.id === payout.channelId)?.name || ''}</Typography.Caption>
                    </td>
                    <td className="px-4 py-3">
                      <Typography.Body size="sm">{formatDate(payout.periodFrom)} — {formatDate(payout.periodTo)}</Typography.Body>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(payout.grossRevenueCents)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-red-400">{formatCurrency(payout.taxCents)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-green-400">{formatCurrency(payout.netRevenueCents)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium text-blue-400">{formatCurrency(payout.adminShareCents)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(payout.status)}`}>
                        {getStatusLabel(payout.status, t)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {payout.txid ? (
                        <Typography.Body size="sm" className="font-mono text-[var(--nova-text-secondary)]">{payout.txid.slice(0, 16)}...</Typography.Body>
                      ) : (
                        <Typography.Body size="sm" className="text-[var(--nova-text-muted)]">—</Typography.Body>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Typography.Body size="sm">{formatDate(payout.createdAt)}</Typography.Body>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {payout.status === 'pending' && (
                        <NovaButton
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await fetch(`${AD_SERVER_URL}/v1/payouts/${payout.id}/complete`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ADMIN_TOKEN}` },
                              body: JSON.stringify({ txid: `tx_${Date.now()}` }),
                            });
                          }}
                        >
                          {t('admin.payouts.complete', { defaultValue: 'Complete' })}
                        </NovaButton>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </NovaCard>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setShowCreateModal(false)}>
          <NovaCard className="w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <Typography.Title size="lg" className="mb-4">{t('admin.payouts.create', { defaultValue: 'Create Payout' })}</Typography.Title>
            <div className="space-y-4">
              <div>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.payouts.channel', { defaultValue: 'Channel' })}</Typography.Caption>
                <NovaSelect
                  value={newPayout.channelId}
                  onChange={v => setNewPayout({ ...newPayout, channelId: v })}
                  options={channels.map(c => ({ value: c.id, label: c.name }))}
                  placeholder={t('admin.payouts.selectChannel', { defaultValue: 'Select channel' })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.payouts.from', { defaultValue: 'From' })}</Typography.Caption>
                  <NovaInput
                    type="date"
                    value={newPayout.periodFrom}
                    onChange={e => setNewPayout({ ...newPayout, periodFrom: e.target.value })}
                  />
                </div>
                <div>
                  <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.payouts.to', { defaultValue: 'To' })}</Typography.Caption>
                  <NovaInput
                    type="date"
                    value={newPayout.periodTo}
                    onChange={e => setNewPayout({ ...newPayout, periodTo: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <NovaButton variant="ghost" onClick={() => setShowCreateModal(false)}>
                  {t('common.cancel', { defaultValue: 'Cancel' })}
                </NovaButton>
                <NovaButton onClick={handleCreatePayout} disabled={!newPayout.channelId || !newPayout.periodFrom || !newPayout.periodTo}>
                  {t('common.create', { defaultValue: 'Create' })}
                </NovaButton>
              </div>
            </div>
          </NovaCard>
        </div>
      )}
    </div>
  );
};

const ERIDTab: React.FC<{
  eridRecords: ERIDRecord[];
  formatDate: (timestamp: number | string) => string;
  t: TFunction;
}> = ({ eridRecords, formatDate, t }) => {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Typography.Title size="lg">{t('admin.erid.title', { defaultValue: 'ERID / ORD Registry' })}</Typography.Title>
        <NovaButton variant="ghost" leftIcon={<ExternalLinkIcon className="w-4 h-4" />}>
          {t('admin.erid.openOrd', { defaultValue: 'Open ORD Portal' })}
        </NovaButton>
      </div>

      <NovaCard className="p-4 mb-6 bg-[var(--nova-accent-color)]/10 border-[var(--nova-accent-color)]/30">
        <div className="flex items-start gap-3">
          <InfoIcon className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0 mt-0.5" />
          <div className="text-sm text-[var(--nova-text-primary)]">
            <Typography.Body className="font-medium mb-1">{t('admin.erid.infoTitle', { defaultValue: 'About ERID' })}</Typography.Body>
            <Typography.Body>{t('admin.erid.infoText', { defaultValue: 'ERID (ЕРИД) is the Unified Register ID for advertising data required by Russian law (347-FZ). All ads shown in channels must carry a valid ERID. Nova integrates with ORD operators (Yandex, VK, etc.) to automatically register creatives and generate ERIDs. Mock ERIDs are used when real credentials are not configured.' })}</Typography.Body>
          </div>
        </div>
      </NovaCard>

      <NovaCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.erid.creative', { defaultValue: 'Creative ID' })}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.erid.campaign', { defaultValue: 'Campaign ID' })}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.erid.advertiser', { defaultValue: 'Advertiser' })}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.erid.erid', { defaultValue: 'ERID' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.erid.status', { defaultValue: 'Status' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.erid.created', { defaultValue: 'Created' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('common.actions', { defaultValue: 'Actions' })}</th>
              </tr>
            </thead>
            <tbody>
              {eridRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[var(--nova-text-muted)]">
                    {t('admin.erid.empty', { defaultValue: 'No ERID records yet. Create a creative to generate one.' })}
                  </td>
                </tr>
              ) : (
                eridRecords.map(record => (
                  <tr key={record.creativeId} className="border-b border-[var(--nova-border-color)]/50 hover:bg-[var(--nova-overlay-weak)]">
                    <td className="px-4 py-3 font-mono text-sm">{record.creativeId}</td>
                    <td className="px-4 py-3 font-mono text-sm">{record.campaignId}</td>
                    <td className="px-4 py-3">{record.advertiserName}</td>
                    <td className="px-4 py-3 font-mono text-sm">
                      <code className="bg-[var(--nova-surface)] px-2 py-1 rounded">{record.erid}</code>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(record.status)}`}>
                        {getStatusLabel(record.status, t)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">{formatDate(record.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <NovaButton size="sm" variant="ghost" leftIcon={<ExternalLinkIcon className="w-3 h-3" />}>
                        {t('admin.erid.verify', { defaultValue: 'Verify' })}
                      </NovaButton>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </NovaCard>
    </div>
  );
};

const ChannelsTab: React.FC<{
  channels: Channel[];
  payoutAccounts: PayoutAccount[];
  formatDate: (timestamp: number | string) => string;
  t: TFunction;
}> = ({ channels, payoutAccounts, formatDate, t }) => {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Typography.Title size="lg">{t('admin.channels.title', { defaultValue: 'Monetized Channels' })}</Typography.Title>

      <NovaCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.channels.name', { defaultValue: 'Channel' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.channels.subscribers', { defaultValue: 'Subscribers' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.channels.verified', { defaultValue: 'Verified' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.channels.payoutAccount', { defaultValue: 'Payout Account' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.channels.accountStatus', { defaultValue: 'Account Status' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('common.actions', { defaultValue: 'Actions' })}</th>
              </tr>
            </thead>
            <tbody>
              {channels.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[var(--nova-text-muted)]">
                    {t('admin.channels.empty', { defaultValue: 'No monetized channels yet' })}
                  </td>
                </tr>
              ) : (
                channels.map(channel => {
                  const account = payoutAccounts.find(a => a.channelId === channel.id);
                  return (
                    <tr key={channel.id} className="border-b border-[var(--nova-border-color)]/50 hover:bg-[var(--nova-overlay-weak)]">
                      <td className="px-4 py-3">
                        <Typography.Body className="font-medium">{channel.name}</Typography.Body>
                        <Typography.Caption className="text-[var(--nova-text-muted)] font-mono">{channel.id}</Typography.Caption>
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums">{channel.subscribers.toLocaleString()}</td>
                      <td className="px-4 py-3 text-center">
                        {channel.isVerified ? (
                          <CheckIcon className="w-5 h-5 text-green-400 mx-auto" />
                        ) : (
                          <XIcon className="w-5 h-5 text-red-400 mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {account ? (
                          <Typography.Body size="sm" className="font-mono">{account.type}</Typography.Body>
                        ) : (
                          <Typography.Body size="sm" className="text-[var(--nova-text-muted)]">{t('admin.channels.noAccount', { defaultValue: 'Not configured' })}</Typography.Body>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {account ? (
                          <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(account.status)}`}>
                            {getStatusLabel(account.status, t)}
                          </span>
                        ) : (
                          <Typography.Body size="sm" className="text-[var(--nova-text-muted)]">—</Typography.Body>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!account && (
                          <NovaButton size="sm" variant="ghost" leftIcon={<PlusIcon className="w-3 h-3" />}>
                            {t('admin.channels.addAccount', { defaultValue: 'Add Account' })}
                          </NovaButton>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </NovaCard>
    </div>
  );
};

const BloggerTab: React.FC<{
  bloggerRegistry: any[];
  formatDate: (timestamp: number | string) => string;
  t: TFunction;
}> = ({ bloggerRegistry, formatDate, t }) => {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Typography.Title size="lg">{t('admin.blogger.title', { defaultValue: 'Blogger Registry (Roskomnadzor)' })}</Typography.Title>
      </div>

      <NovaCard className="p-4 mb-6 bg-yellow-500/10 border-yellow-500/30">
        <div className="flex items-start gap-3">
          <AlertIcon className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
          <div className="text-sm text-[var(--nova-text-primary)]">
            <Typography.Body className="font-medium mb-1">{t('admin.blogger.infoTitle', { defaultValue: 'Blogger Registry Requirements' })}</Typography.Body>
            <Typography.Body>{t('admin.blogger.infoText', { defaultValue: 'Per Russian law (Government Decree 1224), channels with 10,000+ subscribers must be registered in the Roskomnadzor Blogger Registry. Nova automatically checks subscriber counts and flags channels that require registration. Channel admins must manually complete registration on the RKH portal and update the status here.' })}</Typography.Body>
          </div>
        </div>
      </NovaCard>

      <NovaCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.blogger.channel', { defaultValue: 'Channel' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.blogger.subscribers', { defaultValue: 'Subscribers' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.blogger.status', { defaultValue: 'Status' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.blogger.registryNumber', { defaultValue: 'Registry Number' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('admin.blogger.lastChecked', { defaultValue: 'Last Checked' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('common.actions', { defaultValue: 'Actions' })}</th>
              </tr>
            </thead>
            <tbody>
              {bloggerRegistry.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[var(--nova-text-muted)]">
                    {t('admin.blogger.empty', { defaultValue: 'No registry entries yet. Channels are checked automatically.' })}
                  </td>
                </tr>
              ) : (
                bloggerRegistry.map(entry => (
                  <tr key={entry.channelId} className="border-b border-[var(--nova-border-color)]/50 hover:bg-[var(--nova-overlay-weak)]">
                    <td className="px-4 py-3">
                      <Typography.Body className="font-medium">{entry.channel_name}</Typography.Body>
                      <Typography.Caption className="text-[var(--nova-text-muted)] font-mono">{entry.channelId}</Typography.Caption>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">{entry.subscribers.toLocaleString()}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(entry.status)}`}>
                        {getStatusLabel(entry.status, t)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-sm">
                      {entry.registryNumber || '—'}
                    </td>
                    <td className="px-4 py-3 text-center">{formatDate(entry.checkedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {entry.status === 'pending' && (
                        <NovaButton size="sm" variant="ghost" onClick={() => {
                          // Would call update API
                        }}>
                          {t('admin.blogger.markRegistered', { defaultValue: 'Mark Registered' })}
                        </NovaButton>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </NovaCard>
    </div>
  );
};

export const AdminDashboard: React.FC = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'overview' | 'revenue' | 'payouts' | 'erid' | 'channels' | 'blogger'>('overview');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [payoutAccounts, setPayoutAccounts] = useState<PayoutAccount[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [eridRecords, setEridRecords] = useState<ERIDRecord[]>([]);
  const [bloggerRegistry, setBloggerRegistry] = useState<any[]>([]);
  const [stats, setStats] = useState<AdStats | null>(null);
  const [taxInfo, setTaxInfo] = useState<TaxCalculation | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedChannel, setSelectedChannel] = useState<string>('');
  const [dateRange, setDateRange] = useState<{ from: number; to: number }>({
    from: Date.now() - 30 * 24 * 60 * 60 * 1000,
    to: Date.now(),
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const channelsRes = await apiFetch<{ channels: Channel[] }>('/v1/ads/channels?limit=100');
      if (channelsRes?.channels) {
        setChannels(channelsRes.channels);
        if (!selectedChannel && channelsRes.channels.length > 0) {
          setSelectedChannel(channelsRes.channels[0].id);
        }
      }

      const accountsRes = await apiFetch<{ accounts: PayoutAccount[] }>('/v1/payouts/accounts');
      if (accountsRes?.accounts) setPayoutAccounts(accountsRes.accounts);

      const payoutsRes = await apiFetch<{ payouts: Payout[] }>('/v1/payouts');
      if (payoutsRes?.payouts) setPayouts(payoutsRes.payouts);

      const eridRes = await apiFetch<{ records: ERIDRecord[] }>('/v1/erid/list');
      if (eridRes?.records) setEridRecords(eridRes.records);

      const bloggerRes = await apiFetch<{ entries: any[] }>('/v1/blogger-registry/list');
      if (bloggerRes?.entries) setBloggerRegistry(bloggerRes.entries);

      if (selectedChannel) {
        const statsRes = await apiFetch<AdStats>(
          `/v1/ads/stats?channel_id=${selectedChannel}&from=${dateRange.from}&to=${dateRange.to}`
        );
        if (statsRes) setStats(statsRes);

        const taxRes = await apiFetch<TaxCalculation>(
          `/v1/tax/calculate?revenue_cents=${statsRes?.revenueCents || 0}`
        );
        if (taxRes) setTaxInfo(taxRes);
      }
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedChannel, dateRange.from, dateRange.to]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const tabs = [
    { id: 'overview', label: t('admin.tabs.overview', { defaultValue: 'Overview' }), icon: <DashboardIcon className="w-4 h-4" /> },
    { id: 'revenue', label: t('admin.tabs.revenue', { defaultValue: 'Revenue' }), icon: <RevenueIcon className="w-4 h-4" /> },
    { id: 'payouts', label: t('admin.tabs.payouts', { defaultValue: 'Payouts' }), icon: <IconCreditCard className="w-4 h-4" /> },
    { id: 'erid', label: t('admin.tabs.erid', { defaultValue: 'ERID / ORD' }), icon: <EridIcon className="w-4 h-4" /> },
    { id: 'channels', label: t('admin.tabs.channels', { defaultValue: 'Channels' }), icon: <IconUsers className="w-4 h-4" /> },
    { id: 'blogger', label: t('admin.tabs.blogger', { defaultValue: 'Blogger Registry' }), icon: <AlertIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="flex h-screen bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
      <aside className="w-64 flex flex-col border-r border-[var(--nova-border-color)] bg-[var(--nova-surface)] shrink-0">
        <div className="flex items-center gap-2 px-4 py-4 border-b border-[var(--nova-border-color)]">
          <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)] flex items-center justify-center shrink-0">
            <DashboardIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          </div>
          <Typography.Title size="lg" className="text-[var(--nova-text-primary)]">
            Nova Admin
          </Typography.Title>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]'
                  : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-[var(--nova-border-color)]">
          <Typography.Caption className="text-[var(--nova-text-muted)] px-3">
            {t('admin.version', { defaultValue: 'v1.0.0' })}
          </Typography.Caption>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface)] shrink-0">
          <div className="flex items-center gap-4">
            <Typography.Title size="lg" className="text-[var(--nova-text-primary)]">
              {tabs.find(t => t.id === activeTab)?.label}
            </Typography.Title>
          </div>
          <div className="flex items-center gap-3">
            {activeTab !== 'overview' && (
              <div className="flex items-center gap-2">
                <NovaSelect
                  value={selectedChannel}
                  onChange={setSelectedChannel}
                  options={channels.map(c => ({ value: c.id, label: c.name }))}
                  placeholder={t('admin.selectChannel', { defaultValue: 'Select channel...' })}
                  className="w-64"
                />
                <NovaButton
                  variant="ghost"
                  size="sm"
                  onClick={loadData}
                  disabled={loading}
                  leftIcon={<RefreshIcon className="w-4 h-4" />}
                >
                  {t('common.refresh', { defaultValue: 'Refresh' })}
                </NovaButton>
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-11 w-11 border-2 border-[var(--nova-accent-color)] border-t-transparent" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewTab channels={channels} stats={stats} taxInfo={taxInfo} payouts={payouts} formatCurrency={formatCurrency} t={t} />
              )}
              {activeTab === 'revenue' && (
                <RevenueTab channels={channels} selectedChannel={selectedChannel} stats={stats} taxInfo={taxInfo} dateRange={dateRange} setDateRange={setDateRange} formatCurrency={formatCurrency} formatDate={formatDate} t={t} loadData={loadData} />
              )}
              {activeTab === 'payouts' && (
                <PayoutsTab payouts={payouts} payoutAccounts={payoutAccounts} channels={channels} formatCurrency={formatCurrency} formatDate={formatDate} t={t} />
              )}
              {activeTab === 'erid' && (
                <ERIDTab eridRecords={eridRecords} formatDate={formatDate} t={t} />
              )}
              {activeTab === 'channels' && (
                <ChannelsTab channels={channels} payoutAccounts={payoutAccounts} formatDate={formatDate} t={t} />
              )}
              {activeTab === 'blogger' && (
                <BloggerTab bloggerRegistry={bloggerRegistry} formatDate={formatDate} t={t} />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};