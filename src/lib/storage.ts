import { Settings, PromptConfig, STORAGE_KEYS, DEFAULT_SETTINGS } from '@/types';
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
      // Merge with defaults to ensure all prompts exist
      return DEFAULT_PROMPTS.map((defaultPrompt, index) => ({
        ...defaultPrompt,
        ...parsed[index],
      }));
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
