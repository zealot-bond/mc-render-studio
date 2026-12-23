import type { AspectRatioPreset, ExportOptions, RenderMode } from '../types/studio';

export interface ResolutionPresetItem {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface ExportOpenContext {
  renderMode?: RenderMode;
  aspectRatio?: AspectRatioPreset;
}

export interface ExportModalCallbacks {
  onExport: (
    options: ExportOptions,
    onProgress: (pct: number, statusText: string) => void
  ) => Promise<{ sizeBytes: number }>;
}

export class ExportModal {
  private backdropEl: HTMLElement;
  private presets: ResolutionPresetItem[];
  private callbacks: ExportModalCallbacks;

  private activePresetId: string | null = null;
  private currentRenderMode: RenderMode = 'model';
  private width = 3840;
  private height = 3840;
  private format: 'png' | 'jpeg' | 'webp' = 'png';
  private quality = 0.95;
  private transparentOverride = false;
  private filename = 'skinforge-4k-render';
  private isExporting = false;

  private presetButtons = new Map<string, HTMLButtonElement>();
  private widthInput!: HTMLInputElement;
  private heightInput!: HTMLInputElement;
  private formatButtons = new Map<'png' | 'jpeg' | 'webp', HTMLButtonElement>();
  private qualityRow!: HTMLElement;
  private qualitySlider!: HTMLInputElement;
  private qualityReadout!: HTMLElement;
  private transRow!: HTMLElement;
  private transparentToggle!: HTMLButtonElement;
  private transHelperNote!: HTMLElement;
  private filenameInput!: HTMLInputElement;
  private summaryDimsEl!: HTMLElement;
  private summaryMetaEl!: HTMLElement;
  private progressBarEl!: HTMLElement;
  private progressFillEl!: HTMLElement;
  private statusTextEl!: HTMLElement;
  private exportBtn!: HTMLButtonElement;
  private closeBtn!: HTMLButtonElement;

  constructor(
    parent: HTMLElement,
    presets: ResolutionPresetItem[],
    callbacks: ExportModalCallbacks
  ) {
    this.presets = presets;
    this.callbacks = callbacks;

    this.selectDefaultPreset('model', 'free');

    this.backdropEl = document.createElement('div');
    this.backdropEl.className = 'modal-backdrop';
    this.backdropEl.id = 'export-modal-backdrop';
    this.backdropEl.addEventListener('click', (e) => {
      if (e.target === this.backdropEl && !this.isExporting) {
        this.close();
      }
    });

    this.buildDOM();
    parent.appendChild(this.backdropEl);
    this.syncUI();
  }

  private selectDefaultPreset(renderMode: RenderMode, aspectRatio?: AspectRatioPreset): void {
    let pick: ResolutionPresetItem | undefined;
    if (renderMode === 'scene' || aspectRatio === '16:9') {
      pick =
        this.presets.find((p) => p.width === 3840 && p.height === 2160) ??
        this.presets.find((p) => p.width > p.height && p.width >= 3840);
    } else if (aspectRatio === '9:16') {
      pick = this.presets.find((p) => p.width === 2160 && p.height === 3840);
    } else if (aspectRatio === '4:5') {
      pick = this.presets.find((p) => p.width === 3072 && p.height === 3840);
    } else {
      pick = this.presets.find((p) => p.width === 3840 && p.height === 3840);
    }

    const fallback =
      pick ??
      this.presets.find((p) => p.width >= 3840) ??
      this.presets[0];

    if (fallback) {
      this.activePresetId = fallback.id;
      this.width = fallback.width;
      this.height = fallback.height;
    }
  }

  private buildDOM(): void {
    const dialog = document.createElement('div');
    dialog.className = 'modal-dialog';
    dialog.id = 'export-modal-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'Export 4K Render');

    // Header
    const header = document.createElement('div');
    header.className = 'modal-header';

    const title = document.createElement('div');
    title.className = 'modal-title';
    title.innerHTML = `
      <span>Export Studio Render</span>
      <span class="brand-badge">4K UHD</span>
    `;

    this.closeBtn = document.createElement('button');
    this.closeBtn.type = 'button';
    this.closeBtn.id = 'export-modal-close';
    this.closeBtn.className = 'icon-btn';
    this.closeBtn.title = 'Close';
    this.closeBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M18 6 6 18M6 6l12 12"/>
      </svg>
    `;
    this.closeBtn.addEventListener('click', () => {
      if (!this.isExporting) this.close();
    });

    header.append(title, this.closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'modal-body';

    // Resolution Presets
    const resSection = document.createElement('div');
    resSection.className = 'panel-section';
    resSection.innerHTML = `<div class="section-header"><span class="section-title">Resolution Presets</span></div>`;

    const resGrid = document.createElement('div');
    resGrid.className = 'res-preset-grid';

    for (const preset of this.presets) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'res-preset-card';
      card.id = `export-preset-${preset.id}`;
      card.innerHTML = `
        <span class="res-preset-name">${preset.label}</span>
        <span class="res-preset-dims">${preset.width} × ${preset.height}</span>
      `;
      card.addEventListener('click', () => {
        this.activePresetId = preset.id;
        this.width = preset.width;
        this.height = preset.height;
        this.syncUI();
      });
      this.presetButtons.set(preset.id, card);
      resGrid.appendChild(card);
    }
    resSection.appendChild(resGrid);

    // Custom Dimensions
    const customDimsRow = document.createElement('div');
    customDimsRow.className = 'custom-dims-row';

    this.widthInput = document.createElement('input');
    this.widthInput.type = 'number';
    this.widthInput.id = 'export-width-input';
    this.widthInput.className = 'text-input text-input-mono';
    this.widthInput.min = '256';
    this.widthInput.max = '4096';
    this.widthInput.step = '1';
    this.widthInput.placeholder = 'Width (px)';
    this.widthInput.addEventListener('input', () => {
      const val = parseInt(this.widthInput.value, 10);
      if (Number.isFinite(val) && val >= 256) {
        this.width = Math.min(4096, Math.max(256, val));
        this.activePresetId = null;
        this.syncUI(false);
      }
    });

    const timesSpan = document.createElement('span');
    timesSpan.className = 'control-label';
    timesSpan.textContent = '×';

    this.heightInput = document.createElement('input');
    this.heightInput.type = 'number';
    this.heightInput.id = 'export-height-input';
    this.heightInput.className = 'text-input text-input-mono';
    this.heightInput.min = '256';
    this.heightInput.max = '4096';
    this.heightInput.step = '1';
    this.heightInput.placeholder = 'Height (px)';
    this.heightInput.addEventListener('input', () => {
      const val = parseInt(this.heightInput.value, 10);
      if (Number.isFinite(val) && val >= 256) {
        this.height = Math.min(4096, Math.max(256, val));
        this.activePresetId = null;
        this.syncUI(false);
      }
    });

    customDimsRow.append(this.widthInput, timesSpan, this.heightInput);
    resSection.appendChild(customDimsRow);

    // Format & Quality Section
    const fmtSection = document.createElement('div');
    fmtSection.className = 'panel-section';
    fmtSection.innerHTML = `<div class="section-header"><span class="section-title">Format & Transparency</span></div>`;

    const fmtSeg = document.createElement('div');
    fmtSeg.className = 'segmented-control';
    for (const fmt of ['png', 'jpeg', 'webp'] as const) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-opt';
      btn.id = `export-format-${fmt}`;
      btn.textContent = fmt.toUpperCase();
      btn.addEventListener('click', () => {
        this.format = fmt;
        if (fmt === 'jpeg') {
          this.transparentOverride = false;
        }
        this.syncUI();
      });
      this.formatButtons.set(fmt, btn);
      fmtSeg.appendChild(btn);
    }
    fmtSection.appendChild(fmtSeg);

    // Quality slider (for JPEG / WebP)
    this.qualityRow = document.createElement('div');
    this.qualityRow.className = 'slider-row';
    const qHeader = document.createElement('div');
    qHeader.className = 'slider-header';
    const qLabel = document.createElement('label');
    qLabel.className = 'slider-label';
    qLabel.htmlFor = 'export-quality-slider';
    qLabel.textContent = 'Compression Quality';
    this.qualityReadout = document.createElement('span');
    this.qualityReadout.className = 'slider-readout';
    qHeader.append(qLabel, this.qualityReadout);

    this.qualitySlider = document.createElement('input');
    this.qualitySlider.type = 'range';
    this.qualitySlider.id = 'export-quality-slider';
    this.qualitySlider.className = 'studio-slider';
    this.qualitySlider.min = '50';
    this.qualitySlider.max = '100';
    this.qualitySlider.step = '1';
    this.qualitySlider.addEventListener('input', () => {
      this.quality = Number(this.qualitySlider.value) / 100;
      this.syncUI();
    });
    this.qualityRow.append(qHeader, this.qualitySlider);
    fmtSection.appendChild(this.qualityRow);

    // Transparent override toggle
    this.transRow = document.createElement('div');
    this.transRow.className = 'control-row';
    const transLabel = document.createElement('span');
    transLabel.className = 'control-label';
    transLabel.textContent = 'Force Transparent Cutout (PNG)';
    this.transparentToggle = document.createElement('button');
    this.transparentToggle.type = 'button';
    this.transparentToggle.id = 'export-transparent-toggle';
    this.transparentToggle.className = 'toggle-switch';
    this.transparentToggle.setAttribute('role', 'switch');
    this.transparentToggle.addEventListener('click', () => {
      if (this.currentRenderMode === 'scene') return;
      this.transparentOverride = !this.transparentOverride;
      if (this.transparentOverride && this.format === 'jpeg') {
        this.format = 'png';
      }
      this.syncUI();
    });
    this.transRow.append(transLabel, this.transparentToggle);
    fmtSection.appendChild(this.transRow);

    this.transHelperNote = document.createElement('div');
    this.transHelperNote.className = 'export-helper-note';
    this.transHelperNote.id = 'export-transparent-note';
    this.transHelperNote.textContent =
      'Transparent cutout is unavailable in 3D Scene mode (full voxel world with sky). Switch to Model Only for transparent PNG cutouts.';
    this.transHelperNote.style.display = 'none';
    fmtSection.appendChild(this.transHelperNote);

    // Filename input
    const fileRow = document.createElement('div');
    fileRow.className = 'slider-row';
    const fLabel = document.createElement('label');
    fLabel.className = 'slider-label';
    fLabel.htmlFor = 'export-filename-input';
    fLabel.textContent = 'Filename';
    this.filenameInput = document.createElement('input');
    this.filenameInput.type = 'text';
    this.filenameInput.id = 'export-filename-input';
    this.filenameInput.className = 'text-input text-input-mono';
    this.filenameInput.value = this.filename;
    this.filenameInput.addEventListener('input', () => {
      this.filename = this.filenameInput.value;
    });
    fileRow.append(fLabel, this.filenameInput);
    fmtSection.appendChild(fileRow);

    // Output Summary + Progress
    const summaryBar = document.createElement('div');
    summaryBar.className = 'export-summary-bar';
    this.summaryDimsEl = document.createElement('span');
    this.summaryDimsEl.className = 'control-value';
    this.summaryMetaEl = document.createElement('span');
    this.summaryMetaEl.className = 'control-label';
    summaryBar.append(this.summaryDimsEl, this.summaryMetaEl);

    this.progressBarEl = document.createElement('div');
    this.progressBarEl.className = 'export-progress';
    this.progressFillEl = document.createElement('div');
    this.progressFillEl.className = 'export-progress-fill';
    this.progressBarEl.appendChild(this.progressFillEl);

    this.statusTextEl = document.createElement('div');
    this.statusTextEl.className = 'field-status';

    body.append(resSection, fmtSection, summaryBar, this.progressBarEl, this.statusTextEl);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'modal-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.id = 'export-cancel-btn';
    cancelBtn.className = 'btn btn-secondary';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => {
      if (!this.isExporting) this.close();
    });

    this.exportBtn = document.createElement('button');
    this.exportBtn.type = 'button';
    this.exportBtn.id = 'export-confirm-btn';
    this.exportBtn.className = 'btn btn-primary';
    this.exportBtn.textContent = 'Render & Download';
    this.exportBtn.addEventListener('click', () => {
      void this.triggerExport();
    });

    footer.append(cancelBtn, this.exportBtn);

    dialog.append(header, body, footer);
    this.backdropEl.appendChild(dialog);
  }

  private syncUI(syncInputs = true): void {
    for (const [id, btn] of this.presetButtons.entries()) {
      btn.classList.toggle('active', id === this.activePresetId);
    }
    if (syncInputs) {
      this.widthInput.value = String(this.width);
      this.heightInput.value = String(this.height);
    }

    for (const [fmt, btn] of this.formatButtons.entries()) {
      btn.classList.toggle('active', fmt === this.format);
    }

    const qPct = Math.round(this.quality * 100);
    this.qualitySlider.value = String(qPct);
    this.qualitySlider.style.setProperty('--slider-pct', `${((qPct - 50) / 50) * 100}%`);
    this.qualityReadout.textContent = `${qPct}%`;
    this.qualityRow.style.display = this.format === 'png' ? 'none' : 'flex';

    const isScene = this.currentRenderMode === 'scene';
    if (isScene && this.transparentOverride) {
      this.transparentOverride = false;
    }
    this.transRow.classList.toggle('disabled', isScene);
    this.transparentToggle.disabled = isScene;
    this.transparentToggle.classList.toggle('on', this.transparentOverride);
    this.transparentToggle.setAttribute('aria-checked', String(this.transparentOverride));
    this.transHelperNote.style.display = isScene ? 'block' : 'none';

    const mp = ((this.width * this.height) / 1_000_000).toFixed(1);
    const modeTag = isScene
      ? ' · 3D Scene'
      : this.transparentOverride
      ? ' · Alpha Cutout'
      : '';
    this.summaryDimsEl.textContent = `${this.width} × ${this.height} px`;
    this.summaryMetaEl.textContent = `${mp} MP · ${this.format.toUpperCase()}${modeTag}`;
  }

  public open(suggestedFilename?: string, context?: ExportOpenContext): void {
    const mode: RenderMode = context?.renderMode ?? 'model';
    this.currentRenderMode = mode;
    if (mode === 'scene') {
      this.transparentOverride = false;
    }
    this.selectDefaultPreset(mode, context?.aspectRatio);

    if (suggestedFilename) {
      this.filename = suggestedFilename;
      this.filenameInput.value = suggestedFilename;
    }
    this.statusTextEl.textContent = '';
    this.statusTextEl.className = 'field-status';
    this.progressBarEl.classList.remove('active');
    this.progressFillEl.style.width = '0%';
    this.syncUI();
    this.backdropEl.classList.add('open');
  }

  public close(): void {
    this.backdropEl.classList.remove('open');
  }

  public isOpen(): boolean {
    return this.backdropEl.classList.contains('open');
  }

  private async triggerExport(): Promise<void> {
    if (this.isExporting) return;
    this.isExporting = true;
    this.exportBtn.disabled = true;
    this.exportBtn.textContent = 'Rendering...';
    this.progressBarEl.classList.add('active');
    this.progressFillEl.style.width = '15%';
    this.statusTextEl.className = 'field-status';
    this.statusTextEl.textContent = 'Initializing high-resolution studio renderer...';

    const cleanName = (this.filename.trim() || 'skinforge-render').replace(/[^a-zA-Z0-9_-]/g, '-');
    const ext = this.format === 'jpeg' ? 'jpg' : this.format;
    const options: ExportOptions = {
      width: Math.min(4096, Math.max(256, this.width)),
      height: Math.min(4096, Math.max(256, this.height)),
      format: this.format,
      quality: this.quality,
      transparentOverride: this.currentRenderMode === 'scene' ? false : this.transparentOverride,
      filename: `${cleanName}-${this.width}x${this.height}.${ext}`,
    };

    try {
      const res = await this.callbacks.onExport(options, (pct, msg) => {
        this.progressFillEl.style.width = `${Math.max(0, Math.min(100, pct))}%`;
        this.statusTextEl.textContent = msg;
      });
      this.progressFillEl.style.width = '100%';
      const kb = (res.sizeBytes / 1024).toFixed(0);
      const mb = (res.sizeBytes / (1024 * 1024)).toFixed(2);
      const sizeStr = res.sizeBytes > 1024 * 1024 ? `${mb} MB` : `${kb} KB`;
      this.statusTextEl.className = 'field-status success';
      this.statusTextEl.textContent = `Saved ${options.filename} (${sizeStr})`;
    } catch (err) {
      this.statusTextEl.className = 'field-status error';
      this.statusTextEl.textContent =
        err instanceof Error ? `Export failed: ${err.message}` : 'Export failed.';
    } finally {
      this.isExporting = false;
      this.exportBtn.disabled = false;
      this.exportBtn.textContent = 'Render & Download';
    }
  }
}
