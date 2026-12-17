/// <reference types="vitest/globals" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BotsDirectoryScreen } from './BotsDirectoryScreen';
import { movieCatalogBotManifest } from '../../examples/bots/movie-catalog/manifest';
import type { InstalledBot } from '../lib/bots/runtime';
import type { BotPermission } from '../lib/bots/types';
import type { BotSession } from '../lib/bots/session';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

function setup() {
  const installed: InstalledBot[] = [];
  const session = {
    ensureReady: vi.fn(async () => undefined),
    listBots: () => installed,
    installBot: vi.fn(async (_manifest: unknown, granted: readonly BotPermission[]) => {
      const bot: InstalledBot = {
        manifest: movieCatalogBotManifest,
        grantedPermissions: [...granted],
        installedAt: 1,
        enabled: true,
      };
      installed.push(bot);
      return bot;
    }),
  };
  const getBotSession = () => session;
  const onOpenBotChat = vi.fn();
  render(
    <BotsDirectoryScreen
      onBack={vi.fn()}
      onOpenChats={vi.fn()}
      onOpenChannel={vi.fn()}
      onOpenFolders={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenBotChat={onOpenBotChat}
      getBotSession={getBotSession as unknown as () => BotSession}
    />,
  );
  return { session, onOpenBotChat };
}

describe('BotsDirectoryScreen', () => {
  it('shows Movie Catalog in the primary directory and requires explicit permission consent', async () => {
    const { session, onOpenBotChat } = setup();

    expect(await screen.findByTestId('movie-catalog-install')).toBeTruthy();
    expect(session.installBot).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('movie-catalog-install'));
    expect(screen.getByTestId('bot-install-consent')).toBeTruthy();

    const mediaSwitch = screen.getByRole('switch', { name: 'bot.media' });
    expect(mediaSwitch).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(mediaSwitch);
    expect(mediaSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(screen.getByTestId('bot-install-confirm'));

    const openButton = await screen.findByRole('button', { name: 'bot.openChat' });
    expect(session.installBot).toHaveBeenCalledWith(
      movieCatalogBotManifest,
      ['read_messages', 'send_messages', 'inline_keyboard', 'mention_only'],
    );

    fireEvent.click(openButton);
    expect(onOpenBotChat).toHaveBeenCalledWith('movie_catalog');
  });
});
