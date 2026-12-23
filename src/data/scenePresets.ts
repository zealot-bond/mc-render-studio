import type {
  CameraState,
  LightingConfig,
  SceneCategory,
  ScenePreset,
  SkyMood,
} from '../types/studio';

export type ConcreteSkyMood = Exclude<SkyMood, 'auto'>;

export type BlockId =
  | 'grass'
  | 'grass-autumn'
  | 'grass-cherry'
  | 'grass-savanna'
  | 'grass-jungle'
  | 'grass-spruce'
  | 'mycelium'
  | 'dirt'
  | 'coarse-dirt'
  | 'sand'
  | 'red-sand'
  | 'sandstone'
  | 'gravel'
  | 'clay'
  | 'snow'
  | 'snow-block'
  | 'packed-ice'
  | 'blue-ice'
  | 'moss'
  | 'stone'
  | 'cobblestone'
  | 'mossy-cobble'
  | 'stone-bricks'
  | 'deepslate'
  | 'deepslate-tiles'
  | 'dripstone'
  | 'amethyst'
  | 'calcite'
  | 'sculk'
  | 'diamond-ore'
  | 'emerald-ore'
  | 'gold-ore'
  | 'redstone-ore'
  | 'copper-block'
  | 'oxidized-copper'
  | 'oak-log'
  | 'oak-planks'
  | 'oak-leaves'
  | 'birch-log'
  | 'birch-planks'
  | 'birch-leaves'
  | 'spruce-log'
  | 'spruce-planks'
  | 'spruce-leaves'
  | 'cherry-log'
  | 'cherry-planks'
  | 'cherry-leaves'
  | 'dark-oak-log'
  | 'dark-oak-planks'
  | 'dark-oak-leaves'
  | 'acacia-log'
  | 'acacia-planks'
  | 'acacia-leaves'
  | 'jungle-log'
  | 'jungle-planks'
  | 'jungle-leaves'
  | 'maple-leaves'
  | 'bamboo-block'
  | 'netherrack'
  | 'nether-bricks'
  | 'blackstone'
  | 'gilded-blackstone'
  | 'basalt'
  | 'crimson-nylium'
  | 'crimson-stem'
  | 'nether-wart-block'
  | 'warped-nylium'
  | 'warped-stem'
  | 'warped-wart-block'
  | 'magma'
  | 'glowstone'
  | 'shroomlight'
  | 'soul-sand'
  | 'obsidian'
  | 'crying-obsidian'
  | 'end-stone'
  | 'end-stone-bricks'
  | 'purpur'
  | 'purpur-pillar'
  | 'bookshelf'
  | 'crafting-table'
  | 'furnace'
  | 'hay-bale'
  | 'tnt'
  | 'terracotta'
  | 'red-terracotta'
  | 'white-concrete'
  | 'red-wool'
  | 'blue-wool'
  | 'gold-block'
  | 'diamond-block'
  | 'emerald-block'
  | 'iron-block'
  | 'prismarine'
  | 'sea-lantern'
  | 'redstone-lamp'
  | 'redstone-block'
  | 'mushroom-red'
  | 'mushroom-brown'
  | 'mushroom-stem'
  | 'coral-pink'
  | 'coral-blue'
  | 'coral-yellow'
  | 'portal';

export type TerrainTopology =
  | 'hilltop-overlook'
  | 'fishing-dock'
  | 'meadow-clearing'
  | 'mountain-cliff'
  | 'oasis-ruins'
  | 'waterfall-gorge'
  | 'coral-lagoon'
  | 'ice-spikes'
  | 'river-bridge'
  | 'ship-deck'
  | 'village-square'
  | 'castle-courtyard'
  | 'interior-hall'
  | 'cave-cavern'
  | 'nether-fortress'
  | 'nether-biome'
  | 'floating-island'
  | 'pvp-arena'
  | 'ambush-alley'
  | 'graveyard-hill';

export type TreeStyle =
  | 'none'
  | 'oak'
  | 'birch'
  | 'spruce'
  | 'cherry'
  | 'acacia'
  | 'jungle'
  | 'palm'
  | 'dark-oak'
  | 'maple'
  | 'dead-gnarled'
  | 'mushroom'
  | 'bamboo'
  | 'crimson-fungus'
  | 'warped-fungus'
  | 'chorus';

export type StructureStyle =
  | 'none'
  | 'distant-base'
  | 'fishing-pier'
  | 'desert-pyramid'
  | 'jungle-temple'
  | 'waterfall-cliff'
  | 'coral-ruins'
  | 'ice-spires'
  | 'wooden-bridge'
  | 'pirate-galleon'
  | 'lighthouse'
  | 'village-cottages'
  | 'cozy-cabin'
  | 'castle-walls'
  | 'throne-room'
  | 'wizard-library'
  | 'blacksmith-forge'
  | 'redstone-lab'
  | 'campfire-site'
  | 'lush-cave'
  | 'amethyst-geode'
  | 'ancient-city'
  | 'diamond-mine'
  | 'lava-ravine'
  | 'abandoned-mineshaft'
  | 'dripstone-cave'
  | 'ruined-portal'
  | 'nether-bridge'
  | 'bastion-vault'
  | 'end-pillars'
  | 'end-city'
  | 'skyblock-island'
  | 'pvp-colosseum'
  | 'bedwars-island'
  | 'hardcore-base'
  | 'alley-ambush'
  | 'trial-chamber'
  | 'mansion-hall'
  | 'day1-vs-day100'
  | 'cherry-pagoda'
  | 'observatory'
  | 'haunted-graveyard';

export type LiquidType = 'none' | 'water' | 'tropical-water' | 'lava';

export type ParticleTheme =
  | 'none'
  | 'fireflies'
  | 'cherry-petals'
  | 'snowflakes'
  | 'embers'
  | 'warped-spores'
  | 'end-motes'
  | 'sculk-motes'
  | 'autumn-leaves'
  | 'mist-wisps';

export type FloraTheme =
  | 'none'
  | 'meadow-flowers'
  | 'spring-sakura'
  | 'pond-reeds'
  | 'taiga-ferns'
  | 'desert-cactus'
  | 'jungle-ferns'
  | 'lush-vines'
  | 'autumn-flowers'
  | 'mushrooms'
  | 'nether-roots'
  | 'warped-roots';

export interface ScenePointLightSpec {
  x: number;
  y: number;
  z: number;
  color: string;
  intensity: number;
  distance: number;
  flicker?: boolean;
}

export interface SceneRecipe {
  id: string;
  seed: number;
  topology: TerrainTopology;
  structure: StructureStyle;
  surfaceBlock: BlockId;
  subBlock: BlockId;
  stoneBlock: BlockId;
  platformBlock: BlockId;
  accentBlock: BlockId;
  treeStyle: TreeStyle;
  treeCount: number;
  liquid: LiquidType;
  liquidY: number;
  flora: FloraTheme;
  particles: ParticleTheme;
  indoor: boolean;
  hasHorizonSkirt: boolean;
  boundsRadius: number;
  sunAzimuthDeg: number;
  sunElevationDeg: number;
  pointLights: ScenePointLightSpec[];
}

export const SCENE_CATEGORIES: SceneCategory[] = [
  'Overworld',
  'Water & Fishing',
  'Villages & Builds',
  'Caves & Underground',
  'Nether & End',
  'Thumbnail Setpieces',
  'Fantasy & Seasons',
];

function cam(
  azimuth: number,
  elevation: number,
  distance: number,
  targetY: number,
  targetX: number,
  fov: number,
  roll = 0
): CameraState {
  return {
    azimuth,
    elevation,
    distance,
    targetY,
    targetX,
    fov,
    orthographic: false,
    roll,
  };
}

// Reusable high-CTR complementary lighting recipes tailored to biomes & moods
const LIGHT_GOLDEN_SUNRISE: Partial<LightingConfig> = {
  presetId: 'thumb-sunset-rim',
  keyIntensity: 2.55,
  keyAzimuth: 54,
  keyElevation: 22,
  keyColor: '#ffca7a',
  fillIntensity: 0.72,
  fillColor: '#9cc4ff',
  rimIntensity: 2.05,
  rimColor: '#38bdf8',
  rimAzimuth: -132,
  rimElevation: 26,
  hemiIntensity: 0.55,
  hemiSkyColor: '#ffd9a0',
  hemiGroundColor: '#3b4a2b',
  ambientIntensity: 0.34,
  shadowDarkness: 0.54,
  exposure: 1.08,
};

const LIGHT_CRISP_DAY: Partial<LightingConfig> = {
  presetId: 'crisp-daylight',
  keyIntensity: 2.35,
  keyAzimuth: 40,
  keyElevation: 48,
  keyColor: '#fff9eb',
  fillIntensity: 0.88,
  fillColor: '#bae6fd',
  rimIntensity: 1.35,
  rimColor: '#7dd3fc',
  rimAzimuth: -145,
  rimElevation: 32,
  hemiIntensity: 0.65,
  hemiSkyColor: '#bae6fd',
  hemiGroundColor: '#415a36',
  ambientIntensity: 0.42,
  shadowDarkness: 0.48,
  exposure: 1.06,
};

const LIGHT_SUNSET_GLOW: Partial<LightingConfig> = {
  presetId: 'golden-sunset',
  keyIntensity: 2.6,
  keyAzimuth: -58,
  keyElevation: 16,
  keyColor: '#ff9d52',
  fillIntensity: 0.62,
  fillColor: '#818cf8',
  rimIntensity: 2.2,
  rimColor: '#fde047',
  rimAzimuth: 138,
  rimElevation: 20,
  hemiIntensity: 0.48,
  hemiSkyColor: '#fb923c',
  hemiGroundColor: '#2e223d',
  ambientIntensity: 0.3,
  shadowDarkness: 0.6,
  exposure: 1.1,
};

const LIGHT_CHERRY_SPRING: Partial<LightingConfig> = {
  presetId: 'soft-key',
  keyIntensity: 2.25,
  keyAzimuth: 36,
  keyElevation: 38,
  keyColor: '#fff0f5',
  fillIntensity: 0.92,
  fillColor: '#fbcfe8',
  rimIntensity: 1.65,
  rimColor: '#f9a8d4',
  rimAzimuth: -140,
  rimElevation: 28,
  hemiIntensity: 0.68,
  hemiSkyColor: '#fce7f3',
  hemiGroundColor: '#4c6b3c',
  ambientIntensity: 0.45,
  shadowDarkness: 0.42,
  exposure: 1.08,
};

const LIGHT_WINTER_CRISP: Partial<LightingConfig> = {
  presetId: 'dramatic-rim',
  keyIntensity: 2.25,
  keyAzimuth: 46,
  keyElevation: 34,
  keyColor: '#e8f4ff',
  fillIntensity: 0.85,
  fillColor: '#93c5fd',
  rimIntensity: 1.9,
  rimColor: '#38bdf8',
  rimAzimuth: -135,
  rimElevation: 26,
  hemiIntensity: 0.62,
  hemiSkyColor: '#dbeafe',
  hemiGroundColor: '#475569',
  ambientIntensity: 0.4,
  shadowDarkness: 0.5,
  exposure: 1.04,
};

const LIGHT_DESERT_SUN: Partial<LightingConfig> = {
  presetId: 'crisp-daylight',
  keyIntensity: 2.65,
  keyAzimuth: 48,
  keyElevation: 54,
  keyColor: '#ffefc2',
  fillIntensity: 0.78,
  fillColor: '#fde68a',
  rimIntensity: 1.45,
  rimColor: '#38bdf8',
  rimAzimuth: -138,
  rimElevation: 30,
  hemiIntensity: 0.62,
  hemiSkyColor: '#bae6fd',
  hemiGroundColor: '#a17c47',
  ambientIntensity: 0.4,
  shadowDarkness: 0.56,
  exposure: 1.06,
};

const LIGHT_TWILIGHT_MAGIC: Partial<LightingConfig> = {
  presetId: 'moonlit-night',
  keyIntensity: 1.85,
  keyAzimuth: -44,
  keyElevation: 28,
  keyColor: '#c4b5fd',
  fillIntensity: 0.6,
  fillColor: '#6366f1',
  rimIntensity: 2.2,
  rimColor: '#f59e0b',
  rimAzimuth: 144,
  rimElevation: 22,
  hemiIntensity: 0.42,
  hemiSkyColor: '#6366f1',
  hemiGroundColor: '#1e1b4b',
  ambientIntensity: 0.28,
  shadowDarkness: 0.64,
  exposure: 1.08,
};

const LIGHT_NIGHT_MOON: Partial<LightingConfig> = {
  presetId: 'moonlit-night',
  keyIntensity: 1.65,
  keyAzimuth: -38,
  keyElevation: 40,
  keyColor: '#93c5fd',
  fillIntensity: 0.45,
  fillColor: '#312e81',
  rimIntensity: 2.15,
  rimColor: '#60a5fa',
  rimAzimuth: 152,
  rimElevation: 32,
  hemiIntensity: 0.34,
  hemiSkyColor: '#3b82f6',
  hemiGroundColor: '#0f172a',
  ambientIntensity: 0.24,
  shadowDarkness: 0.7,
  exposure: 1.08,
};

const LIGHT_CAVE_TORCH: Partial<LightingConfig> = {
  presetId: 'thumb-deep-dark',
  keyIntensity: 1.85,
  keyAzimuth: 32,
  keyElevation: 24,
  keyColor: '#ffbe76',
  fillIntensity: 0.44,
  fillColor: '#475569',
  rimIntensity: 1.95,
  rimColor: '#38bdf8',
  rimAzimuth: -145,
  rimElevation: 22,
  hemiIntensity: 0.3,
  hemiSkyColor: '#475569',
  hemiGroundColor: '#1e293b',
  ambientIntensity: 0.22,
  shadowDarkness: 0.74,
  exposure: 1.1,
};

const LIGHT_DEEP_DARK: Partial<LightingConfig> = {
  presetId: 'thumb-deep-dark',
  keyIntensity: 1.55,
  keyAzimuth: 28,
  keyElevation: 30,
  keyColor: '#67e8f9',
  fillIntensity: 0.36,
  fillColor: '#1e3a5f',
  rimIntensity: 2.45,
  rimColor: '#22d3ee',
  rimAzimuth: -150,
  rimElevation: 18,
  hemiIntensity: 0.26,
  hemiSkyColor: '#0e7490',
  hemiGroundColor: '#090d16',
  ambientIntensity: 0.2,
  shadowDarkness: 0.78,
  exposure: 1.12,
};

const LIGHT_NETHER_INFERNO: Partial<LightingConfig> = {
  presetId: 'thumb-nether-inferno',
  keyIntensity: 2.35,
  keyAzimuth: 44,
  keyElevation: 12,
  keyColor: '#ff7b3b',
  fillIntensity: 0.55,
  fillColor: '#7f1d1d',
  rimIntensity: 2.3,
  rimColor: '#818cf8',
  rimAzimuth: -142,
  rimElevation: 24,
  hemiIntensity: 0.38,
  hemiSkyColor: '#991b1b',
  hemiGroundColor: '#f97316',
  ambientIntensity: 0.26,
  shadowDarkness: 0.68,
  exposure: 1.12,
};

const LIGHT_END_COSMIC: Partial<LightingConfig> = {
  presetId: 'thumb-pvp-neon',
  keyIntensity: 2.0,
  keyAzimuth: 38,
  keyElevation: 38,
  keyColor: '#f3e8ff',
  fillIntensity: 0.58,
  fillColor: '#7e22ce',
  rimIntensity: 2.35,
  rimColor: '#e879f9',
  rimAzimuth: -145,
  rimElevation: 24,
  hemiIntensity: 0.36,
  hemiSkyColor: '#581c87',
  hemiGroundColor: '#1f1635',
  ambientIntensity: 0.28,
  shadowDarkness: 0.66,
  exposure: 1.1,
};

const LIGHT_STORM_EPIC: Partial<LightingConfig> = {
  presetId: 'thumb-pvp-neon',
  keyIntensity: 2.15,
  keyAzimuth: -36,
  keyElevation: 36,
  keyColor: '#dbeafe',
  fillIntensity: 0.55,
  fillColor: '#64748b',
  rimIntensity: 2.4,
  rimColor: '#38bdf8',
  rimAzimuth: 145,
  rimElevation: 28,
  hemiIntensity: 0.42,
  hemiSkyColor: '#64748b',
  hemiGroundColor: '#1e293b',
  ambientIntensity: 0.28,
  shadowDarkness: 0.66,
  exposure: 1.08,
};

const LIGHT_WARM_INTERIOR: Partial<LightingConfig> = {
  presetId: 'golden-sunset',
  keyIntensity: 2.2,
  keyAzimuth: 34,
  keyElevation: 32,
  keyColor: '#ffd494',
  fillIntensity: 0.66,
  fillColor: '#a78bfa',
  rimIntensity: 1.85,
  rimColor: '#f59e0b',
  rimAzimuth: -148,
  rimElevation: 26,
  hemiIntensity: 0.44,
  hemiSkyColor: '#fde68a',
  hemiGroundColor: '#291c14',
  ambientIntensity: 0.32,
  shadowDarkness: 0.62,
  exposure: 1.08,
};

interface SceneEntry {
  preset: ScenePreset;
  recipe: SceneRecipe;
}

const SCENE_ENTRIES: SceneEntry[] = [
  // =========================================================================
  // #1 FEATURED: ABOVE THE HILL (Overworld)
  // =========================================================================
  {
    preset: {
      id: 'above-the-hill',
      name: 'Above the Hill',
      category: 'Overworld',
      description:
        'Iconic 100 Days sunrise hilltop cliff overlooking rolling voxel valleys, golden oak tree, and wildflowers.',
      swatch: ['#f59e0b', '#4d8b31'],
      skyMood: 'golden-sunrise',
      fogColor: '#e8b684',
      fogDensity: 0.34,
      defaultCamera: cam(-24, 9, 4.9, 1.04, 0.58, 40),
      defaultLighting: LIGHT_GOLDEN_SUNRISE,
      defaultPoseId: 'thumb-100days-lookout',
      defaultRightItem: 'diamond-sword',
    },
    recipe: {
      id: 'above-the-hill',
      seed: 101,
      topology: 'hilltop-overlook',
      structure: 'distant-base',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'stone',
      platformBlock: 'grass',
      accentBlock: 'cobblestone',
      treeStyle: 'oak',
      treeCount: 7,
      liquid: 'water',
      liquidY: -4.2,
      flora: 'meadow-flowers',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: 154,
      sunElevationDeg: 9,
      pointLights: [],
    },
  },

  // =========================================================================
  // #2 FEATURED: AT THE FISHING POND (Water & Fishing)
  // =========================================================================
  {
    preset: {
      id: 'fishing-pond',
      name: 'At the Fishing Pond',
      category: 'Water & Fishing',
      description:
        'Serene wooden oak dock extending over a crystal blue pond with lily pads, sugarcane reeds, hanging lantern, and golden sheen.',
      swatch: ['#38bdf8', '#c28546'],
      skyMood: 'sunset',
      fogColor: '#d99a74',
      fogDensity: 0.26,
      defaultCamera: cam(32, 9, 4.55, 0.92, -0.46, 40),
      defaultLighting: LIGHT_SUNSET_GLOW,
      defaultPoseId: 'comp-fishing-cat',
      defaultRightItem: 'fishing-rod',
      defaultCompanion: {
        type: 'cat',
        variant: 'tabby',
        placement: 'left-ground',
        scale: 1,
      },
    },
    recipe: {
      id: 'fishing-pond',
      seed: 202,
      topology: 'fishing-dock',
      structure: 'fishing-pier',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'cobblestone',
      platformBlock: 'oak-planks',
      accentBlock: 'oak-log',
      treeStyle: 'oak',
      treeCount: 8,
      liquid: 'water',
      liquidY: -0.78,
      flora: 'pond-reeds',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -146,
      sunElevationDeg: 8,
      pointLights: [
        { x: -1.5, y: 2.0, z: -2.0, color: '#ffad42', intensity: 2.8, distance: 8, flicker: true },
      ],
    },
  },

  // =========================================================================
  // OVERWORLD (remaining 8 -> 9 total with above-the-hill)
  // =========================================================================
  {
    preset: {
      id: 'birch-clearing',
      name: 'Birch Forest Clearing',
      category: 'Overworld',
      description:
        'Sun-dappled white birch glade carpeted with bright spring grass, wildflowers, and mossy fallen logs.',
      swatch: ['#d9e8c8', '#79b84a'],
      skyMood: 'day',
      fogColor: '#bfe3ff',
      fogDensity: 0.24,
      defaultCamera: cam(20, 8, 4.7, 1.02, 0.45, 39),
      defaultLighting: LIGHT_CRISP_DAY,
      defaultPoseId: 'comp-bee-wonder',
      defaultRightItem: 'diamond-axe',
      defaultCompanion: { type: 'bee', variant: 'happy', placement: 'hover-left', scale: 1 },
    },
    recipe: {
      id: 'birch-clearing',
      seed: 103,
      topology: 'meadow-clearing',
      structure: 'none',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'mossy-cobble',
      platformBlock: 'grass',
      accentBlock: 'birch-log',
      treeStyle: 'birch',
      treeCount: 11,
      liquid: 'none',
      liquidY: -10,
      flora: 'meadow-flowers',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -148,
      sunElevationDeg: 44,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'cherry-blossom-grove',
      name: 'Cherry Blossom Grove',
      category: 'Overworld',
      description:
        'Dreamy hillside blooming with spreading sakura trees, drifting pink petals, and a gentle pastel sky.',
      swatch: ['#f9a8d4', '#86efac'],
      skyMood: 'cherry',
      fogColor: '#f6d1e0',
      fogDensity: 0.3,
      defaultCamera: cam(-22, 8, 4.75, 1.0, 0.52, 40),
      defaultLighting: LIGHT_CHERRY_SPRING,
      defaultPoseId: 'comp-allay-magic',
      defaultRightItem: 'lantern',
      defaultCompanion: { type: 'allay', variant: 'classic', placement: 'hover-right', scale: 1 },
    },
    recipe: {
      id: 'cherry-blossom-grove',
      seed: 104,
      topology: 'meadow-clearing',
      structure: 'none',
      surfaceBlock: 'grass-cherry',
      subBlock: 'dirt',
      stoneBlock: 'stone',
      platformBlock: 'grass-cherry',
      accentBlock: 'cherry-planks',
      treeStyle: 'cherry',
      treeCount: 9,
      liquid: 'none',
      liquidY: -10,
      flora: 'spring-sakura',
      particles: 'cherry-petals',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -158,
      sunElevationDeg: 32,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'spruce-taiga-ridge',
      name: 'Spruce Taiga Ridge',
      category: 'Overworld',
      description:
        'Highland pine ridge framed by towering tiered spruce trees, mossy boulders, ferns, and cool mountain mist.',
      swatch: ['#2d5a3c', '#7c96ab'],
      skyMood: 'twilight',
      fogColor: '#7a8ea8',
      fogDensity: 0.38,
      defaultCamera: cam(-26, 9, 4.85, 1.04, 0.55, 41),
      defaultLighting: LIGHT_WINTER_CRISP,
      defaultPoseId: 'comp-wolf-crouch-pet',
      defaultRightItem: 'diamond-axe',
      defaultCompanion: { type: 'wolf', variant: 'woods', placement: 'left-ground', scale: 1 },
    },
    recipe: {
      id: 'spruce-taiga-ridge',
      seed: 105,
      topology: 'hilltop-overlook',
      structure: 'campfire-site',
      surfaceBlock: 'grass-spruce',
      subBlock: 'coarse-dirt',
      stoneBlock: 'mossy-cobble',
      platformBlock: 'grass-spruce',
      accentBlock: 'spruce-log',
      treeStyle: 'spruce',
      treeCount: 11,
      liquid: 'none',
      liquidY: -10,
      flora: 'taiga-ferns',
      particles: 'mist-wisps',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -165,
      sunElevationDeg: 18,
      pointLights: [
        { x: -2.2, y: 1.0, z: -2.0, color: '#ff9638', intensity: 2.6, distance: 7, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'snowy-mountain-peak',
      name: 'Snowy Mountain Peak',
      category: 'Overworld',
      description:
        'Crisp alpine summit dusted with fresh snowdrifts, jagged stone peaks, and shimmering packed ice ledges.',
      swatch: ['#e2f1ff', '#60a5fa'],
      skyMood: 'day',
      fogColor: '#cfe5ff',
      fogDensity: 0.34,
      defaultCamera: cam(-28, 7, 5.0, 1.06, 0.56, 42),
      defaultLighting: LIGHT_WINTER_CRISP,
      defaultPoseId: 'thumb-100days-lookout',
      defaultRightItem: 'diamond-pickaxe',
      defaultCompanion: { type: 'fox', variant: 'snow', placement: 'right-ground', scale: 1 },
    },
    recipe: {
      id: 'snowy-mountain-peak',
      seed: 106,
      topology: 'mountain-cliff',
      structure: 'none',
      surfaceBlock: 'snow',
      subBlock: 'snow-block',
      stoneBlock: 'stone',
      platformBlock: 'snow-block',
      accentBlock: 'packed-ice',
      treeStyle: 'spruce',
      treeCount: 6,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'snowflakes',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -155,
      sunElevationDeg: 34,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'desert-pyramid-oasis',
      name: 'Desert Pyramid Oasis',
      category: 'Overworld',
      description:
        'Sun-baked dunes with an emerald palm oasis in front of a towering sandstone desert temple.',
      swatch: ['#e9c46a', '#2a9d8f'],
      skyMood: 'day',
      fogColor: '#f3d9a4',
      fogDensity: 0.28,
      defaultCamera: cam(-24, 9, 5.0, 1.05, 0.58, 41),
      defaultLighting: LIGHT_DESERT_SUN,
      defaultPoseId: 'thumb-treasure-reveal',
      defaultRightItem: 'golden-apple',
      defaultLeftItem: 'spyglass',
    },
    recipe: {
      id: 'desert-pyramid-oasis',
      seed: 107,
      topology: 'oasis-ruins',
      structure: 'desert-pyramid',
      surfaceBlock: 'sand',
      subBlock: 'sandstone',
      stoneBlock: 'sandstone',
      platformBlock: 'sandstone',
      accentBlock: 'terracotta',
      treeStyle: 'palm',
      treeCount: 5,
      liquid: 'tropical-water',
      liquidY: -1.45,
      flora: 'desert-cactus',
      particles: 'none',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 16,
      sunAzimuthDeg: -150,
      sunElevationDeg: 48,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'savanna-acacia-cliff',
      name: 'Savanna Acacia Cliff',
      category: 'Overworld',
      description:
        'Dramatic windswept savanna plateau overlooking golden dry valleys and slanted flat-top acacia trees.',
      swatch: ['#d97706', '#84994f'],
      skyMood: 'sunset',
      fogColor: '#e6a56c',
      fogDensity: 0.34,
      defaultCamera: cam(26, 8, 5.0, 1.04, -0.54, 42),
      defaultLighting: LIGHT_SUNSET_GLOW,
      defaultPoseId: 'thumb-archer-aim',
      defaultRightItem: 'bow',
    },
    recipe: {
      id: 'savanna-acacia-cliff',
      seed: 108,
      topology: 'hilltop-overlook',
      structure: 'none',
      surfaceBlock: 'grass-savanna',
      subBlock: 'coarse-dirt',
      stoneBlock: 'red-terracotta',
      platformBlock: 'grass-savanna',
      accentBlock: 'acacia-log',
      treeStyle: 'acacia',
      treeCount: 7,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: 162,
      sunElevationDeg: 15,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'jungle-temple-ruins',
      name: 'Jungle Temple Ruins',
      category: 'Overworld',
      description:
        'Lush emerald rainforest canopy with towering jungle trunks and mossy stone ruins half-claimed by vines.',
      swatch: ['#15803d', '#65a30d'],
      skyMood: 'day',
      fogColor: '#98d8b0',
      fogDensity: 0.35,
      defaultCamera: cam(-22, 8, 4.85, 1.04, 0.5, 41),
      defaultLighting: LIGHT_CRISP_DAY,
      defaultPoseId: 'comp-parrot-shoulder',
      defaultRightItem: 'golden-sword',
      defaultCompanion: { type: 'parrot', variant: 'red', placement: 'left-shoulder', scale: 1 },
    },
    recipe: {
      id: 'jungle-temple-ruins',
      seed: 109,
      topology: 'oasis-ruins',
      structure: 'jungle-temple',
      surfaceBlock: 'grass-jungle',
      subBlock: 'dirt',
      stoneBlock: 'mossy-cobble',
      platformBlock: 'mossy-cobble',
      accentBlock: 'moss',
      treeStyle: 'jungle',
      treeCount: 9,
      liquid: 'water',
      liquidY: -1.6,
      flora: 'jungle-ferns',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -146,
      sunElevationDeg: 42,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'flower-meadow-sunset',
      name: 'Flower Meadow Sunset',
      category: 'Overworld',
      description:
        'Vibrant golden-hour pasture bursting with poppies, dandelions, orchids, and gentle oak-dotted hills.',
      swatch: ['#fb7185', '#fbbf24'],
      skyMood: 'sunset',
      fogColor: '#eea07a',
      fogDensity: 0.3,
      defaultCamera: cam(22, 7, 4.65, 1.0, -0.48, 39),
      defaultLighting: LIGHT_SUNSET_GLOW,
      defaultPoseId: 'comp-fox-lap',
      defaultRightItem: 'lantern',
      defaultCompanion: { type: 'fox', variant: 'red', placement: 'lap', scale: 1 },
    },
    recipe: {
      id: 'flower-meadow-sunset',
      seed: 110,
      topology: 'meadow-clearing',
      structure: 'none',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'stone',
      platformBlock: 'grass',
      accentBlock: 'oak-planks',
      treeStyle: 'oak',
      treeCount: 6,
      liquid: 'none',
      liquidY: -10,
      flora: 'meadow-flowers',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: 168,
      sunElevationDeg: 13,
      pointLights: [],
    },
  },

  // =========================================================================
  // WATER & FISHING (remaining 7 -> 8 total with fishing-pond)
  // =========================================================================
  {
    preset: {
      id: 'waterfall-gorge',
      name: 'Waterfall Gorge',
      category: 'Water & Fishing',
      description:
        'Mossy cliff overlook facing a towering cascading voxel waterfall plunging into a misty turquoise basin.',
      swatch: ['#0ea5e9', '#3f7d44'],
      skyMood: 'day',
      fogColor: '#b7e4fa',
      fogDensity: 0.34,
      defaultCamera: cam(-26, 8, 5.0, 1.08, 0.56, 43),
      defaultLighting: LIGHT_CRISP_DAY,
      defaultPoseId: 'thumb-trident-storm',
      defaultRightItem: 'trident',
    },
    recipe: {
      id: 'waterfall-gorge',
      seed: 203,
      topology: 'waterfall-gorge',
      structure: 'waterfall-cliff',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'mossy-cobble',
      platformBlock: 'mossy-cobble',
      accentBlock: 'moss',
      treeStyle: 'oak',
      treeCount: 7,
      liquid: 'tropical-water',
      liquidY: -2.4,
      flora: 'pond-reeds',
      particles: 'mist-wisps',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 16,
      sunAzimuthDeg: -145,
      sunElevationDeg: 44,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'coral-reef-lagoon',
      name: 'Coral Reef Lagoon',
      category: 'Water & Fishing',
      description:
        'Sunlit tropical sandbar encircled by crystalline turquoise shallows, vibrant coral clusters, and palm islets.',
      swatch: ['#22d3ee', '#f472b6'],
      skyMood: 'day',
      fogColor: '#a6ecff',
      fogDensity: 0.24,
      defaultCamera: cam(24, 11, 4.85, 0.96, -0.5, 41),
      defaultLighting: LIGHT_CRISP_DAY,
      defaultPoseId: 'comp-axolotl-pond',
      defaultRightItem: 'water-bucket',
      defaultCompanion: { type: 'axolotl', variant: 'lucy', placement: 'right-ground', scale: 1 },
    },
    recipe: {
      id: 'coral-reef-lagoon',
      seed: 204,
      topology: 'coral-lagoon',
      structure: 'coral-ruins',
      surfaceBlock: 'sand',
      subBlock: 'sandstone',
      stoneBlock: 'prismarine',
      platformBlock: 'sand',
      accentBlock: 'sea-lantern',
      treeStyle: 'palm',
      treeCount: 6,
      liquid: 'tropical-water',
      liquidY: -0.68,
      flora: 'none',
      particles: 'none',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 16,
      sunAzimuthDeg: 150,
      sunElevationDeg: 48,
      pointLights: [
        { x: -3.5, y: 0.6, z: -5.5, color: '#67e8f9', intensity: 1.8, distance: 7 },
      ],
    },
  },
  {
    preset: {
      id: 'sunset-beach-pier',
      name: 'Sunset Beach Pier',
      category: 'Water & Fishing',
      description:
        'Golden tropical boardwalk pier stretching over a glowing sunset ocean with swaying palms and warm pier lanterns.',
      swatch: ['#fb923c', '#38bdf8'],
      skyMood: 'sunset',
      fogColor: '#e89d76',
      fogDensity: 0.3,
      defaultCamera: cam(-30, 8, 4.7, 0.96, 0.48, 40),
      defaultLighting: LIGHT_SUNSET_GLOW,
      defaultPoseId: 'thumb-fishing-cast',
      defaultRightItem: 'fishing-rod',
      defaultCompanion: { type: 'parrot', variant: 'cyan', placement: 'right-shoulder', scale: 1 },
    },
    recipe: {
      id: 'sunset-beach-pier',
      seed: 205,
      topology: 'fishing-dock',
      structure: 'fishing-pier',
      surfaceBlock: 'sand',
      subBlock: 'sandstone',
      stoneBlock: 'sandstone',
      platformBlock: 'jungle-planks',
      accentBlock: 'jungle-log',
      treeStyle: 'palm',
      treeCount: 6,
      liquid: 'tropical-water',
      liquidY: -0.82,
      flora: 'none',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 16,
      sunAzimuthDeg: -168,
      sunElevationDeg: 12,
      pointLights: [
        { x: -2.0, y: 2.35, z: -1.6, color: '#ffaa44', intensity: 2.8, distance: 8, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'frozen-ice-spikes',
      name: 'Frozen Ice Spikes',
      category: 'Water & Fishing',
      description:
        'Glistening glacier basin pierced by towering blue-ice and packed-ice spires beneath a crisp twilight sky.',
      swatch: ['#7dd3fc', '#1d4ed8'],
      skyMood: 'twilight',
      fogColor: '#7ea2d4',
      fogDensity: 0.36,
      defaultCamera: cam(-22, 8, 4.95, 1.06, 0.52, 42),
      defaultLighting: LIGHT_WINTER_CRISP,
      defaultPoseId: 'thumb-100days-lookout',
      defaultRightItem: 'trident',
      defaultLeftItem: 'soul-lantern',
    },
    recipe: {
      id: 'frozen-ice-spikes',
      seed: 206,
      topology: 'ice-spikes',
      structure: 'ice-spires',
      surfaceBlock: 'snow-block',
      subBlock: 'packed-ice',
      stoneBlock: 'blue-ice',
      platformBlock: 'packed-ice',
      accentBlock: 'blue-ice',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'water',
      liquidY: -1.5,
      flora: 'none',
      particles: 'snowflakes',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 16,
      sunAzimuthDeg: -158,
      sunElevationDeg: 22,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'wooden-river-bridge',
      name: 'Wooden River Bridge',
      category: 'Water & Fishing',
      description:
        'Lantern-lit oak and cobblestone footbridge arching over a sparkling forest river lined with wildflowers.',
      swatch: ['#b07d4f', '#3b82f6'],
      skyMood: 'golden-sunrise',
      fogColor: '#e2bc92',
      fogDensity: 0.3,
      defaultCamera: cam(28, 9, 4.75, 1.0, -0.45, 40),
      defaultLighting: LIGHT_GOLDEN_SUNRISE,
      defaultPoseId: 'thumb-over-shoulder',
      defaultRightItem: 'lantern',
      defaultCompanion: { type: 'wolf', variant: 'classic', placement: 'right-ground', scale: 1 },
    },
    recipe: {
      id: 'wooden-river-bridge',
      seed: 207,
      topology: 'river-bridge',
      structure: 'wooden-bridge',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'cobblestone',
      platformBlock: 'oak-planks',
      accentBlock: 'oak-log',
      treeStyle: 'birch',
      treeCount: 8,
      liquid: 'water',
      liquidY: -1.8,
      flora: 'pond-reeds',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: 158,
      sunElevationDeg: 20,
      pointLights: [
        { x: -2.2, y: 2.2, z: -2.0, color: '#ffaa44', intensity: 2.4, distance: 7, flicker: true },
        { x: 2.2, y: 2.2, z: -2.0, color: '#ffaa44', intensity: 2.4, distance: 7, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'pirate-ship-deck',
      name: 'Pirate Ship Deck',
      category: 'Water & Fishing',
      description:
        'Weathered spruce galleon deck sailing open seas with towering mast, billowing voxel sails, and deck lanterns.',
      swatch: ['#78350f', '#0284c7'],
      skyMood: 'golden-sunrise',
      fogColor: '#d9b18a',
      fogDensity: 0.28,
      defaultCamera: cam(-28, 8, 4.95, 1.08, 0.5, 42),
      defaultLighting: LIGHT_GOLDEN_SUNRISE,
      defaultPoseId: 'comp-pirate-parrot',
      defaultRightItem: 'golden-sword',
      defaultLeftItem: 'spyglass',
      defaultCompanion: { type: 'parrot', variant: 'green', placement: 'left-shoulder', scale: 1 },
    },
    recipe: {
      id: 'pirate-ship-deck',
      seed: 208,
      topology: 'ship-deck',
      structure: 'pirate-galleon',
      surfaceBlock: 'spruce-planks',
      subBlock: 'dark-oak-planks',
      stoneBlock: 'oak-log',
      platformBlock: 'spruce-planks',
      accentBlock: 'white-concrete',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'water',
      liquidY: -2.15,
      flora: 'none',
      particles: 'none',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 14,
      sunAzimuthDeg: -162,
      sunElevationDeg: 22,
      pointLights: [
        { x: 2.8, y: 2.5, z: -3.2, color: '#ffb045', intensity: 2.8, distance: 9, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'lighthouse-cliff',
      name: 'Stormy Lighthouse Cliff',
      category: 'Water & Fishing',
      description:
        'Wind-carved sea cliff topped by a red-and-white striped voxel lighthouse beaming out across crashing waves.',
      swatch: ['#ef4444', '#64748b'],
      skyMood: 'storm',
      fogColor: '#5e6d80',
      fogDensity: 0.42,
      defaultCamera: cam(-26, 7, 5.1, 1.08, 0.58, 42),
      defaultLighting: LIGHT_STORM_EPIC,
      defaultPoseId: 'thumb-trident-storm',
      defaultRightItem: 'trident',
      defaultLeftItem: 'lantern',
    },
    recipe: {
      id: 'lighthouse-cliff',
      seed: 209,
      topology: 'mountain-cliff',
      structure: 'lighthouse',
      surfaceBlock: 'grass-spruce',
      subBlock: 'cobblestone',
      stoneBlock: 'stone',
      platformBlock: 'cobblestone',
      accentBlock: 'red-wool',
      treeStyle: 'spruce',
      treeCount: 4,
      liquid: 'water',
      liquidY: -4.2,
      flora: 'none',
      particles: 'mist-wisps',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 16,
      sunAzimuthDeg: -150,
      sunElevationDeg: 28,
      pointLights: [
        { x: 4.5, y: 9.2, z: -6.5, color: '#fde047', intensity: 4.2, distance: 16 },
      ],
    },
  },

  // =========================================================================
  // VILLAGES & BUILDS (8)
  // =========================================================================
  {
    preset: {
      id: 'plains-village-square',
      name: 'Plains Village Square',
      category: 'Villages & Builds',
      description:
        'Warm Minecraft plains village plaza with oak-framed cottages, cobblestone well, hay bales, and glowing street lanterns.',
      swatch: ['#d97706', '#65a30d'],
      skyMood: 'day',
      fogColor: '#c3e2fb',
      fogDensity: 0.24,
      defaultCamera: cam(-24, 9, 4.9, 1.04, 0.5, 40),
      defaultLighting: LIGHT_CRISP_DAY,
      defaultPoseId: 'thumb-pointing-right',
      defaultRightItem: 'emerald',
      defaultLeftItem: 'diamond-sword',
    },
    recipe: {
      id: 'plains-village-square',
      seed: 301,
      topology: 'village-square',
      structure: 'village-cottages',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'cobblestone',
      platformBlock: 'cobblestone',
      accentBlock: 'oak-planks',
      treeStyle: 'oak',
      treeCount: 5,
      liquid: 'none',
      liquidY: -10,
      flora: 'meadow-flowers',
      particles: 'none',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -152,
      sunElevationDeg: 42,
      pointLights: [
        { x: -3.2, y: 3.1, z: -3.5, color: '#ffbe55', intensity: 2.2, distance: 8, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'cozy-cabin-porch',
      name: 'Cozy Timber Cabin Porch',
      category: 'Villages & Builds',
      description:
        'Warm spruce log cabin deck tucked inside a twilight pine clearing with glowing windows and porch lanterns.',
      swatch: ['#92400e', '#f59e0b'],
      skyMood: 'twilight',
      fogColor: '#4e5585',
      fogDensity: 0.36,
      defaultCamera: cam(24, 8, 4.5, 0.98, -0.44, 39),
      defaultLighting: LIGHT_WARM_INTERIOR,
      defaultPoseId: 'comp-cat-lap',
      defaultRightItem: 'lantern',
      defaultCompanion: { type: 'cat', variant: 'calico', placement: 'lap', scale: 1 },
    },
    recipe: {
      id: 'cozy-cabin-porch',
      seed: 302,
      topology: 'village-square',
      structure: 'cozy-cabin',
      surfaceBlock: 'grass-spruce',
      subBlock: 'dirt',
      stoneBlock: 'cobblestone',
      platformBlock: 'spruce-planks',
      accentBlock: 'spruce-log',
      treeStyle: 'spruce',
      treeCount: 8,
      liquid: 'none',
      liquidY: -10,
      flora: 'taiga-ferns',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 14,
      sunAzimuthDeg: 158,
      sunElevationDeg: 18,
      pointLights: [
        { x: 0.0, y: 3.1, z: -2.8, color: '#ffab44', intensity: 3.0, distance: 9, flicker: true },
        { x: -3.0, y: 2.2, z: -3.0, color: '#ffbe55', intensity: 2.0, distance: 7 },
      ],
    },
  },
  {
    preset: {
      id: 'medieval-castle-courtyard',
      name: 'Medieval Castle Courtyard',
      category: 'Villages & Builds',
      description:
        'Grand stone-brick fortress courtyard framed by crenellated battlements, gatehouse arches, and crimson banners.',
      swatch: ['#64748b', '#b91c1c'],
      skyMood: 'sunset',
      fogColor: '#b57b72',
      fogDensity: 0.3,
      defaultCamera: cam(-24, 6, 5.0, 1.08, 0.54, 42),
      defaultLighting: LIGHT_SUNSET_GLOW,
      defaultPoseId: 'thumb-siege-brace',
      defaultRightItem: 'diamond-sword',
      defaultLeftItem: 'shield',
    },
    recipe: {
      id: 'medieval-castle-courtyard',
      seed: 303,
      topology: 'castle-courtyard',
      structure: 'castle-walls',
      surfaceBlock: 'stone-bricks',
      subBlock: 'cobblestone',
      stoneBlock: 'stone-bricks',
      platformBlock: 'stone-bricks',
      accentBlock: 'red-wool',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'embers',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -162,
      sunElevationDeg: 16,
      pointLights: [
        { x: -3.5, y: 3.0, z: -4.2, color: '#ff9638', intensity: 2.8, distance: 9, flicker: true },
        { x: 3.5, y: 3.0, z: -4.2, color: '#ff9638', intensity: 2.8, distance: 9, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'royal-throne-room',
      name: 'Royal SMP Throne Room',
      category: 'Villages & Builds',
      description:
        'Opulent obsidian-and-gold sovereign throne hall with crimson carpet runner, towering columns, and stained backlight.',
      swatch: ['#eab308', '#991b1b'],
      skyMood: 'twilight',
      fogColor: '#2a1d36',
      fogDensity: 0.3,
      defaultCamera: cam(18, 4, 4.6, 1.06, -0.35, 40),
      defaultLighting: LIGHT_WARM_INTERIOR,
      defaultPoseId: 'thumb-king-throne',
      defaultRightItem: 'golden-sword',
      defaultLeftItem: 'totem-of-undying',
    },
    recipe: {
      id: 'royal-throne-room',
      seed: 304,
      topology: 'interior-hall',
      structure: 'throne-room',
      surfaceBlock: 'deepslate-tiles',
      subBlock: 'deepslate',
      stoneBlock: 'stone-bricks',
      platformBlock: 'red-wool',
      accentBlock: 'gold-block',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'embers',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 11,
      sunAzimuthDeg: 180,
      sunElevationDeg: 25,
      pointLights: [
        { x: 0.0, y: 4.5, z: -4.2, color: '#ffd166', intensity: 3.4, distance: 12 },
        { x: -4.0, y: 2.6, z: -2.5, color: '#ff9838', intensity: 2.4, distance: 8, flicker: true },
        { x: 4.0, y: 2.6, z: -2.5, color: '#ff9838', intensity: 2.4, distance: 8, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'wizard-library-tower',
      name: 'Wizard Library Tower',
      category: 'Villages & Builds',
      description:
        'Arcane double-height enchanting library wrapped in towering bookshelves, floating candles, and amethyst runes.',
      swatch: ['#7c3aed', '#b45309'],
      skyMood: 'night',
      fogColor: '#1e1638',
      fogDensity: 0.32,
      defaultCamera: cam(-20, 7, 4.55, 1.08, 0.36, 40),
      defaultLighting: LIGHT_TWILIGHT_MAGIC,
      defaultPoseId: 'thumb-treasure-reveal',
      defaultRightItem: 'book-and-quill',
      defaultLeftItem: 'enchanted-apple',
      defaultCompanion: { type: 'allay', variant: 'gold', placement: 'hover-left', scale: 1 },
    },
    recipe: {
      id: 'wizard-library-tower',
      seed: 305,
      topology: 'interior-hall',
      structure: 'wizard-library',
      surfaceBlock: 'dark-oak-planks',
      subBlock: 'stone-bricks',
      stoneBlock: 'stone-bricks',
      platformBlock: 'dark-oak-planks',
      accentBlock: 'bookshelf',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'end-motes',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 11,
      sunAzimuthDeg: 180,
      sunElevationDeg: 35,
      pointLights: [
        { x: 0.0, y: 2.6, z: -3.2, color: '#c084fc', intensity: 3.0, distance: 10 },
        { x: -3.5, y: 3.8, z: -2.0, color: '#ffbb55', intensity: 2.4, distance: 9, flicker: true },
        { x: 3.5, y: 3.8, z: -2.0, color: '#ffbb55', intensity: 2.4, distance: 9, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'blacksmith-forge',
      name: 'Blacksmith Forge',
      category: 'Villages & Builds',
      description:
        'Blazing cobblestone village smithy with glowing lava hearth, twin furnaces, iron anvils, and flying embers.',
      swatch: ['#f97316', '#52525b'],
      skyMood: 'sunset',
      fogColor: '#915b48',
      fogDensity: 0.32,
      defaultCamera: cam(26, 8, 4.65, 1.0, -0.44, 40),
      defaultLighting: LIGHT_NETHER_INFERNO,
      defaultPoseId: 'thumb-pickaxe-strike',
      defaultRightItem: 'netherite-axe',
      defaultLeftItem: 'netherite-ingot',
    },
    recipe: {
      id: 'blacksmith-forge',
      seed: 306,
      topology: 'village-square',
      structure: 'blacksmith-forge',
      surfaceBlock: 'cobblestone',
      subBlock: 'stone',
      stoneBlock: 'cobblestone',
      platformBlock: 'stone-bricks',
      accentBlock: 'furnace',
      treeStyle: 'oak',
      treeCount: 3,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'embers',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 14,
      sunAzimuthDeg: 155,
      sunElevationDeg: 16,
      pointLights: [
        { x: -2.8, y: 1.5, z: -3.2, color: '#ff6a1a', intensity: 3.6, distance: 10, flicker: true },
        { x: 2.8, y: 2.6, z: -2.5, color: '#ffaa44', intensity: 2.0, distance: 7, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'redstone-workshop',
      name: 'Redstone Engineer Workshop',
      category: 'Villages & Builds',
      description:
        'High-tech deepslate and copper inventor lab lined with glowing redstone lamps, power blocks, and TNT prototypes.',
      swatch: ['#ef4444', '#d97706'],
      skyMood: 'night',
      fogColor: '#1f1b24',
      fogDensity: 0.28,
      defaultCamera: cam(-22, 8, 4.6, 1.02, 0.42, 40),
      defaultLighting: LIGHT_WARM_INTERIOR,
      defaultPoseId: 'thumb-tnt-mischief',
      defaultRightItem: 'redstone-torch',
      defaultLeftItem: 'tnt-block',
    },
    recipe: {
      id: 'redstone-workshop',
      seed: 307,
      topology: 'interior-hall',
      structure: 'redstone-lab',
      surfaceBlock: 'deepslate-tiles',
      subBlock: 'deepslate',
      stoneBlock: 'copper-block',
      platformBlock: 'stone-bricks',
      accentBlock: 'redstone-lamp',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'embers',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 11,
      sunAzimuthDeg: 180,
      sunElevationDeg: 30,
      pointLights: [
        { x: -3.2, y: 2.5, z: -3.2, color: '#ff4238', intensity: 2.8, distance: 9 },
        { x: 3.2, y: 3.2, z: -3.0, color: '#ffbe55', intensity: 2.8, distance: 10 },
      ],
    },
  },
  {
    preset: {
      id: 'campfire-forest-camp',
      name: 'Campfire Forest Camp',
      category: 'Villages & Builds',
      description:
        'Cozy nocturnal pine campsite illuminated by a crackling campfire, wooden tent frame, log benches, and starry sky.',
      swatch: ['#fb923c', '#1e3a5f'],
      skyMood: 'night',
      fogColor: '#13203b',
      fogDensity: 0.4,
      defaultCamera: cam(26, 9, 4.6, 0.96, -0.45, 40),
      defaultLighting: LIGHT_WARM_INTERIOR,
      defaultPoseId: 'comp-campfire-wolf',
      defaultRightItem: 'steak',
      defaultCompanion: { type: 'wolf', variant: 'classic', placement: 'right-ground', scale: 1 },
    },
    recipe: {
      id: 'campfire-forest-camp',
      seed: 308,
      topology: 'meadow-clearing',
      structure: 'campfire-site',
      surfaceBlock: 'grass-spruce',
      subBlock: 'dirt',
      stoneBlock: 'cobblestone',
      platformBlock: 'coarse-dirt',
      accentBlock: 'spruce-log',
      treeStyle: 'spruce',
      treeCount: 10,
      liquid: 'none',
      liquidY: -10,
      flora: 'taiga-ferns',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 14,
      sunAzimuthDeg: 150,
      sunElevationDeg: 34,
      pointLights: [
        { x: -2.2, y: 1.05, z: -1.8, color: '#ff8a2a', intensity: 3.8, distance: 10, flicker: true },
        { x: 2.6, y: 2.2, z: -3.0, color: '#ffbe55', intensity: 2.2, distance: 7, flicker: true },
      ],
    },
  },

  // =========================================================================
  // CAVES & UNDERGROUND (8)
  // =========================================================================
  {
    preset: {
      id: 'lush-cave-glowberries',
      name: 'Lush Cave Glowberries',
      category: 'Caves & Underground',
      description:
        'Enchanted subterranean moss grotto draped with golden glowberry vines, turquoise clay pools, and flowering azaleas.',
      swatch: ['#4ade80', '#facc15'],
      skyMood: 'twilight',
      fogColor: '#1d362d',
      fogDensity: 0.44,
      defaultCamera: cam(-22, 6, 4.75, 1.04, 0.46, 42),
      defaultLighting: LIGHT_CAVE_TORCH,
      defaultPoseId: 'comp-axolotl-pond',
      defaultRightItem: 'lantern',
      defaultCompanion: { type: 'axolotl', variant: 'gold', placement: 'right-ground', scale: 1 },
    },
    recipe: {
      id: 'lush-cave-glowberries',
      seed: 401,
      topology: 'cave-cavern',
      structure: 'lush-cave',
      surfaceBlock: 'moss',
      subBlock: 'clay',
      stoneBlock: 'stone',
      platformBlock: 'moss',
      accentBlock: 'glowstone',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'tropical-water',
      liquidY: -0.92,
      flora: 'lush-vines',
      particles: 'fireflies',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 12,
      sunAzimuthDeg: 180,
      sunElevationDeg: 40,
      pointLights: [
        { x: -2.8, y: 3.8, z: -3.2, color: '#ffd154', intensity: 3.2, distance: 10, flicker: true },
        { x: 3.2, y: 3.4, z: -4.2, color: '#ffbe42', intensity: 2.8, distance: 10, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'amethyst-geode-chamber',
      name: 'Amethyst Geode Chamber',
      category: 'Caves & Underground',
      description:
        'Crystalline underground geode hollowed from pale calcite and lined with shimmering purple amethyst clusters.',
      swatch: ['#a855f7', '#e2e8f0'],
      skyMood: 'end',
      fogColor: '#26143d',
      fogDensity: 0.42,
      defaultCamera: cam(22, 6, 4.65, 1.04, -0.42, 41),
      defaultLighting: LIGHT_END_COSMIC,
      defaultPoseId: 'thumb-treasure-reveal',
      defaultRightItem: 'spyglass',
      defaultLeftItem: 'diamond',
    },
    recipe: {
      id: 'amethyst-geode-chamber',
      seed: 402,
      topology: 'cave-cavern',
      structure: 'amethyst-geode',
      surfaceBlock: 'amethyst',
      subBlock: 'calcite',
      stoneBlock: 'deepslate',
      platformBlock: 'calcite',
      accentBlock: 'amethyst',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'end-motes',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 12,
      sunAzimuthDeg: 180,
      sunElevationDeg: 35,
      pointLights: [
        { x: -3.0, y: 2.4, z: -3.2, color: '#c084fc', intensity: 3.4, distance: 11 },
        { x: 3.2, y: 3.2, z: -3.8, color: '#e879f9', intensity: 2.8, distance: 10 },
      ],
    },
  },
  {
    preset: {
      id: 'deep-dark-ancient-city',
      name: 'Deep Dark Ancient City',
      category: 'Caves & Underground',
      description:
        'Spine-chilling deepslate ruins overtaken by glowing cyan sculk and a colossal Ancient City portal silhouette.',
      swatch: ['#06b6d4', '#0f172a'],
      skyMood: 'night',
      fogColor: '#071824',
      fogDensity: 0.58,
      defaultCamera: cam(-22, 4, 4.95, 1.06, 0.52, 43),
      defaultLighting: LIGHT_DEEP_DARK,
      defaultPoseId: 'thumb-cavern-scout',
      defaultRightItem: 'soul-lantern',
      defaultLeftItem: 'netherite-sword',
    },
    recipe: {
      id: 'deep-dark-ancient-city',
      seed: 403,
      topology: 'cave-cavern',
      structure: 'ancient-city',
      surfaceBlock: 'deepslate-tiles',
      subBlock: 'deepslate',
      stoneBlock: 'deepslate',
      platformBlock: 'deepslate-tiles',
      accentBlock: 'sculk',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'sculk-motes',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 13,
      sunAzimuthDeg: 180,
      sunElevationDeg: 30,
      pointLights: [
        { x: -2.4, y: 2.0, z: -2.4, color: '#22d3ee', intensity: 3.2, distance: 10, flicker: true },
        { x: 2.4, y: 2.0, z: -5.0, color: '#06b6d4', intensity: 3.0, distance: 11 },
      ],
    },
  },
  {
    preset: {
      id: 'diamond-mine-shaft',
      name: 'Diamond Mine Shaft',
      category: 'Caves & Underground',
      description:
        'Torchlit deep-slate mining tunnel studded with gleaming diamond, emerald, and gold ore veins ready to strike.',
      swatch: ['#38bdf8', '#475569'],
      skyMood: 'night',
      fogColor: '#161b26',
      fogDensity: 0.48,
      defaultCamera: cam(24, 6, 4.65, 1.02, -0.44, 41),
      defaultLighting: LIGHT_CAVE_TORCH,
      defaultPoseId: 'thumb-pickaxe-strike',
      defaultRightItem: 'diamond-pickaxe',
      defaultLeftItem: 'torch',
    },
    recipe: {
      id: 'diamond-mine-shaft',
      seed: 404,
      topology: 'cave-cavern',
      structure: 'diamond-mine',
      surfaceBlock: 'deepslate',
      subBlock: 'deepslate',
      stoneBlock: 'deepslate',
      platformBlock: 'cobblestone',
      accentBlock: 'diamond-ore',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'sculk-motes',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 12,
      sunAzimuthDeg: 180,
      sunElevationDeg: 30,
      pointLights: [
        { x: -2.8, y: 2.4, z: -2.2, color: '#ff9e3b', intensity: 3.2, distance: 9, flicker: true },
        { x: 2.6, y: 1.8, z: -3.8, color: '#38bdf8', intensity: 2.2, distance: 7 },
      ],
    },
  },
  {
    preset: {
      id: 'underground-lava-ravine',
      name: 'Underground Lava Ravine',
      category: 'Caves & Underground',
      description:
        'Precarious jagged stone ledge suspended high above a blazing molten lava river cutting through a deep cavern.',
      swatch: ['#f97316', '#334155'],
      skyMood: 'nether',
      fogColor: '#3d150c',
      fogDensity: 0.46,
      defaultCamera: cam(-24, 6, 4.95, 1.04, 0.5, 43),
      defaultLighting: LIGHT_NETHER_INFERNO,
      defaultPoseId: 'thumb-clutch-dive',
      defaultRightItem: 'water-bucket',
      defaultLeftItem: 'diamond-pickaxe',
    },
    recipe: {
      id: 'underground-lava-ravine',
      seed: 405,
      topology: 'cave-cavern',
      structure: 'lava-ravine',
      surfaceBlock: 'deepslate',
      subBlock: 'stone',
      stoneBlock: 'deepslate',
      platformBlock: 'cobblestone',
      accentBlock: 'magma',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'lava',
      liquidY: -2.6,
      flora: 'none',
      particles: 'embers',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 13,
      sunAzimuthDeg: 180,
      sunElevationDeg: 20,
      pointLights: [
        { x: 0.0, y: -1.2, z: -3.5, color: '#ff5e1a', intensity: 4.0, distance: 13, flicker: true },
        { x: 3.4, y: 1.5, z: -5.5, color: '#ff7b29', intensity: 3.0, distance: 10, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'abandoned-mineshaft',
      name: 'Abandoned Mineshaft',
      category: 'Caves & Underground',
      description:
        'Creaking oak-plank subterranean mine trestles, dark support arches, iron ore walls, and flickering wall torches.',
      swatch: ['#92400e', '#52525b'],
      skyMood: 'night',
      fogColor: '#1a1816',
      fogDensity: 0.5,
      defaultCamera: cam(-20, 6, 4.7, 1.04, 0.44, 41),
      defaultLighting: LIGHT_CAVE_TORCH,
      defaultPoseId: 'thumb-cavern-scout',
      defaultRightItem: 'torch',
      defaultLeftItem: 'iron-pickaxe',
    },
    recipe: {
      id: 'abandoned-mineshaft',
      seed: 406,
      topology: 'cave-cavern',
      structure: 'abandoned-mineshaft',
      surfaceBlock: 'stone',
      subBlock: 'gravel',
      stoneBlock: 'stone',
      platformBlock: 'oak-planks',
      accentBlock: 'oak-log',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'mist-wisps',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 12,
      sunAzimuthDeg: 180,
      sunElevationDeg: 25,
      pointLights: [
        { x: -2.2, y: 2.5, z: -2.8, color: '#ffa338', intensity: 3.0, distance: 9, flicker: true },
        { x: 2.2, y: 2.5, z: -5.5, color: '#ffa338', intensity: 2.6, distance: 9, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'dripstone-cavern',
      name: 'Dripstone Cavern',
      category: 'Caves & Underground',
      description:
        'Warm amber-brown limestone cave bristling with razor stalactites hanging over subterranean copper pools.',
      swatch: ['#a17c6b', '#475569'],
      skyMood: 'twilight',
      fogColor: '#292220',
      fogDensity: 0.45,
      defaultCamera: cam(24, 6, 4.8, 1.06, -0.48, 42),
      defaultLighting: LIGHT_CAVE_TORCH,
      defaultPoseId: 'thumb-sneak-spy',
      defaultRightItem: 'spyglass',
      defaultLeftItem: 'torch',
    },
    recipe: {
      id: 'dripstone-cavern',
      seed: 407,
      topology: 'cave-cavern',
      structure: 'dripstone-cave',
      surfaceBlock: 'dripstone',
      subBlock: 'stone',
      stoneBlock: 'dripstone',
      platformBlock: 'dripstone',
      accentBlock: 'copper-block',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'water',
      liquidY: -1.1,
      flora: 'none',
      particles: 'mist-wisps',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 12,
      sunAzimuthDeg: 180,
      sunElevationDeg: 30,
      pointLights: [
        { x: -2.6, y: 2.2, z: -3.0, color: '#ffae4c', intensity: 3.0, distance: 10, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'ruined-nether-portal',
      name: 'Ruined Nether Portal',
      category: 'Caves & Underground',
      description:
        'Crumbling obsidian and crying-obsidian portal humming with violet energy amidst creeping netherrack and gold blocks.',
      swatch: ['#9333ea', '#f59e0b'],
      skyMood: 'twilight',
      fogColor: '#2c1842',
      fogDensity: 0.42,
      defaultCamera: cam(-22, 6, 4.9, 1.08, 0.52, 42),
      defaultLighting: LIGHT_TWILIGHT_MAGIC,
      defaultPoseId: 'thumb-over-shoulder',
      defaultRightItem: 'flint-and-steel',
      defaultLeftItem: 'diamond-sword',
    },
    recipe: {
      id: 'ruined-nether-portal',
      seed: 408,
      topology: 'meadow-clearing',
      structure: 'ruined-portal',
      surfaceBlock: 'netherrack',
      subBlock: 'stone',
      stoneBlock: 'obsidian',
      platformBlock: 'stone-bricks',
      accentBlock: 'crying-obsidian',
      treeStyle: 'oak',
      treeCount: 4,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'end-motes',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 14,
      sunAzimuthDeg: -165,
      sunElevationDeg: 18,
      pointLights: [
        { x: 0.0, y: 2.8, z: -4.6, color: '#a855f7', intensity: 4.0, distance: 12, flicker: true },
        { x: -2.4, y: 1.0, z: -3.2, color: '#ff7b29', intensity: 2.2, distance: 7, flicker: true },
      ],
    },
  },

  // =========================================================================
  // NETHER & END (8)
  // =========================================================================
  {
    preset: {
      id: 'nether-fortress-bridge',
      name: 'Nether Fortress Bridge',
      category: 'Nether & End',
      description:
        'Dark nether-brick fortress viaduct spanning a boiling crimson lava sea with blazing embers and towering arches.',
      swatch: ['#991b1b', '#f97316'],
      skyMood: 'nether',
      fogColor: '#5c180f',
      fogDensity: 0.5,
      defaultCamera: cam(-26, 6, 4.95, 1.06, 0.52, 43),
      defaultLighting: LIGHT_NETHER_INFERNO,
      defaultPoseId: 'thumb-dual-crit-leap',
      defaultRightItem: 'netherite-sword',
      defaultLeftItem: 'shield',
    },
    recipe: {
      id: 'nether-fortress-bridge',
      seed: 501,
      topology: 'nether-fortress',
      structure: 'nether-bridge',
      surfaceBlock: 'nether-bricks',
      subBlock: 'netherrack',
      stoneBlock: 'nether-bricks',
      platformBlock: 'nether-bricks',
      accentBlock: 'glowstone',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'lava',
      liquidY: -4.2,
      flora: 'none',
      particles: 'embers',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -160,
      sunElevationDeg: 14,
      pointLights: [
        { x: 0.0, y: -2.0, z: -4.0, color: '#ff5514', intensity: 3.8, distance: 14, flicker: true },
        { x: -2.4, y: 2.2, z: -3.8, color: '#ff9638', intensity: 2.4, distance: 8, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'crimson-forest-ridge',
      name: 'Crimson Forest Ridge',
      category: 'Nether & End',
      description:
        'Scarlet nether cliffs crowned by giant crimson fungi, glowing golden shroomlights, and drifting volcanic embers.',
      swatch: ['#be123c', '#f59e0b'],
      skyMood: 'nether',
      fogColor: '#69121e',
      fogDensity: 0.52,
      defaultCamera: cam(24, 7, 4.85, 1.04, -0.48, 42),
      defaultLighting: LIGHT_NETHER_INFERNO,
      defaultPoseId: 'thumb-archer-aim',
      defaultRightItem: 'crossbow',
    },
    recipe: {
      id: 'crimson-forest-ridge',
      seed: 502,
      topology: 'nether-biome',
      structure: 'none',
      surfaceBlock: 'crimson-nylium',
      subBlock: 'netherrack',
      stoneBlock: 'netherrack',
      platformBlock: 'crimson-nylium',
      accentBlock: 'shroomlight',
      treeStyle: 'crimson-fungus',
      treeCount: 8,
      liquid: 'lava',
      liquidY: -4.2,
      flora: 'nether-roots',
      particles: 'embers',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: 165,
      sunElevationDeg: 16,
      pointLights: [
        { x: -3.0, y: 4.0, z: -3.5, color: '#ffbe42', intensity: 3.0, distance: 10 },
      ],
    },
  },
  {
    preset: {
      id: 'warped-forest-mist',
      name: 'Warped Forest Mist',
      category: 'Nether & End',
      description:
        'Otherworldly turquoise nether woodland shrouded in teal haze, glowing shroomlights, and floating warped spores.',
      swatch: ['#14b8a6', '#1e3a5f'],
      skyMood: 'twilight',
      fogColor: '#134e4a',
      fogDensity: 0.56,
      defaultCamera: cam(-22, 7, 4.85, 1.04, 0.5, 42),
      defaultLighting: LIGHT_DEEP_DARK,
      defaultPoseId: 'thumb-cavern-scout',
      defaultRightItem: 'ender-pearl',
      defaultLeftItem: 'soul-lantern',
    },
    recipe: {
      id: 'warped-forest-mist',
      seed: 503,
      topology: 'nether-biome',
      structure: 'none',
      surfaceBlock: 'warped-nylium',
      subBlock: 'netherrack',
      stoneBlock: 'netherrack',
      platformBlock: 'warped-nylium',
      accentBlock: 'shroomlight',
      treeStyle: 'warped-fungus',
      treeCount: 8,
      liquid: 'lava',
      liquidY: -4.2,
      flora: 'warped-roots',
      particles: 'warped-spores',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -160,
      sunElevationDeg: 20,
      pointLights: [
        { x: 3.0, y: 3.6, z: -3.8, color: '#2dd4bf', intensity: 3.0, distance: 10 },
      ],
    },
  },
  {
    preset: {
      id: 'basalt-deltas-edge',
      name: 'Basalt Deltas Edge',
      category: 'Nether & End',
      description:
        'Volcanic wasteland of jagged hexagonal basalt pillars, cracked magma pockets, and glowing ash-filled sky.',
      swatch: ['#52525b', '#ea580c'],
      skyMood: 'storm',
      fogColor: '#453b40',
      fogDensity: 0.54,
      defaultCamera: cam(26, 7, 4.95, 1.05, -0.5, 42),
      defaultLighting: LIGHT_NETHER_INFERNO,
      defaultPoseId: 'thumb-100days-lookout',
      defaultRightItem: 'netherite-pickaxe',
      defaultLeftItem: 'fire-charge',
    },
    recipe: {
      id: 'basalt-deltas-edge',
      seed: 504,
      topology: 'nether-biome',
      structure: 'none',
      surfaceBlock: 'basalt',
      subBlock: 'blackstone',
      stoneBlock: 'basalt',
      platformBlock: 'blackstone',
      accentBlock: 'magma',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'lava',
      liquidY: -3.4,
      flora: 'none',
      particles: 'embers',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: 160,
      sunElevationDeg: 14,
      pointLights: [
        { x: 0.0, y: -1.4, z: -4.0, color: '#ff5d1a', intensity: 3.5, distance: 12, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'bastion-treasure-vault',
      name: 'Bastion Treasure Vault',
      category: 'Nether & End',
      description:
        'Colossal gilded-blackstone Piglin bastion ramparts guarding glittering piles of solid gold above a magma moat.',
      swatch: ['#facc15', '#27272a'],
      skyMood: 'nether',
      fogColor: '#471510',
      fogDensity: 0.46,
      defaultCamera: cam(-22, 6, 4.85, 1.08, 0.5, 42),
      defaultLighting: LIGHT_NETHER_INFERNO,
      defaultPoseId: 'thumb-treasure-reveal',
      defaultRightItem: 'gold-ingot',
      defaultLeftItem: 'golden-sword',
    },
    recipe: {
      id: 'bastion-treasure-vault',
      seed: 505,
      topology: 'nether-fortress',
      structure: 'bastion-vault',
      surfaceBlock: 'blackstone',
      subBlock: 'blackstone',
      stoneBlock: 'gilded-blackstone',
      platformBlock: 'blackstone',
      accentBlock: 'gold-block',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'lava',
      liquidY: -3.8,
      flora: 'none',
      particles: 'embers',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 14,
      sunAzimuthDeg: -165,
      sunElevationDeg: 16,
      pointLights: [
        { x: 0.0, y: 1.8, z: -4.5, color: '#fbbf24', intensity: 3.4, distance: 11, flicker: true },
        { x: 0.0, y: -1.8, z: -3.0, color: '#ff5e1a', intensity: 3.0, distance: 10, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'end-island-pillars',
      name: 'End Island Obsidian Pillars',
      category: 'Nether & End',
      description:
        'Floating pale End Stone battlefield ringed by towering obsidian spires and pulsing magenta End Crystals.',
      swatch: ['#e9d5ff', '#9333ea'],
      skyMood: 'end',
      fogColor: '#1a0c33',
      fogDensity: 0.4,
      defaultCamera: cam(-26, 6, 5.1, 1.08, 0.54, 44),
      defaultLighting: LIGHT_END_COSMIC,
      defaultPoseId: 'thumb-clutch-dive',
      defaultRightItem: 'ender-pearl',
      defaultLeftItem: 'diamond-sword',
    },
    recipe: {
      id: 'end-island-pillars',
      seed: 506,
      topology: 'floating-island',
      structure: 'end-pillars',
      surfaceBlock: 'end-stone',
      subBlock: 'end-stone',
      stoneBlock: 'obsidian',
      platformBlock: 'end-stone',
      accentBlock: 'crying-obsidian',
      treeStyle: 'chorus',
      treeCount: 4,
      liquid: 'none',
      liquidY: -20,
      flora: 'none',
      particles: 'end-motes',
      indoor: false,
      hasHorizonSkirt: false,
      boundsRadius: 15,
      sunAzimuthDeg: -165,
      sunElevationDeg: 28,
      pointLights: [
        { x: -4.5, y: 7.5, z: -5.5, color: '#e879f9', intensity: 3.4, distance: 14, flicker: true },
        { x: 4.5, y: 8.5, z: -6.5, color: '#c084fc', intensity: 3.4, distance: 14, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'end-city-terrace',
      name: 'End City Purpur Terrace',
      category: 'Nether & End',
      description:
        'Floating purpur-brick End City battlement crowned with glowing End Rods and distant cosmic void spires.',
      swatch: ['#c084fc', '#f5f0c4'],
      skyMood: 'end',
      fogColor: '#21103d',
      fogDensity: 0.36,
      defaultCamera: cam(24, 7, 4.9, 1.06, -0.5, 42),
      defaultLighting: LIGHT_END_COSMIC,
      defaultPoseId: 'thumb-100days-lookout',
      defaultRightItem: 'eye-of-ender',
      defaultLeftItem: 'netherite-sword',
    },
    recipe: {
      id: 'end-city-terrace',
      seed: 507,
      topology: 'floating-island',
      structure: 'end-city',
      surfaceBlock: 'purpur',
      subBlock: 'end-stone-bricks',
      stoneBlock: 'purpur-pillar',
      platformBlock: 'purpur',
      accentBlock: 'sea-lantern',
      treeStyle: 'chorus',
      treeCount: 4,
      liquid: 'none',
      liquidY: -20,
      flora: 'none',
      particles: 'end-motes',
      indoor: false,
      hasHorizonSkirt: false,
      boundsRadius: 15,
      sunAzimuthDeg: 162,
      sunElevationDeg: 26,
      pointLights: [
        { x: 0.0, y: 4.5, z: -5.5, color: '#f0abfc', intensity: 3.2, distance: 13 },
      ],
    },
  },
  {
    preset: {
      id: 'skyblock-void-island',
      name: 'Skyblock Void Island',
      category: 'Nether & End',
      description:
        'Iconic floating grassy Skyblock island suspended high in sunlit clouds with its lone oak tree and satellite islands.',
      swatch: ['#60a5fa', '#65a30d'],
      skyMood: 'day',
      fogColor: '#bfe3ff',
      fogDensity: 0.24,
      defaultCamera: cam(-28, 12, 5.1, 1.0, 0.5, 42),
      defaultLighting: LIGHT_CRISP_DAY,
      defaultPoseId: 'thumb-cliff-sit',
      defaultRightItem: 'water-bucket',
      defaultLeftItem: 'grass-block',
    },
    recipe: {
      id: 'skyblock-void-island',
      seed: 508,
      topology: 'floating-island',
      structure: 'skyblock-island',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'cobblestone',
      platformBlock: 'grass',
      accentBlock: 'oak-planks',
      treeStyle: 'oak',
      treeCount: 1,
      liquid: 'none',
      liquidY: -20,
      flora: 'meadow-flowers',
      particles: 'none',
      indoor: false,
      hasHorizonSkirt: false,
      boundsRadius: 14,
      sunAzimuthDeg: -152,
      sunElevationDeg: 40,
      pointLights: [],
    },
  },

  // =========================================================================
  // THUMBNAIL SETPIECES (7)
  // =========================================================================
  {
    preset: {
      id: 'lifesteal-pvp-arena',
      name: 'Lifesteal PvP Arena',
      category: 'Thumbnail Setpieces',
      description:
        'High-energy obsidian and crimson-heart gladiator arena built for dramatic PvP crit-leap thumbnails.',
      swatch: ['#ef4444', '#38bdf8'],
      skyMood: 'storm',
      fogColor: '#301b2e',
      fogDensity: 0.36,
      defaultCamera: cam(-24, -10, 4.4, 1.08, 0.56, 48, -6),
      defaultLighting: LIGHT_STORM_EPIC,
      defaultPoseId: 'thumb-dual-crit-leap',
      defaultRightItem: 'netherite-sword',
      defaultLeftItem: 'totem-of-undying',
    },
    recipe: {
      id: 'lifesteal-pvp-arena',
      seed: 601,
      topology: 'pvp-arena',
      structure: 'pvp-colosseum',
      surfaceBlock: 'deepslate-tiles',
      subBlock: 'obsidian',
      stoneBlock: 'blackstone',
      platformBlock: 'deepslate-tiles',
      accentBlock: 'redstone-block',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'embers',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 14,
      sunAzimuthDeg: -156,
      sunElevationDeg: 20,
      pointLights: [
        { x: -4.2, y: 2.8, z: -4.2, color: '#ef4444', intensity: 3.4, distance: 12, flicker: true },
        { x: 4.2, y: 2.8, z: -4.2, color: '#38bdf8', intensity: 3.0, distance: 12 },
      ],
    },
  },
  {
    preset: {
      id: 'bedwars-floating-island',
      name: 'BedWars Floating Island',
      category: 'Thumbnail Setpieces',
      description:
        'Sky-high BedWars base island with wool-armored bed defense and a daring speed-bridge stretching toward mid.',
      swatch: ['#ef4444', '#3b82f6'],
      skyMood: 'day',
      fogColor: '#bae0ff',
      fogDensity: 0.22,
      defaultCamera: cam(-30, 10, 4.95, 1.04, 0.54, 44, -4),
      defaultLighting: LIGHT_CRISP_DAY,
      defaultPoseId: 'thumb-dual-crit-leap',
      defaultRightItem: 'diamond-sword',
      defaultLeftItem: 'tnt-block',
    },
    recipe: {
      id: 'bedwars-floating-island',
      seed: 602,
      topology: 'floating-island',
      structure: 'bedwars-island',
      surfaceBlock: 'grass',
      subBlock: 'stone',
      stoneBlock: 'stone-bricks',
      platformBlock: 'stone-bricks',
      accentBlock: 'red-wool',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -20,
      flora: 'none',
      particles: 'none',
      indoor: false,
      hasHorizonSkirt: false,
      boundsRadius: 15,
      sunAzimuthDeg: -148,
      sunElevationDeg: 42,
      pointLights: [],
    },
  },
  {
    preset: {
      id: '100-days-hardcore-base',
      name: '100 Days Hardcore Mega Base',
      category: 'Thumbnail Setpieces',
      description:
        'Golden-hour survival compound overlooking stone ramparts, beacon tower, wheat fields, and victory banner.',
      swatch: ['#f59e0b', '#22c55e'],
      skyMood: 'golden-sunrise',
      fogColor: '#e8bb88',
      fogDensity: 0.3,
      defaultCamera: cam(-26, 8, 5.05, 1.06, 0.6, 42),
      defaultLighting: LIGHT_GOLDEN_SUNRISE,
      defaultPoseId: 'thumb-100days-lookout',
      defaultRightItem: 'netherite-sword',
      defaultLeftItem: 'totem-of-undying',
    },
    recipe: {
      id: '100-days-hardcore-base',
      seed: 603,
      topology: 'village-square',
      structure: 'hardcore-base',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'stone-bricks',
      platformBlock: 'stone-bricks',
      accentBlock: 'diamond-block',
      treeStyle: 'oak',
      treeCount: 6,
      liquid: 'water',
      liquidY: -3.2,
      flora: 'meadow-flowers',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 16,
      sunAzimuthDeg: -162,
      sunElevationDeg: 18,
      pointLights: [
        { x: 0.0, y: 7.2, z: -7.5, color: '#38bdf8', intensity: 3.6, distance: 15 },
      ],
    },
  },
  {
    preset: {
      id: 'creeper-ambush-alley',
      name: 'Creeper Ambush Alley',
      category: 'Thumbnail Setpieces',
      description:
        'Suspenseful misty timber alley flanked by mossy walls, wooden crates, and dim lanterns—prime ambush framing.',
      swatch: ['#22c55e', '#1e293b'],
      skyMood: 'night',
      fogColor: '#162129',
      fogDensity: 0.5,
      defaultCamera: cam(18, 4, 4.25, 1.08, -0.35, 42),
      defaultLighting: LIGHT_NIGHT_MOON,
      defaultPoseId: 'comp-creeper-behind',
      defaultRightItem: 'torch',
      defaultCompanion: { type: 'creeper', variant: 'classic', placement: 'behind', scale: 1 },
    },
    recipe: {
      id: 'creeper-ambush-alley',
      seed: 604,
      topology: 'ambush-alley',
      structure: 'alley-ambush',
      surfaceBlock: 'cobblestone',
      subBlock: 'dirt',
      stoneBlock: 'mossy-cobble',
      platformBlock: 'cobblestone',
      accentBlock: 'dark-oak-planks',
      treeStyle: 'dark-oak',
      treeCount: 6,
      liquid: 'none',
      liquidY: -10,
      flora: 'taiga-ferns',
      particles: 'mist-wisps',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 13,
      sunAzimuthDeg: 155,
      sunElevationDeg: 28,
      pointLights: [
        { x: -2.4, y: 2.5, z: -2.5, color: '#ffad42', intensity: 2.8, distance: 8, flicker: true },
        { x: 2.4, y: 2.5, z: -5.5, color: '#4ade80', intensity: 2.0, distance: 7 },
      ],
    },
  },
  {
    preset: {
      id: 'trial-chamber-vault',
      name: 'Trial Chamber Vault',
      category: 'Thumbnail Setpieces',
      description:
        'Oxidized copper-and-deepslate Trial Chamber arena glowing with copper bulbs and a central treasure vault.',
      swatch: ['#14b8a6', '#d97706'],
      skyMood: 'twilight',
      fogColor: '#1b2b2c',
      fogDensity: 0.4,
      defaultCamera: cam(-22, 6, 4.75, 1.05, 0.48, 42),
      defaultLighting: LIGHT_CAVE_TORCH,
      defaultPoseId: 'thumb-dual-crit-leap',
      defaultRightItem: 'mace',
      defaultLeftItem: 'shield',
    },
    recipe: {
      id: 'trial-chamber-vault',
      seed: 605,
      topology: 'interior-hall',
      structure: 'trial-chamber',
      surfaceBlock: 'deepslate-tiles',
      subBlock: 'deepslate',
      stoneBlock: 'oxidized-copper',
      platformBlock: 'copper-block',
      accentBlock: 'sea-lantern',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'sculk-motes',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 12,
      sunAzimuthDeg: 180,
      sunElevationDeg: 30,
      pointLights: [
        { x: 0.0, y: 3.4, z: -4.2, color: '#fb923c', intensity: 3.2, distance: 11 },
        { x: -3.5, y: 2.8, z: -2.2, color: '#2dd4bf', intensity: 2.6, distance: 9 },
        { x: 3.5, y: 2.8, z: -2.2, color: '#2dd4bf', intensity: 2.6, distance: 9 },
      ],
    },
  },
  {
    preset: {
      id: 'woodland-mansion-hall',
      name: 'Woodland Mansion Hall',
      category: 'Thumbnail Setpieces',
      description:
        'Ominous dark-oak corridor with grand crimson carpet, stone fireplace hearth, and warm hanging chandeliers.',
      swatch: ['#7f1d1d', '#451a03'],
      skyMood: 'night',
      fogColor: '#211514',
      fogDensity: 0.36,
      defaultCamera: cam(20, 6, 4.65, 1.04, -0.4, 40),
      defaultLighting: LIGHT_WARM_INTERIOR,
      defaultPoseId: 'thumb-shocked-hands',
      defaultRightItem: 'totem-of-undying',
    },
    recipe: {
      id: 'woodland-mansion-hall',
      seed: 606,
      topology: 'interior-hall',
      structure: 'mansion-hall',
      surfaceBlock: 'dark-oak-planks',
      subBlock: 'cobblestone',
      stoneBlock: 'dark-oak-log',
      platformBlock: 'red-wool',
      accentBlock: 'oak-planks',
      treeStyle: 'none',
      treeCount: 0,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'embers',
      indoor: true,
      hasHorizonSkirt: false,
      boundsRadius: 11,
      sunAzimuthDeg: 180,
      sunElevationDeg: 30,
      pointLights: [
        { x: 0.0, y: 4.4, z: -3.2, color: '#ffae42', intensity: 3.2, distance: 11, flicker: true },
        { x: -3.8, y: 1.8, z: -4.2, color: '#ff6e24', intensity: 2.8, distance: 9, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'day1-vs-day100-hill',
      name: 'Day 1 vs Day 100 Hill',
      category: 'Thumbnail Setpieces',
      description:
        'Iconic contrast ridge pairing a humble dirt starter hut on one flank with a towering diamond-trimmed fortress on the other.',
      swatch: ['#84cc16', '#38bdf8'],
      skyMood: 'golden-sunrise',
      fogColor: '#e4be92',
      fogDensity: 0.3,
      defaultCamera: cam(0, 8, 5.05, 1.04, 0.0, 42),
      defaultLighting: LIGHT_GOLDEN_SUNRISE,
      defaultPoseId: 'thumb-pointing-camera',
      defaultRightItem: 'diamond-sword',
      defaultLeftItem: 'wooden-sword',
    },
    recipe: {
      id: 'day1-vs-day100-hill',
      seed: 607,
      topology: 'hilltop-overlook',
      structure: 'day1-vs-day100',
      surfaceBlock: 'grass',
      subBlock: 'dirt',
      stoneBlock: 'stone-bricks',
      platformBlock: 'grass',
      accentBlock: 'diamond-block',
      treeStyle: 'oak',
      treeCount: 5,
      liquid: 'water',
      liquidY: -3.8,
      flora: 'meadow-flowers',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 16,
      sunAzimuthDeg: 180,
      sunElevationDeg: 19,
      pointLights: [
        { x: 4.5, y: 4.5, z: -5.5, color: '#38bdf8', intensity: 2.8, distance: 11 },
      ],
    },
  },

  // =========================================================================
  // FANTASY & SEASONS (6)
  // =========================================================================
  {
    preset: {
      id: 'cherry-pagoda-garden',
      name: 'Cherry Pagoda Garden',
      category: 'Fantasy & Seasons',
      description:
        'Tranquil tiered crimson-and-white sakura pagoda beside a zen koi pond, stone lanterns, and drifting blossom petals.',
      swatch: ['#f472b6', '#ef4444'],
      skyMood: 'cherry',
      fogColor: '#f5ccd9',
      fogDensity: 0.3,
      defaultCamera: cam(-24, 8, 5.05, 1.08, 0.56, 41),
      defaultLighting: LIGHT_CHERRY_SPRING,
      defaultPoseId: 'thumb-100days-lookout',
      defaultRightItem: 'golden-sword',
      defaultLeftItem: 'lantern',
    },
    recipe: {
      id: 'cherry-pagoda-garden',
      seed: 701,
      topology: 'castle-courtyard',
      structure: 'cherry-pagoda',
      surfaceBlock: 'grass-cherry',
      subBlock: 'dirt',
      stoneBlock: 'stone-bricks',
      platformBlock: 'stone-bricks',
      accentBlock: 'red-terracotta',
      treeStyle: 'cherry',
      treeCount: 7,
      liquid: 'water',
      liquidY: -0.82,
      flora: 'spring-sakura',
      particles: 'cherry-petals',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -158,
      sunElevationDeg: 28,
      pointLights: [
        { x: -2.4, y: 1.8, z: -2.8, color: '#ffbe66', intensity: 2.4, distance: 8, flicker: true },
        { x: 3.0, y: 3.4, z: -5.5, color: '#ffaa44', intensity: 2.6, distance: 9, flicker: true },
      ],
    },
  },
  {
    preset: {
      id: 'autumn-maple-hill',
      name: 'Autumn Maple Hill',
      category: 'Fantasy & Seasons',
      description:
        'Crisp golden-amber autumn hilltop blazing with fiery orange and crimson maple trees and falling harvest leaves.',
      swatch: ['#ea580c', '#eab308'],
      skyMood: 'sunset',
      fogColor: '#e29d69',
      fogDensity: 0.34,
      defaultCamera: cam(24, 9, 4.85, 1.02, -0.5, 40),
      defaultLighting: LIGHT_SUNSET_GLOW,
      defaultPoseId: 'comp-fox-lap',
      defaultRightItem: 'carved-pumpkin',
      defaultCompanion: { type: 'fox', variant: 'red', placement: 'right-ground', scale: 1 },
    },
    recipe: {
      id: 'autumn-maple-hill',
      seed: 702,
      topology: 'hilltop-overlook',
      structure: 'none',
      surfaceBlock: 'grass-autumn',
      subBlock: 'coarse-dirt',
      stoneBlock: 'cobblestone',
      platformBlock: 'grass-autumn',
      accentBlock: 'hay-bale',
      treeStyle: 'maple',
      treeCount: 9,
      liquid: 'water',
      liquidY: -4.2,
      flora: 'autumn-flowers',
      particles: 'autumn-leaves',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: 162,
      sunElevationDeg: 15,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'mushroom-island-coast',
      name: 'Mushroom Island Coast',
      category: 'Fantasy & Seasons',
      description:
        'Whimsical purple mycelium headland studded with towering spotted red and brown giant mushrooms overlooking twilight waves.',
      swatch: ['#dc2626', '#8b7e96'],
      skyMood: 'twilight',
      fogColor: '#6f6594',
      fogDensity: 0.34,
      defaultCamera: cam(-24, 8, 4.95, 1.06, 0.52, 41),
      defaultLighting: LIGHT_TWILIGHT_MAGIC,
      defaultPoseId: 'comp-allay-magic',
      defaultRightItem: 'lantern',
      defaultCompanion: { type: 'pig', variant: 'classic', placement: 'left-ground', scale: 1 },
    },
    recipe: {
      id: 'mushroom-island-coast',
      seed: 703,
      topology: 'mountain-cliff',
      structure: 'none',
      surfaceBlock: 'mycelium',
      subBlock: 'dirt',
      stoneBlock: 'stone',
      platformBlock: 'mycelium',
      accentBlock: 'mushroom-red',
      treeStyle: 'mushroom',
      treeCount: 9,
      liquid: 'water',
      liquidY: -3.2,
      flora: 'mushrooms',
      particles: 'end-motes',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -160,
      sunElevationDeg: 20,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'bamboo-panda-stream',
      name: 'Bamboo Stream Sanctuary',
      category: 'Fantasy & Seasons',
      description:
        'Serene emerald bamboo grove beside a mossy stepping-stone stream with swaying stalks and soft morning sunlight.',
      swatch: ['#4ade80', '#166534'],
      skyMood: 'golden-sunrise',
      fogColor: '#b9e3b8',
      fogDensity: 0.32,
      defaultCamera: cam(22, 8, 4.7, 1.0, -0.45, 40),
      defaultLighting: LIGHT_CRISP_DAY,
      defaultPoseId: 'comp-cat-lap',
      defaultRightItem: 'fishing-rod',
      defaultCompanion: { type: 'cat', variant: 'tuxedo', placement: 'left-ground', scale: 1 },
    },
    recipe: {
      id: 'bamboo-panda-stream',
      seed: 704,
      topology: 'fishing-dock',
      structure: 'none',
      surfaceBlock: 'grass-jungle',
      subBlock: 'dirt',
      stoneBlock: 'mossy-cobble',
      platformBlock: 'mossy-cobble',
      accentBlock: 'bamboo-block',
      treeStyle: 'bamboo',
      treeCount: 16,
      liquid: 'tropical-water',
      liquidY: -0.78,
      flora: 'pond-reeds',
      particles: 'fireflies',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: 152,
      sunElevationDeg: 32,
      pointLights: [],
    },
  },
  {
    preset: {
      id: 'starlit-observatory-cliff',
      name: 'Starlit Observatory Cliff',
      category: 'Fantasy & Seasons',
      description:
        'Celestial mountain peak crowned with a copper-domed stone observatory and brass stargazing telescope under a full moon.',
      swatch: ['#3b82f6', '#f59e0b'],
      skyMood: 'night',
      fogColor: '#131d3d',
      fogDensity: 0.34,
      defaultCamera: cam(-24, 6, 5.0, 1.08, 0.54, 42),
      defaultLighting: LIGHT_NIGHT_MOON,
      defaultPoseId: 'thumb-sneak-spy',
      defaultRightItem: 'spyglass',
      defaultLeftItem: 'lantern',
    },
    recipe: {
      id: 'starlit-observatory-cliff',
      seed: 705,
      topology: 'mountain-cliff',
      structure: 'observatory',
      surfaceBlock: 'stone-bricks',
      subBlock: 'deepslate',
      stoneBlock: 'deepslate-tiles',
      platformBlock: 'stone-bricks',
      accentBlock: 'copper-block',
      treeStyle: 'spruce',
      treeCount: 4,
      liquid: 'none',
      liquidY: -10,
      flora: 'none',
      particles: 'end-motes',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 15,
      sunAzimuthDeg: -162,
      sunElevationDeg: 32,
      pointLights: [
        { x: 3.5, y: 4.2, z: -5.8, color: '#ffd166', intensity: 3.2, distance: 12 },
        { x: -2.2, y: 2.0, z: -2.4, color: '#60a5fa', intensity: 2.2, distance: 8 },
      ],
    },
  },
  {
    preset: {
      id: 'haunted-moon-graveyard',
      name: 'Haunted Moon Graveyard',
      category: 'Fantasy & Seasons',
      description:
        'Spooky moonlit hillside dotted with weathered tombstones, gnarled dead trees, cyan soul lanterns, and glowing jack-o-lanterns.',
      swatch: ['#22d3ee', '#312e81'],
      skyMood: 'night',
      fogColor: '#111a2e',
      fogDensity: 0.56,
      defaultCamera: cam(22, 6, 4.9, 1.05, -0.48, 42),
      defaultLighting: LIGHT_DEEP_DARK,
      defaultPoseId: 'comp-charged-ambush',
      defaultRightItem: 'soul-lantern',
      defaultLeftItem: 'shield',
      defaultCompanion: { type: 'creeper', variant: 'charged', placement: 'behind', scale: 1 },
    },
    recipe: {
      id: 'haunted-moon-graveyard',
      seed: 706,
      topology: 'graveyard-hill',
      structure: 'haunted-graveyard',
      surfaceBlock: 'coarse-dirt',
      subBlock: 'dirt',
      stoneBlock: 'mossy-cobble',
      platformBlock: 'mossy-cobble',
      accentBlock: 'deepslate',
      treeStyle: 'dead-gnarled',
      treeCount: 6,
      liquid: 'none',
      liquidY: -10,
      flora: 'mushrooms',
      particles: 'sculk-motes',
      indoor: false,
      hasHorizonSkirt: true,
      boundsRadius: 14,
      sunAzimuthDeg: 166,
      sunElevationDeg: 26,
      pointLights: [
        { x: -2.5, y: 2.2, z: -2.6, color: '#22d3ee', intensity: 3.0, distance: 9, flicker: true },
        { x: 2.8, y: 1.4, z: -3.5, color: '#ff8a2a', intensity: 2.6, distance: 8, flicker: true },
      ],
    },
  },
];

export const SCENE_PRESETS: ScenePreset[] = SCENE_ENTRIES.map((e) => e.preset);

const PRESET_MAP = new Map<string, ScenePreset>(
  SCENE_ENTRIES.map((e) => [e.preset.id, e.preset])
);

const RECIPE_MAP = new Map<string, SceneRecipe>(
  SCENE_ENTRIES.map((e) => [e.recipe.id, e.recipe])
);

export const DEFAULT_SCENE_ID = 'above-the-hill';

export function getScenePresetById(id: string): ScenePreset {
  return PRESET_MAP.get(id) ?? SCENE_ENTRIES[0].preset;
}

export function getSceneRecipe(id: string): SceneRecipe {
  return RECIPE_MAP.get(id) ?? SCENE_ENTRIES[0].recipe;
}
