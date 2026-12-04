export const BlockId = {
  Air: 0,
  Grass: 1,
  Dirt: 2,
  Stone: 3,
  Cobblestone: 4,
  Sand: 5,
  Sandstone: 6,
  OakLog: 7,
  OakLeaves: 8,
  OakPlanks: 9,
  Glass: 10,
  Bedrock: 11,
  Water: 12,
  BrainCoral: 13,
  TubeCoral: 14,
  FireCoral: 15,
  HornCoral: 16,
  BubbleCoral: 17,
  Kelp: 18,
  Seagrass: 19,
  CoralFanPink: 20,
  CoralFanBlue: 21,
  CoralFanOrange: 22,
  SeaPickle: 23,
  Prismarine: 24,
  SeaLantern: 25,
  Torch: 26,
  // Classic Minecraft Biomes & Building Blocks
  SnowGrass: 27,
  Ice: 28,
  Cactus: 29,
  TallGrass: 30,
  Poppy: 31,
  Dandelion: 32,
  BirchLog: 33,
  BirchLeaves: 34,
  SpruceLog: 35,
  SpruceLeaves: 36,
  CoalOre: 37,
  IronOre: 38,
  GoldOre: 39,
  DiamondOre: 40,
  CraftingTable: 41,
  Brick: 42,
  Bookshelf: 43,
  // Fantasy Mode Blocks
  AmethystCrystal: 44,
  GlowMushroom: 45,
  MysticLeaves: 46,
  FairyLantern: 47,
  // Swamp, Lake, Mountain & Tree Expansion Blocks
  SwampGrass: 48,
  LilyPad: 49,
  Reeds: 50,
  MossyStone: 51,
  CherryLeaves: 52,
  Vines: 53,
  SnowBlock: 54,
  // Warden Deep Dark, Canyons, Savanna & Jungle Tree Expansion
  AcaciaLog: 55,
  AcaciaLeaves: 56,
  RedSand: 57,
  Terracotta: 58,
  Sculk: 59,
  Deepslate: 60,
  JungleLog: 61,
  JungleLeaves: 62,
  Bamboo: 63,
  DarkOakLog: 64,
  DarkOakLeaves: 65,
  CaveCrystal: 66,
  // Mob Spawn Eggs
  SpawnEggCarp: 67,
  SpawnEggShark: 68,
  SpawnEggDolphin: 69,
  SpawnEggTurtle: 70,
  SpawnEggFrog: 71,
  SpawnEggWolf: 72,
  SpawnEggCow: 73,
  SpawnEggPig: 74,
  SpawnEggSheep: 75,
  SpawnEggDino: 76,
  SpawnEggBird: 77,
  SpawnEggWarden: 78,
  SpawnEggStalker: 79,
  // Aether (Upper Islands) & New Sculk / Aether Spawn Eggs
  AetherGrass: 80,
  AetherStone: 81,
  CloudBlock: 82,
  SpawnEggSculkHound: 83,
  SpawnEggSculkWraith: 84,
  SpawnEggSculkBrute: 85,
  SpawnEggAetherMoa: 86,
  SpawnEggSkyRay: 87,
  SpawnEggPhoenix: 88,
  // Expanded Sculk World Blocks & Mobs
  SculkSensor: 89,
  SculkShrieker: 90,
  SculkCatalyst: 91,
  ReinforcedDeepslate: 92,
  SculkTendril: 93,
  SpawnEggSculkLurker: 94,
  SpawnEggSculkTitan: 95,
} as const;

export type BlockType = (typeof BlockId)[keyof typeof BlockId];

export type WorldType = 'normal' | 'infinite' | 'flat' | 'islands' | 'aether';

export const WORLD_TYPE_OPTIONS: Array<{
  id: WorldType;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  { id: 'normal', label: 'Normal', shortLabel: 'Normal', description: 'Balanced continents, caves & oceans' },
  { id: 'infinite', label: 'Infinite', shortLabel: 'Infinite', description: 'Endless biomes & vast seamless world' },
  { id: 'flat', label: 'Flat', shortLabel: 'Flat', description: 'Flat grassy plains with sparse small trees' },
  { id: 'islands', label: 'Islands', shortLabel: 'Islands', description: 'Spawn on islands across open seas' },
  { id: 'aether', label: 'The Aether (Upper Islands)', shortLabel: 'The Aether', description: 'Spawn in sky islands with new creatures' },
];

export type GameMode = 'survival' | 'creative';
export type CameraPerspective = 'first' | 'third' | 'fourth';

export type SkinPresetId =
  | 'steve'
  | 'alex'
  | 'creeper'
  | 'enderman'
  | 'knight'
  | 'shark_diver'
  | 'clownfish'
  | 'wizard';

export type SkinAccessory = 'none' | 'crown' | 'horns' | 'goggles' | 'shark_fin' | 'wings';

export type MorphType =
  | 'humanoid'
  | 'dinosaur'
  | 'raptor'
  | 'bird'
  | 'shark'
  | 'wolf'
  | 'cow'
  | 'pig'
  | 'sheep'
  | 'fish'
  | 'dragon'
  | 'octopus'
  | 'turtle'
  | 'frog'
  | 'crab'
  | 'dolphin'
  | 'penguin'
  | 'creeper'
  | 'golem'
  | 'warden'
  | 'stalker'
  | 'carp'
  | 'fox'
  | 'polar_bear'
  | 'panda'
  | 'axolotl'
  | 'enderman'
  | 'skeleton'
  | 'bee'
  | 'sculk_hound'
  | 'sculk_wraith'
  | 'sculk_brute'
  | 'sculk_lurker'
  | 'sculk_titan'
  | 'aether_moa'
  | 'sky_ray';

export type ArmStyle = 'classic' | 'slim' | 'armored' | 'clawed' | 'crystal';

export interface SkinConfig {
  preset: SkinPresetId;
  morph: MorphType;
  armStyle: ArmStyle;
  armColor: string;
  skinTone: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  eyeColor: string;
  accessory: SkinAccessory;
}

export const DEFAULT_SKIN: SkinConfig = {
  preset: 'steve',
  morph: 'humanoid',
  armStyle: 'classic',
  armColor: '#d9a77e',
  skinTone: '#d9a77e',
  hairColor: '#4a2e18',
  shirtColor: '#06b6d4',
  pantsColor: '#3b4d8f',
  eyeColor: '#1e3a8a',
  accessory: 'none',
};

export const SKIN_PRESETS: Record<
  SkinPresetId,
  { label: string; category: 'Player' | 'Game Entity' | 'Fantasy'; config: SkinConfig }
> = {
  steve: {
    label: 'Classic Steve',
    category: 'Player',
    config: {
      preset: 'steve',
      morph: 'humanoid',
      armStyle: 'classic',
      armColor: '#d9a77e',
      skinTone: '#d9a77e',
      hairColor: '#4a2e18',
      shirtColor: '#06b6d4',
      pantsColor: '#3b4d8f',
      eyeColor: '#1e3a8a',
      accessory: 'none',
    },
  },
  alex: {
    label: 'Classic Alex',
    category: 'Player',
    config: {
      preset: 'alex',
      morph: 'humanoid',
      armStyle: 'slim',
      armColor: '#e8be98',
      skinTone: '#e8be98',
      hairColor: '#c25e1a',
      shirtColor: '#65a30d',
      pantsColor: '#5c4033',
      eyeColor: '#15803d',
      accessory: 'none',
    },
  },
  creeper: {
    label: 'Creeper Entity',
    category: 'Game Entity',
    config: {
      preset: 'creeper',
      morph: 'humanoid',
      armStyle: 'clawed',
      armColor: '#22c55e',
      skinTone: '#4ade80',
      hairColor: '#16a34a',
      shirtColor: '#22c55e',
      pantsColor: '#15803d',
      eyeColor: '#09090b',
      accessory: 'none',
    },
  },
  enderman: {
    label: 'Enderman Entity',
    category: 'Game Entity',
    config: {
      preset: 'enderman',
      morph: 'humanoid',
      armStyle: 'slim',
      armColor: '#18181b',
      skinTone: '#18181b',
      hairColor: '#09090b',
      shirtColor: '#1f1f24',
      pantsColor: '#0f0f12',
      eyeColor: '#d946ef',
      accessory: 'none',
    },
  },
  shark_diver: {
    label: 'Shark Fin Diver',
    category: 'Game Entity',
    config: {
      preset: 'shark_diver',
      morph: 'humanoid',
      armStyle: 'classic',
      armColor: '#475569',
      skinTone: '#64748b',
      hairColor: '#334155',
      shirtColor: '#475569',
      pantsColor: '#1e293b',
      eyeColor: '#0f172a',
      accessory: 'shark_fin',
    },
  },
  clownfish: {
    label: 'Reef Fish Entity',
    category: 'Game Entity',
    config: {
      preset: 'clownfish',
      morph: 'humanoid',
      armStyle: 'slim',
      armColor: '#f97316',
      skinTone: '#f97316',
      hairColor: '#ffffff',
      shirtColor: '#ea580c',
      pantsColor: '#ffffff',
      eyeColor: '#09090b',
      accessory: 'goggles',
    },
  },
  knight: {
    label: 'Royal Knight',
    category: 'Fantasy',
    config: {
      preset: 'knight',
      morph: 'humanoid',
      armStyle: 'armored',
      armColor: '#94a3b8',
      skinTone: '#d9a77e',
      hairColor: '#94a3b8',
      shirtColor: '#64748b',
      pantsColor: '#475569',
      eyeColor: '#1e293b',
      accessory: 'crown',
    },
  },
  wizard: {
    label: 'Dragon Mage',
    category: 'Fantasy',
    config: {
      preset: 'wizard',
      morph: 'humanoid',
      armStyle: 'crystal',
      armColor: '#a855f7',
      skinTone: '#c084fc',
      hairColor: '#581c87',
      shirtColor: '#7e22ce',
      pantsColor: '#3b0764',
      eyeColor: '#fde047',
      accessory: 'wings',
    },
  },
};

export interface BlockDefinition {
  id: BlockType;
  name: string;
  solid: boolean;
  transparent: boolean;
  liquid: boolean;
  crossPlant: boolean;
  lightLevel: number;
  category: 'terrain' | 'building' | 'ocean' | 'coral' | 'fantasy' | 'spawn_egg';
}

export const BLOCK_DEFS: Record<BlockType, BlockDefinition> = {
  [BlockId.Air]: { id: BlockId.Air, name: 'Air', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Grass]: { id: BlockId.Grass, name: 'Grass Block', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Dirt]: { id: BlockId.Dirt, name: 'Dirt', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Stone]: { id: BlockId.Stone, name: 'Stone', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Cobblestone]: { id: BlockId.Cobblestone, name: 'Cobblestone', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.Sand]: { id: BlockId.Sand, name: 'Sand', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Sandstone]: { id: BlockId.Sandstone, name: 'Sandstone', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.OakLog]: { id: BlockId.OakLog, name: 'Oak Log', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.OakLeaves]: { id: BlockId.OakLeaves, name: 'Oak Leaves', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.OakPlanks]: { id: BlockId.OakPlanks, name: 'Oak Planks', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.Glass]: { id: BlockId.Glass, name: 'Glass', solid: true, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.Bedrock]: { id: BlockId.Bedrock, name: 'Bedrock', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Water]: { id: BlockId.Water, name: 'Ocean Water', solid: false, transparent: true, liquid: true, crossPlant: false, lightLevel: 0, category: 'ocean' },
  [BlockId.BrainCoral]: { id: BlockId.BrainCoral, name: 'Brain Coral Block', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'coral' },
  [BlockId.TubeCoral]: { id: BlockId.TubeCoral, name: 'Tube Coral Block', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'coral' },
  [BlockId.FireCoral]: { id: BlockId.FireCoral, name: 'Fire Coral Block', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'coral' },
  [BlockId.HornCoral]: { id: BlockId.HornCoral, name: 'Horn Coral Block', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'coral' },
  [BlockId.BubbleCoral]: { id: BlockId.BubbleCoral, name: 'Bubble Coral Block', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'coral' },
  [BlockId.Kelp]: { id: BlockId.Kelp, name: 'Kelp', solid: false, transparent: true, liquid: true, crossPlant: true, lightLevel: 0, category: 'ocean' },
  [BlockId.Seagrass]: { id: BlockId.Seagrass, name: 'Seagrass', solid: false, transparent: true, liquid: true, crossPlant: true, lightLevel: 0, category: 'ocean' },
  [BlockId.CoralFanPink]: { id: BlockId.CoralFanPink, name: 'Brain Coral Fan', solid: false, transparent: true, liquid: true, crossPlant: true, lightLevel: 0, category: 'coral' },
  [BlockId.CoralFanBlue]: { id: BlockId.CoralFanBlue, name: 'Tube Coral Fan', solid: false, transparent: true, liquid: true, crossPlant: true, lightLevel: 0, category: 'coral' },
  [BlockId.CoralFanOrange]: { id: BlockId.CoralFanOrange, name: 'Fire Coral Fan', solid: false, transparent: true, liquid: true, crossPlant: true, lightLevel: 0, category: 'coral' },
  [BlockId.SeaPickle]: { id: BlockId.SeaPickle, name: 'Sea Pickle', solid: false, transparent: true, liquid: true, crossPlant: true, lightLevel: 12, category: 'ocean' },
  [BlockId.Prismarine]: { id: BlockId.Prismarine, name: 'Prismarine', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'ocean' },
  [BlockId.SeaLantern]: { id: BlockId.SeaLantern, name: 'Sea Lantern', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 15, category: 'ocean' },
  [BlockId.Torch]: { id: BlockId.Torch, name: 'Torch', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 14, category: 'building' },
  [BlockId.SnowGrass]: { id: BlockId.SnowGrass, name: 'Snowy Grass', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Ice]: { id: BlockId.Ice, name: 'Ice Block', solid: true, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Cactus]: { id: BlockId.Cactus, name: 'Cactus', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.TallGrass]: { id: BlockId.TallGrass, name: 'Tall Grass', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 0, category: 'terrain' },
  [BlockId.Poppy]: { id: BlockId.Poppy, name: 'Red Poppy', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 0, category: 'terrain' },
  [BlockId.Dandelion]: { id: BlockId.Dandelion, name: 'Dandelion', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 0, category: 'terrain' },
  [BlockId.BirchLog]: { id: BlockId.BirchLog, name: 'Birch Log', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.BirchLeaves]: { id: BlockId.BirchLeaves, name: 'Birch Leaves', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.SpruceLog]: { id: BlockId.SpruceLog, name: 'Spruce Log', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.SpruceLeaves]: { id: BlockId.SpruceLeaves, name: 'Spruce Leaves', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.CoalOre]: { id: BlockId.CoalOre, name: 'Coal Ore', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.IronOre]: { id: BlockId.IronOre, name: 'Iron Ore', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.GoldOre]: { id: BlockId.GoldOre, name: 'Gold Ore', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.DiamondOre]: { id: BlockId.DiamondOre, name: 'Diamond Ore', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.CraftingTable]: { id: BlockId.CraftingTable, name: 'Crafting Table', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.Brick]: { id: BlockId.Brick, name: 'Bricks', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.Bookshelf]: { id: BlockId.Bookshelf, name: 'Bookshelf', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.AmethystCrystal]: { id: BlockId.AmethystCrystal, name: 'Amethyst Crystal', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 10, category: 'fantasy' },
  [BlockId.GlowMushroom]: { id: BlockId.GlowMushroom, name: 'Glow Mushroom', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 12, category: 'fantasy' },
  [BlockId.MysticLeaves]: { id: BlockId.MysticLeaves, name: 'Enchanted Leaves', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 6, category: 'fantasy' },
  [BlockId.FairyLantern]: { id: BlockId.FairyLantern, name: 'Fairy Lantern', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 15, category: 'fantasy' },
  [BlockId.SwampGrass]: { id: BlockId.SwampGrass, name: 'Swamp Grass', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.LilyPad]: { id: BlockId.LilyPad, name: 'Lily Pad', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 0, category: 'ocean' },
  [BlockId.Reeds]: { id: BlockId.Reeds, name: 'Lake Reeds', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 0, category: 'ocean' },
  [BlockId.MossyStone]: { id: BlockId.MossyStone, name: 'Mossy Stone', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.CherryLeaves]: { id: BlockId.CherryLeaves, name: 'Cherry Leaves', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Vines]: { id: BlockId.Vines, name: 'Swamp Vines', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 0, category: 'terrain' },
  [BlockId.SnowBlock]: { id: BlockId.SnowBlock, name: 'Snow Peak', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.AcaciaLog]: { id: BlockId.AcaciaLog, name: 'Acacia Log', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.AcaciaLeaves]: { id: BlockId.AcaciaLeaves, name: 'Acacia Leaves', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.RedSand]: { id: BlockId.RedSand, name: 'Red Sand', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Terracotta]: { id: BlockId.Terracotta, name: 'Terracotta', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.Sculk]: { id: BlockId.Sculk, name: 'Sculk Block', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 8, category: 'terrain' },
  [BlockId.Deepslate]: { id: BlockId.Deepslate, name: 'Deepslate', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.JungleLog]: { id: BlockId.JungleLog, name: 'Jungle Log', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.JungleLeaves]: { id: BlockId.JungleLeaves, name: 'Jungle Leaves', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.Bamboo]: { id: BlockId.Bamboo, name: 'Bamboo', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 0, category: 'terrain' },
  [BlockId.DarkOakLog]: { id: BlockId.DarkOakLog, name: 'Dark Oak Log', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'building' },
  [BlockId.DarkOakLeaves]: { id: BlockId.DarkOakLeaves, name: 'Dark Oak Leaves', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'terrain' },
  [BlockId.CaveCrystal]: { id: BlockId.CaveCrystal, name: 'Crystal Cluster', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 14, category: 'fantasy' },
  [BlockId.SpawnEggCarp]: { id: BlockId.SpawnEggCarp, name: 'Carp Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggShark]: { id: BlockId.SpawnEggShark, name: 'Shark Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggDolphin]: { id: BlockId.SpawnEggDolphin, name: 'Dolphin Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggTurtle]: { id: BlockId.SpawnEggTurtle, name: 'Turtle Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggFrog]: { id: BlockId.SpawnEggFrog, name: 'Frog Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggWolf]: { id: BlockId.SpawnEggWolf, name: 'Wolf Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggCow]: { id: BlockId.SpawnEggCow, name: 'Cow Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggPig]: { id: BlockId.SpawnEggPig, name: 'Pig Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggSheep]: { id: BlockId.SpawnEggSheep, name: 'Sheep Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggDino]: { id: BlockId.SpawnEggDino, name: 'Dinosaur Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggBird]: { id: BlockId.SpawnEggBird, name: 'Eagle Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggWarden]: { id: BlockId.SpawnEggWarden, name: 'Warden Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggStalker]: { id: BlockId.SpawnEggStalker, name: 'Stalker Spawn Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.AetherGrass]: { id: BlockId.AetherGrass, name: 'Aether Grass', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 4, category: 'fantasy' },
  [BlockId.AetherStone]: { id: BlockId.AetherStone, name: 'Holystone', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 0, category: 'fantasy' },
  [BlockId.CloudBlock]: { id: BlockId.CloudBlock, name: 'Aercloud', solid: true, transparent: true, liquid: false, crossPlant: false, lightLevel: 4, category: 'fantasy' },
  [BlockId.SpawnEggSculkHound]: { id: BlockId.SpawnEggSculkHound, name: 'Sculk Hound Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggSculkWraith]: { id: BlockId.SpawnEggSculkWraith, name: 'Sculk Wraith Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggSculkBrute]: { id: BlockId.SpawnEggSculkBrute, name: 'Sculk Brute Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggAetherMoa]: { id: BlockId.SpawnEggAetherMoa, name: 'Aether Moa Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggSkyRay]: { id: BlockId.SpawnEggSkyRay, name: 'Sky Ray Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggPhoenix]: { id: BlockId.SpawnEggPhoenix, name: 'Aether Phoenix Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SculkSensor]: { id: BlockId.SculkSensor, name: 'Sculk Sensor', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 10, category: 'fantasy' },
  [BlockId.SculkShrieker]: { id: BlockId.SculkShrieker, name: 'Sculk Shrieker', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 11, category: 'fantasy' },
  [BlockId.SculkCatalyst]: { id: BlockId.SculkCatalyst, name: 'Sculk Catalyst', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 12, category: 'fantasy' },
  [BlockId.ReinforcedDeepslate]: { id: BlockId.ReinforcedDeepslate, name: 'Reinforced Deepslate', solid: true, transparent: false, liquid: false, crossPlant: false, lightLevel: 2, category: 'building' },
  [BlockId.SculkTendril]: { id: BlockId.SculkTendril, name: 'Sculk Tendril', solid: false, transparent: true, liquid: false, crossPlant: true, lightLevel: 9, category: 'fantasy' },
  [BlockId.SpawnEggSculkLurker]: { id: BlockId.SpawnEggSculkLurker, name: 'Sculk Lurker Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
  [BlockId.SpawnEggSculkTitan]: { id: BlockId.SpawnEggSculkTitan, name: 'Sculk Titan Egg', solid: false, transparent: true, liquid: false, crossPlant: false, lightLevel: 0, category: 'spawn_egg' },
};

export const PLACEABLE_BLOCKS: BlockType[] = [
  BlockId.Grass,
  BlockId.SwampGrass,
  BlockId.Dirt,
  BlockId.Stone,
  BlockId.Deepslate,
  BlockId.ReinforcedDeepslate,
  BlockId.Sculk,
  BlockId.SculkCatalyst,
  BlockId.SculkSensor,
  BlockId.SculkShrieker,
  BlockId.SculkTendril,
  BlockId.MossyStone,
  BlockId.Cobblestone,
  BlockId.Sand,
  BlockId.RedSand,
  BlockId.Terracotta,
  BlockId.Sandstone,
  BlockId.SnowGrass,
  BlockId.SnowBlock,
  BlockId.Ice,
  BlockId.Cactus,
  BlockId.OakLog,
  BlockId.OakPlanks,
  BlockId.OakLeaves,
  BlockId.CherryLeaves,
  BlockId.BirchLog,
  BlockId.BirchLeaves,
  BlockId.SpruceLog,
  BlockId.SpruceLeaves,
  BlockId.AcaciaLog,
  BlockId.AcaciaLeaves,
  BlockId.JungleLog,
  BlockId.JungleLeaves,
  BlockId.DarkOakLog,
  BlockId.DarkOakLeaves,
  BlockId.Bamboo,
  BlockId.TallGrass,
  BlockId.Poppy,
  BlockId.Dandelion,
  BlockId.Reeds,
  BlockId.LilyPad,
  BlockId.Vines,
  BlockId.CraftingTable,
  BlockId.Brick,
  BlockId.Bookshelf,
  BlockId.Glass,
  BlockId.Torch,
  BlockId.DiamondOre,
  BlockId.GoldOre,
  BlockId.IronOre,
  BlockId.CoalOre,
  BlockId.Prismarine,
  BlockId.SeaLantern,
  BlockId.BrainCoral,
  BlockId.TubeCoral,
  BlockId.FireCoral,
  BlockId.HornCoral,
  BlockId.BubbleCoral,
  BlockId.Kelp,
  BlockId.Seagrass,
  BlockId.CoralFanPink,
  BlockId.CoralFanBlue,
  BlockId.CoralFanOrange,
  BlockId.SeaPickle,
  BlockId.AmethystCrystal,
  BlockId.CaveCrystal,
  BlockId.GlowMushroom,
  BlockId.MysticLeaves,
  BlockId.FairyLantern,
  BlockId.Water,
  BlockId.AetherGrass,
  BlockId.AetherStone,
  BlockId.CloudBlock,
  BlockId.SpawnEggCarp,
  BlockId.SpawnEggShark,
  BlockId.SpawnEggDolphin,
  BlockId.SpawnEggTurtle,
  BlockId.SpawnEggFrog,
  BlockId.SpawnEggWolf,
  BlockId.SpawnEggCow,
  BlockId.SpawnEggPig,
  BlockId.SpawnEggSheep,
  BlockId.SpawnEggDino,
  BlockId.SpawnEggBird,
  BlockId.SpawnEggWarden,
  BlockId.SpawnEggStalker,
  BlockId.SpawnEggSculkHound,
  BlockId.SpawnEggSculkWraith,
  BlockId.SpawnEggSculkBrute,
  BlockId.SpawnEggSculkLurker,
  BlockId.SpawnEggSculkTitan,
  BlockId.SpawnEggAetherMoa,
  BlockId.SpawnEggSkyRay,
  BlockId.SpawnEggPhoenix,
];

export const DEFAULT_HOTBAR: BlockType[] = [
  BlockId.Grass,
  BlockId.Cobblestone,
  BlockId.OakPlanks,
  BlockId.OakLog,
  BlockId.CraftingTable,
  BlockId.Glass,
  BlockId.BrainCoral,
  BlockId.Kelp,
  BlockId.SpawnEggCarp,
];

export interface WorldConfig {
  id: string;
  name: string;
  seed: number;
  gameMode: GameMode;
  worldType?: WorldType;
  fantasyMode?: boolean;
  createdAt: number;
  isMultiplayer?: boolean;
  serverId?: string;
}

export interface ServerInfo {
  id: string;
  name: string;
  motd: string;
  address: string;
  gameMode: GameMode;
  worldType?: WorldType;
  seed: number;
  playersOnline: number;
  maxPlayers: number;
  official: boolean;
  fantasyMode?: boolean;
}

export interface RemotePlayer {
  id: string;
  name: string;
  skinColor: string;
  skin?: SkinConfig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  isSwimming: boolean;
  heldBlock: BlockType;
  swinging: boolean;
  health: number;
}

export interface SharkEntityState {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'chase' | 'bite';
  targetPlayerId: string | null;
  biteTimer: number;
  species: 'great_white' | 'reef_shark';
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  system?: boolean;
  timestamp: number;
}

export interface PlayerOptions {
  playerName: string;
  skinColor: string;
  skin: SkinConfig;
  renderDistance: number;
  touchControls: 'auto' | 'on' | 'off';
  autoJump?: boolean;
  soundEnabled: boolean;
  fov: number;
  fantasyMode: boolean;
}

export const SEA_LEVEL = 24;
export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 64;
