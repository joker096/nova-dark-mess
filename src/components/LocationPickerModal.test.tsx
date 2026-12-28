/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocationPickerModal } from './LocationPickerModal';
import type { LocationData } from '../types/messenger';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, fallback?: string) => fallback ?? key,
  }),
}));

vi.mock('../lib/ui/NovaModal', () => ({
  NovaModal: ({
    isOpen,
    title,
    children,
    onClose,
  }: {
    isOpen: boolean;
    title: string;
    children: React.ReactNode;
    onClose: () => void;
  }) => isOpen ? (
    <div role="dialog" aria-label={title}>
      {children}
      <button type="button" aria-label="modal-close" onClick={onClose}>Close</button>
    </div>
  ) : null,
}));

describe('LocationPickerModal touch targets and sharing behavior', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderModal = () => {
    const onClose = vi.fn();
    const onSendLocation = vi.fn<(location: LocationData) => void>();
    render(
      <LocationPickerModal
        isOpen
        onClose={onClose}
        onSendLocation={onSendLocation}
      />,
    );
    return { onClose, onSendLocation };
  };

  it('keeps mode tabs, search, place rows and modal actions touch-friendly', () => {
    renderModal();

    for (const id of ['location-mode-place', 'location-mode-live']) {
      expect(screen.getByTestId(id)).toHaveClass('min-h-11', 'focus-visible:ring-2');
    }
    expect(screen.getByTestId('location-mode-place')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('location-search')).toHaveClass('min-h-11', 'focus-visible:ring-2');

    const places = screen.getAllByTestId(/^location-place-/);
    expect(places).toHaveLength(4);
    places.forEach((place) => {
      expect(place).toHaveClass('min-h-11', 'focus-visible:ring-2');
      expect(place).toHaveAttribute('aria-pressed');
    });
    expect(screen.getByTestId('location-cancel'))
      .toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
    expect(screen.getByTestId('location-send'))
      .toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
  });

  it('sends the selected place and closes the picker', () => {
    const { onClose, onSendLocation } = renderModal();

    fireEvent.click(screen.getByTestId('location-place-1'));
    expect(screen.getByTestId('location-place-1')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByTestId('location-send'));

    expect(onSendLocation).toHaveBeenCalledWith({
      latitude: 50.4682,
      longitude: 30.4623,
      title: 'Unit.City Innovation District',
      address: '3 Dorohozhytska St, Kyiv',
      isLive: false,
    });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('sizes live duration choices and sends the selected expiry', () => {
    const { onClose, onSendLocation } = renderModal();
    vi.spyOn(Date, 'now').mockReturnValue(1_000_000);

    fireEvent.click(screen.getByTestId('location-mode-live'));
    expect(screen.getByTestId('location-mode-live')).toHaveAttribute('aria-pressed', 'true');

    for (const duration of ['15m', '1h', '8h']) {
      expect(screen.getByTestId(`location-duration-${duration}`))
        .toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
    }

    fireEvent.click(screen.getByTestId('location-duration-8h'));
    expect(screen.getByTestId('location-duration-8h')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByTestId('location-send'));

    expect(onSendLocation).toHaveBeenCalledWith(expect.objectContaining({
      latitude: 50.4501,
      longitude: 30.5234,
      title: 'Live Location (GPS Broadcast)',
      isLive: true,
      liveUntil: 1_000_000 + 8 * 60 * 60 * 1000,
      duration: '8h',
    }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('filters place choices and allows cancellation without sending', () => {
    const { onClose, onSendLocation } = renderModal();

    fireEvent.change(screen.getByTestId('location-search'), {
      target: { value: 'Bessarabska' },
    });
    expect(screen.getAllByTestId(/^location-place-/)).toHaveLength(1);
    const [filteredPlace] = screen.getAllByTestId(/^location-place-/);
    expect(filteredPlace).toHaveTextContent('Bessarabska Market & Cafe');
    expect(filteredPlace).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByTestId('location-cancel'));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onSendLocation).not.toHaveBeenCalled();
  });
});
