export interface OptimizedImageResult {
  file: File;
  width: number;
  height: number;
  originalBytes: number;
  optimizedBytes: number;
  mimeType: string;
}

export interface OptimizeOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

/**
 * Automatically resizes and encodes uploaded photographs to WebP (with JPEG fallback)
 * in the browser before uploading to Supabase Storage, reducing payload sizes while
 * preserving crisp detail for editorial interiors.
 */
export async function optimizeImageFile(
  file: File,
  options: OptimizeOptions = {}
): Promise<OptimizedImageResult> {
  const { maxWidth = 1920, maxHeight = 1920, quality = 0.86 } = options;

  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return {
      file,
      width: 0,
      height: 0,
      originalBytes: file.size,
      optimizedBytes: file.size,
      mimeType: file.type || 'application/octet-stream',
    };
  }

  // Skip re-encoding SVGs
  if (file.type === 'image/svg+xml') {
    return {
      file,
      width: 0,
      height: 0,
      originalBytes: file.size,
      optimizedBytes: file.size,
      mimeType: file.type,
    };
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImage(objectUrl);
      const naturalW = img.naturalWidth || img.width;
      const naturalH = img.naturalHeight || img.height;

      const scale = Math.min(
        1,
        maxWidth / Math.max(1, naturalW),
        maxHeight / Math.max(1, naturalH)
      );
      const targetW = Math.max(1, Math.round(naturalW * scale));
      const targetH = Math.max(1, Math.round(naturalH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return {
          file,
          width: naturalW,
          height: naturalH,
          originalBytes: file.size,
          optimizedBytes: file.size,
          mimeType: file.type,
        };
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const preferredType = canvas.toDataURL('image/webp').startsWith('data:image/webp')
        ? 'image/webp'
        : 'image/jpeg';
      const ext = preferredType === 'image/webp' ? 'webp' : 'jpg';

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), preferredType, quality)
      );

      if (!blob || (blob.size >= file.size && scale === 1)) {
        return {
          file,
          width: naturalW,
          height: naturalH,
          originalBytes: file.size,
          optimizedBytes: file.size,
          mimeType: file.type,
        };
      }

      const baseName = file.name.replace(/\.[^.]+$/, '');
      const optimizedFile = new File([blob], `${baseName}.${ext}`, {
        type: preferredType,
        lastModified: Date.now(),
      });

      return {
        file: optimizedFile,
        width: targetW,
        height: targetH,
        originalBytes: file.size,
        optimizedBytes: optimizedFile.size,
        mimeType: preferredType,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return {
      file,
      width: 0,
      height: 0,
      originalBytes: file.size,
      optimizedBytes: file.size,
      mimeType: file.type,
    };
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
