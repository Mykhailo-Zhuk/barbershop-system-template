'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Link2, Trash2, Upload } from 'lucide-react';
import { SALON_CONFIG } from '@/config/salon.config';
import { compressImageToDataUrl, isSafeImageUrl } from '@/lib/media/image-utils';

interface ReferencePhotoPickerProps {
  value: string;
  onChange: (nextUrl: string) => void;
}

export function ReferencePhotoPicker({ value, onChange }: ReferencePhotoPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [error, setError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setIsProcessing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onChange(dataUrl);
      setShowUrlInput(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося завантажити фото.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    void handleFile(droppedFile);
  };

  const handleApplyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setShowUrlInput(false);
      return;
    }
    if (!isSafeImageUrl(trimmed)) {
      setError('Введіть коректне посилання, що починається з https:// або /.');
      return;
    }
    setError('');
    onChange(trimmed);
    setUrlDraft('');
    setShowUrlInput(false);
  };

  const safePreview = value && isSafeImageUrl(value) ? value : '';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="ws-label m-0">Фото-референс бажаної зачіски (опціонально)</span>
        <button
          type="button"
          onClick={() => {
            setShowUrlInput((prev) => !prev);
            setUrlDraft(safePreview.startsWith('data:') ? '' : safePreview);
            setError('');
          }}
          className="inline-flex items-center gap-1.5 text-sm bg-transparent border-0 cursor-pointer"
          style={{ color: 'var(--p-action)', fontFamily: 'var(--font-text)', fontWeight: 500, minHeight: 40, padding: '4px 8px' }}
        >
          <Link2 size={15} aria-hidden="true" />
          <span>{showUrlInput ? 'Сховати поле посилання' : 'Або вставити посилання'}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        id="p-ref-file"
        type="file"
        accept="image/*"
        className="hidden"
        aria-hidden="true"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
        }}
      />

      {safePreview ? (
        <div
          className="ws-card flex flex-col sm:flex-row gap-4 items-start sm:items-center"
          style={{ padding: 14 }}
        >
          <div
            style={{
              width: 140,
              aspectRatio: '4 / 3',
              overflow: 'hidden',
              flexShrink: 0,
              border: '1px solid rgba(34, 38, 31, 0.14)',
              background: 'var(--p-surface)',
            }}
          >
            <img
              src={safePreview}
              alt="Обраний фото-референс для майстра"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <p className="m-0 text-sm font-medium">Фото-референс додано до паспорта</p>
            <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
              Майстер побачить це зображення на своєму екрані перед початком стрижки.
            </p>
            <div className="flex flex-wrap gap-2 mt-1">
              <button
                type="button"
                className="ws-btn ws-btn--secondary"
                style={{ minHeight: 42, padding: '0 14px', fontSize: 14 }}
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
              >
                <Upload size={15} aria-hidden="true" />
                <span>{isProcessing ? 'Обробка...' : 'Замінити фото'}</span>
              </button>
              <button
                type="button"
                className="ws-btn ws-btn--danger"
                style={{ minHeight: 42, padding: '0 14px', fontSize: 14 }}
                onClick={() => {
                  onChange('');
                  setError('');
                }}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Видалити</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          aria-label="Завантажити фото-референс із пристрою"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          style={{
            border: isDragging
              ? '2px dashed var(--p-action)'
              : '1px dashed rgba(34, 38, 31, 0.35)',
            background: isDragging ? 'rgba(46, 91, 68, 0.08)' : 'var(--p-bg)',
            padding: '24px 20px',
            borderRadius: 2,
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 8,
            transition: 'border-color 160ms ease, background-color 160ms ease',
          }}
        >
          <ImagePlus size={26} style={{ color: 'var(--p-action)' }} aria-hidden="true" />
          <p className="m-0 text-base font-medium">
            {isProcessing ? 'Стискаємо та готуємо фото...' : 'Завантажити фото з телефону або перетягнути сюди'}
          </p>
          <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
            JPG, PNG або WebP до 10 МБ · автоматично оптимізується для швидкого перегляду майстром
          </p>
        </div>
      )}

      {showUrlInput ? (
        <div className="flex flex-col sm:flex-row gap-2">
          <label className="sr-only" htmlFor="p-ref-url">
            Посилання на фото-референс
          </label>
          <input
            id="p-ref-url"
            type="text"
            className="ws-input"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://... або /assets/img/..."
          />
          <button
            type="button"
            className="ws-btn ws-btn--secondary shrink-0"
            onClick={handleApplyUrl}
          >
            Застосувати
          </button>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="m-0 text-sm" style={{ color: '#8f261e' }}>
          {error}
        </p>
      ) : null}

      <div>
        <p className="m-0 mb-2 text-xs" style={{ color: 'var(--p-muted)' }}>
          Або швидко оберіть приклад із галереї салону:
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SALON_CONFIG.galleryWorks.map((work) => {
            const selected = safePreview === work.photoUrl;
            return (
              <button
                key={work.id}
                type="button"
                onClick={() => {
                  onChange(work.photoUrl);
                  setError('');
                }}
                aria-pressed={selected}
                style={{
                  padding: 4,
                  background: 'var(--p-bg)',
                  border: selected
                    ? '2px solid var(--p-action)'
                    : '1px solid rgba(34, 38, 31, 0.18)',
                  borderRadius: 2,
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ width: '100%', aspectRatio: '4 / 3', overflow: 'hidden' }}>
                  <img
                    src={work.photoUrl}
                    alt={work.title}
                    loading="lazy"
                    decoding="async"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <span
                  style={{
                    fontSize: 12,
                    lineHeight: 1.25,
                    color: 'var(--p-ink)',
                    fontFamily: 'var(--font-text)',
                    padding: '2px 2px 0',
                  }}
                >
                  {work.styleTag}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
