export type RenderMode = 'model' | 'scene';

export type SkinModelType = 'classic' | 'slim';

export type OuterLayerMode = 'extruded' | 'standard' | 'off';

export type LimbBendStyle = 'smooth' | 'blocky';

export type ShadingStyle = 'painterly' | 'cel' | 'realistic';

export type StudioMode = '3d' | 'photo';

export type ItemCategory =
  | 'Swords'
  | 'Tools'
  | 'Combat'
  | 'Light & Tech'
  | 'Food & Potions'
  | 'Blocks & Loot';

/** Item identifier for either hand; `'none'` represents an empty hand. */
export type HandItemId = string;

/** @deprecated Use `HandItemId` instead. */
export type HeldItemType = HandItemId;

export interface MinecraftItemMeta {
  id: HandItemId;
  name: string;
  category: ItemCategory;
  emissive?: boolean;
  accent: string;
}

export interface HeldItemConfig {
  itemId: HandItemId;
  enchanted: boolean;
  scale: number;
}

export type CompanionType =
  | 'none'
  | 'parrot'
  | 'wolf'
  | 'cat'
  | 'axolotl'
  | 'allay'
  | 'bee'
  | 'fox'
  | 'creeper'
  | 'slime'
  | 'pig';

export type CompanionPlacement =
  | 'left-shoulder'
  | 'right-shoulder'
  | 'head'
  | 'lap'
  | 'left-ground'
  | 'right-ground'
  | 'hover-left'
  | 'hover-right'
  | 'behind';

export interface CompanionVariant {
  id: string;
  name: string;
  swatch: string;
}

export interface CompanionMeta {
  type: Exclude<CompanionType, 'none'>;
  name: string;
  defaultVariant: string;
  defaultPlacement: CompanionPlacement;
  variants: CompanionVariant[];
}

export interface CompanionConfig {
  type: CompanionType;
  variant: string;
  placement: CompanionPlacement;
  scale: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Articulated Minecraft rig joint transforms.
 * All rotation values (rootRot, head, torso, limbs) are in degrees.
 * rootPos is in world units (character total height ≈ 2.0 units, feet at y = 0).
 */
export interface PoseJoints {
  rootPos: Vec3;
  rootRot: Vec3;
  head: Vec3;
  torso: Vec3;
  leftArmUpper: Vec3;
  leftArmLower: Vec3;
  rightArmUpper: Vec3;
  rightArmLower: Vec3;
  leftLegUpper: Vec3;
  leftLegLower: Vec3;
  rightLegUpper: Vec3;
  rightLegLower: Vec3;
}

export type PoseCategory =
  | 'Thumbnail'
  | 'Companion'
  | 'Heroic'
  | 'Combat'
  | 'Athletic'
  | 'Chill'
  | 'Cinematic'
  | 'Portrait';

export interface PoseDefinition {
  id: string;
  name: string;
  category: PoseCategory;
  description: string;
  joints: PoseJoints;
  recommendedCompanion?: CompanionConfig;
  recommendedRightItem?: HandItemId;
  recommendedLeftItem?: HandItemId;
  recommendedCamera?: Partial<CameraState>;
}

/**
 * Orbit camera state around the character.
 * azimuth, elevation, fov, and roll are in degrees.
 * distance, targetY, and optional targetX are in world units.
 * targetX enables effortless YouTube Thumbnail Rule-of-Thirds left/right character offset.
 */
export interface CameraState {
  azimuth: number;
  elevation: number;
  distance: number;
  targetY: number;
  fov: number;
  orthographic: boolean;
  roll: number;
  targetX?: number;
}

export interface CameraPreset {
  id: string;
  name: string;
  category: 'Thumbnail 16:9' | 'Full Body' | 'Action' | 'Portrait';
  camera: CameraState;
}

export type SceneCategory =
  | 'Overworld'
  | 'Water & Fishing'
  | 'Villages & Builds'
  | 'Caves & Underground'
  | 'Nether & End'
  | 'Thumbnail Setpieces'
  | 'Fantasy & Seasons';

export type SkyMood =
  | 'auto'
  | 'day'
  | 'golden-sunrise'
  | 'sunset'
  | 'twilight'
  | 'night'
  | 'storm'
  | 'nether'
  | 'end'
  | 'cherry';

export interface ScenePreset {
  id: string;
  name: string;
  category: SceneCategory;
  description: string;
  swatch: [string, string];
  skyMood: Exclude<SkyMood, 'auto'>;
  fogColor: string;
  fogDensity: number;
  defaultCamera: CameraState;
  defaultLighting: Partial<LightingConfig>;
  defaultPoseId?: string;
  defaultRightItem?: HandItemId;
  defaultLeftItem?: HandItemId;
  defaultCompanion?: CompanionConfig;
}

export interface SceneEnvironmentConfig {
  sceneId: string;
  skyMood: SkyMood;
  fogDensity: number;
  fogColor: string;
  cloudsEnabled: boolean;
  sunVisible: boolean;
  waterShimmer: boolean;
  sceneScale: number;
  playerOffsetY: number;
  applySceneFraming: boolean;
}

export type BackgroundType =
  | 'transparent'
  | 'solid'
  | 'diagonal'
  | 'linear'
  | 'radial'
  | 'pattern'
  | 'image';

export type PatternStyle = 'halftone' | 'sunburst' | 'stripes' | 'checker';

export interface BackgroundConfig {
  type: BackgroundType;
  color1: string;
  color2: string;
  angle: number;
  splitPosition: number;
  pattern: PatternStyle;
  patternScale: number;
  patternOpacity: number;
  imageUrl: string | null;
  imageBlur: number;
  imageDim: number;
  imageScale: number;
}

/**
 * Full studio & scene lighting and shadow configuration.
 * - `shadowDarkness`: 0..1
 * - `shadowSoftness`: 0..6
 * - `shadowBias`: -0.004..0.004 (default -0.0005)
 * - `exposure`: 0.5..2.0 (default 1.08)
 */
export interface LightingConfig {
  presetId: string;
  keyIntensity: number;
  keyAzimuth: number;
  keyElevation: number;
  keyColor: string;
  fillIntensity: number;
  fillColor: string;
  rimIntensity: number;
  rimColor: string;
  rimAzimuth: number;
  rimElevation: number;
  hemiIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  ambientIntensity: number;
  shadowsEnabled: boolean;
  selfShadows: boolean;
  shadowDarkness: number;
  shadowSoftness: number;
  shadowBias: number;
  exposure: number;
  roughness: number;
  metalness: number;
  floorShadow: boolean;
  floorShadowOpacity: number;
  shadingStyle: ShadingStyle;
  painterlyStrength: number;
  edgeHighlight: number;
  edgeHighlightColor: string;
  shadowTintColor: string;
  cartoonGlow: number;
}

export interface StrokeShadowConfig {
  strokeEnabled: boolean;
  strokeWidth: number;
  strokeColor: string;
  strokeOpacity: number;
  dropShadowEnabled: boolean;
  dropShadowX: number;
  dropShadowY: number;
  dropShadowBlur: number;
  dropShadowColor: string;
  dropShadowOpacity: number;
  glowEnabled: boolean;
  glowRadius: number;
  glowColor: string;
  glowOpacity: number;
}

/**
 * Post-processing filter parameters.
 * Neutral identity is 0 across all controls.
 */
export interface FilterConfig {
  presetId: string;
  brightness: number;
  contrast: number;
  saturation: number;
  exposure: number;
  temperature: number;
  tint: number;
  hue: number;
  sharpness: number;
  vignette: number;
  grain: number;
  chromaticAberration: number;
  bloom: number;
  halftone: number;
  sepia: number;
  grayscale: number;
}

export type AspectRatioPreset = 'free' | '1:1' | '16:9' | '9:16' | '4:5' | '3:2';

export interface FrameOverlayConfig {
  aspectRatio: AspectRatioPreset;
  borderWidth: number;
  borderColor: string;
  borderRadius: number;
  textEnabled: boolean;
  textContent: string;
  textColor: string;
  textStrokeColor: string;
  textSize: number;
  textY: number;
  textWeight: number;
  /** Preview-only rule-of-thirds / 16:9 safe-zone overlay; never burned into exports. */
  showThumbnailGuides?: boolean;
}

export interface SkinPresetMeta {
  id: string;
  name: string;
  subtitle: string;
  model: SkinModelType;
  accent: string;
}

export interface CapturedShot {
  id: string;
  name: string;
  timestamp: number;
  width: number;
  height: number;
  renderMode: RenderMode;
  sceneId?: string;
  rawCharacterDataUrl: string;
  background: BackgroundConfig;
  strokeShadow: StrokeShadowConfig;
  filters: FilterConfig;
  frame: FrameOverlayConfig;
  previewDataUrl: string;
}

export interface ExportOptions {
  width: number;
  height: number;
  format: 'png' | 'jpeg' | 'webp';
  quality: number;
  transparentOverride: boolean;
  filename: string;
}

export interface StudioState {
  mode: StudioMode;
  renderMode: RenderMode;
  skinId: string;
  customSkinDataUrl: string | null;
  skinModel: SkinModelType;
  outerLayerMode: OuterLayerMode;
  limbBendStyle: LimbBendStyle;
  rightHand: HeldItemConfig;
  leftHand: HeldItemConfig;
  companion: CompanionConfig;
  autoEquipPoseExtras: boolean;
  capeEnabled: boolean;
  capeColor: string;
  poseId: string;
  customJoints: PoseJoints;
  turntable: boolean;
  turntableSpeed: number;
  camera: CameraState;
  sceneEnv: SceneEnvironmentConfig;
  background: BackgroundConfig;
  lighting: LightingConfig;
  strokeShadow: StrokeShadowConfig;
  filters: FilterConfig;
  frame: FrameOverlayConfig;
}

/**
 * Creates a fresh default V2 StudioState initialized with the hero composition:
 * - Model render mode (`'model'`) ready to switch seamlessly to 3D Scene mode (`'above-the-hill'`)
 * - Full-body `reference-flex` pose with `urban-gold` skin and extruded 3D outer layer
 * - Empty dual hands and no active companion, with `autoEquipPoseExtras` enabled
 * - Two-tone diagonal purple backdrop (#3b1273 / #642ca9, 32°, split 0.36)
 * - Crisp offset stylized drop shadow and full studio lighting with shadow controls
 */
export function createDefaultStudioState(): StudioState {
  return {
    mode: '3d',
    renderMode: 'model',
    skinId: 'urban-gold',
    customSkinDataUrl: null,
    skinModel: 'classic',
    outerLayerMode: 'extruded',
    limbBendStyle: 'smooth',
    rightHand: {
      itemId: 'none',
      enchanted: false,
      scale: 1,
    },
    leftHand: {
      itemId: 'none',
      enchanted: false,
      scale: 1,
    },
    companion: {
      type: 'none',
      variant: 'red',
      placement: 'left-shoulder',
      scale: 1,
    },
    autoEquipPoseExtras: true,
    capeEnabled: false,
    capeColor: '#4c1d95',
    poseId: 'reference-flex',
    customJoints: {
      rootPos: { x: 0, y: 0, z: 0 },
      rootRot: { x: 0, y: -14, z: 0 },
      head: { x: -4, y: 14, z: -6 },
      torso: { x: -2, y: 10, z: -3 },
      leftArmUpper: { x: -38, y: 18, z: -18 },
      leftArmLower: { x: -78, y: 0, z: 0 },
      rightArmUpper: { x: -145, y: 12, z: -38 },
      rightArmLower: { x: -115, y: 0, z: 0 },
      leftLegUpper: { x: -10, y: 8, z: 6 },
      leftLegLower: { x: 10, y: 0, z: 0 },
      rightLegUpper: { x: 8, y: -10, z: -6 },
      rightLegLower: { x: 12, y: 0, z: 0 },
    },
    turntable: false,
    turntableSpeed: 0.4,
    camera: {
      azimuth: 22,
      elevation: 8,
      distance: 4.15,
      targetY: 1.0,
      targetX: 0,
      fov: 34,
      orthographic: false,
      roll: 0,
    },
    sceneEnv: {
      sceneId: 'above-the-hill',
      skyMood: 'auto',
      fogDensity: 0.35,
      fogColor: '#e8b684',
      cloudsEnabled: true,
      sunVisible: true,
      waterShimmer: true,
      sceneScale: 1,
      playerOffsetY: 0,
      applySceneFraming: true,
    },
    background: {
      type: 'diagonal',
      color1: '#3b1273',
      color2: '#642ca9',
      angle: 32,
      splitPosition: 0.36,
      pattern: 'halftone',
      patternScale: 18,
      patternOpacity: 0.14,
      imageUrl: null,
      imageBlur: 0,
      imageDim: 0.2,
      imageScale: 1,
    },
    lighting: {
      presetId: 'painterly-cartoon',
      keyIntensity: 2.35,
      keyAzimuth: 34,
      keyElevation: 44,
      keyColor: '#fffbf4',
      fillIntensity: 0.95,
      fillColor: '#dbeafe',
      rimIntensity: 1.85,
      rimColor: '#ffffff',
      rimAzimuth: -142,
      rimElevation: 30,
      hemiIntensity: 0.58,
      hemiSkyColor: '#f5f3ff',
      hemiGroundColor: '#4c5b9e',
      ambientIntensity: 0.42,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.52,
      shadowSoftness: 1.6,
      shadowBias: -0.0005,
      exposure: 1.08,
      roughness: 0.78,
      metalness: 0.02,
      floorShadow: false,
      floorShadowOpacity: 0.34,
      shadingStyle: 'painterly',
      painterlyStrength: 0.88,
      edgeHighlight: 0.84,
      edgeHighlightColor: '#ffffff',
      shadowTintColor: '#5c6ec2',
      cartoonGlow: 0.65,
    },
    strokeShadow: {
      strokeEnabled: false,
      strokeWidth: 6,
      strokeColor: '#ffffff',
      strokeOpacity: 1,
      dropShadowEnabled: true,
      dropShadowX: -20,
      dropShadowY: 16,
      dropShadowBlur: 3,
      dropShadowColor: '#140529',
      dropShadowOpacity: 0.62,
      glowEnabled: true,
      glowRadius: 16,
      glowColor: '#fff4fb',
      glowOpacity: 0.26,
    },
    filters: {
      presetId: 'painterly-glow',
      brightness: 2,
      contrast: 7,
      saturation: 15,
      exposure: 3,
      temperature: 2,
      tint: 3,
      hue: 0,
      sharpness: 10,
      vignette: 0,
      grain: 0,
      chromaticAberration: 0,
      bloom: 18,
      halftone: 0,
      sepia: 0,
      grayscale: 0,
    },
    frame: {
      aspectRatio: 'free',
      borderWidth: 0,
      borderColor: '#ffffff',
      borderRadius: 0,
      textEnabled: false,
      textContent: 'SKINFORGE 3D',
      textColor: '#ffffff',
      textStrokeColor: '#1a0933',
      textSize: 64,
      textY: 0.88,
      textWeight: 800,
      showThumbnailGuides: false,
    },
  };
}
