'use client';

import { GeneratedImage } from '@/types';

interface ImageCardProps {
  image: GeneratedImage;
  stageNumber: number;
  onRerun: (id: number) => void;
  onEditPrompt: (id: number) => void;
  onImageClick: (image: GeneratedImage) => void;
  isProcessing: boolean;
}

export function ImageCard({ image, stageNumber, onRerun, onEditPrompt, onImageClick, isProcessing }: ImageCardProps) {
  const handleDownload = () => {
    if (!image.imageData) return;

    const link = document.createElement('a');
    link.href = `data:image/png;base64,${image.imageData}`;
    link.download = `${image.name.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.click();
  };

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <div>
          <h3 className="font-medium text-sm">{image.name}</h3>
          <span className="text-xs text-[var(--muted)]">Stage {stageNumber}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onEditPrompt(image.id)}
            className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
            title="Edit prompt"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>
          <button
            onClick={() => onRerun(image.id)}
            disabled={isProcessing}
            className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors disabled:opacity-50"
            title="Rerun this stage"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Image area */}
      <div className="aspect-square relative bg-[var(--background)]" onClick={() => image.imageData && !image.isLoading && onImageClick(image)} style={{ cursor: image.imageData && !image.isLoading ? "pointer" : "default" }}>
        {image.isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <svg
                className="w-8 h-8 animate-spin text-[var(--primary)]"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="text-sm text-[var(--muted)]">Generating...</span>
            </div>
          </div>
        ) : image.error ? (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="text-center">
              <svg
                className="w-8 h-8 mx-auto mb-2 text-[var(--destructive)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <p className="text-sm text-[var(--destructive)]">{image.error}</p>
            </div>
          </div>
        ) : image.imageData ? (
          <img
            src={`data:image/png;base64,${image.imageData}`}
            alt={image.name}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm text-[var(--muted)]">Waiting...</span>
          </div>
        )}
      </div>

      {/* Footer with download button */}
      {image.imageData && !image.isLoading && (
        <div className="px-4 py-2 border-t border-[var(--border)]">
          <button
            onClick={handleDownload}
            className="w-full py-1.5 text-sm text-[var(--primary)] hover:text-[var(--primary-hover)] transition-colors"
          >
            Download
          </button>
        </div>
      )}
    </div>
  );
}
