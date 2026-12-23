import './styles/studio.css';

import {
  createDefaultStudioState,
  type AspectRatioPreset,
  type BackgroundConfig,
  type CameraPreset,
  type CameraState,
  type CapturedShot,
  type CompanionConfig,
  type ExportOptions,
  type FilterConfig,
  type FrameOverlayConfig,
  type HeldItemConfig,
  type LightingConfig,
  type PoseJoints,
  type RenderMode,
  type SceneEnvironmentConfig,
  type StrokeShadowConfig,
  type StudioMode,
  type StudioState,
} from './types/studio';

import {
  DEFAULT_JOINTS,
  POSE_CATEGORIES,
  POSES,
  getPoseById,
} from './data/poses';
import {
  CAMERA_PRESETS,
  DEFAULT_CAMERA_PRESET_ID,
  getCameraPresetById,
} from './data/cameraPresets';
import {
  SCENE_CATEGORIES,
  SCENE_PRESETS,
  getScenePresetById,
} from './data/scenePresets';
import { NEUTRAL_FILTERS } from './data/studioPresets';
import {
  SKIN_PRESETS,
  fetchMinecraftUsernameSkin,
  getPresetSkinCanvas,
  getPresetSkinThumbnail,
  normalizeSkinImage,
} from './engine/skinTextures';
import {
  ITEM_CATEGORIES,
  MINECRAFT_ITEMS,
  getItemThumbnail,
} from './engine/minecraftItems';
import {
  COMPANION_CATALOG,
  COMPANION_PLACEMENTS,
  getCompanionThumbnail,
} from './engine/companionMobs';
import { SceneRenderer } from './engine/sceneRenderer';
import {
  StudioCompositor,
  compositeSnapshotPreview,
  computeAspectFrameRect,
} from './engine/compositor';
import {
  RESOLUTION_PRESETS,
  downloadBlob,
  exportCompositeImage,
} from './engine/exporter';

import { LeftPanel, type ActiveHand } from './ui/leftPanel';
import { RightPanel, type RightInspectorState } from './ui/rightPanel';
import { PhotoEditorView } from './ui/photoEditor';
import { ExportModal } from './ui/exportModal';

const MAX_HISTORY = 30;

function cloneState(s: StudioState): StudioState {
  return JSON.parse(JSON.stringify(s)) as StudioState;
}

function cloneJoints(j: PoseJoints): PoseJoints {
  return {
    rootPos: { ...j.rootPos },
    rootRot: { ...j.rootRot },
    head: { ...j.head },
    torso: { ...j.torso },
    leftArmUpper: { ...j.leftArmUpper },
    leftArmLower: { ...j.leftArmLower },
    rightArmUpper: { ...j.rightArmUpper },
    rightArmLower: { ...j.rightArmLower },
    leftLegUpper: { ...j.leftLegUpper },
    leftLegLower: { ...j.leftLegLower },
    rightLegUpper: { ...j.rightLegUpper },
    rightLegLower: { ...j.rightLegLower },
  };
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode skin image.'));
    img.src = url;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Error reading file.'));
    reader.readAsDataURL(file);
  });
}

const QUICK_ANGLES: { label: string; presetId: string }[] = [
  { label: 'Front', presetId: 'front-full' },
  { label: '3/4', presetId: 'hero-34-left' },
  { label: 'Left 1/3', presetId: 'thumb-left-third' },
  { label: 'Back', presetId: 'back-full' },
  { label: 'Portrait', presetId: 'ref-portrait' },
];

class SkinForgeApp {
  private appRoot: HTMLElement;
  private state: StudioState;
  private undoStack: StudioState[] = [];
  private redoStack: StudioState[] = [];

  private shots: CapturedShot[] = [];
  private activeShotId: string | null = null;
  private shotCounter = 0;
  private autoSwitchedAspectTo169 = false;

  private sceneRenderer: SceneRenderer;
  private compositor: StudioCompositor;

  private leftPanel!: LeftPanel;
  private rightPanel!: RightPanel;
  private photoEditor!: PhotoEditorView;
  private exportModal!: ExportModal;

  // DOM elements
  private leftDockEl!: HTMLElement;
  private rightInspectorEl!: HTMLElement;
  private viewportContainerEl!: HTMLElement;
  private viewportCanvas!: HTMLCanvasElement;
  private photoEditorEl!: HTMLElement;
  private renderModelBtn!: HTMLButtonElement;
  private renderSceneBtn!: HTMLButtonElement;
  private mode3dBtn!: HTMLButtonElement;
  private modePhotoBtn!: HTMLButtonElement;
  private shotCountBadge!: HTMLElement;
  private undoBtn!: HTMLButtonElement;
  private redoBtn!: HTMLButtonElement;
  private floatTurntableBtn!: HTMLButtonElement;
  private hudPoseEl!: HTMLElement;
  private hudAngleEl!: HTMLElement;
  private toastContainerEl!: HTMLElement;
  private quickAngleButtons = new Map<string, HTMLButtonElement>();

  private compositeDirty = true;
  private isApplyingHistory = false;
  private pendingHistorySnapshot: StudioState | null = null;
  private lastFrameTime = performance.now();
  private rafId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private cachedCustomSkinCanvas: HTMLCanvasElement | null = null;

  constructor(root: HTMLElement) {
    this.appRoot = root;
    this.state = createDefaultStudioState();

    // Ensure initial joints & camera match default presets cleanly
    const defaultPose = getPoseById(this.state.poseId);
    this.state.customJoints = cloneJoints(defaultPose.joints);
    const defaultCam = getCameraPresetById(DEFAULT_CAMERA_PRESET_ID);
    this.state.camera = { ...defaultCam.camera };

    this.compositor = new StudioCompositor({
      onAssetLoaded: () => {
        this.compositeDirty = true;
        if (this.state.mode === 'photo') {
          void this.photoEditor.renderActiveShot();
        }
      },
    });

    this.sceneRenderer = new SceneRenderer({
      onCameraChange: (cam) => {
        this.state.camera = { ...cam };
        this.leftPanel.sync(this.state);
        this.updateHud();
        this.compositeDirty = true;
      },
    });

    this.buildShell();
    this.initComponents();
    this.applyFullStateToEngine(false);
    this.syncAllUI();
    this.bindGlobalShortcuts();
    this.startLoop();
  }

  // =========================================================================
  // Build Studio Shell DOM
  // =========================================================================

  private buildShell(): void {
    this.appRoot.innerHTML = '';

    // 1. Top Studio Bar (48px)
    const topbar = document.createElement('header');
    topbar.className = 'studio-topbar';

    // Left: Mobile left dock toggle + Brand Lockup + Render Mode Switcher
    const topLeft = document.createElement('div');
    topLeft.className = 'topbar-left';

    const toggleLeftBtn = document.createElement('button');
    toggleLeftBtn.type = 'button';
    toggleLeftBtn.id = 'toggle-left-sidebar-btn';
    toggleLeftBtn.className = 'icon-btn sidebar-toggle-btn';
    toggleLeftBtn.title = 'Toggle Studio Panel';
    toggleLeftBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>
      </svg>
    `;
    toggleLeftBtn.addEventListener('click', () => {
      this.leftDockEl.classList.toggle('mobile-open');
      this.rightInspectorEl.classList.remove('mobile-open');
    });

    const brand = document.createElement('div');
    brand.className = 'brand-lockup';
    brand.innerHTML = `
      <div class="brand-mark" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>
        </svg>
      </div>
      <h1 class="brand-title">SkinForge 3D</h1>
      <span class="brand-badge">4K</span>
    `;

    // Prominent Render Mode Switcher: Model Only | 3D Scene
    const renderModeSwitcher = document.createElement('div');
    renderModeSwitcher.className = 'render-mode-switcher';

    this.renderModelBtn = document.createElement('button');
    this.renderModelBtn.type = 'button';
    this.renderModelBtn.id = 'mode-render-model';
    this.renderModelBtn.className = 'render-mode-btn active';
    this.renderModelBtn.title = 'Character Cutout with 2D Backdrop, Outline & Drop Shadow';
    this.renderModelBtn.textContent = 'Model Only';
    this.renderModelBtn.addEventListener('click', () => this.setRenderMode('model'));

    this.renderSceneBtn = document.createElement('button');
    this.renderSceneBtn.type = 'button';
    this.renderSceneBtn.id = 'mode-render-scene';
    this.renderSceneBtn.className = 'render-mode-btn';
    this.renderSceneBtn.title = 'Full 16:9 3D Voxel Minecraft World (54+ Scenarios)';
    this.renderSceneBtn.textContent = '3D Scene';
    this.renderSceneBtn.addEventListener('click', () => this.setRenderMode('scene'));

    renderModeSwitcher.append(this.renderModelBtn, this.renderSceneBtn);
    topLeft.append(toggleLeftBtn, brand, renderModeSwitcher);

    // Center: 3D Studio | Photo Editor + Quick Camera Angles
    const topCenter = document.createElement('div');
    topCenter.className = 'topbar-center';

    const modeSwitcher = document.createElement('div');
    modeSwitcher.className = 'mode-switcher';

    this.mode3dBtn = document.createElement('button');
    this.mode3dBtn.type = 'button';
    this.mode3dBtn.id = 'mode-3d-btn';
    this.mode3dBtn.className = 'mode-btn active';
    this.mode3dBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
      </svg>
      <span>3D Studio</span>
    `;
    this.mode3dBtn.addEventListener('click', () => this.setMode('3d'));

    this.modePhotoBtn = document.createElement('button');
    this.modePhotoBtn.type = 'button';
    this.modePhotoBtn.id = 'mode-photo-btn';
    this.modePhotoBtn.className = 'mode-btn';
    this.modePhotoBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
      </svg>
      <span>Photo Editor</span>
    `;
    this.shotCountBadge = document.createElement('span');
    this.shotCountBadge.id = 'shot-count-badge';
    this.shotCountBadge.className = 'shot-count-badge';
    this.shotCountBadge.textContent = '0';
    this.modePhotoBtn.appendChild(this.shotCountBadge);
    this.modePhotoBtn.addEventListener('click', () => this.setMode('photo'));

    modeSwitcher.append(this.mode3dBtn, this.modePhotoBtn);

    const quickAngles = document.createElement('div');
    quickAngles.className = 'quick-angles-strip';
    for (const qa of QUICK_ANGLES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `quick-angle-${qa.presetId}`;
      btn.className = 'quick-angle-btn';
      btn.textContent = qa.label;
      btn.addEventListener('click', () => {
        const preset = getCameraPresetById(qa.presetId);
        this.applyCameraPreset(preset);
      });
      this.quickAngleButtons.set(qa.presetId, btn);
      quickAngles.appendChild(btn);
    }

    topCenter.append(modeSwitcher, quickAngles);

    // Right: Undo, Redo, Capture Photo, Export 4K, Mobile Right Toggle
    const topRight = document.createElement('div');
    topRight.className = 'topbar-right';

    this.undoBtn = document.createElement('button');
    this.undoBtn.type = 'button';
    this.undoBtn.id = 'undo-btn';
    this.undoBtn.className = 'icon-btn';
    this.undoBtn.title = 'Undo (Ctrl+Z)';
    this.undoBtn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>
      </svg>
    `;
    this.undoBtn.addEventListener('click', () => this.undo());

    this.redoBtn = document.createElement('button');
    this.redoBtn.type = 'button';
    this.redoBtn.id = 'redo-btn';
    this.redoBtn.className = 'icon-btn';
    this.redoBtn.title = 'Redo (Ctrl+Shift+Z)';
    this.redoBtn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>
      </svg>
    `;
    this.redoBtn.addEventListener('click', () => this.redo());

    const divider = document.createElement('div');
    divider.className = 'topbar-divider';

    const captureBtn = document.createElement('button');
    captureBtn.type = 'button';
    captureBtn.id = 'capture-photo-btn';
    captureBtn.className = 'btn btn-shutter';
    captureBtn.title = 'Capture high-res snapshot (C)';
    captureBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
      </svg>
      <span>Capture Photo</span>
    `;
    captureBtn.addEventListener('click', () => this.capturePhoto(false));

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.id = 'open-export-btn';
    exportBtn.className = 'btn btn-primary';
    exportBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      <span>Export 4K</span>
    `;
    exportBtn.addEventListener('click', () => this.openExportModal());

    const toggleRightBtn = document.createElement('button');
    toggleRightBtn.type = 'button';
    toggleRightBtn.id = 'toggle-right-sidebar-btn';
    toggleRightBtn.className = 'icon-btn sidebar-toggle-btn';
    toggleRightBtn.title = 'Toggle Inspector Panel';
    toggleRightBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/>
      </svg>
    `;
    toggleRightBtn.addEventListener('click', () => {
      this.rightInspectorEl.classList.toggle('mobile-open');
      this.leftDockEl.classList.remove('mobile-open');
    });

    topRight.append(
      this.undoBtn,
      this.redoBtn,
      divider,
      captureBtn,
      exportBtn,
      toggleRightBtn
    );

    topbar.append(topLeft, topCenter, topRight);

    // 2. Main 3-Column Studio Workspace
    const workspace = document.createElement('div');
    workspace.className = 'studio-workspace';

    this.leftDockEl = document.createElement('aside');
    this.leftDockEl.className = 'studio-sidebar studio-left-dock';
    this.leftDockEl.id = 'studio-left-dock';

    const stage = document.createElement('main');
    stage.className = 'studio-stage';

    // 3D Viewport Container
    this.viewportContainerEl = document.createElement('div');
    this.viewportContainerEl.className = 'viewport-container';
    this.viewportContainerEl.id = 'viewport-container';

    this.viewportCanvas = document.createElement('canvas');
    this.viewportCanvas.id = 'studio-viewport';
    this.viewportContainerEl.appendChild(this.viewportCanvas);

    // Subtle top-left HUD
    const hudTL = document.createElement('div');
    hudTL.className = 'viewport-hud-tl';

    const posePill = document.createElement('div');
    posePill.className = 'hud-pill';
    posePill.innerHTML = `<span class="hud-dot"></span>`;
    this.hudPoseEl = document.createElement('strong');
    posePill.appendChild(this.hudPoseEl);

    const anglePill = document.createElement('div');
    anglePill.className = 'hud-pill';
    this.hudAngleEl = document.createElement('span');
    this.hudAngleEl.className = 'hud-mono';
    anglePill.appendChild(this.hudAngleEl);

    hudTL.append(posePill, anglePill);
    this.viewportContainerEl.appendChild(hudTL);

    // Floating Bottom Studio Toolbar
    const bottomBar = document.createElement('div');
    bottomBar.className = 'viewport-bottom-bar';

    this.floatTurntableBtn = document.createElement('button');
    this.floatTurntableBtn.type = 'button';
    this.floatTurntableBtn.id = 'float-turntable-btn';
    this.floatTurntableBtn.className = 'float-tool-btn';
    this.floatTurntableBtn.title = 'Toggle 360° Turntable (Space)';
    this.floatTurntableBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>
      </svg>
      <span>Turntable</span>
    `;
    this.floatTurntableBtn.addEventListener('click', () => {
      this.pushHistory();
      this.state.turntable = !this.state.turntable;
      this.sceneRenderer.setTurntable(this.state.turntable, this.state.turntableSpeed);
      this.syncAllUI();
    });

    const resetViewBtn = document.createElement('button');
    resetViewBtn.type = 'button';
    resetViewBtn.id = 'float-reset-view-btn';
    resetViewBtn.className = 'float-tool-btn';
    resetViewBtn.title = 'Reset Camera View (R)';
    resetViewBtn.textContent = 'Reset View';
    resetViewBtn.addEventListener('click', () => {
      if (this.state.renderMode === 'scene') {
        this.resetSceneFraming();
      } else {
        this.applyCameraPreset(getCameraPresetById(DEFAULT_CAMERA_PRESET_ID));
      }
    });

    const nextPoseBtn = document.createElement('button');
    nextPoseBtn.type = 'button';
    nextPoseBtn.id = 'float-next-pose-btn';
    nextPoseBtn.className = 'float-tool-btn';
    nextPoseBtn.title = 'Cycle Next Pose';
    nextPoseBtn.textContent = 'Next Pose';
    nextPoseBtn.addEventListener('click', () => this.cycleNextPose());

    const floatShutterBtn = document.createElement('button');
    floatShutterBtn.type = 'button';
    floatShutterBtn.id = 'float-capture-btn';
    floatShutterBtn.className = 'float-tool-btn shutter';
    floatShutterBtn.title = 'Capture Photo (C)';
    floatShutterBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="4"/><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
      </svg>
      <span>Take Photo</span>
    `;
    floatShutterBtn.addEventListener('click', () => this.capturePhoto(false));

    const div1 = document.createElement('div');
    div1.className = 'float-divider';

    const resBadge = document.createElement('span');
    resBadge.className = 'float-res-badge';
    resBadge.textContent = '4K Ready';

    const hintSpan = document.createElement('span');
    hintSpan.className = 'float-hint';
    hintSpan.textContent = 'Drag: Orbit · Scroll: Zoom · Space: Spin';

    bottomBar.append(
      this.floatTurntableBtn,
      resetViewBtn,
      nextPoseBtn,
      floatShutterBtn,
      div1,
      resBadge,
      hintSpan
    );
    this.viewportContainerEl.appendChild(bottomBar);

    // Photo Editor Shell
    this.photoEditorEl = document.createElement('div');
    this.photoEditorEl.className = 'photo-editor-shell';
    this.photoEditorEl.id = 'photo-editor-shell';

    stage.append(this.viewportContainerEl, this.photoEditorEl);

    this.rightInspectorEl = document.createElement('aside');
    this.rightInspectorEl.className = 'studio-sidebar studio-right-inspector';
    this.rightInspectorEl.id = 'studio-right-inspector';

    workspace.append(this.leftDockEl, stage, this.rightInspectorEl);

    // Toast container (bottom-center above floating bar)
    this.toastContainerEl = document.createElement('div');
    this.toastContainerEl.className = 'toast-container';

    this.appRoot.append(topbar, workspace, this.toastContainerEl);

    // Attach OrbitControls directly to visible #studio-viewport
    this.sceneRenderer.attachControlsElement(this.viewportCanvas);
    this.setupViewportResize();
  }

  private setupViewportResize(): void {
    const syncCanvasSize = () => {
      const rect = this.viewportContainerEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(rect.width * dpr));
      const h = Math.max(320, Math.round(rect.height * dpr));
      if (this.viewportCanvas.width !== w || this.viewportCanvas.height !== h) {
        this.viewportCanvas.width = w;
        this.viewportCanvas.height = h;
        this.compositeDirty = true;
      }
    };

    syncCanvasSize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => syncCanvasSize());
      this.resizeObserver.observe(this.viewportContainerEl);
    } else {
      window.addEventListener('resize', syncCanvasSize);
    }
  }

  // =========================================================================
  // Initialize UI Panels & Modals
  // =========================================================================

  private initComponents(): void {
    // 1. Left Dock Panel (5 Tabs: Skin, Items, Poses, Scenes, Angles)
    this.leftPanel = new LeftPanel(
      this.leftDockEl,
      {
        skinPresets: SKIN_PRESETS,
        getSkinThumbnail: getPresetSkinThumbnail,
        items: MINECRAFT_ITEMS,
        itemCategories: ITEM_CATEGORIES,
        getItemThumbnail,
        companions: COMPANION_CATALOG,
        companionPlacements: COMPANION_PLACEMENTS,
        getCompanionThumbnail,
        poses: POSES,
        poseCategories: POSE_CATEGORIES,
        scenes: SCENE_PRESETS,
        sceneCategories: SCENE_CATEGORIES,
        cameraPresets: CAMERA_PRESETS,
      },
      {
        onSelectSkinPreset: (skinId) => {
          this.ensure3dMode();
          this.pushHistory();
          const meta = SKIN_PRESETS.find((s) => s.id === skinId);
          this.state.skinId = skinId;
          this.state.customSkinDataUrl = null;
          this.cachedCustomSkinCanvas = null;
          if (meta) {
            this.state.skinModel = meta.model;
          }
          const canvas = getPresetSkinCanvas(skinId);
          this.sceneRenderer.setSkin(canvas, this.state.skinModel);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onUploadSkinFile: async (file) => {
          const dataUrl = await readFileAsDataUrl(file);
          const img = await loadImageFromUrl(dataUrl);
          const { canvas, detectedModel } = normalizeSkinImage(img);
          this.ensure3dMode();
          this.pushHistory();
          this.state.customSkinDataUrl = canvas.toDataURL('image/png');
          this.state.skinModel = detectedModel;
          this.cachedCustomSkinCanvas = canvas;
          this.sceneRenderer.setSkin(canvas, detectedModel);
          this.compositeDirty = true;
          this.syncAllUI();
          this.showToast(
            `Custom skin applied (${detectedModel === 'slim' ? 'Slim 3px' : 'Classic 4px'})`
          );
        },
        onFetchUsernameSkin: async (username) => {
          const { dataUrl, detectedModel } = await fetchMinecraftUsernameSkin(username);
          const img = await loadImageFromUrl(dataUrl);
          const { canvas } = normalizeSkinImage(img);
          this.ensure3dMode();
          this.pushHistory();
          this.state.customSkinDataUrl = dataUrl;
          this.state.skinModel = detectedModel;
          this.cachedCustomSkinCanvas = canvas;
          this.sceneRenderer.setSkin(canvas, detectedModel);
          this.compositeDirty = true;
          this.syncAllUI();
          this.showToast(`Loaded skin for ${username}`);
        },
        onChangeSkinModel: (model) => {
          this.ensure3dMode();
          this.pushHistory();
          this.state.skinModel = model;
          this.applyCurrentSkinToRenderer();
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onChangeOuterLayer: (mode) => {
          this.ensure3dMode();
          this.pushHistory();
          this.state.outerLayerMode = mode;
          this.sceneRenderer.setOuterLayerMode(mode);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onChangeLimbStyle: (style) => {
          this.ensure3dMode();
          this.pushHistory();
          this.state.limbBendStyle = style;
          this.sceneRenderer.setLimbBendStyle(style);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onChangeCape: (enabled, color) => {
          this.ensure3dMode();
          this.pushHistory();
          this.state.capeEnabled = enabled;
          this.state.capeColor = color;
          this.sceneRenderer.setCape(enabled, color);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onChangeHandItem: (hand: ActiveHand, patch: Partial<HeldItemConfig>, commitHistory) => {
          this.ensure3dMode();
          this.recordContinuousHistory(commitHistory);
          if (hand === 'right') {
            this.state.rightHand = { ...this.state.rightHand, ...patch };
            this.sceneRenderer.setRightHandItem(this.state.rightHand);
          } else {
            this.state.leftHand = { ...this.state.leftHand, ...patch };
            this.sceneRenderer.setLeftHandItem(this.state.leftHand);
          }
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onSwapHands: () => {
          this.ensure3dMode();
          this.pushHistory();
          const prevRight = { ...this.state.rightHand };
          this.state.rightHand = { ...this.state.leftHand };
          this.state.leftHand = prevRight;
          this.sceneRenderer.setRightHandItem(this.state.rightHand);
          this.sceneRenderer.setLeftHandItem(this.state.leftHand);
          this.compositeDirty = true;
          this.syncAllUI();
          this.showToast('Swapped Right & Left Hand items');
        },
        onClearBothHands: () => {
          this.ensure3dMode();
          this.pushHistory();
          this.state.rightHand = { ...this.state.rightHand, itemId: 'none', enchanted: false };
          this.state.leftHand = { ...this.state.leftHand, itemId: 'none', enchanted: false };
          this.sceneRenderer.setRightHandItem(this.state.rightHand);
          this.sceneRenderer.setLeftHandItem(this.state.leftHand);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onChangeCompanion: (patch: Partial<CompanionConfig>, commitHistory) => {
          this.ensure3dMode();
          this.recordContinuousHistory(commitHistory);
          this.state.companion = { ...this.state.companion, ...patch };
          this.sceneRenderer.setCompanion(this.state.companion);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onSelectPose: (poseId) => {
          this.applyPoseById(poseId, true);
        },
        onToggleAutoEquipPoseExtras: (enabled) => {
          this.state.autoEquipPoseExtras = enabled;
          this.syncAllUI();
        },
        onChangeJoint: (joint, axis, value, commitHistory) => {
          this.ensure3dMode();
          this.recordContinuousHistory(commitHistory);
          this.state.poseId = 'custom';
          this.state.customJoints[joint][axis] = value;
          this.sceneRenderer.setPose(this.state.customJoints, false);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onResetPose: () => {
          this.ensure3dMode();
          this.pushHistory();
          this.state.poseId = 'neutral';
          this.state.customJoints = cloneJoints(DEFAULT_JOINTS);
          this.sceneRenderer.setPose(this.state.customJoints, true);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onRandomizePose: () => {
          this.ensure3dMode();
          const otherPoses = POSES.filter((p) => p.id !== this.state.poseId);
          const pick = otherPoses[Math.floor(Math.random() * otherPoses.length)] ?? POSES[0];
          this.applyPoseById(pick.id, true);
          this.showToast(`Pose: ${pick.name}`);
        },
        onChangeRenderMode: (mode) => {
          this.setRenderMode(mode);
        },
        onSelectScene: (sceneId) => {
          this.selectScene(sceneId);
        },
        onChangeSceneEnv: (patch: Partial<SceneEnvironmentConfig>, commitHistory) => {
          this.ensure3dMode();
          this.recordContinuousHistory(commitHistory);
          this.state.sceneEnv = { ...this.state.sceneEnv, ...patch };
          if (this.state.renderMode === 'scene') {
            this.sceneRenderer.setSceneEnvironment(this.state.sceneEnv);
          }
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onResetSceneFraming: () => {
          this.resetSceneFraming();
        },
        onSelectCameraPreset: (preset) => {
          this.ensure3dMode();
          this.applyCameraPreset(preset);
        },
        onChangeCamera: (patch, commitHistory) => {
          this.ensure3dMode();
          this.recordContinuousHistory(commitHistory);
          this.state.camera = { ...this.state.camera, ...patch };
          this.sceneRenderer.setCamera(this.state.camera, false);
          this.compositeDirty = true;
          this.syncAllUI();
        },
        onChangeTurntable: (enabled, speed) => {
          this.ensure3dMode();
          this.state.turntable = enabled;
          this.state.turntableSpeed = speed;
          this.sceneRenderer.setTurntable(enabled, speed);
          this.compositeDirty = true;
          this.syncAllUI();
        },
      }
    );

    // 2. Right Inspector Panel (4 Tabs: Lighting, Backdrop, Style & FX, Filters)
    this.rightPanel = new RightPanel(this.rightInspectorEl, {
      onChangeRenderMode: (mode) => {
        this.setRenderMode(mode);
      },
      onChangeSceneEnv: (patch, commit) => {
        this.ensure3dMode();
        this.recordContinuousHistory(commit);
        this.state.sceneEnv = { ...this.state.sceneEnv, ...patch };
        if (this.state.renderMode === 'scene') {
          this.sceneRenderer.setSceneEnvironment(this.state.sceneEnv);
        }
        this.compositeDirty = true;
        this.syncAllUI();
      },
      onChangeBackground: (patch, commit) => {
        if (this.state.mode === 'photo') {
          const shot = this.getActiveShot();
          if (shot) {
            shot.background = { ...shot.background, ...patch };
            this.syncRightPanel();
            void this.photoEditor.renderActiveShot();
            return;
          }
        }
        this.recordContinuousHistory(commit);
        this.state.background = { ...this.state.background, ...patch };
        this.syncViewportBackdropClass();
        this.compositeDirty = true;
        this.syncRightPanel();
      },
      onApplyBackgroundPreset: (config) => {
        if (this.state.mode === 'photo') {
          const shot = this.getActiveShot();
          if (shot) {
            shot.background = { ...config };
            this.syncRightPanel();
            void this.photoEditor.renderActiveShot();
            return;
          }
        }
        this.pushHistory();
        this.state.background = { ...config };
        this.syncViewportBackdropClass();
        this.compositeDirty = true;
        this.syncRightPanel();
      },
      onUploadBackgroundImage: (file) => {
        void readFileAsDataUrl(file).then(async (url) => {
          await this.compositor.preloadImage(url);
          if (this.state.mode === 'photo') {
            const shot = this.getActiveShot();
            if (shot) {
              shot.background = { ...shot.background, type: 'image', imageUrl: url };
              this.syncRightPanel();
              void this.photoEditor.renderActiveShot();
              this.showToast('Background image updated on shot');
              return;
            }
          }
          this.pushHistory();
          this.state.background = { ...this.state.background, type: 'image', imageUrl: url };
          this.syncViewportBackdropClass();
          this.compositeDirty = true;
          this.syncRightPanel();
          this.showToast('Custom backdrop image applied');
        });
      },
      onChangeStrokeShadow: (patch, commit) => {
        if (this.state.mode === 'photo') {
          const shot = this.getActiveShot();
          if (shot) {
            shot.strokeShadow = { ...shot.strokeShadow, ...patch };
            this.syncRightPanel();
            void this.photoEditor.renderActiveShot();
            return;
          }
        }
        this.recordContinuousHistory(commit);
        this.state.strokeShadow = { ...this.state.strokeShadow, ...patch };
        this.compositeDirty = true;
        this.syncRightPanel();
      },
      onChangeLighting: (patch, commit) => {
        this.recordContinuousHistory(commit);
        this.state.lighting = { ...this.state.lighting, ...patch };
        this.sceneRenderer.setLighting(this.state.lighting);
        this.compositeDirty = true;
        this.syncRightPanel();
      },
      onApplyLightingPreset: (config: LightingConfig) => {
        this.pushHistory();
        this.state.lighting = { ...config };
        this.sceneRenderer.setLighting(this.state.lighting);
        this.compositeDirty = true;
        this.syncRightPanel();
      },
      onChangeFilters: (patch, commit) => {
        if (this.state.mode === 'photo') {
          const shot = this.getActiveShot();
          if (shot) {
            shot.filters = { ...shot.filters, ...patch };
            this.syncRightPanel();
            void this.photoEditor.renderActiveShot();
            return;
          }
        }
        this.recordContinuousHistory(commit);
        this.state.filters = { ...this.state.filters, ...patch };
        this.compositeDirty = true;
        this.syncRightPanel();
      },
      onApplyFilterPreset: (config: FilterConfig) => {
        if (this.state.mode === 'photo') {
          const shot = this.getActiveShot();
          if (shot) {
            shot.filters = { ...config };
            this.syncRightPanel();
            void this.photoEditor.renderActiveShot();
            return;
          }
        }
        this.pushHistory();
        this.state.filters = { ...config };
        this.compositeDirty = true;
        this.syncRightPanel();
      },
      onResetFilters: () => {
        if (this.state.mode === 'photo') {
          const shot = this.getActiveShot();
          if (shot) {
            shot.filters = { ...NEUTRAL_FILTERS };
            this.syncRightPanel();
            void this.photoEditor.renderActiveShot();
            this.showToast('Filters reset');
            return;
          }
        }
        this.pushHistory();
        this.state.filters = { ...NEUTRAL_FILTERS };
        this.compositeDirty = true;
        this.syncRightPanel();
        this.showToast('Filters reset');
      },
      onChangeFrame: (patch, commit) => {
        if (this.state.mode === 'photo') {
          const shot = this.getActiveShot();
          if (shot) {
            shot.frame = { ...shot.frame, ...patch };
            this.syncRightPanel();
            this.photoEditor.update(this.shots, this.activeShotId);
            return;
          }
        }
        this.recordContinuousHistory(commit);
        if (patch.aspectRatio !== undefined) {
          this.autoSwitchedAspectTo169 = false;
        }
        this.state.frame = { ...this.state.frame, ...patch };
        this.compositeDirty = true;
        this.syncRightPanel();
      },
    });

    // 3. Live Photo Editor View
    this.photoEditor = new PhotoEditorView(this.photoEditorEl, {
      onSelectShot: (shotId) => {
        this.activeShotId = shotId;
        this.photoEditor.update(this.shots, this.activeShotId);
        this.syncRightPanel();
      },
      onDeleteShot: (shotId) => {
        this.shots = this.shots.filter((s) => s.id !== shotId);
        if (this.activeShotId === shotId) {
          this.activeShotId = this.shots[this.shots.length - 1]?.id ?? null;
        }
        this.updateShotBadge();
        this.photoEditor.update(this.shots, this.activeShotId);
        this.syncRightPanel();
      },
      onCaptureNewShot: () => {
        this.capturePhoto(true);
      },
      onDuplicateShot: (shotId) => {
        const orig = this.shots.find((s) => s.id === shotId);
        if (!orig) return;
        this.shotCounter++;
        const copy: CapturedShot = {
          ...orig,
          id: `shot-${Date.now()}-${this.shotCounter}`,
          name: `${orig.name} Copy`,
          timestamp: Date.now(),
          renderMode: orig.renderMode,
          sceneId: orig.sceneId,
          background: { ...orig.background },
          strokeShadow: { ...orig.strokeShadow },
          filters: { ...orig.filters },
          frame: { ...orig.frame },
        };
        this.shots.push(copy);
        this.activeShotId = copy.id;
        this.updateShotBadge();
        this.photoEditor.update(this.shots, this.activeShotId);
        this.syncRightPanel();
        this.showToast(`Duplicated "${orig.name}"`);
      },
      onAspectRatioChange: (ratio: AspectRatioPreset) => {
        const shot = this.getActiveShot();
        if (!shot) return;
        shot.frame = { ...shot.frame, aspectRatio: ratio };
        this.photoEditor.update(this.shots, this.activeShotId);
        this.syncRightPanel();
      },
      onOpenExport: () => this.openExportModal(),
      onQuickDownload: (shot) => {
        void this.quickDownloadShot(shot);
      },
      renderShotToCanvas: async (shot, targetCanvas, options) => {
        await compositeSnapshotPreview(shot, targetCanvas, {
          skipFilters: options?.skipFilters,
          highQuality: true,
          renderMode: shot.renderMode,
          showGuides: false,
          compositor: this.compositor,
        });
      },
    });

    // 4. Export 4K Modal
    this.exportModal = new ExportModal(
      this.appRoot,
      RESOLUTION_PRESETS.map((p) => ({
        id: p.id,
        label: p.name,
        width: p.width,
        height: p.height,
      })),
      {
        onExport: async (options, onProgress) => this.handleExport(options, onProgress),
      }
    );
  }

  // =========================================================================
  // Render Mode ('model' vs 'scene') & 3D Scenario Switching
  // =========================================================================

  private setRenderMode(mode: RenderMode): void {
    this.ensure3dMode();
    if (this.state.renderMode === mode) return;

    this.pushHistory();
    this.state.renderMode = mode;

    if (mode === 'scene') {
      const preset = getScenePresetById(this.state.sceneEnv.sceneId);
      this.state.sceneEnv = {
        ...this.state.sceneEnv,
        sceneId: preset.id,
        fogColor: preset.fogColor,
        fogDensity: preset.fogDensity,
      };
      if (this.state.frame.aspectRatio === 'free') {
        this.state.frame = { ...this.state.frame, aspectRatio: '16:9' };
        this.autoSwitchedAspectTo169 = true;
      }
      this.sceneRenderer.setRenderMode('scene');
      this.sceneRenderer.setSceneEnvironment(this.state.sceneEnv);

      if (this.state.sceneEnv.applySceneFraming) {
        this.state.camera = { ...preset.defaultCamera };
        this.state.lighting = {
          ...this.state.lighting,
          ...preset.defaultLighting,
          presetId: 'custom',
        };
        this.sceneRenderer.setLighting(this.state.lighting);
        this.sceneRenderer.setCamera(this.state.camera, true);
      }
      this.showToast(`3D Scene: ${preset.name}`);
    } else {
      if (this.autoSwitchedAspectTo169 && this.state.frame.aspectRatio === '16:9') {
        this.state.frame = { ...this.state.frame, aspectRatio: 'free' };
      }
      this.autoSwitchedAspectTo169 = false;
      this.sceneRenderer.setRenderMode('model');
      this.sceneRenderer.setLighting(this.state.lighting);
      this.showToast('Switched to Model Only mode');
    }

    this.syncViewportBackdropClass();
    this.compositeDirty = true;
    this.syncAllUI();
  }

  private selectScene(sceneId: string): void {
    this.ensure3dMode();
    const preset = getScenePresetById(sceneId);
    this.pushHistory();

    const wasModel = this.state.renderMode !== 'scene';
    this.state.renderMode = 'scene';
    this.state.sceneEnv = {
      ...this.state.sceneEnv,
      sceneId: preset.id,
      skyMood: 'auto',
      fogColor: preset.fogColor,
      fogDensity: preset.fogDensity,
      playerOffsetY: 0,
    };

    if (wasModel && this.state.frame.aspectRatio === 'free') {
      this.state.frame = { ...this.state.frame, aspectRatio: '16:9' };
      this.autoSwitchedAspectTo169 = true;
    }

    this.sceneRenderer.setRenderMode('scene');
    this.sceneRenderer.setSceneEnvironment(this.state.sceneEnv);

    if (this.state.sceneEnv.applySceneFraming) {
      this.state.camera = { ...preset.defaultCamera };
      this.state.lighting = {
        ...this.state.lighting,
        ...preset.defaultLighting,
        presetId: 'custom',
      };
      this.sceneRenderer.setLighting(this.state.lighting);
      this.sceneRenderer.setCamera(this.state.camera, true);
    }

    // Apply scene's curated pose, items & companion when autoEquipPoseExtras is ON
    if (this.state.autoEquipPoseExtras) {
      const scenePose = preset.defaultPoseId ? getPoseById(preset.defaultPoseId) : undefined;
      if (scenePose) {
        this.state.poseId = scenePose.id;
        this.state.customJoints = cloneJoints(scenePose.joints);
        this.sceneRenderer.setPose(this.state.customJoints, true);
      }

      const nextRightId = preset.defaultRightItem ?? scenePose?.recommendedRightItem ?? 'none';
      this.state.rightHand = {
        ...this.state.rightHand,
        itemId: nextRightId,
        enchanted: nextRightId === this.state.rightHand.itemId ? this.state.rightHand.enchanted : false,
      };
      this.sceneRenderer.setRightHandItem(this.state.rightHand);

      const nextLeftId = preset.defaultLeftItem ?? scenePose?.recommendedLeftItem ?? 'none';
      this.state.leftHand = {
        ...this.state.leftHand,
        itemId: nextLeftId,
        enchanted: nextLeftId === this.state.leftHand.itemId ? this.state.leftHand.enchanted : false,
      };
      this.sceneRenderer.setLeftHandItem(this.state.leftHand);

      const nextCompanion: CompanionConfig = preset.defaultCompanion
        ? { ...preset.defaultCompanion }
        : scenePose?.recommendedCompanion
        ? { ...scenePose.recommendedCompanion }
        : { type: 'none', variant: 'red', placement: 'left-shoulder', scale: 1 };
      this.state.companion = nextCompanion;
      this.sceneRenderer.setCompanion(this.state.companion);
    }

    this.syncViewportBackdropClass();
    this.compositeDirty = true;
    this.syncAllUI();
    this.showToast(`Scene: ${preset.name}`);
  }

  private resetSceneFraming(): void {
    this.ensure3dMode();
    const preset = getScenePresetById(this.state.sceneEnv.sceneId);
    this.pushHistory();

    this.state.sceneEnv = {
      ...this.state.sceneEnv,
      skyMood: 'auto',
      fogColor: preset.fogColor,
      fogDensity: preset.fogDensity,
      playerOffsetY: 0,
    };
    this.state.camera = { ...preset.defaultCamera };
    this.state.lighting = {
      ...this.state.lighting,
      ...preset.defaultLighting,
      presetId: 'custom',
    };

    if (this.state.renderMode === 'scene') {
      this.sceneRenderer.setSceneEnvironment(this.state.sceneEnv);
    }
    this.sceneRenderer.setLighting(this.state.lighting);
    this.sceneRenderer.setCamera(this.state.camera, true);
    this.compositeDirty = true;
    this.syncAllUI();
    this.showToast(`Reset framing for ${preset.name}`);
  }

  private applyPoseById(poseId: string, animate: boolean): void {
    this.ensure3dMode();
    const pose = getPoseById(poseId);
    this.pushHistory();

    this.state.poseId = pose.id;
    this.state.customJoints = cloneJoints(pose.joints);
    this.sceneRenderer.setPose(this.state.customJoints, animate);

    if (this.state.autoEquipPoseExtras) {
      if (pose.recommendedRightItem !== undefined) {
        this.state.rightHand = {
          ...this.state.rightHand,
          itemId: pose.recommendedRightItem,
        };
        this.sceneRenderer.setRightHandItem(this.state.rightHand);
      }
      if (pose.recommendedLeftItem !== undefined) {
        this.state.leftHand = {
          ...this.state.leftHand,
          itemId: pose.recommendedLeftItem,
        };
        this.sceneRenderer.setLeftHandItem(this.state.leftHand);
      }
      if (pose.recommendedCompanion !== undefined) {
        this.state.companion = { ...pose.recommendedCompanion };
        this.sceneRenderer.setCompanion(this.state.companion);
      }
    }

    this.compositeDirty = true;
    this.syncAllUI();
  }

  // =========================================================================
  // Studio Workspace Mode ('3d' vs 'photo') & Snapshot Capture
  // =========================================================================

  private setMode(mode: StudioMode): void {
    this.state.mode = mode;
    this.mode3dBtn.classList.toggle('active', mode === '3d');
    this.modePhotoBtn.classList.toggle('active', mode === 'photo');

    this.viewportContainerEl.style.display = mode === '3d' ? 'flex' : 'none';
    this.photoEditorEl.classList.toggle('active', mode === 'photo');

    if (mode === 'photo') {
      if (this.shots.length === 0) {
        this.capturePhoto(true);
      } else {
        if (!this.activeShotId) {
          this.activeShotId = this.shots[this.shots.length - 1].id;
        }
        this.photoEditor.update(this.shots, this.activeShotId);
      }
    } else {
      this.compositeDirty = true;
    }

    this.syncRightPanel();
  }

  private capturePhoto(stayInPhotoMode: boolean): void {
    const isScene = this.state.renderMode === 'scene';
    const ar = this.state.frame.aspectRatio;

    let capW: number;
    let capH: number;
    if (isScene || ar === '16:9') {
      capW = 1920;
      capH = 1080;
    } else if (ar === '1:1') {
      capW = 1800;
      capH = 1800;
    } else if (ar === '9:16') {
      capW = 1080;
      capH = 1920;
    } else if (ar === '4:5') {
      capW = 1440;
      capH = 1800;
    } else if (ar === '3:2') {
      capW = 1800;
      capH = 1200;
    } else {
      const vpW = this.viewportCanvas.width || 1200;
      const vpH = this.viewportCanvas.height || 1200;
      const aspect = Math.max(0.5, Math.min(2.0, vpW / Math.max(1, vpH)));
      const maxEdge = 1800;
      capW = aspect >= 1 ? maxEdge : Math.round(maxEdge * aspect);
      capH = aspect >= 1 ? Math.round(maxEdge / aspect) : maxEdge;
    }

    const rawCanvas = this.sceneRenderer.renderHighRes(
      capW,
      capH,
      this.state.lighting.floorShadow
    );
    const rawDataUrl = rawCanvas.toDataURL('image/png');

    // Generate instant composited filmstrip thumbnail
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 240;
    thumbCanvas.height = Math.max(120, Math.round((240 * capH) / Math.max(1, capW)));
    this.compositor.render(
      thumbCanvas,
      rawCanvas,
      this.state.background,
      this.state.strokeShadow,
      this.state.filters,
      this.state.frame,
      {
        highQuality: false,
        renderMode: this.state.renderMode,
        showGuides: false,
      }
    );
    const previewDataUrl = thumbCanvas.toDataURL('image/webp', 0.78);

    this.shotCounter++;
    const poseName =
      this.state.poseId === 'custom'
        ? 'Custom Pose'
        : getPoseById(this.state.poseId).name;
    const sceneName = isScene
      ? getScenePresetById(this.state.sceneEnv.sceneId).name
      : null;

    const shot: CapturedShot = {
      id: `shot-${Date.now()}-${this.shotCounter}`,
      name: sceneName
        ? `Shot ${this.shotCounter} · ${sceneName}`
        : `Shot ${this.shotCounter} · ${poseName}`,
      timestamp: Date.now(),
      width: capW,
      height: capH,
      renderMode: this.state.renderMode,
      sceneId: isScene ? this.state.sceneEnv.sceneId : undefined,
      rawCharacterDataUrl: rawDataUrl,
      background: { ...this.state.background },
      strokeShadow: { ...this.state.strokeShadow },
      filters: { ...this.state.filters },
      frame: { ...this.state.frame },
      previewDataUrl,
    };

    this.shots.push(shot);
    this.activeShotId = shot.id;
    this.updateShotBadge();

    if (stayInPhotoMode || this.state.mode === 'photo') {
      this.photoEditor.update(this.shots, this.activeShotId);
      this.syncRightPanel();
      this.showToast(`Captured ${shot.name}`);
    } else {
      this.showToast(`Captured ${shot.name}`, {
        label: 'Edit Photo',
        onClick: () => this.setMode('photo'),
      });
    }
  }

  private getActiveShot(): CapturedShot | null {
    if (!this.activeShotId) return null;
    return this.shots.find((s) => s.id === this.activeShotId) ?? null;
  }

  private updateShotBadge(): void {
    this.shotCountBadge.textContent = String(this.shots.length);
  }

  // =========================================================================
  // Export 4K Execution
  // =========================================================================

  private openExportModal(): void {
    const activeShot = this.state.mode === 'photo' ? this.getActiveShot() : null;
    const renderMode: RenderMode = activeShot ? activeShot.renderMode : this.state.renderMode;
    const aspectRatio: AspectRatioPreset = activeShot
      ? activeShot.frame.aspectRatio
      : this.state.frame.aspectRatio;

    const skinSlug = this.state.customSkinDataUrl ? 'custom-skin' : this.state.skinId;
    const subjectSlug =
      renderMode === 'scene'
        ? activeShot?.sceneId ?? this.state.sceneEnv.sceneId
        : this.state.poseId || 'pose';

    this.exportModal.open(`skinforge-${skinSlug}-${subjectSlug}`, {
      renderMode,
      aspectRatio,
    });
  }

  private async handleExport(
    options: ExportOptions,
    onProgress: (pct: number, statusText: string) => void
  ): Promise<{ sizeBytes: number }> {
    await new Promise((r) => setTimeout(r, 30));

    let bg: BackgroundConfig;
    let fx: StrokeShadowConfig;
    let fl: FilterConfig;
    let fr: FrameOverlayConfig;
    let renderMode: RenderMode;
    let characterSource: HTMLCanvasElement | HTMLImageElement;

    if (this.state.mode === 'photo') {
      const shot = this.getActiveShot();
      if (!shot) throw new Error('No active snapshot to export.');
      onProgress(35, 'Loading captured high-res studio frame...');
      const img = await this.compositor.preloadImage(shot.rawCharacterDataUrl);
      if (!img) throw new Error('Could not decode captured snapshot.');
      characterSource = img;
      bg = shot.background;
      fx = shot.strokeShadow;
      fl = shot.filters;
      fr = shot.frame;
      renderMode = shot.renderMode;
    } else {
      renderMode = this.state.renderMode;
      onProgress(
        30,
        renderMode === 'scene'
          ? `Rendering native ${options.width}×${options.height} 3D Minecraft world...`
          : `Rendering native ${options.width}×${options.height} 3D character frame...`
      );
      await new Promise((r) => setTimeout(r, 20));
      characterSource = this.sceneRenderer.renderHighRes(
        options.width,
        options.height,
        this.state.lighting.floorShadow
      );
      bg = this.state.background;
      fx = this.state.strokeShadow;
      fl = this.state.filters;
      fr = this.state.frame;
    }

    onProgress(70, 'Compositing color grade, lighting & 4K output...');
    await new Promise((r) => setTimeout(r, 20));

    const result = await exportCompositeImage(
      characterSource,
      bg,
      fx,
      fl,
      fr,
      options,
      this.compositor,
      renderMode
    );

    onProgress(95, 'Preparing file download...');
    downloadBlob(result.blob, options.filename);
    this.showToast(`Exported ${options.filename}`);
    return { sizeBytes: result.sizeBytes };
  }

  private async quickDownloadShot(shot: CapturedShot): Promise<void> {
    const img = await this.compositor.preloadImage(shot.rawCharacterDataUrl);
    if (!img) return;
    const options: ExportOptions = {
      width: shot.width,
      height: shot.height,
      format: 'png',
      quality: 0.95,
      transparentOverride: false,
      filename: `${shot.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
    };
    const res = await exportCompositeImage(
      img,
      shot.background,
      shot.strokeShadow,
      shot.filters,
      shot.frame,
      options,
      this.compositor,
      shot.renderMode
    );
    downloadBlob(res.blob, options.filename);
    this.showToast(`Saved ${options.filename}`);
  }

  // =========================================================================
  // Camera, Pose & Full Engine Sync
  // =========================================================================

  private applyCameraPreset(preset: CameraPreset): void {
    this.ensure3dMode();
    this.pushHistory();
    this.state.camera = { ...preset.camera };
    this.sceneRenderer.setCamera(this.state.camera, true);
    this.compositeDirty = true;
    this.syncAllUI();
  }

  private cycleNextPose(): void {
    this.ensure3dMode();
    const idx = POSES.findIndex((p) => p.id === this.state.poseId);
    const next = POSES[(idx + 1) % POSES.length];
    this.applyPoseById(next.id, true);
  }

  private applyCurrentSkinToRenderer(): void {
    if (this.state.customSkinDataUrl && this.cachedCustomSkinCanvas) {
      this.sceneRenderer.setSkin(this.cachedCustomSkinCanvas, this.state.skinModel);
      return;
    }
    if (this.state.customSkinDataUrl) {
      void loadImageFromUrl(this.state.customSkinDataUrl).then((img) => {
        const { canvas } = normalizeSkinImage(img);
        this.cachedCustomSkinCanvas = canvas;
        this.sceneRenderer.setSkin(canvas, this.state.skinModel);
        this.compositeDirty = true;
      });
      return;
    }
    const presetCanvas = getPresetSkinCanvas(this.state.skinId);
    this.sceneRenderer.setSkin(presetCanvas, this.state.skinModel);
  }

  private applyFullStateToEngine(animateTransitions: boolean): void {
    this.applyCurrentSkinToRenderer();
    this.sceneRenderer.setOuterLayerMode(this.state.outerLayerMode);
    this.sceneRenderer.setLimbBendStyle(this.state.limbBendStyle);
    this.sceneRenderer.setRightHandItem(this.state.rightHand);
    this.sceneRenderer.setLeftHandItem(this.state.leftHand);
    this.sceneRenderer.setCompanion(this.state.companion);
    this.sceneRenderer.setCape(this.state.capeEnabled, this.state.capeColor);
    this.sceneRenderer.setPose(this.state.customJoints, animateTransitions);
    this.sceneRenderer.setRenderMode(this.state.renderMode);
    if (this.state.renderMode === 'scene') {
      this.sceneRenderer.setSceneEnvironment(this.state.sceneEnv);
    }
    this.sceneRenderer.setLighting(this.state.lighting);
    this.sceneRenderer.setCamera(this.state.camera, animateTransitions);
    this.sceneRenderer.setTurntable(this.state.turntable, this.state.turntableSpeed);
    this.syncViewportBackdropClass();
    this.compositeDirty = true;
  }

  // =========================================================================
  // Undo / Redo History (30 states)
  // =========================================================================

  private ensure3dMode(): void {
    if (this.state.mode !== '3d') {
      this.setMode('3d');
    }
  }

  private pushHistory(snapshot?: StudioState): void {
    if (this.isApplyingHistory) return;
    this.pendingHistorySnapshot = null;
    this.undoStack.push(snapshot ?? cloneState(this.state));
    if (this.undoStack.length > MAX_HISTORY) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0;
    this.updateHistoryButtons();
  }

  private recordContinuousHistory(commit: boolean): void {
    if (this.isApplyingHistory) return;
    if (!commit) {
      if (!this.pendingHistorySnapshot) {
        this.pendingHistorySnapshot = cloneState(this.state);
      }
      return;
    }
    const snap = this.pendingHistorySnapshot ?? cloneState(this.state);
    this.pendingHistorySnapshot = null;
    this.pushHistory(snap);
  }

  private undo(): void {
    this.pendingHistorySnapshot = null;
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push(cloneState(this.state));
    this.isApplyingHistory = true;
    this.state = prev;
    this.applyFullStateToEngine(true);
    this.syncAllUI();
    this.isApplyingHistory = false;
  }

  private redo(): void {
    this.pendingHistorySnapshot = null;
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(cloneState(this.state));
    this.isApplyingHistory = true;
    this.state = next;
    this.applyFullStateToEngine(true);
    this.syncAllUI();
    this.isApplyingHistory = false;
  }

  private updateHistoryButtons(): void {
    this.undoBtn.disabled = this.undoStack.length === 0;
    this.redoBtn.disabled = this.redoStack.length === 0;
  }

  // =========================================================================
  // UI Sync & HUD
  // =========================================================================

  private syncAllUI(): void {
    const isScene = this.state.renderMode === 'scene';
    this.renderModelBtn.classList.toggle('active', !isScene);
    this.renderSceneBtn.classList.toggle('active', isScene);

    this.leftPanel.sync(this.state);
    this.syncRightPanel();
    this.updateHistoryButtons();
    this.updateShotBadge();
    this.updateHud();
    this.syncViewportBackdropClass();
    this.floatTurntableBtn.classList.toggle('active', this.state.turntable);

    // Sync quick camera angle highlights
    const normAz = ((((this.state.camera.azimuth + 180) % 360) + 360) % 360) - 180;
    const camTx = this.state.camera.targetX ?? 0;
    for (const qa of QUICK_ANGLES) {
      const btn = this.quickAngleButtons.get(qa.presetId);
      if (!btn) continue;
      const pc = getCameraPresetById(qa.presetId).camera;
      const match =
        Math.abs(normAz - pc.azimuth) < 4 &&
        Math.abs(this.state.camera.elevation - pc.elevation) < 4 &&
        Math.abs(this.state.camera.distance - pc.distance) < 0.35 &&
        Math.abs(camTx - (pc.targetX ?? 0)) < 0.12;
      btn.classList.toggle('active', match);
    }
  }

  private syncRightPanel(): void {
    const activeShot = this.state.mode === 'photo' ? this.getActiveShot() : null;
    const activeSceneId = activeShot?.sceneId ?? this.state.sceneEnv.sceneId;
    const activeScene = getScenePresetById(activeSceneId);

    const inspectorState: RightInspectorState = activeShot
      ? {
          mode: 'photo',
          renderMode: activeShot.renderMode,
          activeScene,
          sceneEnv: this.state.sceneEnv,
          background: activeShot.background,
          strokeShadow: activeShot.strokeShadow,
          lighting: this.state.lighting,
          filters: activeShot.filters,
          frame: activeShot.frame,
        }
      : {
          mode: '3d',
          renderMode: this.state.renderMode,
          activeScene,
          sceneEnv: this.state.sceneEnv,
          background: this.state.background,
          strokeShadow: this.state.strokeShadow,
          lighting: this.state.lighting,
          filters: this.state.filters,
          frame: this.state.frame,
        };
    this.rightPanel.sync(inspectorState);
  }

  private syncViewportBackdropClass(): void {
    this.viewportContainerEl.classList.toggle(
      'transparent-bg',
      this.state.renderMode === 'model' && this.state.background.type === 'transparent'
    );
  }

  private updateHud(): void {
    const poseName =
      this.state.poseId === 'custom'
        ? 'Custom Pose'
        : getPoseById(this.state.poseId).name;

    if (this.state.renderMode === 'scene') {
      const sceneName = getScenePresetById(this.state.sceneEnv.sceneId).name;
      this.hudPoseEl.textContent = `3D Scene · ${sceneName} · ${poseName}`;
    } else {
      const skinLabel = this.state.customSkinDataUrl
        ? 'Custom Skin'
        : SKIN_PRESETS.find((s) => s.id === this.state.skinId)?.name ?? 'Studio Skin';
      this.hudPoseEl.textContent = `${skinLabel} · ${poseName}`;
    }

    const az = Math.round(((((this.state.camera.azimuth + 180) % 360) + 360) % 360) - 180);
    const el = Math.round(this.state.camera.elevation);
    const lensLabel = this.state.camera.orthographic
      ? 'ORTHO'
      : `${Math.round(this.state.camera.fov)}° FOV`;
    this.hudAngleEl.textContent = `${az}° / ${el}° · ${lensLabel}`;
  }

  // =========================================================================
  // Keyboard Shortcuts & Toast Feedback
  // =========================================================================

  private bindGlobalShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape' && this.exportModal.isOpen()) {
        this.exportModal.close();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isEditingText) return;
        e.preventDefault();
        if (e.shiftKey) {
          this.redo();
        } else {
          this.undo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isEditingText) return;
        e.preventDefault();
        this.redo();
        return;
      }

      if (isEditingText || this.exportModal.isOpen()) return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.state.turntable = !this.state.turntable;
        this.sceneRenderer.setTurntable(this.state.turntable, this.state.turntableSpeed);
        this.syncAllUI();
      } else if (e.key.toLowerCase() === 'r') {
        if (this.state.renderMode === 'scene') {
          this.resetSceneFraming();
        } else {
          this.applyCameraPreset(getCameraPresetById(DEFAULT_CAMERA_PRESET_ID));
        }
      } else if (e.key.toLowerCase() === 'c') {
        this.capturePhoto(false);
      }
    });
  }

  private showToast(
    message: string,
    action?: { label: string; onClick: () => void }
  ): void {
    const toast = document.createElement('div');
    toast.className = 'studio-toast';
    const text = document.createElement('span');
    text.textContent = message;
    toast.appendChild(text);

    if (action) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'studio-toast-action';
      btn.textContent = action.label;
      btn.addEventListener('click', () => {
        action.onClick();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    this.toastContainerEl.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
    }, 3600);
  }

  // =========================================================================
  // 60fps Live Render & Composite Loop
  // =========================================================================

  private startLoop(): void {
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      if (this.state.mode !== '3d') return;

      const sceneChanged = this.sceneRenderer.update(dt);
      if (sceneChanged || this.compositeDirty) {
        const w = this.viewportCanvas.width;
        const h = this.viewportCanvas.height;
        if (w > 0 && h > 0) {
          let renderW = w;
          let renderH = h;
          if (this.state.renderMode === 'scene' || this.state.frame.aspectRatio !== 'free') {
            const fr = computeAspectFrameRect(w, h, this.state.frame.aspectRatio);
            renderW = Math.max(2, Math.round(fr.width));
            renderH = Math.max(2, Math.round(fr.height));
          }
          const raw3dCanvas = this.sceneRenderer.renderLiveFrame(renderW, renderH);
          this.compositor.render(
            this.viewportCanvas,
            raw3dCanvas,
            this.state.background,
            this.state.strokeShadow,
            this.state.filters,
            this.state.frame,
            {
              highQuality: false,
              renderMode: this.state.renderMode,
              showGuides: true,
            }
          );
          this.compositeDirty = false;
        }
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.sceneRenderer.dispose();
    this.compositor.dispose();
  }
}

// Boot SkinForge 3D Studio
const mountEl = document.getElementById('app');
if (mountEl) {
  const studioApp = new SkinForgeApp(mountEl);
  window.addEventListener('beforeunload', () => studioApp.dispose());
}
