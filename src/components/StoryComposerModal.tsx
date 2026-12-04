import React, { useEffect, useRef, useState, Suspense, lazy } from 'react';
import { IconSparkles as Sparkles, IconEdit as Edit, IconX as X, IconLoader2 as Loader2 } from '@tabler/icons-react';
import { NovaModal } from '../lib/ui/NovaModal';
import { useLanguage } from '../context/LanguageContext';
import { ImagePicker } from './ImagePicker';
import { SchedulePicker, type ScheduleSelection } from './SchedulePicker';
import type { StoryDraft } from '../types/messenger';
import type { PhotoEditorHandle } from './PhotoEditor';

// Phase 17: Lazy load heavy PhotoEditor component
const PhotoEditor = lazy(() => import('./PhotoEditor').then((mod) => ({ default: mod.PhotoEditor })));

interface StoryComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublish: (draft: StoryDraft) => void;
}

const nextHour = (): Date => {
  const date = new Date();
  date.setMinutes(0, 0, 0);
  date.setHours(date.getHours() + 1);
  return date;
};

export const StoryComposerModal: React.FC<StoryComposerModalProps> = ({
  isOpen,
  onClose,
  onPublish,
}) => {
  const { t } = useLanguage();
  const [image, setImage] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [schedule, setSchedule] = useState<ScheduleSelection>({
    mode: 'now',
    date: nextHour(),
  });
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const photoEditorRef = useRef<PhotoEditorHandle>(null);

  useEffect(() => {
    if (!isOpen) return;
    setImage(null);
    setCaption('');
    setSchedule({ mode: 'now', date: nextHour() });
    setError(null);
    setShowPreview(false);
    setPreviewImage(null);
  }, [isOpen]);

  const scheduleInvalid =
    schedule.mode === 'scheduled' && schedule.date.getTime() <= Date.now();
  const canSubmit = Boolean(image) && !scheduleInvalid;

  const handleImageSelect = (value: string) => {
    setError(null);
    setPreviewImage(value);
    setShowPreview(true);
  };

  const handlePreviewConfirm = () => {
    if (previewImage) {
      setImage(previewImage);
    }
    setShowPreview(false);
    setPreviewImage(null);
  };

  const handlePreviewEdit = () => {
    if (previewImage && photoEditorRef.current) {
      photoEditorRef.current.open(previewImage);
    }
  };

  const handleEditorSave = async (blob: Blob, mimeType: string) => {
    const dataUrl = URL.createObjectURL(blob);
    setPreviewImage(dataUrl);
    photoEditorRef.current?.close();
  };

  const handleEditorCancel = () => {
    photoEditorRef.current?.close();
  };

  const handleSubmit = () => {
    if (!image) {
      setError(t('stories.imageRequired'));
      return;
    }
    if (scheduleInvalid) return;

    onPublish({
      coverImage: image,
      caption: caption.trim() || undefined,
      scheduledFor:
        schedule.mode === 'scheduled' ? schedule.date.getTime() : undefined,
    });
    onClose();
  };

  const handleRemoveImage = () => {
    setImage(null);
    setError(null);
  };

  if (showPreview && previewImage) {
    return (
      <NovaModal
        isOpen={true}
        onClose={() => {
          setShowPreview(false);
          setPreviewImage(null);
        }}
        title={t('stories.preview')}
        maxWidth="md"
        className="max-h-[90vh]"
      >
        <div className="space-y-3">
          <div className="relative aspect-[9/13] max-h-[400px] overflow-hidden rounded-2xl bg-[#101118]">
            <img
              src={previewImage}
              alt={t('stories.storyPreview')}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePreviewEdit}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--nova-accent-color)] py-2.5 text-xs font-semibold text-white shadow-lg shadow-[var(--nova-accent-color)]/25 transition hover:brightness-110 active:scale-95"
            >
              <Edit className="h-3.5 w-3.5" />
              {t('stories.editPhoto')}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPreview(false);
                setPreviewImage(null);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--nova-overlay-weak)] px-4 py-2.5 text-xs font-semibold text-[var(--nova-text-primary)]/70 transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
            >
              {t('common.back')}
            </button>
            <button
              type="button"
              onClick={handlePreviewConfirm}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--nova-accent-color)] py-2.5 text-xs font-semibold text-white shadow-lg shadow-[var(--nova-accent-color)]/25 transition hover:brightness-110 active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t('common.use')}
            </button>
          </div>
        </div>

        <Suspense fallback={
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-[var(--nova-accent-color)]" />
          </div>
        }>
          <PhotoEditor
            ref={photoEditorRef}
            onSave={handleEditorSave}
            onCancel={handleEditorCancel}
          />
        </Suspense>
      </NovaModal>
    );
  }

  return (
    <NovaModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('stories.newStory')}
      maxWidth="sm"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--nova-accent-color)]/20 bg-[var(--nova-accent-color)]/10 p-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
            <Sparkles className="h-4 w-4" />
          </div>
          <p className="nova-caption leading-relaxed text-[var(--nova-text-primary)]/70">
            {t('stories.composerSubtitle')}
          </p>
        </div>

        <ImagePicker
          value={image}
          onChange={handleImageSelect}
          aspect="story"
          label={t('stories.storyImage')}
        />

        {image && (
          <div className="relative aspect-[9/13] max-h-[180px] overflow-hidden rounded-2xl border border-white/10 bg-[#101118]">
            <img src={image} alt={t('stories.storyPreview')} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
              aria-label={t('common.remove')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <label htmlFor="story-caption" className="nova-caption font-semibold text-[#868b98]">
              {t('stories.caption')}
            </label>
            <span className="nova-caption tabular-nums text-[var(--nova-text-primary)]/30">
              {caption.length}/280
            </span>
          </div>
          <textarea
            id="story-caption"
            value={caption}
            maxLength={280}
            onChange={(event) => setCaption(event.target.value)}
            placeholder={t('stories.captionPlaceholder')}
            rows={2}
            className="w-full resize-none bg-[var(--nova-overlay-weak)]/50 rounded-xl px-3 py-2.5 text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-secondary)]/30 transition-all duration-200 focus:outline-none"
          />
        </div>

        <SchedulePicker value={schedule} onChange={setSchedule} />

        {error && (
          <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 nova-caption text-red-400">
            {error}
          </p>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--nova-accent-color)] py-2.5 text-xs font-semibold text-white shadow-lg shadow-[var(--nova-accent-color)]/25 transition hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {schedule.mode === 'scheduled'
              ? t('stories.scheduleStory')
              : t('stories.publish')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--nova-overlay-weak)] px-4 py-2.5 text-xs font-semibold text-[var(--nova-text-primary)]/70 transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
          >
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </NovaModal>
  );
};










