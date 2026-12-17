/**
 * NovaFather Bot — System bot for creating and managing Nova bots.
 * L1 local bot module.
 * 
 * Commands:
 * /start - Main menu
 * /newbot - Create a new L1 local bot
 * /mybots - List your bots
 * /token - Manage L3 tokens
 * /revoke - Revoke a token
 * /setwebhook - Set webhook URL (L3)
 * /deletewebhook - Delete webhook
 * /setgateway - Attach L2/L3 gateway URL
 * /setcommands - Set bot commands
 * /setdescription - Set bot description
 * /help - Help
 */

import type { BotContext, BotModule, InstalledBot } from '../../../src/lib/bots/runtime';
import { novafatherManifest } from './manifest';
import { getNovaFatherOperationErrorText, getNovaFatherUiText } from './uiTranslations';


export const manifest = novafatherManifest;

function escapeHtmlText(value: string): string {
  const replacements: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return value.replace(/[&<>"']/g, character => replacements[character]);
}

function ui(
  key: Parameters<typeof getNovaFatherUiText>[0],
  language: string,
  values: Record<string, string> = {},
): string {
  const safeValues = Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, escapeHtmlText(String(value))]),
  );
  return getNovaFatherUiText(key, language, safeValues);
}

interface BotConfig {
  name: string;
  username: string;
  description?: string;
  permissions: BotPermissionName[];
  /** Bundled module the installed manifest runs (set on the last step). */
  entryPoint?: string;
  commands?: { command: string; description: string }[];
}

type BotPermissionName = 'send_messages' | 'read_messages' | 'inline_keyboard' | 'media' | 'mention_only';

interface UserState {
  pendingAction?: {
    type: 'newbot_name' | 'newbot_username' | 'newbot_desc' | 'newbot_perms' |
          'gateway_bot' | 'gateway_url' | 'peer_bot' | 'commands_bot' |
          'commands_list' | 'desc_bot' | 'desc_text';
    data: Partial<BotConfig> & {
      botId?: string;
    };
  };
  bots: InstalledBot[];
}

const ALL_PERMISSIONS: readonly BotPermissionName[] = ['send_messages', 'read_messages', 'inline_keyboard', 'media', 'mention_only'];

function getUserState(ctx: BotContext, userId: string): Promise<UserState> {
  return ctx.storage.get(`novafather_${userId}`).then(data => data ? JSON.parse(data) : { bots: [] });
}

function saveUserState(ctx: BotContext, userId: string, state: UserState): Promise<void> {
  return ctx.storage.set(`novafather_${userId}`, JSON.stringify(state));
}

function createMainKeyboard(lang: string = 'en'): any[][] {
  return [
    [{ text: `📋 ${ui('menuMyBots', lang)}`, callback_data: 'mybots' }],
    [{ text: `🔑 ${ui('menuTokens', lang)}`, callback_data: 'tokens' }],
    [{ text: `🔗 ${ui('menuWebhook', lang)}`, callback_data: 'webhook' }],
    [{ text: `🌐 ${ui('menuGateway', lang)}`, callback_data: 'gateway' }],
    [{ text: `📝 ${ui('menuCommands', lang)}`, callback_data: 'commands' }],
    [{ text: `📄 ${ui('menuDescription', lang)}`, callback_data: 'description' }],
    [{ text: `❓ ${ui('menuHelp', lang)}`, callback_data: 'help' }],
  ];
}

function getLocalizedBotName(bot: InstalledBot, lang: string): string {
  const { id, name } = bot.manifest;
  if (id === 'novafather' && name === 'NovaFather 🤖') return ui('botNovaFatherName', lang);
  if (id === 'echo' && name === 'Echo Bot') return ui('botEchoName', lang);
  if (id === 'movie_catalog' && name === 'Movie Catalog 🎬') return ui('botMovieCatalogName', lang);
  return name;
}

function getLocalizedBotDescription(bot: InstalledBot, lang: string): string {
  const { id, description } = bot.manifest;
  if (
    id === 'novafather' &&
    description === 'Official bot for creating and managing Nova bots. Use /newbot to create a bot, /token to manage API tokens, /setwebhook to configure webhooks, /setgateway to attach an L2/L3 gateway.'
  ) return ui('botNovaFatherDescription', lang);
  if (id === 'echo' && description === 'Echoes every message back. /start shows the keyboard.') {
    return ui('botEchoDescription', lang);
  }
  if (
    id === 'movie_catalog' &&
    description === 'Free movie catalog with streaming links. Search, browse genres, and watch movies online.'
  ) return ui('botMovieCatalogDescription', lang);
  return description || ui('noDescription', lang);
}

function createBotListKeyboard(bots: InstalledBot[], action: string, lang: string = 'en'): any[][] {
  const keyboard: any[][] = [];
  bots.forEach(bot => {
    keyboard.push([{ 
      text: `${bot.enabled ? '✅' : '❌'} ${getLocalizedBotName(bot, lang)} (@${bot.manifest.username})`, 
      callback_data: `${action}:${bot.manifest.id}` 
    }]);
  });
  keyboard.push([{ text: `⬅️ ${ui('back', lang)}`, callback_data: 'main_menu' }]);
  return keyboard;
}

function createPermissionsKeyboard(selected: BotPermissionName[] = [], lang: string = 'en'): any[][] {
  const keyboard: any[][] = [];
  ALL_PERMISSIONS.forEach(perm => {
    const isSelected = selected.includes(perm);
    keyboard.push([{ 
      text: `${isSelected ? '✅' : '☐'} ${getPermissionLabel(perm, lang)}`, 
      callback_data: `perm_toggle:${perm}` 
    }]);
  });
  keyboard.push([{ text: `✅ ${ui('done', lang)}`, callback_data: 'perm_done' }]);
  // `perm_done` confirms the selected permissions and advances to the bundled module path prompt.
  keyboard.push([{ text: `⬅️ ${ui('back', lang)}`, callback_data: 'newbot_cancel' }]);
  return keyboard;
}

function getPermissionLabel(permission: BotPermissionName, lang: string): string {
  const keys: Record<BotPermissionName, Parameters<typeof ui>[0]> = { send_messages: 'permSendMessages', read_messages: 'permReadMessages', inline_keyboard: 'permInlineKeyboard', media: 'permMedia', mention_only: 'permMentionOnly' };
  return ui(keys[permission], lang);
}

export function formatBotInfo(bot: InstalledBot, lang: string = 'en'): string {
  const perms = bot.grantedPermissions.map(permission => getPermissionLabel(permission, lang)).join(', ') || '—';
  const name = escapeHtmlText(getLocalizedBotName(bot, lang));
  const username = escapeHtmlText(bot.manifest.username);
  const id = escapeHtmlText(bot.manifest.id);
  const description = escapeHtmlText(getLocalizedBotDescription(bot, lang));
  const created = escapeHtmlText(new Date(bot.installedAt).toLocaleString(lang));
  return `🤖 <b>${name}</b> (@${username})
<b>${ui('infoId', lang)}:</b> ${id}
<b>${ui('infoStatus', lang)}:</b> ${bot.enabled ? `✅ ${ui('enabled', lang)}` : `❌ ${ui('disabled', lang)}`}
<b>${ui('infoPermissions', lang)}:</b> ${perms}
<b>${ui('infoDescription', lang)}:</b> ${description}
<b>${ui('infoCreated', lang)}:</b> ${created}`;
}

function formatHelp(lang: string = 'en'): string { return ui('helpText', lang); }

function getLocalizedOperationError(error: unknown, lang: string): string {
  const rawMessage = error instanceof Error ? error.message : '';
  return getNovaFatherOperationErrorText(rawMessage, lang);
}

const novafatherBot: BotModule = {
  init(ctx: BotContext): void {
    ctx.onUpdate(async (update) => {
      // Membership events carry no message/command payload to answer.
      if (update.type === 'my_chat_member') return;
      const lang = ctx.language || 'en';
      const chatId = update.payload.chat.id;
      const userId = update.payload.from;
      const state = await getUserState(ctx, userId);
      // The registry is the source of truth; state.bots is only a local cache.
      if (ctx.grantedPermissions.includes('manage_bots')) {
        state.bots = await ctx.listBots();
      }

      if (update.type === 'message' && update.payload.isCommand) {
        const cmd = update.payload.command;

        if (cmd === 'start') {
          await ctx.sendMessage(chatId,
            ui('welcome', lang),
            { keyboard: createMainKeyboard(lang) }
          );
          return;
        }

        if (cmd === 'help') {
          await ctx.sendMessage(chatId, formatHelp(lang), { keyboard: createMainKeyboard(lang) });
          return;
        }

        if (cmd === 'mybots') {
          if (state.bots.length === 0) {
            await ctx.sendMessage(chatId,
              `📋 <b>${ui('myBotsTitle', lang)}</b>\n\n${ui('noBotsInstalled', lang)} ${ui('addFromSettings', lang)}`,
              { keyboard: [[{ text: `🏠 ${ui('mainMenu', lang)}`, callback_data: 'main_menu' }]] }
            );
            return;
          }
          await ctx.sendMessage(chatId,
            `📋 <b>${ui('myBotsTitle', lang)}</b> (${state.bots.length}):\n\n${ui('tapToManageBot', lang)}`,
            { keyboard: createBotListKeyboard(state.bots, 'manage', lang) }
          );
          return;
        }

        if (cmd === 'newbot') {
          await startNewBot(ctx, chatId, userId, state, lang);
          return;
        }

        if (cmd === 'token' || cmd === 'revoke') {
          await ctx.sendMessage(chatId, ui('tokenInfo', lang));
          return;
        }

        if (cmd === 'setwebhook') {
          if (state.bots.length === 0) {
            await ctx.sendMessage(chatId, ui('noBotsAvailable', lang));
            return;
          }
          await ctx.sendMessage(chatId,
            ui('selectBotToUpdate', lang, { action: ui('menuWebhook', lang) }),
            { keyboard: createBotListKeyboard(state.bots, 'webhook', lang) }
          );
          return;
        }

        if (cmd === 'deletewebhook') {
          if (state.bots.length === 0) {
            await ctx.sendMessage(chatId, ui('noBotsAvailable', lang));
            return;
          }
          await ctx.sendMessage(chatId,
            ui('selectBotToUpdate', lang, { action: ui('delete', lang) }),
            { keyboard: createBotListKeyboard(state.bots, 'deletewebhook', lang) }
          );
          return;
        }

        if (cmd === 'setgateway') {
          if (state.bots.length === 0) {
            await ctx.sendMessage(chatId, ui('noBotsAvailable', lang));
            return;
          }
          await ctx.sendMessage(chatId,
            ui('selectBotToUpdate', lang, { action: ui('menuGateway', lang) }),
            { keyboard: createBotListKeyboard(state.bots, 'gateway', lang) }
          );
          return;
        }

        if (cmd === 'setpeer') {
          if (state.bots.length === 0) {
            await ctx.sendMessage(chatId, ui('noBotsAvailable', lang));
            return;
          }
          await ctx.sendMessage(chatId,
            ui('selectBotToUpdate', lang, { action: ui('peerId', lang) }),
            { keyboard: createBotListKeyboard(state.bots, 'peer', lang) }
          );
          return;
        }

        if (cmd === 'setcommands') {
          if (state.bots.length === 0) {
            await ctx.sendMessage(chatId, ui('noBotsAvailable', lang));
            return;
          }
          await ctx.sendMessage(chatId,
            ui('selectBotToUpdate', lang, { action: ui('menuCommands', lang) }),
            { keyboard: createBotListKeyboard(state.bots, 'commands', lang) }
          );
          return;
        }

        if (cmd === 'setdescription') {
          if (state.bots.length === 0) {
            await ctx.sendMessage(chatId, ui('noBotsAvailable', lang));
            return;
          }
          await ctx.sendMessage(chatId,
            ui('selectBotToUpdate', lang, { action: ui('menuDescription', lang) }),
            { keyboard: createBotListKeyboard(state.bots, 'description', lang) }
          );
          return;
        }

        // Handle text input for pending actions
        if (state.pendingAction) {
          await handlePendingAction(ctx, chatId, userId, state, update.payload.text.trim(), lang);
          return;
        }

        await ctx.sendMessage(chatId, ui('unknownCommand', lang));
        return;
      }

      if (update.type === 'message' && state.pendingAction) {
        await handlePendingAction(ctx, chatId, userId, state, update.payload.text.trim(), lang);
        return;
      }

      if (update.type === 'callback_query') {
        const data = update.payload.data;
        const { id: queryId, chat, messageId } = update.payload;

        if (data === 'main_menu') {
          state.pendingAction = undefined;
          await saveUserState(ctx, userId, state);
          await ctx.editMessage(chat.id, messageId,
            `🤖 <b>${ui('botNovaFatherName', lang)}</b>\n\n${ui('chooseAction', lang)}`,
            { keyboard: createMainKeyboard(lang) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'newbot') {
          await ctx.answerCallbackQuery(queryId);
          await startNewBot(ctx, chat.id, userId, state, lang);
          return;
        }

        if (data === 'newbot_cancel') {
          state.pendingAction = undefined;
          await saveUserState(ctx, userId, state);
          await ctx.editMessage(chat.id, messageId,
            `❌ <b>${ui('cancel', lang)}</b>\n\n${ui('cancel', lang)}`,
            { keyboard: createMainKeyboard(lang) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'newbot_skip_desc') {
          if (state.pendingAction?.type !== 'newbot_desc') {
            await ctx.answerCallbackQuery(queryId);
            return;
          }
          state.pendingAction.type = 'newbot_perms';
          await saveUserState(ctx, userId, state);
          await ctx.editMessage(chat.id, messageId,
            ui('permissionsPrompt', lang),
            { keyboard: createPermissionsKeyboard(state.pendingAction.data.permissions, lang) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'mybots') {
          await ctx.editMessage(chat.id, messageId,
            state.bots.length > 0
              ? `📋 <b>${ui('myBotsTitle', lang)}</b> (${state.bots.length}):\n\n${ui('tapToManageBot', lang)}`
              : `📋 <b>${ui('myBotsTitle', lang)}</b>\n\n${ui('noBotsInstalled', lang)} ${ui('addFromSettings', lang)}`,
            { keyboard: state.bots.length > 0 ? createBotListKeyboard(state.bots, 'manage', lang) : createMainKeyboard(lang) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'tokens') {
          await ctx.editMessage(chat.id, messageId,
            ui('tokenInfo', lang),
            { keyboard: createMainKeyboard(lang) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'webhook') {
          await ctx.editMessage(chat.id, messageId,
            ui('webhookInfo', lang),
            { keyboard: createMainKeyboard(lang) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'gateway' || data === 'commands' || data === 'description') {
          await ctx.editMessage(chat.id, messageId,
            state.bots.length > 0
              ? ui('selectBotToUpdate', lang, { action: data })
              : ui('noBotsInstalled', lang),
            { keyboard: state.bots.length > 0 ? createBotListKeyboard(state.bots, data, lang) : createMainKeyboard(lang) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'help') {
          await ctx.editMessage(chat.id, messageId, formatHelp(lang), { keyboard: createMainKeyboard(lang) });
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data.startsWith('perm_toggle:') && state.pendingAction?.type === 'newbot_perms') {
          const perm = data.split(':')[1] as BotPermissionName;
          if (ALL_PERMISSIONS.includes(perm)) {
            const perms = state.pendingAction.data.permissions || [];
            const idx = perms.indexOf(perm);
            if (idx >= 0) perms.splice(idx, 1);
            else perms.push(perm);
            state.pendingAction.data.permissions = perms;
            await saveUserState(ctx, userId, state);
            await ctx.editMessage(chat.id, messageId,
              ui('permissionsPrompt', lang),
              { keyboard: createPermissionsKeyboard(perms, lang) }
            );
          }
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'perm_done') {
          if (state.pendingAction?.type !== 'newbot_perms') {
            await ctx.answerCallbackQuery(queryId);
            return;
          }
          // Confirm permissions first; the next text update supplies the bundled module path.
          await saveUserState(ctx, userId, state);
          await ctx.editMessage(chat.id, messageId, ui('entryPointPrompt', lang), {
            keyboard: [[{ text: `❌ ${ui('cancel', lang)}`, callback_data: 'newbot_cancel' }]],
          });
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        // Bot management actions
        const [action, botId] = data.split(':');
        const bot = state.bots.find(b => b.manifest.id === botId);

        if (!bot) {
          await ctx.answerCallbackQuery(queryId, { text: ui('notFound', lang), showAlert: true });
          return;
        }

        if (action === 'manage') {
          await ctx.editMessage(chat.id, messageId,
            `${formatBotInfo(bot, lang)}\n\n<b>${ui('actions', lang)}:</b>`,
            { keyboard: [
              [{ text: bot.enabled ? `❌ ${ui('disable', lang)}` : `✅ ${ui('enable', lang)}`, callback_data: `toggle:${botId}` }],
              [{ text: `🔑 ${ui('token', lang)}`, callback_data: `token:${botId}` }],
              [{ text: `🔗 ${ui('menuWebhook', lang)}`, callback_data: `webhook:${botId}` }],
              [{ text: `🌐 ${ui('menuGateway', lang)}`, callback_data: `gateway:${botId}` }],
              [{ text: `🆔 ${ui('peerId', lang)}`, callback_data: `peer:${botId}` }],
              [{ text: `📝 ${ui('menuCommands', lang)}`, callback_data: `commands:${botId}` }],
              [{ text: `📄 ${ui('menuDescription', lang)}`, callback_data: `description:${botId}` }],
              [{ text: `🗑 ${ui('delete', lang)}`, callback_data: `delete:${botId}` }],
              [{ text: `⬅️ ${ui('back', lang)}`, callback_data: 'mybots' }],
            ]}
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (action === 'toggle') {
          if (botId === ctx.manifest.id) {
            await ctx.answerCallbackQuery(queryId, { text: ui('cannotDisableSelf', lang), showAlert: true });
            return;
          }
          await ctx.setBotEnabled(botId, !bot.enabled);
          const newEnabled = !bot.enabled;
          state.bots = await ctx.listBots();
          await ctx.editMessage(chat.id, messageId,
            `${formatBotInfo(bot, lang)}\n\n<b>${ui('actions', lang)}:</b>`,
            { keyboard: [
              [{ text: newEnabled ? `❌ ${ui('disable', lang)}` : `✅ ${ui('enable', lang)}`, callback_data: `toggle:${botId}` }],
              [{ text: `🔑 ${ui('token', lang)}`, callback_data: `token:${botId}` }],
              [{ text: `🔗 ${ui('menuWebhook', lang)}`, callback_data: `webhook:${botId}` }],
              [{ text: `🌐 ${ui('menuGateway', lang)}`, callback_data: `gateway:${botId}` }],
              [{ text: `🆔 ${ui('peerId', lang)}`, callback_data: `peer:${botId}` }],
              [{ text: `📝 ${ui('menuCommands', lang)}`, callback_data: `commands:${botId}` }],
              [{ text: `📄 ${ui('menuDescription', lang)}`, callback_data: `description:${botId}` }],
              [{ text: `🗑 ${ui('delete', lang)}`, callback_data: `delete:${botId}` }],
              [{ text: `⬅️ ${ui('back', lang)}`, callback_data: 'mybots' }],
            ]}
          );
          await ctx.answerCallbackQuery(queryId, { text: newEnabled ? ui('enabled', lang) : ui('disabled', lang) });
          return;
        }

        if (action === 'token') {
          await ctx.answerCallbackQuery(queryId, {
            text: ui('tokenInfo', lang),
            showAlert: true,
          });
          return;
        }

        if (action === 'webhook' || action === 'deletewebhook') {
          await ctx.answerCallbackQuery(queryId, {
            text: ui('webhookInfo', lang),
            showAlert: true,
          });
          return;
        }

        if (action === 'gateway') {
          state.pendingAction = { type: 'gateway_bot', data: { botId } };
          await saveUserState(ctx, userId, state);
          await ctx.editMessage(chat.id, messageId,
            ui('gatewayPrompt', lang, { botName: getLocalizedBotName(bot, lang) }),
            { keyboard: [[{ text: `❌ ${ui('cancel', lang)}`, callback_data: `manage:${botId}` }]] }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (action === 'peer') {
          state.pendingAction = { type: 'peer_bot', data: { botId } };
          await saveUserState(ctx, userId, state);
          await ctx.editMessage(chat.id, messageId,
            ui('peerPrompt', lang, { botName: getLocalizedBotName(bot, lang) }),
            { keyboard: [[{ text: `❌ ${ui('cancel', lang)}`, callback_data: `manage:${botId}` }]] }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (action === 'commands') {
          state.pendingAction = { type: 'commands_bot', data: { botId } };
          await saveUserState(ctx, userId, state);
          await ctx.editMessage(chat.id, messageId,
            ui('commandsPrompt', lang, { botName: getLocalizedBotName(bot, lang) }),
            { keyboard: [[{ text: `❌ ${ui('cancel', lang)}`, callback_data: `manage:${botId}` }]] }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (action === 'description') {
          state.pendingAction = { type: 'desc_bot', data: { botId } };
          await saveUserState(ctx, userId, state);
          await ctx.editMessage(chat.id, messageId,
            ui('descriptionEditPrompt', lang, { botName: getLocalizedBotName(bot, lang) }),
            { keyboard: [[{ text: `❌ ${ui('cancel', lang)}`, callback_data: `manage:${botId}` }]] }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (action === 'delete') {
          await ctx.editMessage(chat.id, messageId,
            ui('deleteConfirm', lang, { botName: getLocalizedBotName(bot, lang) }),
            { keyboard: [
              [{ text: `🗑 ${ui('delete', lang)}`, callback_data: `delete_confirm:${botId}` }],
              [{ text: `❌ ${ui('cancel', lang)}`, callback_data: `manage:${botId}` }],
            ]}
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (action === 'delete_confirm') {
          if (botId === ctx.manifest.id) {
            await ctx.answerCallbackQuery(queryId, { text: ui('cannotDeleteSelf', lang), showAlert: true });
            return;
          }
          await ctx.uninstallBot(botId);
          state.bots = await ctx.listBots();
          await ctx.editMessage(chat.id, messageId,
            ui('botDeleted', lang),
            { keyboard: createMainKeyboard(lang) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        await ctx.answerCallbackQuery(queryId);
        return;
      }
    });
  },
};

async function startNewBot(
  ctx: BotContext,
  chatId: string,
  userId: string,
  state: UserState,
  lang: string,
): Promise<void> {
  state.pendingAction = { type: 'newbot_name', data: { permissions: [] } };
  await saveUserState(ctx, userId, state);
  await ctx.sendMessage(chatId,
    ui('newBotNamePrompt', lang),
    { keyboard: [[{ text: `❌ ${ui('cancel', lang)}`, callback_data: 'newbot_cancel' }]] }
  );
}

async function handlePendingAction(
  ctx: BotContext,
  chatId: string,
  userId: string,
  state: UserState,
  text: string,
  lang: string,
): Promise<void> {
  if (!state.pendingAction) return;

  const action = state.pendingAction;

  if (action.type === 'newbot_name') {
    if (!text.trim()) {
      await ctx.sendMessage(chatId, ui('nameRequired', lang));
      return;
    }
    action.data.name = text.slice(0, 64);
    action.type = 'newbot_username';
    await saveUserState(ctx, userId, state);
    await ctx.sendMessage(chatId,
      ui('usernamePrompt', lang),
      { keyboard: [[{ text: `❌ ${ui('cancel', lang)}`, callback_data: 'newbot_cancel' }]] }
    );
    return;
  }

  if (action.type === 'newbot_username') {
    // Same rule the manifest validator applies (isValidBotUsername).
    if (!/^[a-z][a-z0-9_]{2,31}bot$/.test(text.toLowerCase())) {
      await ctx.sendMessage(chatId,
        ui('usernameInvalid', lang),
        { keyboard: [[{ text: `❌ ${ui('cancel', lang)}`, callback_data: 'newbot_cancel' }]] }
      );
      return;
    }
    action.data.username = text.toLowerCase();
    action.type = 'newbot_desc';
    await saveUserState(ctx, userId, state);
    await ctx.sendMessage(chatId,
      ui('descriptionPrompt', lang),
      { keyboard: [
        [{ text: ui('skip', lang), callback_data: 'newbot_skip_desc' }],
        [{ text: `❌ ${ui('cancel', lang)}`, callback_data: 'newbot_cancel' }],
      ]}
    );
    return;
  }

  if (action.type === 'newbot_desc') {
    action.data.description = text.slice(0, 256);
    action.type = 'newbot_perms';
    await saveUserState(ctx, userId, state);
    await ctx.sendMessage(chatId,
      ui('permissionsPrompt', lang),
      { keyboard: createPermissionsKeyboard(action.data.permissions, lang) }
    );
    return;
  }

  if (action.type === 'newbot_perms') {
    // Last step: the entry module the manifest will run. Sending it finishes
    // the install, so the same install is reachable from /newbot and from the
    // main-menu callback.
    const entryPoint = text.trim().slice(0, 256);
    if (!entryPoint) {
      await ctx.sendMessage(chatId, ui('entryPointRequired', lang));
      return;
    }
    const draft = { ...action.data, entryPoint };
    state.pendingAction = undefined;
    try {
      const installed = await ctx.installBotFromDraft({
        entryPoint,
        name: draft.name ?? '',
        username: draft.username ?? '',
        description: draft.description,
        commands: draft.commands,
        permissions: draft.permissions ?? [],
      });
      state.bots = await ctx.listBots();
      await saveUserState(ctx, userId, state);
      await ctx.sendMessage(chatId,
        ui('installSuccess', lang, { name: installed.manifest.name, username: installed.manifest.username, module: installed.manifest.entryPoint }),
        { keyboard: createMainKeyboard(lang) }
      );
    } catch (error) {
      const message = getLocalizedOperationError(error, lang);
      await saveUserState(ctx, userId, state);
      await ctx.sendMessage(chatId, ui('installError', lang, { message }), {
        keyboard: createMainKeyboard(lang),
      });
    }
    return;
  }

  if (action.type === 'gateway_bot' || action.type === 'peer_bot' ||
      action.type === 'commands_bot' || action.type === 'desc_bot') {
    if (action.type === 'peer_bot') {
      const value = text.trim();
      const peerFingerprint = value.toLowerCase() === 'none' ? undefined : value;
      try {
        await ctx.setPeerFingerprint(action.data.botId, peerFingerprint);
      } catch (error) {
        const message = getLocalizedOperationError(error, lang);
        await ctx.sendMessage(chatId, ui('fingerprintError', lang, { message }));
        return;
      }
      state.bots = await ctx.listBots();
      await ctx.sendMessage(chatId,
        peerFingerprint ? ui('peerSet', lang, { fingerprint: peerFingerprint }) : ui('peerCleared', lang));
    } else if (action.type === 'gateway_bot') {
      const value = text.trim();
      const gatewayUrl = value.toLowerCase() === 'none' ? undefined : value;
      try {
        await ctx.setGatewayUrl(action.data.botId, gatewayUrl);
      } catch (error) {
        const message = getLocalizedOperationError(error, lang);
        await ctx.sendMessage(chatId, ui('gatewayError', lang, { message }));
        return;
      }
      state.bots = await ctx.listBots();
      await ctx.sendMessage(chatId,
        gatewayUrl ? ui('gatewaySet', lang, { gatewayUrl }) : ui('gatewayCleared', lang));
    } else if (action.type === 'commands_bot') {
      let commands: unknown;
      try {
        commands = JSON.parse(text);
      } catch {
        await ctx.sendMessage(chatId, ui('commandsJsonInvalid', lang));
        return;
      }
      if (!Array.isArray(commands)) {
        await ctx.sendMessage(chatId, ui('commandsJsonInvalid', lang));
        return;
      }
      try {
        await ctx.setBotCommands(action.data.botId, commands);
        state.bots = await ctx.listBots();
        await ctx.sendMessage(chatId, ui('commandsUpdated', lang, { count: String(commands.length) }));
      } catch (error) {
        const message = getLocalizedOperationError(error, lang);
        await ctx.sendMessage(chatId, ui('commandsError', lang, { message }));
        return;
      }
    } else if (action.type === 'desc_bot') {
      try {
        await ctx.setBotDescription(action.data.botId, text);
        state.bots = await ctx.listBots();
        await ctx.sendMessage(chatId, ui('descriptionUpdated', lang, { description: text }));
      } catch (error) {
        const message = getLocalizedOperationError(error, lang);
        await ctx.sendMessage(chatId, ui('descriptionError', lang, { message }));
        return;
      }
    }
    state.pendingAction = undefined;
    await saveUserState(ctx, userId, state);
    await ctx.sendMessage(chatId, ui('doneText', lang), { keyboard: createMainKeyboard(lang) });
    return;
  }

  await ctx.sendMessage(chatId, ui('unknownState', lang), { keyboard: createMainKeyboard(lang) });
  state.pendingAction = undefined;
  await saveUserState(ctx, userId, state);
}

export default novafatherBot;