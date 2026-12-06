import React, { forwardRef, InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface SecureInputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Type of secure input */
  secureType?: 'pin' | 'password' | 'recovery' | 'numeric';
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

interface SecureTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Type of secure input */
  secureType?: 'recovery' | 'password';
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
    autoComplete: 'off',
    autoCorrect: 'off',
    autoCapitalize: 'off',
    spellCheck: false,
  };

  switch (type) {
    case 'pin':
      return {
        ...base,
        inputMode: 'numeric',
        enterKeyHint: 'done',
      };
    case 'numeric':
      return {
        ...base,
        inputMode: 'numeric',
      };
    case 'recovery':
      return {
        ...base,
        autoComplete: 'off',
      };
    case 'password':
    default:
      return {
        ...base,
        autoComplete: 'new-password',
        enterKeyHint: 'done',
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
    autoComplete: 'off',
    autoCorrect: 'off',
    autoCapitalize: 'off',
    spellCheck: false,
  };

  return base;
}

export { getSecureAttributes };