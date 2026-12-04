import * as THREE from 'three';
import { getAetherColumn, getTerrainHeight, hash2D, hash3D, isCaveAt, isCaveEntranceAt, isSculkCaveAt, type BiomeType } from './noise.ts';
import { BLOCK_TILES, getTileUV } from './textures.ts';
import {
  BLOCK_DEFS,
  BlockId,
  CHUNK_HEIGHT,
  CHUNK_SIZE,
  SEA_LEVEL,
  type BlockType,
  type WorldType,
} from './types.ts';

interface MeshBuffers {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

const TILE_COUNT = 121;
const TILE_U0 = new Float32Array(TILE_COUNT);
const TILE_V0 = new Float32Array(TILE_COUNT);
const TILE_U1 = new Float32Array(TILE_COUNT);
const TILE_V1 = new Float32Array(TILE_COUNT);
for (let i = 0; i < TILE_COUNT; i++) {
  const uv = getTileUV(i);
  TILE_U0[i] = uv.u0;
  TILE_V0[i] = uv.v0;
  TILE_U1[i] = uv.u1;
  TILE_V1[i] = uv.v1;
}

function createBuffers(): MeshBuffers {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

function pushQuadFlat(
  buf: MeshBuffers,
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number,
  x2: number, y2: number, z2: number,
  x3: number, y3: number, z3: number,
  nx: number, ny: number, nz: number,
  tileIdx: number,
  shade: number,
  tr = 1,
  tg = 1,
  tb = 1,
) {
  const baseIdx = buf.positions.length / 3;
  const u0 = TILE_U0[tileIdx];
  const v0 = TILE_V0[tileIdx];
  const u1 = TILE_U1[tileIdx];
  const v1 = TILE_V1[tileIdx];
  const cr = shade * tr;
  const cg = shade * tg;
  const cb = shade * tb;

  buf.positions.push(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3);
  buf.normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
  buf.colors.push(cr, cg, cb, cr, cg, cb, cr, cg, cb, cr, cg, cb);
  buf.uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
  buf.indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
}

function buildGeometry(buf: MeshBuffers): THREE.BufferGeometry | null {
  if (buf.positions.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(buf.positions), 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(buf.normals), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(buf.uvs), 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(buf.colors), 3));
  geo.setIndex(buf.indices);
  geo.computeBoundingSphere();
  return geo;
}

export interface ChunkRenderData {
  cx: number;
  cz: number;
  group: THREE.Group;
  opaqueMesh: THREE.Mesh | null;
  cutoutMesh: THREE.Mesh | null;
  staticCutoutMesh: THREE.Mesh | null;
  waterMesh: THREE.Mesh | null;
}

export class VoxelWorld {
  public seed: number;
  public fantasyMode: boolean;
  public worldType: WorldType;
  private chunks = new Map<string, Uint8Array>();
  private overrides = new Map<string, BlockType>();
  private chunkOverrides = new Map<string, Map<number, BlockType>>();

  constructor(seed: number, fantasyMode = false, worldType: WorldType = 'normal') {
    this.seed = seed;
    this.fantasyMode = fantasyMode;
    this.worldType = worldType;
  }

  public setFantasyMode(enabled: boolean) {
    if (this.fantasyMode === enabled) return;
    this.fantasyMode = enabled;
    // Clear cached terrain chunks so biomes/floating islands regenerate with fantasy features while keeping player block edits
    this.chunks.clear();
  }

  public setWorldType(worldType: WorldType) {
    if (this.worldType === worldType) return;
    this.worldType = worldType;
    this.chunks.clear();
  }

  public setWorldConfig(worldType: WorldType, fantasyMode: boolean) {
    if (this.worldType === worldType && this.fantasyMode === fantasyMode) return;
    this.worldType = worldType;
    this.fantasyMode = fantasyMode;
    this.chunks.clear();
  }

  public chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private blockKey(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }

  public getChunk(cx: number, cz: number): Uint8Array {
    const key = this.chunkKey(cx, cz);
    let data = this.chunks.get(key);
    if (!data) {
      data = this.generateChunkData(cx, cz);
      this.chunks.set(key, data);
    }
    return data;
  }

  private generateChunkData(cx: number, cz: number): Uint8Array {
    const data = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
    const setLocal = (lx: number, y: number, lz: number, id: BlockType) => {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT) return;
      data[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] = id;
    };
    const getLocal = (lx: number, y: number, lz: number): BlockType => {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT) return BlockId.Air;
      return data[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] as BlockType;
    };

    const baseX = cx * CHUNK_SIZE;
    const baseZ = cz * CHUNK_SIZE;

    if (this.worldType === 'aether') {
      // The Aether (Upper Islands): Floating sky islands, aerclouds, sky ponds & glowing sky flora
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          const wx = baseX + lx;
          const wz = baseZ + lz;
          const col = getAetherColumn(wx, wz, this.seed);

          if (col.cloudY !== null && (!col.solid || col.cloudY < col.bottomY - 2)) {
            setLocal(lx, col.cloudY, lz, BlockId.CloudBlock);
            if (hash2D(wx, wz, this.seed + 9111) > 0.48) {
              setLocal(lx, col.cloudY + 1, lz, BlockId.CloudBlock);
            }
          }

          if (!col.solid) continue;

          for (let y = col.bottomY; y <= col.topY - 3; y++) {
            const oreRoll = hash3D(wx, y, wz, this.seed + 773);
            if (oreRoll > 0.975) {
              setLocal(lx, y, lz, BlockId.AmethystCrystal);
            } else if (oreRoll > 0.955) {
              setLocal(lx, y, lz, BlockId.GoldOre);
            } else {
              setLocal(lx, y, lz, BlockId.AetherStone);
            }
          }
          for (let y = Math.max(col.bottomY, col.topY - 2); y < col.topY; y++) {
            setLocal(lx, y, lz, BlockId.Dirt);
          }

          if (col.hasPond) {
            setLocal(lx, col.topY - 2, lz, BlockId.Sand);
            setLocal(lx, col.topY - 1, lz, BlockId.Water);
          } else {
            setLocal(lx, col.topY, lz, BlockId.AetherGrass);
            const floraRoll = hash2D(wx, wz, this.seed + 521);
            if (floraRoll > 0.965) {
              setLocal(lx, col.topY + 1, lz, BlockId.GlowMushroom);
            } else if (floraRoll > 0.945) {
              setLocal(lx, col.topY + 1, lz, BlockId.CaveCrystal);
            } else if (floraRoll > 0.925) {
              setLocal(lx, col.topY + 1, lz, BlockId.Dandelion);
            } else if (floraRoll > 0.905) {
              setLocal(lx, col.topY + 1, lz, BlockId.Poppy);
            } else if (floraRoll > 0.72) {
              setLocal(lx, col.topY + 1, lz, BlockId.TallGrass);
            }
          }
        }
      }

      // Sky Trees (Mystic, Cherry & Golden Oak) on Upper Islands
      for (let wx = baseX - 4; wx < baseX + CHUNK_SIZE + 4; wx++) {
        for (let wz = baseZ - 4; wz < baseZ + CHUNK_SIZE + 4; wz++) {
          if (wx > -4 && wx < 4 && wz > -4 && wz < 4) continue;
          const treeRoll = hash2D(wx, wz, this.seed + 887);
          if (treeRoll <= 0.915) continue;

          const col = getAetherColumn(wx, wz, this.seed);
          if (!col.solid || col.hasPond || col.topY >= CHUNK_HEIGHT - 10) continue;

          let isPeak = true;
          for (let sx = -3; sx <= 3 && isPeak; sx++) {
            for (let sz = -3; sz <= 3; sz++) {
              if (sx === 0 && sz === 0) continue;
              if (hash2D(wx + sx, wz + sz, this.seed + 887) > treeRoll) {
                isPeak = false;
                break;
              }
            }
          }
          if (!isPeak) continue;

          const styleRoll = hash2D(wx, wz, this.seed + 953);
          const logId = styleRoll > 0.55 ? BlockId.BirchLog : BlockId.OakLog;
          const leafId = styleRoll > 0.65 ? BlockId.MysticLeaves : styleRoll > 0.32 ? BlockId.CherryLeaves : BlockId.OakLeaves;
          const trunkH = 5 + Math.floor(hash2D(wx, wz, this.seed + 911) * 3);
          for (let ty = 1; ty <= trunkH; ty++) {
            setLocal(wx - baseX, col.topY + ty, wz - baseZ, logId);
          }
          for (let dy = trunkH - 1; dy <= trunkH + 2; dy++) {
            const rad = dy === trunkH + 2 ? 1 : 2;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (dx === 0 && dz === 0 && dy <= trunkH) continue;
                if (Math.abs(dx) === rad && Math.abs(dz) === rad && dy === trunkH + 1) continue;
                const lx = wx + dx - baseX;
                const lz = wz + dz - baseZ;
                if (getLocal(lx, col.topY + dy, lz) === BlockId.Air) {
                  setLocal(lx, col.topY + dy, lz, leafId);
                }
              }
            }
          }
          if (leafId === BlockId.MysticLeaves) {
            setLocal(wx + 1 - baseX, col.topY + trunkH - 2, wz - baseZ, BlockId.FairyLantern);
          }
        }
      }

      const ovMap = this.chunkOverrides.get(this.chunkKey(cx, cz));
      if (ovMap) {
        for (const [idx, ov] of ovMap.entries()) {
          data[idx] = ov;
        }
      }
      return data;
    }

    const cachedHeights = new Int16Array(CHUNK_SIZE * CHUNK_SIZE);
    const cachedBiomes: BiomeType[] = new Array(CHUNK_SIZE * CHUNK_SIZE);

    // Pass 1: Biomes, Terrain, Caves, Ores, Ocean Reefs, Kelp & Flora
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = baseX + lx;
        const wz = baseZ + lz;
        const { height, biome } = getTerrainHeight(wx, wz, this.seed, this.fantasyMode, this.worldType);
        const colIdx = lz * CHUNK_SIZE + lx;
        cachedHeights[colIdx] = height;
        cachedBiomes[colIdx] = biome;

        setLocal(lx, 0, lz, BlockId.Bedrock);

        // Underground stone + ores + caves (Flat world keeps solid ground without cave holes)
        for (let y = 1; y < height - 3; y++) {
          if (this.worldType !== 'flat' && height >= SEA_LEVEL + 1 && y < height - 4 && isCaveAt(wx, y, wz, this.seed)) {
            setLocal(lx, y, lz, BlockId.Air);
            continue;
          }
          const oreRoll = hash3D(wx, y, wz, this.seed + 773);
          if (y < 14 && oreRoll > 0.985) {
            setLocal(lx, y, lz, BlockId.DiamondOre);
          } else if (y < 22 && oreRoll > 0.974) {
            setLocal(lx, y, lz, BlockId.GoldOre);
          } else if (oreRoll > 0.955) {
            setLocal(lx, y, lz, BlockId.IronOre);
          } else if (oreRoll > 0.93) {
            setLocal(lx, y, lz, BlockId.CoalOre);
          } else {
            setLocal(lx, y, lz, BlockId.Stone);
          }
        }

        if (biome === 'mountains') {
          if (height >= 45) {
            for (let y = Math.max(1, height - 2); y < height; y++) {
              setLocal(lx, y, lz, BlockId.Stone);
            }
            setLocal(lx, height, lz, height >= 49 ? BlockId.SnowBlock : BlockId.SnowGrass);
          } else if (height >= 36) {
            for (let y = Math.max(1, height - 3); y <= height; y++) {
              const rock = hash2D(wx, wz, this.seed + 1901) > 0.78 ? BlockId.MossyStone : BlockId.Stone;
              setLocal(lx, y, lz, rock);
            }
          } else {
            for (let y = Math.max(1, height - 3); y < height; y++) {
              setLocal(lx, y, lz, BlockId.Dirt);
            }
            setLocal(lx, height, lz, BlockId.Grass);
            if (hash2D(wx, wz, this.seed + 521) > 0.78) {
              setLocal(lx, height + 1, lz, BlockId.TallGrass);
            }
          }
        } else if (biome === 'swamp') {
          for (let y = Math.max(1, height - 3); y < height; y++) {
            setLocal(lx, y, lz, BlockId.Dirt);
          }
          if (height < SEA_LEVEL) {
            setLocal(lx, height, lz, BlockId.Sand);
            for (let y = height + 1; y <= SEA_LEVEL; y++) {
              setLocal(lx, y, lz, BlockId.Water);
            }
            const lilyRoll = hash2D(wx, wz, this.seed + 4409);
            if (lilyRoll > 0.87) {
              setLocal(lx, SEA_LEVEL + 1, lz, BlockId.LilyPad);
            }
          } else {
            setLocal(lx, height, lz, BlockId.SwampGrass);
            const floraRoll = hash2D(wx, wz, this.seed + 521);
            if (height === SEA_LEVEL && floraRoll > 0.86) {
              setLocal(lx, height + 1, lz, BlockId.Reeds);
            } else if (floraRoll > 0.94) {
              setLocal(lx, height + 1, lz, BlockId.MossyStone);
            } else if (floraRoll > 0.75) {
              setLocal(lx, height + 1, lz, BlockId.TallGrass);
            }
          }
        } else if (biome === 'lake') {
          for (let y = Math.max(1, height - 2); y <= height; y++) {
            setLocal(lx, y, lz, y === height && height >= SEA_LEVEL - 1 ? BlockId.Sand : BlockId.Dirt);
          }
          for (let y = height + 1; y <= SEA_LEVEL; y++) {
            setLocal(lx, y, lz, BlockId.Water);
          }
          const lakeRoll = hash2D(wx, wz, this.seed + 4513);
          if (height === SEA_LEVEL - 1 && lakeRoll > 0.84) {
            setLocal(lx, SEA_LEVEL + 1, lz, BlockId.Reeds);
          } else if (height < SEA_LEVEL - 1 && lakeRoll > 0.90) {
            setLocal(lx, SEA_LEVEL + 1, lz, BlockId.LilyPad);
          } else if (height < SEA_LEVEL - 2 && lakeRoll > 0.65) {
            setLocal(lx, height + 1, lz, BlockId.Seagrass);
          }
        } else if (biome === 'desert') {
          for (let y = Math.max(1, height - 3); y < height - 1; y++) {
            setLocal(lx, y, lz, BlockId.Sandstone);
          }
          for (let y = Math.max(1, height - 1); y <= height; y++) {
            setLocal(lx, y, lz, BlockId.Sand);
          }
          if (height < SEA_LEVEL) {
            for (let y = height + 1; y <= SEA_LEVEL; y++) {
              setLocal(lx, y, lz, BlockId.Water);
            }
          } else {
            const cactusRoll = hash2D(wx, wz, this.seed + 619);
            if (cactusRoll > 0.985 && height > SEA_LEVEL + 1) {
              const cH = 2 + Math.floor(hash2D(wx, wz, this.seed + 631) * 2);
              for (let cy = 1; cy <= cH; cy++) {
                setLocal(lx, height + cy, lz, BlockId.Cactus);
              }
            }
          }
        } else if (biome === 'snowy_taiga') {
          if (height <= SEA_LEVEL) {
            for (let y = Math.max(1, height - 3); y <= height; y++) {
              setLocal(lx, y, lz, BlockId.Sand);
            }
            for (let y = height + 1; y <= SEA_LEVEL; y++) {
              setLocal(lx, y, lz, y === SEA_LEVEL ? BlockId.Ice : BlockId.Water);
            }
          } else {
            for (let y = Math.max(1, height - 3); y < height; y++) {
              setLocal(lx, y, lz, BlockId.Dirt);
            }
            setLocal(lx, height, lz, BlockId.SnowGrass);
          }
        } else if (biome === 'deep_dark') {
          for (let y = Math.max(1, height - 4); y < height; y++) {
            setLocal(lx, y, lz, y === height - 1 && hash2D(wx, wz, this.seed + 7703) > 0.85 ? BlockId.ReinforcedDeepslate : BlockId.Deepslate);
          }
          const sculkRoll = hash2D(wx, wz, this.seed + 7717);
          if (sculkRoll > 0.945) {
            setLocal(lx, height, lz, BlockId.SculkCatalyst);
            setLocal(lx, height + 1, lz, BlockId.SculkShrieker);
          } else if (sculkRoll > 0.895) {
            setLocal(lx, height, lz, BlockId.Sculk);
            setLocal(lx, height + 1, lz, BlockId.SculkSensor);
          } else if (sculkRoll > 0.84) {
            setLocal(lx, height, lz, BlockId.Sculk);
            setLocal(lx, height + 1, lz, BlockId.SculkTendril);
          } else {
            setLocal(lx, height, lz, sculkRoll > 0.34 ? BlockId.Sculk : BlockId.Deepslate);
            if (sculkRoll > 0.78 && sculkRoll <= 0.81) {
              setLocal(lx, height + 1, lz, BlockId.GlowMushroom);
            }
          }
        } else if (biome === 'badlands') {
          for (let y = Math.max(1, height - 4); y <= height; y++) {
            const band = y % 4;
            setLocal(
              lx,
              y,
              lz,
              y === height && band === 0 ? BlockId.RedSand : band === 2 ? BlockId.Sandstone : BlockId.Terracotta,
            );
          }
          if (hash2D(wx, wz, this.seed + 619) > 0.988) {
            setLocal(lx, height + 1, lz, BlockId.Cactus);
            setLocal(lx, height + 2, lz, BlockId.Cactus);
          }
        } else if (biome === 'savanna') {
          for (let y = Math.max(1, height - 3); y < height; y++) {
            setLocal(lx, y, lz, BlockId.Dirt);
          }
          setLocal(lx, height, lz, BlockId.Grass);
          const sRoll = hash2D(wx, wz, this.seed + 521);
          if (sRoll > 0.97) {
            setLocal(lx, height + 1, lz, BlockId.Cobblestone);
          } else if (sRoll > 0.66) {
            setLocal(lx, height + 1, lz, BlockId.TallGrass);
          }
        } else if (biome === 'jungle') {
          for (let y = Math.max(1, height - 3); y < height; y++) {
            setLocal(lx, y, lz, BlockId.Dirt);
          }
          setLocal(lx, height, lz, hash2D(wx, wz, this.seed + 811) > 0.82 ? BlockId.SwampGrass : BlockId.Grass);
          const jRoll = hash2D(wx, wz, this.seed + 523);
          if (jRoll > 0.925) {
            const bH = 2 + Math.floor(hash2D(wx, wz, this.seed + 541) * 4);
            for (let by = 1; by <= bH; by++) {
              setLocal(lx, height + by, lz, BlockId.Bamboo);
            }
          } else if (jRoll > 0.90) {
            setLocal(lx, height + 1, lz, BlockId.Poppy);
          } else if (jRoll > 0.56) {
            setLocal(lx, height + 1, lz, BlockId.TallGrass);
          }
        } else if (biome === 'plains' || biome === 'forest' || biome === 'fantasy_grove') {
          for (let y = Math.max(1, height - 3); y < height; y++) {
            setLocal(lx, y, lz, BlockId.Dirt);
          }
          setLocal(lx, height, lz, BlockId.Grass);

          // Ground flora (Tall Grass, Poppies, Dandelions, Glow Mushrooms)
          const floraRoll = hash2D(wx, wz, this.seed + 521);
          if (biome === 'fantasy_grove') {
            if (floraRoll > 0.90) {
              setLocal(lx, height + 1, lz, BlockId.GlowMushroom);
            } else if (floraRoll > 0.85) {
              setLocal(lx, height + 1, lz, BlockId.AmethystCrystal);
            } else if (floraRoll > 0.68) {
              setLocal(lx, height + 1, lz, BlockId.TallGrass);
            }
          } else if (floraRoll > 0.945) {
            setLocal(lx, height + 1, lz, BlockId.Poppy);
          } else if (floraRoll > 0.905) {
            setLocal(lx, height + 1, lz, BlockId.Dandelion);
          } else if (floraRoll > (biome === 'plains' ? 0.70 : 0.62)) {
            setLocal(lx, height + 1, lz, BlockId.TallGrass);
          }
        } else if (biome === 'beach') {
          for (let y = Math.max(1, height - 3); y <= height; y++) {
            setLocal(lx, y, lz, BlockId.Sand);
          }
          if (height < SEA_LEVEL) {
            for (let y = height + 1; y <= SEA_LEVEL; y++) {
              setLocal(lx, y, lz, BlockId.Water);
            }
          } else if (height === SEA_LEVEL && hash2D(wx, wz, this.seed + 4519) > 0.94) {
            setLocal(lx, height + 1, lz, BlockId.Reeds);
          }
        } else {
          // Ocean & Big Ocean seabed
          for (let y = Math.max(1, height - 2); y <= height; y++) {
            setLocal(lx, y, lz, biome === 'big_ocean' && y === height && hash2D(wx, wz, this.seed + 712) > 0.7 ? BlockId.MossyStone : BlockId.Sand);
          }
          for (let y = height + 1; y <= SEA_LEVEL; y++) {
            setLocal(lx, y, lz, BlockId.Water);
          }

          if (biome === 'coral_reef' && height < SEA_LEVEL - 2) {
            const r = hash2D(wx, wz, this.seed + 71);
            if (r > 0.86) {
              const coralTypes: BlockType[] = [
                BlockId.BrainCoral,
                BlockId.TubeCoral,
                BlockId.FireCoral,
                BlockId.HornCoral,
                BlockId.BubbleCoral,
              ];
              const coralBlock = coralTypes[Math.floor(hash2D(wx, wz, this.seed + 99) * coralTypes.length)];
              const pillarH = 1 + Math.floor(hash2D(wx, wz, this.seed + 131) * 3);
              for (let py = 1; py <= pillarH && height + py < SEA_LEVEL - 1; py++) {
                setLocal(lx, height + py, lz, coralBlock);
              }
              const topY = height + pillarH + 1;
              if (topY < SEA_LEVEL) {
                const fanRoll = hash2D(wx, wz, this.seed + 211);
                if (fanRoll > 0.65) setLocal(lx, topY, lz, BlockId.SeaPickle);
                else if (fanRoll > 0.4) setLocal(lx, topY, lz, BlockId.CoralFanPink);
                else if (fanRoll > 0.2) setLocal(lx, topY, lz, BlockId.CoralFanBlue);
                else setLocal(lx, topY, lz, BlockId.CoralFanOrange);
              }
            } else if (r > 0.72 && height + 1 < SEA_LEVEL) {
              const fanChoice = r > 0.82 ? BlockId.CoralFanPink : r > 0.77 ? BlockId.CoralFanBlue : BlockId.CoralFanOrange;
              setLocal(lx, height + 1, lz, fanChoice);
            } else if (r > 0.56 && height + 1 < SEA_LEVEL) {
              setLocal(lx, height + 1, lz, BlockId.Seagrass);
            }
          } else if (biome === 'kelp_forest' && height < SEA_LEVEL - 3) {
            const r = hash2D(wx, wz, this.seed + 307);
            if (r > 0.82) {
              const maxKelp = Math.max(2, SEA_LEVEL - height - 2);
              const kelpH = Math.min(maxKelp, 3 + Math.floor(hash2D(wx, wz, this.seed + 313) * 6));
              for (let ky = 1; ky <= kelpH; ky++) {
                setLocal(lx, height + ky, lz, BlockId.Kelp);
              }
            } else if (r > 0.6 && height + 1 < SEA_LEVEL) {
              setLocal(lx, height + 1, lz, BlockId.Seagrass);
            }
          } else if ((biome === 'deep_ocean' || biome === 'big_ocean') && height < SEA_LEVEL - 4) {
            const r = hash2D(wx, wz, this.seed + 401);
            if (biome === 'big_ocean' && r > 0.90) {
              const maxKelp = Math.max(3, SEA_LEVEL - height - 3);
              const kelpH = Math.min(maxKelp, 4 + Math.floor(hash2D(wx, wz, this.seed + 409) * 7));
              for (let ky = 1; ky <= kelpH; ky++) {
                setLocal(lx, height + ky, lz, BlockId.Kelp);
              }
            } else if (r > 0.88) setLocal(lx, height + 1, lz, BlockId.Seagrass);
            else if (r > 0.84) setLocal(lx, height + 1, lz, BlockId.SeaPickle);
          }
        }

        // Cave Entrance Carving + Underground Sculk & Crystal Spawning inside Caves
        if (this.worldType !== 'flat' && height > SEA_LEVEL + 1 && biome !== 'lake') {
          for (let y = Math.max(4, height - 6); y <= height + 1; y++) {
            if (isCaveEntranceAt(wx, y, wz)) {
              setLocal(lx, y, lz, BlockId.Air);
            }
          }

          for (let y = 2; y < height - 1; y++) {
            if (getLocal(lx, y, lz) !== BlockId.Air) continue;
            const below = getLocal(lx, y - 1, lz);
            const above = getLocal(lx, y + 1, lz);
            const inSculkZone = isSculkCaveAt(wx, y, wz, this.seed);

            if (below !== BlockId.Air && below !== BlockId.Water && !BLOCK_DEFS[below].crossPlant) {
              const floorRoll = hash3D(wx, y, wz, this.seed + 711);
              if (inSculkZone && floorRoll > 0.86) {
                setLocal(lx, y - 1, lz, BlockId.SculkCatalyst);
              } else if (inSculkZone && floorRoll > 0.32) {
                setLocal(lx, y - 1, lz, BlockId.Sculk);
              } else if (y < 23) {
                setLocal(lx, y - 1, lz, floorRoll > 0.54 ? BlockId.Sculk : BlockId.Deepslate);
              }

              if (above === BlockId.Air) {
                const cRoll = hash3D(wx, y, wz, this.seed + 8191);
                if (inSculkZone && cRoll > 0.955) {
                  setLocal(lx, y, lz, BlockId.SculkShrieker);
                } else if (inSculkZone && cRoll > 0.915) {
                  setLocal(lx, y, lz, BlockId.SculkSensor);
                } else if (cRoll > 0.88) {
                  setLocal(lx, y, lz, BlockId.AmethystCrystal);
                  if (y + 2 < height && getLocal(lx, y + 2, lz) === BlockId.Air) {
                    setLocal(lx, y + 1, lz, BlockId.CaveCrystal);
                  }
                } else if (inSculkZone && cRoll > 0.82) {
                  setLocal(lx, y, lz, BlockId.SculkTendril);
                } else if (cRoll > 0.76) {
                  setLocal(lx, y, lz, BlockId.CaveCrystal);
                } else if (cRoll > 0.70) {
                  setLocal(lx, y, lz, BlockId.GlowMushroom);
                }
              }
            } else if (above !== BlockId.Air && above !== BlockId.Water && !BLOCK_DEFS[above].crossPlant) {
              const ceilRoll = hash3D(wx, y, wz, this.seed + 733);
              if (inSculkZone && ceilRoll > 0.40) {
                setLocal(lx, y + 1, lz, BlockId.Sculk);
              } else if (y < 22) {
                setLocal(lx, y + 1, lz, BlockId.Deepslate);
              }
              if (inSculkZone && ceilRoll > 0.90 && getLocal(lx, y - 1, lz) === BlockId.Air) {
                setLocal(lx, y, lz, BlockId.SculkTendril);
              } else if (ceilRoll > 0.87 && getLocal(lx, y - 1, lz) === BlockId.Air) {
                setLocal(lx, y, lz, BlockId.AmethystCrystal);
              }
            }
          }
        }
      }
    }

    // Pass 2: Cross-chunk Biome Trees (Flat mode spawns sparse small trees; standard modes spawn full biome forests)
    if (this.worldType === 'flat') {
      for (let wx = baseX - 3; wx < baseX + CHUNK_SIZE + 3; wx++) {
        for (let wz = baseZ - 3; wz < baseZ + CHUNK_SIZE + 3; wz++) {
          if (wx > -5 && wx < 5 && wz > -5 && wz < 5) continue;
          const treeRoll = hash2D(wx, wz, this.seed + 887);
          if (treeRoll <= 0.991) continue;

          let isPeak = true;
          for (let sx = -6; sx <= 6 && isPeak; sx++) {
            for (let sz = -6; sz <= 6; sz++) {
              if (sx === 0 && sz === 0) continue;
              if (hash2D(wx + sx, wz + sz, this.seed + 887) > treeRoll) {
                isPeak = false;
                break;
              }
            }
          }
          if (!isPeak) continue;

          const baseY = SEA_LEVEL;
          const styleRoll = hash2D(wx, wz, this.seed + 953);
          const logId = styleRoll > 0.65 ? BlockId.BirchLog : BlockId.OakLog;
          const leafId = this.fantasyMode ? BlockId.MysticLeaves : styleRoll > 0.65 ? BlockId.BirchLeaves : BlockId.OakLeaves;
          const trunkH = 4 + Math.floor(hash2D(wx, wz, this.seed + 911) * 2);
          for (let ty = 1; ty <= trunkH; ty++) {
            setLocal(wx - baseX, baseY + ty, wz - baseZ, logId);
          }
          for (let dy = trunkH - 1; dy <= trunkH + 1; dy++) {
            const rad = dy === trunkH + 1 ? 1 : 2;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (dx === 0 && dz === 0 && dy <= trunkH) continue;
                if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
                const lx = wx + dx - baseX;
                const lz = wz + dz - baseZ;
                if (getLocal(lx, baseY + dy, lz) === BlockId.Air) {
                  setLocal(lx, baseY + dy, lz, leafId);
                }
              }
            }
          }
        }
      }
    } else {
    for (let wx = baseX - 5; wx < baseX + CHUNK_SIZE + 5; wx++) {
      for (let wz = baseZ - 5; wz < baseZ + CHUNK_SIZE + 5; wz++) {
        if (wx > -4 && wx < 4 && wz > -4 && wz < 4) continue;
        // Fast cheap hash filter BEFORE computing multi-octave biome terrain height!
        const treeRoll = hash2D(wx, wz, this.seed + 887);
        if (treeRoll <= 0.87) continue;

        const lxCheck = wx - baseX;
        const lzCheck = wz - baseZ;
        let height: number;
        let biome: BiomeType;
        if (lxCheck >= 0 && lxCheck < CHUNK_SIZE && lzCheck >= 0 && lzCheck < CHUNK_SIZE) {
          const cIdx = lzCheck * CHUNK_SIZE + lxCheck;
          height = cachedHeights[cIdx];
          biome = cachedBiomes[cIdx];
        } else {
          const res = getTerrainHeight(wx, wz, this.seed, this.fantasyMode, this.worldType);
          height = res.height;
          biome = res.biome;
        }
        if (height <= SEA_LEVEL) continue;
        if (biome === 'mountains' && height >= 44) continue;
        if (biome === 'deep_dark' || biome === 'badlands') continue;

        let treeChance = 0;
        let minSpacing = 2;
        if (biome === 'jungle') {
          treeChance = 0.87;
          minSpacing = 2;
        } else if (biome === 'forest') {
          treeChance = 0.88;
          minSpacing = 2;
        } else if (biome === 'snowy_taiga') {
          treeChance = 0.90;
          minSpacing = 2;
        } else if (biome === 'fantasy_grove') {
          treeChance = 0.89;
          minSpacing = 2;
        } else if (biome === 'swamp') {
          treeChance = 0.91;
          minSpacing = 3;
        } else if (biome === 'savanna') {
          treeChance = 0.935;
          minSpacing = 3;
        } else if (biome === 'mountains') {
          treeChance = 0.93;
          minSpacing = 3;
        } else if (biome === 'plains') {
          treeChance = 0.945;
          minSpacing = 3;
        } else if (biome === 'beach') {
          treeChance = 0.955;
          minSpacing = 4;
        } else continue;

        if (treeRoll <= treeChance) continue;

        // Ensure deterministic breathing room so trunks never fuse into solid walls
        let isLocalPeak = true;
        for (let sx = -minSpacing; sx <= minSpacing && isLocalPeak; sx++) {
          for (let sz = -minSpacing; sz <= minSpacing; sz++) {
            if (sx === 0 && sz === 0) continue;
            if (hash2D(wx + sx, wz + sz, this.seed + 887) > treeRoll) {
              isLocalPeak = false;
              break;
            }
          }
        }
        if (!isLocalPeak) continue;

        const maxTrunkAllowed = Math.max(4, CHUNK_HEIGHT - 4 - height);
        const giantRoll = hash2D(wx, wz, this.seed + 941);

        if (biome === 'beach') {
          // Tall Curved Tropical Coconut Palm Tree
          const isTallPalm = giantRoll > 0.35;
          const palmH = Math.min(maxTrunkAllowed, (isTallPalm ? 7 : 5) + Math.floor(hash2D(wx, wz, this.seed + 911) * 3));
          const leanX = hash2D(wx, wz, this.seed + 921) > 0.5 ? 1 : -1;
          const leanZ = hash2D(wx, wz, this.seed + 927) > 0.65 ? (leanX > 0 ? 1 : -1) : 0;
          for (let ty = 1; ty <= palmH; ty++) {
            const step = ty >= palmH - 1 ? 2 : ty >= 3 ? 1 : 0;
            setLocal(wx + leanX * step - baseX, height + ty, wz + leanZ * (ty >= 5 ? 1 : 0) - baseZ, BlockId.JungleLog);
          }
          const topX = wx + leanX * 2 - baseX;
          const topY = height + palmH;
          const topZ = wz + leanZ - baseZ;
          const frondReach = isTallPalm ? 3 : 2;
          for (let d = -frondReach; d <= frondReach; d++) {
            setLocal(topX + d, topY + 1, topZ, BlockId.JungleLeaves);
            setLocal(topX, topY + 1, topZ + d, BlockId.JungleLeaves);
          }
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              setLocal(topX + sx, topY + 1, topZ + sz, BlockId.JungleLeaves);
              if (isTallPalm) {
                setLocal(topX + sx * 2, topY, topZ + sz * 2, BlockId.JungleLeaves);
              }
            }
          }
          setLocal(topX - frondReach, topY, topZ, BlockId.JungleLeaves);
          setLocal(topX + frondReach, topY, topZ, BlockId.JungleLeaves);
          setLocal(topX, topY, topZ - frondReach, BlockId.JungleLeaves);
          setLocal(topX, topY, topZ + frondReach, BlockId.JungleLeaves);
        } else if (biome === 'savanna') {
          // Tall Slanted Double-Canopy Savanna Acacia Tree
          const isTall = giantRoll > 0.45;
          const trunkH = Math.min(maxTrunkAllowed, (isTall ? 7 : 5) + Math.floor(hash2D(wx, wz, this.seed + 911) * 3));
          const shiftX = hash2D(wx, wz, this.seed + 933) > 0.5 ? 1 : -1;
          for (let ty = 1; ty <= trunkH; ty++) {
            const ox = ty >= 5 ? shiftX * 2 : ty >= 3 ? shiftX : 0;
            setLocal(wx + ox - baseX, height + ty, wz - baseZ, BlockId.AcaciaLog);
          }
          const cxTop = wx + (trunkH >= 5 ? shiftX * 2 : shiftX) - baseX;
          const czTop = wz - baseZ;
          const canopyR = isTall ? 4 : 3;
          for (let dx = -canopyR; dx <= canopyR; dx++) {
            for (let dz = -canopyR; dz <= canopyR; dz++) {
              if (Math.abs(dx) + Math.abs(dz) > canopyR + 1) continue;
              const lx = cxTop + dx;
              const lz = czTop + dz;
              if (getLocal(lx, height + trunkH + 1, lz) === BlockId.Air) {
                setLocal(lx, height + trunkH + 1, lz, BlockId.AcaciaLeaves);
              }
            }
          }
          for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
              if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
              setLocal(cxTop + dx, height + trunkH + 2, czTop + dz, BlockId.AcaciaLeaves);
            }
          }
        } else if (biome === 'jungle') {
          // Towering 2x2 Giant Jungle Rainforest Tree + Multi-Tier Crown & Vines
          const isGiant = giantRoll > 0.35;
          const trunkH = Math.min(maxTrunkAllowed, (isGiant ? 12 : 6) + Math.floor(hash2D(wx, wz, this.seed + 911) * 5));
          for (let ty = 1; ty <= trunkH; ty++) {
            setLocal(wx - baseX, height + ty, wz - baseZ, BlockId.JungleLog);
            if (isGiant) {
              setLocal(wx + 1 - baseX, height + ty, wz - baseZ, BlockId.JungleLog);
              setLocal(wx - baseX, height + ty, wz + 1 - baseZ, BlockId.JungleLog);
              setLocal(wx + 1 - baseX, height + ty, wz + 1 - baseZ, BlockId.JungleLog);
            }
          }
          const radMax = isGiant ? 4 : 2;
          const crownStart = isGiant ? trunkH - 3 : trunkH - 1;
          for (let dy = crownStart; dy <= trunkH + 2; dy++) {
            const rad = dy === trunkH + 2 ? (isGiant ? 2 : 1) : dy === trunkH + 1 ? radMax - 1 : radMax;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (Math.abs(dx) + Math.abs(dz) > rad * 2 - 1) continue;
                const lx = wx + dx - baseX;
                const lz = wz + dz - baseZ;
                if (getLocal(lx, height + dy, lz) === BlockId.Air) {
                  setLocal(lx, height + dy, lz, BlockId.JungleLeaves);
                }
                if (dy === crownStart && (Math.abs(dx) >= radMax - 1 || Math.abs(dz) >= radMax - 1)) {
                  if (hash2D(wx + dx, wz + dz, this.seed + 997) > 0.46) {
                    for (let vy = 1; vy <= (isGiant ? 4 : 2); vy++) {
                      if (getLocal(lx, height + dy - vy, lz) === BlockId.Air) {
                        setLocal(lx, height + dy - vy, lz, BlockId.Vines);
                      }
                    }
                  }
                }
              }
            }
          }
        } else if (biome === 'snowy_taiga' || biome === 'mountains') {
          // Colossal 2x2 Giant Redwood / Tall Alpine Spruce Pine
          const isGiantSpruce = giantRoll > 0.58;
          const trunkH = Math.min(maxTrunkAllowed, (isGiantSpruce ? 11 : 6) + Math.floor(hash2D(wx, wz, this.seed + 911) * 5));
          for (let ty = 1; ty <= trunkH; ty++) {
            setLocal(wx - baseX, height + ty, wz - baseZ, BlockId.SpruceLog);
            if (isGiantSpruce) {
              setLocal(wx + 1 - baseX, height + ty, wz - baseZ, BlockId.SpruceLog);
              setLocal(wx - baseX, height + ty, wz + 1 - baseZ, BlockId.SpruceLog);
              setLocal(wx + 1 - baseX, height + ty, wz + 1 - baseZ, BlockId.SpruceLog);
            }
          }
          const boughStart = isGiantSpruce ? 4 : 2;
          for (let dy = boughStart; dy <= trunkH + 2; dy++) {
            const progress = (dy - boughStart) / Math.max(1, trunkH + 2 - boughStart);
            const maxR = isGiantSpruce ? 4 : 2;
            const rad = dy >= trunkH + 1 ? (isGiantSpruce && dy === trunkH + 1 ? 1 : 0) : Math.max(1, Math.round((1 - progress) * maxR) + (dy % 2 === 0 ? 1 : 0));
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (dx === 0 && dz === 0 && dy <= trunkH) continue;
                if (rad >= 2 && Math.abs(dx) === rad && Math.abs(dz) === rad) continue;
                const lx = wx + dx - baseX;
                const lz = wz + dz - baseZ;
                if (getLocal(lx, height + dy, lz) === BlockId.Air) {
                  setLocal(lx, height + dy, lz, BlockId.SpruceLeaves);
                }
              }
            }
          }
        } else {
          const styleRoll = hash2D(wx, wz, this.seed + 953);
          const isDarkOak = (biome === 'forest' || biome === 'plains') && styleRoll < 0.24;
          const isBirch = biome === 'forest' && styleRoll >= 0.45 && styleRoll <= 0.72;
          const isCherry = (biome === 'plains' || biome === 'forest' || biome === 'fantasy_grove') && styleRoll > 0.76;
          const isSwamp = biome === 'swamp';
          const isMystic = biome === 'fantasy_grove' && !isCherry;
          const isGiantOak = (biome === 'forest' || biome === 'plains' || biome === 'fantasy_grove') && giantRoll > 0.56 && !isDarkOak;

          const logId = isDarkOak ? BlockId.DarkOakLog : isBirch ? BlockId.BirchLog : BlockId.OakLog;
          const leafId = isMystic
            ? BlockId.MysticLeaves
            : isCherry
              ? BlockId.CherryLeaves
              : isDarkOak
                ? BlockId.DarkOakLeaves
                : isBirch
                  ? BlockId.BirchLeaves
                  : BlockId.OakLeaves;
          const trunkH = Math.min(maxTrunkAllowed, (isGiantOak || isDarkOak ? 9 : 5) + Math.floor(hash2D(wx, wz, this.seed + 911) * 4));

          for (let ty = 1; ty <= trunkH; ty++) {
            setLocal(wx - baseX, height + ty, wz - baseZ, logId);
            if (isDarkOak || isGiantOak) {
              setLocal(wx + 1 - baseX, height + ty, wz - baseZ, logId);
              setLocal(wx - baseX, height + ty, wz + 1 - baseZ, logId);
              setLocal(wx + 1 - baseX, height + ty, wz + 1 - baseZ, logId);
            }
          }
          const wide = isDarkOak || isGiantOak;
          const crownBase = wide ? trunkH - 3 : trunkH - 1;
          for (let dy = crownBase; dy <= trunkH + 2; dy++) {
            const rad = dy === trunkH + 2 ? (wide ? 2 : 1) : wide ? (dy === crownBase ? 3 : 4) : 2;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (!wide && dx === 0 && dz === 0 && dy <= trunkH) continue;
                if (Math.abs(dx) === rad && Math.abs(dz) === rad && (dy === trunkH + 1 || dy === crownBase)) continue;
                const lx = wx + dx - baseX;
                const lz = wz + dz - baseZ;
                if (getLocal(lx, height + dy, lz) === BlockId.Air) {
                  setLocal(lx, height + dy, lz, leafId);
                }
                if (isSwamp && dy === crownBase && (Math.abs(dx) === 2 || Math.abs(dz) === 2)) {
                  if (hash2D(wx + dx, wz + dz, this.seed + 997) > 0.45) {
                    setLocal(lx, height + dy - 1, lz, BlockId.Vines);
                    if (getLocal(lx, height + dy - 2, lz) === BlockId.Air) {
                      setLocal(lx, height + dy - 2, lz, BlockId.Vines);
                    }
                  }
                }
              }
            }
          }
          if (isMystic) {
            setLocal(wx + 1 - baseX, height + trunkH - 2, wz - baseZ, BlockId.FairyLantern);
            if (wide) {
              setLocal(wx - 1 - baseX, height + trunkH - 2, wz + 1 - baseZ, BlockId.FairyLantern);
            }
          }
        }
      }
    }
    }

    // Pass 3: Ancient City Sculk Ruin Shrines & Sunken Ocean Ruins
    if (this.worldType !== 'flat') {
      const centerIdx = 8 * CHUNK_SIZE + 8;
      if (cachedBiomes[centerIdx] === 'deep_dark' && cachedHeights[centerIdx] >= SEA_LEVEL && hash2D(cx, cz, this.seed + 7799) > 0.55) {
        const y0 = cachedHeights[centerIdx];
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            setLocal(8 + dx, y0, 8 + dz, Math.abs(dx) === 2 || Math.abs(dz) === 2 ? BlockId.ReinforcedDeepslate : BlockId.Sculk);
          }
        }
        for (const [px, pz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
          for (let py = 1; py <= 3; py++) {
            setLocal(8 + px, y0 + py, 8 + pz, BlockId.ReinforcedDeepslate);
          }
        }
        setLocal(8, y0, 8, BlockId.SculkCatalyst);
        setLocal(8, y0 + 1, 8, BlockId.SculkShrieker);
        setLocal(6, y0 + 1, 8, BlockId.SculkSensor);
        setLocal(10, y0 + 1, 8, BlockId.SculkSensor);
        setLocal(8, y0 + 4, 6, BlockId.SculkCatalyst);
        setLocal(8, y0 + 4, 10, BlockId.SculkCatalyst);
      } else {
        const ruinRoll = hash2D(cx, cz, this.seed + 1553);
        if (ruinRoll > 0.78) {
          const rx = baseX + 8;
          const rz = baseZ + 8;
          const centerT = getTerrainHeight(rx, rz, this.seed, this.fantasyMode, this.worldType);
          if (centerT.height < SEA_LEVEL - 5) {
            const y0 = centerT.height;
            for (let dx = -2; dx <= 2; dx++) {
              for (let dz = -2; dz <= 2; dz++) {
                setLocal(8 + dx, y0, 8 + dz, (dx + dz) % 2 === 0 ? BlockId.Prismarine : BlockId.Sandstone);
              }
            }
            for (const [px, pz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
              for (let py = 1; py <= 3; py++) {
                setLocal(8 + px, y0 + py, 8 + pz, py === 3 ? BlockId.Prismarine : BlockId.Sandstone);
              }
            }
            setLocal(8, y0 + 1, 8, BlockId.Prismarine);
            setLocal(8, y0 + 2, 8, BlockId.SeaLantern);
          }
        }
      }
    }

    // Pass 4: Fantasy Mode Floating Sky Crystal Islands!
    if (this.fantasyMode && hash2D(cx, cz, this.seed + 3331) > 0.74) {
      const islandY = 44 + Math.floor(hash2D(cx, cz, this.seed + 3347) * 6);
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          setLocal(8 + dx, islandY, 8 + dz, BlockId.Grass);
          if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) {
            setLocal(8 + dx, islandY - 1, 8 + dz, BlockId.AmethystCrystal);
          }
        }
      }
      setLocal(8, islandY - 2, 8, BlockId.FairyLantern);
      setLocal(8, islandY + 1, 8, BlockId.AmethystCrystal);
      setLocal(8, islandY + 2, 8, BlockId.AmethystCrystal);
      setLocal(7, islandY + 1, 8, BlockId.GlowMushroom);
    }

    // Pass 5: Apply player/server block edits (fast O(edits) per chunk instead of 16k string lookups!)
    const ovMap = this.chunkOverrides.get(this.chunkKey(cx, cz));
    if (ovMap) {
      for (const [idx, ov] of ovMap.entries()) {
        data[idx] = ov;
      }
    }

    return data;
  }

  public getBlock(wx: number, wy: number, wz: number): BlockType {
    const x = Math.floor(wx);
    const y = Math.floor(wy);
    const z = Math.floor(wz);
    if (y < 0) return BlockId.Bedrock;
    if (y >= CHUNK_HEIGHT) return BlockId.Air;

    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const cKey = this.chunkKey(cx, cz);
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;

    const ovMap = this.chunkOverrides.get(cKey);
    if (ovMap) {
      const ov = ovMap.get((y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx);
      if (ov !== undefined) return ov;
    }

    const chunk = this.chunks.get(cKey);
    if (!chunk) {
      if (this.worldType === 'aether') {
        if (y <= 0) return BlockId.Air;
        const col = getAetherColumn(x, z, this.seed);
        if (col.solid) {
          if (col.hasPond) {
            if (y === col.topY - 1) return BlockId.Water;
            if (y === col.topY - 2) return BlockId.Sand;
          } else {
            if (y === col.topY) return BlockId.AetherGrass;
          }
          if (y >= col.bottomY && y < col.topY) return BlockId.AetherStone;
        }
        if (col.cloudY !== null && y === col.cloudY) return BlockId.CloudBlock;
        return BlockId.Air;
      }
      const { height } = getTerrainHeight(x, z, this.seed, this.fantasyMode, this.worldType);
      if (y === 0) return BlockId.Bedrock;
      if (y <= height) return BlockId.Stone;
      if (y <= SEA_LEVEL) return BlockId.Water;
      return BlockId.Air;
    }

    return chunk[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] as BlockType;
  }

  public setBlock(wx: number, wy: number, wz: number, blockId: BlockType): boolean {
    const x = Math.floor(wx);
    const y = Math.floor(wy);
    const z = Math.floor(wz);
    if (y < 1 || y >= CHUNK_HEIGHT - 1) return false;

    this.overrides.set(this.blockKey(x, y, z), blockId);

    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const cKey = this.chunkKey(cx, cz);
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const localIdx = (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;

    let ovMap = this.chunkOverrides.get(cKey);
    if (!ovMap) {
      ovMap = new Map<number, BlockType>();
      this.chunkOverrides.set(cKey, ovMap);
    }
    ovMap.set(localIdx, blockId);

    const chunk = this.chunks.get(cKey);
    if (chunk) {
      chunk[localIdx] = blockId;
    }
    return true;
  }

  public applyOverrides(changes: Array<{ key: string; blockId: BlockType }>) {
    for (const { key, blockId } of changes) {
      const parts = key.split(',').map(Number);
      if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
        this.setBlock(parts[0], parts[1], parts[2], blockId);
      }
    }
  }

  public buildChunkRenderData(
    cx: number,
    cz: number,
    opaqueMat: THREE.Material,
    cutoutMat: THREE.Material,
    waterMat: THREE.Material,
    staticCutoutMat: THREE.Material = cutoutMat,
  ): ChunkRenderData {
    const centerChunk = this.getChunk(cx, cz);
    const northChunk = this.chunks.get(this.chunkKey(cx, cz - 1));
    const southChunk = this.chunks.get(this.chunkKey(cx, cz + 1));
    const westChunk = this.chunks.get(this.chunkKey(cx - 1, cz));
    const eastChunk = this.chunks.get(this.chunkKey(cx + 1, cz));

    const opaqueBuf = createBuffers();
    const cutoutBuf = createBuffers();
    const staticCutoutBuf = createBuffers();
    const waterBuf = createBuffers();

    const baseX = cx * CHUNK_SIZE;
    const baseZ = cz * CHUNK_SIZE;

    const getFast = (wx: number, y: number, wz: number, lx: number, lz: number): BlockType => {
      if (y < 0) return BlockId.Bedrock;
      if (y >= CHUNK_HEIGHT) return BlockId.Air;
      if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
        return centerChunk[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] as BlockType;
      }
      if (lz < 0 && lx >= 0 && lx < CHUNK_SIZE && northChunk) {
        return northChunk[(y * CHUNK_SIZE + (CHUNK_SIZE - 1)) * CHUNK_SIZE + lx] as BlockType;
      }
      if (lz >= CHUNK_SIZE && lx >= 0 && lx < CHUNK_SIZE && southChunk) {
        return southChunk[(y * CHUNK_SIZE) * CHUNK_SIZE + lx] as BlockType;
      }
      if (lx < 0 && lz >= 0 && lz < CHUNK_SIZE && westChunk) {
        return westChunk[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + (CHUNK_SIZE - 1)] as BlockType;
      }
      if (lx >= CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE && eastChunk) {
        return eastChunk[(y * CHUNK_SIZE + lz) * CHUNK_SIZE] as BlockType;
      }
      return this.getBlock(wx, y, wz);
    };

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = baseX + lx;
        const wz = baseZ + lz;
        const colBase = lz * CHUNK_SIZE + lx;

        // Skip empty air sky above the highest non-air voxel in this column
        let colMaxY = CHUNK_HEIGHT - 1;
        while (colMaxY > 0 && centerChunk[colMaxY * 256 + colBase] === BlockId.Air) {
          colMaxY--;
        }

        for (let y = 0; y <= colMaxY; y++) {
          const b = centerChunk[y * 256 + colBase] as BlockType;
          if (b === BlockId.Air) continue;
          const def = BLOCK_DEFS[b];
          const tiles = BLOCK_TILES[b];

          if (b === BlockId.LilyPad) {
            const belowPad = y > 0 ? (centerChunk[(y - 1) * 256 + colBase] as BlockType) : BlockId.Bedrock;
            const padY = belowPad === BlockId.Water ? y - 0.08 : y + 0.04;
            const pad = 0.08;
            pushQuadFlat(
              cutoutBuf,
              wx + pad, padY, wz + 1 - pad,
              wx + 1 - pad, padY, wz + 1 - pad,
              wx + 1 - pad, padY, wz + pad,
              wx + pad, padY, wz + pad,
              0, 1, 0,
              tiles.top,
              1.0,
            );
            continue;
          }

          if (def.crossPlant) {
            const isSculkGlow =
              b === BlockId.SculkSensor ||
              b === BlockId.SculkShrieker ||
              b === BlockId.SculkTendril;
            const tr = b === BlockId.CaveCrystal ? 1.45 : isSculkGlow ? 1.25 : b === BlockId.SeaPickle || b === BlockId.Torch || b === BlockId.GlowMushroom ? 1.25 : 1;
            const tg = b === BlockId.CaveCrystal ? 1.38 : isSculkGlow ? 1.42 : b === BlockId.SeaPickle || b === BlockId.Torch || b === BlockId.GlowMushroom ? 1.25 : 1;
            const tb = b === BlockId.CaveCrystal ? 1.55 : isSculkGlow ? 1.55 : b === BlockId.SeaPickle || b === BlockId.Torch || b === BlockId.GlowMushroom ? 1.2 : 1;
            const pad = 0.12;
            pushQuadFlat(
              cutoutBuf,
              wx + pad, y, wz + pad,
              wx + 1 - pad, y, wz + 1 - pad,
              wx + 1 - pad, y + 1, wz + 1 - pad,
              wx + pad, y + 1, wz + pad,
              0.7, 0.7, 0,
              tiles.side,
              0.94,
              tr, tg, tb,
            );
            pushQuadFlat(
              cutoutBuf,
              wx + 1 - pad, y, wz + pad,
              wx + pad, y, wz + 1 - pad,
              wx + pad, y + 1, wz + 1 - pad,
              wx + 1 - pad, y + 1, wz + pad,
              -0.7, 0.7, 0,
              tiles.side,
              0.94,
              tr, tg, tb,
            );
            continue;
          }

          if (b === BlockId.Water) {
            const topNeighbor = y + 1 < CHUNK_HEIGHT ? (centerChunk[(y + 1) * 256 + colBase] as BlockType) : BlockId.Air;
            const isSurface = topNeighbor === BlockId.Air;
            const topY = isSurface ? y + 0.88 : y + 1;

            if (isSurface) {
              pushQuadFlat(
                waterBuf,
                wx, topY, wz + 1,
                wx + 1, topY, wz + 1,
                wx + 1, topY, wz,
                wx, topY, wz,
                0, 1, 0,
                tiles.top,
                0.95,
              );
            }

            if (getFast(wx, y, wz + 1, lx, lz + 1) === BlockId.Air) {
              pushQuadFlat(waterBuf, wx, y, wz + 1, wx + 1, y, wz + 1, wx + 1, topY, wz + 1, wx, topY, wz + 1, 0, 0, 1, tiles.side, 0.82);
            }
            if (getFast(wx, y, wz - 1, lx, lz - 1) === BlockId.Air) {
              pushQuadFlat(waterBuf, wx + 1, y, wz, wx, y, wz, wx, topY, wz, wx + 1, topY, wz, 0, 0, -1, tiles.side, 0.82);
            }
            if (getFast(wx + 1, y, wz, lx + 1, lz) === BlockId.Air) {
              pushQuadFlat(waterBuf, wx + 1, y, wz + 1, wx + 1, y, wz, wx + 1, topY, wz, wx + 1, topY, wz + 1, 1, 0, 0, tiles.side, 0.82);
            }
            if (getFast(wx - 1, y, wz, lx - 1, lz) === BlockId.Air) {
              pushQuadFlat(waterBuf, wx, y, wz, wx, y, wz + 1, wx, topY, wz + 1, wx, topY, wz, -1, 0, 0, tiles.side, 0.82);
            }
            continue;
          }

          // Leaves are now solid opaque blocks with full hidden-face culling; only Glass & Ice use staticCutout
          const isStaticCutout = b === BlockId.Glass || b === BlockId.Ice;
          const targetBuf = isStaticCutout ? staticCutoutBuf : opaqueBuf;
          const hasGlowTint =
            b === BlockId.SeaLantern ||
            b === BlockId.FairyLantern ||
            b === BlockId.AmethystCrystal ||
            b === BlockId.Sculk ||
            b === BlockId.SculkCatalyst;
          const tr = hasGlowTint ? 1.35 : 1;
          const tg = hasGlowTint ? 1.32 : 1;
          const tb = hasGlowTint ? 1.45 : 1;

          const isExposed = (nb: BlockType): boolean => {
            if (nb === BlockId.Air) return true;
            if ((b === BlockId.Glass && nb === BlockId.Glass) || (b === BlockId.Ice && nb === BlockId.Ice)) {
              return false;
            }
            return BLOCK_DEFS[nb].transparent;
          };

          if (isExposed(getFast(wx, y + 1, wz, lx, lz + 0))) {
            pushQuadFlat(targetBuf, wx, y + 1, wz + 1, wx + 1, y + 1, wz + 1, wx + 1, y + 1, wz, wx, y + 1, wz, 0, 1, 0, tiles.top, 1.0, tr, tg, tb);
          }
          if (y > 0 && isExposed(getFast(wx, y - 1, wz, lx, lz))) {
            pushQuadFlat(targetBuf, wx, y, wz, wx + 1, y, wz, wx + 1, y, wz + 1, wx, y, wz + 1, 0, -1, 0, tiles.bottom, 0.62, tr, tg, tb);
          }
          if (isExposed(getFast(wx, y, wz + 1, lx, lz + 1))) {
            pushQuadFlat(targetBuf, wx, y, wz + 1, wx + 1, y, wz + 1, wx + 1, y + 1, wz + 1, wx, y + 1, wz + 1, 0, 0, 1, tiles.side, 0.86, tr, tg, tb);
          }
          if (isExposed(getFast(wx, y, wz - 1, lx, lz - 1))) {
            pushQuadFlat(targetBuf, wx + 1, y, wz, wx, y, wz, wx, y + 1, wz, wx + 1, y + 1, wz, 0, 0, -1, tiles.side, 0.86, tr, tg, tb);
          }
          if (isExposed(getFast(wx + 1, y, wz, lx + 1, lz))) {
            pushQuadFlat(targetBuf, wx + 1, y, wz + 1, wx + 1, y, wz, wx + 1, y + 1, wz, wx + 1, y + 1, wz + 1, 1, 0, 0, tiles.side, 0.76, tr, tg, tb);
          }
          if (isExposed(getFast(wx - 1, y, wz, lx - 1, lz))) {
            pushQuadFlat(targetBuf, wx, y, wz, wx, y, wz + 1, wx, y + 1, wz + 1, wx, y + 1, wz, -1, 0, 0, tiles.side, 0.76, tr, tg, tb);
          }
        }
      }
    }

    const group = new THREE.Group();
    let opaqueMesh: THREE.Mesh | null = null;
    let cutoutMesh: THREE.Mesh | null = null;
    let staticCutoutMesh: THREE.Mesh | null = null;
    let waterMesh: THREE.Mesh | null = null;

    const opaqueGeo = buildGeometry(opaqueBuf);
    if (opaqueGeo) {
      opaqueMesh = new THREE.Mesh(opaqueGeo, opaqueMat);
      opaqueMesh.castShadow = true;
      opaqueMesh.receiveShadow = true;
      group.add(opaqueMesh);
    }

    const cutoutGeo = buildGeometry(cutoutBuf);
    if (cutoutGeo) {
      cutoutMesh = new THREE.Mesh(cutoutGeo, cutoutMat);
      cutoutMesh.receiveShadow = true;
      group.add(cutoutMesh);
    }

    const staticCutoutGeo = buildGeometry(staticCutoutBuf);
    if (staticCutoutGeo) {
      staticCutoutMesh = new THREE.Mesh(staticCutoutGeo, staticCutoutMat);
      staticCutoutMesh.castShadow = false;
      staticCutoutMesh.receiveShadow = true;
      group.add(staticCutoutMesh);
    }

    const waterGeo = buildGeometry(waterBuf);
    if (waterGeo) {
      waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.renderOrder = 2;
      group.add(waterMesh);
    }

    return { cx, cz, group, opaqueMesh, cutoutMesh, staticCutoutMesh, waterMesh };
  }

  public getSpawnPosition(): { x: number; y: number; z: number } {
    if (this.worldType === 'aether') {
      const col = getAetherColumn(0, 0, this.seed);
      return { x: 0.5, y: (col.solid ? col.topY : 38) + 2.5, z: 0.5 };
    }
    if (this.worldType === 'flat') {
      return { x: 0.5, y: SEA_LEVEL + 2.5, z: 0.5 };
    }
    const { height } = getTerrainHeight(0, 0, this.seed, this.fantasyMode, this.worldType);
    return { x: 0.5, y: Math.max(SEA_LEVEL + 2, height + 2.5), z: 0.5 };
  }

  public isSubmergedAt(x: number, y: number, z: number): boolean {
    return BLOCK_DEFS[this.getBlock(x, y, z)].liquid;
  }

  public isSolidAt(x: number, y: number, z: number): boolean {
    return BLOCK_DEFS[this.getBlock(x, y, z)].solid;
  }

  public raycast(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist = 6.0,
  ): { hit: [number, number, number]; prev: [number, number, number]; block: BlockType } | null {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dir.x >= 0 ? 1 : -1;
    const stepY = dir.y >= 0 ? 1 : -1;
    const stepZ = dir.z >= 0 ? 1 : -1;

    const tDeltaX = dir.x === 0 ? 1e9 : Math.abs(1 / dir.x);
    const tDeltaY = dir.y === 0 ? 1e9 : Math.abs(1 / dir.y);
    const tDeltaZ = dir.z === 0 ? 1e9 : Math.abs(1 / dir.z);

    let tMaxX = dir.x === 0 ? 1e9 : ((dir.x > 0 ? x + 1 - origin.x : origin.x - x) * tDeltaX);
    let tMaxY = dir.y === 0 ? 1e9 : ((dir.y > 0 ? y + 1 - origin.y : origin.y - y) * tDeltaY);
    let tMaxZ = dir.z === 0 ? 1e9 : ((dir.z > 0 ? z + 1 - origin.z : origin.z - z) * tDeltaZ);

    let prevX = x;
    let prevY = y;
    let prevZ = z;
    let dist = 0;

    while (dist <= maxDist) {
      const b = this.getBlock(x, y, z);
      if (b !== BlockId.Air && b !== BlockId.Water) {
        return { hit: [x, y, z], prev: [prevX, prevY, prevZ], block: b };
      }

      prevX = x;
      prevY = y;
      prevZ = z;

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          dist = tMaxX;
          x += stepX;
          tMaxX += tDeltaX;
        } else {
          dist = tMaxZ;
          z += stepZ;
          tMaxZ += tDeltaZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          dist = tMaxY;
          y += stepY;
          tMaxY += tDeltaY;
        } else {
          dist = tMaxZ;
          z += stepZ;
          tMaxZ += tDeltaZ;
        }
      }
    }

    return null;
  }
}
