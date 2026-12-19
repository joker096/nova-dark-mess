/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LanguageProvider } from '../context/LanguageContext';
import { GroupVideoCallOverlay } from './GroupVideoCallOverlay';

function renderGroupCall(onMinimize = vi.fn(), onEndCall = vi.fn()) {
  return render(
    <LanguageProvider>
      <GroupVideoCallOverlay
        isOpen
        callManager={null}
        onMinimize={onMinimize}
        onEndCall={onEndCall}
      />
    </LanguageProvider>,
  );
}

describe('GroupVideoCallOverlay keyboard accessibility', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    document.body.style.overflow = '';
    vi.useRealTimers();
  });

  it('minimizes the live call on Escape without ending it', () => {
    const onMinimize = vi.fn();
    const onEndCall = vi.fn();
    renderGroupCall(onMinimize, onEndCall);

    expect(screen.getByRole('dialog').getAttribute('aria-modal')).toBe('true');
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onMinimize).toHaveBeenCalledTimes(1);
    expect(onEndCall).not.toHaveBeenCalled();
  });

  it('closes an open settings panel before minimizing the call', () => {
    const onMinimize = vi.fn();
    const onEndCall = vi.fn();
    renderGroupCall(onMinimize, onEndCall);

    fireEvent.click(screen.getByTitle('Settings'));
    expect(screen.getByText('Call Settings')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Call Settings')).not.toBeInTheDocument();
    expect(onMinimize).not.toHaveBeenCalled();
    expect(onEndCall).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onMinimize).toHaveBeenCalledTimes(1);
    expect(onEndCall).not.toHaveBeenCalled();
  });
});
