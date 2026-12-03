import { SEA_LEVEL } from './types.ts';

export function hash2D(x: number, z: number, seed: number): number {
  let h = (x * 374761393 + z * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

export function hash3D(x: number, y: number, z: number, seed: number): number {
  let h = (x * 374761393 + y * 982451653 + z * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function valueNoise2D(x: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;

  const u = fade(xf);
  const v = fade(zf);

  const aa = hash2D(xi, zi, seed);
  const ba = hash2D(xi + 1, zi, seed);
  const ab = hash2D(xi, zi + 1, seed);
  const bb = hash2D(xi + 1, zi + 1, seed);

  const x1 = lerp(aa, ba, u);
  const x2 = lerp(ab, bb, u);
  return lerp(x1, x2, v);
}

export function valueNoise3D(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = x - xi;
  const yf = y - yi;
  const zf = z - zi;

  const u = fade(xf);
  const v = fade(yf);
  const w = fade(zf);

  const c000 = hash3D(xi, yi, zi, seed);
  const c100 = hash3D(xi + 1, yi, zi, seed);
  const c010 = hash3D(xi, yi + 1, zi, seed);
  const c110 = hash3D(xi + 1, yi + 1, zi, seed);
  const c001 = hash3D(xi, yi, zi + 1, seed);
  const c101 = hash3D(xi + 1, yi, zi + 1, seed);
  const c011 = hash3D(xi, yi + 1, zi + 1, seed);
  const c111 = hash3D(xi + 1, yi + 1, zi + 1, seed);

  const x00 = lerp(c000, c100, u);
  const x10 = lerp(c010, c110, u);
  const x01 = lerp(c001, c101, u);
  const x11 = lerp(c011, c111, u);

  const y0 = lerp(x00, x10, v);
  const y1 = lerp(x01, x11, v);

  return lerp(y0, y1, w);
}

export function fbm2D(x: number, z: number, seed: number, octaves = 4): number {
  let total = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxValue = 0;

  for (let i = 0; i < octaves; i++) {
    total += valueNoise2D(x * frequency, z * frequency, seed + i * 97) * amplitude;
    maxValue += amplitude;
    amplitude *= 0.5;
    frequency *= 2.02;
  }

  return total / maxValue;
}

export type BiomeType =
  | 'plains'
  | 'forest'
  | 'mountains'
  | 'swamp'
  | 'lake'
  | 'desert'
  | 'snowy_taiga'
  | 'badlands'
  | 'savanna'
  | 'jungle'
  | 'deep_dark'
  | 'beach'
  | 'coral_reef'
  | 'deep_ocean'
  | 'big_ocean'
  | 'kelp_forest'
  | 'fantasy_grove';

/**
 * Vast Mainland Continent Terrain Generator:
 * - Guaranteed Mainland Spawn (no tiny island)
 * - Diverse Biomes: Plains, Oak/Birch/Cherry Forests, High Snow-Capped Mountains, Swamps, Deserts, Snowy Taiga
 * - Inland Lakes & Ponds nestled across mainland valleys
 * - Expansive Coral Reefs, Kelp Forests, Ocean & Massive Big Ocean beyond the coasts!
 */
export function getTerrainHeight(
  wx: number,
  wz: number,
  seed: number,
  fantasyMode = false,
): {
  height: number;
  biome: BiomeType;
  temperature: number;
  moisture: number;
  isPond: boolean;
} {
  const distFromSpawn = Math.sqrt(wx * wx + wz * wz);

  const continent = fbm2D(wx * 0.006, wz * 0.006, seed, 4);
  const detail = fbm2D(wx * 0.048, wz * 0.048, seed + 501, 3);
  const ridge = fbm2D(wx * 0.024, wz * 0.024, seed + 881, 3);
  const temperature = fbm2D(wx * 0.009, wz * 0.009, seed + 2029, 3);
  const moisture = fbm2D(wx * 0.01, wz * 0.01, seed + 3079, 3);
  const reefNoise = fbm2D(wx * 0.036, wz * 0.036, seed + 1237, 2);
  const lakeNoise = fbm2D(wx * 0.024, wz * 0.024, seed + 5113, 2);
  const pondNoise = fbm2D(wx * 0.068, wz * 0.068, seed + 6217, 2);

  // Broad mainland continent around spawn; transitions cleanly eastward/outer edges into Big Ocean
  const mainlandShelf = Math.max(0, 1 - distFromSpawn / 72) * 0.24;
  const coastSlope = wx > 24 ? -Math.min(0.48, (wx - 24) * 0.0115) : 0.08;

  const elevation = continent * 0.52 + detail * 0.2 + ridge * 0.14 + mainlandShelf + coastSlope;

  // Safe flat mainland spawn clearing (no island spawn)
  if (distFromSpawn < 8) {
    return {
      height: Math.max(SEA_LEVEL + 2, Math.floor(SEA_LEVEL + 2 + detail * 2.2)),
      biome: 'plains',
      temperature,
      moisture,
      isPond: false,
    };
  }

  // Scenic Pond right near spawn (-14, 11) + Scenic Lake (-28, -12) so ponds & lakes are immediately discoverable
  const dNearPond = Math.hypot(wx + 14, wz - 11);
  if (dNearPond < 5.5) {
    const pondDepth = dNearPond < 3 ? 2 : 1;
    return {
      height: SEA_LEVEL - pondDepth,
      biome: 'lake',
      temperature,
      moisture,
      isPond: true,
    };
  }
  const dNearLake = Math.hypot(wx + 27, wz + 11);
  if (dNearLake < 9.5) {
    const lakeDepth = Math.max(1, Math.floor((9.5 - dNearLake) * 0.55));
    return {
      height: Math.max(16, SEA_LEVEL - lakeDepth),
      biome: 'lake',
      temperature,
      moisture,
      isPond: false,
    };
  }

  // Big Ocean far offshore & east beyond coral reefs
  if (elevation < 0.24 || wx > 62 || distFromSpawn > 112) {
    const abyssFactor = Math.min(1, Math.max(0, (0.36 - elevation) * 2.2));
    const floorH = Math.max(4, Math.floor(SEA_LEVEL - 10 - abyssFactor * 9 - detail * 3));
    return { height: floorH, biome: 'big_ocean', temperature, moisture, isPond: false };
  }

  // Deep Dark Ancient Sculk Crater (near (-20, 22) so players can encounter the Warden)
  const dDeepDark = Math.hypot(wx + 20, wz - 22);
  if (dDeepDark < 10.5) {
    const basin = Math.max(0, Math.floor((10.5 - dDeepDark) * 0.65));
    return {
      height: Math.max(19, SEA_LEVEL + 2 - basin),
      biome: 'deep_dark',
      temperature,
      moisture,
      isPond: false,
    };
  }

  // Land zones
  if (elevation > 0.44) {
    // 1. Inland Lakes (deep scenic basins nestled in valleys)
    if (distFromSpawn > 11 && wx < 24 && lakeNoise > 0.65 && ridge < 0.6) {
      const depth = Math.min(6, Math.floor((lakeNoise - 0.65) * 28) + 2);
      return {
        height: Math.max(15, SEA_LEVEL - depth),
        biome: 'lake',
        temperature,
        moisture,
        isPond: false,
      };
    }

    // 2. Small Freshwater Ponds & Desert Oases
    if (distFromSpawn > 8 && wx < 25 && pondNoise > 0.69 && ridge < 0.59) {
      const depth = Math.min(3, Math.floor((pondNoise - 0.69) * 18) + 1);
      return {
        height: Math.max(19, SEA_LEVEL - depth),
        biome: temperature > 0.67 && moisture < 0.46 ? 'desert' : 'lake',
        temperature,
        moisture,
        isPond: true,
      };
    }

    // 3. Swamps (south marsh near spawn + humid lowland marshes with lily pads & willow vines)
    const inSouthSwamp = wz > 17 && wz < 42 && wx > -8 && wx < 21 && ridge < 0.62;
    if (inSouthSwamp || (distFromSpawn > 12 && moisture > 0.59 && temperature > 0.38 && elevation < 0.56 && ridge < 0.57)) {
      const swampBase = SEA_LEVEL + (detail > 0.54 ? 1 : detail > 0.40 ? 0 : -1);
      return {
        height: swampBase,
        biome: 'swamp',
        temperature,
        moisture,
        isPond: swampBase < SEA_LEVEL,
      };
    }

    // 4. Stepped Red Mesa & Terracotta Badlands Canyons
    const inWestMesa = wx < -34 && wz < -18 && wz > -56;
    if (inWestMesa || (distFromSpawn > 24 && temperature > 0.70 && moisture < 0.45 && ridge > 0.52)) {
      const rawStep = Math.floor((ridge - 0.35) * 34 + detail * 6);
      const mesaH = Math.min(50, Math.max(SEA_LEVEL + 3, SEA_LEVEL + 3 + Math.floor(rawStep / 3) * 3));
      return {
        height: mesaH,
        biome: 'badlands',
        temperature,
        moisture,
        isPond: false,
      };
    }

    // 5. High Snow-Capped Mountains (northern range visible from spawn + ridge peaks)
    const inNorthRange = wz < -18 && wz > -54 && wx > -32 && wx < 22;
    if (inNorthRange || (distFromSpawn > 14 && (ridge > 0.58 || elevation > 0.64))) {
      const rangeDist = inNorthRange ? Math.max(0, 1 - Math.abs(wz + 34) / 20) : 0;
      const peakBoost = Math.max(0, ridge - 0.48) * 52 + Math.max(0, elevation - 0.5) * 26 + rangeDist * 19;
      const mtnH = Math.min(56, Math.max(SEA_LEVEL + 6, Math.floor(SEA_LEVEL + 4 + peakBoost + detail * 6)));
      return {
        height: mtnH,
        biome: 'mountains',
        temperature,
        moisture,
        isPond: false,
      };
    }

    // 6. Rolling Plains, Forests, Jungles, Savannas, Deserts, Snowy Taiga, Fantasy Groves
    const hillAmp = temperature < 0.36 ? 28 : temperature > 0.68 ? 20 : 25;
    const landH = SEA_LEVEL + 1 + Math.floor((elevation - 0.44) * hillAmp + (ridge - 0.45) * 9);
    const clampedH = Math.max(SEA_LEVEL + 1, Math.min(48, landH));

    let biome: BiomeType = 'plains';
    if (fantasyMode && (moisture > 0.46 || distFromSpawn > 14)) {
      biome = 'fantasy_grove';
    } else if (wx < -8 && wz > 6 && wz < 42 && !inSouthSwamp) {
      biome = 'jungle';
    } else if (wx > 8 && wz < -6 && wz > -19) {
      biome = 'savanna';
    } else if (temperature < 0.34 && distFromSpawn > 18) {
      biome = 'snowy_taiga';
    } else if (temperature > 0.68 && moisture < 0.46 && distFromSpawn > 20) {
      biome = 'desert';
    } else if (temperature > 0.55 && moisture < 0.54 && distFromSpawn > 14) {
      biome = 'savanna';
    } else if (moisture > 0.54 && temperature > 0.52) {
      biome = 'jungle';
    } else if (moisture > 0.44 || wx < -8) {
      biome = 'forest';
    } else {
      biome = 'plains';
    }

    return { height: clampedH, biome, temperature, moisture, isPond: false };
  }

  // Sandy Coastline / Beach
  if (elevation > 0.40) {
    const beachH = SEA_LEVEL + Math.floor((elevation - 0.40) * 24);
    return {
      height: beachH,
      biome: temperature < 0.35 ? 'snowy_taiga' : 'beach',
      temperature,
      moisture,
      isPond: false,
    };
  }

  // Coastal Ocean, Coral Reefs, Kelp Forests & Deep Ocean
  const depthFactor = Math.max(0, (0.40 - elevation) / 0.40);
  const floorH = Math.max(5, Math.floor(SEA_LEVEL - 2 - depthFactor * 17));

  if (floorH >= 13 && reefNoise > 0.48) {
    return { height: floorH, biome: 'coral_reef', temperature, moisture, isPond: false };
  }
  if (floorH >= 9 && reefNoise <= 0.48 && detail > 0.42) {
    return { height: floorH, biome: 'kelp_forest', temperature, moisture, isPond: false };
  }
  return { height: floorH, biome: 'deep_ocean', temperature, moisture, isPond: false };
}

export function isCaveAt(wx: number, wy: number, wz: number, seed: number): boolean {
  if (wy <= 2 || wy >= 46) return false;
  const n = valueNoise3D(wx * 0.08, wy * 0.11, wz * 0.08, seed + 4441);
  return n > 0.74;
}
