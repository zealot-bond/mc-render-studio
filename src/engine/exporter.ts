import type {
  BackgroundConfig,
  ExportOptions,
  FilterConfig,
  FrameOverlayConfig,
  RenderMode,
  StrokeShadowConfig,
} from '../types/studio';
import type { CharacterSource, StudioCompositor } from './compositor';

export interface ResolutionPreset {
  id: string;
  name: string;
  width: number;
  height: number;
  aspectLabel: string;
  tier: 'HD' | '2K' | '4K';
}

export interface ExportResult {
  blob: Blob;
  dataUrl: string;
  sizeBytes: number;
}

export const RESOLUTION_PRESETS: ResolutionPreset[] = [
  {
    id: '4k-uhd-169',
    name: '4K YouTube / Scene (16:9)',
    width: 3840,
    height: 2160,
    aspectLabel: '16:9',
    tier: '4K',
  },
  {
    id: 'hd-1080p',
    name: 'HD Thumbnail (16:9)',
    width: 1920,
    height: 1080,
    aspectLabel: '16:9',
    tier: 'HD',
  },
  {
    id: '4k-square',
    name: '4K Square',
    width: 3840,
    height: 3840,
    aspectLabel: '1:1',
    tier: '4K',
  },
  {
    id: 'hd-square',
    name: 'HD Square',
    width: 1920,
    height: 1920,
    aspectLabel: '1:1',
    tier: 'HD',
  },
  {
    id: '2k-qhd',
    name: '2K QHD',
    width: 2560,
    height: 1440,
    aspectLabel: '16:9',
    tier: '2K',
  },
  {
    id: '2k-square',
    name: '2K Square',
    width: 2560,
    height: 2560,
    aspectLabel: '1:1',
    tier: '2K',
  },
  {
    id: '4k-portrait-916',
    name: '4K Shorts / Portrait',
    width: 2160,
    height: 3840,
    aspectLabel: '9:16',
    tier: '4K',
  },
  {
    id: '4k-45-social',
    name: '4K 4:5 Social',
    width: 3072,
    height: 3840,
    aspectLabel: '4:5',
    tier: '4K',
  },
];

function getMimeType(format: ExportOptions['format']): string {
  switch (format) {
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'png':
    default:
      return 'image/png';
  }
}

export function getExportExtension(format: ExportOptions['format']): string {
  switch (format) {
    case 'jpeg':
      return 'jpg';
    case 'webp':
      return 'webp';
    case 'png':
    default:
      return 'png';
  }
}

function normalizeQuality(quality: number): number {
  const normalized = quality > 1 ? quality / 100 : quality;
  return Math.max(0.05, Math.min(1, Number.isFinite(normalized) ? normalized : 0.94));
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Failed to encode export canvas as ${mimeType}`));
        }
      },
      mimeType,
      mimeType === 'image/png' ? undefined : quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read exported blob as Data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Renders the full high-resolution composite (up to native 4K 3840×2160 / 3840×3840+)
 * with high-quality post-processing passes and encodes it to a Blob & Data URL.
 *
 * Supports both `'model'` (2D backdrop + cutout FX) and `'scene'` (full opaque 3D world)
 * render modes, and always disables preview-only thumbnail guides (`showGuides: false`).
 *
 * When `options.transparentOverride` is true in `'model'` mode, forces a transparent alpha
 * background for instant cutout PNG/WebP exports.
 */
export async function exportCompositeImage(
  characterCanvas: CharacterSource,
  background: BackgroundConfig,
  strokeShadow: StrokeShadowConfig,
  filters: FilterConfig,
  frame: FrameOverlayConfig,
  options: ExportOptions,
  compositor: StudioCompositor,
  renderMode: RenderMode = 'model'
): Promise<ExportResult> {
  const width = Math.max(16, Math.min(7680, Math.round(options.width)));
  const height = Math.max(16, Math.min(7680, Math.round(options.height)));
  const isSceneMode = renderMode === 'scene';
  const transparentOverride = !isSceneMode && Boolean(options.transparentOverride);

  // Ensure custom background image is loaded before synchronous high-res composite
  if (
    !isSceneMode &&
    !transparentOverride &&
    background.type === 'image' &&
    background.imageUrl
  ) {
    await compositor.preloadImage(background.imageUrl);
  }

  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = width;
  exportCanvas.height = height;

  const effectiveBackground: BackgroundConfig = transparentOverride
    ? { ...background, type: 'transparent' }
    : background;

  compositor.render(
    exportCanvas,
    characterCanvas,
    effectiveBackground,
    strokeShadow,
    filters,
    frame,
    {
      renderMode,
      highQuality: true,
      transparentOverride,
      ignoreAspectCrop: true,
      showGuides: false,
    }
  );

  const mimeType = getMimeType(options.format);
  const quality = normalizeQuality(options.quality);

  const blob = await canvasToBlob(exportCanvas, mimeType, quality);
  const dataUrl = await blobToDataUrl(blob);

  // Release temporary export canvas backing store promptly
  exportCanvas.width = 1;
  exportCanvas.height = 1;

  return {
    blob,
    dataUrl,
    sizeBytes: blob.size,
  };
}

/**
 * Triggers a browser file download for an exported image Blob.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const safeName = filename.trim() || 'skinforge-render.png';
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Formats byte counts cleanly for export UI readouts (e.g., "4.82 MB").
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
