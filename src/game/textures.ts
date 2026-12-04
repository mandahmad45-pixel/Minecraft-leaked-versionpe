import * as THREE from 'three';
import { BLOCK_DEFS, BlockId, PLACEABLE_BLOCKS, type BlockType } from './types.ts';

export const ATLAS_GRID = 11; // 11x11 = 121 tiles
export const TILE_PX = 16;

export interface TileMap {
  top: number;
  side: number;
  bottom: number;
}

export const TileIndex = {
  GrassTop: 0,
  GrassSide: 1,
  Dirt: 2,
  Stone: 3,
  Cobblestone: 4,
  Sand: 5,
  SandstoneTop: 6,
  SandstoneSide: 7,
  OakLogTop: 8,
  OakLogSide: 9,
  OakLeaves: 10,
  OakPlanks: 11,
  Glass: 12,
  Bedrock: 13,
  Water: 14,
  Prismarine: 15,
  SeaLantern: 16,
  BrainCoral: 17,
  TubeCoral: 18,
  FireCoral: 19,
  HornCoral: 20,
  BubbleCoral: 21,
  Kelp: 22,
  Seagrass: 23,
  CoralFanPink: 24,
  CoralFanBlue: 25,
  CoralFanOrange: 26,
  SeaPickle: 27,
  Torch: 28,
  SnowGrassTop: 29,
  SnowGrassSide: 30,
  Ice: 31,
  CactusTop: 32,
  CactusSide: 33,
  TallGrass: 34,
  Poppy: 35,
  Dandelion: 36,
  BirchLogTop: 37,
  BirchLogSide: 38,
  BirchLeaves: 39,
  SpruceLogTop: 40,
  SpruceLogSide: 41,
  SpruceLeaves: 42,
  CoalOre: 43,
  IronOre: 44,
  GoldOre: 45,
  DiamondOre: 46,
  CraftingTableTop: 47,
  CraftingTableSide: 48,
  Brick: 49,
  Bookshelf: 50,
  AmethystCrystal: 51,
  GlowMushroom: 52,
  MysticLeaves: 53,
  FairyLantern: 54,
  SwampGrassTop: 55,
  SwampGrassSide: 56,
  LilyPad: 57,
  Reeds: 58,
  MossyStone: 59,
  CherryLeaves: 60,
  Vines: 61,
  AcaciaLogTop: 62,
  AcaciaLogSide: 63,
  AcaciaLeaves: 64,
  RedSand: 65,
  Terracotta: 66,
  Sculk: 67,
  Deepslate: 68,
  JungleLogTop: 69,
  JungleLogSide: 70,
  JungleLeaves: 71,
  Bamboo: 72,
  DarkOakLogTop: 73,
  DarkOakLogSide: 74,
  DarkOakLeaves: 75,
  CaveCrystal: 76,
  SpawnEggCarp: 77,
  SpawnEggShark: 78,
  SpawnEggDolphin: 79,
  SpawnEggTurtle: 80,
  SpawnEggFrog: 81,
  SpawnEggWolf: 82,
  SpawnEggCow: 83,
  SpawnEggPig: 84,
  SpawnEggSheep: 85,
  SpawnEggDino: 86,
  SpawnEggBird: 87,
  SpawnEggWarden: 88,
  SpawnEggStalker: 89,
  AetherGrassTop: 90,
  AetherGrassSide: 91,
  AetherStone: 92,
  CloudBlock: 93,
  SpawnEggSculkHound: 94,
  SpawnEggSculkWraith: 95,
  SpawnEggSculkBrute: 96,
  SpawnEggAetherMoa: 97,
  SpawnEggSkyRay: 98,
  SpawnEggPhoenix: 99,
  SculkSensor: 100,
  SculkShrieker: 101,
  SculkCatalystTop: 102,
  SculkCatalystSide: 103,
  ReinforcedDeepslateTop: 104,
  ReinforcedDeepslateSide: 105,
  SculkTendril: 106,
  SpawnEggSculkLurker: 107,
  SpawnEggSculkTitan: 108,
} as const;

export const BLOCK_TILES: Record<BlockType, TileMap> = {
  [BlockId.Air]: { top: 0, side: 0, bottom: 0 },
  [BlockId.Grass]: { top: TileIndex.GrassTop, side: TileIndex.GrassSide, bottom: TileIndex.Dirt },
  [BlockId.Dirt]: { top: TileIndex.Dirt, side: TileIndex.Dirt, bottom: TileIndex.Dirt },
  [BlockId.Stone]: { top: TileIndex.Stone, side: TileIndex.Stone, bottom: TileIndex.Stone },
  [BlockId.Cobblestone]: { top: TileIndex.Cobblestone, side: TileIndex.Cobblestone, bottom: TileIndex.Cobblestone },
  [BlockId.Sand]: { top: TileIndex.Sand, side: TileIndex.Sand, bottom: TileIndex.Sand },
  [BlockId.Sandstone]: { top: TileIndex.SandstoneTop, side: TileIndex.SandstoneSide, bottom: TileIndex.SandstoneTop },
  [BlockId.OakLog]: { top: TileIndex.OakLogTop, side: TileIndex.OakLogSide, bottom: TileIndex.OakLogTop },
  [BlockId.OakLeaves]: { top: TileIndex.OakLeaves, side: TileIndex.OakLeaves, bottom: TileIndex.OakLeaves },
  [BlockId.OakPlanks]: { top: TileIndex.OakPlanks, side: TileIndex.OakPlanks, bottom: TileIndex.OakPlanks },
  [BlockId.Glass]: { top: TileIndex.Glass, side: TileIndex.Glass, bottom: TileIndex.Glass },
  [BlockId.Bedrock]: { top: TileIndex.Bedrock, side: TileIndex.Bedrock, bottom: TileIndex.Bedrock },
  [BlockId.Water]: { top: TileIndex.Water, side: TileIndex.Water, bottom: TileIndex.Water },
  [BlockId.BrainCoral]: { top: TileIndex.BrainCoral, side: TileIndex.BrainCoral, bottom: TileIndex.BrainCoral },
  [BlockId.TubeCoral]: { top: TileIndex.TubeCoral, side: TileIndex.TubeCoral, bottom: TileIndex.TubeCoral },
  [BlockId.FireCoral]: { top: TileIndex.FireCoral, side: TileIndex.FireCoral, bottom: TileIndex.FireCoral },
  [BlockId.HornCoral]: { top: TileIndex.HornCoral, side: TileIndex.HornCoral, bottom: TileIndex.HornCoral },
  [BlockId.BubbleCoral]: { top: TileIndex.BubbleCoral, side: TileIndex.BubbleCoral, bottom: TileIndex.BubbleCoral },
  [BlockId.Kelp]: { top: TileIndex.Kelp, side: TileIndex.Kelp, bottom: TileIndex.Kelp },
  [BlockId.Seagrass]: { top: TileIndex.Seagrass, side: TileIndex.Seagrass, bottom: TileIndex.Seagrass },
  [BlockId.CoralFanPink]: { top: TileIndex.CoralFanPink, side: TileIndex.CoralFanPink, bottom: TileIndex.CoralFanPink },
  [BlockId.CoralFanBlue]: { top: TileIndex.CoralFanBlue, side: TileIndex.CoralFanBlue, bottom: TileIndex.CoralFanBlue },
  [BlockId.CoralFanOrange]: { top: TileIndex.CoralFanOrange, side: TileIndex.CoralFanOrange, bottom: TileIndex.CoralFanOrange },
  [BlockId.SeaPickle]: { top: TileIndex.SeaPickle, side: TileIndex.SeaPickle, bottom: TileIndex.SeaPickle },
  [BlockId.Prismarine]: { top: TileIndex.Prismarine, side: TileIndex.Prismarine, bottom: TileIndex.Prismarine },
  [BlockId.SeaLantern]: { top: TileIndex.SeaLantern, side: TileIndex.SeaLantern, bottom: TileIndex.SeaLantern },
  [BlockId.Torch]: { top: TileIndex.Torch, side: TileIndex.Torch, bottom: TileIndex.Torch },
  [BlockId.SnowGrass]: { top: TileIndex.SnowGrassTop, side: TileIndex.SnowGrassSide, bottom: TileIndex.Dirt },
  [BlockId.Ice]: { top: TileIndex.Ice, side: TileIndex.Ice, bottom: TileIndex.Ice },
  [BlockId.Cactus]: { top: TileIndex.CactusTop, side: TileIndex.CactusSide, bottom: TileIndex.CactusTop },
  [BlockId.TallGrass]: { top: TileIndex.TallGrass, side: TileIndex.TallGrass, bottom: TileIndex.TallGrass },
  [BlockId.Poppy]: { top: TileIndex.Poppy, side: TileIndex.Poppy, bottom: TileIndex.Poppy },
  [BlockId.Dandelion]: { top: TileIndex.Dandelion, side: TileIndex.Dandelion, bottom: TileIndex.Dandelion },
  [BlockId.BirchLog]: { top: TileIndex.BirchLogTop, side: TileIndex.BirchLogSide, bottom: TileIndex.BirchLogTop },
  [BlockId.BirchLeaves]: { top: TileIndex.BirchLeaves, side: TileIndex.BirchLeaves, bottom: TileIndex.BirchLeaves },
  [BlockId.SpruceLog]: { top: TileIndex.SpruceLogTop, side: TileIndex.SpruceLogSide, bottom: TileIndex.SpruceLogTop },
  [BlockId.SpruceLeaves]: { top: TileIndex.SpruceLeaves, side: TileIndex.SpruceLeaves, bottom: TileIndex.SpruceLeaves },
  [BlockId.CoalOre]: { top: TileIndex.CoalOre, side: TileIndex.CoalOre, bottom: TileIndex.CoalOre },
  [BlockId.IronOre]: { top: TileIndex.IronOre, side: TileIndex.IronOre, bottom: TileIndex.IronOre },
  [BlockId.GoldOre]: { top: TileIndex.GoldOre, side: TileIndex.GoldOre, bottom: TileIndex.GoldOre },
  [BlockId.DiamondOre]: { top: TileIndex.DiamondOre, side: TileIndex.DiamondOre, bottom: TileIndex.DiamondOre },
  [BlockId.CraftingTable]: { top: TileIndex.CraftingTableTop, side: TileIndex.CraftingTableSide, bottom: TileIndex.OakPlanks },
  [BlockId.Brick]: { top: TileIndex.Brick, side: TileIndex.Brick, bottom: TileIndex.Brick },
  [BlockId.Bookshelf]: { top: TileIndex.OakPlanks, side: TileIndex.Bookshelf, bottom: TileIndex.OakPlanks },
  [BlockId.AmethystCrystal]: { top: TileIndex.AmethystCrystal, side: TileIndex.AmethystCrystal, bottom: TileIndex.AmethystCrystal },
  [BlockId.GlowMushroom]: { top: TileIndex.GlowMushroom, side: TileIndex.GlowMushroom, bottom: TileIndex.GlowMushroom },
  [BlockId.MysticLeaves]: { top: TileIndex.MysticLeaves, side: TileIndex.MysticLeaves, bottom: TileIndex.MysticLeaves },
  [BlockId.FairyLantern]: { top: TileIndex.FairyLantern, side: TileIndex.FairyLantern, bottom: TileIndex.FairyLantern },
  [BlockId.SwampGrass]: { top: TileIndex.SwampGrassTop, side: TileIndex.SwampGrassSide, bottom: TileIndex.Dirt },
  [BlockId.LilyPad]: { top: TileIndex.LilyPad, side: TileIndex.LilyPad, bottom: TileIndex.LilyPad },
  [BlockId.Reeds]: { top: TileIndex.Reeds, side: TileIndex.Reeds, bottom: TileIndex.Reeds },
  [BlockId.MossyStone]: { top: TileIndex.MossyStone, side: TileIndex.MossyStone, bottom: TileIndex.MossyStone },
  [BlockId.CherryLeaves]: { top: TileIndex.CherryLeaves, side: TileIndex.CherryLeaves, bottom: TileIndex.CherryLeaves },
  [BlockId.Vines]: { top: TileIndex.Vines, side: TileIndex.Vines, bottom: TileIndex.Vines },
  [BlockId.SnowBlock]: { top: TileIndex.SnowGrassTop, side: TileIndex.SnowGrassTop, bottom: TileIndex.SnowGrassTop },
  [BlockId.AcaciaLog]: { top: TileIndex.AcaciaLogTop, side: TileIndex.AcaciaLogSide, bottom: TileIndex.AcaciaLogTop },
  [BlockId.AcaciaLeaves]: { top: TileIndex.AcaciaLeaves, side: TileIndex.AcaciaLeaves, bottom: TileIndex.AcaciaLeaves },
  [BlockId.RedSand]: { top: TileIndex.RedSand, side: TileIndex.RedSand, bottom: TileIndex.RedSand },
  [BlockId.Terracotta]: { top: TileIndex.Terracotta, side: TileIndex.Terracotta, bottom: TileIndex.Terracotta },
  [BlockId.Sculk]: { top: TileIndex.Sculk, side: TileIndex.Sculk, bottom: TileIndex.Sculk },
  [BlockId.Deepslate]: { top: TileIndex.Deepslate, side: TileIndex.Deepslate, bottom: TileIndex.Deepslate },
  [BlockId.JungleLog]: { top: TileIndex.JungleLogTop, side: TileIndex.JungleLogSide, bottom: TileIndex.JungleLogTop },
  [BlockId.JungleLeaves]: { top: TileIndex.JungleLeaves, side: TileIndex.JungleLeaves, bottom: TileIndex.JungleLeaves },
  [BlockId.Bamboo]: { top: TileIndex.Bamboo, side: TileIndex.Bamboo, bottom: TileIndex.Bamboo },
  [BlockId.DarkOakLog]: { top: TileIndex.DarkOakLogTop, side: TileIndex.DarkOakLogSide, bottom: TileIndex.DarkOakLogTop },
  [BlockId.DarkOakLeaves]: { top: TileIndex.DarkOakLeaves, side: TileIndex.DarkOakLeaves, bottom: TileIndex.DarkOakLeaves },
  [BlockId.CaveCrystal]: { top: TileIndex.CaveCrystal, side: TileIndex.CaveCrystal, bottom: TileIndex.CaveCrystal },
  [BlockId.SpawnEggCarp]: { top: TileIndex.SpawnEggCarp, side: TileIndex.SpawnEggCarp, bottom: TileIndex.SpawnEggCarp },
  [BlockId.SpawnEggShark]: { top: TileIndex.SpawnEggShark, side: TileIndex.SpawnEggShark, bottom: TileIndex.SpawnEggShark },
  [BlockId.SpawnEggDolphin]: { top: TileIndex.SpawnEggDolphin, side: TileIndex.SpawnEggDolphin, bottom: TileIndex.SpawnEggDolphin },
  [BlockId.SpawnEggTurtle]: { top: TileIndex.SpawnEggTurtle, side: TileIndex.SpawnEggTurtle, bottom: TileIndex.SpawnEggTurtle },
  [BlockId.SpawnEggFrog]: { top: TileIndex.SpawnEggFrog, side: TileIndex.SpawnEggFrog, bottom: TileIndex.SpawnEggFrog },
  [BlockId.SpawnEggWolf]: { top: TileIndex.SpawnEggWolf, side: TileIndex.SpawnEggWolf, bottom: TileIndex.SpawnEggWolf },
  [BlockId.SpawnEggCow]: { top: TileIndex.SpawnEggCow, side: TileIndex.SpawnEggCow, bottom: TileIndex.SpawnEggCow },
  [BlockId.SpawnEggPig]: { top: TileIndex.SpawnEggPig, side: TileIndex.SpawnEggPig, bottom: TileIndex.SpawnEggPig },
  [BlockId.SpawnEggSheep]: { top: TileIndex.SpawnEggSheep, side: TileIndex.SpawnEggSheep, bottom: TileIndex.SpawnEggSheep },
  [BlockId.SpawnEggDino]: { top: TileIndex.SpawnEggDino, side: TileIndex.SpawnEggDino, bottom: TileIndex.SpawnEggDino },
  [BlockId.SpawnEggBird]: { top: TileIndex.SpawnEggBird, side: TileIndex.SpawnEggBird, bottom: TileIndex.SpawnEggBird },
  [BlockId.SpawnEggWarden]: { top: TileIndex.SpawnEggWarden, side: TileIndex.SpawnEggWarden, bottom: TileIndex.SpawnEggWarden },
  [BlockId.SpawnEggStalker]: { top: TileIndex.SpawnEggStalker, side: TileIndex.SpawnEggStalker, bottom: TileIndex.SpawnEggStalker },
  [BlockId.AetherGrass]: { top: TileIndex.AetherGrassTop, side: TileIndex.AetherGrassSide, bottom: TileIndex.Dirt },
  [BlockId.AetherStone]: { top: TileIndex.AetherStone, side: TileIndex.AetherStone, bottom: TileIndex.AetherStone },
  [BlockId.CloudBlock]: { top: TileIndex.CloudBlock, side: TileIndex.CloudBlock, bottom: TileIndex.CloudBlock },
  [BlockId.SpawnEggSculkHound]: { top: TileIndex.SpawnEggSculkHound, side: TileIndex.SpawnEggSculkHound, bottom: TileIndex.SpawnEggSculkHound },
  [BlockId.SpawnEggSculkWraith]: { top: TileIndex.SpawnEggSculkWraith, side: TileIndex.SpawnEggSculkWraith, bottom: TileIndex.SpawnEggSculkWraith },
  [BlockId.SpawnEggSculkBrute]: { top: TileIndex.SpawnEggSculkBrute, side: TileIndex.SpawnEggSculkBrute, bottom: TileIndex.SpawnEggSculkBrute },
  [BlockId.SpawnEggAetherMoa]: { top: TileIndex.SpawnEggAetherMoa, side: TileIndex.SpawnEggAetherMoa, bottom: TileIndex.SpawnEggAetherMoa },
  [BlockId.SpawnEggSkyRay]: { top: TileIndex.SpawnEggSkyRay, side: TileIndex.SpawnEggSkyRay, bottom: TileIndex.SpawnEggSkyRay },
  [BlockId.SpawnEggPhoenix]: { top: TileIndex.SpawnEggPhoenix, side: TileIndex.SpawnEggPhoenix, bottom: TileIndex.SpawnEggPhoenix },
  [BlockId.SculkSensor]: { top: TileIndex.SculkSensor, side: TileIndex.SculkSensor, bottom: TileIndex.SculkSensor },
  [BlockId.SculkShrieker]: { top: TileIndex.SculkShrieker, side: TileIndex.SculkShrieker, bottom: TileIndex.SculkShrieker },
  [BlockId.SculkCatalyst]: { top: TileIndex.SculkCatalystTop, side: TileIndex.SculkCatalystSide, bottom: TileIndex.Sculk },
  [BlockId.ReinforcedDeepslate]: { top: TileIndex.ReinforcedDeepslateTop, side: TileIndex.ReinforcedDeepslateSide, bottom: TileIndex.ReinforcedDeepslateTop },
  [BlockId.SculkTendril]: { top: TileIndex.SculkTendril, side: TileIndex.SculkTendril, bottom: TileIndex.SculkTendril },
  [BlockId.SpawnEggSculkLurker]: { top: TileIndex.SpawnEggSculkLurker, side: TileIndex.SpawnEggSculkLurker, bottom: TileIndex.SpawnEggSculkLurker },
  [BlockId.SpawnEggSculkTitan]: { top: TileIndex.SpawnEggSculkTitan, side: TileIndex.SpawnEggSculkTitan, bottom: TileIndex.SpawnEggSculkTitan },
};

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

function drawNoiseTile(
  ctx: CanvasRenderingContext2D,
  tileIdx: number,
  palette: string[],
  seed: number,
) {
  const ox = (tileIdx % ATLAS_GRID) * TILE_PX;
  const oy = Math.floor(tileIdx / ATLAS_GRID) * TILE_PX;
  const rand = seededRand(seed);
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const c = palette[Math.floor(rand() * palette.length)];
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function px(ctx: CanvasRenderingContext2D, tileIdx: number, x: number, y: number, color: string, w = 1, h = 1) {
  const ox = (tileIdx % ATLAS_GRID) * TILE_PX;
  const oy = Math.floor(tileIdx / ATLAS_GRID) * TILE_PX;
  ctx.fillStyle = color;
  ctx.fillRect(ox + x, oy + y, w, h);
}

function drawOre(ctx: CanvasRenderingContext2D, tileIdx: number, color1: string, color2: string, seed: number) {
  drawNoiseTile(ctx, tileIdx, ['#7e7e7e', '#757575', '#8a8a8a', '#6d6d6d'], seed);
  const spots: [number, number][] = [
    [3, 3], [4, 4], [10, 2], [11, 3], [6, 8], [7, 9], [12, 10], [11, 11], [3, 12], [4, 13],
  ];
  for (let i = 0; i < spots.length; i++) {
    const [sx, sy] = spots[i];
    px(ctx, tileIdx, sx, sy, i % 2 === 0 ? color1 : color2, 2, 2);
  }
}

function drawSpawnEgg(
  ctx: CanvasRenderingContext2D,
  tileIdx: number,
  base: string,
  shade: string,
  spot: string,
  outline = '#18181b',
) {
  const rows: Array<[number, number]> = [
    [6, 10], // y=2
    [5, 11], // y=3
    [4, 12], // y=4
    [4, 12], // y=5
    [3, 13], // y=6
    [3, 13], // y=7
    [3, 13], // y=8
    [3, 13], // y=9
    [3, 13], // y=10
    [4, 12], // y=11
    [4, 12], // y=12
    [5, 11], // y=13
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = i + 2;
    const [x0, x1] = rows[i];
    px(ctx, tileIdx, x0 - 1, y, outline, x1 - x0 + 2, 1);
  }
  px(ctx, tileIdx, 6, 1, outline, 4, 1);
  px(ctx, tileIdx, 5, 14, outline, 6, 1);
  for (let i = 0; i < rows.length; i++) {
    const y = i + 2;
    const [x0, x1] = rows[i];
    px(ctx, tileIdx, x0, y, base, x1 - x0, 1);
    px(ctx, tileIdx, x1 - 2, y, shade, 2, 1);
  }
  px(ctx, tileIdx, 5, 13, shade, 6, 1);
  px(ctx, tileIdx, 5, 4, spot, 2, 2);
  px(ctx, tileIdx, 9, 6, spot, 2, 2);
  px(ctx, tileIdx, 4, 8, spot, 2, 2);
  px(ctx, tileIdx, 8, 10, spot, 3, 2);
  px(ctx, tileIdx, 6, 3, '#ffffff', 1, 2);
}

export function createAtlasCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_GRID * TILE_PX;
  canvas.height = ATLAS_GRID * TILE_PX;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 0: GrassTop
  drawNoiseTile(ctx, TileIndex.GrassTop, ['#5ea832', '#64b236', '#549a2b', '#6dc03c', '#4d8e27'], 101);

  // 1: GrassSide
  drawNoiseTile(ctx, TileIndex.GrassSide, ['#79553a', '#6b4a32', '#866043', '#5c3f2a'], 102);
  const randGS = seededRand(103);
  for (let x = 0; x < 16; x++) {
    const drop = 2 + Math.floor(randGS() * 3);
    for (let y = 0; y < drop; y++) {
      px(ctx, TileIndex.GrassSide, x, y, randGS() > 0.4 ? '#5ea832' : '#4d8e27');
    }
  }

  // 2: Dirt
  drawNoiseTile(ctx, TileIndex.Dirt, ['#79553a', '#6b4a32', '#866043', '#5c3f2a', '#64452f'], 104);

  // 3: Stone
  drawNoiseTile(ctx, TileIndex.Stone, ['#7e7e7e', '#757575', '#8a8a8a', '#6d6d6d', '#848484'], 105);

  // 4: Cobblestone
  drawNoiseTile(ctx, TileIndex.Cobblestone, ['#787878', '#6a6a6a', '#8b8b8b', '#5d5d5d'], 106);
  for (let i = 0; i < 16; i += 4) {
    px(ctx, TileIndex.Cobblestone, 0, i, '#515151', 16, 1);
    px(ctx, TileIndex.Cobblestone, (i + 2) % 16, i, '#515151', 1, 4);
  }

  // 5: Sand
  drawNoiseTile(ctx, TileIndex.Sand, ['#dfd39b', '#d6c88d', '#e6dca8', '#cbbd82'], 107);

  // 6: SandstoneTop
  drawNoiseTile(ctx, TileIndex.SandstoneTop, ['#dfd39b', '#d4c587', '#e5daa4'], 108);
  px(ctx, TileIndex.SandstoneTop, 1, 1, '#c8b878', 14, 1);
  px(ctx, TileIndex.SandstoneTop, 1, 14, '#c8b878', 14, 1);

  // 7: SandstoneSide
  drawNoiseTile(ctx, TileIndex.SandstoneSide, ['#d9ca8e', '#cdbd80', '#e1d49b'], 109);
  px(ctx, TileIndex.SandstoneSide, 0, 4, '#bca96b', 16, 1);
  px(ctx, TileIndex.SandstoneSide, 0, 10, '#bca96b', 16, 1);

  // 8: OakLogTop
  drawNoiseTile(ctx, TileIndex.OakLogTop, ['#b28c54', '#9e7a46', '#c29c64'], 110);
  px(ctx, TileIndex.OakLogTop, 0, 0, '#5a4224', 16, 2);
  px(ctx, TileIndex.OakLogTop, 0, 14, '#5a4224', 16, 2);
  px(ctx, TileIndex.OakLogTop, 0, 0, '#5a4224', 2, 16);
  px(ctx, TileIndex.OakLogTop, 14, 0, '#5a4224', 2, 16);
  px(ctx, TileIndex.OakLogTop, 5, 5, '#8a6839', 6, 6);

  // 9: OakLogSide
  drawNoiseTile(ctx, TileIndex.OakLogSide, ['#674e2d', '#5a4224', '#745834', '#4e381e'], 111);
  for (let x = 1; x < 16; x += 3) {
    px(ctx, TileIndex.OakLogSide, x, 0, '#463119', 1, 16);
  }

  // 10: OakLeaves (100% opaque dense canopy)
  drawNoiseTile(ctx, TileIndex.OakLeaves, ['#234f17', '#2d621d', '#336e22'], 112);
  const randL = seededRand(1120);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (randL() > 0.35) {
        const c = randL() > 0.5 ? '#3a7a26' : '#489331';
        px(ctx, TileIndex.OakLeaves, x, y, c);
      }
    }
  }

  // 11: OakPlanks
  drawNoiseTile(ctx, TileIndex.OakPlanks, ['#a67e4c', '#b38a56', '#987242'], 113);
  for (let y = 0; y < 16; y += 4) {
    px(ctx, TileIndex.OakPlanks, 0, y, '#76552f', 16, 1);
    px(ctx, TileIndex.OakPlanks, (y * 2) % 16, y, '#76552f', 1, 4);
  }

  // 12: Glass
  px(ctx, TileIndex.Glass, 0, 0, '#a6dce8', 16, 1);
  px(ctx, TileIndex.Glass, 0, 15, '#a6dce8', 16, 1);
  px(ctx, TileIndex.Glass, 0, 0, '#a6dce8', 1, 16);
  px(ctx, TileIndex.Glass, 15, 0, '#a6dce8', 1, 16);
  px(ctx, TileIndex.Glass, 1, 1, 'rgba(180,235,248,0.22)', 14, 14);
  px(ctx, TileIndex.Glass, 3, 3, '#e8f9fd', 2, 1);
  px(ctx, TileIndex.Glass, 11, 10, '#e8f9fd', 2, 1);

  // 13: Bedrock
  drawNoiseTile(ctx, TileIndex.Bedrock, ['#3a3a3a', '#242424', '#505050', '#181818'], 114);

  // 14: Water
  drawNoiseTile(ctx, TileIndex.Water, ['#246cd1', '#2c76dd', '#1f61c2', '#3884ea'], 115);
  px(ctx, TileIndex.Water, 2, 4, '#6aa8f8', 4, 1);
  px(ctx, TileIndex.Water, 9, 11, '#6aa8f8', 5, 1);

  // 15: Prismarine
  drawNoiseTile(ctx, TileIndex.Prismarine, ['#4f9a8c', '#5cb09f', '#3f7f73', '#6bc0af'], 116);
  px(ctx, TileIndex.Prismarine, 0, 0, '#30645a', 16, 1);
  px(ctx, TileIndex.Prismarine, 0, 8, '#30645a', 16, 1);

  // 16: SeaLantern
  drawNoiseTile(ctx, TileIndex.SeaLantern, ['#a7e3d8', '#c6f4ea', '#7cc9be'], 117);
  px(ctx, TileIndex.SeaLantern, 3, 3, '#eefef9', 10, 10);

  // 17-21: Corals
  drawNoiseTile(ctx, TileIndex.BrainCoral, ['#d94d8c', '#c33977', '#eb6ca5'], 118);
  for (let i = 2; i < 14; i += 3) px(ctx, TileIndex.BrainCoral, 2, i, '#f69cc3', 10, 1);

  drawNoiseTile(ctx, TileIndex.TubeCoral, ['#2955d9', '#3b6df0', '#1d40b0'], 119);
  for (let x = 2; x < 14; x += 4) for (let y = 2; y < 14; y += 4) px(ctx, TileIndex.TubeCoral, x, y, '#6a98ff', 2, 2);

  drawNoiseTile(ctx, TileIndex.FireCoral, ['#c72d2d', '#e3482b', '#a31c1c'], 120);
  px(ctx, TileIndex.FireCoral, 3, 4, '#ff7b47', 3, 3);
  px(ctx, TileIndex.FireCoral, 10, 9, '#ff7b47', 3, 3);

  drawNoiseTile(ctx, TileIndex.HornCoral, ['#dfb223', '#f2ca38', '#be9215'], 121);
  px(ctx, TileIndex.HornCoral, 2, 2, '#ffe97a', 4, 2);

  drawNoiseTile(ctx, TileIndex.BubbleCoral, ['#9b2cb3', '#b841cf', '#7c1c91'], 122);
  px(ctx, TileIndex.BubbleCoral, 2, 3, '#e078f5', 3, 3);
  px(ctx, TileIndex.BubbleCoral, 9, 4, '#e078f5', 4, 4);

  // 22: Kelp
  const randK = seededRand(123);
  for (let y = 0; y < 16; y++) {
    const wave = Math.round(Math.sin(y * 0.55) * 1.5);
    px(ctx, TileIndex.Kelp, 6 + wave, y, randK() > 0.5 ? '#2c7d36' : '#3a9c46', 4, 1);
    if (y % 3 === 0) px(ctx, TileIndex.Kelp, 4 + wave, y, '#4eb85a', 2, 2);
  }

  // 23: Seagrass
  for (let b = 0; b < 5; b++) {
    const bx = 2 + b * 3;
    const h = 6 + ((b * 3) % 6);
    for (let y = 15; y >= 15 - h; y--) {
      const lean = y < 11 ? (b % 2 === 0 ? -1 : 1) : 0;
      px(ctx, TileIndex.Seagrass, bx + lean, y, y < 10 ? '#57c962' : '#2d843a', 1, 1);
    }
  }

  // 24-26: Coral Fans
  px(ctx, TileIndex.CoralFanPink, 6, 12, '#b02d69', 4, 4);
  for (let i = 0; i < 7; i++) px(ctx, TileIndex.CoralFanPink, 2 + i * 2, 5 + (i % 2), '#f25ca2', 2, 7);

  px(ctx, TileIndex.CoralFanBlue, 6, 12, '#1f41a8', 4, 4);
  for (let i = 0; i < 7; i++) px(ctx, TileIndex.CoralFanBlue, 2 + i * 2, 5 + (i % 2), '#467cff', 2, 7);

  px(ctx, TileIndex.CoralFanOrange, 6, 12, '#9e2817', 4, 4);
  for (let i = 0; i < 7; i++) px(ctx, TileIndex.CoralFanOrange, 2 + i * 2, 5 + (i % 2), '#f0572b', 2, 7);

  // 27: SeaPickle
  px(ctx, TileIndex.SeaPickle, 4, 9, '#5e7d3c', 3, 7);
  px(ctx, TileIndex.SeaPickle, 4, 8, '#d9ff8c', 3, 2);
  px(ctx, TileIndex.SeaPickle, 9, 11, '#506b32', 3, 5);
  px(ctx, TileIndex.SeaPickle, 9, 10, '#e9ffb0', 3, 2);

  // 28: Torch
  px(ctx, TileIndex.Torch, 7, 6, '#7a5832', 2, 10);
  px(ctx, TileIndex.Torch, 7, 4, '#ff9c2a', 2, 2);
  px(ctx, TileIndex.Torch, 7, 2, '#fff07c', 2, 2);

  // 29: SnowGrassTop
  drawNoiseTile(ctx, TileIndex.SnowGrassTop, ['#f8fafc', '#eef4fa', '#ffffff', '#e2ebf4'], 201);

  // 30: SnowGrassSide
  drawNoiseTile(ctx, TileIndex.SnowGrassSide, ['#79553a', '#6b4a32', '#866043'], 202);
  for (let x = 0; x < 16; x++) {
    const drop = 3 + (x % 3);
    px(ctx, TileIndex.SnowGrassSide, x, 0, '#f8fafc', 1, drop);
  }

  // 31: Ice
  drawNoiseTile(ctx, TileIndex.Ice, ['#93c5fd', '#7dd3fc', '#bae6fd', '#60a5fa'], 203);
  px(ctx, TileIndex.Ice, 2, 2, '#e0f2fe', 4, 1);
  px(ctx, TileIndex.Ice, 9, 10, '#e0f2fe', 4, 1);

  // 32: CactusTop
  drawNoiseTile(ctx, TileIndex.CactusTop, ['#3c8d30', '#4ba53d', '#2f7225'], 204);
  px(ctx, TileIndex.CactusTop, 4, 4, '#7cd16b', 8, 8);

  // 33: CactusSide
  drawNoiseTile(ctx, TileIndex.CactusSide, ['#3c8d30', '#2e7224', '#4ba53d'], 205);
  for (let x = 2; x < 16; x += 4) px(ctx, TileIndex.CactusSide, x, 0, '#245d1c', 1, 16);
  px(ctx, TileIndex.CactusSide, 1, 3, '#d9f99d', 1, 1);
  px(ctx, TileIndex.CactusSide, 13, 8, '#d9f99d', 1, 1);
  px(ctx, TileIndex.CactusSide, 5, 12, '#d9f99d', 1, 1);

  // 34: TallGrass
  const randTG = seededRand(206);
  for (let b = 0; b < 7; b++) {
    const bx = 1 + b * 2;
    const h = 7 + Math.floor(randTG() * 7);
    for (let y = 15; y >= 15 - h; y--) {
      const lean = y < 10 ? (b % 2 === 0 ? -1 : 1) : 0;
      px(ctx, TileIndex.TallGrass, Math.max(0, Math.min(15, bx + lean)), y, y < 9 ? '#74c642' : '#4d9228', 1, 1);
    }
  }

  // 35: Poppy (Red Flower)
  px(ctx, TileIndex.Poppy, 7, 7, '#2d7a22', 2, 9);
  px(ctx, TileIndex.Poppy, 5, 11, '#3d992e', 2, 2);
  px(ctx, TileIndex.Poppy, 5, 3, '#ef4444', 6, 5);
  px(ctx, TileIndex.Poppy, 6, 4, '#991b1b', 4, 2);

  // 36: Dandelion (Yellow Flower)
  px(ctx, TileIndex.Dandelion, 7, 8, '#2d7a22', 2, 8);
  px(ctx, TileIndex.Dandelion, 5, 4, '#facc15', 6, 4);
  px(ctx, TileIndex.Dandelion, 6, 3, '#fef08a', 4, 2);

  // 37-39: Birch
  drawNoiseTile(ctx, TileIndex.BirchLogTop, ['#d6bc8b', '#c4a672'], 207);
  px(ctx, TileIndex.BirchLogTop, 0, 0, '#e5e7eb', 16, 2);
  px(ctx, TileIndex.BirchLogTop, 0, 14, '#e5e7eb', 16, 2);

  drawNoiseTile(ctx, TileIndex.BirchLogSide, ['#f1f5f9', '#e2e8f0', '#cbd5e1'], 208);
  px(ctx, TileIndex.BirchLogSide, 2, 3, '#334155', 5, 2);
  px(ctx, TileIndex.BirchLogSide, 9, 8, '#334155', 5, 2);
  px(ctx, TileIndex.BirchLogSide, 4, 13, '#334155', 4, 1);

  // 39: BirchLeaves (100% opaque)
  drawNoiseTile(ctx, TileIndex.BirchLeaves, ['#427a26', '#4d8c2c', '#589c33'], 209);
  const randBL = seededRand(2090);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (randBL() > 0.38) {
        px(ctx, TileIndex.BirchLeaves, x, y, randBL() > 0.5 ? '#6db542' : '#7ec84f');
      }
    }
  }

  // 40-42: Spruce (100% opaque)
  drawNoiseTile(ctx, TileIndex.SpruceLogTop, ['#7c5832', '#684726'], 210);
  drawNoiseTile(ctx, TileIndex.SpruceLogSide, ['#432e1a', '#352312', '#523921'], 211);
  drawNoiseTile(ctx, TileIndex.SpruceLeaves, ['#142c18', '#1b3b20', '#1e4223'], 212);
  const randSL = seededRand(2120);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (randSL() > 0.38) {
        px(ctx, TileIndex.SpruceLeaves, x, y, randSL() > 0.5 ? '#244d2a' : '#2c5c33');
      }
    }
  }

  // 43-46: Ores
  drawOre(ctx, TileIndex.CoalOre, '#1f2937', '#111827', 213);
  drawOre(ctx, TileIndex.IronOre, '#d6b69b', '#b88f6e', 214);
  drawOre(ctx, TileIndex.GoldOre, '#facc15', '#eab308', 215);
  drawOre(ctx, TileIndex.DiamondOre, '#22d3ee', '#67e8f9', 216);

  // 47-48: CraftingTable
  drawNoiseTile(ctx, TileIndex.CraftingTableTop, ['#a67e4c', '#8b6334'], 217);
  for (let i = 2; i <= 14; i += 4) {
    px(ctx, TileIndex.CraftingTableTop, i, 2, '#4a3219', 1, 12);
    px(ctx, TileIndex.CraftingTableTop, 2, i, '#4a3219', 12, 1);
  }
  drawNoiseTile(ctx, TileIndex.CraftingTableSide, ['#9e7544', '#866033'], 218);
  px(ctx, TileIndex.CraftingTableSide, 0, 0, '#5a3d1e', 16, 3);
  px(ctx, TileIndex.CraftingTableSide, 4, 5, '#cbd5e1', 3, 6);
  px(ctx, TileIndex.CraftingTableSide, 9, 5, '#475569', 3, 6);

  // 49: Brick
  drawNoiseTile(ctx, TileIndex.Brick, ['#993d33', '#8c342b', '#ab483d'], 219);
  for (let y = 0; y < 16; y += 4) {
    px(ctx, TileIndex.Brick, 0, y, '#cbd5e1', 16, 1);
    px(ctx, TileIndex.Brick, (y * 2 + 4) % 16, y, '#cbd5e1', 1, 4);
  }

  // 50: Bookshelf
  drawNoiseTile(ctx, TileIndex.Bookshelf, ['#a67e4c', '#987242'], 220);
  px(ctx, TileIndex.Bookshelf, 1, 3, '#ef4444', 3, 5);
  px(ctx, TileIndex.Bookshelf, 5, 3, '#3b82f6', 3, 5);
  px(ctx, TileIndex.Bookshelf, 9, 3, '#22c55e', 3, 5);
  px(ctx, TileIndex.Bookshelf, 13, 3, '#eab308', 2, 5);
  px(ctx, TileIndex.Bookshelf, 1, 10, '#a855f7', 4, 5);
  px(ctx, TileIndex.Bookshelf, 6, 10, '#f97316', 4, 5);
  px(ctx, TileIndex.Bookshelf, 11, 10, '#06b6d4', 4, 5);

  // 51: AmethystCrystal (Fantasy)
  drawNoiseTile(ctx, TileIndex.AmethystCrystal, ['#9333ea', '#a855f7', '#7e22ce', '#c084fc'], 221);
  px(ctx, TileIndex.AmethystCrystal, 3, 3, '#f3e8ff', 3, 3);
  px(ctx, TileIndex.AmethystCrystal, 10, 9, '#e9d5ff', 3, 3);

  // 52: GlowMushroom (Fantasy)
  px(ctx, TileIndex.GlowMushroom, 7, 9, '#e2e8f0', 2, 7);
  px(ctx, TileIndex.GlowMushroom, 3, 4, '#06b6d4', 10, 5);
  px(ctx, TileIndex.GlowMushroom, 5, 3, '#22d3ee', 6, 2);
  px(ctx, TileIndex.GlowMushroom, 5, 5, '#fef08a', 2, 2);
  px(ctx, TileIndex.GlowMushroom, 10, 6, '#fef08a', 2, 2);

  // 53: MysticLeaves (100% opaque Fantasy canopy)
  drawNoiseTile(ctx, TileIndex.MysticLeaves, ['#5b21b6', '#6d28d9', '#7e22ce'], 222);
  const randML = seededRand(2220);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (randML() > 0.36) {
        const c = randML() > 0.65 ? '#38bdf8' : randML() > 0.3 ? '#c084fc' : '#a855f7';
        px(ctx, TileIndex.MysticLeaves, x, y, c);
      }
    }
  }

  // 54: FairyLantern (Fantasy)
  drawNoiseTile(ctx, TileIndex.FairyLantern, ['#fde047', '#fef08a', '#facc15'], 223);
  px(ctx, TileIndex.FairyLantern, 0, 0, '#7e22ce', 16, 2);
  px(ctx, TileIndex.FairyLantern, 0, 14, '#7e22ce', 16, 2);
  px(ctx, TileIndex.FairyLantern, 4, 4, '#ffffff', 8, 8);

  // 55: SwampGrassTop
  drawNoiseTile(ctx, TileIndex.SwampGrassTop, ['#4d6b38', '#425c30', '#587840', '#395229'], 224);

  // 56: SwampGrassSide
  drawNoiseTile(ctx, TileIndex.SwampGrassSide, ['#5e4532', '#523b2a', '#6b4f39'], 225);
  for (let x = 0; x < 16; x++) {
    px(ctx, TileIndex.SwampGrassSide, x, 0, x % 2 === 0 ? '#4d6b38' : '#395229', 1, 2 + (x % 3));
  }

  // 57: LilyPad
  px(ctx, TileIndex.LilyPad, 3, 4, '#2d7a36', 10, 8);
  px(ctx, TileIndex.LilyPad, 2, 6, '#399142', 12, 4);
  px(ctx, TileIndex.LilyPad, 8, 8, '#00000000', 4, 4);
  const ctxClear = ctx;
  ctxClear.clearRect((TileIndex.LilyPad % ATLAS_GRID) * TILE_PX + 10, Math.floor(TileIndex.LilyPad / ATLAS_GRID) * TILE_PX + 7, 4, 2);
  px(ctx, TileIndex.LilyPad, 5, 5, '#59b862', 3, 2);
  px(ctx, TileIndex.LilyPad, 6, 3, '#f472b6', 3, 2); // lotus blossom

  // 58: Reeds (Sugar Cane / Lake Cattails)
  for (const bx of [2, 6, 11]) {
    px(ctx, TileIndex.Reeds, bx, 2, '#62ad40', 2, 14);
    px(ctx, TileIndex.Reeds, bx + 1, 5, '#86d15e', 1, 10);
    if (bx === 6) px(ctx, TileIndex.Reeds, bx, 2, '#7c3f1d', 2, 4); // cattail tip
  }

  // 59: MossyStone
  drawNoiseTile(ctx, TileIndex.MossyStone, ['#787878', '#686868', '#858585', '#5c5c5c'], 226);
  px(ctx, TileIndex.MossyStone, 2, 3, '#3b7d31', 4, 3);
  px(ctx, TileIndex.MossyStone, 9, 8, '#4a943e', 5, 4);
  px(ctx, TileIndex.MossyStone, 4, 12, '#3b7d31', 4, 3);

  // 60: CherryLeaves (100% opaque blossom canopy)
  drawNoiseTile(ctx, TileIndex.CherryLeaves, ['#db2777', '#ec4899', '#f472b6'], 227);
  const randCL = seededRand(2270);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (randCL() > 0.34) {
        const c = randCL() > 0.55 ? '#fbcfe8' : '#f9a8d4';
        px(ctx, TileIndex.CherryLeaves, x, y, c);
      }
    }
  }

  // 61: Vines
  const randV = seededRand(228);
  for (const vx of [2, 6, 10, 13]) {
    const len = 10 + Math.floor(randV() * 6);
    for (let y = 0; y < len; y++) {
      px(ctx, TileIndex.Vines, vx, y, y % 2 === 0 ? '#2c6e29' : '#3d8e39', 2, 1);
    }
  }

  // 62-64: Acacia
  drawNoiseTile(ctx, TileIndex.AcaciaLogTop, ['#b45309', '#c2410c', '#9a3412'], 229);
  px(ctx, TileIndex.AcaciaLogTop, 0, 0, '#57534e', 16, 2);
  px(ctx, TileIndex.AcaciaLogTop, 0, 14, '#57534e', 16, 2);
  drawNoiseTile(ctx, TileIndex.AcaciaLogSide, ['#6b635b', '#57514b', '#78716c'], 230);
  px(ctx, TileIndex.AcaciaLogSide, 4, 0, '#44403c', 2, 16);
  px(ctx, TileIndex.AcaciaLogSide, 11, 0, '#44403c', 2, 16);
  // 64: AcaciaLeaves (100% opaque)
  drawNoiseTile(ctx, TileIndex.AcaciaLeaves, ['#4d7c0f', '#5c9112', '#65a30d'], 231);
  const randAL = seededRand(2310);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (randAL() > 0.38) {
        px(ctx, TileIndex.AcaciaLeaves, x, y, randAL() > 0.5 ? '#84cc16' : '#a3e635');
      }
    }
  }

  // 65: RedSand
  drawNoiseTile(ctx, TileIndex.RedSand, ['#c25929', '#b84f21', '#cf6532', '#a8471d'], 232);

  // 66: Terracotta
  drawNoiseTile(ctx, TileIndex.Terracotta, ['#9e513b', '#914833', '#ad5b43'], 233);
  px(ctx, TileIndex.Terracotta, 0, 4, '#c26b49', 16, 2);
  px(ctx, TileIndex.Terracotta, 0, 11, '#7c3c2a', 16, 2);

  // 67: Sculk (Deep Dark glowing cyan-veined stone)
  drawNoiseTile(ctx, TileIndex.Sculk, ['#081c24', '#0b252e', '#05151c', '#0f303b'], 234);
  px(ctx, TileIndex.Sculk, 2, 3, '#22d3ee', 2, 2);
  px(ctx, TileIndex.Sculk, 5, 5, '#06b6d4', 3, 1);
  px(ctx, TileIndex.Sculk, 10, 2, '#67e8f9', 2, 2);
  px(ctx, TileIndex.Sculk, 11, 9, '#22d3ee', 3, 2);
  px(ctx, TileIndex.Sculk, 4, 12, '#06b6d4', 2, 2);

  // 68: Deepslate
  drawNoiseTile(ctx, TileIndex.Deepslate, ['#3f434a', '#33373d', '#494e56', '#2a2d33'], 235);
  for (let y = 2; y < 16; y += 5) {
    px(ctx, TileIndex.Deepslate, 0, y, '#23262b', 16, 1);
  }

  // 69-71: Jungle
  drawNoiseTile(ctx, TileIndex.JungleLogTop, ['#a17449', '#8b623c'], 236);
  px(ctx, TileIndex.JungleLogTop, 0, 0, '#4f4124', 16, 2);
  drawNoiseTile(ctx, TileIndex.JungleLogSide, ['#574627', '#4a3b20', '#63512e'], 237);
  px(ctx, TileIndex.JungleLogSide, 0, 6, '#3e5e25', 16, 2);
  // 71: JungleLeaves (100% opaque)
  drawNoiseTile(ctx, TileIndex.JungleLeaves, ['#14532d', '#15803d', '#166534'], 238);
  const randJL = seededRand(2380);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (randJL() > 0.36) {
        px(ctx, TileIndex.JungleLeaves, x, y, randJL() > 0.5 ? '#22c55e' : '#4ade80');
      }
    }
  }

  // 72: Bamboo
  px(ctx, TileIndex.Bamboo, 6, 0, '#65a30d', 4, 16);
  px(ctx, TileIndex.Bamboo, 7, 0, '#84cc16', 1, 16);
  px(ctx, TileIndex.Bamboo, 6, 4, '#4d7c0f', 4, 1);
  px(ctx, TileIndex.Bamboo, 6, 10, '#4d7c0f', 4, 1);
  px(ctx, TileIndex.Bamboo, 3, 2, '#4d7c0f', 3, 2);
  px(ctx, TileIndex.Bamboo, 10, 7, '#65a30d', 3, 2);

  // 73-75: Dark Oak (100% opaque)
  drawNoiseTile(ctx, TileIndex.DarkOakLogTop, ['#4a321f', '#3b2717'], 239);
  drawNoiseTile(ctx, TileIndex.DarkOakLogSide, ['#332215', '#291a10', '#3d291a'], 240);
  drawNoiseTile(ctx, TileIndex.DarkOakLeaves, ['#0f2912', '#143216', '#173b19'], 241);
  const randDOL = seededRand(2410);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (randDOL() > 0.38) {
        px(ctx, TileIndex.DarkOakLeaves, x, y, randDOL() > 0.5 ? '#1f4d22' : '#265c29');
      }
    }
  }

  // 76: CaveCrystal (Glowing Cyan/Amethyst Crystal Cluster)
  px(ctx, TileIndex.CaveCrystal, 6, 2, '#67e8f9', 3, 14);
  px(ctx, TileIndex.CaveCrystal, 7, 1, '#cffafe', 1, 13);
  px(ctx, TileIndex.CaveCrystal, 2, 7, '#a855f7', 3, 9);
  px(ctx, TileIndex.CaveCrystal, 3, 6, '#f3e8ff', 1, 8);
  px(ctx, TileIndex.CaveCrystal, 10, 5, '#22d3ee', 3, 11);
  px(ctx, TileIndex.CaveCrystal, 11, 4, '#e0f2fe', 1, 10);
  px(ctx, TileIndex.CaveCrystal, 4, 13, '#7e22ce', 8, 3);

  // 77-89: Mob Spawn Eggs
  drawSpawnEgg(ctx, TileIndex.SpawnEggCarp, '#f59e0b', '#b45309', '#fef3c7');
  drawSpawnEgg(ctx, TileIndex.SpawnEggShark, '#64748b', '#334155', '#f8fafc');
  drawSpawnEgg(ctx, TileIndex.SpawnEggDolphin, '#60a5fa', '#2563eb', '#e0f2fe');
  drawSpawnEgg(ctx, TileIndex.SpawnEggTurtle, '#84cc16', '#3f6212', '#d97706');
  drawSpawnEgg(ctx, TileIndex.SpawnEggFrog, '#4ade80', '#15803d', '#fde047');
  drawSpawnEgg(ctx, TileIndex.SpawnEggWolf, '#cbd5e1', '#64748b', '#dc2626');
  drawSpawnEgg(ctx, TileIndex.SpawnEggCow, '#57534e', '#292524', '#f8fafc');
  drawSpawnEgg(ctx, TileIndex.SpawnEggPig, '#f9a8d4', '#db2777', '#fbcfe8');
  drawSpawnEgg(ctx, TileIndex.SpawnEggSheep, '#f1f5f9', '#cbd5e1', '#f9a8d4');
  drawSpawnEgg(ctx, TileIndex.SpawnEggDino, '#65a30d', '#365314', '#eab308');
  drawSpawnEgg(ctx, TileIndex.SpawnEggBird, '#92400e', '#451a03', '#fde047');
  drawSpawnEgg(ctx, TileIndex.SpawnEggWarden, '#0f303b', '#05151c', '#22d3ee');
  drawSpawnEgg(ctx, TileIndex.SpawnEggStalker, '#0f172a', '#05060a', '#f97316', '#3b82f6');

  // 90-93: Aether Sky World Blocks
  drawNoiseTile(ctx, TileIndex.AetherGrassTop, ['#5eead4', '#67e8f9', '#4ade80', '#99f6e4'], 250);
  px(ctx, TileIndex.AetherGrassTop, 3, 4, '#fde047', 2, 1);
  px(ctx, TileIndex.AetherGrassTop, 11, 10, '#fde047', 1, 2);

  drawNoiseTile(ctx, TileIndex.AetherGrassSide, ['#cbd5e1', '#94a3b8', '#e2e8f0'], 251);
  for (let x = 0; x < 16; x++) {
    const overhang = 3 + ((x * 7) % 3);
    px(ctx, TileIndex.AetherGrassSide, x, 0, x % 2 === 0 ? '#5eead4' : '#67e8f9', 1, overhang);
  }

  drawNoiseTile(ctx, TileIndex.AetherStone, ['#e2e8f0', '#cbd5e1', '#f1f5f9', '#bae6fd'], 252);
  px(ctx, TileIndex.AetherStone, 2, 3, '#fde68a', 2, 1);
  px(ctx, TileIndex.AetherStone, 10, 11, '#fde68a', 3, 1);

  drawNoiseTile(ctx, TileIndex.CloudBlock, ['#ffffff', '#f0f9ff', '#e0f2fe', '#fef9c3'], 253);

  // 94-99: New Sculk & Aether Spawn Eggs
  drawSpawnEgg(ctx, TileIndex.SpawnEggSculkHound, '#0c2330', '#030b11', '#38bdf8', '#2dd4bf');
  drawSpawnEgg(ctx, TileIndex.SpawnEggSculkWraith, '#131d2c', '#06080f', '#22d3ee', '#e2e8f0');
  drawSpawnEgg(ctx, TileIndex.SpawnEggSculkBrute, '#1e293b', '#07141e', '#06b6d4', '#facc15');
  drawSpawnEgg(ctx, TileIndex.SpawnEggAetherMoa, '#2563eb', '#1e3a8a', '#facc15', '#93c5fd');
  drawSpawnEgg(ctx, TileIndex.SpawnEggSkyRay, '#e0f2fe', '#7dd3fc', '#fde047', '#38bdf8');
  drawSpawnEgg(ctx, TileIndex.SpawnEggPhoenix, '#f97316', '#b91c1c', '#fde047', '#38bdf8');

  // 100: SculkSensor (crossPlant dark sculk base + glowing cyan antennae tendrils)
  px(ctx, TileIndex.SculkSensor, 2, 10, '#07222b', 12, 6);
  px(ctx, TileIndex.SculkSensor, 3, 11, '#0d3b49', 10, 4);
  px(ctx, TileIndex.SculkSensor, 4, 13, '#22d3ee', 2, 2);
  px(ctx, TileIndex.SculkSensor, 10, 12, '#22d3ee', 2, 2);
  px(ctx, TileIndex.SculkSensor, 3, 4, '#083344', 2, 6);
  px(ctx, TileIndex.SculkSensor, 3, 2, '#38bdf8', 2, 2);
  px(ctx, TileIndex.SculkSensor, 7, 3, '#083344', 2, 7);
  px(ctx, TileIndex.SculkSensor, 7, 1, '#67e8f9', 2, 2);
  px(ctx, TileIndex.SculkSensor, 11, 4, '#083344', 2, 6);
  px(ctx, TileIndex.SculkSensor, 11, 2, '#38bdf8', 2, 2);

  // 101: SculkShrieker (dark sculk body + glowing cyan soul mouth + pale bone horns)
  px(ctx, TileIndex.SculkShrieker, 2, 9, '#071c24', 12, 7);
  px(ctx, TileIndex.SculkShrieker, 4, 10, '#22d3ee', 8, 4);
  px(ctx, TileIndex.SculkShrieker, 5, 11, '#e0f2fe', 6, 2);
  px(ctx, TileIndex.SculkShrieker, 2, 3, '#e7e5e4', 2, 6);
  px(ctx, TileIndex.SculkShrieker, 12, 3, '#e7e5e4', 2, 6);
  px(ctx, TileIndex.SculkShrieker, 4, 5, '#cbd5e1', 8, 2);
  px(ctx, TileIndex.SculkShrieker, 6, 7, '#0ea5e9', 4, 2);

  // 102-103: SculkCatalyst
  drawNoiseTile(ctx, TileIndex.SculkCatalystTop, ['#d6d3d1', '#e7e5e4', '#a8a29e'], 260);
  px(ctx, TileIndex.SculkCatalystTop, 3, 3, '#06b6d4', 3, 3);
  px(ctx, TileIndex.SculkCatalystTop, 10, 4, '#22d3ee', 2, 2);
  px(ctx, TileIndex.SculkCatalystTop, 5, 10, '#67e8f9', 3, 3);
  drawNoiseTile(ctx, TileIndex.SculkCatalystSide, ['#081c24', '#0b252e', '#05151c'], 261);
  px(ctx, TileIndex.SculkCatalystSide, 0, 0, '#d6d3d1', 16, 3);
  px(ctx, TileIndex.SculkCatalystSide, 0, 0, '#a8a29e', 2, 16);
  px(ctx, TileIndex.SculkCatalystSide, 14, 0, '#a8a29e', 2, 16);
  px(ctx, TileIndex.SculkCatalystSide, 5, 6, '#22d3ee', 6, 6);
  px(ctx, TileIndex.SculkCatalystSide, 7, 8, '#cffafe', 2, 2);

  // 104-105: ReinforcedDeepslate (ancient city dark slate + bone/teal fortress framing)
  drawNoiseTile(ctx, TileIndex.ReinforcedDeepslateTop, ['#1e242b', '#28303a', '#161b21'], 262);
  px(ctx, TileIndex.ReinforcedDeepslateTop, 0, 0, '#64748b', 16, 2);
  px(ctx, TileIndex.ReinforcedDeepslateTop, 0, 14, '#64748b', 16, 2);
  px(ctx, TileIndex.ReinforcedDeepslateTop, 0, 0, '#64748b', 2, 16);
  px(ctx, TileIndex.ReinforcedDeepslateTop, 14, 0, '#64748b', 2, 16);
  px(ctx, TileIndex.ReinforcedDeepslateTop, 6, 6, '#22d3ee', 4, 4);
  drawNoiseTile(ctx, TileIndex.ReinforcedDeepslateSide, ['#1a2027', '#242b34', '#13171d'], 263);
  px(ctx, TileIndex.ReinforcedDeepslateSide, 0, 0, '#475569', 16, 3);
  px(ctx, TileIndex.ReinforcedDeepslateSide, 0, 13, '#475569', 16, 3);
  px(ctx, TileIndex.ReinforcedDeepslateSide, 4, 3, '#334155', 2, 10);
  px(ctx, TileIndex.ReinforcedDeepslateSide, 10, 3, '#334155', 2, 10);
  px(ctx, TileIndex.ReinforcedDeepslateSide, 7, 7, '#06b6d4', 2, 2);

  // 106: SculkTendril (bioluminescent deep-dark cave tendrils)
  px(ctx, TileIndex.SculkTendril, 4, 6, '#082f49', 2, 10);
  px(ctx, TileIndex.SculkTendril, 10, 5, '#082f49', 2, 11);
  px(ctx, TileIndex.SculkTendril, 7, 2, '#0c4a6e', 2, 14);
  px(ctx, TileIndex.SculkTendril, 3, 5, '#22d3ee', 3, 2);
  px(ctx, TileIndex.SculkTendril, 6, 1, '#67e8f9', 4, 2);
  px(ctx, TileIndex.SculkTendril, 10, 4, '#38bdf8', 3, 2);
  px(ctx, TileIndex.SculkTendril, 7, 9, '#22d3ee', 2, 2);

  // 107-108: New Sculk Mob Spawn Eggs
  drawSpawnEgg(ctx, TileIndex.SpawnEggSculkLurker, '#091f2c', '#020912', '#2dd4bf', '#38bdf8');
  drawSpawnEgg(ctx, TileIndex.SpawnEggSculkTitan, '#16202e', '#05080f', '#06b6d4', '#e7e5e4');

  return canvas;
}

export function createAtlasTexture(renderer: THREE.WebGLRenderer): {
  opaqueMaterial: THREE.MeshStandardMaterial;
  cutoutMaterial: THREE.MeshStandardMaterial;
  staticCutoutMaterial: THREE.MeshStandardMaterial;
  waterMaterial: THREE.MeshStandardMaterial;
  atlasCanvas: HTMLCanvasElement;
  waterTimeUniform: { value: number };
  plantTimeUniform: { value: number };
} {
  const atlasCanvas = createAtlasCanvas();

  const texture = new THREE.CanvasTexture(atlasCanvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;

  const opaqueMaterial = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.85,
    metalness: 0.05,
    vertexColors: true,
  });

  const plantTimeUniform = { value: 0 };
  const cutoutMaterial = new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.45,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
    vertexColors: true,
  });
  cutoutMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = plantTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float swayAmt = fract(position.y) > 0.25 ? 0.08 : 0.015;
         transformed.x += sin(uTime * 2.1 + position.x * 0.7 + position.z * 0.9) * swayAmt;
         transformed.z += cos(uTime * 1.7 + position.z * 0.8) * swayAmt * 0.7;`,
      );
  };

  const waterTimeUniform = { value: 0 };
  const waterMaterial = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    opacity: 0.72,
    roughness: 0.12,
    metalness: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
    vertexColors: true,
  });
  waterMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.y += sin(uTime * 2.2 + position.x * 0.6 + position.z * 0.5) * 0.055;`,
      );
  };

  const staticCutoutMaterial = new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.45,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
    vertexColors: true,
  });

  return {
    opaqueMaterial,
    cutoutMaterial,
    staticCutoutMaterial,
    waterMaterial,
    atlasCanvas,
    waterTimeUniform,
    plantTimeUniform,
  };
}

export function getTileUV(tileIdx: number): { u0: number; v0: number; u1: number; v1: number } {
  const col = tileIdx % ATLAS_GRID;
  const row = Math.floor(tileIdx / ATLAS_GRID);
  const step = 1 / ATLAS_GRID;
  const eps = 0.0012;
  const u0 = col * step + eps;
  const u1 = (col + 1) * step - eps;
  const v1 = 1 - row * step - eps;
  const v0 = 1 - (row + 1) * step + eps;
  return { u0, v0, u1, v1 };
}

export function generateBlockIcons(atlasCanvas: HTMLCanvasElement): Record<number, string> {
  const icons: Record<number, string> = {};
  const iconCanvas = document.createElement('canvas');
  iconCanvas.width = 32;
  iconCanvas.height = 32;
  const ctx = iconCanvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (const blockId of PLACEABLE_BLOCKS) {
    ctx.clearRect(0, 0, 32, 32);
    const tile = BLOCK_TILES[blockId];
    const topCol = tile.top % ATLAS_GRID;
    const topRow = Math.floor(tile.top / ATLAS_GRID);
    const sideCol = tile.side % ATLAS_GRID;
    const sideRow = Math.floor(tile.side / ATLAS_GRID);

    if (
      BLOCK_DEFS[blockId].category === 'spawn_egg' ||
      blockId === BlockId.Kelp ||
      blockId === BlockId.Seagrass ||
      blockId === BlockId.CoralFanPink ||
      blockId === BlockId.CoralFanBlue ||
      blockId === BlockId.CoralFanOrange ||
      blockId === BlockId.SeaPickle ||
      blockId === BlockId.Torch ||
      blockId === BlockId.TallGrass ||
      blockId === BlockId.Poppy ||
      blockId === BlockId.Dandelion ||
      blockId === BlockId.GlowMushroom ||
      blockId === BlockId.LilyPad ||
      blockId === BlockId.Reeds ||
      blockId === BlockId.Vines ||
      blockId === BlockId.Bamboo ||
      blockId === BlockId.CaveCrystal ||
      blockId === BlockId.SculkSensor ||
      blockId === BlockId.SculkShrieker ||
      blockId === BlockId.SculkTendril
    ) {
      ctx.drawImage(
        atlasCanvas,
        sideCol * TILE_PX,
        sideRow * TILE_PX,
        TILE_PX,
        TILE_PX,
        2,
        2,
        28,
        28,
      );
    } else {
      ctx.save();
      ctx.drawImage(
        atlasCanvas,
        topCol * TILE_PX,
        topRow * TILE_PX,
        TILE_PX,
        TILE_PX,
        4,
        3,
        24,
        12,
      );
      ctx.drawImage(
        atlasCanvas,
        sideCol * TILE_PX,
        sideRow * TILE_PX,
        TILE_PX,
        TILE_PX,
        4,
        14,
        24,
        15,
      );
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(4.5, 3.5, 23, 25);
      ctx.restore();
    }

    icons[blockId] = iconCanvas.toDataURL();
  }

  return icons;
}
