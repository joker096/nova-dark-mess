/**
 * Op-based CRDT for collaborative text documents.
 *
 * Each character carries a unique id `<deviceId>.<seq>` and a `position`
 * (dot-separated list of integers, e.g. "0", "0.5", "0.5.1") that determines
 * its place in the document. To insert between two neighbours, a new position
 * is computed strictly between them, so concurrent inserts converge
 * deterministically without a central server. Deletes are idempotent
 * tombstones.
 */

import type { DocChar, DocumentOp } from '@/types/messenger';

const EMPTY_DOC: DocChar[] = [];

export function emptyDoc(): DocChar[] {
  return [...EMPTY_DOC];
}

/** Position as an array of integers. */
type Position = number[];

function parsePosition(position: string): Position {
  return position.split('.').map((part) => Number(part));
}

function formatPosition(position: Position): string {
  return position.join('.');
}

/** Compare two positions lexicographically. */
export function comparePositions(a: Position, b: Position): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  if (a.length < b.length) return -1;
  if (a.length > b.length) return 1;
  return 0;
}

/** Compute a position strictly between `before` and optional `after`. */
function betweenPositions(before: Position, after?: Position): Position {
  if (!after) {
    // Append to end of before.
    return [...before, 0];
  }
  // Find first component where they differ.
  const len = Math.min(before.length, after.length);
  let diff = -1;
  for (let i = 0; i < len; i += 1) {
    if (before[i] !== after[i]) {
      diff = i;
      break;
    }
  }
  if (diff === -1) {
    // One is a prefix of the other: before < after means before is shorter.
    return [...before, 0];
  }
  const lo = before[diff];
  const hi = after[diff];
  if (hi - lo > 1) {
    // Insert integer midpoint.
    const result = [...before];
    result[diff] = Math.floor((lo + hi) / 2);
    return result;
  }
  // No integer between; descend one level using hi as base.
  const result = [...before];
  result[diff] = hi;
  const restAfter = after.slice(diff + 1);
  const deeper = betweenPositions([], restAfter.length ? restAfter : undefined);
  // Splice deeper into result after position diff+1.
  return [...result.slice(0, diff + 1), ...deeper];
}

function positionLess(a: DocChar, b: DocChar): number {
  return comparePositions(parsePosition(a.position), parsePosition(b.position));
}

/** Compute the position to insert a char after `target` and before `after`. */
export function insertPosition(
  target: DocChar | null,
  after: DocChar | null,
): string {
  return formatPosition(
    target
      ? betweenPositions(parsePosition(target.position), after ? parsePosition(after.position) : undefined)
      : [0],
  );
}

export function docText(chars: DocChar[]): string {
  return chars.filter((c) => !c.deleted).map((c) => c.char).join('');
}

export function docLength(chars: DocChar[]): number {
  return chars.filter((c) => !c.deleted).length;
}

export function findCharIndex(chars: DocChar[], id: string): number {
  return chars.findIndex((c) => c.id === id);
}

/** Render text with tombstone markers for debugging / diff display. */
export function docTextWithTombstones(chars: DocChar[]): string {
  return chars
    .map((c) => (c.deleted ? `[~${c.char}~]` : c.char))
    .join('');
}

/** Sort chars canonically by position. */
export function sortChars(chars: DocChar[]): DocChar[] {
  return [...chars].sort(positionLess);
}

/** Generate a unique operation id. */
export function opId(deviceId: string, seq: number): string {
  return `${deviceId}.${seq}`;
}

/** Create an insert operation. */
export function createInsertOp(
  deviceId: string,
  seq: number,
  targetId: string,
  char: string,
  position: string,
): DocumentOp {
  return {
    id: opId(deviceId, seq),
    type: 'insert',
    targetId,
    char,
    lamport: Date.now(),
    deviceId,
    seq,
    position,
  };
}

/** Create a delete operation. */
export function createDeleteOp(
  deviceId: string,
  seq: number,
  targetId: string,
  position: string,
): DocumentOp {
  return {
    id: opId(deviceId, seq),
    type: 'delete',
    targetId,
    lamport: Date.now(),
    deviceId,
    seq,
    position,
  };
}

/** Apply a single operation to a local doc state. Returns the new doc state. */
export function applyOp(chars: DocChar[], op: DocumentOp): DocChar[] {
  const next = [...chars];

  if (op.type === 'insert') {
    // Idempotent: ignore if this character id already exists.
    if (next.some((c) => c.id === op.id)) return next;

    const targetIndex = findCharIndex(next, op.targetId);
    const target = targetIndex === -1 ? null : next[targetIndex];
    const after =
      targetIndex === -1 || targetIndex + 1 >= next.length
        ? undefined
        : next[targetIndex + 1];

    let position = op.position;
    if (!position) {
      position = formatPosition(
        target
          ? betweenPositions(parsePosition(target.position), after ? parsePosition(after.position) : undefined)
          : [0],
      );
    }

    next.splice(targetIndex === -1 ? next.length : targetIndex + 1, 0, {
      id: op.id,
      char: op.char ?? '',
      deleted: false,
      lamport: op.lamport,
      deviceId: op.deviceId,
      position,
    });
    return sortChars(next);
  }

  // delete: mark tombstone. Idempotent.
  for (const c of next) {
    if (c.id === op.targetId) {
      c.deleted = true;
      break;
    }
  }
  return next;
}

/** Merge remote ops into local doc, in any order. Convergent. */
export function applyOps(chars: DocChar[], ops: DocumentOp[]): DocChar[] {
  let state = chars;
  for (const op of ops) {
    state = applyOp(state, op);
  }
  return state;
}

/** Build an initial doc from plain text, one char per position segment. */
export function fromText(
  text: string,
  deviceId: string,
  startSeq = 0,
): DocChar[] {
  return text.split('').map((char, i) => ({
    id: opId(deviceId, startSeq + i),
    char,
    deleted: false,
    lamport: i,
    deviceId,
    position: String(i),
  }));
}
