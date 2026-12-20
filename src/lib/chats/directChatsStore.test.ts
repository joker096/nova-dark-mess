import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dbInstance } from '../storage/db';
import {
  createOrGetDirectChat,
  deleteDirectChat,
  hydrateDirectChats,
  listDirectChats,
  normalizeDirectFingerprint,
  parseDirectChatInput,
  resetDirectChatsStore,
} from './directChatsStore';

const fingerprint = 'nova_pk_0123456789abcdef';
const localFingerprint = 'nova_pk_aaaaaaaaaaaaaaaa';

describe('directChatsStore input parsing', () => {
  it('accepts a canonical fingerprint and normalizes its case', () => {
    expect(normalizeDirectFingerprint(fingerprint)).toBe(fingerprint);
    expect(normalizeDirectFingerprint('NOVA_PK_0123456789ABCDEF')).toBe(fingerprint);
    expect(parseDirectChatInput(`  ${fingerprint}  `)).toEqual({ fingerprint });
  });

  it('accepts the existing nova invite URL parser and retains a safe handle', () => {
    expect(parseDirectChatInput(`nova://invite?fp=${fingerprint}&handle=alice`)).toEqual({
      fingerprint,
      handle: 'alice',
    });
  });

  it('accepts the HTTPS invite fallback', () => {
    expect(parseDirectChatInput(`https://nova.app/invite?fp=${fingerprint}`)).toEqual({
      fingerprint,
    });
  });

  it.each([
    '',
    'not-a-fingerprint',
    'nova_pk_short',
    'nova_pk_0123456789abcdeg',
    'https://example.com/invite?fp=' + fingerprint,
    'nova://other?fp=' + fingerprint,
  ])('rejects malformed or untrusted input: %s', (input) => {
    expect(parseDirectChatInput(input)).toBeNull();
  });

  it('strips control characters and limits the optional display handle', () => {
    const handle = 'a'.repeat(100);
    const parsed = parseDirectChatInput(
      `nova://invite?fp=${fingerprint}&handle=${encodeURIComponent(handle)}`,
    );
    expect(parsed?.handle).toHaveLength(80);
    expect(parseDirectChatInput(
      `nova://invite?fp=${fingerprint}&handle=%00alice`,
    )?.handle).toBe('alice');
  });
});

describe('directChatsStore encrypted persistence', () => {
  beforeEach(() => {
    vi.spyOn(dbInstance, 'loadChat').mockResolvedValue(null);
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T> | T): Promise<T> => callback(),
      },
    });
  });

  afterEach(() => {
    resetDirectChatsStore();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('stores a new direct chat under the direct:<fingerprint> key', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);

    const chat = await createOrGetDirectChat(fingerprint, localFingerprint);

    expect(chat.id).toBe(fingerprint);
    expect(chat.type).toBe('direct');
    expect(saveChat).toHaveBeenCalledWith(`direct:${fingerprint}`, chat);
    expect(listDirectChats()).toEqual([chat]);
  });

  it('rejects creating a direct chat with the local identity before writing anything', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);
    await expect(createOrGetDirectChat(fingerprint, fingerprint)).rejects.toThrow('SELF_CHAT_NOT_ALLOWED');
    expect(saveChat).not.toHaveBeenCalled();
    expect(listDirectChats()).toEqual([]);
  });

  it('reuses a durable contact created in another tab before local hydration', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    const persisted: import('../../types/messenger').ChatItem = {
      id: fingerprint,
      name: 'Alice from another tab',
      avatar: '',
      snippet: 'Existing encrypted contact',
      time: '',
      unreadCount: 2,
      type: 'direct',
      category: 'Personal',
    };
    vi.spyOn(dbInstance, 'loadChat').mockResolvedValue(persisted);
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);

    const chat = await createOrGetDirectChat(fingerprint, localFingerprint);

    expect(chat).toEqual(persisted);
    expect(saveChat).not.toHaveBeenCalled();
    expect(listDirectChats()).toEqual([persisted]);
  });

  it('coalesces concurrent submissions for the same fingerprint', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    let finishSave!: () => void;
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockImplementation(
      () => new Promise<void>((resolve) => { finishSave = resolve; }),
    );

    const first = createOrGetDirectChat(fingerprint, localFingerprint);
    const second = createOrGetDirectChat(`nova://invite?fp=${fingerprint}`, localFingerprint);
    await vi.waitFor(() => expect(saveChat).toHaveBeenCalledTimes(1));

    finishSave();
    const [firstChat, secondChat] = await Promise.all([first, second]);

    expect(secondChat).toBe(firstChat);
    expect(listDirectChats()).toEqual([firstChat]);
  });

  it('does not restore decrypted state when the vault is reset during a save', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    let finishSave!: () => void;
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockImplementation(
      () => new Promise<void>((resolve) => { finishSave = resolve; }),
    );

    const creation = createOrGetDirectChat(fingerprint, localFingerprint);
    await vi.waitFor(() => expect(saveChat).toHaveBeenCalledTimes(1));
    resetDirectChatsStore();
    finishSave();

    await expect(creation).rejects.toThrow(/locked or reset/i);
    expect(listDirectChats()).toEqual([]);
  });

  it('does not cancel a pending save merely because hydration starts', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    let finishLoad!: (records: Array<{ id: string; value: unknown }>) => void;
    let finishSave!: () => void;
    vi.spyOn(dbInstance, 'loadChats').mockImplementation(
      () => new Promise((resolve) => { finishLoad = resolve; }),
    );
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockImplementation(
      () => new Promise<void>((resolve) => { finishSave = resolve; }),
    );

    const hydration = hydrateDirectChats();
    const creation = createOrGetDirectChat(fingerprint, localFingerprint);
    finishLoad([]);
    await hydration;
    await vi.waitFor(() => expect(saveChat).toHaveBeenCalledTimes(1));
    finishSave();

    await expect(creation).resolves.toMatchObject({ id: fingerprint, type: 'direct' });
    expect(listDirectChats().map((chat) => chat.id)).toEqual([fingerprint]);
  });

  it('does not hydrate the local identity as a direct contact', async () => {
    const remoteFingerprint = 'nova_pk_fedcba9876543210';
    const record = (id: string, name: string) => ({
      id: `direct:${id}`,
      value: { id, name, avatar: '', snippet: '', time: '', unreadCount: 0, type: 'direct', category: 'Personal' },
    });
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    vi.spyOn(dbInstance, 'loadChats').mockResolvedValue([
      record(localFingerprint, 'Self'), record(remoteFingerprint, 'Remote peer'),
    ] as never);
    await hydrateDirectChats(localFingerprint);
    expect(listDirectChats().map((chat) => chat.id)).toEqual([remoteFingerprint]);
  });

  it('does not let a stale hydration snapshot erase a chat created while it was loading', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    let finishLoad!: (records: Array<{ id: string; value: unknown }>) => void;
    vi.spyOn(dbInstance, 'loadChats').mockImplementation(
      () => new Promise((resolve) => { finishLoad = resolve; }),
    );
    vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);

    const hydration = hydrateDirectChats();
    const created = await createOrGetDirectChat(fingerprint, localFingerprint);
    finishLoad([]);
    await hydration;

    expect(listDirectChats()).toEqual([created]);
  });

  it('does not create duplicate records for an existing fingerprint', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);

    const first = await createOrGetDirectChat(fingerprint, localFingerprint);
    vi.spyOn(dbInstance, 'loadChat').mockResolvedValue(first);
    const second = await createOrGetDirectChat(`nova://invite?fp=${fingerprint}`, localFingerprint);

    expect(second).toBe(first);
    expect(saveChat).toHaveBeenCalledTimes(1);
  });

  it('does not return a stale cached contact after another tab deleted its record', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);

    const first = await createOrGetDirectChat(fingerprint, localFingerprint);
    // Simulate another tab deleting the encrypted index entry while this tab's
    // in-memory map still contains the old decrypted contact.
    vi.spyOn(dbInstance, 'loadChat').mockResolvedValue(null);

    const recreated = await createOrGetDirectChat(fingerprint, localFingerprint);

    expect(recreated).not.toBe(first);
    expect(saveChat).toHaveBeenCalledTimes(2);
    expect(listDirectChats()).toEqual([recreated]);
  });

  it('hydrates only valid direct-prefixed chat records', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    vi.spyOn(dbInstance, 'loadChats').mockResolvedValue([
      {
        id: `direct:${fingerprint}`,
        value: {
          id: fingerprint,
          name: 'Alice',
          avatar: '',
          snippet: '',
          time: '',
          type: 'direct',
        },
      },
      {
        id: 'group:room',
        value: { id: 'room', name: 'Room', type: 'group' },
      },
      {
        id: `direct:nova_pk_invalid`,
        value: { id: 'nova_pk_invalid', name: 'Invalid', type: 'direct' },
      },
    ] as never);

    await hydrateDirectChats();

    expect(listDirectChats().map((chat) => chat.id)).toEqual([fingerprint]);
  });


  it('deletes the encrypted direct record under the shared lifecycle lock', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);
    const deleteChat = vi.spyOn(dbInstance, 'deleteChatData').mockResolvedValue(undefined);
    const lockRequest = vi.fn(async (_name: string, callback: () => Promise<unknown>) => callback());
    vi.stubGlobal('navigator', { locks: { request: lockRequest } });
    await createOrGetDirectChat(fingerprint, localFingerprint);
    lockRequest.mockClear();

    await expect(deleteDirectChat(fingerprint, localFingerprint)).resolves.toBe(true);

    expect(lockRequest).toHaveBeenCalledWith(`nova-chat-lifecycle:${fingerprint}`, expect.any(Function));
    expect(deleteChat).toHaveBeenCalledWith(fingerprint, `p2p:${fingerprint}`, `p2p_pending:${localFingerprint}:${fingerprint}`, `direct:${fingerprint}`);
    expect(listDirectChats()).toEqual([]);
  });


  it('deletes only the selected fingerprint and leaves other P2P contacts intact', async () => {
    const otherFingerprint = 'nova_pk_fedcba9876543210';
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);
    const deleteChat = vi.spyOn(dbInstance, 'deleteChatData').mockResolvedValue(undefined);
    await createOrGetDirectChat(fingerprint, localFingerprint);
    const other = await createOrGetDirectChat(otherFingerprint, localFingerprint);

    await deleteDirectChat(fingerprint, localFingerprint);

    expect(deleteChat).toHaveBeenCalledTimes(1);
    expect(deleteChat).toHaveBeenCalledWith(fingerprint, `p2p:${fingerprint}`, `p2p_pending:${localFingerprint}:${fingerprint}`, `direct:${fingerprint}`);
    expect(listDirectChats()).toEqual([other]);
  });

  it('waits for an in-flight creation before deleting the same fingerprint', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    let finishSave!: () => void;
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockImplementation(
      () => new Promise<void>((resolve) => { finishSave = resolve; }),
    );
    const deleteChat = vi.spyOn(dbInstance, 'deleteChatData').mockResolvedValue(undefined);

    const creation = createOrGetDirectChat(fingerprint, localFingerprint);
    await vi.waitFor(() => expect(saveChat).toHaveBeenCalledTimes(1));
    const deletion = deleteDirectChat(fingerprint, localFingerprint);
    await Promise.resolve();
    expect(deleteChat).not.toHaveBeenCalled();

    finishSave();
    await creation;
    await expect(deletion).resolves.toBe(true);
    expect(deleteChat).toHaveBeenCalledTimes(1);
    expect(listDirectChats()).toEqual([]);
  });

  it('does not let a hydration snapshot restore a contact after deletion', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);
    vi.spyOn(dbInstance, 'deleteChatData').mockResolvedValue(undefined);
    let finishLoad!: (records: Array<{ id: string; value: unknown }>) => void;
    vi.spyOn(dbInstance, 'loadChats').mockImplementation(
      () => new Promise((resolve) => { finishLoad = resolve; }),
    );

    await createOrGetDirectChat(fingerprint, localFingerprint);
    const hydration = hydrateDirectChats();
    await deleteDirectChat(fingerprint, localFingerprint);
    finishLoad([{
      id: `direct:${fingerprint}`,
      value: {
        id: fingerprint,
        name: 'Peer',
        avatar: '',
        snippet: '',
        time: '',
        unreadCount: 0,
        type: 'direct',
        category: 'Personal',
      },
    }]);
    await hydration;

    expect(listDirectChats()).toEqual([]);
  });

  it('waits for a pending deletion before allowing the same contact to be recreated', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);
    let finishDelete!: () => void;
    const deleteChatData = vi.spyOn(dbInstance, 'deleteChatData').mockImplementation(
      () => new Promise<void>((resolve) => { finishDelete = resolve; }),
    );

    await createOrGetDirectChat(fingerprint, localFingerprint);
    const deletion = deleteDirectChat(fingerprint, localFingerprint);
    await vi.waitFor(() => expect(deleteChatData).toHaveBeenCalledTimes(1));
    const recreation = createOrGetDirectChat(fingerprint, localFingerprint);
    finishDelete();
    await deletion;
    await expect(recreation).resolves.toMatchObject({ id: fingerprint, type: 'direct' });
    expect(listDirectChats().map((chat) => chat.id)).toEqual([fingerprint]);
  });


  it('waits for active transfer preparation before clearing durable P2P state', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);
    const deleteChat = vi.spyOn(dbInstance, 'deleteChatData').mockResolvedValue(undefined);
    await createOrGetDirectChat(fingerprint, localFingerprint);

    const order: string[] = [];
    let finishPrepare!: () => void;
    const handleDeleting = (event: Event) => {
      const detail = (event as CustomEvent<{
        fingerprint: string;
        prepare: Promise<void>[];
        waits: Promise<void>[];
      }>).detail;
      if (detail.fingerprint !== fingerprint) return;
      detail.prepare.push(new Promise<void>((resolve) => {
        finishPrepare = () => { order.push('prepared'); resolve(); };
      }));
      detail.waits.push((async () => {
        await Promise.all(detail.prepare);
        order.push('durable-cleanup');
      })());
    };
    window.addEventListener('nova:direct-chat-deleting', handleDeleting);
    try {
      const deletion = deleteDirectChat(fingerprint, localFingerprint);
      await vi.waitFor(() => expect(finishPrepare).toBeTypeOf('function'));
      expect(deleteChat).not.toHaveBeenCalled();
      finishPrepare();
      await deletion;
      expect(order).toEqual(['prepared', 'durable-cleanup']);
      expect(deleteChat).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('nova:direct-chat-deleting', handleDeleting);
    }
  });

  it('keeps the contact visible when encrypted deletion fails', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);
    vi.spyOn(dbInstance, 'deleteChatData').mockRejectedValue(new Error('transaction aborted'));
    const chat = await createOrGetDirectChat(fingerprint, localFingerprint);

    await expect(deleteDirectChat(fingerprint, localFingerprint)).rejects.toThrow(/transaction aborted/i);
    expect(listDirectChats()).toEqual([chat]);
  });

  it('fails closed when cross-context lifecycle locks are unavailable', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(true);
    const saveChat = vi.spyOn(dbInstance, 'saveChat').mockResolvedValue(undefined);
    vi.stubGlobal('navigator', {});
    await expect(createOrGetDirectChat(fingerprint, localFingerprint)).rejects.toThrow(/cross-context chat lifecycle locking/i);
    expect(saveChat).not.toHaveBeenCalled();
    expect(listDirectChats()).toEqual([]);

    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T> | T): Promise<T> => callback(),
      },
    });
    await createOrGetDirectChat(fingerprint, localFingerprint);
    const deleteChatData = vi.spyOn(dbInstance, 'deleteChatData').mockResolvedValue(undefined);
    vi.stubGlobal('navigator', {});
    await expect(deleteDirectChat(fingerprint, localFingerprint)).rejects.toThrow(/cross-context chat lifecycle locking/i);
    expect(deleteChatData).not.toHaveBeenCalled();
    expect(listDirectChats()).toHaveLength(1);
  });

  it('fails closed when the encrypted vault is unavailable', async () => {
    vi.spyOn(dbInstance, 'isReady').mockReturnValue(false);
    await expect(createOrGetDirectChat(fingerprint, localFingerprint)).rejects.toThrow(/vault/i);
    expect(listDirectChats()).toEqual([]);
  });
});
