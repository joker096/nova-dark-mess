/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaSegmentedTabs } from './NovaSegmentedTabs';

describe('NovaSegmentedTabs', () => {
  const tabs = [
    { key: 'all', label: 'All', count: 3 },
    { key: 'unread', label: 'Unread' },
    { key: 'muted', label: 'Muted', disabled: true },
  ];

  it('exposes tab selection and disables transitions for reduced-motion users', () => {
    render(
      <NovaSegmentedTabs
        tabs={tabs}
        activeTab="all"
        onTabChange={vi.fn()}
      />,
    );

    const list = screen.getByRole('tablist');
    const active = screen.getByRole('tab', { name: 'All 3' });
    const indicator = list.querySelector('[aria-hidden="true"]') as HTMLElement;

    expect(active).toHaveAttribute('aria-selected', 'true');
    expect(active.className).toContain('motion-reduce:transition-none');
    expect(indicator.className).toContain('motion-reduce:transition-none');
  });

  it('forwards selection and does not activate disabled tabs', () => {
    const onTabChange = vi.fn();
    render(
      <NovaSegmentedTabs
        tabs={tabs}
        activeTab="all"
        onTabChange={onTabChange}
        variant="pill"
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Unread' }));
    expect(onTabChange).toHaveBeenCalledWith('unread');

    fireEvent.click(screen.getByRole('tab', { name: 'Muted' }));
    expect(onTabChange).toHaveBeenCalledTimes(1);
  });

  it('supports full-width layout and active state', () => {
    render(
      <NovaSegmentedTabs
        tabs={tabs}
        activeTab="unread"
        onTabChange={vi.fn()}
        fullWidth
      />,
    );

    expect(screen.getByRole('tablist').className).toContain('w-full');
    expect(screen.getByRole('tab', { name: 'Unread' })).toHaveAttribute('aria-selected', 'true');
  });
});
