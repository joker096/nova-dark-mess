/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));
import { fireEvent, render, screen } from '@testing-library/react';
import { ReportSheet } from './ReportSheet';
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

  it('removes the report-sheet entrance, heavy blur and control transitions when reduced motion is preferred', () => {
    render(
      <ReportSheet
        target={{ type: 'post', id: 'post-1', channelId: 'channel-1', title: 'Post title' }}
        onClose={() => {}}
      />,
    );

    const overlay = screen.getByTestId('report-sheet');
    const close = screen.getByRole('button', { name: 'common.close' });
    const reason = screen.getByRole('radio', { name: 'moderation.reason.spam' });
    const submit = screen.getByRole('button', { name: 'moderation.submit' });

    expect(overlay.className).toContain('backdrop-blur-sm');
    expect(overlay.className).not.toContain('animate-in');
    expect(close.className).not.toContain('transition');
    expect(reason.className).not.toContain('transition');
    expect(submit.className).not.toContain('transition');
    expect(submit.className).not.toContain('active:scale');
  });

  it('keeps the standard report-sheet entrance and control feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ReportSheet
        target={{ type: 'post', id: 'post-1', channelId: 'channel-1', title: 'Post title' }}
        onClose={() => {}}
      />,
    );

    const overlay = screen.getByTestId('report-sheet');
    const close = screen.getByRole('button', { name: 'common.close' });
    const reason = screen.getByRole('radio', { name: 'moderation.reason.spam' });
    const submit = screen.getByRole('button', { name: 'moderation.submit' });

    expect(overlay.className).toContain('backdrop-blur-md');
    expect(overlay.className).toContain('animate-in fade-in');
    expect(close.className).toContain('transition');
    expect(reason.className).toContain('transition');
    expect(submit.className).toContain('transition');
    expect(submit.className).toContain('enabled:active:scale-[0.99]');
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
