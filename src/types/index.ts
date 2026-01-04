export type ProcessingMode = 'sequential' | 'parallel' | 'sequential-ref';

export type ImageSize = '1K' | '2K' | '4K';

export type AspectRatio =
  | 'auto'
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

// Concrete aspect ratios (excludes 'auto')
export type ConcreteAspectRatio = Exclude<AspectRatio, 'auto'>;

export type ImageModel =
  | 'gemini-3-pro-image-preview'
  | 'gemini-2.5-flash-image'
  | 'gemini-2.5-pro-image'
  | 'gemini-2.0-flash-exp';

export interface ImageModelInfo {
  id: ImageModel;
  name: string;
  description: string;
}

export interface ColorPalette {
  colors: ColorEntry[];
  generatedFrom: 'prompt' | 'image';
  sourceDescription?: string;
}

export interface ColorEntry {
  hex: string;
  name: string;
  role: 'primary' | 'secondary' | 'accent' | 'background' | 'shadow';
  rgb: { r: number; g: number; b: number };
}

export interface Settings {
  resolution: ImageSize;
  aspectRatio: AspectRatio;
  temperature: number;
  model: ImageModel;
  colorPrompt: string;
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

export interface StyleTransferPromptConfig {
  systemPrompt: string;
  styleImageGuidance: string;
  variationHint: string;
}

// Preset types for saving/loading configurations
export interface WatercolorPreset {
  id: string;
  name: string;
  description?: string;
  createdAt: string; // ISO date string
  updatedAt: string;
  prompts: PromptConfig[];
  // Color settings
  colorPrompt?: string;
  colorPalette?: ColorPalette;
}

export interface StyleTransferPreset {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  promptConfig: StyleTransferPromptConfig;
}

export const STORAGE_KEYS = {
  SETTINGS: 'marcos_settings',
  PROMPTS: 'marcos_prompts',
  STYLE_TRANSFER_PROMPT: 'marcos_style_transfer_prompt',
  WATERCOLOR_PRESETS: 'marcos_watercolor_presets',
  STYLE_TRANSFER_PRESETS: 'marcos_style_transfer_presets',
} as const;

export const DEFAULT_SETTINGS: Settings = {
  resolution: '1K',
  aspectRatio: 'auto',
  temperature: 0.7,
  model: 'gemini-2.5-flash-image',
  colorPrompt: '',
};

export const ASPECT_RATIOS: AspectRatio[] = [
  'auto', '1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'
];

// Only concrete ratios (for calculations)
export const CONCRETE_ASPECT_RATIOS: ConcreteAspectRatio[] = [
  '1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'
];

export const IMAGE_SIZES: ImageSize[] = ['1K', '2K', '4K'];

export const IMAGE_MODELS: ImageModelInfo[] = [
  {
    id: 'gemini-2.5-flash-image',
    name: 'Gemini 2.5 Flash Image',
    description: 'Stable, fast image generation (recommended)',
  },
  {
    id: 'gemini-3-pro-image-preview',
    name: 'Gemini 3 Pro Image (Preview)',
    description: 'Highest quality, up to 4096px output',
  },
  {
    id: 'gemini-2.5-pro-image',
    name: 'Gemini 2.5 Pro Image',
    description: 'Higher quality, slower generation',
  },
  {
    id: 'gemini-2.0-flash-exp',
    name: 'Gemini 2.0 Flash (Exp)',
    description: 'Original experimental image model',
  },
];

export const DEFAULT_STYLE_TRANSFER_PROMPT: StyleTransferPromptConfig = {
  systemPrompt: `STRICT STYLE CLONING TASK: You must EXACTLY replicate the artistic style shown in the STYLE REFERENCE image while drawing the subject from the CONTENT IMAGE.

ABSOLUTE REQUIREMENTS - FAILURE TO MATCH = FAILURE:
1. EXACT COLOR PALETTE: Use ONLY the colors from the style reference. If it's black/pink/white, output ONLY black/pink/white. No other colors.
2. EXACT LINE QUALITY: Match the line thickness, style (clean/sketchy/bold), and confidence level precisely
3. EXACT LEVEL OF DETAIL: If the style is minimalist with few details, your output must be equally minimalist. Do NOT add extra details.
4. EXACT SHADING TECHNIQUE: Copy how shadows and highlights are rendered (flat color, crosshatch, gradient, none, etc.)
5. EXACT BACKGROUND TREATMENT: If the style reference has a plain white/colored background, use the same approach
6. NO PHOTOREALISTIC ELEMENTS: Zero photo-like rendering, textures, or lighting
7. The output should be INDISTINGUISHABLE in style from the reference - as if the same artist drew both`,

  styleImageGuidance: `STYLE REFERENCE IMAGE PROVIDED - CLONE THIS STYLE EXACTLY:

MANDATORY STYLE ELEMENTS TO COPY:
1. COLOR PALETTE: Use IDENTICAL colors - count the colors in the reference and use only those same colors
2. LINE WORK: Match exact line weight, confidence, and style (thick outlines, thin lines, no outlines, etc.)
3. RENDERING TECHNIQUE: Copy how forms are rendered (flat fills, gradients, hatching, cel-shaded, etc.)
4. DETAIL LEVEL: Match the simplification level - if faces are minimal dots and lines, do the same
5. BACKGROUND: Replicate the background approach (solid color, white, detailed, etc.)
6. OVERALL AESTHETIC: The output must look like it belongs in the same series as the style reference

Think: "If I placed my output next to the style reference, would they look like they were made by the same artist with the same tools?" If not, adjust until they match.`,

  variationHint: `Variation {{index}}: Create a slightly different artistic interpretation while keeping the EXACT same style, colors, and technique.`,
};
