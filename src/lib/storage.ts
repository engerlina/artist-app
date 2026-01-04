import { Settings, PromptConfig, StyleTransferPromptConfig, WatercolorPreset, StyleTransferPreset, STORAGE_KEYS, DEFAULT_SETTINGS, DEFAULT_STYLE_TRANSFER_PROMPT } from '@/types';
import { DEFAULT_PROMPTS } from './prompts';

export function loadSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;

  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: Settings): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
}

export function loadPrompts(): PromptConfig[] {
  if (typeof window === 'undefined') return DEFAULT_PROMPTS;

  try {
    const stored = localStorage.getItem(STORAGE_KEYS.PROMPTS);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Validate that parsed data is an array with at least one valid prompt
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id !== undefined) {
        return parsed;
      }
    }
  } catch (error) {
    console.error('Failed to load prompts:', error);
  }
  return DEFAULT_PROMPTS;
}

export function savePrompts(prompts: PromptConfig[]): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEYS.PROMPTS, JSON.stringify(prompts));
  } catch (error) {
    console.error('Failed to save prompts:', error);
  }
}

export function resetPrompts(): PromptConfig[] {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEYS.PROMPTS);
  }
  return DEFAULT_PROMPTS;
}

export function resetSettings(): Settings {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  }
  return DEFAULT_SETTINGS;
}

export function loadStyleTransferPrompt(): StyleTransferPromptConfig {
  if (typeof window === 'undefined') return DEFAULT_STYLE_TRANSFER_PROMPT;

  try {
    const stored = localStorage.getItem(STORAGE_KEYS.STYLE_TRANSFER_PROMPT);
    if (stored) {
      return { ...DEFAULT_STYLE_TRANSFER_PROMPT, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.error('Failed to load style transfer prompt:', error);
  }
  return DEFAULT_STYLE_TRANSFER_PROMPT;
}

export function saveStyleTransferPrompt(prompt: StyleTransferPromptConfig): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEYS.STYLE_TRANSFER_PROMPT, JSON.stringify(prompt));
  } catch (error) {
    console.error('Failed to save style transfer prompt:', error);
  }
}

export function resetStyleTransferPrompt(): StyleTransferPromptConfig {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEYS.STYLE_TRANSFER_PROMPT);
  }
  return DEFAULT_STYLE_TRANSFER_PROMPT;
}

// Watercolor Presets
export function loadWatercolorPresets(): WatercolorPreset[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEYS.WATERCOLOR_PRESETS);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Failed to load watercolor presets:', error);
  }
  return [];
}

export function saveWatercolorPreset(preset: WatercolorPreset): WatercolorPreset[] {
  if (typeof window === 'undefined') return [];

  try {
    const presets = loadWatercolorPresets();
    const existingIndex = presets.findIndex(p => p.id === preset.id);

    if (existingIndex >= 0) {
      presets[existingIndex] = { ...preset, updatedAt: new Date().toISOString() };
    } else {
      presets.push(preset);
    }

    localStorage.setItem(STORAGE_KEYS.WATERCOLOR_PRESETS, JSON.stringify(presets));
    return presets;
  } catch (error) {
    console.error('Failed to save watercolor preset:', error);
    return loadWatercolorPresets();
  }
}

export function deleteWatercolorPreset(presetId: string): WatercolorPreset[] {
  if (typeof window === 'undefined') return [];

  try {
    const presets = loadWatercolorPresets().filter(p => p.id !== presetId);
    localStorage.setItem(STORAGE_KEYS.WATERCOLOR_PRESETS, JSON.stringify(presets));
    return presets;
  } catch (error) {
    console.error('Failed to delete watercolor preset:', error);
    return loadWatercolorPresets();
  }
}

// Style Transfer Presets
export function loadStyleTransferPresets(): StyleTransferPreset[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEYS.STYLE_TRANSFER_PRESETS);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Failed to load style transfer presets:', error);
  }
  return [];
}

export function saveStyleTransferPreset(preset: StyleTransferPreset): StyleTransferPreset[] {
  if (typeof window === 'undefined') return [];

  try {
    const presets = loadStyleTransferPresets();
    const existingIndex = presets.findIndex(p => p.id === preset.id);

    if (existingIndex >= 0) {
      presets[existingIndex] = { ...preset, updatedAt: new Date().toISOString() };
    } else {
      presets.push(preset);
    }

    localStorage.setItem(STORAGE_KEYS.STYLE_TRANSFER_PRESETS, JSON.stringify(presets));
    return presets;
  } catch (error) {
    console.error('Failed to save style transfer preset:', error);
    return loadStyleTransferPresets();
  }
}

export function deleteStyleTransferPreset(presetId: string): StyleTransferPreset[] {
  if (typeof window === 'undefined') return [];

  try {
    const presets = loadStyleTransferPresets().filter(p => p.id !== presetId);
    localStorage.setItem(STORAGE_KEYS.STYLE_TRANSFER_PRESETS, JSON.stringify(presets));
    return presets;
  } catch (error) {
    console.error('Failed to delete style transfer preset:', error);
    return loadStyleTransferPresets();
  }
}
