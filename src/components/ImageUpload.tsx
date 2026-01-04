'use client';

import { useCallback, useState } from 'react';

interface ImageUploadProps {
  onImageSelect: (imageData: string, mimeType: string, fileName: string, dimensions?: { width: number; height: number }) => void;
  currentImage: string | null;
  fileName: string | null;
}

export function ImageUpload({ onImageSelect, currentImage, fileName }: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isPasting, setIsPasting] = useState(false);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        // Remove the data:image/xxx;base64, prefix
        const base64Data = result.split(',')[1];

        // Get image dimensions
        const img = new Image();
        img.onload = () => {
          onImageSelect(base64Data, file.type, file.name, {
            width: img.naturalWidth,
            height: img.naturalHeight,
          });
        };
        img.onerror = () => {
          // Fallback without dimensions
          onImageSelect(base64Data, file.type, file.name);
        };
        img.src = result;
      };
      reader.readAsDataURL(file);
    },
    [onImageSelect]
  );

  const handlePaste = useCallback(async () => {
    setIsPasting(true);
    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imageType = item.types.find(type => type.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const file = new File([blob], `pasted-image.${imageType.split('/')[1]}`, { type: imageType });
          handleFile(file);
          return;
        }
      }
      alert('No image found in clipboard');
    } catch (err) {
      // Fallback: try to read as text (might be a data URL)
      try {
        const text = await navigator.clipboard.readText();
        if (text.startsWith('data:image/')) {
          const [header, base64Data] = text.split(',');
          const mimeType = header.match(/data:(image\/[^;]+)/)?.[1] || 'image/png';
          // Get dimensions from data URL
          const img = new Image();
          img.onload = () => {
            onImageSelect(base64Data, mimeType, 'pasted-image.png', {
              width: img.naturalWidth,
              height: img.naturalHeight,
            });
            setIsPasting(false);
          };
          img.onerror = () => {
            onImageSelect(base64Data, mimeType, 'pasted-image.png');
            setIsPasting(false);
          };
          img.src = text;
          return;
        }
      } catch {
        // Ignore text paste errors
      }
      console.error('Paste error:', err);
      alert('Could not read image from clipboard. Make sure you have copied an image.');
      setIsPasting(false);
    }
  }, [handleFile, onImageSelect]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  return (
    <div className="w-full">
      <label
        className={`
          relative flex flex-col items-center justify-center w-full h-64
          border-2 border-dashed rounded-lg cursor-pointer
          transition-colors duration-200
          ${isDragging
            ? 'border-[var(--primary)] bg-[var(--primary)]/10'
            : 'border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--card)]'
          }
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {currentImage ? (
          <div className="relative w-full h-full p-4">
            <img
              src={`data:image/jpeg;base64,${currentImage}`}
              alt="Reference"
              className="w-full h-full object-contain rounded"
            />
            <div className="absolute bottom-2 left-2 right-2 bg-black/60 text-white text-sm px-2 py-1 rounded truncate">
              {fileName}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <svg
              className="w-10 h-10 mb-3 text-[var(--muted)]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="mb-2 text-sm text-[var(--muted)]">
              <span className="font-semibold">Click to upload</span> or drag and drop
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handlePaste();
              }}
              disabled={isPasting}
              className="mb-2 px-3 py-1.5 text-sm bg-[var(--primary)] text-white rounded-md hover:bg-[var(--primary-hover)] transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              {isPasting ? 'Pasting...' : 'Paste from Clipboard'}
            </button>
            <p className="text-xs text-[var(--muted)]">PNG, JPG, WEBP (MAX. 10MB)</p>
          </div>
        )}
        <input
          type="file"
          className="hidden"
          accept="image/*"
          onChange={handleInputChange}
        />
      </label>
    </div>
  );
}
