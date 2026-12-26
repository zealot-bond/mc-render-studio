import type {
  AspectRatioPreset,
  BackgroundConfig,
  BackgroundType,
  FilterConfig,
  FrameOverlayConfig,
  LightingConfig,
  PatternStyle,
  RenderMode,
  SceneEnvironmentConfig,
  ScenePreset,
  ShadingStyle,
  SkyMood,
  StrokeShadowConfig,
  StudioMode,
} from '../types/studio';
import {
  BACKGROUND_PRESETS,
  FILTER_PRESETS,
  LIGHTING_PRESETS,
  NEUTRAL_FILTERS,
  type BackgroundPreset,
} from '../data/studioPresets';

export type RightTabId = 'lighting' | 'backdrop' | 'style' | 'filters';

export interface RightInspectorState {
  mode: StudioMode;
  renderMode: RenderMode;
  activeScene?: ScenePreset;
  sceneEnv: SceneEnvironmentConfig;
  background: BackgroundConfig;
  strokeShadow: StrokeShadowConfig;
  lighting: LightingConfig;
  filters: FilterConfig;
  frame: FrameOverlayConfig;
}

export interface RightPanelCallbacks {
  onChangeRenderMode: (mode: RenderMode) => void;
  onChangeSceneEnv: (patch: Partial<SceneEnvironmentConfig>, commit: boolean) => void;
  onChangeBackground: (patch: Partial<BackgroundConfig>, commit: boolean) => void;
  onApplyBackgroundPreset: (config: BackgroundConfig) => void;
  onUploadBackgroundImage: (file: File) => void;
  onChangeStrokeShadow: (patch: Partial<StrokeShadowConfig>, commit: boolean) => void;
  onChangeLighting: (patch: Partial<LightingConfig>, commit: boolean) => void;
  onApplyLightingPreset: (config: LightingConfig) => void;
  onChangeFilters: (patch: Partial<FilterConfig>, commit: boolean) => void;
  onApplyFilterPreset: (config: FilterConfig) => void;
  onResetFilters: () => void;
  onChangeFrame: (patch: Partial<FrameOverlayConfig>, commit: boolean) => void;
}

interface SliderControl {
  input: HTMLInputElement;
  readout: HTMLElement;
  format: (v: number) => string;
}

interface ColorControl {
  input: HTMLInputElement;
  hex: HTMLElement;
}

function setSliderFill(input: HTMLInputElement): void {
  const min = Number(input.min);
  const max = Number(input.max);
  const val = Number(input.value);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--slider-pct', `${Math.max(0, Math.min(100, pct))}%`);
}

function makeSwatchStyle(preset: BackgroundPreset): string {
  const cfg = preset.config;
  if (cfg.type === 'transparent') {
    return `background-color:#1a1c20;background-image:linear-gradient(45deg,#2c2f36 25%,transparent 25%),linear-gradient(-45deg,#2c2f36 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#2c2f36 75%),linear-gradient(-45deg,transparent 75%,#2c2f36 75%);background-size:8px 8px;background-position:0 0,0 4px,4px -4px,-4px 0;`;
  }
  if (cfg.type === 'solid') {
    return `background:${cfg.color1};`;
  }
  if (cfg.type === 'diagonal') {
    const pct = Math.round(cfg.splitPosition * 100);
    return `background:linear-gradient(${cfg.angle + 90}deg, ${cfg.color1} 0%, ${cfg.color1} ${pct}%, ${cfg.color2} ${pct}%, ${cfg.color2} 100%);`;
  }
  if (cfg.type === 'radial') {
    return `background:radial-gradient(circle, ${cfg.color1} 0%, ${cfg.color2} 100%);`;
  }
  return `background:linear-gradient(135deg, ${preset.swatch[0]} 0%, ${preset.swatch[1]} 100%);`;
}

const BG_TYPES: { value: BackgroundType; label: string }[] = [
  { value: 'transparent', label: 'Alpha' },
  { value: 'solid', label: 'Solid' },
  { value: 'diagonal', label: 'Split' },
  { value: 'linear', label: 'Linear' },
  { value: 'radial', label: 'Radial' },
  { value: 'pattern', label: 'Pattern' },
  { value: 'image', label: 'Image' },
];

const PATTERN_STYLES: { value: PatternStyle; label: string }[] = [
  { value: 'halftone', label: 'Halftone' },
  { value: 'sunburst', label: 'Sunburst' },
  { value: 'stripes', label: 'Stripes' },
  { value: 'checker', label: 'Checker' },
];

const ASPECT_OPTIONS: { value: AspectRatioPreset; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: '16:9', label: '16:9 YT' },
  { value: '1:1', label: '1:1 PFP' },
  { value: '9:16', label: '9:16' },
  { value: '4:5', label: '4:5' },
  { value: '3:2', label: '3:2' },
];

const QUICK_SKY_MOODS: { id: SkyMood; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'day', label: 'Day' },
  { id: 'golden-sunrise', label: 'Sunrise' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'twilight', label: 'Twilight' },
  { id: 'night', label: 'Night' },
  { id: 'storm', label: 'Storm' },
  { id: 'nether', label: 'Nether' },
  { id: 'end', label: 'End' },
  { id: 'cherry', label: 'Cherry' },
];

export class RightPanel {
  private root: HTMLElement;
  private callbacks: RightPanelCallbacks;
  private activeTab: RightTabId = 'lighting';
  private lastState: RightInspectorState | null = null;

  private tabButtons = new Map<RightTabId, HTMLButtonElement>();
  private tabContainers = new Map<RightTabId, HTMLElement>();

  // Lighting & Shadow Studio controls
  private lightingSectionNote!: HTMLElement;
  private lightPresetBtns = new Map<string, HTMLButtonElement>();
  private shadingStyleBtns = new Map<ShadingStyle, HTMLButtonElement>();
  private painterlyDetailsWrap!: HTMLElement;
  private lightPadEl!: HTMLElement;
  private lightPadHandleEl!: HTMLElement;
  private lightPadRayEl!: HTMLElement;
  private lightPadAzReadout!: HTMLElement;
  private lightPadElReadout!: HTMLElement;
  private lightSliders = new Map<string, SliderControl>();
  private lightColors = new Map<string, ColorControl>();
  private shadowsEnabledToggle!: HTMLButtonElement;
  private selfShadowsToggle!: HTMLButtonElement;
  private shadowDetailsWrap!: HTMLElement;
  private floorShadowRow!: HTMLElement;
  private floorShadowToggle!: HTMLButtonElement;
  private floorShadowOpacityWrap!: HTMLElement;
  private floorShadowSceneNote!: HTMLElement;

  // Backdrop controls
  private backdropSceneBanner!: HTMLElement;
  private backdropSceneSwatch!: HTMLElement;
  private backdropSceneTitle!: HTMLElement;
  private backdropSceneDesc!: HTMLElement;
  private backdropQuickSkyBtns = new Map<SkyMood, HTMLButtonElement>();
  private backdropQuickFogSlider!: SliderControl;
  private backdropModelWrap!: HTMLElement;
  private bgPresetBtns = new Map<string, HTMLButtonElement>();
  private bgTypeBtns = new Map<BackgroundType, HTMLButtonElement>();
  private bgPatternBtns = new Map<PatternStyle, HTMLButtonElement>();
  private bgColor1Row!: HTMLElement;
  private bgColor2Row!: HTMLElement;
  private bgColor1!: ColorControl;
  private bgColor2!: ColorControl;
  private bgAngleWrap!: HTMLElement;
  private bgAngleSlider!: SliderControl;
  private bgSplitWrap!: HTMLElement;
  private bgSplitSlider!: SliderControl;
  private bgPatternGroup!: HTMLElement;
  private bgPatternScale!: SliderControl;
  private bgPatternOpacity!: SliderControl;
  private bgImageGroup!: HTMLElement;
  private bgImageBlur!: SliderControl;
  private bgImageDim!: SliderControl;
  private bgImageScale!: SliderControl;

  // Style & FX controls
  private styleSceneCallout!: HTMLElement;
  private strokeToggle!: HTMLButtonElement;
  private strokeControlsWrap!: HTMLElement;
  private strokeWidth!: SliderControl;
  private strokeOpacity!: SliderControl;
  private strokeColor!: ColorControl;

  private shadowToggle!: HTMLButtonElement;
  private shadowControlsWrap!: HTMLElement;
  private shadowX!: SliderControl;
  private shadowY!: SliderControl;
  private shadowBlur!: SliderControl;
  private shadowOpacity!: SliderControl;
  private shadowColor!: ColorControl;

  private glowToggle!: HTMLButtonElement;
  private glowControlsWrap!: HTMLElement;
  private glowRadius!: SliderControl;
  private glowOpacity!: SliderControl;
  private glowColor!: ColorControl;

  // Filters & Frame controls
  private filterPresetBtns = new Map<string, HTMLButtonElement>();
  private filterSliders = new Map<keyof FilterConfig, SliderControl>();
  private frameAspectBtns = new Map<AspectRatioPreset, HTMLButtonElement>();
  private guidesToggle!: HTMLButtonElement;
  private borderWidth!: SliderControl;
  private borderRadius!: SliderControl;
  private borderColor!: ColorControl;
  private textToggle!: HTMLButtonElement;
  private textControlsWrap!: HTMLElement;
  private textContentInput!: HTMLInputElement;
  private textSize!: SliderControl;
  private textY!: SliderControl;
  private textWeight!: SliderControl;
  private textColor!: ColorControl;
  private textStrokeColor!: ColorControl;

  constructor(container: HTMLElement, callbacks: RightPanelCallbacks) {
    this.root = container;
    this.callbacks = callbacks;
    this.buildDOM();
  }

  private buildDOM(): void {
    this.root.innerHTML = '';

    const tabsBar = document.createElement('div');
    tabsBar.className = 'dock-tabs dock-tabs-4';

    const tabs: { id: RightTabId; label: string }[] = [
      { id: 'lighting', label: 'Lighting' },
      { id: 'backdrop', label: 'Backdrop' },
      { id: 'style', label: 'Style & FX' },
      { id: 'filters', label: 'Filters' },
    ];

    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `right-tab-${t.id}`;
      btn.className = `dock-tab${t.id === this.activeTab ? ' active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => this.setActiveTab(t.id));
      this.tabButtons.set(t.id, btn);
      tabsBar.appendChild(btn);
    }

    const body = document.createElement('div');
    body.className = 'dock-body';

    const lightingPane = this.buildLightingPane();
    const backdropPane = this.buildBackdropPane();
    const stylePane = this.buildStylePane();
    const filtersPane = this.buildFiltersPane();

    this.tabContainers.set('lighting', lightingPane);
    this.tabContainers.set('backdrop', backdropPane);
    this.tabContainers.set('style', stylePane);
    this.tabContainers.set('filters', filtersPane);

    body.append(lightingPane, backdropPane, stylePane, filtersPane);
    this.root.append(tabsBar, body);
    this.setActiveTab(this.activeTab);
  }

  public setActiveTab(tab: RightTabId): void {
    this.activeTab = tab;
    for (const [id, btn] of this.tabButtons.entries()) {
      btn.classList.toggle('active', id === tab);
    }
    for (const [id, pane] of this.tabContainers.entries()) {
      pane.style.display = id === tab ? 'flex' : 'none';
    }
  }

  // =========================================================================
  // Shared Control Builders
  // =========================================================================

  private createSlider(
    parent: HTMLElement,
    opts: {
      id: string;
      label: string;
      min: number;
      max: number;
      step: number;
      resetValue: number;
      format: (v: number) => string;
      onInput: (v: number) => void;
      onCommit: (v: number) => void;
    }
  ): { wrapper: HTMLElement; ctrl: SliderControl } {
    const row = document.createElement('div');
    row.className = 'slider-row';

    const hdr = document.createElement('div');
    hdr.className = 'slider-header';
    const lbl = document.createElement('label');
    lbl.className = 'slider-label';
    lbl.htmlFor = opts.id;
    lbl.textContent = opts.label;
    lbl.title = 'Double-click to reset';

    const readout = document.createElement('span');
    readout.className = 'slider-readout';
    hdr.append(lbl, readout);

    const input = document.createElement('input');
    input.type = 'range';
    input.id = opts.id;
    input.className = 'studio-slider';
    input.min = String(opts.min);
    input.max = String(opts.max);
    input.step = String(opts.step);

    input.addEventListener('input', () => {
      const v = Number(input.value);
      setSliderFill(input);
      readout.textContent = opts.format(v);
      opts.onInput(v);
    });
    input.addEventListener('change', () => {
      opts.onCommit(Number(input.value));
    });
    lbl.addEventListener('dblclick', () => {
      input.value = String(opts.resetValue);
      setSliderFill(input);
      readout.textContent = opts.format(opts.resetValue);
      opts.onCommit(opts.resetValue);
    });

    row.append(hdr, input);
    parent.appendChild(row);
    return { wrapper: row, ctrl: { input, readout, format: opts.format } };
  }

  private createColorRow(
    parent: HTMLElement,
    id: string,
    label: string,
    onChange: (hex: string, commit: boolean) => void
  ): { row: HTMLElement; ctrl: ColorControl } {
    const row = document.createElement('div');
    row.className = 'control-row';

    const lbl = document.createElement('span');
    lbl.className = 'control-label';
    lbl.textContent = label;

    const wrap = document.createElement('label');
    wrap.className = 'color-control';

    const input = document.createElement('input');
    input.type = 'color';
    input.id = id;
    input.className = 'color-swatch-input';

    const hex = document.createElement('span');
    hex.className = 'color-hex-label';

    input.addEventListener('input', () => {
      hex.textContent = input.value.toUpperCase();
      onChange(input.value, false);
    });
    input.addEventListener('change', () => {
      hex.textContent = input.value.toUpperCase();
      onChange(input.value, true);
    });

    wrap.append(input, hex);
    row.append(lbl, wrap);
    parent.appendChild(row);
    return { row, ctrl: { input, hex } };
  }

  private createToggleRow(
    parent: HTMLElement,
    id: string,
    label: string,
    onClick: () => void
  ): { row: HTMLElement; toggle: HTMLButtonElement } {
    const row = document.createElement('div');
    row.className = 'control-row';
    const lbl = document.createElement('span');
    lbl.className = 'control-label';
    lbl.textContent = label;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = id;
    toggle.className = 'toggle-switch';
    toggle.addEventListener('click', onClick);
    row.append(lbl, toggle);
    parent.appendChild(row);
    return { row, toggle };
  }

  private syncSlider(ctrl: SliderControl, value: number): void {
    ctrl.input.value = String(value);
    setSliderFill(ctrl.input);
    ctrl.readout.textContent = ctrl.format(value);
  }

  private syncColor(ctrl: ColorControl, value: string): void {
    ctrl.input.value = value;
    ctrl.hex.textContent = value.toUpperCase();
  }

  // =========================================================================
  // Tab 1: Dedicated Full 3D Lighting & Shadow Studio
  // =========================================================================

  private buildLightingPane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'flex';
    pane.style.flexDirection = 'column';
    pane.style.gap = '12px';

    // Photo mode notice
    this.lightingSectionNote = document.createElement('div');
    this.lightingSectionNote.id = 'lighting-photo-note';
    this.lightingSectionNote.className = 'field-status';
    this.lightingSectionNote.style.display = 'none';
    this.lightingSectionNote.textContent =
      '3D lighting & shadows apply to live 3D Studio and new captures.';
    pane.appendChild(this.lightingSectionNote);

    // 1. Lighting Presets (10)
    const presetSec = document.createElement('div');
    presetSec.className = 'panel-section';
    presetSec.innerHTML = `<div class="section-header"><span class="section-title">Lighting Presets (${LIGHTING_PRESETS.length})</span></div>`;

    const presetGrid = document.createElement('div');
    presetGrid.className = 'backdrop-swatch-grid';
    for (const lp of LIGHTING_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `light-preset-${lp.id}`;
      btn.className = 'backdrop-swatch-btn';
      btn.title = lp.description;
      btn.innerHTML = `
        <span class="backdrop-preview-chip" style="background:linear-gradient(135deg, ${lp.swatch[0]} 0%, ${lp.swatch[1]} 100%);"></span>
        <span class="backdrop-swatch-name">${lp.name}</span>
      `;
      btn.addEventListener('click', () => this.callbacks.onApplyLightingPreset({ ...lp.config }));
      this.lightPresetBtns.set(lp.id, btn);
      presetGrid.appendChild(btn);
    }
    presetSec.appendChild(presetGrid);

    // 2. Interactive 2D Visual Light Direction Pad + Key Light Controls
    const keySec = document.createElement('div');
    keySec.className = 'panel-section';
    keySec.innerHTML = `<div class="section-header"><span class="section-title">Key Light Direction Pad</span></div>`;

    const padCard = document.createElement('div');
    padCard.className = 'light-pad-card';

    this.lightPadEl = document.createElement('div');
    this.lightPadEl.id = 'light-pad';
    this.lightPadEl.className = 'light-pad';
    this.lightPadEl.title = 'Click or drag to steer Key Light Azimuth & Elevation live';
    this.lightPadEl.innerHTML = `
      <div class="light-pad-ring light-pad-ring-outer"></div>
      <div class="light-pad-ring light-pad-ring-inner"></div>
      <div class="light-pad-axis-h"></div>
      <div class="light-pad-axis-v"></div>
      <span class="light-pad-cardinal top">BACK</span>
      <span class="light-pad-cardinal bottom">FRONT</span>
      <span class="light-pad-cardinal left">L</span>
      <span class="light-pad-cardinal right">R</span>
      <div class="light-pad-center"></div>
    `;

    this.lightPadRayEl = document.createElement('div');
    this.lightPadRayEl.className = 'light-pad-ray';

    this.lightPadHandleEl = document.createElement('div');
    this.lightPadHandleEl.id = 'light-pad-handle';
    this.lightPadHandleEl.className = 'light-pad-handle';

    this.lightPadEl.append(this.lightPadRayEl, this.lightPadHandleEl);

    const readoutBar = document.createElement('div');
    readoutBar.className = 'light-pad-readout';
    const azSpan = document.createElement('span');
    azSpan.innerHTML = 'Azimuth ';
    this.lightPadAzReadout = document.createElement('strong');
    azSpan.appendChild(this.lightPadAzReadout);
    const elSpan = document.createElement('span');
    elSpan.innerHTML = 'Elevation ';
    this.lightPadElReadout = document.createElement('strong');
    elSpan.appendChild(this.lightPadElReadout);
    readoutBar.append(azSpan, elSpan);

    padCard.append(this.lightPadEl, readoutBar);
    this.bindLightPadDrag();
    keySec.appendChild(padCard);

    this.addLightSlider(keySec, {
      key: 'keyIntensity',
      id: 'light-key-intensity',
      label: 'Key Light Intensity',
      min: 0,
      max: 4.5,
      step: 0.05,
      reset: 2.25,
      format: (v) => v.toFixed(2),
    });
    this.lightColors.set(
      'keyColor',
      this.createColorRow(keySec, 'light-key-color', 'Key Light Color', (v, c) =>
        this.callbacks.onChangeLighting({ keyColor: v, presetId: 'custom' }, c)
      ).ctrl
    );
    this.addLightSlider(keySec, {
      key: 'keyAzimuth',
      id: 'light-key-azimuth',
      label: 'Key Azimuth',
      min: -180,
      max: 180,
      step: 1,
      reset: 36,
      format: (v) => `${Math.round(v)}°`,
    });
    this.addLightSlider(keySec, {
      key: 'keyElevation',
      id: 'light-key-elevation',
      label: 'Key Elevation',
      min: -10,
      max: 85,
      step: 1,
      reset: 42,
      format: (v) => `${Math.round(v)}°`,
    });

    // 3. Dedicated 3D Shadow Studio Section
    const shadowSec = document.createElement('div');
    shadowSec.className = 'panel-section';
    const shadowHdr = document.createElement('div');
    shadowHdr.className = 'section-header';
    shadowHdr.innerHTML = `<span class="section-title">3D Shadow Controls</span>`;
    const resetBiasBtn = document.createElement('button');
    resetBiasBtn.type = 'button';
    resetBiasBtn.id = 'light-shadow-bias-reset';
    resetBiasBtn.className = 'section-action';
    resetBiasBtn.textContent = 'Reset Bias';
    resetBiasBtn.addEventListener('click', () => {
      this.callbacks.onChangeLighting({ shadowBias: -0.0005, presetId: 'custom' }, true);
    });
    shadowHdr.appendChild(resetBiasBtn);
    shadowSec.appendChild(shadowHdr);

    const shadowBox = document.createElement('div');
    shadowBox.className = 'shadow-studio-box';

    this.shadowsEnabledToggle = this.createToggleRow(
      shadowBox,
      'light-shadows-toggle',
      'Cast 3D Shadows',
      () => {
        if (!this.lastState) return;
        this.callbacks.onChangeLighting(
          { shadowsEnabled: !this.lastState.lighting.shadowsEnabled, presetId: 'custom' },
          true
        );
      }
    ).toggle;

    this.shadowDetailsWrap = document.createElement('div');
    this.shadowDetailsWrap.style.display = 'flex';
    this.shadowDetailsWrap.style.flexDirection = 'column';
    this.shadowDetailsWrap.style.gap = '8px';

    this.selfShadowsToggle = this.createToggleRow(
      this.shadowDetailsWrap,
      'light-self-shadows-toggle',
      'Character Self-Shadows',
      () => {
        if (!this.lastState) return;
        this.callbacks.onChangeLighting(
          { selfShadows: !this.lastState.lighting.selfShadows, presetId: 'custom' },
          true
        );
      }
    ).toggle;

    this.addLightSlider(this.shadowDetailsWrap, {
      key: 'shadowDarkness',
      id: 'light-shadow-darkness',
      label: 'Shadow Darkness',
      min: 0,
      max: 1,
      step: 0.02,
      reset: 0.58,
      format: (v) => `${Math.round(v * 100)}%`,
    });

    this.addLightSlider(this.shadowDetailsWrap, {
      key: 'shadowSoftness',
      id: 'light-shadow-softness',
      label: 'Shadow Softness',
      min: 0,
      max: 6,
      step: 0.1,
      reset: 2.2,
      format: (v) => v.toFixed(1),
    });

    this.addLightSlider(this.shadowDetailsWrap, {
      key: 'shadowBias',
      id: 'light-shadow-bias',
      label: 'Shadow Bias',
      min: -0.004,
      max: 0.004,
      step: 0.0001,
      reset: -0.0005,
      format: (v) => v.toFixed(4),
    });

    const floorToggleRes = this.createToggleRow(
      this.shadowDetailsWrap,
      'light-floor-shadow-toggle',
      'Ground Shadow Catcher',
      () => {
        if (!this.lastState) return;
        this.callbacks.onChangeLighting(
          { floorShadow: !this.lastState.lighting.floorShadow, presetId: 'custom' },
          true
        );
      }
    );
    this.floorShadowRow = floorToggleRes.row;
    this.floorShadowToggle = floorToggleRes.toggle;

    this.floorShadowOpacityWrap = this.addLightSlider(this.shadowDetailsWrap, {
      key: 'floorShadowOpacity',
      id: 'light-floor-shadow-opacity',
      label: 'Ground Shadow Opacity',
      min: 0,
      max: 0.9,
      step: 0.02,
      reset: 0.38,
      format: (v) => `${Math.round(v * 100)}%`,
    });

    this.floorShadowSceneNote = document.createElement('div');
    this.floorShadowSceneNote.className = 'export-helper-note';
    this.floorShadowSceneNote.textContent =
      'In 3D Scene mode, real voxel terrain & structures receive 3D shadows directly.';
    this.floorShadowSceneNote.style.display = 'none';
    this.shadowDetailsWrap.appendChild(this.floorShadowSceneNote);

    shadowBox.appendChild(this.shadowDetailsWrap);
    shadowSec.appendChild(shadowBox);

    // 4. Fill, Rim & Sky Lights
    const fillRimSec = document.createElement('div');
    fillRimSec.className = 'panel-section';
    fillRimSec.innerHTML = `<div class="section-header"><span class="section-title">Fill, Rim & Sky Lights</span></div>`;

    this.addLightSlider(fillRimSec, {
      key: 'fillIntensity',
      id: 'light-fill-intensity',
      label: 'Fill Light Intensity',
      min: 0,
      max: 2.5,
      step: 0.05,
      reset: 0.85,
      format: (v) => v.toFixed(2),
    });
    this.lightColors.set(
      'fillColor',
      this.createColorRow(fillRimSec, 'light-fill-color', 'Fill Light Color', (v, c) =>
        this.callbacks.onChangeLighting({ fillColor: v, presetId: 'custom' }, c)
      ).ctrl
    );

    this.addLightSlider(fillRimSec, {
      key: 'rimIntensity',
      id: 'light-rim-intensity',
      label: 'Rim / Backlight Intensity',
      min: 0,
      max: 4.0,
      step: 0.05,
      reset: 1.35,
      format: (v) => v.toFixed(2),
    });
    this.lightColors.set(
      'rimColor',
      this.createColorRow(fillRimSec, 'light-rim-color', 'Rim Light Color', (v, c) =>
        this.callbacks.onChangeLighting({ rimColor: v, presetId: 'custom' }, c)
      ).ctrl
    );
    this.addLightSlider(fillRimSec, {
      key: 'rimAzimuth',
      id: 'light-rim-azimuth',
      label: 'Rim Azimuth',
      min: -180,
      max: 180,
      step: 1,
      reset: -145,
      format: (v) => `${Math.round(v)}°`,
    });
    this.addLightSlider(fillRimSec, {
      key: 'rimElevation',
      id: 'light-rim-elevation',
      label: 'Rim Elevation',
      min: -10,
      max: 85,
      step: 1,
      reset: 28,
      format: (v) => `${Math.round(v)}°`,
    });

    this.addLightSlider(fillRimSec, {
      key: 'hemiIntensity',
      id: 'light-hemi-intensity',
      label: 'Hemisphere Sky / Bounce',
      min: 0,
      max: 2.0,
      step: 0.05,
      reset: 0.45,
      format: (v) => v.toFixed(2),
    });
    this.lightColors.set(
      'hemiSkyColor',
      this.createColorRow(fillRimSec, 'light-hemi-sky-color', 'Sky Bounce Color', (v, c) =>
        this.callbacks.onChangeLighting({ hemiSkyColor: v, presetId: 'custom' }, c)
      ).ctrl
    );
    this.lightColors.set(
      'hemiGroundColor',
      this.createColorRow(fillRimSec, 'light-hemi-ground-color', 'Ground Bounce Color', (v, c) =>
        this.callbacks.onChangeLighting({ hemiGroundColor: v, presetId: 'custom' }, c)
      ).ctrl
    );
    this.addLightSlider(fillRimSec, {
      key: 'ambientIntensity',
      id: 'light-ambient-intensity',
      label: 'Ambient Fill',
      min: 0,
      max: 1.5,
      step: 0.05,
      reset: 0.35,
      format: (v) => v.toFixed(2),
    });

    // 5. Exposure & Surface Material
    const matSec = document.createElement('div');
    matSec.className = 'panel-section';
    matSec.innerHTML = `<div class="section-header"><span class="section-title">Exposure & Surface Material</span></div>`;

    this.addLightSlider(matSec, {
      key: 'exposure',
      id: 'light-exposure',
      label: 'Renderer Exposure',
      min: 0.5,
      max: 2.0,
      step: 0.02,
      reset: 1.08,
      format: (v) => v.toFixed(2),
    });
    this.addLightSlider(matSec, {
      key: 'roughness',
      id: 'light-roughness',
      label: 'Surface Roughness',
      min: 0.05,
      max: 1.0,
      step: 0.02,
      reset: 0.62,
      format: (v) => `${Math.round(v * 100)}%`,
    });
    this.addLightSlider(matSec, {
      key: 'metalness',
      id: 'light-metalness',
      label: 'Surface Metalness',
      min: 0,
      max: 0.9,
      step: 0.02,
      reset: 0.06,
      format: (v) => `${Math.round(v * 100)}%`,
    });

    // 1b. Painterly & Cartoon Skin Shading
    const paintSec = document.createElement('div');
    paintSec.className = 'panel-section';
    paintSec.innerHTML = `<div class="section-header"><span class="section-title">Painterly & Cartoon Shading</span></div>`;

    const styleRow = document.createElement('div');
    styleRow.className = 'segmented-control';
    const styles: { id: ShadingStyle; label: string }[] = [
      { id: 'painterly', label: 'Painterly' },
      { id: 'cel', label: 'Anime Cel' },
      { id: 'realistic', label: 'Realistic' },
    ];
    for (const st of styles) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `light-shading-${st.id}`;
      btn.className = 'seg-opt';
      btn.textContent = st.label;
      btn.addEventListener('click', () => {
        const patch: Partial<LightingConfig> = { shadingStyle: st.id, presetId: 'custom' };
        if (st.id !== 'realistic' && (this.lastState?.lighting.painterlyStrength ?? 0) < 0.05) {
          patch.painterlyStrength = 0.88;
          patch.edgeHighlight = 0.84;
          patch.cartoonGlow = 0.65;
        }
        this.callbacks.onChangeLighting(patch, true);
      });
      this.shadingStyleBtns.set(st.id, btn);
      styleRow.appendChild(btn);
    }
    paintSec.appendChild(styleRow);

    this.painterlyDetailsWrap = document.createElement('div');
    this.painterlyDetailsWrap.style.display = 'flex';
    this.painterlyDetailsWrap.style.flexDirection = 'column';
    this.painterlyDetailsWrap.style.gap = '8px';

    this.addLightSlider(this.painterlyDetailsWrap, {
      key: 'painterlyStrength',
      id: 'light-painterly-strength',
      label: 'Painterly Blend',
      min: 0,
      max: 1,
      step: 0.02,
      reset: 0.88,
      format: (v) => `${Math.round(v * 100)}%`,
    });
    this.addLightSlider(this.painterlyDetailsWrap, {
      key: 'edgeHighlight',
      id: 'light-edge-highlight',
      label: 'Painted Rim Edges',
      min: 0,
      max: 1,
      step: 0.02,
      reset: 0.84,
      format: (v) => `${Math.round(v * 100)}%`,
    });
    this.lightColors.set(
      'edgeHighlightColor',
      this.createColorRow(
        this.painterlyDetailsWrap,
        'light-edge-highlight-color',
        'Edge Rim Color',
        (v, c) => this.callbacks.onChangeLighting({ edgeHighlightColor: v, presetId: 'custom' }, c)
      ).ctrl
    );
    this.addLightSlider(this.painterlyDetailsWrap, {
      key: 'cartoonGlow',
      id: 'light-cartoon-glow',
      label: 'Cartoon Inner Glow',
      min: 0,
      max: 1,
      step: 0.02,
      reset: 0.65,
      format: (v) => `${Math.round(v * 100)}%`,
    });
    this.lightColors.set(
      'shadowTintColor',
      this.createColorRow(
        this.painterlyDetailsWrap,
        'light-shadow-tint-color',
        'Painted Shadow Tint',
        (v, c) => this.callbacks.onChangeLighting({ shadowTintColor: v, presetId: 'custom' }, c)
      ).ctrl
    );
    paintSec.appendChild(this.painterlyDetailsWrap);

    pane.append(presetSec, paintSec, keySec, shadowSec, fillRimSec, matSec);
    return pane;
  }

  private addLightSlider(
    parent: HTMLElement,
    def: {
      key: keyof LightingConfig;
      id: string;
      label: string;
      min: number;
      max: number;
      step: number;
      reset: number;
      format: (v: number) => string;
    }
  ): HTMLElement {
    const { wrapper, ctrl } = this.createSlider(parent, {
      id: def.id,
      label: def.label,
      min: def.min,
      max: def.max,
      step: def.step,
      resetValue: def.reset,
      format: def.format,
      onInput: (v) =>
        this.callbacks.onChangeLighting({ [def.key]: v, presetId: 'custom' }, false),
      onCommit: (v) =>
        this.callbacks.onChangeLighting({ [def.key]: v, presetId: 'custom' }, true),
    });
    this.lightSliders.set(def.key, ctrl);
    return wrapper;
  }

  private bindLightPadDrag(): void {
    let dragging = false;

    const applyPointer = (clientX: number, clientY: number, commit: boolean) => {
      const rect = this.lightPadEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.5 - 12;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.min(maxR, Math.hypot(dx, dy));
      const norm = maxR > 0 ? dist / maxR : 0;

      // Center = overhead (85°), rim = low (-10°); bottom = FRONT (0°), right = +90°
      const keyElevation = Math.max(-10, Math.min(85, Math.round(85 - norm * 95)));
      const keyAzimuth = Math.round((Math.atan2(dx, dy) * 180) / Math.PI);

      this.updateLightPadVisuals(keyAzimuth, keyElevation);
      this.callbacks.onChangeLighting(
        { keyAzimuth, keyElevation, presetId: 'custom' },
        commit
      );
    };

    this.lightPadEl.addEventListener('pointerdown', (e) => {
      dragging = true;
      this.lightPadEl.setPointerCapture(e.pointerId);
      applyPointer(e.clientX, e.clientY, false);
    });

    this.lightPadEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      applyPointer(e.clientX, e.clientY, false);
    });

    const endDrag = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      try {
        this.lightPadEl.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      applyPointer(e.clientX, e.clientY, true);
    };

    this.lightPadEl.addEventListener('pointerup', endDrag);
    this.lightPadEl.addEventListener('pointercancel', endDrag);
  }

  private updateLightPadVisuals(keyAzimuth: number, keyElevation: number): void {
    const padSize = 164;
    const cx = padSize * 0.5;
    const cy = padSize * 0.5;
    const maxR = padSize * 0.5 - 12;

    const normAz = ((((keyAzimuth + 180) % 360) + 360) % 360) - 180;
    const normDist = Math.max(0, Math.min(1, (85 - keyElevation) / 95));
    const rad = (normAz * Math.PI) / 180;
    const dx = Math.sin(rad) * normDist * maxR;
    const dy = Math.cos(rad) * normDist * maxR;

    this.lightPadHandleEl.style.left = `${cx + dx}px`;
    this.lightPadHandleEl.style.top = `${cy + dy}px`;

    const rayLen = Math.hypot(dx, dy);
    const rayDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    this.lightPadRayEl.style.width = `${rayLen}px`;
    this.lightPadRayEl.style.transform = `rotate(${rayDeg}deg)`;

    this.lightPadAzReadout.textContent = `${Math.round(normAz)}°`;
    this.lightPadElReadout.textContent = `${Math.round(keyElevation)}°`;
  }

  // =========================================================================
  // Tab 2: Backdrop (2D Graphic Backdrop in Model Mode / Scene Quick Card in 3D Scene Mode)
  // =========================================================================

  private buildBackdropPane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'none';
    pane.style.flexDirection = 'column';
    pane.style.gap = '12px';

    // 3D Scene Active Banner (shown in 'scene' renderMode)
    this.backdropSceneBanner = document.createElement('div');
    this.backdropSceneBanner.id = 'backdrop-scene-banner';
    this.backdropSceneBanner.className = 'info-callout';
    this.backdropSceneBanner.style.display = 'none';

    const bannerHead = document.createElement('div');
    bannerHead.className = 'scene-banner-head';
    this.backdropSceneSwatch = document.createElement('div');
    this.backdropSceneSwatch.className = 'scene-banner-swatch';
    const bannerInfo = document.createElement('div');
    this.backdropSceneTitle = document.createElement('div');
    this.backdropSceneTitle.className = 'scene-banner-title';
    this.backdropSceneDesc = document.createElement('div');
    this.backdropSceneDesc.className = 'scene-banner-desc';
    bannerInfo.append(this.backdropSceneTitle, this.backdropSceneDesc);
    bannerHead.append(this.backdropSceneSwatch, bannerInfo);

    const skyTitle = document.createElement('div');
    skyTitle.className = 'control-label';
    skyTitle.textContent = 'Quick Sky Mood';
    const quickSkyPills = document.createElement('div');
    quickSkyPills.className = 'category-pills';
    for (const mood of QUICK_SKY_MOODS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `backdrop-sky-${mood.id}`;
      btn.className = 'cat-pill';
      btn.textContent = mood.label;
      btn.addEventListener('click', () => {
        this.callbacks.onChangeSceneEnv({ skyMood: mood.id }, true);
      });
      this.backdropQuickSkyBtns.set(mood.id, btn);
      quickSkyPills.appendChild(btn);
    }

    this.backdropSceneBanner.append(bannerHead, skyTitle, quickSkyPills);

    this.backdropQuickFogSlider = this.createSlider(this.backdropSceneBanner, {
      id: 'backdrop-scene-fog',
      label: 'Atmospheric Fog Density',
      min: 0,
      max: 1,
      step: 0.02,
      resetValue: 0.35,
      format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => this.callbacks.onChangeSceneEnv({ fogDensity: v }, false),
      onCommit: (v) => this.callbacks.onChangeSceneEnv({ fogDensity: v }, true),
    }).ctrl;

    const switchToModelBtn = document.createElement('button');
    switchToModelBtn.type = 'button';
    switchToModelBtn.id = 'backdrop-switch-model-btn';
    switchToModelBtn.className = 'btn btn-secondary btn-full';
    switchToModelBtn.textContent = 'Switch to Model Only Backdrop';
    switchToModelBtn.addEventListener('click', () => this.callbacks.onChangeRenderMode('model'));
    this.backdropSceneBanner.appendChild(switchToModelBtn);

    // 2D Model Backdrop Wrapper (shown in 'model' renderMode)
    this.backdropModelWrap = document.createElement('div');
    this.backdropModelWrap.style.display = 'flex';
    this.backdropModelWrap.style.flexDirection = 'column';
    this.backdropModelWrap.style.gap = '12px';

    // 16 Background Presets
    const presetSec = document.createElement('div');
    presetSec.className = 'panel-section';
    presetSec.innerHTML = `<div class="section-header"><span class="section-title">Backdrop Presets (${BACKGROUND_PRESETS.length})</span></div>`;

    const grid = document.createElement('div');
    grid.className = 'backdrop-swatch-grid';

    for (const preset of BACKGROUND_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `bg-preset-${preset.id}`;
      btn.className = 'backdrop-swatch-btn';
      btn.innerHTML = `
        <span class="backdrop-preview-chip" style="${makeSwatchStyle(preset)}"></span>
        <span class="backdrop-swatch-name">${preset.name}</span>
      `;
      btn.addEventListener('click', () => {
        this.callbacks.onApplyBackgroundPreset({ ...preset.config });
      });
      this.bgPresetBtns.set(preset.id, btn);
      grid.appendChild(btn);
    }
    presetSec.appendChild(grid);

    // Backdrop Type & Controls
    const typeSec = document.createElement('div');
    typeSec.className = 'panel-section';
    typeSec.innerHTML = `<div class="section-header"><span class="section-title">Backdrop Mode</span></div>`;

    const typeGrid = document.createElement('div');
    typeGrid.className = 'item-grid';
    for (const t of BG_TYPES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `bg-type-${t.value}`;
      btn.className = 'chip-btn';
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.callbacks.onChangeBackground({ type: t.value }, true);
      });
      this.bgTypeBtns.set(t.value, btn);
      typeGrid.appendChild(btn);
    }
    typeSec.appendChild(typeGrid);

    const c1 = this.createColorRow(typeSec, 'bg-color1-input', 'Primary Color', (v, commit) =>
      this.callbacks.onChangeBackground({ color1: v }, commit)
    );
    this.bgColor1Row = c1.row;
    this.bgColor1 = c1.ctrl;

    const c2 = this.createColorRow(typeSec, 'bg-color2-input', 'Secondary Color', (v, commit) =>
      this.callbacks.onChangeBackground({ color2: v }, commit)
    );
    this.bgColor2Row = c2.row;
    this.bgColor2 = c2.ctrl;

    const ang = this.createSlider(typeSec, {
      id: 'bg-angle-slider',
      label: 'Split / Gradient Angle',
      min: 0,
      max: 360,
      step: 1,
      resetValue: 32,
      format: (v) => `${Math.round(v)}°`,
      onInput: (v) => this.callbacks.onChangeBackground({ angle: v }, false),
      onCommit: (v) => this.callbacks.onChangeBackground({ angle: v }, true),
    });
    this.bgAngleWrap = ang.wrapper;
    this.bgAngleSlider = ang.ctrl;

    const split = this.createSlider(typeSec, {
      id: 'bg-split-slider',
      label: 'Split Position',
      min: 0.05,
      max: 0.95,
      step: 0.01,
      resetValue: 0.36,
      format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => this.callbacks.onChangeBackground({ splitPosition: v }, false),
      onCommit: (v) => this.callbacks.onChangeBackground({ splitPosition: v }, true),
    });
    this.bgSplitWrap = split.wrapper;
    this.bgSplitSlider = split.ctrl;

    // Pattern controls
    this.bgPatternGroup = document.createElement('div');
    this.bgPatternGroup.style.display = 'flex';
    this.bgPatternGroup.style.flexDirection = 'column';
    this.bgPatternGroup.style.gap = '8px';

    const patSeg = document.createElement('div');
    patSeg.className = 'segmented-control';
    for (const p of PATTERN_STYLES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `bg-pattern-${p.value}`;
      btn.className = 'seg-opt';
      btn.textContent = p.label;
      btn.addEventListener('click', () =>
        this.callbacks.onChangeBackground({ pattern: p.value }, true)
      );
      this.bgPatternBtns.set(p.value, btn);
      patSeg.appendChild(btn);
    }
    this.bgPatternGroup.appendChild(patSeg);

    this.bgPatternScale = this.createSlider(this.bgPatternGroup, {
      id: 'bg-pattern-scale-slider',
      label: 'Pattern Scale',
      min: 6,
      max: 64,
      step: 1,
      resetValue: 18,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeBackground({ patternScale: v }, false),
      onCommit: (v) => this.callbacks.onChangeBackground({ patternScale: v }, true),
    }).ctrl;

    this.bgPatternOpacity = this.createSlider(this.bgPatternGroup, {
      id: 'bg-pattern-opacity-slider',
      label: 'Pattern Opacity',
      min: 0,
      max: 1,
      step: 0.02,
      resetValue: 0.18,
      format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => this.callbacks.onChangeBackground({ patternOpacity: v }, false),
      onCommit: (v) => this.callbacks.onChangeBackground({ patternOpacity: v }, true),
    }).ctrl;
    typeSec.appendChild(this.bgPatternGroup);

    // Custom Image controls
    this.bgImageGroup = document.createElement('div');
    this.bgImageGroup.style.display = 'flex';
    this.bgImageGroup.style.flexDirection = 'column';
    this.bgImageGroup.style.gap = '8px';

    const uploadLbl = document.createElement('label');
    uploadLbl.className = 'btn btn-secondary btn-full';
    uploadLbl.style.cursor = 'pointer';
    uploadLbl.textContent = 'Upload Custom Background Image';
    const bgFileInput = document.createElement('input');
    bgFileInput.type = 'file';
    bgFileInput.id = 'bg-image-input';
    bgFileInput.accept = 'image/*';
    bgFileInput.className = 'hidden-file-input';
    bgFileInput.addEventListener('change', () => {
      const f = bgFileInput.files?.[0];
      if (f) {
        this.callbacks.onUploadBackgroundImage(f);
        bgFileInput.value = '';
      }
    });
    uploadLbl.appendChild(bgFileInput);
    this.bgImageGroup.appendChild(uploadLbl);

    this.bgImageBlur = this.createSlider(this.bgImageGroup, {
      id: 'bg-image-blur-slider',
      label: 'Backdrop Blur',
      min: 0,
      max: 40,
      step: 1,
      resetValue: 0,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeBackground({ imageBlur: v }, false),
      onCommit: (v) => this.callbacks.onChangeBackground({ imageBlur: v }, true),
    }).ctrl;

    this.bgImageDim = this.createSlider(this.bgImageGroup, {
      id: 'bg-image-dim-slider',
      label: 'Backdrop Dim',
      min: 0,
      max: 0.85,
      step: 0.02,
      resetValue: 0.2,
      format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => this.callbacks.onChangeBackground({ imageDim: v }, false),
      onCommit: (v) => this.callbacks.onChangeBackground({ imageDim: v }, true),
    }).ctrl;

    this.bgImageScale = this.createSlider(this.bgImageGroup, {
      id: 'bg-image-scale-slider',
      label: 'Image Zoom',
      min: 1,
      max: 2.5,
      step: 0.05,
      resetValue: 1,
      format: (v) => `${v.toFixed(2)}×`,
      onInput: (v) => this.callbacks.onChangeBackground({ imageScale: v }, false),
      onCommit: (v) => this.callbacks.onChangeBackground({ imageScale: v }, true),
    }).ctrl;
    typeSec.appendChild(this.bgImageGroup);

    this.backdropModelWrap.append(presetSec, typeSec);
    pane.append(this.backdropSceneBanner, this.backdropModelWrap);
    return pane;
  }

  // =========================================================================
  // Tab 3: Style & FX (Silhouette Stroke, 2D Drop Shadow, Outer Glow)
  // =========================================================================

  private buildStylePane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'none';
    pane.style.flexDirection = 'column';
    pane.style.gap = '12px';

    // Helpful callout when in 3D Scene mode
    this.styleSceneCallout = document.createElement('div');
    this.styleSceneCallout.id = 'style-scene-callout';
    this.styleSceneCallout.className = 'info-callout';
    this.styleSceneCallout.style.display = 'none';

    const infoTxt = document.createElement('div');
    infoTxt.className = 'info-callout-text';
    infoTxt.textContent =
      'Silhouette Stroke, 2D Graphic Drop Shadow, and Outer Glow apply to transparent cutouts in Model Only mode.';
    const switchBtn = document.createElement('button');
    switchBtn.type = 'button';
    switchBtn.id = 'style-switch-model-btn';
    switchBtn.className = 'btn btn-secondary btn-sm btn-full';
    switchBtn.textContent = 'Switch to Model Only';
    switchBtn.addEventListener('click', () => this.callbacks.onChangeRenderMode('model'));
    this.styleSceneCallout.append(infoTxt, switchBtn);

    // 1. Silhouette Stroke / Outline
    const strokeSec = document.createElement('div');
    strokeSec.className = 'panel-section';
    strokeSec.innerHTML = `<div class="section-header"><span class="section-title">Silhouette Stroke</span></div>`;

    this.strokeToggle = this.createToggleRow(
      strokeSec,
      'fx-stroke-toggle',
      'Enable Character Outline',
      () => {
        if (!this.lastState) return;
        this.callbacks.onChangeStrokeShadow(
          { strokeEnabled: !this.lastState.strokeShadow.strokeEnabled },
          true
        );
      }
    ).toggle;

    this.strokeControlsWrap = document.createElement('div');
    this.strokeControlsWrap.style.display = 'flex';
    this.strokeControlsWrap.style.flexDirection = 'column';
    this.strokeControlsWrap.style.gap = '8px';

    this.strokeWidth = this.createSlider(this.strokeControlsWrap, {
      id: 'fx-stroke-width',
      label: 'Stroke Width',
      min: 0,
      max: 40,
      step: 1,
      resetValue: 6,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeStrokeShadow({ strokeWidth: v }, false),
      onCommit: (v) => this.callbacks.onChangeStrokeShadow({ strokeWidth: v }, true),
    }).ctrl;

    this.strokeOpacity = this.createSlider(this.strokeControlsWrap, {
      id: 'fx-stroke-opacity',
      label: 'Stroke Opacity',
      min: 0,
      max: 1,
      step: 0.02,
      resetValue: 1,
      format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => this.callbacks.onChangeStrokeShadow({ strokeOpacity: v }, false),
      onCommit: (v) => this.callbacks.onChangeStrokeShadow({ strokeOpacity: v }, true),
    }).ctrl;

    this.strokeColor = this.createColorRow(
      this.strokeControlsWrap,
      'fx-stroke-color',
      'Stroke Color',
      (v, commit) => this.callbacks.onChangeStrokeShadow({ strokeColor: v }, commit)
    ).ctrl;

    strokeSec.appendChild(this.strokeControlsWrap);

    // 2. Graphic Drop Shadow
    const shadowSec = document.createElement('div');
    shadowSec.className = 'panel-section';
    shadowSec.innerHTML = `<div class="section-header"><span class="section-title">2D Graphic Drop Shadow</span></div>`;

    this.shadowToggle = this.createToggleRow(
      shadowSec,
      'fx-shadow-toggle',
      'Enable Offset Drop Shadow',
      () => {
        if (!this.lastState) return;
        this.callbacks.onChangeStrokeShadow(
          { dropShadowEnabled: !this.lastState.strokeShadow.dropShadowEnabled },
          true
        );
      }
    ).toggle;

    this.shadowControlsWrap = document.createElement('div');
    this.shadowControlsWrap.style.display = 'flex';
    this.shadowControlsWrap.style.flexDirection = 'column';
    this.shadowControlsWrap.style.gap = '8px';

    this.shadowX = this.createSlider(this.shadowControlsWrap, {
      id: 'fx-shadow-x',
      label: 'Offset X',
      min: -100,
      max: 100,
      step: 1,
      resetValue: -22,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeStrokeShadow({ dropShadowX: v }, false),
      onCommit: (v) => this.callbacks.onChangeStrokeShadow({ dropShadowX: v }, true),
    }).ctrl;

    this.shadowY = this.createSlider(this.shadowControlsWrap, {
      id: 'fx-shadow-y',
      label: 'Offset Y',
      min: -100,
      max: 100,
      step: 1,
      resetValue: 16,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeStrokeShadow({ dropShadowY: v }, false),
      onCommit: (v) => this.callbacks.onChangeStrokeShadow({ dropShadowY: v }, true),
    }).ctrl;

    this.shadowBlur = this.createSlider(this.shadowControlsWrap, {
      id: 'fx-shadow-blur',
      label: 'Blur / Softness',
      min: 0,
      max: 60,
      step: 1,
      resetValue: 2,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeStrokeShadow({ dropShadowBlur: v }, false),
      onCommit: (v) => this.callbacks.onChangeStrokeShadow({ dropShadowBlur: v }, true),
    }).ctrl;

    this.shadowOpacity = this.createSlider(this.shadowControlsWrap, {
      id: 'fx-shadow-opacity',
      label: 'Shadow Opacity',
      min: 0,
      max: 1,
      step: 0.02,
      resetValue: 0.72,
      format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => this.callbacks.onChangeStrokeShadow({ dropShadowOpacity: v }, false),
      onCommit: (v) => this.callbacks.onChangeStrokeShadow({ dropShadowOpacity: v }, true),
    }).ctrl;

    this.shadowColor = this.createColorRow(
      this.shadowControlsWrap,
      'fx-shadow-color',
      'Shadow Color',
      (v, commit) => this.callbacks.onChangeStrokeShadow({ dropShadowColor: v }, commit)
    ).ctrl;

    shadowSec.appendChild(this.shadowControlsWrap);

    // 3. Outer Glow / Aura
    const glowSec = document.createElement('div');
    glowSec.className = 'panel-section';
    glowSec.innerHTML = `<div class="section-header"><span class="section-title">Outer Glow / Aura</span></div>`;

    this.glowToggle = this.createToggleRow(
      glowSec,
      'fx-glow-toggle',
      'Enable Silhouette Glow',
      () => {
        if (!this.lastState) return;
        this.callbacks.onChangeStrokeShadow(
          { glowEnabled: !this.lastState.strokeShadow.glowEnabled },
          true
        );
      }
    ).toggle;

    this.glowControlsWrap = document.createElement('div');
    this.glowControlsWrap.style.display = 'flex';
    this.glowControlsWrap.style.flexDirection = 'column';
    this.glowControlsWrap.style.gap = '8px';

    this.glowRadius = this.createSlider(this.glowControlsWrap, {
      id: 'fx-glow-radius',
      label: 'Glow Radius',
      min: 0,
      max: 80,
      step: 1,
      resetValue: 24,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeStrokeShadow({ glowRadius: v }, false),
      onCommit: (v) => this.callbacks.onChangeStrokeShadow({ glowRadius: v }, true),
    }).ctrl;

    this.glowOpacity = this.createSlider(this.glowControlsWrap, {
      id: 'fx-glow-opacity',
      label: 'Glow Opacity',
      min: 0,
      max: 1,
      step: 0.02,
      resetValue: 0.55,
      format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => this.callbacks.onChangeStrokeShadow({ glowOpacity: v }, false),
      onCommit: (v) => this.callbacks.onChangeStrokeShadow({ glowOpacity: v }, true),
    }).ctrl;

    this.glowColor = this.createColorRow(
      this.glowControlsWrap,
      'fx-glow-color',
      'Glow Color',
      (v, commit) => this.callbacks.onChangeStrokeShadow({ glowColor: v }, commit)
    ).ctrl;

    glowSec.appendChild(this.glowControlsWrap);

    pane.append(this.styleSceneCallout, strokeSec, shadowSec, glowSec);
    return pane;
  }

  // =========================================================================
  // Tab 4: Filters (16), Adjustments (15), Aspect Frame, Guides & Text Title
  // =========================================================================

  private buildFiltersPane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'none';
    pane.style.flexDirection = 'column';
    pane.style.gap = '12px';

    // 1. Filter Presets (16)
    const presetSec = document.createElement('div');
    presetSec.className = 'panel-section';
    const hdr = document.createElement('div');
    hdr.className = 'section-header';
    const title = document.createElement('span');
    title.className = 'section-title';
    title.textContent = `Filter Looks (${FILTER_PRESETS.length})`;

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.id = 'reset-filters-btn';
    resetBtn.className = 'section-action';
    resetBtn.textContent = 'Reset All';
    resetBtn.addEventListener('click', () => this.callbacks.onResetFilters());
    hdr.append(title, resetBtn);
    presetSec.appendChild(hdr);

    const fGrid = document.createElement('div');
    fGrid.className = 'filter-preset-grid';
    for (const fp of FILTER_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `filter-preset-${fp.id}`;
      btn.className = 'backdrop-swatch-btn';
      btn.title = fp.description;
      btn.innerHTML = `
        <span class="backdrop-preview-chip" style="background:linear-gradient(135deg, ${fp.swatch[0]} 0%, ${fp.swatch[1]} 100%);"></span>
        <span class="backdrop-swatch-name">${fp.name}</span>
      `;
      btn.addEventListener('click', () => this.callbacks.onApplyFilterPreset({ ...fp.config }));
      this.filterPresetBtns.set(fp.id, btn);
      fGrid.appendChild(btn);
    }
    presetSec.appendChild(fGrid);

    // 2. 15 Precision Live Adjustments
    const adjSec = document.createElement('div');
    adjSec.className = 'panel-section';
    adjSec.innerHTML = `<div class="section-header"><span class="section-title">Color & FX Adjustments (15)</span></div>`;

    const filterDefs: {
      key: Exclude<keyof FilterConfig, 'presetId'>;
      id: string;
      label: string;
      min: number;
      max: number;
      unit: string;
    }[] = [
      { key: 'brightness', id: 'filter-brightness', label: 'Brightness', min: -100, max: 100, unit: '' },
      { key: 'contrast', id: 'filter-contrast', label: 'Contrast', min: -100, max: 100, unit: '' },
      { key: 'saturation', id: 'filter-saturation', label: 'Saturation', min: -100, max: 100, unit: '' },
      { key: 'exposure', id: 'filter-exposure', label: 'Exposure', min: -100, max: 100, unit: '' },
      { key: 'temperature', id: 'filter-temperature', label: 'Temperature', min: -100, max: 100, unit: '' },
      { key: 'tint', id: 'filter-tint', label: 'Tint', min: -100, max: 100, unit: '' },
      { key: 'hue', id: 'filter-hue', label: 'Hue Shift', min: -180, max: 180, unit: '°' },
      { key: 'sharpness', id: 'filter-sharpness', label: 'Sharpness', min: 0, max: 100, unit: '%' },
      { key: 'vignette', id: 'filter-vignette', label: 'Vignette', min: 0, max: 100, unit: '%' },
      { key: 'grain', id: 'filter-grain', label: 'Film Grain', min: 0, max: 100, unit: '%' },
      { key: 'chromaticAberration', id: 'filter-chromatic', label: 'Chromatic Aberration', min: 0, max: 100, unit: '%' },
      { key: 'bloom', id: 'filter-bloom', label: 'Bloom Glow', min: 0, max: 100, unit: '%' },
      { key: 'halftone', id: 'filter-halftone', label: 'Halftone Print', min: 0, max: 100, unit: '%' },
      { key: 'sepia', id: 'filter-sepia', label: 'Sepia', min: 0, max: 100, unit: '%' },
      { key: 'grayscale', id: 'filter-grayscale', label: 'Grayscale', min: 0, max: 100, unit: '%' },
    ];

    for (const f of filterDefs) {
      const { ctrl } = this.createSlider(adjSec, {
        id: f.id,
        label: f.label,
        min: f.min,
        max: f.max,
        step: 1,
        resetValue: NEUTRAL_FILTERS[f.key],
        format: (v) => `${v > 0 && f.min < 0 ? '+' : ''}${Math.round(v)}${f.unit}`,
        onInput: (v) =>
          this.callbacks.onChangeFilters({ [f.key]: v, presetId: 'custom' }, false),
        onCommit: (v) =>
          this.callbacks.onChangeFilters({ [f.key]: v, presetId: 'custom' }, true),
      });
      this.filterSliders.set(f.key, ctrl);
    }

    // 3. Frame, Safe-Zone Guides, Border & Thumbnail Title Overlay
    const frameSec = document.createElement('div');
    frameSec.className = 'panel-section';
    frameSec.innerHTML = `<div class="section-header"><span class="section-title">Frame, Guides & Title Overlay</span></div>`;

    const arGrid = document.createElement('div');
    arGrid.className = 'item-grid';
    for (const ar of ASPECT_OPTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `frame-aspect-${ar.value.replace(':', 'x')}`;
      btn.className = 'chip-btn';
      btn.textContent = ar.label;
      btn.addEventListener('click', () =>
        this.callbacks.onChangeFrame({ aspectRatio: ar.value }, true)
      );
      this.frameAspectBtns.set(ar.value, btn);
      arGrid.appendChild(btn);
    }
    frameSec.appendChild(arGrid);

    this.guidesToggle = this.createToggleRow(
      frameSec,
      'frame-guides-toggle',
      'Thumbnail Safe-Zone Guides',
      () => {
        if (!this.lastState) return;
        this.callbacks.onChangeFrame(
          { showThumbnailGuides: !this.lastState.frame.showThumbnailGuides },
          true
        );
      }
    ).toggle;

    const guideNote = document.createElement('div');
    guideNote.className = 'export-helper-note';
    guideNote.textContent =
      'Shows 16:9 rule-of-thirds & YouTube timestamp safe zone in preview only (never exported).';
    frameSec.appendChild(guideNote);

    this.borderWidth = this.createSlider(frameSec, {
      id: 'frame-border-width',
      label: 'Border Thickness',
      min: 0,
      max: 40,
      step: 1,
      resetValue: 0,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeFrame({ borderWidth: v }, false),
      onCommit: (v) => this.callbacks.onChangeFrame({ borderWidth: v }, true),
    }).ctrl;

    this.borderRadius = this.createSlider(frameSec, {
      id: 'frame-border-radius',
      label: 'Corner Radius',
      min: 0,
      max: 120,
      step: 2,
      resetValue: 0,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeFrame({ borderRadius: v }, false),
      onCommit: (v) => this.callbacks.onChangeFrame({ borderRadius: v }, true),
    }).ctrl;

    this.borderColor = this.createColorRow(frameSec, 'frame-border-color', 'Border Color', (v, c) =>
      this.callbacks.onChangeFrame({ borderColor: v }, c)
    ).ctrl;

    this.textToggle = this.createToggleRow(
      frameSec,
      'frame-text-toggle',
      'Thumbnail Text / Title Overlay',
      () => {
        if (!this.lastState) return;
        this.callbacks.onChangeFrame({ textEnabled: !this.lastState.frame.textEnabled }, true);
      }
    ).toggle;

    this.textControlsWrap = document.createElement('div');
    this.textControlsWrap.style.display = 'flex';
    this.textControlsWrap.style.flexDirection = 'column';
    this.textControlsWrap.style.gap = '8px';

    this.textContentInput = document.createElement('input');
    this.textContentInput.type = 'text';
    this.textContentInput.id = 'frame-text-input';
    this.textContentInput.className = 'text-input';
    this.textContentInput.placeholder = 'Thumbnail title or watermark...';
    this.textContentInput.addEventListener('input', () => {
      this.callbacks.onChangeFrame({ textContent: this.textContentInput.value }, false);
    });
    this.textContentInput.addEventListener('change', () => {
      this.callbacks.onChangeFrame({ textContent: this.textContentInput.value }, true);
    });
    this.textControlsWrap.appendChild(this.textContentInput);

    this.textSize = this.createSlider(this.textControlsWrap, {
      id: 'frame-text-size',
      label: 'Text Size',
      min: 18,
      max: 140,
      step: 2,
      resetValue: 64,
      format: (v) => `${Math.round(v)}px`,
      onInput: (v) => this.callbacks.onChangeFrame({ textSize: v }, false),
      onCommit: (v) => this.callbacks.onChangeFrame({ textSize: v }, true),
    }).ctrl;

    this.textY = this.createSlider(this.textControlsWrap, {
      id: 'frame-text-y',
      label: 'Vertical Position',
      min: 0.08,
      max: 0.94,
      step: 0.01,
      resetValue: 0.88,
      format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => this.callbacks.onChangeFrame({ textY: v }, false),
      onCommit: (v) => this.callbacks.onChangeFrame({ textY: v }, true),
    }).ctrl;

    this.textWeight = this.createSlider(this.textControlsWrap, {
      id: 'frame-text-weight',
      label: 'Font Weight',
      min: 400,
      max: 900,
      step: 100,
      resetValue: 800,
      format: (v) => String(Math.round(v)),
      onInput: (v) => this.callbacks.onChangeFrame({ textWeight: v }, false),
      onCommit: (v) => this.callbacks.onChangeFrame({ textWeight: v }, true),
    }).ctrl;

    this.textColor = this.createColorRow(
      this.textControlsWrap,
      'frame-text-color',
      'Text Color',
      (v, c) => this.callbacks.onChangeFrame({ textColor: v }, c)
    ).ctrl;

    this.textStrokeColor = this.createColorRow(
      this.textControlsWrap,
      'frame-text-stroke-color',
      'Text Outline',
      (v, c) => this.callbacks.onChangeFrame({ textStrokeColor: v }, c)
    ).ctrl;

    frameSec.appendChild(this.textControlsWrap);

    pane.append(presetSec, adjSec, frameSec);
    return pane;
  }

  // =========================================================================
  // Sync State to DOM
  // =========================================================================

  public sync(state: RightInspectorState): void {
    this.lastState = state;
    const {
      renderMode,
      activeScene,
      sceneEnv,
      background: bg,
      strokeShadow: fx,
      lighting: lt,
      filters: fl,
      frame: fr,
    } = state;
    const isScene = renderMode === 'scene';

    // 1. Lighting & Shadow Studio
    this.lightingSectionNote.style.display = state.mode === 'photo' ? 'block' : 'none';
    for (const [id, btn] of this.lightPresetBtns.entries()) {
      btn.classList.toggle('active', lt.presetId === id);
    }
    const activeShadingStyle: ShadingStyle = lt.shadingStyle ?? 'painterly';
    for (const [st, btn] of this.shadingStyleBtns.entries()) {
      btn.classList.toggle('active', activeShadingStyle === st);
    }
    this.painterlyDetailsWrap.style.display = activeShadingStyle === 'realistic' ? 'none' : 'flex';
    this.updateLightPadVisuals(lt.keyAzimuth, lt.keyElevation);

    for (const [key, ctrl] of this.lightSliders.entries()) {
      const val = lt[key as keyof LightingConfig];
      if (typeof val === 'number') this.syncSlider(ctrl, val);
    }
    for (const [key, ctrl] of this.lightColors.entries()) {
      const val = lt[key as keyof LightingConfig];
      if (typeof val === 'string') this.syncColor(ctrl, val);
    }

    this.shadowsEnabledToggle.classList.toggle('on', lt.shadowsEnabled);
    this.selfShadowsToggle.classList.toggle('on', lt.selfShadows);
    this.shadowDetailsWrap.style.opacity = lt.shadowsEnabled ? '1' : '0.45';
    this.shadowDetailsWrap.style.pointerEvents = lt.shadowsEnabled ? 'auto' : 'none';

    this.floorShadowToggle.classList.toggle('on', lt.floorShadow);
    this.floorShadowRow.style.display = isScene ? 'none' : 'flex';
    this.floorShadowOpacityWrap.style.display = !isScene && lt.floorShadow ? 'flex' : 'none';
    this.floorShadowSceneNote.style.display = isScene ? 'block' : 'none';

    // 2. Backdrop Tab (Scene banner vs 2D Backdrop controls)
    this.backdropSceneBanner.style.display = isScene ? 'flex' : 'none';
    this.backdropModelWrap.style.display = isScene ? 'none' : 'flex';
    if (isScene) {
      const sw0 = activeScene?.swatch[0] ?? '#2b4c2e';
      const sw1 = activeScene?.swatch[1] ?? '#f59e0b';
      this.backdropSceneSwatch.style.background = `linear-gradient(135deg, ${sw0} 0%, ${sw1} 100%)`;
      this.backdropSceneTitle.textContent = activeScene?.name ?? sceneEnv.sceneId;
      this.backdropSceneDesc.textContent =
        activeScene?.description ?? '3D voxel Minecraft scenario active.';
      for (const [mood, btn] of this.backdropQuickSkyBtns.entries()) {
        btn.classList.toggle('active', sceneEnv.skyMood === mood);
      }
      this.syncSlider(this.backdropQuickFogSlider, sceneEnv.fogDensity);
    }

    for (const preset of BACKGROUND_PRESETS) {
      const btn = this.bgPresetBtns.get(preset.id);
      if (!btn) continue;
      const pc = preset.config;
      const match =
        bg.type === pc.type &&
        bg.color1.toLowerCase() === pc.color1.toLowerCase() &&
        (bg.type === 'transparent' ||
          bg.type === 'solid' ||
          bg.color2.toLowerCase() === pc.color2.toLowerCase()) &&
        (bg.type !== 'pattern' || bg.pattern === pc.pattern);
      btn.classList.toggle('active', match);
    }

    for (const [t, btn] of this.bgTypeBtns.entries()) {
      btn.classList.toggle('active', bg.type === t);
    }
    for (const [p, btn] of this.bgPatternBtns.entries()) {
      btn.classList.toggle('active', bg.pattern === p);
    }

    const showColor1 = bg.type !== 'transparent' && bg.type !== 'image';
    const showColor2 =
      bg.type === 'diagonal' ||
      bg.type === 'linear' ||
      bg.type === 'radial' ||
      bg.type === 'pattern';
    this.bgColor1Row.style.display = showColor1 ? 'flex' : 'none';
    this.bgColor2Row.style.display = showColor2 ? 'flex' : 'none';
    this.bgAngleWrap.style.display =
      bg.type === 'diagonal' || bg.type === 'linear' ? 'flex' : 'none';
    this.bgSplitWrap.style.display = bg.type === 'diagonal' ? 'flex' : 'none';
    this.bgPatternGroup.style.display = bg.type === 'pattern' ? 'flex' : 'none';
    this.bgImageGroup.style.display = bg.type === 'image' ? 'flex' : 'none';

    this.syncColor(this.bgColor1, bg.color1);
    this.syncColor(this.bgColor2, bg.color2);
    this.syncSlider(this.bgAngleSlider, bg.angle);
    this.syncSlider(this.bgSplitSlider, bg.splitPosition);
    this.syncSlider(this.bgPatternScale, bg.patternScale);
    this.syncSlider(this.bgPatternOpacity, bg.patternOpacity);
    this.syncSlider(this.bgImageBlur, bg.imageBlur);
    this.syncSlider(this.bgImageDim, bg.imageDim);
    this.syncSlider(this.bgImageScale, bg.imageScale);

    // 3. Style & FX
    this.styleSceneCallout.style.display = isScene ? 'flex' : 'none';

    this.strokeToggle.classList.toggle('on', fx.strokeEnabled);
    this.strokeControlsWrap.style.display = fx.strokeEnabled ? 'flex' : 'none';
    this.syncSlider(this.strokeWidth, fx.strokeWidth);
    this.syncSlider(this.strokeOpacity, fx.strokeOpacity);
    this.syncColor(this.strokeColor, fx.strokeColor);

    this.shadowToggle.classList.toggle('on', fx.dropShadowEnabled);
    this.shadowControlsWrap.style.display = fx.dropShadowEnabled ? 'flex' : 'none';
    this.syncSlider(this.shadowX, fx.dropShadowX);
    this.syncSlider(this.shadowY, fx.dropShadowY);
    this.syncSlider(this.shadowBlur, fx.dropShadowBlur);
    this.syncSlider(this.shadowOpacity, fx.dropShadowOpacity);
    this.syncColor(this.shadowColor, fx.dropShadowColor);

    this.glowToggle.classList.toggle('on', fx.glowEnabled);
    this.glowControlsWrap.style.display = fx.glowEnabled ? 'flex' : 'none';
    this.syncSlider(this.glowRadius, fx.glowRadius);
    this.syncSlider(this.glowOpacity, fx.glowOpacity);
    this.syncColor(this.glowColor, fx.glowColor);

    // 4. Filters & Frame
    for (const [id, btn] of this.filterPresetBtns.entries()) {
      btn.classList.toggle('active', fl.presetId === id);
    }
    for (const [key, ctrl] of this.filterSliders.entries()) {
      const val = fl[key];
      if (typeof val === 'number') this.syncSlider(ctrl, val);
    }

    for (const [ar, btn] of this.frameAspectBtns.entries()) {
      btn.classList.toggle('active', fr.aspectRatio === ar);
    }
    this.guidesToggle.classList.toggle('on', Boolean(fr.showThumbnailGuides));
    this.syncSlider(this.borderWidth, fr.borderWidth);
    this.syncSlider(this.borderRadius, fr.borderRadius);
    this.syncColor(this.borderColor, fr.borderColor);

    this.textToggle.classList.toggle('on', fr.textEnabled);
    this.textControlsWrap.style.display = fr.textEnabled ? 'flex' : 'none';
    if (document.activeElement !== this.textContentInput) {
      this.textContentInput.value = fr.textContent;
    }
    this.syncSlider(this.textSize, fr.textSize);
    this.syncSlider(this.textY, fr.textY);
    this.syncSlider(this.textWeight, fr.textWeight);
    this.syncColor(this.textColor, fr.textColor);
    this.syncColor(this.textStrokeColor, fr.textStrokeColor);
  }
}
