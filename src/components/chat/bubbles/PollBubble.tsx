import React, { useState } from 'react';
import { IconCheck as Check } from '@tabler/icons-react';
import type { TFunction } from 'i18next';
import type { PollData } from '../../../types/messenger';

interface PollBubbleProps {
  poll: PollData;
  onVote: (pollId: string, optionId: string) => void;
  onRetractVote: (pollId: string) => void;
  t: TFunction<'translation', undefined>;
}

export const PollBubble: React.FC<PollBubbleProps> = ({
  poll,
  onVote,
  onRetractVote,
  t,
}) => {
  const [expanded, setExpanded] = useState(false);
  const showRetract = poll.options.some((opt) => opt.votedByMe);
  const hasVoted = poll.options.some((opt) => opt.votedByMe);
  const totalVotes = poll.totalVotes || poll.options.reduce((sum, opt) => sum + opt.votes, 0);
  const isOpen = !poll.closed;

  return (
    <div className="space-y-2">
      <p className="font-semibold text-sm text-[var(--nova-text-primary)]">{poll.question}</p>
      
      <div className="space-y-1.5">
        {poll.options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => {
              if (option.votedByMe) {
                onRetractVote(poll.id);
              } else {
                onVote(poll.id, option.id);
              }
            }}
            disabled={!isOpen && !option.votedByMe}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition cursor-pointer text-left ${
              option.votedByMe
                ? 'bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/50 text-[var(--nova-text-primary)]'
                : 'bg-[var(--nova-surface-raised)]/50 border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
            } ${!isOpen && !option.votedByMe ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{option.text}</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 h-1.5 rounded-full bg-[var(--nova-overlay-medium)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--nova-accent-color)] transition-[width] duration-300"
                    style={{ width: totalVotes > 0 ? `${(option.votes / totalVotes) * 100}%` : '0%' }}
                  />
                </div>
                <span className="nova-caption tabular-nums text-[var(--nova-text-muted)] shrink-0">
                  {option.votes} {t('poll.votes', { count: option.votes })}
                  {totalVotes > 0 && (
                    <span className="text-[var(--nova-text-tertiary)]">({((option.votes / totalVotes) * 100).toFixed(0)}%)</span>
                  )}
                </span>
              </div>
            </div>
            {option.votedByMe && (
              <Check className="w-4 h-4 text-[var(--nova-accent-color)] flex-shrink-0" />
            )}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="nova-caption text-[var(--nova-text-muted)]">
          {t('poll.totalVotes', { count: totalVotes })}
        </span>
        {showRetract && (
          <button
            type="button"
            onClick={() => onRetractVote(poll.id)}
            className="text-xs text-[var(--nova-accent-color)] hover:underline cursor-pointer"
          >
            {t('poll.retractVote', 'Retract vote')}
          </button>
        )}
        {!isOpen && !hasVoted && (
          <span className="nova-caption text-[var(--nova-text-muted)]">
            {t('poll.closed', 'Poll closed')}
          </span>
        )}
      </div>
    </div>
  );
};