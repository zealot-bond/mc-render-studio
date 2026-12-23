import * as THREE from 'three';
import {
  getScenePresetById,
  getSceneRecipe,
  type BlockId,
  type ConcreteSkyMood,
  type FloraTheme,
  type LiquidType,
  type ParticleTheme,
  type SceneRecipe,
  type StructureStyle,
  type TreeStyle,
} from '../data/scenePresets';
import type { SceneEnvironmentConfig } from '../types/studio';

export interface BuiltSceneInfo {
  fogColor: string;
  fogDensity: number;
  skyMood: ConcreteSkyMood;
  boundsRadius: number;
}

// ============================================================================
// DETERMINISTIC PRNG & COLOR HELPERS
// ============================================================================

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(x: number, z: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smoothNoise2D(x: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2D(xi, zi, seed);
  const b = hash2D(xi + 1, zi, seed);
  const c = hash2D(xi, zi + 1, seed);
  const d = hash2D(xi + 1, zi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm2D(x: number, z: number, seed: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += smoothNoise2D(x * freq, z * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

// ============================================================================
// SHARED BOX GEOMETRIES (SINGLE-TILE & 3-TILE [SIDE, TOP, BOTTOM])
// ============================================================================

let cachedUnitBoxGeo: THREE.BoxGeometry | null = null;
let cachedTriFaceBoxGeo: THREE.BoxGeometry | null = null;

function getUnitBoxGeometry(): THREE.BoxGeometry {
  if (!cachedUnitBoxGeo) {
    cachedUnitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  }
  return cachedUnitBoxGeo;
}

/**
 * BoxGeometry whose 6 faces map cleanly onto a 48x16 horizontal 3-tile atlas:
 * - Tile 0 (u: 0/3..1/3): Sides (+X, -X, +Z, -Z)
 * - Tile 1 (u: 1/3..2/3): Top (+Y)
 * - Tile 2 (u: 2/3..3/3): Bottom (-Y)
 * Allows multi-face Minecraft blocks (grass, logs, bookshelves, TNT, etc.)
 * to render in a SINGLE InstancedMesh draw call with zero texture bleeding.
 */
function getTriFaceBoxGeometry(): THREE.BoxGeometry {
  if (!cachedTriFaceBoxGeo) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    // BoxGeometry face order: 0:+X, 1:-X, 2:+Y, 3:-Y, 4:+Z, 5:-Z (4 vertices each)
    const faceTiles = [0, 0, 1, 2, 0, 0];
    const eps = 0.0015;
    for (let f = 0; f < 6; f++) {
      const tile = faceTiles[f];
      const uMin = tile / 3 + eps;
      const uMax = (tile + 1) / 3 - eps;
      for (let v = 0; v < 4; v++) {
        const idx = f * 4 + v;
        const origU = uv.getX(idx);
        const origV = uv.getY(idx);
        uv.setXY(
          idx,
          origU < 0.5 ? uMin : uMax,
          origV < 0.5 ? eps : 1 - eps
        );
      }
    }
    uv.needsUpdate = true;
    cachedTriFaceBoxGeo = geo;
  }
  return cachedTriFaceBoxGeo;
}

// ============================================================================
// CRISP PROCEDURAL 16x16 MINECRAFT BLOCK TEXTURE ATLAS CACHE
// ============================================================================

interface BlockMaterialAsset {
  material: THREE.MeshStandardMaterial;
  triFace: boolean;
  transparent?: boolean;
}

const BLOCK_MATERIAL_CACHE = new Map<BlockId, BlockMaterialAsset>();

function makePixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function finalizePixelTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawNoiseTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  palette: string[],
  seed: number,
  speckle?: { color: string; chance: number }
): void {
  const rand = mulberry32(seed);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      let col = palette[Math.floor(rand() * palette.length)];
      if (speckle && rand() < speckle.chance) {
        col = speckle.color;
      }
      ctx.fillStyle = col;
      ctx.fillRect(ox + x, y, 1, 1);
    }
  }
}

function drawGrassSideTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  topPalette: string[],
  dirtPalette: string[],
  seed: number,
  fringeMin = 3,
  fringeMax = 6
): void {
  drawNoiseTile(ctx, ox, dirtPalette, seed + 17);
  const rand = mulberry32(seed + 53);
  for (let x = 0; x < 16; x++) {
    const depth = fringeMin + Math.floor(rand() * (fringeMax - fringeMin + 1));
    for (let y = 0; y < depth; y++) {
      ctx.fillStyle = topPalette[Math.floor(rand() * topPalette.length)];
      ctx.fillRect(ox + x, y, 1, 1);
    }
    // Subtle shadow pixel directly beneath grass overhang
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(ox + x, depth, 1, 1);
  }
}

function drawPlanksTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  palette: string[],
  groove: string,
  seed: number
): void {
  const rand = mulberry32(seed);
  for (let row = 0; row < 4; row++) {
    const y0 = row * 4;
    const seamX = ((row * 7 + 3) % 14) + 1;
    for (let dy = 0; dy < 4; dy++) {
      for (let x = 0; x < 16; x++) {
        const isGroove = dy === 3 || x === seamX;
        if (isGroove) {
          ctx.fillStyle = groove;
        } else {
          const bias = dy === 0 ? 0 : Math.floor(rand() * palette.length);
          ctx.fillStyle = palette[bias % palette.length];
        }
        ctx.fillRect(ox + x, y0 + dy, 1, 1);
      }
    }
  }
}

function drawBricksTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  palette: string[],
  mortar: string,
  seed: number,
  rows = 4
): void {
  const rand = mulberry32(seed);
  const rh = Math.floor(16 / rows);
  for (let y = 0; y < 16; y++) {
    const row = Math.floor(y / rh);
    const localY = y % rh;
    const shift = (row % 2) * 4;
    for (let x = 0; x < 16; x++) {
      const localX = (x + shift) % 8;
      if (localY === rh - 1 || localX === 7) {
        ctx.fillStyle = mortar;
      } else {
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      }
      ctx.fillRect(ox + x, y, 1, 1);
    }
  }
}

function drawBarkSideTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  palette: string[],
  stripeColor: string,
  seed: number,
  birchSpots = false
): void {
  const rand = mulberry32(seed);
  for (let x = 0; x < 16; x++) {
    const isRidge = x % 3 === 0 || rand() < 0.22;
    for (let y = 0; y < 16; y++) {
      ctx.fillStyle = isRidge && rand() < 0.72
        ? stripeColor
        : palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(ox + x, y, 1, 1);
    }
  }
  if (birchSpots) {
    ctx.fillStyle = '#2d2d2d';
    for (let i = 0; i < 10; i++) {
      const sx = Math.floor(rand() * 13);
      const sy = Math.floor(rand() * 15);
      const sw = 2 + Math.floor(rand() * 3);
      ctx.fillRect(ox + sx, sy, sw, 1);
    }
  }
}

function drawLogRingTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  bark: string,
  woodLight: string,
  woodDark: string
): void {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = Math.abs(x - 7.5);
      const dy = Math.abs(y - 7.5);
      const d = Math.max(dx, dy);
      if (d > 6.4) {
        ctx.fillStyle = bark;
      } else if (Math.floor(d) % 2 === 0) {
        ctx.fillStyle = woodLight;
      } else {
        ctx.fillStyle = woodDark;
      }
      ctx.fillRect(ox + x, y, 1, 1);
    }
  }
}

function drawLeavesTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  palette: string[],
  darkGap: string,
  seed: number,
  blossomAccent?: string
): void {
  const rand = mulberry32(seed);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = rand();
      if (r < 0.16) {
        ctx.fillStyle = darkGap;
      } else if (blossomAccent && r > 0.86) {
        ctx.fillStyle = blossomAccent;
      } else {
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      }
      ctx.fillRect(ox + x, y, 1, 1);
    }
  }
}

function drawOreTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  stonePalette: string[],
  oreColors: string[],
  seed: number
): void {
  drawNoiseTile(ctx, ox, stonePalette, seed);
  const rand = mulberry32(seed + 31);
  // Crisp clustered Minecraft ore veins
  const spots = [
    [3, 3], [4, 3], [4, 4],
    [10, 4], [11, 4], [11, 5], [10, 5],
    [5, 10], [6, 10], [6, 11], [5, 11],
    [11, 11], [12, 11], [12, 12],
    [2, 8], [3, 8],
  ];
  for (const [sx, sy] of spots) {
    ctx.fillStyle = oreColors[Math.floor(rand() * oreColors.length)];
    ctx.fillRect(ox + sx, sy, 1, 1);
  }
}

function drawMetalOrGemBlock(
  ctx: CanvasRenderingContext2D,
  ox: number,
  light: string,
  mid: string,
  dark: string,
  highlight: string
): void {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const edge = x === 0 || y === 0 || x === 15 || y === 15;
      const inner = x === 1 || y === 1 || x === 14 || y === 14;
      if (edge) {
        ctx.fillStyle = x === 0 || y === 0 ? light : dark;
      } else if (inner) {
        ctx.fillStyle = x === 1 || y === 1 ? highlight : mid;
      } else if ((x + y) % 5 === 0) {
        ctx.fillStyle = light;
      } else {
        ctx.fillStyle = mid;
      }
      ctx.fillRect(ox + x, y, 1, 1);
    }
  }
}

function drawBookshelfSide(ctx: CanvasRenderingContext2D, ox: number, seed: number): void {
  const rand = mulberry32(seed);
  drawPlanksTile(ctx, ox, ['#b88d52', '#a87d44', '#c5995d'], '#78552b', seed);
  const bookColors = ['#b91c1c', '#1d4ed8', '#15803d', '#d97706', '#7e22ce', '#e2e8f0', '#92400e'];
  for (const shelfY of [2, 9]) {
    ctx.fillStyle = '#2d1e12';
    ctx.fillRect(ox, shelfY, 16, 5);
    let x = 0;
    while (x < 16) {
      const w = rand() < 0.45 ? 2 : 3;
      const col = bookColors[Math.floor(rand() * bookColors.length)];
      ctx.fillStyle = col;
      ctx.fillRect(ox + x, shelfY, Math.min(w, 16 - x), 5);
      // Spine highlight
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(ox + x, shelfY + 1, Math.min(w, 16 - x), 1);
      // Shadow divider
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(ox + Math.min(x + w - 1, 15), shelfY, 1, 5);
      x += w;
    }
  }
}

function drawTntAtlas(ctx: CanvasRenderingContext2D): void {
  // Side (0..16): red dynamite sticks + white band + dark TNT text
  for (let x = 0; x < 16; x++) {
    ctx.fillStyle = x % 3 === 0 ? '#991b1b' : x % 3 === 1 ? '#dc2626' : '#b91c1c';
    ctx.fillRect(x, 0, 1, 16);
  }
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 5, 16, 6);
  // Crisp pixel "T N T"
  ctx.fillStyle = '#18181b';
  // T
  ctx.fillRect(1, 6, 3, 1);
  ctx.fillRect(2, 7, 1, 3);
  // N
  ctx.fillRect(6, 6, 1, 4);
  ctx.fillRect(7, 7, 1, 1);
  ctx.fillRect(8, 8, 1, 1);
  ctx.fillRect(9, 6, 1, 4);
  // T
  ctx.fillRect(12, 6, 3, 1);
  ctx.fillRect(13, 7, 1, 3);

  // Top (16..32): bundled dynamite ends + fuse
  drawNoiseTile(ctx, 16, ['#dc2626', '#b91c1c', '#991b1b'], 991);
  ctx.fillStyle = '#18181b';
  for (let gy = 2; gy < 14; gy += 4) {
    for (let gx = 2; gx < 14; gx += 4) {
      ctx.fillRect(16 + gx, gy, 2, 2);
    }
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(16 + 7, 7, 2, 2);

  // Bottom (32..48)
  drawNoiseTile(ctx, 32, ['#b91c1c', '#991b1b', '#7f1d1d'], 992);
}

function drawFurnaceAtlas(ctx: CanvasRenderingContext2D): void {
  // Side (0..16): stone frame + glowing fire hearth
  drawBricksTile(ctx, 0, ['#7f848a', '#6e7379', '#8c9197'], '#4e5257', 551, 4);
  ctx.fillStyle = '#1e1b18';
  ctx.fillRect(3, 3, 10, 4);
  ctx.fillRect(3, 9, 10, 5);
  // Blazing furnace coals
  ctx.fillStyle = '#f97316';
  ctx.fillRect(4, 10, 8, 4);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(5, 11, 6, 2);
  // Top & bottom
  drawNoiseTile(ctx, 16, ['#787d83', '#6b7076', '#868b91'], 552);
  drawNoiseTile(ctx, 32, ['#64696f', '#575c62', '#70757b'], 553);
}

function drawCraftingTableAtlas(ctx: CanvasRenderingContext2D): void {
  // Side
  drawPlanksTile(ctx, 0, ['#b6894e', '#a57941', '#c49658'], '#6e4d25', 561);
  ctx.fillStyle = '#5c3f1c';
  ctx.fillRect(0, 0, 16, 2);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(3, 4, 2, 7);
  ctx.fillRect(10, 5, 3, 2);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(11, 7, 1, 5);
  // Top: 3x3 crafting grid
  drawPlanksTile(ctx, 16, ['#c69a5c', '#b78b4e', '#d2a667'], '#75532a', 562);
  ctx.fillStyle = '#543819';
  for (const p of [1, 5, 10, 14]) {
    ctx.fillRect(16 + p, 1, 1, 14);
    ctx.fillRect(16 + 1, p, 14, 1);
  }
  // Bottom
  drawPlanksTile(ctx, 32, ['#a57941', '#956a35'], '#62431f', 563);
}

function drawHayBaleAtlas(ctx: CanvasRenderingContext2D): void {
  drawBarkSideTile(ctx, 0, ['#d4a72c', '#c69722', '#e0b83e'], '#a97d19', 571);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 4, 16, 2);
  ctx.fillRect(0, 10, 16, 2);
  drawNoiseTile(ctx, 16, ['#d9ad32', '#c89a24', '#e5be48', '#b2851a'], 572);
  drawNoiseTile(ctx, 32, ['#c89a24', '#b2851a', '#d9ad32'], 573);
}

function buildBlockMaterial(id: BlockId): BlockMaterialAsset {
  const dirtPal = ['#7d5638', '#6f4b30', '#8b6140', '#634229'];
  const stonePal = ['#7e8287', '#72767b', '#8a8e94', '#686c71'];
  const deepPal = ['#454852', '#3a3d46', '#4f525e', '#31343c'];

  const makeTri = (
    drawFn: (ctx: CanvasRenderingContext2D) => void,
    opts?: Partial<THREE.MeshStandardMaterialParameters>
  ): BlockMaterialAsset => {
    const [canvas, ctx] = makePixelCanvas(48, 16);
    drawFn(ctx);
    const tex = finalizePixelTexture(canvas);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.88,
      metalness: 0.02,
      ...opts,
    });
    return { material: mat, triFace: true, transparent: Boolean(opts?.transparent) };
  };

  const makeUni = (
    drawFn: (ctx: CanvasRenderingContext2D) => void,
    opts?: Partial<THREE.MeshStandardMaterialParameters>
  ): BlockMaterialAsset => {
    const [canvas, ctx] = makePixelCanvas(16, 16);
    drawFn(ctx);
    const tex = finalizePixelTexture(canvas);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.86,
      metalness: 0.02,
      ...opts,
    });
    return { material: mat, triFace: false, transparent: Boolean(opts?.transparent) };
  };

  switch (id) {
    // Grass & Biome Top Soils (Tri-Face!)
    case 'grass':
      return makeTri((ctx) => {
        const top = ['#5ea335', '#6ab23e', '#52932e', '#74bc45'];
        drawGrassSideTile(ctx, 0, top, dirtPal, 11);
        drawNoiseTile(ctx, 16, top, 12);
        drawNoiseTile(ctx, 32, dirtPal, 13);
      });
    case 'grass-autumn':
      return makeTri((ctx) => {
        const top = ['#c27928', '#d48b31', '#a9661e', '#dfa03d'];
        drawGrassSideTile(ctx, 0, top, dirtPal, 14);
        drawNoiseTile(ctx, 16, top, 15);
        drawNoiseTile(ctx, 32, dirtPal, 16);
      });
    case 'grass-cherry':
      return makeTri((ctx) => {
        const top = ['#6db847', '#7ac752', '#60a83c', '#82ce5a'];
        drawGrassSideTile(ctx, 0, top, dirtPal, 17);
        drawNoiseTile(ctx, 16, top, 18, { color: '#f9a8d4', chance: 0.07 });
        drawNoiseTile(ctx, 32, dirtPal, 19);
      });
    case 'grass-savanna':
      return makeTri((ctx) => {
        const top = ['#9ea14a', '#aeb054', '#8d903f', '#b8b75c'];
        drawGrassSideTile(ctx, 0, top, dirtPal, 20);
        drawNoiseTile(ctx, 16, top, 21);
        drawNoiseTile(ctx, 32, dirtPal, 22);
      });
    case 'grass-jungle':
      return makeTri((ctx) => {
        const top = ['#3aa32f', '#46b538', '#2f9125', '#50c240'];
        drawGrassSideTile(ctx, 0, top, dirtPal, 23);
        drawNoiseTile(ctx, 16, top, 24);
        drawNoiseTile(ctx, 32, dirtPal, 25);
      });
    case 'grass-spruce':
      return makeTri((ctx) => {
        const top = ['#4e7a48', '#598752', '#436b3e', '#62915b'];
        drawGrassSideTile(ctx, 0, top, dirtPal, 26);
        drawNoiseTile(ctx, 16, top, 27);
        drawNoiseTile(ctx, 32, dirtPal, 28);
      });
    case 'mycelium':
      return makeTri((ctx) => {
        const top = ['#7f7087', '#8c7d94', '#706278', '#9989a1'];
        drawGrassSideTile(ctx, 0, top, dirtPal, 29);
        drawNoiseTile(ctx, 16, top, 30);
        drawNoiseTile(ctx, 32, dirtPal, 31);
      });
    case 'snow':
      return makeTri((ctx) => {
        const top = ['#eef6ff', '#e2effc', '#f8fbff', '#d6e7f7'];
        drawGrassSideTile(ctx, 0, top, dirtPal, 32, 4, 7);
        drawNoiseTile(ctx, 16, top, 33);
        drawNoiseTile(ctx, 32, dirtPal, 34);
      }, { roughness: 0.72 });
    case 'crimson-nylium':
      return makeTri((ctx) => {
        const top = ['#a62632', '#be2d3b', '#8c1f29', '#cf3846'];
        const neth = ['#692626', '#5c2020', '#752b2b', '#4f1b1b'];
        drawGrassSideTile(ctx, 0, top, neth, 35);
        drawNoiseTile(ctx, 16, top, 36);
        drawNoiseTile(ctx, 32, neth, 37);
      });
    case 'warped-nylium':
      return makeTri((ctx) => {
        const top = ['#1d8c85', '#24a39b', '#17756f', '#2cb8af'];
        const neth = ['#692626', '#5c2020', '#752b2b', '#4f1b1b'];
        drawGrassSideTile(ctx, 0, top, neth, 38);
        drawNoiseTile(ctx, 16, top, 39);
        drawNoiseTile(ctx, 32, neth, 40);
      });

    // Soils & Natural Blocks
    case 'dirt':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, dirtPal, 41));
    case 'coarse-dirt':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#6d4c33', '#5f412b', '#79563b'], 42, { color: '#8f8a82', chance: 0.14 })
      );
    case 'sand':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#e5d39b', '#dcc88d', '#eedfa9', '#d2bd82'], 43)
      );
    case 'red-sand':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#c4692b', '#b55c22', '#d27536', '#a8531d'], 44)
      );
    case 'sandstone':
      return makeTri((ctx) => {
        drawNoiseTile(ctx, 0, ['#dfd098', '#d4c388', '#e6d8a3'], 45);
        ctx.fillStyle = '#c4b175';
        ctx.fillRect(0, 3, 16, 1);
        ctx.fillRect(0, 11, 16, 1);
        drawNoiseTile(ctx, 16, ['#e7daa8', '#dfd098', '#efe3b6'], 46);
        drawNoiseTile(ctx, 32, ['#d4c388', '#c8b67a'], 47);
      });
    case 'gravel':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#84807d', '#736f6d', '#96928e', '#656260'], 48)
      );
    case 'clay':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#9fa8b6', '#929ba9', '#adb6c4', '#86909e'], 49)
      );
    case 'snow-block':
      return makeUni(
        (ctx) => drawNoiseTile(ctx, 0, ['#f0f7ff', '#e4effb', '#f8fbff', '#dae8f7'], 50),
        { roughness: 0.7 }
      );
    case 'packed-ice':
      return makeUni(
        (ctx) => drawNoiseTile(ctx, 0, ['#8ec4f5', '#7cb7ee', '#a2d2fc', '#6faae4'], 51),
        { roughness: 0.25, metalness: 0.1 }
      );
    case 'blue-ice':
      return makeUni(
        (ctx) => drawNoiseTile(ctx, 0, ['#5f9df7', '#4e8ef0', '#77afff', '#4280e3'], 52),
        { roughness: 0.18, metalness: 0.14 }
      );
    case 'moss':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#557d2b', '#638f34', '#496e23', '#719e3d'], 53)
      );

    // Stone, Cave & Mineral Blocks
    case 'stone':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, stonePal, 60));
    case 'cobblestone':
      return makeUni((ctx) =>
        drawBricksTile(ctx, 0, ['#7f8287', '#6c7075', '#8f9399', '#61656a'], '#4a4d52', 61, 4)
      );
    case 'mossy-cobble':
      return makeUni((ctx) => {
        drawBricksTile(ctx, 0, ['#7b7f84', '#696d72', '#8a8e94'], '#494c51', 62, 4);
        const rand = mulberry32(63);
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = rand() < 0.5 ? '#4c7c30' : '#5e923c';
          ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
        }
      });
    case 'stone-bricks':
      return makeUni((ctx) =>
        drawBricksTile(ctx, 0, ['#84888e', '#787c82', '#90949a'], '#56595f', 64, 4)
      );
    case 'deepslate':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, deepPal, 65));
    case 'deepslate-tiles':
      return makeUni((ctx) =>
        drawBricksTile(ctx, 0, ['#3d4049', '#343740', '#474a54'], '#23252c', 66, 4)
      );
    case 'dripstone':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#8d7061', '#7f6355', '#9b7d6d', '#705649'], 67)
      );
    case 'amethyst':
      return makeUni(
        (ctx) =>
          drawNoiseTile(ctx, 0, ['#8b5cf6', '#a855f7', '#7c3aed', '#c084fc'], 68, {
            color: '#f3e8ff',
            chance: 0.14,
          }),
        { roughness: 0.25, metalness: 0.18, emissive: new THREE.Color('#581c87'), emissiveIntensity: 0.35 }
      );
    case 'calcite':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#e7e5e0', '#dcd9d2', '#f2f0ec', '#cfccc4'], 69)
      );
    case 'sculk':
      return makeUni(
        (ctx) =>
          drawNoiseTile(ctx, 0, ['#091c24', '#0c242e', '#07151c'], 70, {
            color: '#22d3ee',
            chance: 0.12,
          }),
        { emissive: new THREE.Color('#0891b2'), emissiveIntensity: 0.4 }
      );
    case 'diamond-ore':
      return makeUni(
        (ctx) => drawOreTile(ctx, 0, deepPal, ['#38bdf8', '#67e8f9', '#0ea5e9', '#cffafe'], 71),
        { emissive: new THREE.Color('#0284c7'), emissiveIntensity: 0.28 }
      );
    case 'emerald-ore':
      return makeUni(
        (ctx) => drawOreTile(ctx, 0, deepPal, ['#22c55e', '#4ade80', '#16a34a', '#bbf7d0'], 72),
        { emissive: new THREE.Color('#15803d'), emissiveIntensity: 0.24 }
      );
    case 'gold-ore':
      return makeUni(
        (ctx) => drawOreTile(ctx, 0, deepPal, ['#facc15', '#eab308', '#fde047', '#ca8a04'], 73),
        { emissive: new THREE.Color('#a16207'), emissiveIntensity: 0.18 }
      );
    case 'redstone-ore':
      return makeUni(
        (ctx) => drawOreTile(ctx, 0, deepPal, ['#ef4444', '#dc2626', '#f87171'], 74),
        { emissive: new THREE.Color('#b91c1c'), emissiveIntensity: 0.32 }
      );
    case 'copper-block':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#e08b63', '#c86f49', '#994e30', '#f0a682'),
        { roughness: 0.42, metalness: 0.45 }
      );
    case 'oxidized-copper':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#63c2a4', '#4ca68a', '#357b66', '#84d9be'),
        { roughness: 0.55, metalness: 0.3 }
      );

    // Logs, Planks & Leaves
    case 'oak-log':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#6d5434', '#5e472b', '#7a5f3b'], '#4a3720', 81);
        drawLogRingTile(ctx, 16, '#5c4629', '#b79259', '#977341');
        drawLogRingTile(ctx, 32, '#5c4629', '#b79259', '#977341');
      });
    case 'oak-planks':
      return makeUni((ctx) => drawPlanksTile(ctx, 0, ['#b68e53', '#a67f47', '#c49b5e'], '#78572d', 82));
    case 'oak-leaves':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#3d8528', '#4a9832', '#337220', '#58a83d'], '#234f16', 83));

    case 'birch-log':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#e5e2d8', '#dbd7cc', '#efece4'], '#c7c2b6', 84, true);
        drawLogRingTile(ctx, 16, '#d4d0c5', '#d9c597', '#bda677');
        drawLogRingTile(ctx, 32, '#d4d0c5', '#d9c597', '#bda677');
      });
    case 'birch-planks':
      return makeUni((ctx) => drawPlanksTile(ctx, 0, ['#d7c58f', '#c9b57e', '#e2d19d'], '#9e8b59', 85));
    case 'birch-leaves':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#5f9e3e', '#6eb049', '#528c34', '#7cc055'], '#376322', 86));

    case 'spruce-log':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#422f1c', '#362616', '#4e3923'], '#281b0f', 87);
        drawLogRingTile(ctx, 16, '#342415', '#87633b', '#6d4d2c');
        drawLogRingTile(ctx, 32, '#342415', '#87633b', '#6d4d2c');
      });
    case 'spruce-planks':
      return makeUni((ctx) => drawPlanksTile(ctx, 0, ['#7a5634', '#6d4c2d', '#87613c'], '#4e351e', 88));
    case 'spruce-leaves':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#2e5c3a', '#386c46', '#244b2e', '#417a50'], '#193520', 89));

    case 'cherry-log':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#432a36', '#38222d', '#503341'], '#2a1822', 90);
        drawLogRingTile(ctx, 16, '#38222d', '#e8b6be', '#cf96a0');
        drawLogRingTile(ctx, 32, '#38222d', '#e8b6be', '#cf96a0');
      });
    case 'cherry-planks':
      return makeUni((ctx) => drawPlanksTile(ctx, 0, ['#e7b7c0', '#dba5b0', '#f1c7cf'], '#b57b88', 91));
    case 'cherry-leaves':
      return makeUni((ctx) =>
        drawLeavesTile(ctx, 0, ['#f9a8d4', '#fbcfe8', '#f472b6', '#fda4af'], '#d46a9e', 92, '#fff1f2')
      );

    case 'dark-oak-log':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#3b2a1a', '#302214', '#463220'], '#22170d', 93);
        drawLogRingTile(ctx, 16, '#2d1f12', '#5b4027', '#47311d');
        drawLogRingTile(ctx, 32, '#2d1f12', '#5b4027', '#47311d');
      });
    case 'dark-oak-planks':
      return makeUni((ctx) => drawPlanksTile(ctx, 0, ['#4b331e', '#402b18', '#563b23'], '#2c1c0f', 94));
    case 'dark-oak-leaves':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#295a1e', '#326925', '#214a18', '#3c782d'], '#163510', 95));

    case 'acacia-log':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#6a655e', '#5d5953', '#78736b'], '#4a4641', 96);
        drawLogRingTile(ctx, 16, '#5c5851', '#c76832', '#a85224');
        drawLogRingTile(ctx, 32, '#5c5851', '#c76832', '#a85224');
      });
    case 'acacia-planks':
      return makeUni((ctx) => drawPlanksTile(ctx, 0, ['#ba6432', '#aa5829', '#c9703c'], '#7d3e1b', 97));
    case 'acacia-leaves':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#739132', '#82a23b', '#637e29', '#90b044'], '#485e1c', 98));

    case 'jungle-log':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#635334', '#55472b', '#705e3c'], '#433820', 99);
        drawLogRingTile(ctx, 16, '#55472b', '#b58458', '#986c45');
        drawLogRingTile(ctx, 32, '#55472b', '#b58458', '#986c45');
      });
    case 'jungle-planks':
      return makeUni((ctx) => drawPlanksTile(ctx, 0, ['#ab7c52', '#9c6e46', '#ba895e'], '#734e2e', 100));
    case 'jungle-leaves':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#2c8a24', '#379e2d', '#23751c', '#45b03a'], '#175212', 101));

    case 'maple-leaves':
      return makeUni((ctx) =>
        drawLeavesTile(ctx, 0, ['#ea580c', '#f97316', '#dc2626', '#f59e0b'], '#9a3412', 102, '#fde047')
      );
    case 'bamboo-block':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#65a30d', '#76b818', '#548c08'], '#447006', 103);
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(0, 5, 16, 1);
        ctx.fillRect(0, 12, 16, 1);
        drawLogRingTile(ctx, 16, '#548c08', '#bef264', '#84cc16');
        drawLogRingTile(ctx, 32, '#548c08', '#bef264', '#84cc16');
      });

    // Nether & End Blocks
    case 'netherrack':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#6e2828', '#5e2121', '#7d3030', '#4e1a1a'], 110)
      );
    case 'nether-bricks':
      return makeUni((ctx) =>
        drawBricksTile(ctx, 0, ['#3b1d24', '#31171d', '#47242c'], '#1e0d12', 111, 4)
      );
    case 'blackstone':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#2b2830', '#232028', '#35313b', '#1c1921'], 112)
      );
    case 'gilded-blackstone':
      return makeUni(
        (ctx) => drawOreTile(ctx, 0, ['#2b2830', '#232028', '#35313b'], ['#facc15', '#eab308', '#fde047'], 113),
        { emissive: new THREE.Color('#a16207'), emissiveIntensity: 0.22 }
      );
    case 'basalt':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#55555d', '#494950', '#63636c'], '#39393f', 114);
        drawNoiseTile(ctx, 16, ['#66666e', '#56565e', '#74747d'], 115);
        drawNoiseTile(ctx, 32, ['#55555d', '#47474e'], 116);
      });
    case 'crimson-stem':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#6e2541', '#5b1d35', '#822e4e'], '#441326', 117);
        drawLogRingTile(ctx, 16, '#5b1d35', '#a63b61', '#7d2848');
        drawLogRingTile(ctx, 32, '#5b1d35', '#a63b61', '#7d2848');
      });
    case 'nether-wart-block':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#8f161e', '#a61c26', '#751017', '#bd2630'], 118)
      );
    case 'warped-stem':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#206666', '#185252', '#297a7a'], '#113d3d', 119);
        drawLogRingTile(ctx, 16, '#185252', '#39a3a3', '#237575');
        drawLogRingTile(ctx, 32, '#185252', '#39a3a3', '#237575');
      });
    case 'warped-wart-block':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#157c75', '#1b948b', '#0f635d', '#24ada3'], 120)
      );
    case 'magma':
      return makeUni(
        (ctx) =>
          drawNoiseTile(ctx, 0, ['#3b1b16', '#522218', '#ea580c', '#f97316'], 121, {
            color: '#fde047',
            chance: 0.16,
          }),
        { emissive: new THREE.Color('#ea580c'), emissiveIntensity: 0.85, roughness: 0.65 }
      );
    case 'glowstone':
      return makeUni(
        (ctx) =>
          drawNoiseTile(ctx, 0, ['#eab308', '#facc15', '#ca8a04', '#fef08a'], 122, {
            color: '#ffffff',
            chance: 0.12,
          }),
        { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.9, roughness: 0.5 }
      );
    case 'shroomlight':
      return makeUni(
        (ctx) =>
          drawNoiseTile(ctx, 0, ['#f97316', '#fb923c', '#facc15', '#fef08a'], 123),
        { emissive: new THREE.Color('#fb923c'), emissiveIntensity: 0.85, roughness: 0.55 }
      );
    case 'soul-sand':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#574438', '#4a392e', '#665143', '#3d2e25'], 124)
      );
    case 'obsidian':
      return makeUni(
        (ctx) =>
          drawNoiseTile(ctx, 0, ['#140d21', '#1e1433', '#0e0818', '#2a1c47'], 125),
        { roughness: 0.38, metalness: 0.2 }
      );
    case 'crying-obsidian':
      return makeUni(
        (ctx) =>
          drawNoiseTile(ctx, 0, ['#180f29', '#23163b', '#120a20'], 126, {
            color: '#c084fc',
            chance: 0.18,
          }),
        { emissive: new THREE.Color('#9333ea'), emissiveIntensity: 0.65, roughness: 0.35 }
      );
    case 'end-stone':
      return makeUni((ctx) =>
        drawNoiseTile(ctx, 0, ['#e4e0a8', '#d6d298', '#edeab6', '#c8c488'], 127)
      );
    case 'end-stone-bricks':
      return makeUni((ctx) =>
        drawBricksTile(ctx, 0, ['#e6e2ac', '#dad69e', '#efecc0'], '#b5b17a', 128, 4)
      );
    case 'purpur':
      return makeUni((ctx) =>
        drawBricksTile(ctx, 0, ['#ad7aad', '#9c6a9c', '#bc8bbc'], '#7c4f7c', 129, 2)
      );
    case 'purpur-pillar':
      return makeTri((ctx) => {
        drawBarkSideTile(ctx, 0, ['#b17db1', '#9f6c9f', '#c18ec1'], '#855585', 130);
        drawNoiseTile(ctx, 16, ['#b684b6', '#a370a3'], 131);
        drawNoiseTile(ctx, 32, ['#a370a3', '#905f90'], 132);
      });

    // Craft, Decor & Building Blocks
    case 'bookshelf':
      return makeTri((ctx) => {
        drawBookshelfSide(ctx, 0, 140);
        drawPlanksTile(ctx, 16, ['#b68e53', '#a67f47', '#c49b5e'], '#78572d', 141);
        drawPlanksTile(ctx, 32, ['#a67f47', '#96703c'], '#78572d', 142);
      });
    case 'crafting-table':
      return makeTri((ctx) => drawCraftingTableAtlas(ctx));
    case 'furnace':
      return makeTri((ctx) => drawFurnaceAtlas(ctx), {
        emissive: new THREE.Color('#7c2d12'),
        emissiveIntensity: 0.3,
      });
    case 'hay-bale':
      return makeTri((ctx) => drawHayBaleAtlas(ctx));
    case 'tnt':
      return makeTri((ctx) => drawTntAtlas(ctx));
    case 'terracotta':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, ['#a26348', '#96593f', '#ae6e53'], 145));
    case 'red-terracotta':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, ['#9b3d2e', '#8e3527', '#a84737'], 146));
    case 'white-concrete':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, ['#e5e7eb', '#dcdfe4', '#edf0f3'], 147));
    case 'red-wool':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, ['#b91c1c', '#a91919', '#c82323', '#991b1b'], 148));
    case 'blue-wool':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, ['#2563eb', '#1d4ed8', '#3b82f6'], 149));
    case 'gold-block':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#fde047', '#eab308', '#a16207', '#fef9c3'),
        { roughness: 0.3, metalness: 0.55 }
      );
    case 'diamond-block':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#67e8f9', '#22d3ee', '#0284c7', '#cffafe'),
        { roughness: 0.25, metalness: 0.35, emissive: new THREE.Color('#0284c7'), emissiveIntensity: 0.22 }
      );
    case 'emerald-block':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#4ade80', '#22c55e', '#15803d', '#bbf7d0'),
        { roughness: 0.28, metalness: 0.3 }
      );
    case 'iron-block':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#e2e8f0', '#cbd5e1', '#94a3b8', '#f8fafc'),
        { roughness: 0.36, metalness: 0.45 }
      );
    case 'prismarine':
      return makeUni((ctx) =>
        drawBricksTile(ctx, 0, ['#4ea89e', '#3f948b', '#5eb8ae', '#368078'], '#2a6660', 150, 4)
      );
    case 'sea-lantern':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#cffafe', '#a5f3fc', '#67e8f9', '#ffffff'),
        { emissive: new THREE.Color('#67e8f9'), emissiveIntensity: 0.95, roughness: 0.3 }
      );
    case 'redstone-lamp':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#fde68a', '#f59e0b', '#78350f', '#fffbeb'),
        { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.95, roughness: 0.4 }
      );
    case 'redstone-block':
      return makeUni(
        (ctx) => drawMetalOrGemBlock(ctx, 0, '#f87171', '#dc2626', '#7f1d1d', '#fca5a5'),
        { emissive: new THREE.Color('#dc2626'), emissiveIntensity: 0.55, roughness: 0.35 }
      );
    case 'mushroom-red':
      return makeUni((ctx) => {
        drawNoiseTile(ctx, 0, ['#c82323', '#b91c1c', '#d62b2b'], 151);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(2, 2, 3, 3);
        ctx.fillRect(10, 4, 3, 2);
        ctx.fillRect(5, 10, 3, 3);
        ctx.fillRect(12, 11, 2, 2);
      });
    case 'mushroom-brown':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, ['#936c4e', '#845f43', '#a1795a'], 152));
    case 'mushroom-stem':
      return makeUni((ctx) => drawNoiseTile(ctx, 0, ['#ddd7cc', '#d1cabd', '#e7e2d9'], 153));
    case 'coral-pink':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#ec4899', '#f472b6', '#db2777'], '#9d174d', 154));
    case 'coral-blue':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#3b82f6', '#60a5fa', '#2563eb'], '#1d4ed8', 155));
    case 'coral-yellow':
      return makeUni((ctx) => drawLeavesTile(ctx, 0, ['#eab308', '#facc15', '#ca8a04'], '#a16207', 156));
    case 'portal':
      return makeUni(
        (ctx) =>
          drawNoiseTile(ctx, 0, ['#9333ea', '#a855f7', '#7e22ce', '#c084fc'], 157, {
            color: '#f5d0fe',
            chance: 0.14,
          }),
        {
          transparent: true,
          opacity: 0.78,
          emissive: new THREE.Color('#a855f7'),
          emissiveIntensity: 1.15,
          roughness: 0.2,
          depthWrite: false,
        }
      );
  }
}

function getBlockMaterialAsset(id: BlockId): BlockMaterialAsset {
  let cached = BLOCK_MATERIAL_CACHE.get(id);
  if (!cached) {
    cached = buildBlockMaterial(id);
    BLOCK_MATERIAL_CACHE.set(id, cached);
  }
  return cached;
}

let cachedWaterTexture: THREE.CanvasTexture | null = null;
let cachedTropicalWaterTexture: THREE.CanvasTexture | null = null;
let cachedLavaTexture: THREE.CanvasTexture | null = null;

function getLiquidTexture(type: Exclude<LiquidType, 'none'>): THREE.CanvasTexture {
  if (type === 'water' && cachedWaterTexture) return cachedWaterTexture;
  if (type === 'tropical-water' && cachedTropicalWaterTexture) return cachedTropicalWaterTexture;
  if (type === 'lava' && cachedLavaTexture) return cachedLavaTexture;

  const [canvas, ctx] = makePixelCanvas(32, 32);
  const rand = mulberry32(type === 'lava' ? 777 : type === 'tropical-water' ? 778 : 779);
  const pal =
    type === 'lava'
      ? ['#ea580c', '#f97316', '#dc2626', '#fb923c', '#fde047']
      : type === 'tropical-water'
      ? ['#14b8a6', '#22d3ee', '#06b6d4', '#2dd4bf', '#67e8f9']
      : ['#2563eb', '#1d4ed8', '#3b82f6', '#1e40af', '#60a5fa'];

  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const wave = Math.sin(x * 0.45 + Math.cos(y * 0.4) * 1.4);
      const idx = Math.min(
        pal.length - 1,
        Math.max(0, Math.floor(((wave + 1) * 0.5) * (pal.length - 1) + (rand() - 0.5) * 1.2))
      );
      ctx.fillStyle = pal[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = finalizePixelTexture(canvas, true);
  tex.repeat.set(16, 16);
  if (type === 'water') cachedWaterTexture = tex;
  else if (type === 'tropical-water') cachedTropicalWaterTexture = tex;
  else cachedLavaTexture = tex;
  return tex;
}

// ============================================================================
// SKY MOOD PALETTES
// ============================================================================

interface SkyPalette {
  zenith: string;
  mid: string;
  horizon: string;
  ground: string;
  sunColor: string;
  sunGlow: string;
  cloudColor: string;
  cloudOpacity: number;
  hasStars: boolean;
  isMoon: boolean;
  defaultFogColor: string;
}

const SKY_PALETTES: Record<ConcreteSkyMood, SkyPalette> = {
  day: {
    zenith: '#2f78e8',
    mid: '#6fb3fa',
    horizon: '#c6e5ff',
    ground: '#8ab0c9',
    sunColor: '#fffde7',
    sunGlow: '#fef08a',
    cloudColor: '#ffffff',
    cloudOpacity: 0.92,
    hasStars: false,
    isMoon: false,
    defaultFogColor: '#bfe3ff',
  },
  'golden-sunrise': {
    zenith: '#284a8c',
    mid: '#8776a8',
    horizon: '#f7b267',
    ground: '#c7885a',
    sunColor: '#fff7d6',
    sunGlow: '#fb923c',
    cloudColor: '#ffe4c4',
    cloudOpacity: 0.9,
    hasStars: false,
    isMoon: false,
    defaultFogColor: '#e8b684',
  },
  sunset: {
    zenith: '#232357',
    mid: '#8c446c',
    horizon: '#f97b4f',
    ground: '#7c3f4a',
    sunColor: '#fff0c2',
    sunGlow: '#f97316',
    cloudColor: '#fbc5a2',
    cloudOpacity: 0.88,
    hasStars: false,
    isMoon: false,
    defaultFogColor: '#e29872',
  },
  twilight: {
    zenith: '#111638',
    mid: '#2d3268',
    horizon: '#68598e',
    ground: '#22213d',
    sunColor: '#e2e8f0',
    sunGlow: '#a78bfa',
    cloudColor: '#7c7aa8',
    cloudOpacity: 0.76,
    hasStars: true,
    isMoon: true,
    defaultFogColor: '#4e527e',
  },
  night: {
    zenith: '#060a18',
    mid: '#0e1733',
    horizon: '#1e2c52',
    ground: '#0a1020',
    sunColor: '#f1f5f9',
    sunGlow: '#93c5fd',
    cloudColor: '#2c3c63',
    cloudOpacity: 0.65,
    hasStars: true,
    isMoon: true,
    defaultFogColor: '#131f3b',
  },
  storm: {
    zenith: '#1f2937',
    mid: '#374151',
    horizon: '#5b6676',
    ground: '#29303b',
    sunColor: '#cbd5e1',
    sunGlow: '#94a3b8',
    cloudColor: '#4b5563',
    cloudOpacity: 0.94,
    hasStars: false,
    isMoon: false,
    defaultFogColor: '#566272',
  },
  nether: {
    zenith: '#260808',
    mid: '#4a110e',
    horizon: '#7a2013',
    ground: '#52140c',
    sunColor: '#fb923c',
    sunGlow: '#ea580c',
    cloudColor: '#5c1d16',
    cloudOpacity: 0,
    hasStars: false,
    isMoon: false,
    defaultFogColor: '#5c180f',
  },
  end: {
    zenith: '#070312',
    mid: '#180930',
    horizon: '#311457',
    ground: '#0b051a',
    sunColor: '#f5d0fe',
    sunGlow: '#c084fc',
    cloudColor: '#4c1d95',
    cloudOpacity: 0,
    hasStars: true,
    isMoon: true,
    defaultFogColor: '#1d0d38',
  },
  cherry: {
    zenith: '#5b92e5',
    mid: '#a8b7ed',
    horizon: '#fbd3e3',
    ground: '#cfa7b8',
    sunColor: '#fff5f7',
    sunGlow: '#f9a8d4',
    cloudColor: '#fff1f5',
    cloudOpacity: 0.92,
    hasStars: false,
    isMoon: false,
    defaultFogColor: '#f6d1e0',
  },
};

// ============================================================================
// VOXEL WORLD BUILDER DATA STRUCTURE
// ============================================================================

interface LanternProp {
  x: number;
  y: number;
  z: number;
  soul?: boolean;
  hanging?: boolean;
  postHeight?: number;
}

interface CampfireProp {
  x: number;
  y: number;
  z: number;
}

interface TorchProp {
  x: number;
  y: number;
  z: number;
  soul?: boolean;
}

interface CrystalProp {
  x: number;
  y: number;
  z: number;
  color: string;
}

interface WaterfallProp {
  x: number;
  yTop: number;
  yBottom: number;
  z: number;
  width: number;
}

interface BeaconProp {
  x: number;
  y: number;
  z: number;
  color: string;
}

interface FloraItem {
  x: number;
  y: number;
  z: number;
  kind: 'flower' | 'reed' | 'lily' | 'vine' | 'cactus' | 'mushroom' | 'root';
  color: string;
  height?: number;
}

class VoxelAccumulator {
  readonly blocks = new Map<string, BlockId>();
  readonly lanterns: LanternProp[] = [];
  readonly campfires: CampfireProp[] = [];
  readonly torches: TorchProp[] = [];
  readonly crystals: CrystalProp[] = [];
  readonly waterfalls: WaterfallProp[] = [];
  readonly beacons: BeaconProp[] = [];
  readonly flora: FloraItem[] = [];

  private key(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }

  set(x: number, y: number, z: number, id: BlockId): void {
    this.blocks.set(this.key(Math.round(x), Math.round(y), Math.round(z)), id);
  }

  get(x: number, y: number, z: number): BlockId | undefined {
    return this.blocks.get(this.key(Math.round(x), Math.round(y), Math.round(z)));
  }

  delete(x: number, y: number, z: number): void {
    this.blocks.delete(this.key(Math.round(x), Math.round(y), Math.round(z)));
  }

  fillBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    id: BlockId
  ): void {
    const minX = Math.round(Math.min(x0, x1));
    const maxX = Math.round(Math.max(x0, x1));
    const minY = Math.round(Math.min(y0, y1));
    const maxY = Math.round(Math.max(y0, y1));
    const minZ = Math.round(Math.min(z0, z1));
    const maxZ = Math.round(Math.max(z0, z1));
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          this.set(x, y, z, id);
        }
      }
    }
  }

  column(x: number, topY: number, bottomY: number, topBlock: BlockId, subBlock: BlockId, stoneBlock: BlockId): void {
    const ix = Math.round(x);
    const itop = Math.round(topY);
    const ibot = Math.round(bottomY);
    for (let y = ibot; y <= itop; y++) {
      const id = y === itop ? topBlock : y >= itop - 2 ? subBlock : stoneBlock;
      this.set(ix, y, 0, id);
    }
  }

  placeColumn(
    x: number,
    z: number,
    topY: number,
    bottomY: number,
    topBlock: BlockId,
    subBlock: BlockId,
    stoneBlock: BlockId
  ): void {
    const ix = Math.round(x);
    const iz = Math.round(z);
    const itop = Math.round(topY);
    const ibot = Math.round(bottomY);
    for (let y = ibot; y <= itop; y++) {
      const id = y === itop ? topBlock : y >= itop - 2 ? subBlock : stoneBlock;
      this.set(ix, y, iz, id);
    }
  }

  getSurfaceY(x: number, z: number, minY = -12, maxY = 18): number | null {
    const ix = Math.round(x);
    const iz = Math.round(z);
    for (let y = maxY; y >= minY; y--) {
      const b = this.get(ix, y, iz);
      if (b && b !== 'portal') return y;
    }
    return null;
  }

  /**
   * Guarantees ZERO player or companion clipping:
   * - Solid, completely flat 3x3 standing platform at gy = 0 (top face at y = 0.0)
   *   covering x in [-1.5..+1.5], z in [-1.5..+1.5], plus solid support at gy = -1.
   * - ZERO blocks at gy >= 1 inside radius 1.55 around (0, 0).
   * - Clears any accidental tall obstructions right in front of the default camera lens.
   */
  enforceHeroSafety(platformBlock: BlockId, subBlock: BlockId, isIndoor: boolean): void {
    // 1. Flat 3x3 hero + companion platform at gy = 0 (top at y = 0.0)
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        this.set(x, 0, z, platformBlock);
        if (!this.get(x, -1, z)) {
          this.set(x, -1, z, subBlock);
        }
        // Clear everything above y = 0 in the 3x3 hero zone
        for (let y = 1; y <= (isIndoor ? 5 : 16); y++) {
          this.delete(x, y, z);
        }
      }
    }

    // 2. Clear immediate camera sightline corridor in front (+Z) so hero is never occluded
    for (let z = 2; z <= 5; z++) {
      for (let x = -2; x <= 2; x++) {
        for (let y = 1; y <= (isIndoor ? 4 : 12); y++) {
          this.delete(x, y, z);
        }
      }
    }

    // Remove any flora inside the immediate hero standing box
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i];
      if (Math.abs(f.x) <= 1.25 && Math.abs(f.z) <= 1.25) {
        this.flora.splice(i, 1);
      }
    }
  }
}

// ============================================================================
// PROCEDURAL TREE & BIOME FLORA GENERATORS
// ============================================================================

function placeTree(
  vox: VoxelAccumulator,
  x: number,
  baseY: number,
  z: number,
  style: TreeStyle,
  rand: () => number
): void {
  if (style === 'none') return;
  // Never spawn a tree right on the hero platform or direct camera corridor
  if (Math.hypot(x, z) < 3.2) return;
  if (z > 1.2 && Math.abs(x) < 3.2) return;

  const y0 = baseY + 1;

  if (style === 'oak' || style === 'birch' || style === 'maple') {
    const log: BlockId = style === 'birch' ? 'birch-log' : 'oak-log';
    const leaves: BlockId =
      style === 'birch' ? 'birch-leaves' : style === 'maple' ? 'maple-leaves' : 'oak-leaves';
    const h = 4 + Math.floor(rand() * 3);
    for (let dy = 0; dy < h; dy++) vox.set(x, y0 + dy, z, log);
    for (let dy = h - 2; dy <= h + 1; dy++) {
      const r = dy >= h ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && (dy === h + 1 || rand() < 0.55)) continue;
          if (dx === 0 && dz === 0 && dy < h) continue;
          vox.set(x + dx, y0 + dy, z + dz, leaves);
        }
      }
    }
    return;
  }

  if (style === 'spruce') {
    const h = 6 + Math.floor(rand() * 3);
    for (let dy = 0; dy < h; dy++) vox.set(x, y0 + dy, z, 'spruce-log');
    vox.set(x, y0 + h, z, 'spruce-leaves');
    vox.set(x, y0 + h + 1, z, 'spruce-leaves');
    for (let dy = 2; dy <= h; dy++) {
      const tier = h - dy;
      const r = tier <= 1 ? 1 : tier <= 3 ? 2 : tier === 4 ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) + Math.abs(dz) > r + (r === 2 ? 1 : 0)) continue;
          if (dx === 0 && dz === 0 && dy < h) continue;
          vox.set(x + dx, y0 + dy, z + dz, 'spruce-leaves');
        }
      }
    }
    return;
  }

  if (style === 'cherry') {
    const h = 4 + Math.floor(rand() * 2);
    const leanX = rand() < 0.5 ? 1 : -1;
    for (let dy = 0; dy < h; dy++) {
      vox.set(x + (dy >= 2 ? leanX : 0), y0 + dy, z, 'cherry-log');
    }
    const cx = x + leanX;
    for (let dy = h - 1; dy <= h + 1; dy++) {
      const r = dy === h + 1 ? 2 : 3;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dz * dz > r * r + 1) continue;
          if (dy === h - 1 && rand() < 0.35 && Math.hypot(dx, dz) > 2) continue;
          vox.set(cx + dx, y0 + dy, z + dz, 'cherry-leaves');
        }
      }
    }
    return;
  }

  if (style === 'acacia') {
    const h = 4 + Math.floor(rand() * 2);
    const dxStep = rand() < 0.5 ? 1 : -1;
    for (let dy = 0; dy < h; dy++) {
      vox.set(x + (dy >= 2 ? dxStep : 0) + (dy >= 4 ? dxStep : 0), y0 + dy, z, 'acacia-log');
    }
    const cx = x + dxStep * (h >= 5 ? 2 : 1);
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
        vox.set(cx + dx, y0 + h, z + dz, 'acacia-leaves');
        if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) {
          vox.set(cx + dx, y0 + h + 1, z + dz, 'acacia-leaves');
        }
      }
    }
    return;
  }

  if (style === 'jungle') {
    const h = 7 + Math.floor(rand() * 3);
    for (let dy = 0; dy < h; dy++) vox.set(x, y0 + dy, z, 'jungle-log');
    for (let dy = h - 1; dy <= h + 1; dy++) {
      const r = dy === h + 1 ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && rand() < 0.5) continue;
          vox.set(x + dx, y0 + dy, z + dz, 'jungle-leaves');
        }
      }
    }
    return;
  }

  if (style === 'palm') {
    const h = 5 + Math.floor(rand() * 2);
    const leanX = rand() < 0.5 ? 1 : -1;
    for (let dy = 0; dy < h; dy++) {
      const shift = dy >= 3 ? leanX : 0;
      vox.set(x + shift, y0 + dy, z, 'jungle-log');
    }
    const cx = x + leanX;
    const top = y0 + h;
    vox.set(cx, top, z, 'jungle-leaves');
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [-1, -1], [1, -1], [-1, 1],
    ];
    for (const [dx, dz] of dirs) {
      vox.set(cx + dx, top, z + dz, 'jungle-leaves');
      vox.set(cx + dx * 2, top - (Math.abs(dx) + Math.abs(dz) > 1 ? 1 : 0), z + dz * 2, 'jungle-leaves');
      if (Math.abs(dx) + Math.abs(dz) === 1) {
        vox.set(cx + dx * 3, top - 1, z + dz * 3, 'jungle-leaves');
      }
    }
    return;
  }

  if (style === 'dark-oak') {
    const h = 5 + Math.floor(rand() * 2);
    for (let dy = 0; dy < h; dy++) {
      vox.set(x, y0 + dy, z, 'dark-oak-log');
      vox.set(x + 1, y0 + dy, z, 'dark-oak-log');
    }
    for (let dy = h - 1; dy <= h + 1; dy++) {
      const r = dy === h + 1 ? 2 : 3;
      for (let dx = -r + 1; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dz * dz > r * r + 1) continue;
          vox.set(x + dx, y0 + dy, z + dz, 'dark-oak-leaves');
        }
      }
    }
    return;
  }

  if (style === 'dead-gnarled') {
    const h = 4 + Math.floor(rand() * 3);
    for (let dy = 0; dy < h; dy++) vox.set(x, y0 + dy, z, 'dark-oak-log');
    vox.set(x + 1, y0 + h - 1, z, 'dark-oak-log');
    vox.set(x + 2, y0 + h, z, 'dark-oak-log');
    vox.set(x - 1, y0 + h - 2, z + 1, 'dark-oak-log');
    vox.set(x - 2, y0 + h - 1, z + 1, 'dark-oak-log');
    return;
  }

  if (style === 'mushroom') {
    const isRed = rand() < 0.6;
    const cap: BlockId = isRed ? 'mushroom-red' : 'mushroom-brown';
    const h = 4 + Math.floor(rand() * 3);
    for (let dy = 0; dy < h; dy++) vox.set(x, y0 + dy, z, 'mushroom-stem');
    if (isRed) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          vox.set(x + dx, y0 + h, z + dz, cap);
        }
      }
      for (let dy = h - 2; dy <= h - 1; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            const onEdge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
            const corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
            if (onEdge && !corner) vox.set(x + dx, y0 + dy, z + dz, cap);
          }
        }
      }
    } else {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          vox.set(x + dx, y0 + h, z + dz, cap);
        }
      }
    }
    return;
  }

  if (style === 'bamboo') {
    const h = 5 + Math.floor(rand() * 5);
    for (let dy = 0; dy < h; dy++) vox.set(x, y0 + dy, z, 'bamboo-block');
    vox.set(x + 1, y0 + h - 1, z, 'jungle-leaves');
    vox.set(x - 1, y0 + h - 2, z, 'jungle-leaves');
    vox.set(x, y0 + h, z, 'jungle-leaves');
    return;
  }

  if (style === 'crimson-fungus' || style === 'warped-fungus') {
    const stem: BlockId = style === 'crimson-fungus' ? 'crimson-stem' : 'warped-stem';
    const cap: BlockId = style === 'crimson-fungus' ? 'nether-wart-block' : 'warped-wart-block';
    const h = 5 + Math.floor(rand() * 3);
    for (let dy = 0; dy < h; dy++) vox.set(x, y0 + dy, z, stem);
    for (let dy = h - 2; dy <= h; dy++) {
      const r = dy === h ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && dy === h) continue;
          if (dx === 0 && dz === 0 && dy < h) continue;
          const isLight = dy === h - 1 && Math.abs(dx) + Math.abs(dz) === 1 && rand() < 0.35;
          vox.set(x + dx, y0 + dy, z + dz, isLight ? 'shroomlight' : cap);
        }
      }
    }
    return;
  }

  if (style === 'chorus') {
    const h = 4 + Math.floor(rand() * 4);
    let cx = x;
    let cz = z;
    for (let dy = 0; dy < h; dy++) {
      vox.set(cx, y0 + dy, cz, 'purpur-pillar');
      if (dy === 2 && rand() < 0.65) {
        const dir = rand() < 0.5 ? 1 : -1;
        vox.set(cx + dir, y0 + dy, cz, 'purpur');
        vox.set(cx + dir, y0 + dy + 1, cz, 'purpur');
        vox.set(cx + dir, y0 + dy + 2, cz, 'crying-obsidian');
      }
    }
    vox.set(cx, y0 + h, cz, 'crying-obsidian');
  }
}

// ============================================================================
// TERRAIN TOPOLOGY GENERATORS
// ============================================================================

function generateTerrain(vox: VoxelAccumulator, recipe: SceneRecipe, rand: () => number): void {
  const {
    topology,
    seed,
    surfaceBlock,
    subBlock,
    stoneBlock,
    platformBlock,
    accentBlock,
    liquidY,
  } = recipe;

  const R = Math.min(15, recipe.boundsRadius);

  if (topology === 'hilltop-overlook') {
    // Iconic 100 Days hilltop crest at (0,0,0) as the HIGHEST point,
    // plunging into a wide sunlit voxel valley toward -Z with low rolling hills capped <= -1
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const distHero = Math.hypot(x, z);
        if (distHero > R + 1.2) continue;

        let h: number;
        if (distHero <= 2.5) {
          h = 0;
        } else if (z < -2.0) {
          // Drop cleanly off the hilltop crest into a lower scenic valley (y = -2..-5)
          const drop = Math.min(4.8, (-z - 2.0) * 0.72);
          const gentleFarRoll = z < -9 ? Math.min(2.2, (-z - 9) * 0.36) : 0;
          const n = (fbm2D((x + 40) * 0.14, (z + 40) * 0.14, seed) - 0.5) * 2.4;
          // Strictly cap background terrain at <= -1 so the hero hilltop stays highest
          // and the golden sunrise sky, voxel sun, and clouds shine unobstructed!
          h = Math.min(-1, Math.max(-5, Math.round(-drop + gentleFarRoll + n)));
        } else {
          // Gentle hilltop plateau & soft side drop (never rising above hero crest y = 0)
          const n = (fbm2D((x + 40) * 0.16, (z + 40) * 0.16, seed) - 0.52) * 1.8;
          const edgeDrop = Math.max(0, (distHero - 4.2) * 0.38);
          h = Math.min(0, Math.round(n - edgeDrop));
        }

        const bot = Math.max(h - 3, -6);
        const topBlk = h <= liquidY + 0.5 && recipe.liquid !== 'none' ? 'sand' : surfaceBlock;
        vox.placeColumn(x, z, h, bot, topBlk, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'fishing-dock') {
    // Wide crystal blue pond basin (radius ~8.8 centered at (-0.8, -4.8))
    // with a gentle low grassy far bank (max +2 at z < -10) so the 16:9 shot showcases
    // broad shimmering water, lily pads, lantern, sunset sky, and far shoreline trees!
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const distCenter = Math.hypot(x, z);
        if (distCenter > R + 1.2) continue;

        const pondDist = Math.hypot((x + 0.8) * 0.9, (z + 4.8) * 0.92);
        const n = (fbm2D((x + 30) * 0.16, (z + 30) * 0.16, seed) - 0.5) * 1.6;
        const pondRadius = 8.4 + n * 0.65;

        let h: number;
        if (pondDist < pondRadius) {
          // Submerged crystal pond seabed
          const rimRamp = Math.max(0, (pondDist - (pondRadius - 2.2)) * 0.45);
          h = Math.min(-2, Math.round(-2.8 + rimRamp));
        } else {
          // Gentle, low grassy shoreline curving behind the pond (capped at +2!)
          const bankDist = pondDist - pondRadius;
          const gentleRise = bankDist * 0.32 + (z < -10 ? Math.min(1.0, (-z - 10) * 0.2) : 0);
          h = Math.min(2, Math.max(0, Math.round(gentleRise + n * 0.55)));
          if (z > 2 && Math.abs(x) < 3.5) h = Math.min(h, 0);
        }

        const topBlk: BlockId = h <= -1 ? 'sand' : surfaceBlock;
        vox.placeColumn(x, z, h, Math.max(h - 3, -4), topBlk, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'meadow-clearing') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const n = (fbm2D((x + 50) * 0.15, (z + 50) * 0.15, seed) - 0.48) * 3.0;
        const bowl = Math.max(0, (d - 4.2) * 0.28);
        const farHill = z < -6 ? (-z - 6) * 0.25 : 0;
        let h = d < 2.6 ? 0 : Math.round(n * 0.7 + bowl + farHill);
        if (z > 1.5 && Math.abs(x) < 3) h = Math.min(h, 0);
        vox.placeColumn(x, z, h, h - 3, surfaceBlock, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'mountain-cliff') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const n = (fbm2D((x + 12) * 0.17, (z + 12) * 0.17, seed) - 0.45) * 4.5;
        let h: number;
        if (d <= 2.6) {
          h = 0;
        } else if (z < -3 && x < 2) {
          // Dramatic sheer drop on left-back, towering craggy peaks behind-right
          const plunge = Math.min(5.2, (-z - 3) * 0.85);
          h = Math.round(-plunge + n * 0.5);
        } else {
          const peak = Math.max(0, (d - 4.5) * 0.52) + (z < -5 && x >= 1 ? 2.5 : 0);
          h = Math.round(peak + n * 0.75);
          if (z > 1.5 && Math.abs(x) < 3) h = Math.min(h, 0);
        }
        const topBlk = h >= 4 && surfaceBlock === 'grass-spruce' ? 'snow' : surfaceBlock;
        vox.placeColumn(x, z, h, Math.max(h - 4, -6), topBlk, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'oasis-ruins') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const n = (fbm2D((x + 25) * 0.14, (z + 25) * 0.14, seed) - 0.5) * 2.4;
        const oasisD = Math.hypot(x + 3.8, z + 3.2);
        let h: number;
        if (d <= 2.4) {
          h = 0;
        } else if (oasisD < 3.4) {
          h = -3;
        } else {
          h = Math.round(n + Math.max(0, (d - 7) * 0.25));
          if (z > 1.5 && Math.abs(x) < 3) h = Math.min(h, 0);
        }
        const topBlk: BlockId = oasisD < 4.5 && h <= 0 ? (surfaceBlock === 'sand' ? 'grass' : 'moss') : surfaceBlock;
        vox.placeColumn(x, z, h, h - 3, topBlk, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'waterfall-gorge') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const n = (fbm2D((x + 60) * 0.17, (z + 60) * 0.17, seed) - 0.5) * 2.2;
        let h: number;
        if (d <= 2.5) {
          h = 0;
        } else if (z <= -8) {
          // Towering cliff wall behind the waterfall
          h = Math.round(6.5 + Math.abs(x) * 0.25 + n);
        } else if (z < -2.2 && Math.abs(x) < 6) {
          // Plunge pool basin
          h = -4;
        } else {
          // Rocky canyon flanks
          const sideWall = Math.max(0, (Math.abs(x) - 4.5) * 0.72);
          h = Math.round(sideWall + n * 0.7);
          if (z > 1.5 && Math.abs(x) < 3) h = Math.min(h, 0);
        }
        vox.placeColumn(x, z, h, Math.max(h - 4, -5), h > 3 ? surfaceBlock : stoneBlock, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'coral-lagoon') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const n = (fbm2D((x + 71) * 0.19, (z + 71) * 0.19, seed) - 0.5) * 1.8;
        const island2 = Math.hypot(x - 7.5, z + 7.5);
        const island3 = Math.hypot(x + 8.0, z + 6.5);
        let h: number;
        if (d < 3.4 + n * 0.6) h = 0;
        else if (island2 < 3.2 + n * 0.5 || island3 < 3.0 + n * 0.5) h = Math.round(0.6 + n * 0.5);
        else h = -3;
        vox.placeColumn(x, z, h, -4, surfaceBlock, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'ice-spikes') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const n = (fbm2D((x + 19) * 0.16, (z + 19) * 0.16, seed) - 0.5) * 2.2;
        const h = d < 3.0 ? 0 : Math.round(n * 0.8 + (d > 8 ? (d - 8) * 0.25 : 0));
        vox.placeColumn(x, z, Math.min(h, z > 1.5 && Math.abs(x) < 3 ? 0 : 4), -4, surfaceBlock, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'river-bridge') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const n = (fbm2D((x + 33) * 0.18, (z + 33) * 0.18, seed) - 0.5) * 1.8;
        // Winding river flowing along X axis underneath bridge at z in [-4..+2]
        const riverCenterZ = -1 + Math.sin(x * 0.22) * 1.8;
        const riverDist = Math.abs(z - riverCenterZ);
        const h =
          riverDist < 3.6
            ? -3
            : Math.round((riverDist - 3.6) * 0.35 + n * 0.6);
        vox.placeColumn(
          x,
          z,
          z > 2 && Math.abs(x) < 3 ? Math.min(h, 0) : h,
          -4,
          h <= -2 ? 'sand' : surfaceBlock,
          subBlock,
          stoneBlock
        );
      }
    }
    return;
  }

  if (topology === 'ship-deck') {
    // Ocean bed deep underwater + solid wooden hull centered at (0,0,0)
    for (let x = -7; x <= 7; x++) {
      for (let z = -8; z <= 5; z++) {
        const halfW = z < -5 ? Math.max(1, 5 - (-z - 5) * 1.5) : z > 2 ? Math.max(2, 5 - (z - 2) * 1.2) : 4.2;
        if (Math.abs(x) <= halfW) {
          vox.set(x, 0, z, platformBlock);
          vox.set(x, -1, z, subBlock);
          vox.set(x, -2, z, subBlock);
          // Raised wooden gunwale railings along ship perimeter
          if (Math.abs(x) >= halfW - 1 && (z < 2 || Math.abs(x) > 2)) {
            vox.set(x, 1, z, subBlock);
          }
        }
      }
    }
    return;
  }

  if (topology === 'village-square' || topology === 'castle-courtyard') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const isPlaza = Math.abs(x) <= 4 && Math.abs(z) <= 4;
        const isPath = Math.abs(x) <= 1 || Math.abs(z + 2) <= 1;
        const n = (fbm2D((x + 41) * 0.15, (z + 41) * 0.15, seed) - 0.5) * 1.8;
        const h = isPlaza ? 0 : d > 9 ? Math.round((d - 9) * 0.35 + n) : Math.round(n * 0.35);
        const topBlk = isPlaza || isPath ? platformBlock : surfaceBlock;
        vox.placeColumn(x, z, Math.min(h, z > 1.5 && Math.abs(x) < 3 ? 0 : 4), -3, topBlk, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'interior-hall') {
    // Clean richly patterned indoor hall floor + back/side architectural walls + vaulted ceiling
    const W = 7;
    const D = 8;
    const H = 6;
    for (let x = -W; x <= W; x++) {
      for (let z = -D; z <= 4; z++) {
        const isCarpet = Math.abs(x) <= 1 && z <= 2;
        const checker = (x + z) % 2 === 0;
        const floorBlk = isCarpet ? platformBlock : checker ? surfaceBlock : subBlock;
        vox.set(x, 0, z, floorBlk);
        vox.set(x, -1, z, stoneBlock);
        // Ceiling (keep open at z > 2 so elevated cameras don't clip ceiling!)
        if (z <= 1) {
          vox.set(x, H, z, stoneBlock);
        }
      }
    }
    // Back wall & side walls with rhythmic stone pillars
    for (let y = 1; y < H; y++) {
      for (let x = -W; x <= W; x++) {
        const pillar = Math.abs(x) % 3 === 0;
        vox.set(x, y, -D, pillar ? stoneBlock : subBlock);
      }
      for (let z = -D; z <= 2; z++) {
        const pillar = Math.abs(z) % 3 === 0;
        vox.set(-W, y, z, pillar ? stoneBlock : subBlock);
        vox.set(W, y, z, pillar ? stoneBlock : subBlock);
      }
    }
    return;
  }

  if (topology === 'cave-cavern') {
    // Dramatic open-front 3D cavern tunnel/archway with rocky floor, vaulted ceiling, and deep chasm
    const W = 9;
    const D = 11;
    for (let x = -W; x <= W; x++) {
      for (let z = -D; z <= 4; z++) {
        const n = (fbm2D((x + 15) * 0.22, (z + 15) * 0.22, seed) - 0.5) * 2.2;
        const isLedge = Math.hypot(x, z) < 3.2 || Math.abs(x) > 3.5;
        let floorY = isLedge ? Math.round(n * 0.5) : Math.round(-1.5 + n);
        if (recipe.structure === 'lava-ravine' && Math.abs(x) <= 3 && z < -2) {
          floorY = -4;
        } else if (recipe.structure === 'lush-cave' && Math.hypot(x - 2, z + 4) < 3.5) {
          floorY = -2;
        }
        if (Math.hypot(x, z) < 2.2) floorY = 0;

        vox.placeColumn(x, z, floorY, floorY - 2, surfaceBlock, subBlock, stoneBlock);

        // Vaulted cave walls & ceiling (keep front z > 1 open for unobstructed camera!)
        if (z <= 1) {
          const wallDist = Math.abs(x) / W;
          const backDist = Math.max(0, (-z - 5) / (D - 5));
          const archH = Math.round(6.2 - wallDist * wallDist * 4.5 + n * 0.9);
          // Side walls
          if (Math.abs(x) >= W - 2) {
            for (let y = floorY + 1; y <= 7; y++) {
              if (Math.abs(x) === W || rand() < 0.72) vox.set(x, y, z, stoneBlock);
            }
          }
          // Ceiling canopy
          if (archH >= 3 && z <= 0) {
            vox.set(x, archH, z, stoneBlock);
            vox.set(x, archH + 1, z, stoneBlock);
          }
          // Back cavern wall
          if (z <= -D + 1 || (backDist > 0.8 && Math.abs(x) > 3)) {
            for (let y = floorY + 1; y <= 7; y++) {
              vox.set(x, y, z, stoneBlock);
            }
          }
        }
      }
    }
    return;
  }

  if (topology === 'nether-fortress') {
    // Elevated Nether Brick / Blackstone viaduct high over a boiling lava ocean
    for (let x = -3; x <= 3; x++) {
      for (let z = -14; z <= 4; z++) {
        vox.set(x, 0, z, platformBlock);
        vox.set(x, -1, z, stoneBlock);
        // Battlement parapet edges
        if (Math.abs(x) === 3 && z % 2 === 0 && z <= 1) {
          vox.set(x, 1, z, stoneBlock);
        }
      }
    }
    // Towering support piers plunging into the lava sea
    for (const pz of [-2, -7, -12]) {
      for (const px of [-3, 3]) {
        for (let y = -5; y <= -1; y++) {
          vox.set(px, y, pz, stoneBlock);
        }
      }
    }
    // Distant craggy netherrack islands rising out of the lava
    for (const [ix, iz, rad] of [[-9, -9, 3.5], [9, -10, 4.0], [-10, -2, 2.8]] as const) {
      for (let dx = -4; dx <= 4; dx++) {
        for (let dz = -4; dz <= 4; dz++) {
          const dist = Math.hypot(dx, dz);
          if (dist > rad) continue;
          const h = Math.round((rad - dist) * 1.4 - 2);
          vox.placeColumn(ix + dx, iz + dz, h, -5, 'netherrack', 'netherrack', 'blackstone');
        }
      }
    }
    return;
  }

  if (topology === 'nether-biome') {
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 1.2) continue;
        const n = (fbm2D((x + 88) * 0.16, (z + 88) * 0.16, seed) - 0.48) * 3.5;
        let h: number;
        if (d <= 2.4) h = 0;
        else if (z < -3 && Math.abs(x) < 4) h = Math.round(-2.6 + n * 0.7);
        else h = Math.round(n + Math.max(0, (d - 6) * 0.35));
        if (z > 1.5 && Math.abs(x) < 3) h = Math.min(h, 0);
        const topBlk = h <= -3 ? 'magma' : surfaceBlock;
        vox.placeColumn(x, z, h, -5, topBlk, subBlock, stoneBlock);
      }
    }
    return;
  }

  if (topology === 'floating-island') {
    // Sculpted floating island with tapered rock underside + satellite void islands
    const mainR = recipe.structure === 'skyblock-island' ? 4.4 : 6.4;
    for (let x = -7; x <= 7; x++) {
      for (let z = -7; z <= 5; z++) {
        const d = Math.hypot(x, z + 0.5);
        const n = (fbm2D((x + 12) * 0.3, (z + 12) * 0.3, seed) - 0.5) * 1.4;
        if (d > mainR + n * 0.6) continue;
        const depth = Math.max(1, Math.round((mainR - d + 1.2) * 0.95 + n * 0.5));
        const topY = d < 3.0 ? 0 : Math.round(Math.max(0, n * 0.6));
        vox.placeColumn(x, z, topY, -depth, surfaceBlock, subBlock, stoneBlock);
      }
    }
    // Floating satellite islands in background
    const sats = [
      [-9, 1, -9, 2.8],
      [9, 2, -10, 3.1],
      [0, -1, -13, 3.2],
    ];
    for (const [sx, sy, sz, sr] of sats) {
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = -3; dz <= 3; dz++) {
          const dd = Math.hypot(dx, dz);
          if (dd > sr) continue;
          const depth = Math.max(1, Math.round((sr - dd + 0.8) * 1.1));
          vox.placeColumn(sx + dx, sz + dz, sy, sy - depth, surfaceBlock, subBlock, stoneBlock);
        }
      }
    }
    return;
  }

  if (topology === 'pvp-arena') {
    // Octagonal Lifesteal PvP gladiator floor + dramatic raised rim walls
    const arenaR = 9;
    for (let x = -arenaR; x <= arenaR; x++) {
      for (let z = -arenaR; z <= arenaR; z++) {
        const d = Math.hypot(x, z);
        if (d > arenaR + 0.5) continue;
        const ring = Math.abs(d - 4.2) < 0.7 || Math.abs(d - 8.2) < 0.7;
        const cross = Math.abs(x) === 0 || Math.abs(z) === 0;
        const blk = ring ? accentBlock : cross ? 'obsidian' : surfaceBlock;
        vox.set(x, 0, z, blk);
        vox.set(x, -1, z, subBlock);
      }
    }
    return;
  }

  if (topology === 'ambush-alley') {
    // Narrow atmospheric alley running from foreground (+Z) deep into misty background (-Z)
    for (let x = -10; x <= 10; x++) {
      for (let z = -12; z <= 4; z++) {
        const isPath = Math.abs(x) <= 2;
        const blk = isPath ? (rand() < 0.3 ? 'mossy-cobble' : platformBlock) : surfaceBlock;
        vox.set(x, 0, z, blk);
        vox.set(x, -1, z, subBlock);
      }
    }
    return;
  }

  // graveyard-hill
  for (let x = -R; x <= R; x++) {
    for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, z);
      if (d > R + 1.2) continue;
      const n = (fbm2D((x + 55) * 0.18, (z + 55) * 0.18, seed) - 0.48) * 2.4;
      const hill = z < -3 ? (-z - 3) * 0.25 : 0;
      const h = d < 2.6 ? 0 : Math.round(n * 0.65 + hill);
      vox.placeColumn(
        x,
        z,
        z > 1.5 && Math.abs(x) < 3 ? Math.min(h, 0) : h,
        -3,
        rand() < 0.25 ? 'mossy-cobble' : surfaceBlock,
        subBlock,
        stoneBlock
      );
    }
  }
}

// ============================================================================
// SIGNATURE STRUCTURE GENERATORS (ALL 40+ ICONIC SETPIECES)
// ============================================================================

function buildStructure(vox: VoxelAccumulator, recipe: SceneRecipe, rand: () => number): void {
  const s: StructureStyle = recipe.structure;
  if (s === 'none') return;

  if (s === 'distant-base') {
    // Cozy survival watchtower nestled LOW in the sunlit valley (by <= -3)
    // so the golden sunrise sky, voxel sun, and clouds remain wide open above!
    const bx = 7;
    const bz = -11;
    const by = Math.min(-3, vox.getSurfaceY(bx, bz) ?? -3);
    vox.fillBox(bx - 1, by, bz - 1, bx + 1, by + 3, bz + 1, 'stone-bricks');
    vox.fillBox(bx - 1, by + 1, bz, bx + 1, by + 2, bz, 'oak-planks');
    // Glowing cozy window facing camera
    vox.set(bx, by + 2, bz + 1, 'glowstone');
    // Compact battlements & crimson flag keeping peak around y = +2
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        vox.set(bx + dx, by + 4, bz + dz, 'cobblestone');
      }
    }
    vox.set(bx, by + 4, bz, 'oak-log');
    vox.set(bx, by + 5, bz, 'oak-log');
    vox.set(bx + 1, by + 5, bz, 'red-wool');
    return;
  }

  if (s === 'fishing-pier') {
    // Handcrafted wooden oak/jungle fishing dock extending cleanly over the crystal pond
    const plank = recipe.platformBlock;
    const post = recipe.accentBlock;
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 3; z++) {
        vox.set(x, 0, z, plank);
      }
    }
    // Dock walkway connecting back toward foreground shore
    for (let x = -1; x <= 1; x++) {
      for (let z = 3; z <= 7; z++) {
        vox.set(x, 0, z, plank);
      }
    }
    // Sturdy vertical corner log pilings plunging into the pond
    for (const [px, pz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      for (let y = -3; y <= 0; y++) vox.set(px, y, pz, post);
    }
    // Signature hanging lantern post positioned cleanly on the open pond-facing corner!
    const lx = recipe.id === 'sunset-beach-pier' ? 2 : -2;
    vox.lanterns.push({ x: lx, y: 0, z: -2, hanging: true, postHeight: 2.5 });
    // Cozy tackle chest / crate on opposite dock corner
    vox.set(-lx, 1, -1, 'crafting-table');
    return;
  }

  if (s === 'desert-pyramid') {
    // Classic stepped Minecraft Desert Temple in background right
    const px = 4;
    const pz = -10;
    const py = 0;
    for (let layer = 0; layer < 6; layer++) {
      const r = 6 - layer;
      vox.fillBox(px - r, py + layer, pz - r, px + r, py + layer, pz + r, 'sandstone');
    }
    // Twin temple towers with orange terracotta ankhs
    for (const tx of [px - 5, px + 5]) {
      vox.fillBox(tx - 1, py, pz + 4, tx + 1, py + 5, pz + 6, 'sandstone');
      vox.set(tx, py + 2, pz + 6, 'terracotta');
      vox.set(tx, py + 3, pz + 6, 'terracotta');
      vox.set(tx, py + 4, pz + 6, 'terracotta');
      vox.set(tx - 1, py + 3, pz + 6, 'terracotta');
      vox.set(tx + 1, py + 3, pz + 6, 'terracotta');
    }
    // Dark entrance doorway
    vox.fillBox(px - 1, py + 1, pz + 5, px + 1, py + 3, pz + 6, 'blackstone');
    return;
  }

  if (s === 'jungle-temple') {
    const px = 4;
    const pz = -9;
    vox.fillBox(px - 4, 0, pz - 3, px + 4, 4, pz + 3, 'mossy-cobble');
    vox.fillBox(px - 3, 5, pz - 2, px + 3, 6, pz + 2, 'cobblestone');
    vox.fillBox(px - 1, 1, pz + 3, px + 1, 3, pz + 3, 'deepslate');
    // Mossy temple doorway vines
    vox.set(px - 2, 4, pz + 3, 'moss');
    vox.set(px + 2, 3, pz + 3, 'moss');
    vox.set(px, 6, pz + 2, 'moss');
    return;
  }

  if (s === 'waterfall-cliff') {
    // Cascading turquoise voxel waterfall pouring down the back cliff!
    vox.waterfalls.push({ x: 1.5, yTop: 6.5, yBottom: -2.4, z: -7.4, width: 3.2 });
    vox.waterfalls.push({ x: -3.2, yTop: 5.5, yBottom: -2.4, z: -7.6, width: 1.4 });
    // Mossy stone bridge arch in foreground-side
    vox.lanterns.push({ x: -2.2, y: 0, z: -1.8, hanging: true, postHeight: 2.2 });
    return;
  }

  if (s === 'coral-ruins') {
    // Vibrant underwater/shoreline coral reefs & glowing prismarine monument arch
    const corals: BlockId[] = ['coral-pink', 'coral-blue', 'coral-yellow'];
    for (let i = 0; i < 24; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = 3.6 + rand() * 8;
      const cx = Math.round(Math.cos(ang) * dist);
      const cz = Math.round(Math.sin(ang) * dist);
      if (cz > 1 && Math.abs(cx) < 3) continue;
      const blk = corals[Math.floor(rand() * corals.length)];
      vox.set(cx, -2, cz, blk);
      if (rand() < 0.5) vox.set(cx, -1, cz, blk);
    }
    // Sunken Prismarine Arch in background
    for (let y = -2; y <= 3; y++) {
      vox.set(-4, y, -7, 'prismarine');
      vox.set(1, y, -7, 'prismarine');
    }
    vox.fillBox(-4, 3, -7, 1, 3, -7, 'prismarine');
    vox.set(-2, 3, -7, 'sea-lantern');
    vox.set(-1, 3, -7, 'sea-lantern');
    return;
  }

  if (s === 'ice-spires') {
    // Towering sculpted blue-ice & packed-ice spikes!
    const spires = [
      [-6, -6, 9, 2],
      [5, -8, 12, 2],
      [-2, -10, 10, 2],
      [8, -3, 7, 1],
      [-8, -1, 6, 1],
      [3, -4, 5, 1],
    ];
    for (const [sx, sz, sh, sr] of spires) {
      for (let y = 0; y <= sh; y++) {
        const rad = y < sh * 0.45 ? sr : y < sh * 0.8 ? Math.max(1, sr - 1) : 0;
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dz = -rad; dz <= rad; dz++) {
            if (Math.abs(dx) + Math.abs(dz) > rad + 1) continue;
            vox.set(sx + dx, y, sz + dz, y % 3 === 0 ? 'blue-ice' : 'packed-ice');
          }
        }
      }
    }
    return;
  }

  if (s === 'wooden-bridge') {
    // Graceful arched timber & cobblestone bridge spanning the sparkling forest river!
    for (let z = -6; z <= 4; z++) {
      const archY = Math.abs(z) <= 2 ? 0 : Math.abs(z) <= 4 ? 0 : -1;
      for (let x = -2; x <= 2; x++) {
        vox.set(x, archY, z, 'oak-planks');
        if (Math.abs(x) === 2 && z <= 1) {
          if (z % 2 === 0) {
            vox.set(x, archY + 1, z, 'oak-log');
          } else {
            vox.set(x, archY + 1, z, 'oak-planks');
          }
        }
      }
    }
    // Bridge support piers into river
    for (const px of [-2, 2]) {
      for (const pz of [-4, 1]) {
        for (let y = -3; y <= 0; y++) vox.set(px, y, pz, 'cobblestone');
      }
    }
    vox.lanterns.push({ x: -2, y: 1, z: -2, hanging: true, postHeight: 1.8 });
    vox.lanterns.push({ x: 2, y: 1, z: -2, hanging: true, postHeight: 1.8 });
    return;
  }

  if (s === 'pirate-galleon') {
    // Main wooden mast + billowing voxel white canvas sail + crow's nest + stern cabin!
    for (let y = 1; y <= 10; y++) vox.set(0, y, -4, 'oak-log');
    // Crossbar yardarm
    for (let x = -5; x <= 5; x++) vox.set(x, 8, -4, 'spruce-log');
    for (let x = -4; x <= 4; x++) vox.set(x, 4, -4, 'spruce-log');
    // Billowing white wool/concrete sail curving slightly forward
    for (let y = 4; y <= 8; y++) {
      const bulge = y === 6 ? 1 : 0;
      for (let x = -4; x <= 4; x++) {
        if (x === 0 && bulge === 0) continue;
        vox.set(x, y, -4 + bulge, (x + y) % 5 === 0 ? 'red-wool' : 'white-concrete');
      }
    }
    // Pirate skull flag atop mast
    vox.set(1, 10, -4, 'blackstone');
    vox.set(2, 10, -4, 'blackstone');
    vox.set(1, 9, -4, 'white-concrete');
    // Raised quarterdeck + lantern
    vox.fillBox(-3, 1, -7, 3, 2, -6, 'dark-oak-planks');
    vox.lanterns.push({ x: 3, y: 1, z: -3, hanging: true, postHeight: 2.0 });
    return;
  }

  if (s === 'lighthouse') {
    // Red & white striped coastal lighthouse tower beaming out over stormy cliff!
    const lx = 4;
    const lz = -7;
    const base = vox.getSurfaceY(lx, lz) ?? 1;
    for (let y = 0; y <= 9; y++) {
      const r = y < 5 ? 2 : 1;
      const blk: BlockId = Math.floor(y / 2) % 2 === 0 ? 'white-concrete' : 'red-wool';
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && r === 2) continue;
          vox.set(lx + dx, base + y, lz + dz, blk);
        }
      }
    }
    // Glowing beacon lantern room + dark roof
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        vox.set(lx + dx, base + 10, lz + dz, 'glowstone');
        vox.set(lx + dx, base + 11, lz + dz, 'deepslate-tiles');
      }
    }
    vox.set(lx, base + 12, lz, 'deepslate-tiles');
    return;
  }

  if (s === 'village-cottages') {
    // Classic Minecraft Plains Village cottages, stone well, and hay bales!
    const buildHouse = (hx: number, hz: number) => {
      vox.fillBox(hx - 2, 0, hz - 2, hx + 2, 3, hz + 2, 'oak-planks');
      for (const cx of [hx - 2, hx + 2]) {
        for (const cz of [hz - 2, hz + 2]) {
          for (let y = 0; y <= 3; y++) vox.set(cx, y, cz, 'oak-log');
        }
      }
      // Cozy glowing windows
      vox.set(hx - 1, 2, hz + 2, 'glowstone');
      vox.set(hx + 1, 2, hz + 2, 'glowstone');
      // Stepped cobblestone roof
      vox.fillBox(hx - 3, 4, hz - 3, hx + 3, 4, hz + 3, 'cobblestone');
      vox.fillBox(hx - 2, 5, hz - 2, hx + 2, 5, hz + 2, 'cobblestone');
      vox.fillBox(hx - 1, 6, hz - 1, hx + 1, 6, hz + 1, 'cobblestone');
    };
    buildHouse(-6, -7);
    buildHouse(6, -8);
    // Hay bales & village lamp post
    vox.set(-3, 1, -4, 'hay-bale');
    vox.set(-4, 1, -4, 'hay-bale');
    vox.set(-3, 2, -4, 'hay-bale');
    vox.lanterns.push({ x: -3, y: 0, z: -3, hanging: true, postHeight: 3.1 });
    vox.lanterns.push({ x: 3, y: 0, z: -4, hanging: true, postHeight: 3.1 });
    return;
  }

  if (s === 'cozy-cabin') {
    // Warm spruce timber cabin right behind porch with glowing windows & pitched roof!
    vox.fillBox(-5, 0, -9, 5, 4, -4, 'spruce-planks');
    for (const cx of [-5, 5]) {
      for (const cz of [-9, -4]) {
        for (let y = 0; y <= 4; y++) vox.set(cx, y, cz, 'spruce-log');
      }
    }
    // Glowing cabin windows + oak door
    vox.fillBox(-3, 2, -4, -2, 3, -4, 'glowstone');
    vox.fillBox(2, 2, -4, 3, 3, -4, 'glowstone');
    vox.fillBox(0, 1, -4, 0, 2, -4, 'dark-oak-planks');
    // Porch overhang & pitched timber roof
    for (let step = 0; step <= 3; step++) {
      vox.fillBox(-6 + step, 5 + step, -10, 6 - step, 5 + step, -3, 'dark-oak-planks');
    }
    // Stone chimney
    vox.fillBox(3, 5, -7, 4, 9, -6, 'cobblestone');
    vox.lanterns.push({ x: -2, y: 0, z: -3, hanging: true, postHeight: 2.8 });
    vox.lanterns.push({ x: 2, y: 0, z: -3, hanging: true, postHeight: 2.8 });
    return;
  }

  if (s === 'castle-walls') {
    // Grand medieval crenellated stone-brick castle wall, twin gatehouse towers & crimson banners!
    vox.fillBox(-10, 0, -9, 10, 5, -8, 'stone-bricks');
    // Open castle portcullis archway
    vox.fillBox(-2, 1, -9, 2, 4, -8, 'deepslate-tiles');
    // Crenellations
    for (let x = -10; x <= 10; x += 2) vox.set(x, 6, -8, 'stone-bricks');
    // Twin corner watchtowers
    for (const tx of [-7, 7]) {
      vox.fillBox(tx - 2, 0, -10, tx + 2, 8, -6, 'stone-bricks');
      for (let dx = -2; dx <= 2; dx += 2) {
        for (let dz = -2; dz <= 2; dz += 2) {
          vox.set(tx + dx, 9, -8 + dz, 'stone-bricks');
        }
      }
      // Crimson royal banners hanging down tower faces
      for (let y = 4; y <= 7; y++) vox.set(tx, y, -5, 'red-wool');
    }
    vox.lanterns.push({ x: -3.5, y: 0, z: -4.2, hanging: true, postHeight: 3.0 });
    vox.lanterns.push({ x: 3.5, y: 0, z: -4.2, hanging: true, postHeight: 3.0 });
    return;
  }

  if (s === 'throne-room') {
    // Sovereign obsidian & gold throne dais with towering golden columns & glowing backlight!
    vox.fillBox(-3, 0, -7, 3, 1, -4, 'deepslate-tiles');
    vox.fillBox(-1, 1, -7, 1, 5, -6, 'obsidian');
    vox.set(-2, 2, -6, 'gold-block');
    vox.set(2, 2, -6, 'gold-block');
    vox.set(0, 5, -6, 'gold-block');
    vox.set(-1, 4, -6, 'gold-block');
    vox.set(1, 4, -6, 'gold-block');
    // Glowing golden stained window behind throne
    vox.fillBox(-2, 2, -8, 2, 5, -8, 'glowstone');
    // Flanking gold-capped pillars
    for (const px of [-5, 5]) {
      for (const pz of [-6, -2]) {
        for (let y = 1; y <= 5; y++) {
          vox.set(px, y, pz, y === 1 || y === 5 ? 'gold-block' : 'obsidian');
        }
      }
    }
    vox.lanterns.push({ x: -4, y: 0, z: -2.5, hanging: true, postHeight: 2.6 });
    vox.lanterns.push({ x: 4, y: 0, z: -2.5, hanging: true, postHeight: 2.6 });
    return;
  }

  if (s === 'wizard-library') {
    // Towering double-height bookshelf walls + glowing amethyst enchanting lectern!
    for (let y = 1; y <= 5; y++) {
      for (let x = -6; x <= 6; x++) {
        if (Math.abs(x) <= 1 && y <= 3) continue;
        vox.set(x, y, -7, y === 3 ? 'dark-oak-planks' : 'bookshelf');
      }
      for (let z = -6; z <= 1; z++) {
        if (z % 3 === 0) continue;
        vox.set(-6, y, z, 'bookshelf');
        vox.set(6, y, z, 'bookshelf');
      }
    }
    // Arcane amethyst altar in background center
    vox.set(0, 1, -4, 'obsidian');
    vox.set(-1, 1, -5, 'amethyst');
    vox.set(1, 1, -5, 'amethyst');
    vox.crystals.push({ x: 0, y: 2.4, z: -4, color: '#c084fc' });
    vox.lanterns.push({ x: -3.5, y: 4.5, z: -2.0, hanging: false });
    vox.lanterns.push({ x: 3.5, y: 4.5, z: -2.0, hanging: false });
    return;
  }

  if (s === 'blacksmith-forge') {
    // Iconic Minecraft village blacksmith roofed stone forge with twin furnaces & lava hearth!
    vox.fillBox(-5, 0, -7, 4, 4, -5, 'cobblestone');
    vox.fillBox(-5, 4, -7, 4, 4, -2, 'stone-bricks');
    // Support posts
    for (let y = 1; y <= 3; y++) {
      vox.set(-5, y, -2, 'oak-log');
      vox.set(4, y, -2, 'oak-log');
    }
    // Glowing furnaces & lava pit
    vox.set(-1, 1, -5, 'furnace');
    vox.set(0, 1, -5, 'furnace');
    vox.set(-3, 1, -4, 'magma');
    vox.set(-2, 1, -4, 'magma');
    vox.set(2, 1, -4, 'iron-block');
    vox.set(3, 1, -4, 'crafting-table');
    vox.lanterns.push({ x: 2.8, y: 0, z: -2.5, hanging: true, postHeight: 2.6 });
    return;
  }

  if (s === 'redstone-lab') {
    // Copper + deepslate tech consoles with glowing redstone lamps, redstone blocks & TNT!
    for (let x = -5; x <= 5; x += 2) {
      vox.set(x, 1, -6, 'copper-block');
      vox.set(x, 2, -6, 'redstone-lamp');
      vox.set(x, 4, -6, 'redstone-lamp');
    }
    vox.set(-4, 1, -3, 'redstone-block');
    vox.set(-3, 1, -3, 'tnt');
    vox.set(-4, 2, -3, 'tnt');
    vox.set(4, 1, -3, 'crafting-table');
    vox.set(4, 2, -3, 'redstone-lamp');
    return;
  }

  if (s === 'campfire-site') {
    // Crackling voxel campfire + spruce log benches + cozy pitched wool tent!
    vox.campfires.push({ x: -2.2, y: 0, z: -2.0 });
    // Log sitting benches around campfire
    vox.set(-3, 1, -3, 'spruce-log');
    vox.set(-2, 1, -4, 'spruce-log');
    // Cozy triangular tent on right-back
    for (let z = -7; z <= -4; z++) {
      vox.set(2, 1, z, 'red-wool');
      vox.set(6, 1, z, 'red-wool');
      vox.set(3, 2, z, 'white-concrete');
      vox.set(5, 2, z, 'white-concrete');
      vox.set(4, 3, z, 'red-wool');
    }
    vox.lanterns.push({ x: 2.6, y: 0, z: -3.0, hanging: true, postHeight: 2.2 });
    return;
  }

  if (s === 'lush-cave') {
    // Hanging golden glowberry vines + mossy arches + flowering azalea bushes!
    for (let i = 0; i < 16; i++) {
      const vx = Math.round((rand() - 0.5) * 14);
      const vz = Math.round(-2 - rand() * 8);
      vox.flora.push({
        x: vx,
        y: 5.5,
        z: vz,
        kind: 'vine',
        color: i % 2 === 0 ? '#facc15' : '#4ade80',
        height: 1.5 + rand() * 2.5,
      });
    }
    vox.set(-3, 1, -3, 'oak-leaves');
    vox.set(4, 1, -4, 'cherry-leaves');
    return;
  }

  if (s === 'amethyst-geode') {
    // Outer basalt/calcite shell + sparkling clusters of purple amethyst spires!
    for (const [cx, cy, cz] of [
      [-4, 1, -4], [4, 1, -4], [-5, 3, -6], [5, 3, -6], [0, 1, -7], [-2, 4, -7], [2, 4, -7],
    ]) {
      vox.set(cx, cy, cz, 'amethyst');
      vox.set(cx, cy + 1, cz, 'amethyst');
      vox.crystals.push({ x: cx, y: cy + 1.8, z: cz, color: '#d8b4fe' });
    }
    return;
  }

  if (s === 'ancient-city') {
    // Iconic colossal Ancient City deepslate portal frame + creeping glowing cyan sculk + soul lanterns!
    for (let y = 1; y <= 6; y++) {
      vox.set(-4, y, -7, 'deepslate-tiles');
      vox.set(4, y, -7, 'deepslate-tiles');
    }
    vox.fillBox(-4, 6, -7, 4, 7, -7, 'deepslate-tiles');
    // Sculk veins creeping across floor & pillars
    for (let i = 0; i < 28; i++) {
      const sx = Math.round((rand() - 0.5) * 12);
      const sz = Math.round(-1 - rand() * 8);
      if (Math.hypot(sx, sz) < 2) continue;
      vox.set(sx, 0, sz, 'sculk');
    }
    vox.lanterns.push({ x: -2.4, y: 0, z: -2.4, soul: true, hanging: true, postHeight: 2.0 });
    vox.lanterns.push({ x: 2.4, y: 0, z: -5.0, soul: true, hanging: true, postHeight: 2.0 });
    return;
  }

  if (s === 'diamond-mine') {
    // Gleaming diamond, emerald & gold ore veins embedded in cavern walls + wooden mine props & torches!
    const ores: BlockId[] = ['diamond-ore', 'diamond-ore', 'emerald-ore', 'gold-ore'];
    for (const [ox, oy, oz] of [
      [3, 1, -4], [4, 1, -4], [4, 2, -4],
      [-4, 2, -5], [-4, 1, -5],
      [2, 2, -7], [1, 2, -7],
      [-2, 1, -8], [-1, 1, -8],
    ]) {
      vox.set(ox, oy, oz, ores[Math.floor(rand() * ores.length)]);
    }
    vox.torches.push({ x: -2.8, y: 1.6, z: -2.2 });
    vox.torches.push({ x: 2.8, y: 1.6, z: -5.2 });
    return;
  }

  if (s === 'lava-ravine') {
    // Jagged basalt/deepslate bridge & glowing magma veins overhanging molten ravine!
    for (let z = -9; z <= -2; z++) {
      vox.set(-4, 0, z, 'deepslate');
      vox.set(4, 0, z, 'deepslate');
      if (rand() < 0.4) vox.set(rand() < 0.5 ? -4 : 4, -1, z, 'magma');
    }
    // Natural stone arch across background chasm
    for (let x = -4; x <= 4; x++) {
      vox.set(x, 3, -8, 'deepslate');
      if (Math.abs(x) >= 3) vox.set(x, 2, -8, 'deepslate');
    }
    return;
  }

  if (s === 'abandoned-mineshaft') {
    // Repeating wooden oak mine support frames receding down the tunnel + rails & torches!
    for (const tz of [-3, -6, -9]) {
      for (let y = 1; y <= 4; y++) {
        vox.set(-3, y, tz, 'oak-log');
        vox.set(3, y, tz, 'oak-log');
      }
      vox.fillBox(-3, 4, tz, 3, 4, tz, 'oak-planks');
    }
    vox.torches.push({ x: -2.5, y: 2.2, z: -3 });
    vox.torches.push({ x: 2.5, y: 2.2, z: -6 });
    return;
  }

  if (s === 'dripstone-cave') {
    // Hanging dripstone stalactites & rising stalagmites + copper veins!
    for (const [sx, sz, len] of [
      [-4, -3, 3], [4, -4, 3], [-2, -6, 4], [2, -7, 4], [0, -8, 3], [5, -6, 3],
    ]) {
      for (let dy = 0; dy < len; dy++) vox.set(sx, 5 - dy, sz, 'dripstone');
      vox.set(sx, 1, sz, 'dripstone');
      if (len >= 4) vox.set(sx, 2, sz, 'dripstone');
    }
    vox.set(-3, 1, -5, 'copper-block');
    vox.set(3, 1, -5, 'oxidized-copper');
    vox.torches.push({ x: -2.6, y: 1.4, z: -3.0 });
    return;
  }

  if (s === 'ruined-portal') {
    // Iconic weathered Obsidian & Crying Obsidian Nether Portal with glowing purple portal curtain & gold block!
    const pz = -5;
    for (let y = 1; y <= 5; y++) {
      vox.set(-2, y, pz, y === 3 ? 'crying-obsidian' : 'obsidian');
      vox.set(2, y, pz, y === 2 ? 'crying-obsidian' : 'obsidian');
    }
    for (let x = -2; x <= 2; x++) {
      vox.set(x, 0, pz, 'obsidian');
      vox.set(x, 5, pz, x === 0 ? 'crying-obsidian' : 'obsidian');
    }
    // Glowing translucent purple portal interior!
    for (let x = -1; x <= 1; x++) {
      for (let y = 1; y <= 4; y++) {
        vox.set(x, y, pz, 'portal');
      }
    }
    // Classic ruined portal gold treasure block & magma spill!
    vox.set(3, 1, pz + 1, 'gold-block');
    vox.set(-3, 0, pz + 1, 'magma');
    vox.set(-2, 0, pz + 2, 'magma');
    return;
  }

  if (s === 'nether-bridge') {
    // Dramatic Nether Fortress gateway arch spanning the bridge!
    for (const az of [-6, -11]) {
      for (let y = 1; y <= 5; y++) {
        vox.set(-3, y, az, 'nether-bricks');
        vox.set(3, y, az, 'nether-bricks');
      }
      vox.fillBox(-3, 5, az, 3, 6, az, 'nether-bricks');
      vox.set(0, 5, az, 'glowstone');
    }
    vox.torches.push({ x: -2.6, y: 1.6, z: -3.5 });
    vox.torches.push({ x: 2.6, y: 1.6, z: -3.5 });
    return;
  }

  if (s === 'bastion-vault') {
    // Colossal gilded-blackstone Bastion walls & glittering pile of solid Gold Blocks!
    vox.fillBox(-5, 0, -9, 5, 7, -8, 'blackstone');
    for (let x = -4; x <= 4; x += 2) {
      vox.set(x, 3, -8, 'gilded-blackstone');
      vox.set(x, 5, -8, 'gilded-blackstone');
    }
    // Treasure gold mound
    vox.fillBox(-2, 1, -6, 2, 1, -5, 'gold-block');
    vox.fillBox(-1, 2, -6, 1, 2, -5, 'gold-block');
    vox.set(0, 3, -6, 'gold-block');
    vox.lanterns.push({ x: -3, y: 0, z: -4, hanging: true, postHeight: 2.6 });
    vox.lanterns.push({ x: 3, y: 0, z: -4, hanging: true, postHeight: 2.6 });
    return;
  }

  if (s === 'end-pillars') {
    // Iconic towering Obsidian Pillars ringed around the End island with spinning magenta End Crystals!
    const pillars = [
      [-5, -5, 7],
      [5, -6, 9],
      [-8, -1, 6],
      [8, -2, 8],
      [0, -10, 10],
    ];
    for (const [px, pz, ph] of pillars) {
      vox.fillBox(px - 1, -1, pz - 1, px + 1, ph, pz + 1, 'obsidian');
      vox.crystals.push({ x: px, y: ph + 1.4, z: pz, color: '#e879f9' });
    }
    return;
  }

  if (s === 'end-city') {
    // Floating Purpur End City tower + sea lantern windows + end rod spires!
    const tx = 4;
    const tz = -8;
    vox.fillBox(tx - 2, 0, tz - 2, tx + 2, 7, tz + 2, 'purpur');
    vox.fillBox(tx - 3, 5, tz - 3, tx + 3, 6, tz + 3, 'purpur-pillar');
    vox.set(tx, 3, tz + 2, 'sea-lantern');
    vox.set(tx, 6, tz + 3, 'sea-lantern');
    vox.crystals.push({ x: tx, y: 8.4, z: tz, color: '#f0abfc' });
    return;
  }

  if (s === 'skyblock-island') {
    // Iconic Skyblock cobblestone generator & starter chest next to the lone oak tree!
    vox.set(-2, 1, -2, 'crafting-table');
    vox.set(2, 0, -2, 'cobblestone');
    vox.set(3, 0, -2, 'magma');
    vox.set(1, 0, -2, 'packed-ice');
    // Distant sand island
    vox.fillBox(7, 1, -9, 9, 1, -7, 'sand');
    vox.fillBox(7, 0, -9, 9, 0, -7, 'sandstone');
    return;
  }

  if (s === 'pvp-colosseum') {
    // Dramatic obsidian/blackstone arena corner pillars with crimson & cyan beacons!
    for (const [px, pz, col] of [
      [-6, -6, '#ef4444'],
      [6, -6, '#38bdf8'],
      [-7, 1, '#ef4444'],
      [7, 1, '#38bdf8'],
    ] as const) {
      for (let y = 1; y <= 5; y++) {
        vox.set(px, y, pz, y === 5 ? 'redstone-block' : 'obsidian');
      }
      vox.crystals.push({ x: px, y: 6.1, z: pz, color: col });
    }
    vox.fillBox(-4, 1, -9, 4, 3, -9, 'blackstone');
    vox.set(0, 2, -9, 'redstone-block');
    return;
  }

  if (s === 'bedwars-island') {
    // Iconic red-wool armored BedWars bed defense + daring wool speed-bridge stretching toward mid!
    // Bed defense pyramid behind player
    vox.fillBox(-2, 1, -5, 2, 1, -3, 'red-wool');
    vox.fillBox(-1, 2, -5, 1, 2, -3, 'oak-planks');
    vox.set(0, 3, -4, 'red-wool');
    // Speed-bridge stretching out diagonally toward distant mid diamond island
    for (let step = 1; step <= 8; step++) {
      vox.set(Math.round(step * 0.8), Math.floor(step * 0.25), -5 - step, 'red-wool');
    }
    // Mid emerald beacon island
    vox.fillBox(5, 1, -14, 9, 2, -10, 'stone-bricks');
    vox.set(7, 3, -12, 'emerald-block');
    vox.beacons.push({ x: 7, y: 3, z: -12, color: '#4ade80' });
    return;
  }

  if (s === 'hardcore-base') {
    // Epic Day-100 Survival Mega-Base fortress + glowing skyward diamond Beacon beam!
    vox.fillBox(-5, 0, -10, 5, 5, -7, 'stone-bricks');
    vox.fillBox(-3, 5, -9, 3, 7, -8, 'deepslate-tiles');
    vox.fillBox(-1, 1, -7, 1, 3, -7, 'oak-planks');
    // Diamond-trimmed beacon tower!
    vox.fillBox(-1, 8, -9, 1, 8, -8, 'diamond-block');
    vox.beacons.push({ x: 0, y: 8.5, z: -8.5, color: '#38bdf8' });
    // Wheat/hay farm flank
    vox.fillBox(-8, 0, -6, -6, 1, -4, 'hay-bale');
    return;
  }

  if (s === 'alley-ambush') {
    // Flanking dark-oak & mossy-cobble alley walls with stacked crates & dim street lanterns
    for (let z = -10; z <= 1; z++) {
      for (let y = 1; y <= 4; y++) {
        vox.set(-4, y, z, y === 1 ? 'mossy-cobble' : 'dark-oak-planks');
        vox.set(4, y, z, y === 1 ? 'mossy-cobble' : 'dark-oak-planks');
      }
      if (z % 3 === 0) {
        vox.set(-3, 4, z, 'dark-oak-log');
        vox.set(3, 4, z, 'dark-oak-log');
      }
    }
    vox.set(-3, 1, -3, 'crafting-table');
    vox.set(3, 1, -4, 'tnt');
    vox.lanterns.push({ x: -2.6, y: 0, z: -2.5, hanging: true, postHeight: 2.5 });
    vox.lanterns.push({ x: 2.6, y: 0, z: -5.5, soul: true, hanging: true, postHeight: 2.5 });
    return;
  }

  if (s === 'trial-chamber') {
    // Oxidized & bright copper Trial Chamber arches + central Trial Vault + glowing copper bulbs!
    for (const px of [-4, 4]) {
      for (const pz of [-6, -2]) {
        for (let y = 1; y <= 5; y++) {
          vox.set(px, y, pz, y % 2 === 0 ? 'oxidized-copper' : 'copper-block');
        }
      }
    }
    vox.fillBox(-4, 5, -6, 4, 5, -6, 'oxidized-copper');
    vox.set(0, 5, -6, 'redstone-lamp');
    // Central Trial Vault pedestal
    vox.fillBox(-1, 1, -5, 1, 1, -4, 'copper-block');
    vox.set(0, 2, -5, 'sea-lantern');
    return;
  }

  if (s === 'mansion-hall') {
    // Woodland Mansion grand dark-oak staircase/pillars + fireplace hearth + chandelier!
    for (const px of [-4, 4]) {
      for (const pz of [-5, -1]) {
        for (let y = 1; y <= 5; y++) vox.set(px, y, pz, 'dark-oak-log');
      }
    }
    // Crackling stone fireplace on left wall
    vox.fillBox(-6, 1, -5, -5, 3, -3, 'cobblestone');
    vox.set(-5, 1, -4, 'magma');
    vox.lanterns.push({ x: 0, y: 4.8, z: -3.2, hanging: false });
    return;
  }

  if (s === 'day1-vs-day100') {
    // Left flank: humble Day 1 dirt starter cube hut!
    const lx = -5;
    const lz = -5;
    const ly = vox.getSurfaceY(lx, lz) ?? -1;
    vox.fillBox(lx - 1, ly + 1, lz - 1, lx + 1, ly + 3, lz + 1, 'dirt');
    vox.set(lx, ly + 1, lz + 1, 'oak-planks');
    vox.set(lx, ly + 2, lz + 1, 'oak-planks');
    vox.torches.push({ x: lx - 1, y: ly + 2.5, z: lz + 2 });

    // Right flank: gleaming Day 100 Diamond & Stone-Brick Fortress + Skyward Beacon!
    const rx = 5;
    const rz = -6;
    const ry = vox.getSurfaceY(rx, rz) ?? -1;
    vox.fillBox(rx - 2, ry + 1, rz - 2, rx + 2, ry + 6, rz + 2, 'stone-bricks');
    vox.fillBox(rx - 2, ry + 6, rz - 2, rx + 2, ry + 6, rz + 2, 'diamond-block');
    vox.set(rx, ry + 3, rz + 2, 'sea-lantern');
    vox.set(rx, ry + 4, rz + 2, 'sea-lantern');
    vox.beacons.push({ x: rx, y: ry + 7, z: rz, color: '#38bdf8' });
    return;
  }

  if (s === 'cherry-pagoda') {
    // Graceful 3-tier Japanese crimson & white Pagoda behind a tranquil sakura garden!
    const px = 4;
    const pz = -8;
    // Tier 1
    vox.fillBox(px - 3, 0, pz - 3, px + 3, 2, pz + 3, 'white-concrete');
    vox.fillBox(px - 4, 3, pz - 4, px + 4, 3, pz + 4, 'red-terracotta');
    // Tier 2
    vox.fillBox(px - 2, 4, pz - 2, px + 2, 5, pz + 2, 'white-concrete');
    vox.fillBox(px - 3, 6, pz - 3, px + 3, 6, pz + 3, 'red-terracotta');
    // Tier 3 spire
    vox.fillBox(px - 1, 7, pz - 1, px + 1, 8, pz + 1, 'white-concrete');
    vox.fillBox(px - 2, 9, pz - 2, px + 2, 9, pz + 2, 'red-terracotta');
    vox.set(px, 10, pz, 'gold-block');
    vox.set(px, 11, pz, 'gold-block');
    // Warm paper-lantern glow
    vox.set(px, 1, pz + 3, 'glowstone');
    vox.set(px, 5, pz + 2, 'glowstone');
    vox.lanterns.push({ x: -2.4, y: 0, z: -2.8, hanging: true, postHeight: 1.8 });
    return;
  }

  if (s === 'observatory') {
    // Starlit stone-brick & copper-domed observatory perched on mountain cliff!
    const ox = 4;
    const oz = -7;
    const oy = vox.getSurfaceY(ox, oz) ?? 0;
    vox.fillBox(ox - 2, oy, oz - 2, ox + 2, oy + 4, oz + 2, 'stone-bricks');
    // Oxidized copper dome
    vox.fillBox(ox - 2, oy + 5, oz - 2, ox + 2, oy + 5, oz + 2, 'oxidized-copper');
    vox.fillBox(ox - 1, oy + 6, oz - 1, ox + 1, oy + 6, oz + 1, 'copper-block');
    // Protruding brass telescope barrel pointing skyward!
    vox.set(ox - 2, oy + 6, oz + 1, 'gold-block');
    vox.set(ox - 3, oy + 7, oz + 2, 'gold-block');
    vox.set(ox, oy + 2, oz + 2, 'glowstone');
    vox.lanterns.push({ x: -2.2, y: 0, z: -2.4, soul: true, hanging: true, postHeight: 2.0 });
    return;
  }

  if (s === 'haunted-graveyard') {
    // Weathered stone tombstones, iron gate pillars, soul lanterns & glowing jack-o-lantern!
    const graves = [
      [-4, -3], [4, -4], [-6, -6], [2, -7], [-2, -8], [6, -7],
    ];
    for (const [gx, gz] of graves) {
      const gy = vox.getSurfaceY(gx, gz) ?? 0;
      vox.set(gx, gy + 1, gz, 'cobblestone');
      vox.set(gx, gy + 2, gz, 'mossy-cobble');
    }
    // Glowing pumpkin lantern & cyan soul lantern
    vox.set(3, 1, -3, 'redstone-lamp');
    vox.lanterns.push({ x: -2.5, y: 0, z: -2.6, soul: true, hanging: true, postHeight: 2.2 });
  }
}

// ============================================================================
// BIOME TREES & FLORA SCATTERING
// ============================================================================

function populateTreesAndFlora(vox: VoxelAccumulator, recipe: SceneRecipe, rand: () => number): void {
  const { treeStyle, treeCount, flora, liquid, liquidY } = recipe;

  // Place curated signature trees first for iconic 16:9 composition
  if (treeStyle !== 'none' && treeCount > 0) {
    const placed: [number, number][] = [];

    // Signature hero-framing trees for specific scenes (keeping central 16:9 sky wide open!)
    if (recipe.id === 'above-the-hill') {
      const heroSpots: [number, number][] = [[-5, -3], [9, -4], [-9, -7], [11, -9], [-10, -2]];
      for (const [tx, tz] of heroSpots) {
        const sy = vox.getSurfaceY(tx, tz);
        if (sy !== null && sy > liquidY + 0.5) {
          placeTree(vox, tx, sy, tz, 'oak', rand);
          placed.push([tx, tz]);
        }
      }
    } else if (recipe.id === 'skyblock-void-island') {
      const sy = vox.getSurfaceY(3, -3) ?? 0;
      placeTree(vox, 3, sy, -3, 'oak', rand);
      placed.push([3, -3]);
    } else if (recipe.id === 'fishing-pond') {
      const pondTrees: [number, number][] = [
        [-11, -7], [-9, -11], [5, -12], [10, -8], [10, -3], [-11, -2], [1, -13],
      ];
      for (const [tx, tz] of pondTrees) {
        const sy = vox.getSurfaceY(tx, tz);
        if (sy !== null && sy >= 0) {
          placeTree(vox, tx, sy, tz, rand() < 0.4 ? 'birch' : 'oak', rand);
          placed.push([tx, tz]);
        }
      }
    }

    let attempts = 0;
    const minSpacing = treeStyle === 'bamboo' ? 1.8 : 3.4;
    while (placed.length < treeCount && attempts < treeCount * 16) {
      attempts++;
      const angle = rand() * Math.PI * 2;
      const dist = 3.8 + rand() * (recipe.boundsRadius - 4.5);
      const tx = Math.round(Math.cos(angle) * dist);
      const tz = Math.round(Math.sin(angle) * dist);
      // Keep camera corridor clean
      if (tz > 1.0 && Math.abs(tx) < 3.6) continue;
      // Keep central 16:9 sunrise vista open in above-the-hill & fishing-pond
      if (recipe.id === 'above-the-hill' && tz < -1 && tx > -2 && tx < 7) continue;
      if (recipe.id === 'fishing-pond' && tz < -2 && tx > -8 && tx < 2) continue;
      if (placed.some(([px, pz]) => Math.hypot(px - tx, pz - tz) < minSpacing)) continue;
      const sy = vox.getSurfaceY(tx, tz);
      if (sy === null) continue;
      if (liquid !== 'none' && sy <= liquidY + 0.3) continue;
      placeTree(vox, tx, sy, tz, treeStyle, rand);
      placed.push([tx, tz]);
    }
  }

  // Scatter biome flora (flowers, reeds, lily pads, cacti, mushrooms, roots)
  if (flora === 'none') return;

  if (flora === 'pond-reeds' && liquid !== 'none') {
    // Floating voxel lily pads spread across the wide crystal pond!
    for (let i = 0; i < 24; i++) {
      const lx = (rand() - 0.54) * 14.5;
      const lz = -1.6 - rand() * 10.5;
      if (Math.abs(lx) < 2.6 && lz > -2.6) continue; // Keep off the dock
      const sy = vox.getSurfaceY(Math.round(lx), Math.round(lz));
      if (sy !== null && sy < liquidY - 0.3) {
        vox.flora.push({
          x: lx,
          y: liquidY + 0.03,
          z: lz,
          kind: 'lily',
          color: i % 3 === 0 ? '#4d9a32' : '#3e8428',
        });
      }
    }
    // Tall sugarcane reeds hugging the curving pond shoreline!
    for (let i = 0; i < 34; i++) {
      const ang = rand() * Math.PI * 2;
      const r = 7.2 + rand() * 4.2;
      const rx = Math.round(Math.cos(ang) * r - 0.8);
      const rz = Math.round(Math.sin(ang) * r - 4.8);
      if (rz > 1.5 && Math.abs(rx) < 3) continue;
      const sy = vox.getSurfaceY(rx, rz);
      if (sy !== null && sy >= liquidY - 0.2 && sy <= liquidY + 1.5) {
        vox.flora.push({
          x: rx + (rand() - 0.5) * 0.4,
          y: sy,
          z: rz + (rand() - 0.5) * 0.4,
          kind: 'reed',
          color: '#76c442',
          height: 1.4 + rand() * 1.4,
        });
      }
    }
  }

  const flowerPalettes: Partial<Record<FloraTheme, string[]>> = {
    'meadow-flowers': ['#ef4444', '#facc15', '#60a5fa', '#f8fafc', '#fb923c'],
    'spring-sakura': ['#f9a8d4', '#fbcfe8', '#ffffff', '#f472b6'],
    'autumn-flowers': ['#f97316', '#eab308', '#dc2626', '#d97706'],
    'taiga-ferns': ['#3b6e3c', '#4a8048', '#2e5930'],
    'jungle-ferns': ['#22c55e', '#16a34a', '#4ade80'],
  };

  const fPal = flowerPalettes[flora];
  if (fPal) {
    for (let i = 0; i < 42; i++) {
      const fx = Math.round((rand() - 0.5) * 20);
      const fz = Math.round((rand() - 0.5) * 20);
      if (Math.hypot(fx, fz) < 1.8) continue;
      if (fz > 2.2 && Math.abs(fx) < 2.2) continue;
      const sy = vox.getSurfaceY(fx, fz);
      if (sy === null) continue;
      if (liquid !== 'none' && sy <= liquidY + 0.3) continue;
      vox.flora.push({
        x: fx + (rand() - 0.5) * 0.5,
        y: sy,
        z: fz + (rand() - 0.5) * 0.5,
        kind: 'flower',
        color: fPal[Math.floor(rand() * fPal.length)],
      });
    }
  }

  if (flora === 'desert-cactus') {
    for (let i = 0; i < 9; i++) {
      const cx = Math.round((rand() - 0.5) * 18);
      const cz = Math.round(-2 - rand() * 10);
      if (Math.hypot(cx, cz) < 3.4) continue;
      const sy = vox.getSurfaceY(cx, cz);
      if (sy !== null && sy >= 0) {
        vox.flora.push({
          x: cx,
          y: sy,
          z: cz,
          kind: 'cactus',
          color: '#3f7d2c',
          height: 1.5 + Math.floor(rand() * 2),
        });
      }
    }
  }

  if (flora === 'mushrooms' || flora === 'nether-roots' || flora === 'warped-roots') {
    const col =
      flora === 'nether-roots'
        ? '#dc2626'
        : flora === 'warped-roots'
        ? '#14b8a6'
        : '#ef4444';
    for (let i = 0; i < 24; i++) {
      const mx = Math.round((rand() - 0.5) * 18);
      const mz = Math.round((rand() - 0.5) * 18);
      if (Math.hypot(mx, mz) < 2.0) continue;
      const sy = vox.getSurfaceY(mx, mz);
      if (sy === null || (liquid !== 'none' && sy <= liquidY + 0.2)) continue;
      vox.flora.push({
        x: mx + (rand() - 0.5) * 0.4,
        y: sy,
        z: mz + (rand() - 0.5) * 0.4,
        kind: flora === 'mushrooms' ? 'mushroom' : 'root',
        color: col,
      });
    }
  }
}

// ============================================================================
// SKY DOME, SUN/MOON, CLOUDS, STARS & AMBIENT PARTICLES
// ============================================================================

function createSkyDome(palette: SkyPalette, sunDir: THREE.Vector3): {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
} {
  const uniforms: Record<string, THREE.IUniform> = {
    uZenith: { value: new THREE.Color(palette.zenith) },
    uMid: { value: new THREE.Color(palette.mid) },
    uHorizon: { value: new THREE.Color(palette.horizon) },
    uGround: { value: new THREE.Color(palette.ground) },
    uSunGlow: { value: new THREE.Color(palette.sunGlow) },
    uSunDir: { value: sunDir.clone().normalize() },
    uHasSunGlow: { value: palette.isMoon ? 0.28 : 0.62 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunGlow;
      uniform vec3 uSunDir;
      uniform float uHasSunGlow;
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = d.y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.26, h);
          float t2 = smoothstep(0.22, 0.85, h);
          col = mix(uHorizon, uMid, t1);
          col = mix(col, uZenith, t2);
        } else {
          col = mix(uHorizon, uGround, smoothstep(0.0, -0.35, h));
        }
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunGlow * pow(sunAmt, 14.0) * uHasSunGlow * 0.65;
        col += uSunGlow * pow(sunAmt, 4.0) * uHasSunGlow * 0.16;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const geo = new THREE.SphereGeometry(76, 28, 18);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

function createVoxelClouds(palette: SkyPalette, seed: number): {
  mesh: THREE.InstancedMesh;
  material: THREE.MeshLambertMaterial;
} {
  const rand = mulberry32(seed + 409);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshLambertMaterial({
    color: new THREE.Color(palette.cloudColor),
    transparent: true,
    opacity: Math.max(0.01, palette.cloudOpacity),
    fog: true,
    emissive: new THREE.Color(palette.cloudColor),
    emissiveIntensity: 0.32,
  });

  const blocks: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
  for (let i = 0; i < 20; i++) {
    const cx = (rand() - 0.5) * 86;
    const cz = (rand() - 0.5) * 86;
    const cy = 17.5 + (rand() - 0.5) * 3.5;
    const parts = 2 + Math.floor(rand() * 3);
    for (let p = 0; p < parts; p++) {
      blocks.push({
        x: cx + (rand() - 0.5) * 6,
        y: cy,
        z: cz + (rand() - 0.5) * 5,
        sx: 3.5 + rand() * 5.5,
        sy: 1.05,
        sz: 2.5 + rand() * 4.5,
      });
    }
  }

  const inst = new THREE.InstancedMesh(geo, mat, blocks.length);
  const dummy = new THREE.Object3D();
  blocks.forEach((b, idx) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;
  inst.receiveShadow = false;
  return { mesh: inst, material: mat };
}

function createStarfield(seed: number): THREE.Points {
  const rand = mulberry32(seed + 911);
  const count = 240;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.12 + rand() * 0.88);
    const r = 68;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.72,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    fog: false,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

// ============================================================================
// MAIN SCENE ENVIRONMENT BUILDER CLASS
// ============================================================================

interface AnimatedLight {
  light: THREE.PointLight;
  baseIntensity: number;
  phase: number;
  flicker: boolean;
}

interface ParticleSystemData {
  points: THREE.Points;
  basePositions: Float32Array;
  speeds: Float32Array;
  theme: ParticleTheme;
}

export class SceneEnvironmentBuilder {
  readonly group: THREE.Group;

  private worldGroup: THREE.Group | null = null;
  private skyUniforms: Record<string, THREE.IUniform> | null = null;
  private sunGroup: THREE.Group | null = null;
  private sunCoreMat: THREE.MeshBasicMaterial | null = null;
  private sunHaloMat: THREE.MeshBasicMaterial | null = null;
  private cloudsMesh: THREE.InstancedMesh | null = null;
  private cloudsMat: THREE.MeshLambertMaterial | null = null;
  private starsPoints: THREE.Points | null = null;
  private liquidTex: THREE.CanvasTexture | null = null;
  private hasPortalBlocks = false;
  private animatedLights: AnimatedLight[] = [];
  private crystals: THREE.Object3D[] = [];
  private particles: ParticleSystemData | null = null;

  private builtSceneId: string | null = null;
  private builtSkyMood: ConcreteSkyMood | null = null;
  private builtIndoor = false;
  private disposableGeos: THREE.BufferGeometry[] = [];
  private disposableMats: THREE.Material[] = [];
  private disposableInstanced: THREE.InstancedMesh[] = [];

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'SceneEnvironmentRoot';
  }

  /**
   * Builds (or updates) the 3D Minecraft voxel world matching `config`.
   * Returns Three.js `FogExp2`-ready `fogDensity` (0.0..0.042) alongside resolved
   * `fogColor`, `skyMood`, and `boundsRadius`.
   */
  public build(config: SceneEnvironmentConfig): BuiltSceneInfo {
    const preset = getScenePresetById(config.sceneId);
    const recipe = getSceneRecipe(preset.id);
    const resolvedMood: ConcreteSkyMood =
      config.skyMood === 'auto' ? preset.skyMood : config.skyMood;

    const palette = SKY_PALETTES[resolvedMood];

    // Full geometry rebuild only when switching scenario ID
    if (this.builtSceneId !== preset.id || !this.worldGroup) {
      this.clearCurrentWorld();
      this.buildFullWorld(recipe, palette, resolvedMood);
      this.builtSceneId = preset.id;
      this.builtSkyMood = resolvedMood;
      this.builtIndoor = recipe.indoor;
    } else if (this.builtSkyMood !== resolvedMood) {
      // Fast live sky mood update without rebuilding voxel geometry
      this.applySkyPalette(palette, resolvedMood);
      this.builtSkyMood = resolvedMood;
    }

    // Apply live visibility & scale toggles
    if (this.cloudsMesh) {
      this.cloudsMesh.visible =
        config.cloudsEnabled &&
        !this.builtIndoor &&
        resolvedMood !== 'nether' &&
        resolvedMood !== 'end';
    }
    if (this.sunGroup) {
      this.sunGroup.visible =
        config.sunVisible && !this.builtIndoor && resolvedMood !== 'nether';
    }
    if (this.starsPoints) {
      this.starsPoints.visible = !this.builtIndoor && palette.hasStars;
    }

    const scale = THREE.MathUtils.clamp(config.sceneScale || 1, 0.5, 2.0);
    this.group.scale.setScalar(scale);

    // Resolve fog color & Three.js FogExp2-ready density (UI 0..1 -> 0..0.042)
    const fogColor =
      config.skyMood !== 'auto' && config.fogColor === preset.fogColor
        ? palette.defaultFogColor
        : config.fogColor || preset.fogColor;
    const normalizedFog = THREE.MathUtils.clamp(config.fogDensity, 0, 1);
    const fogDensity = normalizedFog * 0.042;

    return {
      fogColor,
      fogDensity,
      skyMood: resolvedMood,
      boundsRadius: recipe.boundsRadius,
    };
  }

  /**
   * Subtle 60fps live environment animations:
   * drifting voxel clouds, shimmering water/lava, flickering lanterns/campfires,
   * spinning End crystals, pulsing portals, and drifting biome particles.
   */
  public update(dt: number, elapsed: number, config: SceneEnvironmentConfig): void {
    const safeDt = Math.min(dt, 0.05);

    // Gentle cloud drift
    if (this.cloudsMesh && this.cloudsMesh.visible && config.cloudsEnabled) {
      this.cloudsMesh.position.x = ((elapsed * 0.35) % 44) - 22;
    }

    // Water / lava shimmer scroll
    if (this.liquidTex && config.waterShimmer) {
      this.liquidTex.offset.x = (elapsed * 0.055) % 1;
      this.liquidTex.offset.y = (elapsed * 0.032) % 1;
    }

    // Pulsing Nether portal curtain
    if (this.hasPortalBlocks) {
      const portalAsset = BLOCK_MATERIAL_CACHE.get('portal');
      if (portalAsset) {
        portalAsset.material.emissiveIntensity = 1.05 + Math.sin(elapsed * 3.4) * 0.28;
      }
    }

    // Subtle lantern, campfire & lava light flicker
    for (const item of this.animatedLights) {
      if (item.flicker) {
        const pulse =
          1 +
          Math.sin(elapsed * 5.2 + item.phase) * 0.09 +
          Math.sin(elapsed * 11.7 + item.phase * 1.7) * 0.05;
        item.light.intensity = item.baseIntensity * pulse;
      }
    }

    // Spinning floating crystals (End Crystals / Amethyst / Arena Crystals)
    for (let i = 0; i < this.crystals.length; i++) {
      const c = this.crystals[i];
      c.rotation.y += safeDt * 1.35;
      c.rotation.x = Math.sin(elapsed * 1.6 + i) * 0.32;
      c.position.y = (c.userData.baseY as number) + Math.sin(elapsed * 2.4 + i * 1.1) * 0.14;
    }

    // Subtle twinkling stars
    if (this.starsPoints && this.starsPoints.visible) {
      const mat = this.starsPoints.material as THREE.PointsMaterial;
      mat.opacity = 0.72 + Math.sin(elapsed * 1.8) * 0.16;
    }

    // Ambient biome particles (fireflies, petals, snowflakes, embers, spores)
    if (this.particles) {
      const { points, basePositions, speeds, theme } = this.particles;
      const posAttr = points.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = speeds.length;
      for (let i = 0; i < count; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        const bz = basePositions[i * 3 + 2];
        const sp = speeds[i];
        if (theme === 'snowflakes' || theme === 'cherry-petals' || theme === 'autumn-leaves') {
          const drop = ((elapsed * sp * 1.1 + i * 0.7) % 9.0);
          arr[i * 3] = bx + Math.sin(elapsed * 1.2 + i) * 0.85;
          arr[i * 3 + 1] = Math.max(0.2, 8.8 - drop);
          arr[i * 3 + 2] = bz + Math.cos(elapsed * 0.9 + i) * 0.65;
        } else if (theme === 'embers') {
          const rise = (elapsed * sp * 1.35 + i * 0.6) % 7.5;
          arr[i * 3] = bx + Math.sin(elapsed * 2.2 + i) * 0.45;
          arr[i * 3 + 1] = 0.2 + rise;
          arr[i * 3 + 2] = bz + Math.cos(elapsed * 1.8 + i) * 0.45;
        } else {
          // Gentle bobbing fireflies / spores / end motes
          arr[i * 3] = bx + Math.sin(elapsed * sp + i) * 0.55;
          arr[i * 3 + 1] = by + Math.sin(elapsed * sp * 1.4 + i * 2.1) * 0.38;
          arr[i * 3 + 2] = bz + Math.cos(elapsed * sp * 0.9 + i) * 0.55;
        }
      }
      posAttr.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.clearCurrentWorld();
    this.builtSceneId = null;
    this.builtSkyMood = null;
  }

  // ==========================================================================
  // INTERNAL WORLD CONSTRUCTION
  // ==========================================================================

  private clearCurrentWorld(): void {
    if (this.worldGroup) {
      this.group.remove(this.worldGroup);
      this.worldGroup = null;
    }
    for (const inst of this.disposableInstanced) inst.dispose();
    for (const geo of this.disposableGeos) geo.dispose();
    for (const mat of this.disposableMats) mat.dispose();
    this.disposableInstanced = [];
    this.disposableGeos = [];
    this.disposableMats = [];
    this.skyUniforms = null;
    this.sunGroup = null;
    this.sunCoreMat = null;
    this.sunHaloMat = null;
    this.cloudsMesh = null;
    this.cloudsMat = null;
    this.starsPoints = null;
    this.liquidTex = null;
    this.hasPortalBlocks = false;
    this.animatedLights = [];
    this.crystals = [];
    this.particles = null;
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeos.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  private trackInstanced(inst: THREE.InstancedMesh): THREE.InstancedMesh {
    this.disposableInstanced.push(inst);
    return inst;
  }

  private applySkyPalette(palette: SkyPalette, _mood: ConcreteSkyMood): void {
    if (this.skyUniforms) {
      (this.skyUniforms.uZenith.value as THREE.Color).set(palette.zenith);
      (this.skyUniforms.uMid.value as THREE.Color).set(palette.mid);
      (this.skyUniforms.uHorizon.value as THREE.Color).set(palette.horizon);
      (this.skyUniforms.uGround.value as THREE.Color).set(palette.ground);
      (this.skyUniforms.uSunGlow.value as THREE.Color).set(palette.sunGlow);
      this.skyUniforms.uHasSunGlow.value = palette.isMoon ? 0.28 : 0.62;
    }
    if (this.sunCoreMat) {
      this.sunCoreMat.color.set(palette.sunColor);
    }
    if (this.sunHaloMat) {
      this.sunHaloMat.color.set(palette.sunGlow);
    }
    if (this.cloudsMat) {
      this.cloudsMat.color.set(palette.cloudColor);
      this.cloudsMat.emissive.set(palette.cloudColor);
      this.cloudsMat.opacity = Math.max(0.01, palette.cloudOpacity);
    }
  }

  private buildFullWorld(
    recipe: SceneRecipe,
    palette: SkyPalette,
    resolvedMood: ConcreteSkyMood
  ): void {
    const root = new THREE.Group();
    root.name = `World_${recipe.id}`;
    this.worldGroup = root;
    this.group.add(root);

    const rand = mulberry32(recipe.seed * 7919 + 13);

    // 1. Sky Dome + Sun/Moon + Clouds + Stars
    const az = THREE.MathUtils.degToRad(recipe.sunAzimuthDeg);
    const el = THREE.MathUtils.degToRad(recipe.sunElevationDeg);
    const sunDir = new THREE.Vector3(
      Math.cos(el) * Math.sin(az),
      Math.sin(el),
      Math.cos(el) * Math.cos(az)
    ).normalize();

    const { mesh: skyMesh, uniforms: skyUniforms } = createSkyDome(palette, sunDir);
    this.trackGeo(skyMesh.geometry);
    this.trackMat(skyMesh.material as THREE.Material);
    this.skyUniforms = skyUniforms;
    root.add(skyMesh);

    // Crisp Voxel Square Sun / Moon Disc
    const sunGroup = new THREE.Group();
    const sunPos = sunDir.clone().multiplyScalar(58);
    sunGroup.position.copy(sunPos);
    sunGroup.lookAt(0, 0, 0);

    const sunCoreGeo = this.trackGeo(new THREE.PlaneGeometry(7.2, 7.2));
    const sunCoreMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(palette.sunColor),
        fog: false,
        depthWrite: false,
      })
    );
    const sunHaloGeo = this.trackGeo(new THREE.PlaneGeometry(13.5, 13.5));
    const sunHaloMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(palette.sunGlow),
        transparent: true,
        opacity: 0.28,
        fog: false,
        depthWrite: false,
      })
    );
    const haloMesh = new THREE.Mesh(sunHaloGeo, sunHaloMat);
    haloMesh.position.z = -0.2;
    const coreMesh = new THREE.Mesh(sunCoreGeo, sunCoreMat);
    sunGroup.add(haloMesh, coreMesh);
    this.sunGroup = sunGroup;
    this.sunCoreMat = sunCoreMat;
    this.sunHaloMat = sunHaloMat;
    root.add(sunGroup);

    // Drifting Voxel Clouds
    const clouds = createVoxelClouds(palette, recipe.seed);
    this.trackGeo(clouds.mesh.geometry);
    this.trackMat(clouds.material);
    this.trackInstanced(clouds.mesh);
    this.cloudsMesh = clouds.mesh;
    this.cloudsMat = clouds.material;
    root.add(clouds.mesh);

    // Starfield
    const stars = createStarfield(recipe.seed);
    this.trackGeo(stars.geometry);
    this.trackMat(stars.material as THREE.Material);
    stars.visible = !recipe.indoor && palette.hasStars;
    this.starsPoints = stars;
    root.add(stars);

    // 2. Procedural Voxel Terrain, Structures, Trees & Flora
    const vox = new VoxelAccumulator();
    generateTerrain(vox, recipe, rand);
    buildStructure(vox, recipe, rand);
    populateTreesAndFlora(vox, recipe, rand);
    vox.enforceHeroSafety(recipe.platformBlock, recipe.subBlock, recipe.indoor);

    // 3. Build InstancedMeshes grouped by BlockId (with hidden-interior culling!)
    const buckets = new Map<BlockId, [number, number, number][]>();
    const isOpaque = (id: BlockId | undefined): boolean => Boolean(id && id !== 'portal');

    for (const [key, id] of vox.blocks.entries()) {
      const parts = key.split(',');
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      const z = Number(parts[2]);

      // Cull interior voxels completely surrounded on all 6 sides by opaque blocks
      if (
        isOpaque(id) &&
        isOpaque(vox.get(x + 1, y, z)) &&
        isOpaque(vox.get(x - 1, y, z)) &&
        isOpaque(vox.get(x, y + 1, z)) &&
        isOpaque(vox.get(x, y - 1, z)) &&
        isOpaque(vox.get(x, y, z + 1)) &&
        isOpaque(vox.get(x, y, z - 1))
      ) {
        continue;
      }

      let list = buckets.get(id);
      if (!list) {
        list = [];
        buckets.set(id, list);
      }
      list.push([x, y, z]);
    }

    const dummy = new THREE.Object3D();
    for (const [blockId, coords] of buckets.entries()) {
      if (coords.length === 0) continue;
      if (blockId === 'portal') this.hasPortalBlocks = true;
      const asset = getBlockMaterialAsset(blockId);
      const geo = asset.triFace ? getTriFaceBoxGeometry() : getUnitBoxGeometry();
      const inst = this.trackInstanced(new THREE.InstancedMesh(geo, asset.material, coords.length));
      inst.name = `Voxels_${blockId}`;
      for (let i = 0; i < coords.length; i++) {
        const [gx, gy, gz] = coords[i];
        // CRITICAL: top face of gy = 0 block lands at EXACTLY y = 0.0!
        dummy.position.set(gx, gy - 0.5, gz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = !asset.transparent;
      inst.receiveShadow = !asset.transparent;
      root.add(inst);
    }

    // 4. Horizon Distant Skirt (so 360° outdoor scenes never show a hard floating edge!)
    if (recipe.hasHorizonSkirt) {
      this.addHorizonSkirt(root, recipe, palette);
    }

    // 5. Shimmering Water / Glowing Lava Surface Plane
    if (recipe.liquid !== 'none') {
      const tex = getLiquidTexture(recipe.liquid);
      this.liquidTex = tex;
      const size = recipe.hasHorizonSkirt ? 120 : 36;
      const planeGeo = this.trackGeo(new THREE.PlaneGeometry(size, size));
      planeGeo.rotateX(-Math.PI / 2);

      const isLava = recipe.liquid === 'lava';
      const liquidMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: !isLava,
          opacity: isLava ? 1.0 : recipe.liquid === 'tropical-water' ? 0.78 : 0.82,
          roughness: isLava ? 0.5 : 0.14,
          metalness: isLava ? 0.05 : 0.18,
          emissive: isLava ? new THREE.Color('#ea580c') : new THREE.Color('#0c4a6e'),
          emissiveIntensity: isLava ? 0.92 : 0.14,
          depthWrite: isLava,
        })
      );
      const liqMesh = new THREE.Mesh(planeGeo, liquidMat);
      liqMesh.position.y = recipe.liquidY;
      liqMesh.receiveShadow = !isLava;
      root.add(liqMesh);
    }

    // 6. Voxel Props (Lanterns, Campfires, Torches, Waterfalls, Crystals, Beacons, Flora)
    this.buildProps(root, vox);

    // 7. Ambient Biome Particles
    if (recipe.particles !== 'none') {
      this.buildParticles(root, recipe.particles, recipe.seed, recipe.indoor);
    }

    // 8. Practical Scene PointLights (capped at max 3 for buttery WebGL performance!)
    const lightSpecs = recipe.pointLights.slice(0, 3);
    lightSpecs.forEach((spec, idx) => {
      const light = new THREE.PointLight(
        new THREE.Color(spec.color),
        spec.intensity,
        spec.distance,
        1.6
      );
      light.position.set(spec.x, spec.y, spec.z);
      light.castShadow = false;
      root.add(light);
      this.animatedLights.push({
        light,
        baseIntensity: spec.intensity,
        phase: idx * 2.1,
        flicker: Boolean(spec.flicker),
      });
    });

    // Ensure sky mood visibility states are synced immediately
    if (this.cloudsMesh) {
      this.cloudsMesh.visible =
        !recipe.indoor && resolvedMood !== 'nether' && resolvedMood !== 'end';
    }
  }

  private addHorizonSkirt(
    root: THREE.Group,
    recipe: SceneRecipe,
    _palette: SkyPalette
  ): void {
    const skirtColor =
      recipe.surfaceBlock === 'sand'
        ? '#c7b079'
        : recipe.surfaceBlock === 'snow' || recipe.surfaceBlock === 'snow-block'
        ? '#cbd9ea'
        : recipe.surfaceBlock === 'netherrack' ||
          recipe.surfaceBlock === 'crimson-nylium' ||
          recipe.surfaceBlock === 'nether-bricks'
        ? '#4c1814'
        : recipe.surfaceBlock === 'warped-nylium'
        ? '#144d4a'
        : recipe.surfaceBlock === 'grass-autumn'
        ? '#8f5926'
        : recipe.surfaceBlock === 'mycelium'
        ? '#5b5066'
        : recipe.surfaceBlock === 'basalt' || recipe.surfaceBlock === 'blackstone'
        ? '#2e2b33'
        : '#416b30';

    const skirtGeo = this.trackGeo(new THREE.RingGeometry(13.5, 64, 32, 3));
    skirtGeo.rotateX(-Math.PI / 2);
    const pos = skirtGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = Math.hypot(x, z);
      const hill =
        recipe.topology === 'ship-deck'
          ? -5.5
          : Math.max(-4.5, (d - 16) * 0.14 * Math.sin(x * 0.11 + recipe.seed) * Math.cos(z * 0.11) - 3.6);
      pos.setY(i, hill);
    }
    skirtGeo.computeVertexNormals();

    const skirtMat = this.trackMat(
      new THREE.MeshLambertMaterial({
        color: new THREE.Color(skirtColor),
        fog: true,
      })
    );
    const mesh = new THREE.Mesh(skirtGeo, skirtMat);
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    root.add(mesh);
  }

  private buildProps(root: THREE.Group, vox: VoxelAccumulator): void {
    const propsGroup = new THREE.Group();
    propsGroup.name = 'VoxelProps';
    root.add(propsGroup);

    // 1. Hanging / Post Voxel Lanterns
    for (const l of vox.lanterns) {
      const g = new THREE.Group();
      const ironMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.6 })
      );
      const glowHex = l.soul ? '#22d3ee' : '#ffbe42';
      const coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: glowHex,
          emissive: new THREE.Color(glowHex),
          emissiveIntensity: 1.8,
          roughness: 0.25,
        })
      );

      let lanternY = l.y;
      if (l.hanging && l.postHeight) {
        const postMat = this.trackMat(
          new THREE.MeshStandardMaterial({ color: '#6b4c2d', roughness: 0.88 })
        );
        const postGeo = this.trackGeo(new THREE.BoxGeometry(0.24, l.postHeight, 0.24));
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(l.x, l.y + l.postHeight * 0.5, l.z);
        post.castShadow = true;
        g.add(post);

        const armDir = l.x >= 0 ? -1 : 1;
        const armGeo = this.trackGeo(new THREE.BoxGeometry(0.75, 0.2, 0.2));
        const arm = new THREE.Mesh(armGeo, postMat);
        arm.position.set(l.x + armDir * 0.3, l.y + l.postHeight - 0.1, l.z);
        g.add(arm);

        const chainGeo = this.trackGeo(new THREE.BoxGeometry(0.08, 0.32, 0.08));
        const chain = new THREE.Mesh(chainGeo, ironMat);
        chain.position.set(l.x + armDir * 0.55, l.y + l.postHeight - 0.34, l.z);
        g.add(chain);

        lanternY = l.y + l.postHeight - 0.65;
        const body = this.createLanternBody(ironMat, coreMat);
        body.position.set(l.x + armDir * 0.55, lanternY, l.z);
        g.add(body);
      } else {
        const body = this.createLanternBody(ironMat, coreMat);
        body.position.set(l.x, l.y, l.z);
        g.add(body);
      }
      propsGroup.add(g);
    }

    // 2. Crackling Voxel Campfires
    for (const c of vox.campfires) {
      const logMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.9 })
      );
      const fireMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fb923c',
          emissive: new THREE.Color('#ff6a1a'),
          emissiveIntensity: 1.9,
          roughness: 0.3,
        })
      );
      const innerFireMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fef08a',
          emissive: new THREE.Color('#facc15'),
          emissiveIntensity: 2.2,
          roughness: 0.2,
        })
      );
      const logGeo = this.trackGeo(new THREE.BoxGeometry(0.95, 0.22, 0.24));
      for (let i = 0; i < 4; i++) {
        const log = new THREE.Mesh(logGeo, logMat);
        const angle = (i * Math.PI) / 2;
        log.position.set(c.x + Math.cos(angle) * 0.18, c.y + 0.11 + (i % 2) * 0.16, c.z + Math.sin(angle) * 0.18);
        log.rotation.y = angle + Math.PI / 4;
        log.castShadow = true;
        propsGroup.add(log);
      }
      const flame1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 0.62, 0.45)), fireMat);
      flame1.position.set(c.x, c.y + 0.46, c.z);
      flame1.rotation.y = Math.PI / 4;
      const flame2 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.26, 0.42, 0.26)), innerFireMat);
      flame2.position.set(c.x, c.y + 0.38, c.z);
      propsGroup.add(flame1, flame2);
    }

    // 3. Wall / Standing Torches
    if (vox.torches.length > 0) {
      const stickGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.62, 0.14));
      const stickMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#7c5530', roughness: 0.9 }));
      const headGeo = this.trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.18));
      for (const t of vox.torches) {
        const stick = new THREE.Mesh(stickGeo, stickMat);
        stick.position.set(t.x, t.y, t.z);
        const glowHex = t.soul ? '#22d3ee' : '#ff9e38';
        const headMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: glowHex,
            emissive: new THREE.Color(glowHex),
            emissiveIntensity: 2.0,
          })
        );
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.set(t.x, t.y + 0.36, t.z);
        propsGroup.add(stick, head);
      }
    }

    // 4. Spinning End / Arcane Crystals
    for (const cr of vox.crystals) {
      const outerGeo = this.trackGeo(new THREE.BoxGeometry(0.75, 0.75, 0.75));
      const outerMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: cr.color,
          emissive: new THREE.Color(cr.color),
          emissiveIntensity: 1.2,
          transparent: true,
          opacity: 0.78,
          roughness: 0.15,
        })
      );
      const mesh = new THREE.Mesh(outerGeo, outerMat);
      mesh.position.set(cr.x, cr.y, cr.z);
      mesh.userData.baseY = cr.y;
      propsGroup.add(mesh);
      this.crystals.push(mesh);
    }

    // 5. Cascading Voxel Waterfalls
    for (const wf of vox.waterfalls) {
      const h = Math.max(1, wf.yTop - wf.yBottom);
      const geo = this.trackGeo(new THREE.BoxGeometry(wf.width, h, 0.45));
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: getLiquidTexture('tropical-water'),
          transparent: true,
          opacity: 0.8,
          roughness: 0.18,
          emissive: new THREE.Color('#38bdf8'),
          emissiveIntensity: 0.22,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(wf.x, wf.yBottom + h * 0.5, wf.z);
      propsGroup.add(mesh);
    }

    // 6. Skyward Minecraft Beacon Beams
    for (const bc of vox.beacons) {
      const beamGeo = this.trackGeo(new THREE.BoxGeometry(0.42, 42, 0.42));
      const beamMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(bc.color),
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        })
      );
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(bc.x, bc.y + 21, bc.z);
      propsGroup.add(beam);
    }

    // 7. Instanced Biome Flora (Wildflowers, Lily Pads, Sugarcane Reeds, Vines, Cacti, Mushrooms)
    this.buildFloraInstances(propsGroup, vox.flora);
  }

  private createLanternBody(
    ironMat: THREE.MeshStandardMaterial,
    coreMat: THREE.MeshStandardMaterial
  ): THREE.Group {
    const g = new THREE.Group();
    const capGeo = this.trackGeo(new THREE.BoxGeometry(0.38, 0.1, 0.38));
    const topCap = new THREE.Mesh(capGeo, ironMat);
    topCap.position.y = 0.24;
    const botCap = new THREE.Mesh(capGeo, ironMat);
    botCap.position.y = -0.22;
    const core = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.3, 0.4, 0.3)), coreMat);
    g.add(topCap, botCap, core);
    return g;
  }

  private buildFloraInstances(parent: THREE.Group, items: FloraItem[]): void {
    if (items.length === 0) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // Lily pads (flat crisp green pads on pond water!)
    const lilies = items.filter((f) => f.kind === 'lily');
    if (lilies.length > 0) {
      const geo = this.trackGeo(new THREE.BoxGeometry(0.76, 0.05, 0.76));
      const mat = this.trackMat(new THREE.MeshStandardMaterial({ roughness: 0.75 }));
      const inst = this.trackInstanced(new THREE.InstancedMesh(geo, mat, lilies.length));
      lilies.forEach((f, idx) => {
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(0, ((idx * 1.7) % 4) * (Math.PI / 2), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        inst.setColorAt(idx, color.set(f.color));
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.receiveShadow = true;
      parent.add(inst);
    }

    // Sugarcane / Reeds & Hanging Vines
    const stalks = items.filter((f) => f.kind === 'reed' || f.kind === 'vine');
    if (stalks.length > 0) {
      const geo = this.trackGeo(new THREE.BoxGeometry(0.18, 1, 0.18));
      const mat = this.trackMat(new THREE.MeshStandardMaterial({ roughness: 0.85 }));
      const inst = this.trackInstanced(new THREE.InstancedMesh(geo, mat, stalks.length));
      stalks.forEach((f, idx) => {
        const h = f.height ?? 1.8;
        const cy = f.kind === 'vine' ? f.y - h * 0.5 : f.y + h * 0.5;
        dummy.position.set(f.x, cy, f.z);
        dummy.rotation.set(0, idx * 0.4, 0);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        inst.setColorAt(idx, color.set(f.color));
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.castShadow = true;
      parent.add(inst);
    }

    // Wildflowers, Mushrooms & Nether Roots (stems + colorful blooms!)
    const blooms = items.filter((f) => f.kind === 'flower' || f.kind === 'mushroom' || f.kind === 'root');
    if (blooms.length > 0) {
      const stemGeo = this.trackGeo(new THREE.BoxGeometry(0.1, 0.34, 0.1));
      const stemMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#3f7d2b', roughness: 0.9 }));
      const stemInst = this.trackInstanced(new THREE.InstancedMesh(stemGeo, stemMat, blooms.length));

      const topGeo = this.trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.24));
      const topMat = this.trackMat(new THREE.MeshStandardMaterial({ roughness: 0.78 }));
      const topInst = this.trackInstanced(new THREE.InstancedMesh(topGeo, topMat, blooms.length));

      blooms.forEach((f, idx) => {
        dummy.position.set(f.x, f.y + 0.17, f.z);
        dummy.rotation.set(0, idx * 0.7, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        stemInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(f.x, f.y + 0.36, f.z);
        dummy.updateMatrix();
        topInst.setMatrixAt(idx, dummy.matrix);
        topInst.setColorAt(idx, color.set(f.color));
      });
      stemInst.instanceMatrix.needsUpdate = true;
      topInst.instanceMatrix.needsUpdate = true;
      if (topInst.instanceColor) topInst.instanceColor.needsUpdate = true;
      parent.add(stemInst, topInst);
    }

    // Desert Cacti
    const cacti = items.filter((f) => f.kind === 'cactus');
    if (cacti.length > 0) {
      const geo = this.trackGeo(new THREE.BoxGeometry(0.78, 1, 0.78));
      const mat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#3c7a2a', roughness: 0.85 }));
      const inst = this.trackInstanced(new THREE.InstancedMesh(geo, mat, cacti.length));
      cacti.forEach((f, idx) => {
        const h = f.height ?? 2;
        dummy.position.set(f.x, f.y + h * 0.5, f.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = true;
      inst.receiveShadow = true;
      parent.add(inst);
    }
  }

  private buildParticles(
    root: THREE.Group,
    theme: Exclude<ParticleTheme, 'none'>,
    seed: number,
    indoor: boolean
  ): void {
    const rand = mulberry32(seed + 1337);
    const count = 64;
    const positions = new Float32Array(count * 3);
    const basePositions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const spread = indoor ? 12 : 20;

    for (let i = 0; i < count; i++) {
      const x = (rand() - 0.5) * spread;
      const y = 0.5 + rand() * (indoor ? 4.5 : 7.5);
      const z = (rand() - 0.5) * spread - 2.0;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;
      speeds[i] = 0.55 + rand() * 0.9;
    }

    const themeVisuals: Record<Exclude<ParticleTheme, 'none'>, { color: string; size: number; opacity: number }> = {
      fireflies: { color: '#fef08a', size: 0.16, opacity: 0.88 },
      'cherry-petals': { color: '#fbcfe8', size: 0.22, opacity: 0.92 },
      snowflakes: { color: '#f8fafc', size: 0.18, opacity: 0.9 },
      embers: { color: '#fb923c', size: 0.18, opacity: 0.95 },
      'warped-spores': { color: '#2dd4bf', size: 0.18, opacity: 0.85 },
      'end-motes': { color: '#e879f9', size: 0.18, opacity: 0.88 },
      'sculk-motes': { color: '#22d3ee', size: 0.18, opacity: 0.88 },
      'autumn-leaves': { color: '#f97316', size: 0.24, opacity: 0.92 },
      'mist-wisps': { color: '#cbd5e1', size: 0.28, opacity: 0.45 },
    };

    const vis = themeVisuals[theme];
    const geo = this.trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = this.trackMat(
      new THREE.PointsMaterial({
        color: new THREE.Color(vis.color),
        size: vis.size,
        sizeAttenuation: true,
        transparent: true,
        opacity: vis.opacity,
        depthWrite: false,
      })
    );
    const points = new THREE.Points(geo, mat);
    points.name = `Particles_${theme}`;
    root.add(points);
    this.particles = { points, basePositions, speeds, theme };
  }
}
