import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

export interface ChatTextInputHandle {
  focus: () => void;
  blur: () => void;
  /** Current composer text, kept fresh without a parent re-render per keystroke. */
  getText: () => string;
  /** The live DOM input, for selection-aware operations such as formatting. */
  getInput: () => HTMLInputElement | null;
  setText: (text: string) => void;
  updateText: (updater: (previous: string) => string) => void;
}

export interface BotMention {
  id: string;
  username: string;
  name: string;
}

interface ChatTextInputProps {
  /** Changing this (the chat id) reloads the composer with `initialValue`. */
  resetKey: string;
  initialValue: string;
  placeholder: string;
  commandMenuOpen: boolean;
  /** Slash only opens the command menu for bots that have commands. */
  enableSlash: boolean;
  onChangeText: (text: string) => void;
  onHasTextChange: (hasText: boolean) => void;
  onEnter: () => void;
  onSlash: () => void;
  onEscape: () => void;
  /** Available bots for @-mention discovery. */
  availableBots?: BotMention[];
  /** Called when a bot is selected from @-mention list. */
  onBotMention?: (bot: BotMention) => void;
}

/**
 * The chat composer's text field.
 *
 * The value lives here rather than in ChatScreen on purpose: ChatScreen renders
 * the whole conversation (header, banners, message rows, toolbars), so keeping
 * the typed text in its state meant every keystroke re-rendered all of it. With
 * the value local, a keystroke re-renders one input element; the rest of the
 * screen only hears about it when the field becomes empty or non-empty, which
 * is when the send/mic button has to swap.
 */
export const ChatTextInput = forwardRef<ChatTextInputHandle, ChatTextInputProps>(
  function ChatTextInput(props, ref) {
    const { resetKey, initialValue, placeholder, commandMenuOpen: _commandMenuOpen, enableSlash: _enableSlash, availableBots = [], onBotMention } = props;
    const [value, setValue] = useState(initialValue);
    const [showBotMentions, setShowBotMentions] = useState(false);
    const [botMentionQuery, setBotMentionQuery] = useState('');
    const [botMentionIndex, setBotMentionIndex] = useState(0);
    const mentionStartRef = useRef<number>(-1);
    const inputRef = useRef<HTMLInputElement>(null);
    const valueRef = useRef(value);
    valueRef.current = value;

    // Filter bots based on query
    const filteredBots = availableBots.filter((bot) =>
      bot.username.toLowerCase().includes(botMentionQuery.toLowerCase()) ||
      bot.name.toLowerCase().includes(botMentionQuery.toLowerCase())
    );

    // Callbacks change on every ChatScreen render; reading them through a ref
    // keeps the handlers below stable and free of stale closures.
    const latest = useRef(props);
    latest.current = props;

    useEffect(() => {
      valueRef.current = initialValue;
      setValue(initialValue);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resetKey]);

    useImperativeHandle(
      ref,
      () => ({
        focus: () => inputRef.current?.focus(),
        blur: () => inputRef.current?.blur(),
        getText: () => valueRef.current,
        getInput: () => inputRef.current,
        setText: (text: string) => {
          valueRef.current = text;
          setValue(text);
          latest.current.onChangeText(text);
        },
        updateText: (updater: (previous: string) => string) => {
          const next = updater(valueRef.current);
          valueRef.current = next;
          setValue(next);
          latest.current.onChangeText(next);
        },
      }),
      [],
    );

    const applyValue = (next: string) => {
      const hadText = valueRef.current.trim().length > 0;
      valueRef.current = next;
      setValue(next);
      latest.current.onChangeText(next);
      const hasText = next.trim().length > 0;
      if (hasText !== hadText) latest.current.onHasTextChange(hasText);
    };

    // Handle @-mention bot discovery
    const handleAtMention = (next: string, cursorPos: number) => {
      // Find the last @ that starts a mention (preceded by space or start of string)
      const atIndex = next.lastIndexOf('@', cursorPos - 1);
      if (atIndex === -1) {
        setShowBotMentions(false);
        mentionStartRef.current = -1;
        return;
      }

      // Check if @ is at start or preceded by space
      const charBefore = atIndex > 0 ? next[atIndex - 1] : '';
      if (charBefore && charBefore !== ' ') {
        setShowBotMentions(false);
        mentionStartRef.current = -1;
        return;
      }

      // Extract the query after @
      const query = next.slice(atIndex + 1, cursorPos);
      if (query.length === 0 && availableBots.length === 0) {
        setShowBotMentions(false);
        mentionStartRef.current = -1;
        return;
      }

      mentionStartRef.current = atIndex;
      setBotMentionQuery(query);
      setShowBotMentions(true);
      setBotMentionIndex(0);
    };

    const selectBotMention = (bot: BotMention) => {
      if (mentionStartRef.current === -1) return;
      const beforeMention = value.slice(0, mentionStartRef.current);
      const afterCursor = value.slice(inputRef.current?.selectionStart ?? value.length);
      const newValue = `${beforeMention}@${bot.username} ${afterCursor}`;
      setValue(newValue);
      valueRef.current = newValue;
      latest.current.onChangeText(newValue);
      setShowBotMentions(false);
      mentionStartRef.current = -1;
      setBotMentionQuery('');
      setBotMentionIndex(0);
      onBotMention?.(bot);
      
      // Move cursor after the mention
      setTimeout(() => {
        const newPos = beforeMention.length + bot.username.length + 2;
        inputRef.current?.setSelectionRange(newPos, newPos);
        inputRef.current?.focus();
      }, 0);
    };

    return (
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            const cursorPos = event.target.selectionStart ?? 0;
            applyValue(next);
            handleAtMention(next, cursorPos);
          }}
          onKeyDown={(event) => {
            if (showBotMentions && filteredBots.length > 0) {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setBotMentionIndex((i) => (i + 1) % filteredBots.length);
                return;
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                setBotMentionIndex((i) => (i - 1 + filteredBots.length) % filteredBots.length);
                return;
              }
              if (event.key === 'Enter' || event.key === 'Tab') {
                event.preventDefault();
                selectBotMention(filteredBots[botMentionIndex]);
                return;
              }
              if (event.key === 'Escape') {
                event.preventDefault();
                setShowBotMentions(false);
                mentionStartRef.current = -1;
                setBotMentionQuery('');
                return;
              }
            }

            if (event.key === 'Enter') {
              if (latest.current.commandMenuOpen) {
                event.preventDefault();
                return;
              }
              latest.current.onEnter();
              return;
            }
            if (
              event.key === '/' &&
              !valueRef.current &&
              !latest.current.commandMenuOpen &&
              latest.current.enableSlash
            ) {
              event.preventDefault();
              latest.current.onSlash();
              return;
            }
            if (event.key === 'Escape' && latest.current.commandMenuOpen) {
              event.preventDefault();
              latest.current.onEscape();
              return;
            }
            if (latest.current.commandMenuOpen && event.key === 'ArrowDown') {
              event.preventDefault();
            }
          }}
          onBlur={() => {
            // Keep mentions open briefly for click selection
            setTimeout(() => setShowBotMentions(false), 200);
          }}
          placeholder={placeholder}
          data-inline-focus
          className="w-full bg-transparent text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] px-1 py-1 focus-visible:outline-none min-w-0 transition-all duration-[var(--motion-fast)]"
        />

        {showBotMentions && filteredBots.length > 0 && (
          <div className="absolute bottom-full left-1 right-1 mb-1 z-50 bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {filteredBots.map((bot, index) => (
              <button
                key={bot.id}
                type="button"
                onClick={() => selectBotMention(bot)}
                onMouseEnter={() => setBotMentionIndex(index)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm transition ${
                  index === botMentionIndex
                    ? 'bg-[var(--nova-overlay-medium)]'
                    : 'hover:bg-[var(--nova-overlay-weak)]'
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="w-4 h-4">
                    <path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0"></path>
                    <path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"></path>
                  </svg>
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">@{bot.username}</p>
                  <p className="nova-caption text-[var(--nova-text-muted)] truncate">{bot.name}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  },
);
