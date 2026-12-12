import JSZip from "jszip";

export interface LoadedRasterImage {
  id: string;
  file: File;
  name: string;
  size: number;
  width: number;
  height: number;
  originalUrl: string;
  imageElement: HTMLImageElement;
  processedUrl: string;
  processedBlob: Blob | null;
  processedSizeBytes: number;
  transparentPixelPercent: number;
}

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_BATCH_IMAGES = 10;

export const SUPPORTED_MIME_TYPES = ["image/png", "image/jpeg", "image/jpg"];
export const SUPPORTED_EXTENSIONS = [".png", ".jpg", ".jpeg"];

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const lower = file.name.toLowerCase();
  const hasValidExt = SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const hasValidMime = SUPPORTED_MIME_TYPES.includes(file.type.toLowerCase());

  if (!hasValidExt && !hasValidMime) {
    return {
      valid: false,
      error: `Unsupported file type "${file.name}". Please upload PNG or JPG images only.`,
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" is ${formatBytes(
        file.size
      )}, which exceeds the 10 MB limit per image.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `"${file.name}" appears to be empty.`,
    };
  }

  return { valid: true };
}

export async function decodeRasterFile(file: File): Promise<{
  width: number;
  height: number;
  originalUrl: string;
  imageElement: HTMLImageElement;
}> {
  const originalUrl = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 0;
      const height = img.naturalHeight || 0;
      if (width === 0 || height === 0) {
        URL.revokeObjectURL(originalUrl);
        reject(new Error(`"${file.name}" has zero dimensions.`));
        return;
      }
      resolve({ width, height, originalUrl, imageElement: img });
    };
    img.onerror = () => {
      URL.revokeObjectURL(originalUrl);
      reject(new Error(`Failed to decode "${file.name}". Please upload a valid PNG or JPG.`));
    };
    img.src = originalUrl;
  });
}

/**
 * Removes white/near-white pixels brighter than or equal to threshold [200..255].
 * When softenEdges is enabled, applies 1-pixel edge feathering and white-halo un-premultiplication
 * around cut boundaries so dark marks and light graphics stay crisp without jagged edges.
 */
export async function processWhiteRemoval(
  imageElement: HTMLImageElement,
  width: number,
  height: number,
  threshold: number,
  softenEdges: boolean
): Promise<{ blob: Blob; dataUrl: string; transparentPixelPercent: number }> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: true, willReadFrequently: true });
  if (!ctx) {
    throw new Error("Could not create browser Canvas 2D context.");
  }

  ctx.drawImage(imageElement, 0, 0, width, height);
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const totalPixels = width * height;

  const removedMask = new Uint8Array(totalPixels);
  let transparentCount = 0;

  for (let i = 0; i < totalPixels; i++) {
    const off = i * 4;
    const r = data[off];
    const g = data[off + 1];
    const b = data[off + 2];
    const a = data[off + 3];

    if (a === 0) {
      removedMask[i] = 1;
      transparentCount++;
      continue;
    }

    const minChannel = Math.min(r, g, b);
    if (minChannel >= threshold) {
      data[off + 3] = 0;
      removedMask[i] = 1;
      transparentCount++;
    }
  }

  if (softenEdges) {
    const copyRgba = new Uint8ClampedArray(data);
    const featherBand = 40;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (removedMask[idx] === 1) continue;

        const off = idx * 4;
        const origA = copyRgba[off + 3];
        if (origA === 0) continue;

        let cardinalRemoved = 0;
        let diagonalRemoved = 0;

        if (x > 0 && removedMask[idx - 1] === 1) cardinalRemoved++;
        if (x < width - 1 && removedMask[idx + 1] === 1) cardinalRemoved++;
        if (y > 0 && removedMask[idx - width] === 1) cardinalRemoved++;
        if (y < height - 1 && removedMask[idx + width] === 1) cardinalRemoved++;

        if (x > 0 && y > 0 && removedMask[idx - width - 1] === 1) diagonalRemoved++;
        if (x < width - 1 && y > 0 && removedMask[idx - width + 1] === 1) diagonalRemoved++;
        if (x > 0 && y < height - 1 && removedMask[idx + width - 1] === 1) diagonalRemoved++;
        if (x < width - 1 && y < height - 1 && removedMask[idx + width + 1] === 1) diagonalRemoved++;

        const totalNeighborRemoved = cardinalRemoved + diagonalRemoved;
        if (totalNeighborRemoved === 0) continue;

        const r = copyRgba[off];
        const g = copyRgba[off + 1];
        const b = copyRgba[off + 2];
        const minChannel = Math.min(r, g, b);

        const coverageWeight = 1 - (cardinalRemoved * 0.14 + diagonalRemoved * 0.05);

        let toneWeight = 1.0;
        if (minChannel >= threshold - featherBand) {
          toneWeight = Math.max(0.12, (threshold - minChannel) / featherBand);
        }

        const effectiveFactor = Math.max(0.1, Math.min(1, coverageWeight * toneWeight));
        const newAlpha = Math.round(origA * effectiveFactor);
        data[off + 3] = newAlpha;

        if (effectiveFactor < 0.85 && effectiveFactor >= 0.18) {
          const decontam = (channel: number) =>
            Math.max(
              0,
              Math.min(
                255,
                Math.round((channel - (1 - effectiveFactor) * 255) / effectiveFactor)
              )
            );
          data[off] = decontam(r);
          data[off + 1] = decontam(g);
          data[off + 2] = decontam(b);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const transparentPixelPercent =
    totalPixels > 0 ? Math.round((transparentCount / totalPixels) * 100) : 0;

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to export transparent PNG blob."));
        return;
      }
      const dataUrl = canvas.toDataURL("image/png");
      resolve({ blob, dataUrl, transparentPixelPercent });
    }, "image/png");
  });
}

export function buildOutputFileName(originalName: string): string {
  const base = originalName.replace(/\.[^/.]+$/, "");
  return `${base}-transparent.png`;
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadAllAsZip(
  items: LoadedRasterImage[],
  zipName = "transparent-pngs.zip"
): Promise<{ fileCount: number; zipSizeBytes: number }> {
  const zip = new JSZip();
  let count = 0;
  const usedNames = new Set<string>();

  for (const item of items) {
    if (!item.processedBlob) continue;
    let outName = buildOutputFileName(item.name);
    if (usedNames.has(outName)) {
      const base = outName.replace(/\.png$/i, "");
      outName = `${base}-${++count}.png`;
    } else {
      count++;
    }
    usedNames.add(outName);
    zip.file(outName, item.processedBlob);
  }

  const zipBlob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  triggerBlobDownload(zipBlob, zipName);

  return {
    fileCount: usedNames.size,
    zipSizeBytes: zipBlob.size,
  };
}
