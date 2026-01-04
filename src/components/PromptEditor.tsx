'use client';

import { useState } from 'react';
import { PromptConfig } from '@/types';

interface PromptEditorProps {
  prompts: PromptConfig[];
  onSave: (prompts: PromptConfig[]) => void;
  onReset: () => void;
  onClose: () => void;
  editingPromptId?: number | null;
}

// Default anchor instruction for new stages
const DEFAULT_ANCHOR = `CRITICAL: Transform the PROVIDED INPUT IMAGE. Maintain the EXACT same composition, pose, subject, and scene. Do NOT generate a new image - output must be recognizably the same scene rendered in a different style.

`;

export function PromptEditor({ prompts, onSave, onReset, onClose, editingPromptId }: PromptEditorProps) {
  const [localPrompts, setLocalPrompts] = useState<PromptConfig[]>(prompts);
  const [activeTab, setActiveTab] = useState(editingPromptId || prompts[0]?.id || 1);

  const handlePromptChange = (id: number, field: keyof PromptConfig, value: string) => {
    setLocalPrompts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleAddStage = () => {
    // Generate a new unique ID (max existing + 1)
    const maxId = Math.max(...localPrompts.map((p) => p.id), 0);
    const newId = maxId + 1;
    const stageNumber = localPrompts.length + 1;

    const newPrompt: PromptConfig = {
      id: newId,
      name: `Stage ${stageNumber}`,
      description: 'Custom watercolor stage',
      prompt: DEFAULT_ANCHOR + `Render as a custom watercolor style:

PAINT: Describe the paint characteristics (translucent, opaque, wet-on-wet, etc.)

VALUES: Describe the value range and contrast

COVERAGE: Describe how paint covers the surface

DETAIL: Describe the level of detail

COLOR: Describe the color palette and mood

TEXTURE: Describe brushwork and paper texture

OVERALL: Describe the final effect you want to achieve.`,
    };

    setLocalPrompts((prev) => [...prev, newPrompt]);
    setActiveTab(newId);
  };

  const handleRemoveStage = (id: number) => {
    if (localPrompts.length <= 1) {
      alert('You must have at least one stage.');
      return;
    }

    if (!confirm('Remove this stage? This cannot be undone.')) {
      return;
    }

    const newPrompts = localPrompts.filter((p) => p.id !== id);
    setLocalPrompts(newPrompts);

    // If we removed the active tab, switch to another tab
    if (activeTab === id) {
      setActiveTab(newPrompts[0]?.id || 1);
    }
  };

  const handleMoveStage = (id: number, direction: 'up' | 'down') => {
    const index = localPrompts.findIndex((p) => p.id === id);
    if (index === -1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= localPrompts.length) return;

    const newPrompts = [...localPrompts];
    [newPrompts[index], newPrompts[newIndex]] = [newPrompts[newIndex], newPrompts[index]];
    setLocalPrompts(newPrompts);
  };

  const handleDuplicateStage = (id: number) => {
    const promptToDuplicate = localPrompts.find((p) => p.id === id);
    if (!promptToDuplicate) return;

    const maxId = Math.max(...localPrompts.map((p) => p.id), 0);
    const newId = maxId + 1;

    const duplicatedPrompt: PromptConfig = {
      ...promptToDuplicate,
      id: newId,
      name: `${promptToDuplicate.name} (Copy)`,
    };

    const index = localPrompts.findIndex((p) => p.id === id);
    const newPrompts = [...localPrompts];
    newPrompts.splice(index + 1, 0, duplicatedPrompt);
    setLocalPrompts(newPrompts);
    setActiveTab(newId);
  };

  const handleSave = () => {
    onSave(localPrompts);
    onClose();
  };

  const handleReset = () => {
    if (confirm('Reset all prompts to defaults? This will remove any custom stages. This cannot be undone.')) {
      onReset();
      onClose();
    }
  };

  const activePrompt = localPrompts.find((p) => p.id === activeTab);
  const activeIndex = localPrompts.findIndex((p) => p.id === activeTab);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--card)] rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col m-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div>
            <h2 className="text-xl font-semibold">Edit Stages</h2>
            <p className="text-sm text-[var(--muted)] mt-1">
              {localPrompts.length} stage{localPrompts.length !== 1 ? 's' : ''} configured
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs with Add Button */}
        <div className="flex border-b border-[var(--border)] overflow-x-auto">
          {localPrompts.map((prompt, index) => (
            <button
              key={prompt.id}
              onClick={() => setActiveTab(prompt.id)}
              className={`
                flex-shrink-0 py-3 px-4 text-sm font-medium transition-colors whitespace-nowrap
                ${activeTab === prompt.id
                  ? 'text-[var(--primary)] border-b-2 border-[var(--primary)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                }
              `}
            >
              {index + 1}. {prompt.name}
            </button>
          ))}
          <button
            onClick={handleAddStage}
            className="flex-shrink-0 py-3 px-4 text-sm font-medium text-[var(--muted)] hover:text-[var(--primary)] transition-colors flex items-center gap-1"
            title="Add new stage"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add
          </button>
        </div>

        {/* Content */}
        {activePrompt && (
          <div className="flex-1 overflow-auto p-6 space-y-4">
            {/* Stage Actions Bar */}
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleMoveStage(activePrompt.id, 'up')}
                  disabled={activeIndex === 0}
                  className="p-2 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Move stage up"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                  </svg>
                </button>
                <button
                  onClick={() => handleMoveStage(activePrompt.id, 'down')}
                  disabled={activeIndex === localPrompts.length - 1}
                  className="p-2 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Move stage down"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => handleDuplicateStage(activePrompt.id)}
                  className="p-2 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors"
                  title="Duplicate stage"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
              </div>
              <button
                onClick={() => handleRemoveStage(activePrompt.id)}
                disabled={localPrompts.length <= 1}
                className="p-2 text-sm text-red-500 border border-red-200 rounded-md hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-900/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                title="Remove stage"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Name</label>
              <input
                type="text"
                value={activePrompt.name}
                onChange={(e) => handlePromptChange(activePrompt.id, 'name', e.target.value)}
                className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Description</label>
              <input
                type="text"
                value={activePrompt.description}
                onChange={(e) => handlePromptChange(activePrompt.id, 'description', e.target.value)}
                className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Prompt</label>
              <textarea
                value={activePrompt.prompt}
                onChange={(e) => handlePromptChange(activePrompt.id, 'prompt', e.target.value)}
                rows={15}
                className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)] resize-none font-mono"
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--border)]">
          <button
            onClick={handleReset}
            className="py-2 px-4 text-sm text-[var(--destructive)] hover:underline"
          >
            Reset to Defaults
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="py-2 px-4 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="py-2 px-4 text-sm bg-[var(--primary)] text-white rounded-md hover:bg-[var(--primary-hover)] transition-colors"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
