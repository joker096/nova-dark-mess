import React from 'react';
import { IconCrown as Crown, IconTrash as TrashX, IconPencil as Type } from '@tabler/icons-react';
import { LazyMedia } from '../LazyMedia';
import { CustomEmojiUploader } from '../chat/CustomEmojiUploader';
import type { TFunction } from 'i18next';

interface CustomEmojiTabProps {
  customEmojiStickers: any[];
  insertMode: boolean;
  onSelectStickerText: (sticker: any) => void;
  onSendSticker: (sticker: any) => void;
  actionsTargetIdRef: React.RefObject<string | null>;
  setActionsForId: (id: string | null) => void;
  actionsTimerRef: React.RefObject<ReturnType<typeof setTimeout> | null>;
  onRemoveCustomEmoji: (id: string) => void;
  t: TFunction<'translation', undefined>;
}

export const CustomEmojiTab: React.FC<CustomEmojiTabProps> = ({
  customEmojiStickers,
  insertMode,
  onSelectStickerText,
  onSendSticker,
  actionsTargetIdRef,
  setActionsForId,
  actionsTimerRef,
  onRemoveCustomEmoji,
  t,
}) => {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="p-3 bg-[#10111a]/80 border border-white/10 rounded-2xl mb-3">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-sm font-semibold text-white">{t('stickers.addCustom', 'Add Custom Emoji')}</h3>
        </div>
        <CustomEmojiUploader />
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {customEmojiStickers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-white/40 text-sm">
            <Crown className="w-10 h-10 sm:w-11 sm:h-11 mb-2 text-white/20" />
            <p>{t('stickers.noCustom', 'No custom emoji yet. Add your first one above!')}</p>
          </div>
        ) : (
          <div
            className="grid grid-cols-7 gap-2"
            role="list"
            aria-label={t('stickers.customEmojiList', 'Custom Emoji')}
          >
            {customEmojiStickers.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="listitem"
                onClick={() => {
                  if (insertMode) {
                    onSelectStickerText(entry);
                  } else {
                    onSendSticker(entry);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setActionsForId(entry.id);
                }}
                className={`relative flex flex-col items-center justify-center p-2 rounded-xl transition cursor-pointer group ${
                  actionsTargetIdRef.current === entry.id
                    ? 'bg-white/10 ring-2 ring-[var(--nova-accent-color)]'
                    : 'hover:bg-white/5'
                }`}
                aria-label={entry.name}
                title={entry.name}
              >
                <LazyMedia
                  src={entry.imageUrl || ''}
                  alt={entry.name}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg object-cover mb-1"
                />
                <span className="nova-caption text-white/70 truncate text-center leading-tight">
                  :{entry.name}:
                </span>
                {actionsTargetIdRef.current === entry.id && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 flex gap-1 bg-[#10111a] border border-white/10 rounded-xl p-1.5 shadow-2xl z-10">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('Delete this custom emoji?')) {
                          onRemoveCustomEmoji(entry.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/20 transition cursor-pointer"
                      aria-label="Delete"
                      title="Delete"
                    >
                      <TrashX className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};