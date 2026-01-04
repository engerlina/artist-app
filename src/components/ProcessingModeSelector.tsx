'use client';

import { ProcessingMode } from '@/types';

interface ProcessingModeSelectorProps {
  mode: ProcessingMode;
  onModeChange: (mode: ProcessingMode) => void;
}

const MODES: { value: ProcessingMode; label: string; description: string }[] = [
  {
    value: 'sequential-ref',
    label: 'Sequential + Ref',
    description: 'Reference + previous output to each prompt',
  },
  {
    value: 'sequential',
    label: 'Sequential',
    description: 'Each output feeds into the next prompt',
  },
  {
    value: 'parallel',
    label: 'Parallel',
    description: 'Reference image sent to all prompts',
  },
];

export function ProcessingModeSelector({ mode, onModeChange }: ProcessingModeSelectorProps) {
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
      <h2 className="font-semibold text-lg mb-3">Processing Mode</h2>
      <div className="space-y-2">
        {MODES.map((m) => (
          <button
            key={m.value}
            onClick={() => onModeChange(m.value)}
            className={`
              w-full text-left p-3 rounded-md border transition-colors
              ${mode === m.value
                ? 'bg-[var(--primary)]/10 border-[var(--primary)]'
                : 'border-[var(--border)] hover:border-[var(--primary)]'
              }
            `}
          >
            <div className="font-medium text-sm">{m.label}</div>
            <div className="text-xs text-[var(--muted)] mt-0.5">{m.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
