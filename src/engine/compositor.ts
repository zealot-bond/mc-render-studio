import type {
  AspectRatioPreset,
  BackgroundConfig,
  CapturedShot,
  FilterConfig,
  FrameOverlayConfig,
  RenderMode,
  StrokeShadowConfig,
} from '../types/studio';

export type CharacterSource = HTMLCanvasElement | HTMLImageElement;

export interface CompositeRenderOptions {
  /** Pipeline mode: `'model'` (2D backdrop + cutout FX) or `'scene'` (full opaque 3D world). Defaults to `'model'`. */
  renderMode?: RenderMode;
  /** Preview-only toggle to draw subtle 16:9 rule-of-thirds & YouTube timestamp safe-zone guides when `frame.showThumbnailGuides` is true. Never enabled during export. Defaults to `false`. */
  showGuides?: boolean;
  /** Skip color grading and post-FX filters (used for Before/After comparison). */
  skipFilters?: boolean;
  /** Enable full-precision export passes (e.g., 3x3 unsharp mask, higher stroke ring sampling). */
  highQuality?: boolean;
  /** Force transparent alpha background regardless of BackgroundConfig.type (model mode only). */
  transparentOverride?: boolean;
  /** Render to the full target canvas dimensions without aspect-ratio letterboxing. */
  ignoreAspectCrop?: boolean;
}

export interface SnapshotPreviewOptions extends CompositeRenderOptions {
  /** Optional shared StudioCompositor instance to reuse scratch buffers and image cache. */
  compositor?: StudioCompositor;
}

export interface FrameRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CachedImageEntry {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
  promise: Promise<HTMLImageElement | null>;
}

const ASPECT_RATIO_VALUES: Record<Exclude<AspectRatioPreset, 'free'>, number> = {
  '1:1': 1,
  '16:9': 16 / 9,
  '9:16': 9 / 16,
  '4:5': 4 / 5,
  '3:2': 3 / 2,
};

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function getSourceDimensions(source: CharacterSource): { width: number; height: number } {
  if (source instanceof HTMLImageElement) {
    if (!source.complete || source.naturalWidth === 0 || source.naturalHeight === 0) {
      return { width: 0, height: 0 };
    }
    return { width: source.naturalWidth, height: source.naturalHeight };
  }
  return { width: source.width, height: source.height };
}

/**
 * Computes the centered framed rectangle inside (canvasW, canvasH) for the given AspectRatioPreset.
 */
export function computeAspectFrameRect(
  canvasW: number,
  canvasH: number,
  aspectRatio: AspectRatioPreset,
  ignoreAspectCrop = false
): FrameRect {
  const cw = Math.max(0, Math.round(canvasW));
  const ch = Math.max(0, Math.round(canvasH));
  if (ignoreAspectCrop || aspectRatio === 'free' || cw <= 0 || ch <= 0) {
    return { x: 0, y: 0, width: cw, height: ch };
  }

  const targetRatio = ASPECT_RATIO_VALUES[aspectRatio];
  const currentRatio = cw / ch;

  if (Math.abs(currentRatio - targetRatio) < 0.002) {
    return { x: 0, y: 0, width: cw, height: ch };
  }

  let fw: number;
  let fh: number;
  if (currentRatio > targetRatio) {
    fh = ch;
    fw = Math.round(fh * targetRatio);
  } else {
    fw = cw;
    fh = Math.round(fw / targetRatio);
  }

  fw = Math.max(1, Math.min(cw, fw));
  fh = Math.max(1, Math.min(ch, fh));

  return {
    x: Math.floor((cw - fw) / 2),
    y: Math.floor((ch - fh) / 2),
    width: fw,
    height: fh,
  };
}

/**
 * Computes destination rectangle for the 3D character source inside the active frame (fw, fh).
 * Preserves vertical FOV framing (consistent with Three.js PerspectiveCamera):
 * matches frame height and centers horizontally so cropping 16:9 -> 1:1/4:5/9:16
 * trims side margins without shrinking the character, while expanding to 16:9
 * extends the background cleanly on the sides.
 */
function computeCharacterDrawRect(
  srcW: number,
  srcH: number,
  fw: number,
  fh: number
): FrameRect {
  if (srcW <= 0 || srcH <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const srcAspect = srcW / srcH;
  const dstAspect = fw / fh;
  if (Math.abs(srcAspect - dstAspect) < 0.005) {
    return { x: 0, y: 0, width: fw, height: fh };
  }

  const drawH = fh;
  const drawW = drawH * srcAspect;
  return {
    x: (fw - drawW) * 0.5,
    y: 0,
    width: drawW,
    height: drawH,
  };
}

/**
 * Computes a centered cover source crop rectangle within (srcW, srcH) matching the
 * target frame aspect ratio (fw / fh). Guarantees full-bleed 3D Scenario World framing
 * across 16:9, 1:1, 9:16, 4:5, 3:2, and free ratios with zero distortion or blank margins.
 */
function computeSceneSourceCrop(
  srcW: number,
  srcH: number,
  fw: number,
  fh: number
): FrameRect {
  if (srcW <= 0 || srcH <= 0 || fw <= 0 || fh <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const srcAspect = srcW / srcH;
  const dstAspect = fw / fh;
  if (Math.abs(srcAspect - dstAspect) < 0.002) {
    return { x: 0, y: 0, width: srcW, height: srcH };
  }

  if (srcAspect > dstAspect) {
    const sw = srcH * dstAspect;
    return {
      x: (srcW - sw) * 0.5,
      y: 0,
      width: sw,
      height: srcH,
    };
  }

  const sh = srcW / dstAspect;
  return {
    x: 0,
    y: (srcH - sh) * 0.5,
    width: srcW,
    height: sh,
  };
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = clamp(r, 0, Math.min(w, h) * 0.5);
  ctx.beginPath();
  if (radius <= 0.5) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function hasActiveFilters(filters: FilterConfig): boolean {
  return (
    filters.brightness !== 0 ||
    filters.contrast !== 0 ||
    filters.saturation !== 0 ||
    filters.exposure !== 0 ||
    filters.temperature !== 0 ||
    filters.tint !== 0 ||
    filters.hue !== 0 ||
    filters.sharpness !== 0 ||
    filters.vignette !== 0 ||
    filters.grain !== 0 ||
    filters.chromaticAberration !== 0 ||
    filters.bloom !== 0 ||
    filters.halftone !== 0 ||
    filters.sepia !== 0 ||
    filters.grayscale !== 0
  );
}

/**
 * 2D/4K Post-Processing Compositor for SkinForge 3D.
 *
 * Composites a transparent 3D character render with resolution-independent
 * backgrounds, graphic drop shadows, outer glow, smooth contour stroke,
 * 15+ live color grading & post-FX filters, and frame/watermark overlays.
 *
 * Scratch canvases are pooled internally and only resized on dimension changes
 * to avoid per-frame allocations at 60fps.
 */
export class StudioCompositor {
  private compositeCanvas: HTMLCanvasElement;
  private compositeCtx: CanvasRenderingContext2D;

  private silhouetteCanvas: HTMLCanvasElement;
  private silhouetteCtx: CanvasRenderingContext2D;

  private effectCanvas: HTMLCanvasElement;
  private effectCtx: CanvasRenderingContext2D;

  private auxCanvas: HTMLCanvasElement;
  private auxCtx: CanvasRenderingContext2D;

  private chromaCanvas: HTMLCanvasElement;
  private chromaCtx: CanvasRenderingContext2D;

  private bloomCanvas: HTMLCanvasElement;
  private bloomCtx: CanvasRenderingContext2D;

  private patternTileCanvas: HTMLCanvasElement;
  private patternTileCtx: CanvasRenderingContext2D;

  private grainCanvas: HTMLCanvasElement;
  private grainPattern: CanvasPattern | null = null;

  private imageCache = new Map<string, CachedImageEntry>();
  private onAssetLoaded?: () => void;

  constructor(options?: { onAssetLoaded?: () => void }) {
    this.onAssetLoaded = options?.onAssetLoaded;

    const createScratch = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      const ctx = c.getContext('2d');
      if (!ctx) {
        throw new Error('StudioCompositor: unable to acquire 2D canvas context');
      }
      return [c, ctx];
    };

    [this.compositeCanvas, this.compositeCtx] = createScratch();
    [this.silhouetteCanvas, this.silhouetteCtx] = createScratch();
    [this.effectCanvas, this.effectCtx] = createScratch();
    [this.auxCanvas, this.auxCtx] = createScratch();
    [this.chromaCanvas, this.chromaCtx] = createScratch();
    [this.bloomCanvas, this.bloomCtx] = createScratch();
    [this.patternTileCanvas, this.patternTileCtx] = createScratch();

    this.grainCanvas = this.createMonochromeGrainTile(256);
    this.grainPattern = this.compositeCtx.createPattern(this.grainCanvas, 'repeat');
  }

  /**
   * Registers a callback invoked when an asynchronous background image finishes loading.
   */
  public setOnAssetLoaded(cb?: () => void): void {
    this.onAssetLoaded = cb;
  }

  /**
   * Preloads and caches an image URL (e.g., custom background image or captured shot)
   * so high-res exports and snapshot previews have the image ready synchronously.
   */
  public preloadImage(url: string): Promise<HTMLImageElement | null> {
    const existing = this.imageCache.get(url);
    if (existing) {
      return existing.promise;
    }

    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }

    const entry: CachedImageEntry = {
      img,
      loaded: false,
      failed: false,
      promise: Promise.resolve(null),
    };

    entry.promise = new Promise<HTMLImageElement | null>((resolve) => {
      img.onload = () => {
        entry.loaded = true;
        this.onAssetLoaded?.();
        resolve(img);
      };
      img.onerror = () => {
        entry.failed = true;
        resolve(null);
      };
      img.src = url;
      if (img.complete && img.naturalWidth > 0) {
        entry.loaded = true;
        resolve(img);
      }
    });

    // Keep cache bounded so uploading many backgrounds doesn't leak memory
    if (this.imageCache.size >= 24) {
      const oldestKey = this.imageCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.imageCache.delete(oldestKey);
      }
    }
    this.imageCache.set(url, entry);
    return entry.promise;
  }

  /**
   * Composites the full studio pipeline onto `targetCanvas` at `targetCanvas.width × targetCanvas.height`.
   *
   * - `renderMode === 'model'` (default): 2D backdrop -> drop shadow -> outer glow -> silhouette stroke ->
   *   3D character -> 15+ color grading & FX filters -> bold title overlay -> rounded frame border.
   * - `renderMode === 'scene'`: Full opaque 3D Minecraft world framed edge-to-edge inside the active
   *   aspect rect -> 15+ color grading & FX filters -> bold title overlay -> rounded frame border.
   */
  public render(
    targetCanvas: HTMLCanvasElement,
    character: CharacterSource,
    background: BackgroundConfig,
    strokeShadow: StrokeShadowConfig,
    filters: FilterConfig,
    frame: FrameOverlayConfig,
    options?: CompositeRenderOptions
  ): void {
    const targetW = targetCanvas.width;
    const targetH = targetCanvas.height;
    if (targetW <= 0 || targetH <= 0) return;

    const targetCtx = targetCanvas.getContext('2d');
    if (!targetCtx) return;

    const renderMode: RenderMode = options?.renderMode ?? 'model';
    const isSceneMode = renderMode === 'scene';
    const showGuides = Boolean(options?.showGuides) && Boolean(frame.showThumbnailGuides);

    const srcDims = getSourceDimensions(character);
    const hasSource = srcDims.width > 0 && srcDims.height > 0;

    // Avoid a 1-frame blank flash in 3D Scene mode if the WebGL canvas is mid-resize (0x0)
    if (isSceneMode && !hasSource) return;

    const rect = computeAspectFrameRect(
      targetW,
      targetH,
      frame.aspectRatio,
      options?.ignoreAspectCrop ?? false
    );
    const fw = rect.width;
    const fh = rect.height;
    if (fw <= 0 || fh <= 0) return;

    const scale = Math.min(fw, fh) / 1000;
    const isTransparent =
      !isSceneMode &&
      (Boolean(options?.transparentOverride) || background.type === 'transparent');
    const highQuality = Boolean(options?.highQuality);

    this.ensureSize(this.compositeCanvas, fw, fh);
    const ctx = this.compositeCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, fw, fh);

    if (isSceneMode) {
      // 3D Scenario World Mode:
      // The WebGL source already contains the full opaque 3D Minecraft world (sky dome,
      // sun, clouds, voxel terrain/structures, fog, character, companions, and real 3D shadows).
      // Skip flat 2D backdrop fill and alpha-silhouette stroke/drop-shadow/glow, and cover-frame
      // cleanly into the active aspect rect without distortion.
      const srcCrop = computeSceneSourceCrop(srcDims.width, srcDims.height, fw, fh);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.filter = 'none';
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        character,
        srcCrop.x,
        srcCrop.y,
        srcCrop.width,
        srcCrop.height,
        0,
        0,
        fw,
        fh
      );
      ctx.restore();
    } else {
      // Model Only Mode:
      // 1. Background Layer
      if (!isTransparent) {
        this.renderBackground(ctx, fw, fh, scale, background);
      }

      // Compute character placement
      const charRect = hasSource
        ? computeCharacterDrawRect(srcDims.width, srcDims.height, fw, fh)
        : { x: 0, y: 0, width: 0, height: 0 };

      if (hasSource) {
        // 2. Graphic Cast Drop Shadow
        if (strokeShadow.dropShadowEnabled && strokeShadow.dropShadowOpacity > 0) {
          this.renderDropShadow(ctx, character, charRect, fw, fh, scale, strokeShadow);
        }

        // 3. Outer Glow / Aura
        if (
          strokeShadow.glowEnabled &&
          strokeShadow.glowRadius > 0 &&
          strokeShadow.glowOpacity > 0
        ) {
          this.renderOuterGlow(
            ctx,
            character,
            charRect,
            fw,
            fh,
            scale,
            strokeShadow,
            isTransparent
          );
        }

        // 4. Crisp Silhouette Stroke / Outline
        if (
          strokeShadow.strokeEnabled &&
          strokeShadow.strokeWidth > 0 &&
          strokeShadow.strokeOpacity > 0
        ) {
          this.renderSilhouetteStroke(
            ctx,
            character,
            charRect,
            fw,
            fh,
            scale,
            strokeShadow,
            highQuality
          );
        }

        // 5. Character Layer
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.filter = 'none';
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(character, charRect.x, charRect.y, charRect.width, charRect.height);
        ctx.restore();
      }
    }

    // 6. Live Color Grading & Post-FX Filters (all 15+ filters apply in both Model & Scene modes)
    if (!options?.skipFilters && hasActiveFilters(filters)) {
      this.applyFilters(fw, fh, scale, filters, isTransparent, highQuality);
    }

    // 7. Bold YouTube Thumbnail Text / Title Overlay (drawn inside framed region before rounded clip/border)
    if (frame.textEnabled && frame.textContent.trim().length > 0) {
      this.renderTextOverlay(ctx, fw, fh, scale, frame);
    }

    // 8. Blit framed composite onto targetCanvas with rounded corners & border
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalAlpha = 1;
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.filter = 'none';
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.imageSmoothingQuality = 'high';
    targetCtx.clearRect(0, 0, targetW, targetH);

    const borderRadiusPx = Math.max(0, frame.borderRadius * scale);
    const borderWidthPx = Math.max(0, frame.borderWidth * scale);

    if (borderRadiusPx > 0.5) {
      targetCtx.save();
      traceRoundedRect(targetCtx, rect.x, rect.y, fw, fh, borderRadiusPx);
      targetCtx.clip();
      targetCtx.drawImage(this.compositeCanvas, rect.x, rect.y, fw, fh);
      if (showGuides) {
        this.renderThumbnailGuides(targetCtx, rect, frame.aspectRatio);
      }
      targetCtx.restore();
    } else {
      targetCtx.drawImage(this.compositeCanvas, rect.x, rect.y, fw, fh);
      if (showGuides) {
        targetCtx.save();
        targetCtx.beginPath();
        targetCtx.rect(rect.x, rect.y, fw, fh);
        targetCtx.clip();
        this.renderThumbnailGuides(targetCtx, rect, frame.aspectRatio);
        targetCtx.restore();
      }
    }

    if (borderWidthPx > 0.25) {
      const halfBw = borderWidthPx * 0.5;
      const innerW = Math.max(0, fw - borderWidthPx);
      const innerH = Math.max(0, fh - borderWidthPx);
      const innerRadius = Math.max(0, borderRadiusPx - halfBw);
      targetCtx.save();
      traceRoundedRect(
        targetCtx,
        rect.x + halfBw,
        rect.y + halfBw,
        innerW,
        innerH,
        innerRadius
      );
      targetCtx.strokeStyle = frame.borderColor;
      targetCtx.lineWidth = borderWidthPx;
      targetCtx.stroke();
      targetCtx.restore();
    }

    targetCtx.restore();
  }

  /**
   * Convenience helper that renders the composite into a newly created canvas of size `width × height`.
   */
  public renderToNewCanvas(
    width: number,
    height: number,
    character: CharacterSource,
    background: BackgroundConfig,
    strokeShadow: StrokeShadowConfig,
    filters: FilterConfig,
    frame: FrameOverlayConfig,
    options?: CompositeRenderOptions
  ): HTMLCanvasElement {
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(width));
    out.height = Math.max(1, Math.round(height));
    this.render(out, character, background, strokeShadow, filters, frame, options);
    return out;
  }

  /**
   * Shrinks internal scratch canvases down to 1x1 to free GPU memory (e.g., after a 4K export or unmount).
   */
  public dispose(): void {
    const canvases = [
      this.compositeCanvas,
      this.silhouetteCanvas,
      this.effectCanvas,
      this.auxCanvas,
      this.chromaCanvas,
      this.bloomCanvas,
      this.patternTileCanvas,
    ];
    for (const c of canvases) {
      c.width = 1;
      c.height = 1;
    }
    this.imageCache.clear();
  }

  // ---------------------------------------------------------------------------
  // Stage 1: Background Rendering
  // ---------------------------------------------------------------------------

  private renderBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    scale: number,
    bg: BackgroundConfig
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.filter = 'none';

    switch (bg.type) {
      case 'solid': {
        ctx.fillStyle = bg.color1;
        ctx.fillRect(0, 0, w, h);
        break;
      }

      case 'diagonal': {
        // Signature Two-Tone Diagonal Split — razor-sharp vector edge at any resolution
        ctx.fillStyle = bg.color1;
        ctx.fillRect(0, 0, w, h);

        const diag = Math.hypot(w, h) + 8;
        const rad = (bg.angle * Math.PI) / 180;
        const splitNorm = clamp(bg.splitPosition, 0, 1);
        const offset = (splitNorm - 0.5) * Math.min(w, h) * 1.15;

        ctx.translate(w * 0.5, h * 0.5);
        ctx.rotate(rad);
        ctx.fillStyle = bg.color2;
        ctx.fillRect(offset, -diag, diag * 2, diag * 2);
        break;
      }

      case 'linear': {
        // CSS-style linear gradient rotated by angle degrees
        const rad = ((bg.angle - 90) * Math.PI) / 180;
        const dx = Math.cos(rad);
        const dy = Math.sin(rad);
        const halfLen = (Math.abs(w * dx) + Math.abs(h * dy)) * 0.5;
        const cx = w * 0.5;
        const cy = h * 0.5;
        const grad = ctx.createLinearGradient(
          cx - dx * halfLen,
          cy - dy * halfLen,
          cx + dx * halfLen,
          cy + dy * halfLen
        );
        grad.addColorStop(0, bg.color1);
        grad.addColorStop(1, bg.color2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        break;
      }

      case 'radial': {
        const cx = w * 0.5;
        const cy = h * 0.46;
        const outerR = Math.hypot(w, h) * 0.56;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerR);
        grad.addColorStop(0, bg.color1);
        grad.addColorStop(1, bg.color2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        break;
      }

      case 'pattern': {
        ctx.fillStyle = bg.color1;
        ctx.fillRect(0, 0, w, h);
        this.renderPatternOverlay(ctx, w, h, scale, bg);
        break;
      }

      case 'image': {
        ctx.fillStyle = bg.color1;
        ctx.fillRect(0, 0, w, h);

        if (bg.imageUrl) {
          const entry = this.imageCache.get(bg.imageUrl);
          if (!entry) {
            void this.preloadImage(bg.imageUrl);
          } else if (entry.loaded && !entry.failed && entry.img.naturalWidth > 0) {
            const img = entry.img;
            const userScale = Math.max(0.5, bg.imageScale || 1);
            const blurPx = Math.max(0, bg.imageBlur * scale);
            const coverScale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * userScale;
            // Slight overscan when blurred so edges never fade to transparent
            const overscan = blurPx > 0 ? 1 + (blurPx * 4) / Math.min(w, h) : 1;
            const drawW = img.naturalWidth * coverScale * overscan;
            const drawH = img.naturalHeight * coverScale * overscan;
            const drawX = (w - drawW) * 0.5;
            const drawY = (h - drawH) * 0.5;

            ctx.save();
            if (blurPx > 0.25) {
              ctx.filter = `blur(${blurPx.toFixed(2)}px)`;
            }
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, drawX, drawY, drawW, drawH);
            ctx.restore();

            const dim = clamp(bg.imageDim, 0, 0.95);
            if (dim > 0.001) {
              ctx.fillStyle = `rgba(0, 0, 0, ${dim.toFixed(3)})`;
              ctx.fillRect(0, 0, w, h);
            }
          }
        }
        break;
      }

      case 'transparent':
      default:
        break;
    }

    ctx.restore();
  }

  private renderPatternOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    scale: number,
    bg: BackgroundConfig
  ): void {
    const opacity = clamp(bg.patternOpacity, 0, 1);
    if (opacity <= 0.001) return;

    const pScale = Math.max(4, bg.patternScale || 18);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = bg.color2;

    switch (bg.pattern) {
      case 'halftone': {
        const cell = Math.max(6, Math.round(pScale * scale * 1.45));
        const tileSize = cell * 2;
        this.ensureSize(this.patternTileCanvas, tileSize, tileSize);
        const pCtx = this.patternTileCtx;
        pCtx.setTransform(1, 0, 0, 1, 0, 0);
        pCtx.globalAlpha = 1;
        pCtx.globalCompositeOperation = 'source-over';
        pCtx.filter = 'none';
        pCtx.clearRect(0, 0, tileSize, tileSize);
        pCtx.fillStyle = bg.color2;

        const r = Math.max(1.2, cell * 0.3);
        const coords = [
          [cell * 0.5, cell * 0.5],
          [cell * 1.5, cell * 1.5],
        ];
        for (const [x, y] of coords) {
          pCtx.beginPath();
          pCtx.arc(x, y, r, 0, Math.PI * 2);
          pCtx.fill();
        }
        const pat = ctx.createPattern(this.patternTileCanvas, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, w, h);
        }
        break;
      }

      case 'sunburst': {
        const cx = w * 0.5;
        const cy = h * 0.48;
        const maxR = Math.hypot(w, h) * 0.95;
        const rawRays = Math.round(280 / Math.max(6, pScale));
        const rayPairs = clamp(rawRays, 6, 36);
        const totalSlices = rayPairs * 2;
        const step = (Math.PI * 2) / totalSlices;
        const startOffset = (bg.angle * Math.PI) / 180;

        ctx.beginPath();
        for (let i = 0; i < totalSlices; i += 2) {
          const a0 = startOffset + i * step;
          const a1 = a0 + step;
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a0) * maxR, cy + Math.sin(a0) * maxR);
          ctx.lineTo(cx + Math.cos(a1) * maxR, cy + Math.sin(a1) * maxR);
          ctx.closePath();
        }
        ctx.fill();
        break;
      }

      case 'stripes': {
        const diag = Math.hypot(w, h) + 16;
        const stripeWidth = Math.max(6, pScale * scale * 1.6);
        const pitch = stripeWidth * 2;
        const rad = (bg.angle * Math.PI) / 180;

        ctx.translate(w * 0.5, h * 0.5);
        ctx.rotate(rad);
        for (let x = -diag; x < diag; x += pitch) {
          ctx.fillRect(x, -diag, stripeWidth, diag * 2);
        }
        break;
      }

      case 'checker': {
        const cell = Math.max(6, Math.round(pScale * scale * 1.8));
        const tileSize = cell * 2;
        this.ensureSize(this.patternTileCanvas, tileSize, tileSize);
        const pCtx = this.patternTileCtx;
        pCtx.setTransform(1, 0, 0, 1, 0, 0);
        pCtx.globalAlpha = 1;
        pCtx.globalCompositeOperation = 'source-over';
        pCtx.filter = 'none';
        pCtx.clearRect(0, 0, tileSize, tileSize);
        pCtx.fillStyle = bg.color2;
        pCtx.fillRect(0, 0, cell, cell);
        pCtx.fillRect(cell, cell, cell, cell);

        const pat = ctx.createPattern(this.patternTileCanvas, 'repeat');
        if (pat) {
          if (bg.angle % 360 !== 0) {
            const diag = Math.hypot(w, h) + tileSize;
            ctx.translate(w * 0.5, h * 0.5);
            ctx.rotate((bg.angle * Math.PI) / 180);
            ctx.fillStyle = pat;
            ctx.fillRect(-diag, -diag, diag * 2, diag * 2);
          } else {
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, w, h);
          }
        }
        break;
      }
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Stage 2–4: Silhouette Extraction, Drop Shadow, Glow, Stroke
  // ---------------------------------------------------------------------------

  private buildTintedSilhouette(
    character: CharacterSource,
    charRect: FrameRect,
    fw: number,
    fh: number,
    color: string
  ): void {
    this.ensureSize(this.silhouetteCanvas, fw, fh);
    const sCtx = this.silhouetteCtx;
    sCtx.setTransform(1, 0, 0, 1, 0, 0);
    sCtx.globalAlpha = 1;
    sCtx.filter = 'none';
    sCtx.globalCompositeOperation = 'source-over';
    sCtx.clearRect(0, 0, fw, fh);
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(character, charRect.x, charRect.y, charRect.width, charRect.height);

    sCtx.globalCompositeOperation = 'source-in';
    sCtx.fillStyle = color;
    sCtx.fillRect(0, 0, fw, fh);
    sCtx.globalCompositeOperation = 'source-over';
  }

  private renderDropShadow(
    ctx: CanvasRenderingContext2D,
    character: CharacterSource,
    charRect: FrameRect,
    fw: number,
    fh: number,
    scale: number,
    cfg: StrokeShadowConfig
  ): void {
    this.buildTintedSilhouette(character, charRect, fw, fh, cfg.dropShadowColor);

    const ox = cfg.dropShadowX * scale;
    const oy = cfg.dropShadowY * scale;
    const rawBlur = Math.max(0, cfg.dropShadowBlur);
    // Keep blur <= 2 razor-crisp for stylized hard graphic shadows
    const blurPx = rawBlur <= 2 ? rawBlur * 0.45 * scale : rawBlur * scale;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = clamp(cfg.dropShadowOpacity, 0, 1);
    ctx.filter = blurPx >= 0.35 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.silhouetteCanvas, ox, oy);
    ctx.restore();
  }

  private renderOuterGlow(
    ctx: CanvasRenderingContext2D,
    character: CharacterSource,
    charRect: FrameRect,
    fw: number,
    fh: number,
    scale: number,
    cfg: StrokeShadowConfig,
    isTransparent = false
  ): void {
    this.buildTintedSilhouette(character, charRect, fw, fh, cfg.glowColor);

    const radius = Math.max(0.5, cfg.glowRadius * scale);
    const opacity = clamp(cfg.glowOpacity, 0, 1);

    ctx.save();
    ctx.globalCompositeOperation = isTransparent ? 'source-over' : 'screen';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Pass 1: Wide airy cartoon glow aura
    ctx.globalAlpha = clamp(opacity * 0.62, 0, 1);
    ctx.filter = `blur(${(radius * 1.25).toFixed(2)}px)`;
    ctx.drawImage(this.silhouetteCanvas, 0, 0);

    // Pass 2: Tighter bright inner cartoon rim halo
    ctx.globalAlpha = clamp(opacity * 0.88, 0, 1);
    ctx.filter = `blur(${(radius * 0.36).toFixed(2)}px)`;
    ctx.drawImage(this.silhouetteCanvas, 0, 0);

    ctx.restore();
  }

  private renderSilhouetteStroke(
    ctx: CanvasRenderingContext2D,
    character: CharacterSource,
    charRect: FrameRect,
    fw: number,
    fh: number,
    scale: number,
    cfg: StrokeShadowConfig,
    highQuality: boolean
  ): void {
    this.buildTintedSilhouette(character, charRect, fw, fh, cfg.strokeColor);
    this.ensureSize(this.effectCanvas, fw, fh);

    const eCtx = this.effectCtx;
    eCtx.setTransform(1, 0, 0, 1, 0, 0);
    eCtx.globalAlpha = 1;
    eCtx.globalCompositeOperation = 'source-over';
    eCtx.filter = 'none';
    eCtx.imageSmoothingEnabled = true;
    eCtx.imageSmoothingQuality = 'high';
    eCtx.clearRect(0, 0, fw, fh);

    const radius = Math.max(0.5, cfg.strokeWidth * scale);

    // Build radial rings so thick strokes have zero gaps or pinholes
    const rings: Array<{ r: number; steps: number }> = [];
    if (radius > 16) {
      rings.push({ r: radius * 0.34, steps: 12 });
      rings.push({ r: radius * 0.68, steps: highQuality ? 20 : 16 });
    } else if (radius > 4.5) {
      rings.push({ r: radius * 0.52, steps: 14 });
    }

    const outerSteps = highQuality
      ? clamp(Math.ceil(radius * 2.2), 24, 48)
      : clamp(Math.ceil(radius * 1.6), 16, 32);
    rings.push({ r: radius, steps: outerSteps });

    // Solid center fill
    eCtx.drawImage(this.silhouetteCanvas, 0, 0);

    for (const ring of rings) {
      const angleStep = (Math.PI * 2) / ring.steps;
      for (let i = 0; i < ring.steps; i++) {
        const a = i * angleStep;
        const dx = Math.cos(a) * ring.r;
        const dy = Math.sin(a) * ring.r;
        eCtx.drawImage(this.silhouetteCanvas, dx, dy);
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = clamp(cfg.strokeOpacity, 0, 1);
    ctx.filter = 'none';
    ctx.drawImage(this.effectCanvas, 0, 0);
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Stage 6: Live Color Grading & Post-FX Filters
  // ---------------------------------------------------------------------------

  private applyFilters(
    fw: number,
    fh: number,
    scale: number,
    filters: FilterConfig,
    isTransparent: boolean,
    highQuality: boolean
  ): void {
    const ctx = this.compositeCtx;

    // 6a. GPU-accelerated Canvas2D color filter string
    const exposureMul = Math.pow(2, (filters.exposure / 100) * 1.4);
    const brightnessMul = Math.max(0.05, (1 + filters.brightness / 100) * exposureMul);
    const liveClarityBoost = !highQuality && filters.sharpness > 0 ? (filters.sharpness / 100) * 0.14 : 0;
    const contrastMul = Math.max(0.05, 1 + filters.contrast / 100 + liveClarityBoost);
    const saturateMul = Math.max(0, 1 + filters.saturation / 100);
    const hueDeg = filters.hue;
    const sepiaAmt = clamp(filters.sepia / 100, 0, 1);
    const grayAmt = clamp(filters.grayscale / 100, 0, 1);

    const filterParts: string[] = [];
    if (Math.abs(brightnessMul - 1) > 0.002) {
      filterParts.push(`brightness(${brightnessMul.toFixed(4)})`);
    }
    if (Math.abs(contrastMul - 1) > 0.002) {
      filterParts.push(`contrast(${contrastMul.toFixed(4)})`);
    }
    if (Math.abs(saturateMul - 1) > 0.002) {
      filterParts.push(`saturate(${saturateMul.toFixed(4)})`);
    }
    if (Math.abs(hueDeg) > 0.05) {
      filterParts.push(`hue-rotate(${hueDeg.toFixed(2)}deg)`);
    }
    if (sepiaAmt > 0.002) {
      filterParts.push(`sepia(${sepiaAmt.toFixed(4)})`);
    }
    if (grayAmt > 0.002) {
      filterParts.push(`grayscale(${grayAmt.toFixed(4)})`);
    }

    if (filterParts.length > 0) {
      this.ensureSize(this.auxCanvas, fw, fh);
      this.auxCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.auxCtx.globalAlpha = 1;
      this.auxCtx.globalCompositeOperation = 'source-over';
      this.auxCtx.filter = 'none';
      this.auxCtx.imageSmoothingEnabled = true;
      this.auxCtx.imageSmoothingQuality = 'high';
      this.auxCtx.clearRect(0, 0, fw, fh);
      this.auxCtx.drawImage(this.compositeCanvas, 0, 0);

      ctx.save();
      ctx.clearRect(0, 0, fw, fh);
      ctx.filter = filterParts.join(' ');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.auxCanvas, 0, 0);
      ctx.restore();
    }

    // 6b. Temperature & Tint color-balance overlays
    if (filters.temperature !== 0 || filters.tint !== 0) {
      this.applyTemperatureAndTint(fw, fh, filters.temperature, filters.tint, isTransparent);
    }

    // 6c. Sharpness / Clarity (exact 3x3 unsharp mask in highQuality, fast GPU pass live)
    if (filters.sharpness > 0) {
      if (highQuality) {
        this.applyUnsharpMask(fw, fh, filters.sharpness);
      } else {
        this.applyLiveClarity(fw, fh, filters.sharpness, isTransparent);
      }
    }

    // 6d. Bloom / Highlight Glow
    if (filters.bloom > 0) {
      this.applyBloom(fw, fh, scale, filters.bloom, isTransparent);
    }

    // 6e. Chromatic Aberration (fast offscreen RGB horizontal channel shift)
    if (filters.chromaticAberration > 0) {
      this.applyChromaticAberration(fw, fh, scale, filters.chromaticAberration);
    }

    // 6f. Halftone / Comic Print FX
    if (filters.halftone > 0) {
      this.applyHalftonePrint(fw, fh, scale, filters.halftone, isTransparent);
    }

    // 6g. Vignette
    if (filters.vignette > 0) {
      this.applyVignette(fw, fh, filters.vignette, isTransparent);
    }

    // 6h. Film Grain (pre-generated tiled monochrome noise)
    if (filters.grain > 0) {
      this.applyFilmGrain(fw, fh, scale, filters.grain, isTransparent);
    }
  }

  private applyOverlayPreservingAlpha(
    fw: number,
    fh: number,
    isTransparent: boolean,
    drawOverlay: (ctx: CanvasRenderingContext2D) => void
  ): void {
    const ctx = this.compositeCtx;
    if (!isTransparent) {
      ctx.save();
      drawOverlay(ctx);
      ctx.restore();
      return;
    }

    // Preserve transparent regions by snapshotting alpha before blending and re-masking
    this.ensureSize(this.auxCanvas, fw, fh);
    this.auxCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.auxCtx.globalAlpha = 1;
    this.auxCtx.globalCompositeOperation = 'source-over';
    this.auxCtx.filter = 'none';
    this.auxCtx.imageSmoothingEnabled = true;
    this.auxCtx.imageSmoothingQuality = 'high';
    this.auxCtx.clearRect(0, 0, fw, fh);
    this.auxCtx.drawImage(this.compositeCanvas, 0, 0);

    ctx.save();
    ctx.save();
    drawOverlay(ctx);
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.auxCanvas, 0, 0);
    ctx.restore();
  }

  private applyTemperatureAndTint(
    fw: number,
    fh: number,
    temperature: number,
    tint: number,
    isTransparent: boolean
  ): void {
    this.applyOverlayPreservingAlpha(fw, fh, isTransparent, (ctx) => {
      if (temperature !== 0) {
        const amt = clamp(Math.abs(temperature) / 100, 0, 1);
        const warm = temperature > 0;
        const softColor = warm ? 'rgb(255, 168, 72)' : 'rgb(64, 164, 255)';
        const tintColor = warm ? 'rgb(255, 146, 48)' : 'rgb(56, 148, 255)';

        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = amt * 0.48;
        ctx.fillStyle = softColor;
        ctx.fillRect(0, 0, fw, fh);

        ctx.globalCompositeOperation = 'color';
        ctx.globalAlpha = amt * 0.16;
        ctx.fillStyle = tintColor;
        ctx.fillRect(0, 0, fw, fh);
      }

      if (tint !== 0) {
        const amt = clamp(Math.abs(tint) / 100, 0, 1);
        const magenta = tint > 0;
        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = amt * 0.38;
        ctx.fillStyle = magenta ? 'rgb(235, 76, 198)' : 'rgb(72, 218, 130)';
        ctx.fillRect(0, 0, fw, fh);
      }
    });
  }

  private applyLiveClarity(
    fw: number,
    fh: number,
    sharpness: number,
    isTransparent: boolean
  ): void {
    const amt = clamp(sharpness / 100, 0, 1);
    if (amt <= 0.01) return;

    this.ensureSize(this.auxCanvas, fw, fh);
    this.auxCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.auxCtx.globalAlpha = 1;
    this.auxCtx.globalCompositeOperation = 'source-over';
    this.auxCtx.filter = 'none';
    this.auxCtx.imageSmoothingEnabled = true;
    this.auxCtx.imageSmoothingQuality = 'high';
    this.auxCtx.clearRect(0, 0, fw, fh);
    this.auxCtx.drawImage(this.compositeCanvas, 0, 0);

    const ctx = this.compositeCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = amt * 0.22;
    ctx.filter = 'none';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.auxCanvas, 0, 0);
    if (isTransparent) {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.globalAlpha = 1;
      ctx.drawImage(this.auxCanvas, 0, 0);
    }
    ctx.restore();
  }

  private applyUnsharpMask(fw: number, fh: number, sharpness: number): void {
    const strength = clamp(sharpness / 100, 0, 1) * 0.65;
    if (strength <= 0.005 || fw < 3 || fh < 3) return;

    const ctx = this.compositeCtx;
    const imgData = ctx.getImageData(0, 0, fw, fh);
    const src = imgData.data;
    const dst = new Uint8ClampedArray(src.length);
    const rowStride = fw * 4;

    // Copy border rows/columns verbatim
    dst.set(src);

    const centerWeight = 1 + 4 * strength;
    for (let y = 1; y < fh - 1; y++) {
      let idx = y * rowStride + 4;
      for (let x = 1; x < fw - 1; x++) {
        const up = idx - rowStride;
        const down = idx + rowStride;
        const left = idx - 4;
        const right = idx + 4;

        dst[idx] =
          src[idx] * centerWeight -
          (src[up] + src[down] + src[left] + src[right]) * strength;
        dst[idx + 1] =
          src[idx + 1] * centerWeight -
          (src[up + 1] + src[down + 1] + src[left + 1] + src[right + 1]) * strength;
        dst[idx + 2] =
          src[idx + 2] * centerWeight -
          (src[up + 2] + src[down + 2] + src[left + 2] + src[right + 2]) * strength;
        dst[idx + 3] = src[idx + 3];
        idx += 4;
      }
    }

    imgData.data.set(dst);
    ctx.putImageData(imgData, 0, 0);
  }

  private applyBloom(
    fw: number,
    fh: number,
    scale: number,
    bloom: number,
    isTransparent: boolean
  ): void {
    const amt = clamp(bloom / 100, 0, 1);
    if (amt <= 0.005) return;

    // Downscale to 1/4 resolution for smooth, wide, blazingly fast photographic bloom
    const bw = Math.max(1, Math.round(fw * 0.25));
    const bh = Math.max(1, Math.round(fh * 0.25));
    this.ensureSize(this.bloomCanvas, bw, bh);

    const bCtx = this.bloomCtx;
    const blurPx = Math.max(2, (6 + amt * 12) * scale * 0.25);

    bCtx.save();
    bCtx.setTransform(1, 0, 0, 1, 0, 0);
    bCtx.globalAlpha = 1;
    bCtx.globalCompositeOperation = 'source-over';
    bCtx.clearRect(0, 0, bw, bh);
    bCtx.filter = `brightness(1.22) contrast(1.45) blur(${blurPx.toFixed(2)}px)`;
    bCtx.imageSmoothingEnabled = true;
    bCtx.imageSmoothingQuality = 'high';
    bCtx.drawImage(this.compositeCanvas, 0, 0, bw, bh);
    bCtx.restore();

    const ctx = this.compositeCtx;
    ctx.save();
    ctx.globalCompositeOperation = isTransparent ? 'lighter' : 'screen';
    ctx.globalAlpha = clamp(amt * 0.65, 0, 0.8);
    ctx.filter = 'none';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.bloomCanvas, 0, 0, fw, fh);
    ctx.restore();
  }

  private applyChromaticAberration(
    fw: number,
    fh: number,
    scale: number,
    amount: number
  ): void {
    const amt = clamp(amount / 100, 0, 1);
    const shift = amt * 7.5 * scale;
    if (shift < 0.25) return;

    this.ensureSize(this.auxCanvas, fw, fh);
    this.ensureSize(this.chromaCanvas, fw, fh);
    this.ensureSize(this.effectCanvas, fw, fh);

    // Snapshot original composite
    this.auxCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.auxCtx.globalAlpha = 1;
    this.auxCtx.globalCompositeOperation = 'source-over';
    this.auxCtx.filter = 'none';
    this.auxCtx.imageSmoothingEnabled = true;
    this.auxCtx.imageSmoothingQuality = 'high';
    this.auxCtx.clearRect(0, 0, fw, fh);
    this.auxCtx.drawImage(this.compositeCanvas, 0, 0);

    // Isolate Red channel shifted left (-shift)
    const rCtx = this.chromaCtx;
    rCtx.save();
    rCtx.setTransform(1, 0, 0, 1, 0, 0);
    rCtx.globalAlpha = 1;
    rCtx.filter = 'none';
    rCtx.imageSmoothingEnabled = true;
    rCtx.imageSmoothingQuality = 'high';
    rCtx.clearRect(0, 0, fw, fh);
    rCtx.globalCompositeOperation = 'source-over';
    rCtx.drawImage(this.auxCanvas, -shift, 0);
    rCtx.globalCompositeOperation = 'multiply';
    rCtx.fillStyle = '#ff0000';
    rCtx.fillRect(0, 0, fw, fh);
    rCtx.globalCompositeOperation = 'destination-in';
    rCtx.drawImage(this.auxCanvas, -shift, 0);
    rCtx.restore();

    // Isolate Cyan (Green + Blue) channel shifted right (+shift)
    const cCtx = this.effectCtx;
    cCtx.save();
    cCtx.setTransform(1, 0, 0, 1, 0, 0);
    cCtx.globalAlpha = 1;
    cCtx.filter = 'none';
    cCtx.imageSmoothingEnabled = true;
    cCtx.imageSmoothingQuality = 'high';
    cCtx.clearRect(0, 0, fw, fh);
    cCtx.globalCompositeOperation = 'source-over';
    cCtx.drawImage(this.auxCanvas, shift, 0);
    cCtx.globalCompositeOperation = 'multiply';
    cCtx.fillStyle = '#00ffff';
    cCtx.fillRect(0, 0, fw, fh);
    cCtx.globalCompositeOperation = 'destination-in';
    cCtx.drawImage(this.auxCanvas, shift, 0);
    cCtx.restore();

    // Recombine RGB channels additively
    const ctx = this.compositeCtx;
    ctx.save();
    ctx.clearRect(0, 0, fw, fh);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.chromaCanvas, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.effectCanvas, 0, 0);
    ctx.restore();
  }

  private applyHalftonePrint(
    fw: number,
    fh: number,
    scale: number,
    halftone: number,
    isTransparent: boolean
  ): void {
    const amt = clamp(halftone / 100, 0, 1);
    if (amt <= 0.005) return;

    const cell = Math.max(5, Math.round(9 * scale));
    const tileSize = cell * 2;
    this.ensureSize(this.patternTileCanvas, tileSize, tileSize);
    const pCtx = this.patternTileCtx;
    pCtx.setTransform(1, 0, 0, 1, 0, 0);
    pCtx.globalAlpha = 1;
    pCtx.globalCompositeOperation = 'source-over';
    pCtx.filter = 'none';
    pCtx.clearRect(0, 0, tileSize, tileSize);
    pCtx.fillStyle = '#141418';

    const r = Math.max(1.1, cell * (0.22 + amt * 0.16));
    pCtx.beginPath();
    pCtx.arc(cell * 0.5, cell * 0.5, r, 0, Math.PI * 2);
    pCtx.arc(cell * 1.5, cell * 1.5, r, 0, Math.PI * 2);
    pCtx.fill();

    const pat = this.compositeCtx.createPattern(this.patternTileCanvas, 'repeat');
    if (!pat) return;

    this.applyOverlayPreservingAlpha(fw, fh, isTransparent, (ctx) => {
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = amt * 0.42;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, fw, fh);

      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = amt * 0.22;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, fw, fh);
    });
  }

  private applyVignette(
    fw: number,
    fh: number,
    vignette: number,
    isTransparent: boolean
  ): void {
    const amt = clamp(vignette / 100, 0, 1);
    if (amt <= 0.005) return;

    this.applyOverlayPreservingAlpha(fw, fh, isTransparent, (ctx) => {
      const cx = fw * 0.5;
      const cy = fh * 0.5;
      const innerR = Math.min(fw, fh) * 0.3;
      const outerR = Math.hypot(fw, fh) * 0.54;

      const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(0.62, `rgba(0, 0, 0, ${(amt * 0.28).toFixed(3)})`);
      grad.addColorStop(1, `rgba(0, 0, 0, ${(amt * 0.88).toFixed(3)})`);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, fw, fh);
    });
  }

  private applyFilmGrain(
    fw: number,
    fh: number,
    scale: number,
    grain: number,
    isTransparent: boolean
  ): void {
    const amt = clamp(grain / 100, 0, 1);
    if (amt <= 0.005 || !this.grainPattern) return;

    // Anchor tile deterministically at (0, 0) to prevent strobe flicker while scrubbing sliders or orbiting
    const tileScale = Math.max(1, scale * 1.15);

    this.applyOverlayPreservingAlpha(fw, fh, isTransparent, (ctx) => {
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = clamp(amt * 0.45, 0, 0.65);
      ctx.fillStyle = this.grainPattern!;
      ctx.scale(tileScale, tileScale);
      ctx.fillRect(0, 0, fw / tileScale, fh / tileScale);
    });
  }

  // ---------------------------------------------------------------------------
  // Stage 7: Bold YouTube Thumbnail Text / Title Overlay
  // ---------------------------------------------------------------------------

  private renderTextOverlay(
    ctx: CanvasRenderingContext2D,
    fw: number,
    fh: number,
    scale: number,
    frame: FrameOverlayConfig
  ): void {
    const rawText = frame.textContent.trim();
    if (!rawText) return;

    const lines = rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    if (lines.length === 0) return;

    const fontSize = Math.max(8, Math.round(frame.textSize * scale));
    const fontWeight = clamp(Math.round(frame.textWeight || 800), 100, 900);
    const x = fw * 0.5;
    const baseY = clamp(frame.textY, 0.04, 0.96) * fh;
    const lineHeight = fontSize * 1.12;
    const startY = baseY - ((lines.length - 1) * lineHeight) * 0.5;
    const strokeW = Math.max(2 * scale, fontSize * 0.14);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.font = `${fontWeight} ${fontSize}px "Inter", system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.miterLimit = 2;

    // Pass 1: Bold outline with crisp elevation drop shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
    ctx.shadowBlur = 10 * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4 * scale;
    ctx.strokeStyle = frame.textStrokeColor;
    ctx.lineWidth = strokeW;

    for (let i = 0; i < lines.length; i++) {
      ctx.strokeText(lines[i], x, startY + i * lineHeight);
    }

    // Pass 2: Crisp solid fill on top without shadow bleed
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = frame.textColor;

    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, startY + i * lineHeight);
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Stage 9: Preview-Only 16:9 Thumbnail Rule-of-Thirds & YouTube Safe-Box Guides
  // ---------------------------------------------------------------------------

  private renderThumbnailGuides(
    ctx: CanvasRenderingContext2D,
    rect: FrameRect,
    aspectRatio: AspectRatioPreset
  ): void {
    if (rect.width < 32 || rect.height < 32) return;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.filter = 'none';

    // When in 'free' aspect ratio and viewport isn't already ~16:9, project a centered
    // 16:9 safe-frame guide inside `rect` so thumbnail composition stays accurate.
    const currentAspect = rect.width / rect.height;
    const show169CropGuide =
      aspectRatio === 'free' && Math.abs(currentAspect - 16 / 9) > 0.025;

    let guideRect: FrameRect = rect;
    if (show169CropGuide) {
      const inner = computeAspectFrameRect(rect.width, rect.height, '16:9', false);
      guideRect = {
        x: rect.x + inner.x,
        y: rect.y + inner.y,
        width: inner.width,
        height: inner.height,
      };

      // Ultra-subtle outer veil outside the 16:9 crop band
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      if (guideRect.y > rect.y) {
        ctx.fillRect(rect.x, rect.y, rect.width, guideRect.y - rect.y);
      }
      const bottomY = guideRect.y + guideRect.height;
      const rectBottom = rect.y + rect.height;
      if (bottomY < rectBottom) {
        ctx.fillRect(rect.x, bottomY, rect.width, rectBottom - bottomY);
      }
      if (guideRect.x > rect.x) {
        ctx.fillRect(rect.x, guideRect.y, guideRect.x - rect.x, guideRect.height);
      }
      const rightX = guideRect.x + guideRect.width;
      const rectRight = rect.x + rect.width;
      if (rightX < rectRight) {
        ctx.fillRect(rightX, guideRect.y, rectRight - rightX, guideRect.height);
      }

      // Crisp dashed 16:9 safe-frame border
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(
        Math.round(guideRect.x) + 0.5,
        Math.round(guideRect.y) + 0.5,
        Math.max(1, Math.round(guideRect.width) - 1),
        Math.max(1, Math.round(guideRect.height) - 1)
      );
      ctx.restore();
    }

    const gx = guideRect.x;
    const gy = guideRect.y;
    const gw = guideRect.width;
    const gh = guideRect.height;

    const x1 = Math.round(gx + gw / 3) + 0.5;
    const x2 = Math.round(gx + (gw * 2) / 3) + 0.5;
    const y1 = Math.round(gy + gh / 3) + 0.5;
    const y2 = Math.round(gy + (gh * 2) / 3) + 0.5;

    const traceThirdsGrid = () => {
      ctx.beginPath();
      ctx.moveTo(x1, gy);
      ctx.lineTo(x1, gy + gh);
      ctx.moveTo(x2, gy);
      ctx.lineTo(x2, gy + gh);
      ctx.moveTo(gx, y1);
      ctx.lineTo(gx + gw, y1);
      ctx.moveTo(gx, y2);
      ctx.lineTo(gx + gw, y2);
    };

    // Dual-pass ultra-subtle rule-of-thirds hairlines (readable on bright sky & dark caves alike)
    ctx.setLineDash([]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
    traceThirdsGrid();
    ctx.stroke();

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    traceThirdsGrid();
    ctx.stroke();

    // Subtle focal power-point intersection rings
    const dotR = clamp(Math.min(gw, gh) * 0.007, 2.5, 5);
    const points: Array<[number, number]> = [
      [x1, y1],
      [x2, y1],
      [x1, y2],
      [x2, y2],
    ];
    for (const [px, py] of points) {
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // YouTube bottom-right duration timestamp safe-box guide (~16% W × ~11% H, clearing ~18% × 15% corner)
    const padR = Math.max(8, gw * 0.024);
    const padB = Math.max(8, gh * 0.038);
    const boxW = clamp(gw * 0.155, 56, gw * 0.26);
    const boxH = clamp(gh * 0.108, 22, gh * 0.17);
    const boxX = Math.round(gx + gw - padR - boxW) + 0.5;
    const boxY = Math.round(gy + gh - padB - boxH) + 0.5;
    const boxR = clamp(boxH * 0.22, 3, 9);

    ctx.save();
    traceRoundedRect(ctx, boxX, boxY, boxW, boxH, boxR);
    ctx.fillStyle = 'rgba(10, 12, 16, 0.34)';
    ctx.fill();

    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.stroke();

    const labelSize = Math.max(9, Math.round(boxH * 0.44));
    ctx.setLineDash([]);
    ctx.font = `600 ${labelSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.fillText('12:34', boxX + boxW * 0.5, boxY + boxH * 0.52);
    ctx.restore();

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  private ensureSize(canvas: HTMLCanvasElement, w: number, h: number): void {
    const tw = Math.max(1, Math.round(w));
    const th = Math.max(1, Math.round(h));
    if (canvas.width !== tw) {
      canvas.width = tw;
    }
    if (canvas.height !== th) {
      canvas.height = th;
    }
  }

  private createMonochromeGrainTile(size: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;

    // Deterministic fast LCG for repeatable fine film grain
    let seed = 0x51a3c9e7;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const n1 = (seed >>> 16) / 65535;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const n2 = (seed >>> 16) / 65535;
      // Approximate Gaussian distribution centered on neutral 128
      const v = clamp(Math.round(128 + (n1 + n2 - 1) * 118), 0, 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }
}

// -----------------------------------------------------------------------------
// Snapshot Preview Helper (Live Photo Editor + Before/After Split)
// -----------------------------------------------------------------------------

let sharedSnapshotCompositor: StudioCompositor | null = null;

function getSharedSnapshotCompositor(): StudioCompositor {
  if (!sharedSnapshotCompositor) {
    sharedSnapshotCompositor = new StudioCompositor();
  }
  return sharedSnapshotCompositor;
}

/**
 * Renders a CapturedShot onto `targetCanvas` using a shared cached StudioCompositor.
 * Respects `shot.renderMode` (`'model'` vs `'scene'`) by default, and accepts
 * `{ skipFilters: true }` to render the raw "Before" state for the interactive
 * Before/After comparison slider in the Live Photo Editor.
 */
export async function compositeSnapshotPreview(
  shot: CapturedShot,
  targetCanvas: HTMLCanvasElement,
  options?: SnapshotPreviewOptions
): Promise<void> {
  const compositor = options?.compositor ?? getSharedSnapshotCompositor();
  const renderMode: RenderMode = options?.renderMode ?? shot.renderMode ?? 'model';
  const isSceneMode = renderMode === 'scene';

  const tasks: Array<Promise<HTMLImageElement | null>> = [
    compositor.preloadImage(shot.rawCharacterDataUrl),
  ];

  if (
    !isSceneMode &&
    !options?.transparentOverride &&
    shot.background.type === 'image' &&
    shot.background.imageUrl
  ) {
    tasks.push(compositor.preloadImage(shot.background.imageUrl));
  }

  const [charImg] = await Promise.all(tasks);
  if (!charImg) return;

  compositor.render(
    targetCanvas,
    charImg,
    shot.background,
    shot.strokeShadow,
    shot.filters,
    shot.frame,
    {
      renderMode,
      showGuides: options?.showGuides ?? false,
      skipFilters: options?.skipFilters,
      highQuality: options?.highQuality,
      transparentOverride: options?.transparentOverride,
      ignoreAspectCrop: options?.ignoreAspectCrop,
    }
  );
}
