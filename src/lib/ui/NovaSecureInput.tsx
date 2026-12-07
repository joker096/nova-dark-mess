import React, { forwardRef, InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface SecureInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'autoComplete' | 'autoCorrect' | 'autoCapitalize' | 'spellCheck'> {
  /** Type of secure input */
  secureType?: 'pin' | 'password' | 'recovery' | 'numeric';
  autoComplete?: React.InputHTMLAttributes<HTMLInputElement>['autoComplete'];
  autoCorrect?: 'on' | 'off';
  autoCapitalize?: 'on' | 'off' | 'none' | 'sentences' | 'words' | 'characters';
  spellCheck?: boolean;
}

export const NovaSecureInput = forwardRef<HTMLInputElement, SecureInputProps>(
  ({ secureType = 'password', autoComplete, autoCorrect, autoCapitalize, spellCheck, inputMode, enterKeyHint, ...props }, ref) => {
    const secureAttrs = getSecureAttributes(secureType);

    return (
      <input
        ref={ref}
        autoComplete={autoComplete ?? secureAttrs.autoComplete}
        autoCorrect={autoCorrect === undefined ? secureAttrs.autoCorrect : autoCorrect}
        autoCapitalize={autoCapitalize === undefined ? secureAttrs.autoCapitalize : autoCapitalize}
        spellCheck={spellCheck === undefined ? secureAttrs.spellCheck : spellCheck}
        inputMode={inputMode ?? secureAttrs.inputMode}
        enterKeyHint={enterKeyHint ?? secureAttrs.enterKeyHint}
        {...props}
      />
    );
  }
);

NovaSecureInput.displayName = 'NovaSecureInput';

interface SecureTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'autoComplete' | 'autoCorrect' | 'autoCapitalize' | 'spellCheck'> {
  /** Type of secure input */
  secureType?: 'recovery' | 'password';
  autoComplete?: React.TextareaHTMLAttributes<HTMLTextAreaElement>['autoComplete'];
  autoCorrect?: 'on' | 'off';
  autoCapitalize?: 'on' | 'off' | 'none' | 'sentences' | 'words' | 'characters';
  spellCheck?: boolean;
}

export const NovaSecureTextarea = forwardRef<HTMLTextAreaElement, SecureTextareaProps>(
  ({ secureType = 'recovery', autoComplete, autoCorrect, autoCapitalize, spellCheck, ...props }, ref) => {
    const secureAttrs = getSecureTextareaAttributes(secureType);

    return (
      <textarea
        ref={ref}
        autoComplete={autoComplete ?? secureAttrs.autoComplete}
        autoCorrect={autoCorrect === undefined ? secureAttrs.autoCorrect : autoCorrect}
        autoCapitalize={autoCapitalize === undefined ? secureAttrs.autoCapitalize : autoCapitalize}
        spellCheck={spellCheck === undefined ? secureAttrs.spellCheck : spellCheck}
        {...props}
      />
    );
  }
);

NovaSecureTextarea.displayName = 'NovaSecureTextarea';

function getSecureAttributes(type: SecureInputProps['secureType']): {
  autoComplete: HTMLInputElement['autocomplete'];
  autoCorrect: 'on' | 'off';
  autoCapitalize: 'on' | 'off' | 'none' | 'sentences' | 'words' | 'characters';
  spellCheck: boolean;
  inputMode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search';
  enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
} {
  const base = {
    autoComplete: 'off' as HTMLInputElement['autocomplete'],
    autoCorrect: 'off' as const,
    autoCapitalize: 'off' as const,
    spellCheck: false,
  };

  switch (type) {
    case 'pin':
      return {
        ...base,
        inputMode: 'numeric' as const,
        enterKeyHint: 'done' as const,
      };
    case 'numeric':
      return {
        ...base,
        inputMode: 'numeric' as const,
      };
    case 'recovery':
      return {
        ...base,
        autoComplete: 'off' as HTMLInputElement['autocomplete'],
      };
    case 'password':
    default:
      return {
        ...base,
        autoComplete: 'new-password' as HTMLInputElement['autocomplete'],
        enterKeyHint: 'done' as const,
      };
  }
}

function getSecureTextareaAttributes(type: SecureTextareaProps['secureType']): {
  autoComplete: HTMLTextAreaElement['autocomplete'];
  autoCorrect: 'on' | 'off';
  autoCapitalize: 'on' | 'off' | 'none' | 'sentences' | 'words' | 'characters';
  spellCheck: boolean;
} {
  const base = {
    autoComplete: 'off' as HTMLTextAreaElement['autocomplete'],
    autoCorrect: 'off' as const,
    autoCapitalize: 'off' as const,
    spellCheck: false,
  };

  return base;
}

export { getSecureAttributes };