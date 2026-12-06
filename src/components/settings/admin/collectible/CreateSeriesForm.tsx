import React from 'react';
import { Typography, NovaInput as Input, NovaButton as Button } from '../../../../lib/ui';
import { TOUCH_TARGET } from '../../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';

const OCCASIONS = [
  { value: 'birthday', label: 'Birthday' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'just-because', label: 'Just Because' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'congrats', label: 'Congratulations' },
];

const RARITIES = [
  { value: 'common', label: 'Common' },
  { value: 'rare', label: 'Rare' },
  { value: 'epic', label: 'Epic' },
  { value: 'legendary', label: 'Legendary' },
];

const PLANS = [
  { value: 'premium_30', label: 'Premium 30 Days' },
  { value: 'premium_90', label: 'Premium 90 Days' },
  { value: 'premium_365', label: 'Premium 365 Days' },
];

interface CreateSeriesFormProps {
  createForm: {
    id: string;
    name: string;
    description: string;
    icon: string;
    occasion: string;
    rarity: string;
    totalSupply: number;
    plan: string;
    edition: number;
    imageUrl: string;
    animationUrl: string;
    signWithKey: boolean;
  };
  setCreateForm: React.Dispatch<React.SetStateAction<{
    id: string;
    name: string;
    description: string;
    icon: string;
    occasion: string;
    rarity: string;
    totalSupply: number;
    plan: string;
    edition: number;
    imageUrl: string;
    animationUrl: string;
    signWithKey: boolean;
  }>>;
  editingSeries: {
    id: string;
    name: string;
    description: string;
    icon: string;
    occasion: string;
    rarity: string;
    totalSupply: number;
    plan: string;
    edition: number;
    imageUrl: string;
    animationUrl: string;
    signWithKey: boolean;
  } | null;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  t: TFunction<'translation', undefined>;
}

export const CreateSeriesForm: React.FC<CreateSeriesFormProps> = ({
  createForm,
  setCreateForm,
  editingSeries,
  loading,
  onSubmit,
  onCancel,
  t,
}) => {
  const handleChange = <K extends keyof typeof createForm>(field: K, value: (typeof createForm)[K]) => {
    setCreateForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleStringChange = (field: keyof typeof createForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    handleChange(field, e.target.value as any);
  };

  const handleNumberChange = (field: keyof typeof createForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
    handleChange(field, parseInt(e.target.value) || 0 as any);
  };

  const handleSelectChange = (field: keyof typeof createForm) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    handleChange(field, e.target.value as any);
  };

  const handleCheckboxChange = (field: keyof typeof createForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
    handleChange(field, e.target.checked as any);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 max-h-[50vh] overflow-y-auto">
      <Typography.Caption className="text-[var(--nova-text-muted)]">
        {editingSeries
          ? 'Edit the series details below. Note: ID cannot be changed.'
          : 'Fill in the details to create a new collectible series.'}
      </Typography.Caption>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Series ID *</label>
          <input
            type="text"
            value={createForm.id}
            onChange={handleStringChange('id')}
            placeholder="my-series-2026"
            disabled={!!editingSeries}
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
          />
          <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">
            Unique identifier (lowercase, hyphens only). Cannot be changed after creation.
          </Typography.Caption>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Name *</label>
          <input
            type="text"
            value={createForm.name}
            onChange={handleStringChange('name')}
            placeholder="My Awesome Series"
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Description *</label>
        <textarea
          value={createForm.description}
          onChange={handleStringChange('description')}
          placeholder="Limited edition collectible gifts for..."
          rows={3}
          className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none resize-none"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Icon (Emoji)</label>
          <input
            type="text"
            value={createForm.icon}
            onChange={handleStringChange('icon')}
            placeholder="🎁"
            maxLength={4}
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none text-2xl text-center"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Occasion</label>
          <select
            value={createForm.occasion}
            onChange={handleSelectChange('occasion')}
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
          >
            <option value="birthday">Birthday</option>
            <option value="holiday">Holiday</option>
            <option value="anniversary">Anniversary</option>
            <option value="congrats">Congratulations</option>
            <option value="just-because">Just Because</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Rarity</label>
          <select
            value={createForm.rarity}
            onChange={handleSelectChange('rarity')}
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
          >
            <option value="common">Common</option>
            <option value="rare">Rare</option>
            <option value="epic">Epic</option>
            <option value="legendary">Legendary</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Total Supply</label>
          <input
            type="number"
            value={createForm.totalSupply}
            onChange={handleNumberChange('totalSupply')}
            min="1"
            max="10000"
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Premium Plan</label>
          <select
            value={createForm.plan}
            onChange={handleSelectChange('plan')}
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
          >
            <option value="premium_30">Premium 30 Days</option>
            <option value="premium_90">Premium 90 Days</option>
            <option value="premium_365">Premium 365 Days</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Edition</label>
          <input
            type="number"
            value={createForm.edition}
            onChange={handleNumberChange('edition')}
            min="1"
            max="100"
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Image URL (optional)</label>
          <input
            type="url"
            value={createForm.imageUrl}
            onChange={handleStringChange('imageUrl')}
            placeholder="https://example.com/image.png"
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Animation URL (optional)</label>
          <input
            type="url"
            value={createForm.animationUrl}
            onChange={handleStringChange('animationUrl')}
            placeholder="https://example.com/animation.gif"
            className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
        <input
          type="checkbox"
          id="signWithKey"
          checked={createForm.signWithKey}
          onChange={handleCheckboxChange('signWithKey')}
          className="w-4 h-4 accent-[var(--nova-accent-color)]"
        />
        <label htmlFor="signWithKey" className="text-sm">
          Sign with Ed25519 key
        </label>
        <span className="w-4 h-4 text-[var(--nova-text-muted)] ml-auto" title="Enables cryptographic verification of series authenticity">ℹ️</span>
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/75 text-sm font-semibold hover:bg-white/15 transition">
          Cancel
        </button>
        <button type="submit" className="flex-1 px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-white text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition" disabled={loading}>
          Create Series
        </button>
      </div>
    </form>
  );
};

export default CreateSeriesForm;