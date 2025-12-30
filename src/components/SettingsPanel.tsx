'use client';

import { Settings, ASPECT_RATIOS, IMAGE_SIZES, AspectRatio } from '@/types';

interface SettingsPanelProps {
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  onOpenPromptEditor: () => void;
}

export function SettingsPanel({ settings, onSettingsChange, onOpenPromptEditor }: SettingsPanelProps) {
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 space-y-4">
      <h2 className="font-semibold text-lg">Settings</h2>

      {/* Resolution */}
      <div>
        <label className="block text-sm font-medium mb-2">Resolution</label>
        <div className="flex gap-2">
          {IMAGE_SIZES.map((size) => (
            <button
              key={size}
              onClick={() => onSettingsChange({ ...settings, resolution: size })}
              className={`
                flex-1 py-2 px-3 text-sm rounded-md border transition-colors
                ${settings.resolution === size
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'border-[var(--border)] hover:border-[var(--primary)]'
                }
              `}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Aspect Ratio */}
      <div>
        <label className="block text-sm font-medium mb-2">Aspect Ratio</label>
        <select
          value={settings.aspectRatio}
          onChange={(e) => onSettingsChange({ ...settings, aspectRatio: e.target.value as AspectRatio })}
          className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
        >
          {ASPECT_RATIOS.map((ratio) => (
            <option key={ratio} value={ratio}>
              {ratio}
            </option>
          ))}
        </select>
      </div>

      {/* Temperature */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Temperature: {settings.temperature.toFixed(2)}
        </label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={settings.temperature}
          onChange={(e) => onSettingsChange({ ...settings, temperature: parseFloat(e.target.value) })}
          className="w-full accent-[var(--primary)]"
        />
        <div className="flex justify-between text-xs text-[var(--muted)] mt-1">
          <span>Precise</span>
          <span>Creative</span>
        </div>
      </div>

      {/* Edit Prompts Button */}
      <button
        onClick={onOpenPromptEditor}
        className="w-full py-2 px-4 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors flex items-center justify-center gap-2"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
          />
        </svg>
        Edit Prompts
      </button>
    </div>
  );
}
