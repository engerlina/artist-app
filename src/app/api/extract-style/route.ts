import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const STYLE_EXTRACTION_PROMPT = `Analyze this image and describe its artistic style in detail. Focus on:

1. **Medium/Technique**: What art medium does this appear to be? (oil painting, watercolor, digital art, photograph, etc.)
2. **Color Palette**: Describe the dominant colors, color temperature, saturation levels, and overall mood
3. **Brushwork/Texture**: Describe the brush strokes, texture, and surface quality
4. **Lighting**: How is light handled? (soft, dramatic, diffused, directional, etc.)
5. **Composition**: Any notable compositional elements or stylistic choices
6. **Artistic Movement/Influence**: Does it resemble any particular art movement or artist's style?

Provide a concise but comprehensive description (2-4 sentences) that could be used to replicate this style on a different image. Focus on the visual characteristics, not the subject matter.

Format: Return ONLY the style description as plain text, no headers or bullet points.`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { image, mimeType } = body;

    if (!image || !mimeType) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: image, mimeType' },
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

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: [
        { text: STYLE_EXTRACTION_PROMPT },
        {
          inlineData: {
            mimeType,
            data: image,
          },
        },
      ],
    });

    const candidate = response.candidates?.[0];
    const content = candidate?.content;
    const parts = content?.parts;

    if (!parts) {
      return NextResponse.json(
        { success: false, error: 'No response received from Gemini' },
        { status: 500 }
      );
    }

    for (const part of parts) {
      if ('text' in part && part.text) {
        return NextResponse.json({
          success: true,
          styleDescription: part.text.trim(),
        });
      }
    }

    return NextResponse.json(
      { success: false, error: 'No text response received' },
      { status: 500 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: `Style extraction failed: ${message}` },
      { status: 500 }
    );
  }
}
