/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ReportSheet } from './ReportSheet';
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});

import { loadReports, resetModerationState } from '../lib/moderation/store';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
  }),
}));

describe('ReportSheet', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
    localStorage.clear();
    resetModerationState();
  });

  it('keeps backdrop dismissal separate from clicks inside the report dialog', () => {
    const onClose = vi.fn();
    render(
      <ReportSheet
        target={{ type: 'post', id: 'post-2', channelId: 'channel-1' }}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('report-sheet'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the report sheet immediate and disables control transitions for reduced motion', () => {
    render(
      <ReportSheet
        target={{ type: 'post', id: 'post-motion', channelId: 'channel-1' }}
        onClose={vi.fn()}
      />,
    );

    const overlay = screen.getByTestId('report-sheet');
    const close = screen.getByRole('button', { name: 'common.close' });
    const reason = screen.getByRole('radio', { name: 'moderation.reason.spam' });
    const submit = screen.getByRole('button', { name: 'moderation.submit' });

    expect(overlay).toHaveAttribute('data-reduced-motion', 'true');
    expect(close.className).toContain('motion-reduce:transition-none');
    expect(reason.className).toContain('motion-reduce:transition-none');
    expect(submit.className).toContain('motion-reduce:transition-none');
    expect(submit.className).toContain('motion-reduce:active:scale-100');
  });

  it('requires a reason, then queues the report and shows the case id', () => {
    render(
      <ReportSheet
        target={{ type: 'post', id: 'post-1', channelId: 'channel-1', title: 'Post title' }}
        onClose={() => {}}
      />,
    );

    const submit = screen.getByRole('button', { name: 'moderation.submit' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    fireEvent.click(screen.getByRole('radio', { name: 'moderation.reason.spam' }));
    fireEvent.change(screen.getByLabelText('moderation.detailsLabel'), {
      target: { value: 'Repeated unsolicited messages' },
    });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);

    expect(screen.getByText('moderation.receivedTitle')).toBeTruthy();
    const [report] = loadReports();
    expect(report.target.id).toBe('post-1');
    expect(report.reason).toBe('spam');
    expect(report.details).toBe('Repeated unsolicited messages');
  });

  it('offers blocking an advertiser only for ad reports', () => {
    render(
      <ReportSheet
        target={{
          type: 'ad',
          id: 'campaign-1',
          advertiserId: 'advertiser-1',
          title: 'Example campaign',
        }}
        onClose={() => {}}
      />,
    );

    const block = screen.getByRole('checkbox', {
      name: /moderation.blockAdvertiser/,
    });
    fireEvent.click(screen.getByRole('radio', { name: 'moderation.reason.scam' }));
    fireEvent.click(block);
    fireEvent.click(screen.getByRole('button', { name: 'moderation.submit' }));

    expect(loadReports()[0].blockAdvertiser).toBe(true);
    expect(screen.getByText('moderation.advertiserBlocked')).toBeTruthy();
  });
});
