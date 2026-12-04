import React, { useState, useCallback, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSecurity } from '../../hooks/useSecurity';
import { Typography, NovaButton as Button, NovaInput as Input, NovaModal as Modal } from '../../lib/ui';
import { TOUCH_TARGET } from '../../lib/ui/designTokens';
import { TOUCH_TARGET } from '../../lib/ui/designTokens';
import {
  IconPlus as PlusIcon,
  IconTrash as TrashIcon,
  IconEdit as EditIcon,
  IconCopy as CopyIcon,
  IconDownload as DownloadIcon,
  IconUpload as UploadIcon,
  IconKey as KeyIcon,
  IconLock as LockIcon,
  IconLockOpen as UnlockIcon,
  IconGift as GiftIcon,
  IconList as ListIcon,
  IconCirclePlus as PlusCircleIcon,
  IconX as XIcon,
  IconCheck as CheckIcon,
  IconAlertCircle as AlertCircleIcon,
  IconInfoCircle as InfoCircleIcon,
  IconArrowRight as ArrowRightIcon,
} from '@tabler/icons-react';
import { fetchCollectibleSeries, createCollectibleSeriesOnServer, addCollectibleGiftsToServer, generateSeriesKeyPair } from '../../lib/collectibleApi';
import type { CollectibleGiftSeries, GiftOccasion, GiftRarity, GiftPlanId } from '../../lib/collectibleGifts';

interface CollectibleSeriesAdminProps {
  isOpen: boolean;
  onClose: () => void;
}

const OCCASIONS: { value: GiftOccasion; label: string }[] = [
  { value: 'birthday', label: 'Birthday' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'just-because', label: 'Just Because' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'congrats', label: 'Congratulations' },
];

const RARITIES: { value: GiftRarity; label: string; color: string }[] = [
  { value: 'common', label: 'Common', color: 'from-gray-400 to-gray-600' },
  { value: 'rare', label: 'Rare', color: 'from-blue-500 to-cyan-400' },
  { value: 'epic', label: 'Epic', color: 'from-purple-500 to-pink-400' },
  { value: 'legendary', label: 'Legendary', color: 'from-amber-400 to-yellow-300' },
];

const PLANS: { value: GiftPlanId; label: string }[] = [
  { value: 'premium_30', label: 'Premium 30 Days' },
  { value: 'premium_90', label: 'Premium 90 Days' },
  { value: 'premium_365', label: 'Premium 365 Days' },
];

export const CollectibleSeriesAdmin = React.memo(function CollectibleSeriesAdmin({
  isOpen,
  onClose,
}: CollectibleSeriesAdminProps) {
  const { t } = useLanguage();
  const { identity } = useSecurity();
  const [seriesList, setSeriesList] = useState<CollectibleGiftSeries[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'add-gifts'>('list');
  const [editingSeries, setEditingSeries] = useState<CollectibleGiftSeries | null>(null);
  const [adminToken, setAdminToken] = useState('');
  const [creatorPrivateKey, setCreatorPrivateKey] = useState('');
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [generatedKeyPair, setGeneratedKeyPair] = useState<{ privateKey: string; publicKey: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create series form state
  const [createForm, setCreateForm] = useState({
    id: '',
    name: '',
    description: '',
    icon: '🎁',
    occasion: 'just-because' as GiftOccasion,
    rarity: 'common' as GiftRarity,
    totalSupply: 100,
    plan: 'premium_30' as GiftPlanId,
    edition: 1,
    imageUrl: '',
    animationUrl: '',
    signWithKey: false,
  });

  // Add gifts form state
  const [addGiftsForm, setAddGiftsForm] = useState({
    seriesId: '',
    count: 100,
    signWithKey: false,
  });

  const loadSeries = useCallback(async () => {
    setLoading(true);
    try {
      const series = await fetchCollectibleSeries();
      setSeriesList(series);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load series');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadSeries();
    }
  }, [isOpen, loadSeries]);

  const handleClose = useCallback(() => {
    setActiveTab('list');
    setEditingSeries(null);
    setError(null);
    setSuccess(null);
    setCreatorPrivateKey('');
    setGeneratedKeyPair(null);
    onClose();
  }, [onClose]);

  const handleCreateSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!createForm.id || !createForm.name || !createForm.description) {
      setError('Please fill in all required fields');
      return;
    }

    if (!adminToken.trim()) {
      setError('Admin token is required for server creation');
      return;
    }

    const signingKey = creatorPrivateKey.trim() || generatedKeyPair?.privateKey;
    if (createForm.signWithKey && !signingKey) {
      setError('Private key is required for signing');
      return;
    }

    try {
      const now = Date.now();
      let seriesData: CollectibleGiftSeries = {
        id: createForm.id,
        name: createForm.name,
        description: createForm.description,
        icon: createForm.icon,
        occasion: createForm.occasion,
        rarity: createForm.rarity,
        totalSupply: createForm.totalSupply,
        claimedCount: 0,
        creatorFingerprint: identity?.fingerprint || 'unknown',
        creatorPublicKey: '',
        signature: '',
        plan: createForm.plan,
        createdAt: now,
        edition: createForm.edition,
        imageUrl: createForm.imageUrl || undefined,
        animationUrl: createForm.animationUrl || undefined,
      };

      if (signingKey) {
        // Sign the series
        const { ed25519 } = await import('@noble/curves/ed25519.js');
        const { base64ToBuffer, bufferToBase64 } = await import('../../lib/crypto/aes');
        const privateKey = base64ToBuffer(signingKey);
        const publicKey = ed25519.getPublicKey(privateKey);
        const payload = {
          id: seriesData.id,
          name: seriesData.name,
          description: seriesData.description,
          icon: seriesData.icon,
          occasion: seriesData.occasion,
          rarity: seriesData.rarity,
          totalSupply: seriesData.totalSupply,
          creatorFingerprint: seriesData.creatorFingerprint,
          creatorPublicKey: bufferToBase64(publicKey),
          plan: seriesData.plan,
          createdAt: seriesData.createdAt,
          edition: seriesData.edition,
          imageUrl: seriesData.imageUrl,
          animationUrl: seriesData.animationUrl,
        };
        const message = new TextEncoder().encode(JSON.stringify(payload));
        seriesData.creatorPublicKey = bufferToBase64(publicKey);
        seriesData.signature = bufferToBase64(ed25519.sign(message, privateKey));
      }

      const created = await createCollectibleSeriesOnServer(seriesData, adminToken.trim());
      setSuccess(`Series "${created.name}" created successfully!`);
      setCreateForm({
        id: '',
        name: '',
        description: '',
        icon: '🎁',
        occasion: 'just-because',
        rarity: 'common',
        totalSupply: 100,
        plan: 'premium_30',
        edition: 1,
        imageUrl: '',
        animationUrl: '',
        signWithKey: false,
      });
      setCreatorPrivateKey('');
      setGeneratedKeyPair(null);
      await loadSeries();
      setActiveTab('list');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create series');
    }
  };

  const handleAddGifts = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!addGiftsForm.seriesId) {
      setError('Please select a series');
      return;
    }

    if (!adminToken.trim()) {
      setError('Admin token is required for server creation');
      return;
    }

    const signingKey = creatorPrivateKey.trim() || generatedKeyPair?.privateKey;
    if (addGiftsForm.signWithKey && !signingKey) {
      setError('Private key is required for signing');
      return;
    }

    try {
      const series = seriesList.find(s => s.id === addGiftsForm.seriesId);
      if (!series) {
        setError('Series not found');
        return;
      }

      const existingGiftsCount = series.claimedCount; // This is from server, but we need total
      const startSerial = existingGiftsCount + 1;
      const endSerial = startSerial + addGiftsForm.count - 1;

      if (endSerial > series.totalSupply) {
        setError(`Cannot add ${addGiftsForm.count} gifts. Series total supply is ${series.totalSupply}, current count: ${existingGiftsCount}`);
        return;
      }

      // Generate gifts
      const gifts = [];
      for (let i = startSerial; i <= endSerial; i++) {
        let gift: any = {
          id: `gift_${Date.now()}_${i}`,
          seriesId: series.id,
          serialNumber: i,
          code: `NOVA-COLLECTIBLE-${series.id.slice(0, 8)}-${i.toString().padStart(4, '0')}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`,
          plan: series.plan,
          createdAt: Date.now(),
        };

        if (signingKey) {
          const { ed25519 } = await import('@noble/curves/ed25519.js');
          const { base64ToBuffer, bufferToBase64 } = await import('../../lib/crypto/aes');
          const privateKey = base64ToBuffer(signingKey);
          const payload = {
            id: gift.id,
            seriesId: gift.seriesId,
            serialNumber: gift.serialNumber,
            code: gift.code,
            plan: gift.plan,
            createdAt: gift.createdAt,
          };
          const message = new TextEncoder().encode(JSON.stringify(payload));
          gift.signature = bufferToBase64(ed25519.sign(message, privateKey));
        } else {
          gift.signature = `${series.creatorFingerprint.slice(0, 16)}:${i}:${Date.now()}`;
        }

        gifts.push(gift);
      }

      const result = await addCollectibleGiftsToServer(series.id, gifts, adminToken.trim());
      setSuccess(`Added ${result.added} gifts to "${series.name}"!`);
      setAddGiftsForm({ seriesId: '', count: 100, signWithKey: false });
      setCreatorPrivateKey('');
      setGeneratedKeyPair(null);
      await loadSeries();
      setActiveTab('list');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add gifts');
    }
  };

  const handleGenerateKeyPair = async () => {
    const keyPair = await generateSeriesKeyPair();
    setGeneratedKeyPair(keyPair);
    setSuccess('Key pair generated! Save the private key securely.');
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setSuccess(`${label} copied to clipboard`);
    } catch {
      setError('Failed to copy');
    }
  };

  const handleEditSeries = (series: CollectibleGiftSeries) => {
    setEditingSeries(series);
    setActiveTab('create');
    setCreateForm({
      id: series.id,
      name: series.name,
      description: series.description,
      icon: series.icon,
      occasion: series.occasion,
      rarity: series.rarity,
      totalSupply: series.totalSupply,
      plan: series.plan,
      edition: series.edition,
      imageUrl: series.imageUrl || '',
      animationUrl: series.animationUrl || '',
      signWithKey: !!series.creatorPublicKey,
    });
  };

  const handleDeleteSeries = async (seriesId: string) => {
    if (!window.confirm(t('common.confirmDelete', { defaultValue: 'Are you sure you want to delete this series?' }))) {
      return;
    }
    // Note: DELETE endpoint not implemented in API yet
    setError('Delete not yet implemented on server');
  };

  const handleViewGifts = (series: CollectibleGiftSeries) => {
    setAddGiftsForm(prev => ({ ...prev, seriesId: series.id }));
    setActiveTab('add-gifts');
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} maxWidth="lg" title={t('gift.adminTitle', { defaultValue: 'Collectible Series Admin' })}>
      <div className="space-y-4">
        {/* Admin Token Input */}
        <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
          <div className="flex items-center gap-2 mb-2">
            <KeyIcon className="w-4 h-4 text-[var(--nova-text-muted)]" />
            <Typography.Label>{t('gift.adminToken', { defaultValue: 'Admin Token' })}</Typography.Label>
            <Typography.Caption className="text-[var(--nova-text-muted)] flex-1">
              {t('gift.adminTokenDesc', { defaultValue: 'Required for server-side series creation. Set ADMIN_TOKEN env var on server.' })}
            </Typography.Caption>
          </div>
          <Input
            type="password"
            value={adminToken}
            onChange={(e) => setAdminToken(e.target.value)}
            placeholder={t('gift.enterAdminToken', { defaultValue: 'Enter admin token...' })}
            className="w-full"
          />
        </div>

        {/* Signing Key Section */}
        <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <LockIcon className="w-4 h-4 text-[var(--nova-text-muted)]" />
              <Typography.Label>{t('gift.signingKey', { defaultValue: 'Ed25519 Signing Key' })}</Typography.Label>
            </div>
            <Button variant="ghost" size="sm" onClick={handleGenerateKeyPair}>
              <PlusCircleIcon className="w-3.5 h-3.5 inline mr-1" />
              {t('gift.generateKeyPair', { defaultValue: 'Generate Key Pair' })}
            </Button>
          </div>
          
          {generatedKeyPair && (
            <div className="mb-3 p-3 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)]">
              <div className="flex items-center justify-between mb-2">
                <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('gift.generatedKeys', { defaultValue: 'Generated Keys' })}</Typography.Caption>
                <button
                  onClick={() => setShowPrivateKey(!showPrivateKey)}
                  className="text-xs text-[var(--nova-accent-color)] hover:underline"
                >
                  {showPrivateKey ? t('gift.hidePrivateKey', { defaultValue: 'Hide Private Key' }) : t('gift.showPrivateKey', { defaultValue: 'Show Private Key' })}
                </button>
              </div>
              <div className="space-y-2 text-xs font-mono">
                <div>
                  <Typography.Caption className="text-[var(--nova-text-muted)] mb-1">{t('gift.publicKey', { defaultValue: 'Public Key' })}</Typography.Caption>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-[var(--nova-canvas)] p-2 rounded border border-[var(--nova-border-subtle)] break-all">
                      {generatedKeyPair.publicKey}
                    </code>
                    <Button variant="ghost" size="sm" onClick={() => handleCopy(generatedKeyPair.publicKey, 'Public key')}>
                      <CopyIcon className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
                <div>
                  <Typography.Caption className="text-[var(--nova-text-muted)] mb-1">{t('gift.privateKey', { defaultValue: 'Private Key' })}</Typography.Caption>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-[var(--nova-canvas)] p-2 rounded border border-[var(--nova-border-subtle)] break-all">
                      {showPrivateKey ? generatedKeyPair.privateKey : '••••••••••••••••••••••••••••••••••••'}
                    </code>
                    <Button variant="ghost" size="sm" onClick={() => handleCopy(generatedKeyPair.privateKey, 'Private key')} disabled={!showPrivateKey}>
                      <CopyIcon className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="password"
              value={creatorPrivateKey}
              onChange={(e) => setCreatorPrivateKey(e.target.value)}
              placeholder={t('gift.enterPrivateKey', { defaultValue: 'Or enter existing private key (base64)...' })}
              className="flex-1"
            />
            <Button variant="ghost" size="sm" onClick={() => handleCopy(creatorPrivateKey, 'Private key')}>
              <CopyIcon className="w-3.5 h-3.5" />
            </Button>
          </div>
          <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">
            {t('gift.signingKeyDesc', { defaultValue: 'Used to sign series and gifts for cryptographic verification. Keep private key secure!' })}
          </Typography.Caption>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center gap-2">
            <AlertCircleIcon className="w-4 h-4 shrink-0" />
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-300">
              <XIcon className="w-4 h-4" />
            </button>
          </div>
        )}
        {success && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center gap-2">
            <CheckIcon className="w-4 h-4 shrink-0" />
            <span>{success}</span>
            <button onClick={() => setSuccess(null)} className="ml-auto text-emerald-400 hover:text-emerald-300">
              <XIcon className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[var(--nova-border-subtle)]">
          <button
            className={`px-4 py-2 text-sm font-medium rounded-t-xl transition ${
              activeTab === 'list'
                ? 'bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)] border-b-2 border-[var(--nova-accent-color)]'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
            onClick={() => { setActiveTab('list'); setEditingSeries(null); }}
          >
            <ListIcon className="w-3.5 h-3.5 inline mr-1" />
            {t('gift.seriesList', { defaultValue: 'Series List' })} ({seriesList.length})
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium rounded-t-xl transition ${
              activeTab === 'create'
                ? 'bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)] border-b-2 border-[var(--nova-accent-color)]'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
            onClick={() => { setActiveTab('create'); setEditingSeries(null); setCreateForm({
              id: '', name: '', description: '', icon: '🎁', occasion: 'just-because', rarity: 'common', totalSupply: 100, plan: 'premium_30', edition: 1, imageUrl: '', animationUrl: '', signWithKey: false,
            }); }}
          >
            <PlusIcon className="w-3.5 h-3.5 inline mr-1" />
            {t('gift.createSeries', { defaultValue: 'Create Series' })}
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium rounded-t-xl transition ${
              activeTab === 'add-gifts'
                ? 'bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)] border-b-2 border-[var(--nova-accent-color)]'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
            onClick={() => setActiveTab('add-gifts')}
          >
            <GiftIcon className="w-3.5 h-3.5 inline mr-1" />
            {t('gift.addGifts', { defaultValue: 'Add Gifts' })}
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'list' && (
          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-[var(--nova-accent-color)] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : seriesList.length === 0 ? (
              <div className="text-center py-8">
                <GiftIcon className="w-12 h-12 mx-auto text-[var(--nova-text-muted)]" />
                <Typography.Caption className="mt-2">{t('gift.noSeries', { defaultValue: 'No collectible series yet' })}</Typography.Caption>
                <Typography.Caption className="text-[var(--nova-text-muted)]">
                  {t('gift.createFirstSeries', { defaultValue: 'Create your first series using the "Create Series" tab' })}
                </Typography.Caption>
              </div>
            ) : (
              seriesList.map((series) => (
                <div key={series.id} className="p-3 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="${TOUCH_TARGET.base} rounded-xl bg-gradient-to-br {RARITIES.find(r => r.value === series.rarity)?.color || 'from-gray-400 to-gray-600'} flex items-center justify-center text-white text-xl shrink-0">
                        {series.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Typography.Title size="sm" className="font-semibold truncate">{series.name}</Typography.Title>
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
                            #{series.id}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${RARITIES.find(r => r.value === series.rarity)?.color.replace('from-', 'bg-').replace(' to-', '/')} text-white`}>
                            {RARITIES.find(r => r.value === series.rarity)?.label || series.rarity}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)]">
                            {OCCASIONS.find(o => o.value === series.occasion)?.label || series.occasion}
                          </span>
                          {series.creatorPublicKey && (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                              <LockIcon className="w-2.5 h-2.5" />
                              {t('gift.signed', { defaultValue: 'Signed' })}
                            </span>
                          )}
                        </div>
                        <Typography.Caption className="text-[var(--nova-text-secondary)] mt-1 truncate">{series.description}</Typography.Caption>
                        <div className="flex items-center gap-4 mt-2 text-xs text-[var(--nova-text-muted)]">
                          <span>{t('gift.totalSupply', { defaultValue: 'Supply' })}: {series.totalSupply}</span>
                          <span>{t('gift.claimed', { defaultValue: 'Claimed' })}: {series.claimedCount}</span>
                          <span>{t('gift.plan', { defaultValue: 'Plan' })}: {series.plan}</span>
                          <span>{t('gift.created', { defaultValue: 'Created' })}: {new Date(series.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="sm" onClick={() => handleViewGifts(series)}>
                        <PlusIcon className="w-3.5 h-3.5 inline mr-1" />
                        {t('gift.addGifts', { defaultValue: 'Add Gifts' })}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleEditSeries(series)}>
                        <EditIcon className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteSeries(series.id)} className="text-red-400 hover:bg-red-500/10">
                        <TrashIcon className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'create' && (
          <form onSubmit={handleCreateSeries} className="space-y-4 max-h-[50vh] overflow-y-auto">
            <Typography.Caption className="text-[var(--nova-text-muted)]">
              {editingSeries ? t('gift.editSeriesDesc', { defaultValue: 'Edit the series details below. Note: ID cannot be changed.' }) : t('gift.createSeriesDesc', { defaultValue: 'Fill in the details to create a new collectible series.' })}
            </Typography.Caption>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.seriesId', { defaultValue: 'Series ID' })} *</label>
                <Input
                  value={createForm.id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, id: e.target.value }))}
                  placeholder="my-series-2026"
                  disabled={!!editingSeries}
                  className="w-full"
                />
                <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">
                  {t('gift.seriesIdDesc', { defaultValue: 'Unique identifier (lowercase, hyphens only). Cannot be changed after creation.' })}
                </Typography.Caption>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.name', { defaultValue: 'Name' })} *</label>
                <Input
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="My Awesome Series"
                  className="w-full"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">{t('gift.description', { defaultValue: 'Description' })} *</label>
              <textarea
                value={createForm.description}
                onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Limited edition collectible gifts for..."
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.icon', { defaultValue: 'Icon (Emoji)' })}</label>
                <Input
                  value={createForm.icon}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, icon: e.target.value }))}
                  placeholder="🎁"
                  maxLength={4}
                  className="w-full text-2xl"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.occasion', { defaultValue: 'Occasion' })}</label>
                <select
                  value={createForm.occasion}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, occasion: e.target.value as GiftOccasion }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
                >
                  {OCCASIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.rarity', { defaultValue: 'Rarity' })}</label>
                <select
                  value={createForm.rarity}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, rarity: e.target.value as GiftRarity }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
                >
                  {RARITIES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.totalSupply', { defaultValue: 'Total Supply' })}</label>
                <Input
                  type="number"
                  value={createForm.totalSupply}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, totalSupply: parseInt(e.target.value) || 0 }))}
                  min={1}
                  max={10000}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.plan', { defaultValue: 'Premium Plan' })}</label>
                <select
                  value={createForm.plan}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, plan: e.target.value as GiftPlanId }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
                >
                  {PLANS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.edition', { defaultValue: 'Edition' })}</label>
                <Input
                  type="number"
                  value={createForm.edition}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, edition: parseInt(e.target.value) || 1 }))}
                  min={1}
                  max={100}
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.imageUrl', { defaultValue: 'Image URL (optional)' })}</label>
                <Input
                  value={createForm.imageUrl}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                  placeholder="https://example.com/image.png"
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('gift.animationUrl', { defaultValue: 'Animation URL (optional)' })}</label>
                <Input
                  value={createForm.animationUrl}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, animationUrl: e.target.value }))}
                  placeholder="https://example.com/animation.gif"
                  className="w-full"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
              <input
                type="checkbox"
                id="signWithKey"
                checked={createForm.signWithKey}
                onChange={(e) => setCreateForm(prev => ({ ...prev, signWithKey: e.target.checked }))}
                className="w-4 h-4 accent-[var(--nova-accent-color)]"
              />
              <label htmlFor="signWithKey" className="text-sm">
                {t('gift.signSeries', { defaultValue: 'Sign with Ed25519 key' })}
              </label>
              <InfoCircleIcon className="w-4 h-4 text-[var(--nova-text-muted)] ml-auto" title={t('gift.signSeriesDesc', { defaultValue: 'Enables cryptographic verification of series authenticity' })} />
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => { setActiveTab('list'); setEditingSeries(null); }}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" className="flex-1" loading={loading}>
                {editingSeries ? t('gift.updateSeries', { defaultValue: 'Update Series' }) : t('gift.createSeries', { defaultValue: 'Create Series' })}
              </Button>
            </div>
          </form>
        )}

        {activeTab === 'add-gifts' && (
          <form onSubmit={handleAddGifts} className="space-y-4 max-h-[50vh] overflow-y-auto">
            <Typography.Caption className="text-[var(--nova-text-muted)]">
              {t('gift.addGiftsDesc', { defaultValue: 'Add new collectible gifts to an existing series. Gifts will be numbered sequentially.' })}
            </Typography.Caption>

            <div>
              <label className="block text-sm font-medium mb-1">{t('gift.selectSeries', { defaultValue: 'Select Series' })} *</label>
              <select
                value={addGiftsForm.seriesId}
                onChange={(e) => setAddGiftsForm(prev => ({ ...prev, seriesId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
              >
                <option value="">{t('gift.selectSeriesPlaceholder', { defaultValue: 'Choose a series...' })}</option>
                {seriesList.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.claimedCount}/{s.totalSupply} claimed)
                  </option>
                ))}
              </select>
            </div>

            {addGiftsForm.seriesId && (() => {
              const series = seriesList.find(s => s.id === addGiftsForm.seriesId);
              const available = series ? series.totalSupply - series.claimedCount : 0;
              return (
                <div className="p-3 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
                  <Typography.Caption className="text-[var(--nova-text-secondary)]">
                    {t('gift.availableSlots', { defaultValue: 'Available slots' })}: <strong>{available}</strong> / {series?.totalSupply}
                  </Typography.Caption>
                  <Typography.Caption className="text-[var(--nova-text-muted)]">
                    {t('gift.nextSerial', { defaultValue: 'Next serial' })}: {series ? series.claimedCount + 1 : 'N/A'}
                  </Typography.Caption>
                </div>
              );
            })()}

            <div>
              <label className="block text-sm font-medium mb-1">{t('gift.giftCount', { defaultValue: 'Number of Gifts to Add' })}</label>
              <Input
                type="number"
                value={addGiftsForm.count}
                onChange={(e) => setAddGiftsForm(prev => ({ ...prev, count: parseInt(e.target.value) || 1 }))}
                min={1}
                max={1000}
                className="w-full"
              />
              <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">
                {t('gift.giftCountDesc', { defaultValue: 'Will be added sequentially starting from the next available serial number.' })}
              </Typography.Caption>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
              <input
                type="checkbox"
                id="signGiftsWithKey"
                checked={addGiftsForm.signWithKey}
                onChange={(e) => setAddGiftsForm(prev => ({ ...prev, signWithKey: e.target.checked }))}
                className="w-4 h-4 accent-[var(--nova-accent-color)]"
              />
              <label htmlFor="signGiftsWithKey" className="text-sm">
                {t('gift.signGifts', { defaultValue: 'Sign gifts with Ed25519 key' })}
              </label>
              <InfoCircleIcon className="w-4 h-4 text-[var(--nova-text-muted)] ml-auto" title={t('gift.signGiftsDesc', { defaultValue: 'Enables cryptographic verification of gift authenticity' })} />
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setActiveTab('list')}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" className="flex-1" loading={loading} disabled={!addGiftsForm.seriesId}>
                {t('gift.addGifts', { defaultValue: 'Add Gifts' })}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
});