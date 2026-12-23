import type {
  CameraPreset,
  CameraState,
  CompanionConfig,
  CompanionMeta,
  CompanionPlacement,
  CompanionType,
  HandItemId,
  HeldItemConfig,
  ItemCategory,
  LimbBendStyle,
  MinecraftItemMeta,
  OuterLayerMode,
  PoseCategory,
  PoseDefinition,
  PoseJoints,
  RenderMode,
  SceneCategory,
  SceneEnvironmentConfig,
  ScenePreset,
  SkinModelType,
  SkinPresetMeta,
  SkyMood,
  StudioState,
} from '../types/studio';

export type LeftTabId = 'skin' | 'items' | 'poses' | 'scenes' | 'angles';
export type ItemsSubTabId = 'held' | 'companions';
export type ActiveHand = 'right' | 'left';

export interface LeftPanelData {
  skinPresets: SkinPresetMeta[];
  getSkinThumbnail: (id: string) => string;
  items: MinecraftItemMeta[];
  itemCategories: ItemCategory[];
  getItemThumbnail: (id: HandItemId) => string;
  companions: CompanionMeta[];
  companionPlacements: { id: CompanionPlacement; label: string }[];
  getCompanionThumbnail: (type: Exclude<CompanionType, 'none'>, variant?: string) => string;
  poses: PoseDefinition[];
  poseCategories: PoseCategory[];
  scenes: ScenePreset[];
  sceneCategories: SceneCategory[];
  cameraPresets: CameraPreset[];
}

export interface LeftPanelCallbacks {
  // Skin & Rig
  onSelectSkinPreset: (skinId: string) => void;
  onUploadSkinFile: (file: File) => Promise<void>;
  onFetchUsernameSkin: (username: string) => Promise<void>;
  onChangeSkinModel: (model: SkinModelType) => void;
  onChangeOuterLayer: (mode: OuterLayerMode) => void;
  onChangeLimbStyle: (style: LimbBendStyle) => void;
  onChangeCape: (enabled: boolean, color: string) => void;

  // Dual-Hand Items & Companions
  onChangeHandItem: (
    hand: ActiveHand,
    patch: Partial<HeldItemConfig>,
    commitHistory: boolean
  ) => void;
  onSwapHands: () => void;
  onClearBothHands: () => void;
  onChangeCompanion: (
    patch: Partial<CompanionConfig>,
    commitHistory: boolean
  ) => void;

  // Poses
  onSelectPose: (poseId: string) => void;
  onToggleAutoEquipPoseExtras: (enabled: boolean) => void;
  onChangeJoint: (
    joint: keyof PoseJoints,
    axis: 'x' | 'y' | 'z',
    value: number,
    commitHistory: boolean
  ) => void;
  onResetPose: () => void;
  onRandomizePose: () => void;

  // 3D Scenes
  onChangeRenderMode: (mode: RenderMode) => void;
  onSelectScene: (sceneId: string) => void;
  onChangeSceneEnv: (
    patch: Partial<SceneEnvironmentConfig>,
    commitHistory: boolean
  ) => void;
  onResetSceneFraming: () => void;

  // Camera & Turntable
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onChangeCamera: (patch: Partial<CameraState>, commitHistory: boolean) => void;
  onChangeTurntable: (enabled: boolean, speed: number) => void;
}

type JointKey = Exclude<keyof PoseJoints, 'rootPos'>;

const JOINT_GROUPS: {
  key: JointKey;
  label: string;
  min: number;
  max: number;
}[] = [
  { key: 'head', label: 'Head', min: -75, max: 75 },
  { key: 'torso', label: 'Torso', min: -60, max: 60 },
  { key: 'rightArmUpper', label: 'Right Upper Arm', min: -180, max: 180 },
  { key: 'rightArmLower', label: 'Right Lower Arm', min: -150, max: 45 },
  { key: 'leftArmUpper', label: 'Left Upper Arm', min: -180, max: 180 },
  { key: 'leftArmLower', label: 'Left Lower Arm', min: -150, max: 45 },
  { key: 'rightLegUpper', label: 'Right Upper Leg', min: -120, max: 120 },
  { key: 'rightLegLower', label: 'Right Lower Leg', min: -20, max: 145 },
  { key: 'leftLegUpper', label: 'Left Upper Leg', min: -120, max: 120 },
  { key: 'leftLegLower', label: 'Left Lower Leg', min: -20, max: 145 },
  { key: 'rootRot', label: 'Body Root Rotation', min: -180, max: 180 },
];

const SKY_MOOD_OPTIONS: { id: SkyMood; label: string }[] = [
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

const PLACEMENT_SHORT_LABELS: Record<CompanionPlacement, string> = {
  'left-shoulder': 'L Shoulder',
  'right-shoulder': 'R Shoulder',
  head: 'On Head',
  lap: 'On Lap',
  'left-ground': 'Left Ground',
  'right-ground': 'Right Ground',
  'hover-left': 'Hover L',
  'hover-right': 'Hover R',
  behind: 'Behind',
};

const ANGLE_CATEGORIES: ('All' | CameraPreset['category'])[] = [
  'All',
  'Thumbnail 16:9',
  'Full Body',
  'Action',
  'Portrait',
];

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function setSliderFill(input: HTMLInputElement): void {
  const min = Number(input.min);
  const max = Number(input.max);
  const val = Number(input.value);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--slider-pct', `${Math.max(0, Math.min(100, pct))}%`);
}

export class LeftPanel {
  private root: HTMLElement;
  private data: LeftPanelData;
  private callbacks: LeftPanelCallbacks;
  private activeTab: LeftTabId = 'skin';
  private activeHand: ActiveHand = 'right';
  private itemSearchQuery = '';
  private activeItemCategory: ItemCategory | 'All' = 'All';
  private poseSearchQuery = '';
  private activePoseCategory: PoseCategory | 'All' = 'All';
  private sceneSearchQuery = '';
  private activeSceneCategory: SceneCategory | 'All' = 'All';
  private activeAngleCategory: CameraPreset['category'] | 'All' = 'All';
  private jointsAccordionOpen = false;
  private lastState: StudioState | null = null;
  private renderedCompanionVariantType: CompanionType = 'none';

  private itemById = new Map<string, MinecraftItemMeta>();
  private companionByType = new Map<CompanionType, CompanionMeta>();

  private tabButtons = new Map<LeftTabId, HTMLButtonElement>();
  private tabContainers = new Map<LeftTabId, HTMLElement>();

  // Skin controls
  private usernameInput!: HTMLInputElement;
  private fetchSkinBtn!: HTMLButtonElement;
  private usernameStatusEl!: HTMLElement;
  private skinCards = new Map<string, HTMLButtonElement>();
  private modelBtns = new Map<SkinModelType, HTMLButtonElement>();
  private outerBtns = new Map<OuterLayerMode, HTMLButtonElement>();
  private limbBtns = new Map<LimbBendStyle, HTMLButtonElement>();
  private capeToggleBtn!: HTMLButtonElement;
  private capeColorInput!: HTMLInputElement;
  private capeColorHex!: HTMLElement;
  private capeColorRow!: HTMLElement;

  // Items & Companions controls
  private heldSubTabBtn!: HTMLButtonElement;
  private companionsSubTabBtn!: HTMLButtonElement;
  private heldSubDot!: HTMLElement;
  private companionsSubDot!: HTMLElement;
  private heldSubPane!: HTMLElement;
  private companionsSubPane!: HTMLElement;

  private rightHandSlotBtn!: HTMLButtonElement;
  private rightHandThumbWrap!: HTMLElement;
  private rightHandNameEl!: HTMLElement;
  private rightHandGlintTag!: HTMLElement;
  private leftHandSlotBtn!: HTMLButtonElement;
  private leftHandThumbWrap!: HTMLElement;
  private leftHandNameEl!: HTMLElement;
  private leftHandGlintTag!: HTMLElement;

  private handOptionsTitle!: HTMLElement;
  private handEnchantedToggle!: HTMLButtonElement;
  private handScaleSlider!: HTMLInputElement;
  private handScaleReadout!: HTMLElement;
  private itemCountLabel!: HTMLElement;
  private itemCatBtns = new Map<ItemCategory | 'All', HTMLButtonElement>();
  private itemGridEl!: HTMLElement;

  private companionCards = new Map<CompanionType, HTMLButtonElement>();
  private companionOptionsWrap!: HTMLElement;
  private companionVariantsWrap!: HTMLElement;
  private companionVariantBtns = new Map<string, HTMLButtonElement>();
  private companionPlacementBtns = new Map<CompanionPlacement, HTMLButtonElement>();
  private companionScaleSlider!: HTMLInputElement;
  private companionScaleReadout!: HTMLElement;

  // Pose controls
  private autoEquipToggleBtn!: HTMLButtonElement;
  private poseGridEl!: HTMLElement;
  private poseCountLabel!: HTMLElement;
  private poseCategoryBtns = new Map<PoseCategory | 'All', HTMLButtonElement>();
  private jointSliders = new Map<string, { input: HTMLInputElement; readout: HTMLElement }>();
  private rootYSlider!: HTMLInputElement;
  private rootYReadout!: HTMLElement;

  // Scenes controls
  private sceneModeModelBtn!: HTMLButtonElement;
  private sceneModeWorldBtn!: HTMLButtonElement;
  private sceneModeSubEl!: HTMLElement;
  private sceneCountLabel!: HTMLElement;
  private sceneCatBtns = new Map<SceneCategory | 'All', HTMLButtonElement>();
  private sceneGridEl!: HTMLElement;
  private sceneApplyFramingToggle!: HTMLButtonElement;
  private sceneSkyBtns = new Map<SkyMood, HTMLButtonElement>();
  private sceneFogDensitySlider!: HTMLInputElement;
  private sceneFogDensityReadout!: HTMLElement;
  private sceneFogColorInput!: HTMLInputElement;
  private sceneFogColorHex!: HTMLElement;
  private sceneCloudsToggle!: HTMLButtonElement;
  private sceneSunToggle!: HTMLButtonElement;
  private sceneWaterToggle!: HTMLButtonElement;
  private sceneOffsetYSlider!: HTMLInputElement;
  private sceneOffsetYReadout!: HTMLElement;

  // Camera controls
  private angleCatBtns = new Map<CameraPreset['category'] | 'All', HTMLButtonElement>();
  private cameraPresetGridEl!: HTMLElement;
  private cameraPresetBtns = new Map<string, HTMLButtonElement>();
  private camTargetXSlider!: HTMLInputElement;
  private camTargetXReadout!: HTMLElement;
  private camFovSlider!: HTMLInputElement;
  private camFovReadout!: HTMLElement;
  private camRollSlider!: HTMLInputElement;
  private camRollReadout!: HTMLElement;
  private camDistSlider!: HTMLInputElement;
  private camDistReadout!: HTMLElement;
  private camElevSlider!: HTMLInputElement;
  private camElevReadout!: HTMLElement;
  private camAzimSlider!: HTMLInputElement;
  private camAzimReadout!: HTMLElement;
  private camTargetYSlider!: HTMLInputElement;
  private camTargetYReadout!: HTMLElement;
  private projPerspBtn!: HTMLButtonElement;
  private projOrthoBtn!: HTMLButtonElement;
  private turntableToggleBtn!: HTMLButtonElement;
  private turntableSpeedSlider!: HTMLInputElement;
  private turntableSpeedReadout!: HTMLElement;

  constructor(
    container: HTMLElement,
    data: LeftPanelData,
    callbacks: LeftPanelCallbacks
  ) {
    this.root = container;
    this.data = data;
    this.callbacks = callbacks;

    for (const item of data.items) {
      this.itemById.set(item.id, item);
    }
    for (const comp of data.companions) {
      this.companionByType.set(comp.type, comp);
    }

    this.buildDOM();
  }

  private buildDOM(): void {
    this.root.innerHTML = '';

    // 5-Tab Navigation Bar
    const tabsBar = document.createElement('div');
    tabsBar.className = 'dock-tabs dock-tabs-5';

    const tabs: { id: LeftTabId; label: string }[] = [
      { id: 'skin', label: 'Skin' },
      { id: 'items', label: 'Items' },
      { id: 'poses', label: 'Poses' },
      { id: 'scenes', label: 'Scenes' },
      { id: 'angles', label: 'Angles' },
    ];

    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `left-tab-${t.id}`;
      btn.className = `dock-tab${t.id === this.activeTab ? ' active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => this.setActiveTab(t.id));
      this.tabButtons.set(t.id, btn);
      tabsBar.appendChild(btn);
    }

    const body = document.createElement('div');
    body.className = 'dock-body';

    const skinPane = this.buildSkinPane();
    const itemsPane = this.buildItemsPane();
    const posesPane = this.buildPosesPane();
    const scenesPane = this.buildScenesPane();
    const anglesPane = this.buildAnglesPane();

    this.tabContainers.set('skin', skinPane);
    this.tabContainers.set('items', itemsPane);
    this.tabContainers.set('poses', posesPane);
    this.tabContainers.set('scenes', scenesPane);
    this.tabContainers.set('angles', anglesPane);

    body.append(skinPane, itemsPane, posesPane, scenesPane, anglesPane);
    this.root.append(tabsBar, body);
    this.setActiveTab(this.activeTab);
  }

  public setActiveTab(tab: LeftTabId): void {
    this.activeTab = tab;
    for (const [id, btn] of this.tabButtons.entries()) {
      btn.classList.toggle('active', id === tab);
    }
    for (const [id, pane] of this.tabContainers.entries()) {
      pane.style.display = id === tab ? 'flex' : 'none';
    }
  }

  public setItemsSubTab(sub: ItemsSubTabId): void {
    this.heldSubTabBtn.classList.toggle('active', sub === 'held');
    this.companionsSubTabBtn.classList.toggle('active', sub === 'companions');
    this.heldSubPane.style.display = sub === 'held' ? 'flex' : 'none';
    this.companionsSubPane.style.display = sub === 'companions' ? 'flex' : 'none';
  }

  // =========================================================================
  // Tab 1: Skin & Character Rig
  // =========================================================================

  private buildSkinPane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'flex';
    pane.style.flexDirection = 'column';
    pane.style.gap = '12px';

    // Section 1: Upload & Username Fetch
    const uploadSec = document.createElement('div');
    uploadSec.className = 'panel-section';
    uploadSec.innerHTML = `<div class="section-header"><span class="section-title">Custom Skin</span></div>`;

    const dropzone = document.createElement('label');
    dropzone.className = 'skin-dropzone';
    dropzone.id = 'skin-dropzone';
    dropzone.innerHTML = `
      <svg class="skin-dropzone-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
      </svg>
      <span class="skin-dropzone-label">Drop Skin PNG or Browse</span>
      <span class="skin-dropzone-sub">64×64, legacy 64×32, or HD 128×128+</span>
    `;

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = 'skin-file-input';
    fileInput.accept = 'image/png,image/*';
    fileInput.className = 'hidden-file-input';
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) {
        void this.handleFileUpload(file);
        fileInput.value = '';
      }
    });
    dropzone.appendChild(fileInput);

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('drag-over');
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      const file = e.dataTransfer?.files?.[0];
      if (file) void this.handleFileUpload(file);
    });

    const userRow = document.createElement('div');
    userRow.className = 'input-group';

    this.usernameInput = document.createElement('input');
    this.usernameInput.type = 'text';
    this.usernameInput.id = 'username-input';
    this.usernameInput.className = 'text-input';
    this.usernameInput.placeholder = 'Minecraft username...';
    this.usernameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void this.triggerUsernameFetch();
      }
    });

    this.fetchSkinBtn = document.createElement('button');
    this.fetchSkinBtn.type = 'button';
    this.fetchSkinBtn.id = 'fetch-skin-btn';
    this.fetchSkinBtn.className = 'btn btn-secondary';
    this.fetchSkinBtn.textContent = 'Fetch';
    this.fetchSkinBtn.addEventListener('click', () => {
      void this.triggerUsernameFetch();
    });

    userRow.append(this.usernameInput, this.fetchSkinBtn);

    this.usernameStatusEl = document.createElement('div');
    this.usernameStatusEl.id = 'username-status';
    this.usernameStatusEl.className = 'field-status';

    uploadSec.append(dropzone, userRow, this.usernameStatusEl);

    // Section 2: Built-in Studio Skins (8)
    const presetSec = document.createElement('div');
    presetSec.className = 'panel-section';
    presetSec.innerHTML = `<div class="section-header"><span class="section-title">Studio Skins (${this.data.skinPresets.length})</span></div>`;

    const skinGrid = document.createElement('div');
    skinGrid.className = 'skin-grid';

    for (const skin of this.data.skinPresets) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'skin-card';
      card.id = `skin-preset-${skin.id}`;

      const thumb = document.createElement('img');
      thumb.className = 'skin-thumb';
      thumb.src = this.data.getSkinThumbnail(skin.id);
      thumb.alt = skin.name;

      const meta = document.createElement('div');
      meta.className = 'skin-card-meta';
      meta.innerHTML = `
        <span class="skin-card-name">${skin.name}</span>
        <span class="skin-card-sub">${skin.subtitle}</span>
      `;

      card.append(thumb, meta);
      card.addEventListener('click', () => this.callbacks.onSelectSkinPreset(skin.id));
      this.skinCards.set(skin.id, card);
      skinGrid.appendChild(card);
    }
    presetSec.appendChild(skinGrid);

    // Section 3: Character Rig Geometry
    const rigSec = document.createElement('div');
    rigSec.className = 'panel-section';
    rigSec.innerHTML = `<div class="section-header"><span class="section-title">Rig & Outer Layer</span></div>`;

    const modelLabel = document.createElement('div');
    modelLabel.className = 'control-label';
    modelLabel.textContent = 'Arm Model';
    const modelSeg = document.createElement('div');
    modelSeg.className = 'segmented-control';
    for (const opt of [
      { value: 'classic' as const, label: 'Classic (4px)' },
      { value: 'slim' as const, label: 'Slim (3px)' },
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `model-${opt.value}-btn`;
      btn.className = 'seg-opt';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => this.callbacks.onChangeSkinModel(opt.value));
      this.modelBtns.set(opt.value, btn);
      modelSeg.appendChild(btn);
    }

    const outerLabel = document.createElement('div');
    outerLabel.className = 'control-label';
    outerLabel.textContent = '3D Outer Layer';
    const outerSeg = document.createElement('div');
    outerSeg.className = 'segmented-control';
    for (const opt of [
      { value: 'extruded' as const, label: '3D Extruded' },
      { value: 'standard' as const, label: 'Standard' },
      { value: 'off' as const, label: 'Off' },
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `outer-${opt.value}-btn`;
      btn.className = 'seg-opt';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => this.callbacks.onChangeOuterLayer(opt.value));
      this.outerBtns.set(opt.value, btn);
      outerSeg.appendChild(btn);
    }

    const limbLabel = document.createElement('div');
    limbLabel.className = 'control-label';
    limbLabel.textContent = 'Limb Joints';
    const limbSeg = document.createElement('div');
    limbSeg.className = 'segmented-control';
    for (const opt of [
      { value: 'smooth' as const, label: 'Smooth' },
      { value: 'blocky' as const, label: 'Blocky' },
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `limb-${opt.value}-btn`;
      btn.className = 'seg-opt';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => this.callbacks.onChangeLimbStyle(opt.value));
      this.limbBtns.set(opt.value, btn);
      limbSeg.appendChild(btn);
    }

    rigSec.append(modelLabel, modelSeg, outerLabel, outerSeg, limbLabel, limbSeg);

    // Section 4: 3D Flowing Cape
    const capeSec = document.createElement('div');
    capeSec.className = 'panel-section';
    capeSec.innerHTML = `<div class="section-header"><span class="section-title">3D Flowing Cape</span></div>`;

    const capeRow = document.createElement('div');
    capeRow.className = 'control-row';
    const capeLabel = document.createElement('span');
    capeLabel.className = 'control-label';
    capeLabel.textContent = 'Enable Cape';
    this.capeToggleBtn = document.createElement('button');
    this.capeToggleBtn.type = 'button';
    this.capeToggleBtn.id = 'cape-toggle';
    this.capeToggleBtn.className = 'toggle-switch';
    this.capeToggleBtn.addEventListener('click', () => {
      if (!this.lastState) return;
      this.callbacks.onChangeCape(!this.lastState.capeEnabled, this.lastState.capeColor);
    });
    capeRow.append(capeLabel, this.capeToggleBtn);

    this.capeColorRow = document.createElement('div');
    this.capeColorRow.className = 'control-row';
    const capeColorLabel = document.createElement('span');
    capeColorLabel.className = 'control-label';
    capeColorLabel.textContent = 'Cape Color';

    const colorWrap = document.createElement('label');
    colorWrap.className = 'color-control';
    this.capeColorInput = document.createElement('input');
    this.capeColorInput.type = 'color';
    this.capeColorInput.id = 'cape-color-input';
    this.capeColorInput.className = 'color-swatch-input';
    this.capeColorInput.addEventListener('input', () => {
      if (!this.lastState) return;
      this.capeColorHex.textContent = this.capeColorInput.value.toUpperCase();
      this.callbacks.onChangeCape(this.lastState.capeEnabled, this.capeColorInput.value);
    });
    this.capeColorHex = document.createElement('span');
    this.capeColorHex.className = 'color-hex-label';
    colorWrap.append(this.capeColorInput, this.capeColorHex);
    this.capeColorRow.append(capeColorLabel, colorWrap);

    capeSec.append(capeRow, this.capeColorRow);

    pane.append(uploadSec, presetSec, rigSec, capeSec);
    return pane;
  }

  private async handleFileUpload(file: File): Promise<void> {
    this.usernameStatusEl.className = 'field-status';
    this.usernameStatusEl.textContent = `Loading ${file.name}...`;
    try {
      await this.callbacks.onUploadSkinFile(file);
      this.usernameStatusEl.className = 'field-status success';
      this.usernameStatusEl.textContent = `Loaded ${file.name}`;
    } catch (err) {
      this.usernameStatusEl.className = 'field-status error';
      this.usernameStatusEl.textContent =
        err instanceof Error ? err.message : 'Could not read skin image.';
    }
  }

  private async triggerUsernameFetch(): Promise<void> {
    const username = this.usernameInput.value.trim();
    if (!username) {
      this.usernameStatusEl.className = 'field-status error';
      this.usernameStatusEl.textContent = 'Enter a Minecraft username.';
      return;
    }
    this.fetchSkinBtn.disabled = true;
    this.fetchSkinBtn.textContent = '...';
    this.usernameStatusEl.className = 'field-status';
    this.usernameStatusEl.textContent = `Fetching skin for "${username}"...`;
    try {
      await this.callbacks.onFetchUsernameSkin(username);
      this.usernameStatusEl.className = 'field-status success';
      this.usernameStatusEl.textContent = `Loaded skin for ${username}`;
    } catch (err) {
      this.usernameStatusEl.className = 'field-status error';
      this.usernameStatusEl.textContent =
        err instanceof Error ? err.message : 'Failed to fetch Minecraft skin.';
    } finally {
      this.fetchSkinBtn.disabled = false;
      this.fetchSkinBtn.textContent = 'Fetch';
    }
  }

  // =========================================================================
  // Tab 2: Dual-Hand Held Items (54+) & Companion Mobs (10)
  // =========================================================================

  private buildItemsPane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'none';
    pane.style.flexDirection = 'column';
    pane.style.gap = '10px';

    // Crisp Sub-Switcher: Held Items (54) | Companions (10)
    const subSeg = document.createElement('div');
    subSeg.className = 'segmented-control';

    this.heldSubTabBtn = document.createElement('button');
    this.heldSubTabBtn.type = 'button';
    this.heldSubTabBtn.id = 'items-subtab-held';
    this.heldSubTabBtn.className = 'seg-opt active';
    this.heldSubDot = document.createElement('span');
    this.heldSubDot.className = 'subtab-dot';
    this.heldSubTabBtn.append(
      this.heldSubDot,
      document.createTextNode(`Held Items (${this.data.items.length})`)
    );
    this.heldSubTabBtn.addEventListener('click', () => this.setItemsSubTab('held'));

    this.companionsSubTabBtn = document.createElement('button');
    this.companionsSubTabBtn.type = 'button';
    this.companionsSubTabBtn.id = 'items-subtab-companions';
    this.companionsSubTabBtn.className = 'seg-opt';
    this.companionsSubDot = document.createElement('span');
    this.companionsSubDot.className = 'subtab-dot';
    this.companionsSubTabBtn.append(
      this.companionsSubDot,
      document.createTextNode(`Companions (${this.data.companions.length})`)
    );
    this.companionsSubTabBtn.addEventListener('click', () => this.setItemsSubTab('companions'));

    subSeg.append(this.heldSubTabBtn, this.companionsSubTabBtn);

    // -----------------------------------------------------------------------
    // Sub-pane A: Dual-Hand Held Items
    // -----------------------------------------------------------------------
    this.heldSubPane = document.createElement('div');
    this.heldSubPane.style.display = 'flex';
    this.heldSubPane.style.flexDirection = 'column';
    this.heldSubPane.style.gap = '10px';

    const handsSec = document.createElement('div');
    handsSec.className = 'panel-section';
    handsSec.innerHTML = `<div class="section-header"><span class="section-title">Active Hand Slot</span></div>`;

    const handGrid = document.createElement('div');
    handGrid.className = 'hand-slot-grid';

    // Right Hand Card
    this.rightHandSlotBtn = document.createElement('button');
    this.rightHandSlotBtn.type = 'button';
    this.rightHandSlotBtn.id = 'hand-slot-right';
    this.rightHandSlotBtn.className = 'hand-slot-card active';
    this.rightHandThumbWrap = document.createElement('div');
    this.rightHandThumbWrap.className = 'hand-slot-thumb';
    const rMeta = document.createElement('div');
    rMeta.className = 'hand-slot-meta';
    const rRole = document.createElement('div');
    rRole.className = 'hand-slot-role';
    rRole.textContent = 'Right (Main)';
    this.rightHandGlintTag = document.createElement('span');
    this.rightHandGlintTag.className = 'hand-glint-tag';
    this.rightHandGlintTag.textContent = '✦';
    this.rightHandGlintTag.style.display = 'none';
    rRole.appendChild(this.rightHandGlintTag);
    this.rightHandNameEl = document.createElement('div');
    this.rightHandNameEl.className = 'hand-slot-item';
    this.rightHandNameEl.textContent = 'Empty Hand';
    rMeta.append(rRole, this.rightHandNameEl);
    this.rightHandSlotBtn.append(this.rightHandThumbWrap, rMeta);
    this.rightHandSlotBtn.addEventListener('click', () => this.selectActiveHand('right'));

    // Left Hand Card
    this.leftHandSlotBtn = document.createElement('button');
    this.leftHandSlotBtn.type = 'button';
    this.leftHandSlotBtn.id = 'hand-slot-left';
    this.leftHandSlotBtn.className = 'hand-slot-card';
    this.leftHandThumbWrap = document.createElement('div');
    this.leftHandThumbWrap.className = 'hand-slot-thumb';
    const lMeta = document.createElement('div');
    lMeta.className = 'hand-slot-meta';
    const lRole = document.createElement('div');
    lRole.className = 'hand-slot-role';
    lRole.textContent = 'Left (Off)';
    this.leftHandGlintTag = document.createElement('span');
    this.leftHandGlintTag.className = 'hand-glint-tag';
    this.leftHandGlintTag.textContent = '✦';
    this.leftHandGlintTag.style.display = 'none';
    lRole.appendChild(this.leftHandGlintTag);
    this.leftHandNameEl = document.createElement('div');
    this.leftHandNameEl.className = 'hand-slot-item';
    this.leftHandNameEl.textContent = 'Empty Hand';
    lMeta.append(lRole, this.leftHandNameEl);
    this.leftHandSlotBtn.append(this.leftHandThumbWrap, lMeta);
    this.leftHandSlotBtn.addEventListener('click', () => this.selectActiveHand('left'));

    handGrid.append(this.rightHandSlotBtn, this.leftHandSlotBtn);

    const actionsRow = document.createElement('div');
    actionsRow.className = 'hand-actions-row';

    const swapBtn = document.createElement('button');
    swapBtn.type = 'button';
    swapBtn.id = 'swap-hands-btn';
    swapBtn.className = 'btn btn-secondary btn-sm';
    swapBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 3l4 4-4 4"/><path d="M20 7H4"/><path d="M8 21l-4-4 4-4"/><path d="M4 17h16"/>
      </svg>
      <span>Swap Hands</span>
    `;
    swapBtn.addEventListener('click', () => this.callbacks.onSwapHands());

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.id = 'clear-hands-btn';
    clearBtn.className = 'btn btn-secondary btn-sm';
    clearBtn.textContent = 'Clear Both';
    clearBtn.addEventListener('click', () => this.callbacks.onClearBothHands());

    actionsRow.append(swapBtn, clearBtn);

    // Selected Hand Options Box (Enchanted Glint + Scale)
    const handOptsBox = document.createElement('div');
    handOptsBox.className = 'hand-options-box';

    this.handOptionsTitle = document.createElement('div');
    this.handOptionsTitle.className = 'hand-options-title';
    this.handOptionsTitle.textContent = 'Right Hand Options';

    const glintRow = document.createElement('div');
    glintRow.className = 'control-row';
    const glintLbl = document.createElement('span');
    glintLbl.className = 'control-label';
    glintLbl.textContent = 'Enchanted Glint';
    this.handEnchantedToggle = document.createElement('button');
    this.handEnchantedToggle.type = 'button';
    this.handEnchantedToggle.id = 'hand-enchanted-toggle';
    this.handEnchantedToggle.className = 'toggle-switch';
    this.handEnchantedToggle.addEventListener('click', () => {
      if (!this.lastState) return;
      const cfg = this.activeHand === 'right' ? this.lastState.rightHand : this.lastState.leftHand;
      this.callbacks.onChangeHandItem(this.activeHand, { enchanted: !cfg.enchanted }, true);
    });
    glintRow.append(glintLbl, this.handEnchantedToggle);

    const scaleRow = document.createElement('div');
    scaleRow.className = 'slider-row';
    const scaleHdr = document.createElement('div');
    scaleHdr.className = 'slider-header';
    const scaleLbl = document.createElement('label');
    scaleLbl.className = 'slider-label';
    scaleLbl.htmlFor = 'hand-scale-slider';
    scaleLbl.textContent = 'Item Scale';
    scaleLbl.title = 'Double-click to reset to 1.00×';
    this.handScaleReadout = document.createElement('span');
    this.handScaleReadout.className = 'slider-readout';
    scaleHdr.append(scaleLbl, this.handScaleReadout);

    this.handScaleSlider = document.createElement('input');
    this.handScaleSlider.type = 'range';
    this.handScaleSlider.id = 'hand-scale-slider';
    this.handScaleSlider.className = 'studio-slider';
    this.handScaleSlider.min = '0.6';
    this.handScaleSlider.max = '1.5';
    this.handScaleSlider.step = '0.05';
    this.handScaleSlider.addEventListener('input', () => {
      const v = Number(this.handScaleSlider.value);
      setSliderFill(this.handScaleSlider);
      this.handScaleReadout.textContent = `${v.toFixed(2)}×`;
      this.callbacks.onChangeHandItem(this.activeHand, { scale: v }, false);
    });
    this.handScaleSlider.addEventListener('change', () => {
      this.callbacks.onChangeHandItem(
        this.activeHand,
        { scale: Number(this.handScaleSlider.value) },
        true
      );
    });
    scaleLbl.addEventListener('dblclick', () => {
      this.callbacks.onChangeHandItem(this.activeHand, { scale: 1 }, true);
    });
    scaleRow.append(scaleHdr, this.handScaleSlider);

    handOptsBox.append(this.handOptionsTitle, glintRow, scaleRow);
    handsSec.append(handGrid, actionsRow, handOptsBox);

    // Item Browser Section
    const browserSec = document.createElement('div');
    browserSec.className = 'panel-section';

    const hdr = document.createElement('div');
    hdr.className = 'section-header';
    this.itemCountLabel = document.createElement('span');
    this.itemCountLabel.className = 'section-title';
    this.itemCountLabel.textContent = `Minecraft Items (${this.data.items.length})`;
    hdr.appendChild(this.itemCountLabel);

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.id = 'item-search';
    searchInput.className = 'text-input';
    searchInput.placeholder = `Search ${this.data.items.length}+ items (sword, shield, totem...)`;
    searchInput.addEventListener('input', () => {
      this.itemSearchQuery = searchInput.value.trim().toLowerCase();
      this.renderItemGrid();
    });

    const catPills = document.createElement('div');
    catPills.className = 'category-pills';
    const itemCats: (ItemCategory | 'All')[] = ['All', ...this.data.itemCategories];
    for (const cat of itemCats) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `item-cat-${slugify(cat)}`;
      btn.className = `cat-pill${cat === this.activeItemCategory ? ' active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        this.activeItemCategory = cat;
        for (const [c, b] of this.itemCatBtns.entries()) {
          b.classList.toggle('active', c === cat);
        }
        this.renderItemGrid();
      });
      this.itemCatBtns.set(cat, btn);
      catPills.appendChild(btn);
    }

    this.itemGridEl = document.createElement('div');
    this.itemGridEl.className = 'visual-item-grid';
    this.itemGridEl.id = 'item-grid';

    browserSec.append(hdr, searchInput, catPills, this.itemGridEl);
    this.heldSubPane.append(handsSec, browserSec);

    // -----------------------------------------------------------------------
    // Sub-pane B: Companion Animals & Mobs (10)
    // -----------------------------------------------------------------------
    this.companionsSubPane = document.createElement('div');
    this.companionsSubPane.style.display = 'none';
    this.companionsSubPane.style.flexDirection = 'column';
    this.companionsSubPane.style.gap = '10px';

    const compSec = document.createElement('div');
    compSec.className = 'panel-section';
    const compHdr = document.createElement('div');
    compHdr.className = 'section-header';
    compHdr.innerHTML = `<span class="section-title">Companion Mobs (${this.data.companions.length})</span>`;
    const removeCompBtn = document.createElement('button');
    removeCompBtn.type = 'button';
    removeCompBtn.id = 'companion-clear-btn';
    removeCompBtn.className = 'section-action';
    removeCompBtn.textContent = 'Remove';
    removeCompBtn.addEventListener('click', () => {
      this.callbacks.onChangeCompanion({ type: 'none' }, true);
    });
    compHdr.appendChild(removeCompBtn);

    const compGrid = document.createElement('div');
    compGrid.className = 'companion-grid';
    compGrid.id = 'companion-grid';

    // None Card
    const noneCompCard = document.createElement('button');
    noneCompCard.type = 'button';
    noneCompCard.id = 'companion-card-none';
    noneCompCard.className = 'companion-card';
    noneCompCard.innerHTML = `
      <div class="visual-item-empty-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>
        </svg>
      </div>
      <span class="companion-name">None</span>
    `;
    noneCompCard.addEventListener('click', () => {
      this.callbacks.onChangeCompanion({ type: 'none' }, true);
    });
    this.companionCards.set('none', noneCompCard);
    compGrid.appendChild(noneCompCard);

    for (const comp of this.data.companions) {
      const card = document.createElement('button');
      card.type = 'button';
      card.id = `companion-card-${comp.type}`;
      card.className = 'companion-card';

      const img = document.createElement('img');
      img.className = 'companion-thumb';
      img.src = this.data.getCompanionThumbnail(comp.type, comp.defaultVariant);
      img.alt = comp.name;

      const lbl = document.createElement('span');
      lbl.className = 'companion-name';
      lbl.textContent = comp.name;

      card.append(img, lbl);
      card.addEventListener('click', () => {
        const currentType = this.lastState?.companion.type ?? 'none';
        if (currentType === comp.type) return;
        this.callbacks.onChangeCompanion(
          {
            type: comp.type,
            variant: comp.defaultVariant,
            placement: comp.defaultPlacement,
          },
          true
        );
      });
      this.companionCards.set(comp.type, card);
      compGrid.appendChild(card);
    }

    compSec.append(compHdr, compGrid);

    // Companion Customization Options (Variant, Placement, Scale)
    this.companionOptionsWrap = document.createElement('div');
    this.companionOptionsWrap.className = 'panel-section';
    this.companionOptionsWrap.id = 'companion-options-wrap';
    this.companionOptionsWrap.style.display = 'none';

    const varLbl = document.createElement('div');
    varLbl.className = 'section-header';
    varLbl.innerHTML = `<span class="section-title">Color / Variant</span>`;

    this.companionVariantsWrap = document.createElement('div');
    this.companionVariantsWrap.className = 'variant-swatch-row';
    this.companionVariantsWrap.id = 'companion-variants';

    const placeLbl = document.createElement('div');
    placeLbl.className = 'section-header';
    placeLbl.style.marginTop = '4px';
    placeLbl.innerHTML = `<span class="section-title">Placement</span>`;

    const placeGrid = document.createElement('div');
    placeGrid.className = 'placement-grid';
    placeGrid.id = 'companion-placements';

    const placements = this.data.companionPlacements.length > 0
      ? this.data.companionPlacements
      : (Object.keys(PLACEMENT_SHORT_LABELS) as CompanionPlacement[]).map((id) => ({
          id,
          label: PLACEMENT_SHORT_LABELS[id],
        }));

    for (const pl of placements) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `companion-place-${pl.id}`;
      btn.className = 'chip-btn';
      btn.textContent = PLACEMENT_SHORT_LABELS[pl.id] ?? pl.label;
      btn.addEventListener('click', () => {
        this.callbacks.onChangeCompanion({ placement: pl.id }, true);
      });
      this.companionPlacementBtns.set(pl.id, btn);
      placeGrid.appendChild(btn);
    }

    const compScaleRow = document.createElement('div');
    compScaleRow.className = 'slider-row';
    compScaleRow.style.marginTop = '4px';
    const csHdr = document.createElement('div');
    csHdr.className = 'slider-header';
    const csLbl = document.createElement('label');
    csLbl.className = 'slider-label';
    csLbl.htmlFor = 'companion-scale-slider';
    csLbl.textContent = 'Companion Scale';
    csLbl.title = 'Double-click to reset to 1.00×';
    this.companionScaleReadout = document.createElement('span');
    this.companionScaleReadout.className = 'slider-readout';
    csHdr.append(csLbl, this.companionScaleReadout);

    this.companionScaleSlider = document.createElement('input');
    this.companionScaleSlider.type = 'range';
    this.companionScaleSlider.id = 'companion-scale-slider';
    this.companionScaleSlider.className = 'studio-slider';
    this.companionScaleSlider.min = '0.6';
    this.companionScaleSlider.max = '1.6';
    this.companionScaleSlider.step = '0.05';
    this.companionScaleSlider.addEventListener('input', () => {
      const v = Number(this.companionScaleSlider.value);
      setSliderFill(this.companionScaleSlider);
      this.companionScaleReadout.textContent = `${v.toFixed(2)}×`;
      this.callbacks.onChangeCompanion({ scale: v }, false);
    });
    this.companionScaleSlider.addEventListener('change', () => {
      this.callbacks.onChangeCompanion({ scale: Number(this.companionScaleSlider.value) }, true);
    });
    csLbl.addEventListener('dblclick', () => {
      this.callbacks.onChangeCompanion({ scale: 1 }, true);
    });
    compScaleRow.append(csHdr, this.companionScaleSlider);

    this.companionOptionsWrap.append(
      varLbl,
      this.companionVariantsWrap,
      placeLbl,
      placeGrid,
      compScaleRow
    );

    this.companionsSubPane.append(compSec, this.companionOptionsWrap);

    pane.append(subSeg, this.heldSubPane, this.companionsSubPane);
    this.renderItemGrid();
    return pane;
  }

  private selectActiveHand(hand: ActiveHand): void {
    this.activeHand = hand;
    this.rightHandSlotBtn.classList.toggle('active', hand === 'right');
    this.leftHandSlotBtn.classList.toggle('active', hand === 'left');
    this.handOptionsTitle.textContent =
      hand === 'right' ? 'Right Hand (Main) Options' : 'Left Hand (Off-Hand) Options';
    if (this.lastState) {
      this.syncActiveHandControls(this.lastState);
    }
    this.highlightActiveItemInGrid();
  }

  private renderItemGrid(): void {
    const q = this.itemSearchQuery;
    const cat = this.activeItemCategory;
    const activeItemId = this.getActiveHandConfig()?.itemId ?? 'none';

    const filtered = this.data.items.filter((item) => {
      if (cat !== 'All' && item.category !== cat) return false;
      if (q) {
        const hay = `${item.name} ${item.id} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    this.itemCountLabel.textContent = `Minecraft Items (${filtered.length}/${this.data.items.length})`;
    this.itemGridEl.innerHTML = '';

    // Always show Empty Hand card when not searching
    if (!q) {
      const emptyBtn = document.createElement('button');
      emptyBtn.type = 'button';
      emptyBtn.id = 'item-card-none';
      emptyBtn.dataset.itemId = 'none';
      emptyBtn.className = `visual-item-card${activeItemId === 'none' ? ' active' : ''}`;
      emptyBtn.title = 'Unequip hand item';
      emptyBtn.innerHTML = `
        <div class="visual-item-empty-icon">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>
          </svg>
        </div>
        <span class="visual-item-name">Empty Hand</span>
      `;
      emptyBtn.addEventListener('click', () => {
        this.callbacks.onChangeHandItem(this.activeHand, { itemId: 'none' }, true);
      });
      this.itemGridEl.appendChild(emptyBtn);
    }

    for (const item of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `item-card-${item.id}`;
      btn.dataset.itemId = item.id;
      btn.className = `visual-item-card${activeItemId === item.id ? ' active' : ''}`;
      btn.title = `${item.name} (${item.category})`;

      const img = document.createElement('img');
      img.className = 'visual-item-thumb';
      img.src = this.data.getItemThumbnail(item.id);
      img.alt = item.name;
      img.loading = 'lazy';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'visual-item-name';
      nameSpan.textContent = item.name;

      btn.append(img, nameSpan);
      btn.addEventListener('click', () => {
        this.callbacks.onChangeHandItem(this.activeHand, { itemId: item.id }, true);
      });
      this.itemGridEl.appendChild(btn);
    }
  }

  private highlightActiveItemInGrid(): void {
    const activeItemId = this.getActiveHandConfig()?.itemId ?? 'none';
    this.itemGridEl.querySelectorAll<HTMLButtonElement>('.visual-item-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.itemId === activeItemId);
    });
  }

  private getActiveHandConfig(): HeldItemConfig | null {
    if (!this.lastState) return null;
    return this.activeHand === 'right' ? this.lastState.rightHand : this.lastState.leftHand;
  }

  private syncActiveHandControls(state: StudioState): void {
    const cfg = this.activeHand === 'right' ? state.rightHand : state.leftHand;
    this.handEnchantedToggle.classList.toggle('on', cfg.enchanted);
    this.handScaleSlider.value = String(cfg.scale);
    setSliderFill(this.handScaleSlider);
    this.handScaleReadout.textContent = `${cfg.scale.toFixed(2)}×`;
  }

  private renderHandSlotVisual(
    thumbWrap: HTMLElement,
    nameEl: HTMLElement,
    glintEl: HTMLElement,
    cfg: HeldItemConfig
  ): void {
    const meta = cfg.itemId !== 'none' ? this.itemById.get(cfg.itemId) : undefined;
    if (meta) {
      thumbWrap.innerHTML = '';
      const img = document.createElement('img');
      img.src = this.data.getItemThumbnail(meta.id);
      img.alt = meta.name;
      thumbWrap.appendChild(img);
      nameEl.textContent = meta.name;
      glintEl.style.display = cfg.enchanted ? 'inline' : 'none';
    } else {
      thumbWrap.innerHTML = `
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>
        </svg>
      `;
      nameEl.textContent = 'Empty Hand';
      glintEl.style.display = 'none';
    }
  }

  private rebuildCompanionVariants(type: CompanionType, activeVariant: string): void {
    this.renderedCompanionVariantType = type;
    this.companionVariantsWrap.innerHTML = '';
    this.companionVariantBtns.clear();

    if (type === 'none') return;
    const meta = this.companionByType.get(type);
    if (!meta) return;

    for (const v of meta.variants) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `companion-variant-${v.id}`;
      btn.className = `variant-pill${v.id === activeVariant ? ' active' : ''}`;
      btn.innerHTML = `<span class="variant-dot" style="background:${v.swatch};"></span><span>${v.name}</span>`;
      btn.addEventListener('click', () => {
        this.callbacks.onChangeCompanion({ variant: v.id }, true);
      });
      this.companionVariantBtns.set(v.id, btn);
      this.companionVariantsWrap.appendChild(btn);
    }
  }

  // =========================================================================
  // Tab 3: Poses (92+) + Joint Fine-Tuning
  // =========================================================================

  private buildPosesPane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'none';
    pane.style.flexDirection = 'column';
    pane.style.gap = '10px';

    const filterSec = document.createElement('div');
    filterSec.className = 'panel-section';

    const header = document.createElement('div');
    header.className = 'section-header';
    this.poseCountLabel = document.createElement('span');
    this.poseCountLabel.className = 'section-title';
    this.poseCountLabel.textContent = `Pose Library (${this.data.poses.length})`;

    const actionWrap = document.createElement('div');
    actionWrap.style.display = 'flex';
    actionWrap.style.gap = '6px';

    const randBtn = document.createElement('button');
    randBtn.type = 'button';
    randBtn.id = 'randomize-pose-btn';
    randBtn.className = 'section-action';
    randBtn.textContent = 'Random';
    randBtn.addEventListener('click', () => this.callbacks.onRandomizePose());

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.id = 'reset-pose-btn';
    resetBtn.className = 'section-action';
    resetBtn.textContent = 'Reset';
    resetBtn.addEventListener('click', () => this.callbacks.onResetPose());

    actionWrap.append(randBtn, resetBtn);
    header.append(this.poseCountLabel, actionWrap);

    // Auto-equip pose items & pets toggle
    const autoEquipRow = document.createElement('div');
    autoEquipRow.className = 'control-row';
    const autoEquipLbl = document.createElement('span');
    autoEquipLbl.className = 'control-label';
    autoEquipLbl.textContent = 'Auto-equip pose items & pets';
    autoEquipLbl.title =
      'When enabled, clicking Thumbnail or Companion poses automatically equips their signature items & pets';
    this.autoEquipToggleBtn = document.createElement('button');
    this.autoEquipToggleBtn.type = 'button';
    this.autoEquipToggleBtn.id = 'auto-equip-pose-toggle';
    this.autoEquipToggleBtn.className = 'toggle-switch on';
    this.autoEquipToggleBtn.addEventListener('click', () => {
      if (!this.lastState) return;
      this.callbacks.onToggleAutoEquipPoseExtras(!this.lastState.autoEquipPoseExtras);
    });
    autoEquipRow.append(autoEquipLbl, this.autoEquipToggleBtn);

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.id = 'pose-search';
    searchInput.className = 'text-input';
    searchInput.placeholder = `Search ${this.data.poses.length}+ poses...`;
    searchInput.addEventListener('input', () => {
      this.poseSearchQuery = searchInput.value.trim().toLowerCase();
      this.renderPoseGrid();
    });

    const catPills = document.createElement('div');
    catPills.className = 'category-pills';
    const cats: (PoseCategory | 'All')[] = ['All', ...this.data.poseCategories];
    for (const cat of cats) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `pose-cat-${slugify(cat)}`;
      btn.className = `cat-pill${cat === this.activePoseCategory ? ' active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        this.activePoseCategory = cat;
        for (const [c, b] of this.poseCategoryBtns.entries()) {
          b.classList.toggle('active', c === cat);
        }
        this.renderPoseGrid();
      });
      this.poseCategoryBtns.set(cat, btn);
      catPills.appendChild(btn);
    }

    this.poseGridEl = document.createElement('div');
    this.poseGridEl.className = 'pose-grid';
    this.poseGridEl.id = 'pose-grid';

    filterSec.append(header, autoEquipRow, searchInput, catPills, this.poseGridEl);

    // Collapsible Fine-Tune Joints Accordion
    const jointsSec = document.createElement('div');
    jointsSec.className = 'panel-section';

    const accHeader = document.createElement('button');
    accHeader.type = 'button';
    accHeader.id = 'joints-accordion-btn';
    accHeader.className = 'accordion-header';
    accHeader.innerHTML = `
      <span>Fine-Tune Joints</span>
      <svg class="accordion-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <polyline points="6 9 12 15 18 9"/>
      </svg>
    `;

    const accContent = document.createElement('div');
    accContent.className = 'accordion-content';
    accContent.id = 'joints-accordion-content';

    accHeader.addEventListener('click', () => {
      this.jointsAccordionOpen = !this.jointsAccordionOpen;
      accHeader.classList.toggle('open', this.jointsAccordionOpen);
      accContent.classList.toggle('open', this.jointsAccordionOpen);
    });

    const rootPosGroup = document.createElement('div');
    rootPosGroup.className = 'joint-group';
    rootPosGroup.innerHTML = `<div class="joint-group-title"><span>Elevation (Root Y)</span></div>`;
    const rootYRow = document.createElement('div');
    rootYRow.className = 'joint-axis-row';
    const rootYTag = document.createElement('span');
    rootYTag.className = 'axis-tag';
    rootYTag.textContent = 'Y';
    this.rootYSlider = document.createElement('input');
    this.rootYSlider.type = 'range';
    this.rootYSlider.id = 'joint-rootPos-y';
    this.rootYSlider.className = 'studio-slider';
    this.rootYSlider.min = '-0.6';
    this.rootYSlider.max = '0.8';
    this.rootYSlider.step = '0.02';
    this.rootYReadout = document.createElement('span');
    this.rootYReadout.className = 'slider-readout';
    this.rootYSlider.addEventListener('input', () => {
      const v = Number(this.rootYSlider.value);
      setSliderFill(this.rootYSlider);
      this.rootYReadout.textContent = v.toFixed(2);
      this.callbacks.onChangeJoint('rootPos', 'y', v, false);
    });
    this.rootYSlider.addEventListener('change', () => {
      this.callbacks.onChangeJoint('rootPos', 'y', Number(this.rootYSlider.value), true);
    });
    rootYTag.addEventListener('dblclick', () => {
      this.callbacks.onChangeJoint('rootPos', 'y', 0, true);
    });
    rootYRow.append(rootYTag, this.rootYSlider, this.rootYReadout);
    rootPosGroup.appendChild(rootYRow);
    accContent.appendChild(rootPosGroup);

    for (const jg of JOINT_GROUPS) {
      const grp = document.createElement('div');
      grp.className = 'joint-group';
      grp.innerHTML = `<div class="joint-group-title"><span>${jg.label}</span></div>`;

      for (const axis of ['x', 'y', 'z'] as const) {
        const row = document.createElement('div');
        row.className = 'joint-axis-row';

        const tag = document.createElement('span');
        tag.className = 'axis-tag';
        tag.textContent = axis.toUpperCase();
        tag.title = 'Double-click to reset to 0°';

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.id = `joint-${jg.key}-${axis}`;
        slider.className = 'studio-slider';
        slider.min = String(jg.min);
        slider.max = String(jg.max);
        slider.step = '1';

        const readout = document.createElement('span');
        readout.className = 'slider-readout';

        slider.addEventListener('input', () => {
          const v = Number(slider.value);
          setSliderFill(slider);
          readout.textContent = `${v}°`;
          this.callbacks.onChangeJoint(jg.key, axis, v, false);
        });
        slider.addEventListener('change', () => {
          this.callbacks.onChangeJoint(jg.key, axis, Number(slider.value), true);
        });
        tag.addEventListener('dblclick', () => {
          this.callbacks.onChangeJoint(jg.key, axis, 0, true);
        });

        this.jointSliders.set(`${jg.key}.${axis}`, { input: slider, readout });
        row.append(tag, slider, readout);
        grp.appendChild(row);
      }

      accContent.appendChild(grp);
    }

    jointsSec.append(accHeader, accContent);

    pane.append(filterSec, jointsSec);
    this.renderPoseGrid();
    return pane;
  }

  private renderPoseGrid(): void {
    const q = this.poseSearchQuery;
    const cat = this.activePoseCategory;
    const activeId = this.lastState?.poseId ?? '';

    const filtered = this.data.poses.filter((p) => {
      if (cat !== 'All' && p.category !== cat) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    this.poseCountLabel.textContent = `Pose Library (${filtered.length}/${this.data.poses.length})`;
    this.poseGridEl.innerHTML = '';

    for (const pose of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `pose-btn-${pose.id}`;
      btn.className = `pose-card${pose.id === activeId ? ' active' : ''}`;
      btn.title = pose.description;

      const hasCompanion = Boolean(
        pose.recommendedCompanion && pose.recommendedCompanion.type !== 'none'
      );
      const hasGear = Boolean(
        (pose.recommendedRightItem && pose.recommendedRightItem !== 'none') ||
          (pose.recommendedLeftItem && pose.recommendedLeftItem !== 'none')
      );

      let badgesHtml = '';
      if (hasCompanion || hasGear) {
        badgesHtml = '<span class="pose-badges">';
        if (hasCompanion) {
          badgesHtml += `<span class="pose-badge-chip" title="Includes companion mob"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg></span>`;
        }
        if (hasGear) {
          badgesHtml += `<span class="pose-badge-chip" title="Includes held item combo"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/></svg></span>`;
        }
        badgesHtml += '</span>';
      }

      btn.innerHTML = `
        <span class="pose-card-name">${pose.name}</span>
        <div class="pose-card-foot">
          <span class="pose-card-cat">${pose.category}</span>
          ${badgesHtml}
        </div>
      `;
      btn.addEventListener('click', () => this.callbacks.onSelectPose(pose.id));
      this.poseGridEl.appendChild(btn);
    }
  }

  // =========================================================================
  // Tab 4: 54+ Custom 3D Scenarios & Environment Controls
  // =========================================================================

  private buildScenesPane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'none';
    pane.style.flexDirection = 'column';
    pane.style.gap = '10px';

    // Prominent Studio Mode Switcher Card
    const modeCard = document.createElement('div');
    modeCard.className = 'studio-mode-card';

    const modeHdr = document.createElement('div');
    modeHdr.className = 'section-header';
    modeHdr.innerHTML = `<span class="section-title">Studio Render Mode</span>`;

    const modeSeg = document.createElement('div');
    modeSeg.className = 'segmented-control';

    this.sceneModeModelBtn = document.createElement('button');
    this.sceneModeModelBtn.type = 'button';
    this.sceneModeModelBtn.id = 'scene-mode-model';
    this.sceneModeModelBtn.className = 'seg-opt active';
    this.sceneModeModelBtn.textContent = 'Model Only';
    this.sceneModeModelBtn.addEventListener('click', () =>
      this.callbacks.onChangeRenderMode('model')
    );

    this.sceneModeWorldBtn = document.createElement('button');
    this.sceneModeWorldBtn.type = 'button';
    this.sceneModeWorldBtn.id = 'scene-mode-world';
    this.sceneModeWorldBtn.className = 'seg-opt';
    this.sceneModeWorldBtn.textContent = '3D Scene (16:9)';
    this.sceneModeWorldBtn.addEventListener('click', () =>
      this.callbacks.onChangeRenderMode('scene')
    );

    modeSeg.append(this.sceneModeModelBtn, this.sceneModeWorldBtn);

    this.sceneModeSubEl = document.createElement('div');
    this.sceneModeSubEl.className = 'studio-mode-sub';
    this.sceneModeSubEl.textContent =
      'Click any 3D scenario below to step into a full 16:9 Minecraft world.';

    modeCard.append(modeHdr, modeSeg, this.sceneModeSubEl);

    // 54+ 3D Scenarios Browser
    const browserSec = document.createElement('div');
    browserSec.className = 'panel-section';

    const hdr = document.createElement('div');
    hdr.className = 'section-header';
    this.sceneCountLabel = document.createElement('span');
    this.sceneCountLabel.className = 'section-title';
    this.sceneCountLabel.textContent = `3D Scenarios (${this.data.scenes.length})`;
    hdr.appendChild(this.sceneCountLabel);

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.id = 'scene-search';
    searchInput.className = 'text-input';
    searchInput.placeholder = `Search ${this.data.scenes.length}+ scenes (hill, pond, nether...)`;
    searchInput.addEventListener('input', () => {
      this.sceneSearchQuery = searchInput.value.trim().toLowerCase();
      this.renderSceneGrid();
    });

    const catPills = document.createElement('div');
    catPills.className = 'category-pills';
    const sceneCats: (SceneCategory | 'All')[] = ['All', ...this.data.sceneCategories];
    for (const cat of sceneCats) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `scene-cat-${slugify(cat)}`;
      btn.className = `cat-pill${cat === this.activeSceneCategory ? ' active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        this.activeSceneCategory = cat;
        for (const [c, b] of this.sceneCatBtns.entries()) {
          b.classList.toggle('active', c === cat);
        }
        this.renderSceneGrid();
      });
      this.sceneCatBtns.set(cat, btn);
      catPills.appendChild(btn);
    }

    this.sceneGridEl = document.createElement('div');
    this.sceneGridEl.className = 'scene-grid';
    this.sceneGridEl.id = 'scene-grid';

    browserSec.append(hdr, searchInput, catPills, this.sceneGridEl);

    // Scene Environment Controls
    const envSec = document.createElement('div');
    envSec.className = 'panel-section';

    const envHdr = document.createElement('div');
    envHdr.className = 'section-header';
    envHdr.innerHTML = `<span class="section-title">Scene Environment</span>`;
    const resetFramingBtn = document.createElement('button');
    resetFramingBtn.type = 'button';
    resetFramingBtn.id = 'scene-reset-framing-btn';
    resetFramingBtn.className = 'section-action';
    resetFramingBtn.textContent = 'Reset Framing';
    resetFramingBtn.addEventListener('click', () => this.callbacks.onResetSceneFraming());
    envHdr.appendChild(resetFramingBtn);

    // Apply Scene Camera & Lighting toggle
    const applyRow = document.createElement('div');
    applyRow.className = 'control-row';
    const applyLbl = document.createElement('span');
    applyLbl.className = 'control-label';
    applyLbl.textContent = 'Apply Scene Camera & Lighting';
    this.sceneApplyFramingToggle = document.createElement('button');
    this.sceneApplyFramingToggle.type = 'button';
    this.sceneApplyFramingToggle.id = 'scene-apply-framing-toggle';
    this.sceneApplyFramingToggle.className = 'toggle-switch on';
    this.sceneApplyFramingToggle.addEventListener('click', () => {
      if (!this.lastState) return;
      this.callbacks.onChangeSceneEnv(
        { applySceneFraming: !this.lastState.sceneEnv.applySceneFraming },
        true
      );
    });
    applyRow.append(applyLbl, this.sceneApplyFramingToggle);

    // Sky Mood pills
    const skyLbl = document.createElement('div');
    skyLbl.className = 'control-label';
    skyLbl.textContent = 'Sky Mood / Time of Day';
    const skyPills = document.createElement('div');
    skyPills.className = 'category-pills';
    for (const mood of SKY_MOOD_OPTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `scene-sky-${mood.id}`;
      btn.className = 'cat-pill';
      btn.textContent = mood.label;
      btn.addEventListener('click', () => {
        this.callbacks.onChangeSceneEnv({ skyMood: mood.id }, true);
      });
      this.sceneSkyBtns.set(mood.id, btn);
      skyPills.appendChild(btn);
    }

    // Fog Density slider
    const fogRow = document.createElement('div');
    fogRow.className = 'slider-row';
    const fogHdr = document.createElement('div');
    fogHdr.className = 'slider-header';
    const fogLbl = document.createElement('label');
    fogLbl.className = 'slider-label';
    fogLbl.htmlFor = 'scene-fog-density';
    fogLbl.textContent = 'Atmospheric Fog';
    fogLbl.title = 'Double-click to reset';
    this.sceneFogDensityReadout = document.createElement('span');
    this.sceneFogDensityReadout.className = 'slider-readout';
    fogHdr.append(fogLbl, this.sceneFogDensityReadout);

    this.sceneFogDensitySlider = document.createElement('input');
    this.sceneFogDensitySlider.type = 'range';
    this.sceneFogDensitySlider.id = 'scene-fog-density';
    this.sceneFogDensitySlider.className = 'studio-slider';
    this.sceneFogDensitySlider.min = '0';
    this.sceneFogDensitySlider.max = '1';
    this.sceneFogDensitySlider.step = '0.02';
    this.sceneFogDensitySlider.addEventListener('input', () => {
      const v = Number(this.sceneFogDensitySlider.value);
      setSliderFill(this.sceneFogDensitySlider);
      this.sceneFogDensityReadout.textContent = `${Math.round(v * 100)}%`;
      this.callbacks.onChangeSceneEnv({ fogDensity: v }, false);
    });
    this.sceneFogDensitySlider.addEventListener('change', () => {
      this.callbacks.onChangeSceneEnv(
        { fogDensity: Number(this.sceneFogDensitySlider.value) },
        true
      );
    });
    fogLbl.addEventListener('dblclick', () => {
      this.callbacks.onChangeSceneEnv({ fogDensity: 0.35 }, true);
    });
    fogRow.append(fogHdr, this.sceneFogDensitySlider);

    // Fog Color picker
    const fogColorRow = document.createElement('div');
    fogColorRow.className = 'control-row';
    const fogColorLbl = document.createElement('span');
    fogColorLbl.className = 'control-label';
    fogColorLbl.textContent = 'Fog Tint Color';
    const fogColorWrap = document.createElement('label');
    fogColorWrap.className = 'color-control';
    this.sceneFogColorInput = document.createElement('input');
    this.sceneFogColorInput.type = 'color';
    this.sceneFogColorInput.id = 'scene-fog-color';
    this.sceneFogColorInput.className = 'color-swatch-input';
    this.sceneFogColorInput.addEventListener('input', () => {
      this.sceneFogColorHex.textContent = this.sceneFogColorInput.value.toUpperCase();
      this.callbacks.onChangeSceneEnv({ fogColor: this.sceneFogColorInput.value }, false);
    });
    this.sceneFogColorInput.addEventListener('change', () => {
      this.callbacks.onChangeSceneEnv({ fogColor: this.sceneFogColorInput.value }, true);
    });
    this.sceneFogColorHex = document.createElement('span');
    this.sceneFogColorHex.className = 'color-hex-label';
    fogColorWrap.append(this.sceneFogColorInput, this.sceneFogColorHex);
    fogColorRow.append(fogColorLbl, fogColorWrap);

    // Voxel Clouds, Sun/Moon Disc, Water Shimmer toggles
    const makeEnvToggle = (id: string, label: string, onClick: () => void) => {
      const row = document.createElement('div');
      row.className = 'control-row';
      const lbl = document.createElement('span');
      lbl.className = 'control-label';
      lbl.textContent = label;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = id;
      btn.className = 'toggle-switch';
      btn.addEventListener('click', onClick);
      row.append(lbl, btn);
      return { row, btn };
    };

    const clouds = makeEnvToggle('scene-clouds-toggle', 'Voxel Clouds', () => {
      if (!this.lastState) return;
      this.callbacks.onChangeSceneEnv(
        { cloudsEnabled: !this.lastState.sceneEnv.cloudsEnabled },
        true
      );
    });
    this.sceneCloudsToggle = clouds.btn;

    const sun = makeEnvToggle('scene-sun-toggle', 'Sun / Moon Disc', () => {
      if (!this.lastState) return;
      this.callbacks.onChangeSceneEnv(
        { sunVisible: !this.lastState.sceneEnv.sunVisible },
        true
      );
    });
    this.sceneSunToggle = sun.btn;

    const water = makeEnvToggle('scene-water-toggle', 'Water Shimmer', () => {
      if (!this.lastState) return;
      this.callbacks.onChangeSceneEnv(
        { waterShimmer: !this.lastState.sceneEnv.waterShimmer },
        true
      );
    });
    this.sceneWaterToggle = water.btn;

    // Player Height Offset slider
    const offRow = document.createElement('div');
    offRow.className = 'slider-row';
    const offHdr = document.createElement('div');
    offHdr.className = 'slider-header';
    const offLbl = document.createElement('label');
    offLbl.className = 'slider-label';
    offLbl.htmlFor = 'scene-player-offset-y';
    offLbl.textContent = 'Player Height Offset';
    offLbl.title = 'Double-click to reset to 0.00m';
    this.sceneOffsetYReadout = document.createElement('span');
    this.sceneOffsetYReadout.className = 'slider-readout';
    offHdr.append(offLbl, this.sceneOffsetYReadout);

    this.sceneOffsetYSlider = document.createElement('input');
    this.sceneOffsetYSlider.type = 'range';
    this.sceneOffsetYSlider.id = 'scene-player-offset-y';
    this.sceneOffsetYSlider.className = 'studio-slider';
    this.sceneOffsetYSlider.min = '-0.5';
    this.sceneOffsetYSlider.max = '1.5';
    this.sceneOffsetYSlider.step = '0.02';
    this.sceneOffsetYSlider.addEventListener('input', () => {
      const v = Number(this.sceneOffsetYSlider.value);
      setSliderFill(this.sceneOffsetYSlider);
      this.sceneOffsetYReadout.textContent = `${v >= 0 ? '+' : ''}${v.toFixed(2)}m`;
      this.callbacks.onChangeSceneEnv({ playerOffsetY: v }, false);
    });
    this.sceneOffsetYSlider.addEventListener('change', () => {
      this.callbacks.onChangeSceneEnv(
        { playerOffsetY: Number(this.sceneOffsetYSlider.value) },
        true
      );
    });
    offLbl.addEventListener('dblclick', () => {
      this.callbacks.onChangeSceneEnv({ playerOffsetY: 0 }, true);
    });
    offRow.append(offHdr, this.sceneOffsetYSlider);

    envSec.append(
      envHdr,
      applyRow,
      skyLbl,
      skyPills,
      fogRow,
      fogColorRow,
      clouds.row,
      sun.row,
      water.row,
      offRow
    );

    pane.append(modeCard, browserSec, envSec);
    this.renderSceneGrid();
    return pane;
  }

  private renderSceneGrid(): void {
    const q = this.sceneSearchQuery;
    const cat = this.activeSceneCategory;
    const activeSceneId = this.lastState?.sceneEnv.sceneId ?? 'above-the-hill';
    const inSceneMode = this.lastState?.renderMode === 'scene';

    const filtered = this.data.scenes.filter((s) => {
      if (cat !== 'All' && s.category !== cat) return false;
      if (q) {
        const hay = `${s.name} ${s.id} ${s.category} ${s.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    this.sceneCountLabel.textContent = `3D Scenarios (${filtered.length}/${this.data.scenes.length})`;
    this.sceneGridEl.innerHTML = '';

    for (const scene of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `scene-card-${scene.id}`;
      btn.dataset.sceneId = scene.id;
      const isSelected = inSceneMode && scene.id === activeSceneId;
      btn.className = `scene-card${isSelected ? ' active' : ''}`;
      btn.title = scene.description;

      const swatch = document.createElement('div');
      swatch.className = 'scene-swatch-bar';
      swatch.style.background = `linear-gradient(135deg, ${scene.swatch[0]} 0%, ${scene.swatch[1]} 100%)`;

      const body = document.createElement('div');
      body.className = 'scene-card-body';
      body.innerHTML = `
        <span class="scene-card-name">${scene.name}</span>
        <span class="scene-card-cat">${scene.category}</span>
      `;

      btn.append(swatch, body);
      btn.addEventListener('click', () => this.callbacks.onSelectScene(scene.id));
      this.sceneGridEl.appendChild(btn);
    }
  }

  // =========================================================================
  // Tab 5: Camera Angles (22+) & Turntable
  // =========================================================================

  private buildAnglesPane(): HTMLElement {
    const pane = document.createElement('div');
    pane.style.display = 'none';
    pane.style.flexDirection = 'column';
    pane.style.gap = '12px';

    // Camera Presets with category filter
    const presetSec = document.createElement('div');
    presetSec.className = 'panel-section';
    presetSec.innerHTML = `<div class="section-header"><span class="section-title">Camera Presets (${this.data.cameraPresets.length})</span></div>`;

    const catPills = document.createElement('div');
    catPills.className = 'category-pills';
    for (const cat of ANGLE_CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `angle-cat-${slugify(cat)}`;
      btn.className = `cat-pill${cat === this.activeAngleCategory ? ' active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        this.activeAngleCategory = cat;
        for (const [c, b] of this.angleCatBtns.entries()) {
          b.classList.toggle('active', c === cat);
        }
        this.renderAngleGrid();
      });
      this.angleCatBtns.set(cat, btn);
      catPills.appendChild(btn);
    }

    this.cameraPresetGridEl = document.createElement('div');
    this.cameraPresetGridEl.className = 'preset-grid-2';
    this.cameraPresetGridEl.id = 'camera-preset-grid';

    presetSec.append(catPills, this.cameraPresetGridEl);

    // Lens & Framing sliders
    const lensSec = document.createElement('div');
    lensSec.className = 'panel-section';
    lensSec.innerHTML = `<div class="section-header"><span class="section-title">Lens & Rule-of-Thirds Framing</span></div>`;

    const projSeg = document.createElement('div');
    projSeg.className = 'segmented-control';
    this.projPerspBtn = document.createElement('button');
    this.projPerspBtn.type = 'button';
    this.projPerspBtn.id = 'cam-proj-persp';
    this.projPerspBtn.className = 'seg-opt';
    this.projPerspBtn.textContent = 'Perspective';
    this.projPerspBtn.addEventListener('click', () =>
      this.callbacks.onChangeCamera({ orthographic: false }, true)
    );

    this.projOrthoBtn = document.createElement('button');
    this.projOrthoBtn.type = 'button';
    this.projOrthoBtn.id = 'cam-proj-ortho';
    this.projOrthoBtn.className = 'seg-opt';
    this.projOrthoBtn.textContent = 'Orthographic';
    this.projOrthoBtn.addEventListener('click', () =>
      this.callbacks.onChangeCamera({ orthographic: true }, true)
    );
    projSeg.append(this.projPerspBtn, this.projOrthoBtn);
    lensSec.appendChild(projSeg);

    const makeCamSlider = (
      id: string,
      label: string,
      min: number,
      max: number,
      step: number,
      key: keyof CameraState,
      format: (v: number) => string,
      resetVal: number
    ) => {
      const row = document.createElement('div');
      row.className = 'slider-row';
      const hdr = document.createElement('div');
      hdr.className = 'slider-header';
      const lbl = document.createElement('label');
      lbl.className = 'slider-label';
      lbl.htmlFor = id;
      lbl.textContent = label;
      lbl.title = 'Double-click to reset';
      const readout = document.createElement('span');
      readout.className = 'slider-readout';
      hdr.append(lbl, readout);

      const input = document.createElement('input');
      input.type = 'range';
      input.id = id;
      input.className = 'studio-slider';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);

      input.addEventListener('input', () => {
        const v = Number(input.value);
        setSliderFill(input);
        readout.textContent = format(v);
        this.callbacks.onChangeCamera({ [key]: v }, false);
      });
      input.addEventListener('change', () => {
        this.callbacks.onChangeCamera({ [key]: Number(input.value) }, true);
      });
      lbl.addEventListener('dblclick', () => {
        this.callbacks.onChangeCamera({ [key]: resetVal }, true);
      });

      row.append(hdr, input);
      lensSec.appendChild(row);
      return { input, readout };
    };

    const targetX = makeCamSlider(
      'cam-target-x-slider',
      'Horizontal Framing (Target X)',
      -1.8,
      1.8,
      0.02,
      'targetX',
      (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}m`,
      0
    );
    this.camTargetXSlider = targetX.input;
    this.camTargetXReadout = targetX.readout;

    const fov = makeCamSlider(
      'cam-fov-slider',
      'Field of View',
      16,
      75,
      1,
      'fov',
      (v) => `${Math.round(v)}°`,
      34
    );
    this.camFovSlider = fov.input;
    this.camFovReadout = fov.readout;

    const roll = makeCamSlider(
      'cam-roll-slider',
      'Roll / Dutch Tilt',
      -45,
      45,
      1,
      'roll',
      (v) => `${Math.round(v)}°`,
      0
    );
    this.camRollSlider = roll.input;
    this.camRollReadout = roll.readout;

    const azim = makeCamSlider(
      'cam-azimuth-slider',
      'Orbit Angle',
      -180,
      180,
      1,
      'azimuth',
      (v) => `${Math.round(v)}°`,
      22
    );
    this.camAzimSlider = azim.input;
    this.camAzimReadout = azim.readout;

    const elev = makeCamSlider(
      'cam-elevation-slider',
      'Elevation',
      -35,
      65,
      1,
      'elevation',
      (v) => `${Math.round(v)}°`,
      8
    );
    this.camElevSlider = elev.input;
    this.camElevReadout = elev.readout;

    const dist = makeCamSlider(
      'cam-distance-slider',
      'Camera Distance',
      1.3,
      8.5,
      0.05,
      'distance',
      (v) => `${v.toFixed(2)}m`,
      4.15
    );
    this.camDistSlider = dist.input;
    this.camDistReadout = dist.readout;

    const targetY = makeCamSlider(
      'cam-target-y-slider',
      'Target Height',
      0.3,
      1.85,
      0.02,
      'targetY',
      (v) => `${v.toFixed(2)}m`,
      1.0
    );
    this.camTargetYSlider = targetY.input;
    this.camTargetYReadout = targetY.readout;

    // Turntable Section
    const turnSec = document.createElement('div');
    turnSec.className = 'panel-section';
    turnSec.innerHTML = `<div class="section-header"><span class="section-title">Auto-Turntable</span></div>`;

    const ttRow = document.createElement('div');
    ttRow.className = 'control-row';
    const ttLabel = document.createElement('span');
    ttLabel.className = 'control-label';
    ttLabel.textContent = '360° Turntable Spin';
    this.turntableToggleBtn = document.createElement('button');
    this.turntableToggleBtn.type = 'button';
    this.turntableToggleBtn.id = 'turntable-toggle';
    this.turntableToggleBtn.className = 'toggle-switch';
    this.turntableToggleBtn.addEventListener('click', () => {
      if (!this.lastState) return;
      this.callbacks.onChangeTurntable(!this.lastState.turntable, this.lastState.turntableSpeed);
    });
    ttRow.append(ttLabel, this.turntableToggleBtn);

    const speedRow = document.createElement('div');
    speedRow.className = 'slider-row';
    const speedHdr = document.createElement('div');
    speedHdr.className = 'slider-header';
    const speedLbl = document.createElement('label');
    speedLbl.className = 'slider-label';
    speedLbl.htmlFor = 'turntable-speed-slider';
    speedLbl.textContent = 'Spin Speed';
    this.turntableSpeedReadout = document.createElement('span');
    this.turntableSpeedReadout.className = 'slider-readout';
    speedHdr.append(speedLbl, this.turntableSpeedReadout);

    this.turntableSpeedSlider = document.createElement('input');
    this.turntableSpeedSlider.type = 'range';
    this.turntableSpeedSlider.id = 'turntable-speed-slider';
    this.turntableSpeedSlider.className = 'studio-slider';
    this.turntableSpeedSlider.min = '-2';
    this.turntableSpeedSlider.max = '2';
    this.turntableSpeedSlider.step = '0.05';
    this.turntableSpeedSlider.addEventListener('input', () => {
      const v = Number(this.turntableSpeedSlider.value);
      setSliderFill(this.turntableSpeedSlider);
      this.turntableSpeedReadout.textContent = `${v.toFixed(2)}×`;
      this.callbacks.onChangeTurntable(this.lastState?.turntable ?? true, v);
    });
    speedRow.append(speedHdr, this.turntableSpeedSlider);

    turnSec.append(ttRow, speedRow);

    pane.append(presetSec, lensSec, turnSec);
    this.renderAngleGrid();
    return pane;
  }

  private renderAngleGrid(): void {
    const cat = this.activeAngleCategory;
    // Order Thumbnail 16:9 first when viewing All
    const sorted = [...this.data.cameraPresets].sort((a, b) => {
      const aThumb = a.category === 'Thumbnail 16:9' ? 0 : 1;
      const bThumb = b.category === 'Thumbnail 16:9' ? 0 : 1;
      return aThumb - bThumb;
    });

    const filtered = cat === 'All' ? sorted : sorted.filter((p) => p.category === cat);
    this.cameraPresetGridEl.innerHTML = '';
    this.cameraPresetBtns.clear();

    for (const preset of filtered) {
      const card = document.createElement('button');
      card.type = 'button';
      card.id = `camera-preset-${preset.id}`;
      card.className = 'angle-card';
      card.innerHTML = `
        <span class="angle-card-name">${preset.name}</span>
        <span class="angle-card-cat">${preset.category}</span>
      `;
      card.addEventListener('click', () => this.callbacks.onSelectCameraPreset(preset));
      this.cameraPresetBtns.set(preset.id, card);
      this.cameraPresetGridEl.appendChild(card);
    }

    if (this.lastState) {
      this.syncCameraPresetHighlights(this.lastState.camera);
    }
  }

  private syncCameraPresetHighlights(cam: CameraState): void {
    const normAz = ((((cam.azimuth + 180) % 360) + 360) % 360) - 180;
    const camTx = cam.targetX ?? 0;
    for (const preset of this.data.cameraPresets) {
      const btn = this.cameraPresetBtns.get(preset.id);
      if (!btn) continue;
      const pc = preset.camera;
      const close =
        Math.abs(normAz - pc.azimuth) < 3 &&
        Math.abs(cam.elevation - pc.elevation) < 3 &&
        Math.abs(cam.distance - pc.distance) < 0.2 &&
        Math.abs(cam.roll - pc.roll) < 2 &&
        Math.abs(camTx - (pc.targetX ?? 0)) < 0.1;
      btn.classList.toggle('active', close);
    }
  }

  // =========================================================================
  // Sync State to DOM
  // =========================================================================

  public sync(state: StudioState): void {
    const prevPoseId = this.lastState?.poseId;
    const prevSceneId = this.lastState?.sceneEnv.sceneId;
    const prevRenderMode = this.lastState?.renderMode;
    this.lastState = state;

    // 1. Skin & Rig
    for (const [id, btn] of this.skinCards.entries()) {
      btn.classList.toggle('active', !state.customSkinDataUrl && state.skinId === id);
    }
    for (const [m, btn] of this.modelBtns.entries()) {
      btn.classList.toggle('active', state.skinModel === m);
    }
    for (const [o, btn] of this.outerBtns.entries()) {
      btn.classList.toggle('active', state.outerLayerMode === o);
    }
    for (const [l, btn] of this.limbBtns.entries()) {
      btn.classList.toggle('active', state.limbBendStyle === l);
    }
    this.capeToggleBtn.classList.toggle('on', state.capeEnabled);
    this.capeColorRow.style.display = state.capeEnabled ? 'flex' : 'none';
    this.capeColorInput.value = state.capeColor;
    this.capeColorHex.textContent = state.capeColor.toUpperCase();

    // 2. Dual-Hand Items & Companions
    const hasAnyItem =
      state.rightHand.itemId !== 'none' || state.leftHand.itemId !== 'none';
    this.heldSubDot.classList.toggle('visible', hasAnyItem);
    this.companionsSubDot.classList.toggle('visible', state.companion.type !== 'none');

    this.renderHandSlotVisual(
      this.rightHandThumbWrap,
      this.rightHandNameEl,
      this.rightHandGlintTag,
      state.rightHand
    );
    this.renderHandSlotVisual(
      this.leftHandThumbWrap,
      this.leftHandNameEl,
      this.leftHandGlintTag,
      state.leftHand
    );
    this.syncActiveHandControls(state);
    this.highlightActiveItemInGrid();

    // Companions
    for (const [type, btn] of this.companionCards.entries()) {
      btn.classList.toggle('active', state.companion.type === type);
    }
    const compActive = state.companion.type !== 'none';
    this.companionOptionsWrap.style.display = compActive ? 'flex' : 'none';
    if (compActive) {
      if (this.renderedCompanionVariantType !== state.companion.type) {
        this.rebuildCompanionVariants(state.companion.type, state.companion.variant);
      } else {
        for (const [vid, btn] of this.companionVariantBtns.entries()) {
          btn.classList.toggle('active', state.companion.variant === vid);
        }
      }
      for (const [pid, btn] of this.companionPlacementBtns.entries()) {
        btn.classList.toggle('active', state.companion.placement === pid);
      }
      this.companionScaleSlider.value = String(state.companion.scale);
      setSliderFill(this.companionScaleSlider);
      this.companionScaleReadout.textContent = `${state.companion.scale.toFixed(2)}×`;
    } else {
      this.renderedCompanionVariantType = 'none';
    }

    // 3. Poses
    this.autoEquipToggleBtn.classList.toggle('on', state.autoEquipPoseExtras);
    if (prevPoseId !== state.poseId) {
      this.poseGridEl.querySelectorAll<HTMLButtonElement>('.pose-card').forEach((card) => {
        card.classList.toggle('active', card.id === `pose-btn-${state.poseId}`);
      });
    }

    this.rootYSlider.value = String(state.customJoints.rootPos.y);
    setSliderFill(this.rootYSlider);
    this.rootYReadout.textContent = state.customJoints.rootPos.y.toFixed(2);

    for (const jg of JOINT_GROUPS) {
      const vec = state.customJoints[jg.key];
      for (const axis of ['x', 'y', 'z'] as const) {
        const entry = this.jointSliders.get(`${jg.key}.${axis}`);
        if (entry) {
          const val = Math.round(vec[axis]);
          entry.input.value = String(val);
          setSliderFill(entry.input);
          entry.readout.textContent = `${val}°`;
        }
      }
    }

    // 4. 3D Scenes
    const isScene = state.renderMode === 'scene';
    this.sceneModeModelBtn.classList.toggle('active', !isScene);
    this.sceneModeWorldBtn.classList.toggle('active', isScene);
    const activeScene = this.data.scenes.find((s) => s.id === state.sceneEnv.sceneId);
    this.sceneModeSubEl.textContent = isScene
      ? `Active World: ${activeScene?.name ?? state.sceneEnv.sceneId} — 360° orbitable 3D scene.`
      : 'Model Cutout mode. Click any scenario below to launch a 16:9 3D world.';

    if (prevSceneId !== state.sceneEnv.sceneId || prevRenderMode !== state.renderMode) {
      this.sceneGridEl.querySelectorAll<HTMLButtonElement>('.scene-card').forEach((card) => {
        card.classList.toggle(
          'active',
          isScene && card.dataset.sceneId === state.sceneEnv.sceneId
        );
      });
    }

    this.sceneApplyFramingToggle.classList.toggle('on', state.sceneEnv.applySceneFraming);
    for (const [mood, btn] of this.sceneSkyBtns.entries()) {
      btn.classList.toggle('active', state.sceneEnv.skyMood === mood);
    }
    this.sceneFogDensitySlider.value = String(state.sceneEnv.fogDensity);
    setSliderFill(this.sceneFogDensitySlider);
    this.sceneFogDensityReadout.textContent = `${Math.round(state.sceneEnv.fogDensity * 100)}%`;

    this.sceneFogColorInput.value = state.sceneEnv.fogColor;
    this.sceneFogColorHex.textContent = state.sceneEnv.fogColor.toUpperCase();

    this.sceneCloudsToggle.classList.toggle('on', state.sceneEnv.cloudsEnabled);
    this.sceneSunToggle.classList.toggle('on', state.sceneEnv.sunVisible);
    this.sceneWaterToggle.classList.toggle('on', state.sceneEnv.waterShimmer);

    this.sceneOffsetYSlider.value = String(state.sceneEnv.playerOffsetY);
    setSliderFill(this.sceneOffsetYSlider);
    this.sceneOffsetYReadout.textContent = `${
      state.sceneEnv.playerOffsetY >= 0 ? '+' : ''
    }${state.sceneEnv.playerOffsetY.toFixed(2)}m`;

    // 5. Camera & Turntable
    const cam = state.camera;
    this.projPerspBtn.classList.toggle('active', !cam.orthographic);
    this.projOrthoBtn.classList.toggle('active', cam.orthographic);

    const tx = cam.targetX ?? 0;
    this.camTargetXSlider.value = String(tx.toFixed(2));
    setSliderFill(this.camTargetXSlider);
    this.camTargetXReadout.textContent = `${tx >= 0 ? '+' : ''}${tx.toFixed(2)}m`;

    this.camFovSlider.value = String(Math.round(cam.fov));
    setSliderFill(this.camFovSlider);
    this.camFovReadout.textContent = `${Math.round(cam.fov)}°`;

    this.camRollSlider.value = String(Math.round(cam.roll));
    setSliderFill(this.camRollSlider);
    this.camRollReadout.textContent = `${Math.round(cam.roll)}°`;

    const normAz = ((((cam.azimuth + 180) % 360) + 360) % 360) - 180;
    this.camAzimSlider.value = String(Math.round(normAz));
    setSliderFill(this.camAzimSlider);
    this.camAzimReadout.textContent = `${Math.round(normAz)}°`;

    this.camElevSlider.value = String(Math.round(cam.elevation));
    setSliderFill(this.camElevSlider);
    this.camElevReadout.textContent = `${Math.round(cam.elevation)}°`;

    this.camDistSlider.value = String(cam.distance.toFixed(2));
    setSliderFill(this.camDistSlider);
    this.camDistReadout.textContent = `${cam.distance.toFixed(2)}m`;

    this.camTargetYSlider.value = String(cam.targetY.toFixed(2));
    setSliderFill(this.camTargetYSlider);
    this.camTargetYReadout.textContent = `${cam.targetY.toFixed(2)}m`;

    this.syncCameraPresetHighlights(cam);

    this.turntableToggleBtn.classList.toggle('on', state.turntable);
    this.turntableSpeedSlider.value = String(state.turntableSpeed);
    setSliderFill(this.turntableSpeedSlider);
    this.turntableSpeedReadout.textContent = `${state.turntableSpeed.toFixed(2)}×`;
  }
}
