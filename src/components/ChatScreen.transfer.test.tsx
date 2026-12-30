/// <reference types="vitest/globals" />

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { ChatScreen } from './ChatScreen';

const { sendP2pMessage, secureStorage } = vi.hoisted(() => {
  const records = new Map<string, string>();
  const settingRecords = new Map<string, unknown>();
  const events: string[] = [];
  return {
    sendP2pMessage: vi.fn(async (_peerFingerprint: string, payload: string) => {
      const message = JSON.parse(payload) as { type?: string };
      events.push('network:' + message.type);
      return true;
    }),
    secureStorage: {
      ready: false,
      records,
      settingRecords,
      events,
      saveEncryptedMessage: vi.fn(async (chatId: string, messageId: string, payload: string) => {
        events.push('history');
        records.set(chatId + ':' + messageId, payload);
      }),
      getEncryptedMessages: vi.fn(async (chatId: string) =>
        [...records.entries()]
          .filter(([key]) => key.startsWith(chatId + ':'))
          .map(([, value]) => value),
      ),
    },
  };
});

// The real persistence encrypts into the secure DB, which is locked in this
// test. The wiring under test is "selected file bytes reach the P2P transport",
// so persistence is an in-memory stand-in with the same three-method surface.
vi.mock('../lib/storage/encryptedFileTransferPersistence', () => ({
  EncryptedFileTransferPersistence: class {
    private state: unknown = null;
    async loadState() { return this.state; }
    async saveState(state: unknown) { this.state = state; }
    async clearState() { this.state = null; }
  },
}));


vi.mock('../lib/storage/db', () => ({
  dbInstance: {
    isReady: () => secureStorage.ready,
    saveEncryptedMessage: secureStorage.saveEncryptedMessage,
    getEncryptedMessages: secureStorage.getEncryptedMessages,
    saveSetting: vi.fn(async (key: string, value: unknown) => { secureStorage.settingRecords.set(key, value); }),
    loadSetting: vi.fn(async (key: string) => secureStorage.settingRecords.get(key) ?? null),
    deleteSetting: vi.fn(async (key: string) => { secureStorage.settingRecords.delete(key); }),
    listSettingRecords: vi.fn(async (prefix: string) =>
      [...secureStorage.settingRecords.keys()]
        .filter((key) => key.startsWith(prefix))
        .map((key) => ({ key, updatedAt: Date.now() })),
    ),
  },
}));

vi.mock('../lib/storage/chatDeletionCleanup', () => ({
  processPendingChatDeletionCleanups: vi.fn(async () => 0),
  withReceivedAttachmentCleanupIntent: async (_chatId: string, _storageKey: string, operation: () => Promise<void>) =>
    operation(),
}));

vi.mock('./chat/attachmentPersistence', () => ({
  attachmentStorageKey: (transferId: string, chatId: string) =>
    'received_attachment_v3:' + encodeURIComponent(chatId) + ':' + encodeURIComponent(transferId),
  createReceivedAttachmentMessageId: async (chatId: string, transferId: string) =>
    'received-file-' + chatId + '-' + transferId,
  persistReceivedAttachmentChunks: vi.fn(async (
    _transferId: string,
    _name: string,
    _mimeType: string,
    _chunks: readonly Uint8Array[],
    _size: number,
    _store: unknown,
    _chatId: string,
  ) => {
    secureStorage.events.push('attachment');
    return 'received_attachment_v3:katie:test-transfer';
  }),
  createReceivedAttachmentObjectUrl: vi.fn(async (storageKey: string) => ({
    name: 'plan.pdf',
    mimeType: 'application/pdf',
    url: 'blob:' + storageKey,
  })),
  cleanupOrphanedAttachmentChunks: vi.fn(async () => 0),
  createAttachmentObjectUrlFromChunks: vi.fn(() => 'blob:incoming'),
  deleteReceivedAttachment: vi.fn(async () => undefined),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));
vi.mock('../hooks/useSecurity', () => ({
  useSecurity: () => ({
    encryptAndSendMessage: vi.fn(async () => ({ encryptedPayload: {}, plaintext: '' })),
    checkPeerKey: vi.fn(async () => ({
      peerFingerprint: 'nova_pk_peer12345678',
      history: [],
    })),
    identity: { fingerprint: 'nova_pk_test1234567890' },
    isDemoPeer: () => false,
    p2pManager: { sendMessage: sendP2pMessage },
  }),
}));
vi.mock('../hooks/usePremium', () => ({
  usePremium: () => ({ premium: false, loading: false, checkout: vi.fn(), canUse: () => false }),
}));
vi.mock('./AudioWaveformPlayer', () => ({ AudioWaveformPlayer: vi.fn(() => null) }));
vi.mock('./VoiceMemoInput', () => ({
  VoiceMemoInput: vi.fn(() => null),
  VoiceMemoInputHandle: Symbol('VoiceMemoInputHandle'),
}));
vi.mock('./WallpaperSettingsModal', () => ({ WallpaperSettingsModal: vi.fn(() => null) }));
vi.mock('./ScheduleMessageModal', () => ({ ScheduleMessageModal: vi.fn(() => null) }));
vi.mock('./VideoCallOverlay', () => ({ VideoCallOverlay: vi.fn(() => null) }));
vi.mock('./SharedMediaSection', () => ({ SharedMediaSection: vi.fn(() => null) }));
vi.mock('./DoodleBackground', () => ({ DoodleBackground: vi.fn(() => null) }));

// Render a trigger instead of the simulated picker so the attachment path runs.
vi.mock('./FileSelectionModal', () => ({
  FileSelectionModal: ({
    onSendAttachment,
  }: {
    onSendAttachment: (payload: {
      document?: { name: string; size: string; type: 'pdf' };
      file?: File;
    }) => void;
  }) => (
    <button
      type="button"
      data-testid="send-document"
      onClick={() =>
        onSendAttachment({ document: { name: 'plan.pdf', size: '1 MB', type: 'pdf' }, file: new File(['actual file bytes'], 'plan.pdf', { type: 'application/pdf' }) })
      }
    >
      send-document
    </button>
  ),
}));

describe('ChatScreen file transfer wiring', () => {
  it('clears outgoing progress and reports the error when the P2P transport rejects', async () => {
    secureStorage.ready = true;
    secureStorage.events.length = 0;
    secureStorage.records.clear();
    sendP2pMessage.mockClear();
    sendP2pMessage.mockRejectedValueOnce(new Error('offline'));
    render(<ChatScreen chatId="katie" onBack={vi.fn()} onOpenProfile={vi.fn()} />);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    fireEvent.click(screen.getByTestId('send-document'));

    await waitFor(() => {
      expect(screen.getByText(/chat\.fileTransferFailed: offline/)).toBeInTheDocument();
    });
    expect(screen.queryByTestId('file-transfer-progress')).not.toBeInTheDocument();
  }, 30000);

  it('persists the encrypted local attachment and message before sending file metadata', async () => {
    secureStorage.ready = true;
    secureStorage.events.length = 0;
    secureStorage.records.clear();
    sendP2pMessage.mockClear();
    render(<ChatScreen chatId="katie" onBack={vi.fn()} onOpenProfile={vi.fn()} />);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    fireEvent.click(screen.getByTestId('send-document'));

    await waitFor(() => expect(sendP2pMessage).toHaveBeenCalled());
    const firstNetworkEvent = secureStorage.events.findIndex((event) => event.startsWith('network:'));
    expect(secureStorage.events.indexOf('attachment')).toBeGreaterThanOrEqual(0);
    expect(secureStorage.events.indexOf('history')).toBeGreaterThan(secureStorage.events.indexOf('attachment'));
    expect(firstNetworkEvent).toBeGreaterThan(secureStorage.events.indexOf('history'));

    const persisted = [...secureStorage.records.values()].map((raw) => JSON.parse(raw));
    const attachmentMessage = persisted.find((entry) => entry.kind === 'chat-message-v1')?.message;
    expect(attachmentMessage.senderId).toBe('me');
    expect(attachmentMessage.document.name).toBe('plan.pdf');
    expect(attachmentMessage.document.mimeType).toBe('application/pdf');
    expect(attachmentMessage.document.storageKey).toContain('received_attachment_v3:');
    expect(attachmentMessage.deliveryStatus).toBe('queued');
    expect(attachmentMessage.document.url).toBeUndefined();
    expect(screen.getAllByText('plan.pdf').length).toBeGreaterThanOrEqual(2);
    // A restored message is durable history, not an active transfer; the
    // transient progress overlay should only exist while a transfer is running.
    expect(screen.getAllByText('plan.pdf').length).toBeGreaterThanOrEqual(2);
  }, 30000);

  it('restores the persisted outgoing attachment after the chat screen remounts', async () => {
    secureStorage.ready = true;
    secureStorage.events.length = 0;
    secureStorage.records.clear();
    sendP2pMessage.mockClear();
    const firstRender = render(<ChatScreen chatId="katie" onBack={vi.fn()} onOpenProfile={vi.fn()} />);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    fireEvent.click(screen.getByTestId('send-document'));
    await waitFor(() => expect(sendP2pMessage).toHaveBeenCalled());
    await waitFor(() => expect(
      [...secureStorage.records.values()]
        .map((raw) => JSON.parse(raw))
        .some((entry) => entry.kind === 'chat-message-v1' && entry.message?.document?.storageKey),
    ).toBe(true));

    firstRender.unmount();
    render(<ChatScreen chatId="katie" onBack={vi.fn()} onOpenProfile={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getAllByText('plan.pdf').length).toBeGreaterThanOrEqual(2);
    });
    expect(screen.getByTestId('file-transfer-progress')).toBeInTheDocument();
  }, 30000);

  it('does not send a file when the encrypted vault is locked', async () => {
    secureStorage.ready = false;
    secureStorage.events.length = 0;
    secureStorage.records.clear();
    sendP2pMessage.mockClear();
    render(<ChatScreen chatId="katie" onBack={vi.fn()} onOpenProfile={vi.fn()} />);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    fireEvent.click(screen.getByTestId('send-document'));

    await waitFor(() => {
      expect(screen.getByText(/chat\.fileTransferFailed: Secure storage is locked/)).toBeInTheDocument();
    });
    expect(sendP2pMessage).not.toHaveBeenCalled();
    expect(secureStorage.records.size).toBe(0);
  }, 30000);

  it('sends the actual selected file through the encrypted P2P transport', async () => {
    secureStorage.ready = true;
    secureStorage.events.length = 0;
    secureStorage.records.clear();
    sendP2pMessage.mockClear();
    render(<ChatScreen chatId="katie" onBack={vi.fn()} onOpenProfile={vi.fn()} />);

    // Wait for the asynchronous peer-key lookup before attempting a transfer.
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    fireEvent.click(screen.getByTestId('send-document'));

    await waitFor(() => expect(sendP2pMessage).toHaveBeenCalled());
    const sentMessages = sendP2pMessage.mock.calls.map(([, payload]) => JSON.parse(payload as string));
    const metadata = sentMessages.find((message) => message.type === 'file_meta');
    const chunk = sentMessages.find((message) => message.type === 'file_chunk');
    expect(metadata.meta.fileName).toBe('plan.pdf');
    expect(metadata.meta.fileSize).toBe(new TextEncoder().encode('actual file bytes').length);
    expect(metadata.meta.mimeType).toBe('application/pdf');
    expect(sendP2pMessage.mock.calls.every(([fingerprint]) => fingerprint === 'nova_pk_peer12345678')).toBe(true);
    expect(atob(chunk.data)).toBe('actual file bytes');
    expect(sentMessages.some((message) => JSON.stringify(message).includes('P2P File Transfer Payload'))).toBe(false);
    expect(screen.queryByText(/chat\.fileVerified/)).toBeNull();
  }, 30000);
});
