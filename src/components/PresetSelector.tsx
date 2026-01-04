'use client';

import { useState, useEffect, useRef } from 'react';
import { PromptConfig, WatercolorPreset, ColorPalette } from '@/types';
import { loadWatercolorPresets, saveWatercolorPreset, deleteWatercolorPreset } from '@/lib/storage';

interface PresetSelectorProps {
  currentPrompts: PromptConfig[];
  currentColorPrompt?: string;
  currentColorPalette?: ColorPalette | null;
  onLoadPreset: (preset: {
    prompts: PromptConfig[];
    colorPrompt?: string;
    colorPalette?: ColorPalette;
  }) => void;
}

export function PresetSelector({ currentPrompts, currentColorPrompt, currentColorPalette, onLoadPreset }: PresetSelectorProps) {
  const [presets, setPresets] = useState<WatercolorPreset[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetDescription, setNewPresetDescription] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load presets on mount
  useEffect(() => {
    setPresets(loadWatercolorPresets());
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSavePreset = () => {
    if (!newPresetName.trim()) return;

    const now = new Date().toISOString();
    const newPreset: WatercolorPreset = {
      id: `preset_${Date.now()}`,
      name: newPresetName.trim(),
      description: newPresetDescription.trim() || undefined,
      createdAt: now,
      updatedAt: now,
      prompts: currentPrompts,
      colorPrompt: currentColorPrompt || undefined,
      colorPalette: currentColorPalette || undefined,
    };

    const updatedPresets = saveWatercolorPreset(newPreset);
    setPresets(updatedPresets);
    setNewPresetName('');
    setNewPresetDescription('');
    setShowSaveDialog(false);
  };

  const handleLoadPreset = (preset: WatercolorPreset) => {
    onLoadPreset({
      prompts: preset.prompts,
      colorPrompt: preset.colorPrompt,
      colorPalette: preset.colorPalette,
    });
    setIsOpen(false);
  };

  const handleDeletePreset = (e: React.MouseEvent, presetId: string) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this preset?')) {
      const updatedPresets = deleteWatercolorPreset(presetId);
      setPresets(updatedPresets);
    }
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
      <h2 className="font-semibold text-lg mb-3">Prompt Presets</h2>

      <div className="space-y-3">
        {/* Preset Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)] transition-colors flex items-center justify-between"
          >
            <span className="text-[var(--muted)]">
              {presets.length === 0 ? 'No saved presets' : 'Select a preset to load...'}
            </span>
            <svg
              className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isOpen && presets.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-[var(--card)] border border-[var(--border)] rounded-md shadow-lg max-h-60 overflow-y-auto">
              {presets.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => handleLoadPreset(preset)}
                  className="px-3 py-2 hover:bg-[var(--background)] cursor-pointer border-b border-[var(--border)] last:border-b-0 group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{preset.name}</div>
                      {preset.description && (
                        <div className="text-xs text-[var(--muted)] truncate">{preset.description}</div>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-[var(--muted)]">
                          {formatDate(preset.updatedAt)}
                        </span>
                        {(preset.colorPrompt || preset.colorPalette) && (
                          <span className="text-xs px-1.5 py-0.5 bg-[var(--primary)]/10 text-[var(--primary)] rounded">
                            colors
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleDeletePreset(e, preset.id)}
                      className="ml-2 p-1 text-[var(--muted)] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete preset"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Save Button */}
        <button
          onClick={() => setShowSaveDialog(true)}
          className="w-full py-2 px-4 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
            />
          </svg>
          Save Current Settings
        </button>
      </div>

      {/* Save Dialog */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 w-full max-w-md mx-4 shadow-xl">
            <h3 className="text-lg font-semibold mb-4">Save Preset</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="e.g., Sunset Watercolors"
                  className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description (optional)</label>
                <textarea
                  value={newPresetDescription}
                  onChange={(e) => setNewPresetDescription(e.target.value)}
                  placeholder="Warm tones with soft edges..."
                  className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)] resize-none"
                  rows={2}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowSaveDialog(false);
                  setNewPresetName('');
                  setNewPresetDescription('');
                }}
                className="flex-1 py-2 px-4 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePreset}
                disabled={!newPresetName.trim()}
                className={`flex-1 py-2 px-4 text-sm rounded-md transition-colors ${
                  newPresetName.trim()
                    ? 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]'
                    : 'bg-[var(--border)] text-[var(--muted)] cursor-not-allowed'
                }`}
              >
                Save Preset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
