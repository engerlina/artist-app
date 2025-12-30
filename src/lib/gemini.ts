import { GoogleGenAI } from '@google/genai';
import { ImageSize, AspectRatio } from '@/types';

const MODEL = 'gemini-2.0-flash-exp';

export interface GenerateImageParams {
  prompt: string;
  inputImage: string; // base64 encoded image
  inputMimeType: string;
  previousOutput?: string; // base64 encoded previous output for sequential mode
  previousMimeType?: string;
  includeReference?: boolean; // for sequential+ref mode
  settings: {
    resolution: ImageSize;
    aspectRatio: AspectRatio;
    temperature: number;
  };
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

    // Add prompt text
    parts.push({ text: params.prompt });

    // Add reference image
    parts.push({
      inlineData: {
        mimeType: params.inputMimeType,
        data: params.inputImage,
      },
    });

    // Add previous output if in sequential mode
    if (params.previousOutput && params.previousMimeType) {
      if (params.includeReference) {
        // Sequential+ref mode: both reference and previous output already added above
        parts.push({
          inlineData: {
            mimeType: params.previousMimeType,
            data: params.previousOutput,
          },
        });
      } else {
        // Pure sequential: replace reference with previous output
        parts.pop(); // Remove reference
        parts.push({
          inlineData: {
            mimeType: params.previousMimeType,
            data: params.previousOutput,
          },
        });
      }
    }

    const config = {
      responseModalities: ['IMAGE', 'TEXT'],
      temperature: params.settings.temperature,
    };

    const response = await ai.models.generateContent({
      model: MODEL,
      config,
      contents: [
        {
          role: 'user',
          parts,
        },
      ],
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
