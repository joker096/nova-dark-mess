import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { TFunction } from 'i18next';
import { Typography, NovaCard, NovaButton, NovaInput, NovaSelect, NovaTextarea } from '../lib/ui';
import { TOUCH_TARGET } from '../lib/ui/designTokens';
import {
  IconLayoutDashboard as DashboardIcon,
  IconPlus as PlusIcon,
  IconEdit as EditIcon,
  IconTrash as TrashIcon,
  IconEye as EyeIcon,
  IconChartBar as ChartIcon,
  IconFileText as CreativeIcon,
  IconSettings as SettingsIcon,
  IconRefresh as RefreshIcon,
  IconSearch as SearchIcon,
  IconFilter as FilterIcon,
  IconDownload as DownloadIcon,
  IconExternalLink as ExternalLinkIcon,
  IconAlertCircle as AlertIcon,
  IconCheck as CheckIcon,
  IconX as XIcon,
  IconArrowLeft as ArrowLeftIcon,
  IconCreditCard as PaymentIcon,
  IconShieldCheck as EridIcon,
  IconCurrencyDollar,
  IconEye,
  IconMouse,
  IconChartBar,
} from '@tabler/icons-react';

interface Campaign {
  id: string;
  advertiserId: string;
  name: string;
  status: 'draft' | 'active' | 'paused' | 'completed';
  budgetCents: number;
  spentCents: number;
  cpmCents: number;
  targeting: Record<string, any>;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
}

interface Creative {
  id: string;
  campaignId: string;
  title: string;
  body: string;
  imageUrl: string;
  clickUrl: string;
  ctaLabel: string;
  markedAsAd: boolean;
  erid?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  advertiserName?: string;
  advertiserInn?: string;
  advertiserOgrn?: string;
}

interface AdStats {
  impressions: number;
  clicks: number;
  ctr: number;
  spentCents: number;
  period: { from: number; to: number };
}

const AD_SERVER_URL = import.meta.env.VITE_AD_SERVER_URL || 'http://localhost:8080';
const ADVERTISER_TOKEN = import.meta.env.VITE_AD_ADVERTISER_TOKEN || '';

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T | null> {
  try {
    const res = await fetch(`${AD_SERVER_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ADVERTISER_TOKEN}`,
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

const formatDate = (timestamp: string) => {
  return new Date(timestamp).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'active': case 'approved': return 'text-green-400';
    case 'draft': case 'pending': return 'text-yellow-400';
    case 'paused': return 'text-blue-400';
    case 'completed': return 'text-purple-400';
    case 'rejected': return 'text-red-400';
    default: return 'text-gray-400';
  }
};

const getStatusLabel = (status: string, t: TFunction) => {
  const labels: Record<string, string> = {
    draft: t('advertiser.status.draft', { defaultValue: 'Draft' }),
    active: t('advertiser.status.active', { defaultValue: 'Active' }),
    paused: t('advertiser.status.paused', { defaultValue: 'Paused' }),
    completed: t('advertiser.status.completed', { defaultValue: 'Completed' }),
    pending: t('advertiser.status.pending', { defaultValue: 'Pending Review' }),
    approved: t('advertiser.status.approved', { defaultValue: 'Approved' }),
    rejected: t('advertiser.status.rejected', { defaultValue: 'Rejected' }),
  };
  return labels[status] || status;
};

const StatCard: React.FC<{
  title: string;
  value: string;
  icon: React.ReactNode;
}> = ({ title, value, icon }) => (
  <NovaCard className="p-4">
    <div className="flex items-start justify-between">
      <div>
        <Typography.Caption className="text-[var(--nova-text-muted)]">{title}</Typography.Caption>
        <Typography.Title size="lg" className="mt-1 font-bold tabular-nums">{value}</Typography.Title>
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

const DashboardTab: React.FC<{
  campaigns: Campaign[];
  creatives: Creative[];
  stats: AdStats | null;
  formatCurrency: (cents: number) => string;
  t: TFunction;
}> = ({ campaigns, creatives, stats, formatCurrency, t }) => {
  const activeCampaigns = campaigns.filter(c => c.status === 'active').length;
  const totalBudget = campaigns.reduce((sum, c) => sum + c.budgetCents, 0);
  const totalSpent = campaigns.reduce((sum, c) => sum + c.spentCents, 0);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('advertiser.dashboard.activeCampaigns', { defaultValue: 'Active Campaigns' })}
          value={activeCampaigns.toString()}
          icon={<ChartIcon className="w-6 h-6 text-green-400" />}
        />
        <StatCard
          title={t('advertiser.dashboard.totalBudget', { defaultValue: 'Total Budget' })}
          value={formatCurrency(totalBudget)}
          icon={<PaymentIcon className="w-6 h-6 text-blue-400" />}
        />
        <StatCard
          title={t('advertiser.dashboard.totalSpent', { defaultValue: 'Total Spent' })}
          value={formatCurrency(totalSpent)}
          icon={<IconCurrencyDollar className="w-6 h-6 text-purple-400" />}
        />
        <StatCard
          title={t('advertiser.dashboard.totalCreatives', { defaultValue: 'Total Creatives' })}
          value={creatives.length.toString()}
          icon={<CreativeIcon className="w-6 h-6 text-orange-400" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NovaCard className="p-4">
          <Typography.Title size="md" className="mb-4">{t('advertiser.dashboard.campaignPerformance', { defaultValue: 'Campaign Performance' })}</Typography.Title>
          <div className="space-y-3">
            {campaigns.slice(0, 5).map(campaign => (
              <div key={campaign.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-color)]/50">
                <div className="flex items-center gap-3">
                  <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center shrink-0">
                    <ChartIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--nova-accent-color)]" />
                  </div>
                  <div>
                    <Typography.Body className="font-medium">{campaign.name}</Typography.Body>
                    <Typography.Caption className="text-[var(--nova-text-muted)]">{formatCurrency(campaign.spentCents)} / {formatCurrency(campaign.budgetCents)}</Typography.Caption>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(campaign.status)}`}>
                    {getStatusLabel(campaign.status, t)}
                  </span>
                </div>
              </div>
            ))}
            {campaigns.length === 0 && (
              <div className="text-center py-8 text-[var(--nova-text-muted)]">
                {t('advertiser.dashboard.noCampaigns', { defaultValue: 'No campaigns yet. Create your first campaign!' })}
              </div>
            )}
          </div>
        </NovaCard>

        <NovaCard className="p-4">
          <Typography.Title size="md" className="mb-4">{t('advertiser.dashboard.overview', { defaultValue: 'Overview' })}</Typography.Title>
          {stats ? (
            <div className="grid grid-cols-2 gap-4">
              <MetricCard label={t('advertiser.dashboard.impressions', { defaultValue: 'Impressions' })} value={stats.impressions.toLocaleString()} icon={<IconEye className="w-5 h-5 text-blue-400" />} />
              <MetricCard label={t('advertiser.dashboard.clicks', { defaultValue: 'Clicks' })} value={stats.clicks.toLocaleString()} icon={<IconMouse className="w-5 h-5 text-green-400" />} />
              <MetricCard label={t('advertiser.dashboard.ctr', { defaultValue: 'CTR' })} value={`${stats.ctr.toFixed(2)}%`} icon={<IconChartBar className="w-5 h-5 text-purple-400" />} />
              <MetricCard label={t('advertiser.dashboard.spent', { defaultValue: 'Spent' })} value={formatCurrency(stats.spentCents)} icon={<IconCurrencyDollar className="w-5 h-5 text-orange-400" />} />
            </div>
          ) : (
            <div className="text-center py-8 text-[var(--nova-text-muted)]">
              {t('advertiser.dashboard.selectCampaign', { defaultValue: 'Select a campaign to see stats' })}
            </div>
          )}
        </NovaCard>
      </div>
    </div>
  );
};

const CampaignsTab: React.FC<{
  campaigns: Campaign[];
  selectedCampaign: string;
  setSelectedCampaign: React.Dispatch<React.SetStateAction<string>>;
  formatCurrency: (cents: number) => string;
  formatDate: (timestamp: string) => string;
  t: TFunction;
  showCampaignModal: boolean;
  setShowCampaignModal: React.Dispatch<React.SetStateAction<boolean>>;
  newCampaign: any;
  setNewCampaign: React.Dispatch<React.SetStateAction<any>>;
  handleCreateCampaign: (data: any) => void;
}> = ({ campaigns, selectedCampaign, setSelectedCampaign, formatCurrency, formatDate, t, showCampaignModal, setShowCampaignModal, newCampaign, setNewCampaign, handleCreateCampaign }) => {
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Typography.Title size="lg">{t('advertiser.campaigns.title', { defaultValue: 'Campaigns' })}</Typography.Title>
        <NovaButton onClick={() => { setEditingCampaign(null); setShowCampaignModal(true); }} leftIcon={<PlusIcon className="w-4 h-4" />}>
          {t('advertiser.campaigns.create', { defaultValue: 'Create Campaign' })}
        </NovaButton>
      </div>

      <NovaCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.campaigns.name', { defaultValue: 'Name' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.campaigns.status', { defaultValue: 'Status' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.campaigns.budget', { defaultValue: 'Budget' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.campaigns.spent', { defaultValue: 'Spent' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.campaigns.cpm', { defaultValue: 'CPM' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.campaigns.dates', { defaultValue: 'Dates' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('common.actions', { defaultValue: 'Actions' })}</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[var(--nova-text-muted)]">
                    {t('advertiser.campaigns.empty', { defaultValue: 'No campaigns yet' })}
                  </td>
                </tr>
              ) : (
                campaigns.map(campaign => (
                  <tr key={campaign.id} className="border-b border-[var(--nova-border-color)]/50 hover:bg-[var(--nova-overlay-weak)]">
                    <td className="px-4 py-3">
                      <Typography.Body className="font-medium">{campaign.name}</Typography.Body>
                      <Typography.Caption className="text-[var(--nova-text-muted)] font-mono">{campaign.id}</Typography.Caption>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(campaign.status)}`}>
                        {getStatusLabel(campaign.status, t)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(campaign.budgetCents)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(campaign.spentCents)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(campaign.cpmCents)}/1000</td>
                    <td className="px-4 py-3 text-center">
                      <Typography.Body size="sm">{formatDate(campaign.startDate)} — {formatDate(campaign.endDate)}</Typography.Body>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <NovaButton size="sm" variant="ghost" onClick={() => { setEditingCampaign(campaign); setShowCampaignModal(true); }}>
                        {t('common.edit', { defaultValue: 'Edit' })}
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

const CreativesTab: React.FC<{
  creatives: Creative[];
  campaigns: Campaign[];
  selectedCampaign: string;
  formatDate: (timestamp: string) => string;
  t: TFunction;
  showCreativeModal: boolean;
  setShowCreativeModal: React.Dispatch<React.SetStateAction<boolean>>;
  newCreative: any;
  setNewCreative: React.Dispatch<React.SetStateAction<any>>;
  handleCreateCreative: (data: any) => void;
  loadData: () => void;
}> = ({ creatives, campaigns, selectedCampaign, formatDate, t, showCreativeModal, setShowCreativeModal, newCreative, setNewCreative, handleCreateCreative, loadData }) => {
  const [editingCreative, setEditingCreative] = useState<Creative | null>(null);
  const filteredCreatives = creatives.filter(c => !selectedCampaign || c.campaignId === selectedCampaign);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Typography.Title size="lg">{t('advertiser.creatives.title', { defaultValue: 'Creatives' })}</Typography.Title>
        <NovaButton onClick={() => { setEditingCreative(null); setShowCreativeModal(true); }} leftIcon={<PlusIcon className="w-4 h-4" />}>
          {t('advertiser.creatives.create', { defaultValue: 'Create Creative' })}
        </NovaButton>
      </div>

      <NovaCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.creatives.title', { defaultValue: 'Title' })}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.creatives.campaign', { defaultValue: 'Campaign' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.creatives.status', { defaultValue: 'Status' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.creatives.erid', { defaultValue: 'ERID' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.creatives.created', { defaultValue: 'Created' })}</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-[var(--nova-text-secondary)]">{t('common.actions', { defaultValue: 'Actions' })}</th>
              </tr>
            </thead>
            <tbody>
              {filteredCreatives.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[var(--nova-text-muted)]">
                    {t('advertiser.creatives.empty', { defaultValue: 'No creatives yet' })}
                  </td>
                </tr>
              ) : (
                filteredCreatives.map(creative => (
                  <tr key={creative.id} className="border-b border-[var(--nova-border-color)]/50 hover:bg-[var(--nova-overlay-weak)]">
                    <td className="px-4 py-3">
                      <Typography.Body className="font-medium">{creative.title}</Typography.Body>
                      <Typography.Caption className="text-[var(--nova-text-muted)] font-mono">{creative.id}</Typography.Caption>
                    </td>
                    <td className="px-4 py-3">
                      {campaigns.find(c => c.id === creative.campaignId)?.name || creative.campaignId}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(creative.status)}`}>
                        {getStatusLabel(creative.status, t)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {creative.erid ? (
                        <code className="bg-[var(--nova-surface)] px-2 py-1 rounded font-mono text-xs">{creative.erid}</code>
                      ) : (
                        <NovaButton size="sm" variant="ghost" onClick={async () => {
                          const res = await fetch(`${AD_SERVER_URL}/v1/erid`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ADVERTISER_TOKEN}` },
                            body: JSON.stringify({ creative_id: creative.id, advertiser_name: newCreative.advertiserName }),
                          });
                          if (res.ok) loadData();
                        }}>
                          {t('advertiser.creatives.generateErid', { defaultValue: 'Generate' })}
                        </NovaButton>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">{formatDate(creative.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <NovaButton size="sm" variant="ghost" onClick={() => { setEditingCreative(creative); setShowCreativeModal(true); }}>
                        {t('common.edit', { defaultValue: 'Edit' })}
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

const ERIDTab: React.FC<{
  eridRecords: any[];
  formatDate: (timestamp: string) => string;
  t: TFunction;
}> = ({ eridRecords, formatDate, t }) => {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Typography.Title size="lg">{t('advertiser.erid.title', { defaultValue: 'ERID / ORD Registry' })}</Typography.Title>
      </div>

      <NovaCard className="p-4 mb-6 bg-[var(--nova-accent-color)]/10 border-[var(--nova-accent-color)]/30">
        <div className="flex items-start gap-3">
          <AlertIcon className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0 mt-0.5" />
          <div className="text-sm text-[var(--nova-text-primary)]">
            <Typography.Body className="font-medium mb-1">{t('advertiser.erid.infoTitle', { defaultValue: 'About ERID' })}</Typography.Body>
            <Typography.Body>{t('advertiser.erid.infoText', { defaultValue: 'ERID (ЕРИД) is required for all advertising in Russia (347-FZ). When you create a creative, you can generate an ERID through our ORD integration. Real ERIDs require configured ORD operator credentials (Yandex, VK, etc.). Mock ERIDs are generated for testing.' })}</Typography.Body>
          </div>
        </div>
      </NovaCard>

      <NovaCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.erid.creative', { defaultValue: 'Creative ID' })}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.erid.campaign', { defaultValue: 'Campaign ID' })}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.erid.advertiser', { defaultValue: 'Advertiser' })}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.erid.erid', { defaultValue: 'ERID' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.erid.status', { defaultValue: 'Status' })}</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-[var(--nova-text-secondary)]">{t('advertiser.erid.created', { defaultValue: 'Created' })}</th>
              </tr>
            </thead>
            <tbody>
              {eridRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[var(--nova-text-muted)]">
                    {t('advertiser.erid.empty', { defaultValue: 'No ERID records yet. Generate one from the Creatives tab.' })}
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

const BillingTab: React.FC<{
  t: TFunction;
  formatCurrency: (cents: number) => string;
}> = ({ t, formatCurrency }) => {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Typography.Title size="lg">{t('advertiser.billing.title', { defaultValue: 'Billing' })}</Typography.Title>

      <NovaCard className="p-6">
        <Typography.Title size="md" className="mb-4">{t('advertiser.billing.paymentMethods', { defaultValue: 'Payment Methods' })}</Typography.Title>
        <div className="text-center py-8 text-[var(--nova-text-muted)]">
          {t('advertiser.billing.comingSoon', { defaultValue: 'Payment methods management coming soon. Contact support to set up billing.' })}
        </div>
      </NovaCard>

      <NovaCard className="p-6">
        <Typography.Title size="md" className="mb-4">{t('advertiser.billing.invoices', { defaultValue: 'Invoices' })}</Typography.Title>
        <div className="text-center py-8 text-[var(--nova-text-muted)]">
          {t('advertiser.billing.noInvoices', { defaultValue: 'No invoices yet' })}
        </div>
      </NovaCard>
    </div>
  );
};

const CampaignModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  campaign: Campaign | null;
  campaigns: Campaign[];
  onSubmit: (data: any) => void;
  t: TFunction;
}> = ({ isOpen, onClose, campaign, campaigns, onSubmit, t }) => {
  const [formData, setFormData] = useState({
    name: campaign?.name || '',
    budgetCents: campaign?.budgetCents || 100000,
    cpmCents: campaign?.cpmCents || 500,
    startDate: campaign?.startDate?.split('T')[0] || new Date().toISOString().split('T')[0],
    endDate: campaign?.endDate?.split('T')[0] || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    targeting: campaign?.targeting || { geo: ['RU'], interests: [] },
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ ...formData, status: campaign?.status || 'draft' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={onClose}>
      <NovaCard className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <Typography.Title size="lg">
            {campaign ? t('advertiser.campaigns.edit', { defaultValue: 'Edit Campaign' }) : t('advertiser.campaigns.create', { defaultValue: 'Create Campaign' })}
          </Typography.Title>
          <button onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]">
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.campaigns.name', { defaultValue: 'Campaign Name' })}</Typography.Caption>
            <NovaInput
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder={t('advertiser.campaigns.namePlaceholder', { defaultValue: 'Summer Sale 2024' })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.campaigns.budget', { defaultValue: 'Budget (RUB)' })}</Typography.Caption>
              <NovaInput
                type="number"
                value={formData.budgetCents / 100}
                onChange={e => setFormData({ ...formData, budgetCents: Math.round(parseFloat(e.target.value) * 100) })}
                min="100"
                step="100"
              />
            </div>
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.campaigns.cpm', { defaultValue: 'CPM (RUB/1000)' })}</Typography.Caption>
              <NovaInput
                type="number"
                value={formData.cpmCents / 100}
                onChange={e => setFormData({ ...formData, cpmCents: Math.round(parseFloat(e.target.value) * 100) })}
                min="50"
                step="10"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.campaigns.startDate', { defaultValue: 'Start Date' })}</Typography.Caption>
              <NovaInput
                type="date"
                value={formData.startDate}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
              />
            </div>
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.campaigns.endDate', { defaultValue: 'End Date' })}</Typography.Caption>
              <NovaInput
                type="date"
                value={formData.endDate}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.campaigns.targeting', { defaultValue: 'Targeting (JSON)' })}</Typography.Caption>
            <NovaTextarea
              value={JSON.stringify(formData.targeting, null, 2)}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
                try {
                  setFormData({ ...formData, targeting: JSON.parse(e.target.value) });
                } catch {
                  // Ignore invalid JSON input
                }
              }}
              rows={4}
              className="font-mono text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-[var(--nova-border-color)]">
            <NovaButton variant="ghost" type="button" onClick={onClose}>
              {t('common.cancel', { defaultValue: 'Cancel' })}
            </NovaButton>
            <NovaButton type="submit">
              {campaign ? t('common.save', { defaultValue: 'Save' }) : t('common.create', { defaultValue: 'Create' })}
            </NovaButton>
          </div>
        </form>
      </NovaCard>
    </div>
  );
};

const CreativeModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  creative: Creative | null;
  campaigns: Campaign[];
  selectedCampaign: string;
  onSubmit: (data: any) => void;
  loadData: () => void;
  t: TFunction;
}> = ({ isOpen, onClose, creative, campaigns, selectedCampaign, onSubmit, loadData, t }) => {
  const [formData, setFormData] = useState({
    campaignId: creative?.campaignId || selectedCampaign,
    title: creative?.title || '',
    body: creative?.body || '',
    imageUrl: creative?.imageUrl || '',
    clickUrl: creative?.clickUrl || '',
    ctaLabel: creative?.ctaLabel || 'Learn More',
    advertiserName: creative?.advertiserName || '',
    advertiserInn: creative?.advertiserInn || '',
    advertiserOgrn: creative?.advertiserOgrn || '',
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={onClose}>
      <NovaCard className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <Typography.Title size="lg">
            {creative ? t('advertiser.creatives.edit', { defaultValue: 'Edit Creative' }) : t('advertiser.creatives.create', { defaultValue: 'Create Creative' })}
          </Typography.Title>
          <button onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]">
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.campaign', { defaultValue: 'Campaign' })}</Typography.Caption>
            <NovaSelect
              value={formData.campaignId}
              onChange={v => setFormData({ ...formData, campaignId: v })}
              options={campaigns.map(c => ({ value: c.id, label: c.name }))}
              required
            />
          </div>

          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.title', { defaultValue: 'Title' })}</Typography.Caption>
            <NovaInput
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              placeholder={t('advertiser.creatives.titlePlaceholder', { defaultValue: 'Amazing Summer Sale!' })}
              required
            />
          </div>

          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.body', { defaultValue: 'Body Text' })}</Typography.Caption>
            <NovaTextarea
              value={formData.body}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, body: e.target.value })}
              placeholder={t('advertiser.creatives.bodyPlaceholder', { defaultValue: 'Up to 50% off on all items...' })}
              rows={3}
              required
            />
          </div>

          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.imageUrl', { defaultValue: 'Image URL' })}</Typography.Caption>
            <NovaInput
              value={formData.imageUrl}
              onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
              placeholder="https://example.com/image.jpg"
            />
          </div>

          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.clickUrl', { defaultValue: 'Click URL' })}</Typography.Caption>
            <NovaInput
              value={formData.clickUrl}
              onChange={e => setFormData({ ...formData, clickUrl: e.target.value })}
              placeholder="https://example.com/landing"
              required
            />
          </div>

          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.ctaLabel', { defaultValue: 'CTA Label' })}</Typography.Caption>
            <NovaInput
              value={formData.ctaLabel}
              onChange={e => setFormData({ ...formData, ctaLabel: e.target.value })}
              placeholder="Learn More"
            />
          </div>

          <div className="border-t border-[var(--nova-border-color)] pt-4">
            <Typography.Title size="sm" className="mb-3">{t('advertiser.creatives.advertiserInfo', { defaultValue: 'Advertiser Info (for ERID)' })}</Typography.Title>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.advertiserName', { defaultValue: 'Advertiser Name' })}</Typography.Caption>
                <NovaInput
                  value={formData.advertiserName}
                  onChange={e => setFormData({ ...formData, advertiserName: e.target.value })}
                  placeholder="OOO Company"
                />
              </div>
              <div>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.advertiserInn', { defaultValue: 'INN' })}</Typography.Caption>
                <NovaInput
                  value={formData.advertiserInn}
                  onChange={e => setFormData({ ...formData, advertiserInn: e.target.value })}
                  placeholder="1234567890"
                />
              </div>
              <div>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('advertiser.creatives.advertiserOgrn', { defaultValue: 'OGRN' })}</Typography.Caption>
                <NovaInput
                  value={formData.advertiserOgrn}
                  onChange={e => setFormData({ ...formData, advertiserOgrn: e.target.value })}
                  placeholder="1234567890123"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-[var(--nova-border-color)]">
            <NovaButton variant="ghost" type="button" onClick={onClose}>
              {t('common.cancel', { defaultValue: 'Cancel' })}
            </NovaButton>
            <NovaButton type="submit">
              {creative ? t('common.save', { defaultValue: 'Save' }) : t('common.create', { defaultValue: 'Create' })}
            </NovaButton>
          </div>
        </form>
      </NovaCard>
    </div>
  );
};

export const AdvertiserCabinet: React.FC = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'campaigns' | 'creatives' | 'erid' | 'billing'>('dashboard');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [eridRecords, setEridRecords] = useState<any[]>([]);
  const [stats, setStats] = useState<AdStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCampaign, setSelectedCampaign] = useState<string>('');
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [showCreativeModal, setShowCreativeModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [editingCreative, setEditingCreative] = useState<Creative | null>(null);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    budgetCents: 100000,
    cpmCents: 500,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    targeting: { geo: ['RU'], interests: [] },
  });
  const [newCreative, setNewCreative] = useState({
    campaignId: '',
    title: '',
    body: '',
    imageUrl: '',
    clickUrl: '',
    ctaLabel: 'Learn More',
    advertiserName: '',
    advertiserInn: '',
    advertiserOgrn: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const campaignsRes = await apiFetch<{ campaigns: Campaign[] }>('/v1/ads/campaigns');
      if (campaignsRes?.campaigns) {
        setCampaigns(campaignsRes.campaigns);
        if (!selectedCampaign && campaignsRes.campaigns.length > 0) {
          setSelectedCampaign(campaignsRes.campaigns[0].id);
        }
      }

      const creativesRes = await apiFetch<{ creatives: Creative[] }>('/v1/ads/creatives');
      if (creativesRes?.creatives) setCreatives(creativesRes.creatives);

      const eridRes = await apiFetch<{ records: any[] }>('/v1/erid/list');
      if (eridRes?.records) setEridRecords(eridRes.records);

      if (selectedCampaign) {
        const statsRes = await apiFetch<AdStats>(`/v1/ads/stats?campaign_id=${selectedCampaign}`);
        if (statsRes) setStats(statsRes);
      }
    } catch (error) {
      console.error('Failed to load advertiser data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedCampaign]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCampaign = async (data: any) => {
    try {
      await fetch(`${AD_SERVER_URL}/v1/ads/campaigns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ADVERTISER_TOKEN}` },
        body: JSON.stringify(data),
      });
      setShowCampaignModal(false);
      setNewCampaign({
        name: '',
        budgetCents: 100000,
        cpmCents: 500,
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        targeting: { geo: ['RU'], interests: [] },
      });
      loadData();
    } catch (error) {
      console.error('Failed to create campaign:', error);
    }
  };

  const handleCreateCreative = async (data: any) => {
    try {
      await fetch(`${AD_SERVER_URL}/v1/ads/creatives`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ADVERTISER_TOKEN}` },
        body: JSON.stringify(data),
      });
      setShowCreativeModal(false);
      setNewCreative({
        campaignId: '',
        title: '',
        body: '',
        imageUrl: '',
        clickUrl: '',
        ctaLabel: 'Learn More',
        advertiserName: '',
        advertiserInn: '',
        advertiserOgrn: '',
      });
      loadData();
    } catch (error) {
      console.error('Failed to create creative:', error);
    }
  };

  const tabs = [
    { id: 'dashboard', label: t('advertiser.tabs.dashboard', { defaultValue: 'Dashboard' }), icon: <DashboardIcon className="w-4 h-4" /> },
    { id: 'campaigns', label: t('advertiser.tabs.campaigns', { defaultValue: 'Campaigns' }), icon: <ChartIcon className="w-4 h-4" /> },
    { id: 'creatives', label: t('advertiser.tabs.creatives', { defaultValue: 'Creatives' }), icon: <CreativeIcon className="w-4 h-4" /> },
    { id: 'erid', label: t('advertiser.tabs.erid', { defaultValue: 'ERID / ORD' }), icon: <EridIcon className="w-4 h-4" /> },
    { id: 'billing', label: t('advertiser.tabs.billing', { defaultValue: 'Billing' }), icon: <PaymentIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="flex h-screen bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
      <aside className="w-64 flex flex-col border-r border-[var(--nova-border-color)] bg-[var(--nova-surface)] shrink-0">
        <div className="flex items-center gap-2 px-4 py-4 border-b border-[var(--nova-border-color)]">
          <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)] flex items-center justify-center shrink-0">
            <ChartIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          </div>
          <Typography.Title size="lg" className="text-[var(--nova-text-primary)]">
            Nova Ads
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
            {t('advertiser.version', { defaultValue: 'v1.0.0' })}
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
            {(activeTab === 'campaigns' || activeTab === 'creatives') && (
              <div className="flex items-center gap-2">
                <NovaSelect
                  value={selectedCampaign}
                  onChange={setSelectedCampaign}
                  options={campaigns.map(c => ({ value: c.id, label: c.name }))}
                  placeholder={t('advertiser.selectCampaign', { defaultValue: 'Select campaign...' })}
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
            {activeTab === 'creatives' && (
              <NovaButton onClick={() => { setEditingCreative(null); setShowCreativeModal(true); }} leftIcon={<PlusIcon className="w-4 h-4" />}>
                {t('advertiser.creatives.create', { defaultValue: 'Create Creative' })}
              </NovaButton>
            )}
            {activeTab === 'campaigns' && (
              <NovaButton onClick={() => { setEditingCampaign(null); setShowCampaignModal(true); }} leftIcon={<PlusIcon className="w-4 h-4" />}>
                {t('advertiser.campaigns.create', { defaultValue: 'Create Campaign' })}
              </NovaButton>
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
              {activeTab === 'dashboard' && (
                <DashboardTab campaigns={campaigns} creatives={creatives} stats={stats} formatCurrency={formatCurrency} t={t} />
              )}
              {activeTab === 'campaigns' && (
                <CampaignsTab
                  campaigns={campaigns}
                  selectedCampaign={selectedCampaign}
                  setSelectedCampaign={setSelectedCampaign}
                  formatCurrency={formatCurrency}
                  formatDate={formatDate}
                  t={t}
                  showCampaignModal={showCampaignModal}
                  setShowCampaignModal={setShowCampaignModal}
                  newCampaign={newCampaign}
                  setNewCampaign={setNewCampaign}
                  handleCreateCampaign={handleCreateCampaign}
                />
              )}
              {activeTab === 'creatives' && (
                <CreativesTab
                  creatives={creatives}
                  campaigns={campaigns}
                  selectedCampaign={selectedCampaign}
                  formatDate={formatDate}
                  t={t}
                  showCreativeModal={showCreativeModal}
                  setShowCreativeModal={setShowCreativeModal}
                  newCreative={newCreative}
                  setNewCreative={setNewCreative}
                  handleCreateCreative={handleCreateCreative}
                  loadData={loadData}
                />
              )}
              {activeTab === 'erid' && (
                <ERIDTab eridRecords={eridRecords} formatDate={formatDate} t={t} />
              )}
              {activeTab === 'billing' && (
                <BillingTab t={t} formatCurrency={formatCurrency} />
              )}
            </>
          )}
        </div>
      </main>

      {showCampaignModal && (
        <CampaignModal
          isOpen={showCampaignModal}
          onClose={() => setShowCampaignModal(false)}
          campaign={editingCampaign}
          campaigns={campaigns}
          onSubmit={handleCreateCampaign}
          t={t}
        />
      )}

      {showCreativeModal && (
        <CreativeModal
          isOpen={showCreativeModal}
          onClose={() => setShowCreativeModal(false)}
          creative={editingCreative}
          campaigns={campaigns}
          selectedCampaign={selectedCampaign}
          onSubmit={handleCreateCreative}
          loadData={loadData}
          t={t}
        />
      )}
    </div>
  );
};