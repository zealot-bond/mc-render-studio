import * as THREE from 'three';
import type {
  CompanionConfig,
  CompanionMeta,
  CompanionPlacement,
  CompanionType,
} from '../types/studio';

/** 1 Minecraft pixel = 1/16 world unit (matches minecraftRig.ts). */
const PX = 1 / 16;

// ============================================================================
// Public Catalog & Placement Definitions (10 Authentic Minecraft Companions)
// ============================================================================

export const COMPANION_CATALOG: CompanionMeta[] = [
  {
    type: 'parrot',
    name: 'Parrot',
    defaultVariant: 'red',
    defaultPlacement: 'left-shoulder',
    variants: [
      { id: 'red', name: 'Scarlet Macaw', swatch: '#dc2626' },
      { id: 'blue', name: 'Hyacinth', swatch: '#2563eb' },
      { id: 'green', name: 'Emerald', swatch: '#16a34a' },
      { id: 'cyan', name: 'Teal', swatch: '#06b6d4' },
      { id: 'gray', name: 'Cockatiel', swatch: '#9ca3af' },
    ],
  },
  {
    type: 'wolf',
    name: 'Wolf',
    defaultVariant: 'classic',
    defaultPlacement: 'right-ground',
    variants: [
      { id: 'classic', name: 'Red Collar', swatch: '#d6d3d1' },
      { id: 'snow', name: 'Snow (Blue Collar)', swatch: '#f1f5f9' },
      { id: 'woods', name: 'Woods (Gold Collar)', swatch: '#926344' },
      { id: 'black', name: 'Black (Amber Collar)', swatch: '#374151' },
    ],
  },
  {
    type: 'cat',
    name: 'Cat',
    defaultVariant: 'tabby',
    defaultPlacement: 'lap',
    variants: [
      { id: 'tabby', name: 'Orange Tabby', swatch: '#f59e0b' },
      { id: 'tuxedo', name: 'Tuxedo', swatch: '#1f2937' },
      { id: 'calico', name: 'Calico', swatch: '#fb923c' },
      { id: 'ragdoll', name: 'Siamese / Ragdoll', swatch: '#efe7da' },
      { id: 'all-black', name: 'Witch Cat', swatch: '#18181b' },
    ],
  },
  {
    type: 'fox',
    name: 'Fox',
    defaultVariant: 'red',
    defaultPlacement: 'lap',
    variants: [
      { id: 'red', name: 'Red Fox', swatch: '#ea580c' },
      { id: 'snow', name: 'Arctic Snow Fox', swatch: '#f1f5f9' },
    ],
  },
  {
    type: 'axolotl',
    name: 'Axolotl',
    defaultVariant: 'lucy',
    defaultPlacement: 'hover-right',
    variants: [
      { id: 'lucy', name: 'Pink Lucy', swatch: '#f472b6' },
      { id: 'gold', name: 'Golden', swatch: '#facc15' },
      { id: 'cyan', name: 'Cyan', swatch: '#67e8f9' },
      { id: 'blue', name: 'Rare Blue', swatch: '#6366f1' },
    ],
  },
  {
    type: 'allay',
    name: 'Allay',
    defaultVariant: 'classic',
    defaultPlacement: 'hover-right',
    variants: [
      { id: 'classic', name: 'Ethereal Cyan', swatch: '#38bdf8' },
      { id: 'gold', name: 'Golden Spirit', swatch: '#fbbf24' },
    ],
  },
  {
    type: 'bee',
    name: 'Bee',
    defaultVariant: 'happy',
    defaultPlacement: 'hover-left',
    variants: [
      { id: 'happy', name: 'Classic Bee', swatch: '#facc15' },
      { id: 'pollen', name: 'Pollen-Dusted', swatch: '#fde047' },
    ],
  },
  {
    type: 'creeper',
    name: 'Creeper',
    defaultVariant: 'classic',
    defaultPlacement: 'behind',
    variants: [
      { id: 'classic', name: 'Classic Green', swatch: '#22c55e' },
      { id: 'charged', name: 'Charged Electric', swatch: '#38bdf8' },
    ],
  },
  {
    type: 'slime',
    name: 'Slime',
    defaultVariant: 'emerald',
    defaultPlacement: 'left-ground',
    variants: [
      { id: 'emerald', name: 'Classic Slime', swatch: '#4ade80' },
      { id: 'magma', name: 'Magma Cube', swatch: '#f97316' },
    ],
  },
  {
    type: 'pig',
    name: 'Pig',
    defaultVariant: 'classic',
    defaultPlacement: 'right-ground',
    variants: [
      { id: 'classic', name: 'Pink Pig', swatch: '#f9a8d4' },
      { id: 'muddy', name: 'Muddy Pig', swatch: '#b45309' },
    ],
  },
];

export const COMPANION_PLACEMENTS: { id: CompanionPlacement; label: string }[] = [
  { id: 'left-shoulder', label: 'Left Shoulder' },
  { id: 'right-shoulder', label: 'Right Shoulder' },
  { id: 'head', label: 'Top of Head' },
  { id: 'lap', label: 'Curled on Lap' },
  { id: 'left-ground', label: 'Left Ground' },
  { id: 'right-ground', label: 'Right Ground' },
  { id: 'hover-left', label: 'Hover Left' },
  { id: 'hover-right', label: 'Hover Right' },
  { id: 'behind', label: 'Behind Player' },
];

const COMPANION_META_MAP = new Map<Exclude<CompanionType, 'none'>, CompanionMeta>(
  COMPANION_CATALOG.map((c) => [c.type, c])
);

export function getCompanionMeta(type: CompanionType): CompanionMeta | undefined {
  if (!type || type === 'none') return undefined;
  return COMPANION_META_MAP.get(type);
}

// ============================================================================
// Internal Helpers: Nearest-Neighbor Pixel Textures & Voxel Primitives
// ============================================================================

interface CompanionAnimRig {
  mobType: Exclude<CompanionType, 'none'>;
  bodyRoot: THREE.Group;
  head?: THREE.Object3D;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  tail?: THREE.Object3D;
  tailTip?: THREE.Object3D;
  gills?: THREE.Object3D[];
  magmaSlices?: THREE.Object3D[];
  chargeShell?: THREE.Mesh;
  pointLight?: THREE.PointLight;
  baseLightIntensity?: number;
  baseBodyY: number;
  baseWingZ?: number;
  isCurled?: boolean;
  isHover?: boolean;
}

function isPerchedPlacement(p: CompanionPlacement): boolean {
  return p === 'left-shoulder' || p === 'right-shoulder' || p === 'head';
}

function isHoverPlacement(p: CompanionPlacement): boolean {
  return p === 'hover-left' || p === 'hover-right';
}

function isGroundPlacement(p: CompanionPlacement): boolean {
  return p === 'left-ground' || p === 'right-ground';
}

function seededRand(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 43.123) * 43758.5453;
  return n - Math.floor(n);
}

function makePixelTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function stdMat(
  color: string | number,
  opts?: {
    map?: THREE.Texture | null;
    roughness?: number;
    metalness?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    depthWrite?: boolean;
    side?: THREE.Side;
    blending?: THREE.Blending;
    polygonOffset?: boolean;
  }
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: opts?.map ? 0xffffff : color,
    map: opts?.map ?? null,
    roughness: opts?.roughness ?? 0.72,
    metalness: opts?.metalness ?? 0.04,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    depthWrite: opts?.depthWrite ?? !(opts?.transparent ?? false),
    side: opts?.side ?? THREE.FrontSide,
    blending: opts?.blending ?? THREE.NormalBlending,
  });
  if (opts?.emissive !== undefined) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 1.0;
  }
  if (opts?.polygonOffset) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -2;
  }
  return m;
}

function boxMesh(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material | THREE.Material[],
  pos?: [number, number, number],
  rot?: [number, number, number],
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

function mottledTex(palette: string[], seed: number, size = 8): THREE.CanvasTexture | null {
  return makePixelTexture(size, size, (ctx, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const r = seededRand(x, y, seed);
        ctx.fillStyle = palette[Math.floor(r * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

// ============================================================================
// 1. PARROT (5 variants: red, blue, green, cyan, gray)
// ============================================================================

interface ParrotPalette {
  body: string;
  belly: string;
  wingTop: string;
  wingMid: string;
  wingTip: string;
  crest: string;
  cheek: string;
  tail: string;
  beak: string;
}

const PARROT_PALETTES: Record<string, ParrotPalette> = {
  red: {
    body: '#dc2626',
    belly: '#ef4444',
    wingTop: '#facc15',
    wingMid: '#2563eb',
    wingTip: '#1d4ed8',
    crest: '#dc2626',
    cheek: '#f8fafc',
    tail: '#2563eb',
    beak: '#334155',
  },
  blue: {
    body: '#2563eb',
    belly: '#3b82f6',
    wingTop: '#1d4ed8',
    wingMid: '#facc15',
    wingTip: '#1e3a8a',
    crest: '#1d4ed8',
    cheek: '#fef08a',
    tail: '#1d4ed8',
    beak: '#1e293b',
  },
  green: {
    body: '#16a34a',
    belly: '#22c55e',
    wingTop: '#15803d',
    wingMid: '#facc15',
    wingTip: '#166534',
    crest: '#15803d',
    cheek: '#dcfce7',
    tail: '#15803d',
    beak: '#334155',
  },
  cyan: {
    body: '#06b6d4',
    belly: '#22d3ee',
    wingTop: '#0891b2',
    wingMid: '#facc15',
    wingTip: '#155e75',
    crest: '#0891b2',
    cheek: '#ecfeff',
    tail: '#0891b2',
    beak: '#334155',
  },
  gray: {
    body: '#9ca3af',
    belly: '#d1d5db',
    wingTop: '#6b7280',
    wingMid: '#f8fafc',
    wingTip: '#4b5563',
    crest: '#facc15',
    cheek: '#fb923c',
    tail: '#6b7280',
    beak: '#475569',
  },
};

function buildParrot(variant: string, placement: CompanionPlacement): THREE.Group {
  const pal = PARROT_PALETTES[variant] ?? PARROT_PALETTES.red;
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  const flying = isHoverPlacement(placement);

  const bodyMat = stdMat(pal.body);
  const bellyMat = stdMat(pal.belly);
  const beakMat = stdMat(pal.beak, { roughness: 0.45 });
  const crestMat = stdMat(pal.crest);
  const tailMat = stdMat(pal.tail);
  const footMat = stdMat('#475569', { roughness: 0.8 });

  // Head texture with authentic cheek patches & dark round pixel eyes
  const headSideTex = makePixelTexture(8, 8, (ctx) => {
    ctx.fillStyle = pal.body;
    ctx.fillRect(0, 0, 8, 8);
    ctx.fillStyle = pal.cheek;
    ctx.fillRect(2, 2, 4, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 3, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(5, 3, 1, 1);
  });
  const headFrontTex = makePixelTexture(8, 8, (ctx) => {
    ctx.fillStyle = pal.body;
    ctx.fillRect(0, 0, 8, 8);
    ctx.fillStyle = pal.cheek;
    ctx.fillRect(0, 2, 2, 4);
    ctx.fillRect(6, 2, 2, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(1, 3, 1, 2);
    ctx.fillRect(6, 3, 1, 2);
  });

  // Wing texture with layered feather color bands
  const wingTex = makePixelTexture(4, 8, (ctx) => {
    ctx.fillStyle = pal.wingTop;
    ctx.fillRect(0, 0, 4, 3);
    ctx.fillStyle = pal.wingMid;
    ctx.fillRect(0, 3, 4, 3);
    ctx.fillStyle = pal.wingTip;
    ctx.fillRect(0, 6, 4, 2);
  });
  const wingMat = stdMat(pal.wingMid, { map: wingTex });

  // Feet resting flush on y = 0 when perched/grounded/lap
  const legH = 1.6 * PX;
  if (!flying) {
    for (const sx of [-0.95 * PX, 0.95 * PX]) {
      bodyRoot.add(boxMesh(0.7 * PX, legH, 0.7 * PX, footMat, [sx, legH / 2, 0]));
      bodyRoot.add(boxMesh(1.1 * PX, 0.45 * PX, 1.5 * PX, footMat, [sx, 0.225 * PX, 0.4 * PX]));
    }
  } else {
    // Tucked claws in flight
    for (const sx of [-0.85 * PX, 0.85 * PX]) {
      bodyRoot.add(boxMesh(0.7 * PX, 1.1 * PX, 0.9 * PX, footMat, [sx, 1.1 * PX, -0.4 * PX], [0.5, 0, 0]));
    }
  }

  // Torso (3 x 5.2 x 3 px), tilted gracefully
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, legH + 2.3 * PX, 0);
  torsoPivot.rotation.x = flying ? 0.48 : 0.22;
  bodyRoot.add(torsoPivot);

  const torsoMats = [bodyMat, bodyMat, bodyMat, bellyMat, bellyMat, bodyMat];
  torsoPivot.add(boxMesh(3.2 * PX, 5.2 * PX, 3.0 * PX, torsoMats, [0, 0, 0]));

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 2.5 * PX, 0.4 * PX);
  headPivot.rotation.x = flying ? -0.36 : -0.22;
  torsoPivot.add(headPivot);

  const headSideMat = stdMat(pal.body, { map: headSideTex });
  const headFrontMat = stdMat(pal.body, { map: headFrontTex });
  headPivot.add(
    boxMesh(
      2.6 * PX,
      2.8 * PX,
      2.8 * PX,
      [headSideMat, headSideMat, bodyMat, bodyMat, headFrontMat, bodyMat],
      [0, 1.35 * PX, 0]
    )
  );

  // Curved 2-part parrot beak
  headPivot.add(boxMesh(1.3 * PX, 1.3 * PX, 1.3 * PX, beakMat, [0, 1.25 * PX, 1.85 * PX]));
  headPivot.add(boxMesh(1.0 * PX, 1.1 * PX, 0.85 * PX, beakMat, [0, 0.65 * PX, 2.15 * PX]));

  // Iconic feathered crest plume rising from top of head
  headPivot.add(boxMesh(0.55 * PX, 2.2 * PX, 2.2 * PX, crestMat, [0, 3.35 * PX, -0.25 * PX], [-0.28, 0, 0]));
  headPivot.add(boxMesh(0.5 * PX, 1.5 * PX, 1.2 * PX, stdMat(pal.wingTop), [0, 3.5 * PX, -0.9 * PX], [-0.45, 0, 0]));

  // Left & Right wings (spread in flight, folded neatly when perched)
  const leftWing = new THREE.Group();
  leftWing.position.set(1.7 * PX, 1.6 * PX, -0.1 * PX);
  const rightWing = new THREE.Group();
  rightWing.position.set(-1.7 * PX, 1.6 * PX, -0.1 * PX);

  leftWing.add(boxMesh(0.75 * PX, 4.4 * PX, 2.7 * PX, wingMat, [0.32 * PX, -2.0 * PX, 0]));
  rightWing.add(boxMesh(0.75 * PX, 4.4 * PX, 2.7 * PX, wingMat, [-0.32 * PX, -2.0 * PX, 0]));

  const baseWingZ = flying ? 1.28 : 0.06;
  leftWing.rotation.z = baseWingZ;
  rightWing.rotation.z = -baseWingZ;
  torsoPivot.add(leftWing, rightWing);

  // Tail feathers (angled cleanly backward above y = 0 so claws sit flush on shoulder/ground)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -1.5 * PX, -1.25 * PX);
  tailPivot.rotation.x = 0.88;
  tailPivot.add(boxMesh(2.2 * PX, 2.8 * PX, 0.7 * PX, tailMat, [0, -1.3 * PX, 0]));
  torsoPivot.add(tailPivot);

  const baseBodyY = flying ? -0.26 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  // Placement scale adaptation
  const pScale = isPerchedPlacement(placement)
    ? 0.92
    : placement === 'lap'
      ? 0.95
      : isGroundPlacement(placement) || placement === 'behind'
        ? 1.16
        : 1.02;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'parrot',
    bodyRoot,
    head: headPivot,
    leftWing,
    rightWing,
    tail: tailPivot,
    baseBodyY,
    baseWingZ,
    isHover: flying,
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 2. WOLF (4 variants: classic, snow, woods, black)
// ============================================================================

interface WolfPalette {
  fur: string;
  furDark: string;
  belly: string;
  snout: string;
  collar: string;
}

const WOLF_PALETTES: Record<string, WolfPalette> = {
  classic: { fur: '#d6d3d1', furDark: '#a8a29e', belly: '#f5f5f4', snout: '#e7e5e4', collar: '#dc2626' },
  snow: { fur: '#f1f5f9', furDark: '#cbd5e1', belly: '#ffffff', snout: '#f8fafc', collar: '#3b82f6' },
  woods: { fur: '#9a6845', furDark: '#6b4226', belly: '#d6b492', snout: '#c0906c', collar: '#eab308' },
  black: { fur: '#374151', furDark: '#1f2937', belly: '#6b7280', snout: '#4b5563', collar: '#f59e0b' },
};

function buildWolf(variant: string, placement: CompanionPlacement): THREE.Group {
  const pal = WOLF_PALETTES[variant] ?? WOLF_PALETTES.classic;
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();

  const sitting =
    placement === 'lap' ||
    isGroundPlacement(placement) ||
    isPerchedPlacement(placement);

  const furTex = mottledTex([pal.fur, pal.fur, pal.furDark, pal.belly], 19, 8);
  const furMat = stdMat(pal.fur, { map: furTex });
  const darkMat = stdMat(pal.furDark);
  const bellyMat = stdMat(pal.belly);
  const snoutMat = stdMat(pal.snout);
  const noseMat = stdMat('#18181b', { roughness: 0.35 });
  const collarMat = stdMat(pal.collar, { roughness: 0.45 });
  const tagMat = stdMat('#facc15', { roughness: 0.25, metalness: 0.7 });

  const faceTex = makePixelTexture(8, 8, (ctx) => {
    ctx.fillStyle = pal.fur;
    ctx.fillRect(0, 0, 8, 8);
    ctx.fillStyle = pal.furDark;
    ctx.fillRect(0, 0, 8, 2);
    // Expressive loyal wolf eyes (white sclera + dark iris)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, 3, 2, 2);
    ctx.fillRect(5, 3, 2, 2);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(2, 3, 1, 2);
    ctx.fillRect(5, 3, 1, 2);
    // Light muzzle rim
    ctx.fillStyle = pal.belly;
    ctx.fillRect(2, 5, 4, 3);
  });
  const faceMat = stdMat(pal.fur, { map: faceTex });

  // Head assembly
  const headPivot = new THREE.Group();
  headPivot.add(
    boxMesh(6 * PX, 6 * PX, 6 * PX, [furMat, furMat, darkMat, bellyMat, faceMat, furMat], [0, 0, 0])
  );
  // Protruding snout + black nose tip
  headPivot.add(boxMesh(3 * PX, 2.8 * PX, 3.6 * PX, snoutMat, [0, -1.4 * PX, 4.4 * PX]));
  headPivot.add(boxMesh(1.5 * PX, 1.1 * PX, 0.8 * PX, noseMat, [0, -0.6 * PX, 6.2 * PX]));
  // Perky triangular voxel ears
  headPivot.add(boxMesh(2 * PX, 2.2 * PX, 1.1 * PX, darkMat, [-2.0 * PX, 3.9 * PX, 0.4 * PX]));
  headPivot.add(boxMesh(2 * PX, 2.2 * PX, 1.1 * PX, darkMat, [2.0 * PX, 3.9 * PX, 0.4 * PX]));

  // Bushy wagging tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.add(boxMesh(2.1 * PX, 7.2 * PX, 2.1 * PX, furMat, [0, -3.2 * PX, 0]));
  tailPivot.add(boxMesh(1.9 * PX, 2.0 * PX, 1.9 * PX, bellyMat, [0, -6.4 * PX, 0]));

  if (sitting) {
    // Classic adorable sitting Minecraft Wolf resting cleanly on y = 0!
    // Front legs straight down on y = 0 (height = 8*PX -> center y = 4*PX)
    bodyRoot.add(boxMesh(2 * PX, 8 * PX, 2 * PX, furMat, [-1.8 * PX, 4 * PX, 2.6 * PX]));
    bodyRoot.add(boxMesh(2 * PX, 8 * PX, 2 * PX, furMat, [1.8 * PX, 4 * PX, 2.6 * PX]));

    // Hind legs tucked horizontally forward flush on y = 0 (thickness 2*PX -> center y = 1*PX)
    bodyRoot.add(boxMesh(2 * PX, 2 * PX, 6.4 * PX, furMat, [-2.2 * PX, 1.0 * PX, -1.8 * PX]));
    bodyRoot.add(boxMesh(2 * PX, 2 * PX, 6.4 * PX, furMat, [2.2 * PX, 1.0 * PX, -1.8 * PX]));

    // Sloped torso pitched up sitting on haunches
    bodyRoot.add(boxMesh(6 * PX, 6 * PX, 8.5 * PX, furMat, [0, 5.4 * PX, -1.8 * PX], [-0.58, 0, 0]));
    // Fluffy neck mane / ruff
    bodyRoot.add(boxMesh(7.6 * PX, 6.2 * PX, 5.5 * PX, furMat, [0, 8.8 * PX, 1.6 * PX], [-0.2, 0, 0]));
    // Colored tamed collar + golden dog tag
    bodyRoot.add(boxMesh(6.5 * PX, 1.6 * PX, 6.5 * PX, collarMat, [0, 10.3 * PX, 2.9 * PX], [0.22, 0, 0]));
    bodyRoot.add(boxMesh(1.1 * PX, 1.3 * PX, 0.6 * PX, tagMat, [0, 9.3 * PX, 6.1 * PX]));

    headPivot.position.set(0, 11.9 * PX, 4.3 * PX);
    headPivot.rotation.x = -0.06;
    bodyRoot.add(headPivot);

    tailPivot.position.set(0, 3.3 * PX, -5.4 * PX);
    tailPivot.rotation.x = -1.42;
    bodyRoot.add(tailPivot);
  } else {
    // Standing alert wolf (behind / hover)
    for (const [lx, lz] of [
      [-1.8 * PX, 3.6 * PX],
      [1.8 * PX, 3.6 * PX],
      [-1.8 * PX, -4.6 * PX],
      [1.8 * PX, -4.6 * PX],
    ]) {
      bodyRoot.add(boxMesh(2 * PX, 8 * PX, 2 * PX, furMat, [lx, 4 * PX, lz]));
    }
    bodyRoot.add(boxMesh(6 * PX, 6 * PX, 9 * PX, furMat, [0, 10 * PX, -1.6 * PX]));
    bodyRoot.add(boxMesh(7.8 * PX, 6.4 * PX, 5.8 * PX, furMat, [0, 10.4 * PX, 3.4 * PX]));
    bodyRoot.add(boxMesh(6.5 * PX, 6.5 * PX, 1.6 * PX, collarMat, [0, 10.5 * PX, 6.2 * PX]));
    bodyRoot.add(boxMesh(1.1 * PX, 1.3 * PX, 0.6 * PX, tagMat, [0, 7.1 * PX, 6.6 * PX]));

    headPivot.position.set(0, 11.0 * PX, 8.8 * PX);
    bodyRoot.add(headPivot);

    tailPivot.position.set(0, 11.4 * PX, -6.0 * PX);
    tailPivot.rotation.x = -0.82;
    bodyRoot.add(tailPivot);
  }

  const baseBodyY = isHoverPlacement(placement) ? -0.35 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  const pScale = isPerchedPlacement(placement)
    ? 0.44
    : placement === 'lap'
      ? 0.56
      : placement === 'behind'
        ? 1.05
        : isHoverPlacement(placement)
          ? 0.65
          : 0.94;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'wolf',
    bodyRoot,
    head: headPivot,
    tail: tailPivot,
    baseBodyY,
    isHover: isHoverPlacement(placement),
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 3. CAT (5 variants: tabby, tuxedo, calico, ragdoll, all-black)
// ============================================================================

interface CatPalette {
  base: string;
  stripe: string;
  belly: string;
  earInner: string;
  nose: string;
  eye: string;
  collar?: string;
}

const CAT_PALETTES: Record<string, CatPalette> = {
  tabby: { base: '#f59e0b', stripe: '#b45309', belly: '#fef3c7', earInner: '#fda4af', nose: '#f472b6', eye: '#22c55e' },
  tuxedo: { base: '#1f2937', stripe: '#111827', belly: '#f8fafc', earInner: '#6b7280', nose: '#f472b6', eye: '#4ade80' },
  calico: { base: '#fafaf9', stripe: '#ea580c', belly: '#ffffff', earInner: '#fda4af', nose: '#f472b6', eye: '#f59e0b' },
  ragdoll: { base: '#f5efe6', stripe: '#5c4033', belly: '#fffbeb', earInner: '#a1887f', nose: '#3e2723', eye: '#38bdf8' },
  'all-black': { base: '#18181b', stripe: '#09090b', belly: '#27272a', earInner: '#3f3f46', nose: '#52525b', eye: '#facc15', collar: '#9333ea' },
};

function buildCat(variant: string, placement: CompanionPlacement): THREE.Group {
  const pal = CAT_PALETTES[variant] ?? CAT_PALETTES.tabby;
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();

  const curled = placement === 'lap' || isPerchedPlacement(placement);
  const sitting = isGroundPlacement(placement);

  const coatTex = makePixelTexture(8, 8, (ctx) => {
    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, 8, 8);
    if (variant === 'calico') {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, 0, 4, 4);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(4, 4, 4, 4);
    } else if (variant === 'ragdoll') {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, 8, 8);
    } else {
      ctx.fillStyle = pal.stripe;
      ctx.fillRect(0, 1, 8, 1);
      ctx.fillRect(0, 4, 8, 1);
      ctx.fillRect(0, 7, 8, 1);
    }
  });

  const coatMat = stdMat(pal.base, { map: coatTex });
  const pointMat = stdMat(variant === 'ragdoll' ? pal.stripe : pal.base);
  const pawMat = stdMat(variant === 'tuxedo' || variant === 'tabby' ? pal.belly : pointMat.color.getHex());
  const bellyMat = stdMat(pal.belly);
  const noseMat = stdMat(pal.nose);

  const faceTex = makePixelTexture(8, 8, (ctx) => {
    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, 8, 8);
    if (variant === 'ragdoll') {
      ctx.fillStyle = pal.stripe;
      ctx.fillRect(1, 2, 6, 5);
    } else if (variant === 'calico') {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, 0, 3, 4);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(5, 0, 3, 3);
    } else if (variant === 'tabby') {
      ctx.fillStyle = pal.stripe;
      ctx.fillRect(3, 0, 2, 2);
      ctx.fillRect(0, 2, 2, 1);
      ctx.fillRect(6, 2, 2, 1);
    }
    // Bright Minecraft cat eyes (2px wide: bright iris + dark slit pupil)
    ctx.fillStyle = pal.eye;
    ctx.fillRect(1, 3, 2, 2);
    ctx.fillRect(5, 3, 2, 2);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(2, 3, 1, 2);
    ctx.fillRect(5, 3, 1, 2);
    // Cute muzzle patch
    ctx.fillStyle = pal.belly;
    ctx.fillRect(2, 5, 4, 3);
  });
  const faceMat = stdMat(pal.base, { map: faceTex });

  // Head assembly
  const headPivot = new THREE.Group();
  headPivot.add(
    boxMesh(5 * PX, 4.2 * PX, 5 * PX, [coatMat, coatMat, coatMat, bellyMat, faceMat, coatMat], [0, 0, 0])
  );
  // Little protruding muzzle + pink nose
  headPivot.add(boxMesh(2.6 * PX, 1.6 * PX, 1.1 * PX, bellyMat, [0, -1.0 * PX, 2.8 * PX]));
  headPivot.add(boxMesh(1.0 * PX, 0.7 * PX, 0.5 * PX, noseMat, [0, -0.5 * PX, 3.4 * PX]));
  // Triangular voxel ears
  headPivot.add(boxMesh(1.3 * PX, 1.6 * PX, 1.8 * PX, pointMat, [-1.5 * PX, 2.7 * PX, 0.2 * PX]));
  headPivot.add(boxMesh(1.3 * PX, 1.6 * PX, 1.8 * PX, pointMat, [1.5 * PX, 2.7 * PX, 0.2 * PX]));

  // Segmented graceful tail
  const tailPivot = new THREE.Group();
  const tailTip = new THREE.Group();
  tailPivot.add(boxMesh(1.2 * PX, 1.2 * PX, 5.2 * PX, pointMat, [0, 0, -2.5 * PX]));
  tailTip.position.set(0, 0, -5.0 * PX);
  tailTip.add(boxMesh(1.1 * PX, 1.1 * PX, 4.2 * PX, pointMat, [0, 0.2 * PX, -2.0 * PX], [0.22, 0, 0]));
  tailPivot.add(tailTip);

  if (curled) {
    // Cozy curled/loafed cat resting flush on y = 0 (perfect for Lap & Shoulder!)
    // Tucked paws flat at y = 0
    bodyRoot.add(boxMesh(1.5 * PX, 1.2 * PX, 2.6 * PX, pawMat, [-1.4 * PX, 0.6 * PX, 3.4 * PX]));
    bodyRoot.add(boxMesh(1.5 * PX, 1.2 * PX, 2.6 * PX, pawMat, [1.4 * PX, 0.6 * PX, 3.4 * PX]));
    // Compact cozy body loaf flush at y = 0 (height 4.4*PX -> center y = 2.2*PX)
    bodyRoot.add(boxMesh(5.2 * PX, 4.4 * PX, 9.0 * PX, coatMat, [0, 2.2 * PX, -0.6 * PX]));
    // Head nestled warmly in front looking gently up
    headPivot.position.set(0, 4.2 * PX, 4.4 * PX);
    headPivot.rotation.set(-0.12, 0.14, 0.08);
    bodyRoot.add(headPivot);
    // Tail wrapped smoothly around the right side flush with lap
    tailPivot.position.set(1.8 * PX, 0.9 * PX, -4.6 * PX);
    tailPivot.rotation.set(0, 1.95, 0);
    tailTip.rotation.y = 0.85;
    bodyRoot.add(tailPivot);
  } else if (sitting) {
    // Classic sitting Minecraft cat on y = 0
    bodyRoot.add(boxMesh(1.6 * PX, 6.8 * PX, 1.6 * PX, pawMat, [-1.3 * PX, 3.4 * PX, 2.6 * PX]));
    bodyRoot.add(boxMesh(1.6 * PX, 6.8 * PX, 1.6 * PX, pawMat, [1.3 * PX, 3.4 * PX, 2.6 * PX]));
    // Tucked hind haunches flush on y = 0
    bodyRoot.add(boxMesh(1.7 * PX, 1.8 * PX, 4.8 * PX, coatMat, [-1.8 * PX, 0.9 * PX, -1.6 * PX]));
    bodyRoot.add(boxMesh(1.7 * PX, 1.8 * PX, 4.8 * PX, coatMat, [1.8 * PX, 0.9 * PX, -1.6 * PX]));
    // Angled sitting torso
    bodyRoot.add(boxMesh(4.4 * PX, 4.6 * PX, 9.6 * PX, coatMat, [0, 4.9 * PX, -0.9 * PX], [-0.62, 0, 0]));
    if (pal.collar) {
      bodyRoot.add(boxMesh(4.8 * PX, 1.0 * PX, 4.8 * PX, stdMat(pal.collar), [0, 7.4 * PX, 2.2 * PX]));
    }
    headPivot.position.set(0, 9.4 * PX, 3.1 * PX);
    bodyRoot.add(headPivot);

    tailPivot.position.set(0, 2.2 * PX, -4.5 * PX);
    tailPivot.rotation.set(0.32, 0.35, 0);
    bodyRoot.add(tailPivot);
  } else {
    // Standing sleek cat (behind / hover)
    for (const [lx, lz] of [
      [-1.3 * PX, 3.8 * PX],
      [1.3 * PX, 3.8 * PX],
      [-1.3 * PX, -4.4 * PX],
      [1.3 * PX, -4.4 * PX],
    ]) {
      bodyRoot.add(boxMesh(1.5 * PX, 6.2 * PX, 1.5 * PX, pawMat, [lx, 3.1 * PX, lz]));
    }
    bodyRoot.add(boxMesh(4.4 * PX, 4.6 * PX, 11.0 * PX, coatMat, [0, 7.6 * PX, -0.3 * PX]));
    if (pal.collar) {
      bodyRoot.add(boxMesh(4.8 * PX, 4.8 * PX, 1.2 * PX, stdMat(pal.collar), [0, 7.8 * PX, 4.8 * PX]));
    }
    headPivot.position.set(0, 8.6 * PX, 6.8 * PX);
    bodyRoot.add(headPivot);

    tailPivot.position.set(0, 8.6 * PX, -5.6 * PX);
    tailPivot.rotation.x = 0.55;
    bodyRoot.add(tailPivot);
  }

  const baseBodyY = isHoverPlacement(placement) ? -0.32 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  const pScale = isPerchedPlacement(placement)
    ? 0.58
    : placement === 'lap'
      ? 0.82
      : placement === 'behind'
        ? 1.08
        : isHoverPlacement(placement)
          ? 0.78
          : 0.98;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'cat',
    bodyRoot,
    head: headPivot,
    tail: tailPivot,
    tailTip,
    baseBodyY,
    isCurled: curled,
    isHover: isHoverPlacement(placement),
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 4. FOX (2 variants: red, snow) — Curls up adorably in 'lap'!
// ============================================================================

interface FoxPalette {
  fur: string;
  furDark: string;
  cheek: string;
  socks: string;
  tailTip: string;
  eye: string;
}

const FOX_PALETTES: Record<string, FoxPalette> = {
  red: { fur: '#ea580c', furDark: '#c2410c', cheek: '#fafaf9', socks: '#27272a', tailTip: '#f8fafc', eye: '#18181b' },
  snow: { fur: '#f1f5f9', furDark: '#cbd5e1', cheek: '#ffffff', socks: '#94a3b8', tailTip: '#ffffff', eye: '#0284c7' },
};

function buildFox(variant: string, placement: CompanionPlacement): THREE.Group {
  const pal = FOX_PALETTES[variant] ?? FOX_PALETTES.red;
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();

  const curled = placement === 'lap' || isPerchedPlacement(placement);
  const sitting = isGroundPlacement(placement);

  const furTex = mottledTex([pal.fur, pal.fur, pal.furDark], 41, 8);
  const furMat = stdMat(pal.fur, { map: furTex });
  const cheekMat = stdMat(pal.cheek);
  const sockMat = stdMat(pal.socks);
  const noseMat = stdMat('#18181b', { roughness: 0.35 });
  const tipMat = stdMat(pal.tailTip);

  const faceTex = makePixelTexture(8, 6, (ctx) => {
    ctx.fillStyle = pal.fur;
    ctx.fillRect(0, 0, 8, 6);
    // White lower cheeks
    ctx.fillStyle = pal.cheek;
    ctx.fillRect(0, 4, 8, 2);
    // Iconic fox eyes (white outer corner + dark pupil)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, 2, 2, 1);
    ctx.fillRect(5, 2, 2, 1);
    ctx.fillStyle = pal.eye;
    ctx.fillRect(2, 2, 1, 1);
    ctx.fillRect(5, 2, 1, 1);
  });
  const faceMat = stdMat(pal.fur, { map: faceTex });

  // Wide cute Minecraft fox head
  const headPivot = new THREE.Group();
  headPivot.add(
    boxMesh(8 * PX, 6 * PX, 6 * PX, [furMat, furMat, furMat, cheekMat, faceMat, furMat], [0, 0, 0])
  );
  // Long pointed snout + black nose
  headPivot.add(boxMesh(4 * PX, 2.2 * PX, 3.2 * PX, furMat, [0, -1.7 * PX, 4.4 * PX]));
  headPivot.add(boxMesh(3.8 * PX, 0.9 * PX, 3.0 * PX, cheekMat, [0, -2.5 * PX, 4.3 * PX]));
  headPivot.add(boxMesh(1.6 * PX, 1.1 * PX, 0.8 * PX, noseMat, [0, -1.1 * PX, 6.1 * PX]));
  // Large perky ears with dark tips
  for (const sx of [-2.6 * PX, 2.6 * PX]) {
    headPivot.add(boxMesh(2.0 * PX, 1.8 * PX, 1.1 * PX, furMat, [sx, 3.8 * PX, 0.6 * PX]));
    headPivot.add(boxMesh(2.0 * PX, 0.9 * PX, 1.1 * PX, sockMat, [sx, 5.1 * PX, 0.6 * PX]));
  }

  // Huge iconic fluffy white-tipped tail!
  const tailPivot = new THREE.Group();
  tailPivot.add(boxMesh(4.0 * PX, 4.6 * PX, 6.0 * PX, furMat, [0, 0, -3.0 * PX]));
  tailPivot.add(boxMesh(4.0 * PX, 4.6 * PX, 3.2 * PX, tipMat, [0, 0, -7.6 * PX]));

  if (curled) {
    // Authentic Minecraft curled-up cozy Fox ball resting flush on y = 0!
    // Curled oval body flush on y = 0 (height 5.4*PX -> center y = 2.7*PX)
    bodyRoot.add(boxMesh(7.6 * PX, 5.4 * PX, 9.2 * PX, furMat, [-0.5 * PX, 2.7 * PX, -0.6 * PX], [0, 0.18, 0]));
    // Snuggled head resting flush on y = 0 tucked toward the right
    headPivot.position.set(1.2 * PX, 3.25 * PX, 4.2 * PX);
    headPivot.rotation.set(0.04, -0.58, 0.04);
    bodyRoot.add(headPivot);
    // Fluffy white-tipped tail wrapped around front-left flush on y = 0!
    tailPivot.position.set(-3.2 * PX, 2.35 * PX, 0.6 * PX);
    tailPivot.rotation.set(0, 2.55, 0);
    bodyRoot.add(tailPivot);
  } else if (sitting) {
    // Classic Minecraft sitting Fox flush on y = 0
    bodyRoot.add(boxMesh(1.9 * PX, 5.8 * PX, 1.9 * PX, sockMat, [-1.8 * PX, 2.9 * PX, 2.6 * PX]));
    bodyRoot.add(boxMesh(1.9 * PX, 5.8 * PX, 1.9 * PX, sockMat, [1.8 * PX, 2.9 * PX, 2.6 * PX]));
    bodyRoot.add(boxMesh(2.0 * PX, 2.0 * PX, 5.2 * PX, sockMat, [-2.2 * PX, 1.0 * PX, -1.6 * PX]));
    bodyRoot.add(boxMesh(2.0 * PX, 2.0 * PX, 5.2 * PX, sockMat, [2.2 * PX, 1.0 * PX, -1.6 * PX]));
    bodyRoot.add(boxMesh(6.0 * PX, 5.8 * PX, 9.6 * PX, furMat, [0, 5.1 * PX, -1.0 * PX], [-0.54, 0, 0]));
    bodyRoot.add(boxMesh(4.6 * PX, 2.0 * PX, 5.2 * PX, cheekMat, [0, 4.9 * PX, 1.9 * PX], [-0.54, 0, 0]));

    headPivot.position.set(0, 9.2 * PX, 3.2 * PX);
    bodyRoot.add(headPivot);

    tailPivot.position.set(0, 2.6 * PX, -4.8 * PX);
    tailPivot.rotation.set(0.08, 0.45, 0);
    bodyRoot.add(tailPivot);
  } else {
    // Standing alert Fox flush on y = 0
    for (const [lx, lz] of [
      [-1.9 * PX, 3.4 * PX],
      [1.9 * PX, 3.4 * PX],
      [-1.9 * PX, -4.0 * PX],
      [1.9 * PX, -4.0 * PX],
    ]) {
      bodyRoot.add(boxMesh(2.0 * PX, 5.6 * PX, 2.0 * PX, sockMat, [lx, 2.8 * PX, lz]));
    }
    bodyRoot.add(boxMesh(6.0 * PX, 6.0 * PX, 10.6 * PX, furMat, [0, 7.8 * PX, -0.3 * PX]));
    bodyRoot.add(boxMesh(4.8 * PX, 1.2 * PX, 9.6 * PX, cheekMat, [0, 4.7 * PX, -0.3 * PX]));

    headPivot.position.set(0, 8.6 * PX, 7.2 * PX);
    bodyRoot.add(headPivot);

    tailPivot.position.set(0, 7.8 * PX, -5.4 * PX);
    tailPivot.rotation.x = -0.18;
    bodyRoot.add(tailPivot);
  }

  const baseBodyY = isHoverPlacement(placement) ? -0.28 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  const pScale = isPerchedPlacement(placement)
    ? 0.48
    : placement === 'lap'
      ? 0.66
      : placement === 'behind'
        ? 1.05
        : isHoverPlacement(placement)
          ? 0.7
          : 0.92;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'fox',
    bodyRoot,
    head: headPivot,
    tail: tailPivot,
    baseBodyY,
    isCurled: curled,
    isHover: isHoverPlacement(placement),
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 5. AXOLOTL (4 variants: lucy, gold, cyan, blue)
// ============================================================================

interface AxolotlPalette {
  body: string;
  belly: string;
  gills: string;
  fin: string;
  eye: string;
}

const AXOLOTL_PALETTES: Record<string, AxolotlPalette> = {
  lucy: { body: '#f9a8d4', belly: '#fce7f3', gills: '#ec4899', fin: '#f472b6', eye: '#1e1b4b' },
  gold: { body: '#fde047', belly: '#fef9c3', gills: '#f59e0b', fin: '#facc15', eye: '#422006' },
  cyan: { body: '#a5f3fc', belly: '#ecfeff', gills: '#ec4899', fin: '#22d3ee', eye: '#083344' },
  blue: { body: '#6366f1', belly: '#a5b4fc', gills: '#f97316', fin: '#fb923c', eye: '#1e1b4b' },
};

function buildAxolotl(variant: string, placement: CompanionPlacement): THREE.Group {
  const pal = AXOLOTL_PALETTES[variant] ?? AXOLOTL_PALETTES.lucy;
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  const swimming = isHoverPlacement(placement);

  const bodyTex = mottledTex([pal.body, pal.body, pal.belly], 61, 8);
  const bodyMat = stdMat(pal.body, { map: bodyTex, roughness: 0.42 });
  const bellyMat = stdMat(pal.belly, { roughness: 0.45 });
  const gillMat = stdMat(pal.gills, { roughness: 0.5 });
  const finMat = stdMat(pal.fin, { roughness: 0.35, transparent: true, opacity: 0.88 });

  // Iconic adorable Minecraft Axolotl smiling face :)
  const faceTex = makePixelTexture(8, 5, (ctx) => {
    ctx.fillStyle = pal.body;
    ctx.fillRect(0, 0, 8, 5);
    ctx.fillStyle = pal.belly;
    ctx.fillRect(1, 3, 6, 2);
    // Cute dark eyes
    ctx.fillStyle = pal.eye;
    ctx.fillRect(1, 1, 1, 1);
    ctx.fillRect(6, 1, 1, 1);
    // Iconic horizontal smiley mouth
    ctx.fillStyle = pal.eye;
    ctx.fillRect(2, 3, 4, 1);
    ctx.fillStyle = pal.gills;
    ctx.fillRect(1, 2, 1, 1);
    ctx.fillRect(6, 2, 1, 1);
  });
  const faceMat = stdMat(pal.body, { map: faceTex, roughness: 0.42 });

  // Resting belly height above y = 0: legs elevate body slightly (1.4*PX)
  const liftY = swimming ? 0 : 1.4 * PX;

  // Torso (8 x 4 x 9 px)
  bodyRoot.add(boxMesh(7.6 * PX, 3.8 * PX, 8.6 * PX, [bodyMat, bodyMat, bodyMat, bellyMat, bodyMat, bodyMat], [0, liftY + 1.9 * PX, 0]));
  // Dorsal fin ridge along back
  bodyRoot.add(boxMesh(0.7 * PX, 1.8 * PX, 8.2 * PX, finMat, [0, liftY + 4.4 * PX, -0.4 * PX], undefined, false));

  // Head + 6 iconic feathery gill fronds!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, liftY + 2.2 * PX, 4.3 * PX);
  headPivot.add(
    boxMesh(8.0 * PX, 4.6 * PX, 5.0 * PX, [bodyMat, bodyMat, bodyMat, bellyMat, faceMat, bodyMat], [0, 0.2 * PX, 2.4 * PX])
  );

  const gills: THREE.Object3D[] = [];
  // 3 left + 3 right fan-out feathery gill fronds + 2 top crest frills
  const gillAngles = [-0.45, 0, 0.45];
  for (const s of [-1, 1]) {
    gillAngles.forEach((ang, idx) => {
      const gPivot = new THREE.Group();
      gPivot.position.set(s * 4.0 * PX, (0.9 - idx * 0.85) * PX, 1.4 * PX);
      gPivot.rotation.z = s * (-ang * 0.6);
      gPivot.add(boxMesh(2.6 * PX, 0.85 * PX, 0.55 * PX, gillMat, [s * 1.25 * PX, 0, 0]));
      // Little feathery barb tips
      gPivot.add(boxMesh(0.75 * PX, 1.45 * PX, 0.5 * PX, gillMat, [s * 1.8 * PX, 0, 0]));
      headPivot.add(gPivot);
      gills.push(gPivot);
    });
  }
  // Top head crest gill frill
  headPivot.add(boxMesh(6.2 * PX, 1.6 * PX, 0.55 * PX, gillMat, [0, 3.2 * PX, 1.4 * PX]));
  bodyRoot.add(headPivot);

  // 4 stubby little splayed webbed legs resting at y = 0 when grounded
  for (const [lx, lz, rotZ] of [
    [-4.2 * PX, 2.8 * PX, 0.42],
    [4.2 * PX, 2.8 * PX, -0.42],
    [-4.2 * PX, -2.6 * PX, 0.42],
    [4.2 * PX, -2.6 * PX, -0.42],
  ] as [number, number, number][]) {
    bodyRoot.add(
      boxMesh(
        1.6 * PX,
        3.2 * PX,
        1.8 * PX,
        bodyMat,
        [lx, swimming ? liftY + 0.2 * PX : 1.82 * PX, lz],
        [swimming ? 0.5 : 0, 0, swimming ? rotZ * 1.4 : rotZ]
      )
    );
  }

  // Long undulating finned tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, liftY + 2.0 * PX, -4.3 * PX);
  tailPivot.add(boxMesh(1.4 * PX, 2.2 * PX, 6.2 * PX, bodyMat, [0, 0, -3.0 * PX]));
  tailPivot.add(boxMesh(0.65 * PX, 4.6 * PX, 9.6 * PX, finMat, [0, 0.4 * PX, -4.6 * PX], undefined, false));
  bodyRoot.add(tailPivot);

  const baseBodyY = swimming ? -0.1 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  const pScale = isPerchedPlacement(placement)
    ? 0.52
    : placement === 'lap'
      ? 0.68
      : swimming
        ? 0.76
        : 0.88;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'axolotl',
    bodyRoot,
    head: headPivot,
    tail: tailPivot,
    gills,
    baseBodyY,
    isHover: swimming,
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 6. ALLAY (2 variants: classic, gold) — Glowing translucent fairy + PointLight!
// ============================================================================

function buildAllay(variant: string, placement: CompanionPlacement): THREE.Group {
  const isGold = variant === 'gold';
  const mainCol = isGold ? '#fbbf24' : '#38bdf8';
  const lightCol = isGold ? '#fef08a' : '#bae6fd';
  const eyeCol = isGold ? '#78350f' : '#082f49';
  const emissiveCol = isGold ? '#f59e0b' : '#0ea5e9';

  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();

  const skinMat = stdMat(mainCol, {
    emissive: emissiveCol,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    transparent: true,
    opacity: 0.9,
    depthWrite: true,
  });
  const wingMat = stdMat(lightCol, {
    emissive: mainCol,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auraMat = stdMat(lightCol, {
    emissive: mainCol,
    emissiveIntensity: 1.1,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const faceTex = makePixelTexture(8, 8, (ctx) => {
    ctx.fillStyle = mainCol;
    ctx.fillRect(0, 0, 8, 8);
    ctx.fillStyle = lightCol;
    ctx.fillRect(0, 0, 8, 2);
    // Iconic glowing Allay vertical dark-cyan & white eyes
    ctx.fillStyle = eyeCol;
    ctx.fillRect(1, 3, 2, 3);
    ctx.fillRect(5, 3, 2, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 3, 1, 2);
    ctx.fillRect(5, 3, 1, 2);
  });
  const faceMat = stdMat(mainCol, {
    map: faceTex,
    emissive: emissiveCol,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  // Ground clearance so Allay floats gently even when on ground/shoulder
  const floatLift = isHoverPlacement(placement) ? 0 : 2.2 * PX;

  // Floating tunic body
  bodyRoot.add(boxMesh(3.2 * PX, 4.8 * PX, 2.6 * PX, skinMat, [0, floatLift + 3.0 * PX, 0], [0.16, 0, 0]));
  // Ethereal tapered lower skirt wisp
  bodyRoot.add(boxMesh(3.6 * PX, 2.2 * PX, 3.0 * PX, wingMat, [0, floatLift + 0.9 * PX, -0.3 * PX], [0.22, 0, 0], false));

  // Adorable square head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, floatLift + 5.6 * PX, 0.2 * PX);
  headPivot.add(
    boxMesh(5.2 * PX, 5.2 * PX, 5.2 * PX, [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat], [0, 2.5 * PX, 0])
  );
  // Subtle translucent spirit halo aura around head (well separated, zero Z-fighting!)
  headPivot.add(boxMesh(6.6 * PX, 6.6 * PX, 6.6 * PX, auraMat, [0, 2.5 * PX, 0], undefined, false));
  bodyRoot.add(headPivot);

  // Outstretched little fairy arms holding a tiny glowing sparkle orb
  bodyRoot.add(boxMesh(1.3 * PX, 3.6 * PX, 1.3 * PX, skinMat, [-2.2 * PX, floatLift + 3.6 * PX, 1.2 * PX], [-0.95, 0, 0.18]));
  bodyRoot.add(boxMesh(1.3 * PX, 3.6 * PX, 1.3 * PX, skinMat, [2.2 * PX, floatLift + 3.6 * PX, 1.2 * PX], [-0.95, 0, -0.18]));
  const orbMat = stdMat('#ffffff', { emissive: lightCol, emissiveIntensity: 2.2, roughness: 0.1 });
  bodyRoot.add(boxMesh(1.3 * PX, 1.3 * PX, 1.3 * PX, orbMat, [0, floatLift + 3.2 * PX, 2.6 * PX], [0.4, 0.6, 0], false));

  // Delicate fluttering fairy wings on back
  const leftWing = new THREE.Group();
  leftWing.position.set(0.7 * PX, floatLift + 4.8 * PX, -1.4 * PX);
  leftWing.add(boxMesh(5.8 * PX, 4.4 * PX, 0.35 * PX, wingMat, [2.9 * PX, 0.4 * PX, -0.6 * PX], [0, -0.35, 0.25], false));

  const rightWing = new THREE.Group();
  rightWing.position.set(-0.7 * PX, floatLift + 4.8 * PX, -1.4 * PX);
  rightWing.add(boxMesh(5.8 * PX, 4.4 * PX, 0.35 * PX, wingMat, [-2.9 * PX, 0.4 * PX, -0.6 * PX], [0, 0.35, -0.25], false));

  bodyRoot.add(leftWing, rightWing);

  // Soft magical PointLight
  const baseLightIntensity = 1.1;
  const light = new THREE.PointLight(mainCol, baseLightIntensity, 2.8, 2.0);
  light.position.set(0, floatLift + 5.0 * PX, 1.2 * PX);
  bodyRoot.add(light);

  const baseBodyY = isHoverPlacement(placement) ? -0.34 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  const pScale = isPerchedPlacement(placement)
    ? 0.68
    : placement === 'lap'
      ? 0.72
      : 0.88;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'allay',
    bodyRoot,
    head: headPivot,
    leftWing,
    rightWing,
    pointLight: light,
    baseLightIntensity,
    baseBodyY,
    isHover: true,
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 7. BEE (2 variants: happy, pollen)
// ============================================================================

function buildBee(variant: string, placement: CompanionPlacement): THREE.Group {
  const pollen = variant === 'pollen';
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  const hovering = isHoverPlacement(placement);

  const stripeTex = makePixelTexture(10, 7, (ctx) => {
    // Classic chubby yellow & dark-brown Minecraft bee stripes
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 10, 7);
    ctx.fillStyle = '#3b2412';
    ctx.fillRect(3, 0, 2, 7);
    ctx.fillRect(7, 0, 3, 7);
    if (pollen) {
      // Bright creamy-gold pollen dust speckles along belly & sides!
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(1, 5, 1, 1);
      ctx.fillRect(3, 6, 2, 1);
      ctx.fillRect(6, 5, 1, 2);
      ctx.fillRect(8, 5, 1, 1);
      ctx.fillRect(2, 4, 1, 1);
    }
  });

  const faceTex = makePixelTexture(7, 7, (ctx) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 7, 7);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 5, 7, 2);
    // Adorable bright sky-blue Minecraft Bee eyes!
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 2, 2, 3);
    ctx.fillRect(5, 2, 2, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 2, 1, 2);
    ctx.fillRect(6, 2, 1, 2);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 2, 1, 1);
    ctx.fillRect(6, 2, 1, 1);
    if (pollen) {
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(2, 5, 1, 1);
      ctx.fillRect(4, 6, 1, 1);
    }
  });

  const topTex = makePixelTexture(7, 10, (ctx) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 7, 10);
    ctx.fillStyle = '#3b2412';
    ctx.fillRect(0, 3, 7, 2);
    ctx.fillRect(0, 7, 7, 3);
  });

  const sideMat = stdMat('#facc15', { map: stripeTex });
  const faceMat = stdMat('#facc15', { map: faceTex });
  const topMat = stdMat('#facc15', { map: topTex });
  const backMat = stdMat('#3b2412');
  const darkMat = stdMat('#291a0d');
  const wingMat = stdMat('#f8fafc', {
    transparent: true,
    opacity: 0.62,
    roughness: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const legH = 1.6 * PX;
  const centerY = hovering ? 0 : legH + 3.5 * PX;

  // Chubby iconic bee body (7 x 7 x 10 px)
  bodyRoot.add(
    boxMesh(7 * PX, 7 * PX, 10 * PX, [sideMat, sideMat, topMat, topMat, faceMat, backMat], [0, centerY, 0])
  );

  // 2 cute protruding antennae on front-top
  bodyRoot.add(boxMesh(0.7 * PX, 0.7 * PX, 2.6 * PX, darkMat, [-1.5 * PX, centerY + 1.8 * PX, 6.2 * PX]));
  bodyRoot.add(boxMesh(0.7 * PX, 0.7 * PX, 2.6 * PX, darkMat, [1.5 * PX, centerY + 1.8 * PX, 6.2 * PX]));

  // Tiny stinger on rear
  bodyRoot.add(boxMesh(0.7 * PX, 0.7 * PX, 1.4 * PX, darkMat, [0, centerY - 0.5 * PX, -5.6 * PX]));

  // 6 tiny tucked legs underneath (flush on y = 0 when resting)
  for (const lz of [2.2 * PX, 0, -2.2 * PX]) {
    bodyRoot.add(boxMesh(0.8 * PX, legH, 0.8 * PX, darkMat, [-1.8 * PX, centerY - 3.5 * PX - legH / 2, lz]));
    bodyRoot.add(boxMesh(0.8 * PX, legH, 0.8 * PX, darkMat, [1.8 * PX, centerY - 3.5 * PX - legH / 2, lz]));
  }

  // Pair of translucent white wings hinged on top of back
  const leftWing = new THREE.Group();
  leftWing.position.set(1.5 * PX, centerY + 3.65 * PX, 0.8 * PX);
  leftWing.add(boxMesh(6.4 * PX, 0.3 * PX, 4.6 * PX, wingMat, [3.1 * PX, 0, -0.6 * PX], undefined, false));

  const rightWing = new THREE.Group();
  rightWing.position.set(-1.5 * PX, centerY + 3.65 * PX, 0.8 * PX);
  rightWing.add(boxMesh(6.4 * PX, 0.3 * PX, 4.6 * PX, wingMat, [-3.1 * PX, 0, -0.6 * PX], undefined, false));

  bodyRoot.add(leftWing, rightWing);
  root.add(bodyRoot);

  const pScale = isPerchedPlacement(placement)
    ? 0.48
    : placement === 'lap'
      ? 0.56
      : 0.72;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'bee',
    bodyRoot,
    leftWing,
    rightWing,
    baseBodyY: 0,
    isHover: hovering || placement === 'behind',
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 8. CREEPER (2 variants: classic, charged)
// ============================================================================

function buildCreeper(variant: string, placement: CompanionPlacement): THREE.Group {
  const charged = variant === 'charged';
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();

  const greens = ['#4da83b', '#3d912f', '#5cba47', '#2f7a24', '#6bc955', '#8bd474'];
  const camoTex = mottledTex(greens, 88, 8);
  const camoMat = stdMat('#4da83b', { map: camoTex, roughness: 0.78 });

  // Iconic 8x8 Minecraft Creeper Face!
  const faceTex = makePixelTexture(8, 8, (ctx) => {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = greens[Math.floor(seededRand(x, y, 89) * greens.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#09090b';
    // Square eyes
    ctx.fillRect(1, 2, 2, 2);
    ctx.fillRect(5, 2, 2, 2);
    // Nose bridge
    ctx.fillRect(3, 4, 2, 2);
    // Inverted-T frowning mouth
    ctx.fillRect(2, 5, 4, 2);
    ctx.fillRect(2, 7, 1, 1);
    ctx.fillRect(5, 7, 1, 1);
  });
  const faceMat = stdMat('#4da83b', { map: faceTex, roughness: 0.78 });

  // Exact 1:1 Minecraft Creeper proportions (total height = 26 * PX = 1.625 world units!)
  // 4 stubby feet (4 x 6 x 4 px) flush at y = 0 (center y = 3*PX)
  for (const [fx, fz] of [
    [-2.0 * PX, 3.8 * PX],
    [2.0 * PX, 3.8 * PX],
    [-2.0 * PX, -3.8 * PX],
    [2.0 * PX, -3.8 * PX],
  ]) {
    bodyRoot.add(boxMesh(4 * PX, 6 * PX, 4 * PX, camoMat, [fx, 3 * PX, fz]));
  }

  // Slender Creeper torso (8 x 12 x 4 px), base at y = 6*PX -> center y = 12*PX
  bodyRoot.add(boxMesh(8 * PX, 12 * PX, 4 * PX, camoMat, [0, 12 * PX, 0]));

  // Creeper head (8 x 8 x 8 px), neck at y = 18*PX
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 18 * PX, 0);
  headPivot.add(
    boxMesh(8 * PX, 8 * PX, 8 * PX, [camoMat, camoMat, camoMat, camoMat, faceMat, camoMat], [0, 4 * PX, 0])
  );
  bodyRoot.add(headPivot);

  let chargeShell: THREE.Mesh | undefined;
  let pointLight: THREE.PointLight | undefined;

  if (charged) {
    // Charged electric-blue translucent lightning shell (clean clearance, ZERO Z-fighting!)
    const boltTex = makePixelTexture(16, 16, (ctx) => {
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#bae6fd';
      for (let i = 0; i < 16; i++) {
        ctx.fillRect((i * 3) % 16, i, 2, 1);
        ctx.fillRect((i * 5 + 7) % 16, i, 1, 1);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 3, 2, 1);
      ctx.fillRect(10, 9, 2, 1);
      ctx.fillRect(2, 13, 3, 1);
    });
    if (boltTex) {
      boltTex.wrapS = THREE.RepeatWrapping;
      boltTex.wrapT = THREE.RepeatWrapping;
    }
    const chargeMat = stdMat('#38bdf8', {
      map: boltTex,
      emissive: '#38bdf8',
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
    });
    // Inflated outer energy envelope clearly separated from Creeper geometry
    chargeShell = boxMesh(10.4 * PX, 27.6 * PX, 10.4 * PX, chargeMat, [0, 13.8 * PX, 0], undefined, false);
    bodyRoot.add(chargeShell);

    pointLight = new THREE.PointLight('#38bdf8', 1.3, 3.6, 1.8);
    pointLight.position.set(0, 18 * PX, 6 * PX);
    bodyRoot.add(pointLight);
  }

  const baseBodyY = isHoverPlacement(placement) ? -0.45 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  // Full dramatic Creeper scale behind/ground; adorable mini plushie on shoulder/head/lap!
  const pScale = isPerchedPlacement(placement)
    ? 0.28
    : placement === 'lap'
      ? 0.34
      : isHoverPlacement(placement)
        ? 0.42
        : placement === 'behind'
          ? 1.02
          : 0.88;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'creeper',
    bodyRoot,
    head: headPivot,
    chargeShell,
    pointLight,
    baseLightIntensity: charged ? 1.3 : undefined,
    baseBodyY,
    isHover: isHoverPlacement(placement),
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 9. SLIME / MAGMA CUBE (2 variants: emerald, magma)
// ============================================================================

function buildSlime(variant: string, placement: CompanionPlacement): THREE.Group {
  const isMagma = variant === 'magma';
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  const magmaSlices: THREE.Object3D[] = [];
  let pointLight: THREE.PointLight | undefined;

  const size = 9 * PX; // ~0.56 world units full ground scale

  if (!isMagma) {
    // Classic Minecraft Slime: Opaque vibrant inner core + floating dark eyes/mouth + translucent glossy jelly outer shell
    const coreTex = mottledTex(['#4ade80', '#22c55e', '#86efac', '#16a34a'], 73, 8);
    const coreMat = stdMat('#22c55e', { map: coreTex, roughness: 0.45 });
    const jellyMat = stdMat('#4ade80', {
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
    });
    const eyeMat = stdMat('#14532d', { roughness: 0.4 });

    // Opaque inner cube (6.2 * PX) cleanly inside 9 * PX outer shell (1.4 * PX separation -> ZERO Z-fighting!)
    bodyRoot.add(boxMesh(6.2 * PX, 6.2 * PX, 6.2 * PX, coreMat, [0, size / 2, 0]));
    // Cute dark square eyes & tiny square mouth embedded inside front jelly
    bodyRoot.add(boxMesh(1.6 * PX, 1.6 * PX, 0.8 * PX, eyeMat, [-1.8 * PX, size / 2 + 1.0 * PX, 3.3 * PX]));
    bodyRoot.add(boxMesh(1.6 * PX, 1.6 * PX, 0.8 * PX, eyeMat, [1.8 * PX, size / 2 + 1.0 * PX, 3.3 * PX]));
    bodyRoot.add(boxMesh(1.0 * PX, 1.0 * PX, 0.8 * PX, eyeMat, [0.5 * PX, size / 2 - 1.2 * PX, 3.3 * PX]));

    // Glossy translucent outer jelly cube flush on y = 0
    bodyRoot.add(boxMesh(size, size, size, jellyMat, [0, size / 2, 0], undefined, false));
  } else {
    // Magma Cube: 4 charred basalt horizontal slices around a glowing molten lava core!
    const rockTex = mottledTex(['#292524', '#1c1917', '#44403c', '#3b1d12'], 99, 8);
    const rockMat = stdMat('#292524', { map: rockTex, roughness: 0.88 });
    const eyeFaceTex = makePixelTexture(8, 2, (ctx) => {
      ctx.fillStyle = '#292524';
      ctx.fillRect(0, 0, 8, 2);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(1, 0, 2, 2);
      ctx.fillRect(5, 0, 2, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(2, 0, 1, 1);
      ctx.fillRect(5, 0, 1, 1);
    });
    const eyeSliceFaceMat = stdMat('#ffffff', {
      map: eyeFaceTex,
      emissive: '#f97316',
      emissiveIntensity: 0.9,
      roughness: 0.55,
    });
    const lavaCoreMat = stdMat('#f97316', {
      emissive: '#fb923c',
      emissiveIntensity: 2.0,
      roughness: 0.25,
    });

    // Glowing inner magma pillar core
    bodyRoot.add(boxMesh(5.6 * PX, 7.6 * PX, 5.6 * PX, lavaCoreMat, [0, size / 2, 0], undefined, false));

    // 4 stacked basalt slices (each 2.1*PX tall with tiny glowing magma seam between!)
    const sliceH = 2.05 * PX;
    for (let i = 0; i < 4; i++) {
      const sy = i * (2.28 * PX) + sliceH / 2;
      const mats =
        i === 2
          ? [rockMat, rockMat, rockMat, rockMat, eyeSliceFaceMat, rockMat]
          : rockMat;
      const slice = boxMesh(size, sliceH, size, mats, [0, sy, 0]);
      slice.userData.baseY = sy;
      bodyRoot.add(slice);
      magmaSlices.push(slice);
    }

    pointLight = new THREE.PointLight('#f97316', 1.25, 3.2, 2.0);
    pointLight.position.set(0, size / 2, 4.5 * PX);
    bodyRoot.add(pointLight);
  }

  const baseBodyY = isHoverPlacement(placement) ? -size / 2 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  const pScale = isPerchedPlacement(placement)
    ? 0.52
    : placement === 'lap'
      ? 0.62
      : placement === 'behind'
        ? 1.25
        : isHoverPlacement(placement)
          ? 0.72
          : 0.98;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'slime',
    bodyRoot,
    magmaSlices: magmaSlices.length > 0 ? magmaSlices : undefined,
    pointLight,
    baseLightIntensity: isMagma ? 1.25 : undefined,
    baseBodyY,
    isHover: isHoverPlacement(placement),
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// 10. PIG (2 variants: classic, muddy) — Baby pig proportions for lap/shoulder!
// ============================================================================

function buildPig(variant: string, placement: CompanionPlacement): THREE.Group {
  const muddy = variant === 'muddy';
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();

  const baby = placement === 'lap' || isPerchedPlacement(placement);

  const pinkTex = makePixelTexture(8, 8, (ctx) => {
    const pinks = ['#f4a6b8', '#f7b2c2', '#eb98ab', '#f9becb'];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = pinks[Math.floor(seededRand(x, y, 52) * pinks.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    if (muddy) {
      // Adorable chocolate mud patches
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 5, 8, 3);
      ctx.fillRect(2, 4, 4, 1);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(1, 6, 3, 2);
      ctx.fillRect(5, 5, 2, 2);
    }
  });

  const pigFaceTex = makePixelTexture(8, 8, (ctx) => {
    ctx.fillStyle = '#f4a6b8';
    ctx.fillRect(0, 0, 8, 8);
    if (muddy) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 0, 5, 2);
      ctx.fillRect(1, 2, 2, 1);
    }
    // Iconic wide-set Minecraft pig eyes (white inner, black outer!)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, 3, 1, 1);
    ctx.fillRect(6, 3, 1, 1);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 3, 1, 1);
    ctx.fillRect(7, 3, 1, 1);
  });

  const snoutTex = makePixelTexture(4, 3, (ctx) => {
    ctx.fillStyle = '#f9becb';
    ctx.fillRect(0, 0, 4, 3);
    ctx.fillStyle = '#e07a92';
    ctx.fillRect(0, 2, 4, 1);
    // Two dark nostrils
    ctx.fillStyle = '#6b2737';
    ctx.fillRect(0, 1, 1, 1);
    ctx.fillRect(3, 1, 1, 1);
  });

  const bodyMat = stdMat('#f4a6b8', { map: pinkTex });
  const legMat = stdMat(muddy ? '#78350f' : '#f4a6b8');
  const faceMat = stdMat('#f4a6b8', { map: pigFaceTex });
  const snoutMat = stdMat('#f9becb', { map: snoutTex });
  const earMat = stdMat('#eb98ab');

  // Plump barrel body (10 x 8 x 13 px) on 4 sturdy legs (6*PX tall -> flush at y = 0!)
  const legH = placement === 'lap' ? 3.2 * PX : 5.6 * PX;
  for (const [lx, lz] of [
    [-2.8 * PX, 4.2 * PX],
    [2.8 * PX, 4.2 * PX],
    [-2.8 * PX, -4.4 * PX],
    [2.8 * PX, -4.4 * PX],
  ]) {
    bodyRoot.add(
      boxMesh(
        3.4 * PX,
        legH,
        3.4 * PX,
        legMat,
        [lx, placement === 'lap' ? legH / 2 + 0.65 * PX : legH / 2, lz],
        placement === 'lap' ? [0.45, 0, 0] : undefined
      )
    );
  }

  const bodyY = legH + 3.6 * PX;
  bodyRoot.add(boxMesh(9.4 * PX, 7.6 * PX, 12.8 * PX, bodyMat, [0, bodyY, 0]));

  // Cute curly little tail at rear
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, bodyY + 1.2 * PX, -6.5 * PX);
  tailPivot.add(boxMesh(1.4 * PX, 1.4 * PX, 1.6 * PX, earMat, [0, 0, -0.7 * PX]));
  tailPivot.add(boxMesh(1.2 * PX, 1.4 * PX, 1.0 * PX, earMat, [0.4 * PX, 0.9 * PX, -1.2 * PX]));
  bodyRoot.add(tailPivot);

  // Cute head (proportionally oversized for adorable baby pig in lap/shoulder!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, bodyY + (baby ? 1.8 * PX : 0.8 * PX), 6.2 * PX);
  if (baby) {
    headPivot.scale.setScalar(1.28);
  }
  headPivot.add(
    boxMesh(8 * PX, 8 * PX, 8 * PX, [bodyMat, bodyMat, bodyMat, bodyMat, faceMat, bodyMat], [0, 0, 3.0 * PX])
  );
  // Iconic protruding 3D voxel snout
  headPivot.add(
    boxMesh(4.0 * PX, 3.0 * PX, 1.5 * PX, [earMat, earMat, earMat, earMat, snoutMat, earMat], [0, -1.3 * PX, 7.6 * PX])
  );
  // Cute little folded ears
  headPivot.add(boxMesh(1.4 * PX, 2.2 * PX, 1.8 * PX, earMat, [-4.3 * PX, 2.2 * PX, 3.2 * PX], [0, 0, 0.25]));
  headPivot.add(boxMesh(1.4 * PX, 2.2 * PX, 1.8 * PX, earMat, [4.3 * PX, 2.2 * PX, 3.2 * PX], [0, 0, -0.25]));

  // Minecraft Earth Muddy Pig signature tiny pink tulip flower on head!
  if (muddy) {
    const stemMat = stdMat('#16a34a');
    const petalMat = stdMat('#f43f5e');
    headPivot.add(boxMesh(0.8 * PX, 2.2 * PX, 0.8 * PX, stemMat, [-1.4 * PX, 5.0 * PX, 3.2 * PX]));
    headPivot.add(boxMesh(2.0 * PX, 1.8 * PX, 2.0 * PX, petalMat, [-1.4 * PX, 6.6 * PX, 3.2 * PX]));
  }

  bodyRoot.add(headPivot);

  const baseBodyY = isHoverPlacement(placement) ? -0.34 : 0;
  bodyRoot.position.y = baseBodyY;
  root.add(bodyRoot);

  const pScale = isPerchedPlacement(placement)
    ? 0.34
    : placement === 'lap'
      ? 0.44
      : isHoverPlacement(placement)
        ? 0.52
        : placement === 'behind'
          ? 0.96
          : 0.82;
  root.scale.setScalar(pScale);

  const animRig: CompanionAnimRig = {
    mobType: 'pig',
    bodyRoot,
    head: headPivot,
    tail: tailPivot,
    baseBodyY,
    isHover: isHoverPlacement(placement),
  };
  root.userData.animRig = animRig;
  return root;
}

// ============================================================================
// Public 3D Companion Factory, Animator & Disposer
// ============================================================================

export function createCompanionMesh(config: CompanionConfig): THREE.Group | null {
  if (!config || config.type === 'none') return null;

  const meta = COMPANION_META_MAP.get(config.type);
  if (!meta) return null;

  const variant = config.variant || meta.defaultVariant;
  const placement = config.placement || meta.defaultPlacement;

  let group: THREE.Group;
  switch (config.type) {
    case 'parrot':
      group = buildParrot(variant, placement);
      break;
    case 'wolf':
      group = buildWolf(variant, placement);
      break;
    case 'cat':
      group = buildCat(variant, placement);
      break;
    case 'fox':
      group = buildFox(variant, placement);
      break;
    case 'axolotl':
      group = buildAxolotl(variant, placement);
      break;
    case 'allay':
      group = buildAllay(variant, placement);
      break;
    case 'bee':
      group = buildBee(variant, placement);
      break;
    case 'creeper':
      group = buildCreeper(variant, placement);
      break;
    case 'slime':
      group = buildSlime(variant, placement);
      break;
    case 'pig':
      group = buildPig(variant, placement);
      break;
    default:
      return null;
  }

  group.name = `Companion_${config.type}_${variant}`;
  group.userData.companionType = config.type;
  group.userData.companionVariant = variant;
  group.userData.companionPlacement = placement;
  // Deterministic subtle phase seed for organic idle motion
  group.userData.animatePhase = (config.type.charCodeAt(0) * 0.73) % (Math.PI * 2);

  const userScale = Number.isFinite(config.scale)
    ? Math.max(0.25, Math.min(3.0, config.scale))
    : 1;
  group.scale.multiplyScalar(userScale);

  return group;
}

/**
 * Animates gentle living companion motion (wing flutter, tail wag, breathing, squash-bounce, hover bob).
 */
export function animateCompanion(
  group: THREE.Group,
  elapsed: number,
  placement: CompanionPlacement
): void {
  const rig = group.userData.animRig as CompanionAnimRig | undefined;
  if (!rig) return;

  const phase = typeof group.userData.animatePhase === 'number' ? group.userData.animatePhase : 0;
  const t = elapsed + phase;
  const hovering = isHoverPlacement(placement) || Boolean(rig.isHover);

  switch (rig.mobType) {
    case 'parrot': {
      if (rig.head) {
        rig.head.rotation.y = Math.sin(t * 1.4) * 0.16;
        rig.head.rotation.z = Math.sin(t * 0.9) * 0.08;
      }
      if (rig.tail) {
        rig.tail.rotation.x = 0.88 + Math.sin(t * 2.6) * 0.08;
      }
      if (rig.leftWing && rig.rightWing) {
        if (hovering) {
          const flap = Math.sin(t * 18.0) * 0.52;
          rig.leftWing.rotation.z = (rig.baseWingZ ?? 1.28) + flap;
          rig.rightWing.rotation.z = -(rig.baseWingZ ?? 1.28) - flap;
          rig.bodyRoot.position.y = rig.baseBodyY + Math.sin(t * 4.5) * 0.045;
        } else {
          const breath = Math.sin(t * 2.2) * 0.03;
          rig.leftWing.rotation.z = (rig.baseWingZ ?? 0.06) + breath;
          rig.rightWing.rotation.z = -(rig.baseWingZ ?? 0.06) - breath;
        }
      }
      break;
    }

    case 'wolf': {
      if (rig.tail) {
        rig.tail.rotation.z = Math.sin(t * 7.2) * 0.34;
      }
      if (rig.head) {
        rig.head.rotation.z = Math.sin(t * 1.3) * 0.09;
      }
      rig.bodyRoot.scale.y = 1 + Math.sin(t * 2.6) * 0.018;
      if (hovering) {
        rig.bodyRoot.position.y = rig.baseBodyY + Math.sin(t * 2.8) * 0.04;
      }
      break;
    }

    case 'cat': {
      if (rig.tail) {
        if (rig.isCurled) {
          rig.tail.rotation.y = 1.95 + Math.sin(t * 1.8) * 0.06;
        } else {
          rig.tail.rotation.y = 0.35 + Math.sin(t * 2.4) * 0.24;
        }
      }
      if (rig.tailTip) {
        rig.tailTip.rotation.y = (rig.isCurled ? 0.85 : 0) + Math.sin(t * 2.4 - 0.8) * 0.18;
      }
      rig.bodyRoot.scale.y = 1 + Math.sin(t * 2.1) * (rig.isCurled ? 0.025 : 0.015);
      if (rig.head && !rig.isCurled) {
        rig.head.rotation.z = Math.sin(t * 1.1) * 0.06;
      }
      break;
    }

    case 'fox': {
      if (rig.tail) {
        if (rig.isCurled) {
          rig.tail.rotation.y = 2.55 + Math.sin(t * 1.6) * 0.05;
        } else {
          rig.tail.rotation.y = Math.sin(t * 2.6) * 0.18;
        }
      }
      rig.bodyRoot.scale.y = 1 + Math.sin(t * 2.0) * (rig.isCurled ? 0.028 : 0.016);
      if (rig.head && !rig.isCurled) {
        rig.head.rotation.z = Math.sin(t * 1.2) * 0.07;
      }
      break;
    }

    case 'axolotl': {
      if (rig.tail) {
        rig.tail.rotation.y = Math.sin(t * (hovering ? 6.2 : 2.8)) * (hovering ? 0.28 : 0.12);
      }
      if (rig.gills) {
        rig.gills.forEach((g, idx) => {
          g.rotation.y = Math.sin(t * 3.4 + idx * 0.5) * 0.14;
        });
      }
      if (hovering) {
        rig.bodyRoot.position.y = rig.baseBodyY + Math.sin(t * 2.6) * 0.05;
        rig.bodyRoot.rotation.x = Math.sin(t * 2.6 - 0.6) * 0.06;
      }
      break;
    }

    case 'allay': {
      rig.bodyRoot.position.y = rig.baseBodyY + Math.sin(t * 3.0) * 0.055;
      rig.bodyRoot.rotation.z = Math.sin(t * 1.6) * 0.06;
      if (rig.leftWing && rig.rightWing) {
        const flutter = Math.sin(t * 15.0) * 0.42;
        rig.leftWing.rotation.y = flutter;
        rig.rightWing.rotation.y = -flutter;
      }
      if (rig.pointLight && rig.baseLightIntensity) {
        rig.pointLight.intensity = rig.baseLightIntensity * (0.9 + 0.18 * Math.sin(t * 4.2));
      }
      break;
    }

    case 'bee': {
      if (rig.leftWing && rig.rightWing) {
        const buzz = Math.sin(t * 36.0) * 0.54;
        rig.leftWing.rotation.z = 0.22 + buzz;
        rig.rightWing.rotation.z = -0.22 - buzz;
      }
      if (hovering) {
        rig.bodyRoot.position.y = rig.baseBodyY + Math.sin(t * 4.2) * 0.055;
        rig.bodyRoot.position.x = Math.sin(t * 2.1) * 0.025;
      }
      break;
    }

    case 'creeper': {
      if (rig.head) {
        rig.head.rotation.y = Math.sin(t * 1.1) * 0.14;
        rig.head.rotation.x = Math.sin(t * 0.8) * 0.05;
      }
      if (rig.chargeShell) {
        const mat = rig.chargeShell.material as THREE.MeshStandardMaterial;
        if (mat.map) {
          mat.map.offset.set((t * 0.28) % 1, (t * 0.42) % 1);
        }
        mat.opacity = 0.38 + 0.14 * Math.sin(t * 5.0);
      }
      if (rig.pointLight && rig.baseLightIntensity) {
        rig.pointLight.intensity = rig.baseLightIntensity * (0.85 + 0.25 * Math.sin(t * 6.5));
      }
      break;
    }

    case 'slime': {
      if (rig.magmaSlices && rig.magmaSlices.length > 0) {
        const lift = Math.max(0, Math.sin(t * 2.6)) * 0.032;
        rig.magmaSlices.forEach((slice, idx) => {
          const baseY = typeof slice.userData.baseY === 'number' ? slice.userData.baseY : slice.position.y;
          slice.position.y = baseY + idx * lift;
        });
        if (rig.pointLight && rig.baseLightIntensity) {
          rig.pointLight.intensity = rig.baseLightIntensity * (0.9 + 0.22 * Math.sin(t * 5.2));
        }
      } else {
        // Juicy classic slime squash & stretch breathing
        const s = Math.sin(t * 3.4);
        rig.bodyRoot.scale.set(1 - s * 0.045, 1 + s * 0.06, 1 - s * 0.045);
      }
      if (hovering) {
        rig.bodyRoot.position.y = rig.baseBodyY + Math.sin(t * 3.0) * 0.045;
      }
      break;
    }

    case 'pig': {
      if (rig.head) {
        rig.head.rotation.x = Math.sin(t * 2.0) * 0.06;
        rig.head.rotation.y = Math.sin(t * 1.1) * 0.1;
      }
      if (rig.tail) {
        rig.tail.rotation.z = Math.sin(t * 5.2) * 0.22;
      }
      if (hovering) {
        rig.bodyRoot.position.y = rig.baseBodyY + Math.sin(t * 2.8) * 0.04;
      }
      break;
    }
  }
}

export function disposeCompanionMesh(group: THREE.Group): void {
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
// Crisp 48x48 Cached 2D Companion Face Icons (UI Grid)
// ============================================================================

const companionThumbCache = new Map<string, string>();

export function getCompanionThumbnail(
  type: Exclude<CompanionType, 'none'>,
  variant?: string
): string {
  const meta = COMPANION_META_MAP.get(type);
  if (!meta) return '';
  const v = variant || meta.defaultVariant;
  const key = `${type}:${v}`;
  const cached = companionThumbCache.get(key);
  if (cached !== undefined) return cached;

  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  // Draw crisp 8x8 pixel-art face scaled 5x into centered 40x40 frame (4px margin)
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(4 + x * 5, 4 + y * 5, w * 5, h * 5);
  };

  switch (type) {
    case 'parrot': {
      const p = PARROT_PALETTES[v] ?? PARROT_PALETTES.red;
      px(3, -1, 2, 2, p.crest);
      px(1, 1, 6, 7, p.body);
      px(1, 3, 2, 3, p.cheek);
      px(5, 3, 2, 3, p.cheek);
      px(2, 3, 1, 2, '#0f172a');
      px(5, 3, 1, 2, '#0f172a');
      px(3, 4, 2, 3, p.beak);
      px(3, 6, 2, 2, '#1e293b');
      break;
    }
    case 'wolf': {
      const p = WOLF_PALETTES[v] ?? WOLF_PALETTES.classic;
      px(0, -1, 2, 2, p.furDark);
      px(6, -1, 2, 2, p.furDark);
      px(0, 1, 8, 6, p.fur);
      px(0, 1, 8, 1, p.furDark);
      px(1, 3, 2, 1, '#ffffff');
      px(5, 3, 2, 1, '#ffffff');
      px(2, 3, 1, 1, '#0f172a');
      px(5, 3, 1, 1, '#0f172a');
      px(2, 4, 4, 3, p.snout);
      px(3, 4, 2, 1, '#18181b');
      px(0, 7, 8, 1, p.collar);
      break;
    }
    case 'cat': {
      const p = CAT_PALETTES[v] ?? CAT_PALETTES.tabby;
      px(1, 0, 2, 2, v === 'ragdoll' ? p.stripe : p.base);
      px(5, 0, 2, 2, v === 'ragdoll' ? p.stripe : p.base);
      px(0, 2, 8, 6, p.base);
      if (v === 'ragdoll') px(1, 3, 6, 4, p.stripe);
      if (v === 'calico') {
        px(0, 2, 3, 3, '#ea580c');
        px(5, 2, 3, 2, '#1f2937');
      }
      px(1, 4, 2, 2, p.eye);
      px(5, 4, 2, 2, p.eye);
      px(2, 4, 1, 2, '#09090b');
      px(5, 4, 1, 2, '#09090b');
      px(2, 6, 4, 2, p.belly);
      px(3, 6, 2, 1, p.nose);
      break;
    }
    case 'fox': {
      const p = FOX_PALETTES[v] ?? FOX_PALETTES.red;
      px(0, 0, 2, 2, p.socks);
      px(6, 0, 2, 2, p.socks);
      px(0, 2, 8, 5, p.fur);
      px(0, 5, 8, 2, p.cheek);
      px(1, 4, 2, 1, '#ffffff');
      px(5, 4, 2, 1, '#ffffff');
      px(2, 4, 1, 1, p.eye);
      px(5, 4, 1, 1, p.eye);
      px(2, 6, 4, 2, p.fur);
      px(3, 6, 2, 1, '#18181b');
      break;
    }
    case 'axolotl': {
      const p = AXOLOTL_PALETTES[v] ?? AXOLOTL_PALETTES.lucy;
      // Iconic feathery gills sticking out left & right
      px(-1, 2, 2, 1, p.gills);
      px(-1, 4, 2, 1, p.gills);
      px(-1, 6, 2, 1, p.gills);
      px(7, 2, 2, 1, p.gills);
      px(7, 4, 2, 1, p.gills);
      px(7, 6, 2, 1, p.gills);
      px(2, 1, 4, 1, p.gills);
      px(1, 2, 6, 5, p.body);
      px(2, 5, 4, 2, p.belly);
      px(2, 3, 1, 1, p.eye);
      px(5, 3, 1, 1, p.eye);
      px(2, 5, 4, 1, p.eye);
      break;
    }
    case 'allay': {
      const isGold = v === 'gold';
      const main = isGold ? '#fbbf24' : '#38bdf8';
      const light = isGold ? '#fef08a' : '#bae6fd';
      const eye = isGold ? '#78350f' : '#082f49';
      px(1, 1, 6, 6, main);
      px(1, 1, 6, 2, light);
      px(2, 3, 1, 3, eye);
      px(5, 3, 1, 3, eye);
      px(2, 3, 1, 1, '#ffffff');
      px(5, 3, 1, 1, '#ffffff');
      break;
    }
    case 'bee': {
      px(2, 0, 1, 2, '#291a0d');
      px(5, 0, 1, 2, '#291a0d');
      px(0, 2, 8, 6, '#facc15');
      px(0, 6, 8, 2, '#eab308');
      px(0, 3, 2, 3, '#0f172a');
      px(6, 3, 2, 3, '#0f172a');
      px(0, 3, 1, 2, '#38bdf8');
      px(7, 3, 1, 2, '#38bdf8');
      if (v === 'pollen') {
        px(2, 6, 1, 1, '#fef9c3');
        px(5, 7, 1, 1, '#fef9c3');
        px(3, 5, 1, 1, '#fef9c3');
      }
      break;
    }
    case 'creeper': {
      const charged = v === 'charged';
      if (charged) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.fillRect(1, 1, 46, 46);
      }
      const greens = ['#4da83b', '#3d912f', '#5cba47', '#6bc955'];
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          px(x, y, 1, 1, greens[(x * 3 + y * 5) % greens.length]);
        }
      }
      px(1, 2, 2, 2, '#09090b');
      px(5, 2, 2, 2, '#09090b');
      px(3, 4, 2, 2, '#09090b');
      px(2, 5, 4, 2, '#09090b');
      px(2, 7, 1, 1, '#09090b');
      px(5, 7, 1, 1, '#09090b');
      break;
    }
    case 'slime': {
      if (v === 'magma') {
        px(0, 0, 8, 8, '#292524');
        px(0, 2, 8, 1, '#f97316');
        px(0, 5, 8, 1, '#ea580c');
        px(1, 3, 2, 2, '#f97316');
        px(5, 3, 2, 2, '#f97316');
        px(2, 3, 1, 1, '#fef08a');
        px(5, 3, 1, 1, '#fef08a');
      } else {
        px(0, 0, 8, 8, '#86efac');
        px(1, 1, 6, 6, '#22c55e');
        px(1, 2, 2, 2, '#14532d');
        px(5, 2, 2, 2, '#14532d');
        px(4, 5, 1, 1, '#14532d');
      }
      break;
    }
    case 'pig': {
      const muddy = v === 'muddy';
      px(0, 0, 8, 8, '#f4a6b8');
      if (muddy) {
        px(0, 0, 5, 2, '#78350f');
        px(2, -1, 1, 1, '#16a34a');
        px(1, -1, 2, 1, '#f43f5e');
      }
      px(0, 3, 1, 1, '#18181b');
      px(1, 3, 1, 1, '#ffffff');
      px(6, 3, 1, 1, '#ffffff');
      px(7, 3, 1, 1, '#18181b');
      px(2, 4, 4, 3, '#f9becb');
      px(2, 5, 1, 1, '#6b2737');
      px(5, 5, 1, 1, '#6b2737');
      break;
    }
  }

  const url = c.toDataURL('image/png');
  companionThumbCache.set(key, url);
  return url;
}
