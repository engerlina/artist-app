'use client';

import { useState, useEffect } from 'react';
import { WatercolorPreset, StyleTransferPreset, PromptConfig, StyleTransferPromptConfig, ColorPalette, ColorEntry } from '@/types';
import {
  loadWatercolorPresets,
  saveWatercolorPreset,
  deleteWatercolorPreset,
  loadStyleTransferPresets,
  saveStyleTransferPreset,
  deleteStyleTransferPreset,
} from '@/lib/storage';

type PresetType = 'watercolor' | 'style-transfer';

export function PresetManager() {
  const [activeType, setActiveType] = useState<PresetType>('watercolor');
  const [watercolorPresets, setWatercolorPresets] = useState<WatercolorPreset[]>([]);
  const [styleTransferPresets, setStyleTransferPresets] = useState<StyleTransferPreset[]>([]);
  const [expandedPresetId, setExpandedPresetId] = useState<string | null>(null);
  const [editingPreset, setEditingPreset] = useState<WatercolorPreset | StyleTransferPreset | null>(null);

  // Load presets on mount
  useEffect(() => {
    setWatercolorPresets(loadWatercolorPresets());
    setStyleTransferPresets(loadStyleTransferPresets());
  }, []);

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

  const handleDeleteWatercolor = (presetId: string) => {
    if (confirm('Are you sure you want to delete this preset?')) {
      const updated = deleteWatercolorPreset(presetId);
      setWatercolorPresets(updated);
      if (expandedPresetId === presetId) setExpandedPresetId(null);
    }
  };

  const handleDeleteStyleTransfer = (presetId: string) => {
    if (confirm('Are you sure you want to delete this preset?')) {
      const updated = deleteStyleTransferPreset(presetId);
      setStyleTransferPresets(updated);
      if (expandedPresetId === presetId) setExpandedPresetId(null);
    }
  };

  const handleSaveWatercolorEdit = (preset: WatercolorPreset) => {
    const updated = saveWatercolorPreset(preset);
    setWatercolorPresets(updated);
    setEditingPreset(null);
  };

  const handleSaveStyleTransferEdit = (preset: StyleTransferPreset) => {
    const updated = saveStyleTransferPreset(preset);
    setStyleTransferPresets(updated);
    setEditingPreset(null);
  };

  // Export single preset as JSON
  const handleExportPreset = (preset: WatercolorPreset | StyleTransferPreset, type: PresetType) => {
    const dataStr = JSON.stringify(preset, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = preset.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    link.download = `${type}-preset-${safeName}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Export all presets of current type as JSON
  const handleExportAll = () => {
    const presets = activeType === 'watercolor' ? watercolorPresets : styleTransferPresets;
    if (presets.length === 0) return;

    const exportData = {
      type: activeType,
      exportedAt: new Date().toISOString(),
      version: '1.0',
      presets,
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `marcos-${activeType}-presets-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Import presets from JSON file
  const handleImportPresets = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);

        // Check if it's a single preset or a collection
        if (data.presets && Array.isArray(data.presets)) {
          // Collection of presets
          const importType = data.type as PresetType;
          if (importType !== activeType) {
            alert(`This file contains ${importType} presets. Please switch to the ${importType} tab to import them.`);
            return;
          }

          let imported = 0;
          data.presets.forEach((preset: WatercolorPreset | StyleTransferPreset) => {
            // Generate new ID to avoid conflicts
            const newPreset = {
              ...preset,
              id: `preset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

            if (activeType === 'watercolor') {
              const updated = saveWatercolorPreset(newPreset as WatercolorPreset);
              setWatercolorPresets(updated);
            } else {
              const updated = saveStyleTransferPreset(newPreset as StyleTransferPreset);
              setStyleTransferPresets(updated);
            }
            imported++;
          });

          alert(`Successfully imported ${imported} preset(s).`);
        } else if (data.prompts || data.promptConfig) {
          // Single preset
          const isWatercolor = !!data.prompts;
          if ((isWatercolor && activeType !== 'watercolor') || (!isWatercolor && activeType !== 'style-transfer')) {
            alert(`This file contains a ${isWatercolor ? 'watercolor' : 'style-transfer'} preset. Please switch to the correct tab to import it.`);
            return;
          }

          const newPreset = {
            ...data,
            id: `preset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          if (activeType === 'watercolor') {
            const updated = saveWatercolorPreset(newPreset as WatercolorPreset);
            setWatercolorPresets(updated);
          } else {
            const updated = saveStyleTransferPreset(newPreset as StyleTransferPreset);
            setStyleTransferPresets(updated);
          }

          alert(`Successfully imported preset "${data.name}".`);
        } else {
          alert('Invalid preset file format.');
        }
      } catch {
        alert('Failed to parse JSON file. Please ensure it is a valid preset file.');
      }

      // Reset input
      event.target.value = '';
    };
    reader.readAsText(file);
  };

  const currentPresets = activeType === 'watercolor' ? watercolorPresets : styleTransferPresets;

  return (
    <div className="space-y-6">
      {/* Type Tabs and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex gap-2 border-b border-[var(--border)] sm:border-b-0">
          <button
            onClick={() => setActiveType('watercolor')}
            className={`px-4 py-2 text-sm font-medium border-b-2 sm:border-b-0 sm:rounded-md transition-colors -mb-px sm:mb-0 ${
              activeType === 'watercolor'
                ? 'border-[var(--primary)] text-[var(--primary)] sm:bg-[var(--primary)]/10'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)] sm:hover:bg-[var(--background)]'
            }`}
          >
            Watercolor Presets ({watercolorPresets.length})
          </button>
          <button
            onClick={() => setActiveType('style-transfer')}
            className={`px-4 py-2 text-sm font-medium border-b-2 sm:border-b-0 sm:rounded-md transition-colors -mb-px sm:mb-0 ${
              activeType === 'style-transfer'
                ? 'border-[var(--primary)] text-[var(--primary)] sm:bg-[var(--primary)]/10'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)] sm:hover:bg-[var(--background)]'
            }`}
          >
            Style Transfer Presets ({styleTransferPresets.length})
          </button>
        </div>

        {/* Import/Export Actions */}
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 px-3 py-2 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors cursor-pointer">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Import
            <input
              type="file"
              accept=".json"
              onChange={handleImportPresets}
              className="hidden"
            />
          </label>
          <button
            onClick={handleExportAll}
            disabled={currentPresets.length === 0}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export All
          </button>
        </div>
      </div>

      {/* Empty State */}
      {currentPresets.length === 0 && (
        <div className="text-center py-12 text-[var(--muted)]">
          <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
          <p className="text-lg font-medium">No {activeType === 'watercolor' ? 'Watercolor' : 'Style Transfer'} Presets</p>
          <p className="text-sm mt-1">
            Save presets from the {activeType === 'watercolor' ? 'Watercolor Stages' : 'Style Transfer'} tab to see them here.
          </p>
        </div>
      )}

      {/* Watercolor Presets List */}
      {activeType === 'watercolor' && watercolorPresets.length > 0 && (
        <div className="space-y-4">
          {watercolorPresets.map((preset) => (
            <div
              key={preset.id}
              className="bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden"
            >
              {/* Preset Header */}
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-[var(--background)] transition-colors"
                onClick={() => setExpandedPresetId(expandedPresetId === preset.id ? null : preset.id)}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{preset.name}</h3>
                    {(preset.colorPrompt || preset.colorPalette) && (
                      <span className="text-xs px-1.5 py-0.5 bg-[var(--primary)]/10 text-[var(--primary)] rounded">
                        colors
                      </span>
                    )}
                  </div>
                  {preset.description && (
                    <p className="text-sm text-[var(--muted)] mt-0.5">{preset.description}</p>
                  )}
                  <p className="text-xs text-[var(--muted)] mt-1">
                    Created: {formatDate(preset.createdAt)}
                    {preset.updatedAt !== preset.createdAt && ` • Updated: ${formatDate(preset.updatedAt)}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExportPreset(preset, 'watercolor');
                    }}
                    className="p-2 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--background)] rounded transition-colors"
                    title="Export preset"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingPreset(preset);
                    }}
                    className="p-2 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--background)] rounded transition-colors"
                    title="Edit preset"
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
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteWatercolor(preset.id);
                    }}
                    className="p-2 text-[var(--muted)] hover:text-red-500 hover:bg-[var(--background)] rounded transition-colors"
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
                  <svg
                    className={`w-5 h-5 text-[var(--muted)] transition-transform ${
                      expandedPresetId === preset.id ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              {/* Expanded Content - Stages & Colors */}
              {expandedPresetId === preset.id && (
                <div className="border-t border-[var(--border)] p-4 space-y-4">
                  {/* Color Settings */}
                  <div className="bg-[var(--background)] border border-[var(--border)] rounded-md p-4 space-y-3">
                    <h4 className="text-sm font-medium">Color Settings</h4>
                    <div>
                      <label className="text-xs text-[var(--muted)] block mb-1">Color Guidance</label>
                      {preset.colorPrompt ? (
                        <p className="text-sm">{preset.colorPrompt}</p>
                      ) : (
                        <p className="text-sm text-[var(--muted)] italic">No color guidance set</p>
                      )}
                    </div>
                    {preset.colorPalette ? (
                      <div>
                        <label className="text-xs text-[var(--muted)] block mb-2">Color Palette</label>
                        <div className="flex gap-2 flex-wrap">
                          {preset.colorPalette.colors.map((color, idx) => (
                            <div key={idx} className="flex items-center gap-2 bg-[var(--card)] px-2 py-1 rounded border border-[var(--border)]">
                              <div
                                className="w-4 h-4 rounded-full border border-[var(--border)]"
                                style={{ backgroundColor: color.hex }}
                              />
                              <span className="text-xs">{color.name}</span>
                              <span className="text-xs text-[var(--muted)]">({color.role})</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label className="text-xs text-[var(--muted)] block mb-1">Color Palette</label>
                        <p className="text-sm text-[var(--muted)] italic">No color palette set</p>
                      </div>
                    )}
                  </div>

                  {/* Stages */}
                  <h4 className="text-sm font-medium text-[var(--muted)]">Stages ({preset.prompts.length})</h4>
                  {preset.prompts.map((prompt, index) => (
                    <div
                      key={prompt.id}
                      className="bg-[var(--background)] border border-[var(--border)] rounded-md p-4"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <span className="text-xs text-[var(--muted)]">Stage {index + 1}</span>
                          <h5 className="font-medium">{prompt.name}</h5>
                          <p className="text-sm text-[var(--muted)]">{prompt.description}</p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <label className="text-xs text-[var(--muted)] block mb-1">Prompt</label>
                        <pre className="text-xs bg-[var(--card)] p-3 rounded border border-[var(--border)] whitespace-pre-wrap overflow-x-auto max-h-40 overflow-y-auto">
                          {prompt.prompt}
                        </pre>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Style Transfer Presets List */}
      {activeType === 'style-transfer' && styleTransferPresets.length > 0 && (
        <div className="space-y-4">
          {styleTransferPresets.map((preset) => (
            <div
              key={preset.id}
              className="bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden"
            >
              {/* Preset Header */}
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-[var(--background)] transition-colors"
                onClick={() => setExpandedPresetId(expandedPresetId === preset.id ? null : preset.id)}
              >
                <div className="flex-1">
                  <h3 className="font-medium">{preset.name}</h3>
                  {preset.description && (
                    <p className="text-sm text-[var(--muted)] mt-0.5">{preset.description}</p>
                  )}
                  <p className="text-xs text-[var(--muted)] mt-1">
                    Created: {formatDate(preset.createdAt)}
                    {preset.updatedAt !== preset.createdAt && ` • Updated: ${formatDate(preset.updatedAt)}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExportPreset(preset, 'style-transfer');
                    }}
                    className="p-2 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--background)] rounded transition-colors"
                    title="Export preset"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingPreset(preset);
                    }}
                    className="p-2 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--background)] rounded transition-colors"
                    title="Edit preset"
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
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteStyleTransfer(preset.id);
                    }}
                    className="p-2 text-[var(--muted)] hover:text-red-500 hover:bg-[var(--background)] rounded transition-colors"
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
                  <svg
                    className={`w-5 h-5 text-[var(--muted)] transition-transform ${
                      expandedPresetId === preset.id ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              {/* Expanded Content - Prompt Config */}
              {expandedPresetId === preset.id && (
                <div className="border-t border-[var(--border)] p-4 space-y-4">
                  <div className="bg-[var(--background)] border border-[var(--border)] rounded-md p-4">
                    <label className="text-xs text-[var(--muted)] block mb-1">System Prompt</label>
                    <pre className="text-xs bg-[var(--card)] p-3 rounded border border-[var(--border)] whitespace-pre-wrap overflow-x-auto max-h-40 overflow-y-auto">
                      {preset.promptConfig.systemPrompt}
                    </pre>
                  </div>
                  <div className="bg-[var(--background)] border border-[var(--border)] rounded-md p-4">
                    <label className="text-xs text-[var(--muted)] block mb-1">Style Image Guidance</label>
                    <pre className="text-xs bg-[var(--card)] p-3 rounded border border-[var(--border)] whitespace-pre-wrap overflow-x-auto max-h-40 overflow-y-auto">
                      {preset.promptConfig.styleImageGuidance}
                    </pre>
                  </div>
                  <div className="bg-[var(--background)] border border-[var(--border)] rounded-md p-4">
                    <label className="text-xs text-[var(--muted)] block mb-1">Variation Hint</label>
                    <pre className="text-xs bg-[var(--card)] p-3 rounded border border-[var(--border)] whitespace-pre-wrap overflow-x-auto max-h-40 overflow-y-auto">
                      {preset.promptConfig.variationHint}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editingPreset && (
        <EditPresetModal
          preset={editingPreset}
          type={activeType}
          onSave={(updated) => {
            if (activeType === 'watercolor') {
              handleSaveWatercolorEdit(updated as WatercolorPreset);
            } else {
              handleSaveStyleTransferEdit(updated as StyleTransferPreset);
            }
          }}
          onClose={() => setEditingPreset(null)}
        />
      )}
    </div>
  );
}

// Edit Modal Component
interface EditPresetModalProps {
  preset: WatercolorPreset | StyleTransferPreset;
  type: PresetType;
  onSave: (preset: WatercolorPreset | StyleTransferPreset) => void;
  onClose: () => void;
}

function EditPresetModal({ preset, type, onSave, onClose }: EditPresetModalProps) {
  const [editedPreset, setEditedPreset] = useState(preset);

  const isWatercolor = type === 'watercolor';
  const watercolorPreset = isWatercolor ? (editedPreset as WatercolorPreset) : null;
  const styleTransferPreset = !isWatercolor ? (editedPreset as StyleTransferPreset) : null;

  const updatePrompt = (index: number, field: keyof PromptConfig, value: string | number) => {
    if (!watercolorPreset) return;
    const newPrompts = [...watercolorPreset.prompts];
    newPrompts[index] = { ...newPrompts[index], [field]: value };
    setEditedPreset({ ...watercolorPreset, prompts: newPrompts });
  };

  const updateStyleTransferConfig = (field: keyof StyleTransferPromptConfig, value: string) => {
    if (!styleTransferPreset) return;
    setEditedPreset({
      ...styleTransferPreset,
      promptConfig: { ...styleTransferPreset.promptConfig, [field]: value },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-[var(--card)] border border-[var(--border)] rounded-lg w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="text-lg font-semibold">Edit Preset</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-[var(--background)] rounded transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Name & Description */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input
                type="text"
                value={editedPreset.name}
                onChange={(e) => setEditedPreset({ ...editedPreset, name: e.target.value })}
                className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <input
                type="text"
                value={editedPreset.description || ''}
                onChange={(e) => setEditedPreset({ ...editedPreset, description: e.target.value || undefined })}
                placeholder="Optional description"
                className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
              />
            </div>
          </div>

          {/* Watercolor Color Settings */}
          {watercolorPreset && (
            <div className="space-y-4">
              <h3 className="font-medium">Color Settings</h3>
              <div className="bg-[var(--background)] border border-[var(--border)] rounded-md p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Color Guidance</label>
                  <textarea
                    value={watercolorPreset.colorPrompt || ''}
                    onChange={(e) => setEditedPreset({ ...watercolorPreset, colorPrompt: e.target.value || undefined })}
                    placeholder="e.g., Warm sunset tones, muted earth colors..."
                    className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--card)] focus:outline-none focus:border-[var(--primary)] resize-none"
                    rows={2}
                  />
                </div>
                {watercolorPreset.colorPalette && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Color Palette</label>
                    <div className="space-y-2">
                      {watercolorPreset.colorPalette.colors.map((color, idx) => (
                        <div key={idx} className="flex items-center gap-3 bg-[var(--card)] p-2 rounded border border-[var(--border)]">
                          <input
                            type="color"
                            value={color.hex}
                            onChange={(e) => {
                              const newColors = [...watercolorPreset.colorPalette!.colors];
                              const hex = e.target.value;
                              const r = parseInt(hex.slice(1, 3), 16);
                              const g = parseInt(hex.slice(3, 5), 16);
                              const b = parseInt(hex.slice(5, 7), 16);
                              newColors[idx] = { ...newColors[idx], hex, rgb: { r, g, b } };
                              setEditedPreset({
                                ...watercolorPreset,
                                colorPalette: { ...watercolorPreset.colorPalette!, colors: newColors },
                              });
                            }}
                            className="w-8 h-8 rounded cursor-pointer border-0"
                          />
                          <input
                            type="text"
                            value={color.name}
                            onChange={(e) => {
                              const newColors = [...watercolorPreset.colorPalette!.colors];
                              newColors[idx] = { ...newColors[idx], name: e.target.value };
                              setEditedPreset({
                                ...watercolorPreset,
                                colorPalette: { ...watercolorPreset.colorPalette!, colors: newColors },
                              });
                            }}
                            className="flex-1 py-1 px-2 text-sm rounded border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
                            placeholder="Color name"
                          />
                          <span className="text-xs text-[var(--muted)] w-20">{color.role}</span>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => setEditedPreset({ ...watercolorPreset, colorPalette: undefined })}
                      className="mt-2 text-xs text-red-500 hover:text-red-600"
                    >
                      Remove palette
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Watercolor Stages */}
          {watercolorPreset && (
            <div className="space-y-4">
              <h3 className="font-medium">Stages</h3>
              {watercolorPreset.prompts.map((prompt, index) => (
                <div key={prompt.id} className="bg-[var(--background)] border border-[var(--border)] rounded-md p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--muted)] bg-[var(--card)] px-2 py-1 rounded">
                      Stage {index + 1}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[var(--muted)] mb-1">Name</label>
                      <input
                        type="text"
                        value={prompt.name}
                        onChange={(e) => updatePrompt(index, 'name', e.target.value)}
                        className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--card)] focus:outline-none focus:border-[var(--primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[var(--muted)] mb-1">Description</label>
                      <input
                        type="text"
                        value={prompt.description}
                        onChange={(e) => updatePrompt(index, 'description', e.target.value)}
                        className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--card)] focus:outline-none focus:border-[var(--primary)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--muted)] mb-1">Prompt</label>
                    <textarea
                      value={prompt.prompt}
                      onChange={(e) => updatePrompt(index, 'prompt', e.target.value)}
                      className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--card)] focus:outline-none focus:border-[var(--primary)] resize-none font-mono"
                      rows={4}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Style Transfer Config */}
          {styleTransferPreset && (
            <div className="space-y-4">
              <h3 className="font-medium">Prompt Configuration</h3>
              <div className="bg-[var(--background)] border border-[var(--border)] rounded-md p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">System Prompt</label>
                  <textarea
                    value={styleTransferPreset.promptConfig.systemPrompt}
                    onChange={(e) => updateStyleTransferConfig('systemPrompt', e.target.value)}
                    className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--card)] focus:outline-none focus:border-[var(--primary)] resize-none font-mono"
                    rows={8}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Style Image Guidance</label>
                  <textarea
                    value={styleTransferPreset.promptConfig.styleImageGuidance}
                    onChange={(e) => updateStyleTransferConfig('styleImageGuidance', e.target.value)}
                    className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--card)] focus:outline-none focus:border-[var(--primary)] resize-none font-mono"
                    rows={6}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Variation Hint</label>
                  <textarea
                    value={styleTransferPreset.promptConfig.variationHint}
                    onChange={(e) => updateStyleTransferConfig('variationHint', e.target.value)}
                    className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--card)] focus:outline-none focus:border-[var(--primary)] resize-none font-mono"
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border)]">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(editedPreset)}
            className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-md hover:bg-[var(--primary-hover)] transition-colors"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
