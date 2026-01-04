'use client';

import { useState, useCallback, useEffect } from 'react';
import JSZip from 'jszip';
import { ImageUpload } from './ImageUpload';
import { ImageModal } from './ImageModal';
import {
  DEFAULT_SETTINGS,
  AspectRatio,
  ImageModel,
  ASPECT_RATIOS,
  IMAGE_MODELS,
  ConcreteAspectRatio,
  StyleTransferPromptConfig,
  DEFAULT_STYLE_TRANSFER_PROMPT,
} from '@/types';
import { calculateClosestAspectRatio } from '@/lib/aspectRatio';
import { loadStyleTransferPrompt, saveStyleTransferPrompt, resetStyleTransferPrompt } from '@/lib/storage';

type StyleSource = 'image' | 'prompt' | 'combined';
type ImageCount = 1 | 2 | 4;

interface StyleSettings {
  model: ImageModel;
  temperature: number;
  aspectRatio: AspectRatio;
}

interface GeneratedStyleImage {
  id: number;
  imageData: string | null;
  isLoading: boolean;
  error: string | null;
}

export function StyleTransferPanel() {
  // Content image state
  const [contentImage, setContentImage] = useState<string | null>(null);
  const [contentMimeType, setContentMimeType] = useState<string>('image/jpeg');
  const [contentFileName, setContentFileName] = useState<string | null>(null);
  const [contentDimensions, setContentDimensions] = useState<{ width: number; height: number } | null>(null);

  // Style source state
  const [styleSource, setStyleSource] = useState<StyleSource>('combined');
  const [styleImage, setStyleImage] = useState<string | null>(null);
  const [styleMimeType, setStyleMimeType] = useState<string>('image/jpeg');
  const [styleFileName, setStyleFileName] = useState<string | null>(null);
  const [stylePrompt, setStylePrompt] = useState<string>('');
  const [extractedStyle, setExtractedStyle] = useState<string>('');
  const [isExtractingStyle, setIsExtractingStyle] = useState(false);

  // Generation settings
  const [settings, setSettings] = useState<StyleSettings>({
    model: DEFAULT_SETTINGS.model,
    temperature: DEFAULT_SETTINGS.temperature,
    aspectRatio: DEFAULT_SETTINGS.aspectRatio,
  });
  const [imageCount, setImageCount] = useState<ImageCount>(1);
  const [isProcessing, setIsProcessing] = useState(false);

  // Generated images
  const [generatedImages, setGeneratedImages] = useState<GeneratedStyleImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<GeneratedStyleImage | null>(null);

  // Prompt config
  const [promptConfig, setPromptConfig] = useState<StyleTransferPromptConfig>(DEFAULT_STYLE_TRANSFER_PROMPT);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [editingPromptConfig, setEditingPromptConfig] = useState<StyleTransferPromptConfig>(DEFAULT_STYLE_TRANSFER_PROMPT);

  // Load prompt config on mount
  useEffect(() => {
    const loaded = loadStyleTransferPrompt();
    setPromptConfig(loaded);
    setEditingPromptConfig(loaded);
  }, []);

  // Handle content image upload
  const handleContentImageSelect = useCallback((
    imageData: string,
    mimeType: string,
    fileName: string,
    dimensions?: { width: number; height: number }
  ) => {
    setContentImage(imageData);
    setContentMimeType(mimeType);
    setContentFileName(fileName);
    setContentDimensions(dimensions || null);
    setGeneratedImages([]);
  }, []);

  // Handle style image upload
  const handleStyleImageSelect = useCallback((
    imageData: string,
    mimeType: string,
    fileName: string
  ) => {
    setStyleImage(imageData);
    setStyleMimeType(mimeType);
    setStyleFileName(fileName);
    setExtractedStyle(''); // Clear extracted style when new image is uploaded
  }, []);

  // Clear functions
  const handleClearContentImage = useCallback(() => {
    setContentImage(null);
    setContentFileName(null);
    setContentDimensions(null);
    setGeneratedImages([]);
  }, []);

  const handleClearStyleImage = useCallback(() => {
    setStyleImage(null);
    setStyleFileName(null);
    setExtractedStyle('');
  }, []);

  // Extract style from image
  const handleExtractStyle = async () => {
    if (!styleImage) return;

    setIsExtractingStyle(true);
    try {
      const response = await fetch('/api/extract-style', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: styleImage,
          mimeType: styleMimeType,
          model: settings.model,
        }),
      });

      const result = await response.json();
      if (result.success) {
        setExtractedStyle(result.styleDescription);
      } else {
        alert(result.error || 'Failed to extract style');
      }
    } catch (error) {
      alert('Failed to extract style: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsExtractingStyle(false);
    }
  };

  // Handle prompt config save
  const handlePromptSave = useCallback(() => {
    setPromptConfig(editingPromptConfig);
    saveStyleTransferPrompt(editingPromptConfig);
    setShowPromptEditor(false);
  }, [editingPromptConfig]);

  // Handle prompt config reset
  const handlePromptReset = useCallback(() => {
    const defaultConfig = resetStyleTransferPrompt();
    setEditingPromptConfig(defaultConfig);
  }, []);

  // Resolve aspect ratio
  const resolveAspectRatio = useCallback((): ConcreteAspectRatio => {
    if (settings.aspectRatio !== 'auto') {
      return settings.aspectRatio;
    }
    if (contentDimensions) {
      return calculateClosestAspectRatio(contentDimensions.width, contentDimensions.height);
    }
    return '1:1';
  }, [settings.aspectRatio, contentDimensions]);

  // Generate styled images
  const handleGenerate = async () => {
    if (!contentImage) {
      alert('Please upload a content image first');
      return;
    }

    // Build the style description
    let fullStylePrompt = '';
    if (styleSource === 'prompt') {
      if (!stylePrompt.trim()) {
        alert('Please enter a style description');
        return;
      }
      fullStylePrompt = stylePrompt.trim();
    } else if (styleSource === 'image') {
      if (!styleImage) {
        alert('Please upload a style reference image');
        return;
      }
      // Will use the image directly
    } else {
      // Combined mode
      if (!styleImage && !stylePrompt.trim() && !extractedStyle.trim()) {
        alert('Please provide a style image and/or style description');
        return;
      }
      // Combine extracted style with user prompt
      const parts: string[] = [];
      if (extractedStyle.trim()) {
        parts.push(extractedStyle.trim());
      }
      if (stylePrompt.trim()) {
        parts.push(stylePrompt.trim());
      }
      fullStylePrompt = parts.join('\n\nAdditional style guidance: ');
    }

    setIsProcessing(true);

    // Initialize loading states
    const initialImages: GeneratedStyleImage[] = Array.from({ length: imageCount }, (_, i) => ({
      id: i + 1,
      imageData: null,
      isLoading: true,
      error: null,
    }));
    setGeneratedImages(initialImages);

    const resolvedSettings = {
      ...settings,
      aspectRatio: resolveAspectRatio(),
    };

    // Generate images in parallel
    await Promise.all(
      initialImages.map(async (img) => {
        try {
          const response = await fetch('/api/style-transfer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contentImage,
              contentMimeType,
              styleImage: styleSource !== 'prompt' ? styleImage : undefined,
              styleMimeType: styleSource !== 'prompt' ? styleMimeType : undefined,
              stylePrompt: fullStylePrompt || undefined,
              settings: resolvedSettings,
              variationIndex: img.id, // For slight variations
              promptConfig, // Pass custom prompt config
            }),
          });

          const result = await response.json();

          setGeneratedImages((prev) =>
            prev.map((prevImg) =>
              prevImg.id === img.id
                ? {
                    ...prevImg,
                    imageData: result.success ? result.imageData : null,
                    error: result.success ? null : result.error,
                    isLoading: false,
                  }
                : prevImg
            )
          );
        } catch (error) {
          setGeneratedImages((prev) =>
            prev.map((prevImg) =>
              prevImg.id === img.id
                ? {
                    ...prevImg,
                    error: error instanceof Error ? error.message : 'Generation failed',
                    isLoading: false,
                  }
                : prevImg
            )
          );
        }
      })
    );

    setIsProcessing(false);
  };

  // Download all images
  const handleDownloadAll = async () => {
    const imagesWithData = generatedImages.filter((img) => img.imageData);
    if (imagesWithData.length === 0) return;

    if (imagesWithData.length === 1) {
      // Single image download
      const link = document.createElement('a');
      link.href = `data:image/png;base64,${imagesWithData[0].imageData}`;
      const baseName = contentFileName?.replace(/\.[^/.]+$/, '') || 'styled';
      link.download = `${baseName}_styled.png`;
      link.click();
      return;
    }

    const zip = new JSZip();
    const baseName = contentFileName?.replace(/\.[^/.]+$/, '') || 'styled';

    imagesWithData.forEach((img, index) => {
      const fileName = `${baseName}_styled_${index + 1}.png`;
      const binaryData = atob(img.imageData!);
      const bytes = new Uint8Array(binaryData.length);
      for (let i = 0; i < binaryData.length; i++) {
        bytes[i] = binaryData.charCodeAt(i);
      }
      zip.file(fileName, bytes);
    });

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${baseName}_styled.zip`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const hasDownloadableImages = generatedImages.some((img) => img.imageData);

  // Navigation for modal
  const imagesWithData = generatedImages.filter((img) => img.imageData);
  const currentImageIndex = selectedImage
    ? imagesWithData.findIndex((img) => img.id === selectedImage.id)
    : -1;

  const handlePrevImage = useCallback(() => {
    if (imagesWithData.length === 0 || currentImageIndex === -1) return;
    const prevIndex = currentImageIndex === 0 ? imagesWithData.length - 1 : currentImageIndex - 1;
    setSelectedImage(imagesWithData[prevIndex]);
  }, [imagesWithData, currentImageIndex]);

  const handleNextImage = useCallback(() => {
    if (imagesWithData.length === 0 || currentImageIndex === -1) return;
    const nextIndex = currentImageIndex === imagesWithData.length - 1 ? 0 : currentImageIndex + 1;
    setSelectedImage(imagesWithData[nextIndex]);
  }, [imagesWithData, currentImageIndex]);

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Sidebar */}
      <aside className="w-full lg:w-96 flex-shrink-0 space-y-4">
        {/* Content Image */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-lg">Content Image</h2>
            {contentImage && (
              <button
                onClick={handleClearContentImage}
                className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                Clear
              </button>
            )}
          </div>
          <p className="text-xs text-[var(--muted)] mb-3">
            The image you want to apply a style to
          </p>
          <ImageUpload
            onImageSelect={handleContentImageSelect}
            currentImage={contentImage}
            fileName={contentFileName}
          />
        </div>

        {/* Style Source Selection */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
          <h2 className="font-semibold text-lg mb-3">Style Source</h2>
          <div className="flex gap-2 mb-4">
            {(['image', 'prompt', 'combined'] as StyleSource[]).map((source) => (
              <button
                key={source}
                onClick={() => setStyleSource(source)}
                className={`flex-1 py-2 px-3 text-sm rounded-md border transition-colors capitalize ${
                  styleSource === source
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                    : 'border-[var(--border)] hover:border-[var(--primary)]'
                }`}
              >
                {source === 'combined' ? 'Both' : source}
              </button>
            ))}
          </div>

          {/* Style Image (for 'image' and 'combined' modes) */}
          {(styleSource === 'image' || styleSource === 'combined') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Style Reference Image</label>
                {styleImage && (
                  <button
                    onClick={handleClearStyleImage}
                    className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
              <ImageUpload
                onImageSelect={handleStyleImageSelect}
                currentImage={styleImage}
                fileName={styleFileName}
              />

              {/* Extract Style Button */}
              {styleImage && styleSource === 'combined' && (
                <button
                  onClick={handleExtractStyle}
                  disabled={isExtractingStyle}
                  className="w-full py-2 px-4 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isExtractingStyle ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Extracting...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      Extract Style from Image
                    </>
                  )}
                </button>
              )}

              {/* Extracted Style Display */}
              {extractedStyle && (
                <div className="p-3 bg-[var(--background)] rounded-md border border-[var(--border)]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-[var(--muted)]">Extracted Style:</span>
                    <button
                      onClick={() => setExtractedStyle('')}
                      className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                      Clear
                    </button>
                  </div>
                  <p className="text-sm">{extractedStyle}</p>
                </div>
              )}
            </div>
          )}

          {/* Style Prompt (for 'prompt' and 'combined' modes) */}
          {(styleSource === 'prompt' || styleSource === 'combined') && (
            <div className="mt-4">
              <label className="block text-sm font-medium mb-2">
                {styleSource === 'combined' ? 'Additional Style Guidance' : 'Style Description'}
              </label>
              <textarea
                value={stylePrompt}
                onChange={(e) => setStylePrompt(e.target.value)}
                placeholder={
                  styleSource === 'combined'
                    ? 'Add extra style guidance (optional if you extracted from image)...'
                    : 'e.g., Oil painting with thick impasto brushstrokes, warm golden lighting, impressionist style...'
                }
                className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)] resize-none"
                rows={4}
              />
            </div>
          )}
        </div>

        {/* Settings */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 space-y-4">
          <h2 className="font-semibold text-lg">Settings</h2>

          {/* Model */}
          <div>
            <label className="block text-sm font-medium mb-2">Model</label>
            <select
              value={settings.model}
              onChange={(e) => setSettings({ ...settings, model: e.target.value as ImageModel })}
              className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
            >
              {IMAGE_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>

          {/* Temperature */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Temperature: {settings.temperature.toFixed(2)}
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.temperature}
              onChange={(e) => setSettings({ ...settings, temperature: parseFloat(e.target.value) })}
              className="w-full accent-[var(--primary)]"
            />
            <div className="flex justify-between text-xs text-[var(--muted)] mt-1">
              <span>Precise</span>
              <span>Creative</span>
            </div>
          </div>

          {/* Aspect Ratio */}
          <div>
            <label className="block text-sm font-medium mb-2">Aspect Ratio</label>
            <select
              value={settings.aspectRatio}
              onChange={(e) => setSettings({ ...settings, aspectRatio: e.target.value as AspectRatio })}
              className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)]"
            >
              {ASPECT_RATIOS.map((ratio) => (
                <option key={ratio} value={ratio}>
                  {ratio === 'auto' ? 'Auto (match image)' : ratio}
                </option>
              ))}
            </select>
          </div>

          {/* Image Count */}
          <div>
            <label className="block text-sm font-medium mb-2">Number of Images</label>
            <div className="flex gap-2">
              {([1, 2, 4] as ImageCount[]).map((count) => (
                <button
                  key={count}
                  onClick={() => setImageCount(count)}
                  className={`flex-1 py-2 px-3 text-sm rounded-md border transition-colors ${
                    imageCount === count
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                      : 'border-[var(--border)] hover:border-[var(--primary)]'
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          {/* Edit Prompts Button */}
          <button
            onClick={() => {
              setEditingPromptConfig(promptConfig);
              setShowPromptEditor(true);
            }}
            className="w-full py-2 px-4 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
            Edit System Prompts
          </button>
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={!contentImage || isProcessing}
          className={`w-full py-3 px-4 text-lg font-medium rounded-lg transition-colors ${
            contentImage && !isProcessing
              ? 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]'
              : 'bg-[var(--border)] text-[var(--muted)] cursor-not-allowed'
          }`}
        >
          {isProcessing ? 'Generating...' : 'Apply Style'}
        </button>
      </aside>

      {/* Main Content - Generated Images */}
      <section className="flex-1">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-lg">Generated Images</h2>
          {hasDownloadableImages && (
            <button
              onClick={handleDownloadAll}
              disabled={isProcessing}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-md hover:bg-[var(--primary-hover)] transition-colors disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              {generatedImages.length > 1 ? 'Download All (ZIP)' : 'Download'}
            </button>
          )}
        </div>

        {generatedImages.length === 0 ? (
          <div className="flex items-center justify-center h-64 bg-[var(--card)] border border-[var(--border)] rounded-lg">
            <p className="text-[var(--muted)]">
              Upload a content image and apply a style to generate images
            </p>
          </div>
        ) : (
          <div className={`grid gap-4 ${imageCount === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
            {generatedImages.map((image) => (
              <div
                key={image.id}
                className="bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden"
              >
                {image.isLoading ? (
                  <div className="aspect-square flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                      <svg className="w-8 h-8 animate-spin text-[var(--primary)]" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <span className="text-sm text-[var(--muted)]">Generating...</span>
                    </div>
                  </div>
                ) : image.error ? (
                  <div className="aspect-square flex items-center justify-center p-4">
                    <div className="text-center">
                      <svg className="w-8 h-8 mx-auto mb-2 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-sm text-red-500">{image.error}</p>
                    </div>
                  </div>
                ) : image.imageData ? (
                  <div
                    className="cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => setSelectedImage(image)}
                  >
                    <img
                      src={`data:image/png;base64,${image.imageData}`}
                      alt={`Styled image ${image.id}`}
                      className="w-full h-auto"
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Image Modal */}
      {selectedImage && selectedImage.imageData && (
        <ImageModal
          imageData={selectedImage.imageData}
          title={`Styled Image ${selectedImage.id}`}
          onClose={() => setSelectedImage(null)}
          onPrev={handlePrevImage}
          onNext={handleNextImage}
          showNavigation={imagesWithData.length > 1}
          referenceImage={contentImage || undefined}
          referenceMimeType={contentMimeType}
        />
      )}

      {/* Prompt Editor Modal */}
      {showPromptEditor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={() => setShowPromptEditor(false)}
        >
          <div
            className="bg-[var(--card)] border border-[var(--border)] rounded-lg w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-lg font-semibold">Edit Style Transfer Prompts</h2>
              <button
                onClick={() => setShowPromptEditor(false)}
                className="p-1 hover:bg-[var(--background)] rounded transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* System Prompt */}
              <div>
                <label className="block text-sm font-medium mb-2">System Prompt</label>
                <p className="text-xs text-[var(--muted)] mb-2">
                  The main instructions for how to recreate the image in the target style.
                </p>
                <textarea
                  value={editingPromptConfig.systemPrompt}
                  onChange={(e) =>
                    setEditingPromptConfig({ ...editingPromptConfig, systemPrompt: e.target.value })
                  }
                  className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)] resize-none font-mono"
                  rows={10}
                />
              </div>

              {/* Style Image Guidance */}
              <div>
                <label className="block text-sm font-medium mb-2">Style Image Guidance</label>
                <p className="text-xs text-[var(--muted)] mb-2">
                  Instructions for how to use the style reference image (when provided).
                </p>
                <textarea
                  value={editingPromptConfig.styleImageGuidance}
                  onChange={(e) =>
                    setEditingPromptConfig({ ...editingPromptConfig, styleImageGuidance: e.target.value })
                  }
                  className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)] resize-none font-mono"
                  rows={6}
                />
              </div>

              {/* Variation Hint */}
              <div>
                <label className="block text-sm font-medium mb-2">Variation Hint</label>
                <p className="text-xs text-[var(--muted)] mb-2">
                  Template for generating variations. Use {"{{index}}"} as a placeholder for the variation number.
                </p>
                <textarea
                  value={editingPromptConfig.variationHint}
                  onChange={(e) =>
                    setEditingPromptConfig({ ...editingPromptConfig, variationHint: e.target.value })
                  }
                  className="w-full py-2 px-3 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:border-[var(--primary)] resize-none font-mono"
                  rows={3}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--border)]">
              <button
                onClick={handlePromptReset}
                className="px-4 py-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                Reset to Defaults
              </button>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowPromptEditor(false)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-md hover:bg-[var(--background)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePromptSave}
                  className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-md hover:bg-[var(--primary-hover)] transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
