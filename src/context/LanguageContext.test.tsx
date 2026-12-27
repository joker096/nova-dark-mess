/// <reference types="vitest/globals" />

import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider, useLanguage, Language } from './LanguageContext';

const mocks = vi.hoisted(() => ({
  language: 'en',
  changeLanguage: vi.fn(),
  loadLanguage: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: mocks,
  }),
}));

vi.mock('../i18n', () => ({
  loadLanguage: mocks.loadLanguage,
}));

interface Deferred {
  promise: Promise<void>;
  resolve: () => void;
}

function deferred(): Deferred {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('LanguageProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.language = 'en';
    mocks.changeLanguage.mockReset().mockImplementation(async (language: Language) => {
      mocks.language = language;
    });
    mocks.loadLanguage.mockReset();
  });

  it('keeps the latest locale selection when lazy chunks resolve out of order', async () => {
    const german = deferred();
    const arabic = deferred();
    mocks.loadLanguage.mockImplementation((language: Language) => {
      return language === 'de' ? german.promise : arabic.promise;
    });

    let changeLanguage!: (language: Language) => void;
    const Probe = () => {
      changeLanguage = useLanguage().changeLanguage;
      return null;
    };

    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );

    act(() => {
      changeLanguage('de');
      changeLanguage('ar');
    });

    await act(async () => {
      arabic.resolve();
      await arabic.promise;
    });
    await waitFor(() => expect(mocks.changeLanguage).toHaveBeenCalledTimes(1));
    expect(mocks.changeLanguage).toHaveBeenCalledWith('ar');
    expect(localStorage.getItem('appLanguage')).toBe('ar');

    await act(async () => {
      german.resolve();
      await german.promise;
    });
    await waitFor(() => expect(mocks.loadLanguage).toHaveBeenCalledTimes(2));

    expect(mocks.changeLanguage).toHaveBeenCalledTimes(1);
    expect(mocks.language).toBe('ar');
    expect(localStorage.getItem('appLanguage')).toBe('ar');
  });
});
