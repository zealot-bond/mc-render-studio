import * as THREE from 'three';
import type {
  HandItemId,
  HeldItemConfig,
  ItemCategory,
  MinecraftItemMeta,
} from '../types/studio';

/** 1 Minecraft pixel = 1/16 world unit (matches minecraftRig.ts). */
const PX = 1 / 16;

// ============================================================================
// Public Catalog & Metadata (54 Authentic Minecraft Items across 6 Categories)
// ============================================================================

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Swords',
  'Tools',
  'Combat',
  'Light & Tech',
  'Food & Potions',
  'Blocks & Loot',
];

export const MINECRAFT_ITEMS: MinecraftItemMeta[] = [
  // Swords (6)
  { id: 'diamond-sword', name: 'Diamond Sword', category: 'Swords', accent: '#22d3ee' },
  { id: 'netherite-sword', name: 'Netherite Sword', category: 'Swords', accent: '#7c6f7a' },
  { id: 'golden-sword', name: 'Golden Sword', category: 'Swords', accent: '#facc15' },
  { id: 'iron-sword', name: 'Iron Sword', category: 'Swords', accent: '#cbd5e1' },
  { id: 'stone-sword', name: 'Stone Sword', category: 'Swords', accent: '#94a3b8' },
  { id: 'wooden-sword', name: 'Wooden Sword', category: 'Swords', accent: '#b4763c' },

  // Tools (12)
  { id: 'diamond-pickaxe', name: 'Diamond Pickaxe', category: 'Tools', accent: '#22d3ee' },
  { id: 'netherite-pickaxe', name: 'Netherite Pickaxe', category: 'Tools', accent: '#7c6f7a' },
  { id: 'golden-pickaxe', name: 'Golden Pickaxe', category: 'Tools', accent: '#fbbf24' },
  { id: 'iron-pickaxe', name: 'Iron Pickaxe', category: 'Tools', accent: '#cbd5e1' },
  { id: 'diamond-axe', name: 'Diamond Axe', category: 'Tools', accent: '#22d3ee' },
  { id: 'netherite-axe', name: 'Netherite Axe', category: 'Tools', accent: '#7c6f7a' },
  { id: 'diamond-shovel', name: 'Diamond Shovel', category: 'Tools', accent: '#22d3ee' },
  { id: 'diamond-hoe', name: 'Diamond Hoe', category: 'Tools', accent: '#22d3ee' },
  { id: 'fishing-rod', name: 'Fishing Rod', category: 'Tools', accent: '#ef4444' },
  { id: 'shears', name: 'Shears', category: 'Tools', accent: '#cbd5e1' },
  { id: 'flint-and-steel', name: 'Flint & Steel', category: 'Tools', accent: '#f97316' },
  { id: 'brush', name: 'Brush', category: 'Tools', accent: '#d97706' },

  // Combat (10)
  { id: 'bow', name: 'Bow', category: 'Combat', accent: '#a16207' },
  { id: 'crossbow', name: 'Crossbow', category: 'Combat', accent: '#92400e' },
  { id: 'trident', name: 'Trident', category: 'Combat', accent: '#2dd4bf' },
  { id: 'mace', name: 'Mace', category: 'Combat', accent: '#94a3b8' },
  { id: 'shield', name: 'Shield', category: 'Combat', accent: '#94a3b8' },
  { id: 'totem-of-undying', name: 'Totem of Undying', category: 'Combat', accent: '#facc15' },
  { id: 'ender-pearl', name: 'Ender Pearl', category: 'Combat', emissive: true, accent: '#0d9488' },
  { id: 'eye-of-ender', name: 'Eye of Ender', category: 'Combat', emissive: true, accent: '#22c55e' },
  { id: 'fire-charge', name: 'Fire Charge', category: 'Combat', emissive: true, accent: '#f97316' },
  { id: 'splash-potion', name: 'Splash Potion', category: 'Combat', emissive: true, accent: '#ec4899' },

  // Light & Tech (8)
  { id: 'torch', name: 'Torch', category: 'Light & Tech', emissive: true, accent: '#f97316' },
  { id: 'soul-torch', name: 'Soul Torch', category: 'Light & Tech', emissive: true, accent: '#22d3ee' },
  { id: 'lantern', name: 'Lantern', category: 'Light & Tech', emissive: true, accent: '#fbbf24' },
  { id: 'soul-lantern', name: 'Soul Lantern', category: 'Light & Tech', emissive: true, accent: '#38bdf8' },
  { id: 'spyglass', name: 'Spyglass', category: 'Light & Tech', accent: '#c084fc' },
  { id: 'compass', name: 'Compass', category: 'Light & Tech', accent: '#ef4444' },
  { id: 'clock', name: 'Clock', category: 'Light & Tech', accent: '#eab308' },
  { id: 'redstone-torch', name: 'Redstone Torch', category: 'Light & Tech', emissive: true, accent: '#ef4444' },

  // Food & Potions (8)
  { id: 'golden-apple', name: 'Golden Apple', category: 'Food & Potions', accent: '#facc15' },
  { id: 'enchanted-apple', name: 'Enchanted Apple', category: 'Food & Potions', emissive: true, accent: '#d946ef' },
  { id: 'steak', name: 'Steak', category: 'Food & Potions', accent: '#9a3412' },
  { id: 'cooked-chicken', name: 'Cooked Chicken', category: 'Food & Potions', accent: '#d97706' },
  { id: 'health-potion', name: 'Health Potion', category: 'Food & Potions', emissive: true, accent: '#ef4444' },
  { id: 'water-bucket', name: 'Water Bucket', category: 'Food & Potions', accent: '#3b82f6' },
  { id: 'lava-bucket', name: 'Lava Bucket', category: 'Food & Potions', emissive: true, accent: '#f97316' },
  { id: 'book-and-quill', name: 'Book & Quill', category: 'Food & Potions', accent: '#b45309' },

  // Blocks & Loot (10)
  { id: 'diamond', name: 'Diamond', category: 'Blocks & Loot', accent: '#22d3ee' },
  { id: 'emerald', name: 'Emerald', category: 'Blocks & Loot', accent: '#10b981' },
  { id: 'gold-ingot', name: 'Gold Ingot', category: 'Blocks & Loot', accent: '#facc15' },
  { id: 'netherite-ingot', name: 'Netherite Ingot', category: 'Blocks & Loot', accent: '#645b66' },
  { id: 'grass-block', name: 'Grass Block', category: 'Blocks & Loot', accent: '#4ade80' },
  { id: 'diamond-block', name: 'Diamond Block', category: 'Blocks & Loot', accent: '#22d3ee' },
  { id: 'tnt-block', name: 'TNT', category: 'Blocks & Loot', accent: '#ef4444' },
  { id: 'ender-chest', name: 'Ender Chest', category: 'Blocks & Loot', emissive: true, accent: '#a855f7' },
  { id: 'carved-pumpkin', name: 'Carved Pumpkin', category: 'Blocks & Loot', accent: '#f97316' },
  { id: 'cake', name: 'Cake', category: 'Blocks & Loot', accent: '#f43f5e' },
];

const ITEM_META_MAP = new Map<HandItemId, MinecraftItemMeta>(
  MINECRAFT_ITEMS.map((item) => [item.id, item])
);

const LEGACY_ALIASES: Record<string, HandItemId> = {
  sword: 'diamond-sword',
  pickaxe: 'golden-pickaxe',
};

export function getItemMeta(id: HandItemId): MinecraftItemMeta | undefined {
  if (!id || id === 'none') return undefined;
  return ITEM_META_MAP.get(id);
}

// ============================================================================
// Pixel-Art Grids (16x16) & Material Palettes
// ============================================================================

type SpriteHoldMode = 'tool' | 'tool-flip' | 'handheld' | 'totem' | 'upright';

interface VoxelSpriteSpec {
  grid: string[];
  palette: Record<string, string>;
  emissiveChars?: string[];
  emissiveIntensity?: number;
  holdMode: SpriteHoldMode;
  pivotPx?: [number, number];
  voxelSize?: number;
  thickness?: number;
  roughness?: number;
  metalness?: number;
  alwaysEnchanted?: boolean;
}

const SWORD_GRID = [
  '.............DD.',
  '............DLBD',
  '...........DLBBD',
  '..........DLBBD.',
  '.........DLBBD..',
  '........DLBBD...',
  '.......DLBBD....',
  '..GG..DLBBD.....',
  '...GGDLBBD......',
  '....GGGTD.......',
  '...WWGGG........',
  '..WW..GG........',
  '.WW.............',
  'PW..............',
  'PP..............',
  '................',
];

const PICKAXE_GRID = [
  '.....DDDDDD.....',
  '...DDLLBBBBDD...',
  '..DLBBDDDDDBBD..',
  '..DD....WW.DBBD.',
  '.......WW...DBD.',
  '......WW....DBD.',
  '.....WW......DD.',
  '....WW..........',
  '...WW...........',
  '..WW............',
  '.WW.............',
  'WW..............',
  'W...............',
  '................',
  '................',
  '................',
];

// Classic inventory orientation (blade top-left); 3D uses holdMode:'tool-flip' so blade faces forward-down!
const AXE_GRID = [
  '.......DDDD.....',
  '.....DDLLBBD....',
  '....DLLBBBBD....',
  '...DLBBBBBWBD...',
  '...DBBBBBWWDD...',
  '....DBBDWW......',
  '.....DDWW.......',
  '......WW........',
  '.....WW.........',
  '....WW..........',
  '...WW...........',
  '..WW............',
  '.WW.............',
  'WW..............',
  '................',
  '................',
];

const SHOVEL_GRID = [
  '...........DDDD.',
  '..........DLLBBD',
  '.........DLLBBBD',
  '.........DLBBBBD',
  '.........DBBBBD.',
  '........WWDBDD..',
  '.......WW.......',
  '......WW........',
  '.....WW.........',
  '....WW..........',
  '...WW...........',
  '..WW............',
  '.WW.............',
  'WW..............',
  '................',
  '................',
];

// Classic inventory orientation (hoe prong top-left); 3D flips across diagonal so tine faces forward-down!
const HOE_GRID = [
  '.....DDDDDD.....',
  '....DLLBBBBD....',
  '...DLBBDDDBBD...',
  '...DDD....WWDD..',
  '.........WW.....',
  '........WW......',
  '.......WW.......',
  '......WW........',
  '.....WW.........',
  '....WW..........',
  '...WW...........',
  '..WW............',
  '.WW.............',
  'WW..............',
  '................',
  '................',
];

interface TierColors {
  D: string; // dark outline
  B: string; // main body
  L: string; // bright highlight
  G: string; // guard
  T: string; // guard shadow
  P: string; // pommel
  W: string; // wood handle
  roughness: number;
  metalness: number;
}

const TIERS: Record<string, TierColors> = {
  diamond: {
    D: '#0e7490',
    B: '#22d3ee',
    L: '#a5f3fc',
    G: '#155e75',
    T: '#083344',
    P: '#22d3ee',
    W: '#7c4a1d',
    roughness: 0.26,
    metalness: 0.32,
  },
  netherite: {
    D: '#27232a',
    B: '#524957',
    L: '#85788c',
    G: '#3b3340',
    T: '#1e1a21',
    P: '#6b5e70',
    W: '#4a251d',
    roughness: 0.34,
    metalness: 0.62,
  },
  golden: {
    D: '#b45309',
    B: '#facc15',
    L: '#fef08a',
    G: '#d97706',
    T: '#78350f',
    P: '#fde047',
    W: '#7c4a1d',
    roughness: 0.22,
    metalness: 0.68,
  },
  iron: {
    D: '#475569',
    B: '#cbd5e1',
    L: '#f8fafc',
    G: '#64748b',
    T: '#334155',
    P: '#94a3b8',
    W: '#7c4a1d',
    roughness: 0.28,
    metalness: 0.58,
  },
  stone: {
    D: '#4b5563',
    B: '#9ca3af',
    L: '#d1d5db',
    G: '#6b7280',
    T: '#374151',
    P: '#6b7280',
    W: '#7c4a1d',
    roughness: 0.78,
    metalness: 0.06,
  },
  wooden: {
    D: '#6b421f',
    B: '#b8844c',
    L: '#d9ab73',
    G: '#7c4a1d',
    T: '#523012',
    P: '#8f5b28',
    W: '#5c3614',
    roughness: 0.84,
    metalness: 0.02,
  },
};

function makeTierSprite(
  grid: string[],
  tierKey: keyof typeof TIERS,
  holdMode: SpriteHoldMode,
  pivotPx: [number, number],
  voxelSize = 0.047
): VoxelSpriteSpec {
  const t = TIERS[tierKey];
  return {
    grid,
    palette: {
      D: t.D,
      B: t.B,
      L: t.L,
      G: t.G,
      T: t.T,
      P: t.P,
      W: t.W,
    },
    holdMode,
    pivotPx,
    voxelSize,
    thickness: voxelSize,
    roughness: t.roughness,
    metalness: t.metalness,
  };
}

const SPRITE_SPECS: Record<string, VoxelSpriteSpec> = {
  // Swords
  'diamond-sword': makeTierSprite(SWORD_GRID, 'diamond', 'tool', [3.2, 12.6], 0.048),
  'netherite-sword': makeTierSprite(SWORD_GRID, 'netherite', 'tool', [3.2, 12.6], 0.048),
  'golden-sword': makeTierSprite(SWORD_GRID, 'golden', 'tool', [3.2, 12.6], 0.048),
  'iron-sword': makeTierSprite(SWORD_GRID, 'iron', 'tool', [3.2, 12.6], 0.048),
  'stone-sword': makeTierSprite(SWORD_GRID, 'stone', 'tool', [3.2, 12.6], 0.048),
  'wooden-sword': makeTierSprite(SWORD_GRID, 'wooden', 'tool', [3.2, 12.6], 0.048),

  // Pickaxes
  'diamond-pickaxe': makeTierSprite(PICKAXE_GRID, 'diamond', 'tool', [3.2, 11.4], 0.048),
  'netherite-pickaxe': makeTierSprite(PICKAXE_GRID, 'netherite', 'tool', [3.2, 11.4], 0.048),
  'golden-pickaxe': makeTierSprite(PICKAXE_GRID, 'golden', 'tool', [3.2, 11.4], 0.048),
  'iron-pickaxe': makeTierSprite(PICKAXE_GRID, 'iron', 'tool', [3.2, 11.4], 0.048),

  // Axes (flipped across diagonal in 3D so blade faces forward-down)
  'diamond-axe': makeTierSprite(AXE_GRID, 'diamond', 'tool-flip', [3.0, 12.2], 0.048),
  'netherite-axe': makeTierSprite(AXE_GRID, 'netherite', 'tool-flip', [3.0, 12.2], 0.048),

  // Shovel & Hoe
  'diamond-shovel': makeTierSprite(SHOVEL_GRID, 'diamond', 'tool', [3.0, 12.2], 0.048),
  'diamond-hoe': makeTierSprite(HOE_GRID, 'diamond', 'tool-flip', [3.0, 12.2], 0.048),

  // Tools (handheld sprites)
  shears: {
    grid: [
      '................',
      '.........DDD....',
      '........DLLBD...',
      '.......DLBBD....',
      '......DLBBD.....',
      '.....DLBBD..DDD.',
      '....DLBBD..DLBBD',
      '....DBBD..DLBBD.',
      '...DKRDDDDLBBD..',
      '..DKRRRKKBBBD...',
      '..DR..DRKKDD....',
      '..DR..DR........',
      '..DDRDDR........',
      '....DD..........',
      '................',
      '................',
    ],
    palette: {
      D: '#475569',
      B: '#cbd5e1',
      L: '#f8fafc',
      K: '#334155',
      R: '#991b1b',
    },
    holdMode: 'tool',
    pivotPx: [4.5, 10.5],
    voxelSize: 0.036,
    thickness: 0.036,
    roughness: 0.3,
    metalness: 0.55,
  },

  'flint-and-steel': {
    grid: [
      '................',
      '.....DDDDD......',
      '....DLLBBBD.....',
      '...DLBDDDDBD....',
      '...DBD...DBD....',
      '...DBD....DD....',
      '...DBD..FFF.....',
      '...DBD.FKKFF....',
      '....DD.FKKKKF...',
      '.......FKKKKSF..',
      '........FKKSSF..',
      '.........FFFF...',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#475569',
      B: '#cbd5e1',
      L: '#f8fafc',
      F: '#1e293b',
      K: '#334155',
      S: '#fb923c',
    },
    emissiveChars: ['S'],
    emissiveIntensity: 1.5,
    holdMode: 'handheld',
    voxelSize: 0.033,
    thickness: 0.034,
    roughness: 0.38,
    metalness: 0.45,
  },

  brush: {
    grid: [
      '...........TTT..',
      '..........TYYYT.',
      '.........TYYYYYT',
      '.........TYYYYT.',
      '........CCYTYT..',
      '.......CCKCCT...',
      '......WWCC......',
      '.....WW.........',
      '....WW..........',
      '...WW...........',
      '..WW............',
      '.WW.............',
      'WW..............',
      '................',
      '................',
      '................',
    ],
    palette: {
      T: '#92400e',
      Y: '#eab308',
      C: '#c2693a',
      K: '#7c3a1d',
      W: '#7c4a1d',
    },
    holdMode: 'tool',
    pivotPx: [3.2, 11.8],
    voxelSize: 0.042,
    thickness: 0.042,
    roughness: 0.55,
    metalness: 0.25,
  },

  // Combat sprites
  'totem-of-undying': {
    grid: [
      '.....DDDDDD.....',
      '....DGGGGGGD....',
      '....DGLGGLGD....',
      '....DGEGGEGD....',
      '....DGGGGGGD....',
      '.DDDDGGTTGGDDDD.',
      'DGGLLGGGGGGLLGGD',
      'DGGGGDGGGGDGGGGD',
      '.DDDDDGGGGDDDDD.',
      '.....DGLGGD.....',
      '.....DGGGGD.....',
      '.....DGGTTD.....',
      '......DGGD......',
      '......DDDD......',
      '................',
      '................',
    ],
    palette: {
      D: '#92400e',
      G: '#facc15',
      L: '#fef08a',
      T: '#d97706',
      E: '#10b981',
    },
    emissiveChars: ['E'],
    emissiveIntensity: 1.7,
    holdMode: 'totem',
    voxelSize: 0.034,
    thickness: 0.038,
    roughness: 0.24,
    metalness: 0.62,
  },

  'ender-pearl': {
    grid: [
      '................',
      '................',
      '.....DDDDDD.....',
      '...DDTTTTTTDD...',
      '..DTTCCBBCCCTD..',
      '..DTCBBLBBCTTD..',
      '.DTCBBLBBBCTTD..',
      '.DTCBBBBBBCTTD..',
      '.DTTCBCCCCTTTD..',
      '..DTTTCCCTTTD...',
      '..DDTTTTTTTDD...',
      '....DDTTTDD.....',
      '......DDD.......',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#042f2e',
      T: '#115e59',
      C: '#0d9488',
      B: '#2dd4bf',
      L: '#ccfbf1',
    },
    emissiveChars: ['B', 'L'],
    emissiveIntensity: 1.15,
    holdMode: 'handheld',
    voxelSize: 0.032,
    thickness: 0.036,
    roughness: 0.18,
    metalness: 0.2,
  },

  'eye-of-ender': {
    grid: [
      '................',
      '................',
      '.....DDDDDD.....',
      '...DDTTTTTTDD...',
      '..DTTGGGGGGTTD..',
      '..DTGGLKKLGGTD..',
      '.DTGGLLKKLLGGTD.',
      '.DTGGLLKKLLGGTD.',
      '.DTTGGKKKKGGTTD.',
      '..DTTGGGGGGTTD..',
      '..DDTTTTTTTTDD..',
      '....DDTTTTDD....',
      '......DDDD......',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#042f2e',
      T: '#0f766e',
      G: '#22c55e',
      L: '#bbf7d0',
      K: '#052e16',
    },
    emissiveChars: ['G', 'L'],
    emissiveIntensity: 1.5,
    holdMode: 'handheld',
    voxelSize: 0.032,
    thickness: 0.036,
    roughness: 0.18,
    metalness: 0.15,
  },

  'fire-charge': {
    grid: [
      '................',
      '................',
      '.....KKKKKK.....',
      '...KKROOORRKK...',
      '..KROYYYYYYORK..',
      '..KOYWWYYYOORK..',
      '.KROYWYYYYOORK..',
      '.KROYYYYOOORKK..',
      '.KROOOYOOORKKK..',
      '..KROOOORRRKK...',
      '..KKRRRRRRKKK...',
      '....KKKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: {
      K: '#292524',
      R: '#b91c1c',
      O: '#f97316',
      Y: '#facc15',
      W: '#fef9c3',
    },
    emissiveChars: ['O', 'Y', 'W'],
    emissiveIntensity: 1.85,
    holdMode: 'handheld',
    voxelSize: 0.032,
    thickness: 0.038,
    roughness: 0.45,
    metalness: 0.05,
  },

  'splash-potion': {
    grid: [
      '......CCCC......',
      '......CCCC......',
      '.....GGGGG......',
      '......GGG.......',
      '.....G...G......',
      '....G..L..G.....',
      '...G.PPPPP.G....',
      '..G.PPLPPPP.G...',
      '..G.PPPPPPM.G...',
      '..G.PPPPPMM.G...',
      '..G.PPMMMMM.G...',
      '...G.MMMMM.G....',
      '....GGGGGGG.....',
      '................',
      '................',
      '................',
    ],
    palette: {
      C: '#92400e',
      G: '#cbd5e1',
      L: '#fbcfe8',
      P: '#ec4899',
      M: '#be185d',
    },
    emissiveChars: ['P', 'L'],
    emissiveIntensity: 1.25,
    holdMode: 'upright',
    voxelSize: 0.033,
    thickness: 0.038,
    roughness: 0.16,
    metalness: 0.1,
  },

  // Light & Tech sprites
  compass: {
    grid: [
      '................',
      '.....DDDDDD.....',
      '...DDSSSSSSDD...',
      '..DSWWWWWWWWSD..',
      '..DSWWWRRWWWSD..',
      '.DSWWWRRRWWWWSD.',
      '.DSWWWWRWWWWWSD.',
      '.DSWWWWKWWWWWSD.',
      '.DSWWWWBWWWWWSD.',
      '..DSWWBBBWWWSD..',
      '..DSWWWWWWWWSD..',
      '...DDSSSSSSDD...',
      '.....DDDDDD.....',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#334155',
      S: '#94a3b8',
      W: '#f1f5f9',
      R: '#ef4444',
      B: '#475569',
      K: '#1e293b',
    },
    emissiveChars: ['R'],
    emissiveIntensity: 0.7,
    holdMode: 'handheld',
    voxelSize: 0.032,
    thickness: 0.034,
    roughness: 0.28,
    metalness: 0.55,
  },

  clock: {
    grid: [
      '................',
      '.....DDDDDD.....',
      '...DDGGGGGGDD...',
      '..DGSBBBBBBGGD..',
      '..DGBBYYYBBBGD..',
      '.DGBBBYYYBBBBGD.',
      '.DGBBBBBBBBBBGD.',
      '.DGNNNNKKNNNNGD.',
      '.DGNNNNNNNNNNGD.',
      '..DGNNMNNNNNGD..',
      '..DGNNNNNNNNGD..',
      '...DDGGGGGGDD...',
      '.....DDDDDD.....',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#92400e',
      G: '#facc15',
      S: '#fef08a',
      B: '#38bdf8',
      Y: '#fde047',
      N: '#1e1b4b',
      K: '#0f172a',
      M: '#e2e8f0',
    },
    emissiveChars: ['Y'],
    emissiveIntensity: 0.9,
    holdMode: 'handheld',
    voxelSize: 0.032,
    thickness: 0.034,
    roughness: 0.25,
    metalness: 0.62,
  },

  // Food & Potions sprites
  'golden-apple': {
    grid: [
      '........WW......',
      '.......WW.......',
      '....DDDDDDDD....',
      '...DGGLLLLGGD...',
      '..DGLGGGGGGGGD..',
      '..DGLGGGGGGGGD..',
      '..DGGGGGGGGGGD..',
      '..DGGGGGGGGGGD..',
      '..DGGGGGGGGTTD..',
      '...DGGGGGGTTD...',
      '...DGGGGGGTD....',
      '....DGGGGTD.....',
      '.....DDGDD......',
      '................',
      '................',
      '................',
    ],
    palette: {
      W: '#78350f',
      D: '#92400e',
      G: '#facc15',
      L: '#fef9c3',
      T: '#d97706',
    },
    holdMode: 'handheld',
    voxelSize: 0.032,
    thickness: 0.036,
    roughness: 0.22,
    metalness: 0.62,
  },

  'enchanted-apple': {
    grid: [
      '........WW......',
      '.......WW.......',
      '....DDDDDDDD....',
      '...DGGLLLLGGD...',
      '..DGLGGGGGGGGD..',
      '..DGLGGGGGGGGD..',
      '..DGGGGGGGGGGD..',
      '..DGGGGGGGGGGD..',
      '..DGGGGGGGGTTD..',
      '...DGGGGGGTTD...',
      '...DGGGGGGTD....',
      '....DGGGGTD.....',
      '.....DDGDD......',
      '................',
      '................',
      '................',
    ],
    palette: {
      W: '#78350f',
      D: '#a21caf',
      G: '#facc15',
      L: '#fef08a',
      T: '#d97706',
    },
    emissiveChars: ['L'],
    emissiveIntensity: 0.75,
    holdMode: 'handheld',
    voxelSize: 0.032,
    thickness: 0.036,
    roughness: 0.2,
    metalness: 0.65,
    alwaysEnchanted: true,
  },

  steak: {
    grid: [
      '................',
      '................',
      '......DDDDDD....',
      '....DDMMMMMMDD..',
      '...DMMLLMMMMMMD.',
      '..DMMLMMBMMMMMD.',
      '..DMMMMBBMMMMD..',
      '..DMMBMMMMMMMD..',
      '..DMMMMMMBBMD...',
      '...DMMMMBMMD....',
      '....DDMMMMD.....',
      '......DDDD......',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#451a03',
      M: '#9a3412',
      B: '#7c2d12',
      L: '#d97706',
    },
    holdMode: 'handheld',
    voxelSize: 0.032,
    thickness: 0.036,
    roughness: 0.62,
    metalness: 0.04,
  },

  'cooked-chicken': {
    grid: [
      '................',
      '......DDDDD.....',
      '....DDLLLLDDD...',
      '...DLLBBBBBBDD..',
      '..DLBBBBBBBBBD..',
      '..DBBBBBBBBBBD..',
      '..DBBBBBBBBBTD..',
      '...DBBBBBBBTD...',
      '....DDBBBBTD....',
      '......WWDDDD....',
      '.....WW.........',
      '....WW..........',
      '...WW...........',
      '..WW............',
      '................',
      '................',
    ],
    palette: {
      D: '#78350f',
      B: '#d97706',
      L: '#fbbf24',
      T: '#92400e',
      W: '#f8fafc',
    },
    holdMode: 'handheld',
    voxelSize: 0.033,
    thickness: 0.036,
    roughness: 0.58,
    metalness: 0.05,
  },

  'health-potion': {
    grid: [
      '......CCCC......',
      '......CCCC......',
      '.....GGGGGG.....',
      '......G..G......',
      '......G..G......',
      '.....G....G.....',
      '....G.LLLL.G....',
      '...G.LRRRRR.G...',
      '...G.LRRRRR.G...',
      '...G.RRRRRD.G...',
      '...G.RRRDDD.G...',
      '....G.DDDD.G....',
      '.....GGGGGG.....',
      '................',
      '................',
      '................',
    ],
    palette: {
      C: '#92400e',
      G: '#cbd5e1',
      L: '#fca5a5',
      R: '#ef4444',
      D: '#b91c1c',
    },
    emissiveChars: ['R', 'L'],
    emissiveIntensity: 1.35,
    holdMode: 'upright',
    voxelSize: 0.033,
    thickness: 0.038,
    roughness: 0.16,
    metalness: 0.1,
  },

  'water-bucket': {
    grid: [
      '................',
      '....DDDDDDDD....',
      '...DSSSSSSSSSD..',
      '..DSWWWWWWWWSD..',
      '..DSWLLLLWWWD...',
      '..DSWWWWWWWSD...',
      '...DSSSSSSSSSD..',
      '...DSSBBBBSSD...',
      '...DSSBBBBSSD...',
      '....DSBBBBSD....',
      '....DSBBBBSD....',
      '.....DSBBSD.....',
      '......DDDD......',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#334155',
      S: '#cbd5e1',
      B: '#94a3b8',
      W: '#2563eb',
      L: '#60a5fa',
    },
    holdMode: 'upright',
    voxelSize: 0.034,
    thickness: 0.038,
    roughness: 0.28,
    metalness: 0.52,
  },

  'lava-bucket': {
    grid: [
      '................',
      '....DDDDDDDD....',
      '...DSSSSSSSSSD..',
      '..DSOOOOOOOOOD..',
      '..DSOYYYYOOOD...',
      '..DSOOYOOOOOSD..',
      '...DSSSSSSSSSD..',
      '...DSSBBBBSSD...',
      '...DSSBBBBSSD...',
      '....DSBBBBSD....',
      '....DSBBBBSD....',
      '.....DSBBSD.....',
      '......DDDD......',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#334155',
      S: '#cbd5e1',
      B: '#94a3b8',
      O: '#f97316',
      Y: '#fef08a',
    },
    emissiveChars: ['O', 'Y'],
    emissiveIntensity: 1.85,
    holdMode: 'upright',
    voxelSize: 0.034,
    thickness: 0.038,
    roughness: 0.3,
    metalness: 0.48,
  },

  'book-and-quill': {
    grid: [
      '...........FFF..',
      '..........FFFFF.',
      '.........FFQFF..',
      '....DDDDDFQFF...',
      '...DBBBBBBQF....',
      '..DBBBBBBBQD....',
      '..DBBBGBBBPPD...',
      '..DBBBGBBPPPD...',
      '..DBBBBBPPPPD...',
      '..DBBBBBPPPD....',
      '..DBBBBBPPD.....',
      '...DDDDDDD......',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#451a03',
      B: '#92400e',
      G: '#facc15',
      P: '#fef3c7',
      F: '#f8fafc',
      Q: '#cbd5e1',
    },
    holdMode: 'handheld',
    voxelSize: 0.034,
    thickness: 0.038,
    roughness: 0.62,
    metalness: 0.1,
  },

  // Blocks & Loot (flat gem/ingot sprites)
  diamond: {
    grid: [
      '................',
      '.....DDDDDD.....',
      '....DLLLLBBD....',
      '...DLWLLBBBBD...',
      '..DLLLBBBBBBBD..',
      '..DLBBBBBBBBBD..',
      '..DBBBBBBBTTBD..',
      '...DBBBBBTTBD...',
      '....DBBBTTBD....',
      '.....DBTTBD.....',
      '......DBBD......',
      '.......DD.......',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#0e7490',
      B: '#22d3ee',
      L: '#a5f3fc',
      W: '#ecfeff',
      T: '#0891b2',
    },
    holdMode: 'handheld',
    voxelSize: 0.033,
    thickness: 0.038,
    roughness: 0.16,
    metalness: 0.35,
  },

  emerald: {
    grid: [
      '................',
      '......DDDD......',
      '....DDLLLLDD....',
      '...DLLWLLGGGD...',
      '...DLGGGGGGGD...',
      '...DLGGGGGTTD...',
      '...DGGGGGGTTD...',
      '...DGGGGGTTTD...',
      '...DGGGGTTTTD...',
      '....DDGGTTDD....',
      '......DDDD......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#065f46',
      G: '#10b981',
      L: '#6ee7b7',
      W: '#ecfdf5',
      T: '#047857',
    },
    holdMode: 'handheld',
    voxelSize: 0.033,
    thickness: 0.038,
    roughness: 0.16,
    metalness: 0.3,
  },

  'gold-ingot': {
    grid: [
      '................',
      '................',
      '................',
      '.......DDDDDD...',
      '.....DDLLLLGGD..',
      '....DLLGGGGGGGD.',
      '...DLGGGGGGGGTD.',
      '..DGGGGGGGGTTD..',
      '..DGGGGGGTTTD...',
      '..DDGGGGTTDD....',
      '....DDDDDD......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#92400e',
      G: '#facc15',
      L: '#fef08a',
      T: '#d97706',
    },
    holdMode: 'handheld',
    voxelSize: 0.034,
    thickness: 0.04,
    roughness: 0.22,
    metalness: 0.72,
  },

  'netherite-ingot': {
    grid: [
      '................',
      '................',
      '................',
      '.......DDDDDD...',
      '.....DDLLLLGGD..',
      '....DLLGGGGGGGD.',
      '...DLGGGGGGGGTD.',
      '..DGGGGGGGGTTD..',
      '..DGGGGGGTTTD...',
      '..DDGGGGTTDD....',
      '....DDDDDD......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: {
      D: '#1c1917',
      G: '#57534e',
      L: '#8c838a',
      T: '#38333a',
    },
    holdMode: 'handheld',
    voxelSize: 0.034,
    thickness: 0.04,
    roughness: 0.34,
    metalness: 0.68,
  },
};

// Dedicated 16x16 icons for 3D multi-part non-cube items (used by getItemThumbnail)
const THUMB_ONLY_GRIDS: Record<string, { grid: string[]; palette: Record<string, string> }> = {
  'fishing-rod': {
    grid: [
      '...........WW...',
      '..........WWS...',
      '.........WW.S...',
      '........WW..S...',
      '.......WW...S...',
      '......WW....S...',
      '.....WW.....S...',
      '....WW......S...',
      '...WW......RRR..',
      '..WW.......RRR..',
      '.WW........WWW..',
      'WW..........H...',
      '............HH..',
      '................',
      '................',
      '................',
    ],
    palette: { W: '#7c4a1d', S: '#cbd5e1', R: '#ef4444', H: '#94a3b8' },
  },
  bow: {
    grid: [
      '......DDD.......',
      '....DDWWDS......',
      '...DWW..DS......',
      '..DW.....S......',
      '.DW......S......',
      '.DW....AAS......',
      'DW..KKAAAS......',
      'DW.....AAS......',
      '.DW......S......',
      '.DW......S......',
      '..DW.....S......',
      '...DWW..DS......',
      '....DDWWDS......',
      '......DDD.......',
      '................',
      '................',
    ],
    palette: { D: '#451a03', W: '#92400e', S: '#e2e8f0', A: '#b45309', K: '#cbd5e1' },
  },
  crossbow: {
    grid: [
      '......WW........',
      '.....W..S.......',
      '....W....S......',
      '...W..KK..S.....',
      '..W...KK...S....',
      '..W..WWWWWWWS...',
      '...WWWWWIIIWW...',
      '....SSWWWWWWW...',
      '.....S..WW..W...',
      '......S..W..W...',
      '.......S...W....',
      '........S.W.....',
      '.........WW.....',
      '................',
      '................',
      '................',
    ],
    palette: { W: '#7c4a1d', S: '#e2e8f0', I: '#94a3b8', K: '#cbd5e1' },
  },
  trident: {
    grid: [
      '........L..L..L.',
      '........C..C..C.',
      '........C..C..C.',
      '........DDCDCDD.',
      '.........DCLCD..',
      '.........DC.CD..',
      '........DDCD....',
      '.......DCC......',
      '......DCC.......',
      '.....DCC........',
      '....DCC.........',
      '...DCC..........',
      '..DCC...........',
      '.DCC............',
      'DC..............',
      '................',
    ],
    palette: { L: '#ccfbf1', C: '#2dd4bf', D: '#0f766e' },
  },
  mace: {
    grid: [
      '........DDDDDD..',
      '.......DSSSSSSD.',
      '.......DSLKKLSD.',
      '.......DSKLLKSD.',
      '.......DSSSSSSD.',
      '........DDDDDD..',
      '.......BB.......',
      '......BB........',
      '.....BB.........',
      '....BB..........',
      '...BB...........',
      '..BB............',
      '.BB.............',
      'BB..............',
      '................',
      '................',
    ],
    palette: { D: '#1e293b', S: '#64748b', L: '#cbd5e1', K: '#334155', B: '#93c5fd' },
  },
  shield: {
    grid: [
      '................',
      '...SSSSSSSSSS...',
      '...SWWWWWWWWS...',
      '...SWWDDDDWWS...',
      '...SWWDDDDWWS...',
      '...SWWDSSDWWS...',
      '...SWWDSSDWWS...',
      '...SWWDDDDWWS...',
      '...SWWDDDDWWS...',
      '...SWWDDDDWWS...',
      '...SWWWWWWWWS...',
      '...SSSSSSSSSS...',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: { S: '#94a3b8', W: '#92400e', D: '#78350f' },
  },
  torch: {
    grid: [
      '................',
      '.......YY.......',
      '......YOOY......',
      '......OOOO......',
      '......RRRR......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......DDDD......',
      '................',
      '................',
    ],
    palette: { Y: '#fef08a', O: '#f97316', R: '#ea580c', W: '#92400e', D: '#5c3614' },
  },
  'soul-torch': {
    grid: [
      '................',
      '.......LL.......',
      '......LCCY......',
      '......CCCC......',
      '......TTTT......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......DDDD......',
      '................',
      '................',
    ],
    palette: { L: '#ecfeff', C: '#22d3ee', Y: '#67e8f9', T: '#0891b2', W: '#78350f', D: '#451a03' },
  },
  'redstone-torch': {
    grid: [
      '................',
      '.......PP.......',
      '......PRRP......',
      '......RRRR......',
      '......KKKK......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......WWWW......',
      '......WDDW......',
      '......DDDD......',
      '................',
      '................',
    ],
    palette: { P: '#fca5a5', R: '#ef4444', K: '#991b1b', W: '#92400e', D: '#5c3614' },
  },
  lantern: {
    grid: [
      '......IIII......',
      '.....I....I.....',
      '.....IIIIII.....',
      '....IIIIIIII....',
      '....IYYYYYYI....',
      '....IYOOOOYI....',
      '....IYOLLOYI....',
      '....IYOOOOYI....',
      '....IYYYYYYI....',
      '....IIIIIIII....',
      '.....IIIIII.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: { I: '#334155', Y: '#fbbf24', O: '#f97316', L: '#fef9c3' },
  },
  'soul-lantern': {
    grid: [
      '......IIII......',
      '.....I....I.....',
      '.....IIIIII.....',
      '....IIIIIIII....',
      '....ICCCCCCI....',
      '....ICTTTTCI....',
      '....ICTLLTCI....',
      '....ICTTTTCI....',
      '....ICCCCCCI....',
      '....IIIIIIII....',
      '.....IIIIII.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: { I: '#334155', C: '#38bdf8', T: '#0284c7', L: '#e0f2fe' },
  },
  spyglass: {
    grid: [
      '..........AAAA..',
      '.........AALAA..',
      '........AAACA...',
      '.......GGCCA....',
      '......GGCCC.....',
      '.....CCCCG......',
      '....CCCC........',
      '...CCKK.........',
      '..CCKK..........',
      '.CCKK...........',
      'CCKK............',
      'KKK.............',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: { A: '#a855f7', L: '#e9d5ff', G: '#eab308', C: '#c2693a', K: '#7c3a1d' },
  },
};

// ============================================================================
// Merged Voxel Sprite Geometry Builder (Zero Internal Faces + Clean UVs)
// ============================================================================

function transposeAntiDiagonal(grid: string[]): string[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const out: string[] = [];
  for (let r = 0; r < cols; r++) {
    let line = '';
    for (let c = 0; c < rows; c++) {
      line += grid[rows - 1 - c][cols - 1 - r] ?? '.';
    }
    out.push(line);
  }
  return out;
}

function buildVoxelSpriteGeometry(
  rawGrid: string[],
  palette: Record<string, string>,
  voxelSize: number,
  thickness: number,
  options?: {
    pivotPx?: [number, number];
    transposeAntiDiag?: boolean;
    includePredicate?: (ch: string) => boolean;
  }
): THREE.BufferGeometry | null {
  const grid = options?.transposeAntiDiag ? transposeAntiDiagonal(rawGrid) : rawGrid;
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  let pivotCol = cols / 2;
  let pivotRow = rows / 2;
  if (options?.pivotPx) {
    if (options.transposeAntiDiag) {
      pivotCol = rows - options.pivotPx[1];
      pivotRow = cols - options.pivotPx[0];
    } else {
      pivotCol = options.pivotPx[0];
      pivotRow = options.pivotPx[1];
    }
  }

  const include = options?.includePredicate ?? ((ch: string) => Boolean(palette[ch]));

  const isFilled = (x: number, y: number): boolean => {
    if (y < 0 || y >= rows || x < 0 || x >= cols) return false;
    const ch = grid[y][x];
    return Boolean(palette[ch]) && include(ch);
  };

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmpColor = new THREE.Color();

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    n: [number, number, number],
    r: number,
    g: number,
    b: number,
    u0: number,
    v0: number,
    u1: number,
    v1: number
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    normals.push(...n, ...n, ...n, ...n);
    colors.push(r, g, b, r, g, b, r, g, b, r, g, b);
    uvs.push(u0, v1, u0, v0, u1, v0, u1, v1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  const halfT = thickness / 2;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const ch = grid[y][x];
      const hex = palette[ch];
      if (!hex || !include(ch)) continue;

      tmpColor.set(hex);
      const { r, g, b } = tmpColor;

      const x0 = (x - pivotCol) * voxelSize;
      const x1 = x0 + voxelSize;
      const y1 = (pivotRow - y) * voxelSize;
      const y0 = y1 - voxelSize;
      const z0 = -halfT;
      const z1 = halfT;

      const u0 = x / cols;
      const u1 = (x + 1) / cols;
      const v1 = 1 - y / rows;
      const v0 = 1 - (y + 1) / rows;

      // Front (+Z)
      pushQuad([x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [0, 0, 1], r, g, b, u0, v0, u1, v1);
      // Back (-Z)
      pushQuad([x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [0, 0, -1], r, g, b, u0, v0, u1, v1);

      if (!isFilled(x - 1, y)) {
        pushQuad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [-1, 0, 0], r, g, b, u0, v0, u1, v1);
      }
      if (!isFilled(x + 1, y)) {
        pushQuad([x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [1, 0, 0], r, g, b, u0, v0, u1, v1);
      }
      if (!isFilled(x, y - 1)) {
        pushQuad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], r, g, b, u0, v0, u1, v1);
      }
      if (!isFilled(x, y + 1)) {
        pushQuad([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0], r, g, b, u0, v0, u1, v1);
      }
    }
  }

  if (positions.length === 0) return null;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

// ============================================================================
// Enchanted Glint Shimmer Layer (Zero Z-fighting via polygonOffset + Additive)
// ============================================================================

let cachedGlintCanvas: HTMLCanvasElement | null = null;

function getGlintCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedGlintCanvas) return cachedGlintCanvas;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  // Seamless diagonal shimmer ribbons in classic Minecraft enchanted violet/magenta
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const diag1 = Math.sin(((x + y) / size) * Math.PI * 4) * 0.5 + 0.5;
      const diag2 = Math.sin(((x * 2 - y) / size) * Math.PI * 2) * 0.5 + 0.5;
      const band = Math.pow(diag1, 2.4) * 0.78 + Math.pow(diag2, 3.2) * 0.42;
      const r = Math.min(255, Math.round(band * 205));
      const g = Math.min(255, Math.round(band * 86));
      const b = Math.min(255, Math.round(band * 255));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  cachedGlintCanvas = canvas;
  return canvas;
}

function createGlintMaterial(): THREE.MeshBasicMaterial {
  const canvas = getGlintCanvas();
  let map: THREE.CanvasTexture | null = null;
  if (canvas) {
    map = new THREE.CanvasTexture(canvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1.6, 1.6);
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
  }

  return new THREE.MeshBasicMaterial({
    color: new THREE.Color('#c084fc'),
    map,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

function applyEnchantedGlint(group: THREE.Group): void {
  const glintMat = createGlintMaterial();
  const baseMeshes: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.isGlint && !obj.userData.skipGlint) {
      baseMeshes.push(obj);
    }
  });

  const glintMeshes: THREE.Mesh[] = [];
  for (const mesh of baseMeshes) {
    const overlay = new THREE.Mesh(mesh.geometry, glintMat);
    overlay.position.copy(mesh.position);
    overlay.rotation.copy(mesh.rotation);
    overlay.scale.copy(mesh.scale);
    overlay.castShadow = false;
    overlay.receiveShadow = false;
    overlay.userData.isGlint = true;
    overlay.userData.sharedGeometry = true;
    mesh.parent?.add(overlay);
    glintMeshes.push(overlay);
  }

  group.userData.glintMaterial = glintMat;
  group.userData.glintMeshes = glintMeshes;
}

// ============================================================================
// Procedural Crisp Pixel Texture Helper for 3D Voxel Blocks
// ============================================================================

function makePixelCanvas(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);
  return c;
}

function makeNearestTexture(canvas: HTMLCanvasElement | null): THREE.CanvasTexture | null {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function seededNoise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

interface BlockFaceCanvases {
  top: HTMLCanvasElement | null;
  bottom: HTMLCanvasElement | null;
  front: HTMLCanvasElement | null;
  side: HTMLCanvasElement | null;
}

function getBlockFaceCanvases(blockId: string): BlockFaceCanvases {
  if (blockId === 'grass-block') {
    const dirtDraw = (ctx: CanvasRenderingContext2D, s: number) => {
      const tones = ['#7b5638', '#8a6240', '#6d4c31', '#966c4a', '#5f412a'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const r = seededNoise(x, y, 11);
          ctx.fillStyle = tones[Math.floor(r * tones.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    };
    const grassTop = makePixelCanvas(16, (ctx, s) => {
      const tones = ['#5ba838', '#68b843', '#4f992f', '#77c54e', '#468a29'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const r = seededNoise(x, y, 23);
          ctx.fillStyle = tones[Math.floor(r * tones.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
    const grassSide = makePixelCanvas(16, (ctx, s) => {
      dirtDraw(ctx, s);
      const greens = ['#5ba838', '#68b843', '#4f992f', '#77c54e'];
      const overhangs = [3, 4, 5, 3, 4, 6, 4, 3, 5, 4, 3, 5, 6, 4, 3, 4];
      for (let x = 0; x < s; x++) {
        const h = overhangs[x % overhangs.length];
        for (let y = 0; y < h; y++) {
          const r = seededNoise(x, y, 31);
          ctx.fillStyle = greens[Math.floor(r * greens.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
    const dirt = makePixelCanvas(16, dirtDraw);
    return { top: grassTop, bottom: dirt, front: grassSide, side: grassSide };
  }

  if (blockId === 'diamond-block') {
    const face = makePixelCanvas(16, (ctx, s) => {
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(0, 0, s, s);
      // Outer light/dark bevel border
      ctx.fillStyle = '#a5f3fc';
      ctx.fillRect(0, 0, s, 2);
      ctx.fillRect(0, 0, 2, s);
      ctx.fillStyle = '#0891b2';
      ctx.fillRect(0, s - 2, s, 2);
      ctx.fillRect(s - 2, 0, 2, s);
      // Inner facet shine
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#ecfeff';
      ctx.fillRect(3, 3, 4, 2);
      ctx.fillRect(3, 3, 2, 4);
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(8, 8, 5, 5);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(5, 5, 6, 6);
    });
    return { top: face, bottom: face, front: face, side: face };
  }

  if (blockId === 'tnt-block') {
    const side = makePixelCanvas(16, (ctx, s) => {
      // Red dynamite vertical sticks
      for (let x = 0; x < s; x++) {
        const shade = x % 4 === 0 ? '#b91c1c' : x % 4 === 2 ? '#ef4444' : '#dc2626';
        ctx.fillStyle = shade;
        ctx.fillRect(x, 0, 1, s);
      }
      // White center label band
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 5, s, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 5, s, 1);
      ctx.fillRect(0, 10, s, 1);
      // Crisp pixel "TNT" letters
      ctx.fillStyle = '#0f172a';
      // T (x=2..4)
      ctx.fillRect(2, 6, 3, 1);
      ctx.fillRect(3, 6, 1, 4);
      // N (x=6..9)
      ctx.fillRect(6, 6, 1, 4);
      ctx.fillRect(7, 7, 1, 1);
      ctx.fillRect(8, 8, 1, 1);
      ctx.fillRect(9, 6, 1, 4);
      // T (x=11..13)
      ctx.fillRect(11, 6, 3, 1);
      ctx.fillRect(12, 6, 1, 4);
    });
    const top = makePixelCanvas(16, (ctx, s) => {
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, 0, s, s);
      for (let by = 1; by < 15; by += 4) {
        for (let bx = 1; bx < 15; bx += 4) {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(bx, by, 3, 3);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(bx + 1, by + 1, 1, 1);
        }
      }
      // Center white fuse cord
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(7, 7, 2, 2);
    });
    const bottom = makePixelCanvas(16, (ctx, s) => {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(1, 1, 14, 14);
    });
    return { top, bottom, front: side, side };
  }

  if (blockId === 'ender-chest') {
    const face = makePixelCanvas(16, (ctx, s) => {
      ctx.fillStyle = '#0b181c';
      ctx.fillRect(0, 0, s, s);
      // Deep obsidian-teal frame
      ctx.fillStyle = '#143138';
      ctx.fillRect(1, 1, s - 2, s - 2);
      ctx.fillStyle = '#081216';
      ctx.fillRect(3, 3, s - 6, s - 6);
      // Subtle glowing teal/purple ender sheen
      for (let y = 3; y < 13; y++) {
        for (let x = 3; x < 13; x++) {
          const n = seededNoise(x, y, 71);
          if (n > 0.72) {
            ctx.fillStyle = '#2dd4bf';
            ctx.fillRect(x, y, 1, 1);
          } else if (n > 0.5) {
            ctx.fillStyle = '#134e4a';
            ctx.fillRect(x, y, 1, 1);
          } else if (n < 0.14) {
            ctx.fillStyle = '#9333ea';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      // Lid seam line
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 5, s, 1);
    });
    const top = makePixelCanvas(16, (ctx, s) => {
      ctx.fillStyle = '#0b181c';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#143138';
      ctx.fillRect(1, 1, s - 2, s - 2);
      ctx.fillStyle = '#0c2329';
      ctx.fillRect(3, 3, s - 6, s - 6);
      ctx.fillStyle = '#581c87';
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(7, 7, 2, 2);
    });
    return { top, bottom: top, front: face, side: face };
  }

  if (blockId === 'carved-pumpkin') {
    const side = makePixelCanvas(16, (ctx, s) => {
      const stripes = ['#c2590c', '#e06d14', '#ea7b1d', '#d46210'];
      for (let x = 0; x < s; x++) {
        ctx.fillStyle = stripes[x % 4];
        ctx.fillRect(x, 0, 1, s);
        for (let y = 0; y < s; y++) {
          if (seededNoise(x, y, 55) > 0.82) {
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    });
    const front = makePixelCanvas(16, (ctx, s) => {
      const stripes = ['#c2590c', '#e06d14', '#ea7b1d', '#d46210'];
      for (let x = 0; x < s; x++) {
        ctx.fillStyle = stripes[x % 4];
        ctx.fillRect(x, 0, 1, s);
      }
      // Carved dark hollow eyes, nose & jagged grin
      ctx.fillStyle = '#291204';
      ctx.fillRect(3, 4, 3, 3);
      ctx.fillRect(10, 4, 3, 3);
      ctx.fillRect(7, 7, 2, 2);
      ctx.fillRect(3, 10, 10, 3);
      // Orange teeth cutouts
      ctx.fillStyle = '#ea7b1d';
      ctx.fillRect(5, 10, 2, 1);
      ctx.fillRect(9, 10, 2, 1);
      ctx.fillRect(7, 12, 2, 1);
    });
    const top = makePixelCanvas(16, (ctx, s) => {
      ctx.fillStyle = '#d46210';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#c2590c';
      for (let i = 0; i < s; i += 4) {
        ctx.fillRect(i, 0, 1, s);
        ctx.fillRect(0, i, s, 1);
      }
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(7, 7, 2, 2);
    });
    return { top, bottom: top, front, side };
  }

  // Cake
  const cakeTop = makePixelCanvas(16, (ctx, s) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, s, 1);
    ctx.fillRect(0, s - 1, s, 1);
    ctx.fillRect(0, 0, 1, s);
    ctx.fillRect(s - 1, 0, 1, s);
    // Bright red strawberry squares
    const berries: [number, number][] = [
      [3, 3], [10, 3], [6, 7], [3, 11], [11, 10], [8, 12],
    ];
    for (const [bx, by] of berries) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx, by, 2, 2);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(bx + 1, by + 1, 1, 1);
    }
  });
  const cakeSide = makePixelCanvas(16, (ctx, s) => {
    // Sponge cake base
    ctx.fillStyle = '#d9a05b';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#b87d3b';
    ctx.fillRect(0, 10, s, 2);
    ctx.fillStyle = '#925b24';
    ctx.fillRect(0, 14, s, 2);
    // White frosting drip along top
    const drips = [5, 7, 6, 8, 5, 6, 7, 5, 6, 8, 5, 6, 7, 5, 6, 5];
    ctx.fillStyle = '#f8fafc';
    for (let x = 0; x < s; x++) {
      ctx.fillRect(x, 0, 1, drips[x]);
    }
  });
  const cakeBottom = makePixelCanvas(16, (ctx, s) => {
    ctx.fillStyle = '#b87d3b';
    ctx.fillRect(0, 0, s, s);
  });
  return { top: cakeTop, bottom: cakeBottom, front: cakeSide, side: cakeSide };
}

// ============================================================================
// True 3D Multi-Part Item Builders
// ============================================================================

function makeMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material | THREE.Material[],
  pos?: [number, number, number],
  rot?: [number, number, number]
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function buildShield3D(hand: 'right' | 'left'): THREE.Group {
  const group = new THREE.Group();
  const sideSign = hand === 'left' ? 1 : -1;

  const shieldPivot = new THREE.Group();
  // Mount cleanly on outer-front forearm facing forward toward camera so planks & iron boss block cleanly
  shieldPivot.position.set(sideSign * 2.5 * PX, 1.6 * PX, 2.2 * PX);
  shieldPivot.rotation.y = sideSign * 0.42;

  // Layered vertical wooden planks
  const plankColors = ['#854d0e', '#78350f', '#92400e', '#78350f', '#854d0e'];
  const totalW = 0.44;
  const plankW = totalW / plankColors.length;
  for (let i = 0; i < plankColors.length; i++) {
    const px = -totalW / 2 + plankW * (i + 0.5);
    const mat = new THREE.MeshStandardMaterial({
      color: plankColors[i],
      roughness: 0.78,
      metalness: 0.04,
    });
    shieldPivot.add(makeMesh(new THREE.BoxGeometry(plankW - 0.002, 0.74, 0.048), mat, [px, 0, 0]));
  }

  // Heavy forged iron border & corner rivets + raised central boss
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.32,
    metalness: 0.68,
  });
  const rivetMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.24,
    metalness: 0.78,
  });
  shieldPivot.add(makeMesh(new THREE.BoxGeometry(0.49, 0.06, 0.064), rimMat, [0, 0.37, 0]));
  shieldPivot.add(makeMesh(new THREE.BoxGeometry(0.49, 0.06, 0.064), rimMat, [0, -0.37, 0]));
  shieldPivot.add(makeMesh(new THREE.BoxGeometry(0.056, 0.78, 0.064), rimMat, [-0.225, 0, 0]));
  shieldPivot.add(makeMesh(new THREE.BoxGeometry(0.056, 0.78, 0.064), rimMat, [0.225, 0, 0]));

  // Central iron boss
  shieldPivot.add(makeMesh(new THREE.BoxGeometry(0.14, 0.14, 0.078), rimMat, [0, 0.02, 0.01]));
  shieldPivot.add(makeMesh(new THREE.BoxGeometry(0.08, 0.08, 0.092), rivetMat, [0, 0.02, 0.015]));

  // Corner studs
  for (const sx of [-0.19, 0.19]) {
    for (const sy of [-0.34, 0.34]) {
      shieldPivot.add(makeMesh(new THREE.BoxGeometry(0.036, 0.036, 0.076), rivetMat, [sx, sy, 0.004]));
    }
  }

  // Rear wooden grip bar pointing inward toward hand
  const handleMat = new THREE.MeshStandardMaterial({
    color: '#5c3614',
    roughness: 0.85,
    metalness: 0.02,
  });
  shieldPivot.add(makeMesh(new THREE.BoxGeometry(0.06, 0.24, 0.14), handleMat, [0, -0.06, -0.08]));

  group.add(shieldPivot);
  return group;
}

function buildBow3D(hand: 'right' | 'left'): THREE.Group {
  const group = new THREE.Group();
  const sideSign = hand === 'left' ? 1 : -1;

  const woodDark = new THREE.MeshStandardMaterial({ color: '#5c3614', roughness: 0.82, metalness: 0.04 });
  const woodMid = new THREE.MeshStandardMaterial({ color: '#8f5b28', roughness: 0.78, metalness: 0.04 });
  const wrapMat = new THREE.MeshStandardMaterial({ color: '#3b2412', roughness: 0.9, metalness: 0.02 });
  const stringMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6, metalness: 0.05 });

  const bowHolder = new THREE.Group();
  // Slight natural pitch forward so arrow aims heroically along +Z
  bowHolder.rotation.x = 0.12;

  // Leather grip inside fist at (0, 0, 0)
  bowHolder.add(makeMesh(new THREE.BoxGeometry(0.055, 0.18, 0.065), wrapMat, [0, 0, 0.01]));

  // Stepped voxel curved bow stave (upper & lower limbs curving smoothly back along -Z)
  const segs: [number, number, number, number][] = [
    [0.14, 0.04, 0.11, 0.052],
    [0.24, 0.01, 0.11, 0.05],
    [0.33, -0.05, 0.10, 0.048],
    [0.41, -0.13, 0.09, 0.044],
  ];
  for (const [sy, sz, sh, sd] of segs) {
    const m = sy > 0.28 ? woodDark : woodMid;
    bowHolder.add(makeMesh(new THREE.BoxGeometry(0.046, sh, sd), m, [0, sy, sz]));
    bowHolder.add(makeMesh(new THREE.BoxGeometry(0.046, sh, sd), m, [0, -sy, sz]));
  }

  // Drawn bowstring (upper & lower angled segments meeting at nock point z = -0.22)
  const stringLen = 0.43;
  bowHolder.add(
    makeMesh(new THREE.BoxGeometry(0.014, stringLen, 0.014), stringMat, [0, 0.21, -0.19], [0.16, 0, 0])
  );
  bowHolder.add(
    makeMesh(new THREE.BoxGeometry(0.014, stringLen, 0.014), stringMat, [0, -0.21, -0.19], [-0.16, 0, 0])
  );

  // Nocked 3D arrow pointing straight FORWARD (+Z)
  const arrowX = sideSign * 0.036;
  const shaftMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.78, metalness: 0.04 });
  const tipMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.28, metalness: 0.65 });
  const featherMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.75, metalness: 0.02 });

  bowHolder.add(makeMesh(new THREE.BoxGeometry(0.024, 0.024, 0.64), shaftMat, [arrowX, 0, 0.10]));
  // Flint/iron arrowhead pointing +Z
  bowHolder.add(makeMesh(new THREE.BoxGeometry(0.056, 0.056, 0.06), tipMat, [arrowX, 0, 0.43]));
  bowHolder.add(makeMesh(new THREE.BoxGeometry(0.032, 0.032, 0.05), tipMat, [arrowX, 0, 0.475]));
  // Crisp crossed feather fletching at rear (-Z)
  bowHolder.add(makeMesh(new THREE.BoxGeometry(0.076, 0.014, 0.10), featherMat, [arrowX, 0, -0.18]));
  bowHolder.add(makeMesh(new THREE.BoxGeometry(0.014, 0.076, 0.10), featherMat, [arrowX, 0, -0.18]));

  group.add(bowHolder);
  return group;
}

function buildCrossbow3D(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4a1d', roughness: 0.8, metalness: 0.04 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#4c2a0f', roughness: 0.85, metalness: 0.04 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.65 });
  const stringMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 });
  const tipMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25, metalness: 0.7 });
  const featherMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });

  const holder = new THREE.Group();
  holder.position.set(0, 0.02, 0.06);

  // Main horizontal stock extending forward (+Z)
  holder.add(makeMesh(new THREE.BoxGeometry(0.075, 0.075, 0.54), woodMat, [0, 0, 0.18]));
  // Grip handle beneath rear stock inside fist
  holder.add(makeMesh(new THREE.BoxGeometry(0.064, 0.14, 0.075), darkWood, [0, -0.06, -0.04], [-0.25, 0, 0]));
  // Steel latch & prod bracket
  holder.add(makeMesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), ironMat, [0, 0.01, 0.39]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.05, 0.04, 0.06), ironMat, [0, 0.045, 0.02]));

  // Wide horizontal curved bow prod arms along +/-X
  for (const s of [-1, 1]) {
    holder.add(makeMesh(new THREE.BoxGeometry(0.18, 0.048, 0.056), woodMat, [s * 0.12, 0.01, 0.37], [0, -s * 0.22, 0]));
    holder.add(makeMesh(new THREE.BoxGeometry(0.16, 0.044, 0.048), darkWood, [s * 0.26, 0.01, 0.31], [0, -s * 0.55, 0]));
    holder.add(makeMesh(new THREE.BoxGeometry(0.05, 0.054, 0.054), ironMat, [s * 0.33, 0.01, 0.26]));
    // Drawn string from limb tip back to steel latch
    holder.add(
      makeMesh(new THREE.BoxGeometry(0.39, 0.014, 0.014), stringMat, [s * 0.165, 0.045, 0.145], [0, s * 0.62, 0])
    );
  }

  // Loaded bolt/arrow resting on top channel pointing straight +Z
  holder.add(makeMesh(new THREE.BoxGeometry(0.024, 0.024, 0.56), darkWood, [0, 0.052, 0.28]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.055, 0.045, 0.075), tipMat, [0, 0.052, 0.57]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.07, 0.016, 0.09), featherMat, [0, 0.052, 0.04]));

  group.add(holder);
  return group;
}

function buildTrident3D(): THREE.Group {
  const group = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({ color: '#14b8a6', roughness: 0.3, metalness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.38, metalness: 0.4 });
  const prongMat = new THREE.MeshStandardMaterial({
    color: '#99f6e4',
    roughness: 0.2,
    metalness: 0.5,
  });

  const holder = new THREE.Group();
  // Aim forward (+Z) and gently up (+Y), handle right inside fist at (0,0,0)
  holder.rotation.x = -0.22;

  // Long prismarine shaft
  holder.add(makeMesh(new THREE.BoxGeometry(0.052, 0.052, 1.24), shaftMat, [0, 0, 0.32]));
  // Grip ring bands & pommel
  holder.add(makeMesh(new THREE.BoxGeometry(0.068, 0.068, 0.06), darkMat, [0, 0, -0.30]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.066, 0.066, 0.07), darkMat, [0, 0, 0.78]));
  // Fork crossbar guard
  holder.add(makeMesh(new THREE.BoxGeometry(0.28, 0.062, 0.075), darkMat, [0, 0, 0.94]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.24, 0.048, 0.065), shaftMat, [0, 0, 0.96]));

  // 3 iconic gleaming prismarine prongs pointing straight +Z
  // Center spear prong (longest)
  holder.add(makeMesh(new THREE.BoxGeometry(0.046, 0.046, 0.34), prongMat, [0, 0, 1.14]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.028, 0.028, 0.08), prongMat, [0, 0, 1.33]));
  // Left & Right outer barbed prongs
  for (const s of [-1, 1]) {
    holder.add(makeMesh(new THREE.BoxGeometry(0.042, 0.042, 0.26), prongMat, [s * 0.115, 0, 1.09]));
    holder.add(makeMesh(new THREE.BoxGeometry(0.028, 0.028, 0.07), prongMat, [s * 0.115, 0, 1.24]));
    // Inner barb notch
    holder.add(makeMesh(new THREE.BoxGeometry(0.035, 0.036, 0.04), darkMat, [s * 0.088, 0, 1.15]));
  }

  group.add(holder);
  return group;
}

function buildMace3D(): THREE.Group {
  const group = new THREE.Group();
  const rodMat = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.32, metalness: 0.25 });
  const rodSwirl = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.25, metalness: 0.2 });
  const coreDark = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.65 });
  const coreMetal = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.34, metalness: 0.72 });
  const rivetMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.24, metalness: 0.8 });

  const holder = new THREE.Group();
  // Aim forward (+Z) and slightly up (+Y)
  holder.rotation.x = -0.26;

  // Swirling Breeze Rod shaft gripped at (0, 0, 0)
  holder.add(makeMesh(new THREE.BoxGeometry(0.054, 0.054, 0.66), rodMat, [0, 0, 0.22]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.068, 0.068, 0.07), rodSwirl, [0, 0, -0.09]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.066, 0.066, 0.06), rodSwirl, [0, 0, 0.16]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.066, 0.066, 0.06), rodSwirl, [0, 0, 0.38]));

  // Heavy Core cubic head (Minecraft 1.21 Mace)
  holder.add(makeMesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), coreDark, [0, 0, 0.64]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.26, 0.16, 0.16), coreMetal, [0, 0, 0.64]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), coreMetal, [0, 0, 0.64]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.16, 0.16, 0.26), coreMetal, [0, 0, 0.64]));
  // Center bright rivets on faces
  holder.add(makeMesh(new THREE.BoxGeometry(0.06, 0.06, 0.275), rivetMat, [0, 0, 0.64]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.275, 0.06, 0.06), rivetMat, [0, 0, 0.64]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.06, 0.275, 0.06), rivetMat, [0, 0, 0.64]));

  group.add(holder);
  return group;
}

function buildFishingRod3D(): THREE.Group {
  const group = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: '#5c3614', roughness: 0.85 });
  const rodMat = new THREE.MeshStandardMaterial({ color: '#925b28', roughness: 0.78 });
  const tipWood = new THREE.MeshStandardMaterial({ color: '#b8844c', roughness: 0.75 });
  const reelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.32, metalness: 0.65 });
  const lineMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35, metalness: 0.1 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4, metalness: 0.05 });

  // Angled multi-segment tapered wooden fishing pole extending forward (+Z) and gently upward (+Y)
  const poleGroup = new THREE.Group();
  poleGroup.rotation.x = -0.22;

  poleGroup.add(makeMesh(new THREE.BoxGeometry(0.052, 0.052, 0.28), handleMat, [0, 0, 0.04]));
  // Metal reel underneath grip
  poleGroup.add(makeMesh(new THREE.BoxGeometry(0.065, 0.065, 0.065), reelMat, [0, -0.045, 0.14]));
  // Mid & tapered tip sections
  poleGroup.add(makeMesh(new THREE.BoxGeometry(0.04, 0.04, 0.42), rodMat, [0, 0.008, 0.38], [-0.04, 0, 0]));
  poleGroup.add(makeMesh(new THREE.BoxGeometry(0.028, 0.028, 0.42), tipWood, [0, 0.036, 0.78], [-0.09, 0, 0]));
  // Line guide eyelets
  poleGroup.add(makeMesh(new THREE.BoxGeometry(0.036, 0.036, 0.02), reelMat, [0, -0.015, 0.56]));
  poleGroup.add(makeMesh(new THREE.BoxGeometry(0.03, 0.03, 0.02), reelMat, [0, 0.035, 0.98]));

  group.add(poleGroup);

  // Gravity-aligned pivot at exact pole tip (kept pointing world -Y by minecraftRig.ts)
  const bobberPivot = new THREE.Group();
  bobberPivot.position.set(0, 0.275, 0.96);

  // Inner sway pivot so gentle motion never overwrites world-vertical gravity alignment
  const bobberSwayPivot = new THREE.Group();
  bobberPivot.add(bobberSwayPivot);

  // Thin dark hanging fishing line
  const lineLen = 0.56;
  const lineMesh = makeMesh(new THREE.BoxGeometry(0.01, lineLen, 0.01), lineMat, [0, -lineLen / 2, 0]);
  lineMesh.userData.skipGlint = true;
  bobberSwayPivot.add(lineMesh);

  // Crisp red-top / white-bottom voxel floating bobber + tiny silver hook
  bobberSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.072, 0.048, 0.072), redMat, [0, -lineLen - 0.024, 0]));
  bobberSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.072, 0.048, 0.072), whiteMat, [0, -lineLen - 0.072, 0]));
  bobberSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.02, 0.045, 0.02), reelMat, [0, -lineLen - 0.115, 0]));
  bobberSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.042, 0.018, 0.02), reelMat, [0.015, -lineLen - 0.135, 0]));

  group.add(bobberPivot);
  group.userData.verticalLinePivot = bobberPivot;
  group.userData.bobberPivot = bobberSwayPivot;
  return group;
}

function buildTorch3D(variant: 'torch' | 'soul-torch' | 'redstone-torch'): THREE.Group {
  const group = new THREE.Group();
  const stickMat = new THREE.MeshStandardMaterial({
    color: variant === 'soul-torch' ? '#6b421f' : '#854d0e',
    roughness: 0.85,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: variant === 'soul-torch' ? '#3f2e21' : '#3b2412',
    roughness: 0.9,
  });

  const holder = new THREE.Group();
  // Held angled forward & upward cleanly out of the fist
  holder.rotation.x = 0.72;
  holder.position.set(0, -0.02, 0.06);

  holder.add(makeMesh(new THREE.BoxGeometry(0.084, 0.44, 0.084), stickMat, [0, 0.16, 0]));
  holder.add(makeMesh(new THREE.BoxGeometry(0.09, 0.05, 0.09), bandMat, [0, 0.35, 0]));

  const isSoul = variant === 'soul-torch';
  const isRed = variant === 'redstone-torch';

  const emberColor = isSoul ? '#22d3ee' : isRed ? '#ef4444' : '#f97316';
  const tipColor = isSoul ? '#e0f2fe' : isRed ? '#fca5a5' : '#fef08a';
  const lightColor = isSoul ? '#22d3ee' : isRed ? '#ef4444' : '#ff9d3b';
  const baseLightIntensity = isRed ? 1.3 : 1.7;

  const emberMat = new THREE.MeshStandardMaterial({
    color: emberColor,
    emissive: emberColor,
    emissiveIntensity: 1.9,
    roughness: 0.25,
  });
  const ember = makeMesh(
    new THREE.BoxGeometry(isRed ? 0.10 : 0.096, isRed ? 0.11 : 0.12, isRed ? 0.10 : 0.096),
    emberMat,
    [0, 0.42, 0]
  );
  ember.castShadow = false;
  holder.add(ember);

  const flameTip = makeMesh(
    new THREE.BoxGeometry(isRed ? 0.065 : 0.062, isRed ? 0.05 : 0.085, isRed ? 0.065 : 0.062),
    new THREE.MeshStandardMaterial({
      color: tipColor,
      emissive: tipColor,
      emissiveIntensity: 2.3,
      roughness: 0.18,
    }),
    [0, isRed ? 0.49 : 0.505, 0]
  );
  flameTip.castShadow = false;
  flameTip.userData.skipGlint = true;
  holder.add(flameTip);

  const light = new THREE.PointLight(lightColor, baseLightIntensity, isRed ? 3.0 : 3.8, 1.8);
  light.position.set(0, 0.54, 0.04);
  holder.add(light);

  group.add(holder);
  group.userData.flameTip = flameTip;
  group.userData.pointLight = light;
  group.userData.baseLightIntensity = baseLightIntensity;
  return group;
}

function buildLantern3D(variant: 'lantern' | 'soul-lantern'): THREE.Group {
  const group = new THREE.Group();
  const isSoul = variant === 'soul-lantern';

  const ironMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.42,
    metalness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isSoul ? '#475569' : '#b45309',
    roughness: 0.36,
    metalness: 0.65,
  });

  // Gravity-aligned pivot hanging cleanly from fist (kept pointing world -Y by minecraftRig.ts)
  const hangPivot = new THREE.Group();
  hangPivot.position.set(0, -0.02, 0.06);

  // Inner sway pivot so gentle pendulum sway never overwrites world-vertical gravity alignment
  const hangSwayPivot = new THREE.Group();
  hangPivot.add(hangSwayPivot);

  // Top chain & handle ring gripped in fist
  hangSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.08, 0.024, 0.024), ironMat, [0, 0.02, 0]));
  hangSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.024, 0.08, 0.024), ironMat, [-0.04, -0.02, 0]));
  hangSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.024, 0.08, 0.024), ironMat, [0.04, -0.02, 0]));
  hangSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.036, 0.06, 0.036), ironMat, [0, -0.08, 0]));

  // Top cap & stepped roof
  hangSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.15, 0.042, 0.15), trimMat, [0, -0.125, 0]));
  hangSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.24, 0.044, 0.24), ironMat, [0, -0.165, 0]));

  // 4 corner forged iron cage bars
  for (const cx of [-0.095, 0.095]) {
    for (const cz of [-0.095, 0.095]) {
      hangSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.034, 0.22, 0.034), ironMat, [cx, -0.29, cz]));
    }
  }

  // Bottom forged iron base
  hangSwayPivot.add(makeMesh(new THREE.BoxGeometry(0.24, 0.046, 0.24), ironMat, [0, -0.415, 0]));

  // Glowing inner core
  const coreColor = isSoul ? '#38bdf8' : '#fbbf24';
  const innerColor = isSoul ? '#e0f2fe' : '#fef08a';
  const coreMat = new THREE.MeshStandardMaterial({
    color: coreColor,
    emissive: coreColor,
    emissiveIntensity: 1.8,
    roughness: 0.22,
  });
  const core = makeMesh(new THREE.BoxGeometry(0.16, 0.19, 0.16), coreMat, [0, -0.29, 0]);
  core.castShadow = false;
  hangSwayPivot.add(core);

  const brightCenter = makeMesh(
    new THREE.BoxGeometry(0.10, 0.11, 0.10),
    new THREE.MeshStandardMaterial({
      color: innerColor,
      emissive: innerColor,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    }),
    [0, -0.29, 0]
  );
  brightCenter.castShadow = false;
  brightCenter.userData.skipGlint = true;
  hangSwayPivot.add(brightCenter);

  const baseLightIntensity = 1.85;
  const light = new THREE.PointLight(coreColor, baseLightIntensity, 4.2, 1.8);
  light.position.set(0, -0.29, 0.05);
  hangSwayPivot.add(light);

  group.add(hangPivot);
  group.userData.hangVertical = true;
  group.userData.hangPivot = hangPivot;
  group.userData.hangSwayPivot = hangSwayPivot;
  group.userData.pointLight = light;
  group.userData.baseLightIntensity = baseLightIntensity;
  return group;
}

function buildSpyglass3D(): THREE.Group {
  const group = new THREE.Group();
  const copperMat = new THREE.MeshStandardMaterial({ color: '#c2693a', roughness: 0.34, metalness: 0.65 });
  const darkCopper = new THREE.MeshStandardMaterial({ color: '#7c3a1d', roughness: 0.42, metalness: 0.58 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.24, metalness: 0.78 });
  const amethystMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#9333ea',
    emissiveIntensity: 0.55,
    roughness: 0.14,
    metalness: 0.25,
  });

  const tube = new THREE.Group();
  tube.rotation.x = -0.1;

  // Eyepiece rear tube gripped in fist at (0,0,0)
  tube.add(makeMesh(new THREE.BoxGeometry(0.088, 0.088, 0.22), darkCopper, [0, 0, -0.02]));
  // Mid copper barrel
  tube.add(makeMesh(new THREE.BoxGeometry(0.108, 0.108, 0.20), copperMat, [0, 0, 0.18]));
  // Brass accent collar
  tube.add(makeMesh(new THREE.BoxGeometry(0.122, 0.122, 0.045), goldTrim, [0, 0, 0.29]));
  // Front objective bezel
  tube.add(makeMesh(new THREE.BoxGeometry(0.126, 0.126, 0.12), copperMat, [0, 0, 0.37]));
  // Faceted amethyst crystal lens
  tube.add(makeMesh(new THREE.BoxGeometry(0.096, 0.096, 0.03), amethystMat, [0, 0, 0.435]));

  group.add(tube);
  return group;
}

function buildBlockItem3D(
  blockId: 'grass-block' | 'diamond-block' | 'tnt-block' | 'ender-chest' | 'carved-pumpkin' | 'cake',
  hand: 'right' | 'left'
): THREE.Group {
  const group = new THREE.Group();
  const sideSign = hand === 'left' ? 1 : -1;
  const cubeSize = 5.5 * PX; // Authentic Minecraft third-person held-block size
  const faces = getBlockFaceCanvases(blockId);

  const isMetal = blockId === 'diamond-block';
  const isEnder = blockId === 'ender-chest';
  const makeFaceMat = (canvas: HTMLCanvasElement | null): THREE.MeshStandardMaterial => {
    const tex = makeNearestTexture(canvas);
    return new THREE.MeshStandardMaterial({
      map: tex,
      color: tex ? 0xffffff : 0xcccccc,
      roughness: isMetal ? 0.28 : isEnder ? 0.42 : 0.76,
      metalness: isMetal ? 0.45 : isEnder ? 0.22 : 0.04,
      emissive: isEnder ? new THREE.Color('#3b0764') : new THREE.Color(0x000000),
      emissiveIntensity: isEnder ? 0.55 : 0,
    });
  };

  // BoxGeometry slot order: [+X, -X, +Y, -Y, +Z (front), -Z (back)]
  const sideMat = makeFaceMat(faces.side);
  const frontMat = faces.front === faces.side ? sideMat : makeFaceMat(faces.front);
  const topMat = makeFaceMat(faces.top);
  const botMat = faces.bottom === faces.top ? topMat : makeFaceMat(faces.bottom);
  const mats: THREE.Material[] = [sideMat, sideMat, topMat, botMat, frontMat, sideMat];

  const holder = new THREE.Group();
  // Held cleanly out in front of hand at classic Minecraft 3rd-person held-block angle
  holder.position.set(sideSign * 0.025, -0.02, 0.165);
  holder.rotation.set(0.32, sideSign * 0.58, sideSign * 0.1);

  if (blockId === 'cake') {
    const cakeH = 2.8 * PX;
    holder.add(makeMesh(new THREE.BoxGeometry(cubeSize, cakeH, cubeSize), mats, [0, -0.04, 0]));
    // Tiny raised 3D strawberry accents on top of cake
    const berryMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 });
    const bY = -0.04 + cakeH / 2 + 0.008;
    for (const [bx, bz] of [[-0.08, -0.07], [0.08, -0.06], [0, 0.01], [-0.07, 0.08], [0.09, 0.07]]) {
      holder.add(makeMesh(new THREE.BoxGeometry(0.036, 0.016, 0.036), berryMat, [bx, bY, bz]));
    }
  } else {
    holder.add(makeMesh(new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize), mats));
    if (blockId === 'ender-chest') {
      // Protruding metallic latch on front (+Z) + glowing purple eye accent
      const latchMat = new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.25,
        metalness: 0.72,
      });
      holder.add(
        makeMesh(
          new THREE.BoxGeometry(0.055, 0.09, 0.036),
          latchMat,
          [0, 0.04, cubeSize / 2 + 0.012]
        )
      );
      const glowLight = new THREE.PointLight('#a855f7', 0.85, 2.4, 2.0);
      glowLight.position.set(0, 0.05, cubeSize / 2 + 0.08);
      holder.add(glowLight);
    } else if (blockId === 'carved-pumpkin') {
      // Tiny green 3D voxel pumpkin stem on top
      const stemMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.8 });
      holder.add(makeMesh(new THREE.BoxGeometry(0.055, 0.055, 0.055), stemMat, [0, cubeSize / 2 + 0.025, 0]));
    }
  }

  group.add(holder);
  return group;
}

// ============================================================================
// Sprite Item Builder & Orientation
// ============================================================================

function buildSpriteItem3D(spec: VoxelSpriteSpec, hand: 'right' | 'left'): THREE.Group {
  const group = new THREE.Group();
  const sideSign = hand === 'left' ? 1 : -1;
  const voxelSize = spec.voxelSize ?? 0.044;
  const thickness = spec.thickness ?? voxelSize;
  const transposeAntiDiag = spec.holdMode === 'tool-flip';
  const emissiveSet = new Set(spec.emissiveChars ?? []);

  const baseGeo = buildVoxelSpriteGeometry(spec.grid, spec.palette, voxelSize, thickness, {
    pivotPx: spec.pivotPx,
    transposeAntiDiag,
    includePredicate: (ch) => Boolean(spec.palette[ch]) && !emissiveSet.has(ch),
  });

  const emissiveGeo =
    emissiveSet.size > 0
      ? buildVoxelSpriteGeometry(spec.grid, spec.palette, voxelSize, thickness, {
          pivotPx: spec.pivotPx,
          transposeAntiDiag,
          includePredicate: (ch) => Boolean(spec.palette[ch]) && emissiveSet.has(ch),
        })
      : null;

  const spriteHolder = new THREE.Group();

  if (baseGeo) {
    const baseMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: spec.roughness ?? 0.38,
      metalness: spec.metalness ?? 0.25,
    });
    spriteHolder.add(makeMesh(baseGeo, baseMat));
  }

  if (emissiveGeo) {
    const emissiveMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: spec.emissiveIntensity ?? 1.2,
      roughness: 0.22,
      metalness: 0.1,
    });
    // Use emissive tinted by vertex colors via onBeforeCompile-free standard trick:
    // Actually Three.js MeshStandardMaterial multiplies emissive by emissiveMap, not vertexColors,
    // so compute average emissive hue from the emissive palette entries for rich authentic colored glow!
    const avg = new THREE.Color(0, 0, 0);
    let count = 0;
    for (const ch of emissiveSet) {
      if (spec.palette[ch]) {
        avg.add(new THREE.Color(spec.palette[ch]));
        count++;
      }
    }
    if (count > 0) {
      avg.multiplyScalar(1 / count);
      emissiveMat.emissive.copy(avg);
    }
    const eMesh = makeMesh(emissiveGeo, emissiveMat);
    eMesh.castShadow = false;
    spriteHolder.add(eMesh);
  }

  // Exact hand-grip orientation in lower-arm/hand local space (character faces +Z, arm hangs -Y):
  if (spec.holdMode === 'tool' || spec.holdMode === 'tool-flip') {
    // Handle pivotPx sits at (0,0,0) INSIDE the fist;
    // Rz(-45°) + Ry(-90°) aligns diagonal handle->tip (+1,+1,0) purely FORWARD (+Z) in neutral hand
    // and heroically ~45° forward-up when arms are raised!
    spriteHolder.rotation.set(0, -Math.PI / 2, -Math.PI / 4);
    spriteHolder.position.set(0, 0.0, 0.02);
  } else if (spec.holdMode === 'totem') {
    // Totem held proudly upright facing forward and slightly outward so winged gold idol & green eyes pop!
    spriteHolder.rotation.set(0.12, sideSign * 0.34, 0);
    spriteHolder.position.set(sideSign * 0.02, 0.02, 0.14);
  } else if (spec.holdMode === 'upright') {
    // Potions & buckets held upright in front of palm
    spriteHolder.rotation.set(0.16, sideSign * 0.42, 0);
    spriteHolder.position.set(sideSign * 0.02, -0.02, 0.14);
  } else {
    // 'handheld': apples, food, pearls, gems, ingots, compass, clock, book, flint-and-steel
    spriteHolder.rotation.set(0.24, sideSign * 0.52, sideSign * 0.08);
    spriteHolder.position.set(sideSign * 0.02, -0.01, 0.13);
  }

  group.add(spriteHolder);
  return group;
}

// ============================================================================
// Public 3D Item Factory, Visual Updater & Disposer
// ============================================================================

export function createHeldItemObject(
  config: HeldItemConfig,
  hand: 'right' | 'left'
): THREE.Group | null {
  const rawId = config?.itemId;
  if (!rawId || rawId === 'none') return null;

  const id = ITEM_META_MAP.has(rawId) ? rawId : LEGACY_ALIASES[rawId];
  if (!id) return null;

  let group: THREE.Group | null = null;
  let forceEnchanted = false;

  switch (id) {
    case 'shield':
      group = buildShield3D(hand);
      break;
    case 'bow':
      group = buildBow3D(hand);
      break;
    case 'crossbow':
      group = buildCrossbow3D();
      break;
    case 'trident':
      group = buildTrident3D();
      break;
    case 'mace':
      group = buildMace3D();
      break;
    case 'fishing-rod':
      group = buildFishingRod3D();
      break;
    case 'torch':
    case 'soul-torch':
    case 'redstone-torch':
      group = buildTorch3D(id);
      break;
    case 'lantern':
    case 'soul-lantern':
      group = buildLantern3D(id);
      break;
    case 'spyglass':
      group = buildSpyglass3D();
      break;
    case 'grass-block':
    case 'diamond-block':
    case 'tnt-block':
    case 'ender-chest':
    case 'carved-pumpkin':
    case 'cake':
      group = buildBlockItem3D(id, hand);
      break;
    default: {
      const spec = SPRITE_SPECS[id];
      if (!spec) return null;
      group = buildSpriteItem3D(spec, hand);
      forceEnchanted = Boolean(spec.alwaysEnchanted);
      break;
    }
  }

  if (!group) return null;

  group.name = `HeldItem_${hand}_${id}`;
  group.userData.itemId = id;
  group.userData.hand = hand;

  if (config.enchanted || forceEnchanted) {
    applyEnchantedGlint(group);
  }

  const safeScale = Number.isFinite(config.scale)
    ? Math.max(0.25, Math.min(3.0, config.scale))
    : 1;
  group.scale.setScalar(safeScale);

  return group;
}

/**
 * Animates enchanted shimmer scroll, torch/lantern flame flicker, and hanging lantern/bobber sway.
 */
export function updateItemVisuals(group: THREE.Group, time: number): void {
  const glintMat = group.userData.glintMaterial as THREE.MeshBasicMaterial | undefined;
  if (glintMat) {
    if (glintMat.map) {
      glintMat.map.offset.set((time * 0.24) % 1, (time * 0.16) % 1);
    }
    glintMat.opacity = 0.36 + 0.14 * Math.sin(time * 3.1);
  }

  const pointLight = group.userData.pointLight as THREE.PointLight | undefined;
  const baseIntensity = group.userData.baseLightIntensity as number | undefined;
  if (pointLight && typeof baseIntensity === 'number') {
    const flicker =
      Math.sin(time * 9.5) * 0.08 + Math.sin(time * 17.3) * 0.05;
    pointLight.intensity = baseIntensity * (1 + flicker);
  }

  const flameTip = group.userData.flameTip as THREE.Mesh | undefined;
  if (flameTip) {
    const pulse = 1 + Math.sin(time * 11.2) * 0.12;
    flameTip.scale.set(1, pulse, 1);
  }

  const bobberPivot = group.userData.bobberPivot as THREE.Group | undefined;
  if (bobberPivot) {
    bobberPivot.rotation.z = Math.sin(time * 2.1) * 0.08;
    bobberPivot.rotation.x = Math.cos(time * 1.6) * 0.05;
  }

  const hangSwayPivot = group.userData.hangSwayPivot as THREE.Group | undefined;
  if (hangSwayPivot) {
    hangSwayPivot.rotation.z = Math.sin(time * 1.8) * 0.05;
  }
}

export function disposeItemObject(group: THREE.Group): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry) geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        materials.add(m);
        if ('map' in m && m.map instanceof THREE.Texture) {
          textures.add(m.map);
        }
      }
    }
  });

  for (const tex of textures) tex.dispose();
  for (const mat of materials) mat.dispose();
  for (const geo of geometries) geo.dispose();
  group.clear();
}

// ============================================================================
// Crisp 48x48 Cached 2D Item Thumbnails (UI Grid)
// ============================================================================

const thumbnailCache = new Map<string, string>();

function renderIsometricBlockThumb(blockId: string): string {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const faces = getBlockFaceCanvases(blockId);
  const isHalf = blockId === 'cake';

  // Helper to sample pixel from a 16x16 face canvas
  const sampleFace = (canvas: HTMLCanvasElement | null): Uint8ClampedArray | null => {
    if (!canvas) return null;
    const fctx = canvas.getContext('2d');
    if (!fctx) return null;
    return fctx.getImageData(0, 0, 16, 16).data;
  };

  const topData = sampleFace(faces.top);
  const frontData = sampleFace(faces.front);
  const sideData = sampleFace(faces.side);

  const shadeColor = (data: Uint8ClampedArray, px: number, py: number, mult: number): string => {
    const idx = (py * 16 + px) * 4;
    const r = Math.min(255, Math.round(data[idx] * mult));
    const g = Math.min(255, Math.round(data[idx + 1] * mult));
    const b = Math.min(255, Math.round(data[idx + 2] * mult));
    return `rgb(${r},${g},${b})`;
  };

  // Isometric diamond projection (center x=24, top apex y=6 or 12 for cake)
  const cx = 24;
  const topY = isHalf ? 15 : 7;
  const hScale = isHalf ? 0.55 : 1.0;

  // Draw top diamond (16x16 pixels)
  if (topData) {
    for (let v = 0; v < 16; v++) {
      for (let u = 0; u < 16; u++) {
        const sx = cx + (u - v) * 1.05;
        const sy = topY + (u + v) * 0.52;
        ctx.fillStyle = shadeColor(topData, u, v, 1.04);
        ctx.fillRect(Math.floor(sx), Math.floor(sy), 2, 2);
      }
    }
  }

  // Draw left (front) isometric face
  if (frontData) {
    for (let y = 0; y < 16; y++) {
      for (let u = 0; u < 16; u++) {
        const sx = cx - 16 * 1.05 + u * 1.05;
        const sy = topY + 16 * 0.52 + u * 0.52 + y * 1.08 * hScale;
        ctx.fillStyle = shadeColor(frontData, u, y, 0.86);
        ctx.fillRect(Math.floor(sx), Math.floor(sy), 2, 2);
      }
    }
  }

  // Draw right (side) isometric face
  if (sideData) {
    for (let y = 0; y < 16; y++) {
      for (let v = 0; v < 16; v++) {
        const sx = cx + v * 1.05;
        const sy = topY + 32 * 0.52 - v * 0.52 + y * 1.08 * hScale;
        ctx.fillStyle = shadeColor(sideData, v, y, 0.68);
        ctx.fillRect(Math.floor(sx), Math.floor(sy), 2, 2);
      }
    }
  }

  // Tiny gold latch dot on ender chest thumbnail
  if (blockId === 'ender-chest') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(14, 24, 3, 5);
  }

  return c.toDataURL('image/png');
}

function renderGridThumb(
  grid: string[],
  palette: Record<string, string>,
  emissiveAccent?: string
): string {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  if (emissiveAccent) {
    const grad = ctx.createRadialGradient(24, 24, 2, 24, 24, 22);
    grad.addColorStop(0, `${emissiveAccent}44`);
    grad.addColorStop(1, `${emissiveAccent}00`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 48, 48);
  }

  const rows = grid.length;
  const cols = grid[0]?.length ?? 16;
  const pxW = 48 / cols;
  const pxH = 48 / rows;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const color = palette[grid[y][x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x * pxW), Math.floor(y * pxH), Math.ceil(pxW), Math.ceil(pxH));
    }
  }

  return c.toDataURL('image/png');
}

export function getItemThumbnail(id: HandItemId): string {
  if (!id || id === 'none') return '';
  const cached = thumbnailCache.get(id);
  if (cached !== undefined) return cached;

  const meta = ITEM_META_MAP.get(id);
  if (!meta) return '';

  let url = '';
  if (
    id === 'grass-block' ||
    id === 'diamond-block' ||
    id === 'tnt-block' ||
    id === 'ender-chest' ||
    id === 'carved-pumpkin' ||
    id === 'cake'
  ) {
    url = renderIsometricBlockThumb(id);
  } else if (THUMB_ONLY_GRIDS[id]) {
    const t = THUMB_ONLY_GRIDS[id];
    url = renderGridThumb(t.grid, t.palette, meta.emissive ? meta.accent : undefined);
  } else if (SPRITE_SPECS[id]) {
    const s = SPRITE_SPECS[id];
    url = renderGridThumb(s.grid, s.palette, meta.emissive ? meta.accent : undefined);
  }

  thumbnailCache.set(id, url);
  return url;
}
