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

export function PromptEditor({ prompts, onSave, onReset, onClose, editingPromptId }: PromptEditorProps) {
  const [localPrompts, setLocalPrompts] = useState<PromptConfig[]>(prompts);
  const [activeTab, setActiveTab] = useState(editingPromptId || 1);

  const handlePromptChange = (id: number, field: keyof PromptConfig, value: string) => {
    setLocalPrompts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleSave = () => {
    onSave(localPrompts);
    onClose();
  };

  const handleReset = () => {
    if (confirm('Reset all prompts to defaults? This cannot be undone.')) {
      onReset();
      onClose();
    }
  };

  const activePrompt = localPrompts.find((p) => p.id === activeTab);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--card)] rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col m-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="text-xl font-semibold">Edit Prompts</h2>
          <button
            onClick={onClose}
            className="p-1 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--border)]">
          {localPrompts.map((prompt) => (
            <button
              key={prompt.id}
              onClick={() => setActiveTab(prompt.id)}
              className={`
                flex-1 py-3 px-4 text-sm font-medium transition-colors
                ${activeTab === prompt.id
                  ? 'text-[var(--primary)] border-b-2 border-[var(--primary)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                }
              `}
            >
              {prompt.id}. {prompt.name}
            </button>
          ))}
        </div>

        {/* Content */}
        {activePrompt && (
          <div className="flex-1 overflow-auto p-6 space-y-4">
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
