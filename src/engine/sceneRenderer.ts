import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createDefaultStudioState,
  type CameraState,
  type CompanionConfig,
  type HeldItemConfig,
  type HeldItemType,
  type LightingConfig,
  type LimbBendStyle,
  type OuterLayerMode,
  type PoseJoints,
  type RenderMode,
  type SceneEnvironmentConfig,
  type SkinModelType,
  type Vec3,
} from '../types/studio';
import { MinecraftRig } from './minecraftRig';
import { SceneEnvironmentBuilder } from './sceneEnvironment';

export interface SceneRendererOptions {
  onCameraChange?: (cam: CameraState) => void;
}

function cloneVec3(v: Vec3): Vec3 {
  return { x: v.x, y: v.y, z: v.z };
}

function cloneJoints(j: PoseJoints): PoseJoints {
  return {
    rootPos: cloneVec3(j.rootPos),
    rootRot: cloneVec3(j.rootRot),
    head: cloneVec3(j.head),
    torso: cloneVec3(j.torso),
    leftArmUpper: cloneVec3(j.leftArmUpper),
    leftArmLower: cloneVec3(j.leftArmLower),
    rightArmUpper: cloneVec3(j.rightArmUpper),
    rightArmLower: cloneVec3(j.rightArmLower),
    leftLegUpper: cloneVec3(j.leftLegUpper),
    leftLegLower: cloneVec3(j.leftLegLower),
    rightLegUpper: cloneVec3(j.rightLegUpper),
    rightLegLower: cloneVec3(j.rightLegLower),
  };
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

function lerpJoints(a: PoseJoints, b: PoseJoints, t: number): PoseJoints {
  return {
    rootPos: lerpVec3(a.rootPos, b.rootPos, t),
    rootRot: lerpVec3(a.rootRot, b.rootRot, t),
    head: lerpVec3(a.head, b.head, t),
    torso: lerpVec3(a.torso, b.torso, t),
    leftArmUpper: lerpVec3(a.leftArmUpper, b.leftArmUpper, t),
    leftArmLower: lerpVec3(a.leftArmLower, b.leftArmLower, t),
    rightArmUpper: lerpVec3(a.rightArmUpper, b.rightArmUpper, t),
    rightArmLower: lerpVec3(a.rightArmLower, b.rightArmLower, t),
    leftLegUpper: lerpVec3(a.leftLegUpper, b.leftLegUpper, t),
    leftLegLower: lerpVec3(a.leftLegLower, b.leftLegLower, t),
    rightLegUpper: lerpVec3(a.rightLegUpper, b.rightLegUpper, t),
    rightLegLower: lerpVec3(a.rightLegLower, b.rightLegLower, t),
  };
}

function normalizeAngleDeg(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a === -180) a = 180;
  return a;
}

function lerpAngleDeg(from: number, to: number, t: number): number {
  const diff = normalizeAngleDeg(to - from);
  return normalizeAngleDeg(from + diff * t);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

const NEUTRAL_JOINTS: PoseJoints = {
  rootPos: { x: 0, y: 0, z: 0 },
  rootRot: { x: 0, y: 0, z: 0 },
  head: { x: 0, y: 0, z: 0 },
  torso: { x: 0, y: 0, z: 0 },
  leftArmUpper: { x: 0, y: 0, z: 0 },
  leftArmLower: { x: 0, y: 0, z: 0 },
  rightArmUpper: { x: 0, y: 0, z: 0 },
  rightArmLower: { x: 0, y: 0, z: 0 },
  leftLegUpper: { x: 0, y: 0, z: 0 },
  leftLegLower: { x: 0, y: 0, z: 0 },
  rightLegUpper: { x: 0, y: 0, z: 0 },
  rightLegLower: { x: 0, y: 0, z: 0 },
};

const INITIAL_DEFAULTS = createDefaultStudioState();

const DEFAULT_CAMERA: CameraState = {
  ...INITIAL_DEFAULTS.camera,
  targetX: INITIAL_DEFAULTS.camera.targetX ?? 0,
};

/**
 * Three.js Studio Scene Renderer for SkinForge 3D V2.
 * Supports both transparent Model Cutout mode and full 16:9 3D Voxel Scene mode,
 * AgX vivid color tone mapping, PCFShadowMap with working shadow softness & darkness,
 * Rule-of-Thirds camera targetX, and flicker-free native 4K UHD exports.
 */
export class SceneRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly rig: MinecraftRig;
  private readonly sceneEnvironment: SceneEnvironmentBuilder;
  private readonly envRT: THREE.WebGLRenderTarget;

  // Cameras & OrbitControls
  private readonly perspCamera: THREE.PerspectiveCamera;
  private readonly orthoCamera: THREE.OrthographicCamera;
  private activeCamera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  private controls: OrbitControls | null = null;
  private controlsElement: HTMLElement | null = null;
  private onCameraChange?: (cam: CameraState) => void;
  private isSyncingControls = false;
  private isUserDragging = false;
  private controlsMoved = false;
  private orthoBaseDistance = DEFAULT_CAMERA.distance;

  // Full Studio & Scene Lighting + Floor Shadow Catcher
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly floorPlane: THREE.Mesh;
  private readonly floorMaterial: THREE.ShadowMaterial;

  // Render Mode & 3D Environment State
  private renderMode: RenderMode = 'model';
  private sceneEnvConfig: SceneEnvironmentConfig = { ...INITIAL_DEFAULTS.sceneEnv };
  private sceneBuildKey = '';
  private sceneBoundsRadius = 11;
  private sceneResolvedFogColor = INITIAL_DEFAULTS.sceneEnv.fogColor;
  private sceneResolvedFogDensity = INITIAL_DEFAULTS.sceneEnv.fogDensity;
  private currentLighting: LightingConfig = { ...INITIAL_DEFAULTS.lighting };

  // Live Viewport & Animation State
  private liveWidth = 960;
  private liveHeight = 960;
  private dirty = true;
  private elapsedTime = 0;
  private turntableEnabled = false;
  private turntableSpeed = 0.4;

  // Pose interpolation state
  private currentJoints: PoseJoints = cloneJoints(NEUTRAL_JOINTS);
  private poseFrom: PoseJoints | null = null;
  private poseTo: PoseJoints | null = null;
  private poseElapsed = 0;
  private readonly poseDuration = 0.22;

  // Camera state & tweening
  private cameraState: CameraState = { ...DEFAULT_CAMERA };
  private cameraFrom: CameraState | null = null;
  private cameraTo: CameraState | null = null;
  private cameraElapsed = 0;
  private readonly cameraDuration = 0.32;
  private readonly targetVec = new THREE.Vector3(0, 1.0, 0);

  constructor(options?: SceneRendererOptions) {
    this.onCameraChange = options?.onCameraChange;

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.liveWidth;
    this.canvas.height = this.liveHeight;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.liveWidth, this.liveHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // AgX preserves vivid Minecraft colors & highlights without pastel desaturation
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = this.currentLighting.exposure;
    this.renderer.shadowMap.enabled = true;
    // PCFShadowMap actively respects keyLight.shadow.radius (Shadow Softness slider!)
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();

    // Subtle neutral studio IBL environment so gold chains, armor & edges catch crisp sheen
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.24;
    roomEnv.dispose();
    pmrem.dispose();

    // Cameras (far = 260 ensures 3D sky dome, distant sun/moon, clouds & stars never clip)
    this.perspCamera = new THREE.PerspectiveCamera(34, 1, 0.1, 260);
    this.orthoCamera = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.1, 260);
    this.activeCamera = this.perspCamera;

    // 3-Point + Sky/Ground Studio & World Lighting
    this.keyLight = new THREE.DirectionalLight('#fff9f0', 2.25);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.004;
    this.keyLight.shadow.radius = 2.2;
    this.keyLight.target.position.set(0, 1.0, 0);
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight('#d8ccff', 0.85);
    this.fillLight.target.position.set(0, 1.0, 0);
    this.scene.add(this.fillLight);
    this.scene.add(this.fillLight.target);

    this.rimLight = new THREE.DirectionalLight('#a78bfa', 1.35);
    this.rimLight.target.position.set(0, 1.15, 0);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    this.hemiLight = new THREE.HemisphereLight('#e6e0ff', '#281d38', 0.45);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight('#ffffff', 0.35);
    this.scene.add(this.ambientLight);

    // Transparent floor shadow catcher at y = 0 (active only in Model Mode)
    this.floorMaterial = new THREE.ShadowMaterial({
      color: 0x000000,
      opacity: 0.38,
      transparent: true,
      depthWrite: false,
    });
    const floorGeo = new THREE.PlaneGeometry(10, 10);
    floorGeo.rotateX(-Math.PI / 2);
    this.floorPlane = new THREE.Mesh(floorGeo, this.floorMaterial);
    this.floorPlane.position.y = -0.001;
    this.floorPlane.receiveShadow = true;
    this.floorPlane.visible = false;
    this.scene.add(this.floorPlane);

    // 3D Voxel Scene Environment (hidden in default Model Mode)
    this.sceneEnvironment = new SceneEnvironmentBuilder();
    this.sceneEnvironment.group.visible = false;
    this.scene.add(this.sceneEnvironment.group);

    // Articulated Character Rig
    this.rig = new MinecraftRig();
    this.scene.add(this.rig.root);

    // Apply initial symmetric shadow frustum, full lighting & camera framing
    this.configureShadowFrustum();
    this.setLighting(this.currentLighting);
    this.applyCameraStateToCameras(this.cameraState, 1);
  }

  public setOnCameraChange(cb?: (cam: CameraState) => void): void {
    this.onCameraChange = cb;
  }

  /**
   * Optional direct DOM mount helper (mounts internal WebGL canvas into a container and binds controls).
   */
  public mount(container: HTMLElement): void {
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    container.appendChild(this.canvas);
    this.attachControlsElement(this.canvas);
  }

  /**
   * Attaches interactive OrbitControls directly to any visible DOM element (e.g., the composited
   * `#studio-viewport` canvas) so orbiting, zooming, and panning feel completely native.
   */
  public attachControlsElement(domElement: HTMLElement): void {
    if (this.controlsElement === domElement && this.controls) return;
    this.controlsElement = domElement;
    this.bindOrbitControls();
  }

  private bindOrbitControls(): void {
    if (this.controls) {
      this.controls.dispose();
      this.controls = null;
    }
    if (!this.controlsElement) return;

    const controls = new OrbitControls(this.activeCamera, this.controlsElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.085;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 1.0;
    controls.maxDistance = 16.0;
    controls.minZoom = 0.25;
    controls.maxZoom = 6.0;
    controls.minPolarAngle = THREE.MathUtils.degToRad(5);
    controls.maxPolarAngle = THREE.MathUtils.degToRad(170);
    controls.target.copy(this.targetVec);

    controls.addEventListener('start', () => {
      this.isUserDragging = true;
      // Cancel active preset camera tween immediately when user grabs the viewport
      this.cameraFrom = null;
      this.cameraTo = null;
    });

    controls.addEventListener('end', () => {
      this.isUserDragging = false;
    });

    controls.addEventListener('change', () => {
      if (this.isSyncingControls) return;
      this.controlsMoved = true;
      this.dirty = true;
      this.syncCameraStateFromActiveCamera();
      this.onCameraChange?.({ ...this.cameraState });
    });

    this.controls = controls;
    this.syncControlsFromCameraState();
  }

  private syncCameraStateFromActiveCamera(): void {
    const cam = this.activeCamera;
    const target = this.controls ? this.controls.target : this.targetVec;
    this.targetVec.copy(target);

    const offset = new THREE.Vector3().subVectors(cam.position, target);
    let dist = offset.length();

    // In Orthographic mode, read effective distance from cam.zoom WITHOUT mutating cam.position
    // or resetting cam.zoom inside OrbitControls' change handler (eliminates Ortho damping fight!).
    if (cam instanceof THREE.OrthographicCamera) {
      dist = THREE.MathUtils.clamp(
        this.orthoBaseDistance / Math.max(0.1, cam.zoom),
        1.0,
        16.0
      );
    }

    const horiz = Math.hypot(offset.x, offset.z);
    const azimuth = normalizeAngleDeg(THREE.MathUtils.radToDeg(Math.atan2(offset.x, offset.z)));
    const elevation = THREE.MathUtils.clamp(
      THREE.MathUtils.radToDeg(Math.atan2(offset.y, horiz)),
      -82,
      82
    );

    this.cameraState = {
      ...this.cameraState,
      azimuth: Math.round(azimuth * 10) / 10,
      elevation: Math.round(elevation * 10) / 10,
      distance: Math.round(dist * 100) / 100,
      targetY: Math.round(target.y * 100) / 100,
      targetX: Math.round(target.x * 100) / 100,
    };
  }

  private updateBothCameraProjections(aspect: number): void {
    const safeAspect = Math.max(0.05, aspect);
    const fov = THREE.MathUtils.clamp(this.cameraState.fov, 15, 90);

    // 1. Update Perspective camera
    this.perspCamera.fov = fov;
    this.perspCamera.aspect = safeAspect;
    this.perspCamera.updateProjectionMatrix();

    // 2. Update Orthographic camera preserving any live OrbitControls zoom cleanly
    const halfH = Math.max(
      0.2,
      this.orthoBaseDistance * Math.tan(THREE.MathUtils.degToRad(fov) * 0.5)
    );
    const halfW = halfH * safeAspect;
    this.orthoCamera.left = -halfW;
    this.orthoCamera.right = halfW;
    this.orthoCamera.top = halfH;
    this.orthoCamera.bottom = -halfH;
    this.orthoCamera.updateProjectionMatrix();
  }

  private applyCameraStateToCameras(camState: CameraState, aspect: number): void {
    const azRad = THREE.MathUtils.degToRad(camState.azimuth);
    const elRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(camState.elevation, -82, 82));
    const dist = THREE.MathUtils.clamp(camState.distance, 1.0, 16.0);
    const targetX = camState.targetX ?? 0;

    this.targetVec.set(targetX, camState.targetY, this.targetVec.z);

    const cosEl = Math.cos(elRad);
    const x = this.targetVec.x + dist * cosEl * Math.sin(azRad);
    const y = this.targetVec.y + dist * Math.sin(elRad);
    const z = this.targetVec.z + dist * cosEl * Math.cos(azRad);

    // Update Perspective transform
    this.perspCamera.position.set(x, y, z);
    this.perspCamera.up.set(0, 1, 0);
    this.perspCamera.lookAt(this.targetVec);

    // Update Orthographic transform & reset zoom baseline cleanly on programmatic sync
    this.orthoBaseDistance = dist;
    this.orthoCamera.zoom = 1;
    this.orthoCamera.position.set(x, y, z);
    this.orthoCamera.up.set(0, 1, 0);
    this.orthoCamera.lookAt(this.targetVec);

    this.updateBothCameraProjections(aspect);

    const desiredCam = camState.orthographic ? this.orthoCamera : this.perspCamera;
    if (this.activeCamera !== desiredCam) {
      this.activeCamera = desiredCam;
      if (this.controlsElement) {
        this.bindOrbitControls();
      }
    }
  }

  private syncControlsFromCameraState(): void {
    const aspect = this.liveWidth / Math.max(1, this.liveHeight);
    this.isSyncingControls = true;
    try {
      this.applyCameraStateToCameras(this.cameraState, aspect);
      if (this.controls) {
        // Temporarily disable damping so residual drag momentum never bleeds into programmatic syncs/tweens
        const prevDamping = this.controls.enableDamping;
        this.controls.enableDamping = false;
        this.controls.target.copy(this.targetVec);
        this.controls.update();
        this.controls.enableDamping = prevDamping;
      }
    } finally {
      this.isSyncingControls = false;
    }
  }

  /**
   * Configures symmetric shadow camera frustum for Model Mode (`[-3.2, 3.2]`) vs
   * expanded 3D Scene Mode (`[-11, 11]`+ covering surrounding hillside/dock/village).
   */
  private configureShadowFrustum(): void {
    const shadowCam = this.keyLight.shadow.camera;
    if (this.renderMode === 'scene') {
      const halfExtent = THREE.MathUtils.clamp(
        Math.max(11, this.sceneBoundsRadius * 0.78),
        11,
        14
      );
      shadowCam.left = -halfExtent;
      shadowCam.right = halfExtent;
      shadowCam.top = halfExtent;
      shadowCam.bottom = -halfExtent;
      shadowCam.near = 0.5;
      shadowCam.far = 45;
      this.keyLight.shadow.normalBias = 0.006;
    } else {
      shadowCam.left = -3.2;
      shadowCam.right = 3.2;
      shadowCam.top = 3.2;
      shadowCam.bottom = -3.2;
      shadowCam.near = 0.5;
      shadowCam.far = 18;
      this.keyLight.shadow.normalBias = 0.004;
    }
    shadowCam.updateProjectionMatrix();
    this.keyLight.shadow.needsUpdate = true;
  }

  private updateLightPositions(
    keyAzimuthDeg: number,
    keyElevationDeg: number,
    rimAzimuthDeg: number,
    rimElevationDeg: number
  ): void {
    const isScene = this.renderMode === 'scene';
    const keyRadius = isScene ? 16.0 : 6.0;
    const fillRadius = isScene ? 14.0 : 5.2;
    const rimRadius = isScene ? 13.0 : 4.8;
    const focusY = 1.0 + (isScene ? this.sceneEnvConfig.playerOffsetY : 0);

    const setDirPos = (light: THREE.DirectionalLight, az: number, el: number, r: number) => {
      const a = THREE.MathUtils.degToRad(az);
      const e = THREE.MathUtils.degToRad(el);
      light.position.set(
        r * Math.cos(e) * Math.sin(a),
        focusY + r * Math.sin(e),
        r * Math.cos(e) * Math.cos(a)
      );
      light.target.position.set(0, focusY, 0);
      light.target.updateMatrixWorld();
    };

    setDirPos(this.keyLight, keyAzimuthDeg, keyElevationDeg, keyRadius);
    setDirPos(
      this.fillLight,
      keyAzimuthDeg - 115,
      Math.max(12, keyElevationDeg * 0.55),
      fillRadius
    );
    setDirPos(this.rimLight, rimAzimuthDeg, rimElevationDeg, rimRadius);

    // Keep Painterly/Cartoon shader aligned with live Key & Rim light angles
    const keyDir = new THREE.Vector3().subVectors(
      this.keyLight.position,
      this.keyLight.target.position
    );
    const rimDir = new THREE.Vector3().subVectors(
      this.rimLight.position,
      this.rimLight.target.position
    );
    this.rig.setLightDirections(keyDir, rimDir);
  }

  private applySceneFogAndClear(): void {
    if (this.renderMode === 'scene') {
      const fogColor = this.sceneResolvedFogColor || this.sceneEnvConfig.fogColor;
      const expDensity = Math.max(0, this.sceneResolvedFogDensity);

      if (expDensity > 0.0001) {
        this.scene.fog = new THREE.FogExp2(fogColor, expDensity);
      } else {
        this.scene.fog = null;
      }
      this.renderer.setClearColor(new THREE.Color(fogColor), 1);
      this.floorPlane.visible = false;
      this.rig.root.position.y = this.sceneEnvConfig.playerOffsetY;
    } else {
      this.scene.fog = null;
      this.renderer.setClearColor(0x000000, 0);
      this.floorPlane.visible =
        this.currentLighting.floorShadow && this.currentLighting.shadowsEnabled;
      this.rig.root.position.y = 0;
    }
  }

  private ensureSceneBuilt(): void {
    const cfg = this.sceneEnvConfig;
    const key = [
      cfg.sceneId,
      cfg.skyMood,
      cfg.fogColor,
      cfg.fogDensity.toFixed(4),
      cfg.cloudsEnabled ? 1 : 0,
      cfg.sunVisible ? 1 : 0,
      cfg.waterShimmer ? 1 : 0,
      cfg.sceneScale.toFixed(3),
    ].join('|');

    if (key === this.sceneBuildKey) return;
    this.sceneBuildKey = key;

    // SceneEnvironmentBuilder.build() fast-paths live skyMood/fog/clouds/sun/scale without
    // rebuilding voxel geometry when sceneId is unchanged, and returns FogExp2-ready fogDensity.
    const info = this.sceneEnvironment.build(cfg);
    this.sceneResolvedFogColor = info.fogColor;
    this.sceneResolvedFogDensity = info.fogDensity;
    const nextRadius = info.boundsRadius || 11;
    if (Math.abs(nextRadius - this.sceneBoundsRadius) > 0.01) {
      this.sceneBoundsRadius = nextRadius;
      this.configureShadowFrustum();
    }
  }

  // ==========================================================================
  // Public Character, Dual-Hand Items, Companion, Scene Mode & Lighting API
  // ==========================================================================

  public setSkin(canvas: HTMLCanvasElement, model: SkinModelType): void {
    this.rig.setSkin(canvas, model);
    this.dirty = true;
  }

  public setOuterLayerMode(mode: OuterLayerMode): void {
    this.rig.setOuterLayerMode(mode);
    this.dirty = true;
  }

  public setLimbBendStyle(style: LimbBendStyle): void {
    this.rig.setLimbBendStyle(style);
    this.dirty = true;
  }

  public setRightHandItem(cfg: HeldItemConfig): void {
    this.rig.setRightHandItem(cfg);
    this.dirty = true;
  }

  public setLeftHandItem(cfg: HeldItemConfig): void {
    this.rig.setLeftHandItem(cfg);
    this.dirty = true;
  }

  /** Legacy single-hand wrapper kept for backwards compatibility. */
  public setHeldItem(item: HeldItemType): void {
    this.rig.setHeldItem(item);
    this.dirty = true;
  }

  public setCompanion(cfg: CompanionConfig): void {
    this.rig.setCompanion(cfg);
    this.dirty = true;
  }

  public setSelfShadows(enabled: boolean): void {
    this.currentLighting = { ...this.currentLighting, selfShadows: enabled };
    this.rig.setSelfShadows(enabled);
    this.dirty = true;
  }

  public setCape(enabled: boolean, color: string): void {
    this.rig.setCape(enabled, color);
    this.dirty = true;
  }

  public setRenderMode(mode: RenderMode): void {
    if (this.renderMode === mode) {
      if (mode === 'scene') {
        this.ensureSceneBuilt();
        this.sceneEnvironment.group.visible = true;
      }
      this.applySceneFogAndClear();
      return;
    }

    this.renderMode = mode;
    if (mode === 'scene') {
      this.ensureSceneBuilt();
      this.sceneEnvironment.group.visible = true;
    } else {
      this.sceneEnvironment.group.visible = false;
    }

    this.configureShadowFrustum();
    this.applySceneFogAndClear();
    this.updateLightPositions(
      this.currentLighting.keyAzimuth,
      this.currentLighting.keyElevation,
      this.currentLighting.rimAzimuth,
      this.currentLighting.rimElevation
    );
    this.dirty = true;
  }

  public setSceneEnvironment(cfg: SceneEnvironmentConfig): void {
    this.sceneEnvConfig = { ...cfg };

    if (this.renderMode === 'scene') {
      this.ensureSceneBuilt();
      this.sceneEnvironment.group.visible = true;
    }

    this.applySceneFogAndClear();
    this.updateLightPositions(
      this.currentLighting.keyAzimuth,
      this.currentLighting.keyElevation,
      this.currentLighting.rimAzimuth,
      this.currentLighting.rimElevation
    );
    this.dirty = true;
  }

  public setPose(joints: PoseJoints, animate = false): void {
    if (!animate) {
      this.poseFrom = null;
      this.poseTo = null;
      this.currentJoints = cloneJoints(joints);
      this.rig.applyPose(this.currentJoints);
      this.dirty = true;
      return;
    }

    this.poseFrom = cloneJoints(this.currentJoints);
    this.poseTo = cloneJoints(joints);
    this.poseElapsed = 0;
    this.dirty = true;
  }

  /**
   * Wires ALL 25 fields of V2 LightingConfig directly to lights, shadows, tone mapping,
   * character materials, and floor shadow catcher.
   */
  public setLighting(cfg: LightingConfig): void {
    this.currentLighting = { ...cfg };

    // Shadow Darkness (0..1; 0.58 is neutral 1.0x multiplier so preset defaults match exactly)
    const darkness = THREE.MathUtils.clamp(cfg.shadowDarkness, 0, 1);
    const shadowFloorScale =
      darkness <= 0.58
        ? THREE.MathUtils.lerp(1.65, 1.0, darkness / 0.58)
        : THREE.MathUtils.lerp(1.0, 0.18, (darkness - 0.58) / 0.42);
    const fillScale =
      darkness <= 0.58
        ? THREE.MathUtils.lerp(1.28, 1.0, darkness / 0.58)
        : THREE.MathUtils.lerp(1.0, 0.42, (darkness - 0.58) / 0.42);

    // Renderer tone mapping exposure & master shadow toggle
    this.renderer.toneMappingExposure = THREE.MathUtils.clamp(cfg.exposure, 0.25, 3.0);
    this.renderer.shadowMap.enabled = cfg.shadowsEnabled;

    // Key light & crisp PCFShadowMap parameters
    this.keyLight.intensity = cfg.keyIntensity;
    this.keyLight.color.set(cfg.keyColor);
    this.keyLight.castShadow = cfg.shadowsEnabled;
    this.keyLight.shadow.radius = THREE.MathUtils.clamp(cfg.shadowSoftness, 0, 6) * 1.35;
    this.keyLight.shadow.bias = cfg.shadowBias;
    this.keyLight.shadow.needsUpdate = true;

    // Fill light
    this.fillLight.intensity = cfg.fillIntensity * fillScale;
    this.fillLight.color.set(cfg.fillColor);

    // Rim light (with independent rimAzimuth & rimElevation!)
    this.rimLight.intensity = cfg.rimIntensity;
    this.rimLight.color.set(cfg.rimColor);

    this.updateLightPositions(
      cfg.keyAzimuth,
      cfg.keyElevation,
      cfg.rimAzimuth,
      cfg.rimElevation
    );

    // Hemisphere Sky/Ground & Ambient & subtle IBL fill (modulated by shadowDarkness)
    this.hemiLight.intensity = cfg.hemiIntensity * shadowFloorScale;
    this.hemiLight.color.set(cfg.hemiSkyColor);
    this.hemiLight.groundColor.set(cfg.hemiGroundColor);

    this.ambientLight.intensity = cfg.ambientIntensity * shadowFloorScale;
    this.scene.environmentIntensity = 0.24 * shadowFloorScale;

    // Character PBR surface, Painterly/Cartoon shader & self-shadow toggle
    this.rig.setMaterialParams(cfg.roughness, cfg.metalness);
    this.rig.setPainterlyShading({
      shadingStyle: cfg.shadingStyle ?? 'painterly',
      painterlyStrength: cfg.painterlyStrength ?? 0.88,
      edgeHighlight: cfg.edgeHighlight ?? 0.84,
      edgeHighlightColor: cfg.edgeHighlightColor ?? '#ffffff',
      shadowTintColor: cfg.shadowTintColor ?? '#5c6ec2',
      cartoonGlow: cfg.cartoonGlow ?? 0.65,
    });
    this.rig.setSelfShadows(cfg.selfShadows && cfg.shadowsEnabled);

    // Floor shadow catcher (only active in Model Mode; scaled smoothly by shadowDarkness)
    this.floorPlane.visible =
      this.renderMode === 'model' && cfg.floorShadow && cfg.shadowsEnabled;
    const catcherDarknessFactor = THREE.MathUtils.clamp(0.35 + darkness * 1.12, 0.2, 1.5);
    this.floorMaterial.opacity = THREE.MathUtils.clamp(
      cfg.floorShadowOpacity * catcherDarknessFactor,
      0,
      1
    );

    this.dirty = true;
  }

  public setCamera(cam: CameraState, animate = false): void {
    const targetX = cam.targetX ?? 0;

    // Reset Z pan offset on explicit camera preset/control calls
    this.targetVec.z = 0;

    if (!animate) {
      this.cameraFrom = null;
      this.cameraTo = null;
      this.cameraState = { ...cam, targetX };
      this.syncControlsFromCameraState();
      this.dirty = true;
      return;
    }

    this.cameraFrom = {
      ...this.cameraState,
      targetX: this.cameraState.targetX ?? this.targetVec.x,
    };
    this.cameraTo = { ...cam, targetX };
    this.cameraElapsed = 0;

    // Immediately switch orthographic mode if changed
    if (this.cameraState.orthographic !== cam.orthographic) {
      this.cameraState.orthographic = cam.orthographic;
      this.syncControlsFromCameraState();
    }
    this.dirty = true;
  }

  public setTurntable(enabled: boolean, speed: number): void {
    this.turntableEnabled = enabled;
    this.turntableSpeed = speed;
    if (enabled) {
      this.dirty = true;
    }
  }

  public getCameraState(): CameraState {
    return { ...this.cameraState };
  }

  public getRenderMode(): RenderMode {
    return this.renderMode;
  }

  /**
   * Advances pose transitions, camera tweening, OrbitControls damping, turntable rotation,
   * character/item/companion idle animations, and 3D scene atmosphere (clouds, water, lights).
   * Returns true if the scene changed and should be re-rendered.
   */
  public update(dt: number): boolean {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsedTime += safeDt;
    let changed = this.dirty;

    // 1. Smooth Pose Interpolation (~220ms cubic ease-out)
    if (this.poseFrom && this.poseTo) {
      this.poseElapsed += safeDt;
      const rawT = Math.min(1, this.poseElapsed / this.poseDuration);
      const t = easeOutCubic(rawT);
      this.currentJoints = lerpJoints(this.poseFrom, this.poseTo, t);
      this.rig.applyPose(this.currentJoints);
      if (rawT >= 1) {
        this.poseFrom = null;
        this.poseTo = null;
      }
      changed = true;
    }

    // 2. Smooth Camera Preset Tweening (~320ms cubic ease-out, incl. targetX!)
    if (this.cameraFrom && this.cameraTo) {
      this.cameraElapsed += safeDt;
      const rawT = Math.min(1, this.cameraElapsed / this.cameraDuration);
      const t = easeOutCubic(rawT);
      const fromX = this.cameraFrom.targetX ?? 0;
      const toX = this.cameraTo.targetX ?? 0;
      this.cameraState = {
        azimuth: lerpAngleDeg(this.cameraFrom.azimuth, this.cameraTo.azimuth, t),
        elevation:
          this.cameraFrom.elevation + (this.cameraTo.elevation - this.cameraFrom.elevation) * t,
        distance:
          this.cameraFrom.distance + (this.cameraTo.distance - this.cameraFrom.distance) * t,
        targetY:
          this.cameraFrom.targetY + (this.cameraTo.targetY - this.cameraFrom.targetY) * t,
        targetX: fromX + (toX - fromX) * t,
        fov: this.cameraFrom.fov + (this.cameraTo.fov - this.cameraFrom.fov) * t,
        orthographic: this.cameraTo.orthographic,
        roll: this.cameraFrom.roll + (this.cameraTo.roll - this.cameraFrom.roll) * t,
      };
      this.syncControlsFromCameraState();
      if (rawT >= 1) {
        this.cameraFrom = null;
        this.cameraTo = null;
      }
      changed = true;
    } else if (this.turntableEnabled && !this.isUserDragging) {
      // 3. Smooth Studio Turntable Orbit
      const degPerSec = this.turntableSpeed * 65;
      this.cameraState.azimuth = normalizeAngleDeg(this.cameraState.azimuth + degPerSec * safeDt);
      this.syncControlsFromCameraState();
      changed = true;
    }

    // 4. OrbitControls Damping Update
    if (this.controls) {
      this.controlsMoved = false;
      this.controls.update();
      if (this.controlsMoved) {
        changed = true;
      }
    }

    // 5. Character Effects (enchanted glint, torch/lantern flicker, cape sway, companion animation)
    if (this.rig.updateEffects(safeDt, this.elapsedTime)) {
      changed = true;
    }

    // 6. 3D Scene Environment Live Animation (drifting clouds, shimmering water, fire/portal pulse)
    if (this.renderMode === 'scene' && this.sceneEnvironment.group.visible) {
      this.sceneEnvironment.update(safeDt, this.elapsedTime, this.sceneEnvConfig);
      changed = true;
    }

    return changed;
  }

  private renderWithRoll(aspect: number): void {
    this.updateBothCameraProjections(aspect);

    const cam = this.activeCamera;
    const rollRad = THREE.MathUtils.degToRad(this.cameraState.roll);
    if (Math.abs(rollRad) > 1e-4) {
      const savedQuat = cam.quaternion.clone();
      cam.lookAt(this.controls ? this.controls.target : this.targetVec);
      cam.rotateZ(rollRad);
      this.renderer.render(this.scene, cam);
      cam.quaternion.copy(savedQuat);
    } else {
      this.renderer.render(this.scene, cam);
    }
  }

  /**
   * Renders the current 3D frame onto the internal WebGL canvas at the requested
   * dimensions and returns it for real-time 2D compositing.
   */
  public renderLiveFrame(width: number, height: number): HTMLCanvasElement {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));

    if (w !== this.liveWidth || h !== this.liveHeight) {
      this.liveWidth = w;
      this.liveHeight = h;
      this.renderer.setSize(w, h, false);
      this.updateBothCameraProjections(w / h);
    }

    this.renderWithRoll(w / h);
    this.dirty = false;
    return this.renderer.domElement;
  }

  /**
   * Renders a flicker-free native high-resolution frame (up to 3840x3840 / 3840x2160 4K UHD)
   * with automatic seamless tiled fallback if GPU limits are smaller, preserving Model Mode
   * transparent alpha cutouts vs opaque 3D Scene Mode worlds, and temporarily upgrading shadow
   * map resolution to 4096 when supported for ultra-crisp 4K shadows.
   */
  public renderHighRes(
    width: number,
    height: number,
    includeFloorShadow?: boolean
  ): HTMLCanvasElement {
    const targetW = Math.max(1, Math.round(width));
    const targetH = Math.max(1, Math.round(height));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = targetW;
    outCanvas.height = targetH;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) throw new Error('Failed to create 2D context for high-res render output');

    const prevW = this.liveWidth;
    const prevH = this.liveHeight;
    const prevFloorVisible = this.floorPlane.visible;
    const prevShadowW = this.keyLight.shadow.mapSize.x;
    const prevShadowH = this.keyLight.shadow.mapSize.y;

    // Respect renderMode: only show transparent shadow catcher plane in Model Mode
    if (this.renderMode === 'model' && includeFloorShadow !== undefined) {
      this.floorPlane.visible = includeFloorShadow && this.currentLighting.shadowsEnabled;
    } else if (this.renderMode === 'scene') {
      this.floorPlane.visible = false;
    }

    const gl = this.renderer.getContext();
    const maxRb = (gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number) || 4096;
    const maxTex = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096;
    const maxVp = (gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | number[]) || [4096, 4096];
    const maxDim = Math.min(maxRb, maxVp[0] ?? 4096, maxVp[1] ?? 4096, 4096);

    // Upgrade shadow map to 4096x4096 during 4K export if GPU supports it
    let upgradedShadowMap = false;
    if (
      this.currentLighting.shadowsEnabled &&
      Math.max(targetW, targetH) >= 2400 &&
      maxTex >= 4096 &&
      prevShadowW < 4096
    ) {
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
      this.keyLight.shadow.mapSize.set(4096, 4096);
      this.keyLight.shadow.needsUpdate = true;
      upgradedShadowMap = true;
    }

    const aspect = targetW / targetH;
    const cam = this.activeCamera;

    try {
      if (targetW <= maxDim && targetH <= maxDim) {
        // Direct single-pass native 4K WebGL render
        this.renderer.setSize(targetW, targetH, false);
        this.renderWithRoll(aspect);
        outCtx.clearRect(0, 0, targetW, targetH);
        outCtx.drawImage(this.renderer.domElement, 0, 0, targetW, targetH);
      } else {
        // Seamless tiled native-resolution fallback for GPUs capped below requested size
        const tileSize = Math.min(maxDim, 2048);
        this.renderer.setSize(tileSize, tileSize, false);
        outCtx.clearRect(0, 0, targetW, targetH);

        for (let ty = 0; ty < targetH; ty += tileSize) {
          for (let tx = 0; tx < targetW; tx += tileSize) {
            const tw = Math.min(tileSize, targetW - tx);
            const th = Math.min(tileSize, targetH - ty);

            if (this.renderer.domElement.width !== tw || this.renderer.domElement.height !== th) {
              this.renderer.setSize(tw, th, false);
            }

            this.updateBothCameraProjections(aspect);
            cam.setViewOffset(targetW, targetH, tx, ty, tw, th);
            cam.updateProjectionMatrix();

            const rollRad = THREE.MathUtils.degToRad(this.cameraState.roll);
            if (Math.abs(rollRad) > 1e-4) {
              const savedQuat = cam.quaternion.clone();
              cam.lookAt(this.controls ? this.controls.target : this.targetVec);
              cam.rotateZ(rollRad);
              this.renderer.render(this.scene, cam);
              cam.quaternion.copy(savedQuat);
            } else {
              this.renderer.render(this.scene, cam);
            }

            outCtx.drawImage(this.renderer.domElement, tx, ty, tw, th);
          }
        }
        cam.clearViewOffset();
      }
    } finally {
      // Restore shadow map, live viewport dimensions & projection cleanly without redundant double redraw
      if (upgradedShadowMap) {
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
        this.keyLight.shadow.mapSize.set(prevShadowW, prevShadowH);
        this.keyLight.shadow.needsUpdate = true;
      }
      cam.clearViewOffset();
      this.floorPlane.visible = prevFloorVisible;
      this.liveWidth = prevW;
      this.liveHeight = prevH;
      this.renderer.setSize(prevW, prevH, false);
      this.renderWithRoll(prevW / Math.max(1, prevH));
      this.dirty = false;
    }

    return outCanvas;
  }

  public dispose(): void {
    this.controls?.dispose();
    this.controls = null;
    this.controlsElement = null;
    this.rig.dispose();
    this.sceneEnvironment.dispose();
    this.floorPlane.geometry.dispose();
    this.floorMaterial.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
  }
}
