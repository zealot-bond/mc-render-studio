import type { SkinModelType, SkinPresetMeta } from '../types/studio';

export const SKIN_PRESETS: SkinPresetMeta[] = [
  {
    id: 'urban-gold',
    name: 'Urban Gold',
    subtitle: 'Curly Hair · 3D Gold Chain',
    model: 'classic',
    accent: '#eab308',
  },
  {
    id: 'diamond-knight',
    name: 'Diamond Knight',
    subtitle: 'Enchanted Steel & Visor',
    model: 'classic',
    accent: '#22d3ee',
  },
  {
    id: 'emerald-mage',
    name: 'Emerald Mage',
    subtitle: 'Forest Hood & Gold Runes',
    model: 'slim',
    accent: '#10b981',
  },
  {
    id: 'crimson-ronin',
    name: 'Crimson Ronin',
    subtitle: 'Samurai Plate & Sash',
    model: 'classic',
    accent: '#ef4444',
  },
  {
    id: 'cyber-agent',
    name: 'Cyber Agent',
    subtitle: 'Techwear & Amber Visor',
    model: 'slim',
    accent: '#f59e0b',
  },
  {
    id: 'solar-paladin',
    name: 'Solar Paladin',
    subtitle: 'Ivory & Sunlit Gold',
    model: 'classic',
    accent: '#fbbf24',
  },
  {
    id: 'arctic-ranger',
    name: 'Arctic Ranger',
    subtitle: 'Fur Parka & Winter Scarf',
    model: 'classic',
    accent: '#38bdf8',
  },
  {
    id: 'shadow-ninja',
    name: 'Shadow Ninja',
    subtitle: 'Obsidian Wrap & Crimson',
    model: 'slim',
    accent: '#dc2626',
  },
];

// ============================================================================
// Pixel Painter Helpers for Standard 64x64 Minecraft UV Layout
// ============================================================================

class SkinPainter {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 64;
    this.canvas.height = 64;
    const ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Failed to create 2D canvas context for skin');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, 64, 64);
  }

  px(x: number, y: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, 1, 1);
  }

  clear(x: number, y: number, w: number, h: number): void {
    this.ctx.clearRect(x, y, w, h);
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
  }

  /**
   * Paint a subtle dithered/textured rectangle using deterministic pixel variation.
   */
  texturedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    palette: string[],
    seed = 1
  ): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const hash = Math.abs(
          Math.sin((x + dx + seed * 17) * 12.9898 + (y + dy + seed * 31) * 78.233) *
            43758.5453
        );
        const idx = Math.floor((hash % 1) * palette.length);
        this.px(x + dx, y + dy, palette[idx]);
      }
    }
  }

  /**
   * Paint all 6 faces of a standard Minecraft UV box at (u, v) with pixel size (w, h, d).
   */
  fillBox(
    u: number,
    v: number,
    w: number,
    h: number,
    d: number,
    palette: string[],
    seed = 1
  ): void {
    // Top (+Y)
    this.texturedRect(u + d, v, w, d, palette, seed + 1);
    // Bottom (-Y)
    this.texturedRect(u + d + w, v, w, d, palette, seed + 2);
    // Right (-X)
    this.texturedRect(u, v + d, d, h, palette, seed + 3);
    // Front (+Z)
    this.texturedRect(u + d, v + d, w, h, palette, seed + 4);
    // Left (+X)
    this.texturedRect(u + d + w, v + d, d, h, palette, seed + 5);
    // Back (-Z)
    this.texturedRect(u + 2 * d + w, v + d, w, h, palette, seed + 6);
  }

  /**
   * Paint a horizontal band wrapping cleanly around Right, Front, Left, Back of a UV box.
   */
  wrapBand(
    u: number,
    v: number,
    w: number,
    d: number,
    yOffset: number,
    bandHeight: number,
    color: string
  ): void {
    const totalW = 2 * d + 2 * w;
    this.rect(u, v + d + yOffset, totalW, bandHeight, color);
  }

  /**
   * Paint subtle vertical edge shading on a box's front/back/side faces for rich 3D depth.
   */
  shadeBoxEdges(
    u: number,
    v: number,
    w: number,
    h: number,
    d: number,
    shadeHex: string,
    alpha = 0.14
  ): void {
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = shadeHex;
    // Bottom rows slightly shaded
    this.ctx.fillRect(u, v + d + h - 1, 2 * d + 2 * w, 1);
    // Side creases on front & back
    this.ctx.fillRect(u + d, v + d, 1, h);
    this.ctx.fillRect(u + d + w - 1, v + d, 1, h);
    this.ctx.fillRect(u + 2 * d + w, v + d, 1, h);
    this.ctx.fillRect(u + 2 * d + 2 * w - 1, v + d, 1, h);
    this.ctx.restore();
  }

  /**
   * Paint a grid of characters onto (x, y) using a palette map ('.' or ' ' is skipped).
   */
  grid(x: number, y: number, rows: string[], palette: Record<string, string>): void {
    for (let ry = 0; ry < rows.length; ry++) {
      const row = rows[ry];
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        const col = palette[ch];
        if (col) {
          this.px(x + rx, y + ry, col);
        }
      }
    }
  }
}

// ============================================================================
// 8 Handcrafted Procedural 64x64 Minecraft Skins
// ============================================================================

function paintUrbanGold(p: SkinPainter): void {
  const skinBase = ['#c88e64', '#c1855b', '#cc9369', '#bc8056'];
  const skinShade = '#a66b43';
  const skinHighlight = '#d8a076';
  const hairDark = ['#171312', '#1f1917', '#271f1c', '#120e0d'];
  const hairHighlight = '#362b26';
  const goldBright = '#ffe169';
  const goldMid = '#f4b41a';
  const goldDeep = '#b97a08';

  // --- 1. HEAD BASE (0, 0, 8x8x8) ---
  p.fillBox(0, 0, 8, 8, 8, skinBase, 11);
  // Rich dark curly hair base covering top, back, and upper sides
  p.texturedRect(8, 0, 8, 8, hairDark, 21); // Top
  p.texturedRect(24, 8, 8, 7, hairDark, 22); // Back
  p.texturedRect(0, 8, 8, 4, hairDark, 23); // Right side upper
  p.texturedRect(0, 12, 3, 2, hairDark, 24); // Right sideburns/back hair
  p.texturedRect(16, 8, 8, 4, hairDark, 25); // Left side upper
  p.texturedRect(21, 12, 3, 2, hairDark, 26); // Left sideburns/back hair
  // Hairline on front forehead
  p.grid(
    8,
    8,
    [
      'HHHHHHHH',
      'HHhHHHhh',
      'H.SSSS.H',
      'SSSSSSSS',
      'EWbSSbWE',
      'SPSSSSPS',
      'SSsMMsSS',
      'sSSSSSSs',
    ],
    {
      H: '#181312',
      h: '#2a211d',
      S: '#c88e64',
      s: '#b4784f',
      E: '#f7f8fa', // Bright white sclera
      W: '#5c3c24', // Warm dark brown iris
      b: '#18110e', // Crisp dark pupil
      P: '#d57e74', // Subtle rosy blush pixel under eyes
      M: '#9c6241', // Subtle confident smirk/mouth
    }
  );
  // Subtle forehead highlights & nose bridge
  p.px(11, 11, skinHighlight);
  p.px(12, 11, skinHighlight);
  p.px(11, 13, '#b87d55');

  // --- 2. HAT / HAIR OVERLAY (32, 0, 8x8x8) — 3D Extruded Curly Hair Fringe! ---
  // Top curls
  p.texturedRect(40, 0, 8, 8, ['#1a1513', '#241c19', '#130f0e', '#322622'], 31);
  p.clear(41, 1, 1, 1);
  p.clear(46, 2, 1, 1);
  p.clear(43, 5, 1, 1);
  // Back curls
  p.texturedRect(56, 8, 8, 6, ['#1a1513', '#261e1a', '#130f0e', hairHighlight], 32);
  p.px(57, 14, '#1a1513');
  p.px(59, 14, '#241c19');
  p.px(61, 14, '#1a1513');
  p.px(63, 14, '#1e1715');
  // Front overhanging curly fringe (extrudes cleanly over forehead!)
  p.grid(
    40,
    8,
    [
      'HhHHhHHh',
      'HHhHHHhH',
      'hH.HH.Hh',
      'H..h...H',
      '........',
      '........',
      '........',
      '........',
    ],
    {
      H: '#181311',
      h: '#2d231f',
    }
  );
  // Right side hair curls
  p.grid(
    32,
    8,
    [
      'HhHHhHHh',
      'HHhHHHhH',
      'hHHhHHhH',
      'HHh..hHH',
      'Hh....h.',
      'H.......',
      '........',
      '........',
    ],
    {
      H: '#181311',
      h: '#2b211d',
    }
  );
  // Left side hair curls
  p.grid(
    48,
    8,
    [
      'hHHhHHhH',
      'HhHHHhHH',
      'HhHHhHHh',
      'HHh..hHH',
      '.h....hH',
      '.......H',
      '........',
      '........',
    ],
    {
      H: '#181311',
      h: '#2b211d',
    }
  );

  // --- 3. TORSO BASE (16, 16, 8x12x4) ---
  // Warm athletic tanned torso + dark charcoal fitted streetwear tank / athletic shade
  p.fillBox(16, 16, 8, 12, 4, skinBase, 41);
  // Subtle muscular chest/abs shading on bare athletic torso (matching reference vibe!)
  p.grid(
    20,
    20,
    [
      'sSSSSSSs',
      'SHHSSHHS',
      'SHSSSHSS',
      'sSssssSs',
      'SSsSSsSS',
      'SSsSSsSS',
      'sSssssSs',
      'SSsSSsSS',
      'sSSSSSSs',
      'ssssssss',
      'BBBBBBBB',
      'bbbbbbbb',
    ],
    {
      S: '#c88e64',
      s: '#b0754d',
      H: '#d79f75',
      B: '#16161a', // Waistband of black streetwear joggers
      b: '#232329',
    }
  );
  // Back shading + waistband
  p.shadeBoxEdges(16, 16, 8, 12, 4, skinShade, 0.16);
  p.wrapBand(16, 16, 8, 4, 10, 2, '#16161a');
  p.rect(23, 30, 2, 1, '#f3f4f6'); // Drawstring knot on front waistband

  // --- 4. JACKET OVERLAY (16, 32, 8x12x4) — 3D CHUNKY GOLD CHAIN NECKLACE! ---
  // Front gold chain necklace with shimmering highlights & pendant drop!
  p.grid(
    20,
    36,
    [
      '.G....G.',
      '.gG..Gg.',
      '..gGGg..',
      '...BG...',
      '...GB...',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
    ],
    {
      G: goldMid,
      g: goldDeep,
      B: goldBright,
    }
  );
  // Top shoulder collar links so the chain connects seamlessly from front to back
  p.px(21, 35, goldMid);
  p.px(21, 34, goldBright);
  p.px(21, 33, goldMid);
  p.px(21, 32, goldDeep);
  p.px(26, 35, goldMid);
  p.px(26, 34, goldBright);
  p.px(26, 33, goldMid);
  p.px(26, 32, goldDeep);
  // Back neck chain links
  p.grid(
    32,
    36,
    [
      '.gGGGGg.',
      '..gBGg..',
    ],
    {
      G: goldMid,
      g: goldDeep,
      B: goldBright,
    }
  );

  // --- 5. RIGHT ARM BASE (40, 16, 4x12x4) & SLEEVE OVERLAY (40, 32) ---
  p.fillBox(40, 16, 4, 12, 4, skinBase, 51);
  p.shadeBoxEdges(40, 16, 4, 12, 4, skinShade, 0.14);
  // Highlight on outer deltoid & bicep
  p.rect(45, 21, 2, 4, skinHighlight);
  // 3D Extruded Yellow Wristband on Right Lower Arm Sleeve Overlay!
  p.wrapBand(40, 32, 4, 4, 8, 2, '#facc15');
  p.wrapBand(40, 32, 4, 4, 9, 1, '#eab308');
  p.px(45, 44, '#fef08a'); // Shine highlight

  // --- 6. LEFT ARM BASE (32, 48, 4x12x4) & SLEEVE OVERLAY (48, 48) ---
  p.fillBox(32, 48, 4, 12, 4, skinBase, 61);
  p.shadeBoxEdges(32, 48, 4, 12, 4, skinShade, 0.14);
  p.rect(37, 53, 2, 4, skinHighlight);
  // 3D Extruded White + Silver-Grey Sporty Armband on Left Lower Arm Sleeve Overlay!
  p.wrapBand(48, 48, 4, 4, 7, 1, '#f8fafc');
  p.wrapBand(48, 48, 4, 4, 8, 1, '#cbd5e1');
  p.wrapBand(48, 48, 4, 4, 9, 1, '#f8fafc');

  // --- 7. RIGHT LEG BASE (0, 16, 4x12x4) & PANTS OVERLAY (0, 32) ---
  const pantsPalette = ['#15161a', '#1b1d22', '#121317', '#202228'];
  p.fillBox(0, 16, 4, 12, 4, pantsPalette, 71);
  // Crisp white side stripe down outer right leg (-X face at u=0, v=20, 4x12)
  p.rect(1, 20, 2, 9, '#f1f5f9');
  p.rect(2, 20, 1, 9, '#cbd5e1');
  // Stylish dark & white sneakers at bottom 3 rows
  p.wrapBand(0, 16, 4, 4, 9, 2, '#1f2937');
  p.wrapBand(0, 16, 4, 4, 11, 1, '#f8fafc'); // Crisp white sneaker sole
  p.rect(5, 29, 2, 2, '#f8fafc'); // White toe cap / laces
  p.rect(8, 16, 4, 4, '#e2e8f0'); // Bottom sole
  // 3D Pants cuff & sneaker tongue overlay
  p.wrapBand(0, 32, 4, 4, 8, 1, '#262932');
  p.rect(1, 36, 1, 8, '#ffffff'); // Raised 3D white stripe accent!
  p.rect(5, 45, 2, 1, '#ffffff');

  // --- 8. LEFT LEG BASE (16, 48, 4x12x4) & PANTS OVERLAY (0, 48) ---
  p.fillBox(16, 48, 4, 12, 4, pantsPalette, 81);
  // Crisp white side stripe down outer left leg (+X face at u=24, v=52, 4x12)
  p.rect(25, 52, 2, 9, '#f1f5f9');
  p.rect(25, 52, 1, 9, '#cbd5e1');
  // Sneakers
  p.wrapBand(16, 48, 4, 4, 9, 2, '#1f2937');
  p.wrapBand(16, 48, 4, 4, 11, 1, '#f8fafc');
  p.rect(21, 61, 2, 2, '#f8fafc');
  p.rect(24, 48, 4, 4, '#e2e8f0');
  // 3D Pants cuff & stripe overlay
  p.wrapBand(0, 48, 4, 4, 8, 1, '#262932');
  p.rect(10, 52, 1, 8, '#ffffff'); // Outer left (+X face of left pants overlay is u=8..12)
  p.rect(5, 61, 2, 1, '#ffffff');
}

function paintDiamondKnight(p: SkinPainter): void {
  const steel = ['#475569', '#526278', '#3e4b5e', '#64748b'];
  const darkSteel = ['#1e293b', '#273549', '#334155'];
  const cyanBright = '#67e8f9';
  const cyanMid = '#06b6d4';
  const cyanDeep = '#0e7490';

  // Head base: knight helm with glowing cyan eyes in dark visor slot
  p.fillBox(0, 0, 8, 8, 8, steel, 101);
  p.grid(
    8,
    8,
    [
      'SSSSSSSS',
      'SDDDDDDS',
      'SssssssS',
      'SDDDDDDS',
      'SDCBBCDS',
      'SDDDDDDS',
      'SSsDDsSS',
      'SSSSSSSS',
    ],
    {
      S: '#64748b',
      s: '#475569',
      D: '#0f172a',
      C: cyanBright,
      B: cyanMid,
    }
  );
  // 3D Helmet crest, brow ridge & cheek plates on Hat Overlay
  p.fillBox(32, 0, 8, 8, 8, ['#334155', '#475569', '#64748b'], 102);
  // Open eye visor cutout on front of hat overlay
  p.clear(41, 11, 6, 3);
  p.clear(42, 14, 4, 1);
  // Glowing cyan crest stripe over top & back
  p.rect(43, 0, 2, 8, cyanMid);
  p.px(43, 2, cyanBright);
  p.px(44, 4, cyanBright);
  p.rect(59, 8, 2, 6, cyanDeep);
  // Cyan brow accent
  p.rect(42, 10, 4, 1, cyanBright);

  // Torso base & 3D Diamond Chestplate
  p.fillBox(16, 16, 8, 12, 4, darkSteel, 103);
  p.fillBox(16, 32, 8, 12, 4, steel, 104);
  p.clear(20, 44, 8, 4); // Trim lower jacket so dark tunic peeks
  p.grid(
    20,
    36,
    [
      'LL....LL',
      'LSCccCSL',
      'SSCBBCSs',
      'sSCBBCSs',
      'ssSCCssS',
      'sSSSSSSs',
      'sDDCCDDs',
      'DDDDDDDD',
    ],
    {
      L: '#94a3b8',
      S: '#64748b',
      s: '#475569',
      C: cyanMid,
      c: cyanDeep,
      B: cyanBright,
      D: '#1e293b',
    }
  );

  // Arms + 3D Shoulder Pauldrons & Gauntlets
  p.fillBox(40, 16, 4, 12, 4, darkSteel, 105);
  p.fillBox(32, 48, 4, 12, 4, darkSteel, 106);
  // Right pauldron & gauntlet
  p.wrapBand(40, 32, 4, 4, 0, 4, '#64748b');
  p.wrapBand(40, 32, 4, 4, 2, 1, cyanMid);
  p.rect(44, 32, 4, 4, '#94a3b8'); // Top of pauldron
  p.wrapBand(40, 32, 4, 4, 8, 3, '#475569');
  p.wrapBand(40, 32, 4, 4, 9, 1, cyanBright);
  // Left pauldron & gauntlet
  p.wrapBand(48, 48, 4, 4, 0, 4, '#64748b');
  p.wrapBand(48, 48, 4, 4, 2, 1, cyanMid);
  p.rect(52, 48, 4, 4, '#94a3b8');
  p.wrapBand(48, 48, 4, 4, 8, 3, '#475569');
  p.wrapBand(48, 48, 4, 4, 9, 1, cyanBright);

  // Legs + Armored Greaves & Knee Guards
  p.fillBox(0, 16, 4, 12, 4, darkSteel, 107);
  p.fillBox(16, 48, 4, 12, 4, darkSteel, 108);
  // Right greave
  p.wrapBand(0, 32, 4, 4, 4, 2, '#64748b');
  p.rect(5, 40, 2, 2, cyanMid); // Knee gem
  p.wrapBand(0, 32, 4, 4, 8, 4, '#475569');
  p.wrapBand(0, 32, 4, 4, 9, 1, cyanBright);
  // Left greave
  p.wrapBand(0, 48, 4, 4, 4, 2, '#64748b');
  p.rect(5, 56, 2, 2, cyanMid);
  p.wrapBand(0, 48, 4, 4, 8, 4, '#475569');
  p.wrapBand(0, 48, 4, 4, 9, 1, cyanBright);
}

function paintEmeraldMage(p: SkinPainter): void {
  const forest = ['#064e3b', '#065f46', '#044333', '#076b50'];
  const cloakDark = ['#052e23', '#063d2e', '#03241b'];
  const gold = '#fbbf24';
  const goldDark = '#b45309';
  const emeraldGlow = '#34d399';
  const emeraldBright = '#a7f3d0';

  // Head: shadowed mystic face with glowing emerald eyes
  p.fillBox(0, 0, 8, 8, 8, cloakDark, 201);
  p.grid(
    8,
    8,
    [
      'DDDDDDDD',
      'DddddddD',
      'DdddddDD',
      'DdBBBBdD',
      'DdEBBEdD',
      'DdBBBBdD',
      'DDddddDD',
      'DDDDDDDD',
    ],
    {
      D: '#052e23',
      d: '#091f19',
      B: '#03120e',
      E: emeraldBright,
    }
  );
  p.px(10, 12, emeraldGlow);
  p.px(13, 12, emeraldGlow);

  // 3D Sculpted Forest Hood with Gold Trim on Hat Overlay
  p.fillBox(32, 0, 8, 8, 8, forest, 202);
  p.clear(41, 10, 6, 5); // Deep hood opening!
  p.rect(40, 9, 8, 1, gold); // Gold hood trim top
  p.rect(40, 10, 1, 5, gold); // Right trim
  p.rect(47, 10, 1, 5, gold); // Left trim
  p.rect(40, 15, 8, 1, goldDark);

  // Torso & Gold-Trimmed Rune Cloak
  p.fillBox(16, 16, 8, 12, 4, cloakDark, 203);
  p.fillBox(16, 32, 8, 12, 4, forest, 204);
  p.grid(
    20,
    36,
    [
      'G.DDDD.G',
      'GG.DD.GG',
      '.GG..GG.',
      '..GEEG..',
      '..GbbG..',
      '.G.GG.G.',
      'GGgGGgGG',
      'GGGGGGGG',
      'G.FFFF.G',
      'G.FbbF.G',
      'G.FFFF.G',
      'GGGGGGGG',
    ],
    {
      G: gold,
      g: goldDark,
      D: '#043829',
      E: emeraldGlow,
      b: emeraldBright,
      F: '#065f46',
    }
  );
  // Gold runes on back cloak
  p.rect(35, 38, 2, 6, gold);
  p.px(34, 40, emeraldGlow);
  p.px(37, 40, emeraldGlow);

  // Slim 3px Arms (w=3)
  p.fillBox(40, 16, 3, 12, 4, cloakDark, 205);
  p.fillBox(32, 48, 3, 12, 4, cloakDark, 206);
  // Flared emerald sleeves + gold cuffs
  p.wrapBand(40, 32, 3, 4, 0, 9, '#065f46');
  p.wrapBand(40, 32, 3, 4, 8, 2, gold);
  p.wrapBand(48, 48, 3, 4, 0, 9, '#065f46');
  p.wrapBand(48, 48, 3, 4, 8, 2, gold);

  // Legs: layered robes & leather boots
  p.fillBox(0, 16, 4, 12, 4, cloakDark, 207);
  p.fillBox(16, 48, 4, 12, 4, cloakDark, 208);
  p.wrapBand(0, 16, 4, 4, 9, 3, '#3b2416');
  p.wrapBand(16, 48, 4, 4, 9, 3, '#3b2416');
  // Robe skirt overhang on pants overlay
  p.wrapBand(0, 32, 4, 4, 0, 6, '#065f46');
  p.wrapBand(0, 32, 4, 4, 5, 1, gold);
  p.wrapBand(0, 48, 4, 4, 0, 6, '#065f46');
  p.wrapBand(0, 48, 4, 4, 5, 1, gold);
}

function paintCrimsonRonin(p: SkinPainter): void {
  const skin = ['#e2b48d', '#d9aa82', '#e8be98'];
  const slate = ['#1e222b', '#262b36', '#171a22'];
  const crimson = ['#991b1b', '#b91c1c', '#7f1d1d', '#dc2626'];
  const gold = '#f59e0b';

  // Head base: sharp samurai features + dark hair
  p.fillBox(0, 0, 8, 8, 8, ['#141418', '#1c1c22', '#0f0f12'], 301);
  p.grid(
    8,
    8,
    [
      'HHHHHHHH',
      'HHSSSSHH',
      'HSSSSSSH',
      'SSdSSdSS',
      'SEASSSES',
      'SSSSSSSS',
      'SSsMMsSS',
      'sSSSSSSs',
    ],
    {
      H: '#141418',
      S: '#e2b48d',
      s: '#c7966e',
      d: '#141418',
      E: '#f8fafc',
      A: '#b45309',
      M: '#9a684a',
    }
  );
  p.px(10, 12, '#f59e0b');
  p.px(13, 12, '#f59e0b');

  // 3D Crimson Hachimaki Headband + Hair Bun on Hat Overlay
  p.wrapBand(32, 0, 8, 8, 1, 2, '#dc2626');
  p.rect(43, 9, 2, 2, '#fbbf24'); // Gold crest on forehead headband
  // Hair tuft on top & flowing headband tails on back
  p.rect(42, 2, 4, 4, '#18181e');
  p.rect(58, 10, 2, 5, '#b91c1c');
  p.rect(61, 10, 2, 4, '#991b1b');

  // Torso base & Lamellar Samurai Chestplate + Sash
  p.fillBox(16, 16, 8, 12, 4, slate, 302);
  p.fillBox(16, 32, 8, 12, 4, crimson, 303);
  // Diagonal white/gold sash across chest
  for (let i = 0; i < 8; i++) {
    p.px(20 + i, 36 + Math.min(11, Math.floor(i * 1.1)), '#f8fafc');
    p.px(20 + i, 37 + Math.min(10, Math.floor(i * 1.1)), '#cbd5e1');
  }
  // Obi belt
  p.wrapBand(16, 32, 8, 4, 8, 2, '#111318');
  p.rect(23, 44, 2, 2, gold);

  // Arms: dark sleeves + segmented crimson shoulder armor & forearm guards
  p.fillBox(40, 16, 4, 12, 4, slate, 304);
  p.fillBox(32, 48, 4, 12, 4, slate, 305);
  p.wrapBand(40, 16, 4, 4, 10, 2, skin[0]); // Hands
  p.wrapBand(32, 48, 4, 4, 10, 2, skin[0]);
  p.wrapBand(40, 32, 4, 4, 0, 4, '#b91c1c');
  p.wrapBand(40, 32, 4, 4, 1, 1, gold);
  p.wrapBand(40, 32, 4, 4, 7, 3, '#991b1b');
  p.wrapBand(48, 48, 4, 4, 0, 4, '#b91c1c');
  p.wrapBand(48, 48, 4, 4, 1, 1, gold);
  p.wrapBand(48, 48, 4, 4, 7, 3, '#991b1b');

  // Legs: hakama & shin guards
  p.fillBox(0, 16, 4, 12, 4, slate, 306);
  p.fillBox(16, 48, 4, 12, 4, slate, 307);
  p.wrapBand(0, 32, 4, 4, 0, 5, '#7f1d1d');
  p.wrapBand(0, 32, 4, 4, 7, 4, '#b91c1c');
  p.wrapBand(0, 32, 4, 4, 8, 1, gold);
  p.wrapBand(0, 48, 4, 4, 0, 5, '#7f1d1d');
  p.wrapBand(0, 48, 4, 4, 7, 4, '#b91c1c');
  p.wrapBand(0, 48, 4, 4, 8, 1, gold);
}

function paintCyberAgent(p: SkinPainter): void {
  const skin = ['#d9a88c', '#d19e80', '#dfb096'];
  const charcoal = ['#18191f', '#21232b', '#121318', '#2a2d38'];
  const amber = '#f59e0b';
  const amberGlow = '#fde047';
  const cyan = '#22d3ee';

  // Head base
  p.fillBox(0, 0, 8, 8, 8, skin, 401);
  p.texturedRect(8, 0, 8, 8, ['#1e2433', '#272f42', '#171c28'], 402);
  p.texturedRect(24, 8, 8, 6, ['#1e2433', '#272f42'], 403);
  p.texturedRect(0, 8, 8, 4, ['#1e2433', '#272f42'], 404);
  p.texturedRect(16, 8, 8, 4, ['#1e2433', '#272f42'], 405);
  p.grid(
    8,
    8,
    [
      'HHHHHHHH',
      'HHHHHSSS',
      'HHSSSSSS',
      'SSSSSSSS',
      'SEBSSBES',
      'SSSSSSSS',
      'SSsMMsSS',
      'sSSSSSSs',
    ],
    {
      H: '#1e2433',
      S: '#d9a88c',
      s: '#bf8b6d',
      E: '#f8fafc',
      B: '#0ea5e9',
      M: '#9c6852',
    }
  );

  // 3D Amber Holographic Visor Glasses + Cyber Hair Swoop on Hat Overlay!
  p.grid(
    40,
    8,
    [
      'HHHHHHHH',
      'HHHHHH..',
      'HHH.....',
      'GGGGGGGG',
      'GAAaaAAG',
      '........',
      '........',
      '........',
    ],
    {
      H: '#2a3347',
      G: amberGlow,
      A: amber,
      a: '#b45309',
    }
  );
  // Visor temple arms on sides
  p.rect(32, 11, 8, 1, '#334155');
  p.rect(48, 11, 8, 1, '#334155');
  p.px(35, 11, cyan);
  p.px(52, 11, cyan);

  // Torso: Techwear Charcoal Jacket with Glowing Amber & Cyan Trims
  p.fillBox(16, 16, 8, 12, 4, charcoal, 406);
  p.fillBox(16, 32, 8, 12, 4, ['#232630', '#1c1f28', '#2b2f3b'], 407);
  p.clear(23, 37, 2, 9); // Open front techwear zipper channel!
  p.rect(22, 36, 1, 11, amber); // Glowing amber zipper trim
  p.rect(25, 36, 1, 11, amber);
  p.rect(21, 36, 6, 1, cyan); // High collar glow
  p.rect(34, 39, 4, 2, amberGlow); // Back tech logo bar
  p.rect(35, 42, 2, 1, cyan);

  // Slim 3px Arms
  p.fillBox(40, 16, 3, 12, 4, charcoal, 408);
  p.fillBox(32, 48, 3, 12, 4, charcoal, 409);
  p.wrapBand(40, 16, 3, 4, 10, 2, skin[0]);
  p.wrapBand(32, 48, 3, 4, 10, 2, skin[0]);
  p.wrapBand(40, 32, 3, 4, 1, 2, '#2d3240');
  p.wrapBand(40, 32, 3, 4, 7, 2, amber);
  p.wrapBand(48, 48, 3, 4, 1, 2, '#2d3240');
  p.wrapBand(48, 48, 3, 4, 7, 2, cyan);

  // Legs: Tech Cargo + Glowing Sneakers
  p.fillBox(0, 16, 4, 12, 4, charcoal, 410);
  p.fillBox(16, 48, 4, 12, 4, charcoal, 411);
  p.wrapBand(0, 32, 4, 4, 4, 2, '#333847');
  p.wrapBand(0, 32, 4, 4, 10, 1, amber);
  p.wrapBand(0, 48, 4, 4, 4, 2, '#333847');
  p.wrapBand(0, 48, 4, 4, 10, 1, cyan);
}

function paintSolarPaladin(p: SkinPainter): void {
  const ivory = ['#f8fafc', '#f1f5f9', '#e2e8f0'];
  const gold = ['#f59e0b', '#fbbf24', '#d97706', '#fde047'];
  const royalBlue = '#1d4ed8';

  // Head: noble face + blonde hair
  p.fillBox(0, 0, 8, 8, 8, ['#d9a036', '#c98e27', '#e8b64c'], 501);
  p.grid(
    8,
    8,
    [
      'HHHHHHHH',
      'HHhHHhHH',
      'HSSSSSSH',
      'SSSSSSSS',
      'SEBSSBES',
      'SSSSSSSS',
      'SSsMMsSS',
      'sSSSSSSs',
    ],
    {
      H: '#d9a036',
      h: '#f2c96b',
      S: '#e5b994',
      s: '#cc9c76',
      E: '#ffffff',
      B: '#2563eb',
      M: '#b07b5c',
    }
  );
  // 3D Sunlit Golden Crown Circlet on Hat Overlay!
  p.wrapBand(32, 0, 8, 8, 1, 2, '#fbbf24');
  p.px(43, 8, '#fde047');
  p.px(44, 8, '#fde047');
  p.px(43, 9, '#38bdf8'); // Royal sapphire gem in crown center
  p.px(44, 9, '#38bdf8');
  p.px(40, 8, '#f59e0b');
  p.px(47, 8, '#f59e0b');

  // Torso: Ivory & Gold Plate Armor with Solar Sunburst Crest
  p.fillBox(16, 16, 8, 12, 4, ivory, 502);
  p.fillBox(16, 32, 8, 12, 4, gold, 503);
  p.grid(
    20,
    36,
    [
      'GGIIIIIG',
      'GIIYYIIG',
      'IIYSSYII',
      'IYSSSSYI',
      'IIYSSYII',
      'GIIYYIIG',
      'GGGGGGGG',
      'GGBBBBGG',
      'IIBBBBII',
      'IIBBBBII',
      'IIIGGIII',
      'GGGGGGGG',
    ],
    {
      G: '#f59e0b',
      Y: '#fde047',
      S: '#ffffff',
      I: '#f1f5f9',
      B: royalBlue,
    }
  );

  // Arms: Ivory undersleeves + Gilded Pauldrons & Bracers
  p.fillBox(40, 16, 4, 12, 4, ivory, 504);
  p.fillBox(32, 48, 4, 12, 4, ivory, 505);
  p.wrapBand(40, 32, 4, 4, 0, 4, '#fbbf24');
  p.rect(44, 32, 4, 4, '#fde047');
  p.wrapBand(40, 32, 4, 4, 8, 3, '#f59e0b');
  p.wrapBand(48, 48, 4, 4, 0, 4, '#fbbf24');
  p.rect(52, 48, 4, 4, '#fde047');
  p.wrapBand(48, 48, 4, 4, 8, 3, '#f59e0b');

  // Legs: Ivory Greaves with Gold Trim
  p.fillBox(0, 16, 4, 12, 4, ivory, 506);
  p.fillBox(16, 48, 4, 12, 4, ivory, 507);
  p.wrapBand(0, 32, 4, 4, 4, 2, '#fbbf24');
  p.wrapBand(0, 32, 4, 4, 9, 3, '#f59e0b');
  p.wrapBand(0, 48, 4, 4, 4, 2, '#fbbf24');
  p.wrapBand(0, 48, 4, 4, 9, 3, '#f59e0b');
}

function paintArcticRanger(p: SkinPainter): void {
  const parka = ['#1e3a5f', '#254875', '#172e4d', '#2d578c'];
  const fur = ['#f8fafc', '#e2e8f0', '#cbd5e1', '#ffffff'];
  const scarf = ['#dc2626', '#ef4444', '#b91c1c'];

  // Head: warm rosy cheeks
  p.fillBox(0, 0, 8, 8, 8, ['#4a3525', '#3b2a1d', '#5c4330'], 601);
  p.grid(
    8,
    8,
    [
      'HHHHHHHH',
      'HHSSSSHH',
      'HSSSSSSH',
      'SSSSSSSS',
      'SEBSSBES',
      'SPSSSSPS',
      'SSsMMsSS',
      'sSSSSSSs',
    ],
    {
      H: '#4a3525',
      S: '#f1c7ad',
      s: '#d9a88c',
      E: '#ffffff',
      B: '#0284c7',
      P: '#f48fb1',
      M: '#c2826c',
    }
  );
  // 3D Fluffy Fur-Trimmed Parka Hood on Hat Overlay!
  p.fillBox(32, 0, 8, 8, 8, parka, 602);
  p.clear(41, 10, 6, 5);
  // Fur trim around the face opening
  p.texturedRect(40, 9, 8, 1, fur, 603);
  p.texturedRect(40, 10, 1, 5, fur, 604);
  p.texturedRect(47, 10, 1, 5, fur, 605);
  p.texturedRect(40, 15, 8, 1, fur, 606);

  // Torso: Quilted Snow Parka + Cozy 3D Knit Red Scarf!
  p.fillBox(16, 16, 8, 12, 4, parka, 607);
  p.fillBox(16, 32, 8, 12, 4, parka, 608);
  // Red knit scarf wrapping neck & hanging down front
  p.wrapBand(16, 32, 8, 4, 0, 2, scarf[0]);
  p.rect(25, 38, 2, 5, scarf[1]);
  p.px(25, 42, '#f8fafc');
  p.px(26, 42, '#f8fafc');
  // Fur hem at bottom of parka
  p.wrapBand(16, 32, 8, 4, 10, 2, '#f1f5f9');

  // Arms: Snow parka sleeves with fur cuffs & mittens
  p.fillBox(40, 16, 4, 12, 4, parka, 609);
  p.fillBox(32, 48, 4, 12, 4, parka, 610);
  p.wrapBand(40, 16, 4, 4, 10, 2, '#3b2416'); // Gloves
  p.wrapBand(32, 48, 4, 4, 10, 2, '#3b2416');
  p.wrapBand(40, 32, 4, 4, 8, 2, '#f8fafc'); // 3D Fur cuffs
  p.wrapBand(48, 48, 4, 4, 8, 2, '#f8fafc');

  // Legs: Insulated snow pants & fur-topped boots
  p.fillBox(0, 16, 4, 12, 4, ['#1e293b', '#273549'], 611);
  p.fillBox(16, 48, 4, 12, 4, ['#1e293b', '#273549'], 612);
  p.wrapBand(0, 16, 4, 4, 8, 4, '#451a03');
  p.wrapBand(16, 48, 4, 4, 8, 4, '#451a03');
  p.wrapBand(0, 32, 4, 4, 7, 2, '#f1f5f9'); // Fur boot cuffs
  p.wrapBand(0, 48, 4, 4, 7, 2, '#f1f5f9');
}

function paintShadowNinja(p: SkinPainter): void {
  const obsidian = ['#111216', '#181a20', '#0c0d10', '#1f222a'];
  const wrap = ['#272a34', '#1d2028'];
  const crimson = '#dc2626';
  const crimsonBright = '#f87171';

  // Head: Obsidian shinobi hood + intense glowing crimson eyes
  p.fillBox(0, 0, 8, 8, 8, obsidian, 701);
  p.grid(
    8,
    8,
    [
      'OOOOOOOO',
      'OOOOOOOO',
      'OSSSSSSO',
      'OSdSSdSO',
      'OSEBBESO',
      'OSSSSSSO',
      'OOOOOOOO',
      'OOOOOOOO',
    ],
    {
      O: '#14161b',
      S: '#d4a688',
      d: '#111216',
      E: crimsonBright,
      B: crimson,
    }
  );
  // 3D Ninja Cowl + Crimson Headband & Trailing Wrap on Hat Overlay
  p.wrapBand(32, 0, 8, 8, 1, 2, '#1f222a');
  p.wrapBand(32, 0, 8, 8, 2, 1, crimson);
  p.rect(59, 10, 2, 5, crimson); // Headband tails on back
  p.rect(62, 11, 1, 4, '#991b1b');
  // Raised face mask lower wrap
  p.rect(40, 14, 8, 2, '#1b1e26');

  // Torso: Shinobi Wrap + 3D Crimson Scarf & Diagonal Kunai Strap
  p.fillBox(16, 16, 8, 12, 4, obsidian, 702);
  p.wrapBand(16, 32, 8, 4, 0, 2, crimson); // Billowing crimson scarf collar
  p.rect(20, 38, 2, 4, crimson); // Scarf tail front
  p.rect(34, 38, 3, 6, crimson); // Scarf cape tail back
  // Diagonal leather kunai strap across chest
  for (let i = 0; i < 8; i++) {
    p.px(20 + i, 38 + Math.min(9, i), '#475569');
  }
  p.px(24, 41, '#e2e8f0'); // Kunai glint
  p.wrapBand(16, 32, 8, 4, 9, 2, '#272a34');

  // Slim 3px Arms with Wrapped Forearm Bindings
  p.fillBox(40, 16, 3, 12, 4, obsidian, 703);
  p.fillBox(32, 48, 3, 12, 4, obsidian, 704);
  p.wrapBand(40, 32, 3, 4, 6, 4, wrap[0]);
  p.wrapBand(40, 32, 3, 4, 7, 1, crimson);
  p.wrapBand(48, 48, 3, 4, 6, 4, wrap[0]);
  p.wrapBand(48, 48, 3, 4, 7, 1, crimson);

  // Legs: Shinobi Tabi Wraps
  p.fillBox(0, 16, 4, 12, 4, obsidian, 705);
  p.fillBox(16, 48, 4, 12, 4, obsidian, 706);
  p.wrapBand(0, 32, 4, 4, 6, 4, wrap[0]);
  p.wrapBand(0, 32, 4, 4, 8, 1, crimson);
  p.wrapBand(0, 48, 4, 4, 6, 4, wrap[0]);
  p.wrapBand(0, 48, 4, 4, 8, 1, crimson);
}

const SKIN_PAINTERS: Record<string, (p: SkinPainter) => void> = {
  'urban-gold': paintUrbanGold,
  'diamond-knight': paintDiamondKnight,
  'emerald-mage': paintEmeraldMage,
  'crimson-ronin': paintCrimsonRonin,
  'cyber-agent': paintCyberAgent,
  'solar-paladin': paintSolarPaladin,
  'arctic-ranger': paintArcticRanger,
  'shadow-ninja': paintShadowNinja,
};

const presetCanvasCache = new Map<string, HTMLCanvasElement>();
const presetThumbCache = new Map<string, string>();

/**
 * Returns a cached 64x64 procedural HTMLCanvasElement for any built-in skin preset.
 */
export function getPresetSkinCanvas(id: string): HTMLCanvasElement {
  const key = SKIN_PAINTERS[id] ? id : 'urban-gold';
  const cached = presetCanvasCache.get(key);
  if (cached) return cached;

  const painter = new SkinPainter();
  SKIN_PAINTERS[key](painter);
  presetCanvasCache.set(key, painter.canvas);
  return painter.canvas;
}

/**
 * Renders a crisp 2D face + 3D-offset hat overlay thumbnail dataURL (64x64) for the UI skin picker.
 */
export function getPresetSkinThumbnail(id: string): string {
  const key = SKIN_PAINTERS[id] ? id : 'urban-gold';
  const cached = presetThumbCache.get(key);
  if (cached) return cached;

  const skin = getPresetSkinCanvas(key);
  const thumb = document.createElement('canvas');
  thumb.width = 64;
  thumb.height = 64;
  const ctx = thumb.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = false;
  // Base head face (8x8 at (8,8)) centered cleanly at 48x48 inside 64x64
  ctx.drawImage(skin, 8, 8, 8, 8, 8, 8, 48, 48);

  // Hat overlay (8x8 at (40,8)) slightly larger (54x54) with subtle drop shadow for depth
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;
  ctx.drawImage(skin, 40, 8, 8, 8, 5, 5, 54, 54);
  ctx.restore();

  const url = thumb.toDataURL('image/png');
  presetThumbCache.set(key, url);
  return url;
}

// ============================================================================
// Skin Normalization (HD 64/128/256 preservation, 64x32 legacy, Slim Detection)
// ============================================================================

interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function copyFlippedRect(
  src: HTMLCanvasElement,
  dstCtx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number
): void {
  dstCtx.save();
  dstCtx.translate(dx + sw, dy);
  dstCtx.scale(-1, 1);
  dstCtx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  dstCtx.restore();
}

/**
 * Official Minecraft legacy-skin hat check: if every pixel in the legacy hat area
 * (32..64, 0..16) is opaque (e.g. solid black/white fill with no alpha channel),
 * clear the hat region so the head does not render as a solid opaque cube.
 */
function stripOpaqueLegacyHat(ctx: CanvasRenderingContext2D, scale: number): void {
  const x0 = 32 * scale;
  const y0 = 0;
  const w = 32 * scale;
  const h = 16 * scale;
  const imgData = ctx.getImageData(x0, y0, w, h);
  const data = imgData.data;

  let hasAnyTransparent = false;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 128) {
      hasAnyTransparent = true;
      break;
    }
  }

  if (!hasAnyTransparent) {
    ctx.clearRect(x0, y0, w, h);
  }
}

function isRectTransparent(
  imgData: ImageData,
  rect: PixelRect,
  scale: number
): boolean {
  const sx = rect.x * scale;
  const sy = rect.y * scale;
  const sw = rect.w * scale;
  const sh = rect.h * scale;
  const { data, width } = imgData;

  for (let y = sy; y < sy + sh; y++) {
    for (let x = sx; x < sx + sw; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a > 10) return false;
    }
  }
  return true;
}

function isRectUniformColor(
  imgData: ImageData,
  rect: PixelRect,
  scale: number,
  refR: number,
  refG: number,
  refB: number,
  tolerance = 4
): boolean {
  const sx = rect.x * scale;
  const sy = rect.y * scale;
  const sw = rect.w * scale;
  const sh = rect.h * scale;
  const { data, width } = imgData;

  for (let y = sy; y < sy + sh; y++) {
    for (let x = sx; x < sx + sw; x++) {
      const idx = (y * width + x) * 4;
      if (data[idx + 3] < 245) return false;
      if (
        Math.abs(data[idx] - refR) > tolerance ||
        Math.abs(data[idx + 1] - refG) > tolerance ||
        Math.abs(data[idx + 2] - refB) > tolerance
      ) {
        return false;
      }
    }
  }
  return true;
}

function hasAnyOpaquePixel(
  imgData: ImageData,
  rect: PixelRect,
  scale: number
): boolean {
  const sx = rect.x * scale;
  const sy = rect.y * scale;
  const sw = rect.w * scale;
  const sh = rect.h * scale;
  const { data, width } = imgData;

  for (let y = sy; y < sy + sh; y++) {
    for (let x = sx; x < sx + sw; x++) {
      if (data[(y * width + x) * 4 + 3] >= 128) return true;
    }
  }
  return false;
}

/**
 * Robust Slim (Alex 3px) arm detection checking all 4 unused slim strips plus
 * uniform opaque background-padding fallback for skins saved without alpha.
 */
function detectSlimModel(imgData: ImageData, scale: number): SkinModelType {
  // All 4 strips that are unused in Slim (3px) arms but populated in Classic (4px) arms:
  const slimUnusedStrips: PixelRect[] = [
    { x: 54, y: 20, w: 2, h: 12 }, // Right arm outer-back 2px strip
    { x: 50, y: 16, w: 2, h: 4 },  // Right arm bottom-cap 2px strip
    { x: 46, y: 52, w: 2, h: 12 }, // Left arm outer-back 2px strip
    { x: 42, y: 48, w: 2, h: 4 },  // Left arm bottom-cap 2px strip
  ];

  // Ensure the active right-arm front area actually has pixels before concluding slim
  const armHasContent = hasAnyOpaquePixel(imgData, { x: 44, y: 20, w: 3, h: 12 }, scale);
  if (!armHasContent) {
    return 'classic';
  }

  // 1. Primary check: all 4 unused slim strips are transparent
  const allStripsTransparent = slimUnusedStrips.every((rect) =>
    isRectTransparent(imgData, rect, scale)
  );
  if (allStripsTransparent) {
    return 'slim';
  }

  // 2. Fallback heuristic: skin saved with solid opaque padding color in unused UV corners
  const refIdx = 0; // Pixel (0, 0) lies inside the unused (0..8, 0..8) corner
  const refA = imgData.data[refIdx + 3];
  if (refA >= 245) {
    const refR = imgData.data[refIdx];
    const refG = imgData.data[refIdx + 1];
    const refB = imgData.data[refIdx + 2];

    const unusedCorners: PixelRect[] = [
      { x: 0, y: 0, w: 8, h: 8 },
      { x: 24, y: 0, w: 8, h: 8 },
      { x: 56, y: 16, w: 8, h: 16 },
    ];
    const cornersUniform = unusedCorners.every((r) =>
      isRectUniformColor(imgData, r, scale, refR, refG, refB)
    );
    if (cornersUniform) {
      const stripsMatchPadding = slimUnusedStrips.every((r) =>
        isRectUniformColor(imgData, r, scale, refR, refG, refB)
      );
      const adjacentBackColumnDiffers = !isRectUniformColor(
        imgData,
        { x: 53, y: 20, w: 1, h: 12 },
        scale,
        refR,
        refG,
        refB
      );
      if (stripsMatchPadding && adjacentBackColumnDiffers) {
        return 'slim';
      }
    }
  }

  return 'classic';
}

/**
 * Forces alpha = 255 on all opaque base body UV regions (Minecraft standard rule)
 * so stray transparent pixels on uploaded skins never punch X-ray holes into limbs or torso.
 * Preserves unused slim strips when `model === 'slim'` so normalization stays idempotent.
 */
function enforceOpaqueBaseLayerAlpha(
  ctx: CanvasRenderingContext2D,
  scale: number,
  model: SkinModelType
): void {
  const size = 64 * scale;
  const imgData = ctx.getImageData(0, 0, size, size);
  const { data, width } = imgData;
  const armW = model === 'slim' ? 3 : 4;

  const baseRects: PixelRect[] = [
    // Head base (0, 0, 8x8x8)
    { x: 8, y: 0, w: 16, h: 8 },
    { x: 0, y: 8, w: 32, h: 8 },
    // Right leg base (0, 16, 4x12x4)
    { x: 4, y: 16, w: 8, h: 4 },
    { x: 0, y: 20, w: 16, h: 12 },
    // Torso base (16, 16, 8x12x4)
    { x: 20, y: 16, w: 16, h: 4 },
    { x: 16, y: 20, w: 24, h: 12 },
    // Right arm base (40, 16, armW x 12 x 4)
    { x: 44, y: 16, w: armW * 2, h: 4 },
    { x: 40, y: 20, w: 8 + armW * 2, h: 12 },
    // Left leg base (16, 48, 4x12x4)
    { x: 20, y: 48, w: 8, h: 4 },
    { x: 16, y: 52, w: 16, h: 12 },
    // Left arm base (32, 48, armW x 12 x 4)
    { x: 36, y: 48, w: armW * 2, h: 4 },
    { x: 32, y: 52, w: 8 + armW * 2, h: 12 },
  ];

  for (const r of baseRects) {
    const sx = r.x * scale;
    const sy = r.y * scale;
    const ex = (r.x + r.w) * scale;
    const ey = (r.y + r.h) * scale;
    for (let y = sy; y < ey; y++) {
      for (let x = sx; x < ex; x++) {
        data[(y * width + x) * 4 + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Normalizes any uploaded/fetched Minecraft skin (64x64, legacy 64x32, or HD 128x128 / 256x256)
 * into a crisp square canvas preserving native HD resolution (64, 128, or 256) and
 * auto-detects Classic (4px) vs Slim/Alex (3px) arms.
 */
export function normalizeSkinImage(
  img: HTMLImageElement | HTMLCanvasElement
): { canvas: HTMLCanvasElement; detectedModel: SkinModelType } {
  const srcW =
    img instanceof HTMLImageElement ? img.naturalWidth || img.width : img.width;
  const srcH =
    img instanceof HTMLImageElement ? img.naturalHeight || img.height : img.height;

  const isLegacy = srcW > 0 && srcH > 0 && Math.abs(srcW / srcH - 2) < 0.15;

  // Preserve native HD square resolution (64x64, 128x128, 256x256)
  const targetSize = srcW >= 256 ? 256 : srcW >= 128 ? 128 : 64;
  const scale = targetSize / 64;

  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Failed to create 2D context for skin normalization');

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetSize, targetSize);

  if (isLegacy) {
    // Draw legacy 2:1 skin into a separate immutable temp canvas (never draw canvas onto itself!)
    const legacyH = targetSize / 2;
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = targetSize;
    tempCanvas.height = legacyH;
    const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true });
    if (!tempCtx) throw new Error('Failed to create temp context for legacy skin conversion');
    tempCtx.imageSmoothingEnabled = false;
    tempCtx.clearRect(0, 0, targetSize, legacyH);
    tempCtx.drawImage(img, 0, 0, srcW, srcH, 0, 0, targetSize, legacyH);

    // Strip solid opaque hat fill on (32..64, 0..16) so legacy skins never render as a solid cube head
    stripOpaqueLegacyHat(tempCtx, scale);

    // Copy sanitized top half onto target canvas
    ctx.drawImage(tempCanvas, 0, 0, targetSize, legacyH, 0, 0, targetSize, legacyH);

    const s = (n: number) => n * scale;

    // Mirror Right Leg (0..16, 16..32) -> Left Leg (16..32, 48..64) from immutable tempCanvas
    copyFlippedRect(tempCanvas, ctx, s(4), s(16), s(4), s(4), s(20), s(48));  // Top
    copyFlippedRect(tempCanvas, ctx, s(8), s(16), s(4), s(4), s(24), s(48));  // Bottom
    copyFlippedRect(tempCanvas, ctx, s(8), s(20), s(4), s(12), s(16), s(52)); // Right (inner) <- Old Left
    copyFlippedRect(tempCanvas, ctx, s(4), s(20), s(4), s(12), s(20), s(52)); // Front
    copyFlippedRect(tempCanvas, ctx, s(0), s(20), s(4), s(12), s(24), s(52)); // Left (outer) <- Old Right
    copyFlippedRect(tempCanvas, ctx, s(12), s(20), s(4), s(12), s(28), s(52)); // Back

    // Mirror Right Arm (40..56, 16..32) -> Left Arm (32..48, 48..64) from immutable tempCanvas
    copyFlippedRect(tempCanvas, ctx, s(44), s(16), s(4), s(4), s(36), s(48));  // Top
    copyFlippedRect(tempCanvas, ctx, s(48), s(16), s(4), s(4), s(40), s(48));  // Bottom
    copyFlippedRect(tempCanvas, ctx, s(48), s(20), s(4), s(12), s(32), s(52)); // Right (inner)
    copyFlippedRect(tempCanvas, ctx, s(44), s(20), s(4), s(12), s(36), s(52)); // Front
    copyFlippedRect(tempCanvas, ctx, s(40), s(20), s(4), s(12), s(40), s(52)); // Left (outer)
    copyFlippedRect(tempCanvas, ctx, s(52), s(20), s(4), s(12), s(44), s(52)); // Back

    enforceOpaqueBaseLayerAlpha(ctx, scale, 'classic');
    return { canvas, detectedModel: 'classic' };
  }

  // Standard 64x64 or HD square skin (128x128, 256x256)
  ctx.drawImage(img, 0, 0, srcW, srcH, 0, 0, targetSize, targetSize);

  const imgData = ctx.getImageData(0, 0, targetSize, targetSize);
  const detectedModel = detectSlimModel(imgData, scale);

  // Force alpha = 255 on all opaque base body UV regions after slim detection
  enforceOpaqueBaseLayerAlpha(ctx, scale, detectedModel);

  return {
    canvas,
    detectedModel,
  };
}

// ============================================================================
// Minecraft Username Skin Fetcher (Mojang/Ashcon/PlayerDB + CORS mirrors)
// ============================================================================

async function fetchJsonWithTimeout<T>(url: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function loadImageFromUrl(url: string, timeoutMs: number): Promise<HTMLImageElement> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      mode: 'cors',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) {
      throw new Error('Response is not an image');
    }
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Failed to decode skin image'));
        el.src = objectUrl;
      });
      return img;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } finally {
    window.clearTimeout(timer);
  }
}

async function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to decode base64 skin image'));
    el.src = dataUrl;
  });
}

interface ProfileLookupResult {
  model?: SkinModelType;
  skinDataUrl?: string;
  uuid?: string;
}

interface AshconUserResponse {
  uuid?: string;
  textures?: {
    slim?: boolean;
    skin?: {
      url?: string;
      data?: string;
    };
  };
}

interface PlayerDBResponse {
  success?: boolean;
  data?: {
    player?: {
      raw_id?: string;
      id?: string;
      properties?: Array<{ name?: string; value?: string }>;
    };
  };
}

/**
 * Queries Ashcon and PlayerDB for official Mojang skin metadata (classic vs slim model,
 * UUID, and optional inline base64 PNG texture).
 */
async function lookupMojangProfileMeta(encodedUsername: string): Promise<ProfileLookupResult> {
  // 1. Try Ashcon API (returns direct slim flag + inline PNG base64)
  try {
    const ashcon = await fetchJsonWithTimeout<AshconUserResponse>(
      `https://api.ashcon.app/mojang/v2/user/${encodedUsername}`,
      4500
    );
    const result: ProfileLookupResult = {};
    if (typeof ashcon.textures?.slim === 'boolean') {
      result.model = ashcon.textures.slim ? 'slim' : 'classic';
    }
    if (ashcon.textures?.skin?.data) {
      result.skinDataUrl = `data:image/png;base64,${ashcon.textures.skin.data}`;
    }
    if (ashcon.uuid) {
      result.uuid = ashcon.uuid.replace(/-/g, '');
    }
    if (result.model || result.skinDataUrl) {
      return result;
    }
  } catch {
    // Fall through to PlayerDB
  }

  // 2. Try PlayerDB API (returns Mojang base64 texture property containing metadata.model)
  try {
    const pdb = await fetchJsonWithTimeout<PlayerDBResponse>(
      `https://playerdb.co/api/player/minecraft/${encodedUsername}`,
      4500
    );
    const player = pdb.data?.player;
    if (pdb.success && player) {
      const result: ProfileLookupResult = {
        uuid: (player.raw_id || player.id || '').replace(/-/g, '') || undefined,
      };
      const texProp = player.properties?.find((p) => p.name === 'textures' && p.value);
      if (texProp?.value) {
        try {
          const decoded = JSON.parse(atob(texProp.value)) as {
            textures?: { SKIN?: { metadata?: { model?: string } } };
          };
          const modelStr = decoded.textures?.SKIN?.metadata?.model;
          result.model = modelStr === 'slim' ? 'slim' : 'classic';
        } catch {
          // Ignore malformed texture property
        }
      }
      return result;
    }
  } catch {
    // Fall through to direct image mirror fetch
  }

  return {};
}

/**
 * Fetches a Minecraft Java Edition player's skin by username via Mojang/Ashcon/PlayerDB
 * metadata + CORS-friendly mirrors, preserving official Slim/Classic model info.
 */
export async function fetchMinecraftUsernameSkin(
  username: string
): Promise<{ dataUrl: string; detectedModel: SkinModelType }> {
  const clean = username.trim();
  if (!clean) {
    throw new Error('Please enter a Minecraft username.');
  }
  if (!/^[a-zA-Z0-9_]{1,16}$/.test(clean)) {
    throw new Error('Username must be 1–16 characters (letters, numbers, underscore).');
  }

  const encoded = encodeURIComponent(clean);
  const meta = await lookupMojangProfileMeta(encoded);

  // If Ashcon already returned inline base64 PNG data, use it directly
  if (meta.skinDataUrl) {
    try {
      const img = await loadImageFromDataUrl(meta.skinDataUrl);
      const { canvas, detectedModel } = normalizeSkinImage(img);
      return {
        dataUrl: canvas.toDataURL('image/png'),
        detectedModel: meta.model ?? detectedModel,
      };
    } catch {
      // Fall back to HTTP image mirrors
    }
  }

  const endpoints = [
    `https://minotar.net/skin/${encoded}`,
    `https://mc-heads.net/skin/${encoded}`,
    ...(meta.uuid ? [`https://crafatar.com/skins/${encodeURIComponent(meta.uuid)}`] : []),
  ];

  let lastError: unknown = null;
  for (const url of endpoints) {
    try {
      const img = await loadImageFromUrl(url, 8000);
      const { canvas, detectedModel } = normalizeSkinImage(img);
      return {
        dataUrl: canvas.toDataURL('image/png'),
        detectedModel: meta.model ?? detectedModel,
      };
    } catch (err) {
      lastError = err;
    }
  }

  const reason = lastError instanceof Error ? lastError.message : 'Network error';
  throw new Error(
    `Could not fetch skin for "${clean}" (${reason}). Check the username or upload a PNG skin directly.`
  );
}
