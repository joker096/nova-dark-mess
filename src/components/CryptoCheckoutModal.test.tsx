/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { act, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
const checkoutMock = vi.hoisted(() => ({
  create: vi.fn(),
  activate: vi.fn(),
}));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));

vi.mock('../lib/premium', () => ({
  createPremiumCheckout: checkoutMock.create,
  activatePremiumLicense: checkoutMock.activate,
  MIN_SUBSCRIPTION_COST: 1000,
}));

import { CryptoCheckoutModal } from './CryptoCheckoutModal';

describe('CryptoCheckoutModal reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
    checkoutMock.create.mockReset();
    checkoutMock.activate.mockReset();
  });

  it('removes modal entrance, heavy blur and close transition when reduced motion is preferred', () => {
    render(<CryptoCheckoutModal isOpen onClose={vi.fn()} onSuccess={vi.fn()} />);

    const backdrop = screen.getByRole('dialog', { name: 'premium.cryptoTitle' });
    const surface = backdrop.querySelector('.rounded-3xl') as HTMLElement;
    const close = screen.getByRole('button', { name: 'common.close' });

    expect(backdrop.className).toContain('backdrop-blur-sm');
    expect(backdrop.className).not.toContain('animate-in');
    expect(surface.className).not.toContain('animate-in');
    expect(close.className).not.toContain('transition');
  });

  it('keeps the standard modal entrance and close feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<CryptoCheckoutModal isOpen onClose={vi.fn()} onSuccess={vi.fn()} />);

    const backdrop = screen.getByRole('dialog', { name: 'premium.cryptoTitle' });
    const surface = backdrop.querySelector('.rounded-3xl') as HTMLElement;
    const close = screen.getByRole('button', { name: 'common.close' });

    expect(backdrop.className).toContain('backdrop-blur-md');
    expect(backdrop.className).toContain('animate-in fade-in duration-200');
    expect(surface.className).toContain('animate-in slide-in-from-bottom-3 duration-250');
    expect(close.className).toContain('transition');
  });

  it('keeps the checkout request and localized error flow while the waiting icon stays static', async () => {
    let resolveCheckout!: (result: { ok: boolean; error?: string }) => void;
    checkoutMock.create.mockImplementation(() => new Promise((resolve) => {
      resolveCheckout = resolve;
    }));

    const onSuccess = vi.fn();
    render(<CryptoCheckoutModal isOpen onClose={vi.fn()} onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole('button', { name: 'premium.payNow' }));
    expect(checkoutMock.create).toHaveBeenCalledOnce();

    const checkingLabel = await screen.findByText('premium.checking');
    const payButton = checkingLabel.closest('button')!;
    const waitingIcon = payButton.querySelector('svg')!;

    expect(waitingIcon.className.baseVal ?? waitingIcon.getAttribute('class')).not.toContain('animate-spin');

    await act(async () => {
      resolveCheckout({ ok: false, error: 'unavailable' });
    });

    expect(await screen.findByText('premium.errorUnavailable')).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('keeps the waiting spinner when motion is allowed', async () => {
    motionPreference.reduced = false;
    let resolveCheckout!: (result: { ok: boolean; error?: string }) => void;
    checkoutMock.create.mockImplementation(() => new Promise((resolve) => {
      resolveCheckout = resolve;
    }));

    render(<CryptoCheckoutModal isOpen onClose={vi.fn()} onSuccess={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'premium.payNow' }));

    const checkingLabel = await screen.findByText('premium.checking');
    const waitingIcon = checkingLabel.closest('button')!.querySelector('svg')!;

    expect(waitingIcon.getAttribute('class')).toContain('animate-spin');

    await act(async () => {
      resolveCheckout({ ok: false, error: 'unavailable' });
    });
  });
});
