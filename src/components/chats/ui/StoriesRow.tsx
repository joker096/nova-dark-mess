import React from 'react';
import { IconPlus as Plus, IconClock as Clock } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';
import type { Story } from '../../../types/messenger';

interface StoriesRowProps {
  storyFeed: Story[];
  now: number;
  onAddStory: () => void;
  onViewStory: (index: number) => void;
  isStoryScheduled: (story: Story, now: number) => boolean;
  t: TFunction<'translation', undefined>;
}

export const StoriesRow: React.FC<StoriesRowProps> = ({
  storyFeed,
  now,
  onAddStory,
  onViewStory,
  isStoryScheduled,
  t,
}) => {
  return (
    <div className="pt-1 pb-2 px-3 sm:px-4 shrink-0">
      <div
        className="flex gap-2 overflow-x-auto no-scrollbar scroll-smooth"
        data-testid="stories-row"
      >
        <button
          onClick={onAddStory}
          className="w-[76px] h-[104px] rounded-[20px] shrink-0 border border-dashed border-[var(--nova-border-color)] bg-[var(--nova-overlay-weak)] flex flex-col items-center justify-center gap-1.5 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:border-[var(--nova-accent-color)] active:scale-95 transition cursor-pointer"
          aria-label={t("stories.addStory")}
        >
          <span className={`${TOUCH_TARGET.base} rounded-full bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/50 flex items-center justify-center shrink-0`}>
            <Plus className="w-4 h-4" />
          </span>
        </button>
        {storyFeed.map((story, index) => (
          <button
            key={story.id}
            onClick={() => onViewStory(index)}
            className="w-[76px] h-[104px] rounded-[20px] relative overflow-hidden shrink-0 group focus:outline-none active:scale-95 transition cursor-pointer border border-[var(--nova-border-subtle)] shadow-md shadow-black/40"
            aria-label={t('chats.storyFrom', { name: story.name })}
          >
            <LazyMedia
              src={story.coverImage}
              alt={story.name}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/35" />
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/90 via-black/55 to-transparent" />

            <div className="absolute top-1.5 left-1.5 h-5 min-w-5 px-1.5 rounded-full bg-black/50 backdrop-blur-md nova-caption font-semibold text-[var(--nova-text-primary)] flex items-center justify-center border border-[var(--nova-border-color)]">
              {isStoryScheduled(story, now) ? (
                <Clock className="w-3 h-3" />
              ) : (
                story.unreadCount
              )}
            </div>

            <div className="absolute bottom-1.5 inset-x-0 flex flex-col items-center px-1">
              <div className="w-6 h-6 rounded-full overflow-hidden border-[1.5px] border-[var(--nova-accent-color)] shadow-sm mb-0.5 bg-black/40">
                <LazyMedia
                  src={story.avatar}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="nova-caption font-medium text-[var(--nova-text-primary)] text-center truncate max-w-[70px] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                {story.name}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};