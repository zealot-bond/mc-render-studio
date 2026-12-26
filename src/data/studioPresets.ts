import type {
  BackgroundConfig,
  FilterConfig,
  LightingConfig,
} from '../types/studio';

export interface LightingPreset {
  id: string;
  name: string;
  description: string;
  swatch: [string, string];
  config: LightingConfig;
}

export interface BackgroundPreset {
  id: string;
  name: string;
  category: 'Graphic' | 'Studio' | 'Pattern' | 'Clean';
  swatch: [string, string];
  config: BackgroundConfig;
}

export interface FilterPreset {
  id: string;
  name: string;
  description: string;
  swatch: [string, string];
  config: FilterConfig;
}

// ===========================================================================
// 3D STUDIO & THUMBNAIL LIGHTING PRESETS (10) — Full 25-field V2 LightingConfig
// ===========================================================================

const BASE_PAINTERLY_DEFAULTS = {
  shadingStyle: 'painterly' as const,
  painterlyStrength: 0.88,
  edgeHighlight: 0.84,
  edgeHighlightColor: '#ffffff',
  shadowTintColor: '#5c6ec2',
  cartoonGlow: 0.65,
};

function makeLightPreset(
  preset: Omit<LightingPreset, 'config'> & {
    config: Omit<
      LightingConfig,
      | 'shadingStyle'
      | 'painterlyStrength'
      | 'edgeHighlight'
      | 'edgeHighlightColor'
      | 'shadowTintColor'
      | 'cartoonGlow'
    > &
      Partial<
        Pick<
          LightingConfig,
          | 'shadingStyle'
          | 'painterlyStrength'
          | 'edgeHighlight'
          | 'edgeHighlightColor'
          | 'shadowTintColor'
          | 'cartoonGlow'
        >
      >;
  }
): LightingPreset {
  return {
    ...preset,
    config: {
      ...BASE_PAINTERLY_DEFAULTS,
      ...preset.config,
    },
  };
}

export const LIGHTING_PRESETS: LightingPreset[] = [
  makeLightPreset({
    id: 'painterly-cartoon',
    name: 'Painterly Cartoon',
    description:
      'Hand-painted cel shading with crisp white rim-edge highlights, cool indigo shadows, and luminous cartoon glow.',
    swatch: ['#ffffff', '#6366f1'],
    config: {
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
  }),
  makeLightPreset({
    id: 'anime-cel-glow',
    name: 'Anime Cel Glow',
    description:
      'Crisp 2-tone illustrated cel shading with vivid pastel pink-white rim strokes and bright airy glow.',
    swatch: ['#fce7f3', '#3b82f6'],
    config: {
      presetId: 'anime-cel-glow',
      keyIntensity: 2.45,
      keyAzimuth: 28,
      keyElevation: 40,
      keyColor: '#fff8fc',
      fillIntensity: 1.0,
      fillColor: '#e0e7ff',
      rimIntensity: 2.1,
      rimColor: '#fff0f7',
      rimAzimuth: -138,
      rimElevation: 28,
      hemiIntensity: 0.62,
      hemiSkyColor: '#fce7f3',
      hemiGroundColor: '#4338ca',
      ambientIntensity: 0.44,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.48,
      shadowSoftness: 1.2,
      shadowBias: -0.0005,
      exposure: 1.1,
      roughness: 0.82,
      metalness: 0.0,
      floorShadow: false,
      floorShadowOpacity: 0.3,
      shadingStyle: 'cel',
      painterlyStrength: 0.94,
      edgeHighlight: 0.92,
      edgeHighlightColor: '#fff7fc',
      shadowTintColor: '#5b67c7',
      cartoonGlow: 0.76,
    },
  }),
  makeLightPreset({
    id: 'studio-crisp',
    name: 'Reference Studio',
    description: 'Crisp key light with soft violet-tinted fill and sculpted rim edge.',
    swatch: ['#fff9f0', '#a78bfa'],
    config: {
      presetId: 'studio-crisp',
      keyIntensity: 2.25,
      keyAzimuth: 36,
      keyElevation: 42,
      keyColor: '#fff9f0',
      fillIntensity: 0.85,
      fillColor: '#d8ccff',
      rimIntensity: 1.35,
      rimColor: '#a78bfa',
      rimAzimuth: -145,
      rimElevation: 28,
      hemiIntensity: 0.45,
      hemiSkyColor: '#e6e0ff',
      hemiGroundColor: '#281d38',
      ambientIntensity: 0.35,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.58,
      shadowSoftness: 2.2,
      shadowBias: -0.0005,
      exposure: 1.08,
      roughness: 0.62,
      metalness: 0.06,
      floorShadow: false,
      floorShadowOpacity: 0.38,
      shadingStyle: 'realistic',
      painterlyStrength: 0,
      edgeHighlight: 0,
      cartoonGlow: 0,
    },
  }),
  makeLightPreset({
    id: 'thumb-sunset-rim',
    name: '100 Days Sunset',
    description: 'Warm golden raking sun paired with crisp sky-cyan silhouette rim for high-CTR thumbnails.',
    swatch: ['#ffbe6b', '#38bdf8'],
    config: {
      presetId: 'thumb-sunset-rim',
      keyIntensity: 2.55,
      keyAzimuth: 54,
      keyElevation: 22,
      keyColor: '#ffbe6b',
      fillIntensity: 0.68,
      fillColor: '#93c5fd',
      rimIntensity: 2.25,
      rimColor: '#38bdf8',
      rimAzimuth: -134,
      rimElevation: 24,
      hemiIntensity: 0.52,
      hemiSkyColor: '#7dd3fc',
      hemiGroundColor: '#5c3317',
      ambientIntensity: 0.28,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.64,
      shadowSoftness: 2.0,
      shadowBias: -0.0005,
      exposure: 1.12,
      roughness: 0.58,
      metalness: 0.08,
      floorShadow: true,
      floorShadowOpacity: 0.42,
      shadingStyle: 'painterly',
      painterlyStrength: 0.72,
      edgeHighlight: 0.78,
      edgeHighlightColor: '#fff2d6',
      shadowTintColor: '#5862a8',
      cartoonGlow: 0.55,
    },
  }),
  makeLightPreset({
    id: 'thumb-pvp-neon',
    name: 'Lifesteal PvP',
    description: 'Punchy neutral-warm key with electric cyan backlight and magenta edge bounce for instant feed pop.',
    swatch: ['#22d3ee', '#e879f9'],
    config: {
      presetId: 'thumb-pvp-neon',
      keyIntensity: 2.35,
      keyAzimuth: 32,
      keyElevation: 34,
      keyColor: '#fff4e6',
      fillIntensity: 0.85,
      fillColor: '#e879f9',
      rimIntensity: 2.45,
      rimColor: '#22d3ee',
      rimAzimuth: -140,
      rimElevation: 26,
      hemiIntensity: 0.42,
      hemiSkyColor: '#67e8f9',
      hemiGroundColor: '#3b0764',
      ambientIntensity: 0.26,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.68,
      shadowSoftness: 1.8,
      shadowBias: -0.0005,
      exposure: 1.14,
      roughness: 0.52,
      metalness: 0.14,
      floorShadow: true,
      floorShadowOpacity: 0.44,
      shadingStyle: 'painterly',
      painterlyStrength: 0.78,
      edgeHighlight: 0.88,
      edgeHighlightColor: '#a5f3fc',
      shadowTintColor: '#5b3c9e',
      cartoonGlow: 0.68,
    },
  }),
  makeLightPreset({
    id: 'thumb-nether-inferno',
    name: 'Nether Inferno',
    description: 'Fiery crimson-orange lava uplight balanced against an electric violet-blue boss rim.',
    swatch: ['#f97316', '#818cf8'],
    config: {
      presetId: 'thumb-nether-inferno',
      keyIntensity: 2.6,
      keyAzimuth: 46,
      keyElevation: 8,
      keyColor: '#fb923c',
      fillIntensity: 0.62,
      fillColor: '#ef4444',
      rimIntensity: 2.25,
      rimColor: '#818cf8',
      rimAzimuth: -136,
      rimElevation: 34,
      hemiIntensity: 0.38,
      hemiSkyColor: '#6366f1',
      hemiGroundColor: '#7c2d12',
      ambientIntensity: 0.22,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.74,
      shadowSoftness: 2.1,
      shadowBias: -0.0005,
      exposure: 1.1,
      roughness: 0.54,
      metalness: 0.12,
      floorShadow: true,
      floorShadowOpacity: 0.48,
      shadingStyle: 'painterly',
      painterlyStrength: 0.68,
      edgeHighlight: 0.76,
      edgeHighlightColor: '#fde68a',
      shadowTintColor: '#6d315c',
      cartoonGlow: 0.52,
    },
  }),
  makeLightPreset({
    id: 'thumb-deep-dark',
    name: 'Deep Dark Cave',
    description: 'Cold subterranean moonlight with sculk-cyan rim separation and deep dramatic contrast.',
    swatch: ['#1e293b', '#22d3ee'],
    config: {
      presetId: 'thumb-deep-dark',
      keyIntensity: 1.75,
      keyAzimuth: -42,
      keyElevation: 48,
      keyColor: '#cbd5e1',
      fillIntensity: 0.34,
      fillColor: '#334155',
      rimIntensity: 2.15,
      rimColor: '#22d3ee',
      rimAzimuth: 138,
      rimElevation: 22,
      hemiIntensity: 0.28,
      hemiSkyColor: '#38bdf8',
      hemiGroundColor: '#0f172a',
      ambientIntensity: 0.2,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.78,
      shadowSoftness: 2.4,
      shadowBias: -0.0005,
      exposure: 1.02,
      roughness: 0.56,
      metalness: 0.1,
      floorShadow: true,
      floorShadowOpacity: 0.5,
      shadingStyle: 'painterly',
      painterlyStrength: 0.62,
      edgeHighlight: 0.82,
      edgeHighlightColor: '#67e8f9',
      shadowTintColor: '#334878',
      cartoonGlow: 0.48,
    },
  }),
  makeLightPreset({
    id: 'soft-key',
    name: 'Soft Beauty Key',
    description: 'Diffused beauty lighting with gentle wrap, airy neutral fill, and velvety shadows.',
    swatch: ['#ffffff', '#dbeafe'],
    config: {
      presetId: 'soft-key',
      keyIntensity: 1.85,
      keyAzimuth: 24,
      keyElevation: 38,
      keyColor: '#fffdf8',
      fillIntensity: 1.15,
      fillColor: '#e2ecff',
      rimIntensity: 0.85,
      rimColor: '#f8fafc',
      rimAzimuth: -152,
      rimElevation: 32,
      hemiIntensity: 0.65,
      hemiSkyColor: '#f1f5f9',
      hemiGroundColor: '#475569',
      ambientIntensity: 0.52,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.38,
      shadowSoftness: 3.6,
      shadowBias: -0.0005,
      exposure: 1.06,
      roughness: 0.7,
      metalness: 0.02,
      floorShadow: true,
      floorShadowOpacity: 0.24,
      shadingStyle: 'painterly',
      painterlyStrength: 0.65,
      edgeHighlight: 0.64,
      edgeHighlightColor: '#ffffff',
      shadowTintColor: '#7c8cc4',
      cartoonGlow: 0.58,
    },
  }),
  makeLightPreset({
    id: 'dramatic-rim',
    name: 'Dramatic Silhouette Rim',
    description: 'High-contrast low key sculpted by a razor-bright cool cyan backlight.',
    swatch: ['#0f172a', '#7dd3fc'],
    config: {
      presetId: 'dramatic-rim',
      keyIntensity: 2.15,
      keyAzimuth: -56,
      keyElevation: 30,
      keyColor: '#f1f5f9',
      fillIntensity: 0.3,
      fillColor: '#64748b',
      rimIntensity: 2.55,
      rimColor: '#7dd3fc',
      rimAzimuth: 142,
      rimElevation: 24,
      hemiIntensity: 0.26,
      hemiSkyColor: '#94a3b8',
      hemiGroundColor: '#0f172a',
      ambientIntensity: 0.2,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.76,
      shadowSoftness: 1.4,
      shadowBias: -0.0005,
      exposure: 1.05,
      roughness: 0.54,
      metalness: 0.12,
      floorShadow: true,
      floorShadowOpacity: 0.46,
      shadingStyle: 'realistic',
      painterlyStrength: 0,
      edgeHighlight: 0,
      cartoonGlow: 0,
    },
  }),
  makeLightPreset({
    id: 'golden-sunset',
    name: 'Golden Hour',
    description: 'Low-angle warm amber sun paired with cool twilight fill and glowing orange edge rim.',
    swatch: ['#f59e0b', '#6366f1'],
    config: {
      presetId: 'golden-sunset',
      keyIntensity: 2.45,
      keyAzimuth: 62,
      keyElevation: 18,
      keyColor: '#ffbe6b',
      fillIntensity: 0.72,
      fillColor: '#818cf8',
      rimIntensity: 1.65,
      rimColor: '#fb923c',
      rimAzimuth: -124,
      rimElevation: 20,
      hemiIntensity: 0.48,
      hemiSkyColor: '#fdba74',
      hemiGroundColor: '#312e81',
      ambientIntensity: 0.32,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.62,
      shadowSoftness: 2.5,
      shadowBias: -0.0005,
      exposure: 1.1,
      roughness: 0.6,
      metalness: 0.08,
      floorShadow: true,
      floorShadowOpacity: 0.36,
      shadingStyle: 'painterly',
      painterlyStrength: 0.74,
      edgeHighlight: 0.74,
      edgeHighlightColor: '#fff1cc',
      shadowTintColor: '#5c5ea8',
      cartoonGlow: 0.56,
    },
  }),
  makeLightPreset({
    id: 'moonlit-night',
    name: 'Moonlit Night',
    description: 'Silvery-blue lunar directional key with deep nocturnal indigo bounce and crisp rim.',
    swatch: ['#bfdbfe', '#312e81'],
    config: {
      presetId: 'moonlit-night',
      keyIntensity: 1.8,
      keyAzimuth: -48,
      keyElevation: 52,
      keyColor: '#bfdbfe',
      fillIntensity: 0.42,
      fillColor: '#4338ca',
      rimIntensity: 1.75,
      rimColor: '#93c5fd',
      rimAzimuth: 132,
      rimElevation: 36,
      hemiIntensity: 0.32,
      hemiSkyColor: '#60a5fa',
      hemiGroundColor: '#1e1b4b',
      ambientIntensity: 0.22,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.74,
      shadowSoftness: 2.2,
      shadowBias: -0.0005,
      exposure: 1.0,
      roughness: 0.6,
      metalness: 0.08,
      floorShadow: true,
      floorShadowOpacity: 0.44,
      shadingStyle: 'painterly',
      painterlyStrength: 0.68,
      edgeHighlight: 0.78,
      edgeHighlightColor: '#dbeafe',
      shadowTintColor: '#3c4b94',
      cartoonGlow: 0.5,
    },
  }),
  makeLightPreset({
    id: 'crisp-daylight',
    name: 'Crisp Minecraft Daylight',
    description: 'Clean overhead Minecraft sun with bright sky-blue hemisphere bounce and sharp shadows.',
    swatch: ['#fef9c3', '#60a5fa'],
    config: {
      presetId: 'crisp-daylight',
      keyIntensity: 2.55,
      keyAzimuth: 28,
      keyElevation: 58,
      keyColor: '#fffbeb',
      fillIntensity: 0.92,
      fillColor: '#bfdbfe',
      rimIntensity: 0.95,
      rimColor: '#ffffff',
      rimAzimuth: -150,
      rimElevation: 38,
      hemiIntensity: 0.62,
      hemiSkyColor: '#93c5fd',
      hemiGroundColor: '#3f4d36',
      ambientIntensity: 0.42,
      shadowsEnabled: true,
      selfShadows: true,
      shadowDarkness: 0.54,
      shadowSoftness: 1.5,
      shadowBias: -0.0005,
      exposure: 1.08,
      roughness: 0.64,
      metalness: 0.04,
      floorShadow: true,
      floorShadowOpacity: 0.34,
      shadingStyle: 'painterly',
      painterlyStrength: 0.76,
      edgeHighlight: 0.76,
      edgeHighlightColor: '#ffffff',
      shadowTintColor: '#5c72b8',
      cartoonGlow: 0.58,
    },
  }),
];

// ===========================================================================
// BACKGROUND PRESETS (16)
// ===========================================================================

function createBg(overrides: Partial<BackgroundConfig>): BackgroundConfig {
  return {
    type: 'solid',
    color1: '#151619',
    color2: '#2a2d35',
    angle: 32,
    splitPosition: 0.4,
    pattern: 'halftone',
    patternScale: 18,
    patternOpacity: 0.16,
    imageUrl: null,
    imageBlur: 0,
    imageDim: 0.2,
    imageScale: 1,
    ...overrides,
  };
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'reference-purple',
    name: 'Reference Split Purple',
    category: 'Graphic',
    swatch: ['#3b1273', '#642ca9'],
    config: createBg({
      type: 'diagonal',
      color1: '#3b1273',
      color2: '#642ca9',
      angle: 32,
      splitPosition: 0.36,
    }),
  },
  {
    id: 'transparent-alpha',
    name: 'Transparent Alpha',
    category: 'Clean',
    swatch: ['#2b2e36', '#181a1f'],
    config: createBg({
      type: 'transparent',
      color1: '#000000',
      color2: '#000000',
    }),
  },
  {
    id: 'obsidian-studio',
    name: 'Obsidian Studio',
    category: 'Studio',
    swatch: ['#262933', '#0d0e12'],
    config: createBg({
      type: 'radial',
      color1: '#262933',
      color2: '#0d0e12',
    }),
  },
  {
    id: 'sunset-diagonal',
    name: 'Sunset Diagonal',
    category: 'Graphic',
    swatch: ['#dc4c3e', '#f59e0b'],
    config: createBg({
      type: 'diagonal',
      color1: '#c2410c',
      color2: '#f59e0b',
      angle: 34,
      splitPosition: 0.42,
    }),
  },
  {
    id: 'mint-pop',
    name: 'Mint Pop',
    category: 'Graphic',
    swatch: ['#0f766e', '#2dd4bf'],
    config: createBg({
      type: 'diagonal',
      color1: '#0f766e',
      color2: '#2dd4bf',
      angle: 28,
      splitPosition: 0.38,
    }),
  },
  {
    id: 'crimson-graphic',
    name: 'Crimson Graphic',
    category: 'Graphic',
    swatch: ['#7f1d1d', '#dc2626'],
    config: createBg({
      type: 'diagonal',
      color1: '#7f1d1d',
      color2: '#dc2626',
      angle: 35,
      splitPosition: 0.4,
    }),
  },
  {
    id: 'electric-blue-split',
    name: 'Electric Blue Split',
    category: 'Graphic',
    swatch: ['#1e3a8a', '#2563eb'],
    config: createBg({
      type: 'diagonal',
      color1: '#1e3a8a',
      color2: '#2563eb',
      angle: 30,
      splitPosition: 0.38,
    }),
  },
  {
    id: 'soft-warm-paper',
    name: 'Soft Warm Paper',
    category: 'Studio',
    swatch: ['#f5efe6', '#dfd3c3'],
    config: createBg({
      type: 'linear',
      color1: '#f5efe6',
      color2: '#dfd3c3',
      angle: 145,
    }),
  },
  {
    id: 'radial-spotlight',
    name: 'Radial Spotlight',
    category: 'Studio',
    swatch: ['#3f4452', '#101217'],
    config: createBg({
      type: 'radial',
      color1: '#3f4452',
      color2: '#101217',
    }),
  },
  {
    id: 'halftone-comic',
    name: 'Halftone Comic',
    category: 'Pattern',
    swatch: ['#facc15', '#ea580c'],
    config: createBg({
      type: 'pattern',
      color1: '#facc15',
      color2: '#ea580c',
      pattern: 'halftone',
      patternScale: 20,
      patternOpacity: 0.28,
    }),
  },
  {
    id: 'sunburst-gold',
    name: 'Sunburst Gold',
    category: 'Pattern',
    swatch: ['#b45309', '#fbbf24'],
    config: createBg({
      type: 'pattern',
      color1: '#b45309',
      color2: '#fbbf24',
      pattern: 'sunburst',
      patternScale: 16,
      patternOpacity: 0.34,
    }),
  },
  {
    id: 'cyber-stripes',
    name: 'Cyber Stripes',
    category: 'Pattern',
    swatch: ['#0f172a', '#06b6d4'],
    config: createBg({
      type: 'pattern',
      color1: '#0f172a',
      color2: '#06b6d4',
      angle: 45,
      pattern: 'stripes',
      patternScale: 24,
      patternOpacity: 0.22,
    }),
  },
  {
    id: 'pitch-black',
    name: 'Pitch Black',
    category: 'Clean',
    swatch: ['#050507', '#050507'],
    config: createBg({
      type: 'solid',
      color1: '#050507',
      color2: '#050507',
    }),
  },
  {
    id: 'clean-white',
    name: 'Clean White',
    category: 'Clean',
    swatch: ['#f8fafc', '#f8fafc'],
    config: createBg({
      type: 'solid',
      color1: '#f8fafc',
      color2: '#f8fafc',
    }),
  },
  {
    id: 'studio-checker',
    name: 'Studio Checker',
    category: 'Pattern',
    swatch: ['#1e2028', '#2e3240'],
    config: createBg({
      type: 'pattern',
      color1: '#1e2028',
      color2: '#373c4d',
      pattern: 'checker',
      patternScale: 28,
      patternOpacity: 0.32,
    }),
  },
  {
    id: 'emerald-dusk',
    name: 'Emerald Dusk',
    category: 'Studio',
    swatch: ['#064e3b', '#1e1b4b'],
    config: createBg({
      type: 'linear',
      color1: '#064e3b',
      color2: '#1e1b4b',
      angle: 135,
    }),
  },
];

// ===========================================================================
// LIVE FILTER PRESETS (16)
// Neutral = 0 across all controls:
// - Bipolar (-100..100): brightness, contrast, saturation, exposure, temperature, tint
// - Hue (-180..180): hue
// - Unipolar (0..100): sharpness, vignette, grain, chromaticAberration, bloom, halftone, sepia, grayscale
// ===========================================================================

export const NEUTRAL_FILTERS: FilterConfig = {
  presetId: 'none',
  brightness: 0,
  contrast: 0,
  saturation: 0,
  exposure: 0,
  temperature: 0,
  tint: 0,
  hue: 0,
  sharpness: 0,
  vignette: 0,
  grain: 0,
  chromaticAberration: 0,
  bloom: 0,
  halftone: 0,
  sepia: 0,
  grayscale: 0,
};

function createFilter(
  id: string,
  name: string,
  description: string,
  swatch: [string, string],
  overrides: Partial<FilterConfig>
): FilterPreset {
  return {
    id,
    name,
    description,
    swatch,
    config: {
      ...NEUTRAL_FILTERS,
      ...overrides,
      presetId: id,
    },
  };
}

export const FILTER_PRESETS: FilterPreset[] = [
  createFilter(
    'painterly-glow',
    'Painterly Glow',
    'Vivid illustrated color grading with luminous highlight bloom and crisp edge pop.',
    ['#f472b6', '#60a5fa'],
    {
      brightness: 2,
      contrast: 7,
      saturation: 15,
      exposure: 3,
      temperature: 2,
      tint: 3,
      sharpness: 10,
      bloom: 18,
    }
  ),
  createFilter(
    'none',
    'Original',
    'Pure ungraded render directly from the 3D engine.',
    ['#d4d4d8', '#71717a'],
    {}
  ),
  createFilter(
    'studio-crisp',
    'Studio Crisp',
    'Clean commercial punch with micro-contrast and crisp clarity.',
    ['#f8fafc', '#94a3b8'],
    {
      brightness: 4,
      contrast: 14,
      saturation: 10,
      exposure: 4,
      sharpness: 24,
      vignette: 12,
    }
  ),
  createFilter(
    'vibrant-pop',
    'Vibrant Pop',
    'Punchy saturated thumbnail look with sparkling contrast and subtle bloom.',
    ['#f59e0b', '#ec4899'],
    {
      brightness: 6,
      contrast: 18,
      saturation: 32,
      exposure: 6,
      sharpness: 18,
      bloom: 14,
    }
  ),
  createFilter(
    'cinematic',
    'Cinematic',
    'Filmic teal-amber grade with sculpted contrast, soft vignette, and fine grain.',
    ['#0f766e', '#d97706'],
    {
      brightness: -4,
      contrast: 22,
      saturation: -8,
      temperature: 12,
      tint: -6,
      vignette: 34,
      grain: 14,
      bloom: 12,
    }
  ),
  createFilter(
    'moody-noir',
    'Moody Noir',
    'Deep brooding shadows with desaturated tones and heavy cinematic vignette.',
    ['#27272a', '#09090b'],
    {
      brightness: -14,
      contrast: 30,
      saturation: -45,
      exposure: -10,
      temperature: -12,
      vignette: 52,
      grain: 22,
    }
  ),
  createFilter(
    'vintage-film',
    'Vintage Film',
    'Analog 35mm warmth with faded contrast, subtle sepia cast, and organic grain.',
    ['#d6b38c', '#78563c'],
    {
      brightness: 4,
      contrast: -10,
      saturation: -16,
      temperature: 22,
      tint: 6,
      sepia: 28,
      vignette: 26,
      grain: 30,
    }
  ),
  createFilter(
    'anime-cel',
    'Anime Cel',
    'Bright hyper-clean cel-shaded vibrancy with luminous highlights and crisp edges.',
    ['#38bdf8', '#f472b6'],
    {
      brightness: 10,
      contrast: 24,
      saturation: 28,
      sharpness: 38,
      bloom: 22,
    }
  ),
  createFilter(
    'golden-hour',
    'Golden Hour',
    'Sun-drenched amber glow with soft atmospheric highlight bloom.',
    ['#fbbf24', '#ea580c'],
    {
      brightness: 6,
      contrast: 10,
      saturation: 18,
      exposure: 8,
      temperature: 38,
      tint: 8,
      bloom: 28,
      vignette: 18,
    }
  ),
  createFilter(
    'vaporwave',
    'Vaporwave',
    'Retro synth palette with magenta-cyan shift, chromatic split, and dreamy bloom.',
    ['#e879f9', '#22d3ee'],
    {
      contrast: 16,
      saturation: 30,
      temperature: -18,
      tint: 34,
      hue: -18,
      chromaticAberration: 36,
      bloom: 32,
      vignette: 22,
    }
  ),
  createFilter(
    'matte-pastel',
    'Matte Pastel',
    'Soft editorial low-contrast lift with airy pastel tones.',
    ['#fbcfe8', '#bfdbfe'],
    {
      brightness: 12,
      contrast: -18,
      saturation: -14,
      exposure: 8,
      tint: 8,
      bloom: 14,
    }
  ),
  createFilter(
    'high-contrast-bw',
    'High Contrast B&W',
    'Bold monochrome gallery print with rich blacks and silver highlights.',
    ['#fafafa', '#18181b'],
    {
      contrast: 38,
      sharpness: 28,
      vignette: 32,
      grain: 20,
      grayscale: 100,
    }
  ),
  createFilter(
    'duotone-violet',
    'Duotone Violet',
    'Stylized deep purple-tinted color wash tailored for poster art.',
    ['#a855f7', '#3b0764'],
    {
      contrast: 22,
      saturation: 18,
      temperature: -26,
      tint: 42,
      hue: -12,
      vignette: 28,
      bloom: 16,
    }
  ),
  createFilter(
    'cyberpunk',
    'Cyberpunk',
    'High-energy neon grade with RGB chromatic aberration and razor contrast.',
    ['#06b6d4', '#f43f5e'],
    {
      contrast: 28,
      saturation: 34,
      temperature: -22,
      tint: 20,
      sharpness: 24,
      chromaticAberration: 42,
      bloom: 26,
      vignette: 24,
    }
  ),
  createFilter(
    'warm-editorial',
    'Warm Editorial',
    'Refined magazine portrait tone with golden skin warmth and gentle contrast.',
    ['#f5d0a9', '#8c5a3c'],
    {
      brightness: 4,
      contrast: 12,
      saturation: 6,
      temperature: 18,
      tint: 4,
      sharpness: 14,
      vignette: 16,
      grain: 10,
    }
  ),
  createFilter(
    'frosty-cool',
    'Frosty Cool',
    'Crisp arctic blue-silver cast with clean clarity and icy highlights.',
    ['#bae6fd', '#3b82f6'],
    {
      brightness: 6,
      contrast: 14,
      saturation: -6,
      temperature: -34,
      tint: -8,
      sharpness: 20,
      bloom: 14,
    }
  ),
  createFilter(
    'comic-print',
    'Comic Print',
    'Graphic novel ink-and-halftone print finish with bold contrast.',
    ['#facc15', '#dc2626'],
    {
      contrast: 32,
      saturation: 24,
      sharpness: 36,
      halftone: 48,
      grain: 12,
      vignette: 16,
    }
  ),
];

export function getLightingPresetById(id: string): LightingPreset {
  return LIGHTING_PRESETS.find((preset) => preset.id === id) ?? LIGHTING_PRESETS[0];
}

export function getBackgroundPresetById(id: string): BackgroundPreset {
  return BACKGROUND_PRESETS.find((preset) => preset.id === id) ?? BACKGROUND_PRESETS[0];
}

export function getFilterPresetById(id: string): FilterPreset {
  return FILTER_PRESETS.find((preset) => preset.id === id) ?? FILTER_PRESETS[0];
}
