/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FileSelectionModal } from './FileSelectionModal';
vi.mock('./ModalOverlay', () => ({ ModalOverlay: ({ children, isOpen, className }: { children: React.ReactNode; isOpen: boolean; className?: string }) => isOpen ? <div data-testid="modal-overlay" className={className}>{children}</div> : null }));
vi.mock('./LazyMedia', () => ({ LazyMedia: () => <div aria-hidden="true" /> }));
vi.mock('../lib/media/mediaCache', () => ({ mediaCache: { get: () => undefined } }));
vi.mock('../lib/media/imageThumbnail', () => ({ createThumbnail: vi.fn() }));
vi.mock('../lib/media/videoCompress', () => ({ compressVideo: vi.fn() }));
vi.mock('../lib/ui/image', () => ({ readImageFile: vi.fn() }));
describe('FileSelectionModal compact mobile sheet', () => {
 it('uses compact geometry, reduced motion and a 44px close target', () => {
  render(<FileSelectionModal isOpen onClose={vi.fn()} onSendAttachment={vi.fn()} onStageAttachment={vi.fn()} />);
  const overlay=screen.getByTestId('modal-overlay'), panel=screen.getByTestId('file-selection-panel'), close=screen.getByRole('button',{name:'Close'});
  expect(overlay.className).toContain('backdrop-blur-[2px]');
  expect(overlay.className).toContain('items-end');
  expect(panel.className).toContain('rounded-t-[14px]');
  expect(panel.className).toContain('slide-in-from-bottom-3');
  expect(panel.className).toContain('motion-reduce:animate-none');
  expect(panel.className).not.toContain('rounded-[28px]');
  expect(close.className).toContain('w-11');
  expect(close.className).toContain('h-11');
 });
 it('keeps staging and sending callbacks connected', () => {
  const onSendAttachment=vi.fn(), onStageAttachment=vi.fn();
  render(<FileSelectionModal isOpen onClose={vi.fn()} onSendAttachment={onSendAttachment} onStageAttachment={onStageAttachment} />);
  fireEvent.click(screen.getByRole('button',{name:'Attach'}));
  expect(onStageAttachment).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button',{name:/Send/}));
  expect(onSendAttachment).toHaveBeenCalledTimes(1);
 });
});
