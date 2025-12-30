# Task: Build a watercolor art transformation web app using Google Gemini image generation

## Overview
A web application where users upload a reference image that gets transformed through 4 artistic prompts (pencil sketch → tea wash → milk phase → finished watercolor) using Google Gemini. Users can choose sequential, parallel, or hybrid processing modes.

---

## Checklist

### Phase 1: Project Setup
- [ ] Initialize Next.js/React project with TypeScript
- [ ] Install dependencies (@google/genai, mime, etc.)
- [ ] Set up environment variables for GEMINI_API_KEY
- [ ] Create basic project structure (components, lib, types)

### Phase 2: Core UI Components
- [ ] Create main layout with header and settings panel
- [ ] Build image upload component (drag & drop + file picker)
- [ ] Create image display grid (4 outputs with labels)
- [ ] Add processing mode selector (Sequential / Parallel / Sequential+Reference)
- [ ] Build individual image card with rerun button and prompt edit

### Phase 3: Settings Panel
- [ ] Resolution selector (1K, 2K, 4K)
- [ ] Aspect ratio dropdown (1:1, 2:3, 3:2, 3:4, 4:3, 16:9, etc.)
- [ ] Temperature slider
- [ ] Prompt editor for all 4 prompts (collapsible/modal)
- [ ] Save settings to localStorage
- [ ] Load settings from localStorage on mount

### Phase 4: Gemini API Integration
- [ ] Create API route/service for Gemini calls
- [ ] Implement image-to-image transformation function
- [ ] Handle base64 encoding of uploaded images
- [ ] Implement streaming response handling
- [ ] Add error handling and retry logic

### Phase 5: Processing Modes
- [ ] Implement Sequential mode (output N → input N+1)
- [ ] Implement Parallel mode (reference → all 4 prompts)
- [ ] Implement Sequential+Reference mode (reference + previous output → next prompt)
- [ ] Add progress indicators for each stage

### Phase 6: The 4 Prompts
- [ ] Store default prompts in config/constants
- [ ] Prompt 1: Gestural pencil sketch preparation
- [ ] Prompt 2: Tea wash phase (ultra-translucent)
- [ ] Prompt 3: Milk phase (mid-development)
- [ ] Prompt 4: Finished luminous watercolor

### Phase 7: Polish & UX
- [ ] Add loading states and spinners
- [ ] Implement image download buttons
- [ ] Add zoom/fullscreen view for outputs
- [ ] Mobile responsive design
- [ ] Keyboard shortcuts (if applicable)

### Phase 8: Testing & Validation
- [ ] Add unit tests for utility functions
- [ ] Run unit tests
- [ ] Fix failures until green
- [ ] Run lint/typecheck
- [ ] Test all 3 processing modes end-to-end
- [ ] Final validation: run full test suite

- [ ] DONE: write "COMPLETION_PROMISE_MET" at the end of this file

---

## Technical Notes

### Gemini API Config
```typescript
const config = {
  responseModalities: ['IMAGE', 'TEXT'],
  imageConfig: {
    imageSize: '1K', // or '2K', '4K'
  },
};
const model = 'gemini-3-pro-image-preview'; // Nano Banana Pro
```

### Processing Modes
1. **Sequential**: ref → P1 → out1 → P2 → out2 → P3 → out3 → P4 → out4
2. **Parallel**: ref → P1, ref → P2, ref → P3, ref → P4 (concurrent)
3. **Sequential+Ref**: (ref) → P1 → (ref+out1) → P2 → (ref+out2) → P3 → (ref+out3) → P4

### Default Prompts (stored in prompts.ts)
1. Gestural pencil sketch
2. Tea wash (light translucent)
3. Milk phase (midtones, dimension)
4. Finished luminous watercolor

### localStorage Keys
- `marcos_settings` - resolution, aspectRatio, temperature
- `marcos_prompts` - array of 4 custom prompts

---

## Reference
- Gemini Image Gen Docs: https://ai.google.dev/gemini-api/docs/image-generation
- Model: `gemini-3-pro-image-preview`
- Supported sizes: 1K, 2K, 4K
- Supported aspect ratios: 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9

---

<!-- When all tasks are complete and validators pass, add this line: -->
<!-- COMPLETION_PROMISE_MET -->
