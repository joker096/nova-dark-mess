import {
  forwardRef,
  type HTMLAttributes,
  useState,
  useRef,
  useEffect,
  useImperativeHandle } from 'react';
import { IconPaperclip as Paperclip, IconSend as Send, IconMicrophone as Mic, IconX as X, IconChevronDown as ChevronDown, IconMoodSmile as MoodSmile } from '@tabler/icons-react';
import { COMPOSER_BUTTON } from './composerSizes';
import { TOUCH_TARGET } from './designTokens';

interface NovaComposerHandle {
  focus: () => void;
  blur: () => void;
}

interface NovaComposerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onAttach?: () => void;
  onVoiceStart?: () => void;
  onVoiceEnd?: () => void;
  onEmojiClick?: () => void;
  placeholder?: string;
  disabled?: boolean;
  maxLines?: number;
  showVoice?: boolean;
  replyTo?: { id: string; name: string; text: string; isOwn?: boolean } | null;
  onCancelReply?: () => void;
  editingMessage?: { id: string; text: string } | null;
  onCancelEdit?: () => void;
}

export const NovaComposer = forwardRef<NovaComposerHandle, NovaComposerProps>(
  (
    {
      value,
      onChange,
      onSend,
      onAttach,
      onVoiceStart,
      onVoiceEnd,
      onEmojiClick: _onEmojiClick,
      placeholder = 'Message',
      disabled = false,
      maxLines = 5,
      showVoice = true,
      replyTo,
      onCancelReply,
      editingMessage,
      onCancelEdit,
      className,
      style,
      ...props
    },
    ref
  ) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [height, setHeight] = useState(44);
    const [isRecording, setIsRecording] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    useImperativeHandle(ref, () => ({
      focus: () => textareaRef.current?.focus(),
      blur: () => textareaRef.current?.blur(),
    }));

    useEffect(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        const newHeight = Math.min(textareaRef.current.scrollHeight, 44 * maxLines);
        setHeight(newHeight);
        textareaRef.current.style.height = `${newHeight}px`;
      }
    }, [value, maxLines]);

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange(e.target.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (value.trim()) onSend();
      }
    };

    const handleVoiceStart = () => {
      if (onVoiceStart) {
        setIsRecording(true);
        onVoiceStart();
      }
    };

    const handleVoiceEnd = () => {
      if (onVoiceEnd) {
        setIsRecording(false);
        onVoiceEnd();
      }
    };

    const hasText = value.trim().length > 0;
    const isReplying = !!replyTo;
    const isEditing = !!editingMessage;

    return (
      <div
        className={`flex items-end gap-2 px-[var(--nova-space-screen)] py-3 bg-[var(--nova-canvas)] border-t border-[var(--nova-border-divider)] ${className ?? ''}`}
        style={style}
        {...props}
      >
        {(isReplying || isEditing) && (
          <div className="flex-1 w-full mb-2">
            <div
              className="flex items-center justify-between p-2.5 rounded-[var(--nova-radius-field)] bg-[var(--nova-surface-raised)] border border-[var(--nova-border-divider)]"
              style={{ borderLeft: '3px solid var(--nova-brand-primary)' } as React.CSSProperties}
            >
              <div className="flex-1 min-w-0 mr-2">
                <div className="flex items-center gap-1.5 text-xs mb-1">
                  <ChevronDown className="w-3 h-3 text-[var(--nova-brand-primary)]" aria-hidden="true" />
                  <span className="font-medium text-[var(--nova-brand-primary)]">
                    {isEditing ? 'Editing' : 'Replying to'}
                  </span>
                  <span className="text-[var(--nova-text-secondary)]">
                    {isEditing ? '' : (replyTo?.isOwn ? 'You' : replyTo?.name)}
                  </span>
                </div>
                <p className="text-[14px] text-[var(--nova-text-primary)] truncate line-clamp-1">
                  {isEditing ? editingMessage?.text : replyTo?.text}
                </p>
              </div>
              <button
                type="button"
                onClick={isEditing ? onCancelEdit : onCancelReply}
                className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-hover)] transition-colors"
                aria-label={isEditing ? 'Cancel editing' : 'Cancel reply'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 flex-1 relative">
          <button
            type="button"
            onClick={onAttach}
            disabled={disabled}
            className={`${COMPOSER_BUTTON.secondary} rounded-full flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)] transition-colors active:scale-95 shrink-0`}
            aria-label="Attach"
          >
            <Paperclip className="w-5 h-5" />
          </button>

          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={value}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              rows={1}
              className="w-full bg-[var(--nova-surface-raised)] rounded-[var(--nova-radius-field)] px-4 py-2.5 pr-12 text-[16px] leading-[24px] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-secondary)] outline-none focus-visible:ring-0 resize-none transition-colors"
              style={{
                height: `${height}px`,
                maxHeight: `${44 * maxLines}px`,
              } as React.CSSProperties}
              aria-label={placeholder}
              data-inline-focus="true"
            />

            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-hover)] transition-colors"
                aria-label="Emoji"
              >
                <MoodSmile className="w-5 h-5" />
              </button>
            </div>
          </div>

          {hasText || isRecording ? (
            <button
              type="button"
              onClick={onSend}
              disabled={disabled || !hasText}
              className={`${COMPOSER_BUTTON.send} rounded-full bg-[var(--nova-brand-primary)] text-[var(--nova-text-on-accent)] flex items-center justify-center transition-all duration-200 active:scale-95 shrink-0`}
              aria-label="Send"
            >
              <Send className="w-5 h-5" />
            </button>
          ) : showVoice ? (
            <button
              type="button"
              onMouseDown={handleVoiceStart}
              onMouseUp={handleVoiceEnd}
              onMouseLeave={handleVoiceEnd}
              onTouchStart={handleVoiceStart}
              onTouchEnd={handleVoiceEnd}
              disabled={disabled}
              className={`${COMPOSER_BUTTON.secondary} rounded-full flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)] transition-colors active:scale-95 shrink-0`}
              aria-label="Voice message"
            >
              <Mic className="w-5 h-5" />
            </button>
          ) : null}
        </div>

        {showEmojiPicker && (
          <div className="absolute bottom-full left-0 right-0 mb-2 p-2 bg-[var(--nova-surface)] border border-[var(--nova-border-divider)] rounded-[var(--nova-radius-card)] shadow-lg z-20">
            <div className="flex flex-wrap gap-1 justify-center">
              {['😀', '😂', '😍', '😎', '🤔', '😭', '😡', '👍', '👎', '❤️', '🔥', '🎉', '🙏', '🤝', '✅', '❌'].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onChange(value + emoji);
                    textareaRef.current?.focus();
                  }}
                  className="${TOUCH_TARGET.base} rounded-full text-2xl bg-[var(--nova-surface-raised)] hover:scale-110 transition-transform"
                  aria-label={emoji}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

NovaComposer.displayName = 'NovaComposer';

export type { NovaComposerProps };



















