/**
 * Store for collaborative notes / documents (8.3).
 *
 * Documents are stored encrypted per device (E2EE). The payload is the
 * CRDT char list sealed with `sealDocument`/`openDocument` from
 * `lib/collab/documentCrypto`, keyed off the user's identity fingerprint.
 *
 * The store holds the plaintext CRDT state in memory (decrypted on load,
 * re-encrypted on every write) and persists the sealed envelope to
 * localStorage via the unified `createStateStore`.
 *
 * Local edits are applied through `applyOp` (op-based CRDT) so concurrent
 * edits across the user's own devices converge without a server.
 */

import { useStateStore, createStateStore } from '@/lib/state';
import type { DocChar, DocumentOp, SharedDocument, SharedDocumentDraft } from '@/types/messenger';
import { applyOps, applyOp, emptyDoc, findCharIndex, insertPosition, opId, sortChars } from './crdt';
import { createEncryptedDocument, openDocument, sealDocument } from './documentCrypto';

export interface DocumentsState extends Record<string, unknown> {
  /** All known documents (sealed envelopes). */
  documents: Record<string, SharedDocument>;
  /** Decrypted char lists, keyed by document id. In memory only. */
  chars: Record<string, DocChar[]>;
  /** Per-doc next local sequence number. */
  nextSeq: Record<string, number>;
  /** Highest lamport seen per doc, for generating new ops. */
  lamports: Record<string, number>;
  isLoading: boolean;
  error: string | null;
}

export interface DocumentsApi {
  init: (fingerprint: string) => Promise<void>;
  create: (draft: SharedDocumentDraft) => Promise<string>;
  insert: (docId: string, targetId: string, char: string) => void;
  removeChar: (docId: string, charId: string) => void;
  applyRemoteOps: (docId: string, ops: DocumentOp[]) => void;
  getChars: (docId: string) => DocChar[];
  persist: (docId: string) => Promise<void>;
  rename: (docId: string, title: string) => void;
  delete: (docId: string) => void;
}

const documentsStore = createStateStore<DocumentsState>({
  name: 'collab-documents',
  initialState: {
    documents: {},
    chars: {},
    nextSeq: {},
    lamports: {},
    isLoading: false,
    error: null,
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

let fingerprint = '';

async function init(fp: string): Promise<void> {
  fingerprint = fp;
  documentsStore.setState({
    documents: {},
    chars: {},
    nextSeq: {},
    lamports: {},
    isLoading: true,
    error: null,
  } as DocumentsState);
  try {
    const docs = documentsStore.getState().documents;
    for (const docId of Object.keys(docs)) {
      try {
        const chars = await openDocument(docs[docId].enc, fp);
        documentsStore.setState((prev) => ({
          ...prev,
          chars: { ...prev.chars, [docId]: sortChars(chars) },
          lamports: {
            ...prev.lamports,
            [docId]: Math.max(...chars.map((c) => c.lamport), 0) + 1,
          },
        }));
      } catch {
        // If decryption fails (wrong fingerprint / rotated key), skip this doc.
      }
    }
  } finally {
    documentsStore.setState((prev) => ({ ...prev, isLoading: false }));
  }
}

async function create(draft: SharedDocumentDraft): Promise<string> {
  const now = Date.now();
  const encDoc = await createEncryptedDocument(draft, fingerprint, now);
  const id = `doc_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const doc: SharedDocument = { ...encDoc, id, devices: [fingerprint], createdAt: now, updatedAt: now };
  const chars = encDoc.enc ? await openDocument(encDoc.enc, fingerprint) : emptyDoc();
  documentsStore.setState((prev) => ({
    ...prev,
    documents: { ...prev.documents, [id]: doc },
    chars: { ...prev.chars, [id]: sortChars(chars) },
    nextSeq: { ...prev.nextSeq, [id]: chars.length },
    lamports: { ...prev.lamports, [id]: chars.length },
  }));
  await persistDoc(id);
  return id;
}

function insert(docId: string, targetId: string, char: string): void {
  const state = documentsStore.getState();
  const chars = state.chars[docId] ?? emptyDoc();
  const target = chars.find((c) => c.id === targetId) ?? null;
  const targetIndex = findCharIndex(chars, targetId);
  const after = targetIndex === -1 || targetIndex + 1 >= chars.length ? null : chars[targetIndex + 1];
  const lamport = (state.lamports[docId] ?? 0) + 1;
  const seq = (state.nextSeq[docId] ?? 0) + 1;
  const op = {
    id: opId(fingerprint, seq),
    type: 'insert' as const,
    targetId,
    char,
    lamport,
    deviceId: fingerprint,
    seq,
    position: insertPosition(target, after),
  };
  const next = applyOp(chars, op);
  documentsStore.setState((prev) => ({
    ...prev,
    chars: { ...prev.chars, [docId]: next },
    nextSeq: { ...prev.nextSeq, [docId]: seq },
    lamports: { ...prev.lamports, [docId]: lamport },
  }));
  void persistDoc(docId);
}

function removeChar(docId: string, charId: string): void {
  const state = documentsStore.getState();
  const chars = state.chars[docId] ?? emptyDoc();
  const target = chars.find((c) => c.id === charId);
  if (!target) return;
  const lamport = (state.lamports[docId] ?? 0) + 1;
  const seq = (state.nextSeq[docId] ?? 0) + 1;
  const targetChar = chars.find((c) => c.id === charId);
  const op = {
    id: opId(fingerprint, seq),
    type: 'delete' as const,
    targetId: charId,
    lamport,
    deviceId: fingerprint,
    seq,
    position: targetChar ? targetChar.position : '',
  };
  const next = applyOp(chars, op);
  documentsStore.setState((prev) => ({
    ...prev,
    chars: { ...prev.chars, [docId]: next },
    nextSeq: { ...prev.nextSeq, [docId]: seq },
    lamports: { ...prev.lamports, [docId]: lamport },
  }));
  void persistDoc(docId);
}

function applyRemoteOps(docId: string, ops: DocumentOp[]): void {
  documentsStore.setState((prev) => {
    const chars = prev.chars[docId] ?? emptyDoc();
    const next = applyOps(chars, ops);
    const maxLamport = Math.max(
      prev.lamports[docId] ?? 0,
      ...ops.map((o) => o.lamport),
    );
    return {
      ...prev,
      chars: { ...prev.chars, [docId]: next },
      lamports: { ...prev.lamports, [docId]: maxLamport },
    };
  });
  void persistDoc(docId);
}

function getChars(docId: string): DocChar[] {
  return documentsStore.getState().chars[docId] ?? emptyDoc();
}

async function persistDoc(docId: string): Promise<void> {
  const state = documentsStore.getState();
  const doc = state.documents[docId];
  const chars = state.chars[docId];
  if (!doc || !chars) return;
  try {
    const enc = await sealDocument(chars, fingerprint);
    documentsStore.setState((prev) => {
      const d = prev.documents[docId];
      return {
        ...prev,
        documents: {
          ...prev.documents,
          [docId]: {
            ...d!,
            enc,
            keyEpoch: d!.keyEpoch,
            lamport: Math.max(d!.lamport, chars.length),
            updatedAt: Date.now(),
          },
        },
      };
    });
  } catch (err) {
    documentsStore.setState({
      ...documentsStore.getState(),
      error: err instanceof Error ? err.message : String(err),
    } as DocumentsState);
  }
}

function rename(docId: string, title: string): void {
  documentsStore.setState((prev) => {
    const d = prev.documents[docId];
    if (!d) return prev;
    return {
      ...prev,
      documents: { ...prev.documents, [docId]: { ...d, title, updatedAt: Date.now() } },
    };
  });
  void persistDoc(docId);
}

function del(docId: string): void {
  documentsStore.setState((prev) => {
    const { [docId]: _removed, ...rest } = prev.documents;
    const { [docId]: _c, ...charsRest } = prev.chars;
    const { [docId]: _n, ...seqRest } = prev.nextSeq;
    const { [docId]: _l, ...lamRest } = prev.lamports;
    return {
      ...prev,
      documents: rest,
      chars: charsRest,
      nextSeq: seqRest,
      lamports: lamRest,
    };
  });
}

export function useDocuments<U>(
  selector: (state: DocumentsState) => U = (s) => s as unknown as U,
): U {
  return useStateStore(documentsStore, selector);
}

export const documentsApi: DocumentsApi = {
  init,
  create,
  insert,
  removeChar,
  applyRemoteOps,
  getChars,
  persist: persistDoc,
  rename,
  delete: del,
};
