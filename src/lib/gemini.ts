import { GoogleGenAI } from '@google/genai';
import { ImageSize, AspectRatio, ImageModel, ColorPalette } from '@/types';

export interface GenerateImageParams {
  prompt: string;
  inputImage: string; // base64 encoded image
  inputMimeType: string;
  previousOutput?: string; // base64 encoded previous output for sequential mode
  previousMimeType?: string;
  includeReference?: boolean; // for sequential+ref mode
  colorPrompt?: string; // optional color guidance
  colorReference?: string; // base64 encoded color reference image
  colorReferenceMimeType?: string;
  colorPalette?: ColorPalette; // structured color palette
  settings: {
    resolution: ImageSize;
    aspectRatio: AspectRatio;
    temperature: number;
    model: ImageModel;
  };
}

// Build color instruction from palette and/or prompt
function buildColorInstruction(params: GenerateImageParams): string {
  const parts: string[] = [];

  if (params.colorPalette && params.colorPalette.colors.length > 0) {
    const paletteDesc = params.colorPalette.colors
      .map(c => `${c.name} (${c.hex}) for ${c.role}`)
      .join(', ');
    parts.push(`COLOR PALETTE: Use these specific colors - ${paletteDesc}.`);
  }

  if (params.colorPrompt && params.colorPrompt.trim()) {
    parts.push(`COLOR GUIDANCE: ${params.colorPrompt.trim()}`);
  }

  if (params.colorReference) {
    parts.push('Use the color reference image provided to match the color mood and palette.');
  }

  return parts.length > 0 ? '\n\n' + parts.join('\n') : '';
}

export interface GenerateImageResult {
  success: boolean;
  imageData?: string; // base64 encoded
  mimeType?: string;
  error?: string;
}


export async function generateImage(params: GenerateImageParams): Promise<GenerateImageResult> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return {
      success: false,
      error: 'GEMINI_API_KEY is not configured',
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    // Build the content parts
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    // Build full prompt with color instructions and previous output context
    const colorInstruction = buildColorInstruction(params);

    // Add context about previous output when in Sequential+Ref mode
    let previousOutputInstruction = '';
    if (params.previousOutput && params.includeReference) {
      previousOutputInstruction = `

SEQUENTIAL WORKFLOW: You are provided with TWO images:
1. FIRST IMAGE: The original reference photo - use this for composition, subject details, and anatomical accuracy
2. SECOND IMAGE: The previous stage's watercolor output - BUILD UPON this work, maintaining its established colors, washes, and brushwork

Your task is to ADVANCE the watercolor to the next stage while:
- Preserving what was achieved in the previous stage
- Adding the new layer/technique described below
- Keeping consistency with the reference photo's composition
`;
    }

    const fullPrompt = params.prompt + previousOutputInstruction + colorInstruction;
    parts.push({ text: fullPrompt });

    // Add reference image
    parts.push({
      inlineData: {
        mimeType: params.inputMimeType,
        data: params.inputImage,
      },
    });

    // Add previous output if in sequential mode (right after reference, before color ref)
    if (params.previousOutput && params.previousMimeType) {
      if (params.includeReference) {
        // Sequential+ref mode: add previous output after reference
        parts.push({
          inlineData: {
            mimeType: params.previousMimeType,
            data: params.previousOutput,
          },
        });
      } else {
        // Pure sequential: replace reference with previous output
        parts.splice(1, 1);
        parts.splice(1, 0, {
          inlineData: {
            mimeType: params.previousMimeType,
            data: params.previousOutput,
          },
        });
      }
    }

    // Add color reference image if provided (after previous output)
    if (params.colorReference && params.colorReferenceMimeType) {
      parts.push({
        inlineData: {
          mimeType: params.colorReferenceMimeType,
          data: params.colorReference,
        },
      });
    }

    const config = {
      responseModalities: ['IMAGE', 'TEXT'],
      temperature: params.settings.temperature,
      // Image generation settings must be in imageConfig object
      imageConfig: {
        aspectRatio: params.settings.aspectRatio,
        // Note: imageSize only supported on Gemini 3 Pro Image (outputs 1K by default, up to 4K)
        ...(params.settings.resolution !== '1K' && { imageSize: params.settings.resolution }),
      },
    };

    const response = await ai.models.generateContent({
      model: params.settings.model,
      config,
      contents: parts,
    });

    // Extract image from response
    const candidate = response.candidates?.[0];
    const content = candidate?.content;
    const responseParts = content?.parts;

    if (!responseParts) {
      return {
        success: false,
        error: 'No response received from Gemini',
      };
    }

    // Find image part in response
    for (const part of responseParts) {
      if ('inlineData' in part && part.inlineData) {
        return {
          success: true,
          imageData: part.inlineData.data,
          mimeType: part.inlineData.mimeType,
        };
      }
    }

    // Check for text response (might contain error)
    for (const part of responseParts) {
      if ('text' in part && part.text) {
        return {
          success: false,
          error: `Gemini returned text instead of image: ${part.text.substring(0, 200)}`,
        };
      }
    }

    return {
      success: false,
      error: 'No image found in Gemini response',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Gemini API error: ${message}`,
    };
  }
}

// Color palette generation interfaces
export interface GeneratePaletteParams {
  prompt?: string;
  referenceImage?: string;
  referenceMimeType?: string;
  model?: ImageModel;
}

export interface GeneratePaletteResult {
  success: boolean;
  palette?: ColorPalette;
  error?: string;
}

const PALETTE_PROMPT = `Analyze this and generate a watercolor painting color palette.

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{
  "colors": [
    {"hex": "#XXXXXX", "name": "Color Name", "role": "primary", "rgb": {"r": 0, "g": 0, "b": 0}},
    {"hex": "#XXXXXX", "name": "Color Name", "role": "secondary", "rgb": {"r": 0, "g": 0, "b": 0}},
    {"hex": "#XXXXXX", "name": "Color Name", "role": "accent", "rgb": {"r": 0, "g": 0, "b": 0}},
    {"hex": "#XXXXXX", "name": "Color Name", "role": "background", "rgb": {"r": 0, "g": 0, "b": 0}},
    {"hex": "#XXXXXX", "name": "Color Name", "role": "shadow", "rgb": {"r": 0, "g": 0, "b": 0}}
  ]
}

Rules:
- Exactly 5 colors with roles: primary, secondary, accent, background, shadow
- hex must be valid 6-digit hex codes
- name should be evocative watercolor pigment names (e.g., "Cerulean Blue", "Burnt Sienna")
- rgb values must match the hex code
- Colors should work harmoniously for watercolor painting`;

export async function generateColorPalette(params: GeneratePaletteParams): Promise<GeneratePaletteResult> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return {
      success: false,
      error: 'GEMINI_API_KEY is not configured',
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    // Build prompt
    let fullPrompt = PALETTE_PROMPT;
    if (params.prompt) {
      fullPrompt = `${params.prompt}\n\n${PALETTE_PROMPT}`;
    }
    parts.push({ text: fullPrompt });

    // Add reference image if provided
    if (params.referenceImage && params.referenceMimeType) {
      parts.push({
        inlineData: {
          mimeType: params.referenceMimeType,
          data: params.referenceImage,
        },
      });
    }

    // Use text model for palette generation (not image model)
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: parts,
    });

    const candidate = response.candidates?.[0];
    const content = candidate?.content;
    const responseParts = content?.parts;

    if (!responseParts) {
      return {
        success: false,
        error: 'No response received from Gemini',
      };
    }

    // Extract text response
    for (const part of responseParts) {
      if ('text' in part && part.text) {
        try {
          // Clean up response - remove markdown code blocks if present
          let jsonText = part.text.trim();
          if (jsonText.startsWith('```')) {
            jsonText = jsonText.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
          }

          const parsed = JSON.parse(jsonText);

          // Validate structure
          if (!parsed.colors || !Array.isArray(parsed.colors) || parsed.colors.length !== 5) {
            return {
              success: false,
              error: 'Invalid palette structure returned',
            };
          }

          const palette: ColorPalette = {
            colors: parsed.colors,
            generatedFrom: params.referenceImage ? 'image' : 'prompt',
            sourceDescription: params.prompt || 'Reference image analysis',
          };

          return {
            success: true,
            palette,
          };
        } catch {
          return {
            success: false,
            error: `Failed to parse palette JSON: ${part.text.substring(0, 100)}`,
          };
        }
      }
    }

    return {
      success: false,
      error: 'No text response received for palette generation',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Gemini API error: ${message}`,
    };
  }
}
