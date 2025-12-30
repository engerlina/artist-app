import { describe, it, expect, beforeEach } from 'vitest';
import { loadSettings, saveSettings, loadPrompts, savePrompts, resetPrompts, resetSettings } from '@/lib/storage';
import { DEFAULT_SETTINGS } from '@/types';
import { DEFAULT_PROMPTS } from '@/lib/prompts';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(global, 'localStorage', { value: localStorageMock });

describe('Storage utilities', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  describe('loadSettings', () => {
    it('returns default settings when localStorage is empty', () => {
      const settings = loadSettings();
      expect(settings).toEqual(DEFAULT_SETTINGS);
    });

    it('loads settings from localStorage', () => {
      const customSettings = { ...DEFAULT_SETTINGS, resolution: '2K' as const };
      localStorageMock.setItem('marcos_settings', JSON.stringify(customSettings));

      const settings = loadSettings();
      expect(settings.resolution).toBe('2K');
    });
  });

  describe('saveSettings', () => {
    it('saves settings to localStorage', () => {
      const settings = { ...DEFAULT_SETTINGS, temperature: 0.5 };
      saveSettings(settings);

      const stored = JSON.parse(localStorageMock.getItem('marcos_settings') || '{}');
      expect(stored.temperature).toBe(0.5);
    });
  });

  describe('loadPrompts', () => {
    it('returns default prompts when localStorage is empty', () => {
      const prompts = loadPrompts();
      expect(prompts).toEqual(DEFAULT_PROMPTS);
    });
  });

  describe('savePrompts', () => {
    it('saves prompts to localStorage', () => {
      const customPrompts = [{ ...DEFAULT_PROMPTS[0], name: 'Custom Name' }];
      savePrompts(customPrompts);

      const stored = JSON.parse(localStorageMock.getItem('marcos_prompts') || '[]');
      expect(stored[0].name).toBe('Custom Name');
    });
  });

  describe('resetSettings', () => {
    it('removes settings from localStorage and returns defaults', () => {
      localStorageMock.setItem('marcos_settings', JSON.stringify({ resolution: '4K' }));

      const settings = resetSettings();
      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(localStorageMock.getItem('marcos_settings')).toBeNull();
    });
  });

  describe('resetPrompts', () => {
    it('removes prompts from localStorage and returns defaults', () => {
      localStorageMock.setItem('marcos_prompts', JSON.stringify([{ id: 1, name: 'Custom' }]));

      const prompts = resetPrompts();
      expect(prompts).toEqual(DEFAULT_PROMPTS);
      expect(localStorageMock.getItem('marcos_prompts')).toBeNull();
    });
  });
});
