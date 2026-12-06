import React from 'react';
import { Typography, NovaInput as Input, NovaButton as Button } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface AddGiftsFormProps {
  addGiftsForm: {
    seriesId: string;
    count: number;
    signWithKey: boolean;
  };
  setAddGiftsForm: React.Dispatch<React.SetStateAction<{
    seriesId: string;
    count: number;
    signWithKey: boolean;
  }>>;
  seriesList: {
    id: string;
    name: string;
    claimedCount: number;
    totalSupply: number;
  }[];
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  t: TFunction<'translation', undefined>;
}

export const AddGiftsForm: React.FC<AddGiftsFormProps> = ({
  addGiftsForm,
  setAddGiftsForm,
  seriesList,
  loading,
  onSubmit,
  onCancel,
  t,
}) => {
  const handleSeriesChange = (value: string) => {
    setAddGiftsForm((prev) => ({ ...prev, seriesId: value }));
  };

  const handleCountChange = (value: string) => {
    setAddGiftsForm((prev) => ({ ...prev, count: parseInt(value) || 0 }));
  };

  const handleSignWithKeyChange = (checked: boolean) => {
    setAddGiftsForm((prev) => ({ ...prev, signWithKey: checked }));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 max-h-[50vh] overflow-y-auto">
      <div>
        <Typography.Caption className="text-[var(--nova-text-muted)]">
        Add new collectible gifts to an existing series. Gifts will be numbered sequentially.
      </Typography.Caption>

      <div>
        <label className="block text-sm font-medium mb-1">Select Series *</label>
        <select
          value={addGiftsForm.seriesId}
          onChange={(e) => handleSeriesChange(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
        >
          <option value="">{t('gift.selectSeriesPlaceholder', { defaultValue: 'Choose a series...' })}</option>
          {seriesList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.claimedCount}/{s.totalSupply} claimed)
            </option>
          ))}
        </select>
      </div>
      {addGiftsForm.seriesId && (() => {
        const series = seriesList.find(s => s.id === addGiftsForm.seriesId);
        if (!series) return null;
        return (
          <div className="p-3 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
            <Typography.Caption className="text-[var(--nova-text-secondary)]">
              Available slots: <strong>{series.totalSupply - series.claimedCount}</strong> / {series.totalSupply}
            </Typography.Caption>
            <Typography.Caption className="text-[var(--nova-text-muted)]">
              Next serial: {series.claimedCount + 1}
            </Typography.Caption>
          </div>
        );
      })()}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Number of Gifts to Add</label>
        <input
          type="number"
          value={addGiftsForm.count}
          onChange={(e) => handleCountChange(e.target.value)}
          min="1"
          max="1000"
          className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
        />
        <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">
          Will be added sequentially starting from the next available serial number.
        </Typography.Caption>
      </div>

      <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
        <input
          type="checkbox"
          id="signGiftsWithKey"
          checked={addGiftsForm.signWithKey}
          onChange={(e) => handleSignWithKeyChange(e.target.checked)}
          className="w-4 h-4 accent-[var(--nova-accent-color)]"
        />
        <label htmlFor="signGiftsWithKey" className="text-sm">
          Sign gifts with Ed25519 key
        </label>
        <span className="w-4 h-4 text-[var(--nova-text-muted)] ml-auto" title="Enables cryptographic verification of gift authenticity">ℹ️</span>
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-semibold hover:bg-white/15 transition cursor-pointer">
          Cancel
        </button>
        <button type="submit" className="flex-1 px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-white text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition" disabled={loading}>
          Add Gifts
        </button>
      </div>
    </form>
  );
};

export default AddGiftsForm;