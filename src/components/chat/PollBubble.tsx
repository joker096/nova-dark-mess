import React from 'react';
import { IconCheck as Check, IconHelpCircle as HelpCircle, IconChartBar as BarChart3, IconBulb as Lightbulb, IconRotate as RotateCcw, IconX as XIcon } from '@tabler/icons-react';
import { PollData } from '../../types/messenger';
import { useLanguage } from '../../context/LanguageContext';

interface PollBubbleProps {
  poll: PollData;
  onVote?: (pollId: string, optionId: string) => void;
  onRetractVote?: (pollId: string) => void;
}

export const PollBubble: React.FC<PollBubbleProps> = React.memo(({
  poll,
  onVote,
  onRetractVote,
}) => {
  const { t } = useLanguage();

  const hasVoted = poll.options.some((o) => o.votedByMe);
  const totalVotes = Math.max(
    poll.totalVotes,
    poll.options.reduce((sum, o) => sum + o.votes, 0)
  );

  const handleOptionClick = (optionId: string) => {
    if (poll.closed) return;
    if (onVote) {
      onVote(poll.id, optionId);
    }
  };

  return (
    <div className="w-full min-w-[270px] max-w-md select-none">
      {/* Header Badges */}
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-[var(--nova-border-subtle)] pb-1.5 nova-caption">
        <div className="flex items-center gap-1.5 font-semibold text-[var(--nova-accent-color,#ff4e18)]">
          {poll.isQuiz ? (
            <HelpCircle className="w-3 h-3 text-amber-400" />
          ) : (
            <BarChart3 className="w-3 h-3" />
          )}
          <span className="uppercase tracking-wider nova-caption">
            {poll.isQuiz
              ? t('poll.quiz', 'Quiz')
              : poll.isAnonymous
              ? t('poll.anonymous', 'Anonymous Poll')
              : t('poll.public', 'Public Poll')}
          </span>
        </div>
        {poll.allowsMultiple && (
          <span className="rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-medium)] px-2 py-0.5 nova-caption text-[var(--nova-text-secondary)]">
            {t('poll.multipleAnswers', 'Multiple answers')}
          </span>
        )}
      </div>

      {/* Question */}
      <h4 className="text-[0.8125rem] font-semibold text-[var(--nova-text-primary)] leading-snug mb-2.5">
        {poll.question}
      </h4>

      {/* Options List */}
      <div className="space-y-1.5 mb-2.5">
        {poll.options.map((option) => {
          const percentage =
            totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;
          const isSelected = !!option.votedByMe;
          const isCorrect = poll.isQuiz && option.id === poll.correctOptionId;
          const isWrong = poll.isQuiz && hasVoted && isSelected && !isCorrect;

          let optionStyle =
            'border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)]';
          let fillStyle = 'bg-[var(--nova-overlay-medium)]';

          if (hasVoted) {
            if (poll.isQuiz) {
              if (isCorrect) {
                optionStyle = 'border-emerald-500/60 bg-emerald-900/30 text-emerald-200';
                fillStyle = 'bg-emerald-500/25';
              } else if (isWrong) {
                optionStyle = 'border-rose-500/60 bg-rose-900/30 text-rose-200';
                fillStyle = 'bg-rose-500/25';
              } else {
                optionStyle = 'border-[var(--nova-border-subtle)] bg-transparent text-[var(--nova-text-muted)]';
                fillStyle = 'bg-[var(--nova-overlay-medium)]';
              }
            } else if (isSelected) {
              optionStyle =
                'border-[var(--nova-accent-color,#ff4e18)]/80 bg-[var(--nova-accent-color,#ff4e18)]/15 text-[var(--nova-text-primary)] ring-1 ring-[var(--nova-accent-color,#ff4e18)]/40';
              fillStyle = 'bg-[var(--nova-accent-color,#ff4e18)]/30';
            }
          }

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleOptionClick(option.id)}
              disabled={poll.closed}
              className={`w-full relative overflow-hidden rounded-xl border p-2 transition-all text-left cursor-pointer active:scale-[0.98] group ${optionStyle}`}
            >
              {/* Progress Percentage Bar Fill */}
              {hasVoted && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-500 rounded-xl pointer-events-none ${fillStyle}`}
                  style={{ width: `${percentage}%` }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-2 nova-caption">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {/* Selector checkbox / radio / status icon */}
                  <div
                    className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border transition ${
                      poll.allowsMultiple ? 'rounded-md' : 'rounded-full'
                    } ${
                      poll.isQuiz && hasVoted
                        ? isCorrect
                          ? 'border-emerald-400 bg-emerald-500 text-white'
                          : isWrong
                          ? 'border-rose-400 bg-rose-500 text-white'
                          : 'border-[var(--nova-border-strong)]'
                        : isSelected
                        ? 'border-[var(--nova-accent-color,#ff4e18)] bg-[var(--nova-accent-color,#ff4e18)] text-white'
                        : 'border-[var(--nova-border-strong)] group-hover:border-[var(--nova-accent-color,#ff4e18)]'
                    }`}
                  >
                    {isSelected && !poll.isQuiz && <Check className="w-2 h-2 stroke-[3]" />}
                    {poll.isQuiz && hasVoted && isCorrect && (
                      <Check className="w-2 h-2 stroke-[3]" />
                    )}
                    {poll.isQuiz && hasVoted && isWrong && (
                      <XIcon className="w-2 h-2 stroke-[3]" />
                    )}
                  </div>

                  <span className="font-medium truncate text-[var(--nova-text-primary)]/95">{option.text}</span>
                </div>

                {/* Percentage & Vote Count */}
                {hasVoted && (
                  <div className="flex items-center gap-1 shrink-0 nova-caption font-mono">
                    <span className="text-[var(--nova-text-muted)]">{option.votes}</span>
                    <span className="font-bold text-[var(--nova-text-primary)]">{percentage}%</span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Quiz explanation card */}
      {poll.isQuiz && hasVoted && poll.explanation && (
        <div className="mb-2 p-2 rounded-xl bg-amber-900/20 border border-amber-500/30 text-amber-200 nova-caption">
          <div className="flex items-center gap-1 font-semibold text-amber-300 mb-0.5">
            <Lightbulb className="w-3 h-3" />
            <span>{t('poll.explanation', 'Explanation')}</span>
          </div>
          <p className="leading-relaxed text-amber-100/90">{poll.explanation}</p>
        </div>
      )}

      {/* Footer Details & Actions */}
      <div className="flex items-center justify-between pt-1 nova-caption text-[var(--nova-text-muted)]">
        <span>
          {t('poll.votesCount', {
            count: totalVotes,
            defaultValue: `${totalVotes} ${totalVotes === 1 ? 'vote' : 'votes'}`,
          })}
        </span>

        {hasVoted && onRetractVote && !poll.closed && !poll.isQuiz && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRetractVote(poll.id);
            }}
            className="flex min-h-5 items-center gap-1 text-[var(--nova-accent-color,#ff4e18)] hover:underline cursor-pointer active:scale-95"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>{t('poll.retractVote', 'Retract vote')}</span>
          </button>
        )}
      </div>
    </div>
  );
});










