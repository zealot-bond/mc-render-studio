# SkinForge 3D — Full Session Log & AI Handoff

This file summarizes everything built, fixed, verified, and deployed during the development session for **SkinForge 3D — 4K Minecraft Skin & Thumbnail Studio**.

Read this file (and `docs/swarm-board-log.jsonl` for the complete raw engineering board history) to understand the full context of this repository.

---

## Quick Start (Local)

```bash
npm install
npm run dev      # starts Vite dev server on http://localhost:5173
npm run build    # type-checks and builds single-file dist/index.html
npm run preview  # previews dist/index.html on http://localhost:4173
```

- **Live Deployment:** `https://studio.zealot.bond` (Cloudflare Pages project `mc-render-studio`, fallback: `https://mc-render-studio.pages.dev`)
- **Build Output:** Self-contained single-file `dist/index.html` (`~1.06 MB` / `~264 kB` gzip via `vite-plugin-singlefile`)
- **Stack:** TypeScript, Vite, Three.js, Lucide icons, Canvas2D post-processing compositor

---

## Chronological Session Summary

### Phase 1: V1 Build (3D Skin Render Studio)
User asked for an app with clean full-body 3D Minecraft skin renders, 50+ premade poses, HD/4K export, 360° orbit, changeable backgrounds, stroke/shadow effects, 20+ editing options, multiple angles, and a live Photo Editor with filters. Inspired by a reference render showing an urban gold-chain skin on a two-tone diagonal purple backdrop with hard graphic drop shadow.

Delivered via parallel swarm:
- **Scaffold & Types** (`package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/types/studio.ts`)
- **Poses & Presets** (`src/data/poses.ts`, `src/data/cameraPresets.ts`, `src/data/studioPresets.ts`): 58 poses, 14 camera angles, 8 lighting presets, 16 background presets, 16 filter presets
- **3D Engine** (`src/engine/skinTextures.ts`, `src/engine/minecraftRig.ts`, `src/engine/sceneRenderer.ts`): 8 procedural 64×64 skins (default `urban-gold`), Classic/Slim arms, articulated elbow/knee bends, 3D extruded outer layer, held items, cape, Three.js WebGL renderer with OrbitControls
- **Compositor & Exporter** (`src/engine/compositor.ts`, `src/engine/exporter.ts`): 7 backdrop modes (incl. diagonal two-tone split), silhouette stroke, graphic drop shadow, outer glow, 15+ live color/FX filters, frames, text overlays, HD/2K/4K export
- **UI** (`src/styles/studio.css`, `src/ui/leftPanel.ts`, `src/ui/rightPanel.ts`, `src/ui/photoEditor.ts`, `src/ui/exportModal.ts`, `src/main.ts`): Dark graphite/obsidian studio UI with Ivory/Amber accents, 3D Studio + Live Photo Editor (Before/After split slider & filmstrip), 30-step Undo/Redo, keyboard shortcuts
- **V1 QA Fixes:** Fixed sword/pickaxe held backwards (`rotation.y = -Math.PI/2`) and added waist/hip/neck seam-seal caps.

### Phase 2: V2 Upgrade (Glitch Fixes, Dual-Hand Items, Companions, 54+ Scenes, Lighting Studio)
User requested:
1. Fix all skin/model/shadow glitches
2. Full control over lighting and shadows
3. Selectable 3D Minecraft item models in **both** Right & Left hands
4. More custom poses inspired by famous Minecraft scripted/100 Days/SMP video thumbnails
5. Companion animal poses (parrot on shoulder, cat/fox/wolf on lap, creeper behind, etc.)
6. Choose between **Model Only** mode and **3D Scene (16:9)** scenario mode with **50+ custom scenes** (e.g., *Above the Hill*, *At the Fishing Pond*)

Delivered:
- **Thumbnail Research & Glitch Audit:** Studied famous Minecraft thumbnail composition (24mm/35mm/50mm/85mm FOV, Rule-of-Thirds `targetX` offset, opposing key+rim lighting, FG→MG→BG layering) and identified 17 concrete rig/UV/extrusion/shadow bugs.
- **V2 Schema & Favicon** (`src/types/studio.ts`, `index.html`): Added inline SVG favicon (fixed `favicon.ico` 404), `RenderMode`, `HeldItemConfig` (right/left), `CompanionConfig`, `ScenePreset`, `SceneEnvironmentConfig`, and 25-field `LightingConfig`.
- **54 Holdable 3D Minecraft Items** (`src/engine/minecraftItems.ts`): 6 categories (`Swords`, `Tools`, `Combat`, `Light & Tech`, `Food & Potions`, `Blocks & Loot`), dual-hand mirroring, Enchanted Glint shimmer, Item Scale, emissive PointLights, gravity-aligned hanging lanterns & fishing bobbers.
- **10 3D Companion Mobs** (`src/engine/companionMobs.ts`): `parrot` (5 variants), `wolf` (4), `cat` (5), `fox` (2), `axolotl` (4), `allay` (2), `bee` (2), `creeper` (classic/charged), `slime`/`magma`, `pig` (2), across 9 placements (`left-shoulder`, `right-shoulder`, `head`, `lap`, `left-ground`, `right-ground`, `hover-left`, `hover-right`, `behind`).
- **54 Custom 3D Scenarios** (`src/data/scenePresets.ts`, `src/engine/sceneEnvironment.ts`): Procedural `InstancedMesh` voxel worlds across 7 categories starting with **#1 `above-the-hill`** and **#2 `fishing-pond`**, 9 sky moods, GLSL sky dome, sun/moon disc, drifting clouds, stars, reflective water, emissive lava, `FogExp2`, guaranteed flat standing platform at `y = 0.0`.
- **92 Poses & 22 Camera Presets** (`src/data/poses.ts`, `src/data/cameraPresets.ts`, `src/data/studioPresets.ts`): Added 20 `Thumbnail` poses + 14 `Companion` poses, fixed arm-vs-torso clipping across all 92 poses, added 8 `Thumbnail 16:9` Rule-of-Thirds camera angles, and expanded to 10 V2 lighting presets.
- **All 17 Rig/Skin/Renderer Glitch Fixes** (`src/engine/skinTextures.ts`, `src/engine/minecraftRig.ts`, `src/engine/sceneRenderer.ts`):
  - Watertight padded `(W+2)×(H+2)×(D+2)` 3D occupancy-grid outer layer extrusion (no corner notches/Z-fighting/self-shadow striping)
  - Seam-capped `standardOuter` with `transparent: false, alphaTest: 0.5, depthWrite: true`
  - Opaque `baseMaterial` with matching roughness/metalness across layers
  - `castShadow = false` on internal seam caps; compact `0.5×torso` pelvis rotation
  - Preserved native HD (`128×128`/`256×256`) skins; fixed legacy `64×32` black-hat strip & immutable temp-canvas flip
  - `AgX` tone mapping, `PCFShadowMap` (working `shadow.radius`), symmetric `[-3.2..3.2]` Model / dynamic Scene shadow frustums
  - `targetX` horizontal framing, jitter-free Ortho zoom, dual-camera resize, flicker-free 4K `renderHighRes`
- **V2 UI & Compositor** (`src/engine/compositor.ts`, `src/engine/exporter.ts`, `src/ui/*`, `src/main.ts`, `src/styles/studio.css`):
  - `Model Only` | `3D Scene` switcher in top bar & Scenes tab
  - Dual-hand item switcher (`Swap Hands`, `Clear Both`) + Companion mob/variant/placement picker
  - Dedicated **Lighting** tab with interactive 2D Key Light Direction Pad & full 3D Shadow Controls
  - Preview-only 16:9 Thumbnail Safe-Zone Guides (never exported)
  - Moved toast notifications to bottom-center so they never overlap right sidebar tabs
- **V2 QA Fixes:**
  - Fixed collapsed `.scene-grid` cards in `src/styles/studio.css`
  - Fixed live 16:9 viewport framing in `src/main.ts` so live canvas matches 4K export 1:1
  - Cleared stale hand items/companions when switching scenes
  - Fixed shield forward angle, sword/rod pitch, and added `alignAllGravityItems()` so lanterns & fishing lines hang straight down toward world `-Y`
  - Fixed `thumb-siege-brace`, `thumb-dual-crit-leap`, `thumb-100days-lookout`, and `comp-fishing-cat` poses
  - Lowered valley & widened pond in `above-the-hill` and `fishing-pond` so sunrise/sunset skies are wide open
- **Verified Results:** `tsc --noEmit` & `npm run build` passed with 0 errors, 0 console/page/network errors, and verified real `3840×2160` 4K PNG export (`1.93 MB`).

### Phase 3: Deployment
- User requested hosting at `studio.zealot.bond` on an InstaBox VM (`ssh.instabox.sh`), which was stopped/unreachable at the time (`pterodactyl-instabox` tunnel was down).
- User approved deploying to **Cloudflare Pages** instead.
- Deployed `dist/index.html` (`1,065,488` bytes, `sha256: 2527a565a33d1a03ef7ca0c965c1d75fb81e0e8081a85a0c6d0060b690564fe5`) to Cloudflare Pages project `mc-render-studio` with custom domain `studio.zealot.bond` (proxied CNAME, active HTTPS, HTTP/2 200 verified).
- Temporary token scratch file was deleted after deployment.

---

## Key Project Files

- `src/types/studio.ts` — Canonical TypeScript interfaces & `createDefaultStudioState()`
- `src/data/poses.ts` — 92 poses across 8 categories
- `src/data/cameraPresets.ts` — 22 camera presets (incl. 16:9 Rule-of-Thirds)
- `src/data/scenePresets.ts` — 54 3D scene presets & recipes
- `src/data/studioPresets.ts` — 10 lighting, 16 background, and 16 filter presets
- `src/engine/skinTextures.ts` — 8 procedural skins, HD normalization, username lookup
- `src/engine/minecraftRig.ts` — Articulated full-body Minecraft rig, outer layer, dual-hand & companion mounting
- `src/engine/minecraftItems.ts` — 54 holdable 3D voxel items
- `src/engine/companionMobs.ts` — 10 animated 3D companion mobs
- `src/engine/sceneEnvironment.ts` — Procedural `InstancedMesh` voxel world builder
- `src/engine/sceneRenderer.ts` — Three.js renderer, lighting, shadows, OrbitControls, 4K capture
- `src/engine/compositor.ts` — Real-time & 4K Canvas2D post-processing compositor
- `src/engine/exporter.ts` — HD/2K/4K PNG/JPEG/WebP exporter
- `src/ui/leftPanel.ts` — Skin, Items/Companions, Poses, Scenes, Angles tabs
- `src/ui/rightPanel.ts` — Lighting, Backdrop, Style & FX, Filters tabs
- `src/ui/photoEditor.ts` — Live Photo Editor with filmstrip & Before/After slider
- `src/ui/exportModal.ts` — Export 4K modal
- `src/main.ts` — Main app loop, state management, Undo/Redo, shortcuts
- `src/styles/studio.css` — Dark graphite/obsidian studio design system
- `docs/swarm-board-log.jsonl` — Full raw multi-agent swarm board transcript (secrets redacted)
