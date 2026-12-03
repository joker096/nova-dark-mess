import React, { useState } from 'react';
import { IconUpload as Upload, IconX as X, IconCheck as Check, IconLoader2 as Loader2 } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../lib/ui/NovaToast';
import { Typography, NovaButton as Button, NovaInput as Input } from '../../lib/ui';
import { addCustomEmoji, CustomEmoji } from '../../lib/customEmoji';

interface CustomEmojiUploaderProps {
  onEmojiAdded?: (emoji: CustomEmoji) => void;
}

export const CustomEmojiUploader: React.FC<CustomEmojiUploaderProps> = ({ onEmojiAdded }) => {
  const { t } = useLanguage();
  const { show: showToast } = useToast();
  const [name, setName] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast(t('customEmoji.invalidFile', { defaultValue: 'Please select an image file' }), { tone: 'danger' });
      return;
    }

    if (file.size > 500 * 1024) {
      showToast(t('customEmoji.fileTooLarge', { defaultValue: 'File must be smaller than 500KB' }), { tone: 'danger' });
      return;
    }

    setImageFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !imageFile || !previewUrl) return;

    setUploading(true);
    try {
      const emoji = addCustomEmoji({
        name: name.trim(),
        imageUrl: previewUrl,
        tags: [],
      });

      if (onEmojiAdded) {
        onEmojiAdded(emoji);
      }

      showToast(t('customEmoji.added', { defaultValue: 'Custom emoji added!' }), { tone: 'success' });
      setName('');
      setImageFile(null);
      setPreviewUrl(null);
    } catch (err) {
      console.error('[CustomEmojiUploader] Failed to add emoji', err);
      showToast(t('customEmoji.addFailed', { defaultValue: 'Failed to add custom emoji' }), { tone: 'danger' });
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative w-12 h-12 flex-shrink-0">
          {previewUrl ? (
            <>
              <img
                src={previewUrl}
                alt=""
                className="w-full h-full rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={handleRemovePreview}
                className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-black/50 text-white flex items-center justify-center nova-caption hover:bg-black/70"
              >
                <X className="w-3 h-3" />
              </button>
            </>
          ) : (
            <div className="w-full h-full rounded-lg border border-white/10 bg-[var(--nova-surface-raised)] flex items-center justify-center text-[var(--nova-text-muted)]">
              <Upload className="w-5 h-5" />
            </div>
          )}
        </div>
        <div className="flex-1">
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('customEmoji.namePlaceholder', { defaultValue: 'Emoji name (e.g., party)' })}
            className="w-full"
            disabled={uploading}
          />
        </div>
      </div>
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        id="custom-emoji-file"
        disabled={uploading || !!previewUrl}
      />
      <label
        htmlFor="custom-emoji-file"
        className={`w-full py-2 rounded-lg border text-sm text-center cursor-pointer transition ${
          previewUrl
            ? 'bg-[var(--nova-surface-raised)] border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] cursor-default pointer-events-none'
            : uploading
            ? 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-color)] text-[var(--nova-text-muted)] cursor-not-allowed pointer-events-none'
            : 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-color)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'
        }`}
      >
        {previewUrl
          ? t('customEmoji.imageSelected', { defaultValue: 'Image selected ✓' })
          : t('customEmoji.chooseImage', { defaultValue: 'Choose image (PNG/WebP, max 500KB)' })}
      </label>
      <Button
        type="submit"
        className="w-full"
        disabled={uploading || !name.trim() || !previewUrl}
      >
        {uploading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            {t('common.saving', { defaultValue: 'Saving...' })}
          </>
        ) : (
          <>
            <Check className="w-4 h-4 mr-2" />
            {t('customEmoji.add', { defaultValue: 'Add Emoji' })}
          </>
        )}
      </Button>
    </form>
  );
};