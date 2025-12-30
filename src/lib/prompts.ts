import { PromptConfig } from '@/types';

// Anchor instruction to ensure model transforms the input image rather than generating new content
const ANCHOR = `CRITICAL: Transform the PROVIDED INPUT IMAGE. Maintain the EXACT same composition, pose, subject, and scene. Do NOT generate a new image - output must be recognizably the same scene rendered in a different style.

`;

export const DEFAULT_PROMPTS: PromptConfig[] = [
  {
    id: 1,
    name: 'Pencil Sketch',
    description: 'Gestural pencil sketch preparation for watercolor',
    prompt: ANCHOR + `Render as a loose, gestural pencil sketch for watercolor preparation:

LINE QUALITY: Light, economical graphite lines with purpose. Long, flowing gestural strokes, not short scratchy marks. Confident and searching, not tight.

STRUCTURE: Simplify to geometric forms - spheres, cylinders, boxes. Map anatomical landmarks: spine curve, shoulder/hip angles, head tilt.

SHAPES: Focus on silhouette and major positive/negative spaces. Draw big form boundaries, not details.

VALUES: Lightly indicate light/shadow separation as shape boundaries. Two values only: light mass and shadow mass.

EDGES: Mark only important structural edges where major forms meet.

DETAIL: Minimal. Features as simple placement marks. Hair as mass. Simplified hands/feet.

OVERALL: Light, loose structural sketch mapping proportion, gesture, shapes, and light pattern. Shorthand notes for painting.`,
  },
  {
    id: 2,
    name: 'Tea Wash',
    description: 'Early ultra-translucent watercolor phase',
    prompt: ANCHOR + `Render as an early "tea wash" watercolor phase:

PAINT: Ultra-translucent, highly diluted washes. White paper glows through every stroke.

VALUES: ONLY lightest values. Pale, luminous, understated. 2-3 stops overexposed feel.

COVERAGE: Soft, flowing washes over large unified areas. Colors bleed and blend with soft, diffused boundaries.

DETAIL: Minimal. Large shapes and masses only. Features suggested, almost ghostly.

COLOR: Muted, diluted pigments - pale peaches, soft blues, gentle yellows. Nothing saturated.

TEXTURE: Visible paper texture. Natural water blooms, subtle granulation.

OVERALL: Unfinished watercolor base layer - ethereal, delicate, luminous. Large areas of near-white paper preserved.`,
  },
  {
    id: 3,
    name: 'Milk Phase',
    description: 'Mid-development watercolor with midtones',
    prompt: ANCHOR + `Render as a mid-development "milk phase" watercolor:

PAINT: Semi-opaque, creamy washes with moderate pigment density. Like milk in water - body but workable.

VALUES: Establish MIDTONE range. Clear light/shadow separation but avoid darkest darks. Middle 50% of value scale.

COVERAGE: Layer semi-opaque color over lighter base. Some luminous underwash shows through. Mix of soft and firmer edges.

DETAIL: Moderate. Define major forms - facial planes, shadow shapes, clothing folds. Features recognizable but not crisp.

COLOR: Richer saturation than base. Warm tones in light, cooler in shadows.

TEXTURE: Visible brushwork with varied stroke quality. Some soft diffusions, some controlled marks.

OVERALL: Established dimension and form, but lacking final dark accents and sharp details. Three-dimensional but soft.`,
  },
  {
    id: 4,
    name: 'Finished Watercolor',
    description: 'Complete luminous watercolor painting',
    prompt: ANCHOR + `Render as a finished luminous watercolor in figurative realism tradition:

LUMINOSITY: Glowing, light-filled quality. White paper radiates through, especially in lit skin and white fabrics.

DARK ACCENTS: EXTREME RESTRAINT - only in deepest recesses (eye corners, pupils, nostrils, lip meeting, darkest hair folds). Small, precise marks. Darks as punctuation, not paragraphs.

EDGES: Predominantly SOFT and LOST. Forms melt together - hair into shadow, figure into background. Hard edges ONLY at primary focal point (eyes/face).

SKIN: Luminous, translucent with color variation - warm peaches/yellows in light, cooler violets/blues in shadows.

HAIR: Flowing liquid masses with tonal variation, not uniformly dark. Strands disappear and reappear.

BACKGROUND: Soft, atmospheric, subordinate. Organic watercolor effects - blooms, granulation, soft gradations.

RESTRAINT: Fresh and immediate, not overworked. Large simple areas so detailed areas have impact.

OVERALL: Luminous, atmospheric watercolor portrait. Dreamy, light-filled. Soft overall with selective sharp focus. Present yet poetic.`,
  },
];
