'use client';

import { useState } from 'react';
import { ColorPalette } from '@/types';

interface ColorPalettePanelProps {
  palette: ColorPalette | null;
  onPaletteChange: (palette: ColorPalette | null) => void;
  colorReferenceImage: string | null;
  colorReferenceMimeType: string | null;
}

export function ColorPalettePanel({
  palette,
  onPaletteChange,
  colorReferenceImage,
  colorReferenceMimeType,
}: ColorPalettePanelProps) {
  const [palettePrompt, setPalettePrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateFromPrompt = async () => {
    if (!palettePrompt.trim()) return;

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/palette', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: palettePrompt }),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to generate palette');
      }

      onPaletteChange(result.palette);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate palette');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateFromImage = async () => {
    if (!colorReferenceImage || !colorReferenceMimeType) return;

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/palette', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImage: colorReferenceImage,
          referenceMimeType: colorReferenceMimeType,
        }),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to generate palette');
      }

      onPaletteChange(result.palette);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate palette');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClear = () => {
    onPaletteChange(null);
    setError(null);
  };

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-lg">Color Palette</h2>
        {palette && (
          <button
            onClick={handleClear}
            className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Display current palette */}
      {palette && (
        <div className="space-y-2">
          <div className="flex gap-1">
            {palette.colors.map((color, idx) => (
              <div
                key={idx}
                className="flex-1 aspect-square rounded-md border border-[var(--border)] relative group"
                style={{ backgroundColor: color.hex }}
                title={`${color.name} (${color.role})`}
              >
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 rounded-md">
                  <span className="text-white text-xs font-mono">{color.hex}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="text-xs text-[var(--muted)] space-y-1">
            {palette.colors.map((color, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-sm border border-[var(--border)]"
                  style={{ backgroundColor: color.hex }}
                />
                <span className="font-medium">{color.role}:</span>
                <span>{color.name}</span>
                <span className="font-mono text-[10px]">{color.hex}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Generate from prompt */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">Generate from description</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={palettePrompt}
            onChange={(e) => setPalettePrompt(e.target.value)}
            placeholder="e.g., Autumn forest, ocean sunset..."
            className="flex-1 py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
            disabled={isGenerating}
          />
          <button
            onClick={handleGenerateFromPrompt}
            disabled={isGenerating || !palettePrompt.trim()}
            className="py-2 px-3 text-sm bg-[var(--primary)] text-white rounded-md hover:bg-[var(--primary-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? '...' : 'Generate'}
          </button>
        </div>
      </div>

      {/* Generate from color reference image */}
      {colorReferenceImage && (
        <div>
          <button
            onClick={handleGenerateFromImage}
            disabled={isGenerating}
            className="w-full py-2 px-4 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
              />
            </svg>
            {isGenerating ? 'Extracting...' : 'Extract from Color Reference'}
          </button>
        </div>
      )}

      {/* Error display */}
      {error && (
        <p className="text-xs text-[var(--destructive)]">{error}</p>
      )}
    </div>
  );
}
