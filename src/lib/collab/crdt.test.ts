import {
  applyOps,
  applyOp,
  createDeleteOp,
  createInsertOp,
  docText,
  emptyDoc,
  fromText,
  sortChars,
} from './crdt';
import type { DocChar, DocumentOp } from '@/types/messenger';

describe('op-based CRDT', () => {
  it('inserts text in order', () => {
    const doc = emptyDoc();
    const op = createInsertOp('devA', 0, '', 'h', '0');
    const next = applyOp(doc, op);
    expect(docText(next)).toBe('h');
  });

  it('applies concurrent inserts deterministically', () => {
    const base = fromText('ab', 'devA', 0);
    // devB inserts 'x' between 'a' and 'b'; devA inserts 'y' after 'b'
    const opX = createInsertOp(
      'devB',
      0,
      base[0].id,
      'x',
      '0.5', // between position "0" and "1"
    );
    const opY = createInsertOp(
      'devA',
      100, // avoid colliding with base char ids devA.0/devA.1
      base[1].id,
      'y',
      '1.5', // after position "1"
    );

    const merged1 = applyOps([...base], [opX, opY]);
    const merged2 = applyOps([...base], [opY, opX]);

    expect(docText(merged1)).toBe(docText(merged2));
    expect(docText(merged1)).toBe('axby');
  });

  it('tombstone delete is idempotent', () => {
    const base = fromText('abc', 'devA', 0);
    const op = createDeleteOp('devA', 0, base[1].id, base[1].position);
    const once = applyOp(base, op);
    const twice = applyOp(once, op);
    expect(docText(once)).toBe('ac');
    expect(docText(twice)).toBe('ac');
    expect(once.filter((c) => c.id === base[1].id)[0].deleted).toBe(true);
  });

  it('insert after deleted char still appears in final order', () => {
    const base = fromText('ab', 'devA', 0);
    const del = createDeleteOp('devA', 0, base[0].id, base[0].position);
    const ins = createInsertOp('devB', 0, base[0].id, 'x', '0.5');
    const merged = applyOps(applyOps(base, [del]), [ins]);
    expect(docText(merged)).toBe('xb');
  });

  it('convergence: different order of same ops yields same text', () => {
    const base = fromText('a', 'devA', 0);
    const ops: DocumentOp[] = [
      createInsertOp('devB', 0, base[0].id, 'b', '0.5'),
      createInsertOp('devB', 1, `${base[0].id}.b`, 'c', '0.75'),
      createDeleteOp('devA', 1, base[0].id, base[0].position),
    ];
    const a = applyOps(base, [...ops].reverse());
    const b = applyOps(base, ops);
    expect(docText(a)).toBe(docText(b));
  });

  it('sortChars orders by position', () => {
    const chars: DocChar[] = [
      { id: 'b', char: 'b', deleted: false, lamport: 2, deviceId: 'd', position: '1' },
      { id: 'a', char: 'a', deleted: false, lamport: 1, deviceId: 'd', position: '0' },
    ];
    const sorted = sortChars(chars);
    expect(docText(sorted)).toBe('ab');
  });
});
