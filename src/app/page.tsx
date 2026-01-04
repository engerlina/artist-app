'use client';

import { useState, useEffect, useCallback } from 'react';
import JSZip from 'jszip';
import {
  ImageUpload,
  ImageCard,
  ImageModal,
  SettingsPanel,
  ProcessingModeSelector,
  PromptEditor,
  ColorPalettePanel,
  StyleTransferPanel,
  PresetSelector,
  PresetManager,
} from '@/components';
import {
  Settings,
  PromptConfig,
  GeneratedImage,
  ProcessingMode,
  ColorPalette,
  DEFAULT_SETTINGS,
  ConcreteAspectRatio,
} from '@/types';
import { loadSettings, saveSettings, loadPrompts, savePrompts, resetPrompts } from '@/lib/storage';
import { DEFAULT_PROMPTS } from '@/lib/prompts';
import { calculateClosestAspectRatio } from '@/lib/aspectRatio';

type AppTab = 'watercolor' | 'style-transfer' | 'presets';

const TABS: { id: AppTab; label: string; description: string }[] = [
  { id: 'watercolor', label: 'Watercolor Stages', description: 'Multi-stage watercolor painting process' },
  { id: 'style-transfer', label: 'Style Transfer', description: 'Apply any artistic style to your images' },
  { id: 'presets', label: 'Presets', description: 'Manage saved prompt presets' },
];

export default function Home() {
  // Tab state
  const [activeTab, setActiveTab] = useState<AppTab>('watercolor');

  // State
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [referenceMimeType, setReferenceMimeType] = useState<string>('image/jpeg');
  const [referenceFileName, setReferenceFileName] = useState<string | null>(null);
  const [referenceDimensions, setReferenceDimensions] = useState<{ width: number; height: number } | null>(null);
  const [colorReference, setColorReference] = useState<string | null>(null);
  const [colorReferenceMimeType, setColorReferenceMimeType] = useState<string>('image/jpeg');
  const [colorReferenceFileName, setColorReferenceFileName] = useState<string | null>(null);
  const [colorPalette, setColorPalette] = useState<ColorPalette | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [prompts, setPrompts] = useState<PromptConfig[]>(DEFAULT_PROMPTS);
  const [processingMode, setProcessingMode] = useState<ProcessingMode>('sequential-ref');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [editingPromptId, setEditingPromptId] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>(
    DEFAULT_PROMPTS.map((p) => ({
      id: p.id,
      name: p.name,
      imageData: null,
      isLoading: false,
      error: null,
    }))
  );

  // Load settings and prompts from localStorage
  useEffect(() => {
    setSettings(loadSettings());
    const storedPrompts = loadPrompts();
    setPrompts(storedPrompts);
    // Sync generatedImages with loaded prompts (handles custom stage counts)
    setGeneratedImages(
      storedPrompts.map((p) => ({
        id: p.id,
        name: p.name,
        imageData: null,
        isLoading: false,
        error: null,
      }))
    );
  }, []);

  // Handle image upload
  const handleImageSelect = useCallback((
    imageData: string,
    mimeType: string,
    fileName: string,
    dimensions?: { width: number; height: number }
  ) => {
    setReferenceImage(imageData);
    setReferenceMimeType(mimeType);
    setReferenceFileName(fileName);
    setReferenceDimensions(dimensions || null);
    // Reset generated images
    setGeneratedImages(
      prompts.map((p) => ({
        id: p.id,
        name: p.name,
        imageData: null,
        isLoading: false,
        error: null,
      }))
    );
  }, [prompts]);

  // Handle color reference image upload
  const handleColorReferenceSelect = useCallback((imageData: string, mimeType: string, fileName: string) => {
    setColorReference(imageData);
    setColorReferenceMimeType(mimeType);
    setColorReferenceFileName(fileName);
  }, []);

  // Clear color reference
  const handleClearColorReference = useCallback(() => {
    setColorReference(null);
    setColorReferenceFileName(null);
  }, []);

  // Clear reference image
  const handleClearReferenceImage = useCallback(() => {
    setReferenceImage(null);
    setReferenceFileName(null);
    setReferenceDimensions(null);
    // Reset generated images
    setGeneratedImages(
      prompts.map((p) => ({
        id: p.id,
        name: p.name,
        imageData: null,
        isLoading: false,
        error: null,
      }))
    );
  }, [prompts]);

  // Handle settings change
  const handleSettingsChange = useCallback((newSettings: Settings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  }, []);

  // Handle prompts save
  const handlePromptsSave = useCallback((newPrompts: PromptConfig[]) => {
    setPrompts(newPrompts);
    savePrompts(newPrompts);
    // Clear all generated images when prompts change (add/remove/reorder/edit)
    // This is important for sequential modes where stage order affects output
    setGeneratedImages(
      newPrompts.map((prompt) => ({
        id: prompt.id,
        name: prompt.name,
        imageData: null,
        isLoading: false,
        error: null,
      }))
    );
  }, []);

  // Handle prompts reset
  const handlePromptsReset = useCallback(() => {
    const defaultPrompts = resetPrompts();
    setPrompts(defaultPrompts);
    // Rebuild generated images to match default prompts
    setGeneratedImages(
      defaultPrompts.map((p) => ({
        id: p.id,
        name: p.name,
        imageData: null,
        isLoading: false,
        error: null,
      }))
    );
  }, []);

  // Resolve 'auto' aspect ratio to concrete ratio based on reference image
  const resolveAspectRatio = useCallback((): ConcreteAspectRatio => {
    if (settings.aspectRatio !== 'auto') {
      return settings.aspectRatio;
    }
    if (referenceDimensions) {
      return calculateClosestAspectRatio(referenceDimensions.width, referenceDimensions.height);
    }
    return '1:1'; // Fallback
  }, [settings.aspectRatio, referenceDimensions]);

  // Generate image for a single stage
  const generateForStage = async (
    stageId: number,
    inputImage: string,
    inputMimeType: string,
    previousOutput?: string,
    previousMimeType?: string
  ): Promise<{ imageData: string; mimeType: string } | null> => {
    const prompt = prompts.find((p) => p.id === stageId);
    if (!prompt) return null;

    // Resolve auto aspect ratio
    const resolvedSettings = {
      ...settings,
      aspectRatio: resolveAspectRatio(),
    };

    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: prompt.prompt,
        inputImage,
        inputMimeType,
        previousOutput,
        previousMimeType,
        includeReference: processingMode === 'sequential-ref',
        colorPrompt: settings.colorPrompt || undefined,
        colorReference: colorReference || undefined,
        colorReferenceMimeType: colorReference ? colorReferenceMimeType : undefined,
        colorPalette: colorPalette || undefined,
        settings: resolvedSettings,
      }),
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Generation failed');
    }

    return {
      imageData: result.imageData,
      mimeType: result.mimeType || 'image/png',
    };
  };

  // Run all stages
  const handleGenerate = async () => {
    if (!referenceImage) {
      alert('Please upload a reference image first');
      return;
    }

    setIsProcessing(true);

    // Reset all images to loading state
    setGeneratedImages(
      prompts.map((p) => ({
        id: p.id,
        name: p.name,
        imageData: null,
        isLoading: true,
        error: null,
      }))
    );

    try {
      if (processingMode === 'parallel') {
        // Parallel mode: all prompts use reference image
        await Promise.all(
          prompts.map(async (prompt) => {
            try {
              const result = await generateForStage(prompt.id, referenceImage, referenceMimeType);
              setGeneratedImages((prev) =>
                prev.map((img) =>
                  img.id === prompt.id
                    ? { ...img, imageData: result?.imageData || null, isLoading: false }
                    : img
                )
              );
            } catch (error) {
              setGeneratedImages((prev) =>
                prev.map((img) =>
                  img.id === prompt.id
                    ? { ...img, error: error instanceof Error ? error.message : 'Failed', isLoading: false }
                    : img
                )
              );
            }
          })
        );
      } else {
        // Sequential or Sequential+Ref mode
        let previousOutput: string | undefined;
        let previousMimeType: string | undefined;
        let chainBroken = false;

        for (const prompt of prompts) {
          // If a previous stage failed, mark remaining stages as skipped
          if (chainBroken) {
            setGeneratedImages((prev) =>
              prev.map((img) =>
                img.id === prompt.id
                  ? { ...img, error: 'Skipped: previous stage failed', isLoading: false }
                  : img
              )
            );
            continue;
          }

          try {
            setGeneratedImages((prev) =>
              prev.map((img) =>
                img.id === prompt.id ? { ...img, isLoading: true } : img
              )
            );

            const inputImage = processingMode === 'sequential' && previousOutput
              ? previousOutput
              : referenceImage;
            const inputMimeType = processingMode === 'sequential' && previousMimeType
              ? previousMimeType
              : referenceMimeType;

            const result = await generateForStage(
              prompt.id,
              inputImage,
              inputMimeType,
              processingMode === 'sequential-ref' ? previousOutput : undefined,
              processingMode === 'sequential-ref' ? previousMimeType : undefined
            );

            if (result) {
              previousOutput = result.imageData;
              previousMimeType = result.mimeType;
            } else {
              // No result means generation failed
              chainBroken = true;
            }

            setGeneratedImages((prev) =>
              prev.map((img) =>
                img.id === prompt.id
                  ? { ...img, imageData: result?.imageData || null, isLoading: false }
                  : img
              )
            );
          } catch (error) {
            chainBroken = true;
            setGeneratedImages((prev) =>
              prev.map((img) =>
                img.id === prompt.id
                  ? { ...img, error: error instanceof Error ? error.message : 'Failed', isLoading: false }
                  : img
              )
            );
          }
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Rerun single stage
  const handleRerun = async (stageId: number) => {
    if (!referenceImage) return;

    setGeneratedImages((prev) =>
      prev.map((img) =>
        img.id === stageId ? { ...img, isLoading: true, error: null } : img
      )
    );

    try {
      // Find the previous stage's output for sequential modes
      let previousOutput: string | undefined;
      let previousMimeType: string | undefined;

      if (processingMode !== 'parallel') {
        // Find the stage index
        const stageIndex = prompts.findIndex((p) => p.id === stageId);
        if (stageIndex > 0) {
          // Get the previous stage's generated image
          const previousStageId = prompts[stageIndex - 1].id;
          const previousImage = generatedImages.find((img) => img.id === previousStageId);
          if (previousImage?.imageData) {
            previousOutput = previousImage.imageData;
            previousMimeType = 'image/png'; // Generated images are PNG
          }
        }
      }

      // Determine input image based on processing mode
      const inputImage = processingMode === 'sequential' && previousOutput
        ? previousOutput
        : referenceImage;
      const inputMimeType = processingMode === 'sequential' && previousMimeType
        ? previousMimeType
        : referenceMimeType;

      const result = await generateForStage(
        stageId,
        inputImage,
        inputMimeType,
        processingMode === 'sequential-ref' ? previousOutput : undefined,
        processingMode === 'sequential-ref' ? previousMimeType : undefined
      );

      setGeneratedImages((prev) =>
        prev.map((img) =>
          img.id === stageId
            ? { ...img, imageData: result?.imageData || null, isLoading: false }
            : img
        )
      );
    } catch (error) {
      setGeneratedImages((prev) =>
        prev.map((img) =>
          img.id === stageId
            ? { ...img, error: error instanceof Error ? error.message : 'Failed', isLoading: false }
            : img
        )
      );
    }
  };

  // Open prompt editor for specific prompt
  const handleEditPrompt = (id: number) => {
    setEditingPromptId(id);
    setShowPromptEditor(true);
  };

  // Download all generated images as a zip
  const handleDownloadAll = async () => {
    const imagesWithData = generatedImages.filter(img => img.imageData);
    if (imagesWithData.length === 0) return;

    const zip = new JSZip();
    const baseName = referenceFileName
      ? referenceFileName.replace(/\.[^/.]+$/, '')
      : 'watercolor';

    imagesWithData.forEach((img, index) => {
      const fileName = `${baseName}_${(index + 1).toString().padStart(2, '0')}_${img.name.toLowerCase().replace(/\s+/g, '-')}.png`;
      // Convert base64 to binary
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
    link.download = `${baseName}_watercolors.zip`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Check if there are any images to download
  const hasDownloadableImages = generatedImages.some(img => img.imageData);

  // Navigation handlers for image modal with cycling
  const imagesWithData = generatedImages.filter(img => img.imageData);
  const currentImageIndex = selectedImage ? imagesWithData.findIndex(img => img.id === selectedImage.id) : -1;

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
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-3xl font-bold">Marcos</h1>
          <p className="text-[var(--muted)] mt-1">
            Transform your images with AI-powered artistic styles
          </p>
        </header>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 border-b border-[var(--border)]">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px ${
                activeTab === tab.id
                  ? 'border-[var(--primary)] text-[var(--primary)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)] hover:border-[var(--border)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Style Transfer Tab */}
        {activeTab === 'style-transfer' && <StyleTransferPanel />}

        {/* Presets Tab */}
        {activeTab === 'presets' && <PresetManager />}

        {/* Watercolor Tab */}
        {activeTab === 'watercolor' && (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <aside className="w-full lg:w-80 flex-shrink-0 space-y-4">
            {/* Reference Image Upload */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-lg">Reference Image</h2>
                {referenceImage && (
                  <button
                    onClick={handleClearReferenceImage}
                    className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
              <ImageUpload
                onImageSelect={handleImageSelect}
                currentImage={referenceImage}
                fileName={referenceFileName}
              />
            </div>

            {/* Color Reference Image Upload */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-lg">Color Reference</h2>
                {colorReference && (
                  <button
                    onClick={handleClearColorReference}
                    className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
              <p className="text-xs text-[var(--muted)] mb-3">
                Optional: Upload an image to extract colors from
              </p>
              <ImageUpload
                onImageSelect={handleColorReferenceSelect}
                currentImage={colorReference}
                fileName={colorReferenceFileName}
              />
            </div>

            {/* Color Palette */}
            <ColorPalettePanel
              palette={colorPalette}
              onPaletteChange={setColorPalette}
              colorReferenceImage={colorReference}
              colorReferenceMimeType={colorReferenceMimeType}
            />

            {/* Processing Mode */}
            <ProcessingModeSelector
              mode={processingMode}
              onModeChange={setProcessingMode}
            />

            {/* Prompt Presets */}
            <PresetSelector
              currentPrompts={prompts}
              currentColorPrompt={settings.colorPrompt}
              currentColorPalette={colorPalette}
              onLoadPreset={(preset) => {
                handlePromptsSave(preset.prompts);
                if (preset.colorPrompt !== undefined) {
                  handleSettingsChange({ ...settings, colorPrompt: preset.colorPrompt });
                }
                if (preset.colorPalette) {
                  setColorPalette(preset.colorPalette);
                }
              }}
            />

            {/* Settings */}
            <SettingsPanel
              settings={settings}
              onSettingsChange={handleSettingsChange}
              onOpenPromptEditor={() => {
                setEditingPromptId(null);
                setShowPromptEditor(true);
              }}
            />

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={!referenceImage || isProcessing}
              className={`
                w-full py-3 px-4 text-lg font-medium rounded-lg transition-colors
                ${referenceImage && !isProcessing
                  ? 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]'
                  : 'bg-[var(--border)] text-[var(--muted)] cursor-not-allowed'
                }
              `}
            >
              {isProcessing ? 'Generating...' : 'Generate Watercolors'}
            </button>
          </aside>

          {/* Main Content - Generated Images Grid */}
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
                  Download All (ZIP)
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {generatedImages.map((image, index) => (
                <ImageCard
                  key={image.id}
                  image={image}
                  stageNumber={index + 1}
                  onRerun={handleRerun}
                  onEditPrompt={handleEditPrompt}
                  onImageClick={setSelectedImage}
                  isProcessing={isProcessing}
                />
              ))}
            </div>
          </section>
        </div>
        )}
      </div>

      {/* Prompt Editor Modal */}
      {showPromptEditor && (
        <PromptEditor
          prompts={prompts}
          onSave={handlePromptsSave}
          onReset={handlePromptsReset}
          onClose={() => {
            setShowPromptEditor(false);
            setEditingPromptId(null);
          }}
          editingPromptId={editingPromptId}
        />
      )}

      {/* Image Viewer Modal */}
      {selectedImage && selectedImage.imageData && (
        <ImageModal
          imageData={selectedImage.imageData}
          title={selectedImage.name}
          onClose={() => setSelectedImage(null)}
          onPrev={handlePrevImage}
          onNext={handleNextImage}
          showNavigation={imagesWithData.length > 1}
          referenceImage={referenceImage || undefined}
          referenceMimeType={referenceMimeType}
        />
      )}
    </main>
  );
}
