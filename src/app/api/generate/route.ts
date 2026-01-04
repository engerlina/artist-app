import { NextRequest, NextResponse } from 'next/server';
import { generateImage, GenerateImageParams } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      prompt,
      inputImage,
      inputMimeType,
      previousOutput,
      previousMimeType,
      includeReference,
      colorPrompt,
      colorReference,
      colorReferenceMimeType,
      colorPalette,
      settings,
    } = body as GenerateImageParams;

    if (!prompt || !inputImage || !inputMimeType) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: prompt, inputImage, inputMimeType' },
        { status: 400 }
      );
    }

    const result = await generateImage({
      prompt,
      inputImage,
      inputMimeType,
      previousOutput,
      previousMimeType,
      includeReference,
      colorPrompt,
      colorReference,
      colorReferenceMimeType,
      colorPalette,
      settings,
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: `Request failed: ${message}` },
      { status: 500 }
    );
  }
}
