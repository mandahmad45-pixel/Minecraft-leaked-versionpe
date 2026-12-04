import * as THREE from 'three';
import { DEFAULT_SKIN, type SkinConfig } from './types.ts';

// Shared geometry caches to keep draw/memory overhead light & smooth
const _geoCache = new Map<string, THREE.BoxGeometry>();
function boxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`;
  let g = _geoCache.get(key);
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d);
    _geoCache.set(key, g);
  }
  return g;
}

const _coneCache = new Map<string, THREE.ConeGeometry>();
function coneGeo(r: number, h: number, segs = 5): THREE.ConeGeometry {
  const key = `${r.toFixed(3)},${h.toFixed(3)},${segs}`;
  let g = _coneCache.get(key);
  if (!g) {
    g = new THREE.ConeGeometry(r, h, segs);
    _coneCache.set(key, g);
  }
  return g;
}

export interface SharkRig {
  group: THREE.Group;
  tailPivot: THREE.Group;
  jawPivot: THREE.Group;
  hitTarget: THREE.Mesh;
}

export function createSharkMesh(
  id: string,
  species: 'great_white' | 'reef_shark' = 'great_white',
  faceNegZ = false,
): SharkRig {
  const group = new THREE.Group();
  const root = new THREE.Group();
  if (faceNegZ) root.rotation.y = Math.PI;
  group.add(root);

  const topColor = species === 'great_white' ? 0x4b5c6b : 0x5c707a;
  const stripeColor = species === 'great_white' ? 0x334155 : 0x3f4e56;
  const finColor = species === 'great_white' ? 0x3b4956 : 0x2f3b42;

  const skinMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.36, metalness: 0.08 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.42, metalness: 0.06 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.65, metalness: 0.02 });
  const finMat = new THREE.MeshStandardMaterial({ color: finColor, roughness: 0.45, metalness: 0.05 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.1, metalness: 0.25 });
  const gillMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 });

  const torso = new THREE.Mesh(boxGeo(0.95, 0.78, 1.92), skinMat);
  torso.position.set(0, 0.06, 0);
  torso.castShadow = true;
  root.add(torso);

  const backRidge = new THREE.Mesh(boxGeo(0.62, 0.14, 1.65), stripeMat);
  backRidge.position.set(0, 0.48, -0.05);
  root.add(backRidge);

  const belly = new THREE.Mesh(boxGeo(0.86, 0.26, 1.78), bellyMat);
  belly.position.set(0, -0.34, 0.05);
  root.add(belly);

  const snout = new THREE.Mesh(boxGeo(0.76, 0.42, 0.88), skinMat);
  snout.position.set(0, 0.14, 1.25);
  snout.castShadow = true;
  root.add(snout);

  const snoutTip = new THREE.Mesh(boxGeo(0.56, 0.26, 0.32), stripeMat);
  snoutTip.position.set(0, 0.16, 1.72);
  root.add(snoutTip);

  // Upper teeth + nostrils
  for (let i = -2; i <= 2; i++) {
    const uTooth = new THREE.Mesh(coneGeo(0.045, 0.11, 4), toothMat);
    uTooth.rotation.x = Math.PI;
    uTooth.position.set(i * 0.13, -0.08, 1.56);
    root.add(uTooth);
  }
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(boxGeo(0.06, 0.05, 0.06), gillMat);
    nostril.position.set(sx * 0.18, 0.08, 1.82);
    root.add(nostril);
  }

  // Jaw + serrated lower teeth
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.14, 0.88);
  const lowerJaw = new THREE.Mesh(boxGeo(0.66, 0.22, 0.72), bellyMat);
  lowerJaw.position.set(0, -0.04, 0.34);
  jawPivot.add(lowerJaw);

  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(coneGeo(0.045, 0.11, 4), toothMat);
    tooth.position.set(i * 0.12, 0.1, 0.62);
    jawPivot.add(tooth);
  }
  root.add(jawPivot);

  // Eyes (sclera + pupil) + 3 Gill Slits per side
  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(boxGeo(0.08, 0.13, 0.14), scleraMat);
    sclera.position.set(sx * 0.39, 0.18, 1.22);
    const pupil = new THREE.Mesh(boxGeo(0.04, 0.08, 0.08), eyeMat);
    pupil.position.set(sx * 0.42, 0.18, 1.24);
    root.add(sclera, pupil);

    for (let g = 0; g < 3; g++) {
      const gill = new THREE.Mesh(boxGeo(0.04, 0.34, 0.06), gillMat);
      gill.position.set(sx * 0.48, 0.02, 0.72 - g * 0.14);
      root.add(gill);
    }
  }

  // Dorsal fin + secondary dorsal + pelvic/anal fins
  const dorsalBase = new THREE.Mesh(boxGeo(0.14, 0.56, 0.52), finMat);
  dorsalBase.position.set(0, 0.68, 0.05);
  dorsalBase.rotation.x = -0.25;
  dorsalBase.castShadow = true;
  const dorsalTip = new THREE.Mesh(boxGeo(0.1, 0.38, 0.28), finMat);
  dorsalTip.position.set(0, 1.0, -0.1);
  dorsalTip.rotation.x = -0.35;
  const miniDorsal = new THREE.Mesh(boxGeo(0.08, 0.24, 0.22), finMat);
  miniDorsal.position.set(0, 0.46, -0.78);
  miniDorsal.rotation.x = -0.3;
  root.add(dorsalBase, dorsalTip, miniDorsal);

  const pecGeo = boxGeo(0.96, 0.1, 0.46);
  const leftPec = new THREE.Mesh(pecGeo, finMat);
  leftPec.position.set(0.82, -0.22, 0.32);
  leftPec.rotation.z = -0.28;
  leftPec.rotation.y = -0.25;
  const rightPec = new THREE.Mesh(pecGeo, finMat);
  rightPec.position.set(-0.82, -0.22, 0.32);
  rightPec.rotation.z = 0.28;
  rightPec.rotation.y = 0.25;

  const leftPelvic = new THREE.Mesh(boxGeo(0.36, 0.08, 0.24), finMat);
  leftPelvic.position.set(0.38, -0.34, -0.58);
  leftPelvic.rotation.z = -0.3;
  const rightPelvic = new THREE.Mesh(boxGeo(0.36, 0.08, 0.24), finMat);
  rightPelvic.position.set(-0.38, -0.34, -0.58);
  rightPelvic.rotation.z = 0.3;
  root.add(leftPec, rightPec, leftPelvic, rightPelvic);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.02, -0.92);

  const tailStem = new THREE.Mesh(boxGeo(0.54, 0.52, 0.85), skinMat);
  tailStem.position.set(0, 0, -0.4);
  const tailBelly = new THREE.Mesh(boxGeo(0.46, 0.16, 0.78), bellyMat);
  tailBelly.position.set(0, -0.2, -0.38);
  const tailTip = new THREE.Mesh(boxGeo(0.3, 0.36, 0.65), finMat);
  tailTip.position.set(0, 0.02, -1.05);
  const caudalTop = new THREE.Mesh(boxGeo(0.12, 0.82, 0.42), finMat);
  caudalTop.position.set(0, 0.38, -1.42);
  caudalTop.rotation.x = 0.35;
  const caudalBottom = new THREE.Mesh(boxGeo(0.12, 0.52, 0.32), finMat);
  caudalBottom.position.set(0, -0.24, -1.35);
  caudalBottom.rotation.x = -0.35;
  tailPivot.add(tailStem, tailBelly, tailTip, caudalTop, caudalBottom);

  root.add(tailPivot);

  const hitTarget = new THREE.Mesh(
    boxGeo(1.4, 1.2, 3.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.userData.sharkId = id;
  root.add(hitTarget);

  group.traverse((obj) => {
    obj.userData.sharkId = id;
  });

  return { group, tailPivot, jawPivot, hitTarget };
}

export type FishVariant = 'clownfish' | 'bluetang' | 'butterfly' | 'puffer' | 'carp' | 'koi_carp';

export interface FishRig {
  group: THREE.Group;
  tailPivot: THREE.Group;
}

export function createFishMesh(variant: FishVariant): FishRig {
  const group = new THREE.Group();

  const palette: Record<FishVariant, { body: number; accent: number; fin: number }> = {
    clownfish: { body: 0xf97316, accent: 0xffffff, fin: 0x1e293b },
    bluetang: { body: 0x2563eb, accent: 0x0f172a, fin: 0xfacc15 },
    butterfly: { body: 0xfacc15, accent: 0x0f172a, fin: 0xfef08a },
    puffer: { body: 0xeab308, accent: 0xfef9c3, fin: 0xca8a04 },
    carp: { body: 0xd97706, accent: 0xfef3c7, fin: 0x92400e },
    koi_carp: { body: 0xf8fafc, accent: 0xea580c, fin: 0xfdba74 },
  };
  const colors = palette[variant];

  const bodyMat = new THREE.MeshStandardMaterial({ color: colors.body, roughness: 0.42 });
  const accentMat = new THREE.MeshStandardMaterial({ color: colors.accent, roughness: 0.55 });
  const finMat = new THREE.MeshStandardMaterial({ color: colors.fin, roughness: 0.48 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.15 });

  const isPuffer = variant === 'puffer';
  const isCarp = variant === 'carp' || variant === 'koi_carp';
  const bw = isPuffer ? 0.38 : isCarp ? 0.26 : 0.22;
  const bh = isPuffer ? 0.36 : isCarp ? 0.31 : 0.28;
  const bd = isPuffer ? 0.4 : isCarp ? 0.6 : 0.48;

  const body = new THREE.Mesh(boxGeo(bw, bh, bd), bodyMat);
  group.add(body);

  const snout = new THREE.Mesh(boxGeo(bw * 0.72, bh * 0.65, isCarp ? 0.14 : 0.1), bodyMat);
  snout.position.set(0, -0.02, bd * 0.5 + 0.03);
  group.add(snout);

  if (isCarp) {
    // Broad carp belly & distinctive mouth barbels (whiskers)
    const belly = new THREE.Mesh(boxGeo(bw * 0.88, 0.1, bd * 0.86), accentMat);
    belly.position.set(0, -bh * 0.42, 0);
    group.add(belly);

    if (variant === 'koi_carp') {
      const patch1 = new THREE.Mesh(boxGeo(bw + 0.025, bh * 0.62, 0.16), accentMat);
      patch1.position.set(0, 0.06, 0.1);
      const patch2 = new THREE.Mesh(boxGeo(bw + 0.02, bh * 0.55, 0.12), eyeMat);
      patch2.position.set(0, 0.04, -0.13);
      group.add(patch1, patch2);
    } else {
      const backScale = new THREE.Mesh(boxGeo(bw * 0.82, 0.08, bd * 0.88), finMat);
      backScale.position.set(0, bh * 0.46, 0);
      group.add(backScale);
    }

    for (const sx of [-1, 1]) {
      const barbel = new THREE.Mesh(boxGeo(0.03, 0.09, 0.03), accentMat);
      barbel.position.set(sx * 0.09, -0.09, bd * 0.5 + 0.09);
      barbel.rotation.z = sx * 0.45;
      barbel.rotation.x = -0.35;
      group.add(barbel);
    }
  } else if (isPuffer) {
    const belly = new THREE.Mesh(boxGeo(0.32, 0.14, 0.34), accentMat);
    belly.position.set(0, -0.14, 0);
    group.add(belly);
    for (const [sx, sy, sz, rx, rz] of [
      [0.2, 0.08, 0.08, 0, -Math.PI / 2],
      [-0.2, 0.08, 0.08, 0, Math.PI / 2],
      [0.18, -0.04, -0.1, 0, -Math.PI / 2],
      [-0.18, -0.04, -0.1, 0, Math.PI / 2],
      [0, 0.22, 0.08, 0, 0],
      [0, 0.22, -0.1, 0, 0],
    ]) {
      const spike = new THREE.Mesh(coneGeo(0.035, 0.1, 4), accentMat);
      spike.position.set(sx, sy, sz);
      spike.rotation.set(rx, 0, rz);
      group.add(spike);
    }
  } else {
    const stripe1 = new THREE.Mesh(boxGeo(bw + 0.02, bh + 0.01, 0.09), accentMat);
    stripe1.position.set(0, 0, 0.08);
    const stripe2 = new THREE.Mesh(boxGeo(bw + 0.02, bh * 0.85, 0.08), accentMat);
    stripe2.position.set(0, 0, -0.12);
    group.add(stripe1, stripe2);
  }

  const dorsal = new THREE.Mesh(boxGeo(0.045, isCarp ? 0.16 : 0.15, isCarp ? 0.34 : 0.24), finMat);
  dorsal.position.set(0, isPuffer ? 0.22 : isCarp ? 0.21 : 0.19, -0.04);
  const ventral = new THREE.Mesh(boxGeo(0.04, 0.1, 0.14), finMat);
  ventral.position.set(0, -bh * 0.55, -0.06);
  group.add(dorsal, ventral);

  const sideGeo = boxGeo(isCarp ? 0.22 : 0.18, isCarp ? 0.1 : 0.09, isCarp ? 0.14 : 0.11);
  const leftFin = new THREE.Mesh(sideGeo, finMat);
  leftFin.position.set(bw * 0.58, -0.04, 0.06);
  leftFin.rotation.y = -0.45;
  const rightFin = new THREE.Mesh(sideGeo, finMat);
  rightFin.position.set(-bw * 0.58, -0.04, 0.06);
  rightFin.rotation.y = 0.45;
  group.add(leftFin, rightFin);

  for (const sx of [-1, 1]) {
    const sc = new THREE.Mesh(boxGeo(0.03, 0.08, 0.08), scleraMat);
    sc.position.set(sx * (bw * 0.5), 0.05, bd * 0.3);
    const pup = new THREE.Mesh(boxGeo(0.035, 0.05, 0.05), eyeMat);
    pup.position.set(sx * (bw * 0.51), 0.05, bd * 0.31);
    group.add(sc, pup);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -bd * 0.5);
  const tailTop = new THREE.Mesh(boxGeo(0.04, isCarp ? 0.17 : 0.14, isCarp ? 0.22 : 0.18), finMat);
  tailTop.position.set(0, isCarp ? 0.075 : 0.06, -0.1);
  tailTop.rotation.x = 0.24;
  const tailBot = new THREE.Mesh(boxGeo(0.04, isCarp ? 0.17 : 0.14, isCarp ? 0.22 : 0.18), finMat);
  tailBot.position.set(0, isCarp ? -0.075 : -0.06, -0.1);
  tailBot.rotation.x = -0.24;
  tailPivot.add(tailTop, tailBot);
  group.add(tailPivot);

  return { group, tailPivot };
}

export function createJellyfishMesh(colorHex = 0xe879f9): THREE.Group {
  const group = new THREE.Group();
  const bellMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.72,
    roughness: 0.22,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: colorHex,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.85,
    roughness: 0.2,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: colorHex,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  const bellTop = new THREE.Mesh(boxGeo(0.46, 0.16, 0.46), bellMat);
  bellTop.position.y = 0.32;
  const bell = new THREE.Mesh(boxGeo(0.62, 0.26, 0.62), bellMat);
  bell.position.y = 0.15;
  const rim = new THREE.Mesh(boxGeo(0.66, 0.08, 0.66), rimMat);
  rim.position.y = 0.02;
  group.add(bellTop, bell, rim);

  const core = new THREE.Mesh(boxGeo(0.28, 0.24, 0.28), coreMat);
  core.position.y = 0.14;
  group.add(core);

  const oralGeo = boxGeo(0.08, 0.48, 0.08);
  for (const [ox, oz] of [[-0.08, 0], [0.08, 0], [0, -0.08], [0, 0.08]]) {
    const oral = new THREE.Mesh(oralGeo, coreMat);
    oral.position.set(ox, -0.24, oz);
    group.add(oral);
  }

  const tentacleGeo = boxGeo(0.055, 0.72, 0.055);
  for (const [ox, oz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
    const t = new THREE.Mesh(tentacleGeo, bellMat);
    t.position.set(ox, -0.36, oz);
    group.add(t);
  }

  return group;
}

/**
 * Detailed Composite 3D Dinosaur (T-Rex / Velociraptor) facing local -Z!
 */
export interface DinosaurRig {
  group: THREE.Group;
  headPivot: THREE.Group;
  jawPivot: THREE.Group;
  tailPivot: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

export function createDinosaurMesh(variant: 'trex' | 'raptor' = 'trex'): DinosaurRig {
  const group = new THREE.Group();
  const baseCol = variant === 'trex' ? 0x4d7c0f : 0xb45309;
  const stripeCol = variant === 'trex' ? 0x3f6212 : 0x92400e;
  const bellyCol = variant === 'trex' ? 0xd9f99d : 0xfde68a;
  const ridgeCol = variant === 'trex' ? 0x365314 : 0x78350f;

  const skinMat = new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.68 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeCol, roughness: 0.62 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyCol, roughness: 0.78 });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: ridgeCol, roughness: 0.52 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.5 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.15 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });

  // Heavy Torso + Ribbed Belly + Flank Stripes
  const torso = new THREE.Mesh(boxGeo(0.86, 0.82, 1.48), skinMat);
  torso.position.set(0, 1.25, 0.1);
  torso.rotation.x = 0.15;
  torso.castShadow = true;
  group.add(torso);

  const belly = new THREE.Mesh(boxGeo(0.74, 0.25, 1.28), bellyMat);
  belly.position.set(0, 0.85, 0.12);
  belly.rotation.x = 0.15;
  group.add(belly);

  for (let i = -2; i <= 2; i++) {
    const plate = new THREE.Mesh(coneGeo(0.11, 0.28, 4), ridgeMat);
    plate.position.set(0, 1.76 - i * 0.04, 0.1 + i * 0.26);
    plate.rotation.x = 0.2;
    group.add(plate);

    const stripe = new THREE.Mesh(boxGeo(0.9, 0.36, 0.12), stripeMat);
    stripe.position.set(0, 1.32 - i * 0.03, 0.1 + i * 0.26);
    stripe.rotation.x = 0.15;
    group.add(stripe);
  }

  // Head & Neck Pivot (faces -Z)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.58, -0.52);

  const neck = new THREE.Mesh(boxGeo(0.46, 0.58, 0.48), skinMat);
  neck.position.set(0, 0.2, -0.15);
  neck.rotation.x = -0.3;
  headPivot.add(neck);

  const skull = new THREE.Mesh(boxGeo(0.62, 0.48, 0.84), skinMat);
  skull.position.set(0, 0.46, -0.48);
  skull.castShadow = true;
  headPivot.add(skull);

  const snoutRidge = new THREE.Mesh(boxGeo(0.36, 0.12, 0.62), stripeMat);
  snoutRidge.position.set(0, 0.72, -0.56);
  headPivot.add(snoutRidge);

  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(boxGeo(0.13, 0.11, 0.28), ridgeMat);
    brow.position.set(sx * 0.28, 0.68, -0.45);
    const eye = new THREE.Mesh(boxGeo(0.06, 0.11, 0.12), eyeMat);
    eye.position.set(sx * 0.32, 0.52, -0.56);
    const pupil = new THREE.Mesh(boxGeo(0.065, 0.09, 0.04), pupilMat);
    pupil.position.set(sx * 0.325, 0.52, -0.57);
    const nostril = new THREE.Mesh(boxGeo(0.06, 0.06, 0.06), pupilMat);
    nostril.position.set(sx * 0.16, 0.56, -0.88);
    headPivot.add(brow, eye, pupil, nostril);
  }

  // Upper teeth
  for (let i = -2; i <= 2; i++) {
    const uTooth = new THREE.Mesh(coneGeo(0.04, 0.1, 4), clawMat);
    uTooth.rotation.x = Math.PI;
    uTooth.position.set(i * 0.11, 0.2, -0.82);
    headPivot.add(uTooth);
  }

  // Articulated Lower Jaw + Teeth
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, 0.24, -0.25);
  const jaw = new THREE.Mesh(boxGeo(0.52, 0.16, 0.64), bellyMat);
  jaw.position.set(0, -0.05, -0.32);
  jawPivot.add(jaw);
  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(coneGeo(0.04, 0.1, 4), clawMat);
    tooth.position.set(i * 0.1, 0.07, -0.56);
    jawPivot.add(tooth);
  }
  headPivot.add(jawPivot);
  group.add(headPivot);

  // Tiny 2-Clawed Forelimbs
  const armGeo = new THREE.BoxGeometry(0.16, 0.36, 0.16);
  armGeo.translate(0, -0.14, -0.06);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.46, 1.15, -0.35);
  leftArm.rotation.x = -0.6;
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.46, 1.15, -0.35);
  rightArm.rotation.x = -0.6;
  for (const arm of [leftArm, rightArm]) {
    for (const cx of [-0.04, 0.04]) {
      const c = new THREE.Mesh(coneGeo(0.03, 0.11, 4), clawMat);
      c.rotation.x = Math.PI * 0.8;
      c.position.set(cx, -0.32, -0.12);
      arm.add(c);
    }
  }
  group.add(leftArm, rightArm);

  // Muscular Hind Legs + 3-Toed Clawed Feet
  const legGeo = new THREE.BoxGeometry(0.32, 0.92, 0.4);
  legGeo.translate(0, -0.44, 0);
  const leftLeg = new THREE.Mesh(legGeo, skinMat);
  leftLeg.position.set(-0.34, 0.92, 0.22);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, skinMat);
  rightLeg.position.set(0.34, 0.92, 0.22);
  rightLeg.castShadow = true;

  for (const leg of [leftLeg, rightLeg]) {
    const foot = new THREE.Mesh(boxGeo(0.34, 0.14, 0.34), stripeMat);
    foot.position.set(0, -0.84, -0.1);
    leg.add(foot);
    for (const tx of [-0.11, 0, 0.11]) {
      const toe = new THREE.Mesh(coneGeo(0.045, 0.14, 4), clawMat);
      toe.rotation.x = -Math.PI / 2;
      toe.position.set(tx, -0.86, -0.3);
      leg.add(toe);
    }
  }
  group.add(leftLeg, rightLeg);

  // Articulated Multi-Segment Spiked Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.25, 0.8);
  const t1 = new THREE.Mesh(boxGeo(0.48, 0.44, 0.85), skinMat);
  t1.position.set(0, 0, 0.42);
  const t2 = new THREE.Mesh(boxGeo(0.3, 0.3, 0.85), stripeMat);
  t2.position.set(0, 0.05, 1.2);
  const t3 = new THREE.Mesh(boxGeo(0.18, 0.18, 0.55), ridgeMat);
  t3.position.set(0, 0.08, 1.82);
  const tSpike = new THREE.Mesh(coneGeo(0.08, 0.22, 4), ridgeMat);
  tSpike.position.set(0, 0.28, 1.0);
  tailPivot.add(t1, t2, t3, tSpike);
  group.add(tailPivot);

  return { group, headPivot, jawPivot, tailPivot, leftLeg, rightLeg, leftArm, rightArm };
}

/**
 * Detailed Composite 3D Bird (Eagle, Parrot, Seagull) facing local -Z!
 */
export interface BirdRig {
  group: THREE.Group;
  headPivot: THREE.Group;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  tailPivot: THREE.Group;
}

export function createBirdMesh(variant: 'eagle' | 'parrot' | 'seagull' | 'phoenix' = 'eagle'): BirdRig {
  const group = new THREE.Group();
  const palette = {
    eagle: { body: 0x5c3a21, head: 0xf8fafc, wing: 0x3b2313, beak: 0xfacc15, chest: 0x7c5334 },
    parrot: { body: 0xef4444, head: 0xef4444, wing: 0x2563eb, beak: 0xfde047, chest: 0x22c55e },
    seagull: { body: 0xf1f5f9, head: 0xffffff, wing: 0x94a3b8, beak: 0xf97316, chest: 0xe2e8f0 },
    phoenix: { body: 0xdc2626, head: 0xf97316, wing: 0xfacc15, beak: 0xfef08a, chest: 0xfb923c },
  }[variant];

  const isPhoenix = variant === 'phoenix';
  const bodyMat = new THREE.MeshStandardMaterial({
    color: palette.body,
    roughness: isPhoenix ? 0.38 : 0.68,
    emissive: isPhoenix ? 0x991b1b : 0x000000,
    emissiveIntensity: isPhoenix ? 0.55 : 0,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: palette.head,
    roughness: isPhoenix ? 0.35 : 0.65,
    emissive: isPhoenix ? 0xea580c : 0x000000,
    emissiveIntensity: isPhoenix ? 0.45 : 0,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: palette.wing,
    roughness: isPhoenix ? 0.32 : 0.72,
    emissive: isPhoenix ? 0xf59e0b : 0x000000,
    emissiveIntensity: isPhoenix ? 0.65 : 0,
  });
  const chestMat = new THREE.MeshStandardMaterial({ color: palette.chest, roughness: 0.7 });
  const beakMat = new THREE.MeshStandardMaterial({ color: palette.beak, roughness: 0.35 });
  const eyeRingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: isPhoenix ? 0x38bdf8 : 0x09090b, roughness: 0.15 });

  const body = new THREE.Mesh(boxGeo(0.36, 0.32, 0.62), bodyMat);
  body.castShadow = true;
  group.add(body);

  const chest = new THREE.Mesh(boxGeo(0.32, 0.24, 0.38), chestMat);
  chest.position.set(0, -0.05, -0.12);
  group.add(chest);

  // Tucked Talons
  for (const sx of [-0.1, 0.1]) {
    const leg = new THREE.Mesh(boxGeo(0.06, 0.16, 0.06), beakMat);
    leg.position.set(sx, -0.22, 0.06);
    const talon = new THREE.Mesh(boxGeo(0.1, 0.04, 0.12), eyeMat);
    talon.position.set(sx, -0.3, 0.03);
    group.add(leg, talon);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.14, -0.28);
  const head = new THREE.Mesh(boxGeo(0.28, 0.26, 0.28), headMat);
  head.position.set(0, 0.08, -0.08);
  headPivot.add(head);

  const upperBeak = new THREE.Mesh(boxGeo(0.1, 0.07, 0.22), beakMat);
  upperBeak.position.set(0, 0.07, -0.28);
  const beakHook = new THREE.Mesh(coneGeo(0.045, 0.08, 4), beakMat);
  beakHook.rotation.x = Math.PI;
  beakHook.position.set(0, 0.01, -0.37);
  const lowerBeak = new THREE.Mesh(boxGeo(0.08, 0.04, 0.15), beakMat);
  lowerBeak.position.set(0, 0.02, -0.24);
  headPivot.add(upperBeak, beakHook, lowerBeak);

  for (const sx of [-1, 1]) {
    const ring = new THREE.Mesh(boxGeo(0.03, 0.07, 0.07), eyeRingMat);
    ring.position.set(sx * 0.14, 0.12, -0.14);
    const pupil = new THREE.Mesh(boxGeo(0.035, 0.05, 0.05), eyeMat);
    pupil.position.set(sx * 0.145, 0.12, -0.14);
    headPivot.add(ring, pupil);
  }

  if (variant === 'parrot' || variant === 'phoenix') {
    const crest1 = new THREE.Mesh(boxGeo(0.08, 0.18, 0.22), beakMat);
    crest1.position.set(0, 0.26, -0.06);
    const crest2 = new THREE.Mesh(boxGeo(0.06, 0.16, 0.18), wingMat);
    crest2.position.set(0, 0.32, 0.04);
    headPivot.add(crest1, crest2);
  }
  group.add(headPivot);

  // Articulated Layered Feathered Wings
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.18, 0.12, -0.05);
  const lwInner = new THREE.Mesh(boxGeo(0.58, 0.07, 0.38), wingMat);
  lwInner.position.set(-0.29, 0, 0.04);
  const lwCover = new THREE.Mesh(boxGeo(0.42, 0.05, 0.22), chestMat);
  lwCover.position.set(-0.22, 0.03, -0.04);
  const lwTip = new THREE.Mesh(boxGeo(0.38, 0.05, 0.28), bodyMat);
  lwTip.position.set(-0.74, 0, 0.09);
  leftWingPivot.add(lwInner, lwCover, lwTip);
  group.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.18, 0.12, -0.05);
  const rwInner = new THREE.Mesh(boxGeo(0.58, 0.07, 0.38), wingMat);
  rwInner.position.set(0.29, 0, 0.04);
  const rwCover = new THREE.Mesh(boxGeo(0.42, 0.05, 0.22), chestMat);
  rwCover.position.set(0.22, 0.03, -0.04);
  const rwTip = new THREE.Mesh(boxGeo(0.38, 0.05, 0.28), bodyMat);
  rwTip.position.set(0.74, 0, 0.09);
  rightWingPivot.add(rwInner, rwCover, rwTip);
  group.add(rightWingPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.04, 0.31);
  const tailFan = new THREE.Mesh(boxGeo(0.36, 0.06, 0.36), wingMat);
  tailFan.position.set(0, 0, 0.18);
  const tailTrim = new THREE.Mesh(boxGeo(0.26, 0.05, 0.14), headMat);
  tailTrim.position.set(0, 0.01, 0.34);
  tailPivot.add(tailFan, tailTrim);
  group.add(tailPivot);

  return { group, headPivot, leftWingPivot, rightWingPivot, tailPivot };
}

/**
 * Detailed Composite Land Animals: Cow, Pig, Sheep, Wolf (facing local -Z)
 */
export type LandAnimalSpecies = 'cow' | 'pig' | 'sheep' | 'wolf';

export interface LandAnimalRig {
  group: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  legs: [THREE.Mesh, THREE.Mesh, THREE.Mesh, THREE.Mesh]; // FL, FR, BL, BR
}

export function createLandAnimalMesh(species: LandAnimalSpecies): LandAnimalRig {
  const group = new THREE.Group();

  const configs: Record<
    LandAnimalSpecies,
    { body: number; accent: number; head: number; bw: number; bh: number; bd: number; legH: number }
  > = {
    cow: { body: 0x5c3d28, accent: 0xf1f5f9, head: 0x5c3d28, bw: 0.72, bh: 0.68, bd: 1.15, legH: 0.56 },
    pig: { body: 0xf4a4b8, accent: 0xdb7093, head: 0xf4a4b8, bw: 0.6, bh: 0.54, bd: 0.95, legH: 0.36 },
    sheep: { body: 0xf8fafc, accent: 0xe2c2a4, head: 0xe2c2a4, bw: 0.7, bh: 0.66, bd: 1.0, legH: 0.46 },
    wolf: { body: 0xcbd5e1, accent: 0x64748b, head: 0xcbd5e1, bw: 0.44, bh: 0.44, bd: 0.88, legH: 0.44 },
  };
  const cfg = configs[species];

  const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.body, roughness: species === 'sheep' ? 0.96 : 0.74 });
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.78 });
  const headMat = new THREE.MeshStandardMaterial({ color: cfg.head, roughness: 0.72 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });

  const bodyY = cfg.legH + cfg.bh * 0.48;
  const torso = new THREE.Mesh(boxGeo(cfg.bw, cfg.bh, cfg.bd), bodyMat);
  torso.position.set(0, bodyY, 0);
  torso.castShadow = true;
  group.add(torso);

  if (species === 'cow') {
    const patch1 = new THREE.Mesh(boxGeo(0.26, 0.36, 0.44), accentMat);
    patch1.position.set(0.26, bodyY + 0.08, -0.1);
    const patch2 = new THREE.Mesh(boxGeo(0.26, 0.32, 0.4), accentMat);
    patch2.position.set(-0.26, bodyY + 0.04, 0.25);
    const patchTop = new THREE.Mesh(boxGeo(0.36, 0.08, 0.42), accentMat);
    patchTop.position.set(-0.08, bodyY + cfg.bh * 0.5 + 0.02, -0.15);
    const udder = new THREE.Mesh(boxGeo(0.32, 0.14, 0.28), new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.7 }));
    udder.position.set(0, cfg.legH + 0.05, 0.24);
    group.add(patch1, patch2, patchTop, udder);
  } else if (species === 'sheep') {
    const fleeceSide = new THREE.Mesh(boxGeo(cfg.bw + 0.12, cfg.bh * 0.78, cfg.bd * 0.85), bodyMat);
    fleeceSide.position.set(0, bodyY + 0.04, 0);
    const fleeceTop = new THREE.Mesh(boxGeo(cfg.bw * 0.84, cfg.bh + 0.1, cfg.bd * 0.78), bodyMat);
    fleeceTop.position.set(0, bodyY + 0.04, 0);
    group.add(fleeceSide, fleeceTop);
  } else if (species === 'wolf') {
    const ruff = new THREE.Mesh(boxGeo(0.54, 0.52, 0.34), accentMat);
    ruff.position.set(0, bodyY + 0.03, -0.28);
    const collar = new THREE.Mesh(boxGeo(0.5, 0.46, 0.12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }));
    collar.position.set(0, bodyY + 0.03, -0.44);
    const tag = new THREE.Mesh(boxGeo(0.09, 0.11, 0.05), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 }));
    tag.position.set(0, bodyY - 0.18, -0.5);
    group.add(ruff, collar, tag);
  }

  // Head Pivot (faces -Z)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, bodyY + cfg.bh * 0.2, -cfg.bd * 0.5);

  const headSize = species === 'wolf' ? 0.38 : 0.46;
  const head = new THREE.Mesh(boxGeo(headSize, headSize, headSize), headMat);
  head.position.set(0, 0.06, -headSize * 0.45);
  head.castShadow = true;
  headPivot.add(head);

  for (const sx of [-1, 1]) {
    const sc = new THREE.Mesh(boxGeo(0.09, 0.08, 0.03), scleraMat);
    sc.position.set(sx * headSize * 0.3, 0.12, -headSize * 0.9);
    const pu = new THREE.Mesh(boxGeo(0.055, 0.07, 0.035), eyeMat);
    pu.position.set(sx * headSize * 0.3, 0.12, -headSize * 0.91);
    headPivot.add(sc, pu);
  }

  if (species === 'cow') {
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
    const hL = new THREE.Mesh(coneGeo(0.055, 0.22, 4), hornMat);
    hL.position.set(-0.23, 0.36, -0.14);
    hL.rotation.z = 0.25;
    const hR = new THREE.Mesh(coneGeo(0.055, 0.22, 4), hornMat);
    hR.position.set(0.23, 0.36, -0.14);
    hR.rotation.z = -0.25;
    const earL = new THREE.Mesh(boxGeo(0.14, 0.1, 0.06), headMat);
    earL.position.set(-0.28, 0.18, -0.14);
    const earR = new THREE.Mesh(boxGeo(0.14, 0.1, 0.06), headMat);
    earR.position.set(0.28, 0.18, -0.14);
    const muzzle = new THREE.Mesh(boxGeo(0.34, 0.18, 0.14), accentMat);
    muzzle.position.set(0, -0.06, -0.45);
    const nL = new THREE.Mesh(boxGeo(0.05, 0.05, 0.04), hoofMat);
    nL.position.set(-0.08, -0.03, -0.52);
    const nR = new THREE.Mesh(boxGeo(0.05, 0.05, 0.04), hoofMat);
    nR.position.set(0.08, -0.03, -0.52);
    headPivot.add(hL, hR, earL, earR, muzzle, nL, nR);
  } else if (species === 'pig') {
    const snout = new THREE.Mesh(boxGeo(0.24, 0.16, 0.12), accentMat);
    snout.position.set(0, -0.02, -0.46);
    const nL = new THREE.Mesh(boxGeo(0.05, 0.06, 0.03), hoofMat);
    nL.position.set(-0.06, -0.01, -0.52);
    const nR = new THREE.Mesh(boxGeo(0.05, 0.06, 0.03), hoofMat);
    nR.position.set(0.06, -0.01, -0.52);
    const earL = new THREE.Mesh(boxGeo(0.1, 0.14, 0.08), accentMat);
    earL.position.set(-0.22, 0.22, -0.16);
    earL.rotation.z = 0.25;
    const earR = new THREE.Mesh(boxGeo(0.1, 0.14, 0.08), accentMat);
    earR.position.set(0.22, 0.22, -0.16);
    earR.rotation.z = -0.25;
    headPivot.add(snout, nL, nR, earL, earR);
  } else if (species === 'wolf') {
    const snout = new THREE.Mesh(boxGeo(0.22, 0.16, 0.24), accentMat);
    snout.position.set(0, -0.04, -0.46);
    const nose = new THREE.Mesh(boxGeo(0.1, 0.07, 0.06), hoofMat);
    nose.position.set(0, 0.01, -0.57);
    const earL = new THREE.Mesh(boxGeo(0.11, 0.16, 0.08), accentMat);
    earL.position.set(-0.13, 0.32, -0.12);
    const earR = new THREE.Mesh(boxGeo(0.11, 0.16, 0.08), accentMat);
    earR.position.set(0.13, 0.32, -0.12);
    headPivot.add(snout, nose, earL, earR);
  } else if (species === 'sheep') {
    const woolCap = new THREE.Mesh(boxGeo(0.52, 0.18, 0.52), bodyMat);
    woolCap.position.set(0, 0.26, -0.2);
    const earL = new THREE.Mesh(boxGeo(0.12, 0.1, 0.08), accentMat);
    earL.position.set(-0.26, 0.14, -0.14);
    const earR = new THREE.Mesh(boxGeo(0.12, 0.1, 0.08), accentMat);
    earR.position.set(0.26, 0.14, -0.14);
    const muzzle = new THREE.Mesh(boxGeo(0.24, 0.14, 0.1), new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.7 }));
    muzzle.position.set(0, -0.06, -0.44);
    headPivot.add(woolCap, earL, earR, muzzle);
  }
  group.add(headPivot);

  // Tail Pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, bodyY + 0.08, cfg.bd * 0.5);
  const tail = new THREE.Mesh(
    boxGeo(species === 'wolf' ? 0.16 : 0.1, species === 'wolf' ? 0.16 : 0.26, species === 'wolf' ? 0.44 : 0.1),
    accentMat,
  );
  tail.position.set(0, species === 'wolf' ? 0 : -0.1, species === 'wolf' ? 0.22 : 0.05);
  tailPivot.add(tail);
  if (species === 'wolf') {
    const tip = new THREE.Mesh(boxGeo(0.14, 0.14, 0.16), bodyMat);
    tip.position.set(0, 0, 0.46);
    tailPivot.add(tip);
  }
  group.add(tailPivot);

  // 4 Articulated Legs with Hooves/Paws
  const legW = cfg.bw * 0.27;
  const legGeo = new THREE.BoxGeometry(legW, cfg.legH, legW);
  legGeo.translate(0, -cfg.legH * 0.5, 0);
  const legMat = species === 'sheep' ? accentMat : bodyMat;

  const lx = cfg.bw * 0.32;
  const lz = cfg.bd * 0.35;
  const fl = new THREE.Mesh(legGeo, legMat);
  fl.position.set(-lx, cfg.legH, -lz);
  const fr = new THREE.Mesh(legGeo, legMat);
  fr.position.set(lx, cfg.legH, -lz);
  const bl = new THREE.Mesh(legGeo, legMat);
  bl.position.set(-lx, cfg.legH, lz);
  const br = new THREE.Mesh(legGeo, legMat);
  br.position.set(lx, cfg.legH, lz);

  for (const l of [fl, fr, bl, br]) {
    const hoof = new THREE.Mesh(boxGeo(legW + 0.02, 0.1, legW + 0.03), species === 'wolf' ? accentMat : hoofMat);
    hoof.position.set(0, -cfg.legH + 0.05, -0.01);
    l.add(hoof);
  }
  group.add(fl, fr, bl, br);

  return { group, headPivot, tailPivot, legs: [fl, fr, bl, br] };
}

export interface DragonRig {
  group: THREE.Group;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  tailPivot: THREE.Group;
  headPivot: THREE.Group;
}

export function createDragonMesh(): DragonRig {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.48, metalness: 0.16 });
  const scaleMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.38, metalness: 0.22 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.55 });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    roughness: 0.32,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.25 });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });

  const torso = new THREE.Mesh(boxGeo(1.1, 0.9, 2.4), bodyMat);
  torso.castShadow = true;
  const chestPlate = new THREE.Mesh(boxGeo(0.92, 0.22, 2.1), bellyMat);
  chestPlate.position.set(0, -0.45, 0.05);
  group.add(torso, chestPlate);

  for (let i = -2; i <= 2; i++) {
    const spike = new THREE.Mesh(coneGeo(0.14, 0.42, 4), scaleMat);
    spike.position.set(0, 0.64, i * 0.45);
    group.add(spike);
  }

  // Clawed hind legs
  for (const sx of [-0.55, 0.55]) {
    const leg = new THREE.Mesh(boxGeo(0.34, 0.72, 0.42), bodyMat);
    leg.position.set(sx, -0.58, -0.65);
    const claw = new THREE.Mesh(boxGeo(0.36, 0.14, 0.32), fangMat);
    claw.position.set(sx, -0.92, -0.55);
    group.add(leg, claw);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.25, 1.25);
  const neck = new THREE.Mesh(boxGeo(0.55, 0.55, 0.9), bodyMat);
  neck.position.set(0, 0.1, 0.4);
  const neckSpike = new THREE.Mesh(coneGeo(0.1, 0.28, 4), scaleMat);
  neckSpike.position.set(0, 0.46, 0.45);
  headPivot.add(neck, neckSpike);

  const skull = new THREE.Mesh(boxGeo(0.78, 0.66, 0.92), bodyMat);
  skull.position.set(0, 0.22, 1.05);
  headPivot.add(skull);

  const snout = new THREE.Mesh(boxGeo(0.54, 0.36, 0.56), scaleMat);
  snout.position.set(0, 0.12, 1.62);
  headPivot.add(snout);

  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(coneGeo(0.09, 0.52, 4), scaleMat);
    horn.position.set(sx * 0.28, 0.68, 0.85);
    horn.rotation.x = -0.45;
    const eye = new THREE.Mesh(boxGeo(0.1, 0.12, 0.14), eyeMat);
    eye.position.set(sx * 0.38, 0.28, 1.28);
    const nostril = new THREE.Mesh(boxGeo(0.08, 0.08, 0.08), eyeMat);
    nostril.position.set(sx * 0.16, 0.26, 1.88);
    const fang = new THREE.Mesh(coneGeo(0.045, 0.15, 4), fangMat);
    fang.rotation.x = Math.PI;
    fang.position.set(sx * 0.18, -0.06, 1.75);
    headPivot.add(horn, eye, nostril, fang);
  }
  group.add(headPivot);

  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(0.55, 0.25, 0.3);
  const lSpar = new THREE.Mesh(boxGeo(2.6, 0.14, 0.22), bodyMat);
  lSpar.position.set(1.3, 0, 0);
  const lRib = new THREE.Mesh(boxGeo(0.1, 0.08, 1.45), bodyMat);
  lRib.position.set(1.4, 0, -0.68);
  const lMembrane = new THREE.Mesh(boxGeo(2.5, 0.06, 1.45), wingMat);
  lMembrane.position.set(1.25, -0.02, -0.68);
  leftWingPivot.add(lSpar, lRib, lMembrane);
  group.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(-0.55, 0.25, 0.3);
  const rSpar = new THREE.Mesh(boxGeo(2.6, 0.14, 0.22), bodyMat);
  rSpar.position.set(-1.3, 0, 0);
  const rRib = new THREE.Mesh(boxGeo(0.1, 0.08, 1.45), bodyMat);
  rRib.position.set(-1.4, 0, -0.68);
  const rMembrane = new THREE.Mesh(boxGeo(2.5, 0.06, 1.45), wingMat);
  rMembrane.position.set(-1.25, -0.02, -0.68);
  rightWingPivot.add(rSpar, rRib, rMembrane);
  group.add(rightWingPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -1.2);
  const tailSeg1 = new THREE.Mesh(boxGeo(0.5, 0.46, 1.1), bodyMat);
  tailSeg1.position.set(0, 0, -0.55);
  const tailSeg2 = new THREE.Mesh(boxGeo(0.32, 0.32, 1.1), scaleMat);
  tailSeg2.position.set(0, 0.06, -1.55);
  const tailBarbs = new THREE.Mesh(coneGeo(0.2, 0.45, 4), scaleMat);
  tailBarbs.rotation.x = -Math.PI / 2;
  tailBarbs.position.set(0, 0.06, -2.28);
  tailPivot.add(tailSeg1, tailSeg2, tailBarbs);
  group.add(tailPivot);

  return { group, leftWingPivot, rightWingPivot, tailPivot, headPivot };
}

export interface FairyRig {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
}

export function createFairyMesh(colorHex = 0x38bdf8): FairyRig {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: colorHex,
    emissiveIntensity: 1.45,
    roughness: 0.18,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
  });

  const core = new THREE.Mesh(boxGeo(0.24, 0.26, 0.24), coreMat);
  const halo = new THREE.Mesh(boxGeo(0.34, 0.06, 0.34), wingMat);
  halo.position.y = 0.2;
  group.add(core, halo);

  const wingGeo = boxGeo(0.34, 0.24, 0.03);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(0.22, 0.06, 0.05);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(-0.22, 0.06, 0.05);
  group.add(leftWing, rightWing);

  return { group, leftWing, rightWing };
}

export interface PlayerAvatarRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
}

function createNameTagSprite(name: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(16, 12, 224, 40);
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.6, 0.4, 1);
  sprite.position.set(0, 2.25, 0);
  return sprite;
}

const _armTexCache = new Map<string, THREE.CanvasTexture>();
function createArmPixelTexture(
  hexColor: string,
  sleeveHex: string,
  sideShade = 1.0,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `${hexColor}|${sleeveHex}|${sideShade}`;
  const cached = _armTexCache.get(key);
  if (cached) return cached;

  const base = new THREE.Color(hexColor).multiplyScalar(sideShade);
  const light = base.clone().offsetHSL(0, -0.04, 0.065);
  const mid = base.clone().offsetHSL(0, 0.02, -0.055);
  const dark = base.clone().offsetHSL(0, 0.04, -0.13);
  const rim = base.clone().offsetHSL(0, 0.05, -0.18);
  const sleeve = new THREE.Color(sleeveHex).multiplyScalar(sideShade);
  const sleeveDark = sleeve.clone().offsetHSL(0, 0.04, -0.12);

  // Authentic 4x12 Minecraft Java arm pixel grid (rows 0..7 skin, rows 8..11 shirt sleeve)
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 12;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const palette: Record<string, string> = {
    L: `#${light.getHexString()}`,
    B: `#${base.getHexString()}`,
    M: `#${mid.getHexString()}`,
    D: `#${dark.getHexString()}`,
    R: `#${rim.getHexString()}`,
    S: `#${sleeve.getHexString()}`,
    K: `#${sleeveDark.getHexString()}`,
  };

  // Classic Steve 4x12 forearm/hand pixel pattern matching PojavLauncher / Java Edition
  const rows =
    sideShade < 0.95
      ? [
          'RMMR',
          'MBBM',
          'MBLM',
          'MBBM',
          'RMMR',
          'MBMD',
          'MBBM',
          'DMMD',
          'KSSK',
          'SSSS',
          'KSSK',
          'KKKK',
        ]
      : [
          'BLBD',
          'BLMD',
          'LLMR',
          'LLDR',
          'BMLR',
          'BMMD',
          'BBMD',
          'DMDR',
          'SSSK',
          'SSSK',
          'KSSK',
          'KKKK',
        ];

  for (let y = 0; y < 12; y++) {
    const row = rows[y];
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = palette[row[x]];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _armTexCache.set(key, tex);
  return tex;
}

export function createCustomArmGroup(skin: SkinConfig): THREE.Group {
  const g = new THREE.Group();
  const w = skin.armStyle === 'slim' ? 0.19 : skin.armStyle === 'armored' ? 0.27 : 0.25;
  const armLen = 0.9;
  const baseHex = skin.armColor || skin.skinTone || '#c6906b';
  const sleeveHex = skin.shirtColor || '#06b6d4';
  const frontTex = createArmPixelTexture(baseHex, sleeveHex, 1.0);
  const sideTex = createArmPixelTexture(baseHex, sleeveHex, 0.8);

  const emissiveTint =
    skin.armStyle === 'crystal'
      ? new THREE.Color(skin.armColor || '#a855f7')
      : new THREE.Color(baseHex);
  const emissiveInt = skin.armStyle === 'crystal' ? 0.38 : 0.16;

  const frontMat = new THREE.MeshStandardMaterial({
    color: frontTex ? '#ffffff' : baseHex,
    ...(frontTex ? { map: frontTex } : {}),
    roughness: skin.armStyle === 'armored' ? 0.34 : skin.armStyle === 'crystal' ? 0.18 : 0.84,
    metalness: skin.armStyle === 'armored' ? 0.65 : 0.02,
    emissive: emissiveTint,
    emissiveIntensity: emissiveInt,
  });

  const sideMat = new THREE.MeshStandardMaterial({
    color: sideTex ? '#ffffff' : baseHex,
    ...(sideTex ? { map: sideTex } : {}),
    roughness: skin.armStyle === 'armored' ? 0.36 : skin.armStyle === 'crystal' ? 0.2 : 0.88,
    metalness: skin.armStyle === 'armored' ? 0.65 : 0.02,
    emissive: emissiveTint.clone().multiplyScalar(0.75),
    emissiveIntensity: emissiveInt,
  });

  const cuffMat = new THREE.MeshStandardMaterial({
    color: skin.armStyle === 'armored' ? 0xfacc15 : 0x1e293b,
    metalness: skin.armStyle === 'armored' ? 0.6 : 0.1,
    roughness: 0.42,
  });

  // Exact Minecraft Java / PojavLauncher first-person right arm pose:
  // Enters from bottom-right pointing forward & up-inward so top cap is away and two clean shaded faces show
  const arm = new THREE.Mesh(boxGeo(w, armLen, w), [
    frontMat, // +X: wide front-right face
    sideMat, // -X
    sideMat, // +Y: top fist cap (angled away in 1st person)
    sideMat, // -Y: shoulder base
    sideMat, // +Z: shaded left side face
    frontMat, // -Z
  ]);
  arm.position.set(0.5365, -0.5909, -0.6356);
  arm.rotation.set(-1.8019, -0.7703, -0.7901);
  g.add(arm);

  if (skin.armStyle === 'armored') {
    const cuff = new THREE.Mesh(boxGeo(w + 0.026, 0.08, w + 0.026), cuffMat);
    cuff.position.set(0, 0.14, 0);
    arm.add(cuff);
  } else if (skin.armStyle === 'clawed') {
    const clawMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    for (let i = -1; i <= 1; i++) {
      const claw = new THREE.Mesh(coneGeo(0.024, 0.14, 4), clawMat);
      claw.position.set(0.02, 0.48, i * 0.055);
      arm.add(claw);
    }
  } else if (skin.armStyle === 'crystal') {
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xa855f7,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    });
    const shard = new THREE.Mesh(coneGeo(0.055, 0.18, 5), shardMat);
    shard.position.set(w * 0.48, 0.22, 0);
    shard.rotation.z = -0.55;
    arm.add(shard);
  }
  return g;
}

/**
 * Additional Detailed 3D Creatures & Morphs (facing local -Z)
 */
export function createTurtleMesh(): { group: THREE.Group; headPivot: THREE.Group; flippers: THREE.Mesh[] } {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.56 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.62 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.68 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });

  const shell = new THREE.Mesh(boxGeo(0.76, 0.28, 0.9), shellMat);
  shell.position.y = 0.24;
  shell.castShadow = true;
  const scute = new THREE.Mesh(boxGeo(0.58, 0.11, 0.7), trimMat);
  scute.position.y = 0.4;
  const scuteTop = new THREE.Mesh(boxGeo(0.34, 0.08, 0.44), shellMat);
  scuteTop.position.y = 0.47;
  const plastron = new THREE.Mesh(boxGeo(0.68, 0.1, 0.82), bellyMat);
  plastron.position.y = 0.09;
  const tail = new THREE.Mesh(boxGeo(0.12, 0.1, 0.2), skinMat);
  tail.position.set(0, 0.16, 0.52);
  group.add(shell, scute, scuteTop, plastron, tail);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.22, -0.44);
  const head = new THREE.Mesh(boxGeo(0.28, 0.24, 0.34), skinMat);
  head.position.set(0, 0.02, -0.16);
  for (const sx of [-1, 1]) {
    const sc = new THREE.Mesh(boxGeo(0.05, 0.07, 0.07), scleraMat);
    sc.position.set(sx * 0.14, 0.06, -0.22);
    const pup = new THREE.Mesh(boxGeo(0.055, 0.05, 0.05), eyeMat);
    pup.position.set(sx * 0.145, 0.06, -0.22);
    headPivot.add(sc, pup);
  }
  headPivot.add(head);
  group.add(headPivot);

  const fGeo = boxGeo(0.44, 0.08, 0.22);
  const fl = new THREE.Mesh(fGeo, skinMat);
  fl.position.set(-0.5, 0.16, -0.22);
  const fr = new THREE.Mesh(fGeo, skinMat);
  fr.position.set(0.5, 0.16, -0.22);
  const bl = new THREE.Mesh(boxGeo(0.32, 0.08, 0.2), skinMat);
  bl.position.set(-0.34, 0.14, 0.36);
  const br = new THREE.Mesh(boxGeo(0.32, 0.08, 0.2), skinMat);
  br.position.set(0.34, 0.14, 0.36);
  group.add(fl, fr, bl, br);

  return { group, headPivot, flippers: [fl, fr, bl, br] };
}

export function createOctopusMesh(): { group: THREE.Group; headPivot: THREE.Group; tentacles: THREE.Mesh[] } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.42 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.5 });
  const suckerMat = new THREE.MeshStandardMaterial({ color: 0xfdf2f8, roughness: 0.6 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.9, 0);
  const dome = new THREE.Mesh(boxGeo(0.68, 0.68, 0.68), bodyMat);
  dome.position.y = 0.22;
  const crown = new THREE.Mesh(boxGeo(0.52, 0.18, 0.52), bodyMat);
  crown.position.y = 0.6;
  const spot = new THREE.Mesh(boxGeo(0.5, 0.22, 0.72), spotMat);
  spot.position.y = 0.34;
  for (const sx of [-1, 1]) {
    const sc = new THREE.Mesh(boxGeo(0.15, 0.15, 0.06), scleraMat);
    sc.position.set(sx * 0.2, 0.15, -0.35);
    const pu = new THREE.Mesh(boxGeo(0.09, 0.09, 0.07), eyeMat);
    pu.position.set(sx * 0.2, 0.15, -0.36);
    headPivot.add(sc, pu);
  }
  headPivot.add(dome, crown, spot);
  group.add(headPivot);

  const tentacles: THREE.Mesh[] = [];
  const tGeo = new THREE.BoxGeometry(0.14, 0.76, 0.14);
  tGeo.translate(0, -0.36, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const t = new THREE.Mesh(tGeo, i % 2 === 0 ? bodyMat : spotMat);
    t.position.set(Math.cos(a) * 0.26, 0.76, Math.sin(a) * 0.26);
    t.rotation.z = Math.cos(a) * 0.25;
    t.rotation.x = Math.sin(a) * 0.25;
    for (let s = 1; s <= 3; s++) {
      const cup = new THREE.Mesh(boxGeo(0.08, 0.08, 0.08), suckerMat);
      cup.position.set(0, -s * 0.2, 0);
      t.add(cup);
    }
    group.add(t);
    tentacles.push(t);
  }
  return { group, headPivot, tentacles };
}

export function createFrogMesh(): { group: THREE.Group; headPivot: THREE.Group; legs: THREE.Mesh[] } {
  const group = new THREE.Group();
  const frogMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.52 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.6 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const body = new THREE.Mesh(boxGeo(0.56, 0.34, 0.62), frogMat);
  body.position.y = 0.28;
  const backSpot1 = new THREE.Mesh(boxGeo(0.18, 0.06, 0.18), spotMat);
  backSpot1.position.set(-0.12, 0.45, 0.05);
  const backSpot2 = new THREE.Mesh(boxGeo(0.16, 0.06, 0.16), spotMat);
  backSpot2.position.set(0.14, 0.45, 0.16);
  const belly = new THREE.Mesh(boxGeo(0.46, 0.14, 0.52), bellyMat);
  belly.position.y = 0.14;
  group.add(body, backSpot1, backSpot2, belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.42, -0.22);
  const head = new THREE.Mesh(boxGeo(0.5, 0.24, 0.34), frogMat);
  head.position.set(0, 0.04, -0.1);
  const vocalSac = new THREE.Mesh(boxGeo(0.36, 0.12, 0.24), bellyMat);
  vocalSac.position.set(0, -0.1, -0.14);
  headPivot.add(head, vocalSac);

  for (const sx of [-1, 1]) {
    const bulge = new THREE.Mesh(boxGeo(0.15, 0.15, 0.15), bellyMat);
    bulge.position.set(sx * 0.18, 0.18, -0.14);
    const pupil = new THREE.Mesh(boxGeo(0.1, 0.06, 0.05), eyeMat);
    pupil.position.set(sx * 0.18, 0.18, -0.22);
    headPivot.add(bulge, pupil);
  }
  group.add(headPivot);

  const legGeo = new THREE.BoxGeometry(0.16, 0.26, 0.2);
  legGeo.translate(0, -0.12, 0);
  const fl = new THREE.Mesh(legGeo, frogMat);
  fl.position.set(-0.28, 0.26, -0.22);
  const fr = new THREE.Mesh(legGeo, frogMat);
  fr.position.set(0.28, 0.26, -0.22);
  const bl = new THREE.Mesh(boxGeo(0.22, 0.24, 0.34), frogMat);
  bl.position.set(-0.32, 0.14, 0.18);
  const br = new THREE.Mesh(boxGeo(0.22, 0.24, 0.34), frogMat);
  br.position.set(0.32, 0.14, 0.18);
  for (const l of [fl, fr]) {
    const web = new THREE.Mesh(boxGeo(0.2, 0.05, 0.24), spotMat);
    web.position.set(0, -0.24, -0.05);
    l.add(web);
  }
  group.add(fl, fr, bl, br);

  return { group, headPivot, legs: [fl, fr, bl, br] };
}

export function createCrabMesh(): { group: THREE.Group; headPivot: THREE.Group; claws: [THREE.Mesh, THREE.Mesh] } {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.38 });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.48 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.42 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const shell = new THREE.Mesh(boxGeo(0.82, 0.28, 0.58), shellMat);
  shell.position.y = 0.26;
  const carapace = new THREE.Mesh(boxGeo(0.62, 0.1, 0.42), ridgeMat);
  carapace.position.y = 0.42;
  group.add(shell, carapace);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.42, -0.24);
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(boxGeo(0.06, 0.18, 0.06), clawMat);
    stalk.position.set(sx * 0.16, 0.06, 0);
    const eye = new THREE.Mesh(boxGeo(0.08, 0.08, 0.08), eyeMat);
    eye.position.set(sx * 0.16, 0.17, -0.02);
    headPivot.add(stalk, eye);
  }
  group.add(headPivot);

  const cL = new THREE.Mesh(boxGeo(0.28, 0.24, 0.34), clawMat);
  cL.position.set(-0.48, 0.32, -0.34);
  const cLTip = new THREE.Mesh(boxGeo(0.14, 0.12, 0.16), shellMat);
  cLTip.position.set(0.06, 0.06, -0.2);
  cL.add(cLTip);
  const cR = new THREE.Mesh(boxGeo(0.28, 0.24, 0.34), clawMat);
  cR.position.set(0.48, 0.32, -0.34);
  const cRTip = new THREE.Mesh(boxGeo(0.14, 0.12, 0.16), shellMat);
  cRTip.position.set(-0.06, 0.06, -0.2);
  cR.add(cRTip);
  group.add(cL, cR);

  for (let i = -1; i <= 1; i++) {
    const lLeg = new THREE.Mesh(boxGeo(0.34, 0.08, 0.08), shellMat);
    lLeg.position.set(-0.52, 0.14, i * 0.18);
    lLeg.rotation.z = 0.35;
    const rLeg = new THREE.Mesh(boxGeo(0.34, 0.08, 0.08), shellMat);
    rLeg.position.set(0.52, 0.14, i * 0.18);
    rLeg.rotation.z = -0.35;
    group.add(lLeg, rLeg);
  }
  return { group, headPivot, claws: [cL, cR] };
}

export function createDolphinMesh(): { group: THREE.Group; headPivot: THREE.Group; tailPivot: THREE.Group } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.32 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.38 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const body = new THREE.Mesh(boxGeo(0.52, 0.48, 1.38), bodyMat);
  body.position.y = 0.65;
  const belly = new THREE.Mesh(boxGeo(0.46, 0.16, 1.24), bellyMat);
  belly.position.y = 0.44;
  const dorsal = new THREE.Mesh(boxGeo(0.1, 0.36, 0.34), stripeMat);
  dorsal.position.set(0, 1.0, 0.1);
  dorsal.rotation.x = 0.35;
  const lFlip = new THREE.Mesh(boxGeo(0.42, 0.07, 0.22), stripeMat);
  lFlip.position.set(-0.34, 0.48, -0.2);
  lFlip.rotation.z = 0.35;
  const rFlip = new THREE.Mesh(boxGeo(0.42, 0.07, 0.22), stripeMat);
  rFlip.position.set(0.34, 0.48, -0.2);
  rFlip.rotation.z = -0.35;
  group.add(body, belly, dorsal, lFlip, rFlip);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.66, -0.68);
  const head = new THREE.Mesh(boxGeo(0.44, 0.42, 0.46), bodyMat);
  head.position.set(0, 0, -0.2);
  const blowhole = new THREE.Mesh(boxGeo(0.08, 0.04, 0.08), eyeMat);
  blowhole.position.set(0, 0.22, -0.14);
  const snout = new THREE.Mesh(boxGeo(0.22, 0.18, 0.4), bellyMat);
  snout.position.set(0, -0.06, -0.52);
  const lEye = new THREE.Mesh(boxGeo(0.05, 0.07, 0.07), eyeMat);
  lEye.position.set(-0.22, 0.04, -0.24);
  const rEye = new THREE.Mesh(boxGeo(0.05, 0.07, 0.07), eyeMat);
  rEye.position.set(0.22, 0.04, -0.24);
  headPivot.add(head, blowhole, snout, lEye, rEye);
  group.add(headPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.65, 0.68);
  const tailStem = new THREE.Mesh(boxGeo(0.26, 0.24, 0.38), bodyMat);
  tailStem.position.set(0, 0, 0.16);
  const fluke = new THREE.Mesh(boxGeo(0.72, 0.08, 0.34), stripeMat);
  fluke.position.set(0, 0, 0.36);
  tailPivot.add(tailStem, fluke);
  group.add(tailPivot);

  return { group, headPivot, tailPivot };
}

export function createPenguinMesh(): { group: THREE.Group; headPivot: THREE.Group; legs: [THREE.Mesh, THREE.Mesh] } {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.6 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const body = new THREE.Mesh(boxGeo(0.52, 0.76, 0.44), darkMat);
  body.position.y = 0.5;
  const belly = new THREE.Mesh(boxGeo(0.4, 0.64, 0.12), whiteMat);
  belly.position.set(0, 0.46, -0.18);
  const lw = new THREE.Mesh(boxGeo(0.1, 0.52, 0.24), darkMat);
  lw.position.set(-0.31, 0.48, 0);
  const rw = new THREE.Mesh(boxGeo(0.1, 0.52, 0.24), darkMat);
  rw.position.set(0.31, 0.48, 0);
  group.add(body, belly, lw, rw);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.9, 0);
  const head = new THREE.Mesh(boxGeo(0.44, 0.4, 0.4), darkMat);
  head.position.y = 0.18;
  const face = new THREE.Mesh(boxGeo(0.36, 0.28, 0.08), whiteMat);
  face.position.set(0, 0.16, -0.18);
  const cheekL = new THREE.Mesh(boxGeo(0.08, 0.06, 0.04), cheekMat);
  cheekL.position.set(-0.14, 0.14, -0.21);
  const cheekR = new THREE.Mesh(boxGeo(0.08, 0.06, 0.04), cheekMat);
  cheekR.position.set(0.14, 0.14, -0.21);
  const beak = new THREE.Mesh(boxGeo(0.14, 0.1, 0.22), beakMat);
  beak.position.set(0, 0.12, -0.28);
  const eL = new THREE.Mesh(boxGeo(0.06, 0.07, 0.04), eyeMat);
  eL.position.set(-0.1, 0.22, -0.21);
  const eR = new THREE.Mesh(boxGeo(0.06, 0.07, 0.04), eyeMat);
  eR.position.set(0.1, 0.22, -0.21);
  headPivot.add(head, face, cheekL, cheekR, beak, eL, eR);
  group.add(headPivot);

  const fL = new THREE.Mesh(boxGeo(0.18, 0.1, 0.28), beakMat);
  fL.position.set(-0.14, 0.05, -0.04);
  const fR = new THREE.Mesh(boxGeo(0.18, 0.1, 0.28), beakMat);
  fR.position.set(0.14, 0.05, -0.04);
  group.add(fL, fR);

  return { group, headPivot, legs: [fL, fR] };
}

export function createCreeperMorphMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const mat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });
  const camoMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const lightCamoMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const body = new THREE.Mesh(boxGeo(0.5, 0.88, 0.34), mat);
  body.position.y = 0.84;
  const patch1 = new THREE.Mesh(boxGeo(0.2, 0.22, 0.36), camoMat);
  patch1.position.set(-0.1, 0.98, 0);
  const patch2 = new THREE.Mesh(boxGeo(0.22, 0.2, 0.36), lightCamoMat);
  patch2.position.set(0.12, 0.68, 0);
  bodyPivot.add(body, patch1, patch2);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.28, 0);
  const head = new THREE.Mesh(boxGeo(0.52, 0.52, 0.52), mat);
  head.position.y = 0.26;
  const hCamo = new THREE.Mesh(boxGeo(0.2, 0.16, 0.54), camoMat);
  hCamo.position.set(0.14, 0.42, 0);
  const eL = new THREE.Mesh(boxGeo(0.11, 0.11, 0.04), darkMat);
  eL.position.set(-0.12, 0.32, -0.26);
  const eR = new THREE.Mesh(boxGeo(0.11, 0.11, 0.04), darkMat);
  eR.position.set(0.12, 0.32, -0.26);
  const mouth1 = new THREE.Mesh(boxGeo(0.14, 0.12, 0.04), darkMat);
  mouth1.position.set(0, 0.18, -0.26);
  const mouth2 = new THREE.Mesh(boxGeo(0.26, 0.1, 0.04), darkMat);
  mouth2.position.set(0, 0.1, -0.26);
  headPivot.add(head, hCamo, eL, eR, mouth1, mouth2);
  bodyPivot.add(headPivot);

  const footGeo = new THREE.BoxGeometry(0.22, 0.42, 0.24);
  footGeo.translate(0, -0.21, 0);
  const fl = new THREE.Mesh(footGeo, mat);
  fl.position.set(-0.14, 0.42, -0.18);
  const fr = new THREE.Mesh(footGeo, mat);
  fr.position.set(0.14, 0.42, -0.18);
  const bl = new THREE.Mesh(footGeo, mat);
  bl.position.set(-0.14, 0.42, 0.18);
  const br = new THREE.Mesh(footGeo, mat);
  br.position.set(0.14, 0.42, 0.18);
  for (const f of [fl, fr, bl, br]) {
    const toe = new THREE.Mesh(boxGeo(0.24, 0.09, 0.26), camoMat);
    toe.position.set(0, -0.38, 0);
    f.add(toe);
  }
  bodyPivot.add(fl, fr, bl, br);

  return { group, bodyPivot, headPivot, leftArm: fl, rightArm: fr, leftLeg: bl, rightLeg: br };
}

export function createGolemMorphMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.05;
  group.add(bodyPivot);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.28 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.42 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.9 });

  const chest = new THREE.Mesh(boxGeo(0.95, 0.85, 0.56), ironMat);
  chest.position.y = 0.42;
  const shoulderArmor = new THREE.Mesh(boxGeo(1.06, 0.22, 0.62), plateMat);
  shoulderArmor.position.y = 0.74;
  const waist = new THREE.Mesh(boxGeo(0.55, 0.35, 0.42), plateMat);
  waist.position.y = -0.15;
  const vine = new THREE.Mesh(boxGeo(0.98, 0.22, 0.58), vineMat);
  vine.position.set(0, 0.36, 0);
  bodyPivot.add(chest, shoulderArmor, waist, vine);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.85, 0);
  const head = new THREE.Mesh(boxGeo(0.46, 0.56, 0.46), ironMat);
  head.position.y = 0.28;
  const brow = new THREE.Mesh(boxGeo(0.48, 0.12, 0.48), plateMat);
  brow.position.y = 0.44;
  const nose = new THREE.Mesh(boxGeo(0.12, 0.22, 0.12), ironMat);
  nose.position.set(0, 0.18, -0.26);
  const eL = new THREE.Mesh(boxGeo(0.08, 0.06, 0.04), eyeMat);
  eL.position.set(-0.11, 0.32, -0.24);
  const eR = new THREE.Mesh(boxGeo(0.08, 0.06, 0.04), eyeMat);
  eR.position.set(0.11, 0.32, -0.24);
  headPivot.add(head, brow, nose, eL, eR);
  bodyPivot.add(headPivot);

  const armGeo = new THREE.BoxGeometry(0.28, 1.35, 0.3);
  armGeo.translate(0, -0.6, 0);
  const leftArm = new THREE.Mesh(armGeo, ironMat);
  leftArm.position.set(-0.62, 0.72, 0);
  const rightArm = new THREE.Mesh(armGeo, ironMat);
  rightArm.position.set(0.62, 0.72, 0);
  for (const a of [leftArm, rightArm]) {
    const cuff = new THREE.Mesh(boxGeo(0.32, 0.22, 0.34), plateMat);
    cuff.position.set(0, -1.16, 0);
    a.add(cuff);
  }
  bodyPivot.add(leftArm, rightArm);

  const legGeo = new THREE.BoxGeometry(0.32, 0.9, 0.32);
  legGeo.translate(0, -0.45, 0);
  const leftLeg = new THREE.Mesh(legGeo, ironMat);
  leftLeg.position.set(-0.22, -0.18, 0);
  const rightLeg = new THREE.Mesh(legGeo, ironMat);
  rightLeg.position.set(0.22, -0.18, 0);
  bodyPivot.add(leftLeg, rightLeg);

  return { group, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg };
}

export interface WardenRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftEar: THREE.Mesh;
  rightEar: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  hitTarget: THREE.Mesh;
}

/**
 * Detailed Minecraft Warden Entity (facing local -Z) with pulsing Sculk Core & Ear Tendrils
 */
export function createWardenMesh(id = 'warden'): WardenRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.88;
  group.add(bodyPivot);

  const slateMat = new THREE.MeshStandardMaterial({ color: 0x0e2a33, roughness: 0.55, metalness: 0.14 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x163d4a, roughness: 0.45, metalness: 0.22 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.58 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.3,
    roughness: 0.22,
  });

  const torso = new THREE.Mesh(boxGeo(1.06, 1.15, 0.58), slateMat);
  torso.position.y = 0.56;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const shoulderPlate = new THREE.Mesh(boxGeo(1.18, 0.28, 0.64), armorMat);
  shoulderPlate.position.y = 1.02;
  bodyPivot.add(shoulderPlate);

  const core = new THREE.Mesh(boxGeo(0.56, 0.54, 0.08), coreMat);
  core.position.set(0, 0.56, -0.29);
  bodyPivot.add(core);

  for (const ry of [0.38, 0.56, 0.74]) {
    const lRib = new THREE.Mesh(boxGeo(0.24, 0.09, 0.08), boneMat);
    lRib.position.set(-0.24, ry, -0.31);
    const rRib = new THREE.Mesh(boxGeo(0.24, 0.09, 0.08), boneMat);
    rRib.position.set(0.24, ry, -0.31);
    bodyPivot.add(lRib, rRib);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.16, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(boxGeo(0.74, 0.68, 0.58), armorMat);
  head.position.y = 0.34;
  head.castShadow = true;
  headPivot.add(head);

  const faceBrow = new THREE.Mesh(boxGeo(0.64, 0.16, 0.08), boneMat);
  faceBrow.position.set(0, 0.44, -0.3);
  const mouth = new THREE.Mesh(boxGeo(0.42, 0.14, 0.06), coreMat);
  mouth.position.set(0, 0.16, -0.3);
  headPivot.add(faceBrow, mouth);

  const earGeo = new THREE.BoxGeometry(0.36, 0.46, 0.1);
  const leftEar = new THREE.Mesh(earGeo, coreMat);
  leftEar.position.set(-0.52, 0.5, -0.02);
  leftEar.rotation.z = 0.18;
  const rightEar = new THREE.Mesh(earGeo, coreMat);
  rightEar.position.set(0.52, 0.5, -0.02);
  rightEar.rotation.z = -0.18;
  const earNodeL = new THREE.Mesh(boxGeo(0.16, 0.22, 0.14), boneMat);
  earNodeL.position.set(-0.12, 0.24, 0);
  leftEar.add(earNodeL);
  const earNodeR = new THREE.Mesh(boxGeo(0.16, 0.22, 0.14), boneMat);
  earNodeR.position.set(0.12, 0.24, 0);
  rightEar.add(earNodeR);
  headPivot.add(leftEar, rightEar);

  const armGeo = new THREE.BoxGeometry(0.34, 1.52, 0.36);
  armGeo.translate(0, -0.68, 0);
  const leftArm = new THREE.Mesh(armGeo, slateMat);
  leftArm.position.set(-0.72, 0.96, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, slateMat);
  rightArm.position.set(0.72, 0.96, 0);
  rightArm.castShadow = true;

  for (const arm of [leftArm, rightArm]) {
    const wrist = new THREE.Mesh(boxGeo(0.38, 0.24, 0.4), boneMat);
    wrist.position.set(0, -1.32, 0);
    const glowBand = new THREE.Mesh(boxGeo(0.36, 0.12, 0.38), coreMat);
    glowBand.position.set(0, -0.96, 0);
    arm.add(wrist, glowBand);
  }
  bodyPivot.add(leftArm, rightArm);

  const legGeo = new THREE.BoxGeometry(0.38, 0.88, 0.38);
  legGeo.translate(0, -0.44, 0);
  const leftLeg = new THREE.Mesh(legGeo, armorMat);
  leftLeg.position.set(-0.26, 0, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, armorMat);
  rightLeg.position.set(0.26, 0, 0);
  rightLeg.castShadow = true;
  for (const leg of [leftLeg, rightLeg]) {
    const knee = new THREE.Mesh(boxGeo(0.4, 0.14, 0.4), boneMat);
    knee.position.set(0, -0.4, -0.02);
    leg.add(knee);
  }
  bodyPivot.add(leftLeg, rightLeg);

  const hitTarget = new THREE.Mesh(
    boxGeo(1.6, 2.9, 1.3),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 1.45, 0);
  hitTarget.userData.wardenId = id;
  group.add(hitTarget);

  return {
    group,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftEar,
    rightEar,
    coreMat,
    hitTarget,
  };
}

/**
 * Cave Monster: Tall Pitch-Black "Stalker" with Blue Sensor Ears, Sonar Waves & Glowing Toothed Chest-Mouth (facing local -Z)
 */
export interface CaveStalkerRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  chestMouth: THREE.Group;
  sonarWaves: THREE.Group[];
  coreMat: THREE.MeshStandardMaterial;
  earMat: THREE.MeshStandardMaterial;
  hitTarget: THREE.Mesh;
}

export function createCaveStalkerMesh(id = 'stalker'): CaveStalkerRig {
  const group = new THREE.Group();
  group.scale.setScalar(1.24);
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.94;
  bodyPivot.rotation.x = 0.07;
  group.add(bodyPivot);

  const voidMat = new THREE.MeshStandardMaterial({ color: 0x06070c, roughness: 0.78, metalness: 0.12 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x101724, roughness: 0.68, metalness: 0.14 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.56 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
  const toothDimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.36 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xdc2626,
    emissiveIntensity: 1.65,
    roughness: 0.22,
  });
  const hotCoreMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xef4444,
    emissiveIntensity: 2.1,
    roughness: 0.15,
  });
  const earMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x1d4ed8,
    emissiveIntensity: 1.35,
    roughness: 0.24,
  });
  const earGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });

  // Tall Gaunt Pitch-Black Torso + Jagged Dorsal Spine & Shoulder Spikes
  const torso = new THREE.Mesh(boxGeo(0.72, 0.74, 0.36), voidMat);
  torso.position.set(0, 0.37, 0);
  torso.castShadow = true;
  const chestPlate = new THREE.Mesh(boxGeo(0.64, 0.62, 0.03), shadeMat);
  chestPlate.position.set(0, 0.37, -0.175);
  bodyPivot.add(torso, chestPlate);

  for (const ry of [0.18, 0.38, 0.58]) {
    const spine = new THREE.Mesh(coneGeo(0.06, 0.24, 4), toothDimMat);
    spine.rotation.x = Math.PI * 0.42;
    spine.position.set(0, ry, 0.26);
    bodyPivot.add(spine);
  }
  for (const sx of [-1, 1]) {
    const shSpike = new THREE.Mesh(coneGeo(0.07, 0.26, 4), toothDimMat);
    shSpike.position.set(sx * 0.38, 0.78, 0.02);
    shSpike.rotation.z = -sx * 0.45;
    bodyPivot.add(shSpike);
  }

  // Terrifying Wider Toothed Magma-Crimson Chest-Mouth with Inner Bone Fangs
  const chestMouth = new THREE.Group();
  chestMouth.position.set(0, 0.38, -0.19);
  bodyPivot.add(chestMouth);

  const bezel = new THREE.Mesh(boxGeo(0.48, 0.46, 0.05), rimMat);
  chestMouth.add(bezel);

  for (let i = 0; i < 4; i++) {
    const offset = -0.135 + i * 0.09;
    const tTop = new THREE.Mesh(boxGeo(0.078, 0.072, 0.058), i % 2 === 0 ? toothMat : toothDimMat);
    tTop.position.set(offset, 0.16, -0.01);
    const tBot = new THREE.Mesh(boxGeo(0.078, 0.072, 0.058), i % 2 === 1 ? toothMat : toothDimMat);
    tBot.position.set(offset, -0.16, -0.01);
    const fTop = new THREE.Mesh(coneGeo(0.028, 0.09, 4), toothMat);
    fTop.rotation.x = Math.PI;
    fTop.position.set(offset, 0.1, -0.025);
    const fBot = new THREE.Mesh(coneGeo(0.028, 0.09, 4), toothMat);
    fBot.position.set(offset, -0.1, -0.025);
    chestMouth.add(tTop, tBot, fTop, fBot);
  }
  for (const sy of [-0.055, 0.055]) {
    const tLeft = new THREE.Mesh(boxGeo(0.072, 0.085, 0.058), sy > 0 ? toothMat : toothDimMat);
    tLeft.position.set(-0.165, sy, -0.01);
    const tRight = new THREE.Mesh(boxGeo(0.072, 0.085, 0.058), sy < 0 ? toothMat : toothDimMat);
    tRight.position.set(0.165, sy, -0.01);
    chestMouth.add(tLeft, tRight);
  }

  const innerCore = new THREE.Mesh(boxGeo(0.25, 0.24, 0.056), coreMat);
  innerCore.position.set(0, 0, -0.004);
  const hotCenter = new THREE.Mesh(boxGeo(0.12, 0.12, 0.062), hotCoreMat);
  hotCenter.position.set(0, 0, -0.008);
  chestMouth.add(innerCore, hotCenter);

  // Tall Elongated Terrifying Skull + Hollow Crimson-Orange Predator Eyes + Blue Sensor Horns
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.74, -0.02);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(boxGeo(0.42, 0.76, 0.42), voidMat);
  head.position.set(0, 0.38, 0);
  head.castShadow = true;
  const faceShade = new THREE.Mesh(boxGeo(0.32, 0.58, 0.03), shadeMat);
  faceShade.position.set(0, 0.39, -0.2);
  headPivot.add(head, faceShade);

  // Deep-set glowing crimson eyes + vertical jagged jaw slit
  for (const sx of [-1, 1]) {
    const eyeSocket = new THREE.Mesh(boxGeo(0.095, 0.06, 0.035), coreMat);
    eyeSocket.position.set(sx * 0.1, 0.5, -0.215);
    const eyePupil = new THREE.Mesh(boxGeo(0.045, 0.04, 0.04), eyeGlowMat);
    eyePupil.position.set(sx * 0.1, 0.5, -0.22);
    headPivot.add(eyeSocket, eyePupil);
  }
  const faceSlit = new THREE.Mesh(boxGeo(0.07, 0.24, 0.035), coreMat);
  faceSlit.position.set(0, 0.25, -0.215);
  headPivot.add(faceSlit);
  for (let i = -1; i <= 1; i += 2) {
    for (let y = 0.17; y <= 0.33; y += 0.08) {
      const fTooth = new THREE.Mesh(boxGeo(0.04, 0.035, 0.04), toothMat);
      fTooth.position.set(i * 0.055, y, -0.218);
      headPivot.add(fTooth);
    }
  }

  const makeEar = (side: -1 | 1): THREE.Group => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.27, 0.56, 0);
    const earBase = new THREE.Mesh(boxGeo(0.16, 0.22, 0.22), earMat);
    const earCenter = new THREE.Mesh(boxGeo(0.18, 0.13, 0.13), earGlowMat);
    const earTip = new THREE.Mesh(coneGeo(0.06, 0.22, 4), earGlowMat);
    earTip.position.set(side * 0.05, 0.18, 0);
    earTip.rotation.z = -side * 0.35;
    ear.add(earBase, earCenter, earTip);
    headPivot.add(ear);
    return ear;
  };
  const leftEar = makeEar(-1);
  const rightEar = makeEar(1);

  // Pixelated Blue Sonar Wave Rings (visible & pulsing when hunting / agitated)
  const sonarWaves: THREE.Group[] = [];
  for (let w = 0; w < 3; w++) {
    const wave = new THREE.Group();
    wave.position.set(0.42 + w * 0.2, 0.55, -0.04);
    const segCount = 3 + w;
    for (let s = 0; s < segCount; s++) {
      const a = ((s / (segCount - 1)) - 0.5) * 1.15;
      const px = new THREE.Mesh(boxGeo(0.05, 0.075, 0.05), earGlowMat);
      px.position.set(Math.cos(a) * 0.09 * (w + 1) - 0.06 * w, Math.sin(a) * (0.16 + w * 0.08), 0);
      wave.add(px);
    }
    wave.visible = false;
    headPivot.add(wave);
    sonarWaves.push(wave);
  }

  // Long Thin Pitch-Black Arms with 3 Razor Bone Claws Each
  const armGeo = new THREE.BoxGeometry(0.17, 1.04, 0.17);
  armGeo.translate(0, -0.48, 0);
  const leftArm = new THREE.Mesh(armGeo, voidMat);
  leftArm.position.set(-0.45, 0.66, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, voidMat);
  rightArm.position.set(0.45, 0.66, 0);
  rightArm.castShadow = true;
  for (const arm of [leftArm, rightArm]) {
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(coneGeo(0.026, 0.22, 4), toothMat);
      claw.rotation.x = Math.PI * 0.85;
      claw.position.set(c * 0.05, -1.04, -0.05);
      arm.add(claw);
    }
  }
  bodyPivot.add(leftArm, rightArm);

  // Long Thin Pitch-Black Legs
  const legGeo = new THREE.BoxGeometry(0.21, 0.94, 0.21);
  legGeo.translate(0, -0.47, 0);
  const leftLeg = new THREE.Mesh(legGeo, voidMat);
  leftLeg.position.set(-0.16, 0, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, voidMat);
  rightLeg.position.set(0.16, 0, 0);
  rightLeg.castShadow = true;
  bodyPivot.add(leftLeg, rightLeg);

  const hitTarget = new THREE.Mesh(
    boxGeo(1.2, 2.8, 1.1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 1.4, 0);
  hitTarget.userData.stalkerId = id;
  group.add(hitTarget);

  return {
    group,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftEar,
    rightEar,
    chestMouth,
    sonarWaves,
    coreMat,
    earMat,
    hitTarget,
  };
}

/**
 * New Sculk Mob 1: Sculk Hound (fast blind Deep Dark quadruped predator with cyan sonar horns & bone jaw)
 */
export interface SculkHoundRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  legs: [THREE.Mesh, THREE.Mesh, THREE.Mesh, THREE.Mesh];
  coreMat: THREE.MeshStandardMaterial;
  hitTarget: THREE.Mesh;
}

export function createSculkHoundMesh(id = 'sculk-hound'): SculkHoundRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.56;
  group.add(bodyPivot);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x071a24, roughness: 0.62, metalness: 0.14 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x0f2d3b, roughness: 0.48, metalness: 0.22 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const torso = new THREE.Mesh(boxGeo(0.54, 0.46, 1.05), bodyMat);
  torso.position.set(0, 0.14, 0);
  torso.castShadow = true;
  const ribCage = new THREE.Mesh(boxGeo(0.58, 0.34, 0.52), plateMat);
  ribCage.position.set(0, 0.16, -0.18);
  bodyPivot.add(torso, ribCage);

  for (let i = -2; i <= 2; i++) {
    const spine = new THREE.Mesh(coneGeo(0.055, 0.22, 4), i % 2 === 0 ? coreMat : boneMat);
    spine.position.set(0, 0.44, i * 0.2);
    spine.rotation.x = 0.25;
    bodyPivot.add(spine);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.26, -0.52);
  const skull = new THREE.Mesh(boxGeo(0.44, 0.38, 0.46), plateMat);
  skull.position.set(0, 0.04, -0.2);
  const snout = new THREE.Mesh(boxGeo(0.28, 0.18, 0.28), bodyMat);
  snout.position.set(0, -0.04, -0.48);
  const brow = new THREE.Mesh(boxGeo(0.46, 0.08, 0.12), boneMat);
  brow.position.set(0, 0.18, -0.4);
  headPivot.add(skull, snout, brow);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(boxGeo(0.08, 0.06, 0.04), coreMat);
    eye.position.set(sx * 0.14, 0.08, -0.44);
    const tendril = new THREE.Mesh(boxGeo(0.12, 0.24, 0.08), coreMat);
    tendril.position.set(sx * 0.26, 0.24, -0.15);
    tendril.rotation.z = -sx * 0.32;
    const fang = new THREE.Mesh(coneGeo(0.028, 0.1, 4), boneMat);
    fang.rotation.x = Math.PI;
    fang.position.set(sx * 0.08, -0.14, -0.58);
    headPivot.add(eye, tendril, fang);
  }
  bodyPivot.add(headPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.22, 0.52);
  const tailSeg = new THREE.Mesh(boxGeo(0.14, 0.14, 0.52), plateMat);
  tailSeg.position.set(0, 0.06, 0.24);
  tailSeg.rotation.x = 0.35;
  const tailTip = new THREE.Mesh(coneGeo(0.07, 0.24, 4), coreMat);
  tailTip.rotation.x = Math.PI / 2;
  tailTip.position.set(0, 0.16, 0.54);
  tailPivot.add(tailSeg, tailTip);
  bodyPivot.add(tailPivot);

  const legGeo = new THREE.BoxGeometry(0.15, 0.52, 0.16);
  legGeo.translate(0, -0.26, 0);
  const fl = new THREE.Mesh(legGeo, bodyMat);
  fl.position.set(-0.2, -0.02, -0.35);
  const fr = new THREE.Mesh(legGeo, bodyMat);
  fr.position.set(0.2, -0.02, -0.35);
  const bl = new THREE.Mesh(legGeo, bodyMat);
  bl.position.set(-0.2, -0.02, 0.35);
  const br = new THREE.Mesh(legGeo, bodyMat);
  br.position.set(0.2, -0.02, 0.35);
  for (const l of [fl, fr, bl, br]) {
    const claw = new THREE.Mesh(boxGeo(0.16, 0.08, 0.19), boneMat);
    claw.position.set(0, -0.49, -0.03);
    l.add(claw);
  }
  bodyPivot.add(fl, fr, bl, br);

  const hitTarget = new THREE.Mesh(
    boxGeo(0.95, 1.05, 1.45),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 0.55, -0.1);
  hitTarget.userData.sculkMobId = id;
  group.add(hitTarget);

  return { group, bodyPivot, headPivot, tailPivot, legs: [fl, fr, bl, br], coreMat, hitTarget };
}

/**
 * New Sculk Mob 2: Sculk Wraith (hovering spectral Deep Dark horror with glowing cyan ribcage core & spectral claws)
 */
export interface SculkWraithRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  hitTarget: THREE.Mesh;
}

export function createSculkWraithMesh(id = 'sculk-wraith'): SculkWraithRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.0;
  group.add(bodyPivot);

  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x050b12, roughness: 0.72, metalness: 0.12 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.42 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.7,
    roughness: 0.18,
  });

  const cloak = new THREE.Mesh(boxGeo(0.62, 0.92, 0.36), cloakMat);
  cloak.position.y = 0.2;
  cloak.castShadow = true;
  const core = new THREE.Mesh(boxGeo(0.28, 0.34, 0.38), coreMat);
  core.position.y = 0.32;
  bodyPivot.add(cloak, core);

  for (const ry of [0.18, 0.32, 0.46]) {
    const rib = new THREE.Mesh(boxGeo(0.56, 0.06, 0.4), boneMat);
    rib.position.y = ry;
    bodyPivot.add(rib);
  }
  for (const tx of [-0.18, 0, 0.18]) {
    const tatter = new THREE.Mesh(coneGeo(0.08, 0.46, 4), cloakMat);
    tatter.rotation.x = Math.PI;
    tatter.position.set(tx, -0.44, 0.05);
    bodyPivot.add(tatter);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.68, 0);
  const skull = new THREE.Mesh(boxGeo(0.46, 0.48, 0.44), cloakMat);
  skull.position.y = 0.24;
  const mask = new THREE.Mesh(boxGeo(0.36, 0.34, 0.05), boneMat);
  mask.position.set(0, 0.24, -0.22);
  headPivot.add(skull, mask);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(boxGeo(0.09, 0.08, 0.04), coreMat);
    eye.position.set(sx * 0.1, 0.28, -0.24);
    const horn = new THREE.Mesh(coneGeo(0.06, 0.34, 4), coreMat);
    horn.position.set(sx * 0.24, 0.52, 0.02);
    horn.rotation.z = -sx * 0.42;
    headPivot.add(eye, horn);
  }
  bodyPivot.add(headPivot);

  const armGeo = new THREE.BoxGeometry(0.14, 0.96, 0.14);
  armGeo.translate(0, -0.42, 0);
  const leftArm = new THREE.Mesh(armGeo, cloakMat);
  leftArm.position.set(-0.4, 0.56, 0);
  const rightArm = new THREE.Mesh(armGeo, cloakMat);
  rightArm.position.set(0.4, 0.56, 0);
  for (const arm of [leftArm, rightArm]) {
    const scythe = new THREE.Mesh(coneGeo(0.05, 0.36, 4), coreMat);
    scythe.rotation.x = -Math.PI * 0.65;
    scythe.position.set(0, -0.92, -0.16);
    arm.add(scythe);
  }
  bodyPivot.add(leftArm, rightArm);

  const hitTarget = new THREE.Mesh(
    boxGeo(1.0, 2.1, 0.95),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 1.1, 0);
  hitTarget.userData.sculkMobId = id;
  group.add(hitTarget);

  return { group, bodyPivot, headPivot, leftArm, rightArm, coreMat, hitTarget };
}

/**
 * New Sculk Mob 3: Sculk Brute (armored horned Deep Dark juggernaut with crushing fists)
 */
export interface SculkBruteRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  hitTarget: THREE.Mesh;
}

export function createSculkBruteMesh(id = 'sculk-brute'): SculkBruteRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.72;
  group.add(bodyPivot);

  const slateMat = new THREE.MeshStandardMaterial({ color: 0x16222c, roughness: 0.6, metalness: 0.18 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x0b2a36, roughness: 0.42, metalness: 0.28 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.45 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const torso = new THREE.Mesh(boxGeo(1.02, 0.94, 0.58), slateMat);
  torso.position.y = 0.48;
  torso.castShadow = true;
  const chestArmor = new THREE.Mesh(boxGeo(1.12, 0.44, 0.64), armorMat);
  chestArmor.position.y = 0.72;
  const reactor = new THREE.Mesh(boxGeo(0.36, 0.36, 0.08), coreMat);
  reactor.position.set(0, 0.56, -0.31);
  bodyPivot.add(torso, chestArmor, reactor);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.96, -0.05);
  const head = new THREE.Mesh(boxGeo(0.58, 0.52, 0.5), armorMat);
  head.position.y = 0.26;
  const visor = new THREE.Mesh(boxGeo(0.46, 0.1, 0.05), coreMat);
  visor.position.set(0, 0.3, -0.26);
  headPivot.add(head, visor);
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(coneGeo(0.08, 0.36, 4), boneMat);
    horn.position.set(sx * 0.28, 0.58, -0.04);
    horn.rotation.z = -sx * 0.45;
    horn.rotation.x = -0.3;
    headPivot.add(horn);
  }
  bodyPivot.add(headPivot);

  const armGeo = new THREE.BoxGeometry(0.34, 1.1, 0.36);
  armGeo.translate(0, -0.5, 0);
  const leftArm = new THREE.Mesh(armGeo, armorMat);
  leftArm.position.set(-0.7, 0.84, 0);
  const rightArm = new THREE.Mesh(armGeo, armorMat);
  rightArm.position.set(0.7, 0.84, 0);
  for (const arm of [leftArm, rightArm]) {
    const knuckle = new THREE.Mesh(boxGeo(0.38, 0.24, 0.42), boneMat);
    knuckle.position.set(0, -0.96, -0.02);
    const band = new THREE.Mesh(boxGeo(0.37, 0.1, 0.39), coreMat);
    band.position.set(0, -0.66, 0);
    arm.add(knuckle, band);
  }
  bodyPivot.add(leftArm, rightArm);

  const legGeo = new THREE.BoxGeometry(0.36, 0.72, 0.36);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, slateMat);
  leftLeg.position.set(-0.26, 0, 0);
  const rightLeg = new THREE.Mesh(legGeo, slateMat);
  rightLeg.position.set(0.26, 0, 0);
  bodyPivot.add(leftLeg, rightLeg);

  const hitTarget = new THREE.Mesh(
    boxGeo(1.45, 2.35, 1.15),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 1.18, 0);
  hitTarget.userData.sculkMobId = id;
  group.add(hitTarget);

  return { group, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg, coreMat, hitTarget };
}

/**
 * New Sculk Mob 4: Sculk Lurker (6-legged arachnid Deep Dark ambusher with glowing cyan antennae & mandibles)
 */
export interface SculkLurkerRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  legs: THREE.Mesh[];
  coreMat: THREE.MeshStandardMaterial;
  hitTarget: THREE.Mesh;
}

export function createSculkLurkerMesh(id = 'sculk-lurker'): SculkLurkerRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.56;
  group.add(bodyPivot);

  const shellMat = new THREE.MeshStandardMaterial({ color: 0x06131c, roughness: 0.55, metalness: 0.2 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x0f2d3a, roughness: 0.44, metalness: 0.24 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.45 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });

  const thorax = new THREE.Mesh(boxGeo(0.56, 0.34, 0.72), shellMat);
  thorax.position.set(0, 0.08, -0.04);
  thorax.castShadow = true;
  const abdomen = new THREE.Mesh(boxGeo(0.72, 0.46, 0.78), plateMat);
  abdomen.position.set(0, 0.16, 0.62);
  abdomen.castShadow = true;
  const abdomenGlow = new THREE.Mesh(boxGeo(0.32, 0.18, 0.52), coreMat);
  abdomenGlow.position.set(0, 0.34, 0.62);
  bodyPivot.add(thorax, abdomen, abdomenGlow);

  for (let i = 0; i < 3; i++) {
    const dorsal = new THREE.Mesh(coneGeo(0.06, 0.22, 4), coreMat);
    dorsal.position.set(0, 0.34, -0.18 + i * 0.28);
    dorsal.rotation.x = 0.25;
    bodyPivot.add(dorsal);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.12, -0.4);
  const head = new THREE.Mesh(boxGeo(0.46, 0.32, 0.38), plateMat);
  head.position.set(0, 0.02, -0.18);
  headPivot.add(head);

  for (const sx of [-1, 1]) {
    const mainEye = new THREE.Mesh(boxGeo(0.09, 0.07, 0.04), coreMat);
    mainEye.position.set(sx * 0.12, 0.06, -0.37);
    const sideEye = new THREE.Mesh(boxGeo(0.06, 0.05, 0.04), coreMat);
    sideEye.position.set(sx * 0.21, 0.12, -0.34);
    const mandible = new THREE.Mesh(coneGeo(0.04, 0.22, 4), boneMat);
    mandible.rotation.x = -Math.PI * 0.52;
    mandible.rotation.z = sx * 0.28;
    mandible.position.set(sx * 0.12, -0.08, -0.44);
    const feeler = new THREE.Mesh(coneGeo(0.045, 0.34, 4), coreMat);
    feeler.position.set(sx * 0.22, 0.24, -0.16);
    feeler.rotation.z = -sx * 0.48;
    feeler.rotation.x = -0.35;
    headPivot.add(mainEye, sideEye, mandible, feeler);
  }
  bodyPivot.add(headPivot);

  const legGeo = new THREE.BoxGeometry(0.11, 0.62, 0.11);
  legGeo.translate(0, -0.28, 0);
  const legs: THREE.Mesh[] = [];
  const zOffsets = [-0.26, 0.04, 0.34];
  for (let i = 0; i < zOffsets.length; i++) {
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, shellMat);
      leg.position.set(sx * 0.32, 0.02, zOffsets[i]);
      leg.rotation.z = sx * 0.56;
      const tip = new THREE.Mesh(coneGeo(0.045, 0.16, 4), coreMat);
      tip.rotation.x = Math.PI;
      tip.position.set(0, -0.58, 0);
      leg.add(tip);
      bodyPivot.add(leg);
      legs.push(leg);
    }
  }

  const hitTarget = new THREE.Mesh(
    boxGeo(1.15, 0.95, 1.65),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 0.52, 0.08);
  hitTarget.userData.sculkMobId = id;
  group.add(hitTarget);

  return { group, bodyPivot, headPivot, legs, coreMat, hitTarget };
}

/**
 * New Sculk Mob 5: Sculk Titan (towering Deep Dark Ancient City guardian with reinforced slate armor & glowing core)
 */
export interface SculkTitanRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  hitTarget: THREE.Mesh;
}

export function createSculkTitanMesh(id = 'sculk-titan'): SculkTitanRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.96;
  group.add(bodyPivot);

  const slateMat = new THREE.MeshStandardMaterial({ color: 0x0f1923, roughness: 0.62, metalness: 0.24 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x103542, roughness: 0.38, metalness: 0.34 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.8,
    roughness: 0.16,
  });

  const waist = new THREE.Mesh(boxGeo(0.9, 0.46, 0.58), slateMat);
  waist.position.y = 0.24;
  const chest = new THREE.Mesh(boxGeo(1.42, 1.02, 0.82), armorMat);
  chest.position.y = 0.96;
  chest.castShadow = true;
  const heart = new THREE.Mesh(boxGeo(0.52, 0.52, 0.1), coreMat);
  heart.position.set(0, 0.96, -0.42);
  bodyPivot.add(waist, chest, heart);

  for (const sx of [-1, 1]) {
    const pauldron = new THREE.Mesh(boxGeo(0.56, 0.48, 0.88), slateMat);
    pauldron.position.set(sx * 0.84, 1.24, 0);
    const spike = new THREE.Mesh(coneGeo(0.11, 0.46, 4), coreMat);
    spike.position.set(sx * 0.88, 1.66, 0);
    spike.rotation.z = -sx * 0.24;
    const rib = new THREE.Mesh(boxGeo(0.24, 0.08, 0.86), boneMat);
    rib.position.set(sx * 0.42, 0.84, 0);
    bodyPivot.add(pauldron, spike, rib);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.5, -0.04);
  const head = new THREE.Mesh(boxGeo(0.68, 0.64, 0.64), armorMat);
  head.position.y = 0.32;
  const visor = new THREE.Mesh(boxGeo(0.52, 0.14, 0.06), coreMat);
  visor.position.set(0, 0.34, -0.33);
  const jaw = new THREE.Mesh(boxGeo(0.58, 0.18, 0.58), boneMat);
  jaw.position.set(0, 0.08, -0.04);
  headPivot.add(head, visor, jaw);

  for (const sx of [-1, 1]) {
    const crest = new THREE.Mesh(boxGeo(0.28, 0.46, 0.16), coreMat);
    crest.position.set(sx * 0.46, 0.52, 0);
    crest.rotation.z = -sx * 0.36;
    const horn = new THREE.Mesh(coneGeo(0.09, 0.42, 4), boneMat);
    horn.position.set(sx * 0.28, 0.82, -0.1);
    horn.rotation.x = -0.35;
    headPivot.add(crest, horn);
  }
  bodyPivot.add(headPivot);

  const armGeo = new THREE.BoxGeometry(0.42, 1.44, 0.42);
  armGeo.translate(0, -0.66, 0);
  const leftArm = new THREE.Mesh(armGeo, slateMat);
  leftArm.position.set(-0.96, 1.28, 0);
  const rightArm = new THREE.Mesh(armGeo, slateMat);
  rightArm.position.set(0.96, 1.28, 0);
  for (const arm of [leftArm, rightArm]) {
    const gauntlet = new THREE.Mesh(boxGeo(0.48, 0.36, 0.48), armorMat);
    gauntlet.position.set(0, -1.24, -0.02);
    const rune = new THREE.Mesh(boxGeo(0.49, 0.12, 0.49), coreMat);
    rune.position.set(0, -0.84, 0);
    arm.add(gauntlet, rune);
  }
  bodyPivot.add(leftArm, rightArm);

  const legGeo = new THREE.BoxGeometry(0.44, 0.96, 0.44);
  legGeo.translate(0, -0.48, 0);
  const leftLeg = new THREE.Mesh(legGeo, slateMat);
  leftLeg.position.set(-0.34, 0, 0);
  const rightLeg = new THREE.Mesh(legGeo, slateMat);
  rightLeg.position.set(0.34, 0, 0);
  bodyPivot.add(leftLeg, rightLeg);

  const hitTarget = new THREE.Mesh(
    boxGeo(1.85, 3.1, 1.35),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 1.55, 0);
  hitTarget.userData.sculkMobId = id;
  group.add(hitTarget);

  return { group, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg, coreMat, hitTarget };
}

/**
 * Aether Creature 1: Aether Moa (graceful cobalt & ivory flightless sky-bird on Upper Islands, facing local -Z)
 */
export interface AetherMoaRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
}

export function createAetherMoaMesh(): AetherMoaRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.78;
  group.add(bodyPivot);

  const featherMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.58 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.52 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

  const torso = new THREE.Mesh(boxGeo(0.62, 0.56, 0.94), featherMat);
  torso.position.set(0, 0.14, 0);
  torso.castShadow = true;
  const chest = new THREE.Mesh(boxGeo(0.54, 0.34, 0.44), ivoryMat);
  chest.position.set(0, 0.08, -0.32);
  const tailPlume = new THREE.Mesh(boxGeo(0.42, 0.14, 0.48), trimMat);
  tailPlume.position.set(0, 0.28, 0.56);
  tailPlume.rotation.x = 0.32;
  bodyPivot.add(torso, chest, tailPlume);

  const wingGeo = boxGeo(0.1, 0.34, 0.56);
  const leftWing = new THREE.Mesh(wingGeo, trimMat);
  leftWing.position.set(-0.36, 0.18, 0.04);
  const rightWing = new THREE.Mesh(wingGeo, trimMat);
  rightWing.position.set(0.36, 0.18, 0.04);
  bodyPivot.add(leftWing, rightWing);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.34, -0.4);
  const neck = new THREE.Mesh(boxGeo(0.22, 0.64, 0.22), featherMat);
  neck.position.set(0, 0.3, -0.06);
  const head = new THREE.Mesh(boxGeo(0.34, 0.3, 0.36), trimMat);
  head.position.set(0, 0.66, -0.14);
  const beak = new THREE.Mesh(boxGeo(0.14, 0.1, 0.24), beakMat);
  beak.position.set(0, 0.6, -0.38);
  const crest = new THREE.Mesh(boxGeo(0.08, 0.18, 0.24), ivoryMat);
  crest.position.set(0, 0.86, -0.04);
  headPivot.add(neck, head, beak, crest);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(boxGeo(0.04, 0.08, 0.08), eyeMat);
    eye.position.set(sx * 0.18, 0.68, -0.2);
    headPivot.add(eye);
  }
  bodyPivot.add(headPivot);

  const legGeo = new THREE.BoxGeometry(0.14, 0.78, 0.14);
  legGeo.translate(0, -0.39, 0);
  const leftLeg = new THREE.Mesh(legGeo, beakMat);
  leftLeg.position.set(-0.2, 0, 0.02);
  const rightLeg = new THREE.Mesh(legGeo, beakMat);
  rightLeg.position.set(0.2, 0, 0.02);
  for (const leg of [leftLeg, rightLeg]) {
    const foot = new THREE.Mesh(boxGeo(0.24, 0.06, 0.28), beakMat);
    foot.position.set(0, -0.75, -0.06);
    leg.add(foot);
  }
  bodyPivot.add(leftLeg, rightLeg);

  return { group, bodyPivot, headPivot, leftWing, rightWing, leftLeg, rightLeg };
}

/**
 * Aether Creature 2: Sky Ray (luminous sky-whale/manta gliding effortlessly between Upper Islands, facing local -Z)
 */
export interface SkyRayRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  tailPivot: THREE.Group;
}

export function createSkyRayMesh(): SkyRayRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.65;
  group.add(bodyPivot);

  const skyMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.32,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

  const body = new THREE.Mesh(boxGeo(0.76, 0.24, 1.32), skyMat);
  body.castShadow = true;
  const belly = new THREE.Mesh(boxGeo(0.66, 0.1, 1.15), bellyMat);
  belly.position.y = -0.12;
  const crest = new THREE.Mesh(boxGeo(0.22, 0.1, 0.85), trimMat);
  crest.position.y = 0.14;
  bodyPivot.add(body, belly, crest);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.02, -0.66);
  const snout = new THREE.Mesh(boxGeo(0.62, 0.2, 0.34), skyMat);
  snout.position.set(0, 0, -0.14);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(boxGeo(0.06, 0.08, 0.09), eyeMat);
    eye.position.set(sx * 0.31, 0.04, -0.14);
    const finTip = new THREE.Mesh(boxGeo(0.14, 0.06, 0.24), trimMat);
    finTip.position.set(sx * 0.28, -0.02, -0.32);
    headPivot.add(eye, finTip);
  }
  headPivot.add(snout);
  bodyPivot.add(headPivot);

  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.36, 0.02, 0);
  const lwMain = new THREE.Mesh(boxGeo(1.05, 0.08, 0.92), skyMat);
  lwMain.position.set(-0.52, 0, 0.04);
  const lwTrim = new THREE.Mesh(boxGeo(0.22, 0.07, 0.72), trimMat);
  lwTrim.position.set(-1.1, 0, 0.12);
  leftWingPivot.add(lwMain, lwTrim);
  bodyPivot.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.36, 0.02, 0);
  const rwMain = new THREE.Mesh(boxGeo(1.05, 0.08, 0.92), skyMat);
  rwMain.position.set(0.52, 0, 0.04);
  const rwTrim = new THREE.Mesh(boxGeo(0.22, 0.07, 0.72), trimMat);
  rwTrim.position.set(1.1, 0, 0.12);
  rightWingPivot.add(rwMain, rwTrim);
  bodyPivot.add(rightWingPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 0.66);
  const tail1 = new THREE.Mesh(boxGeo(0.12, 0.08, 0.85), skyMat);
  tail1.position.set(0, 0, 0.42);
  const tailStar = new THREE.Mesh(boxGeo(0.22, 0.06, 0.26), trimMat);
  tailStar.position.set(0, 0, 0.92);
  tailPivot.add(tail1, tailStar);
  bodyPivot.add(tailPivot);

  return { group, bodyPivot, headPivot, leftWingPivot, rightWingPivot, tailPivot };
}

function createFoxMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.45;
  group.add(bodyPivot);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.78 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 });

  const body = new THREE.Mesh(boxGeo(0.44, 0.38, 0.86), furMat);
  body.position.set(0, 0.08, 0);
  body.castShadow = true;
  const chest = new THREE.Mesh(boxGeo(0.46, 0.2, 0.24), creamMat);
  chest.position.set(0, 0.02, -0.32);
  const tail = new THREE.Mesh(boxGeo(0.24, 0.24, 0.56), furMat);
  tail.position.set(0, 0.16, 0.62);
  tail.rotation.x = 0.28;
  const tailTip = new THREE.Mesh(boxGeo(0.25, 0.25, 0.2), creamMat);
  tailTip.position.set(0, 0, 0.24);
  tail.add(tailTip);
  bodyPivot.add(body, chest, tail);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.18, -0.44);
  const head = new THREE.Mesh(boxGeo(0.46, 0.36, 0.4), furMat);
  head.position.set(0, 0.05, -0.16);
  const snout = new THREE.Mesh(boxGeo(0.22, 0.16, 0.22), creamMat);
  snout.position.set(0, -0.04, -0.42);
  const nose = new THREE.Mesh(boxGeo(0.08, 0.06, 0.05), darkMat);
  nose.position.set(0, -0.01, -0.53);
  const eL = new THREE.Mesh(coneGeo(0.09, 0.18, 4), darkMat);
  eL.position.set(-0.15, 0.3, -0.12);
  const eR = new THREE.Mesh(coneGeo(0.09, 0.18, 4), darkMat);
  eR.position.set(0.15, 0.3, -0.12);
  const eyeL = new THREE.Mesh(boxGeo(0.06, 0.06, 0.04), darkMat);
  eyeL.position.set(-0.13, 0.07, -0.36);
  const eyeR = new THREE.Mesh(boxGeo(0.06, 0.06, 0.04), darkMat);
  eyeR.position.set(0.13, 0.07, -0.36);
  headPivot.add(head, snout, nose, eL, eR, eyeL, eyeR);
  bodyPivot.add(headPivot);

  const legGeo = new THREE.BoxGeometry(0.14, 0.42, 0.14);
  legGeo.translate(0, -0.21, 0);
  const fl = new THREE.Mesh(legGeo, darkMat);
  fl.position.set(-0.14, -0.04, -0.28);
  const fr = new THREE.Mesh(legGeo, darkMat);
  fr.position.set(0.14, -0.04, -0.28);
  const bl = new THREE.Mesh(legGeo, darkMat);
  bl.position.set(-0.14, -0.04, 0.28);
  const br = new THREE.Mesh(legGeo, darkMat);
  br.position.set(0.14, -0.04, 0.28);
  bodyPivot.add(fl, fr, bl, br);

  return { group, bodyPivot, headPivot, leftArm: fl, rightArm: fr, leftLeg: bl, rightLeg: br };
}

function createPolarBearMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.62;
  group.add(bodyPivot);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });

  const backBody = new THREE.Mesh(boxGeo(0.88, 0.72, 0.82), furMat);
  backBody.position.set(0, 0.16, 0.22);
  backBody.castShadow = true;
  const frontBody = new THREE.Mesh(boxGeo(0.76, 0.66, 0.62), shadeMat);
  frontBody.position.set(0, 0.14, -0.44);
  const tail = new THREE.Mesh(boxGeo(0.22, 0.2, 0.18), furMat);
  tail.position.set(0, 0.24, 0.66);
  bodyPivot.add(backBody, frontBody, tail);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.22, -0.74);
  const head = new THREE.Mesh(boxGeo(0.56, 0.5, 0.52), furMat);
  head.position.set(0, 0.06, -0.2);
  const snout = new THREE.Mesh(boxGeo(0.32, 0.22, 0.24), shadeMat);
  snout.position.set(0, -0.06, -0.52);
  const nose = new THREE.Mesh(boxGeo(0.14, 0.1, 0.06), darkMat);
  nose.position.set(0, -0.01, -0.64);
  const earL = new THREE.Mesh(boxGeo(0.14, 0.14, 0.1), furMat);
  earL.position.set(-0.22, 0.34, -0.14);
  const earR = new THREE.Mesh(boxGeo(0.14, 0.14, 0.1), furMat);
  earR.position.set(0.22, 0.34, -0.14);
  const eyeL = new THREE.Mesh(boxGeo(0.08, 0.08, 0.04), darkMat);
  eyeL.position.set(-0.16, 0.1, -0.46);
  const eyeR = new THREE.Mesh(boxGeo(0.08, 0.08, 0.04), darkMat);
  eyeR.position.set(0.16, 0.1, -0.46);
  headPivot.add(head, snout, nose, earL, earR, eyeL, eyeR);
  bodyPivot.add(headPivot);

  const legGeo = new THREE.BoxGeometry(0.26, 0.6, 0.28);
  legGeo.translate(0, -0.3, 0);
  const fl = new THREE.Mesh(legGeo, furMat);
  fl.position.set(-0.24, -0.04, -0.48);
  const fr = new THREE.Mesh(legGeo, furMat);
  fr.position.set(0.24, -0.04, -0.48);
  const bl = new THREE.Mesh(legGeo, furMat);
  bl.position.set(-0.26, -0.04, 0.36);
  const br = new THREE.Mesh(legGeo, furMat);
  br.position.set(0.26, -0.04, 0.36);
  bodyPivot.add(fl, fr, bl, br);

  return { group, bodyPivot, headPivot, leftArm: fl, rightArm: fr, leftLeg: bl, rightLeg: br };
}

function createPandaMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.52;
  group.add(bodyPivot);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.82 });

  const belly = new THREE.Mesh(boxGeo(0.84, 0.68, 0.98), whiteMat);
  belly.position.set(0, 0.16, 0);
  belly.castShadow = true;
  const shoulderBand = new THREE.Mesh(boxGeo(0.88, 0.7, 0.34), blackMat);
  shoulderBand.position.set(0, 0.16, -0.32);
  const tail = new THREE.Mesh(boxGeo(0.18, 0.18, 0.14), blackMat);
  tail.position.set(0, 0.18, 0.52);
  bodyPivot.add(belly, shoulderBand, tail);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.24, -0.52);
  const head = new THREE.Mesh(boxGeo(0.68, 0.56, 0.54), whiteMat);
  head.position.set(0, 0.08, -0.2);
  const snout = new THREE.Mesh(boxGeo(0.32, 0.2, 0.12), whiteMat);
  snout.position.set(0, -0.06, -0.5);
  const nose = new THREE.Mesh(boxGeo(0.12, 0.08, 0.06), blackMat);
  nose.position.set(0, -0.02, -0.56);
  const earL = new THREE.Mesh(boxGeo(0.18, 0.18, 0.1), blackMat);
  earL.position.set(-0.28, 0.36, -0.14);
  const earR = new THREE.Mesh(boxGeo(0.18, 0.18, 0.1), blackMat);
  earR.position.set(0.28, 0.36, -0.14);
  const patchL = new THREE.Mesh(boxGeo(0.18, 0.16, 0.04), blackMat);
  patchL.position.set(-0.16, 0.1, -0.47);
  const patchR = new THREE.Mesh(boxGeo(0.18, 0.16, 0.04), blackMat);
  patchR.position.set(0.16, 0.1, -0.47);
  const eyeL = new THREE.Mesh(boxGeo(0.06, 0.06, 0.05), whiteMat);
  eyeL.position.set(-0.15, 0.12, -0.48);
  const eyeR = new THREE.Mesh(boxGeo(0.06, 0.06, 0.05), whiteMat);
  eyeR.position.set(0.15, 0.12, -0.48);
  headPivot.add(head, snout, nose, earL, earR, patchL, patchR, eyeL, eyeR);
  bodyPivot.add(headPivot);

  const legGeo = new THREE.BoxGeometry(0.24, 0.5, 0.24);
  legGeo.translate(0, -0.25, 0);
  const fl = new THREE.Mesh(legGeo, blackMat);
  fl.position.set(-0.26, -0.04, -0.34);
  const fr = new THREE.Mesh(legGeo, blackMat);
  fr.position.set(0.26, -0.04, -0.34);
  const bl = new THREE.Mesh(legGeo, blackMat);
  bl.position.set(-0.26, -0.04, 0.32);
  const br = new THREE.Mesh(legGeo, blackMat);
  br.position.set(0.26, -0.04, 0.32);
  bodyPivot.add(fl, fr, bl, br);

  return { group, bodyPivot, headPivot, leftArm: fl, rightArm: fr, leftLeg: bl, rightLeg: br };
}

function createAxolotlMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.35;
  group.add(bodyPivot);

  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.45 });
  const gillMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const body = new THREE.Mesh(boxGeo(0.46, 0.28, 0.88), pinkMat);
  body.position.set(0, 0.06, 0);
  const tail = new THREE.Mesh(boxGeo(0.08, 0.34, 0.72), gillMat);
  tail.position.set(0, 0.08, 0.74);
  const dorsal = new THREE.Mesh(boxGeo(0.06, 0.16, 0.65), gillMat);
  dorsal.position.set(0, 0.24, 0.15);
  bodyPivot.add(body, tail, dorsal);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.1, -0.44);
  const head = new THREE.Mesh(boxGeo(0.54, 0.32, 0.38), pinkMat);
  head.position.set(0, 0.02, -0.18);
  headPivot.add(head);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(boxGeo(0.07, 0.07, 0.04), eyeMat);
    eye.position.set(sx * 0.17, 0.05, -0.37);
    headPivot.add(eye);
    for (let g = -1; g <= 1; g++) {
      const frond = new THREE.Mesh(boxGeo(0.22, 0.07, 0.05), gillMat);
      frond.position.set(sx * 0.36, g * 0.09 + 0.04, -0.14);
      frond.rotation.z = sx * g * 0.28;
      headPivot.add(frond);
    }
  }
  bodyPivot.add(headPivot);

  const legGeo = new THREE.BoxGeometry(0.12, 0.3, 0.12);
  legGeo.translate(0, -0.15, 0);
  const fl = new THREE.Mesh(legGeo, pinkMat);
  fl.position.set(-0.22, -0.02, -0.26);
  const fr = new THREE.Mesh(legGeo, pinkMat);
  fr.position.set(0.22, -0.02, -0.26);
  const bl = new THREE.Mesh(legGeo, pinkMat);
  bl.position.set(-0.22, -0.02, 0.28);
  const br = new THREE.Mesh(legGeo, pinkMat);
  br.position.set(0.22, -0.02, 0.28);
  bodyPivot.add(fl, fr, bl, br);

  return { group, bodyPivot, headPivot, leftArm: fl, rightArm: fr, leftLeg: bl, rightLeg: br };
}

function createEndermanMorphMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.2;
  group.add(bodyPivot);

  const blackMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.78 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0xd946ef,
    emissiveIntensity: 1.5,
  });

  const torso = new THREE.Mesh(boxGeo(0.5, 0.78, 0.26), blackMat);
  torso.position.y = 0.39;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.78, 0);
  const head = new THREE.Mesh(boxGeo(0.5, 0.5, 0.5), blackMat);
  head.position.y = 0.25;
  const eyeL = new THREE.Mesh(boxGeo(0.14, 0.06, 0.04), eyeMat);
  eyeL.position.set(-0.13, 0.24, -0.255);
  const eyeR = new THREE.Mesh(boxGeo(0.14, 0.06, 0.04), eyeMat);
  eyeR.position.set(0.13, 0.24, -0.255);
  headPivot.add(head, eyeL, eyeR);
  bodyPivot.add(headPivot);

  const armGeo = new THREE.BoxGeometry(0.13, 1.35, 0.13);
  armGeo.translate(0, -0.62, 0);
  const leftArm = new THREE.Mesh(armGeo, blackMat);
  leftArm.position.set(-0.33, 0.72, 0);
  const rightArm = new THREE.Mesh(armGeo, blackMat);
  rightArm.position.set(0.33, 0.72, 0);
  bodyPivot.add(leftArm, rightArm);

  const legGeo = new THREE.BoxGeometry(0.14, 1.2, 0.14);
  legGeo.translate(0, -0.6, 0);
  const leftLeg = new THREE.Mesh(legGeo, blackMat);
  leftLeg.position.set(-0.13, 0, 0);
  const rightLeg = new THREE.Mesh(legGeo, blackMat);
  rightLeg.position.set(0.13, 0, 0);
  bodyPivot.add(leftLeg, rightLeg);

  return { group, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg };
}

function createSkeletonMorphMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.88;
  group.add(bodyPivot);

  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.75 });

  const spine = new THREE.Mesh(boxGeo(0.14, 0.72, 0.14), boneMat);
  spine.position.y = 0.36;
  const pelvis = new THREE.Mesh(boxGeo(0.46, 0.14, 0.22), boneMat);
  pelvis.position.y = 0.04;
  bodyPivot.add(spine, pelvis);
  for (const ry of [0.24, 0.4, 0.56]) {
    const rib = new THREE.Mesh(boxGeo(0.48, 0.08, 0.24), boneMat);
    rib.position.y = ry;
    bodyPivot.add(rib);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.72, 0);
  const skull = new THREE.Mesh(boxGeo(0.5, 0.5, 0.5), boneMat);
  skull.position.y = 0.25;
  const eyeL = new THREE.Mesh(boxGeo(0.11, 0.11, 0.04), darkMat);
  eyeL.position.set(-0.12, 0.27, -0.255);
  const eyeR = new THREE.Mesh(boxGeo(0.11, 0.11, 0.04), darkMat);
  eyeR.position.set(0.12, 0.27, -0.255);
  const mouth = new THREE.Mesh(boxGeo(0.24, 0.07, 0.04), darkMat);
  mouth.position.set(0, 0.1, -0.255);
  headPivot.add(skull, eyeL, eyeR, mouth);
  bodyPivot.add(headPivot);

  const limbGeo = new THREE.BoxGeometry(0.13, 0.78, 0.13);
  limbGeo.translate(0, -0.36, 0);
  const leftArm = new THREE.Mesh(limbGeo, boneMat);
  leftArm.position.set(-0.33, 0.64, 0);
  const rightArm = new THREE.Mesh(limbGeo, boneMat);
  rightArm.position.set(0.33, 0.64, 0);
  const leftLeg = new THREE.Mesh(limbGeo, boneMat);
  leftLeg.position.set(-0.14, 0, 0);
  const rightLeg = new THREE.Mesh(limbGeo, boneMat);
  rightLeg.position.set(0.14, 0, 0);
  bodyPivot.add(leftArm, rightArm, leftLeg, rightLeg);

  return { group, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg };
}

function createBeeMorphMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.85;
  group.add(bodyPivot);

  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.58 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.74,
    side: THREE.DoubleSide,
  });

  const body = new THREE.Mesh(boxGeo(0.62, 0.58, 0.84), yellowMat);
  body.castShadow = true;
  const stripe1 = new THREE.Mesh(boxGeo(0.64, 0.6, 0.16), darkMat);
  stripe1.position.z = -0.14;
  const stripe2 = new THREE.Mesh(boxGeo(0.64, 0.6, 0.16), darkMat);
  stripe2.position.z = 0.18;
  const stinger = new THREE.Mesh(coneGeo(0.08, 0.22, 4), darkMat);
  stinger.rotation.x = Math.PI / 2;
  stinger.position.set(0, -0.04, 0.52);
  bodyPivot.add(body, stripe1, stripe2, stinger);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.05, -0.42);
  const face = new THREE.Mesh(boxGeo(0.56, 0.5, 0.14), yellowMat);
  face.position.z = -0.06;
  const eyeL = new THREE.Mesh(boxGeo(0.13, 0.16, 0.06), eyeMat);
  eyeL.position.set(-0.18, 0.06, -0.14);
  const eyeR = new THREE.Mesh(boxGeo(0.13, 0.16, 0.06), eyeMat);
  eyeR.position.set(0.18, 0.06, -0.14);
  const antL = new THREE.Mesh(boxGeo(0.05, 0.05, 0.24), darkMat);
  antL.position.set(-0.14, 0.26, -0.18);
  const antR = new THREE.Mesh(boxGeo(0.05, 0.05, 0.24), darkMat);
  antR.position.set(0.14, 0.26, -0.18);
  headPivot.add(face, eyeL, eyeR, antL, antR);
  bodyPivot.add(headPivot);

  const wingGeo = boxGeo(0.56, 0.04, 0.36);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-0.46, 0.34, 0.04);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.46, 0.34, 0.04);
  bodyPivot.add(leftWing, rightWing);

  return {
    group,
    bodyPivot,
    headPivot,
    leftArm: leftWing,
    rightArm: rightWing,
    leftLeg: new THREE.Object3D(),
    rightLeg: new THREE.Object3D(),
  };
}

/**
 * Builds either a Humanoid Avatar (with layered outfit, belt, boots, hands, Arm Style & Accessories)
 * OR 29 Detailed Creature Morphs — all supporting independent Head Look!
 */
export function createPlayerAvatar(skin: SkinConfig = DEFAULT_SKIN, nameTag?: string): PlayerAvatarRig {
  const morph = skin.morph || 'humanoid';

  if (morph !== 'humanoid') {
    const group = new THREE.Group();
    const bodyPivot = new THREE.Group();
    group.add(bodyPivot);

    if (morph === 'dinosaur' || morph === 'raptor') {
      const dino = createDinosaurMesh(morph === 'raptor' ? 'raptor' : 'trex');
      if (morph === 'raptor') dino.group.scale.setScalar(0.84);
      bodyPivot.add(dino.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: dino.headPivot,
        leftArm: dino.leftArm,
        rightArm: dino.rightArm,
        leftLeg: dino.leftLeg,
        rightLeg: dino.rightLeg,
      };
    }

    if (morph === 'bird') {
      const bird = createBirdMesh('eagle');
      bird.group.position.y = 0.85;
      bird.group.scale.setScalar(1.35);
      bodyPivot.add(bird.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: bird.headPivot,
        leftArm: bird.leftWingPivot,
        rightArm: bird.rightWingPivot,
        leftLeg: new THREE.Object3D(),
        rightLeg: new THREE.Object3D(),
      };
    }

    if (morph === 'dragon') {
      const dragon = createDragonMesh();
      dragon.group.rotation.y = Math.PI;
      dragon.group.position.y = 1.05;
      dragon.group.scale.setScalar(0.62);
      bodyPivot.add(dragon.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: dragon.headPivot,
        leftArm: dragon.leftWingPivot,
        rightArm: dragon.rightWingPivot,
        leftLeg: new THREE.Object3D(),
        rightLeg: new THREE.Object3D(),
      };
    }

    if (morph === 'shark') {
      const shark = createSharkMesh('player-morph', 'great_white', true);
      shark.group.position.y = 0.65;
      shark.group.scale.setScalar(0.75);
      bodyPivot.add(shark.group);
      const dummyHead = new THREE.Group();
      bodyPivot.add(dummyHead);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: dummyHead,
        leftArm: shark.tailPivot,
        rightArm: shark.jawPivot,
        leftLeg: new THREE.Object3D(),
        rightLeg: new THREE.Object3D(),
      };
    }

    if (morph === 'dolphin') {
      const dolphin = createDolphinMesh();
      bodyPivot.add(dolphin.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: dolphin.headPivot,
        leftArm: dolphin.tailPivot,
        rightArm: new THREE.Object3D(),
        leftLeg: new THREE.Object3D(),
        rightLeg: new THREE.Object3D(),
      };
    }

    if (morph === 'fish' || morph === 'carp') {
      const fish = createFishMesh(morph === 'carp' ? 'carp' : 'clownfish');
      fish.group.rotation.y = Math.PI;
      fish.group.position.y = 0.75;
      fish.group.scale.setScalar(morph === 'carp' ? 1.75 : 1.65);
      bodyPivot.add(fish.group);
      const dummyHead = new THREE.Group();
      bodyPivot.add(dummyHead);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: dummyHead,
        leftArm: fish.tailPivot,
        rightArm: new THREE.Object3D(),
        leftLeg: new THREE.Object3D(),
        rightLeg: new THREE.Object3D(),
      };
    }

    if (morph === 'octopus') {
      const octo = createOctopusMesh();
      bodyPivot.add(octo.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: octo.headPivot,
        leftArm: octo.tentacles[0],
        rightArm: octo.tentacles[4],
        leftLeg: octo.tentacles[2],
        rightLeg: octo.tentacles[6],
      };
    }

    if (morph === 'turtle') {
      const turtle = createTurtleMesh();
      turtle.group.scale.setScalar(1.15);
      bodyPivot.add(turtle.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: turtle.headPivot,
        leftArm: turtle.flippers[0],
        rightArm: turtle.flippers[1],
        leftLeg: turtle.flippers[2],
        rightLeg: turtle.flippers[3],
      };
    }

    if (morph === 'frog') {
      const frog = createFrogMesh();
      frog.group.scale.setScalar(1.25);
      bodyPivot.add(frog.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: frog.headPivot,
        leftArm: frog.legs[0],
        rightArm: frog.legs[1],
        leftLeg: frog.legs[2],
        rightLeg: frog.legs[3],
      };
    }

    if (morph === 'crab') {
      const crab = createCrabMesh();
      crab.group.scale.setScalar(1.2);
      bodyPivot.add(crab.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: crab.headPivot,
        leftArm: crab.claws[0],
        rightArm: crab.claws[1],
        leftLeg: new THREE.Object3D(),
        rightLeg: new THREE.Object3D(),
      };
    }

    if (morph === 'penguin') {
      const penguin = createPenguinMesh();
      penguin.group.scale.setScalar(1.2);
      bodyPivot.add(penguin.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: penguin.headPivot,
        leftArm: new THREE.Object3D(),
        rightArm: new THREE.Object3D(),
        leftLeg: penguin.legs[0],
        rightLeg: penguin.legs[1],
      };
    }

    if (morph === 'creeper') {
      const creeper = createCreeperMorphMesh();
      if (nameTag) creeper.group.add(createNameTagSprite(nameTag));
      return creeper;
    }

    if (morph === 'golem') {
      const golem = createGolemMorphMesh();
      if (nameTag) golem.group.add(createNameTagSprite(nameTag));
      return golem;
    }

    if (morph === 'fox') {
      const fox = createFoxMesh();
      if (nameTag) fox.group.add(createNameTagSprite(nameTag));
      return fox;
    }

    if (morph === 'polar_bear') {
      const bear = createPolarBearMesh();
      if (nameTag) bear.group.add(createNameTagSprite(nameTag));
      return bear;
    }

    if (morph === 'panda') {
      const panda = createPandaMesh();
      if (nameTag) panda.group.add(createNameTagSprite(nameTag));
      return panda;
    }

    if (morph === 'axolotl') {
      const axolotl = createAxolotlMesh();
      if (nameTag) axolotl.group.add(createNameTagSprite(nameTag));
      return axolotl;
    }

    if (morph === 'enderman') {
      const ender = createEndermanMorphMesh();
      if (nameTag) ender.group.add(createNameTagSprite(nameTag));
      return ender;
    }

    if (morph === 'skeleton') {
      const skel = createSkeletonMorphMesh();
      if (nameTag) skel.group.add(createNameTagSprite(nameTag));
      return skel;
    }

    if (morph === 'bee') {
      const bee = createBeeMorphMesh();
      if (nameTag) bee.group.add(createNameTagSprite(nameTag));
      return bee;
    }

    if (morph === 'warden') {
      const warden = createWardenMesh('player-warden');
      warden.group.scale.setScalar(0.82);
      bodyPivot.add(warden.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: warden.headPivot,
        leftArm: warden.leftArm,
        rightArm: warden.rightArm,
        leftLeg: warden.leftLeg,
        rightLeg: warden.rightLeg,
      };
    }

    if (morph === 'stalker') {
      const stalker = createCaveStalkerMesh('player-stalker');
      stalker.group.scale.setScalar(0.96);
      bodyPivot.add(stalker.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: stalker.headPivot,
        leftArm: stalker.leftArm,
        rightArm: stalker.rightArm,
        leftLeg: stalker.leftLeg,
        rightLeg: stalker.rightLeg,
      };
    }

    if (morph === 'sculk_hound') {
      const hound = createSculkHoundMesh('player-sculk-hound');
      bodyPivot.add(hound.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: hound.headPivot,
        leftArm: hound.legs[0],
        rightArm: hound.legs[1],
        leftLeg: hound.legs[2],
        rightLeg: hound.legs[3],
      };
    }

    if (morph === 'sculk_wraith') {
      const wraith = createSculkWraithMesh('player-sculk-wraith');
      bodyPivot.add(wraith.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: wraith.headPivot,
        leftArm: wraith.leftArm,
        rightArm: wraith.rightArm,
        leftLeg: new THREE.Object3D(),
        rightLeg: new THREE.Object3D(),
      };
    }

    if (morph === 'sculk_brute') {
      const brute = createSculkBruteMesh('player-sculk-brute');
      brute.group.scale.setScalar(0.86);
      bodyPivot.add(brute.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: brute.headPivot,
        leftArm: brute.leftArm,
        rightArm: brute.rightArm,
        leftLeg: brute.leftLeg,
        rightLeg: brute.rightLeg,
      };
    }

    if (morph === 'sculk_lurker') {
      const lurker = createSculkLurkerMesh('player-sculk-lurker');
      bodyPivot.add(lurker.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: lurker.headPivot,
        leftArm: lurker.legs[0],
        rightArm: lurker.legs[1],
        leftLeg: lurker.legs[2],
        rightLeg: lurker.legs[3],
      };
    }

    if (morph === 'sculk_titan') {
      const titan = createSculkTitanMesh('player-sculk-titan');
      titan.group.scale.setScalar(0.76);
      bodyPivot.add(titan.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: titan.headPivot,
        leftArm: titan.leftArm,
        rightArm: titan.rightArm,
        leftLeg: titan.leftLeg,
        rightLeg: titan.rightLeg,
      };
    }

    if (morph === 'aether_moa') {
      const moa = createAetherMoaMesh();
      bodyPivot.add(moa.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: moa.headPivot,
        leftArm: moa.leftWing,
        rightArm: moa.rightWing,
        leftLeg: moa.leftLeg,
        rightLeg: moa.rightLeg,
      };
    }

    if (morph === 'sky_ray') {
      const ray = createSkyRayMesh();
      bodyPivot.add(ray.group);
      if (nameTag) group.add(createNameTagSprite(nameTag));
      return {
        group,
        bodyPivot,
        headPivot: ray.headPivot,
        leftArm: ray.leftWingPivot,
        rightArm: ray.rightWingPivot,
        leftLeg: ray.tailPivot,
        rightLeg: new THREE.Object3D(),
      };
    }

    // Quadruped animal morph: wolf, cow, pig, sheep
    const animal = createLandAnimalMesh(morph);
    bodyPivot.add(animal.group);
    if (nameTag) group.add(createNameTagSprite(nameTag));
    return {
      group,
      bodyPivot,
      headPivot: animal.headPivot,
      leftArm: animal.legs[0],
      rightArm: animal.legs[1],
      leftLeg: animal.legs[2],
      rightLeg: animal.legs[3],
    };
  }

  // Detailed Multi-Layered Humanoid Avatar
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.9, 0);
  group.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: skin.skinTone || '#d9a77e', roughness: 0.68 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: skin.shirtColor || '#06b6d4', roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: skin.pantsColor || '#3b4d8f', roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: skin.hairColor || '#4a2e18', roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.1 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.5 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.25 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const armMat = new THREE.MeshStandardMaterial({
    color: skin.armColor || skin.skinTone || '#d9a77e',
    roughness: skin.armStyle === 'armored' ? 0.32 : skin.armStyle === 'crystal' ? 0.18 : 0.7,
    metalness: skin.armStyle === 'armored' ? 0.68 : 0.05,
    emissive: skin.armStyle === 'crystal' ? skin.armColor || '#a855f7' : '#000000',
    emissiveIntensity: skin.armStyle === 'crystal' ? 0.35 : 0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: skin.eyeColor || '#1e3a8a',
    emissive: skin.preset === 'enderman' ? skin.eyeColor : '#000000',
    emissiveIntensity: skin.preset === 'enderman' ? 0.95 : 0,
    roughness: 0.2,
  });

  // Detailed Head Pivot (Sclera + Iris Eyes, Eyebrows, Nose, Ears, Layered Hair)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.6, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(boxGeo(0.5, 0.5, 0.5), skinMat);
  head.position.set(0, 0.25, 0);
  head.castShadow = true;
  headPivot.add(head);

  const hairTop = new THREE.Mesh(boxGeo(0.54, 0.14, 0.54), hairMat);
  hairTop.position.set(0, 0.21, 0);
  const hairBack = new THREE.Mesh(boxGeo(0.54, 0.34, 0.11), hairMat);
  hairBack.position.set(0, 0.02, 0.22);
  const hairBangL = new THREE.Mesh(boxGeo(0.12, 0.09, 0.06), hairMat);
  hairBangL.position.set(-0.18, 0.14, -0.24);
  const hairBangR = new THREE.Mesh(boxGeo(0.12, 0.09, 0.06), hairMat);
  hairBangR.position.set(0.18, 0.14, -0.24);
  const earL = new THREE.Mesh(boxGeo(0.05, 0.12, 0.09), skinMat);
  earL.position.set(-0.26, 0, 0.02);
  const earR = new THREE.Mesh(boxGeo(0.05, 0.12, 0.09), skinMat);
  earR.position.set(0.26, 0, 0.02);
  head.add(hairTop, hairBack, hairBangL, hairBangR, earL, earR);

  // Detailed Sclera + Iris + Eyebrows + Nose
  const lSclera = new THREE.Mesh(boxGeo(0.12, 0.075, 0.025), scleraMat);
  lSclera.position.set(-0.11, 0.02, -0.248);
  const rSclera = new THREE.Mesh(boxGeo(0.12, 0.075, 0.025), scleraMat);
  rSclera.position.set(0.11, 0.02, -0.248);
  const lEye = new THREE.Mesh(boxGeo(0.07, 0.065, 0.03), eyeMat);
  lEye.position.set(-0.1, 0.02, -0.252);
  const rEye = new THREE.Mesh(boxGeo(0.07, 0.065, 0.03), eyeMat);
  rEye.position.set(0.1, 0.02, -0.252);
  const lBrow = new THREE.Mesh(boxGeo(0.12, 0.03, 0.03), hairMat);
  lBrow.position.set(-0.11, 0.085, -0.252);
  const rBrow = new THREE.Mesh(boxGeo(0.12, 0.03, 0.03), hairMat);
  rBrow.position.set(0.11, 0.085, -0.252);
  const nose = new THREE.Mesh(boxGeo(0.06, 0.06, 0.04), skinMat);
  nose.position.set(0, -0.04, -0.26);
  head.add(lSclera, rSclera, lEye, rEye, lBrow, rBrow, nose);

  if (skin.preset === 'creeper') {
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
    const m1 = new THREE.Mesh(boxGeo(0.16, 0.1, 0.035), mouthMat);
    m1.position.set(0, -0.09, -0.254);
    const m2 = new THREE.Mesh(boxGeo(0.24, 0.08, 0.035), mouthMat);
    m2.position.set(0, -0.15, -0.254);
    head.add(m1, m2);
  } else if (skin.preset === 'knight') {
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.68, roughness: 0.24 });
    const helm = new THREE.Mesh(boxGeo(0.55, 0.22, 0.55), visorMat);
    helm.position.set(0, 0.18, 0);
    const crest = new THREE.Mesh(boxGeo(0.1, 0.12, 0.42), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));
    crest.position.set(0, 0.3, 0.04);
    head.add(helm, crest);
  }

  if (skin.accessory === 'crown') {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.2 });
    const band = new THREE.Mesh(boxGeo(0.55, 0.1, 0.55), goldMat);
    band.position.set(0, 0.3, 0);
    const p1 = new THREE.Mesh(boxGeo(0.1, 0.14, 0.1), goldMat);
    p1.position.set(0, 0.4, -0.22);
    const p2 = new THREE.Mesh(boxGeo(0.1, 0.12, 0.1), goldMat);
    p2.position.set(-0.2, 0.39, -0.22);
    const p3 = new THREE.Mesh(boxGeo(0.1, 0.12, 0.1), goldMat);
    p3.position.set(0.2, 0.39, -0.22);
    head.add(band, p1, p2, p3);
  } else if (skin.accessory === 'horns') {
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const lh = new THREE.Mesh(coneGeo(0.06, 0.3, 4), hornMat);
    lh.position.set(-0.26, 0.36, -0.05);
    lh.rotation.z = 0.35;
    const rh = new THREE.Mesh(coneGeo(0.06, 0.3, 4), hornMat);
    rh.position.set(0.26, 0.36, -0.05);
    rh.rotation.z = -0.35;
    head.add(lh, rh);
  } else if (skin.accessory === 'goggles') {
    const goggleFrame = new THREE.Mesh(
      boxGeo(0.54, 0.16, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.8, roughness: 0.12, metalness: 0.2 }),
    );
    goggleFrame.position.set(0, 0.02, -0.255);
    head.add(goggleFrame);
  }

  // Layered Torso + Collar + Belt + Metallic Buckle
  const torso = new THREE.Mesh(boxGeo(0.5, 0.75, 0.26), shirtMat);
  torso.position.set(0, 0.22, 0);
  torso.castShadow = true;
  const collar = new THREE.Mesh(boxGeo(0.26, 0.08, 0.28), skinMat);
  collar.position.set(0, 0.56, -0.01);
  const belt = new THREE.Mesh(boxGeo(0.53, 0.09, 0.29), beltMat);
  belt.position.set(0, -0.1, 0);
  const buckle = new THREE.Mesh(boxGeo(0.12, 0.1, 0.31), buckleMat);
  buckle.position.set(0, -0.1, 0);
  bodyPivot.add(torso, collar, belt, buckle);

  if (skin.preset === 'knight') {
    const chestArmor = new THREE.Mesh(
      boxGeo(0.54, 0.42, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.28 }),
    );
    chestArmor.position.set(0, 0.36, 0);
    bodyPivot.add(chestArmor);
  } else if (skin.preset === 'shark_diver') {
    const scubaTank = new THREE.Mesh(
      boxGeo(0.26, 0.48, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.35 }),
    );
    scubaTank.position.set(0, 0.26, 0.2);
    bodyPivot.add(scubaTank);
  } else if (skin.preset === 'wizard') {
    const runeClasp = new THREE.Mesh(
      boxGeo(0.14, 0.14, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.75 }),
    );
    runeClasp.position.set(0, 0.42, 0);
    bodyPivot.add(runeClasp);
  } else if (skin.preset === 'clownfish') {
    const stripe = new THREE.Mesh(
      boxGeo(0.52, 0.18, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
    );
    stripe.position.set(0, 0.22, 0);
    bodyPivot.add(stripe);
  }

  if (skin.accessory === 'shark_fin') {
    const finMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 });
    const fin = new THREE.Mesh(boxGeo(0.08, 0.45, 0.32), finMat);
    fin.position.set(0, 0.26, 0.28);
    fin.rotation.x = 0.35;
    bodyPivot.add(fin);
  } else if (skin.accessory === 'wings') {
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.84,
    });
    const lw = new THREE.Mesh(boxGeo(0.64, 0.56, 0.06), wingMat);
    lw.position.set(-0.42, 0.32, 0.22);
    lw.rotation.y = 0.45;
    const rw = new THREE.Mesh(boxGeo(0.64, 0.56, 0.06), wingMat);
    rw.position.set(0.42, 0.32, 0.22);
    rw.rotation.y = -0.45;
    bodyPivot.add(lw, rw);
  }

  // Layered Arms (Sleeve + Cuff + Bracer/Claws)
  const armW = skin.armStyle === 'slim' ? 0.18 : skin.armStyle === 'armored' ? 0.28 : 0.24;
  const armGeo = new THREE.BoxGeometry(armW, 0.72, armW);
  armGeo.translate(0, -0.28, 0);
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-(0.25 + armW * 0.52), 0.52, 0);
  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.25 + armW * 0.52, 0.52, 0);

  for (const arm of [leftArm, rightArm]) {
    const sleeve = new THREE.Mesh(boxGeo(armW + 0.03, 0.26, armW + 0.03), shirtMat);
    sleeve.position.set(0, -0.05, 0);
    const cuff = new THREE.Mesh(boxGeo(armW + 0.03, 0.07, armW + 0.03), beltMat);
    cuff.position.set(0, -0.44, 0);
    arm.add(sleeve, cuff);
    if (skin.armStyle === 'clawed') {
      const clawMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
      const c = new THREE.Mesh(coneGeo(0.05, 0.16, 4), clawMat);
      c.rotation.x = Math.PI;
      c.position.set(0, -0.7, -0.04);
      arm.add(c);
    }
  }
  bodyPivot.add(leftArm, rightArm);

  // Layered Legs + Knee Guards + 2-Part Chunky Boots
  const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
  legGeo.translate(0, -0.34, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.13, -0.15, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.13, -0.15, 0);
  for (const leg of [leftLeg, rightLeg]) {
    const boot = new THREE.Mesh(boxGeo(0.26, 0.2, 0.27), bootMat);
    boot.position.set(0, -0.6, -0.01);
    const sole = new THREE.Mesh(boxGeo(0.27, 0.05, 0.29), beltMat);
    sole.position.set(0, -0.68, -0.015);
    leg.add(boot, sole);
  }
  bodyPivot.add(leftLeg, rightLeg);

  if (nameTag) {
    group.add(createNameTagSprite(nameTag));
  }

  return { group, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg };
}
