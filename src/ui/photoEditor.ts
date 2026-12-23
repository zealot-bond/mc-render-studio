import type { AspectRatioPreset, CapturedShot } from '../types/studio';

export interface PhotoEditorCallbacks {
  onSelectShot: (shotId: string) => void;
  onDeleteShot: (shotId: string) => void;
  onCaptureNewShot: () => void;
  onDuplicateShot: (shotId: string) => void;
  onAspectRatioChange: (ratio: AspectRatioPreset) => void;
  onOpenExport: () => void;
  onQuickDownload: (shot: CapturedShot) => void;
  renderShotToCanvas: (
    shot: CapturedShot,
    targetCanvas: HTMLCanvasElement,
    options?: { skipFilters?: boolean }
  ) => Promise<void>;
}

const ASPECT_RATIOS: { value: AspectRatioPreset; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: '1:1', label: '1:1' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
  { value: '4:5', label: '4:5' },
  { value: '3:2', label: '3:2' },
];

export class PhotoEditorView {
  private root: HTMLElement;
  private callbacks: PhotoEditorCallbacks;
  private shots: CapturedShot[] = [];
  private activeShotId: string | null = null;
  private splitEnabled = false;
  private splitPercent = 50;
  private isDraggingSplit = false;
  private renderToken = 0;

  private aspectButtons = new Map<AspectRatioPreset, HTMLButtonElement>();
  private splitToggleBtn!: HTMLButtonElement;
  private duplicateBtn!: HTMLButtonElement;
  private downloadBtn!: HTMLButtonElement;
  private export4kBtn!: HTMLButtonElement;
  private shotModePillEl!: HTMLElement;
  private shotMetaEl!: HTMLElement;

  private emptyStateEl!: HTMLElement;
  private frameWrapperEl!: HTMLElement;
  private afterCanvas!: HTMLCanvasElement;
  private beforeOverlayEl!: HTMLElement;
  private beforeCanvas!: HTMLCanvasElement;
  private splitHandleEl!: HTMLElement;
  private badgeBeforeEl!: HTMLElement;
  private badgeAfterEl!: HTMLElement;
  private filmstripEl!: HTMLElement;

  constructor(container: HTMLElement, callbacks: PhotoEditorCallbacks) {
    this.root = container;
    this.callbacks = callbacks;
    this.buildDOM();
    this.bindSplitDrag();
  }

  private buildDOM(): void {
    this.root.innerHTML = '';

    // 1. Photo Editor Top Sub-Toolbar
    const toolbar = document.createElement('div');
    toolbar.className = 'photo-toolbar';

    const leftGroup = document.createElement('div');
    leftGroup.className = 'photo-toolbar-group';

    const aspectStrip = document.createElement('div');
    aspectStrip.className = 'segmented-control';
    aspectStrip.id = 'photo-aspect-strip';

    for (const ar of ASPECT_RATIOS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-opt';
      btn.id = `photo-aspect-${ar.value.replace(':', 'x')}`;
      btn.textContent = ar.label;
      btn.addEventListener('click', () => {
        this.callbacks.onAspectRatioChange(ar.value);
      });
      this.aspectButtons.set(ar.value, btn);
      aspectStrip.appendChild(btn);
    }

    this.splitToggleBtn = document.createElement('button');
    this.splitToggleBtn.type = 'button';
    this.splitToggleBtn.id = 'photo-split-toggle';
    this.splitToggleBtn.className = 'btn btn-secondary btn-sm';
    this.splitToggleBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v18"/><path d="M5 12H3"/><path d="M21 12h-2"/><rect x="4" y="5" width="16" height="14" rx="2"/>
      </svg>
      <span>Before / After</span>
    `;
    this.splitToggleBtn.addEventListener('click', () => {
      this.setSplitEnabled(!this.splitEnabled);
    });

    leftGroup.appendChild(aspectStrip);
    leftGroup.appendChild(this.splitToggleBtn);

    const rightGroup = document.createElement('div');
    rightGroup.className = 'photo-toolbar-group';

    this.shotModePillEl = document.createElement('span');
    this.shotModePillEl.className = 'photo-mode-pill';
    this.shotModePillEl.id = 'photo-mode-pill';
    this.shotModePillEl.style.display = 'none';

    this.shotMetaEl = document.createElement('span');
    this.shotMetaEl.className = 'hud-mono';
    this.shotMetaEl.style.color = 'var(--text-secondary)';
    this.shotMetaEl.style.marginRight = '4px';

    const captureNewBtn = document.createElement('button');
    captureNewBtn.type = 'button';
    captureNewBtn.id = 'photo-capture-new-btn';
    captureNewBtn.className = 'btn btn-shutter btn-sm';
    captureNewBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
      </svg>
      <span>Re-Capture</span>
    `;
    captureNewBtn.addEventListener('click', () => this.callbacks.onCaptureNewShot());

    this.duplicateBtn = document.createElement('button');
    this.duplicateBtn.type = 'button';
    this.duplicateBtn.id = 'photo-duplicate-btn';
    this.duplicateBtn.className = 'btn btn-secondary btn-sm';
    this.duplicateBtn.textContent = 'Duplicate';
    this.duplicateBtn.addEventListener('click', () => {
      if (this.activeShotId) {
        this.callbacks.onDuplicateShot(this.activeShotId);
      }
    });

    this.downloadBtn = document.createElement('button');
    this.downloadBtn.type = 'button';
    this.downloadBtn.id = 'photo-download-btn';
    this.downloadBtn.className = 'btn btn-secondary btn-sm';
    this.downloadBtn.textContent = 'Save PNG';
    this.downloadBtn.addEventListener('click', () => {
      const shot = this.getActiveShot();
      if (shot) this.callbacks.onQuickDownload(shot);
    });

    this.export4kBtn = document.createElement('button');
    this.export4kBtn.type = 'button';
    this.export4kBtn.id = 'photo-export-4k-btn';
    this.export4kBtn.className = 'btn btn-primary btn-sm';
    this.export4kBtn.textContent = 'Export 4K';
    this.export4kBtn.addEventListener('click', () => this.callbacks.onOpenExport());

    rightGroup.append(
      this.shotModePillEl,
      this.shotMetaEl,
      captureNewBtn,
      this.duplicateBtn,
      this.downloadBtn,
      this.export4kBtn
    );

    toolbar.append(leftGroup, rightGroup);

    // 2. Main Live Photo Canvas Area
    const canvasArea = document.createElement('div');
    canvasArea.className = 'photo-canvas-area';

    this.emptyStateEl = document.createElement('div');
    this.emptyStateEl.className = 'photo-empty-state';
    this.emptyStateEl.innerHTML = `
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--accent-amber)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
      </svg>
      <div class="photo-empty-title">No Studio Snapshots Yet</div>
      <div class="photo-empty-sub">Capture your 3D character render to grade, style, frame, and compare live in non-destructive 4K photo editing mode.</div>
    `;
    const emptyCaptureBtn = document.createElement('button');
    emptyCaptureBtn.type = 'button';
    emptyCaptureBtn.id = 'photo-empty-capture-btn';
    emptyCaptureBtn.className = 'btn btn-primary';
    emptyCaptureBtn.textContent = 'Capture Current 3D Frame';
    emptyCaptureBtn.addEventListener('click', () => this.callbacks.onCaptureNewShot());
    this.emptyStateEl.appendChild(emptyCaptureBtn);

    this.frameWrapperEl = document.createElement('div');
    this.frameWrapperEl.className = 'photo-frame-wrapper';
    this.frameWrapperEl.id = 'photo-frame-wrapper';

    this.afterCanvas = document.createElement('canvas');
    this.afterCanvas.id = 'photo-canvas-after';
    this.afterCanvas.className = 'photo-canvas-after';

    this.beforeOverlayEl = document.createElement('div');
    this.beforeOverlayEl.className = 'photo-before-overlay';

    this.beforeCanvas = document.createElement('canvas');
    this.beforeCanvas.id = 'photo-canvas-before';
    this.beforeCanvas.className = 'photo-canvas-before';
    this.beforeOverlayEl.appendChild(this.beforeCanvas);

    this.splitHandleEl = document.createElement('div');
    this.splitHandleEl.className = 'split-handle';
    this.splitHandleEl.id = 'photo-split-handle';
    this.splitHandleEl.innerHTML = `<div class="split-knob">↔</div>`;

    this.badgeBeforeEl = document.createElement('div');
    this.badgeBeforeEl.className = 'split-badge split-badge-before';
    this.badgeBeforeEl.textContent = 'ORIGINAL';

    this.badgeAfterEl = document.createElement('div');
    this.badgeAfterEl.className = 'split-badge split-badge-after';
    this.badgeAfterEl.textContent = 'EDITED';

    this.frameWrapperEl.append(
      this.afterCanvas,
      this.beforeOverlayEl,
      this.splitHandleEl,
      this.badgeBeforeEl,
      this.badgeAfterEl
    );

    canvasArea.append(this.emptyStateEl, this.frameWrapperEl);

    // 3. Bottom Shot Filmstrip
    this.filmstripEl = document.createElement('div');
    this.filmstripEl.className = 'photo-filmstrip';
    this.filmstripEl.id = 'photo-filmstrip';

    this.root.append(toolbar, canvasArea, this.filmstripEl);
    this.updateSplitVisuals();
  }

  private bindSplitDrag(): void {
    const updateFromClientX = (clientX: number) => {
      const rect = this.frameWrapperEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      this.splitPercent = pct;
      this.updateSplitVisuals();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!this.splitEnabled) return;
      this.isDraggingSplit = true;
      updateFromClientX(e.clientX);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDraggingSplit) return;
      updateFromClientX(e.clientX);
    };

    const onPointerUp = () => {
      this.isDraggingSplit = false;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    this.splitHandleEl.addEventListener('pointerdown', onPointerDown);
    this.frameWrapperEl.addEventListener('pointerdown', (e) => {
      if (this.splitEnabled && e.target !== this.splitHandleEl) {
        onPointerDown(e);
      }
    });
  }

  public setSplitEnabled(enabled: boolean): void {
    this.splitEnabled = enabled;
    this.splitToggleBtn.classList.toggle('btn-primary', enabled);
    this.splitToggleBtn.classList.toggle('btn-secondary', !enabled);
    this.updateSplitVisuals();
    if (enabled) {
      void this.renderActiveShot();
    }
  }

  private updateSplitVisuals(): void {
    const show = this.splitEnabled && Boolean(this.getActiveShot());
    this.beforeOverlayEl.classList.toggle('visible', show);
    this.splitHandleEl.classList.toggle('visible', show);
    this.badgeBeforeEl.classList.toggle('visible', show);
    this.badgeAfterEl.classList.toggle('visible', show);

    this.beforeOverlayEl.style.clipPath = `inset(0 ${100 - this.splitPercent}% 0 0)`;
    this.splitHandleEl.style.left = `${this.splitPercent}%`;
  }

  private getActiveShot(): CapturedShot | null {
    if (!this.activeShotId) return null;
    return this.shots.find((s) => s.id === this.activeShotId) ?? null;
  }

  public update(shots: CapturedShot[], activeShotId: string | null): void {
    this.shots = shots;
    this.activeShotId = activeShotId;
    const active = this.getActiveShot();

    const hasShot = Boolean(active);
    this.emptyStateEl.style.display = hasShot ? 'none' : 'flex';
    this.frameWrapperEl.style.display = hasShot ? 'flex' : 'none';
    this.duplicateBtn.disabled = !hasShot;
    this.downloadBtn.disabled = !hasShot;
    this.export4kBtn.disabled = !hasShot;

    if (active) {
      this.shotModePillEl.style.display = 'inline-flex';
      this.shotModePillEl.textContent =
        active.renderMode === 'scene' ? '3D Scene' : 'Model Cutout';
      this.shotMetaEl.textContent = `${active.width} × ${active.height}`;
      for (const [ratio, btn] of this.aspectButtons.entries()) {
        btn.classList.toggle('active', active.frame.aspectRatio === ratio);
      }
    } else {
      this.shotModePillEl.style.display = 'none';
      this.shotMetaEl.textContent = '';
      for (const btn of this.aspectButtons.values()) {
        btn.classList.remove('active');
      }
    }

    this.renderFilmstrip();
    this.updateSplitVisuals();
    void this.renderActiveShot();
  }

  public async renderActiveShot(): Promise<void> {
    const active = this.getActiveShot();
    if (!active) return;

    const token = ++this.renderToken;
    const previewDims = this.computePreviewDimensions(active);
    if (this.afterCanvas.width !== previewDims.width || this.afterCanvas.height !== previewDims.height) {
      this.afterCanvas.width = previewDims.width;
      this.afterCanvas.height = previewDims.height;
    }

    await this.callbacks.renderShotToCanvas(active, this.afterCanvas, { skipFilters: false });
    if (token !== this.renderToken) return;

    if (this.splitEnabled) {
      if (this.beforeCanvas.width !== previewDims.width || this.beforeCanvas.height !== previewDims.height) {
        this.beforeCanvas.width = previewDims.width;
        this.beforeCanvas.height = previewDims.height;
      }
      await this.callbacks.renderShotToCanvas(active, this.beforeCanvas, { skipFilters: true });
    }

    // Refresh active filmstrip thumbnail softly without rebuilding the whole DOM
    try {
      const thumbUrl = this.afterCanvas.toDataURL('image/webp', 0.72);
      active.previewDataUrl = thumbUrl;
      const thumbImg = this.filmstripEl.querySelector<HTMLImageElement>(
        `.filmstrip-item[data-shot-id="${active.id}"] .filmstrip-thumb`
      );
      if (thumbImg) {
        thumbImg.src = thumbUrl;
      }
    } catch {
      // Ignore thumbnail serialization errors on tainted canvas if any
    }
  }

  private computePreviewDimensions(shot: CapturedShot): { width: number; height: number } {
    const maxDim = 1280;
    const ar = shot.frame.aspectRatio;
    let ratio = shot.width / Math.max(1, shot.height);
    if (ar === '1:1') ratio = 1;
    else if (ar === '16:9') ratio = 16 / 9;
    else if (ar === '9:16') ratio = 9 / 16;
    else if (ar === '4:5') ratio = 4 / 5;
    else if (ar === '3:2') ratio = 3 / 2;

    if (ratio >= 1) {
      return { width: maxDim, height: Math.round(maxDim / ratio) };
    }
    return { width: Math.round(maxDim * ratio), height: maxDim };
  }

  private renderFilmstrip(): void {
    this.filmstripEl.innerHTML = '';

    for (const shot of this.shots) {
      const item = document.createElement('div');
      item.className = `filmstrip-item${shot.id === this.activeShotId ? ' active' : ''}`;
      item.dataset.shotId = shot.id;
      const modeLabel = shot.renderMode === 'scene' ? '3D Scene' : 'Model Cutout';
      item.title = `${shot.name} · ${modeLabel} (${shot.width}×${shot.height})`;

      const img = document.createElement('img');
      img.className = 'filmstrip-thumb';
      img.src = shot.previewDataUrl || shot.rawCharacterDataUrl;
      img.alt = shot.name;

      const label = document.createElement('div');
      label.className = 'filmstrip-label';
      label.textContent = shot.name;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'filmstrip-delete';
      delBtn.title = 'Delete shot';
      delBtn.innerHTML = '×';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onDeleteShot(shot.id);
      });

      item.addEventListener('click', () => {
        this.callbacks.onSelectShot(shot.id);
      });

      item.append(img, label, delBtn);
      this.filmstripEl.appendChild(item);
    }

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.id = 'filmstrip-add-shot-btn';
    addBtn.className = 'filmstrip-add';
    addBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M12 5v14M5 12h14"/>
      </svg>
      <span>New Shot</span>
    `;
    addBtn.addEventListener('click', () => this.callbacks.onCaptureNewShot());
    this.filmstripEl.appendChild(addBtn);
  }
}
