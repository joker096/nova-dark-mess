import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Image as ImageIcon,
  FileText,
  Check,
  Upload,
  Paperclip,
  Send,
} from 'lucide-react';
import { ModalOverlay } from './ModalOverlay';
import { DocumentAttachment } from '../types/messenger';
import { LazyMedia } from './LazyMedia';
import { mediaCache } from '../lib/media/mediaCache';
import { createThumbnail } from '../lib/media/imageThumbnail';
import { compressVideo } from '../lib/media/videoCompress';
import { readImageFile } from '../lib/ui/image';

interface FileSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendAttachment: (payload: {
    text?: string;
    images?: string[];
    document?: DocumentAttachment;
    files?: File[];
    file?: File;
  }) => void;
  onStageAttachment: (payload: {
    images?: string[];
    document?: DocumentAttachment;
    files?: File[];
    file?: File;
  }) => void;
}

interface SimulatedImage {
  id: string;
  title: string;
  url: string;
  size: string;
  dimensions: string;
  file?: File;
}

interface SimulatedDoc {
  id: string;
  name: string;
  size: string;
  type: 'pdf' | 'doc' | 'sheet' | 'zip' | 'other';
  date: string;
  file?: File;
}

const SIMULATED_IMAGES: SimulatedImage[] = [
  {
    id: 'img1',
    title: 'Harry\'s Bar Patio',
    url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
    size: '2.1 MB',
    dimensions: '1920 × 1080',
  },
  {
    id: 'img2',
    title: 'Summer Reunion Memories',
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80',
    size: '1.8 MB',
    dimensions: '1440 × 960',
  },
  {
    id: 'img3',
    title: 'Sunset Beach Gathering',
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
    size: '3.4 MB',
    dimensions: '2048 × 1365',
  },
  {
    id: 'img4',
    title: 'Kyiv Downtown Evening',
    url: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80',
    size: '2.7 MB',
    dimensions: '1920 × 1280',
  },
  {
    id: 'img5',
    title: 'Coffee & Desserts',
    url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
    size: '1.5 MB',
    dimensions: '1280 × 850',
  },
  {
    id: 'img6',
    title: 'Nightclub & Cocktails',
    url: 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=800&q=80',
    size: '2.9 MB',
    dimensions: '1920 × 1200',
  },
];

const SIMULATED_DOCS: SimulatedDoc[] = [
  {
    id: 'doc1',
    name: 'Harrys_Bar_Reservation_Sunday.pdf',
    size: '1.2 MB',
    type: 'pdf',
    date: 'Today, 14:20',
  },
  {
    id: 'doc2',
    name: 'Summer_Trip_Schedule.pdf',
    size: '2.4 MB',
    type: 'pdf',
    date: 'Yesterday, 19:45',
  },
  {
    id: 'doc3',
    name: 'Kyiv_Sightseeing_Guide.docx',
    size: '860 KB',
    type: 'doc',
    date: 'Oct 28',
  },
  {
    id: 'doc4',
    name: 'Friends_Reunion_Budget.xlsx',
    size: '420 KB',
    type: 'sheet',
    date: 'Oct 24',
  },
  {
    id: 'doc5',
    name: 'Party_Playlist_Archive.zip',
    size: '18.5 MB',
    type: 'zip',
    date: 'Oct 20',
  },
];

export const FileSelectionModal: React.FC<FileSelectionModalProps> = ({
  isOpen,
  onClose,
  onSendAttachment,
  onStageAttachment,
}) => {
  const [activeTab, setActiveTab] = useState<'images' | 'documents'>('images');
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>(['img1']);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Generated preview URLs belong to this modal instance and are revoked on unmount.
  const thumbnailsRef = useRef<Map<string, string>>(new Map());
  const previewObjectUrlsRef = useRef<Set<string>>(new Set());
  const [, setThumbnailVersion] = useState(0);

  const toggleImageSelect = (id: string) => {
    setSelectedDocId(null);
    setSelectedImageIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleSelectDoc = (id: string) => {
    setSelectedImageIds([]);
    setSelectedDocId((curr) => (curr === id ? null : id));
  };

  // Handle uploading real file from client filesystem
  const handleDeviceFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    let fileToUpload: File;
    try {
      // Compress video before it enters the chat so large camera recordings
      // actually finish uploading over slow P2P links. Other file types pass
      // through unchanged.
      fileToUpload = file.type.startsWith('video/') ? await compressVideo(file) : file;
    } catch {
      setUploadError('Не удалось подготовить видео. Попробуйте другой файл.');
      e.target.value = '';
      return;
    }

    if (fileToUpload.type.startsWith('image/')) {
      let blobUrl: string;
      try {
        blobUrl = await readImageFile(fileToUpload);
      } catch {
        setUploadError('Не удалось прочитать изображение. Попробуйте другой файл.');
        e.target.value = '';
        return;
      }
      const customId = 'custom-' + Date.now();
      SIMULATED_IMAGES.unshift({
        id: customId,
        title: file.name,
        url: blobUrl,
        size: `${(fileToUpload.size / (1024 * 1024)).toFixed(1)} MB`,
        dimensions: 'Uploaded Image',
        file: fileToUpload,
      });
      setActiveTab('images');
      setSelectedDocId(null);
      setSelectedImageIds([customId]);
    } else {
      const customId = 'custom-doc-' + Date.now();
      const ext = file.name.split('.').pop()?.toLowerCase();
      let docType: 'pdf' | 'doc' | 'sheet' | 'zip' | 'other' = 'other';
      if (ext === 'pdf') docType = 'pdf';
      else if (ext === 'doc' || ext === 'docx') docType = 'doc';
      else if (ext === 'xls' || ext === 'xlsx') docType = 'sheet';
      else if (ext === 'zip' || ext === 'rar') docType = 'zip';

      SIMULATED_DOCS.unshift({
        id: customId,
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        type: docType,
        date: 'Just now',
        file: fileToUpload,
      });
      setActiveTab('documents');
      setSelectedImageIds([]);
      setSelectedDocId(customId);
    }
    e.target.value = '';
  };

  // Generate and cache thumbnails for images so the picker renders small
  // previews instead of full-resolution photos. Cross-origin images are
  // fetched via mediaCache; decode failures fall back to the full url.
  useEffect(() => {
    let cancelled = false;
    const pending: Promise<void>[] = [];
    for (const img of SIMULATED_IMAGES) {
      if (cancelled) break;
      const cached = mediaCache.get(img.url);
      if (cached) {
        const previewUrl = URL.createObjectURL(
          new Blob([cached.data.buffer.slice(cached.data.byteOffset, cached.data.byteOffset + cached.data.byteLength) as ArrayBuffer], { type: cached.mime })
        );
        // Preview object URLs are revoked by the effect cleanup below.
        previewObjectUrlsRef.current.add(previewUrl);
        thumbnailsRef.current.set(img.url, previewUrl);
        continue;
      }
      if (thumbnailsRef.current.has(img.url)) continue;
      pending.push(
        (async () => {
          try {
            const dataUrl = await createThumbnail(img.url, {
              maxWidth: 160,
              maxHeight: 120,
              quality: 0.5,
            });
            if (!cancelled) {
              thumbnailsRef.current.set(img.url, dataUrl);
              setThumbnailVersion((version) => version + 1);
            }
          } catch {
            /* decode/fetch failed: fall back to full url */
          }
        })()
      );
    }
    void Promise.all(pending).then(() => {
      if (!cancelled) setThumbnailVersion((version) => version + 1);
    });
    return () => {
      cancelled = true;
      for (const objectUrl of previewObjectUrlsRef.current) {
        URL.revokeObjectURL(objectUrl);
      }
      previewObjectUrlsRef.current.clear();
    };
  }, []);

  const getThumbnailUrl = useCallback((url: string) => {
    const thumb = thumbnailsRef.current.get(url);
    if (thumb) return thumb;
    return url;
  }, []);

  const hasSelected = selectedImageIds.length > 0 || selectedDocId !== null;

  const releasePickerFileReferences = () => {
    // The module-level demo collections outlive this modal. Do not let them
    // retain user-selected File objects after the callback has taken ownership.
    SIMULATED_IMAGES.forEach((image) => { image.file = undefined; });
    SIMULATED_DOCS.forEach((doc) => { doc.file = undefined; });
  };

  const handleClose = () => {
    releasePickerFileReferences();
    onClose();
  };


  const handleStage = () => {
    if (!hasSelected) return;

    if (selectedImageIds.length > 0) {
      const chosenImages = SIMULATED_IMAGES.filter((img) =>
        selectedImageIds.includes(img.id)
      ).map((img) => img.url);

      onStageAttachment({
        images: chosenImages,
        files: SIMULATED_IMAGES.filter((img) => selectedImageIds.includes(img.id) && img.file).map((img) => img.file!),
      });
    } else if (selectedDocId) {
      const chosenDoc = SIMULATED_DOCS.find((d) => d.id === selectedDocId);
      if (chosenDoc) {
        onStageAttachment({
          document: {
            name: chosenDoc.name,
            size: chosenDoc.size,
            type: chosenDoc.type,
          },
          file: chosenDoc.file,
        });
      }
    }
    releasePickerFileReferences();
    onClose();
  };

  const handleSend = () => {
    if (!hasSelected) return;

    if (selectedImageIds.length > 0) {
      const chosenImages = SIMULATED_IMAGES.filter((img) =>
        selectedImageIds.includes(img.id)
      ).map((img) => img.url);

      onSendAttachment({
        text: caption.trim() || undefined,
        images: chosenImages,
        files: SIMULATED_IMAGES.filter((img) => selectedImageIds.includes(img.id) && img.file).map((img) => img.file!),
      });
    } else if (selectedDocId) {
      const chosenDoc = SIMULATED_DOCS.find((d) => d.id === selectedDocId);
      if (chosenDoc) {
        onSendAttachment({
          text: caption.trim() || undefined,
          document: {
            name: chosenDoc.name,
            size: chosenDoc.size,
            type: chosenDoc.type,
          },
          file: chosenDoc.file,
        });
      }
    }
    releasePickerFileReferences();
    setCaption('');
    onClose();
  };

  const getDocTypeBadge = (type: string) => {
    switch (type) {
      case 'pdf':
        return <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/30">PDF</span>;
      case 'doc':
        return <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-[var(--nova-accent-color)]/12 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/30">DOC</span>;
      case 'sheet':
        return <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">XLS</span>;
      case 'zip':
        return <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30">ZIP</span>;
      default:
        return <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-zinc-500/20 text-zinc-300 border border-zinc-500/30">FILE</span>;
    }
  };

  return (
    <ModalOverlay
      isOpen={isOpen}
      onClose={handleClose}
      showCloseButton={false}
      className="file-selection-backdrop !bg-black/60 !backdrop-blur-[2px] [&>div]:!items-end [&>div]:!p-0 sm:[&>div]:!items-center sm:[&>div]:!p-4"
    >
      <div data-testid="file-selection-panel" className="w-full sm:max-w-lg bg-[var(--bg-surface)] border border-[var(--border)] rounded-t-[14px] rounded-b-none sm:rounded-[14px] overflow-hidden shadow-[var(--shadow-2)] flex flex-col max-h-[90dvh] sm:max-h-[85vh] animate-in slide-in-from-bottom-3 fade-in duration-150 sm:zoom-in-95 motion-reduce:animate-none">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between shrink-0 bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/40 flex items-center justify-center text-[var(--nova-accent-color)]">
              <Paperclip className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--fixed-white-100)] text-base leading-tight">Attach Media or Document</h3>
              <p className="text-[11px] text-[#8e93a0]">Select files to share in chat</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={handleClose}
            className="w-11 h-11 min-w-11 min-h-11 rounded-[10px] bg-[var(--bg-surface-2)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs & Device Upload */}
        <div className="px-3 py-2 bg-[var(--bg-app)] border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-[var(--bg-surface-2)] p-1 rounded-[10px] border border-[var(--border)]">
            <button
              onClick={() => setActiveTab('images')}
              data-testid="file-selection-tab-images"
              className={`flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-[8px] text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none cursor-pointer ${
                activeTab === 'images'
                  ? 'bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] shadow-md shadow-[var(--nova-accent-color)]/25'
                  : 'text-[var(--fixed-white-60)] hover:text-[var(--fixed-white-100)]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Photos ({SIMULATED_IMAGES.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              data-testid="file-selection-tab-documents"
              className={`flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-[8px] text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none cursor-pointer ${
                activeTab === 'documents'
                  ? 'bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] shadow-md shadow-[var(--nova-accent-color)]/25'
                  : 'text-[var(--fixed-white-60)] hover:text-[var(--fixed-white-100)]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Documents ({SIMULATED_DOCS.length})</span>
            </button>
          </div>

          {/* Hidden input for genuine file uploads */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"
            onChange={handleDeviceFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-testid="file-selection-browse-device" className="flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-[8px] bg-[var(--fixed-white-5)] hover:bg-[var(--nova-accent-color)]/20 border border-[var(--fixed-white-10)] hover:border-[var(--nova-accent-color)]/40 text-xs font-medium text-[var(--fixed-white-80)] hover:text-[var(--fixed-white-100)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer active:scale-95 motion-reduce:active:scale-100 shrink-0"
            title="Browse genuine file from device"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
            <span className="hidden sm:inline">Browse Device</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 space-y-3">
          {uploadError && (
            <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {uploadError}
            </p>
          )}
          {activeTab === 'images' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {SIMULATED_IMAGES.map((img) => {
                const isSelected = selectedImageIds.includes(img.id);
                return (
                  <button
                    type="button"
                    key={img.id}
                    data-testid={`file-image-option-${img.id}`}
                    aria-label={img.title}
                    onClick={() => toggleImageSelect(img.id)}
                    aria-pressed={isSelected}
                    className={`group relative block w-full rounded-[14px] overflow-hidden aspect-[4/3] border cursor-pointer transition-colors duration-150 motion-reduce:transition-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] ${
                      isSelected
                        ? 'border-[var(--nova-accent-color)] ring-2 ring-[var(--nova-accent-color)] shadow-lg shadow-[var(--nova-accent-color)]/30 scale-[0.98]'
                        : 'border-[var(--fixed-white-10)] hover:border-[var(--fixed-white-30)]'
                    }`}
                  >
                    <LazyMedia
                      src={getThumbnailUrl(img.url)}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200 motion-reduce:transition-none"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 flex flex-col justify-between">
                      <span className="flex items-center justify-end">
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors duration-150 motion-reduce:transition-none ${
                            isSelected
                              ? 'bg-[var(--nova-accent-color)] border-[var(--nova-accent-color)] text-[var(--fixed-white-100)] scale-110 shadow-sm'
                              : 'bg-black/40 border-[var(--fixed-white-40)] text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      </span>

                      <span className="flex flex-col">
                        <span className="text-[11px] font-semibold text-[var(--fixed-white-100)] truncate leading-tight">
                          {img.title}
                        </span>
                        <span className="text-[9.5px] text-[var(--fixed-white-70)] font-mono mt-0.5">
                          {img.size} • {img.dimensions}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {SIMULATED_DOCS.map((doc) => {
                const isSelected = selectedDocId === doc.id;
                return (
                  <button
                    type="button"
                    key={doc.id}
                    data-testid={`file-document-option-${doc.id}`}
                    aria-label={doc.name}
                    onClick={() => handleSelectDoc(doc.id)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center justify-between p-3 rounded-[10px] border text-left transition-colors duration-150 motion-reduce:transition-none cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] ${
                      isSelected
                        ? 'bg-[#221820] border-[var(--nova-accent-color)] ring-1 ring-[var(--nova-accent-color)]/60 shadow-md shadow-[var(--nova-accent-color)]/15'
                        : 'bg-[#181926]/90 hover:bg-[#1f2132] border-[var(--fixed-white-5)]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0 pr-2">
                      <span className="w-10 h-10 rounded-xl bg-[var(--fixed-white-5)] border border-[var(--fixed-white-10)] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-[var(--nova-accent-color)]" />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[var(--fixed-white-100)] truncate">
                            {doc.name}
                          </span>
                          {getDocTypeBadge(doc.type)}
                        </span>
                        <span className="text-[10.5px] text-[#868b98] mt-0.5">
                          {doc.size} • Modified {doc.date}
                        </span>
                      </span>
                    </span>

                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                        isSelected
                          ? 'bg-[var(--nova-accent-color)] border-[var(--nova-accent-color)] text-[var(--fixed-white-100)] scale-105'
                          : 'border-[var(--fixed-white-30)] text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer with Caption & Action Buttons */}
        <div className="px-3 py-3 bg-[var(--bg-surface)] border-t border-[var(--border)] flex flex-col gap-2 shrink-0 pb-[max(12px,env(safe-area-inset-bottom))]">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder="Add an optional message or caption..."
            className="w-full min-h-11 bg-[var(--bg-app)] border border-[var(--border)] focus:border-[var(--nova-accent-color)] rounded-[10px] px-3 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]/40 transition-colors"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] text-[#8e93a0] truncate">
              {selectedImageIds.length > 0 ? (
                <span className="text-[var(--nova-accent-color)] font-semibold">
                  {selectedImageIds.length} {selectedImageIds.length === 1 ? 'photo' : 'photos'} selected
                </span>
              ) : selectedDocId ? (
                <span className="text-[var(--nova-accent-color)] font-semibold">1 document selected</span>
              ) : (
                <span>No files selected</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleStage}
                disabled={!hasSelected}
                className="min-h-11 px-3 rounded-[8px] border border-[var(--fixed-white-10)] hover:border-[var(--fixed-white-20)] bg-[var(--fixed-white-5)] hover:bg-[var(--fixed-white-10)] text-[var(--fixed-white-100)] text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 motion-reduce:active:scale-100"
              >
                Attach
              </button>
              <button
                type="button"
                onClick={handleSend}
                disabled={!hasSelected}
                className="min-h-11 px-3 rounded-[8px] bg-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color, ff5d2b)] text-[var(--fixed-white-100)] text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none flex items-center gap-1.5 shadow-md shadow-[var(--nova-accent-color)]/20 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 motion-reduce:active:scale-100"
              >
                <span>Send</span>
                <Send className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
};
