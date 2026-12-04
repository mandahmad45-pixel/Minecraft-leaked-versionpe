import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio.ts';
import {
  createAetherMoaMesh,
  createBirdMesh,
  createCaveStalkerMesh,
  createCustomArmGroup,
  createDinosaurMesh,
  createDolphinMesh,
  createDragonMesh,
  createFairyMesh,
  createFishMesh,
  createFrogMesh,
  createJellyfishMesh,
  createLandAnimalMesh,
  createPlayerAvatar,
  createSculkBruteMesh,
  createSculkHoundMesh,
  createSculkLurkerMesh,
  createSculkTitanMesh,
  createSculkWraithMesh,
  createSharkMesh,
  createSkyRayMesh,
  createTurtleMesh,
  createWardenMesh,
  type AetherMoaRig,
  type BirdRig,
  type CaveStalkerRig,
  type DinosaurRig,
  type DragonRig,
  type FairyRig,
  type FishRig,
  type FishVariant,
  type LandAnimalRig,
  type LandAnimalSpecies,
  type PlayerAvatarRig,
  type SculkBruteRig,
  type SculkHoundRig,
  type SculkLurkerRig,
  type SculkTitanRig,
  type SculkWraithRig,
  type SharkRig,
  type SkyRayRig,
  type WardenRig,
} from './entities.ts';
import { getAetherColumn, getTerrainHeight, type BiomeType } from './noise.ts';
import { BLOCK_TILES, createAtlasTexture, generateBlockIcons, getTileUV } from './textures.ts';
import {
  BLOCK_DEFS,
  BlockId,
  CHUNK_SIZE,
  DEFAULT_SKIN,
  SEA_LEVEL,
  type BlockType,
  type CameraPerspective,
  type GameMode,
  type RemotePlayer,
  type SharkEntityState,
  type SkinConfig,
  type WorldType,
} from './types.ts';
import { VoxelWorld, type ChunkRenderData } from './worldGen.ts';

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  oxygen: number;
  maxOxygen: number;
  isUnderwater: boolean;
  isSwimming: boolean;
  isFlying: boolean;
  x: number;
  y: number;
  z: number;
  biome: string;
  perspective: CameraPerspective;
  fantasyMode: boolean;
  targetBlockName: string | null;
  targetSharkHp: number | null;
  targetWardenHp: number | null;
  targetMob: { name: string; hp: number; maxHp: number; hostile: boolean } | null;
  deathReason: string | null;
  pointerLocked: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onBlockSet?: (x: number, y: number, z: number, blockId: BlockType) => void;
  onPlayerMove?: (state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    isSwimming: boolean;
    heldBlock: BlockType;
    swinging: boolean;
    health: number;
  }) => void;
  onSharkHit?: (sharkId: string, damage: number) => void;
  onIconsReady?: (icons: Record<number, string>) => void;
  onChatKey?: () => void;
  onPauseKey?: () => void;
  onPerspectiveChange?: (p: CameraPerspective) => void;
}

interface LocalFishActor {
  name: string;
  rig: FishRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface LocalJellyActor {
  group: THREE.Group;
  baseY: number;
  phase: number;
}

interface LocalFairyActor {
  rig: FairyRig;
  cx: number;
  cy: number;
  cz: number;
  radius: number;
  phase: number;
}

interface LocalDinoActor {
  name: string;
  species: 'trex' | 'raptor';
  rig: DinosaurRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  homeX: number;
  homeZ: number;
  lookYaw: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface LocalBirdActor {
  name: string;
  rig: BirdRig;
  cx: number;
  cy: number;
  cz: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
  speed: number;
  phase: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface LocalAnimalActor {
  name: string;
  rig: LandAnimalRig;
  species: LandAnimalSpecies;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  homeX: number;
  homeZ: number;
  pauseTimer: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface LocalFrogActor {
  name: string;
  rig: ReturnType<typeof createFrogMesh>;
  x: number;
  y: number;
  z: number;
  yaw: number;
  phase: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface LocalWardenActor {
  id: string;
  rig: WardenRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  flashTimer: number;
  hurtTinted: boolean;
  phase: number;
  homeX: number;
  homeZ: number;
  agitated: boolean;
  hostile: boolean;
}

interface LocalCaveStalkerActor {
  id: string;
  name: string;
  rig: CaveStalkerRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

type SculkMobKind = 'hound' | 'wraith' | 'brute' | 'lurker' | 'titan';

interface LocalSculkMobActor {
  id: string;
  kind: SculkMobKind;
  name: string;
  rig: SculkHoundRig | SculkWraithRig | SculkBruteRig | SculkLurkerRig | SculkTitanRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface LocalAetherMoaActor {
  name: string;
  rig: AetherMoaRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface LocalSkyRayActor {
  name: string;
  rig: SkyRayRig;
  cx: number;
  cy: number;
  cz: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
  speed: number;
  phase: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface LocalMarineActor {
  name: string;
  kind: 'turtle' | 'dolphin';
  group: THREE.Group;
  headPivot: THREE.Group;
  parts: THREE.Object3D[];
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  flashTimer: number;
  hurtTinted: boolean;
  attackTimer: number;
  dead: boolean;
  respawnAt: number;
}

interface RemotePlayerActor {
  rig: PlayerAvatarRig;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  targetPitch: number;
  bodyYaw: number;
  isSwimming: boolean;
  swinging: boolean;
}

interface SharkActor {
  state: SharkEntityState;
  rig: SharkRig;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  targetPitch: number;
  flashTimer: number;
  hurtTinted: boolean;
  hostile: boolean;
}

const _rayDir = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _camTarget = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _hitPos = new THREE.Vector3();

const SKY_COLOR = new THREE.Color(0x83c5f7);
const FANTASY_SKY_COLOR = new THREE.Color(0x6d5ba8);
const AETHER_SKY_COLOR = new THREE.Color(0x9bdcff);
const UNDERWATER_FOG_COLOR = new THREE.Color(0x0b4b6e);

const BIOME_LABELS: Record<BiomeType, string> = {
  plains: 'Plains',
  forest: 'Oak & Cherry Forest',
  desert: 'Desert & Oasis',
  snowy_taiga: 'Snowy Taiga',
  mountains: 'Snowy Mountains',
  swamp: 'Swamp Marsh',
  lake: 'Lake & Pond',
  beach: 'Sandy Beach',
  coral_reef: 'Coral Reef',
  deep_ocean: 'Deep Ocean',
  big_ocean: 'Big Ocean',
  kelp_forest: 'Kelp Forest',
  badlands: 'Badlands Canyons',
  savanna: 'Acacia Savanna',
  jungle: 'Tropical Jungle',
  deep_dark: 'Deep Dark Ruins',
  fantasy_grove: 'Fantasy Grove',
  aether_island: 'Aether Upper Islands',
  aether_sky: 'Aether Sky',
};

function wrapAngle(a: number): number {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

function setMobHurtTint(root: THREE.Object3D, hurting: boolean) {
  let mats = root.userData._tintMats as THREE.MeshStandardMaterial[] | undefined;
  if (!mats) {
    const collected: THREE.MeshStandardMaterial[] = [];
    const seen = new Set<THREE.Material>();
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!mat || !mat.emissive || seen.has(mat)) return;
      seen.add(mat);
      if (mat.userData.origEmissive === undefined) {
        mat.userData.origEmissive = mat.emissive.getHex();
        mat.userData.origEmissiveIntensity = mat.emissiveIntensity ?? 1;
      }
      collected.push(mat);
    });
    mats = collected;
    root.userData._tintMats = mats;
  }
  for (let i = 0; i < mats.length; i++) {
    const mat = mats[i];
    if (hurting) {
      mat.emissive.setHex(0xdc2626);
      mat.emissiveIntensity = 0.85;
    } else {
      mat.emissive.setHex(Number(mat.userData.origEmissive));
      mat.emissiveIntensity = Number(mat.userData.origEmissiveIntensity);
    }
  }
}

function raySphereDistance(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  maxDist: number,
): number | null {
  const vx = cx - ox;
  const vy = cy - oy;
  const vz = cz - oz;
  const proj = vx * dx + vy * dy + vz * dz;
  if (proj < -0.3 || proj > maxDist) return null;
  const distSq = vx * vx + vy * vy + vz * vz;
  const perpSq = distSq - proj * proj;
  if (perpSq <= radius * radius) {
    return Math.max(0, proj);
  }
  return null;
}

export class MinecraftEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private world: VoxelWorld;
  private gameMode: GameMode;
  private isMultiplayer: boolean;
  private callbacks: EngineCallbacks;

  private opaqueMaterial: THREE.MeshStandardMaterial;
  private cutoutMaterial: THREE.MeshStandardMaterial;
  private staticCutoutMaterial: THREE.MeshStandardMaterial;
  private waterMaterial: THREE.MeshStandardMaterial;
  private waterTimeUniform: { value: number };
  private plantTimeUniform: { value: number };
  private eggCounter = 0;

  private chunks = new Map<string, ChunkRenderData>();
  private chunkQueue: Array<{ cx: number; cz: number; distSq: number }> = [];
  private queuedKeys = new Set<string>();
  private renderDistance: number;

  // Player state
  public pos = new THREE.Vector3(0.5, SEA_LEVEL + 4, 0.5);
  public vel = new THREE.Vector3(0, 0, 0);
  public yaw = 0;       // Head / camera look yaw
  public bodyYaw = 0;   // Torso yaw (follows movement, lags behind head!)
  public pitch = 0;
  private onGround = false;
  private isInWater = false;
  private wasInWater = false;
  private isEyeUnderwater = false;
  private isFlying = false;
  private health = 20;
  private oxygen = 20;
  private drownTimer = 0;
  private deathReason: string | null = null;
  private heldBlock: BlockType = BlockId.Grass;
  private perspective: CameraPerspective = 'first';
  private skin: SkinConfig;
  private fantasyMode: boolean;
  private worldType: WorldType;

  // Avatars, First-Person Held Block / Custom Arm & Selection Box
  private firstPersonGroup: THREE.Group;
  private armGroup: THREE.Group;
  private heldBlockGroup: THREE.Group;
  private heldBlockMesh: THREE.Mesh | null = null;
  private localAvatar: PlayerAvatarRig;
  private swingTimer = 0;
  private walkBobPhase = 0;
  private selectionBox: THREE.LineSegments;
  private raycaster = new THREE.Raycaster();

  // Entities & Atmosphere
  private sharks = new Map<string, SharkActor>();
  private localSharkRespawns = new Map<string, number>();
  private wardens = new Map<string, LocalWardenActor>();
  private localWardenRespawns = new Map<string, number>();
  private fishes: LocalFishActor[] = [];
  private jellies: LocalJellyActor[] = [];
  private dinos: LocalDinoActor[] = [];
  private birds: LocalBirdActor[] = [];
  private landAnimals: LocalAnimalActor[] = [];
  private frogs: LocalFrogActor[] = [];
  private marineCritters: LocalMarineActor[] = [];
  private caveStalkers: LocalCaveStalkerActor[] = [];
  private sculkMobs: LocalSculkMobActor[] = [];
  private aetherMoas: LocalAetherMoaActor[] = [];
  private skyRays: LocalSkyRayActor[] = [];
  private fairies: LocalFairyActor[] = [];
  private dragon: DragonRig | null = null;
  private cloudGroup: THREE.Group;
  private remotePlayers = new Map<string, RemotePlayerActor>();
  private bubblesPoints: THREE.Points;
  private bubblePositions: Float32Array;

  // Input state
  private keys: Record<string, boolean> = {};
  private virtualInput = { moveX: 0, moveY: 0, jump: false, dive: false, sprint: false };
  private autoJump = true;
  private pointerLocked = false;
  private mouseBtnDown: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private didDrag = false;
  private paused = false;
  private disposed = false;
  private frameId = 0;
  private frameCounter = 0;
  private lastChunkCx = Number.NaN;
  private lastChunkCz = Number.NaN;
  private clock = new THREE.Clock();
  private lastHudEmit = 0;
  private lastNetEmit = 0;
  private lastBiomeX = Number.NaN;
  private lastBiomeZ = Number.NaN;
  private cachedBiomeLabel = 'Ocean';
  private damageFlashCb?: () => void;

  // Fog
  private skyFog: THREE.Fog;
  private waterFog: THREE.FogExp2;

  constructor(
    container: HTMLElement,
    options: {
      seed: number;
      gameMode: GameMode;
      worldType?: WorldType;
      renderDistance: number;
      fov: number;
      fantasyMode: boolean;
      skin: SkinConfig;
      isMultiplayer: boolean;
      autoJump?: boolean;
      callbacks: EngineCallbacks;
      onDamageFlash?: () => void;
    },
  ) {
    this.container = container;
    this.fantasyMode = options.fantasyMode;
    this.worldType = options.worldType || 'normal';
    this.skin = options.skin || DEFAULT_SKIN;
    this.world = new VoxelWorld(options.seed, options.fantasyMode, this.worldType);
    this.gameMode = options.gameMode;
    this.renderDistance = Math.max(2, Math.min(5, options.renderDistance));
    this.isMultiplayer = options.isMultiplayer;
    this.autoJump = options.autoJump !== false;
    this.callbacks = options.callbacks;
    this.damageFlashCb = options.onDamageFlash;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const initialSky =
      this.worldType === 'aether'
        ? AETHER_SKY_COLOR
        : this.fantasyMode
          ? FANTASY_SKY_COLOR
          : SKY_COLOR;
    this.scene = new THREE.Scene();
    this.scene.background = initialSky.clone();
    this.skyFog = new THREE.Fog(initialSky.getHex(), 28, Math.max(46, this.renderDistance * CHUNK_SIZE + 8));
    this.waterFog = new THREE.FogExp2(UNDERWATER_FOG_COLOR.getHex(), 0.055);
    this.scene.fog = this.skyFog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(options.fov || 72, width / height, 0.08, 240);
    this.scene.add(this.camera);

    const hemi = new THREE.HemisphereLight(0xcbe9ff, 0x2b506e, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5dc, 1.35);
    sun.position.set(40, 68, 28);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 160;
    const d = 42;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x7cc4ff, 0.35);
    rim.position.set(-30, 18, -35);
    this.scene.add(rim);

    const atlas = createAtlasTexture(this.renderer);
    this.opaqueMaterial = atlas.opaqueMaterial;
    this.cutoutMaterial = atlas.cutoutMaterial;
    this.staticCutoutMaterial = atlas.staticCutoutMaterial;
    this.waterMaterial = atlas.waterMaterial;
    this.waterTimeUniform = atlas.waterTimeUniform;
    this.plantTimeUniform = atlas.plantTimeUniform;

    const icons = generateBlockIcons(atlas.atlasCanvas);
    this.callbacks.onIconsReady?.(icons);

    // First-person rig: shows ONLY the textured block when holding a block, or custom Arm when empty-handed
    this.firstPersonGroup = new THREE.Group();
    this.armGroup = createCustomArmGroup(this.skin);
    this.heldBlockGroup = new THREE.Group();
    this.heldBlockGroup.position.set(0.36, -0.31, -0.52);
    this.heldBlockGroup.rotation.set(0.22, 0.56, 0);
    this.firstPersonGroup.add(this.armGroup, this.heldBlockGroup);
    this.camera.add(this.firstPersonGroup);
    this.rebuildHeldBlockMesh();

    // Local 3rd/4th-person Avatar with independent headPivot
    this.localAvatar = createPlayerAvatar(this.skin);
    this.localAvatar.group.visible = false;
    this.scene.add(this.localAvatar.group);

    // Classic Blocky Clouds
    this.cloudGroup = this.createClouds();
    this.scene.add(this.cloudGroup);

    // Selection wireframe
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    this.selectionBox = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.75 }),
    );
    this.selectionBox.visible = false;
    this.scene.add(this.selectionBox);

    // Rising bubbles
    const bubbleCount = 120;
    this.bubblePositions = new Float32Array(bubbleCount * 3);
    for (let i = 0; i < bubbleCount; i++) {
      this.bubblePositions[i * 3] = 52 + (Math.random() - 0.5) * 40;
      this.bubblePositions[i * 3 + 1] = 6 + Math.random() * (SEA_LEVEL - 7);
      this.bubblePositions[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    const bubbleGeo = new THREE.BufferGeometry();
    bubbleGeo.setAttribute('position', new THREE.BufferAttribute(this.bubblePositions, 3));
    const bubbleMat = new THREE.PointsMaterial({
      color: 0xdcf4ff,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
    });
    this.bubblesPoints = new THREE.Points(bubbleGeo, bubbleMat);
    this.bubblesPoints.visible = this.worldType !== 'aether' && this.worldType !== 'flat';
    this.scene.add(this.bubblesPoints);

    const spawn = this.world.getSpawnPosition();
    this.pos.set(spawn.x, spawn.y, spawn.z);

    // Prebuild immediate 3x3 chunks synchronously so spawn is solid immediately; queue outer chunks smoothly
    this.prebuildImmediateChunks();
    this.updateLoadedChunks();
    this.spawnWorldCreatures();

    if (this.fantasyMode) {
      this.spawnFantasyCreatures();
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private buildHeldBlockGeometry(blockId: BlockType): THREE.BufferGeometry {
    const def = BLOCK_DEFS[blockId];
    const tile = BLOCK_TILES[blockId] || BLOCK_TILES[BlockId.Grass];
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const addQuad = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
      n: [number, number, number],
      tileIdx: number,
      shade: number,
    ) => {
      const base = positions.length / 3;
      const { u0, v0, u1, v1 } = getTileUV(tileIdx);
      positions.push(...p0, ...p1, ...p2, ...p3);
      for (let i = 0; i < 4; i++) {
        normals.push(...n);
        colors.push(shade, shade, shade);
      }
      uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    if (def.category === 'spawn_egg') {
      const s = 0.16;
      addQuad([-s, -s, 0], [s, -s, 0], [s, s, 0], [-s, s, 0], [0, 0, 1], tile.side, 1.0);
      addQuad([s, -s, -0.002], [-s, -s, -0.002], [-s, s, -0.002], [s, s, -0.002], [0, 0, -1], tile.side, 0.92);
    } else if (def.crossPlant) {
      const s = 0.17;
      addQuad([-s, -s, -s], [s, -s, s], [s, s, s], [-s, s, -s], [0.7, 0, -0.7], tile.side, 0.96);
      addQuad([-s, -s, s], [s, -s, -s], [s, s, -s], [-s, s, s], [0.7, 0, 0.7], tile.side, 0.92);
    } else {
      const s = 0.155;
      addQuad([-s, s, s], [s, s, s], [s, s, -s], [-s, s, -s], [0, 1, 0], tile.top, 1.0);
      addQuad([-s, -s, -s], [s, -s, -s], [s, -s, s], [-s, -s, s], [0, -1, 0], tile.bottom, 0.65);
      addQuad([-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s], [0, 0, 1], tile.side, 0.9);
      addQuad([s, -s, -s], [-s, -s, -s], [-s, s, -s], [s, s, -s], [0, 0, -1], tile.side, 0.8);
      addQuad([s, -s, s], [s, -s, -s], [s, s, -s], [s, s, s], [1, 0, 0], tile.side, 0.86);
      addQuad([-s, -s, -s], [-s, -s, s], [-s, s, s], [-s, s, -s], [-1, 0, 0], tile.side, 0.76);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    return geo;
  }

  private rebuildHeldBlockMesh() {
    if (this.heldBlockMesh) {
      this.heldBlockGroup.remove(this.heldBlockMesh);
      this.heldBlockMesh.geometry.dispose();
      this.heldBlockMesh = null;
    }

    if (this.heldBlock === BlockId.Air) {
      this.heldBlockGroup.visible = false;
      this.armGroup.visible = this.perspective === 'first';
      return;
    }

    const def = BLOCK_DEFS[this.heldBlock];
    const mat = def.liquid
      ? this.waterMaterial
      : def.crossPlant
        ? this.cutoutMaterial
        : def.transparent || def.category === 'spawn_egg'
          ? this.staticCutoutMaterial
          : this.opaqueMaterial;
    const geo = this.buildHeldBlockGeometry(this.heldBlock);
    this.heldBlockMesh = new THREE.Mesh(geo, mat);
    this.heldBlockGroup.add(this.heldBlockMesh);

    this.heldBlockGroup.visible = this.perspective === 'first';
    this.armGroup.visible = false; // Show ONLY the block, never the hand when holding a block!
  }

  private createClouds(): THREE.Group {
    const group = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
    });
    for (let i = 0; i < 18; i++) {
      const w = 6 + (i % 4) * 3;
      const d = 4 + ((i * 3) % 4) * 2;
      const c = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), cloudMat);
      c.position.set(
        ((i * 37) % 140) - 70,
        58 + (i % 3) * 2.5,
        ((i * 53) % 140) - 70,
      );
      group.add(c);
    }
    return group;
  }

  private spawnFantasyCreatures() {
    if (!this.dragon) {
      this.dragon = createDragonMesh();
      this.dragon.group.position.set(0, 46, -24);
      this.scene.add(this.dragon.group);
    }
    if (this.fairies.length === 0) {
      const colors = [0x38bdf8, 0xe879f9, 0xfde047, 0x4ade80];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = 10 + (i % 4) * 7;
        const fx = Math.cos(a) * r;
        const fz = Math.sin(a) * r;
        const t = getTerrainHeight(Math.round(fx), Math.round(fz), this.world.seed, true, this.worldType);
        const fy = Math.max(SEA_LEVEL + 2.5, t.height + 3 + (i % 3) * 1.5);
        const rig = createFairyMesh(colors[i % colors.length]);
        rig.group.position.set(fx, fy, fz);
        this.scene.add(rig.group);
        this.fairies.push({ rig, cx: fx, cy: fy, cz: fz, radius: 2.5 + (i % 3), phase: i * 0.8 });
      }
    }
  }

  private clearFantasyCreatures() {
    if (this.dragon) {
      this.scene.remove(this.dragon.group);
      this.dragon = null;
    }
    for (const f of this.fairies) {
      this.scene.remove(f.rig.group);
    }
    this.fairies = [];
  }

  private disposeEntityMaterials(root: THREE.Object3D) {
    const disposed = new Set<THREE.Material>();
    root.traverse((child) => {
      const mat = (child as THREE.Mesh).material;
      if (!mat) return;
      if (Array.isArray(mat)) {
        for (const m of mat) {
          if (m && !disposed.has(m)) {
            disposed.add(m);
            m.dispose();
          }
        }
      } else if (!disposed.has(mat)) {
        disposed.add(mat);
        mat.dispose();
      }
    });
  }

  private clearWorldEntities() {
    for (const actor of this.sharks.values()) {
      this.scene.remove(actor.rig.group);
      this.disposeEntityMaterials(actor.rig.group);
    }
    this.sharks.clear();
    this.localSharkRespawns.clear();
    for (const w of this.wardens.values()) {
      this.scene.remove(w.rig.group);
      this.disposeEntityMaterials(w.rig.group);
    }
    this.wardens.clear();
    this.localWardenRespawns.clear();
    for (const m of this.fishes) {
      this.scene.remove(m.rig.group);
      this.disposeEntityMaterials(m.rig.group);
    }
    this.fishes = [];
    for (const j of this.jellies) {
      this.scene.remove(j.group);
      this.disposeEntityMaterials(j.group);
    }
    this.jellies = [];
    for (const d of this.dinos) {
      this.scene.remove(d.rig.group);
      this.disposeEntityMaterials(d.rig.group);
    }
    this.dinos = [];
    for (const b of this.birds) {
      this.scene.remove(b.rig.group);
      this.disposeEntityMaterials(b.rig.group);
    }
    this.birds = [];
    for (const a of this.landAnimals) {
      this.scene.remove(a.rig.group);
      this.disposeEntityMaterials(a.rig.group);
    }
    this.landAnimals = [];
    for (const f of this.frogs) {
      this.scene.remove(f.rig.group);
      this.disposeEntityMaterials(f.rig.group);
    }
    this.frogs = [];
    for (const c of this.marineCritters) {
      this.scene.remove(c.group);
      this.disposeEntityMaterials(c.group);
    }
    this.marineCritters = [];
    for (const s of this.caveStalkers) {
      this.scene.remove(s.rig.group);
      this.disposeEntityMaterials(s.rig.group);
    }
    this.caveStalkers = [];
    for (const sm of this.sculkMobs) {
      this.scene.remove(sm.rig.group);
      this.disposeEntityMaterials(sm.rig.group);
    }
    this.sculkMobs = [];
    for (const moa of this.aetherMoas) {
      this.scene.remove(moa.rig.group);
      this.disposeEntityMaterials(moa.rig.group);
    }
    this.aetherMoas = [];
    for (const ray of this.skyRays) {
      this.scene.remove(ray.rig.group);
      this.disposeEntityMaterials(ray.rig.group);
    }
    this.skyRays = [];
  }

  private spawnWorldCreatures() {
    if (this.worldType === 'aether') {
      this.spawnAetherCreatures();
      return;
    }
    if (this.worldType !== 'flat') {
      this.spawnLocalMarineLife();
      if (!this.isMultiplayer) {
        this.spawnLocalSharks();
      }
      this.spawnWardens();
      this.spawnCaveMonsters();
    }
    this.spawnLandWildlife();
  }

  public setWorldConfig(next: { worldType: WorldType; fantasyMode: boolean; gameMode: GameMode }) {
    const worldTypeChanged = this.worldType !== next.worldType;
    const fantasyChanged = this.fantasyMode !== next.fantasyMode;
    this.gameMode = next.gameMode;
    if (next.gameMode === 'survival') {
      this.isFlying = false;
    }

    this.worldType = next.worldType;
    this.fantasyMode = next.fantasyMode;
    this.world.setWorldConfig(next.worldType, next.fantasyMode);

    const targetSky =
      this.worldType === 'aether'
        ? AETHER_SKY_COLOR
        : this.fantasyMode
          ? FANTASY_SKY_COLOR
          : SKY_COLOR;
    this.skyFog.color.copy(targetSky);
    if (!this.isEyeUnderwater) {
      this.scene.background = targetSky.clone();
    }

    if (worldTypeChanged || fantasyChanged) {
      for (const chunk of this.chunks.values()) {
        this.disposeChunkRenderData(chunk);
      }
      this.chunks.clear();
      this.chunkQueue = [];
      this.queuedKeys.clear();
      this.lastChunkCx = Number.NaN;
      this.lastBiomeX = Number.NaN;
      this.lastChunkCz = Number.NaN;

      if (worldTypeChanged) {
        const sp = this.world.getSpawnPosition();
        this.pos.set(sp.x, sp.y, sp.z);
        this.vel.set(0, 0, 0);
        this.bubblesPoints.visible = this.worldType !== 'aether' && this.worldType !== 'flat';
        this.prebuildImmediateChunks();
        this.updateLoadedChunks(true);
        this.clearWorldEntities();
        this.spawnWorldCreatures();
      } else {
        this.prebuildImmediateChunks();
        this.updateLoadedChunks(true);
      }

      if (this.fantasyMode) {
        this.spawnFantasyCreatures();
      } else {
        this.clearFantasyCreatures();
      }
    }

    this.lastHudEmit = -1;
  }

  public setFantasyMode(enabled: boolean) {
    if (this.fantasyMode === enabled) return;
    this.setWorldConfig({ worldType: this.worldType, fantasyMode: enabled, gameMode: this.gameMode });
  }

  public setPerspective(p: CameraPerspective) {
    this.perspective = p;
    this.firstPersonGroup.visible = p === 'first';
    this.armGroup.visible = p === 'first' && this.heldBlock === BlockId.Air;
    this.heldBlockGroup.visible = p === 'first' && this.heldBlock !== BlockId.Air;
    this.localAvatar.group.visible = p !== 'first';
    this.callbacks.onPerspectiveChange?.(p);
  }

  public cyclePerspective(): CameraPerspective {
    const order: CameraPerspective[] = ['first', 'third', 'fourth'];
    const next = order[(order.indexOf(this.perspective) + 1) % order.length];
    this.setPerspective(next);
    return next;
  }

  public setSkin(skin: SkinConfig) {
    this.skin = skin;
    const wasVisible = this.localAvatar.group.visible;
    this.scene.remove(this.localAvatar.group);
    this.localAvatar = createPlayerAvatar(skin);
    this.localAvatar.group.visible = wasVisible;
    this.scene.add(this.localAvatar.group);

    this.firstPersonGroup.remove(this.armGroup);
    this.armGroup = createCustomArmGroup(skin);
    this.armGroup.visible = this.perspective === 'first' && this.heldBlock === BlockId.Air;
    this.firstPersonGroup.add(this.armGroup);
  }

  private findOceanSpot(startX: number, startZ: number, minRadius: number, maxRadius: number, seedOffset: number): { x: number; z: number; floor: number } | null {
    const eastBias = this.worldType === 'islands' ? 0 : 36;
    for (let attempt = 0; attempt < 24; attempt++) {
      const a = ((attempt * 2.399 + seedOffset) % (Math.PI * 2));
      const r = minRadius + ((attempt * 13) % Math.max(1, maxRadius - minRadius));
      const wx = Math.round(startX + eastBias + Math.cos(a) * r);
      const wz = Math.round(startZ + Math.sin(a) * r);
      const t = getTerrainHeight(wx, wz, this.world.seed, this.fantasyMode, this.worldType);
      if (t.height <= SEA_LEVEL - 3) {
        return { x: wx + 0.5, z: wz + 0.5, floor: t.height };
      }
    }
    return null;
  }

  private spawnLocalSharks() {
    for (let i = 0; i < 5; i++) {
      const spot = this.findOceanSpot(0, 0, 18, 48, i * 1.3);
      if (!spot) continue;
      const sx = spot.x;
      const sz = spot.z;
      const sy = Math.min(SEA_LEVEL - 1.5, Math.max(spot.floor + 1.8, SEA_LEVEL - 4));
      const species = i % 2 === 0 ? 'great_white' : 'reef_shark';
      const id = `local-shark-${i + 1}`;
      const state: SharkEntityState = {
        id,
        x: sx,
        y: sy,
        z: sz,
        yaw: i * 1.2,
        pitch: 0,
        hp: 20,
        maxHp: 20,
        state: 'patrol',
        targetPlayerId: null,
        biteTimer: 0,
        species,
      };
      const rig = createSharkMesh(id, species);
      rig.group.position.set(sx, sy, sz);
      this.scene.add(rig.group);
      this.sharks.set(id, {
        state,
        rig,
        targetX: sx,
        targetY: sy,
        targetZ: sz,
        targetYaw: state.yaw,
        targetPitch: 0,
        flashTimer: 0,
        hurtTinted: false,
        hostile: false,
      });
    }
  }

  private spawnLocalMarineLife() {
    const variants: FishVariant[] = ['clownfish', 'bluetang', 'butterfly', 'puffer', 'carp', 'koi_carp'];
    const fishLabels: Record<FishVariant, string> = {
      clownfish: 'Clownfish',
      bluetang: 'Blue Tang',
      butterfly: 'Butterflyfish',
      puffer: 'Pufferfish',
      carp: 'Carp',
      koi_carp: 'Koi Carp',
    };
    for (let i = 0; i < 20; i++) {
      const spot = this.findOceanSpot(0, 0, 14, 44, i * 0.77);
      if (!spot) continue;
      const fy = Math.min(SEA_LEVEL - 1.4, spot.floor + 1.5 + (i % 4) * 0.7);
      const variant = variants[i % variants.length];
      const rig = createFishMesh(variant);
      rig.group.position.set(spot.x, fy, spot.z);
      this.scene.add(rig.group);
      this.fishes.push({
        name: fishLabels[variant],
        rig,
        x: spot.x,
        y: fy,
        z: spot.z,
        yaw: i * 0.9,
        speed: variant === 'carp' || variant === 'koi_carp' ? 1.55 + (i % 3) * 0.3 : 1.4 + (i % 3) * 0.45,
        phase: i * 0.9,
        homeX: spot.x,
        homeZ: spot.z,
        hp: variant === 'carp' || variant === 'koi_carp' ? 8 : 6,
        maxHp: variant === 'carp' || variant === 'koi_carp' ? 8 : 6,
        hostile: false,
        flashTimer: 0,
        hurtTinted: false,
        attackTimer: 0,
        dead: false,
        respawnAt: 0,
      });
    }

    // Dedicated Carp & Koi Carp schools in coastal bays, lakes, and open ocean waters
    let carpCount = 0;
    for (let attempt = 0; attempt < 48 && carpCount < 10; attempt++) {
      const a = attempt * 2.39996;
      const r = 10 + (attempt % 8) * 6;
      const cx = Math.round(Math.cos(a) * r);
      const cz = Math.round(Math.sin(a) * r);
      const t = getTerrainHeight(cx, cz, this.world.seed, this.fantasyMode, this.worldType);
      if (t.height <= SEA_LEVEL - 2) {
        const variant: FishVariant = carpCount % 2 === 0 ? 'carp' : 'koi_carp';
        const cy = Math.min(SEA_LEVEL - 1.15, Math.max(t.height + 1.2, SEA_LEVEL - 2.6));
        const rig = createFishMesh(variant);
        rig.group.position.set(cx + 0.5, cy, cz + 0.5);
        this.scene.add(rig.group);
        this.fishes.push({
          name: fishLabels[variant],
          rig,
          x: cx + 0.5,
          y: cy,
          z: cz + 0.5,
          yaw: a,
          speed: 1.5 + (carpCount % 3) * 0.35,
          phase: carpCount * 1.1,
          homeX: cx + 0.5,
          homeZ: cz + 0.5,
          hp: 8,
          maxHp: 8,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        carpCount++;
      }
    }

    const jellyColors = [0xe879f9, 0x38bdf8, 0xf472b6, 0xa78bfa];
    for (let i = 0; i < 7; i++) {
      const spot = this.findOceanSpot(0, 0, 20, 48, i * 1.9);
      if (!spot) continue;
      const jy = Math.min(SEA_LEVEL - 2.2, spot.floor + 2.4);
      const group = createJellyfishMesh(jellyColors[i % jellyColors.length]);
      group.position.set(spot.x, jy, spot.z);
      this.scene.add(group);
      this.jellies.push({ group, baseY: jy, phase: i * 1.1 });
    }

    // Sea Turtles & Dolphins in oceans and big ocean
    for (let i = 0; i < 6; i++) {
      const spot = this.findOceanSpot(0, 0, 16, 56, i * 2.1 + 0.5);
      if (!spot) continue;
      const isDolphin = i % 2 === 1;
      const cy = isDolphin
        ? Math.min(SEA_LEVEL - 1.1, Math.max(spot.floor + 2, SEA_LEVEL - 2.4))
        : Math.min(SEA_LEVEL - 0.9, spot.floor + 1.4);
      if (isDolphin) {
        const d = createDolphinMesh();
        d.group.position.set(spot.x, cy, spot.z);
        this.scene.add(d.group);
        this.marineCritters.push({
          name: 'Dolphin',
          kind: 'dolphin',
          group: d.group,
          headPivot: d.headPivot,
          parts: [d.tailPivot],
          x: spot.x,
          y: cy,
          z: spot.z,
          yaw: i * 1.1,
          speed: 2.9,
          phase: i * 0.9,
          homeX: spot.x,
          homeZ: spot.z,
          hp: 16,
          maxHp: 16,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
      } else {
        const t = createTurtleMesh();
        t.group.position.set(spot.x, cy, spot.z);
        this.scene.add(t.group);
        this.marineCritters.push({
          name: 'Sea Turtle',
          kind: 'turtle',
          group: t.group,
          headPivot: t.headPivot,
          parts: t.flippers,
          x: spot.x,
          y: cy,
          z: spot.z,
          yaw: i * 1.3,
          speed: 1.25,
          phase: i * 1.2,
          homeX: spot.x,
          homeZ: spot.z,
          hp: 18,
          maxHp: 18,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
      }
    }
  }

  private spawnLandWildlife() {
    // Detailed Dinosaurs (T-Rex & Raptor) roaming mainland hills
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      const r = 16 + (i % 3) * 10;
      const dx = Math.round(Math.cos(a) * r);
      const dz = Math.round(Math.sin(a) * r);
      const t = getTerrainHeight(dx, dz, this.world.seed, this.fantasyMode, this.worldType);
      if (t.height < SEA_LEVEL + 1) continue;
      const species = i % 2 === 0 ? 'trex' : 'raptor';
      const rig = createDinosaurMesh(species);
      const dy = t.height + 1;
      rig.group.position.set(dx + 0.5, dy, dz + 0.5);
      this.scene.add(rig.group);
      this.dinos.push({
        name: species === 'trex' ? 'T-Rex' : 'Raptor',
        species,
        rig,
        x: dx + 0.5,
        y: dy,
        z: dz + 0.5,
        yaw: a,
        speed: species === 'trex' ? 1.85 : 2.6,
        phase: i * 1.3,
        homeX: dx + 0.5,
        homeZ: dz + 0.5,
        lookYaw: 0,
        hp: species === 'trex' ? 36 : 22,
        maxHp: species === 'trex' ? 36 : 22,
        hostile: false,
        flashTimer: 0,
        hurtTinted: false,
        attackTimer: 0,
        dead: false,
        respawnAt: 0,
      });
    }

    // Detailed Birds (Eagles, Parrots, Seagulls) soaring overhead
    const birdTypes: Array<'eagle' | 'parrot' | 'seagull'> = ['eagle', 'parrot', 'seagull'];
    const birdLabels: Record<'eagle' | 'parrot' | 'seagull', string> = {
      eagle: 'Eagle',
      parrot: 'Parrot',
      seagull: 'Seagull',
    };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 12 + (i % 4) * 11;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const t = getTerrainHeight(Math.round(bx), Math.round(bz), this.world.seed, this.fantasyMode, this.worldType);
      const variant = t.biome === 'beach' || t.height <= SEA_LEVEL ? 'seagull' : birdTypes[i % 2];
      const by = Math.max(SEA_LEVEL + 10, t.height + 9 + (i % 4) * 2.5);
      const rig = createBirdMesh(variant);
      rig.group.position.set(bx, by, bz);
      this.scene.add(rig.group);
      this.birds.push({
        name: birdLabels[variant],
        rig,
        cx: bx,
        cy: by,
        cz: bz,
        x: bx,
        y: by,
        z: bz,
        yaw: -i * 0.85,
        radius: 7 + (i % 4) * 3,
        speed: 0.42 + (i % 3) * 0.14,
        phase: i * 0.85,
        hp: 8,
        maxHp: 8,
        hostile: false,
        flashTimer: 0,
        hurtTinted: false,
        attackTimer: 0,
        dead: false,
        respawnAt: 0,
      });
    }

    // Detailed Farm & Wild Land Animals (Cow, Pig, Sheep, Wolf)
    const speciesList: LandAnimalSpecies[] = ['cow', 'pig', 'sheep', 'wolf'];
    const animalLabels: Record<LandAnimalSpecies, string> = {
      cow: 'Cow',
      pig: 'Pig',
      sheep: 'Sheep',
      wolf: 'Wolf',
    };
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const r = 8 + (i % 5) * 7;
      const ax = Math.round(Math.cos(a) * r);
      const az = Math.round(Math.sin(a) * r);
      const t = getTerrainHeight(ax, az, this.world.seed, this.fantasyMode, this.worldType);
      if (t.height < SEA_LEVEL + 1) continue;
      const species = speciesList[i % speciesList.length];
      const rig = createLandAnimalMesh(species);
      const ay = t.height + 1;
      rig.group.position.set(ax + 0.5, ay, az + 0.5);
      this.scene.add(rig.group);
      const maxHp = species === 'wolf' ? 16 : species === 'cow' ? 12 : 10;
      this.landAnimals.push({
        name: animalLabels[species],
        rig,
        species,
        x: ax + 0.5,
        y: ay,
        z: az + 0.5,
        yaw: a + Math.PI / 2,
        speed: species === 'wolf' ? 2.3 : 1.35,
        phase: i * 0.7,
        homeX: ax + 0.5,
        homeZ: az + 0.5,
        pauseTimer: (i % 3) * 1.2,
        hp: maxHp,
        maxHp,
        hostile: false,
        flashTimer: 0,
        hurtTinted: false,
        attackTimer: 0,
        dead: false,
        respawnAt: 0,
      });
    }

    // Swamp & Lake Frogs
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.5;
      const r = 12 + (i % 4) * 11;
      const fx = Math.round(Math.cos(a) * r);
      const fz = Math.round(Math.sin(a) * r);
      const t = getTerrainHeight(fx, fz, this.world.seed, this.fantasyMode, this.worldType);
      if (t.height < SEA_LEVEL) continue;
      const rig = createFrogMesh();
      const fy = t.height + 1;
      rig.group.position.set(fx + 0.5, fy, fz + 0.5);
      this.scene.add(rig.group);
      this.frogs.push({
        name: 'Frog',
        rig,
        x: fx + 0.5,
        y: fy,
        z: fz + 0.5,
        yaw: a,
        phase: i * 1.1,
        homeX: fx + 0.5,
        homeZ: fz + 0.5,
        hp: 8,
        maxHp: 8,
        hostile: false,
        flashTimer: 0,
        hurtTinted: false,
        attackTimer: 0,
        dead: false,
        respawnAt: 0,
      });
    }
  }

  private spawnWardenAt(id: string, wx: number, wz: number, phase = 0) {
    const t = getTerrainHeight(Math.round(wx), Math.round(wz), this.world.seed, this.fantasyMode, this.worldType);
    if (t.height < SEA_LEVEL) return;
    const wy = Math.max(SEA_LEVEL + 1, t.height + 1);
    const rig = createWardenMesh(id);
    rig.group.position.set(wx + 0.5, wy, wz + 0.5);
    this.scene.add(rig.group);
    this.wardens.set(id, {
      id,
      rig,
      x: wx + 0.5,
      y: wy,
      z: wz + 0.5,
      yaw: phase * 1.1,
      hp: 60,
      maxHp: 60,
      attackTimer: 0,
      flashTimer: 0,
      hurtTinted: false,
      phase,
      homeX: wx + 0.5,
      homeZ: wz + 0.5,
      agitated: false,
      hostile: false,
    });
  }

  private spawnWardens() {
    const spots: Array<[string, number, number]> = [
      ['warden-ruins', -20, 22],
      ['warden-north', -42, -32],
      ['warden-canyon', 16, -34],
    ];
    spots.forEach(([id, wx, wz], i) => {
      this.spawnWardenAt(id, wx, wz, i * 1.4);
    });
  }

  private findCaveFloorY(wx: number, wz: number, minY = 5, maxY = 26): number | null {
    this.world.getChunk(Math.floor(wx / CHUNK_SIZE), Math.floor(wz / CHUNK_SIZE));
    const t = getTerrainHeight(wx, wz, this.world.seed, this.fantasyMode, this.worldType);
    const capY = Math.min(maxY, t.height - 3);
    let fallbackY: number | null = null;
    for (let y = capY; y >= minY; y--) {
      if (
        this.world.isSolidAt(wx, y - 1, wz) &&
        !this.world.isSolidAt(wx, y, wz) &&
        !this.world.isSolidAt(wx, y + 1, wz) &&
        !this.world.isSubmergedAt(wx, y, wz)
      ) {
        if (!this.world.isSolidAt(wx, y + 2, wz)) {
          return y;
        }
        if (fallbackY === null) fallbackY = y;
      }
    }
    return fallbackY;
  }

  private addCaveStalker(id: string, wx: number, wy: number, wz: number, phase: number) {
    const rig = createCaveStalkerMesh(id);
    const sx = wx + 0.5;
    const sz = wz + 0.5;
    rig.group.position.set(sx, wy, sz);
    this.scene.add(rig.group);
    this.caveStalkers.push({
      id,
      name: 'Stalker',
      rig,
      x: sx,
      y: wy,
      z: sz,
      yaw: phase * 1.1,
      speed: 1.95,
      phase,
      homeX: sx,
      homeY: wy,
      homeZ: sz,
      hp: 40,
      maxHp: 40,
      hostile: false,
      flashTimer: 0,
      hurtTinted: false,
      attackTimer: 0,
      dead: false,
      respawnAt: 0,
    });
  }

  private addSculkMob(kind: SculkMobKind, id: string, wx: number, wy: number, wz: number, phase: number) {
    const sx = wx + 0.5;
    const sz = wz + 0.5;
    const rig =
      kind === 'hound'
        ? createSculkHoundMesh(id)
        : kind === 'wraith'
          ? createSculkWraithMesh(id)
          : kind === 'lurker'
            ? createSculkLurkerMesh(id)
            : kind === 'titan'
              ? createSculkTitanMesh(id)
              : createSculkBruteMesh(id);
    const name =
      kind === 'hound'
        ? 'Sculk Hound'
        : kind === 'wraith'
          ? 'Sculk Wraith'
          : kind === 'lurker'
            ? 'Sculk Lurker'
            : kind === 'titan'
              ? 'Sculk Titan'
              : 'Sculk Brute';
    const maxHp = kind === 'hound' ? 24 : kind === 'wraith' ? 28 : kind === 'lurker' ? 30 : kind === 'titan' ? 68 : 46;
    const speed = kind === 'hound' ? 2.3 : kind === 'lurker' ? 2.6 : kind === 'wraith' ? 1.9 : kind === 'titan' ? 1.25 : 1.4;
    rig.group.position.set(sx, wy, sz);
    this.scene.add(rig.group);
    this.sculkMobs.push({
      id,
      kind,
      name,
      rig,
      x: sx,
      y: wy,
      z: sz,
      yaw: phase * 1.1,
      speed,
      phase,
      homeX: sx,
      homeY: wy,
      homeZ: sz,
      hp: maxHp,
      maxHp,
      hostile: false,
      flashTimer: 0,
      hurtTinted: false,
      attackTimer: 0,
      dead: false,
      respawnAt: 0,
    });
  }

  private addAetherMoa(mx: number, my: number, mz: number, yaw: number, phase: number) {
    const rig = createAetherMoaMesh();
    rig.group.position.set(mx, my, mz);
    this.scene.add(rig.group);
    this.aetherMoas.push({
      name: 'Aether Moa',
      rig,
      x: mx,
      y: my,
      z: mz,
      yaw,
      speed: 1.7,
      phase,
      homeX: mx,
      homeY: my,
      homeZ: mz,
      hp: 16,
      maxHp: 16,
      hostile: false,
      flashTimer: 0,
      hurtTinted: false,
      attackTimer: 0,
      dead: false,
      respawnAt: 0,
    });
  }

  private addSkyRay(cx: number, cy: number, cz: number, radius: number, phase: number) {
    const rig = createSkyRayMesh();
    const x = cx + Math.cos(phase) * radius;
    const z = cz + Math.sin(phase) * radius;
    rig.group.position.set(x, cy, z);
    this.scene.add(rig.group);
    this.skyRays.push({
      name: 'Sky Ray',
      rig,
      cx,
      cy,
      cz,
      x,
      y: cy,
      z,
      yaw: -phase,
      radius,
      speed: 0.34 + (phase % 3) * 0.08,
      phase,
      hp: 20,
      maxHp: 20,
      hostile: false,
      flashTimer: 0,
      hurtTinted: false,
      attackTimer: 0,
      dead: false,
      respawnAt: 0,
    });
  }

  private spawnAetherCreatures() {
    const islandSpots: Array<[number, number]> = [
      [3, -2],
      [-3, -4],
      [25, -13],
      [-24, 16],
      [15, 26],
      [-21, -24],
      [44, 11],
      [-42, -7],
    ];
    islandSpots.forEach(([ix, iz], idx) => {
      const col = getAetherColumn(ix, iz, this.world.seed);
      if (col.solid && !col.hasPond) {
        this.addAetherMoa(ix + 0.5, col.topY + 1, iz + 0.5, idx * 0.9, idx * 1.1);
      }
    });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = 16 + (i % 3) * 14;
      const rx = Math.cos(a) * r;
      const rz = Math.sin(a) * r;
      const ry = 36 + (i % 4) * 3.5;
      this.addSkyRay(rx, ry, rz, 9 + (i % 3) * 3.5, i * 0.95);
    }

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const r = 10 + (i % 3) * 10;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const by = 44 + (i % 3) * 3.2;
      const rig = createBirdMesh('phoenix');
      rig.group.position.set(bx, by, bz);
      this.scene.add(rig.group);
      this.birds.push({
        name: 'Phoenix',
        rig,
        cx: bx,
        cy: by,
        cz: bz,
        x: bx,
        y: by,
        z: bz,
        yaw: -i * 0.85,
        radius: 8 + (i % 3) * 3,
        speed: 0.46 + (i % 3) * 0.12,
        phase: i * 0.85,
        hp: 14,
        maxHp: 14,
        hostile: false,
        flashTimer: 0,
        hurtTinted: false,
        attackTimer: 0,
        dead: false,
        respawnAt: 0,
      });
    }
  }

  private spawnCaveMonsters() {
    const chosen: Array<{ x: number; y: number; z: number }> = [];
    const tryAdd = (wx: number, wz: number, minSpacingSq = 28) => {
      if (chosen.length >= 16) return;
      const fy = this.findCaveFloorY(wx, wz, 5, 25);
      if (fy === null) return;
      for (const c of chosen) {
        const dx = c.x - wx;
        const dz = c.z - wz;
        if (dx * dx + dz * dz < minSpacingSq) return;
      }
      chosen.push({ x: wx, y: fy, z: wz });
    };

    // Guaranteed spawns inside scenic walk-in mountain crystal/sculk caverns near spawn
    const cavernCandidates: Array<[number, number]> = [
      [6, -22],
      [3, -20],
      [9, -24],
      [-4, 35],
      [-2, 33],
      [-6, 37],
      [1, -24],
      [-8, 32],
    ];
    for (const [cx, cz] of cavernCandidates) {
      tryAdd(cx, cz, 10);
    }

    // Additional underground crystal & sculk cave spawns across mainland
    for (let r = 10; r <= 58 && chosen.length < 16; r += 4) {
      for (let i = 0; i < 20 && chosen.length < 16; i++) {
        const a = (i / 20) * Math.PI * 2 + r * 0.17;
        const wx = Math.round(Math.cos(a) * r);
        const wz = Math.round(Math.sin(a) * r);
        tryAdd(wx, wz, 28);
      }
    }

    const sculkTypes: SculkMobKind[] = ['hound', 'wraith', 'brute', 'lurker', 'titan'];
    chosen.forEach((spot, idx) => {
      if (idx % 3 === 0 || idx < 3) {
        this.addCaveStalker(`cave-stalker-${idx + 1}`, spot.x, spot.y, spot.z, idx * 1.15);
      } else {
        const kind = sculkTypes[idx % sculkTypes.length];
        this.addSculkMob(kind, `cave-sculk-${idx + 1}`, spot.x, spot.y, spot.z, idx * 1.05);
      }
    });

    // Also guard Deep Dark surface sculk ruins with roaming Sculk Hounds, Wraiths, Brutes, Lurkers & Titans
    const ruinGuards: Array<[SculkMobKind, number, number]> = [
      ['hound', -16, 20],
      ['wraith', -24, 24],
      ['brute', -21, 17],
      ['lurker', -18, 25],
      ['titan', -27, 20],
      ['lurker', -38, -29],
      ['wraith', 13, -31],
    ];
    ruinGuards.forEach(([kind, gx, gz], idx) => {
      const t = getTerrainHeight(gx, gz, this.world.seed, this.fantasyMode, this.worldType);
      if (t.height >= SEA_LEVEL) {
        this.addSculkMob(kind, `ruin-sculk-${idx + 1}`, gx, t.height + 1, gz, idx * 1.3);
      }
    });
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('mousemove', this.handleMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('mousemove', this.handleMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private handleBlur = () => {
    this.keys = {};
    this.mouseBtnDown = null;
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handlePointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.mouseBtnDown = null;
    this.lastHudEmit = -1;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (this.paused || this.deathReason) return;
    if (this.pointerLocked) {
      const sensitivity = 0.0022;
      this.yaw -= e.movementX * sensitivity;
      this.pitch = Math.max(-Math.PI / 2 + 0.04, Math.min(Math.PI / 2 - 0.04, this.pitch - e.movementY * sensitivity));
      return;
    }
    if (this.mouseBtnDown !== null) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) > 5) {
        this.didDrag = true;
      }
      const dragSens = 0.0045;
      this.yaw -= dx * dragSens;
      this.pitch = Math.max(-Math.PI / 2 + 0.04, Math.min(Math.PI / 2 - 0.04, this.pitch - dy * dragSens));
    }
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.paused || this.deathReason) return;
    if (this.pointerLocked) {
      if (e.button === 0) this.triggerBreak();
      else if (e.button === 2) this.triggerPlace();
      return;
    }
    this.mouseBtnDown = e.button;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.didDrag = false;
  };

  private handleMouseUp = (e: MouseEvent) => {
    if (this.mouseBtnDown === null) return;
    const btn = this.mouseBtnDown;
    const dragged = this.didDrag;
    this.mouseBtnDown = null;
    if (!this.pointerLocked && !dragged && !this.paused && !this.deathReason && e.target === this.renderer.domElement) {
      if (btn === 0) this.triggerBreak();
      else if (btn === 2) this.triggerPlace();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;

    this.keys[e.code] = true;

    if (e.code === 'KeyT') {
      e.preventDefault();
      if (this.pointerLocked) this.exitPointerLock();
      this.callbacks.onChatKey?.();
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      this.callbacks.onPauseKey?.();
    } else if (e.code === 'KeyL') {
      this.togglePointerLock();
    } else if (e.code === 'KeyF' && this.gameMode === 'creative') {
      this.isFlying = !this.isFlying;
      this.vel.y = 0;
    } else if (e.code === 'KeyE') {
      this.triggerPlace();
    } else if (e.code === 'KeyQ') {
      this.triggerAttack();
    } else if (e.code === 'KeyC' || e.code === 'F5') {
      e.preventDefault();
      this.cyclePerspective();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  public requestPointerLock() {
    try {
      const res = this.renderer.domElement.requestPointerLock() as unknown;
      Promise.resolve(res).catch(() => {
        // Sandboxed iframes may block pointer lock; drag-to-look stays active automatically
      });
    } catch {
      // Touch / sandbox fallback
    }
  }

  public togglePointerLock() {
    if (this.pointerLocked) {
      this.exitPointerLock();
    } else {
      this.requestPointerLock();
    }
  }

  public exitPointerLock() {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // ignore
    }
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.keys = {};
      this.mouseBtnDown = null;
      this.virtualInput = { moveX: 0, moveY: 0, jump: false, dive: false, sprint: false };
      this.exitPointerLock();
    }
  }

  public toggleFlying(): boolean {
    if (this.gameMode !== 'creative') return false;
    this.isFlying = !this.isFlying;
    this.vel.y = 0;
    this.lastHudEmit = -1;
    return this.isFlying;
  }

  public setHeldBlock(blockId: BlockType) {
    if (this.heldBlock === blockId) return;
    this.heldBlock = blockId;
    this.rebuildHeldBlockMesh();
  }

  public setOptions(opts: { renderDistance: number; fov: number; soundEnabled: boolean; autoJump?: boolean }) {
    soundEngine.enabled = opts.soundEnabled;
    if (typeof opts.autoJump === 'boolean') {
      this.autoJump = opts.autoJump;
    }
    if (this.camera.fov !== opts.fov) {
      this.camera.fov = opts.fov;
      this.camera.updateProjectionMatrix();
    }
    const clampedDist = Math.max(2, Math.min(5, opts.renderDistance));
    if (clampedDist !== this.renderDistance) {
      this.renderDistance = clampedDist;
      this.skyFog.far = Math.max(46, this.renderDistance * CHUNK_SIZE + 8);
      this.updateLoadedChunks(true);
    }
  }

  public setVirtualInput(patch: Partial<{ moveX: number; moveY: number; jump: boolean; dive: boolean; sprint: boolean }>) {
    Object.assign(this.virtualInput, patch);
  }

  public addLookDelta(dx: number, dy: number) {
    if (this.paused || this.deathReason) return;
    const sens = 0.0045;
    this.yaw -= dx * sens;
    this.pitch = Math.max(-Math.PI / 2 + 0.04, Math.min(Math.PI / 2 - 0.04, this.pitch - dy * sens));
  }

  public respawnPlayer() {
    const spawn = this.world.getSpawnPosition();
    this.pos.set(spawn.x, spawn.y, spawn.z);
    this.vel.set(0, 0, 0);
    this.health = 20;
    this.oxygen = 20;
    this.deathReason = null;
  }

  public applyExternalDamage(amount: number, source: string, knockbackX = 0, knockbackZ = 0) {
    if (this.gameMode === 'creative' || this.deathReason) return;
    this.health = Math.max(0, this.health - amount);
    this.vel.x += knockbackX * 14;
    this.vel.z += knockbackZ * 14;
    this.vel.y = Math.max(this.vel.y, 4.2);
    soundEngine.playSharkBite();
    this.damageFlashCb?.();
    if (this.health <= 0) {
      this.deathReason =
        source === 'shark'
          ? 'You were bitten by a Shark!'
          : source === 'warden'
            ? 'You were obliterated by the Warden!'
            : source === 'Stalker'
              ? 'You were hunted down by a terrifying Stalker!'
              : source === 'void'
                ? 'You fell out of the Upper Islands into the sky!'
                : source === 'drown'
                  ? 'You drowned in the ocean!'
                  : `You were hunted down by an angry ${source}!`;
      this.exitPointerLock();
    }
  }

  public applyRemoteBlockUpdates(changes: Array<{ key: string; blockId: BlockType }>) {
    this.world.applyOverrides(changes);
    const touchedChunks = new Set<string>();
    for (const c of changes) {
      const [x, , z] = c.key.split(',').map(Number);
      const cx = Math.floor(x / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      touchedChunks.add(this.world.chunkKey(cx, cz));
    }
    for (const key of touchedChunks) {
      const [cx, cz] = key.split(',').map(Number);
      if (this.chunks.has(key)) {
        this.rebuildChunkMesh(cx, cz);
      }
    }
  }

  public setBlockFromNetwork(x: number, y: number, z: number, blockId: BlockType) {
    this.world.setBlock(x, y, z, blockId);
    this.rebuildAffectedChunks(x, z);
  }

  public upsertRemotePlayer(p: RemotePlayer) {
    let actor = this.remotePlayers.get(p.id);
    if (!actor) {
      const rig = createPlayerAvatar(
        p.skin || { ...DEFAULT_SKIN, shirtColor: p.skinColor || '#06b6d4' },
        p.name,
      );
      rig.group.position.set(p.x, p.y, p.z);
      this.scene.add(rig.group);
      actor = {
        rig,
        targetX: p.x,
        targetY: p.y,
        targetZ: p.z,
        targetYaw: p.yaw,
        targetPitch: p.pitch,
        bodyYaw: p.yaw,
        isSwimming: p.isSwimming,
        swinging: p.swinging,
      };
      this.remotePlayers.set(p.id, actor);
    } else {
      actor.targetX = p.x;
      actor.targetY = p.y;
      actor.targetZ = p.z;
      actor.targetYaw = p.yaw;
      actor.targetPitch = p.pitch;
      actor.isSwimming = p.isSwimming;
      actor.swinging = p.swinging;
    }
  }

  public removeRemotePlayer(playerId: string) {
    const actor = this.remotePlayers.get(playerId);
    if (actor) {
      this.scene.remove(actor.rig.group);
      this.remotePlayers.delete(playerId);
    }
  }

  public syncServerSharks(serverSharks: SharkEntityState[]) {
    const activeIds = new Set<string>();
    for (const s of serverSharks) {
      activeIds.add(s.id);
      let actor = this.sharks.get(s.id);
      if (!actor) {
        const rig = createSharkMesh(s.id, s.species);
        rig.group.position.set(s.x, s.y, s.z);
        this.scene.add(rig.group);
        actor = {
          state: { ...s },
          rig,
          targetX: s.x,
          targetY: s.y,
          targetZ: s.z,
          targetYaw: s.yaw,
          targetPitch: s.pitch,
          flashTimer: 0,
          hurtTinted: false,
          hostile: false,
        };
        this.sharks.set(s.id, actor);
      } else {
        actor.state = { ...s };
        actor.targetX = s.x;
        actor.targetY = s.y;
        actor.targetZ = s.z;
        actor.targetYaw = s.yaw;
        actor.targetPitch = s.pitch;
      }
    }

    for (const [id, actor] of this.sharks.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(actor.rig.group);
        this.sharks.delete(id);
      }
    }
  }

  private getAimOriginAndDir() {
    _rayOrigin.set(this.pos.x, this.pos.y + 1.58, this.pos.z);
    _euler.set(this.pitch, this.yaw, 0, 'YXZ');
    _rayDir.set(0, 0, -1).applyEuler(_euler).normalize();
  }

  private hitShark(sharkId: string, damage: number): boolean {
    const actor = this.sharks.get(sharkId);
    if (!actor) return false;
    soundEngine.playHit();
    actor.flashTimer = 0.35;
    actor.hostile = true;
    actor.hurtTinted = true;
    setMobHurtTint(actor.rig.group, true);
    if (this.isMultiplayer) {
      this.callbacks.onSharkHit?.(sharkId, damage);
    } else {
      actor.state.hp -= damage;
      actor.targetX += _rayDir.x * 1.6;
      actor.targetZ += _rayDir.z * 1.6;
      if (actor.state.hp <= 0) {
        this.scene.remove(actor.rig.group);
        this.sharks.delete(sharkId);
        this.localSharkRespawns.set(sharkId, Date.now() + 18000);
      }
    }
    return true;
  }

  private hitWarden(wid: string, damage: number): boolean {
    const warden = this.wardens.get(wid);
    if (!warden) return false;
    soundEngine.playHit();
    warden.flashTimer = 0.35;
    warden.hostile = true;
    warden.agitated = true;
    warden.hurtTinted = true;
    setMobHurtTint(warden.rig.group, true);
    warden.hp -= damage;
    warden.x += _rayDir.x * 1.1;
    warden.z += _rayDir.z * 1.1;
    if (warden.hp <= 0) {
      this.scene.remove(warden.rig.group);
      this.wardens.delete(wid);
      this.localWardenRespawns.set(wid, Date.now() + 28000);
    }
    return true;
  }

  private damageLandOrWaterMob(
    mob: {
      x: number;
      z: number;
      hp: number;
      hostile: boolean;
      flashTimer: number;
      hurtTinted: boolean;
      dead: boolean;
      respawnAt: number;
    },
    group: THREE.Object3D,
    damage: number,
    knockback = 1.25,
  ) {
    soundEngine.playHit();
    mob.hp -= damage;
    mob.hostile = true;
    mob.flashTimer = 0.35;
    mob.hurtTinted = true;
    setMobHurtTint(group, true);
    mob.x += _rayDir.x * knockback;
    mob.z += _rayDir.z * knockback;
    if (mob.hp <= 0) {
      mob.dead = true;
      mob.hostile = false;
      mob.respawnAt = Date.now() + 22000;
      group.visible = false;
      setMobHurtTint(group, false);
      mob.hurtTinted = false;
    }
  }

  private findCrosshairMob(
    maxRange: number,
  ):
    | { kind: 'shark'; id: string; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'warden'; id: string; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'stalker'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'sculk'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'moa'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'skyray'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'dino'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'animal'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'frog'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'bird'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'marine'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | { kind: 'fish'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
    | null {
    let best:
      | { kind: 'shark'; id: string; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'warden'; id: string; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'stalker'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'sculk'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'moa'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'skyray'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'dino'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'animal'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'frog'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'bird'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'marine'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | { kind: 'fish'; idx: number; name: string; hp: number; maxHp: number; hostile: boolean; dist: number }
      | null = null;
    let bestDist = maxRange + 1;

    for (const [sid, actor] of this.sharks.entries()) {
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        actor.state.x, actor.state.y, actor.state.z,
        1.4, maxRange,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'shark', id: sid, name: 'Shark', hp: actor.state.hp, maxHp: actor.state.maxHp, hostile: actor.hostile || actor.state.state !== 'patrol', dist: d };
      }
    }

    for (const [wid, w] of this.wardens.entries()) {
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        w.x, w.y + 1.4, w.z,
        1.25, maxRange + 0.3,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'warden', id: wid, name: 'Warden', hp: w.hp, maxHp: w.maxHp, hostile: w.hostile || w.agitated, dist: d };
      }
    }

    for (let i = 0; i < this.caveStalkers.length; i++) {
      const m = this.caveStalkers[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y + 1.4, m.z,
        1.15, maxRange + 0.35,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'stalker', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile || this.gameMode === 'survival', dist: d };
      }
    }

    for (let i = 0; i < this.sculkMobs.length; i++) {
      const m = this.sculkMobs[i];
      if (m.dead) continue;
      const yCenter = m.kind === 'hound' || m.kind === 'lurker' ? m.y + 0.55 : m.kind === 'titan' ? m.y + 1.5 : m.y + 1.15;
      const rad = m.kind === 'titan' ? 1.45 : m.kind === 'brute' ? 1.15 : 0.95;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, yCenter, m.z,
        rad, maxRange + 0.25,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'sculk', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile || this.gameMode === 'survival', dist: d };
      }
    }

    for (let i = 0; i < this.aetherMoas.length; i++) {
      const m = this.aetherMoas[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y + 0.95, m.z,
        0.95, maxRange,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'moa', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile, dist: d };
      }
    }

    for (let i = 0; i < this.skyRays.length; i++) {
      const m = this.skyRays[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y + 0.65, m.z,
        1.2, maxRange + 0.2,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'skyray', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile, dist: d };
      }
    }

    for (let i = 0; i < this.dinos.length; i++) {
      const m = this.dinos[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y + 1.2, m.z,
        m.species === 'trex' ? 1.45 : 1.05, maxRange + 0.3,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'dino', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile, dist: d };
      }
    }

    for (let i = 0; i < this.landAnimals.length; i++) {
      const m = this.landAnimals[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y + 0.75, m.z,
        0.95, maxRange,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'animal', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile, dist: d };
      }
    }

    for (let i = 0; i < this.frogs.length; i++) {
      const m = this.frogs[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y + 0.4, m.z,
        0.7, maxRange,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'frog', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile, dist: d };
      }
    }

    for (let i = 0; i < this.birds.length; i++) {
      const m = this.birds[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y + 0.25, m.z,
        0.9, maxRange,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'bird', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile, dist: d };
      }
    }

    for (let i = 0; i < this.marineCritters.length; i++) {
      const m = this.marineCritters[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y + 0.5, m.z,
        1.05, maxRange,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'marine', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile, dist: d };
      }
    }

    for (let i = 0; i < this.fishes.length; i++) {
      const m = this.fishes[i];
      if (m.dead) continue;
      const d = raySphereDistance(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        m.x, m.y, m.z,
        0.7, maxRange,
      );
      if (d !== null && d < bestDist) {
        bestDist = d;
        best = { kind: 'fish', idx: i, name: m.name, hp: m.hp, maxHp: m.maxHp, hostile: m.hostile, dist: d };
      }
    }

    return best;
  }

  private tryMeleeHit(range: number, baseDamage: number, bossDamage: number): boolean {
    const direct = this.findCrosshairMob(range);
    if (direct) {
      if (direct.kind === 'shark') return this.hitShark(direct.id, baseDamage);
      if (direct.kind === 'warden') return this.hitWarden(direct.id, bossDamage);
      if (direct.kind === 'stalker') {
        const m = this.caveStalkers[direct.idx];
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.3);
        return true;
      }
      if (direct.kind === 'sculk') {
        const m = this.sculkMobs[direct.idx];
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.25);
        return true;
      }
      if (direct.kind === 'moa') {
        const m = this.aetherMoas[direct.idx];
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.3);
        return true;
      }
      if (direct.kind === 'skyray') {
        const m = this.skyRays[direct.idx];
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.1);
        return true;
      }
      if (direct.kind === 'dino') {
        const m = this.dinos[direct.idx];
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.3);
        return true;
      }
      if (direct.kind === 'animal') {
        const m = this.landAnimals[direct.idx];
        m.pauseTimer = 10;
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.4);
        return true;
      }
      if (direct.kind === 'frog') {
        const m = this.frogs[direct.idx];
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.1);
        return true;
      }
      if (direct.kind === 'bird') {
        const m = this.birds[direct.idx];
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.0);
        return true;
      }
      if (direct.kind === 'marine') {
        const m = this.marineCritters[direct.idx];
        this.damageLandOrWaterMob(m, m.group, baseDamage, 1.3);
        return true;
      }
      if (direct.kind === 'fish') {
        const m = this.fishes[direct.idx];
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.0);
        return true;
      }
    }

    // Forward melee sweep cone fallback so mobile Attack button hits reliably in close combat
    let bestConeDist = range;
    let coneTarget: (() => boolean) | null = null;

    const considerCone = (cx: number, cy: number, cz: number, minDot: number, fn: () => boolean) => {
      const dx = cx - _rayOrigin.x;
      const dy = cy - _rayOrigin.y;
      const dz = cz - _rayOrigin.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > bestConeDist || d < 0.01) return;
      const dot = (dx * _rayDir.x + dy * _rayDir.y + dz * _rayDir.z) / d;
      if (dot > minDot) {
        bestConeDist = d;
        coneTarget = fn;
      }
    };

    for (const [sid, actor] of this.sharks.entries()) {
      considerCone(actor.state.x, actor.state.y, actor.state.z, 0.38, () => this.hitShark(sid, baseDamage));
    }
    for (const [wid, w] of this.wardens.entries()) {
      considerCone(w.x, w.y + 1.3, w.z, 0.35, () => this.hitWarden(wid, bossDamage));
    }
    for (const m of this.caveStalkers) {
      if (m.dead) continue;
      considerCone(m.x, m.y + 1.35, m.z, 0.35, () => {
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.3);
        return true;
      });
    }
    for (const m of this.sculkMobs) {
      if (m.dead) continue;
      const sculkY = m.kind === 'hound' || m.kind === 'lurker' ? m.y + 0.55 : m.kind === 'titan' ? m.y + 1.5 : m.y + 1.15;
      considerCone(m.x, sculkY, m.z, 0.35, () => {
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.25);
        return true;
      });
    }
    for (const m of this.aetherMoas) {
      if (m.dead) continue;
      considerCone(m.x, m.y + 0.95, m.z, 0.35, () => {
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.3);
        return true;
      });
    }
    for (const m of this.skyRays) {
      if (m.dead) continue;
      considerCone(m.x, m.y + 0.65, m.z, 0.35, () => {
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.1);
        return true;
      });
    }
    for (const m of this.dinos) {
      if (m.dead) continue;
      considerCone(m.x, m.y + 1.1, m.z, 0.35, () => {
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.3);
        return true;
      });
    }
    for (const m of this.landAnimals) {
      if (m.dead) continue;
      considerCone(m.x, m.y + 0.7, m.z, 0.35, () => {
        m.pauseTimer = 10;
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.4);
        return true;
      });
    }
    for (const m of this.frogs) {
      if (m.dead) continue;
      considerCone(m.x, m.y + 0.4, m.z, 0.35, () => {
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.1);
        return true;
      });
    }
    for (const m of this.marineCritters) {
      if (m.dead) continue;
      considerCone(m.x, m.y + 0.5, m.z, 0.35, () => {
        this.damageLandOrWaterMob(m, m.group, baseDamage, 1.3);
        return true;
      });
    }
    for (const m of this.fishes) {
      if (m.dead) continue;
      considerCone(m.x, m.y, m.z, 0.35, () => {
        this.damageLandOrWaterMob(m, m.rig.group, baseDamage, 1.0);
        return true;
      });
    }

    return coneTarget ? (coneTarget as () => boolean)() : false;
  }

  public triggerAttack(): boolean {
    if (this.paused || this.deathReason) return false;
    this.swingTimer = 0.28;
    this.getAimOriginAndDir();
    return this.tryMeleeHit(5.2, 7, 8);
  }

  public triggerBreak() {
    if (this.paused || this.deathReason) return;
    this.swingTimer = 0.25;

    this.getAimOriginAndDir();
    if (this.tryMeleeHit(4.6, 5, 6)) return;

    const hit = this.world.raycast(_rayOrigin, _rayDir, 6.0);
    if (hit) {
      const [bx, by, bz] = hit.hit;
      if (hit.block === BlockId.Bedrock) return;
      const replaceWith = by <= SEA_LEVEL && this.hasAdjacentWater(bx, by, bz) ? BlockId.Water : BlockId.Air;
      this.world.setBlock(bx, by, bz, replaceWith);
      this.rebuildAffectedChunks(bx, bz);
      soundEngine.playBlockBreak();
      this.callbacks.onBlockSet?.(bx, by, bz, replaceWith);
    }
  }

  public triggerPlace() {
    if (this.paused || this.deathReason || this.heldBlock === BlockId.Air) return;
    this.swingTimer = 0.22;

    this.getAimOriginAndDir();
    const hit = this.world.raycast(_rayOrigin, _rayDir, 6.0);
    if (!hit) return;

    const [px, py, pz] = hit.prev;
    if (py < 1 || py >= 63) return;

    const def = BLOCK_DEFS[this.heldBlock];
    if (def.category === 'spawn_egg') {
      this.spawnMobFromEgg(this.heldBlock, px, py, pz);
      soundEngine.playBlockPlace();
      return;
    }

    if (def.solid) {
      const playerMinX = this.pos.x - 0.3;
      const playerMaxX = this.pos.x + 0.3;
      const playerMinY = this.pos.y;
      const playerMaxY = this.pos.y + 1.75;
      const playerMinZ = this.pos.z - 0.3;
      const playerMaxZ = this.pos.z + 0.3;
      if (
        px + 1 > playerMinX &&
        px < playerMaxX &&
        py + 1 > playerMinY &&
        py < playerMaxY &&
        pz + 1 > playerMinZ &&
        pz < playerMaxZ
      ) {
        return;
      }
    }

    this.world.setBlock(px, py, pz, this.heldBlock);
    this.rebuildAffectedChunks(px, pz);
    soundEngine.playBlockPlace();
    this.callbacks.onBlockSet?.(px, py, pz, this.heldBlock);
  }

  private spawnMobFromEgg(eggId: BlockType, bx: number, by: number, bz: number) {
    const sx = bx + 0.5;
    const sz = bz + 0.5;
    const dx = this.pos.x - sx;
    const dz = this.pos.z - sz;
    const faceNegZ = Math.atan2(-dx, -dz);
    const facePosZ = Math.atan2(dx, dz);
    const uid = ++this.eggCounter;
    const waterY =
      this.world.getBlock(bx, by, bz) === BlockId.Water
        ? Math.min(by + 0.35, SEA_LEVEL - 1.1)
        : by <= SEA_LEVEL
          ? Math.max(2, Math.min(by + 0.3, SEA_LEVEL - 1.1))
          : by + 0.35;

    switch (eggId) {
      case BlockId.SpawnEggCarp: {
        const variant: FishVariant = uid % 2 === 1 ? 'carp' : 'koi_carp';
        const rig = createFishMesh(variant);
        rig.group.position.set(sx, waterY, sz);
        this.scene.add(rig.group);
        this.fishes.push({
          name: variant === 'carp' ? 'Carp' : 'Koi Carp',
          rig,
          x: sx,
          y: waterY,
          z: sz,
          yaw: facePosZ,
          speed: 1.65,
          phase: uid * 0.7,
          homeX: sx,
          homeZ: sz,
          hp: 8,
          maxHp: 8,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        break;
      }
      case BlockId.SpawnEggShark: {
        const id = `egg-shark-${uid}`;
        const species = uid % 2 === 0 ? 'great_white' : 'reef_shark';
        const rig = createSharkMesh(id, species);
        rig.group.position.set(sx, waterY, sz);
        this.scene.add(rig.group);
        this.sharks.set(id, {
          state: {
            id,
            x: sx,
            y: waterY,
            z: sz,
            yaw: facePosZ,
            pitch: 0,
            hp: 20,
            maxHp: 20,
            state: 'patrol',
            targetPlayerId: null,
            biteTimer: 0,
            species,
          },
          rig,
          targetX: sx,
          targetY: waterY,
          targetZ: sz,
          targetYaw: facePosZ,
          targetPitch: 0,
          flashTimer: 0,
          hurtTinted: false,
          hostile: false,
        });
        break;
      }
      case BlockId.SpawnEggDolphin: {
        const d = createDolphinMesh();
        d.group.position.set(sx, waterY, sz);
        this.scene.add(d.group);
        this.marineCritters.push({
          name: 'Dolphin',
          kind: 'dolphin',
          group: d.group,
          headPivot: d.headPivot,
          parts: [d.tailPivot],
          x: sx,
          y: waterY,
          z: sz,
          yaw: faceNegZ,
          speed: 2.9,
          phase: uid * 0.8,
          homeX: sx,
          homeZ: sz,
          hp: 16,
          maxHp: 16,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        break;
      }
      case BlockId.SpawnEggTurtle: {
        const t = createTurtleMesh();
        t.group.position.set(sx, waterY, sz);
        this.scene.add(t.group);
        this.marineCritters.push({
          name: 'Sea Turtle',
          kind: 'turtle',
          group: t.group,
          headPivot: t.headPivot,
          parts: t.flippers,
          x: sx,
          y: waterY,
          z: sz,
          yaw: faceNegZ,
          speed: 1.25,
          phase: uid * 0.8,
          homeX: sx,
          homeZ: sz,
          hp: 18,
          maxHp: 18,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        break;
      }
      case BlockId.SpawnEggFrog: {
        const rig = createFrogMesh();
        rig.group.position.set(sx, by, sz);
        this.scene.add(rig.group);
        this.frogs.push({
          name: 'Frog',
          rig,
          x: sx,
          y: by,
          z: sz,
          yaw: faceNegZ,
          phase: uid * 0.9,
          homeX: sx,
          homeZ: sz,
          hp: 8,
          maxHp: 8,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        break;
      }
      case BlockId.SpawnEggWolf:
      case BlockId.SpawnEggCow:
      case BlockId.SpawnEggPig:
      case BlockId.SpawnEggSheep: {
        const species: LandAnimalSpecies =
          eggId === BlockId.SpawnEggWolf
            ? 'wolf'
            : eggId === BlockId.SpawnEggCow
              ? 'cow'
              : eggId === BlockId.SpawnEggPig
                ? 'pig'
                : 'sheep';
        const labels: Record<LandAnimalSpecies, string> = {
          cow: 'Cow',
          pig: 'Pig',
          sheep: 'Sheep',
          wolf: 'Wolf',
        };
        const rig = createLandAnimalMesh(species);
        rig.group.position.set(sx, by, sz);
        this.scene.add(rig.group);
        const maxHp = species === 'wolf' ? 16 : species === 'cow' ? 12 : 10;
        this.landAnimals.push({
          name: labels[species],
          rig,
          species,
          x: sx,
          y: by,
          z: sz,
          yaw: faceNegZ,
          speed: species === 'wolf' ? 2.3 : 1.35,
          phase: uid * 0.7,
          homeX: sx,
          homeZ: sz,
          pauseTimer: 1.5,
          hp: maxHp,
          maxHp,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        break;
      }
      case BlockId.SpawnEggDino: {
        const species = uid % 2 === 1 ? 'trex' : 'raptor';
        const rig = createDinosaurMesh(species);
        rig.group.position.set(sx, by, sz);
        this.scene.add(rig.group);
        const maxHp = species === 'trex' ? 36 : 22;
        this.dinos.push({
          name: species === 'trex' ? 'T-Rex' : 'Raptor',
          species,
          rig,
          x: sx,
          y: by,
          z: sz,
          yaw: faceNegZ,
          speed: species === 'trex' ? 1.85 : 2.6,
          phase: uid * 0.9,
          homeX: sx,
          homeZ: sz,
          lookYaw: 0,
          hp: maxHp,
          maxHp,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        break;
      }
      case BlockId.SpawnEggBird: {
        const rig = createBirdMesh('eagle');
        const flyY = by + 3.5;
        rig.group.position.set(sx, flyY, sz);
        this.scene.add(rig.group);
        this.birds.push({
          name: 'Eagle',
          rig,
          cx: sx,
          cy: flyY,
          cz: sz,
          x: sx,
          y: flyY,
          z: sz,
          yaw: faceNegZ,
          radius: 8,
          speed: 0.48,
          phase: uid * 0.85,
          hp: 8,
          maxHp: 8,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        break;
      }
      case BlockId.SpawnEggWarden: {
        const id = `egg-warden-${uid}`;
        const rig = createWardenMesh(id);
        rig.group.position.set(sx, by, sz);
        this.scene.add(rig.group);
        this.wardens.set(id, {
          id,
          rig,
          x: sx,
          y: by,
          z: sz,
          yaw: faceNegZ,
          hp: 60,
          maxHp: 60,
          attackTimer: 0,
          flashTimer: 0,
          hurtTinted: false,
          phase: uid * 0.6,
          homeX: sx,
          homeZ: sz,
          agitated: false,
          hostile: false,
        });
        break;
      }
      case BlockId.SpawnEggStalker: {
        this.addCaveStalker(`egg-stalker-${uid}`, bx, by, bz, uid * 0.9);
        break;
      }
      case BlockId.SpawnEggSculkHound: {
        this.addSculkMob('hound', `egg-sculk-hound-${uid}`, bx, by, bz, uid * 0.8);
        break;
      }
      case BlockId.SpawnEggSculkWraith: {
        this.addSculkMob('wraith', `egg-sculk-wraith-${uid}`, bx, by, bz, uid * 0.8);
        break;
      }
      case BlockId.SpawnEggSculkBrute: {
        this.addSculkMob('brute', `egg-sculk-brute-${uid}`, bx, by, bz, uid * 0.8);
        break;
      }
      case BlockId.SpawnEggSculkLurker: {
        this.addSculkMob('lurker', `egg-sculk-lurker-${uid}`, bx, by, bz, uid * 0.8);
        break;
      }
      case BlockId.SpawnEggSculkTitan: {
        this.addSculkMob('titan', `egg-sculk-titan-${uid}`, bx, by, bz, uid * 0.8);
        break;
      }
      case BlockId.SpawnEggAetherMoa: {
        this.addAetherMoa(sx, by, sz, faceNegZ, uid * 0.7);
        break;
      }
      case BlockId.SpawnEggSkyRay: {
        this.addSkyRay(sx, by + 3.8, sz, 9, uid * 0.75);
        break;
      }
      case BlockId.SpawnEggPhoenix: {
        const rig = createBirdMesh('phoenix');
        const flyY = by + 3.8;
        rig.group.position.set(sx, flyY, sz);
        this.scene.add(rig.group);
        this.birds.push({
          name: 'Phoenix',
          rig,
          cx: sx,
          cy: flyY,
          cz: sz,
          x: sx,
          y: flyY,
          z: sz,
          yaw: faceNegZ,
          radius: 9,
          speed: 0.5,
          phase: uid * 0.85,
          hp: 14,
          maxHp: 14,
          hostile: false,
          flashTimer: 0,
          hurtTinted: false,
          attackTimer: 0,
          dead: false,
          respawnAt: 0,
        });
        break;
      }
      default:
        break;
    }
  }

  private hasAdjacentWater(x: number, y: number, z: number): boolean {
    return (
      this.world.getBlock(x + 1, y, z) === BlockId.Water ||
      this.world.getBlock(x - 1, y, z) === BlockId.Water ||
      this.world.getBlock(x, y, z + 1) === BlockId.Water ||
      this.world.getBlock(x, y, z - 1) === BlockId.Water ||
      this.world.getBlock(x, y + 1, z) === BlockId.Water
    );
  }

  private rebuildAffectedChunks(wx: number, wz: number) {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    this.rebuildChunkMesh(cx, cz);

    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    if (lx === 0) this.rebuildChunkMesh(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) this.rebuildChunkMesh(cx + 1, cz);
    if (lz === 0) this.rebuildChunkMesh(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) this.rebuildChunkMesh(cx, cz + 1);
  }

  private disposeChunkRenderData(chunk: ChunkRenderData) {
    this.scene.remove(chunk.group);
    chunk.opaqueMesh?.geometry.dispose();
    chunk.cutoutMesh?.geometry.dispose();
    chunk.staticCutoutMesh?.geometry.dispose();
    chunk.waterMesh?.geometry.dispose();
  }

  private rebuildChunkMesh(cx: number, cz: number) {
    const key = this.world.chunkKey(cx, cz);
    const existing = this.chunks.get(key);
    if (existing) {
      this.disposeChunkRenderData(existing);
    }
    const built = this.world.buildChunkRenderData(
      cx,
      cz,
      this.opaqueMaterial,
      this.cutoutMaterial,
      this.waterMaterial,
      this.staticCutoutMaterial,
    );
    this.chunks.set(key, built);
    this.scene.add(built.group);
  }

  private prebuildImmediateChunks() {
    const pcx = Math.floor(this.pos.x / CHUNK_SIZE);
    const pcz = Math.floor(this.pos.z / CHUNK_SIZE);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        this.rebuildChunkMesh(pcx + dx, pcz + dz);
      }
    }
  }

  private updateLoadedChunks(force = false) {
    const pcx = Math.floor(this.pos.x / CHUNK_SIZE);
    const pcz = Math.floor(this.pos.z / CHUNK_SIZE);
    if (!force && pcx === this.lastChunkCx && pcz === this.lastChunkCz) return;
    this.lastChunkCx = pcx;
    this.lastChunkCz = pcz;

    const desired = new Set<string>();
    let addedToQueue = false;

    for (let dx = -this.renderDistance; dx <= this.renderDistance; dx++) {
      for (let dz = -this.renderDistance; dz <= this.renderDistance; dz++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = this.world.chunkKey(cx, cz);
        desired.add(key);
        if (!this.chunks.has(key) && !this.queuedKeys.has(key)) {
          this.chunkQueue.push({ cx, cz, distSq: dx * dx + dz * dz });
          this.queuedKeys.add(key);
          addedToQueue = true;
        }
      }
    }

    if (addedToQueue) {
      this.chunkQueue.sort((a, b) => a.distSq - b.distSq);
    }

    for (const [key, chunk] of this.chunks.entries()) {
      if (!desired.has(key)) {
        this.disposeChunkRenderData(chunk);
        this.chunks.delete(key);
      }
    }
  }

  private processChunkQueue(maxPerFrame = 2) {
    let built = 0;
    const tStart = performance.now();
    while (built < maxPerFrame && this.chunkQueue.length > 0) {
      if (built > 0 && performance.now() - tStart > 4.5) break;
      const next = this.chunkQueue.shift()!;
      const key = this.world.chunkKey(next.cx, next.cz);
      this.queuedKeys.delete(key);
      if (this.chunks.has(key)) continue;

      const pcx = Math.floor(this.pos.x / CHUNK_SIZE);
      const pcz = Math.floor(this.pos.z / CHUNK_SIZE);
      if (
        Math.abs(next.cx - pcx) <= this.renderDistance &&
        Math.abs(next.cz - pcz) <= this.renderDistance
      ) {
        this.rebuildChunkMesh(next.cx, next.cz);
        built++;
      }
    }
  }

  private collidesAt(x: number, y: number, z: number): boolean {
    const halfW = 0.28;
    const height = 1.72;
    const minX = Math.floor(x - halfW);
    const maxX = Math.floor(x + halfW);
    const minY = Math.floor(y);
    const maxY = Math.floor(y + height);
    const minZ = Math.floor(z - halfW);
    const maxZ = Math.floor(z + halfW);

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.world.isSolidAt(bx, by, bz)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private stepPhysics(dt: number, elapsed: number) {
    if (this.paused || this.deathReason) return;

    const feetWater = this.world.isSubmergedAt(this.pos.x, this.pos.y + 0.35, this.pos.z);
    const eyeY = this.pos.y + 1.56;
    const eyeWater = this.world.isSubmergedAt(this.pos.x, eyeY, this.pos.z);

    this.wasInWater = this.isInWater;
    this.isInWater = feetWater || eyeWater;
    this.isEyeUnderwater = eyeWater;

    if (this.isInWater && !this.wasInWater && this.vel.y < -2.2) {
      soundEngine.playSplash(true);
    } else if (!this.isInWater && this.wasInWater) {
      soundEngine.playSplash(false);
    }

    const activeSky =
      this.worldType === 'aether'
        ? AETHER_SKY_COLOR
        : this.fantasyMode
          ? FANTASY_SKY_COLOR
          : SKY_COLOR;
    if (this.isEyeUnderwater) {
      if (this.scene.fog !== this.waterFog) {
        this.scene.fog = this.waterFog;
        this.scene.background = UNDERWATER_FOG_COLOR;
      }
    } else {
      if (this.scene.fog !== this.skyFog) {
        this.scene.fog = this.skyFog;
        this.scene.background = activeSky.clone();
      }
    }

    if (this.gameMode === 'survival') {
      if (this.isEyeUnderwater) {
        const nearPickle =
          this.world.getBlock(this.pos.x, eyeY, this.pos.z) === BlockId.SeaPickle ||
          this.world.getBlock(this.pos.x, this.pos.y + 0.5, this.pos.z) === BlockId.SeaPickle;
        if (!nearPickle) {
          this.oxygen = Math.max(0, this.oxygen - dt * 1.15);
        } else {
          this.oxygen = Math.min(20, this.oxygen + dt * 3.5);
        }

        if (this.oxygen <= 0) {
          this.drownTimer += dt;
          if (this.drownTimer >= 1.1) {
            this.drownTimer = 0;
            this.applyExternalDamage(2, 'drown');
          }
        }
      } else {
        this.oxygen = Math.min(20, this.oxygen + dt * 7.5);
        this.drownTimer = 0;
      }
    } else {
      this.oxygen = 20;
    }

    const forwardInput =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) +
      this.virtualInput.moveY;
    const strafeInput =
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) +
      this.virtualInput.moveX;

    const jumpHeld = Boolean(this.keys['Space'] || this.virtualInput.jump);
    const diveHeld = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.virtualInput.dive);
    const sprintHeld = Boolean(this.keys['ControlLeft'] || this.keys['KeyR'] || this.virtualInput.sprint);

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    let moveX = fwdX * forwardInput + rightX * strafeInput;
    let moveZ = fwdZ * forwardInput + rightZ * strafeInput;
    const moveLen = Math.sqrt(moveX * moveX + moveZ * moveZ);
    if (moveLen > 1) {
      moveX /= moveLen;
      moveZ /= moveLen;
    }

    if (this.isFlying) {
      const flySpeed = sprintHeld ? 12 : 8.2;
      this.vel.x = THREE.MathUtils.damp(this.vel.x, moveX * flySpeed, 12, dt);
      this.vel.z = THREE.MathUtils.damp(this.vel.z, moveZ * flySpeed, 12, dt);
      const vy = (jumpHeld ? 1 : 0) - (diveHeld ? 1 : 0);
      this.vel.y = THREE.MathUtils.damp(this.vel.y, vy * flySpeed, 12, dt);
    } else if (this.isInWater) {
      const swimSpeed = sprintHeld ? 6.8 : 4.8;
      this.vel.x = THREE.MathUtils.damp(this.vel.x, moveX * swimSpeed, 8, dt);
      this.vel.z = THREE.MathUtils.damp(this.vel.z, moveZ * swimSpeed, 8, dt);

      let verticalSwim = 0;
      if (Math.abs(forwardInput) > 0.1 && (this.isEyeUnderwater || this.pitch < -0.15)) {
        verticalSwim += Math.sin(this.pitch) * forwardInput * swimSpeed * 0.85;
      }
      if (jumpHeld) {
        verticalSwim = !eyeWater && this.pos.y >= SEA_LEVEL - 1.3 ? 5.4 : 4.2;
      } else if (diveHeld) {
        verticalSwim = -4.2;
      } else if (Math.abs(verticalSwim) < 0.2) {
        verticalSwim = -0.35;
      }
      this.vel.y = THREE.MathUtils.damp(this.vel.y, verticalSwim, 7, dt);

      if (moveLen > 0.2 && Math.random() < dt * 1.2 && this.isEyeUnderwater) {
        soundEngine.playBubble();
      }
    } else {
      const walkSpeed = sprintHeld ? 7.0 : 5.0;
      this.vel.x = THREE.MathUtils.damp(this.vel.x, moveX * walkSpeed, 14, dt);
      this.vel.z = THREE.MathUtils.damp(this.vel.z, moveZ * walkSpeed, 14, dt);

      this.vel.y -= 24.0 * dt;
      if (this.vel.y < -32) this.vel.y = -32;

      if (jumpHeld && this.onGround) {
        this.vel.y = 8.4;
        this.onGround = false;
      }
    }

    const nextX = this.pos.x + this.vel.x * dt;
    let blockedX = false;
    if (!this.collidesAt(nextX, this.pos.y, this.pos.z)) {
      this.pos.x = nextX;
    } else {
      blockedX = true;
      this.vel.x = 0;
    }

    const nextZ = this.pos.z + this.vel.z * dt;
    let blockedZ = false;
    if (!this.collidesAt(this.pos.x, this.pos.y, nextZ)) {
      this.pos.z = nextZ;
    } else {
      blockedZ = true;
      this.vel.z = 0;
    }

    // Mobile MCPE Auto-Jump over 1-block steps
    if (
      this.autoJump &&
      this.onGround &&
      !this.isFlying &&
      !this.isInWater &&
      moveLen > 0.25 &&
      (blockedX || blockedZ)
    ) {
      const canStepX = blockedX && !this.collidesAt(nextX, this.pos.y + 1.05, this.pos.z);
      const canStepZ = blockedZ && !this.collidesAt(this.pos.x, this.pos.y + 1.05, nextZ);
      if (canStepX || canStepZ) {
        this.vel.y = 8.4;
        this.onGround = false;
      }
    }

    const nextY = this.pos.y + this.vel.y * dt;
    if (!this.collidesAt(this.pos.x, nextY, this.pos.z)) {
      this.pos.y = nextY;
      this.onGround = false;
    } else {
      if (this.vel.y < 0) this.onGround = true;
      this.vel.y = 0;
    }

    if (this.worldType === 'aether') {
      if (this.pos.y < -4) {
        const sp = this.world.getSpawnPosition();
        this.pos.set(sp.x, sp.y, sp.z);
        this.vel.set(0, 0, 0);
        if (this.gameMode === 'survival') {
          this.applyExternalDamage(4, 'void');
        }
      }
    } else if (this.pos.y < 1.5) {
      this.pos.y = 1.5;
      this.vel.y = 0;
      this.onGround = true;
    }

    this.updateLoadedChunks();

    // Independent Head Look vs Body Orientation ("make the head look not the body"):
    // Torso (`bodyYaw`) turns smoothly ONLY when moving OR if head turns > 55 deg away from body!
    if (moveLen > 0.15) {
      const moveYaw = Math.atan2(-moveX, -moveZ);
      const diff = wrapAngle(moveYaw - this.bodyYaw);
      this.bodyYaw = wrapAngle(this.bodyYaw + diff * Math.min(1, dt * 8));
    } else {
      const headRel = wrapAngle(this.yaw - this.bodyYaw);
      const maxNeckTurn = 0.96; // ~55 degrees before shoulders gently follow
      if (Math.abs(headRel) > maxNeckTurn) {
        const excess = headRel > 0 ? headRel - maxNeckTurn : headRel + maxNeckTurn;
        this.bodyYaw = wrapAngle(this.bodyYaw + excess * Math.min(1, dt * 7));
      }
    }

    // Update Local Avatar (used in 3rd and 4th person)
    this.localAvatar.group.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.localAvatar.group.rotation.y = this.bodyYaw;
    this.localAvatar.headPivot.rotation.y = wrapAngle(this.yaw - this.bodyYaw);
    this.localAvatar.headPivot.rotation.x = this.pitch;

    const targetTilt = this.isInWater ? -Math.PI * 0.42 : 0;
    this.localAvatar.bodyPivot.rotation.x = THREE.MathUtils.damp(
      this.localAvatar.bodyPivot.rotation.x,
      targetTilt,
      10,
      dt,
    );

    if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);

    const speedMag = Math.sqrt(this.vel.x * this.vel.x + this.vel.z * this.vel.z);
    if (speedMag > 0.3 && (this.onGround || this.isInWater)) {
      this.walkBobPhase += dt * (this.isInWater ? 5.5 : 9.0);
    }

    const limbAmp = speedMag > 0.3 || this.isInWater ? 0.65 : 0.04;
    const limbSwing = Math.sin(elapsed * 9) * limbAmp;
    this.localAvatar.leftArm.rotation.x = limbSwing;
    this.localAvatar.rightArm.rotation.x = this.swingTimer > 0 ? -1.4 : -limbSwing;
    this.localAvatar.leftLeg.rotation.x = -limbSwing;
    this.localAvatar.rightLeg.rotation.x = limbSwing;

    // Camera Placement for 1st, 3rd, and 4th Person Perspectives
    _camTarget.set(this.pos.x, this.pos.y + 1.58, this.pos.z);
    _euler.set(this.pitch, this.yaw, 0, 'YXZ');
    _rayDir.set(0, 0, -1).applyEuler(_euler).normalize();

    if (this.perspective === 'first') {
      this.camera.position.copy(_camTarget);
      this.camera.quaternion.setFromEuler(_euler);
    } else if (this.perspective === 'third') {
      // Behind player (+lookDir * -dist), looking forward past head
      const desiredDist = 3.8;
      const backDir = _camOffset.copy(_rayDir).negate();
      const hit = this.world.raycast(_camTarget, backDir, desiredDist);
      const safeDist = hit
        ? Math.max(0.8, _camTarget.distanceTo(_hitPos.set(hit.hit[0] + 0.5, hit.hit[1] + 0.5, hit.hit[2] + 0.5)) - 0.5)
        : desiredDist;
      this.camera.position.copy(_camTarget).addScaledVector(backDir, safeDist);
      this.camera.position.y += 0.42;
      this.camera.lookAt(_camTarget.x, _camTarget.y - 0.15, _camTarget.z);
    } else {
      // 4th Person: Front / Cinematic Selfie Cam looking back at the player's face & independent head movement!
      const desiredDist = 3.4;
      const frontDir = _camOffset.copy(_rayDir);
      const hit = this.world.raycast(_camTarget, frontDir, desiredDist);
      const safeDist = hit
        ? Math.max(0.9, _camTarget.distanceTo(_hitPos.set(hit.hit[0] + 0.5, hit.hit[1] + 0.5, hit.hit[2] + 0.5)) - 0.5)
        : desiredDist;
      this.camera.position.copy(_camTarget).addScaledVector(frontDir, safeDist);
      this.camera.position.y += 0.25;
      this.camera.lookAt(_camTarget.x, _camTarget.y - 0.25, _camTarget.z);
    }

    const swingAngle = this.swingTimer > 0 ? Math.sin((this.swingTimer / 0.25) * Math.PI) * 0.85 : 0;
    this.firstPersonGroup.rotation.x = -swingAngle * 0.75;
    this.firstPersonGroup.rotation.y = swingAngle * 0.28;
    this.firstPersonGroup.position.y = Math.sin(this.walkBobPhase * 2) * 0.018;
    this.firstPersonGroup.position.x = Math.cos(this.walkBobPhase) * 0.012;
  }

  private stepEntities(dt: number, elapsed: number) {
    this.waterTimeUniform.value = elapsed;
    this.plantTimeUniform.value = elapsed;

    // Gentle drifting clouds
    this.cloudGroup.position.x = Math.sin(elapsed * 0.01) * 18;
    this.cloudGroup.position.z = Math.cos(elapsed * 0.008) * 18;

    // Fantasy Dragon & Fairies
    if (this.dragon) {
      const dAngle = elapsed * 0.22;
      const dx = Math.cos(dAngle) * 32;
      const dz = Math.sin(dAngle) * 32;
      const dy = 45 + Math.sin(elapsed * 0.9) * 3.2;
      this.dragon.group.position.set(dx, dy, dz);
      this.dragon.group.rotation.y = -dAngle;
      const flap = Math.sin(elapsed * 5.2) * 0.55;
      this.dragon.leftWingPivot.rotation.z = flap;
      this.dragon.rightWingPivot.rotation.z = -flap;
      this.dragon.tailPivot.rotation.y = Math.sin(elapsed * 3.5) * 0.28;
    }

    for (const f of this.fairies) {
      const a = elapsed * 1.4 + f.phase;
      f.rig.group.position.set(
        f.cx + Math.cos(a) * f.radius,
        f.cy + Math.sin(elapsed * 2.6 + f.phase) * 0.65,
        f.cz + Math.sin(a) * f.radius,
      );
      f.rig.group.rotation.y = -a;
      const flutter = Math.sin(elapsed * 24 + f.phase) * 0.5;
      f.rig.leftWing.rotation.y = flutter;
      f.rig.rightWing.rotation.y = -flutter;
    }

    // Bubbles (only animate & upload GPU buffer when visible underwater, throttled to every 2nd frame)
    if (this.bubblesPoints.visible && (this.frameCounter & 1) === 0) {
      const bubbleStep = dt * 2.8;
      for (let i = 0; i < this.bubblePositions.length; i += 3) {
        this.bubblePositions[i + 1] += bubbleStep;
        if (this.bubblePositions[i + 1] > SEA_LEVEL - 0.3) {
          this.bubblePositions[i] = this.pos.x + (Math.random() - 0.5) * 32;
          this.bubblePositions[i + 1] = Math.max(4, SEA_LEVEL - 14 - Math.random() * 6);
          this.bubblePositions[i + 2] = this.pos.z + (Math.random() - 0.5) * 32;
        }
      }
      this.bubblesPoints.geometry.attributes.position.needsUpdate = true;
    }

    const nowMs = Date.now();
    const cullDist = this.renderDistance * CHUNK_SIZE + 14;
    const cullDistSq = cullDist * cullDist;

    // Singleplayer sharks (hurt flash + permanent hatred if attacked!)
    if (!this.isMultiplayer) {
      for (const [id, respawnAt] of this.localSharkRespawns.entries()) {
        if (nowMs >= respawnAt) {
          this.localSharkRespawns.delete(id);
          const a = Math.random() * Math.PI * 2;
          const r = 24 + Math.random() * 14;
          const sx = this.pos.x + Math.cos(a) * r;
          const sz = this.pos.z + Math.sin(a) * r;
          const t = getTerrainHeight(Math.round(sx), Math.round(sz), this.world.seed, this.fantasyMode, this.worldType);
          const sy = Math.min(SEA_LEVEL - 1.5, Math.max(t.height + 1.5, SEA_LEVEL - 4));
          const species = Math.random() > 0.5 ? 'great_white' : 'reef_shark';
          const rig = createSharkMesh(id, species);
          rig.group.position.set(sx, sy, sz);
          this.scene.add(rig.group);
          this.sharks.set(id, {
            state: {
              id, x: sx, y: sy, z: sz, yaw: a, pitch: 0, hp: 20, maxHp: 20,
              state: 'patrol', targetPlayerId: null, biteTimer: 0, species,
            },
            rig,
            targetX: sx, targetY: sy, targetZ: sz, targetYaw: a, targetPitch: 0,
            flashTimer: 0, hurtTinted: false, hostile: false,
          });
        }
      }

      for (const actor of this.sharks.values()) {
        const s = actor.state;
        s.biteTimer = Math.max(0, s.biteTimer - dt);
        const dx = this.pos.x - s.x;
        const dy = this.pos.y + 0.6 - s.y;
        const dz = this.pos.z - s.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        let speed = 3.2;
        if (this.gameMode === 'survival' && (this.isInWater || actor.hostile) && !this.deathReason && dist < (actor.hostile ? 28 : 20)) {
          s.state = dist < 2.6 ? 'bite' : 'chase';
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - s.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          s.yaw += diff * Math.min(1, dt * 4.5);
          s.pitch = THREE.MathUtils.clamp(-Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)), -0.5, 0.5);
          speed = actor.hostile ? 6.2 : 5.4;

          if (dist < 2.4 && s.biteTimer <= 0) {
            s.biteTimer = actor.hostile ? 1.15 : 1.45;
            this.applyExternalDamage(actor.hostile ? 5 : 4, 'shark', Math.sin(s.yaw) * 0.45, Math.cos(s.yaw) * 0.45);
          }
        } else {
          s.state = 'patrol';
          s.yaw += Math.sin(elapsed * 0.6 + s.id.length) * dt * 0.6;
          s.pitch = THREE.MathUtils.damp(s.pitch, 0, 5, dt);
        }

        const nx = s.x + Math.sin(s.yaw) * speed * dt;
        const nz = s.z + Math.cos(s.yaw) * speed * dt;
        const ny = s.y - Math.sin(s.pitch) * speed * dt;

        if (this.world.getBlock(nx, ny, nz) !== BlockId.Water) {
          s.yaw += Math.PI * 0.65;
        } else {
          s.x = nx;
          s.z = nz;
          s.y = Math.min(SEA_LEVEL - 1.1, Math.max(4, ny));
        }

        actor.targetX = s.x;
        actor.targetY = s.y;
        actor.targetZ = s.z;
        actor.targetYaw = s.yaw;
        actor.targetPitch = s.pitch;
      }
    }

    for (const actor of this.sharks.values()) {
      const g = actor.rig.group;
      g.position.x = THREE.MathUtils.damp(g.position.x, actor.targetX, 10, dt);
      g.position.y = THREE.MathUtils.damp(g.position.y, actor.targetY, 10, dt);
      g.position.z = THREE.MathUtils.damp(g.position.z, actor.targetZ, 10, dt);

      const yawDiff = wrapAngle(actor.targetYaw - g.rotation.y);
      g.rotation.y += yawDiff * Math.min(1, dt * 10);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, actor.targetPitch, 8, dt);

      const swimFreq = actor.state.state === 'chase' || actor.state.state === 'bite' ? 11 : 5.5;
      actor.rig.tailPivot.rotation.y = Math.sin(elapsed * swimFreq + actor.state.id.length) * 0.38;

      const jawAngle =
        actor.state.state === 'bite'
          ? 0.45 + Math.sin(elapsed * 16) * 0.2
          : actor.state.state === 'chase'
            ? 0.25
            : 0.05;
      actor.rig.jawPivot.rotation.x = THREE.MathUtils.damp(actor.rig.jawPivot.rotation.x, jawAngle, 12, dt);

      if (actor.flashTimer > 0) {
        actor.flashTimer = Math.max(0, actor.flashTimer - dt);
        actor.rig.group.scale.setScalar(1 + actor.flashTimer * 0.35);
      } else {
        if (actor.hurtTinted) {
          actor.hurtTinted = false;
          setMobHurtTint(actor.rig.group, false);
        }
        actor.rig.group.scale.setScalar(1);
      }
    }

    for (const fish of this.fishes) {
      if (fish.dead) {
        if (nowMs >= fish.respawnAt) {
          fish.dead = false;
          fish.hp = fish.maxHp;
          fish.hostile = false;
          fish.x = fish.homeX;
          fish.z = fish.homeZ;
          fish.rig.group.visible = true;
        }
        continue;
      }
      const dx = this.pos.x - fish.x;
      const dz = this.pos.z - fish.z;
      if (dx * dx + dz * dz > cullDistSq) {
        fish.rig.group.visible = false;
        continue;
      }
      fish.rig.group.visible = true;

      fish.attackTimer = Math.max(0, fish.attackTimer - dt);
      const dy = this.pos.y + 0.6 - fish.y;
      const dPlayer = Math.hypot(dx, dy, dz);

      let spd = fish.speed;
      if (fish.hostile && !this.deathReason && dPlayer < 20) {
        fish.yaw = Math.atan2(dx, dz);
        spd = 3.2;
        if (dPlayer < 1.8 && fish.attackTimer <= 0) {
          fish.attackTimer = 1.4;
          this.applyExternalDamage(2, fish.name, Math.sin(fish.yaw) * 0.25, Math.cos(fish.yaw) * 0.25);
        }
      } else if (dPlayer < 4.5 && this.isInWater) {
        fish.yaw = Math.atan2(-dx, -dz);
        spd *= 2.4;
      } else {
        const homeDx = fish.homeX - fish.x;
        const homeDz = fish.homeZ - fish.z;
        if (homeDx * homeDx + homeDz * homeDz > 85) {
          fish.yaw = Math.atan2(homeDx, homeDz);
        } else {
          fish.yaw += Math.sin(elapsed * 1.3 + fish.phase) * dt * 1.1;
        }
      }

      const nx = fish.x + Math.sin(fish.yaw) * spd * dt;
      const nz = fish.z + Math.cos(fish.yaw) * spd * dt;
      if (this.world.getBlock(nx, fish.y, nz) === BlockId.Water) {
        fish.x = nx;
        fish.z = nz;
      } else {
        fish.yaw += Math.PI * 0.7;
      }

      if (fish.flashTimer > 0) {
        fish.flashTimer = Math.max(0, fish.flashTimer - dt);
        fish.rig.group.scale.setScalar(1 + fish.flashTimer * 0.35);
      } else {
        if (fish.hurtTinted) {
          fish.hurtTinted = false;
          setMobHurtTint(fish.rig.group, false);
        }
        fish.rig.group.scale.setScalar(1);
      }

      fish.rig.group.position.set(fish.x, fish.y + Math.sin(elapsed * 2 + fish.phase) * 0.14, fish.z);
      fish.rig.group.rotation.y = fish.yaw;
      fish.rig.tailPivot.rotation.y = Math.sin(elapsed * (fish.hostile ? 18 : 12) + fish.phase) * 0.45;
    }

    for (const j of this.jellies) {
      const jdx = this.pos.x - j.group.position.x;
      const jdz = this.pos.z - j.group.position.z;
      if (jdx * jdx + jdz * jdz > cullDistSq) {
        j.group.visible = false;
        continue;
      }
      j.group.visible = true;
      j.group.position.y = j.baseY + Math.sin(elapsed * 1.4 + j.phase) * 0.65;
      j.group.rotation.y = elapsed * 0.35 + j.phase;
      const pulse = 1 + Math.sin(elapsed * 2.8 + j.phase) * 0.08;
      j.group.scale.set(pulse, 1 / pulse, pulse);
    }

    // Animate Dinosaurs (peaceful roaming until hit — turns enraged & hunts player!)
    for (const dino of this.dinos) {
      if (dino.dead) {
        if (nowMs >= dino.respawnAt) {
          dino.dead = false;
          dino.hp = dino.maxHp;
          dino.hostile = false;
          dino.x = dino.homeX;
          dino.z = dino.homeZ;
          dino.rig.group.visible = true;
        }
        continue;
      }
      const dx = this.pos.x - dino.x;
      const dz = this.pos.z - dino.z;
      if (dx * dx + dz * dz > cullDistSq && !dino.hostile) {
        dino.rig.group.visible = false;
        continue;
      }
      dino.rig.group.visible = true;
      dino.attackTimer = Math.max(0, dino.attackTimer - dt);
      const dist = Math.hypot(dx, this.pos.y - dino.y, dz);
      const chasing = dino.hostile && !this.deathReason && dist < 26;

      let spd = dino.speed;
      if (chasing) {
        const desiredYaw = Math.atan2(-dx, -dz);
        dino.yaw = wrapAngle(dino.yaw + wrapAngle(desiredYaw - dino.yaw) * Math.min(1, dt * 6));
        spd = dino.species === 'trex' ? 3.8 : 4.5;
        if (dist < 2.6) spd = 0;
        if (dist < 2.7 && dino.attackTimer <= 0) {
          dino.attackTimer = 1.35;
          this.applyExternalDamage(dino.species === 'trex' ? 5 : 4, dino.name, -Math.sin(dino.yaw) * 0.6, -Math.cos(dino.yaw) * 0.6);
        }
      } else {
        const homeDx = dino.homeX - dino.x;
        const homeDz = dino.homeZ - dino.z;
        if (homeDx * homeDx + homeDz * homeDz > 260) {
          dino.yaw = Math.atan2(-homeDx, -homeDz);
        } else {
          dino.yaw += Math.sin(elapsed * 0.5 + dino.phase) * dt * 0.45;
        }
      }

      if (spd > 0) {
        const nx = dino.x - Math.sin(dino.yaw) * spd * dt;
        const nz = dino.z - Math.cos(dino.yaw) * spd * dt;
        const t = getTerrainHeight(Math.round(nx), Math.round(nz), this.world.seed, this.fantasyMode, this.worldType);
        if (t.height >= SEA_LEVEL + 1 || chasing) {
          dino.x = nx;
          dino.z = nz;
          dino.y = THREE.MathUtils.damp(dino.y, Math.max(SEA_LEVEL, t.height + 1), 8, dt);
        } else {
          dino.yaw += Math.PI * 0.6;
        }
      }

      if (dino.flashTimer > 0) {
        dino.flashTimer = Math.max(0, dino.flashTimer - dt);
        dino.rig.group.scale.setScalar(1 + dino.flashTimer * 0.28);
      } else {
        if (dino.hurtTinted) {
          dino.hurtTinted = false;
          setMobHurtTint(dino.rig.group, false);
        }
        dino.rig.group.scale.setScalar(1);
      }

      dino.rig.group.position.set(dino.x, dino.y, dino.z);
      dino.rig.group.rotation.y = dino.yaw;

      const stride = spd > 0 ? Math.sin(elapsed * (chasing ? 10.5 : 6.5) + dino.phase) * 0.55 : 0.05;
      dino.rig.leftLeg.rotation.x = stride;
      dino.rig.rightLeg.rotation.x = -stride;
      dino.rig.tailPivot.rotation.y = Math.sin(elapsed * 3.8 + dino.phase) * 0.25;
      dino.rig.jawPivot.rotation.x = (chasing ? 0.24 : 0.08) + Math.max(0, Math.sin(elapsed * (chasing ? 10 : 2.6) + dino.phase)) * 0.26;
      dino.rig.headPivot.rotation.y = chasing ? 0 : Math.sin(elapsed * 1.1 + dino.phase) * 0.35;
    }

    // Animate Birds (soaring overhead; dives down & pecks player if attacked!)
    for (const bird of this.birds) {
      if (bird.dead) {
        if (nowMs >= bird.respawnAt) {
          bird.dead = false;
          bird.hp = bird.maxHp;
          bird.hostile = false;
          bird.rig.group.visible = true;
        }
        continue;
      }
      const dx = this.pos.x - bird.x;
      const dz = this.pos.z - bird.z;
      if (dx * dx + dz * dz > cullDistSq && !bird.hostile) {
        bird.rig.group.visible = false;
        continue;
      }
      bird.rig.group.visible = true;
      bird.attackTimer = Math.max(0, bird.attackTimer - dt);
      const dy = this.pos.y + 1.5 - bird.y;
      const dist = Math.hypot(dx, dy, dz);

      if (bird.hostile && !this.deathReason && dist < 26) {
        bird.yaw = Math.atan2(-dx, -dz);
        const swoopSpd = dist < 1.8 ? 0 : 4.4;
        if (swoopSpd > 0) {
          bird.x += (dx / dist) * swoopSpd * dt;
          bird.y += (dy / dist) * swoopSpd * dt;
          bird.z += (dz / dist) * swoopSpd * dt;
        }
        if (dist < 2.1 && bird.attackTimer <= 0) {
          bird.attackTimer = 1.25;
          this.applyExternalDamage(2, bird.name, -Math.sin(bird.yaw) * 0.3, -Math.cos(bird.yaw) * 0.3);
        }
      } else {
        const a = elapsed * bird.speed + bird.phase;
        bird.x = bird.cx + Math.cos(a) * bird.radius;
        bird.z = bird.cz + Math.sin(a) * bird.radius;
        bird.y = bird.cy + Math.sin(elapsed * 1.7 + bird.phase) * 1.4;
        bird.yaw = -a;
      }

      if (bird.flashTimer > 0) {
        bird.flashTimer = Math.max(0, bird.flashTimer - dt);
        bird.rig.group.scale.setScalar(1 + bird.flashTimer * 0.35);
      } else {
        if (bird.hurtTinted) {
          bird.hurtTinted = false;
          setMobHurtTint(bird.rig.group, false);
        }
        bird.rig.group.scale.setScalar(1);
      }

      bird.rig.group.position.set(bird.x, bird.y, bird.z);
      bird.rig.group.rotation.y = bird.yaw;
      const flap = Math.sin(elapsed * (bird.hostile ? 15 : 9.5) + bird.phase) * 0.55;
      bird.rig.leftWingPivot.rotation.z = -flap;
      bird.rig.rightWingPivot.rotation.z = flap;
      bird.rig.tailPivot.rotation.x = Math.sin(elapsed * 3 + bird.phase) * 0.15;
    }

    // Animate Land Animals (Cow, Pig, Sheep, Wolf — turns angry & chases you when attacked!)
    for (const animal of this.landAnimals) {
      if (animal.dead) {
        if (nowMs >= animal.respawnAt) {
          animal.dead = false;
          animal.hp = animal.maxHp;
          animal.hostile = false;
          animal.x = animal.homeX;
          animal.z = animal.homeZ;
          animal.rig.group.visible = true;
        }
        continue;
      }
      const dx = this.pos.x - animal.x;
      const dz = this.pos.z - animal.z;
      if (dx * dx + dz * dz > cullDistSq && !animal.hostile) {
        animal.rig.group.visible = false;
        continue;
      }
      animal.rig.group.visible = true;
      animal.attackTimer = Math.max(0, animal.attackTimer - dt);
      const dist = Math.hypot(dx, this.pos.y - animal.y, dz);
      const chasing = animal.hostile && !this.deathReason && dist < 24;

      let walking = false;
      let spd = animal.speed;

      if (chasing) {
        walking = dist > 1.75;
        const desiredYaw = Math.atan2(-dx, -dz);
        animal.yaw = wrapAngle(animal.yaw + wrapAngle(desiredYaw - animal.yaw) * Math.min(1, dt * 7));
        spd = animal.species === 'wolf' ? 4.3 : 3.4;

        if (dist < 2.05 && animal.attackTimer <= 0) {
          animal.attackTimer = 1.25;
          const dmg = animal.species === 'wolf' ? 3 : 2;
          this.applyExternalDamage(dmg, animal.name, -Math.sin(animal.yaw) * 0.4, -Math.cos(animal.yaw) * 0.4);
        }
      } else {
        animal.pauseTimer -= dt;
        walking = animal.pauseTimer > 0;
        if (animal.pauseTimer < -1.8) {
          animal.pauseTimer = 2.5 + (animal.phase % 2);
          animal.yaw += (Math.sin(elapsed + animal.phase) > 0 ? 1 : -1) * 0.85;
        }
        if (walking) {
          const homeDx = animal.homeX - animal.x;
          const homeDz = animal.homeZ - animal.z;
          if (homeDx * homeDx + homeDz * homeDz > 180) {
            animal.yaw = Math.atan2(-homeDx, -homeDz);
          } else {
            animal.yaw += Math.sin(elapsed * 0.8 + animal.phase) * dt * 0.35;
          }
        }
      }

      if (walking) {
        const nx = animal.x - Math.sin(animal.yaw) * spd * dt;
        const nz = animal.z - Math.cos(animal.yaw) * spd * dt;
        const t = getTerrainHeight(Math.round(nx), Math.round(nz), this.world.seed, this.fantasyMode, this.worldType);
        if (t.height >= SEA_LEVEL + 1 || chasing) {
          animal.x = nx;
          animal.z = nz;
          animal.y = THREE.MathUtils.damp(animal.y, Math.max(SEA_LEVEL, t.height + 1), 9, dt);
        } else {
          animal.yaw += Math.PI * 0.65;
        }
      }

      if (animal.flashTimer > 0) {
        animal.flashTimer = Math.max(0, animal.flashTimer - dt);
        animal.rig.group.scale.setScalar(1 + animal.flashTimer * 0.32);
      } else {
        if (animal.hurtTinted) {
          animal.hurtTinted = false;
          setMobHurtTint(animal.rig.group, false);
        }
        animal.rig.group.scale.setScalar(1);
      }

      animal.rig.group.position.set(animal.x, animal.y, animal.z);
      animal.rig.group.rotation.y = animal.yaw;

      const amp = walking ? 0.56 : 0.02;
      const sw = Math.sin(elapsed * (chasing ? 12 : 7.5) + animal.phase) * amp;
      animal.rig.legs[0].rotation.x = sw;
      animal.rig.legs[1].rotation.x = -sw;
      animal.rig.legs[2].rotation.x = -sw;
      animal.rig.legs[3].rotation.x = sw;
      animal.rig.headPivot.rotation.x = chasing ? 0.05 : walking ? Math.sin(elapsed * 3.5 + animal.phase) * 0.08 : 0.32;
      animal.rig.headPivot.rotation.y = chasing ? 0 : Math.sin(elapsed * 1.4 + animal.phase) * 0.32;
      animal.rig.tailPivot.rotation.y = Math.sin(elapsed * 5 + animal.phase) * 0.28;
    }

    // Animate Swamp/Lake Frogs (hops & snaps at you if hit!)
    for (const frog of this.frogs) {
      if (frog.dead) {
        if (nowMs >= frog.respawnAt) {
          frog.dead = false;
          frog.hp = frog.maxHp;
          frog.hostile = false;
          frog.x = frog.homeX;
          frog.z = frog.homeZ;
          frog.rig.group.visible = true;
        }
        continue;
      }
      const dx = this.pos.x - frog.x;
      const dz = this.pos.z - frog.z;
      if (dx * dx + dz * dz > cullDistSq && !frog.hostile) {
        frog.rig.group.visible = false;
        continue;
      }
      frog.rig.group.visible = true;
      frog.attackTimer = Math.max(0, frog.attackTimer - dt);
      const dist = Math.hypot(dx, this.pos.y - frog.y, dz);
      const chasing = frog.hostile && !this.deathReason && dist < 20;

      const hopPhase = (elapsed * (chasing ? 2.6 : 1.6) + frog.phase) % 2.4;
      const jumping = chasing || hopPhase < 0.6;
      if (chasing) {
        frog.yaw = Math.atan2(-dx, -dz);
        if (dist < 1.8 && frog.attackTimer <= 0) {
          frog.attackTimer = 1.3;
          this.applyExternalDamage(2, frog.name, -Math.sin(frog.yaw) * 0.3, -Math.cos(frog.yaw) * 0.3);
        }
      }
      if (jumping && (!chasing || dist > 1.5)) {
        const nx = frog.x - Math.sin(frog.yaw) * (chasing ? 2.9 : 1.4) * dt;
        const nz = frog.z - Math.cos(frog.yaw) * (chasing ? 2.9 : 1.4) * dt;
        const t = getTerrainHeight(Math.round(nx), Math.round(nz), this.world.seed, this.fantasyMode, this.worldType);
        if (t.height >= SEA_LEVEL - 0.5 || chasing) {
          frog.x = nx;
          frog.z = nz;
          frog.y = Math.max(SEA_LEVEL, t.height + 1);
        } else {
          frog.yaw += Math.PI * 0.7;
        }
      } else if (!chasing) {
        frog.yaw += Math.sin(elapsed * 0.7 + frog.phase) * dt * 0.5;
      }

      if (frog.flashTimer > 0) {
        frog.flashTimer = Math.max(0, frog.flashTimer - dt);
        frog.rig.group.scale.setScalar(1 + frog.flashTimer * 0.35);
      } else {
        if (frog.hurtTinted) {
          frog.hurtTinted = false;
          setMobHurtTint(frog.rig.group, false);
        }
        frog.rig.group.scale.setScalar(1);
      }

      const hopY = jumping ? Math.abs(Math.sin((hopPhase / 0.8) * Math.PI)) * 0.45 : 0;
      frog.rig.group.position.set(frog.x, frog.y + hopY, frog.z);
      frog.rig.group.rotation.y = frog.yaw;
      frog.rig.headPivot.rotation.y = chasing ? 0 : Math.sin(elapsed * 2 + frog.phase) * 0.35;
    }

    // Animate Sea Turtles & Dolphins (chases & rams player if hit!)
    for (const critter of this.marineCritters) {
      if (critter.dead) {
        if (nowMs >= critter.respawnAt) {
          critter.dead = false;
          critter.hp = critter.maxHp;
          critter.hostile = false;
          critter.x = critter.homeX;
          critter.z = critter.homeZ;
          critter.group.visible = true;
        }
        continue;
      }
      const dx = this.pos.x - critter.x;
      const dz = this.pos.z - critter.z;
      if (dx * dx + dz * dz > cullDistSq && !critter.hostile) {
        critter.group.visible = false;
        continue;
      }
      critter.group.visible = true;
      critter.attackTimer = Math.max(0, critter.attackTimer - dt);
      const dist = Math.hypot(dx, this.pos.y + 0.6 - critter.y, dz);
      const chasing = critter.hostile && !this.deathReason && dist < 24;

      let spd = critter.speed;
      if (chasing) {
        critter.yaw = Math.atan2(-dx, -dz);
        spd = critter.kind === 'dolphin' ? 4.4 : 2.6;
        if (dist < 2.0 && critter.attackTimer <= 0) {
          critter.attackTimer = 1.3;
          this.applyExternalDamage(critter.kind === 'dolphin' ? 3 : 2, critter.name, -Math.sin(critter.yaw) * 0.4, -Math.cos(critter.yaw) * 0.4);
        }
      } else {
        const homeDx = critter.homeX - critter.x;
        const homeDz = critter.homeZ - critter.z;
        if (homeDx * homeDx + homeDz * homeDz > 220) {
          critter.yaw = Math.atan2(-homeDx, -homeDz);
        } else {
          critter.yaw += Math.sin(elapsed * 0.6 + critter.phase) * dt * 0.45;
        }
      }
      const nx = critter.x - Math.sin(critter.yaw) * spd * dt;
      const nz = critter.z - Math.cos(critter.yaw) * spd * dt;
      if (this.world.getBlock(nx, critter.y, nz) === BlockId.Water) {
        critter.x = nx;
        critter.z = nz;
      } else {
        critter.yaw += Math.PI * 0.65;
      }

      if (critter.flashTimer > 0) {
        critter.flashTimer = Math.max(0, critter.flashTimer - dt);
        critter.group.scale.setScalar(1 + critter.flashTimer * 0.3);
      } else {
        if (critter.hurtTinted) {
          critter.hurtTinted = false;
          setMobHurtTint(critter.group, false);
        }
        critter.group.scale.setScalar(1);
      }

      const bob = critter.kind === 'dolphin' ? Math.sin(elapsed * 2.4 + critter.phase) * 0.32 : Math.sin(elapsed * 1.2 + critter.phase) * 0.1;
      critter.group.position.set(critter.x, critter.y + bob, critter.z);
      critter.group.rotation.y = critter.yaw;
      if (critter.kind === 'dolphin') {
        critter.group.rotation.x = Math.cos(elapsed * 2.4 + critter.phase) * 0.18;
        if (critter.parts[0]) critter.parts[0].rotation.x = Math.sin(elapsed * 8 + critter.phase) * 0.35;
      } else if (critter.parts.length >= 2) {
        const flap = Math.sin(elapsed * 4 + critter.phase) * 0.32;
        critter.parts[0].rotation.z = flap;
        critter.parts[1].rotation.z = -flap;
      }
    }

    // Animate Deep Dark Wardens (glowing sculk core, vibrating sensor tendrils, blind head-tracking & slam)
    for (const [wid, respawnAt] of this.localWardenRespawns.entries()) {
      if (nowMs >= respawnAt) {
        this.localWardenRespawns.delete(wid);
        const homeCoords: Record<string, [number, number]> = {
          'warden-ruins': [-20, 22],
          'warden-north': [-42, -32],
          'warden-canyon': [16, -34],
        };
        const [hx, hz] = homeCoords[wid] || [-20, 22];
        this.spawnWardenAt(wid, hx, hz, 0);
      }
    }

    for (const w of this.wardens.values()) {
      const dx = this.pos.x - w.x;
      const dz = this.pos.z - w.z;
      if (dx * dx + dz * dz > cullDistSq && !w.hostile) {
        w.rig.group.visible = false;
        continue;
      }
      w.rig.group.visible = true;
      w.attackTimer = Math.max(0, w.attackTimer - dt);
      const dy = this.pos.y - w.y;
      const dist = Math.hypot(dx, dy, dz);

      const chasing = (w.hostile || this.gameMode === 'survival') && !this.deathReason && dist < (w.hostile ? 28 : 18);
      w.agitated = chasing || dist < 22;

      let speed = 1.15;
      if (chasing) {
        const desiredYaw = Math.atan2(-dx, -dz);
        const diff = wrapAngle(desiredYaw - w.yaw);
        w.yaw = wrapAngle(w.yaw + diff * Math.min(1, dt * 4.8));
        speed = dist < 2.6 ? 0 : w.hostile ? 3.5 : 2.9;

        if (dist < 2.6 && w.attackTimer <= 0) {
          w.attackTimer = 1.5;
          this.applyExternalDamage(w.hostile ? 7 : 6, 'warden', -Math.sin(w.yaw) * 0.75, -Math.cos(w.yaw) * 0.75);
        }
      } else {
        const homeDx = w.homeX - w.x;
        const homeDz = w.homeZ - w.z;
        if (homeDx * homeDx + homeDz * homeDz > 120) {
          w.yaw = Math.atan2(-homeDx, -homeDz);
        } else {
          w.yaw = wrapAngle(w.yaw + Math.sin(elapsed * 0.45 + w.phase) * dt * 0.45);
        }
      }

      if (speed > 0) {
        const nx = w.x - Math.sin(w.yaw) * speed * dt;
        const nz = w.z - Math.cos(w.yaw) * speed * dt;
        const t = getTerrainHeight(Math.round(nx), Math.round(nz), this.world.seed, this.fantasyMode, this.worldType);
        if (t.height >= SEA_LEVEL - 1) {
          w.x = nx;
          w.z = nz;
          w.y = THREE.MathUtils.damp(w.y, t.height + 1, 8, dt);
        } else {
          w.yaw = wrapAngle(w.yaw + Math.PI * 0.65);
        }
      }

      w.rig.group.position.set(w.x, w.y, w.z);
      w.rig.group.rotation.y = w.yaw;

      const strideFreq = chasing ? 8.5 : 4.2;
      const stride = speed > 0 ? Math.sin(elapsed * strideFreq + w.phase) * 0.48 : 0.04;
      w.rig.leftLeg.rotation.x = stride;
      w.rig.rightLeg.rotation.x = -stride;

      if (w.attackTimer > 1.05) {
        w.rig.leftArm.rotation.x = -1.6;
        w.rig.rightArm.rotation.x = -1.6;
      } else {
        w.rig.leftArm.rotation.x = -stride * 0.9 - (chasing ? 0.35 : 0);
        w.rig.rightArm.rotation.x = stride * 0.9 - (chasing ? 0.35 : 0);
      }

      if (w.agitated) {
        const relYaw = wrapAngle(Math.atan2(-dx, -dz) - w.yaw);
        w.rig.headPivot.rotation.y = THREE.MathUtils.clamp(relYaw, -0.75, 0.75);
      } else {
        w.rig.headPivot.rotation.y = Math.sin(elapsed * 1.2 + w.phase) * 0.35;
      }
      w.rig.headPivot.rotation.z = Math.sin(elapsed * 2.4 + w.phase) * 0.08;

      const earPulse = Math.sin(elapsed * (chasing ? 24 : 8) + w.phase) * (chasing ? 0.28 : 0.12);
      w.rig.leftEar.rotation.z = 0.18 + earPulse;
      w.rig.rightEar.rotation.z = -0.18 - earPulse;
      w.rig.coreMat.emissiveIntensity = (chasing ? 1.8 : 1.0) + Math.sin(elapsed * (chasing ? 7.5 : 3.2) + w.phase) * 0.55;

      if (w.flashTimer > 0) {
        w.flashTimer = Math.max(0, w.flashTimer - dt);
        w.rig.group.scale.setScalar(1 + w.flashTimer * 0.25);
      } else {
        if (w.hurtTinted) {
          w.hurtTinted = false;
          setMobHurtTint(w.rig.group, false);
        }
        w.rig.group.scale.setScalar(1);
      }
    }

    // Animate Tall Underground Cave Stalkers (blue sensor ears, radar sonar waves, glowing chest-mouth)
    for (const st of this.caveStalkers) {
      if (st.dead) {
        if (nowMs >= st.respawnAt) {
          st.dead = false;
          st.hp = st.maxHp;
          st.hostile = false;
          st.x = st.homeX;
          st.y = st.homeY;
          st.z = st.homeZ;
          st.rig.group.visible = true;
        }
        continue;
      }

      const dx = this.pos.x - st.x;
      const dz = this.pos.z - st.z;
      if (dx * dx + dz * dz > cullDistSq && !st.hostile) {
        st.rig.group.visible = false;
        continue;
      }
      st.rig.group.visible = true;

      st.attackTimer = Math.max(0, st.attackTimer - dt);
      const dy = this.pos.y - st.y;
      const dist = Math.hypot(dx, dy, dz);

      const chasing = (st.hostile || this.gameMode === 'survival') && !this.deathReason && dist < (st.hostile ? 26 : 18) && Math.abs(dy) < 12;
      const agitated = chasing || st.hostile || dist < 22;
      let spd = st.speed;

      if (chasing) {
        const desiredYaw = Math.atan2(-dx, -dz);
        st.yaw = wrapAngle(st.yaw + wrapAngle(desiredYaw - st.yaw) * Math.min(1, dt * 6.5));
        spd = dist < 1.95 ? 0 : st.hostile ? 4.5 : 3.8;

        if (dist < 2.4 && st.attackTimer <= 0) {
          st.attackTimer = 1.2;
          this.applyExternalDamage(6, 'Stalker', -Math.sin(st.yaw) * 0.65, -Math.cos(st.yaw) * 0.65);
        }
      } else {
        const homeDx = st.homeX - st.x;
        const homeDz = st.homeZ - st.z;
        if (homeDx * homeDx + homeDz * homeDz > 120) {
          st.yaw = Math.atan2(-homeDx, -homeDz);
        } else {
          st.yaw = wrapAngle(st.yaw + Math.sin(elapsed * 0.8 + st.phase) * dt * 0.65);
        }
      }

      if (spd > 0) {
        const canStandAt = (cx: number, cz: number, baseY: number): number | null => {
          const rx = Math.floor(cx);
          const rz = Math.floor(cz);
          for (const dyCheck of [1, 0, -1, -2]) {
            const cy = baseY + dyCheck;
            if (cy < 2) continue;
            if (
              this.world.isSolidAt(rx, cy - 1, rz) &&
              !this.world.isSolidAt(rx, cy, rz) &&
              !this.world.isSolidAt(rx, cy + 1, rz) &&
              !this.world.isSubmergedAt(rx, cy, rz)
            ) {
              return cy;
            }
          }
          return null;
        };

        const baseY = Math.round(st.y);
        const nx = st.x - Math.sin(st.yaw) * spd * dt;
        const nz = st.z - Math.cos(st.yaw) * spd * dt;
        const nextY = canStandAt(nx, nz, baseY);
        if (nextY !== null) {
          st.x = nx;
          st.z = nz;
          st.y = THREE.MathUtils.damp(st.y, nextY, 10, dt);
        } else if (chasing) {
          const slideX = canStandAt(nx, st.z, baseY);
          const slideZ = canStandAt(st.x, nz, baseY);
          if (slideX !== null) {
            st.x = nx;
            st.y = THREE.MathUtils.damp(st.y, slideX, 10, dt);
          } else if (slideZ !== null) {
            st.z = nz;
            st.y = THREE.MathUtils.damp(st.y, slideZ, 10, dt);
          } else {
            st.yaw = wrapAngle(st.yaw + Math.PI * 0.45);
          }
        } else {
          st.yaw = wrapAngle(st.yaw + Math.PI * 0.6);
        }
      }

      st.rig.group.position.set(st.x, st.y, st.z);
      st.rig.group.rotation.y = st.yaw;

      const strideFreq = chasing ? 10.5 : 5.2;
      const strideAmp = spd > 0 ? (chasing ? 0.62 : 0.36) : 0.04;
      const stride = Math.sin(elapsed * strideFreq + st.phase) * strideAmp;
      st.rig.leftLeg.rotation.x = stride;
      st.rig.rightLeg.rotation.x = -stride;

      if (chasing) {
        const swipe = st.attackTimer > 0.85 ? -1.65 : -1.15 + Math.sin(elapsed * 10 + st.phase) * 0.25;
        st.rig.leftArm.rotation.x = swipe;
        st.rig.rightArm.rotation.x = st.attackTimer > 0.85 ? -1.65 : -1.15 - Math.sin(elapsed * 10 + st.phase) * 0.25;
      } else {
        st.rig.leftArm.rotation.x = -stride * 0.65;
        st.rig.rightArm.rotation.x = stride * 0.65;
      }

      if (chasing) {
        const relYaw = wrapAngle(Math.atan2(-dx, -dz) - st.yaw);
        st.rig.headPivot.rotation.y = THREE.MathUtils.clamp(relYaw, -0.65, 0.65);
        st.rig.headPivot.rotation.z = Math.sin(elapsed * 7.5 + st.phase) * 0.14;
      } else {
        st.rig.headPivot.rotation.y = Math.sin(elapsed * 1.4 + st.phase) * 0.35;
        st.rig.headPivot.rotation.z = Math.sin(elapsed * 2.1 + st.phase) * 0.09;
      }

      const earVibe = Math.sin(elapsed * (agitated ? 26 : 8) + st.phase) * (agitated ? 0.18 : 0.05);
      st.rig.leftEar.rotation.z = earVibe;
      st.rig.rightEar.rotation.z = -earVibe;
      st.rig.earMat.emissiveIntensity = (agitated ? 1.7 : 0.9) + Math.sin(elapsed * 6 + st.phase) * 0.35;

      for (let w = 0; w < st.rig.sonarWaves.length; w++) {
        const wave = st.rig.sonarWaves[w];
        wave.visible = agitated;
        if (agitated) {
          const pulse = (elapsed * 2.2 + w * 0.33) % 1;
          wave.position.x = 0.42 + pulse * 0.55;
          wave.scale.setScalar(0.85 + pulse * 0.55);
        }
      }

      const mouthPulse = (chasing ? 1.85 : 1.15) + Math.sin(elapsed * (chasing ? 9.5 : 3.5) + st.phase) * 0.45;
      st.rig.coreMat.emissiveIntensity = mouthPulse;
      st.rig.chestMouth.scale.set(1, 1 + (chasing ? Math.abs(Math.sin(elapsed * 8 + st.phase)) * 0.22 : 0), 1);

      if (st.flashTimer > 0) {
        st.flashTimer = Math.max(0, st.flashTimer - dt);
        st.rig.group.scale.setScalar(1.24 * (1 + st.flashTimer * 0.28));
      } else {
        if (st.hurtTinted) {
          st.hurtTinted = false;
          setMobHurtTint(st.rig.group, false);
        }
        st.rig.group.scale.setScalar(1.24);
      }
    }

    // Animate Sculk Mobs (Sculk Hound, Sculk Wraith, Sculk Brute, Sculk Lurker, Sculk Titan)
    for (const sm of this.sculkMobs) {
      if (sm.dead) {
        if (nowMs >= sm.respawnAt) {
          sm.dead = false;
          sm.hp = sm.maxHp;
          sm.hostile = false;
          sm.x = sm.homeX;
          sm.y = sm.homeY;
          sm.z = sm.homeZ;
          sm.rig.group.visible = true;
        }
        continue;
      }

      const dx = this.pos.x - sm.x;
      const dz = this.pos.z - sm.z;
      if (dx * dx + dz * dz > cullDistSq && !sm.hostile) {
        sm.rig.group.visible = false;
        continue;
      }
      sm.rig.group.visible = true;

      sm.attackTimer = Math.max(0, sm.attackTimer - dt);
      const dy = this.pos.y - sm.y;
      const dist = Math.hypot(dx, dy, dz);
      const chasing = (sm.hostile || this.gameMode === 'survival') && !this.deathReason && dist < (sm.hostile ? 26 : 16) && Math.abs(dy) < 12;

      let spd = sm.speed;
      if (chasing) {
        const desiredYaw = Math.atan2(-dx, -dz);
        sm.yaw = wrapAngle(sm.yaw + wrapAngle(desiredYaw - sm.yaw) * Math.min(1, dt * 7));
        spd =
          dist < 1.85
            ? 0
            : sm.kind === 'lurker'
              ? 5.2
              : sm.kind === 'hound'
                ? 4.8
                : sm.kind === 'wraith'
                  ? 3.8
                  : sm.kind === 'titan'
                    ? 2.8
                    : 3.1;
        if (dist < (sm.kind === 'titan' ? 2.6 : 2.2) && sm.attackTimer <= 0) {
          sm.attackTimer = sm.kind === 'titan' ? 1.65 : sm.kind === 'brute' ? 1.5 : 1.15;
          const dmg = sm.kind === 'titan' ? 8 : sm.kind === 'brute' ? 6 : sm.kind === 'wraith' || sm.kind === 'lurker' ? 5 : 4;
          this.applyExternalDamage(dmg, sm.name, -Math.sin(sm.yaw) * 0.55, -Math.cos(sm.yaw) * 0.55);
        }
      } else {
        const homeDx = sm.homeX - sm.x;
        const homeDz = sm.homeZ - sm.z;
        if (homeDx * homeDx + homeDz * homeDz > 120) {
          sm.yaw = Math.atan2(-homeDx, -homeDz);
        } else {
          sm.yaw = wrapAngle(sm.yaw + Math.sin(elapsed * 0.9 + sm.phase) * dt * 0.65);
        }
      }

      if (spd > 0) {
        const nx = sm.x - Math.sin(sm.yaw) * spd * dt;
        const nz = sm.z - Math.cos(sm.yaw) * spd * dt;
        if (sm.kind === 'wraith') {
          sm.x = nx;
          sm.z = nz;
          const targetY = chasing ? this.pos.y + 0.3 : sm.homeY;
          sm.y = THREE.MathUtils.damp(sm.y, targetY, 4, dt);
        } else {
          const rx = Math.floor(nx);
          const rz = Math.floor(nz);
          const baseY = Math.round(sm.y);
          let stoodY: number | null = null;
          for (const dyCheck of [1, 0, -1, -2]) {
            const cy = baseY + dyCheck;
            if (cy < 2) continue;
            if (
              this.world.isSolidAt(rx, cy - 1, rz) &&
              !this.world.isSolidAt(rx, cy, rz) &&
              !this.world.isSolidAt(rx, cy + 1, rz) &&
              !this.world.isSubmergedAt(rx, cy, rz)
            ) {
              stoodY = cy;
              break;
            }
          }
          if (stoodY !== null) {
            sm.x = nx;
            sm.z = nz;
            sm.y = THREE.MathUtils.damp(sm.y, stoodY, 10, dt);
          } else {
            sm.yaw = wrapAngle(sm.yaw + Math.PI * 0.55);
          }
        }
      }

      const hoverOffset = sm.kind === 'wraith' ? Math.sin(elapsed * 2.8 + sm.phase) * 0.25 : 0;
      sm.rig.group.position.set(sm.x, sm.y + hoverOffset, sm.z);
      sm.rig.group.rotation.y = sm.yaw;
      sm.rig.coreMat.emissiveIntensity = (chasing ? 2.1 : 1.2) + Math.sin(elapsed * 6.5 + sm.phase) * 0.45;

      if (sm.kind === 'hound') {
        const r = sm.rig as SculkHoundRig;
        const sw = Math.sin(elapsed * (chasing ? 14 : 7.5) + sm.phase) * (spd > 0 ? 0.62 : 0.04);
        r.legs[0].rotation.x = sw;
        r.legs[1].rotation.x = -sw;
        r.legs[2].rotation.x = -sw;
        r.legs[3].rotation.x = sw;
        r.tailPivot.rotation.y = Math.sin(elapsed * 9 + sm.phase) * 0.35;
        r.headPivot.rotation.y = chasing ? 0 : Math.sin(elapsed * 2 + sm.phase) * 0.3;
      } else if (sm.kind === 'wraith') {
        const r = sm.rig as SculkWraithRig;
        const reach = chasing ? -1.15 + Math.sin(elapsed * 8 + sm.phase) * 0.25 : -0.35 + Math.sin(elapsed * 3 + sm.phase) * 0.18;
        r.leftArm.rotation.x = reach;
        r.rightArm.rotation.x = reach;
        r.headPivot.rotation.y = Math.sin(elapsed * 1.8 + sm.phase) * 0.25;
      } else if (sm.kind === 'lurker') {
        const r = sm.rig as SculkLurkerRig;
        const scuttle = Math.sin(elapsed * (chasing ? 18 : 9) + sm.phase) * (spd > 0 ? 0.48 : 0.05);
        for (let li = 0; li < r.legs.length; li++) {
          r.legs[li].rotation.x = li % 2 === 0 ? scuttle : -scuttle;
        }
        r.headPivot.rotation.y = chasing ? Math.sin(elapsed * 12 + sm.phase) * 0.14 : Math.sin(elapsed * 2.2 + sm.phase) * 0.35;
      } else if (sm.kind === 'titan') {
        const r = sm.rig as SculkTitanRig;
        const stride = Math.sin(elapsed * (chasing ? 6.5 : 3.8) + sm.phase) * (spd > 0 ? 0.42 : 0.03);
        r.leftLeg.rotation.x = stride;
        r.rightLeg.rotation.x = -stride;
        if (sm.attackTimer > 1.0) {
          r.leftArm.rotation.x = -1.7;
          r.rightArm.rotation.x = -1.7;
        } else {
          r.leftArm.rotation.x = -stride * 0.85 - (chasing ? 0.35 : 0);
          r.rightArm.rotation.x = stride * 0.85 - (chasing ? 0.35 : 0);
        }
        r.headPivot.rotation.y = chasing ? 0 : Math.sin(elapsed * 1.1 + sm.phase) * 0.25;
      } else {
        const r = sm.rig as SculkBruteRig;
        const stride = Math.sin(elapsed * (chasing ? 8 : 4.5) + sm.phase) * (spd > 0 ? 0.45 : 0.04);
        r.leftLeg.rotation.x = stride;
        r.rightLeg.rotation.x = -stride;
        if (sm.attackTimer > 0.95) {
          r.leftArm.rotation.x = -1.55;
          r.rightArm.rotation.x = -1.55;
        } else {
          r.leftArm.rotation.x = -stride * 0.85 - (chasing ? 0.3 : 0);
          r.rightArm.rotation.x = stride * 0.85 - (chasing ? 0.3 : 0);
        }
      }

      if (sm.flashTimer > 0) {
        sm.flashTimer = Math.max(0, sm.flashTimer - dt);
        sm.rig.group.scale.setScalar(1 + sm.flashTimer * 0.28);
      } else {
        if (sm.hurtTinted) {
          sm.hurtTinted = false;
          setMobHurtTint(sm.rig.group, false);
        }
        sm.rig.group.scale.setScalar(1);
      }
    }

    // Animate Aether Moas on Upper Islands
    for (const moa of this.aetherMoas) {
      if (moa.dead) {
        if (nowMs >= moa.respawnAt) {
          moa.dead = false;
          moa.hp = moa.maxHp;
          moa.hostile = false;
          moa.x = moa.homeX;
          moa.y = moa.homeY;
          moa.z = moa.homeZ;
          moa.rig.group.visible = true;
        }
        continue;
      }
      const dx = this.pos.x - moa.x;
      const dz = this.pos.z - moa.z;
      if (dx * dx + dz * dz > cullDistSq && !moa.hostile) {
        moa.rig.group.visible = false;
        continue;
      }
      moa.rig.group.visible = true;
      moa.attackTimer = Math.max(0, moa.attackTimer - dt);
      const dist = Math.hypot(dx, this.pos.y - moa.y, dz);
      const chasing = moa.hostile && !this.deathReason && dist < 22;

      let spd = moa.speed;
      if (chasing) {
        const desiredYaw = Math.atan2(-dx, -dz);
        moa.yaw = wrapAngle(moa.yaw + wrapAngle(desiredYaw - moa.yaw) * Math.min(1, dt * 7));
        spd = dist < 1.8 ? 0 : 3.9;
        if (dist < 2.0 && moa.attackTimer <= 0) {
          moa.attackTimer = 1.25;
          this.applyExternalDamage(3, moa.name, -Math.sin(moa.yaw) * 0.45, -Math.cos(moa.yaw) * 0.45);
        }
      } else {
        const homeDx = moa.homeX - moa.x;
        const homeDz = moa.homeZ - moa.z;
        if (homeDx * homeDx + homeDz * homeDz > 80) {
          moa.yaw = Math.atan2(-homeDx, -homeDz);
        } else {
          moa.yaw = wrapAngle(moa.yaw + Math.sin(elapsed * 0.7 + moa.phase) * dt * 0.55);
        }
      }

      if (spd > 0) {
        const nx = moa.x - Math.sin(moa.yaw) * spd * dt;
        const nz = moa.z - Math.cos(moa.yaw) * spd * dt;
        if (this.worldType === 'aether') {
          const col = getAetherColumn(Math.round(nx), Math.round(nz), this.world.seed);
          if (col.solid && !col.hasPond) {
            moa.x = nx;
            moa.z = nz;
            moa.y = THREE.MathUtils.damp(moa.y, col.topY + 1, 9, dt);
          } else {
            moa.yaw = wrapAngle(moa.yaw + Math.PI * 0.7);
          }
        } else {
          const t = getTerrainHeight(Math.round(nx), Math.round(nz), this.world.seed, this.fantasyMode, this.worldType);
          if (t.height >= SEA_LEVEL || chasing) {
            moa.x = nx;
            moa.z = nz;
            moa.y = THREE.MathUtils.damp(moa.y, Math.max(SEA_LEVEL, t.height + 1), 9, dt);
          } else {
            moa.yaw = wrapAngle(moa.yaw + Math.PI * 0.7);
          }
        }
      }

      moa.rig.group.position.set(moa.x, moa.y, moa.z);
      moa.rig.group.rotation.y = moa.yaw;
      const stride = Math.sin(elapsed * (chasing ? 11 : 6.5) + moa.phase) * (spd > 0 ? 0.55 : 0.04);
      moa.rig.leftLeg.rotation.x = stride;
      moa.rig.rightLeg.rotation.x = -stride;
      const flutter = Math.sin(elapsed * 10 + moa.phase) * 0.25;
      moa.rig.leftWing.rotation.z = chasing ? -0.45 + flutter : 0.06;
      moa.rig.rightWing.rotation.z = chasing ? 0.45 - flutter : -0.06;
      moa.rig.headPivot.rotation.y = chasing ? 0 : Math.sin(elapsed * 1.5 + moa.phase) * 0.35;

      if (moa.flashTimer > 0) {
        moa.flashTimer = Math.max(0, moa.flashTimer - dt);
        moa.rig.group.scale.setScalar(1 + moa.flashTimer * 0.3);
      } else {
        if (moa.hurtTinted) {
          moa.hurtTinted = false;
          setMobHurtTint(moa.rig.group, false);
        }
        moa.rig.group.scale.setScalar(1);
      }
    }

    // Animate Sky Rays gliding between Aether Upper Islands
    for (const ray of this.skyRays) {
      if (ray.dead) {
        if (nowMs >= ray.respawnAt) {
          ray.dead = false;
          ray.hp = ray.maxHp;
          ray.hostile = false;
          ray.rig.group.visible = true;
        }
        continue;
      }
      const dx = this.pos.x - ray.x;
      const dz = this.pos.z - ray.z;
      if (dx * dx + dz * dz > cullDistSq && !ray.hostile) {
        ray.rig.group.visible = false;
        continue;
      }
      ray.rig.group.visible = true;
      ray.attackTimer = Math.max(0, ray.attackTimer - dt);
      const dy = this.pos.y + 1.4 - ray.y;
      const dist = Math.hypot(dx, dy, dz);

      if (ray.hostile && !this.deathReason && dist < 28) {
        ray.yaw = Math.atan2(-dx, -dz);
        const swoopSpd = dist < 2.1 ? 0 : 4.6;
        if (swoopSpd > 0) {
          ray.x += (dx / dist) * swoopSpd * dt;
          ray.y += (dy / dist) * swoopSpd * dt;
          ray.z += (dz / dist) * swoopSpd * dt;
        }
        if (dist < 2.4 && ray.attackTimer <= 0) {
          ray.attackTimer = 1.3;
          this.applyExternalDamage(3, ray.name, -Math.sin(ray.yaw) * 0.4, -Math.cos(ray.yaw) * 0.4);
        }
      } else {
        const a = elapsed * ray.speed + ray.phase;
        ray.x = ray.cx + Math.cos(a) * ray.radius;
        ray.z = ray.cz + Math.sin(a) * ray.radius;
        ray.y = ray.cy + Math.sin(elapsed * 1.1 + ray.phase) * 1.8;
        ray.yaw = -a;
      }

      ray.rig.group.position.set(ray.x, ray.y, ray.z);
      ray.rig.group.rotation.y = ray.yaw;
      const glideFlap = Math.sin(elapsed * (ray.hostile ? 9 : 4.2) + ray.phase) * 0.34;
      ray.rig.leftWingPivot.rotation.z = -glideFlap;
      ray.rig.rightWingPivot.rotation.z = glideFlap;
      ray.rig.tailPivot.rotation.x = Math.sin(elapsed * 3.5 + ray.phase) * 0.16;

      if (ray.flashTimer > 0) {
        ray.flashTimer = Math.max(0, ray.flashTimer - dt);
        ray.rig.group.scale.setScalar(1 + ray.flashTimer * 0.28);
      } else {
        if (ray.hurtTinted) {
          ray.hurtTinted = false;
          setMobHurtTint(ray.rig.group, false);
        }
        ray.rig.group.scale.setScalar(1);
      }
    }

    // Remote multiplayer players (with independent head look!)
    for (const actor of this.remotePlayers.values()) {
      const g = actor.rig.group;
      const prevX = g.position.x;
      const prevZ = g.position.z;
      g.position.x = THREE.MathUtils.damp(g.position.x, actor.targetX, 12, dt);
      g.position.y = THREE.MathUtils.damp(g.position.y, actor.targetY, 12, dt);
      g.position.z = THREE.MathUtils.damp(g.position.z, actor.targetZ, 12, dt);

      const moveDx = g.position.x - prevX;
      const moveDz = g.position.z - prevZ;
      const movedDist = Math.hypot(moveDx, moveDz);

      if (movedDist > 0.01) {
        const moveYaw = Math.atan2(-moveDx, -moveDz);
        actor.bodyYaw = wrapAngle(actor.bodyYaw + wrapAngle(moveYaw - actor.bodyYaw) * Math.min(1, dt * 8));
      } else {
        const headRel = wrapAngle(actor.targetYaw - actor.bodyYaw);
        if (Math.abs(headRel) > 0.96) {
          const excess = headRel > 0 ? headRel - 0.96 : headRel + 0.96;
          actor.bodyYaw = wrapAngle(actor.bodyYaw + excess * Math.min(1, dt * 7));
        }
      }

      g.rotation.y = actor.bodyYaw;
      actor.rig.headPivot.rotation.y = wrapAngle(actor.targetYaw - actor.bodyYaw);
      actor.rig.headPivot.rotation.x = actor.targetPitch;

      const targetBodyTilt = actor.isSwimming ? -Math.PI * 0.42 : 0;
      actor.rig.bodyPivot.rotation.x = THREE.MathUtils.damp(actor.rig.bodyPivot.rotation.x, targetBodyTilt, 10, dt);

      const limbAmp = movedDist > 0.005 || actor.isSwimming ? 0.65 : 0.05;
      const swing = Math.sin(elapsed * 9) * limbAmp;
      actor.rig.leftArm.rotation.x = swing;
      actor.rig.rightArm.rotation.x = actor.swinging ? -1.4 : -swing;
      actor.rig.leftLeg.rotation.x = -swing;
      actor.rig.rightLeg.rotation.x = swing;
    }
  }

  private updateTargetingAndHud(elapsed: number) {
    this.getAimOriginAndDir();
    const hit = this.world.raycast(_rayOrigin, _rayDir, 6.0);

    if (hit && !this.paused && !this.deathReason) {
      this.selectionBox.visible = true;
      this.selectionBox.position.set(hit.hit[0] + 0.5, hit.hit[1] + 0.5, hit.hit[2] + 0.5);
    } else {
      this.selectionBox.visible = false;
    }

    const aimedMob = this.findCrosshairMob(6.0);
    const targetSharkHp = aimedMob && aimedMob.kind === 'shark' ? aimedMob.hp : null;
    const targetWardenHp = aimedMob && aimedMob.kind === 'warden' ? aimedMob.hp : null;
    const targetMob = aimedMob
      ? {
          name: aimedMob.name,
          hp: aimedMob.hp,
          maxHp: aimedMob.maxHp,
          hostile: aimedMob.hostile,
        }
      : null;

    if (elapsed - this.lastHudEmit >= 0.08) {
      this.lastHudEmit = elapsed;
      const rx = Math.round(this.pos.x);
      const rz = Math.round(this.pos.z);
      if (rx !== this.lastBiomeX || rz !== this.lastBiomeZ) {
        this.lastBiomeX = rx;
        this.lastBiomeZ = rz;
        const { biome } = getTerrainHeight(rx, rz, this.world.seed, this.fantasyMode, this.worldType);
        this.cachedBiomeLabel = BIOME_LABELS[biome];
      }
      this.callbacks.onHudUpdate({
        health: this.health,
        maxHealth: 20,
        oxygen: this.oxygen,
        maxOxygen: 20,
        isUnderwater: this.isEyeUnderwater,
        isSwimming: this.isInWater,
        isFlying: this.isFlying,
        x: rx,
        y: Math.round(this.pos.y),
        z: rz,
        biome: this.cachedBiomeLabel,
        perspective: this.perspective,
        fantasyMode: this.fantasyMode,
        targetBlockName: hit ? BLOCK_DEFS[hit.block].name : null,
        targetSharkHp,
        targetWardenHp,
        targetMob,
        deathReason: this.deathReason,
        pointerLocked: this.pointerLocked,
      });
    }

    if (this.isMultiplayer && elapsed - this.lastNetEmit >= 0.06) {
      this.lastNetEmit = elapsed;
      this.callbacks.onPlayerMove?.({
        x: this.pos.x,
        y: this.pos.y,
        z: this.pos.z,
        yaw: this.yaw,
        pitch: this.pitch,
        isSwimming: this.isInWater,
        heldBlock: this.heldBlock,
        swinging: this.swingTimer > 0,
        health: this.health,
      });
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      this.stepPhysics(dt, elapsed);
      const moving = this.vel.x * this.vel.x + this.vel.z * this.vel.z > 0.25;
      this.processChunkQueue(moving ? 1 : 2);
      this.stepEntities(dt, elapsed);
      this.updateTargetingAndHud(elapsed);

      if ((this.frameCounter++ & 3) === 0 && this.renderer.shadowMap.enabled) {
        this.renderer.shadowMap.needsUpdate = true;
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.exitPointerLock();

    for (const chunk of this.chunks.values()) {
      this.disposeChunkRenderData(chunk);
    }
    this.chunks.clear();
    this.clearWorldEntities();
    if (this.heldBlockMesh) {
      this.heldBlockMesh.geometry.dispose();
    }
    this.opaqueMaterial.dispose();
    this.cutoutMaterial.dispose();
    this.staticCutoutMaterial.dispose();
    this.waterMaterial.dispose();
    this.bubblesPoints.geometry.dispose();
    (this.bubblesPoints.material as THREE.Material).dispose();
    this.selectionBox.geometry.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
