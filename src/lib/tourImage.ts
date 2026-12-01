/** @license Apache-2.0 */
/**
 * Client-side image compression for tour photos.
 * Compresses to max 4000px, JPEG ~85% — keeps tours fast on mobile
 * without visible quality loss, and stays under storage/serving limits.
 */

const MAX_DIM = 4000;
const JPEG_QUALITY = 0.85;

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
}

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(new Error('Failed to read image')); };
    img.src = url;
  });
}

export async function compressImageFile(file: File): Promise<CompressedImage> {
  const img = await loadImageFromFile(file);
  let { width, height } = img;

  // Downscale so the longest edge is at most MAX_DIM
  const scale = Math.min(1, MAX_DIM / Math.max(width, height));
  width = Math.round(width * scale);
  height = Math.round(height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // White background fill (JPEG has no alpha)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
  });
  if (!blob) throw new Error('Compression failed');

  return { blob, width, height };
}

/** Generates a storage path: tours/{propertyId}/{sceneId}.jpg */
export function tourStoragePath(propertyId: string, sceneId: string): string {
  return `tours/${propertyId}/${sceneId}.jpg`;
}

/** Extracts the object key from a public storage URL */
export function objectKeyFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const match = u.pathname.match(/\/object\/public\/(.+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch { return null; }
}
