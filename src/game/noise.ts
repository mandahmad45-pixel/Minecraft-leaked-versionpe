import { SEA_LEVEL, type WorldType } from './types.ts';

export function hash2D(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function hash3D(x: number, y: number, z: number, seed: number): number {
  let h =
    (Math.imul(x | 0, 374761393) +
      Math.imul(y | 0, 982451653) +
      Math.imul(z | 0, 668265263) +
      Math.imul(seed | 0, 1442695041)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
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
  | 'fantasy_grove'
  | 'aether_island'
  | 'aether_sky';

export interface AetherColumnData {
  solid: boolean;
  topY: number;
  bottomY: number;
  hasPond: boolean;
  cloudY: number | null;
  biome: 'aether_island' | 'aether_sky';
}

export function getAetherColumn(wx: number, wz: number, seed: number): AetherColumnData {
  const detail = fbm2D(wx * 0.055, wz * 0.055, seed + 4111, 3);
  const skyIslandNoise = fbm2D(wx * 0.032, wz * 0.032, seed + 7919, 3);
  const altNoise = fbm2D(wx * 0.018, wz * 0.018, seed + 8329, 2);
  const cloudNoise = fbm2D(wx * 0.045, wz * 0.045, seed + 9011, 2);
  const cloudY = cloudNoise > 0.72 ? 12 + Math.floor((cloudNoise - 0.72) * 14) : null;

  const upperIslands: Array<{ cx: number; cz: number; r: number; topBase: number; thick: number }> = [
    { cx: 0, cz: 0, r: 17.5, topBase: 38, thick: 10 },
    { cx: 26, cz: -14, r: 11.5, topBase: 42, thick: 8 },
    { cx: -25, cz: 17, r: 12.5, topBase: 40, thick: 9 },
    { cx: 16, cz: 27, r: 10.5, topBase: 35, thick: 7 },
    { cx: -22, cz: -25, r: 13.0, topBase: 44, thick: 9 },
    { cx: 45, cz: 12, r: 14.0, topBase: 45, thick: 10 },
    { cx: -43, cz: -8, r: 13.5, topBase: 37, thick: 8 },
    { cx: -4, cz: -42, r: 12.0, topBase: 47, thick: 9 },
    { cx: 10, cz: 46, r: 13.0, topBase: 39, thick: 8 },
  ];

  for (let i = 0; i < upperIslands.length; i++) {
    const isl = upperIslands[i];
    const d = Math.hypot(wx - isl.cx, wz - isl.cz);
    const effR = isl.r + (detail - 0.5) * 4.2;
    if (d < effR) {
      const tNorm = 1 - d / effR;
      const topY = Math.min(52, Math.floor(isl.topBase + Math.pow(tNorm, 0.7) * 3 + detail * 2.4));
      const depth = Math.max(2, Math.floor(Math.pow(tNorm, 0.55) * isl.thick + detail * 2.2));
      const hasPond = i === 0 && Math.hypot(wx + 6, wz - 5) < 3.6;
      return {
        solid: true,
        topY,
        bottomY: Math.max(18, topY - depth),
        hasPond,
        cloudY,
        biome: 'aether_island',
      };
    }
  }

  if (skyIslandNoise > 0.625) {
    const str = (skyIslandNoise - 0.625) / 0.375;
    const topY = Math.min(52, Math.floor(33 + altNoise * 14 + str * 4 + detail * 2));
    const depth = Math.max(2, Math.floor(2 + str * 9));
    return {
      solid: true,
      topY,
      bottomY: Math.max(18, topY - depth),
      hasPond: false,
      cloudY,
      biome: 'aether_island',
    };
  }

  return {
    solid: false,
    topY: 0,
    bottomY: 0,
    hasPond: false,
    cloudY,
    biome: 'aether_sky',
  };
}

/**
 * Vast Terrain Generator supporting Normal, Infinite, Flat, Islands & The Aether (Upper Islands)
 */
export function getTerrainHeight(
  wx: number,
  wz: number,
  seed: number,
  fantasyMode = false,
  worldType: WorldType = 'normal',
): {
  height: number;
  biome: BiomeType;
  temperature: number;
  moisture: number;
  isPond: boolean;
} {
  if (worldType === 'flat') {
    const t = fbm2D(wx * 0.01, wz * 0.01, seed + 2029, 2);
    const m = fbm2D(wx * 0.01, wz * 0.01, seed + 3079, 2);
    return {
      height: SEA_LEVEL,
      biome: fantasyMode ? 'fantasy_grove' : 'plains',
      temperature: t,
      moisture: m,
      isPond: false,
    };
  }

  if (worldType === 'aether') {
    const col = getAetherColumn(wx, wz, seed);
    return {
      height: col.solid ? col.topY : 6,
      biome: col.biome,
      temperature: 0.55,
      moisture: 0.65,
      isPond: col.hasPond,
    };
  }

  const distFromSpawn = Math.sqrt(wx * wx + wz * wz);

  const continent = fbm2D(wx * 0.006, wz * 0.006, seed, 4);
  const detail = fbm2D(wx * 0.048, wz * 0.048, seed + 501, 3);
  const ridge = fbm2D(wx * 0.024, wz * 0.024, seed + 881, 3);
  const temperature = fbm2D(wx * 0.009, wz * 0.009, seed + 2029, 3);
  const moisture = fbm2D(wx * 0.01, wz * 0.01, seed + 3079, 3);
  const reefNoise = fbm2D(wx * 0.036, wz * 0.036, seed + 1237, 2);
  const lakeNoise = fbm2D(wx * 0.024, wz * 0.024, seed + 5113, 2);
  const pondNoise = fbm2D(wx * 0.068, wz * 0.068, seed + 6217, 2);

  // Islands world mode: spawn on a scenic archipelago island surrounded by ocean & islands in every direction
  if (worldType === 'islands') {
    const spawnDist = Math.hypot(wx, wz);
    const spawnEdge = 17.5 + (detail - 0.5) * 5.0;
    if (spawnDist < spawnEdge) {
      const tNorm = 1 - spawnDist / spawnEdge;
      if (tNorm < 0.24) {
        return {
          height: SEA_LEVEL + (tNorm > 0.11 ? 1 : 0),
          biome: 'beach',
          temperature,
          moisture,
          isPond: false,
        };
      }
      const h = Math.floor(SEA_LEVEL + 1 + Math.pow((tNorm - 0.24) / 0.76, 0.85) * 6 + detail * 2.5);
      return {
        height: h,
        biome: fantasyMode ? 'fantasy_grove' : moisture > 0.52 ? 'forest' : 'plains',
        temperature,
        moisture,
        isPond: false,
      };
    }

    const nearbyArchipelago: Array<{ cx: number; cz: number; r: number; peak: number; biome: BiomeType }> = [
      { cx: 34, cz: 10, r: 13, peak: 9, biome: 'jungle' },
      { cx: -32, cz: -18, r: 14, peak: 11, biome: 'forest' },
      { cx: -14, cz: 36, r: 12, peak: 8, biome: 'beach' },
      { cx: 24, cz: -34, r: 15, peak: 13, biome: 'savanna' },
      { cx: -46, cz: 22, r: 18, peak: 16, biome: 'badlands' },
      { cx: 52, cz: -14, r: 20, peak: 18, biome: 'snowy_taiga' },
    ];
    for (const isl of nearbyArchipelago) {
      const d = Math.hypot(wx - isl.cx, wz - isl.cz);
      const effR = isl.r + (detail - 0.5) * 4.5;
      if (d < effR) {
        const tNorm = 1 - d / effR;
        if (tNorm < 0.25) {
          return {
            height: SEA_LEVEL + (tNorm > 0.12 ? 1 : 0),
            biome: isl.biome === 'snowy_taiga' ? 'snowy_taiga' : 'beach',
            temperature,
            moisture,
            isPond: false,
          };
        }
        const h = Math.min(48, Math.floor(SEA_LEVEL + 1 + Math.pow((tNorm - 0.25) / 0.75, 0.85) * isl.peak + detail * 3));
        return {
          height: h,
          biome: fantasyMode ? 'fantasy_grove' : isl.biome,
          temperature,
          moisture,
          isPond: false,
        };
      }
    }

    const islCluster = fbm2D(wx * 0.017, wz * 0.017, seed + 9103, 3);
    if (islCluster > 0.575) {
      const str = (islCluster - 0.575) / 0.425;
      const h = Math.min(48, Math.floor(SEA_LEVEL + str * 18 + detail * 3.5));
      const b: BiomeType =
        h <= SEA_LEVEL + 1
          ? 'beach'
          : fantasyMode
            ? 'fantasy_grove'
            : temperature < 0.34
              ? 'snowy_taiga'
              : temperature > 0.68 && moisture < 0.46
                ? 'badlands'
                : moisture > 0.56
                  ? 'jungle'
                  : 'forest';
      return { height: h, biome: b, temperature, moisture, isPond: false };
    }

    const abyss = Math.max(0, 0.575 - islCluster) * 3.2;
    const floorH = Math.max(5, Math.floor(SEA_LEVEL - 3 - abyss * 14 - detail * 3));
    if (floorH >= 13 && reefNoise > 0.48) {
      return { height: floorH, biome: 'coral_reef', temperature, moisture, isPond: false };
    }
    if (floorH >= 9 && detail > 0.44) {
      return { height: floorH, biome: 'kelp_forest', temperature, moisture, isPond: false };
    }
    return { height: floorH, biome: floorH < 11 ? 'big_ocean' : 'deep_ocean', temperature, moisture, isPond: false };
  }

  // Broad mainland continent around spawn; 'infinite' expands seamlessly in all directions without eastern cutoff
  const isInfinite = worldType === 'infinite';
  const mainlandShelf = Math.max(0, 1 - distFromSpawn / (isInfinite ? 110 : 84)) * 0.25;
  const coastSlope = !isInfinite && wx > 18 ? -Math.min(0.56, (wx - 18) * 0.0155) : isInfinite ? 0.08 : 0.1;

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

  // Offshore Islands & Giant Islands out in the Ocean / Big Ocean
  const islandNoise = fbm2D(wx * 0.0115, wz * 0.0115, seed + 9103, 3);
  const inOceanZone = isInfinite
    ? elevation < 0.34
    : elevation < 0.26 || wx > 46 || distFromSpawn > 118;

  // Named Showcase Islands & Giant Islands (visible from eastern ocean + explorer horizons)
  const islandSpecs: Array<{
    cx: number;
    cz: number;
    r: number;
    peak: number;
    biome: BiomeType;
    giant: boolean;
  }> = [
    { cx: 52, cz: 16, r: 9.5, peak: 7, biome: 'beach', giant: false },      // Tropical Palm Island near coast
    { cx: 68, cz: -28, r: 12.5, peak: 10, biome: 'jungle', giant: false },  // Rainforest Island
    { cx: 88, cz: -14, r: 24.0, peak: 22, biome: 'jungle', giant: true },   // Giant Jungle Mountain Island
    { cx: 92, cz: 42, r: 21.0, peak: 18, biome: 'badlands', giant: true },  // Giant Mesa Canyon Island
    { cx: -74, cz: 54, r: 19.0, peak: 15, biome: 'savanna', giant: true },  // Giant Acacia Plateau Island
    { cx: 44, cz: -68, r: 17.5, peak: 16, biome: 'snowy_taiga', giant: true }, // Giant Alpine Taiga Island
    { cx: 42, cz: 46, r: 10.5, peak: 8, biome: 'forest', giant: false },    // Birch & Giant Oak Island
  ];

  for (const isl of islandSpecs) {
    const d = Math.hypot(wx - isl.cx, wz - isl.cz);
    const edgeJitter = (detail - 0.5) * (isl.giant ? 6.5 : 3.2);
    const effR = isl.r + edgeJitter;
    if (d < effR) {
      const tNorm = 1 - d / effR;
      const shoreBand = isl.giant ? 0.22 : 0.30;
      if (tNorm < shoreBand) {
        const beachH = SEA_LEVEL + (tNorm > shoreBand * 0.45 ? 1 : 0);
        return {
          height: beachH,
          biome: isl.biome === 'snowy_taiga' ? 'snowy_taiga' : 'beach',
          temperature,
          moisture,
          isPond: false,
        };
      }
      const coreFactor = (tNorm - shoreBand) / (1 - shoreBand);
      let h = Math.floor(SEA_LEVEL + 1 + Math.pow(coreFactor, 0.85) * isl.peak + detail * 3.5 + ridge * 3.0);
      let chosenBiome: BiomeType = fantasyMode ? 'fantasy_grove' : isl.biome;
      if (isl.biome === 'badlands') {
        h = SEA_LEVEL + 2 + Math.floor((h - SEA_LEVEL) / 3) * 3;
      } else if (isl.giant && coreFactor > 0.72 && isl.biome === 'jungle') {
        chosenBiome = 'mountains';
        h += 4;
      }
      return {
        height: Math.min(50, Math.max(SEA_LEVEL + 1, h)),
        biome: chosenBiome,
        temperature,
        moisture,
        isPond: false,
      };
    }
  }

  // Endless Procedural Islands & Giant Islands deep in outer oceans
  if (inOceanZone && distFromSpawn > 54 && islandNoise > 0.635) {
    const str = (islandNoise - 0.635) / 0.365; // 0..1
    const isGiantProc = str > 0.42;
    const h = Math.min(48, Math.floor(SEA_LEVEL + str * (isGiantProc ? 24 : 11) + detail * 4));
    const procBiome: BiomeType =
      h <= SEA_LEVEL + 1
        ? 'beach'
        : fantasyMode
          ? 'fantasy_grove'
          : temperature < 0.35
            ? 'snowy_taiga'
            : temperature > 0.67 && moisture < 0.46
              ? 'badlands'
              : moisture > 0.56
                ? 'jungle'
                : 'forest';
    return { height: h, biome: procBiome, temperature, moisture, isPond: false };
  }

  // Big Ocean far offshore & east beyond coral reefs
  if (inOceanZone) {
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

function distToSegmentSq3D(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const vz = bz - az;
  const lenSq = vx * vx + vy * vy + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy + (pz - az) * vz) / lenSq)) : 0;
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  const dz = pz - (az + t * vz);
  return dx * dx + dy * dy + dz * dz;
}

export function isCaveEntranceAt(wx: number, wy: number, wz: number): boolean {
  if (wy < 9 || wy > 38) return false;
  // Two natural walk-in cave tunnels opening near mainland spawn into deep mountain crystal/sculk caverns
  if (distToSegmentSq3D(wx, wy, wz, 4, 28, -11, 6, 13, -22) < 8.5) return true;
  if (distToSegmentSq3D(wx, wy, wz, -4, 27, 21, -4, 13, 35) < 8.5) return true;
  return false;
}

export function isCaveAt(wx: number, wy: number, wz: number, seed: number): boolean {
  if (wy <= 3 || wy >= 48) return false;
  if (isCaveEntranceAt(wx, wy, wz)) return true;

  // Scenic underground crystal/sculk caverns under Northern & Southern Mountains
  if (Math.hypot(wx - 6, (wy - 13) * 1.4, wz + 22) < 9.5) return true;
  if (Math.hypot(wx + 4, (wy - 13) * 1.4, wz - 35) < 9.5) return true;

  // Cheese caverns + winding spaghetti tunnels
  const cavern = valueNoise3D(wx * 0.052, wy * 0.075, wz * 0.052, seed + 4441);
  if (cavern > 0.625) return true;

  if (wy >= 4 && wy <= 36) {
    const tA = Math.abs(valueNoise3D(wx * 0.054, wy * 0.078, wz * 0.054, seed + 4451) - 0.5);
    const tB = Math.abs(valueNoise3D(wx * 0.054, wy * 0.078, wz * 0.054, seed + 4463) - 0.5);
    if (tA < 0.1 && tB < 0.1) return true;
  }

  return false;
}

export function isSculkCaveAt(wx: number, wy: number, wz: number, seed: number): boolean {
  if (wy < 18) return true;
  return valueNoise3D(wx * 0.08, wy * 0.09, wz * 0.08, seed + 7717) > 0.47;
}
