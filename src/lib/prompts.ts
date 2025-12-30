import { PromptConfig } from '@/types';

export const DEFAULT_PROMPTS: PromptConfig[] = [
  {
    id: 1,
    name: 'Pencil Sketch',
    description: 'Gestural pencil sketch preparation for watercolor',
    prompt: `Transform this image into a loose, gestural pencil sketch as preparation for a watercolor painting. Apply these specific techniques:

LINE QUALITY: Light, economical graphite lines — every mark must have a purpose. Use long, flowing gestural strokes rather than short, scratchy marks. Lines should feel confident and searching, not tight or overworked.

STRUCTURE: Reduce the figure to simplified geometric forms — spheres, cylinders, boxes, triangles. Map the major anatomical landmarks: the curve of the spine, the angle of shoulders versus hips (typically opposite), the tilt of the head. Capture the "gesture" or movement of the pose.

SHAPES: Focus on large shape relationships — the overall silhouette, major positive and negative spaces. Draw the boundaries of big forms, not small details. Think of recognising someone from a distance with minimal visual information.

VALUES: Lightly indicate the separation between light and shadow as simple shape boundaries. Do NOT render or shade — just map where the shadow shapes fall. Everything reduces to two values: light mass and shadow mass.

EDGES: Mark only the most important structural edges — where major forms meet, where the strongest light/shadow transitions occur. These act as guides for the painting phase.

PROPORTIONS: Use relational measurements — how does the head size relate to the torso? Where do the hips fall relative to the full height? What angles connect key points (shoulders, elbows, hips, knees)?

DETAIL LEVEL: Minimal. Features like eyes, nose, mouth should be indicated with simple placement marks, not drawn in detail. Hair is a mass, not individual strands. Hands and feet are simplified shapes.

RESTRAINT: Resist the urge to refine. The sketch should take minutes, not hours. It's a roadmap, not a finished drawing. Leave room for the watercolor to do its work.

OVERALL EFFECT: A light, loose structural sketch that maps proportion, gesture, major shapes, and the pattern of light and shadow. The drawing should feel like shorthand notes — just enough information to guide confident painting. Visible pencil lines that will peek through transparent washes, adding life to the final painting.`,
  },
  {
    id: 2,
    name: 'Tea Wash',
    description: 'Early ultra-translucent watercolor phase',
    prompt: `Transform this image into a watercolor painting in the early "tea wash" phase. Apply these specific techniques:

PAINT CONSISTENCY: Ultra-translucent, highly diluted washes with a watery, tea-like transparency. The white paper should glow through every stroke.

VALUES: Render ONLY the lightest values. Everything should appear pale, luminous, and understated. Avoid any darks or strong midtones. The entire image should feel 2-3 stops overexposed.

COVERAGE: Soft, flowing washes covering large unified areas. No hard edges except where wet paint meets dry paper naturally. Colours should bleed and blend into each other with soft, diffused boundaries.

DETAIL LEVEL: Minimal. Focus only on large shapes and masses. No fine details, no sharp definitions. Features should be suggested rather than defined — almost ghostly.

COLOUR: Muted, diluted pigments. Colours should look like watercolour paint heavily thinned with water — pale peaches, soft blues, gentle yellows. Nothing saturated or intense.

TEXTURE: Visible watercolour paper texture showing through the transparent washes. Natural water blooms, subtle granulation, and organic paint flow patterns.

OVERALL EFFECT: The image should look like an unfinished watercolour base layer — ethereal, delicate, and luminous, as if waiting for subsequent layers to bring it to completion. Preserve large areas of near-white paper.`,
  },
  {
    id: 3,
    name: 'Milk Phase',
    description: 'Mid-development watercolor with midtones',
    prompt: `Transform this image into a watercolor painting in the mid-development "milk" phase. Apply these specific techniques:

PAINT CONSISTENCY: Semi-opaque, creamy washes with moderate pigment density — thicker than a light wash but still fluid. Like milk in water, the paint should have body but remain workable.

VALUES: Establish the MIDTONE range. Build dimensional shadow shapes while preserving lighter areas from beneath. The image should have clear light and shadow separation but avoid the darkest darks. Think middle 50% of the value scale.

COVERAGE: Layer semi-opaque colour over lighter base tones. Some areas show the luminous underwash glowing through, while shadow shapes gain substance and form. Mix of soft edges (wet-on-wet) and slightly firmer edges (wet-on-dry).

DETAIL LEVEL: Moderate. Define major forms — facial planes, shadow shapes, clothing folds, background masses. Features become recognisable but not crisply rendered. Eyes, nose, and mouth are shaped but not sharply detailed.

COLOUR: Richer pigment saturation than the base layer. Introduce colour temperature variation — warmer tones in light areas, cooler tones in shadows. Colours have presence but aren't at maximum intensity.

TEXTURE: Visible brushwork with varied stroke quality. Some soft diffusions where paint flows together, some more controlled marks. Watercolour granulation and subtle colour separation within washes.

OVERALL EFFECT: The image should look like a watercolour painting with established dimension and form, but still lacking the final punch of darkest accents and sharpest details. Three-dimensional but slightly soft, like viewing through a gentle haze.`,
  },
  {
    id: 4,
    name: 'Finished Watercolor',
    description: 'Complete luminous watercolor painting',
    prompt: `Transform this image into a finished luminous watercolor painting in the figurative realism tradition. Apply these specific techniques:

LUMINOSITY: Preserve the glowing, light-filled quality throughout. The white paper should radiate through the painting, especially in illuminated skin areas and white fabrics. Light areas should feel like actual sunlight, not just pale paint.

DARK ACCENTS: Apply the darkest values with EXTREME RESTRAINT — only in the deepest recesses: inner corners of eyes, pupils, nostrils, where lips meet, the darkest folds of hair. These accents should be small, precise marks that make the painting "click" without overwhelming it. Darks should feel like punctuation, not paragraphs.

EDGES: Predominantly SOFT and LOST. Let forms melt into each other — hair dissolving into shadow, figure edges bleeding into background, fabric folds blending together. Reserve hard, crisp edges ONLY for the primary focal point (typically the eyes or face). Most of the painting should have an atmospheric, dreamy softness.

HAIR: Treat as flowing, liquid masses with tonal variation — NOT uniformly dark. Allow strands to disappear and reappear. Mix warm and cool tones within the hair. Let edges dissolve into skin and background.

SKIN: Luminous and translucent with visible colour variation — warm peaches and yellows in light, cooler violets, blues and muted greens in shadows. Subtle transitions, not harsh modelling. The underlying paper glow should feel like light penetrating skin.

FABRIC/CLOTHING: White or light fabrics should remain largely as white paper with minimal, suggestive marks indicating folds and patterns. Resist the urge to overwork. Less is more.

BACKGROUND: Soft, atmospheric, subordinate to the figure. Colours should complement but not compete. Allow organic watercolour effects — blooms, granulation, soft gradations. Edges between figure and background should be selectively lost.

BRUSHWORK: Visible and confident but not fussy. A mix of flowing wet-into-wet passages and selective controlled marks. Embrace watercolour "accidents" — blooms, backruns, colour granulation, organic paint flow. The medium should feel alive.

COLOUR TEMPERATURE: Create rich warm/cool interplay. Warm light areas contrasting with cool shadows. Introduce unexpected colour notes — hints of violet in shadows, touches of warmth in cool areas. Colours should feel observed from life, not formulaic.

RESTRAINT: The painting should feel FRESH and IMMEDIATE, not overworked. Know when to stop. Large areas should remain simple and understated so that detailed areas have impact. Empty space and simplicity are features, not flaws.

OVERALL EFFECT: A luminous, atmospheric watercolour portrait with a dreamy, light-filled quality. Soft and ethereal overall with selective moments of sharp focus. The figure should feel bathed in natural light, present yet poetic. Balance between realistic observation and painterly abstraction. The painting should breathe.`,
  },
];
