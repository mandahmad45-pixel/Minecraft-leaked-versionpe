import * as THREE from 'three';
import { getTerrainHeight, hash2D, hash3D, isCaveAt } from './noise.ts';
import { BLOCK_TILES, getTileUV } from './textures.ts';
import {
  BLOCK_DEFS,
  BlockId,
  CHUNK_HEIGHT,
  CHUNK_SIZE,
  SEA_LEVEL,
  type BlockType,
} from './types.ts';

interface MeshBuffers {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

function createBuffers(): MeshBuffers {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

function pushQuad(
  buf: MeshBuffers,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  normal: [number, number, number],
  tileIdx: number,
  shade: number,
  tint: [number, number, number] = [1, 1, 1],
) {
  const baseIdx = buf.positions.length / 3;
  const { u0, v0, u1, v1 } = getTileUV(tileIdx);

  buf.positions.push(
    p0[0], p0[1], p0[2],
    p1[0], p1[1], p1[2],
    p2[0], p2[1], p2[2],
    p3[0], p3[1], p3[2],
  );
  for (let i = 0; i < 4; i++) {
    buf.normals.push(normal[0], normal[1], normal[2]);
    buf.colors.push(shade * tint[0], shade * tint[1], shade * tint[2]);
  }
  buf.uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
  buf.indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
}

function buildGeometry(buf: MeshBuffers): THREE.BufferGeometry | null {
  if (buf.positions.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.colors, 3));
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
  waterMesh: THREE.Mesh | null;
}

export class VoxelWorld {
  public seed: number;
  public fantasyMode: boolean;
  private chunks = new Map<string, Uint8Array>();
  private overrides = new Map<string, BlockType>();

  constructor(seed: number, fantasyMode = false) {
    this.seed = seed;
    this.fantasyMode = fantasyMode;
  }

  public setFantasyMode(enabled: boolean) {
    if (this.fantasyMode === enabled) return;
    this.fantasyMode = enabled;
    // Clear cached terrain chunks so biomes/floating islands regenerate with fantasy features while keeping player block edits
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

    // Pass 1: Biomes, Terrain, Caves, Ores, Ocean Reefs, Kelp & Flora
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = baseX + lx;
        const wz = baseZ + lz;
        const { height, biome } = getTerrainHeight(wx, wz, this.seed, this.fantasyMode);

        setLocal(lx, 0, lz, BlockId.Bedrock);

        // Underground stone + ores + caves
        for (let y = 1; y < height - 3; y++) {
          if (height > SEA_LEVEL + 2 && y < height - 4 && isCaveAt(wx, y, wz, this.seed)) {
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
            setLocal(lx, y, lz, BlockId.Deepslate);
          }
          const sculkRoll = hash2D(wx, wz, this.seed + 7717);
          setLocal(lx, height, lz, sculkRoll > 0.38 ? BlockId.Sculk : BlockId.Deepslate);
          if (sculkRoll > 0.94) {
            setLocal(lx, height + 1, lz, BlockId.Sculk);
            setLocal(lx, height + 2, lz, BlockId.SeaLantern);
          } else if (sculkRoll > 0.87) {
            setLocal(lx, height + 1, lz, BlockId.GlowMushroom);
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
      }
    }

    // Pass 2: Cross-chunk Biome Trees (Giant Jungle, Slanted Acacia, Dark Oak, Palm, Mega Oak, Birch, Cherry, Spruce, Swamp Willow, Mystic!)
    for (let wx = baseX - 3; wx < baseX + CHUNK_SIZE + 3; wx++) {
      for (let wz = baseZ - 3; wz < baseZ + CHUNK_SIZE + 3; wz++) {
        if (Math.abs(wx) < 3 && Math.abs(wz) < 3) continue;
        const { height, biome } = getTerrainHeight(wx, wz, this.seed, this.fantasyMode);
        if (height <= SEA_LEVEL) continue;
        if (biome === 'mountains' && height >= 42) continue;
        if (biome === 'deep_dark' || biome === 'badlands') continue;

        let treeChance = 0;
        if (biome === 'jungle') treeChance = 0.934;
        else if (biome === 'forest') treeChance = 0.938;
        else if (biome === 'plains') treeChance = 0.974;
        else if (biome === 'savanna') treeChance = 0.968;
        else if (biome === 'swamp') treeChance = 0.952;
        else if (biome === 'mountains') treeChance = 0.960;
        else if (biome === 'snowy_taiga') treeChance = 0.948;
        else if (biome === 'fantasy_grove') treeChance = 0.946;
        else if (biome === 'beach') treeChance = 0.985;
        else continue;

        const treeRoll = hash2D(wx, wz, this.seed + 887);
        if (treeRoll <= treeChance) continue;

        if (biome === 'beach') {
          // Leaning Tropical Beach Palm Tree
          const palmH = 5 + Math.floor(hash2D(wx, wz, this.seed + 911) * 2);
          const leanX = hash2D(wx, wz, this.seed + 921) > 0.5 ? 1 : -1;
          for (let ty = 1; ty <= palmH; ty++) {
            const ox = ty >= 4 ? leanX : 0;
            setLocal(wx + ox - baseX, height + ty, wz - baseZ, BlockId.JungleLog);
          }
          const topX = wx + leanX - baseX;
          const topY = height + palmH;
          const topZ = wz - baseZ;
          for (let d = -2; d <= 2; d++) {
            setLocal(topX + d, topY + 1, topZ, BlockId.JungleLeaves);
            setLocal(topX, topY + 1, topZ + d, BlockId.JungleLeaves);
          }
          setLocal(topX - 2, topY, topZ, BlockId.JungleLeaves);
          setLocal(topX + 2, topY, topZ, BlockId.JungleLeaves);
          setLocal(topX, topY, topZ - 2, BlockId.JungleLeaves);
          setLocal(topX, topY, topZ + 2, BlockId.JungleLeaves);
        } else if (biome === 'savanna') {
          // Slanted Acacia Tree with wide flat umbrella canopy
          const trunkH = 4 + Math.floor(hash2D(wx, wz, this.seed + 911) * 2);
          const shiftX = hash2D(wx, wz, this.seed + 933) > 0.5 ? 1 : -1;
          for (let ty = 1; ty <= trunkH; ty++) {
            const ox = ty >= 3 ? shiftX : 0;
            setLocal(wx + ox - baseX, height + ty, wz - baseZ, BlockId.AcaciaLog);
          }
          const cxTop = wx + shiftX - baseX;
          const czTop = wz - baseZ;
          for (let dx = -3; dx <= 3; dx++) {
            for (let dz = -3; dz <= 3; dz++) {
              if (Math.abs(dx) + Math.abs(dz) > 4) continue;
              const lx = cxTop + dx;
              const lz = czTop + dz;
              if (getLocal(lx, height + trunkH + 1, lz) === BlockId.Air) {
                setLocal(lx, height + trunkH + 1, lz, BlockId.AcaciaLeaves);
              }
            }
          }
          for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
              setLocal(cxTop + dx, height + trunkH + 2, czTop + dz, BlockId.AcaciaLeaves);
            }
          }
        } else if (biome === 'jungle') {
          // Tall Rainforest Giant Jungle Tree + Hanging Vines
          const isGiant = hash2D(wx, wz, this.seed + 941) > 0.45;
          const trunkH = (isGiant ? 8 : 5) + Math.floor(hash2D(wx, wz, this.seed + 911) * 4);
          for (let ty = 1; ty <= trunkH; ty++) {
            setLocal(wx - baseX, height + ty, wz - baseZ, BlockId.JungleLog);
            if (isGiant) {
              setLocal(wx + 1 - baseX, height + ty, wz - baseZ, BlockId.JungleLog);
              setLocal(wx - baseX, height + ty, wz + 1 - baseZ, BlockId.JungleLog);
              setLocal(wx + 1 - baseX, height + ty, wz + 1 - baseZ, BlockId.JungleLog);
            }
          }
          const radMax = isGiant ? 3 : 2;
          for (let dy = trunkH - 1; dy <= trunkH + 1; dy++) {
            const rad = dy === trunkH + 1 ? 1 : radMax;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (Math.abs(dx) === radMax && Math.abs(dz) === radMax) continue;
                const lx = wx + dx - baseX;
                const lz = wz + dz - baseZ;
                if (getLocal(lx, height + dy, lz) === BlockId.Air) {
                  setLocal(lx, height + dy, lz, BlockId.JungleLeaves);
                }
                if (dy === trunkH - 1 && (Math.abs(dx) === radMax || Math.abs(dz) === radMax)) {
                  if (hash2D(wx + dx, wz + dz, this.seed + 997) > 0.48) {
                    setLocal(lx, height + dy - 1, lz, BlockId.Vines);
                    if (getLocal(lx, height + dy - 2, lz) === BlockId.Air) {
                      setLocal(lx, height + dy - 2, lz, BlockId.Vines);
                    }
                  }
                }
              }
            }
          }
        } else if (biome === 'snowy_taiga' || biome === 'mountains') {
          // Tall Alpine Spruce Pine Tree
          const trunkH = 5 + Math.floor(hash2D(wx, wz, this.seed + 911) * 4);
          for (let ty = 1; ty <= trunkH; ty++) {
            setLocal(wx - baseX, height + ty, wz - baseZ, BlockId.SpruceLog);
          }
          for (let dy = 2; dy <= trunkH + 1; dy++) {
            const rad = dy === trunkH + 1 ? 0 : dy % 2 === 0 ? 2 : 1;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (dx === 0 && dz === 0 && dy <= trunkH) continue;
                if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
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
          const isDarkOak = biome === 'forest' && styleRoll < 0.22;
          const isBirch = biome === 'forest' && styleRoll >= 0.45 && styleRoll <= 0.72;
          const isCherry = (biome === 'plains' || biome === 'forest' || biome === 'fantasy_grove') && styleRoll > 0.76;
          const isSwamp = biome === 'swamp';
          const isMystic = biome === 'fantasy_grove' && !isCherry;
          const isMegaOak = biome === 'forest' && styleRoll >= 0.22 && styleRoll < 0.45;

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
          const trunkH = (isMegaOak || isDarkOak ? 6 : 4) + Math.floor(hash2D(wx, wz, this.seed + 911) * 2);

          for (let ty = 1; ty <= trunkH; ty++) {
            setLocal(wx - baseX, height + ty, wz - baseZ, logId);
            if (isDarkOak) {
              setLocal(wx + 1 - baseX, height + ty, wz - baseZ, logId);
              setLocal(wx - baseX, height + ty, wz + 1 - baseZ, logId);
              setLocal(wx + 1 - baseX, height + ty, wz + 1 - baseZ, logId);
            }
          }
          for (let dy = trunkH - 1; dy <= trunkH + 1; dy++) {
            const rad = dy === trunkH + 1 ? 1 : isDarkOak ? 3 : 2;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (!isDarkOak && dx === 0 && dz === 0 && dy <= trunkH) continue;
                if (Math.abs(dx) === rad && Math.abs(dz) === rad && dy === trunkH) continue;
                const lx = wx + dx - baseX;
                const lz = wz + dz - baseZ;
                if (getLocal(lx, height + dy, lz) === BlockId.Air) {
                  setLocal(lx, height + dy, lz, leafId);
                }
                if (isSwamp && dy === trunkH - 1 && (Math.abs(dx) === 2 || Math.abs(dz) === 2)) {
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
          }
        }
      }
    }

    // Pass 3: Sunken Ocean Ruins
    const ruinRoll = hash2D(cx, cz, this.seed + 1553);
    if (ruinRoll > 0.78) {
      const rx = baseX + 8;
      const rz = baseZ + 8;
      const centerT = getTerrainHeight(rx, rz, this.seed, this.fantasyMode);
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

    // Pass 5: Apply player/server block edits
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = baseX + lx;
        const wz = baseZ + lz;
        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          const ov = this.overrides.get(this.blockKey(wx, y, wz));
          if (ov !== undefined) {
            setLocal(lx, y, lz, ov);
          }
        }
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

    const ov = this.overrides.get(this.blockKey(x, y, z));
    if (ov !== undefined) return ov;

    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(this.chunkKey(cx, cz));
    if (!chunk) {
      const { height } = getTerrainHeight(x, z, this.seed, this.fantasyMode);
      if (y === 0) return BlockId.Bedrock;
      if (y <= height) return BlockId.Stone;
      if (y <= SEA_LEVEL) return BlockId.Water;
      return BlockId.Air;
    }

    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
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
    const chunk = this.chunks.get(this.chunkKey(cx, cz));
    if (chunk) {
      const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      chunk[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] = blockId;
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
  ): ChunkRenderData {
    this.getChunk(cx, cz);

    const opaqueBuf = createBuffers();
    const cutoutBuf = createBuffers();
    const waterBuf = createBuffers();

    const baseX = cx * CHUNK_SIZE;
    const baseZ = cz * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = baseX + lx;
        const wz = baseZ + lz;
        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          const b = this.getBlock(wx, y, wz);
          if (b === BlockId.Air) continue;
          const def = BLOCK_DEFS[b];
          const tiles = BLOCK_TILES[b];

          if (b === BlockId.LilyPad) {
            const padY = this.getBlock(wx, y - 1, wz) === BlockId.Water ? y - 0.08 : y + 0.04;
            const pad = 0.08;
            pushQuad(
              cutoutBuf,
              [wx + pad, padY, wz + 1 - pad],
              [wx + 1 - pad, padY, wz + 1 - pad],
              [wx + 1 - pad, padY, wz + pad],
              [wx + pad, padY, wz + pad],
              [0, 1, 0],
              tiles.top,
              1.0,
            );
            continue;
          }

          if (def.crossPlant) {
            const tint: [number, number, number] =
              b === BlockId.SeaPickle || b === BlockId.Torch || b === BlockId.GlowMushroom
                ? [1.2, 1.2, 1.15]
                : [1, 1, 1];
            const pad = 0.12;
            pushQuad(
              cutoutBuf,
              [wx + pad, y, wz + pad],
              [wx + 1 - pad, y, wz + 1 - pad],
              [wx + 1 - pad, y + 1, wz + 1 - pad],
              [wx + pad, y + 1, wz + pad],
              [0.7, 0.7, 0],
              tiles.side,
              0.94,
              tint,
            );
            pushQuad(
              cutoutBuf,
              [wx + 1 - pad, y, wz + pad],
              [wx + pad, y, wz + 1 - pad],
              [wx + pad, y + 1, wz + 1 - pad],
              [wx + 1 - pad, y + 1, wz + pad],
              [-0.7, 0.7, 0],
              tiles.side,
              0.94,
              tint,
            );
            continue;
          }

          if (b === BlockId.Water) {
            const topNeighbor = this.getBlock(wx, y + 1, wz);
            const isSurface = topNeighbor === BlockId.Air;
            const topY = isSurface ? y + 0.88 : y + 1;

            if (topNeighbor === BlockId.Air) {
              pushQuad(
                waterBuf,
                [wx, topY, wz + 1],
                [wx + 1, topY, wz + 1],
                [wx + 1, topY, wz],
                [wx, topY, wz],
                [0, 1, 0],
                tiles.top,
                0.95,
              );
            }

            const checkWaterFace = (
              nx: number,
              ny: number,
              nz: number,
              p0: [number, number, number],
              p1: [number, number, number],
              p2: [number, number, number],
              p3: [number, number, number],
              norm: [number, number, number],
            ) => {
              if (this.getBlock(nx, ny, nz) === BlockId.Air) {
                pushQuad(waterBuf, p0, p1, p2, p3, norm, tiles.side, 0.82);
              }
            };

            checkWaterFace(wx, y, wz + 1, [wx, y, wz + 1], [wx + 1, y, wz + 1], [wx + 1, topY, wz + 1], [wx, topY, wz + 1], [0, 0, 1]);
            checkWaterFace(wx, y, wz - 1, [wx + 1, y, wz], [wx, y, wz], [wx, topY, wz], [wx + 1, topY, wz], [0, 0, -1]);
            checkWaterFace(wx + 1, y, wz, [wx + 1, y, wz + 1], [wx + 1, y, wz], [wx + 1, topY, wz], [wx + 1, topY, wz + 1], [1, 0, 0]);
            checkWaterFace(wx - 1, y, wz, [wx, y, wz], [wx, y, wz + 1], [wx, topY, wz + 1], [wx, topY, wz], [-1, 0, 0]);
            continue;
          }

          const isCutout =
            b === BlockId.Glass ||
            b === BlockId.OakLeaves ||
            b === BlockId.BirchLeaves ||
            b === BlockId.SpruceLeaves ||
            b === BlockId.CherryLeaves ||
            b === BlockId.AcaciaLeaves ||
            b === BlockId.JungleLeaves ||
            b === BlockId.DarkOakLeaves ||
            b === BlockId.MysticLeaves ||
            b === BlockId.Ice;
          const targetBuf = isCutout ? cutoutBuf : opaqueBuf;
          const tint: [number, number, number] =
            b === BlockId.SeaLantern ||
            b === BlockId.FairyLantern ||
            b === BlockId.AmethystCrystal ||
            b === BlockId.Sculk
              ? [1.2, 1.2, 1.25]
              : [1, 1, 1];

          const isExposed = (nx: number, ny: number, nz: number): boolean => {
            const nb = this.getBlock(nx, ny, nz);
            if (nb === BlockId.Air) return true;
            if ((b === BlockId.Glass && nb === BlockId.Glass) || (b === BlockId.Ice && nb === BlockId.Ice)) {
              return false;
            }
            return BLOCK_DEFS[nb].transparent;
          };

          if (isExposed(wx, y + 1, wz)) {
            pushQuad(targetBuf, [wx, y + 1, wz + 1], [wx + 1, y + 1, wz + 1], [wx + 1, y + 1, wz], [wx, y + 1, wz], [0, 1, 0], tiles.top, 1.0, tint);
          }
          if (y > 0 && isExposed(wx, y - 1, wz)) {
            pushQuad(targetBuf, [wx, y, wz], [wx + 1, y, wz], [wx + 1, y, wz + 1], [wx, y, wz + 1], [0, -1, 0], tiles.bottom, 0.62, tint);
          }
          if (isExposed(wx, y, wz + 1)) {
            pushQuad(targetBuf, [wx, y, wz + 1], [wx + 1, y, wz + 1], [wx + 1, y + 1, wz + 1], [wx, y + 1, wz + 1], [0, 0, 1], tiles.side, 0.86, tint);
          }
          if (isExposed(wx, y, wz - 1)) {
            pushQuad(targetBuf, [wx + 1, y, wz], [wx, y, wz], [wx, y + 1, wz], [wx + 1, y + 1, wz], [0, 0, -1], tiles.side, 0.86, tint);
          }
          if (isExposed(wx + 1, y, wz)) {
            pushQuad(targetBuf, [wx + 1, y, wz + 1], [wx + 1, y, wz], [wx + 1, y + 1, wz], [wx + 1, y + 1, wz + 1], [1, 0, 0], tiles.side, 0.76, tint);
          }
          if (isExposed(wx - 1, y, wz)) {
            pushQuad(targetBuf, [wx, y, wz], [wx, y, wz + 1], [wx, y + 1, wz + 1], [wx, y + 1, wz], [-1, 0, 0], tiles.side, 0.76, tint);
          }
        }
      }
    }

    const group = new THREE.Group();
    let opaqueMesh: THREE.Mesh | null = null;
    let cutoutMesh: THREE.Mesh | null = null;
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

    const waterGeo = buildGeometry(waterBuf);
    if (waterGeo) {
      waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.renderOrder = 2;
      group.add(waterMesh);
    }

    return { cx, cz, group, opaqueMesh, cutoutMesh, waterMesh };
  }

  public getSpawnPosition(): { x: number; y: number; z: number } {
    const { height } = getTerrainHeight(0, 0, this.seed, this.fantasyMode);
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
