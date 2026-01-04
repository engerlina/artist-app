import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { ImageModel, ConcreteAspectRatio, StyleTransferPromptConfig, DEFAULT_STYLE_TRANSFER_PROMPT } from '@/types';

interface StyleTransferRequest {
  contentImage: string;
  contentMimeType: string;
  styleImage?: string;
  styleMimeType?: string;
  stylePrompt?: string;
  settings: {
    model: ImageModel;
    temperature: number;
    aspectRatio: ConcreteAspectRatio;
  };
  variationIndex?: number;
  promptConfig?: StyleTransferPromptConfig;
}

export async function POST(request: NextRequest) {
  try {
    const body: StyleTransferRequest = await request.json();
    const {
      contentImage,
      contentMimeType,
      styleImage,
      styleMimeType,
      stylePrompt,
      settings,
      variationIndex = 1,
      promptConfig = DEFAULT_STYLE_TRANSFER_PROMPT,
    } = body;

    if (!contentImage || !contentMimeType) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: contentImage, contentMimeType' },
        { status: 400 }
      );
    }

    if (!styleImage && !stylePrompt) {
      return NextResponse.json(
        { success: false, error: 'Must provide either styleImage or stylePrompt' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: 'GEMINI_API_KEY is not configured' },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    // Build the prompt using custom config
    let fullPrompt = promptConfig.systemPrompt + '\n\n';

    if (stylePrompt) {
      fullPrompt += `TARGET ARTISTIC STYLE:\n${stylePrompt}\n\nEvery single element must be rendered in this style. No photographic remnants.\n\n`;
    }

    if (styleImage) {
      fullPrompt += promptConfig.styleImageGuidance + '\n\n';
    }

    // Add variation hint for multiple generations
    if (variationIndex > 1) {
      fullPrompt += promptConfig.variationHint.replace('{{index}}', String(variationIndex)) + '\n\n';
    }

    fullPrompt += `OUTPUT REQUIREMENT: Generate an image that is STYLISTICALLY IDENTICAL to the reference. Someone should not be able to tell which image (yours or the reference) was made first. Match colors, lines, detail level, and technique EXACTLY.`;

    // Build content parts
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    parts.push({ text: fullPrompt });

    // Add content image first
    parts.push({
      inlineData: {
        mimeType: contentMimeType,
        data: contentImage,
      },
    });

    // Add style reference image if provided
    if (styleImage && styleMimeType) {
      parts.push({
        inlineData: {
          mimeType: styleMimeType,
          data: styleImage,
        },
      });
    }

    const config = {
      responseModalities: ['IMAGE', 'TEXT'],
      temperature: settings.temperature,
      imageConfig: {
        aspectRatio: settings.aspectRatio,
      },
    };

    const response = await ai.models.generateContent({
      model: settings.model,
      config,
      contents: parts,
    });

    const candidate = response.candidates?.[0];
    const content = candidate?.content;
    const responseParts = content?.parts;

    if (!responseParts) {
      return NextResponse.json(
        { success: false, error: 'No response received from Gemini' },
        { status: 500 }
      );
    }

    // Find image in response
    for (const part of responseParts) {
      if ('inlineData' in part && part.inlineData) {
        return NextResponse.json({
          success: true,
          imageData: part.inlineData.data,
          mimeType: part.inlineData.mimeType,
        });
      }
    }

    // Check for text response (might contain error)
    for (const part of responseParts) {
      if ('text' in part && part.text) {
        return NextResponse.json(
          { success: false, error: `Model returned text instead of image: ${part.text.substring(0, 200)}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      { success: false, error: 'No image found in response' },
      { status: 500 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: `Style transfer failed: ${message}` },
      { status: 500 }
    );
  }
}
