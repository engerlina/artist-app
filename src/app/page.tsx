'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ImageUpload,
  ImageCard,
  ImageModal,
  SettingsPanel,
  ProcessingModeSelector,
  PromptEditor,
} from '@/components';
import {
  Settings,
  PromptConfig,
  GeneratedImage,
  ProcessingMode,
  DEFAULT_SETTINGS,
} from '@/types';
import { loadSettings, saveSettings, loadPrompts, savePrompts, resetPrompts } from '@/lib/storage';
import { DEFAULT_PROMPTS } from '@/lib/prompts';

export default function Home() {
  // State
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [referenceMimeType, setReferenceMimeType] = useState<string>('image/jpeg');
  const [referenceFileName, setReferenceFileName] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [prompts, setPrompts] = useState<PromptConfig[]>(DEFAULT_PROMPTS);
  const [processingMode, setProcessingMode] = useState<ProcessingMode>('sequential');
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
    setPrompts(loadPrompts());
  }, []);

  // Handle image upload
  const handleImageSelect = useCallback((imageData: string, mimeType: string, fileName: string) => {
    setReferenceImage(imageData);
    setReferenceMimeType(mimeType);
    setReferenceFileName(fileName);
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
    // Update generated images names
    setGeneratedImages((prev) =>
      prev.map((img) => {
        const prompt = newPrompts.find((p) => p.id === img.id);
        return prompt ? { ...img, name: prompt.name } : img;
      })
    );
  }, []);

  // Handle prompts reset
  const handlePromptsReset = useCallback(() => {
    const defaultPrompts = resetPrompts();
    setPrompts(defaultPrompts);
    setGeneratedImages((prev) =>
      prev.map((img) => {
        const prompt = defaultPrompts.find((p) => p.id === img.id);
        return prompt ? { ...img, name: prompt.name } : img;
      })
    );
  }, []);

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
          settings,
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

        for (const prompt of prompts) {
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
            }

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
            // Continue to next stage even if one fails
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
      // For rerun, use reference image (simplified - could be enhanced to use previous outputs)
      const result = await generateForStage(stageId, referenceImage, referenceMimeType);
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

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold">Marcos</h1>
          <p className="text-[var(--muted)] mt-1">
            Transform your images into beautiful watercolor paintings
          </p>
        </header>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <aside className="w-full lg:w-80 flex-shrink-0 space-y-4">
            {/* Reference Image Upload */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
              <h2 className="font-semibold text-lg mb-3">Reference Image</h2>
              <ImageUpload
                onImageSelect={handleImageSelect}
                currentImage={referenceImage}
                fileName={referenceFileName}
              />
            </div>

            {/* Processing Mode */}
            <ProcessingModeSelector
              mode={processingMode}
              onModeChange={setProcessingMode}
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
            <h2 className="font-semibold text-lg mb-4">Generated Images</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {generatedImages.map((image) => (
                <ImageCard
                  key={image.id}
                  image={image}
                  onRerun={handleRerun}
                  onEditPrompt={handleEditPrompt}
                  onImageClick={setSelectedImage}
                  isProcessing={isProcessing}
                />
              ))}
            </div>
          </section>
        </div>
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
        />
      )}
    </main>
  );
}
