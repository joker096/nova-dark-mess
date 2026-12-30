/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FileSelectionModal } from './FileSelectionModal';

vi.mock('./ModalOverlay', () => ({
  ModalOverlay: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? <div>{children}</div> : null,
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: () => null,
}));

vi.mock('../lib/ui/image', () => ({
  readImageFile: async (file: File) => `blob:test/${file.name}`,
}));

vi.mock('../lib/media/imageThumbnail', () => ({
  createThumbnail: async () => 'data:image/png;base64,AA==',
}));

vi.mock('../lib/media/videoCompress', () => ({
  compressVideo: async (file: File) => file,
}));

describe('FileSelectionModal', () => {
  it('does not present fabricated media or preselect a sample attachment', () => {
    render(
      <FileSelectionModal
        isOpen
        onClose={vi.fn()}
        onSendAttachment={vi.fn()}
        onStageAttachment={vi.fn()}
      />,
    );

    expect(screen.getByText('Photos (0)')).toBeInTheDocument();
    expect(screen.getByText('Documents (0)')).toBeInTheDocument();
    expect(screen.getByText('No files selected')).toBeInTheDocument();
    expect(screen.queryByText("Harry's Bar Patio")).not.toBeInTheDocument();
    expect(screen.queryByText('Summer_Trip_Schedule.pdf')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Attach' })).toBeDisabled();
  });

  it('keeps selected files isolated between modal instances', async () => {
    const first = render(
      <FileSelectionModal isOpen onClose={vi.fn()} onSendAttachment={vi.fn()} onStageAttachment={vi.fn()} />,
    );
    const second = render(
      <FileSelectionModal isOpen onClose={vi.fn()} onSendAttachment={vi.fn()} onStageAttachment={vi.fn()} />,
    );
    const firstPicker = first.container.querySelector('input[type="file"]');
    expect(firstPicker).not.toBeNull();

    const file = new File(['sample'], 'report.pdf', { type: 'application/pdf' });
    fireEvent.change(firstPicker!, { target: { files: [file] } });

    await waitFor(() => {
      expect(first.container.textContent).toContain('Documents (1)');
    });
    expect(second.container.textContent).toContain('Documents (0)');
    expect(second.container.textContent).not.toContain('report.pdf');
  });


  it('accepts multiple images from one device picker selection', async () => {
    const onSendAttachment = vi.fn();
    const { container } = render(
      <FileSelectionModal isOpen onClose={vi.fn()} onSendAttachment={onSendAttachment} onStageAttachment={vi.fn()} />,
    );
    const picker = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(picker.multiple).toBe(true);

    const first = new File(['one'], 'first.png', { type: 'image/png' });
    const second = new File(['two'], 'second.jpg', { type: 'image/jpeg' });
    fireEvent.change(picker, { target: { files: [first, second] } });

    await waitFor(() => {
      expect(container.textContent).toContain('Photos (2)');
      expect(container.textContent).toContain('first.png');
      expect(container.textContent).toContain('second.jpg');
    });

    fireEvent.click(screen.getByRole('button', { name: /Send/ }));
    expect(onSendAttachment).toHaveBeenCalledWith(expect.objectContaining({
      images: ['blob:test/first.png', 'blob:test/second.jpg'],
      files: [first, second],
    }));
  });

  it('rejects mixed image and document selections instead of silently dropping files', async () => {
    const onSendAttachment = vi.fn();
    const { container } = render(
      <FileSelectionModal isOpen onClose={vi.fn()} onSendAttachment={onSendAttachment} onStageAttachment={vi.fn()} />,
    );
    const picker = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(picker, { target: { files: [
      new File(['image'], 'photo.png', { type: 'image/png' }),
      new File(['doc'], 'report.pdf', { type: 'application/pdf' }),
    ] } });

    expect(await screen.findByText('Выберите изображения отдельно от документов и видео.')).toBeInTheDocument();
    expect(container.textContent).toContain('Photos (0)');
    expect(container.textContent).toContain('Documents (0)');
    expect(onSendAttachment).not.toHaveBeenCalled();
  });


  it('preserves the video MIME type in the attachment message metadata', async () => {
    const onSendAttachment = vi.fn();
    const { container } = render(
      <FileSelectionModal isOpen onClose={vi.fn()} onSendAttachment={onSendAttachment} onStageAttachment={vi.fn()} />,
    );
    const picker = container.querySelector('input[type="file"]') as HTMLInputElement;
    const video = new File(['video'], 'clip.mp4', { type: 'video/mp4' });
    fireEvent.change(picker, { target: { files: [video] } });

    await waitFor(() => expect(container.textContent).toContain('clip.mp4'));
    fireEvent.click(screen.getByRole('button', { name: /Send/ }));

    expect(onSendAttachment).toHaveBeenCalledWith(expect.objectContaining({
      document: expect.objectContaining({ name: 'clip.mp4', mimeType: 'video/mp4' }),
      file: video,
    }));
  });

});
