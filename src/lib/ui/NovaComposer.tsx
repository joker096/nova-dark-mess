import { forwardRef, type HTMLAttributes, useState, useRef, useEffect, useImperativeHandle } from 'react';
import { Paperclip, Send, Mic, Smile, X, ChevronDown } from 'lucide-react';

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
      onEmojiClick,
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
    const recordingRef = useRef(false);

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
      const nativeEvent = e.nativeEvent;
      if (nativeEvent.isComposing || nativeEvent.keyCode === 229) return;
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (value.trim()) onSend();
      }
    };

    const handleVoiceStart = () => {
      if (!disabled && onVoiceStart && !recordingRef.current) {
        recordingRef.current = true;
        setIsRecording(true);
        onVoiceStart();
      }
    };

    const handleVoiceEnd = () => {
      if (recordingRef.current) {
        recordingRef.current = false;
        setIsRecording(false);
        onVoiceEnd?.();
      }
    };

    const handleEmojiToggle = () => {
      if (disabled) return;
      setShowEmojiPicker((current) => !current);
      onEmojiClick?.();
    };

    const hasText = value.trim().length > 0;
    const isReplying = !!replyTo;
    const isEditing = !!editingMessage;

    return (
      <div
        className={`nova-composer-shell relative flex flex-col items-stretch gap-2 px-[var(--space-screen)] py-3 bg-[var(--bg-screen)] border-t border-[var(--border-divider)] ${className ?? ''}`}
        style={style}
        {...props}
      >
        {(isReplying || isEditing) && (
          <div className="w-full min-w-0">
            <div
              className="flex items-center justify-between p-2.5 rounded-[var(--radius-field)] bg-[var(--bg-field)] border border-[var(--border-divider)]"
              style={{ borderLeft: '3px solid var(--c-primary)' } as React.CSSProperties}
            >
              <div className="flex-1 min-w-0 mr-2">
                <div className="flex items-center gap-1.5 text-xs mb-1">
                  <ChevronDown className="w-3 h-3 text-[var(--c-primary)]" aria-hidden="true" />
                  <span className="font-medium text-[var(--c-primary)]">
                    {isEditing ? 'Editing' : 'Replying to'}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    {isEditing ? '' : (replyTo?.isOwn ? 'You' : replyTo?.name)}
                  </span>
                </div>
                <p className="text-[14px] text-[var(--text-primary)] truncate line-clamp-1">
                  {isEditing ? editingMessage?.text : replyTo?.text}
                </p>
              </div>
              {(isEditing ? onCancelEdit : onCancelReply) && (
                <button
                  type="button"
                  onClick={isEditing ? onCancelEdit : onCancelReply}
                  className="flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors motion-reduce:transition-none hover:bg-[var(--bg-soft)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
                  aria-label={isEditing ? 'Cancel editing' : 'Cancel reply'}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 flex-1 relative">
          {onAttach && (
            <button
              type="button"
              onClick={onAttach}
              disabled={disabled}
              className="flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-control-primary)] transition-colors motion-reduce:transition-none hover:bg-[var(--bg-field)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] active:scale-95 motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45"
              aria-label="Attach"
            >
              <Paperclip className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              dir="auto"
              value={value}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              rows={1}
              className="nova-composer-input w-full min-w-0 min-h-11 rounded-2xl border border-[var(--border)] bg-[var(--bg-field)] px-4 py-2.5 pr-12 text-base leading-6 text-[var(--text-primary)] placeholder-[var(--text-secondary)] outline-none focus:border-[var(--nova-accent-color)] focus:ring-2 focus:ring-[var(--nova-accent-color)]/20 resize-none transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none"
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
                onClick={handleEmojiToggle}
                disabled={disabled}
                aria-label="Emoji"
                aria-expanded={showEmojiPicker}
                aria-controls="nova-composer-emoji-picker"
                className="flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-xl text-[var(--text-control-primary)] transition-colors motion-reduce:transition-none hover:bg-[var(--bg-soft)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Smile className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {hasText ? (
            <button
              type="button"
              onClick={onSend}
              disabled={disabled}
              className="flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--c-primary)] text-[var(--c-on-primary)] shadow-sm transition-[filter,transform,box-shadow] duration-150 motion-reduce:transition-none hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 active:scale-95 motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45"
              aria-label="Send"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : showVoice && onVoiceStart ? (
            <button
              type="button"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture?.(event.pointerId);
                handleVoiceStart();
              }}
              onPointerUp={handleVoiceEnd}
              onPointerCancel={handleVoiceEnd}
              onLostPointerCapture={handleVoiceEnd}
              disabled={disabled}
              aria-label={isRecording ? 'Stop voice message' : 'Voice message'}
              aria-pressed={isRecording}
              className={`flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl transition-[background-color,color,transform] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] active:scale-95 motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45 ${
                isRecording
                  ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                  : 'text-[var(--text-control-primary)] hover:bg-[var(--bg-field)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Mic className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {showEmojiPicker && (
          <div id="nova-composer-emoji-picker" role="group" aria-label="Emoji picker" className="absolute bottom-full left-0 right-0 z-20 mb-2 rounded-2xl border border-[var(--border-divider)] bg-[var(--bg-card)] p-2 shadow-lg">
            <div className="flex flex-wrap gap-1 justify-center">
              {['😀', '😂', '😍', '😎', '🤔', '😭', '😡', '👍', '👎', '❤️', '🔥', '🎉', '🙏', '🤝', '✅', '❌'].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onChange(value + emoji);
                    setShowEmojiPicker(false);
                    textareaRef.current?.focus();
                  }}
                  className="flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-xl bg-[var(--bg-field)] text-xl transition-transform motion-reduce:transition-none hover:scale-105 motion-reduce:hover:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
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