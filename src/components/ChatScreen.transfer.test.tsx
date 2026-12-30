/// <reference types="vitest/globals" />

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { ChatScreen } from './ChatScreen';

const { sendP2pMessage } = vi.hoisted(() => ({
  sendP2pMessage: vi.fn(async (_peerFingerprint: string, _payload: string) => true),
}));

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

  it('sends the actual selected file through the encrypted P2P transport', async () => {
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
