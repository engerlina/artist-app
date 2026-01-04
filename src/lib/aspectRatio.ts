import { ConcreteAspectRatio, CONCRETE_ASPECT_RATIOS } from '@/types';

/**
 * Parses an aspect ratio string like "16:9" into a numeric value
 */
function parseRatio(ratio: ConcreteAspectRatio): number {
  const [w, h] = ratio.split(':').map(Number);
  return w / h;
}

/**
 * Calculates the closest matching aspect ratio from the available options
 * based on the given image dimensions.
 */
export function calculateClosestAspectRatio(
  width: number,
  height: number
): ConcreteAspectRatio {
  if (width <= 0 || height <= 0) {
    return '1:1'; // Fallback for invalid dimensions
  }

  const imageRatio = width / height;

  let closestRatio: ConcreteAspectRatio = '1:1';
  let smallestDiff = Infinity;

  for (const ratio of CONCRETE_ASPECT_RATIOS) {
    const ratioValue = parseRatio(ratio);
    const diff = Math.abs(imageRatio - ratioValue);

    if (diff < smallestDiff) {
      smallestDiff = diff;
      closestRatio = ratio;
    }
  }

  return closestRatio;
}

/**
 * Gets image dimensions from a base64 encoded image string.
 * Returns a promise that resolves to { width, height }.
 */
export function getImageDimensions(
  base64Data: string,
  mimeType: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    img.src = `data:${mimeType};base64,${base64Data}`;
  });
}
