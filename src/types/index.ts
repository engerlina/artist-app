export type ProcessingMode = 'sequential' | 'parallel' | 'sequential-ref';

export type ImageSize = '1K' | '2K' | '4K';

export type AspectRatio =
  | '1:1'
  | '2:3'
  | '3:2'
  | '3:4'
  | '4:3'
  | '4:5'
  | '5:4'
  | '9:16'
  | '16:9'
  | '21:9';

export interface Settings {
  resolution: ImageSize;
  aspectRatio: AspectRatio;
  temperature: number;
}

export interface PromptConfig {
  id: number;
  name: string;
  description: string;
  prompt: string;
}

export interface GeneratedImage {
  id: number;
  name: string;
  imageData: string | null;
  isLoading: boolean;
  error: string | null;
}

export interface AppState {
  referenceImage: string | null;
  referenceFileName: string | null;
  generatedImages: GeneratedImage[];
  processingMode: ProcessingMode;
  settings: Settings;
  prompts: PromptConfig[];
  isProcessing: boolean;
}

export const STORAGE_KEYS = {
  SETTINGS: 'marcos_settings',
  PROMPTS: 'marcos_prompts',
} as const;

export const DEFAULT_SETTINGS: Settings = {
  resolution: '1K',
  aspectRatio: '1:1',
  temperature: 0.7,
};

export const ASPECT_RATIOS: AspectRatio[] = [
  '1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'
];

export const IMAGE_SIZES: ImageSize[] = ['1K', '2K', '4K'];
