/**
 * Bot session bridge — connects the ChatScreen UI to bot runtimes
 * (docs/bots-roadmap.md, Phases B1/B2).
 *
 * In this milestone the echo example bot is auto-installed (dev fixture) so
 * the inline-keyboard/callback flow is testable end-to-end. Phase B3
 * replaces this with the Settings → Bots management UI; Phase B4 routes
 * outgoing messages through the encrypted MessageSink instead of local echo.
 */
import {
  BotRuntime,
  InMemoryBotStorage,
  installBot,
  type BotRegistry,
  type InstalledBot,
  type MessageSink,
} from './runtime';
import type { BotOutgoingMessage } from './types';
import { echoBotManifest } from '../../../../examples/bots/echo/manifest';

/** Minimal delivery sink: bot output becomes a toast-level event for now. */
class LocalMessageSink implements MessageSink {
  public readonly delivered: BotOutgoingMessage[] = [];

  public async send(message: BotOutgoingMessage): Promise<void> {
    this.delivered.push(message);
  }

  public async edit(): Promise<boolean> {
    return false;
  }

  public async del(): Promise<boolean> {
    return false;
  }

  public async answerCallback(): Promise<void> {
    /* Toast presentation is handled by the ChatScreen callback hint. */
  }
}

export class BotSession {
  private readonly storage = new InMemoryBotStorage();
  private readonly sink = new LocalMessageSink();
  private registry: BotRegistry = { bots: [] };
  private runtimes = new Map<string, BotRuntime>();
  private ready: Promise<void> | null = null;

  /** Idempotent session init: installs the dev fixture bot once. */
  public async ensureReady(): Promise<void> {
    if (!this.ready) {
      this.ready = this.initialize();
    }
    return this.ready;
  }

  private async initialize(): Promise<void> {
    if (!this.registry.bots.some((b) => b.manifest.id === echoBotManifest.id)) {
      const installed: InstalledBot = {
        manifest: { ...echoBotManifest, commands: echoBotManifest.commands.map((c) => ({ ...c })) },
        grantedPermissions: [...echoBotManifest.requestedPermissions],
        installedAt: Date.now(),
        enabled: true,
      };
      this.registry = { bots: [installed, ...this.registry.bots] };
      await this.storage.save(this.registry);
    }
    this.runtimes = new Map(
      this.registry.bots.map((bot) => [bot.manifest.id, new BotRuntime(bot, this.sink, this.storage)]),
    );
  }

  public listBots(): readonly InstalledBot[] {
    return this.registry.bots;
  }

  public isBot(botId: string): boolean {
    return this.registry.bots.some((b) => b.manifest.id === botId);
  }

  /**
   * Dispatch a callback_query from ChatScreen. Returns true when a bot
   * runtime accepted the update.
   */
  public dispatchCallback(botId: string, chatId: string, messageId: string, callbackData: string): boolean {
    const runtime = this.runtimes.get(botId);
    if (!runtime) return false;
    void runtime.deliverUpdate({
      type: 'callback_query',
      payload: {
        id: `q_${Date.now()}_${Math.floor(Math.random() * 1e6)}`,
        chat: { id: chatId, kind: 'direct' },
        messageId,
        data: callbackData,
        from: 'me',
        timestamp: Date.now(),
      },
    });
    return true;
  }
}
