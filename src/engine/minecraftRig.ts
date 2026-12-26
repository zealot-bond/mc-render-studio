import * as THREE from 'three';
import type {
  CompanionConfig,
  CompanionPlacement,
  HeldItemConfig,
  HeldItemType,
  LimbBendStyle,
  OuterLayerMode,
  PoseJoints,
  ShadingStyle,
  SkinModelType,
} from '../types/studio';
import {
  createHeldItemObject,
  disposeItemObject,
  updateItemVisuals,
} from './minecraftItems';
import {
  animateCompanion,
  createCompanionMesh,
  disposeCompanionMesh,
} from './companionMobs';

/** 1 Minecraft pixel = 1/16 world unit (total 32px height = 2.0 world units). */
export const PX = 1 / 16;

interface PainterlyShaderUniforms {
  uStyleMode: { value: number }; // 0 = realistic, 1 = painterly, 2 = cel
  uPainterlyStrength: { value: number };
  uEdgeHighlight: { value: number };
  uEdgeHighlightColor: { value: THREE.Color };
  uShadowTintColor: { value: THREE.Color };
  uCartoonGlow: { value: number };
  uKeyDirWorld: { value: THREE.Vector3 };
  uRimDirWorld: { value: THREE.Vector3 };
}

/**
 * Injects an illustrated Painterly / Anime-Cel Cartoon Glow pass directly into
 * MeshStandardMaterial via `onBeforeCompile`. Preserves real 3D PCF shadows,
 * crisp nearest-neighbor skin pixels, and vertex-colored 3D outer layers while
 * adding cool-tinted painted shadows, subtle diagonal brush facets, razor-sharp
 * painted white rim-edge highlights, and airy cartoon glow.
 */
function applyPainterlyCartoonShader(
  material: THREE.MeshStandardMaterial,
  uniforms: PainterlyShaderUniforms,
  cacheSuffix: string,
  hasPaintEdgeAttr = false
): void {
  material.customProgramCacheKey = () =>
    `skinforge-painterly-v2-${cacheSuffix}-${hasPaintEdgeAttr ? 'edge' : 'plain'}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uStyleMode = uniforms.uStyleMode;
    shader.uniforms.uPainterlyStrength = uniforms.uPainterlyStrength;
    shader.uniforms.uEdgeHighlight = uniforms.uEdgeHighlight;
    shader.uniforms.uEdgeHighlightColor = uniforms.uEdgeHighlightColor;
    shader.uniforms.uShadowTintColor = uniforms.uShadowTintColor;
    shader.uniforms.uCartoonGlow = uniforms.uCartoonGlow;
    shader.uniforms.uKeyDirWorld = uniforms.uKeyDirWorld;
    shader.uniforms.uRimDirWorld = uniforms.uRimDirWorld;

    const edgeAttrDecl = hasPaintEdgeAttr ? 'attribute vec4 aPaintEdge;\n' : '';
    const edgeAttrAssign = hasPaintEdgeAttr
      ? 'vPaintEdge = aPaintEdge;'
      : 'vPaintEdge = vec4(1.0, 1.0, 1.0, 1.0);';

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
${edgeAttrDecl}varying vec3 vPaintWorldNormal;
varying vec3 vPaintWorldPos;
varying vec3 vPaintLocalPos;
varying vec4 vPaintEdge;`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vPaintLocalPos = position;
vPaintWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
vPaintWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
${edgeAttrAssign}`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uStyleMode;
uniform float uPainterlyStrength;
uniform float uEdgeHighlight;
uniform vec3 uEdgeHighlightColor;
uniform vec3 uShadowTintColor;
uniform float uCartoonGlow;
uniform vec3 uKeyDirWorld;
uniform vec3 uRimDirWorld;
varying vec3 vPaintWorldNormal;
varying vec3 vPaintWorldPos;
varying vec3 vPaintLocalPos;
varying vec4 vPaintEdge;`
      )
      .replace(
        '#include <opaque_fragment>',
        `if (uStyleMode > 0.5 && uPainterlyStrength > 0.005) {
  vec3 pAlbedo = max(diffuseColor.rgb, vec3(0.0005));
  vec3 pWn = normalize(vPaintWorldNormal);
  vec3 pKeyDir = normalize(uKeyDirWorld);
  vec3 pRimDir = normalize(uRimDirWorld);
  vec3 pViewDir = normalize(vViewPosition);
  vec3 pViewN = normalize(normal);

  // Extract real Three.js lighting + PCF cast shadow factor relative to pure albedo
  float pOutLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  float pAlbLum = max(dot(pAlbedo, vec3(0.2126, 0.7152, 0.0722)), 0.02);
  float pRealLit = clamp(pOutLum / pAlbLum, 0.0, 2.2);
  float pNdl = dot(pWn, pKeyDir);
  float pLightSignal = clamp(pRealLit * 0.58 + (pNdl * 0.5 + 0.5) * 0.42, 0.0, 1.6);

  // Crisp painterly stepped cel shading (smooth illustrated ramp in Painterly; tighter in Anime Cel)
  float isCel = step(1.5, uStyleMode);
  float bandShadow = mix(
    smoothstep(0.24, 0.44, pLightSignal),
    smoothstep(0.34, 0.40, pLightSignal),
    isCel
  );
  float bandBright = mix(
    smoothstep(0.60, 0.82, pLightSignal),
    smoothstep(0.68, 0.74, pLightSignal),
    isCel
  );

  // Stylized painted diagonal planar facets (subtle illustrated light planes across sleeves & clothes)
  float d1 = sin(vPaintLocalPos.x * 11.0 + vPaintLocalPos.y * 7.5 + vPaintLocalPos.z * 9.0) * 0.5 + 0.5;
  float d2 = sin(vPaintLocalPos.x * -7.0 + vPaintLocalPos.y * 9.5 + vPaintLocalPos.z * 6.0) * 0.5 + 0.5;
  float facetStep = smoothstep(0.46, 0.62, d1 * 0.62 + d2 * 0.38) - 0.45;
  float brushFacet = facetStep * 0.12 * (1.0 - isCel * 0.45);

  // Clean vivid painted color response (keeps whites crisp & colors rich like anime artwork)
  float pLuma = dot(pAlbedo, vec3(0.2126, 0.7152, 0.0722));
  vec3 vividAlbedo = clamp(mix(vec3(pLuma), pAlbedo, 1.15), 0.0, 1.0);

  // Cool-tinted painted shadow tone (white shades to clean ice-blue-slate; colors stay saturated & deep)
  vec3 coolShadowTint = mix(vec3(0.44, 0.48, 0.68), clamp(uShadowTintColor * 0.92 + vec3(0.10), 0.18, 0.92), 0.74);
  vec3 shadowTone = vividAlbedo * coolShadowTint * 0.92;
  vec3 midTone = vividAlbedo * (0.98 + brushFacet);
  vec3 litTone = vividAlbedo * (1.13 + brushFacet * 1.1) * vec3(1.015, 1.005, 0.995);

  vec3 painted = mix(shadowTone, midTone, bandShadow);
  painted = mix(painted, litTone, bandBright);

  // Preserve subtle scene/environment light harmony
  painted = mix(painted, outgoingLight * 1.02, 0.14);

  // RAZOR-SHARP PAINTED WHITE RIM-EDGE HIGHLIGHTS (artistically directional — lit & rim-facing edges, never uniform wireframe!)
  float fresnel = 1.0 - max(dot(pViewDir, pViewN), 0.0);
  // vPaintEdge holds physical world-space distance to the 4 edges of this face (1.0 = far from edge)
  // Slightly soften bottom-facing edge (vPaintEdge.w) so highlights kiss top & vertical rim strokes like hand-painted art
  float minEdgeDist = min(min(vPaintEdge.x, vPaintEdge.y), min(vPaintEdge.z, vPaintEdge.w + 0.0045));
  float edgeWidth = mix(0.0065, 0.0115, clamp(uEdgeHighlight, 0.0, 1.0));
  float edgeAA = max(fwidth(minEdgeDist) * 1.15, 0.0018);
  float geomRimLine = 1.0 - smoothstep(edgeWidth - edgeAA, edgeWidth + edgeAA, minEdgeDist);

  // Directionally sculpt highlights: bright on rim-lit & grazing side edges, subtle on front planes, muted in deep shadow
  float rimSide = smoothstep(-0.15, 0.65, dot(pWn, pRimDir));
  float keySide = smoothstep(0.05, 0.78, pNdl);
  float grazingBias = smoothstep(0.32, 0.82, fresnel);
  float topCatch = smoothstep(0.35, 0.90, pWn.y) * 0.45;
  float dirMask = clamp(grazingBias * (0.55 + 0.55 * max(rimSide, keySide)) + rimSide * 0.42 + topCatch, 0.0, 1.15);
  // Suppress white edge lines in deep shadowed undersides so dark folds stay painterly and rich
  float shadowGate = smoothstep(0.18, 0.55, pLightSignal + grazingBias * 0.45);
  float edgeWeight = dirMask * shadowGate;

  // Only extreme grazing silhouettes (>84 deg) get a subtle curved rim on smooth cylindrical joint caps
  float extremeGrazing = smoothstep(0.84, 0.96, fresnel) * clamp(max(rimSide, keySide) + 0.2, 0.0, 1.0) * 0.50;

  float edgeMask = clamp(max(geomRimLine * edgeWeight, extremeGrazing), 0.0, 1.0) * uEdgeHighlight;
  painted = mix(painted, uEdgeHighlightColor * 1.30, edgeMask * 0.84) + uEdgeHighlightColor * (edgeMask * 0.22);

  // Subtle airy illustrated inner glow (gentle luminous lift on lit top planes & rim edges)
  float topLift = smoothstep(0.25, 0.95, pWn.y) * 0.06;
  float rimSheen = smoothstep(0.55, 0.94, fresnel) * 0.12 * (0.35 + 0.65 * max(rimSide, keySide));
  painted += mix(vividAlbedo, uEdgeHighlightColor, 0.58) * (topLift + rimSheen) * uCartoonGlow;

  outgoingLight = mix(outgoingLight, painted, clamp(uPainterlyStrength, 0.0, 1.0));
}
#include <opaque_fragment>`
      );
  };
  material.needsUpdate = true;
}

/** Subtle X separation between torso/arms and left/right legs to prevent inner-seam Z-fighting. */
const SEAM_SEP = 0.0025;

interface UVRect {
  px: number;
  py: number;
  pw: number;
  ph: number;
}

interface BoxUVMap {
  posX: UVRect; // +X (Character's Left)
  negX: UVRect; // -X (Character's Right)
  posY: UVRect; // +Y (Top)
  negY: UVRect; // -Y (Bottom)
  posZ: UVRect; // +Z (Front)
  negZ: UVRect; // -Z (Back)
}

type FaceKey = keyof BoxUVMap;

/**
 * Standard Minecraft 64x64 UV box layout for a full (unsplit) box at (u, v) of size (w, h, d).
 */
function fullBoxUV(u: number, v: number, w: number, h: number, d: number): BoxUVMap {
  return {
    posY: { px: u + d, py: v, pw: w, ph: d },
    negY: { px: u + d + w, py: v, pw: w, ph: d },
    negX: { px: u, py: v + d, pw: d, ph: h },
    posZ: { px: u + d, py: v + d, pw: w, ph: h },
    posX: { px: u + d + w, py: v + d, pw: d, ph: h },
    negZ: { px: u + 2 * d + w, py: v + d, pw: w, ph: h },
  };
}

/**
 * Upper 6px half of a 12px limb UV box (seamless UV split across the elbow/knee).
 */
function upperLimbUV(u: number, v: number, w: number, d: number): BoxUVMap {
  const halfH = 6;
  return {
    posY: { px: u + d, py: v, pw: w, ph: d },
    // Internal joint cap samples the seam row so no stray pixels appear in blocky bends
    negY: { px: u + d, py: v + d + halfH - 1, pw: w, ph: 1 },
    negX: { px: u, py: v + d, pw: d, ph: halfH },
    posZ: { px: u + d, py: v + d, pw: w, ph: halfH },
    posX: { px: u + d + w, py: v + d, pw: d, ph: halfH },
    negZ: { px: u + 2 * d + w, py: v + d, pw: w, ph: halfH },
  };
}

/**
 * Lower 6px half of a 12px limb UV box (seamless UV split across the elbow/knee).
 */
function lowerLimbUV(u: number, v: number, w: number, d: number): BoxUVMap {
  const halfH = 6;
  return {
    // Internal joint cap samples the seam row
    posY: { px: u + d, py: v + d + halfH, pw: w, ph: 1 },
    negY: { px: u + d + w, py: v, pw: w, ph: d },
    negX: { px: u, py: v + d + halfH, pw: d, ph: halfH },
    posZ: { px: u + d, py: v + d + halfH, pw: w, ph: halfH },
    posX: { px: u + d + w, py: v + d + halfH, pw: d, ph: halfH },
    negZ: { px: u + 2 * d + w, py: v + d + halfH, pw: w, ph: halfH },
  };
}

interface BoxGeometryOptions {
  inflate?: number;
  skipTopCap?: boolean;
  skipBottomCap?: boolean;
}

/**
 * Creates a crisp Minecraft UV-mapped box BufferGeometry.
 * When `skipTopCap` or `skipBottomCap` is enabled (for split limb `standardOuter` shells),
 * omits the cut seam cap completely and keeps the seam-side Y bound un-inflated so upper
 * and lower outer shells meet flush at the elbow/knee with zero interpenetration or slice plates.
 */
function createBoxPartGeometry(
  wPx: number,
  hPx: number,
  dPx: number,
  uvMap: BoxUVMap,
  options?: BoxGeometryOptions
): THREE.BufferGeometry {
  const inflate = options?.inflate ?? 0;
  const skipTopCap = options?.skipTopCap ?? false;
  const skipBottomCap = options?.skipBottomCap ?? false;

  const hw = (wPx * PX) / 2;
  const hh = (hPx * PX) / 2;
  const hd = (dPx * PX) / 2;

  const x0 = -hw - inflate;
  const x1 = hw + inflate;
  const y0 = -hh - (skipBottomCap ? 0 : inflate);
  const y1 = hh + (skipTopCap ? 0 : inflate);
  const z0 = -hd - inflate;
  const z1 = hd + inflate;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const paintEdges: number[] = [];
  const indices: number[] = [];

  const eps = 0.0001;

  const pushFace = (
    key: FaceKey,
    tl: [number, number, number],
    tr: [number, number, number],
    bl: [number, number, number],
    br: [number, number, number],
    n: [number, number, number]
  ) => {
    const r = uvMap[key];
    const u0 = r.px / 64 + eps;
    const u1 = (r.px + r.pw) / 64 - eps;
    const vTop = 1 - r.py / 64 - eps;
    const vBot = 1 - (r.py + r.ph) / 64 + eps;

    const fw = Math.hypot(tr[0] - tl[0], tr[1] - tl[1], tr[2] - tl[2]);
    const fh = Math.hypot(bl[0] - tl[0], bl[1] - tl[1], bl[2] - tl[2]);
    // Exclude internal elbow/knee split seam from painted rim highlight so sleeves stay seamless
    const isSideFace = key === 'posX' || key === 'negX' || key === 'posZ' || key === 'negZ';
    const topOff = isSideFace && skipTopCap ? 1.0 : 0.0;
    const botOff = isSideFace && skipBottomCap ? 1.0 : 0.0;

    const base = positions.length / 3;
    positions.push(...tl, ...tr, ...bl, ...br);
    normals.push(...n, ...n, ...n, ...n);
    uvs.push(u0, vTop, u1, vTop, u0, vBot, u1, vBot);
    // (distLeft, distRight, distTop, distBottom) in world units
    paintEdges.push(
      0, fw, topOff, fh + botOff,
      fw, 0, topOff, fh + botOff,
      0, fw, fh + topOff, botOff,
      fw, 0, fh + topOff, botOff
    );
    // Outward CCW winding: (TL, BL, TR) & (BL, BR, TR)
    indices.push(base, base + 2, base + 1, base + 2, base + 3, base + 1);
  };

  // +X (Character's Left)
  pushFace('posX', [x1, y1, z1], [x1, y1, z0], [x1, y0, z1], [x1, y0, z0], [1, 0, 0]);
  // -X (Character's Right)
  pushFace('negX', [x0, y1, z0], [x0, y1, z1], [x0, y0, z0], [x0, y0, z1], [-1, 0, 0]);
  // +Y (Top)
  if (!skipTopCap) {
    pushFace('posY', [x0, y1, z0], [x1, y1, z0], [x0, y1, z1], [x1, y1, z1], [0, 1, 0]);
  }
  // -Y (Bottom)
  if (!skipBottomCap) {
    pushFace('negY', [x0, y0, z1], [x1, y0, z1], [x0, y0, z0], [x1, y0, z0], [0, -1, 0]);
  }
  // +Z (Front)
  pushFace('posZ', [x0, y1, z1], [x1, y1, z1], [x0, y0, z1], [x1, y0, z1], [0, 0, 1]);
  // -Z (Back)
  pushFace('negZ', [x1, y1, z0], [x0, y1, z0], [x1, y0, z0], [x0, y0, z0], [0, 0, -1]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aPaintEdge', new THREE.Float32BufferAttribute(paintEdges, 4));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

// ============================================================================
// Watertight Unified Padded 3D Occupancy Grid Extruded Outer Layer Builder
// Zero corner notches, zero hidden double walls, zero coplanar Z-fighting,
// zero negative-embed self-shadow striping, full HD (64/128/256) support!
// ============================================================================

function getPixelRGBA(
  img: ImageData,
  x: number,
  y: number
): [number, number, number, number] {
  if (x < 0 || x >= img.width || y < 0 || y >= img.height) {
    return [0, 0, 0, 0];
  }
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
}

/**
 * Builds a single merged, watertight, neighbor-culled, vertex-colored 3D voxel extrusion
 * BufferGeometry from a unified padded 3D occupancy grid `(W+2) x (H+2) x (D+2)`.
 * Automatically scales voxel density to match native skin resolution (`scale = width / 64`).
 */
function buildExtrudedOuterLayerGeometry(
  wPx: number,
  hPx: number,
  dPx: number,
  uvMap: BoxUVMap,
  skinData: ImageData,
  thickness: number,
  options?: { skipTopCap?: boolean; skipBottomCap?: boolean }
): THREE.BufferGeometry | null {
  const skipTopCap = options?.skipTopCap ?? false;
  const skipBottomCap = options?.skipBottomCap ?? false;

  const scale = Math.max(1, Math.round(skinData.width / 64));
  const W = wPx * scale;
  const H = hPx * scale;
  const D = dPx * scale;
  const subPX = PX / scale;

  const NX = W + 2;
  const NY = H + 2;
  const NZ = D + 2;
  const totalCells = NX * NY * NZ;

  // 0 = empty, 1 = extruded outer voxel, 2 = solid base body interior (blocks hidden inner walls)
  const occ = new Uint8Array(totalCells);
  const rgb = new Uint8Array(totalCells * 3);

  const cellIdx = (gx: number, gy: number, gz: number): number =>
    (gy * NZ + gz) * NX + gx;

  // Mark solid base body interior (1..W, 1..H, 1..D)
  for (let gy = 1; gy <= H; gy++) {
    for (let gz = 1; gz <= D; gz++) {
      let idx = cellIdx(1, gy, gz);
      for (let gx = 1; gx <= W; gx++, idx++) {
        occ[idx] = 2;
      }
    }
  }

  let hasAnyVoxel = false;
  const setOuterVoxel = (
    gx: number,
    gy: number,
    gz: number,
    r: number,
    g: number,
    b: number
  ): void => {
    const idx = cellIdx(gx, gy, gz);
    occ[idx] = 1;
    const c = idx * 3;
    rgb[c] = r;
    rgb[c + 1] = g;
    rgb[c + 2] = b;
    hasAnyVoxel = true;
  };

  // Populate the 6 outer face slabs from exact scaled Minecraft UV rectangles
  // 1. posZ (Front: gz = D + 1, gx = 1 + ix, gy = H - iy)
  {
    const rect = uvMap.posZ;
    const bx = rect.px * scale;
    const by = rect.py * scale;
    for (let iy = 0; iy < H; iy++) {
      for (let ix = 0; ix < W; ix++) {
        const [r, g, b, a] = getPixelRGBA(skinData, bx + ix, by + iy);
        if (a >= 128) setOuterVoxel(1 + ix, H - iy, D + 1, r, g, b);
      }
    }
  }
  // 2. negZ (Back: gz = 0, gx = W - ix, gy = H - iy)
  {
    const rect = uvMap.negZ;
    const bx = rect.px * scale;
    const by = rect.py * scale;
    for (let iy = 0; iy < H; iy++) {
      for (let ix = 0; ix < W; ix++) {
        const [r, g, b, a] = getPixelRGBA(skinData, bx + ix, by + iy);
        if (a >= 128) setOuterVoxel(W - ix, H - iy, 0, r, g, b);
      }
    }
  }
  // 3. posX (Left: gx = W + 1, gz = D - ix, gy = H - iy)
  {
    const rect = uvMap.posX;
    const bx = rect.px * scale;
    const by = rect.py * scale;
    for (let iy = 0; iy < H; iy++) {
      for (let ix = 0; ix < D; ix++) {
        const [r, g, b, a] = getPixelRGBA(skinData, bx + ix, by + iy);
        if (a >= 128) setOuterVoxel(W + 1, H - iy, D - ix, r, g, b);
      }
    }
  }
  // 4. negX (Right: gx = 0, gz = 1 + ix, gy = H - iy)
  {
    const rect = uvMap.negX;
    const bx = rect.px * scale;
    const by = rect.py * scale;
    for (let iy = 0; iy < H; iy++) {
      for (let ix = 0; ix < D; ix++) {
        const [r, g, b, a] = getPixelRGBA(skinData, bx + ix, by + iy);
        if (a >= 128) setOuterVoxel(0, H - iy, 1 + ix, r, g, b);
      }
    }
  }
  // 5. posY (Top: gy = H + 1, gx = 1 + ix, gz = 1 + iy)
  if (!skipTopCap) {
    const rect = uvMap.posY;
    const bx = rect.px * scale;
    const by = rect.py * scale;
    for (let iy = 0; iy < D; iy++) {
      for (let ix = 0; ix < W; ix++) {
        const [r, g, b, a] = getPixelRGBA(skinData, bx + ix, by + iy);
        if (a >= 128) setOuterVoxel(1 + ix, H + 1, 1 + iy, r, g, b);
      }
    }
  }
  // 6. negY (Bottom: gy = 0, gx = 1 + ix, gz = D - iy)
  if (!skipBottomCap) {
    const rect = uvMap.negY;
    const bx = rect.px * scale;
    const by = rect.py * scale;
    for (let iy = 0; iy < D; iy++) {
      for (let ix = 0; ix < W; ix++) {
        const [r, g, b, a] = getPixelRGBA(skinData, bx + ix, by + iy);
        if (a >= 128) setOuterVoxel(1 + ix, 0, D - iy, r, g, b);
      }
    }
  }

  if (!hasAnyVoxel) return null;

  // Fill the 12 edge miter strips wherever BOTH adjacent face voxels are opaque
  const edgeX = [0, W + 1];
  const edgeY = [0, H + 1];
  const edgeZ = [0, D + 1];

  // 4 vertical edges (along Y)
  for (const ex of edgeX) {
    const exIn = ex === 0 ? 1 : W;
    for (const ez of edgeZ) {
      const ezIn = ez === 0 ? 1 : D;
      for (let gy = 1; gy <= H; gy++) {
        if (occ[cellIdx(exIn, gy, ez)] === 1 && occ[cellIdx(ex, gy, ezIn)] === 1) {
          occ[cellIdx(ex, gy, ez)] = 1;
        }
      }
    }
  }
  // 4 X-aligned horizontal edges (along X)
  for (const ey of edgeY) {
    if ((ey === 0 && skipBottomCap) || (ey === H + 1 && skipTopCap)) continue;
    const eyIn = ey === 0 ? 1 : H;
    for (const ez of edgeZ) {
      const ezIn = ez === 0 ? 1 : D;
      for (let gx = 1; gx <= W; gx++) {
        if (occ[cellIdx(gx, eyIn, ez)] === 1 && occ[cellIdx(gx, ey, ezIn)] === 1) {
          occ[cellIdx(gx, ey, ez)] = 1;
        }
      }
    }
  }
  // 4 Z-aligned horizontal edges (along Z)
  for (const ex of edgeX) {
    const exIn = ex === 0 ? 1 : W;
    for (const ey of edgeY) {
      if ((ey === 0 && skipBottomCap) || (ey === H + 1 && skipTopCap)) continue;
      const eyIn = ey === 0 ? 1 : H;
      for (let gz = 1; gz <= D; gz++) {
        if (occ[cellIdx(exIn, ey, gz)] === 1 && occ[cellIdx(ex, eyIn, gz)] === 1) {
          occ[cellIdx(ex, ey, gz)] = 1;
        }
      }
    }
  }

  // Fill the 8 corner miter cubes wherever ALL 3 touching edge strips are occupied
  for (const ex of edgeX) {
    const exIn = ex === 0 ? 1 : W;
    for (const ey of edgeY) {
      if ((ey === 0 && skipBottomCap) || (ey === H + 1 && skipTopCap)) continue;
      const eyIn = ey === 0 ? 1 : H;
      for (const ez of edgeZ) {
        const ezIn = ez === 0 ? 1 : D;
        if (
          occ[cellIdx(exIn, ey, ez)] === 1 &&
          occ[cellIdx(ex, eyIn, ez)] === 1 &&
          occ[cellIdx(ex, ey, ezIn)] === 1
        ) {
          occ[cellIdx(ex, ey, ez)] = 1;
        }
      }
    }
  }

  // Build exact non-uniform grid plane coordinates (strict contact at base bounds; zero embed)
  const hw = (wPx * PX) / 2;
  const hh = (hPx * PX) / 2;
  const hd = (dPx * PX) / 2;

  const xs = new Float32Array(NX + 1);
  xs[0] = -hw - thickness;
  xs[1] = -hw;
  for (let k = 2; k <= W; k++) xs[k] = -hw + (k - 1) * subPX;
  xs[W + 1] = hw;
  xs[W + 2] = hw + thickness;

  const ys = new Float32Array(NY + 1);
  ys[0] = -hh - thickness;
  ys[1] = -hh;
  for (let k = 2; k <= H; k++) ys[k] = -hh + (k - 1) * subPX;
  ys[H + 1] = hh;
  ys[H + 2] = hh + thickness;

  const zs = new Float32Array(NZ + 1);
  zs[0] = -hd - thickness;
  zs[1] = -hd;
  for (let k = 2; k <= D; k++) zs[k] = -hd + (k - 1) * subPX;
  zs[D + 1] = hd;
  zs[D + 2] = hd + thickness;

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const paintEdges: number[] = [];
  const indices: number[] = [];
  const tmpColor = new THREE.Color();

  const resolveLinearColor = (
    gx: number,
    gy: number,
    gz: number,
    axis: 'x' | 'y' | 'z'
  ): [number, number, number] => {
    const onX = gx === 0 || gx === W + 1;
    const onY = gy === 0 || gy === H + 1;
    const onZ = gz === 0 || gz === D + 1;
    const boundaryCount = (onX ? 1 : 0) + (onY ? 1 : 0) + (onZ ? 1 : 0);

    let sr = 0;
    let sg = 0;
    let sb = 0;

    if (boundaryCount === 1) {
      const c = cellIdx(gx, gy, gz) * 3;
      sr = rgb[c];
      sg = rgb[c + 1];
      sb = rgb[c + 2];
    } else {
      const ix = gx === 0 ? 1 : gx === W + 1 ? W : gx;
      const iy = gy === 0 ? 1 : gy === H + 1 ? H : gy;
      const iz = gz === 0 ? 1 : gz === D + 1 ? D : gz;

      if (axis === 'x' && onX) {
        const c = cellIdx(gx, iy, iz) * 3;
        sr = rgb[c];
        sg = rgb[c + 1];
        sb = rgb[c + 2];
      } else if (axis === 'y' && onY) {
        const c = cellIdx(ix, gy, iz) * 3;
        sr = rgb[c];
        sg = rgb[c + 1];
        sb = rgb[c + 2];
      } else if (axis === 'z' && onZ) {
        const c = cellIdx(ix, iy, gz) * 3;
        sr = rgb[c];
        sg = rgb[c + 1];
        sb = rgb[c + 2];
      } else {
        // Exposed end-cap of an edge miter strip: blend the adjacent face pixels smoothly
        let count = 0;
        if (onX) {
          const c = cellIdx(gx, iy, iz) * 3;
          sr += rgb[c];
          sg += rgb[c + 1];
          sb += rgb[c + 2];
          count++;
        }
        if (onY) {
          const c = cellIdx(ix, gy, iz) * 3;
          sr += rgb[c];
          sg += rgb[c + 1];
          sb += rgb[c + 2];
          count++;
        }
        if (onZ) {
          const c = cellIdx(ix, iy, gz) * 3;
          sr += rgb[c];
          sg += rgb[c + 1];
          sb += rgb[c + 2];
          count++;
        }
        if (count > 0) {
          sr /= count;
          sg /= count;
          sb /= count;
        }
      }
    }

    tmpColor.setRGB(sr / 255, sg / 255, sb / 255, THREE.SRGBColorSpace);
    return [tmpColor.r, tmpColor.g, tmpColor.b];
  };

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    n: [number, number, number],
    r: number,
    g: number,
    b: number,
    expL: boolean,
    expR: boolean,
    expT: boolean,
    expB: boolean
  ) => {
    const fw = Math.hypot(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]);
    const fh = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const lOff = expL ? 0.0 : 1.0;
    const rOff = expR ? 0.0 : 1.0;
    const tOff = expT ? 0.0 : 1.0;
    const bOff = expB ? 0.0 : 1.0;
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    normals.push(...n, ...n, ...n, ...n);
    colors.push(r, g, b, r, g, b, r, g, b, r, g, b);
    // p0=TL, p1=BL, p2=BR, p3=TR
    paintEdges.push(
      lOff, fw + rOff, tOff, fh + bOff,
      lOff, fw + rOff, fh + tOff, bOff,
      fw + lOff, rOff, fh + tOff, bOff,
      fw + lOff, rOff, tOff, fh + bOff
    );
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  const isOccupied = (gx: number, gy: number, gz: number): boolean => {
    if (gx < 0 || gx >= NX || gy < 0 || gy >= NY || gz < 0 || gz >= NZ) {
      return false;
    }
    return occ[cellIdx(gx, gy, gz)] !== 0;
  };

  // Emit ONLY strictly outward-exposed quads for outer shell cells (occ === 1)
  for (let gy = 0; gy < NY; gy++) {
    const y0 = ys[gy];
    const y1 = ys[gy + 1];
    const yBoundary = gy === 0 || gy === NY - 1;

    for (let gz = 0; gz < NZ; gz++) {
      const z0 = zs[gz];
      const z1 = zs[gz + 1];
      const zBoundary = gz === 0 || gz === NZ - 1;

      for (let gx = 0; gx < NX; gx++) {
        // Fast skip interior base-body cells
        if (!yBoundary && !zBoundary && gx > 0 && gx < NX - 1) {
          gx = NX - 2; // Loop increment moves directly to gx = NX - 1
          continue;
        }

        if (occ[cellIdx(gx, gy, gz)] !== 1) continue;

        const x0 = xs[gx];
        const x1 = xs[gx + 1];

        // +Z (p0=x0,y1 p1=x0,y0 p2=x1,y0 p3=x1,y1 => L=-x, R=+x, T=+y, B=-y)
        if (!isOccupied(gx, gy, gz + 1)) {
          const [r, g, b] = resolveLinearColor(gx, gy, gz, 'z');
          pushQuad(
            [x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [0, 0, 1], r, g, b,
            !isOccupied(gx - 1, gy, gz),
            !isOccupied(gx + 1, gy, gz),
            !isOccupied(gx, gy + 1, gz),
            !isOccupied(gx, gy - 1, gz)
          );
        }
        // -Z (p0=x1,y1 p1=x1,y0 p2=x0,y0 p3=x0,y1 => L=+x, R=-x, T=+y, B=-y)
        if (!isOccupied(gx, gy, gz - 1)) {
          const [r, g, b] = resolveLinearColor(gx, gy, gz, 'z');
          pushQuad(
            [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [0, 0, -1], r, g, b,
            !isOccupied(gx + 1, gy, gz),
            !isOccupied(gx - 1, gy, gz),
            !isOccupied(gx, gy + 1, gz),
            !isOccupied(gx, gy - 1, gz)
          );
        }
        // +X (p0=z1,y1 p1=z1,y0 p2=z0,y0 p3=z0,y1 => L=+z, R=-z, T=+y, B=-y)
        if (!isOccupied(gx + 1, gy, gz)) {
          const [r, g, b] = resolveLinearColor(gx, gy, gz, 'x');
          pushQuad(
            [x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [1, 0, 0], r, g, b,
            !isOccupied(gx, gy, gz + 1),
            !isOccupied(gx, gy, gz - 1),
            !isOccupied(gx, gy + 1, gz),
            !isOccupied(gx, gy - 1, gz)
          );
        }
        // -X (p0=z0,y1 p1=z0,y0 p2=z1,y0 p3=z1,y1 => L=-z, R=+z, T=+y, B=-y)
        if (!isOccupied(gx - 1, gy, gz)) {
          const [r, g, b] = resolveLinearColor(gx, gy, gz, 'x');
          pushQuad(
            [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [-1, 0, 0], r, g, b,
            !isOccupied(gx, gy, gz - 1),
            !isOccupied(gx, gy, gz + 1),
            !isOccupied(gx, gy + 1, gz),
            !isOccupied(gx, gy - 1, gz)
          );
        }
        // +Y (p0=x0,z0 p1=x0,z1 p2=x1,z1 p3=x1,z0 => L=-x, R=+x, T=-z, B=+z)
        if (!isOccupied(gx, gy + 1, gz)) {
          const [r, g, b] = resolveLinearColor(gx, gy, gz, 'y');
          pushQuad(
            [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], r, g, b,
            !isOccupied(gx - 1, gy, gz),
            !isOccupied(gx + 1, gy, gz),
            !isOccupied(gx, gy, gz - 1),
            !isOccupied(gx, gy, gz + 1)
          );
        }
        // -Y (p0=x0,z1 p1=x0,z0 p2=x1,z0 p3=x1,z1 => L=-x, R=+x, T=+z, B=-z)
        if (!isOccupied(gx, gy - 1, gz)) {
          const [r, g, b] = resolveLinearColor(gx, gy, gz, 'y');
          pushQuad(
            [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0], r, g, b,
            !isOccupied(gx - 1, gy, gz),
            !isOccupied(gx + 1, gy, gz),
            !isOccupied(gx, gy, gz + 1),
            !isOccupied(gx, gy, gz - 1)
          );
        }
      }
    }
  }

  if (positions.length === 0) return null;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('aPaintEdge', new THREE.Float32BufferAttribute(paintEdges, 4));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

// ============================================================================
// Articulated Minecraft Character Rig (Dual-Hand Items + 10 Companions)
// ============================================================================

interface PartBundle {
  parent: THREE.Group;
  baseMesh: THREE.Mesh;
  standardOuter: THREE.Mesh;
  extrudedOuter: THREE.Mesh | null;
  wPx: number;
  hPx: number;
  dPx: number;
  outerUV: BoxUVMap;
  thickness: number;
  offset: [number, number, number];
  skipTopCap?: boolean;
  skipBottomCap?: boolean;
}

const DEFAULT_HAND_CONFIG: HeldItemConfig = {
  itemId: 'none',
  enchanted: false,
  scale: 1,
};

const DEFAULT_COMPANION_CONFIG: CompanionConfig = {
  type: 'none',
  variant: 'red',
  placement: 'left-shoulder',
  scale: 1,
};

function isSameItemConfig(a: HeldItemConfig, b: HeldItemConfig): boolean {
  return (
    a.itemId === b.itemId &&
    a.enchanted === b.enchanted &&
    Math.abs(a.scale - b.scale) < 1e-4
  );
}

function isSameCompanionConfig(a: CompanionConfig, b: CompanionConfig): boolean {
  return (
    a.type === b.type &&
    a.variant === b.variant &&
    a.placement === b.placement &&
    Math.abs(a.scale - b.scale) < 1e-4
  );
}

export class MinecraftRig {
  /** World-space anchor group (SceneRenderer sets `root.position.y = playerOffsetY` cleanly). */
  public readonly root: THREE.Group;

  /** Internal body root receiving pose `rootPos` and `rootRot`. */
  private readonly bodyRoot: THREE.Group;

  /** Ground/hover/behind companion anchor staying level at `y = 0` while tracking body yaw. */
  private readonly companionFloorPivot: THREE.Group;

  // Articulated joint hierarchy
  private readonly pelvisPivot: THREE.Group;
  private readonly torsoPivot: THREE.Group;
  private readonly headPivot: THREE.Group;
  private readonly rightArmUpperPivot: THREE.Group;
  private readonly rightArmLowerPivot: THREE.Group;
  private readonly leftArmUpperPivot: THREE.Group;
  private readonly leftArmLowerPivot: THREE.Group;
  private readonly rightLegUpperPivot: THREE.Group;
  private readonly rightLegLowerPivot: THREE.Group;
  private readonly leftLegUpperPivot: THREE.Group;
  private readonly leftLegLowerPivot: THREE.Group;

  // Dual-hand item pivots, cape & companion
  private readonly rightHandPivot: THREE.Group;
  private readonly leftHandPivot: THREE.Group;
  private readonly capePivot: THREE.Group;
  private capeMesh: THREE.Mesh;
  private capeMaterial: THREE.MeshStandardMaterial;
  private capeBaseAngleRad = THREE.MathUtils.degToRad(12);

  private rightHandGroup: THREE.Group | null = null;
  private leftHandGroup: THREE.Group | null = null;
  private rightHandConfig: HeldItemConfig = { ...DEFAULT_HAND_CONFIG };
  private leftHandConfig: HeldItemConfig = { ...DEFAULT_HAND_CONFIG };

  private companionGroup: THREE.Group | null = null;
  private companionConfig: CompanionConfig = { ...DEFAULT_COMPANION_CONFIG };

  // Smooth bend & seam-seal joint fill meshes (ALL have castShadow = false!)
  private readonly jointCaps: {
    rightElbow: THREE.Mesh;
    leftElbow: THREE.Mesh;
    rightKnee: THREE.Mesh;
    leftKnee: THREE.Mesh;
    pelvis: THREE.Mesh;
    rightHip: THREE.Mesh;
    leftHip: THREE.Mesh;
    neck: THREE.Mesh;
  };

  // Shared materials (IDENTICAL roughness & metalness across base, standard outer, and extruded!)
  private readonly baseMaterial: THREE.MeshStandardMaterial;
  private readonly standardOuterMaterial: THREE.MeshStandardMaterial;
  private readonly extrudedMaterial: THREE.MeshStandardMaterial;
  private readonly painterlyUniforms: PainterlyShaderUniforms;

  // Parts registry for model/skin/layer rebuilds
  private parts: PartBundle[] = [];
  private currentSkinCanvas: HTMLCanvasElement | null = null;
  private currentSkinTexture: THREE.CanvasTexture | null = null;
  private currentModel: SkinModelType = 'classic';
  private outerLayerMode: OuterLayerMode = 'extruded';
  private bendStyle: LimbBendStyle = 'smooth';
  private selfShadowsEnabled = true;
  private lastJoints: PoseJoints | null = null;

  // Scratch math objects for zero-GC gravity alignment of lanterns & fishing lines
  private readonly tmpParentWorldQuat = new THREE.Quaternion();
  private readonly tmpTargetWorldQuat = new THREE.Quaternion();
  private readonly tmpBodyWorldQuat = new THREE.Quaternion();
  private readonly tmpFwdVec = new THREE.Vector3();
  private readonly tmpUpAxis = new THREE.Vector3(0, 1, 0);

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'MinecraftCharacterRoot';

    this.bodyRoot = new THREE.Group();
    this.bodyRoot.name = 'MinecraftBodyRoot';
    this.bodyRoot.rotation.order = 'YXZ';
    this.root.add(this.bodyRoot);

    this.companionFloorPivot = new THREE.Group();
    this.companionFloorPivot.name = 'CompanionFloorPivot';
    this.root.add(this.companionFloorPivot);

    this.painterlyUniforms = {
      uStyleMode: { value: 1 }, // painterly default
      uPainterlyStrength: { value: 0.88 },
      uEdgeHighlight: { value: 0.84 },
      uEdgeHighlightColor: { value: new THREE.Color('#ffffff') },
      uShadowTintColor: { value: new THREE.Color('#5c6ec2') },
      uCartoonGlow: { value: 0.65 },
      uKeyDirWorld: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
      uRimDirWorld: { value: new THREE.Vector3(-0.52, 0.50, -0.68).normalize() },
    };

    // Base body is ALWAYS opaque (no alphaTest => zero X-ray holes!)
    this.baseMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
      transparent: false,
      side: THREE.FrontSide,
    });
    applyPainterlyCartoonShader(this.baseMaterial, this.painterlyUniforms, 'base', true);

    // Cutout alpha-test outer shell (transparent: false + depthWrite: true fixes depth-sorting glitches!)
    this.standardOuterMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
      transparent: false,
      alphaTest: 0.5,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    applyPainterlyCartoonShader(
      this.standardOuterMaterial,
      this.painterlyUniforms,
      'standard-outer',
      true
    );

    // Identical roughness & metalness to baseMaterial (zero specular brightness seams!)
    this.extrudedMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.FrontSide,
    });
    applyPainterlyCartoonShader(this.extrudedMaterial, this.painterlyUniforms, 'extruded', true);

    // --- Build Pivot Hierarchy (feet cleanly at y = 0, total height = 2.0) ---
    // Pelvis plug pivot at hips (y = 12 * PX = 0.75), smoothly rotated at 0.5 * torso rotation
    this.pelvisPivot = new THREE.Group();
    this.pelvisPivot.position.set(0, 12 * PX, 0);
    this.pelvisPivot.rotation.order = 'YXZ';
    this.bodyRoot.add(this.pelvisPivot);

    // Torso pivot at hips (y = 12 * PX = 0.75)
    this.torsoPivot = new THREE.Group();
    this.torsoPivot.position.set(0, 12 * PX, 0);
    this.torsoPivot.rotation.order = 'YXZ';
    this.bodyRoot.add(this.torsoPivot);

    // Head pivot at neck (y = +12 * PX above hips => world y = 1.50)
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 12 * PX, 0);
    this.headPivot.rotation.order = 'YXZ';
    this.torsoPivot.add(this.headPivot);

    // Right Arm (character's right = -X)
    this.rightArmUpperPivot = new THREE.Group();
    this.rightArmUpperPivot.position.set(-(6 * PX + SEAM_SEP), 10 * PX, 0);
    this.rightArmUpperPivot.rotation.order = 'XYZ';
    this.torsoPivot.add(this.rightArmUpperPivot);

    this.rightArmLowerPivot = new THREE.Group();
    this.rightArmLowerPivot.position.set(0, -4 * PX, 0);
    this.rightArmLowerPivot.rotation.order = 'XYZ';
    this.rightArmUpperPivot.add(this.rightArmLowerPivot);

    this.rightHandPivot = new THREE.Group();
    this.rightHandPivot.position.set(0, -5 * PX, 1.5 * PX);
    this.rightArmLowerPivot.add(this.rightHandPivot);

    // Left Arm (character's left = +X)
    this.leftArmUpperPivot = new THREE.Group();
    this.leftArmUpperPivot.position.set(6 * PX + SEAM_SEP, 10 * PX, 0);
    this.leftArmUpperPivot.rotation.order = 'XYZ';
    this.torsoPivot.add(this.leftArmUpperPivot);

    this.leftArmLowerPivot = new THREE.Group();
    this.leftArmLowerPivot.position.set(0, -4 * PX, 0);
    this.leftArmLowerPivot.rotation.order = 'XYZ';
    this.leftArmUpperPivot.add(this.leftArmLowerPivot);

    this.leftHandPivot = new THREE.Group();
    this.leftHandPivot.position.set(0, -5 * PX, 1.5 * PX);
    this.leftArmLowerPivot.add(this.leftHandPivot);

    // Right Leg (character's right = -X, subtle X separation against inner seam Z-fighting)
    this.rightLegUpperPivot = new THREE.Group();
    this.rightLegUpperPivot.position.set(-(2 * PX + SEAM_SEP), 12 * PX, 0);
    this.rightLegUpperPivot.rotation.order = 'XYZ';
    this.bodyRoot.add(this.rightLegUpperPivot);

    this.rightLegLowerPivot = new THREE.Group();
    this.rightLegLowerPivot.position.set(0, -6 * PX, 0);
    this.rightLegLowerPivot.rotation.order = 'XYZ';
    this.rightLegUpperPivot.add(this.rightLegLowerPivot);

    // Left Leg (character's left = +X, subtle X separation against inner seam Z-fighting)
    this.leftLegUpperPivot = new THREE.Group();
    this.leftLegUpperPivot.position.set(2 * PX + SEAM_SEP, 12 * PX, 0);
    this.leftLegUpperPivot.rotation.order = 'XYZ';
    this.bodyRoot.add(this.leftLegUpperPivot);

    this.leftLegLowerPivot = new THREE.Group();
    this.leftLegLowerPivot.position.set(0, -6 * PX, 0);
    this.leftLegLowerPivot.rotation.order = 'XYZ';
    this.leftLegUpperPivot.add(this.leftLegLowerPivot);

    // Smooth bend joint fill cylinders — castShadow = false prevents ghost shadow rings!
    const makeJointCap = (widthPx: number): THREE.Mesh => {
      const geo = new THREE.CylinderGeometry(
        1.92 * PX,
        1.92 * PX,
        widthPx * PX - 0.006,
        16
      );
      geo.rotateZ(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xc88e64,
        roughness: 0.78,
        metalness: 0.02,
      });
      applyPainterlyCartoonShader(mat, this.painterlyUniforms, 'joint-cap');
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false;
      mesh.receiveShadow = this.selfShadowsEnabled;
      mesh.visible = false;
      return mesh;
    };

    const makeSeamMat = () => {
      const m = new THREE.MeshStandardMaterial({
        color: 0x1a1a20,
        roughness: 0.78,
        metalness: 0.02,
      });
      applyPainterlyCartoonShader(m, this.painterlyUniforms, 'seam-cap');
      return m;
    };

    // Compact rounded elliptical pelvis plug rotated at 0.5 * torso — never pokes out on twists!
    const pelvisGeo = new THREE.CylinderGeometry(1, 1, 2.0 * PX, 16);
    pelvisGeo.scale(3.25 * PX, 1, 1.52 * PX);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, makeSeamMat());
    pelvisMesh.castShadow = false;
    pelvisMesh.receiveShadow = this.selfShadowsEnabled;
    pelvisMesh.visible = false;
    this.pelvisPivot.add(pelvisMesh);

    // Shrunk & lowered hip socket caps tucked strictly inside torso/thigh bounds
    const makeHipCap = (): THREE.Mesh => {
      const geo = new THREE.CylinderGeometry(1.48 * PX, 1.48 * PX, 3.55 * PX, 16);
      geo.rotateZ(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, makeSeamMat());
      mesh.position.set(0, -0.45 * PX, 0);
      mesh.castShadow = false;
      mesh.receiveShadow = this.selfShadowsEnabled;
      mesh.visible = false;
      return mesh;
    };
    const rightHipMesh = makeHipCap();
    const leftHipMesh = makeHipCap();
    this.rightLegUpperPivot.add(rightHipMesh);
    this.leftLegUpperPivot.add(leftHipMesh);

    // Compact inner neck plug sealing extreme head tilts (hidden in blocky/neutral poses)
    const neckMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.58 * PX, 1.58 * PX, 2.0 * PX, 12),
      makeSeamMat()
    );
    neckMesh.position.set(0, 12 * PX, 0);
    neckMesh.castShadow = false;
    neckMesh.receiveShadow = this.selfShadowsEnabled;
    neckMesh.visible = false;
    this.torsoPivot.add(neckMesh);

    this.jointCaps = {
      rightElbow: makeJointCap(4),
      leftElbow: makeJointCap(4),
      rightKnee: makeJointCap(4),
      leftKnee: makeJointCap(4),
      pelvis: pelvisMesh,
      rightHip: rightHipMesh,
      leftHip: leftHipMesh,
      neck: neckMesh,
    };
    this.rightArmLowerPivot.add(this.jointCaps.rightElbow);
    this.leftArmLowerPivot.add(this.jointCaps.leftElbow);
    this.rightLegLowerPivot.add(this.jointCaps.rightKnee);
    this.leftLegLowerPivot.add(this.jointCaps.leftKnee);

    // Cape attachment at upper back
    this.capePivot = new THREE.Group();
    this.capePivot.position.set(0, 11.5 * PX, -2.15 * PX);
    this.capePivot.rotation.x = this.capeBaseAngleRad;
    this.capePivot.visible = false;
    this.torsoPivot.add(this.capePivot);

    this.capeMaterial = new THREE.MeshStandardMaterial({
      color: '#4c1d95',
      roughness: 0.78,
      metalness: 0.02,
    });
    applyPainterlyCartoonShader(this.capeMaterial, this.painterlyUniforms, 'cape');
    const capeGeo = new THREE.BoxGeometry(10 * PX, 16 * PX, 1 * PX);
    this.capeMesh = new THREE.Mesh(capeGeo, this.capeMaterial);
    this.capeMesh.position.set(0, -8 * PX, -0.5 * PX);
    this.capeMesh.castShadow = true;
    this.capeMesh.receiveShadow = this.selfShadowsEnabled;
    this.capePivot.add(this.capeMesh);

    this.rebuildBodyGeometry('classic');
  }

  private getArmX(): number {
    const armW = this.currentModel === 'slim' ? 3 : 4;
    return (4 + armW / 2) * PX + SEAM_SEP;
  }

  /**
   * Builds or rebuilds all body parts for Classic (4px arm) or Slim (3px arm) geometry.
   */
  private rebuildBodyGeometry(model: SkinModelType): void {
    // Clean up old part meshes
    for (const part of this.parts) {
      part.parent.remove(part.baseMesh);
      part.parent.remove(part.standardOuter);
      part.baseMesh.geometry.dispose();
      part.standardOuter.geometry.dispose();
      if (part.extrudedOuter) {
        part.parent.remove(part.extrudedOuter);
        part.extrudedOuter.geometry.dispose();
      }
    }
    this.parts = [];
    this.currentModel = model;

    const armW = model === 'slim' ? 3 : 4;
    const armX = this.getArmX();
    this.rightArmUpperPivot.position.set(-armX, 10 * PX, 0);
    this.leftArmUpperPivot.position.set(armX, 10 * PX, 0);

    // Resize elbow joint fill cylinders to match classic vs slim arm width
    const updateCapWidth = (cap: THREE.Mesh, wPx: number) => {
      cap.geometry.dispose();
      const geo = new THREE.CylinderGeometry(
        1.92 * PX,
        1.92 * PX,
        wPx * PX - 0.006,
        16
      );
      geo.rotateZ(Math.PI / 2);
      cap.geometry = geo;
    };
    updateCapWidth(this.jointCaps.rightElbow, armW);
    updateCapWidth(this.jointCaps.leftElbow, armW);

    const addPart = (
      parent: THREE.Group,
      wPx: number,
      hPx: number,
      dPx: number,
      baseUV: BoxUVMap,
      outerUV: BoxUVMap,
      offset: [number, number, number],
      thickness: number,
      standardInflate: number,
      skipTopCap = false,
      skipBottomCap = false
    ) => {
      const baseGeo = createBoxPartGeometry(wPx, hPx, dPx, baseUV);
      const baseMesh = new THREE.Mesh(baseGeo, this.baseMaterial);
      baseMesh.position.set(...offset);
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = this.selfShadowsEnabled;
      parent.add(baseMesh);

      const stdGeo = createBoxPartGeometry(wPx, hPx, dPx, outerUV, {
        inflate: standardInflate,
        skipTopCap,
        skipBottomCap,
      });
      const standardOuter = new THREE.Mesh(stdGeo, this.standardOuterMaterial);
      standardOuter.position.set(...offset);
      standardOuter.castShadow = true;
      standardOuter.receiveShadow = this.selfShadowsEnabled;
      standardOuter.visible = this.outerLayerMode === 'standard';
      parent.add(standardOuter);

      this.parts.push({
        parent,
        baseMesh,
        standardOuter,
        extrudedOuter: null,
        wPx,
        hPx,
        dPx,
        outerUV,
        thickness,
        offset,
        skipTopCap,
        skipBottomCap,
      });
    };

    // 1. Head (8x8x8) & Hat Overlay (extrudes proudly for 3D curls/helmets/visors)
    addPart(
      this.headPivot,
      8,
      8,
      8,
      fullBoxUV(0, 0, 8, 8, 8),
      fullBoxUV(32, 0, 8, 8, 8),
      [0, 4 * PX, 0],
      0.036,
      0.031
    );

    // 2. Torso (8x12x4) & Jacket Overlay (3D gold chain, armor plates, scarves)
    addPart(
      this.torsoPivot,
      8,
      12,
      4,
      fullBoxUV(16, 16, 8, 12, 4),
      fullBoxUV(16, 32, 8, 12, 4),
      [0, 6 * PX, 0],
      0.030,
      0.018
    );

    // 3. Right Arm Upper (armW x 6 x 4) & Lower (armW x 6 x 4)
    addPart(
      this.rightArmUpperPivot,
      armW,
      6,
      4,
      upperLimbUV(40, 16, armW, 4),
      upperLimbUV(40, 32, armW, 4),
      [0, -1 * PX, 0],
      0.028,
      0.018,
      false,
      true
    );
    addPart(
      this.rightArmLowerPivot,
      armW,
      6,
      4,
      lowerLimbUV(40, 16, armW, 4),
      lowerLimbUV(40, 32, armW, 4),
      [0, -3 * PX, 0],
      0.028,
      0.018,
      true,
      false
    );

    // 4. Left Arm Upper & Lower
    addPart(
      this.leftArmUpperPivot,
      armW,
      6,
      4,
      upperLimbUV(32, 48, armW, 4),
      upperLimbUV(48, 48, armW, 4),
      [0, -1 * PX, 0],
      0.028,
      0.018,
      false,
      true
    );
    addPart(
      this.leftArmLowerPivot,
      armW,
      6,
      4,
      lowerLimbUV(32, 48, armW, 4),
      lowerLimbUV(48, 48, armW, 4),
      [0, -3 * PX, 0],
      0.028,
      0.018,
      true,
      false
    );

    // 5. Right Leg Upper & Lower
    addPart(
      this.rightLegUpperPivot,
      4,
      6,
      4,
      upperLimbUV(0, 16, 4, 4),
      upperLimbUV(0, 32, 4, 4),
      [0, -3 * PX, 0],
      0.028,
      0.018,
      false,
      true
    );
    addPart(
      this.rightLegLowerPivot,
      4,
      6,
      4,
      lowerLimbUV(0, 16, 4, 4),
      lowerLimbUV(0, 32, 4, 4),
      [0, -3 * PX, 0],
      0.028,
      0.018,
      true,
      false
    );

    // 6. Left Leg Upper & Lower
    addPart(
      this.leftLegUpperPivot,
      4,
      6,
      4,
      upperLimbUV(16, 48, 4, 4),
      upperLimbUV(0, 48, 4, 4),
      [0, -3 * PX, 0],
      0.028,
      0.018,
      false,
      true
    );
    addPart(
      this.leftLegLowerPivot,
      4,
      6,
      4,
      lowerLimbUV(16, 48, 4, 4),
      lowerLimbUV(0, 48, 4, 4),
      [0, -3 * PX, 0],
      0.028,
      0.018,
      true,
      false
    );

    // Dynamically refresh shield offsets & shoulder companion position for Classic vs Slim arm width
    this.updateHandItemArmFit('right');
    this.updateHandItemArmFit('left');
    this.positionCompanion();

    // Rebuild 3D extruded outer layers if we already have a skin canvas
    if (this.currentSkinCanvas) {
      this.rebuildExtrudedLayers(this.currentSkinCanvas);
      this.updateJointCapColors(this.currentSkinCanvas);
    }
  }

  /**
   * Rebuilds the merged watertight 3D volumetric extruded outer layer meshes from skin pixels
   * (supporting native 64x64, 128x128, and 256x256 HD skins).
   */
  private rebuildExtrudedLayers(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    for (const part of this.parts) {
      if (part.extrudedOuter) {
        part.parent.remove(part.extrudedOuter);
        part.extrudedOuter.geometry.dispose();
        part.extrudedOuter = null;
      }

      const geo = buildExtrudedOuterLayerGeometry(
        part.wPx,
        part.hPx,
        part.dPx,
        part.outerUV,
        imgData,
        part.thickness,
        { skipTopCap: part.skipTopCap, skipBottomCap: part.skipBottomCap }
      );

      if (geo) {
        const mesh = new THREE.Mesh(geo, this.extrudedMaterial);
        mesh.position.set(...part.offset);
        mesh.castShadow = true;
        mesh.receiveShadow = this.selfShadowsEnabled;
        mesh.visible = this.outerLayerMode === 'extruded';
        part.parent.add(mesh);
        part.extrudedOuter = mesh;
      }
    }
  }

  /**
   * Samples elbow (BACK / negZ outer hinge), knee (FRONT / posZ outer hinge), waist, hip,
   * and neck seam rows, compositing opaque outer-layer pixels over base pixels when outer
   * layers are active and scaling cleanly for HD skins.
   */
  private updateJointCapColors(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const scale = Math.max(1, Math.round(canvas.width / 64));
    const useOuter = this.outerLayerMode !== 'off';

    const sampleCompositeRow = (
      baseU: number,
      baseV: number,
      w: number,
      rows: number,
      outerU?: number,
      outerV?: number
    ): THREE.Color => {
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;

      const sw = w * scale;
      const sh = rows * scale;
      const bx = baseU * scale;
      const by = baseV * scale;
      const ox = outerU !== undefined ? outerU * scale : -1;
      const oy = outerV !== undefined ? outerV * scale : -1;

      for (let dy = 0; dy < sh; dy++) {
        for (let dx = 0; dx < sw; dx++) {
          let pr = 0;
          let pg = 0;
          let pb = 0;
          let pa = 0;

          if (useOuter && ox >= 0 && oy >= 0) {
            const [or, og, ob, oa] = getPixelRGBA(data, ox + dx, oy + dy);
            if (oa >= 128) {
              pr = or;
              pg = og;
              pb = ob;
              pa = oa;
            }
          }

          if (pa < 128) {
            [pr, pg, pb, pa] = getPixelRGBA(data, bx + dx, by + dy);
          }

          if (pa >= 128) {
            r += pr;
            g += pg;
            b += pb;
            count++;
          }
        }
      }

      const c = new THREE.Color();
      if (count > 0) {
        c.setRGB(r / count / 255, g / count / 255, b / count / 255, THREE.SRGBColorSpace);
      }
      return c;
    };

    const armW = this.currentModel === 'slim' ? 3 : 4;

    // Elbows bend forward (-X), exposing the BACK (negZ) outer hinge!
    // Right arm negZ: x = 40 + 8 + armW = 48 + armW, seam rows y = 25..26 (outer y = 41..42)
    (this.jointCaps.rightElbow.material as THREE.MeshStandardMaterial).color.copy(
      sampleCompositeRow(48 + armW, 25, armW, 2, 48 + armW, 41)
    );
    // Left arm negZ: base x = 32 + 8 + armW = 40 + armW (y = 57..58), outer x = 48 + 8 + armW = 56 + armW (y = 57..58)
    (this.jointCaps.leftElbow.material as THREE.MeshStandardMaterial).color.copy(
      sampleCompositeRow(40 + armW, 57, armW, 2, 56 + armW, 57)
    );

    // Knees bend backward (+X), exposing the FRONT (posZ) outer hinge!
    (this.jointCaps.rightKnee.material as THREE.MeshStandardMaterial).color.copy(
      sampleCompositeRow(4, 25, 4, 2, 4, 41)
    );
    (this.jointCaps.leftKnee.material as THREE.MeshStandardMaterial).color.copy(
      sampleCompositeRow(20, 57, 4, 2, 4, 57)
    );

    // Pelvis/waistband, hips & neck
    (this.jointCaps.pelvis.material as THREE.MeshStandardMaterial).color.copy(
      sampleCompositeRow(20, 31, 8, 1, 20, 47)
    );
    (this.jointCaps.rightHip.material as THREE.MeshStandardMaterial).color.copy(
      sampleCompositeRow(4, 20, 4, 1, 4, 36)
    );
    (this.jointCaps.leftHip.material as THREE.MeshStandardMaterial).color.copy(
      sampleCompositeRow(20, 52, 4, 1, 4, 52)
    );
    (this.jointCaps.neck.material as THREE.MeshStandardMaterial).color.copy(
      sampleCompositeRow(10, 15, 4, 1)
    );
  }

  /**
   * Applies a normalized skin canvas (64x64, 128x128, or 256x256) and model type ('classic' | 'slim').
   */
  public setSkin(canvas: HTMLCanvasElement, model: SkinModelType): void {
    this.currentSkinCanvas = canvas;

    if (this.currentSkinTexture) {
      this.currentSkinTexture.dispose();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    this.currentSkinTexture = texture;

    this.baseMaterial.map = texture;
    this.baseMaterial.needsUpdate = true;
    this.standardOuterMaterial.map = texture;
    this.standardOuterMaterial.needsUpdate = true;

    if (model !== this.currentModel) {
      this.rebuildBodyGeometry(model);
    } else {
      this.rebuildExtrudedLayers(canvas);
      this.updateJointCapColors(canvas);
    }
  }

  public setOuterLayerMode(mode: OuterLayerMode): void {
    this.outerLayerMode = mode;
    for (const part of this.parts) {
      part.standardOuter.visible = mode === 'standard';
      if (part.extrudedOuter) {
        part.extrudedOuter.visible = mode === 'extruded';
      }
    }
    if (this.currentSkinCanvas) {
      this.updateJointCapColors(this.currentSkinCanvas);
    }
    this.positionCompanion();
  }

  public setLimbBendStyle(style: LimbBendStyle): void {
    this.bendStyle = style;
    if (this.lastJoints) {
      this.updateJointCapVisibility(this.lastJoints);
    }
  }

  /**
   * Sets IDENTICAL roughness and metalness across base, standard outer, extruded outer,
   * and joint cap materials so zero specular seams appear between base and outer layers.
   */
  public setMaterialParams(roughness: number, metalness: number): void {
    this.baseMaterial.roughness = roughness;
    this.baseMaterial.metalness = metalness;
    this.standardOuterMaterial.roughness = roughness;
    this.standardOuterMaterial.metalness = metalness;
    this.extrudedMaterial.roughness = roughness;
    this.extrudedMaterial.metalness = metalness;

    for (const cap of Object.values(this.jointCaps)) {
      const m = cap.material as THREE.MeshStandardMaterial;
      m.roughness = roughness;
      m.metalness = metalness;
    }
  }

  /**
   * Updates live Painterly / Anime-Cel Cartoon Glow shader uniforms across all character materials.
   */
  public setPainterlyShading(params: {
    shadingStyle: ShadingStyle;
    painterlyStrength: number;
    edgeHighlight: number;
    edgeHighlightColor: string;
    shadowTintColor: string;
    cartoonGlow: number;
  }): void {
    const modeVal =
      params.shadingStyle === 'realistic' ? 0 : params.shadingStyle === 'cel' ? 2 : 1;
    this.painterlyUniforms.uStyleMode.value = modeVal;
    this.painterlyUniforms.uPainterlyStrength.value = THREE.MathUtils.clamp(
      params.painterlyStrength,
      0,
      1
    );
    this.painterlyUniforms.uEdgeHighlight.value = THREE.MathUtils.clamp(
      params.edgeHighlight,
      0,
      1
    );
    this.painterlyUniforms.uEdgeHighlightColor.value.set(params.edgeHighlightColor || '#ffffff');
    this.painterlyUniforms.uShadowTintColor.value.set(params.shadowTintColor || '#5c6ec2');
    this.painterlyUniforms.uCartoonGlow.value = THREE.MathUtils.clamp(params.cartoonGlow, 0, 1);
  }

  /**
   * Syncs normalized world-space Key and Rim light directions to the Painterly shader
   * so cel bands and crisp painted rim edges track the live 2D Light Direction Pad.
   */
  public setLightDirections(keyDir: THREE.Vector3, rimDir: THREE.Vector3): void {
    if (keyDir.lengthSq() > 1e-6) {
      this.painterlyUniforms.uKeyDirWorld.value.copy(keyDir).normalize();
    }
    if (rimDir.lengthSq() > 1e-6) {
      this.painterlyUniforms.uRimDirWorld.value.copy(rimDir).normalize();
    }
  }

  /**
   * Toggles character self-shadows cleanly (`receiveShadow` on character meshes) while
   * preserving `castShadow` so the character still casts crisp ground/scene shadows.
   */
  public setSelfShadows(enabled: boolean): void {
    this.selfShadowsEnabled = enabled;

    for (const part of this.parts) {
      part.baseMesh.receiveShadow = enabled;
      part.standardOuter.receiveShadow = enabled;
      if (part.extrudedOuter) {
        part.extrudedOuter.receiveShadow = enabled;
      }
    }
    for (const cap of Object.values(this.jointCaps)) {
      cap.receiveShadow = enabled;
    }
    this.capeMesh.receiveShadow = enabled;

    const applyToSubtree = (group: THREE.Group | null) => {
      if (!group) return;
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          // Do not force receiveShadow onto additive translucent glint overlays
          const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          if (mat && mat.blending === THREE.AdditiveBlending) return;
          obj.receiveShadow = enabled;
        }
      });
    };
    applyToSubtree(this.rightHandGroup);
    applyToSubtree(this.leftHandGroup);
    applyToSubtree(this.companionGroup);
  }

  // ==========================================================================
  // Dual-Hand 3D Items (54+ Minecraft Items, Independent Right & Left Hands)
  // ==========================================================================

  private updateHandItemArmFit(hand: 'right' | 'left'): void {
    const group = hand === 'right' ? this.rightHandGroup : this.leftHandGroup;
    const cfg = hand === 'right' ? this.rightHandConfig : this.leftHandConfig;
    if (!group) return;

    const sideSign = hand === 'left' ? 1 : -1;
    // Dynamically fit shield flush against Slim (3px) vs Classic (4px) forearm width
    if (cfg.itemId === 'shield') {
      const slimPullIn = this.currentModel === 'slim' ? -sideSign * 0.5 * PX : 0;
      group.position.set(slimPullIn, 0, 0);
    } else {
      group.position.set(0, 0, 0);
    }
  }

  private equipHandItem(hand: 'right' | 'left', cfg: HeldItemConfig): void {
    const normalized: HeldItemConfig = {
      itemId: cfg?.itemId || 'none',
      enchanted: Boolean(cfg?.enchanted),
      scale: Number.isFinite(cfg?.scale) ? cfg.scale : 1,
    };

    const currentCfg = hand === 'right' ? this.rightHandConfig : this.leftHandConfig;
    const currentGroup = hand === 'right' ? this.rightHandGroup : this.leftHandGroup;

    if (
      isSameItemConfig(currentCfg, normalized) &&
      (normalized.itemId === 'none' || currentGroup !== null)
    ) {
      return;
    }

    if (currentGroup) {
      currentGroup.parent?.remove(currentGroup);
      disposeItemObject(currentGroup);
      if (hand === 'right') {
        this.rightHandGroup = null;
      } else {
        this.leftHandGroup = null;
      }
    }

    if (hand === 'right') {
      this.rightHandConfig = normalized;
    } else {
      this.leftHandConfig = normalized;
    }

    if (normalized.itemId === 'none') return;

    const created = createHeldItemObject(normalized, hand);
    if (!created) return;

    created.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (mat && mat.blending === THREE.AdditiveBlending) return;
        obj.receiveShadow = this.selfShadowsEnabled;
      }
    });

    if (hand === 'right') {
      this.rightHandGroup = created;
      this.rightHandPivot.add(created);
    } else {
      this.leftHandGroup = created;
      this.leftHandPivot.add(created);
    }

    this.updateHandItemArmFit(hand);
    this.alignAllGravityItems();
  }

  private getGravityHangingPivots(group: THREE.Group | null): THREE.Object3D[] {
    if (!group) return [];
    const pivots: THREE.Object3D[] = [];
    if (group.userData.hangVertical && group.userData.hangPivot instanceof THREE.Object3D) {
      pivots.push(group.userData.hangPivot);
    }
    if (
      group.userData.verticalLinePivot instanceof THREE.Object3D &&
      !pivots.includes(group.userData.verticalLinePivot)
    ) {
      pivots.push(group.userData.verticalLinePivot);
    }
    return pivots;
  }

  /**
   * Cancels parent world X/Z pitch & roll on hanging lantern (`hangVertical && hangPivot`)
   * and fishing-line (`verticalLinePivot`) outer pivots so they ALWAYS hang straight down
   * toward world -Y while preserving horizontal yaw and letting inner sway pivots oscillate cleanly.
   */
  private alignAllGravityItems(): void {
    const rightPivots = this.getGravityHangingPivots(this.rightHandGroup);
    const leftPivots = this.getGravityHangingPivots(this.leftHandGroup);
    if (rightPivots.length === 0 && leftPivots.length === 0) return;

    this.root.updateMatrixWorld(true);
    this.bodyRoot.getWorldQuaternion(this.tmpBodyWorldQuat);

    const alignList = (pivots: THREE.Object3D[]) => {
      for (const pivot of pivots) {
        const parent = pivot.parent;
        if (!parent) continue;

        parent.getWorldQuaternion(this.tmpParentWorldQuat);

        // Preserve horizontal facing yaw of parent; fall back to bodyRoot yaw when arm is vertical
        this.tmpFwdVec.set(0, 0, 1).applyQuaternion(this.tmpParentWorldQuat);
        let horizLen = Math.hypot(this.tmpFwdVec.x, this.tmpFwdVec.z);
        if (horizLen < 1e-3) {
          this.tmpFwdVec.set(0, 0, 1).applyQuaternion(this.tmpBodyWorldQuat);
          horizLen = Math.hypot(this.tmpFwdVec.x, this.tmpFwdVec.z);
        }
        const yaw = horizLen > 1e-4 ? Math.atan2(this.tmpFwdVec.x, this.tmpFwdVec.z) : 0;

        this.tmpTargetWorldQuat.setFromAxisAngle(this.tmpUpAxis, yaw);

        pivot.quaternion
          .copy(this.tmpParentWorldQuat)
          .invert()
          .multiply(this.tmpTargetWorldQuat);
        pivot.updateMatrixWorld(true);
      }
    };

    alignList(rightPivots);
    alignList(leftPivots);
  }

  public setRightHandItem(cfg: HeldItemConfig): void {
    this.equipHandItem('right', cfg);
  }

  public setLeftHandItem(cfg: HeldItemConfig): void {
    this.equipHandItem('left', cfg);
  }

  /**
   * Legacy single-hand convenience wrapper retained for backwards compatibility.
   */
  public setHeldItem(item: HeldItemType): void {
    if (!item || item === 'none') {
      this.setRightHandItem(DEFAULT_HAND_CONFIG);
      this.setLeftHandItem(DEFAULT_HAND_CONFIG);
      return;
    }
    if (item === 'shield') {
      this.setLeftHandItem({ itemId: 'shield', enchanted: false, scale: 1 });
    } else {
      this.setRightHandItem({ itemId: item, enchanted: false, scale: 1 });
    }
  }

  // ==========================================================================
  // 3D Companion Mobs (10 Authentic Minecraft Companions, 9 Smart Placements)
  // ==========================================================================

  private positionCompanion(): void {
    if (!this.companionGroup) return;

    const placement: CompanionPlacement = this.companionConfig.placement;
    const armX = this.getArmX();

    // Detach from old parent before re-attaching
    this.companionGroup.parent?.remove(this.companionGroup);
    this.companionGroup.rotation.set(0, 0, 0);

    switch (placement) {
      case 'left-shoulder': {
        this.torsoPivot.add(this.companionGroup);
        // Exact top of shoulder (12 * PX) slightly forward so feet rest flush on shoulder
        this.companionGroup.position.set(armX, 12 * PX, 0.02);
        this.companionGroup.rotation.set(0, -0.12, 0);
        break;
      }
      case 'right-shoulder': {
        this.torsoPivot.add(this.companionGroup);
        this.companionGroup.position.set(-armX, 12 * PX, 0.02);
        this.companionGroup.rotation.set(0, 0.12, 0);
        break;
      }
      case 'head': {
        this.headPivot.add(this.companionGroup);
        const hatClearance =
          this.outerLayerMode === 'extruded'
            ? 0.032
            : this.outerLayerMode === 'standard'
              ? 0.028
              : 0;
        this.companionGroup.position.set(0, 8 * PX + hatClearance, 0);
        this.companionGroup.rotation.set(0, 0, 0);
        break;
      }
      case 'lap': {
        this.bodyRoot.add(this.companionGroup);
        this.updateCompanionLapTransform();
        break;
      }
      case 'left-ground': {
        this.companionFloorPivot.add(this.companionGroup);
        this.companionGroup.position.set(0.78, 0, 0.22);
        this.companionGroup.rotation.set(0, -0.24, 0);
        break;
      }
      case 'right-ground': {
        this.companionFloorPivot.add(this.companionGroup);
        this.companionGroup.position.set(-0.78, 0, 0.22);
        this.companionGroup.rotation.set(0, 0.24, 0);
        break;
      }
      case 'hover-left': {
        this.companionFloorPivot.add(this.companionGroup);
        this.companionGroup.position.set(0.82, 1.62, 0.15);
        this.companionGroup.rotation.set(0, -0.2, 0);
        break;
      }
      case 'hover-right': {
        this.companionFloorPivot.add(this.companionGroup);
        this.companionGroup.position.set(-0.82, 1.62, 0.15);
        this.companionGroup.rotation.set(0, 0.2, 0);
        break;
      }
      case 'behind': {
        this.companionFloorPivot.add(this.companionGroup);
        this.companionGroup.position.set(0.55, 0, -0.82);
        this.companionGroup.rotation.set(0, -0.14, 0);
        break;
      }
    }
  }

  /**
   * Computes exact top-of-thigh placement for `'lap'` companions dynamically from the
   * active pose's `leftLegUpper.x` / `rightLegUpper.x` angles so sitting pets rest flush
   * on the lap with zero floating or torso clipping.
   */
  private updateCompanionLapTransform(): void {
    if (!this.companionGroup || this.companionConfig.placement !== 'lap') return;

    const leftX = this.lastJoints?.leftLegUpper.x ?? -85;
    const rightX = this.lastJoints?.rightLegUpper.x ?? -85;
    const avgLegDeg = (leftX + rightX) * 0.5;

    if (avgLegDeg < -20) {
      // Forward kinematics of thigh upper surface at mid-thigh (0, -3.4*PX, +2.05*PX) around hip (y = 12*PX)
      const theta = THREE.MathUtils.degToRad(
        THREE.MathUtils.clamp(avgLegDeg, -110, -25)
      );
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const thighLen = -3.4 * PX;
      const thighSurfaceZ = 2.08 * PX;

      const lapY = 12 * PX + thighLen * cosT - thighSurfaceZ * sinT + 0.006;
      const lapZ = thighLen * sinT + thighSurfaceZ * cosT + 0.035;
      const gentlePitch =
        THREE.MathUtils.clamp(theta + Math.PI / 2, -0.22, 0.22) * 0.4;

      this.companionGroup.position.set(0, lapY, lapZ);
      this.companionGroup.rotation.set(gentlePitch, 0.08, 0);
    } else {
      // Standing fallback: held snugly in front of waist/arms
      this.companionGroup.position.set(0, 11.5 * PX, 0.27);
      this.companionGroup.rotation.set(0, 0.08, 0);
    }
  }

  public setCompanion(cfg: CompanionConfig): void {
    const normalized: CompanionConfig = {
      type: cfg?.type || 'none',
      variant: cfg?.variant || '',
      placement: cfg?.placement || 'left-shoulder',
      scale: Number.isFinite(cfg?.scale) ? cfg.scale : 1,
    };

    if (
      isSameCompanionConfig(this.companionConfig, normalized) &&
      (normalized.type === 'none' || this.companionGroup !== null)
    ) {
      return;
    }

    if (this.companionGroup) {
      this.companionGroup.parent?.remove(this.companionGroup);
      disposeCompanionMesh(this.companionGroup);
      this.companionGroup = null;
    }

    this.companionConfig = normalized;

    if (normalized.type === 'none') return;

    const created = createCompanionMesh(normalized);
    if (!created) return;

    created.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (mat && mat.blending === THREE.AdditiveBlending) return;
        obj.receiveShadow = this.selfShadowsEnabled;
      }
    });

    this.companionGroup = created;
    this.positionCompanion();
  }

  public setCape(enabled: boolean, color: string): void {
    this.capePivot.visible = enabled;
    this.capeMaterial.color.set(color);
  }

  /**
   * Gently animates enchanted item glint, torch/lantern flicker, cape sway, and companion
   * idle breathing / wing flutter / tail wag, keeping gravity-hanging lanterns & fishing
   * lines strictly vertical toward world -Y. Returns true if any animated effect is active.
   */
  public updateEffects(_dt: number, elapsed: number): boolean {
    let active = false;

    if (this.rightHandGroup) {
      updateItemVisuals(this.rightHandGroup, elapsed);
      if (
        this.rightHandConfig.enchanted ||
        this.rightHandGroup.userData.glintMaterial ||
        this.rightHandGroup.userData.pointLight ||
        this.rightHandGroup.userData.flameTip ||
        this.rightHandGroup.userData.bobberPivot ||
        this.rightHandGroup.userData.verticalLinePivot ||
        this.rightHandGroup.userData.hangPivot ||
        this.rightHandGroup.userData.hangSwayPivot
      ) {
        active = true;
      }
    }

    if (this.leftHandGroup) {
      updateItemVisuals(this.leftHandGroup, elapsed + 0.7);
      if (
        this.leftHandConfig.enchanted ||
        this.leftHandGroup.userData.glintMaterial ||
        this.leftHandGroup.userData.pointLight ||
        this.leftHandGroup.userData.flameTip ||
        this.leftHandGroup.userData.bobberPivot ||
        this.leftHandGroup.userData.verticalLinePivot ||
        this.leftHandGroup.userData.hangPivot ||
        this.leftHandGroup.userData.hangSwayPivot
      ) {
        active = true;
      }
    }

    // Keep outer lantern/fishing-line pivots locked vertically toward world -Y
    this.alignAllGravityItems();

    if (this.companionGroup && this.companionConfig.type !== 'none') {
      animateCompanion(this.companionGroup, elapsed, this.companionConfig.placement);
      active = true;
    }

    if (this.capePivot.visible) {
      const swayX =
        Math.sin(elapsed * 2.3) * 0.045 + Math.sin(elapsed * 4.1) * 0.015;
      const swayZ = Math.sin(elapsed * 1.6) * 0.022;
      this.capePivot.rotation.x = this.capeBaseAngleRad + swayX;
      this.capePivot.rotation.z = swayZ;
      active = true;
    }

    return active;
  }

  private updateJointCapVisibility(joints: PoseJoints): void {
    const smooth = this.bendStyle === 'smooth';

    // Check full 3D bend magnitude Math.hypot(x, y, z) > 1.5 for elbows & knees
    this.jointCaps.rightElbow.visible =
      smooth &&
      Math.hypot(joints.rightArmLower.x, joints.rightArmLower.y, joints.rightArmLower.z) > 1.5;
    this.jointCaps.leftElbow.visible =
      smooth &&
      Math.hypot(joints.leftArmLower.x, joints.leftArmLower.y, joints.leftArmLower.z) > 1.5;
    this.jointCaps.rightKnee.visible =
      smooth &&
      Math.hypot(joints.rightLegLower.x, joints.rightLegLower.y, joints.rightLegLower.z) > 1.5;
    this.jointCaps.leftKnee.visible =
      smooth &&
      Math.hypot(joints.leftLegLower.x, joints.leftLegLower.y, joints.leftLegLower.z) > 1.5;

    // Hide pelvis, hips & neck completely in blocky mode or straight/neutral poses
    const torsoTilt = Math.hypot(joints.torso.x, joints.torso.z);
    const torsoMag = Math.hypot(joints.torso.x, joints.torso.y, joints.torso.z);
    this.jointCaps.pelvis.visible = smooth && (torsoTilt > 6 || torsoMag > 10);

    const rightHipMag = Math.hypot(
      joints.rightLegUpper.x,
      joints.rightLegUpper.y,
      joints.rightLegUpper.z
    );
    const leftHipMag = Math.hypot(
      joints.leftLegUpper.x,
      joints.leftLegUpper.y,
      joints.leftLegUpper.z
    );
    this.jointCaps.rightHip.visible = smooth && (rightHipMag > 8 || torsoTilt > 8);
    this.jointCaps.leftHip.visible = smooth && (leftHipMag > 8 || torsoTilt > 8);

    const headTilt = Math.hypot(joints.head.x, joints.head.z);
    this.jointCaps.neck.visible = smooth && headTilt > 8;
  }

  /**
   * Applies articulated PoseJoints (all angles in degrees) to the character hierarchy.
   */
  public applyPose(joints: PoseJoints): void {
    this.lastJoints = joints;
    const d2r = THREE.MathUtils.degToRad;

    this.bodyRoot.position.set(joints.rootPos.x, joints.rootPos.y, joints.rootPos.z);
    this.bodyRoot.rotation.set(
      d2r(joints.rootRot.x),
      d2r(joints.rootRot.y),
      d2r(joints.rootRot.z)
    );

    // Floor companions follow horizontal position & yaw only, remaining strictly grounded at y = 0
    this.companionFloorPivot.position.set(joints.rootPos.x, 0, joints.rootPos.z);
    this.companionFloorPivot.rotation.set(0, d2r(joints.rootRot.y), 0);

    // Smooth half-torso rotation on pelvis plug so waist seals cleanly without bulging
    this.pelvisPivot.rotation.set(
      d2r(joints.torso.x * 0.5),
      d2r(joints.torso.y * 0.5),
      d2r(joints.torso.z * 0.5)
    );

    this.torsoPivot.rotation.set(
      d2r(joints.torso.x),
      d2r(joints.torso.y),
      d2r(joints.torso.z)
    );

    this.headPivot.rotation.set(
      d2r(joints.head.x),
      d2r(joints.head.y),
      d2r(joints.head.z)
    );

    this.rightArmUpperPivot.rotation.set(
      d2r(joints.rightArmUpper.x),
      d2r(joints.rightArmUpper.y),
      d2r(joints.rightArmUpper.z)
    );
    this.rightArmLowerPivot.rotation.set(
      d2r(joints.rightArmLower.x),
      d2r(joints.rightArmLower.y),
      d2r(joints.rightArmLower.z)
    );

    this.leftArmUpperPivot.rotation.set(
      d2r(joints.leftArmUpper.x),
      d2r(joints.leftArmUpper.y),
      d2r(joints.leftArmUpper.z)
    );
    this.leftArmLowerPivot.rotation.set(
      d2r(joints.leftArmLower.x),
      d2r(joints.leftArmLower.y),
      d2r(joints.leftArmLower.z)
    );

    this.rightLegUpperPivot.rotation.set(
      d2r(joints.rightLegUpper.x),
      d2r(joints.rightLegUpper.y),
      d2r(joints.rightLegUpper.z)
    );
    this.rightLegLowerPivot.rotation.set(
      d2r(joints.rightLegLower.x),
      d2r(joints.rightLegLower.y),
      d2r(joints.rightLegLower.z)
    );

    this.leftLegUpperPivot.rotation.set(
      d2r(joints.leftLegUpper.x),
      d2r(joints.leftLegUpper.y),
      d2r(joints.leftLegUpper.z)
    );
    this.leftLegLowerPivot.rotation.set(
      d2r(joints.leftLegLower.x),
      d2r(joints.leftLegLower.y),
      d2r(joints.leftLegLower.z)
    );

    // Natural reactive cape drape based on torso lean, leg stride, and jump lift
    const stride =
      Math.abs(joints.leftLegUpper.x - joints.rightLegUpper.x) * 0.22 +
      Math.max(0, joints.rootPos.y) * 28 +
      Math.max(0, joints.torso.x) * 0.6;
    this.capeBaseAngleRad = d2r(Math.min(58, 12 + stride));
    this.capePivot.rotation.x = this.capeBaseAngleRad;

    this.updateJointCapVisibility(joints);
    this.updateCompanionLapTransform();
    this.alignAllGravityItems();
  }

  public dispose(): void {
    for (const part of this.parts) {
      part.baseMesh.geometry.dispose();
      part.standardOuter.geometry.dispose();
      part.extrudedOuter?.geometry.dispose();
    }
    this.parts = [];
    for (const cap of Object.values(this.jointCaps)) {
      cap.geometry.dispose();
      (cap.material as THREE.Material).dispose();
    }
    this.capeMesh.geometry.dispose();
    this.capeMaterial.dispose();
    this.setRightHandItem(DEFAULT_HAND_CONFIG);
    this.setLeftHandItem(DEFAULT_HAND_CONFIG);
    this.setCompanion(DEFAULT_COMPANION_CONFIG);
    this.currentSkinTexture?.dispose();
    this.baseMaterial.dispose();
    this.standardOuterMaterial.dispose();
    this.extrudedMaterial.dispose();
  }
}
