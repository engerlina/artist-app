import { NextRequest, NextResponse } from 'next/server';
import { generateColorPalette, GeneratePaletteParams } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { prompt, referenceImage, referenceMimeType } = body as GeneratePaletteParams;

    if (!prompt && !referenceImage) {
      return NextResponse.json(
        { success: false, error: 'Either prompt or referenceImage is required' },
        { status: 400 }
      );
    }

    const result = await generateColorPalette({
      prompt,
      referenceImage,
      referenceMimeType,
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
