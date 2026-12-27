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
 it('keeps file choices and footer actions compact and touch accessible', () => {
  render(<FileSelectionModal isOpen onClose={vi.fn()} onSendAttachment={vi.fn()} onStageAttachment={vi.fn()} />);
  const imagesTab=screen.getByTestId('file-selection-tab-images');
  const documentsTab=screen.getByTestId('file-selection-tab-documents');
  const browse=screen.getByTestId('file-selection-browse-device');
  expect([imagesTab,documentsTab,browse].every((button)=>button.className.includes('min-h-11'))).toBe(true);
  expect([imagesTab,documentsTab,browse].every((button)=>button.className.includes('rounded-[8px]'))).toBe(true);
  expect([imagesTab,documentsTab,browse].every((button)=>button.className.includes('motion-reduce:transition-none'))).toBe(true);

  const panel=screen.getByTestId('file-selection-panel');
  const photo=panel.querySelector('.grid.grid-cols-2 > div') as HTMLElement;
  expect(photo.className).toContain('rounded-[14px]');
  expect(photo.className).toContain('motion-reduce:transition-none');

  fireEvent.click(documentsTab);
  const documentRow=panel.querySelector('.space-y-2 > div') as HTMLElement;
  expect(documentRow.className).toContain('rounded-[10px]');
  expect(documentRow.className).toContain('motion-reduce:transition-none');

  const caption=screen.getByPlaceholderText('Add an optional message or caption...');
  expect(caption.className).toContain('min-h-11');
  for (const label of ['Attach','Send']) {
    const button=screen.getByRole('button',{name:new RegExp(label)});
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('rounded-[8px]');
    expect(button.className).toContain('motion-reduce:transition-none');
  }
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
