import type { CameraPreset } from '../types/studio';

/**
 * Curated studio & YouTube 16:9 thumbnail camera angle presets calibrated for a
 * 2.0-unit tall Minecraft rig (feet at y = 0, hips at y = 0.75, chest at y = 1.25,
 * head center at y = 1.75, top at y = 2.0).
 * - azimuth = 0 faces character front (+Z); elevation in degrees (-35..+60).
 * - targetX > 0 shifts target right (places character cleanly on the Left Third in 16:9).
 * - targetX < 0 shifts target left (places character cleanly on the Right Third in 16:9).
 */
export const DEFAULT_CAMERA_PRESET_ID = 'hero-34-left';

export const CAMERA_PRESET_CATEGORIES: CameraPreset['category'][] = [
  'Thumbnail 16:9',
  'Full Body',
  'Action',
  'Portrait',
];

export const CAMERA_PRESETS: CameraPreset[] = [
  // =========================================================================
  // THUMBNAIL 16:9 (8)
  // =========================================================================
  {
    id: 'thumb-left-third',
    name: 'Thumbnail Left Third 16:9',
    category: 'Thumbnail 16:9',
    camera: {
      azimuth: 20,
      elevation: 6,
      distance: 3.9,
      targetY: 1.12,
      targetX: 0.72,
      fov: 38,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'thumb-right-third',
    name: 'Thumbnail Right Third 16:9',
    category: 'Thumbnail 16:9',
    camera: {
      azimuth: -22,
      elevation: 6,
      distance: 3.9,
      targetY: 1.12,
      targetX: -0.72,
      fov: 38,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'thumb-24mm-action',
    name: '24mm Wide PvP Action',
    category: 'Thumbnail 16:9',
    camera: {
      azimuth: -24,
      elevation: -12,
      distance: 2.85,
      targetY: 1.06,
      targetX: 0.28,
      fov: 54,
      orthographic: false,
      roll: -8,
    },
  },
  {
    id: 'thumb-over-shoulder',
    name: 'Over-the-Shoulder POV',
    category: 'Thumbnail 16:9',
    camera: {
      azimuth: 142,
      elevation: 10,
      distance: 3.2,
      targetY: 1.24,
      targetX: 0,
      fov: 40,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'thumb-reaction-85mm',
    name: '85mm Reaction Close-Up',
    category: 'Thumbnail 16:9',
    camera: {
      azimuth: 12,
      elevation: 3,
      distance: 2.3,
      targetY: 1.56,
      targetX: 0.35,
      fov: 20,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'thumb-hilltop-wide',
    name: 'Hilltop Establishing 16:9',
    category: 'Thumbnail 16:9',
    camera: {
      azimuth: -28,
      elevation: 10,
      distance: 5.2,
      targetY: 1.05,
      targetX: 0.55,
      fov: 42,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'thumb-fishing-dock',
    name: 'Fishing Dock Low 16:9',
    category: 'Thumbnail 16:9',
    camera: {
      azimuth: 34,
      elevation: 8,
      distance: 4.6,
      targetY: 0.9,
      targetX: -0.45,
      fov: 40,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'thumb-boss-low',
    name: 'Towering Low-Angle Boss',
    category: 'Thumbnail 16:9',
    camera: {
      azimuth: 18,
      elevation: -18,
      distance: 3.4,
      targetY: 1.15,
      targetX: 0,
      fov: 48,
      orthographic: false,
      roll: 0,
    },
  },

  // =========================================================================
  // FULL BODY (7)
  // =========================================================================
  {
    id: 'hero-34-left',
    name: '3/4 Hero Left',
    category: 'Full Body',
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
  },
  {
    id: 'front-full',
    name: 'Front Full Body',
    category: 'Full Body',
    camera: {
      azimuth: 0,
      elevation: 6,
      distance: 4.1,
      targetY: 1.0,
      targetX: 0,
      fov: 34,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'hero-34-right',
    name: '3/4 Hero Right',
    category: 'Full Body',
    camera: {
      azimuth: -26,
      elevation: 8,
      distance: 4.15,
      targetY: 1.0,
      targetX: 0,
      fov: 34,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'side-left',
    name: 'Left Profile',
    category: 'Full Body',
    camera: {
      azimuth: 90,
      elevation: 5,
      distance: 4.0,
      targetY: 1.0,
      targetX: 0,
      fov: 34,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'side-right',
    name: 'Right Profile',
    category: 'Full Body',
    camera: {
      azimuth: -90,
      elevation: 5,
      distance: 4.0,
      targetY: 1.0,
      targetX: 0,
      fov: 34,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'back-full',
    name: 'Back Full Body',
    category: 'Full Body',
    camera: {
      azimuth: 180,
      elevation: 8,
      distance: 4.1,
      targetY: 1.0,
      targetX: 0,
      fov: 34,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'ortho-turnaround',
    name: 'Ortho Sheet',
    category: 'Full Body',
    camera: {
      azimuth: 0,
      elevation: 0,
      distance: 3.9,
      targetY: 1.0,
      targetX: 0,
      fov: 30,
      orthographic: true,
      roll: 0,
    },
  },

  // =========================================================================
  // ACTION (4)
  // =========================================================================
  {
    id: 'low-hero',
    name: 'Low Angle Hero',
    category: 'Action',
    camera: {
      azimuth: 18,
      elevation: -16,
      distance: 3.5,
      targetY: 1.08,
      targetX: 0,
      fov: 42,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'high-iso',
    name: 'High Isometric',
    category: 'Action',
    camera: {
      azimuth: 38,
      elevation: 34,
      distance: 4.2,
      targetY: 0.96,
      targetX: 0,
      fov: 32,
      orthographic: true,
      roll: 0,
    },
  },
  {
    id: 'dutch-action',
    name: 'Dutch Tilt Action',
    category: 'Action',
    camera: {
      azimuth: -28,
      elevation: -10,
      distance: 3.25,
      targetY: 1.06,
      targetX: 0,
      fov: 45,
      orthographic: false,
      roll: -14,
    },
  },
  {
    id: 'cinematic-wide',
    name: 'Cinematic Wide',
    category: 'Action',
    camera: {
      azimuth: 42,
      elevation: 14,
      distance: 4.2,
      targetY: 1.0,
      targetX: 0,
      fov: 44,
      orthographic: false,
      roll: 0,
    },
  },

  // =========================================================================
  // PORTRAIT (3)
  // =========================================================================
  {
    id: 'ref-portrait',
    name: 'Reference Upper Body',
    category: 'Portrait',
    camera: {
      azimuth: 18,
      elevation: 4,
      distance: 2.45,
      targetY: 1.38,
      targetX: 0,
      fov: 32,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'avatar-pfp',
    name: 'Avatar Headshot',
    category: 'Portrait',
    camera: {
      azimuth: 14,
      elevation: 5,
      distance: 1.55,
      targetY: 1.68,
      targetX: 0,
      fov: 30,
      orthographic: false,
      roll: 0,
    },
  },
  {
    id: 'dramatic-closeup',
    name: 'Dramatic Close-Up',
    category: 'Portrait',
    camera: {
      azimuth: -20,
      elevation: -6,
      distance: 1.75,
      targetY: 1.62,
      targetX: 0,
      fov: 38,
      orthographic: false,
      roll: 6,
    },
  },
];

export function getCameraPresetById(id: string): CameraPreset {
  return (
    CAMERA_PRESETS.find((preset) => preset.id === id) ??
    CAMERA_PRESETS.find((preset) => preset.id === DEFAULT_CAMERA_PRESET_ID) ??
    CAMERA_PRESETS[0]
  );
}
