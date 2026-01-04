'use client';

import { useEffect, useCallback, useState, useRef } from 'react';

interface ImageModalProps {
  imageData: string;
  title: string;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  showNavigation?: boolean;
  referenceImage?: string;
  referenceMimeType?: string;
}

export function ImageModal({
  imageData,
  title,
  onClose,
  onPrev,
  onNext,
  showNavigation = false,
  referenceImage,
  referenceMimeType = 'image/jpeg',
}: ImageModalProps) {
  const [showPip, setShowPip] = useState(true);
  const [pipScale, setPipScale] = useState<1 | 2 | 3>(1); // 1x, 2x, 3x size
  const [pipPosition, setPipPosition] = useState({ x: 16, y: 16 }); // bottom-left offset from image container
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, pipX: 0, pipY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // PiP base dimensions
  const PIP_BASE_WIDTH = 150;
  const PIP_BASE_HEIGHT = 100;
  const pipWidth = PIP_BASE_WIDTH * pipScale;
  const pipHeight = PIP_BASE_HEIGHT * pipScale;

  const cyclePipSize = () => {
    setPipScale((prev) => (prev === 3 ? 1 : ((prev + 1) as 1 | 2 | 3)));
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${imageData}`;
    link.download = `${title.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.click();
  };

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
      if (e.key === 'r' || e.key === 'R') setShowPip((prev) => !prev);
      // Size controls: +/= to increase, - to decrease
      if ((e.key === '+' || e.key === '=') && showPip) {
        setPipScale((prev) => (prev === 3 ? 3 : ((prev + 1) as 1 | 2 | 3)));
      }
      if (e.key === '-' && showPip) {
        setPipScale((prev) => (prev === 1 ? 1 : ((prev - 1) as 1 | 2 | 3)));
      }
    },
    [onClose, onPrev, onNext, showPip]
  );

  // Handle mouse move for dragging
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;

      const container = containerRef.current.getBoundingClientRect();
      const newX = e.clientX - dragStartRef.current.x + dragStartRef.current.pipX;
      const newY = e.clientY - dragStartRef.current.y + dragStartRef.current.pipY;

      // Constrain to container bounds based on current pip size
      const maxX = container.width - pipWidth - 10;
      const maxY = container.height - pipHeight - 10;

      setPipPosition({
        x: Math.max(8, Math.min(newX, maxX)),
        y: Math.max(8, Math.min(newY, maxY)),
      });
    },
    [isDragging, pipWidth, pipHeight]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handlePipMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      pipX: pipPosition.x,
      pipY: pipPosition.y,
    };
  };

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.overflow = '';
    };
  }, [handleKeyDown, isDragging, handleMouseMove, handleMouseUp]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
      onClick={onClose}
    >
      {/* Previous Button - outside modal */}
      {showNavigation && onPrev && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
          }}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors"
          title="Previous (←)"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* Next Button - outside modal */}
      {showNavigation && onNext && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNext();
          }}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors"
          title="Next (→)"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* Modal content */}
      <div
        className="relative max-w-[85vw] max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[var(--card)] rounded-t-lg border-b border-[var(--border)]">
          <h3 className="font-medium">{title}</h3>
          <div className="flex items-center gap-2">
            {/* Toggle PiP button */}
            {referenceImage && (
              <button
                onClick={() => setShowPip((prev) => !prev)}
                className={`p-1.5 rounded-md transition-colors ${
                  showPip
                    ? 'bg-[var(--primary)]/20 text-[var(--primary)]'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                }`}
                title={showPip ? 'Hide reference (R)' : 'Show reference (R)'}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </button>
            )}
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-[var(--primary)] text-white rounded-md hover:bg-[var(--primary-hover)] transition-colors"
              title="Download image"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Download
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              title="Close (Esc)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Image Container */}
        <div ref={containerRef} className="relative bg-[var(--card)] rounded-b-lg overflow-hidden">
          {/* Main Image */}
          <img
            src={`data:image/png;base64,${imageData}`}
            alt={title}
            className="max-w-[85vw] max-h-[calc(90vh-60px)] object-contain"
          />

          {/* Picture-in-Picture Reference Image */}
          {referenceImage && showPip && (
            <div
              className={`absolute z-30 shadow-lg rounded-md overflow-hidden border-2 border-white/40 transition-all ${
                isDragging ? 'cursor-grabbing opacity-90' : 'cursor-grab'
              }`}
              style={{
                left: pipPosition.x,
                bottom: pipPosition.y,
                width: pipWidth,
                height: pipHeight,
              }}
              onMouseDown={handlePipMouseDown}
              onDoubleClick={(e) => {
                e.stopPropagation();
                cyclePipSize();
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={`data:${referenceMimeType};base64,${referenceImage}`}
                alt="Reference"
                className="w-full h-full object-cover"
                draggable={false}
              />
              {/* Size indicator badge */}
              <div className="absolute top-1 right-1 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded font-medium">
                {pipScale}x
              </div>
              {/* Hint overlay */}
              <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-end justify-center pb-1">
                <span className="text-white text-xs opacity-0 hover:opacity-100 transition-opacity bg-black/60 px-2 py-0.5 rounded">
                  Drag | Double-click to resize | +/-
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
