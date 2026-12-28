/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, screen } from '@testing-library/react';
import { renderWithLanguage } from '../../test/renderWithLanguage';
import { describe, expect, it, vi } from 'vitest';
import { NovaTabBar } from './NovaTabBar';

const tabs = [
  { key: 'chats', label: 'Chats', icon: <svg data-testid="chats-icon" /> },
  { key: 'channels', label: 'Channels', icon: <svg data-testid="channels-icon" />, badge: 3 },
  { key: 'folders', label: 'Folders', icon: <svg data-testid="folders-icon" /> },
  { key: 'settings', label: 'Settings', icon: <svg data-testid="settings-icon" /> },
];

describe('NovaTabBar', () => {
  it('renders icon-only tabs with accessible names and a single tab stop', () => {
    renderWithLanguage(<NovaTabBar tabs={tabs} activeTab="chats" onTabChange={vi.fn()} />);
    expect(screen.getByRole('tablist', { name: 'Primary navigation' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Chats' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Channels' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByTestId('chats-icon')).toBeInTheDocument();
  });

  it('moves focus and activates the next tab with ArrowRight', () => {
    const onTabChange = vi.fn();
    renderWithLanguage(<NovaTabBar tabs={tabs} activeTab="chats" onTabChange={onTabChange} />);
    const chats = screen.getByRole('tab', { name: 'Chats' });
    chats.focus();
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Channels' })).toHaveFocus();
    expect(onTabChange).toHaveBeenCalledWith('channels');
  });

  it('uses the selected tab as the arrow-key origin when focus is outside the tablist', () => {
    renderWithLanguage(
      <>
        <button type="button">Outside control</button>
        <NovaTabBar tabs={tabs} activeTab="chats" onTabChange={vi.fn()} />
      </>,
    );
    screen.getByRole('button', { name: 'Outside control' }).focus();
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowLeft' });
    expect(screen.getByRole('tab', { name: 'Settings' })).toHaveFocus();
  });

  it('skips disabled tabs and supports Home and End', () => {
    const onTabChange = vi.fn();
    const disabledTabs = [tabs[0], { ...tabs[1], disabled: true }, tabs[2], tabs[3]];
    renderWithLanguage(<NovaTabBar tabs={disabledTabs} activeTab="chats" onTabChange={onTabChange} />);
    screen.getByRole('tab', { name: 'Chats' }).focus();
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Folders' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'End' });
    expect(screen.getByRole('tab', { name: 'Settings' })).toHaveFocus();
    expect(onTabChange).toHaveBeenLastCalledWith('settings');
  });
  it('allows the caller to override the localized tab-list name', () => {
    renderWithLanguage(<NovaTabBar tabs={tabs} activeTab="chats" onTabChange={vi.fn()} aria-label="Workspace sections" />);
    expect(screen.getByRole('tablist', { name: 'Workspace sections' })).toBeInTheDocument();
  });
  it('positions the active indicator one full tab-width per step', () => {
    const { container } = renderWithLanguage(<NovaTabBar tabs={tabs} activeTab="channels" onTabChange={vi.fn()} />);
    const indicator = container.querySelector('[aria-hidden="true"]');
    expect(indicator).toHaveStyle({ transform: 'translateX(100%)', width: '25%' });
  });

  it('falls back to the first enabled tab when the requested tab is missing or disabled', () => {
    const disabledTabs = [tabs[0], { ...tabs[1], disabled: true }, tabs[2], tabs[3]];
    renderWithLanguage(<NovaTabBar tabs={disabledTabs} activeTab="channels" onTabChange={vi.fn()} />);
    expect(screen.getByRole('tab', { name: 'Chats' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Chats' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Channels' })).toHaveAttribute('tabindex', '-1');
  });

});