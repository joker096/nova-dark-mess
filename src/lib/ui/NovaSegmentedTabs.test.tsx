/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaSegmentedTabs } from './NovaSegmentedTabs';

const tabs = [
  { key: 'media', label: 'Media', count: 4 },
  { key: 'files', label: 'Files', count: 2 },
  { key: 'links', label: 'Links' },
  { key: 'voice', label: 'Voice' },
];

describe('NovaSegmentedTabs', () => {
  it('uses a single tab stop and exposes the selected tab', () => {
    render(<NovaSegmentedTabs tabs={tabs} activeTab="files" onTabChange={vi.fn()} aria-label="Profile content" />);
    expect(screen.getByRole('tablist', { name: 'Profile content' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Files, 2' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Files, 2' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Media, 4' })).toHaveAttribute('tabindex', '-1');
  });

  it('moves focus and activates the next tab with ArrowRight', () => {
    const onTabChange = vi.fn();
    render(<NovaSegmentedTabs tabs={tabs} activeTab="media" onTabChange={onTabChange} aria-label="Profile content" />);
    screen.getByRole('tab', { name: 'Media, 4' }).focus();
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Files, 2' })).toHaveFocus();
    expect(onTabChange).toHaveBeenCalledWith('files');
  });

  it('skips disabled tabs and supports Home and End', () => {
    const onTabChange = vi.fn();
    const withDisabled = [tabs[0], { ...tabs[1], disabled: true }, tabs[2], tabs[3]];
    render(<NovaSegmentedTabs tabs={withDisabled} activeTab="media" onTabChange={onTabChange} aria-label="Profile content" />);
    screen.getByRole('tab', { name: 'Media, 4' }).focus();
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Links' })).toHaveFocus();
    expect(onTabChange).toHaveBeenLastCalledWith('links');
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'End' });
    expect(screen.getByRole('tab', { name: 'Voice' })).toHaveFocus();
    expect(onTabChange).toHaveBeenLastCalledWith('voice');
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'Home' });
    expect(screen.getByRole('tab', { name: 'Media, 4' })).toHaveFocus();
  });

  it('falls back to the first enabled tab when activeTab is disabled', () => {
    const withDisabled = [tabs[0], { ...tabs[1], disabled: true }, tabs[2], tabs[3]];
    render(<NovaSegmentedTabs tabs={withDisabled} activeTab="files" onTabChange={vi.fn()} aria-label="Profile content" />);
    expect(screen.getByRole('tab', { name: 'Media, 4' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Media, 4' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Files, 2' })).toBeDisabled();
  });

  it('removes the indicator when every tab is disabled', () => {
    render(<NovaSegmentedTabs tabs={tabs.map((tab) => ({ ...tab, disabled: true }))} activeTab="media" onTabChange={vi.fn()} />);
    expect(screen.getByRole('tab', { name: 'Media, 4' })).toBeDisabled();
    expect(screen.queryByTestId('segmented-tabs-indicator')).toBeNull();
  });

  it('keeps a visible focus ring on keyboard focus', () => {
    render(<NovaSegmentedTabs tabs={tabs} activeTab="media" onTabChange={vi.fn()} />);
    expect(screen.getByRole('tab', { name: 'Media, 4' })).toHaveClass('focus-visible:ring-2');
  });
});
