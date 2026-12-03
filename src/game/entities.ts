import * as THREE from 'three';
import { DEFAULT_SKIN, type SkinConfig } from './types.ts';

// Shared geometry cache to keep draw/memory overhead super light & smooth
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
  const finColor = species === 'great_white' ? 0x3b4956 : 0x2f3b42;

  const skinMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.38, metalness: 0.08 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.65, metalness: 0.02 });
  const finMat = new THREE.MeshStandardMaterial({ color: finColor, roughness: 0.45, metalness: 0.05 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.12, metalness: 0.2 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });

  const torso = new THREE.Mesh(boxGeo(0.95, 0.78, 1.9), skinMat);
  torso.position.set(0, 0.06, 0);
  torso.castShadow = true;
  root.add(torso);

  const belly = new THREE.Mesh(boxGeo(0.86, 0.26, 1.75), bellyMat);
  belly.position.set(0, -0.34, 0.05);
  root.add(belly);

  const snout = new THREE.Mesh(boxGeo(0.76, 0.42, 0.85), skinMat);
  snout.position.set(0, 0.14, 1.25);
  snout.castShadow = true;
  root.add(snout);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.14, 0.88);
  const lowerJaw = new THREE.Mesh(boxGeo(0.66, 0.22, 0.72), bellyMat);
  lowerJaw.position.set(0, -0.04, 0.34);
  jawPivot.add(lowerJaw);

  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(boxGeo(0.08, 0.1, 0.08), toothMat);
    tooth.position.set(i * 0.12, 0.09, 0.62);
    jawPivot.add(tooth);
  }
  root.add(jawPivot);

  const leftEye = new THREE.Mesh(boxGeo(0.1, 0.12, 0.12), eyeMat);
  leftEye.position.set(0.39, 0.18, 1.22);
  const rightEye = new THREE.Mesh(boxGeo(0.1, 0.12, 0.12), eyeMat);
  rightEye.position.set(-0.39, 0.18, 1.22);
  root.add(leftEye, rightEye);

  const dorsalBase = new THREE.Mesh(boxGeo(0.14, 0.55, 0.52), finMat);
  dorsalBase.position.set(0, 0.65, 0.05);
  dorsalBase.rotation.x = -0.25;
  dorsalBase.castShadow = true;
  const dorsalTip = new THREE.Mesh(boxGeo(0.1, 0.38, 0.28), finMat);
  dorsalTip.position.set(0, 0.98, -0.1);
  dorsalTip.rotation.x = -0.35;
  root.add(dorsalBase, dorsalTip);

  const pecGeo = boxGeo(0.95, 0.1, 0.45);
  const leftPec = new THREE.Mesh(pecGeo, finMat);
  leftPec.position.set(0.82, -0.22, 0.32);
  leftPec.rotation.z = -0.28;
  leftPec.rotation.y = -0.25;
  const rightPec = new THREE.Mesh(pecGeo, finMat);
  rightPec.position.set(-0.82, -0.22, 0.32);
  rightPec.rotation.z = 0.28;
  rightPec.rotation.y = 0.25;
  root.add(leftPec, rightPec);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.02, -0.92);

  const tailStem = new THREE.Mesh(boxGeo(0.54, 0.52, 0.85), skinMat);
  tailStem.position.set(0, 0, -0.4);
  tailPivot.add(tailStem);

  const tailTip = new THREE.Mesh(boxGeo(0.3, 0.36, 0.65), finMat);
  tailTip.position.set(0, 0.02, -1.05);
  tailPivot.add(tailTip);

  const caudalTop = new THREE.Mesh(boxGeo(0.12, 0.78, 0.42), finMat);
  caudalTop.position.set(0, 0.36, -1.42);
  caudalTop.rotation.x = 0.35;
  tailPivot.add(caudalTop);

  const caudalBottom = new THREE.Mesh(boxGeo(0.12, 0.52, 0.32), finMat);
  caudalBottom.position.set(0, -0.24, -1.35);
  caudalBottom.rotation.x = -0.35;
  tailPivot.add(caudalBottom);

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

export type FishVariant = 'clownfish' | 'bluetang' | 'butterfly' | 'puffer';

export interface FishRig {
  group: THREE.Group;
  tailPivot: THREE.Group;
}

export function createFishMesh(variant: FishVariant): FishRig {
  const group = new THREE.Group();

  const palette: Record<FishVariant, { body: number; accent: number; fin: number }> = {
    clownfish: { body: 0xf97316, accent: 0xffffff, fin: 0x1e293b },
    bluetang: { body: 0x2563eb, accent: 0x1e293b, fin: 0xfacc15 },
    butterfly: { body: 0xfacc15, accent: 0x0f172a, fin: 0xfef08a },
    puffer: { body: 0xeab308, accent: 0xfef9c3, fin: 0xca8a04 },
  };
  const colors = palette[variant];

  const bodyMat = new THREE.MeshStandardMaterial({ color: colors.body, roughness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: colors.accent, roughness: 0.55 });
  const finMat = new THREE.MeshStandardMaterial({ color: colors.fin, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2 });

  const isPuffer = variant === 'puffer';
  const body = new THREE.Mesh(
    boxGeo(isPuffer ? 0.36 : 0.22, isPuffer ? 0.36 : 0.28, isPuffer ? 0.38 : 0.46),
    bodyMat,
  );
  group.add(body);

  const stripe = new THREE.Mesh(
    boxGeo(isPuffer ? 0.38 : 0.24, isPuffer ? 0.2 : 0.29, 0.11),
    accentMat,
  );
  stripe.position.set(0, 0, 0.04);
  group.add(stripe);

  const dorsal = new THREE.Mesh(boxGeo(0.05, 0.14, 0.22), finMat);
  dorsal.position.set(0, isPuffer ? 0.22 : 0.18, -0.02);
  group.add(dorsal);

  const sideGeo = boxGeo(0.18, 0.08, 0.1);
  const leftFin = new THREE.Mesh(sideGeo, finMat);
  leftFin.position.set(isPuffer ? 0.22 : 0.15, -0.03, 0.05);
  leftFin.rotation.y = -0.4;
  const rightFin = new THREE.Mesh(sideGeo, finMat);
  rightFin.position.set(isPuffer ? -0.22 : -0.15, -0.03, 0.05);
  rightFin.rotation.y = 0.4;
  group.add(leftFin, rightFin);

  const eyeGeo = boxGeo(0.04, 0.06, 0.06);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(isPuffer ? 0.18 : 0.11, 0.05, 0.14);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(isPuffer ? -0.18 : -0.11, 0.05, 0.14);
  group.add(lEye, rEye);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, isPuffer ? -0.19 : -0.23);
  const tailFin = new THREE.Mesh(boxGeo(0.04, 0.22, 0.18), finMat);
  tailFin.position.set(0, 0, -0.09);
  tailPivot.add(tailFin);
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
    roughness: 0.25,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: colorHex,
    emissiveIntensity: 0.7,
    roughness: 0.3,
  });

  const bell = new THREE.Mesh(boxGeo(0.55, 0.36, 0.55), bellMat);
  bell.position.y = 0.15;
  group.add(bell);

  const core = new THREE.Mesh(boxGeo(0.28, 0.22, 0.28), coreMat);
  core.position.y = 0.1;
  group.add(core);

  const tentacleGeo = boxGeo(0.06, 0.65, 0.06);
  for (const [ox, oz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
    const t = new THREE.Mesh(tentacleGeo, bellMat);
    t.position.set(ox, -0.35, oz);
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
  const bellyCol = variant === 'trex' ? 0xd9f99d : 0xfde68a;
  const ridgeCol = variant === 'trex' ? 0x365314 : 0x78350f;

  const skinMat = new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.68 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyCol, roughness: 0.78 });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: ridgeCol, roughness: 0.55 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.4 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

  // Heavy Torso
  const torso = new THREE.Mesh(boxGeo(0.86, 0.82, 1.45), skinMat);
  torso.position.set(0, 1.25, 0.1);
  torso.rotation.x = 0.15;
  torso.castShadow = true;
  group.add(torso);

  const belly = new THREE.Mesh(boxGeo(0.74, 0.25, 1.25), bellyMat);
  belly.position.set(0, 0.85, 0.12);
  belly.rotation.x = 0.15;
  group.add(belly);

  // Dorsal spine plates
  for (let i = -2; i <= 2; i++) {
    const plate = new THREE.Mesh(boxGeo(0.14, 0.22, 0.2), ridgeMat);
    plate.position.set(0, 1.72 - i * 0.04, 0.1 + i * 0.26);
    group.add(plate);
  }

  // Head & Neck Pivot (faces -Z)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.58, -0.52);

  const neck = new THREE.Mesh(boxGeo(0.46, 0.56, 0.48), skinMat);
  neck.position.set(0, 0.2, -0.15);
  neck.rotation.x = -0.3;
  headPivot.add(neck);

  const skull = new THREE.Mesh(boxGeo(0.62, 0.48, 0.82), skinMat);
  skull.position.set(0, 0.46, -0.48);
  skull.castShadow = true;
  headPivot.add(skull);

  const browL = new THREE.Mesh(boxGeo(0.12, 0.1, 0.26), ridgeMat);
  browL.position.set(-0.28, 0.68, -0.45);
  const browR = new THREE.Mesh(boxGeo(0.12, 0.1, 0.26), ridgeMat);
  browR.position.set(0.28, 0.68, -0.45);
  headPivot.add(browL, browR);

  const lEye = new THREE.Mesh(boxGeo(0.06, 0.1, 0.1), eyeMat);
  lEye.position.set(-0.32, 0.52, -0.56);
  const rEye = new THREE.Mesh(boxGeo(0.06, 0.1, 0.1), eyeMat);
  rEye.position.set(0.32, 0.52, -0.56);
  headPivot.add(lEye, rEye);

  // Articulated Lower Jaw + Teeth
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, 0.24, -0.25);
  const jaw = new THREE.Mesh(boxGeo(0.52, 0.16, 0.62), bellyMat);
  jaw.position.set(0, -0.05, -0.32);
  jawPivot.add(jaw);
  for (let i = -1; i <= 1; i++) {
    const tooth = new THREE.Mesh(boxGeo(0.07, 0.09, 0.07), clawMat);
    tooth.position.set(i * 0.16, 0.06, -0.55);
    jawPivot.add(tooth);
  }
  headPivot.add(jawPivot);
  group.add(headPivot);

  // Tiny Clawed Forelimbs
  const armGeo = new THREE.BoxGeometry(0.16, 0.36, 0.16);
  armGeo.translate(0, -0.14, -0.06);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.46, 1.15, -0.35);
  leftArm.rotation.x = -0.6;
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.46, 1.15, -0.35);
  rightArm.rotation.x = -0.6;
  group.add(leftArm, rightArm);

  // Muscular Hind Legs
  const legGeo = new THREE.BoxGeometry(0.3, 0.92, 0.38);
  legGeo.translate(0, -0.44, 0);
  const leftLeg = new THREE.Mesh(legGeo, skinMat);
  leftLeg.position.set(-0.34, 0.92, 0.22);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, skinMat);
  rightLeg.position.set(0.34, 0.92, 0.22);
  rightLeg.castShadow = true;

  const clawL = new THREE.Mesh(boxGeo(0.32, 0.12, 0.24), clawMat);
  clawL.position.set(0, -0.84, -0.16);
  leftLeg.add(clawL);
  const clawR = new THREE.Mesh(boxGeo(0.32, 0.12, 0.24), clawMat);
  clawR.position.set(0, -0.84, -0.16);
  rightLeg.add(clawR);
  group.add(leftLeg, rightLeg);

  // Articulated Balancing Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.25, 0.8);
  const t1 = new THREE.Mesh(boxGeo(0.48, 0.44, 0.85), skinMat);
  t1.position.set(0, 0, 0.42);
  const t2 = new THREE.Mesh(boxGeo(0.28, 0.28, 0.9), ridgeMat);
  t2.position.set(0, 0.05, 1.22);
  tailPivot.add(t1, t2);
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

export function createBirdMesh(variant: 'eagle' | 'parrot' | 'seagull' = 'eagle'): BirdRig {
  const group = new THREE.Group();
  const palette = {
    eagle: { body: 0x5c3a21, head: 0xf8fafc, wing: 0x3b2313, beak: 0xfacc15 },
    parrot: { body: 0xef4444, head: 0xef4444, wing: 0x2563eb, beak: 0xfde047 },
    seagull: { body: 0xf1f5f9, head: 0xffffff, wing: 0x94a3b8, beak: 0xf97316 },
  }[variant];

  const bodyMat = new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.7 });
  const headMat = new THREE.MeshStandardMaterial({ color: palette.head, roughness: 0.65 });
  const wingMat = new THREE.MeshStandardMaterial({ color: palette.wing, roughness: 0.72 });
  const beakMat = new THREE.MeshStandardMaterial({ color: palette.beak, roughness: 0.4 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2 });

  const body = new THREE.Mesh(boxGeo(0.36, 0.32, 0.62), bodyMat);
  body.castShadow = true;
  group.add(body);

  const chest = new THREE.Mesh(boxGeo(0.32, 0.24, 0.34), headMat);
  chest.position.set(0, -0.05, -0.14);
  group.add(chest);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.14, -0.28);
  const head = new THREE.Mesh(boxGeo(0.28, 0.26, 0.28), headMat);
  head.position.set(0, 0.08, -0.08);
  headPivot.add(head);

  const beak = new THREE.Mesh(boxGeo(0.1, 0.09, 0.2), beakMat);
  beak.position.set(0, 0.05, -0.26);
  headPivot.add(beak);

  const lEye = new THREE.Mesh(boxGeo(0.04, 0.05, 0.05), eyeMat);
  lEye.position.set(-0.14, 0.12, -0.14);
  const rEye = new THREE.Mesh(boxGeo(0.04, 0.05, 0.05), eyeMat);
  rEye.position.set(0.14, 0.12, -0.14);
  headPivot.add(lEye, rEye);

  if (variant === 'parrot') {
    const crest = new THREE.Mesh(boxGeo(0.08, 0.16, 0.18), beakMat);
    crest.position.set(0, 0.26, -0.06);
    headPivot.add(crest);
  }
  group.add(headPivot);

  // Articulated Feathered Wings
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.18, 0.12, -0.05);
  const lwInner = new THREE.Mesh(boxGeo(0.58, 0.07, 0.36), wingMat);
  lwInner.position.set(-0.29, 0, 0.04);
  const lwTip = new THREE.Mesh(boxGeo(0.36, 0.05, 0.26), bodyMat);
  lwTip.position.set(-0.72, 0, 0.08);
  leftWingPivot.add(lwInner, lwTip);
  group.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.18, 0.12, -0.05);
  const rwInner = new THREE.Mesh(boxGeo(0.58, 0.07, 0.36), wingMat);
  rwInner.position.set(0.29, 0, 0.04);
  const rwTip = new THREE.Mesh(boxGeo(0.36, 0.05, 0.26), bodyMat);
  rwTip.position.set(0.72, 0, 0.08);
  rightWingPivot.add(rwInner, rwTip);
  group.add(rightWingPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.04, 0.31);
  const tailFan = new THREE.Mesh(boxGeo(0.34, 0.06, 0.36), wingMat);
  tailFan.position.set(0, 0, 0.18);
  tailPivot.add(tailFan);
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

  const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.body, roughness: species === 'sheep' ? 0.95 : 0.75 });
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.78 });
  const headMat = new THREE.MeshStandardMaterial({ color: cfg.head, roughness: 0.72 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  const bodyY = cfg.legH + cfg.bh * 0.48;
  const torso = new THREE.Mesh(boxGeo(cfg.bw, cfg.bh, cfg.bd), bodyMat);
  torso.position.set(0, bodyY, 0);
  torso.castShadow = true;
  group.add(torso);

  if (species === 'cow') {
    const patch1 = new THREE.Mesh(boxGeo(0.24, 0.34, 0.42), accentMat);
    patch1.position.set(0.26, bodyY + 0.08, -0.1);
    const patch2 = new THREE.Mesh(boxGeo(0.24, 0.3, 0.38), accentMat);
    patch2.position.set(-0.26, bodyY + 0.04, 0.25);
    const udder = new THREE.Mesh(boxGeo(0.32, 0.14, 0.28), new THREE.MeshStandardMaterial({ color: 0xf9a8d4 }));
    udder.position.set(0, cfg.legH + 0.05, 0.24);
    group.add(patch1, patch2, udder);
  } else if (species === 'wolf') {
    const ruff = new THREE.Mesh(boxGeo(0.52, 0.5, 0.32), accentMat);
    ruff.position.set(0, bodyY + 0.03, -0.28);
    const collar = new THREE.Mesh(boxGeo(0.48, 0.46, 0.12), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    collar.position.set(0, bodyY + 0.03, -0.44);
    group.add(ruff, collar);
  }

  // Head Pivot (faces -Z)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, bodyY + cfg.bh * 0.2, -cfg.bd * 0.5);

  const headSize = species === 'wolf' ? 0.38 : 0.46;
  const head = new THREE.Mesh(boxGeo(headSize, headSize, headSize), headMat);
  head.position.set(0, 0.06, -headSize * 0.45);
  head.castShadow = true;
  headPivot.add(head);

  const lEye = new THREE.Mesh(boxGeo(0.07, 0.07, 0.03), eyeMat);
  lEye.position.set(-headSize * 0.3, 0.12, -headSize * 0.91);
  const rEye = new THREE.Mesh(boxGeo(0.07, 0.07, 0.03), eyeMat);
  rEye.position.set(headSize * 0.3, 0.12, -headSize * 0.91);
  headPivot.add(lEye, rEye);

  if (species === 'cow') {
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const hL = new THREE.Mesh(boxGeo(0.08, 0.18, 0.08), hornMat);
    hL.position.set(-0.22, 0.34, -0.14);
    const hR = new THREE.Mesh(boxGeo(0.08, 0.18, 0.08), hornMat);
    hR.position.set(0.22, 0.34, -0.14);
    const muzzle = new THREE.Mesh(boxGeo(0.32, 0.18, 0.12), accentMat);
    muzzle.position.set(0, -0.06, -0.45);
    headPivot.add(hL, hR, muzzle);
  } else if (species === 'pig') {
    const snout = new THREE.Mesh(boxGeo(0.24, 0.16, 0.12), accentMat);
    snout.position.set(0, -0.02, -0.46);
    headPivot.add(snout);
  } else if (species === 'wolf') {
    const snout = new THREE.Mesh(boxGeo(0.22, 0.16, 0.24), accentMat);
    snout.position.set(0, -0.04, -0.46);
    const earL = new THREE.Mesh(boxGeo(0.1, 0.14, 0.08), accentMat);
    earL.position.set(-0.13, 0.32, -0.12);
    const earR = new THREE.Mesh(boxGeo(0.1, 0.14, 0.08), accentMat);
    earR.position.set(0.13, 0.32, -0.12);
    headPivot.add(snout, earL, earR);
  } else if (species === 'sheep') {
    const woolCap = new THREE.Mesh(boxGeo(0.5, 0.18, 0.5), bodyMat);
    woolCap.position.set(0, 0.26, -0.2);
    headPivot.add(woolCap);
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
  group.add(tailPivot);

  // 4 Articulated Legs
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
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5, metalness: 0.15 });
  const scaleMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.4, metalness: 0.2 });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.3,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    roughness: 0.35,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.2 });

  const torso = new THREE.Mesh(boxGeo(1.1, 0.9, 2.4), bodyMat);
  torso.castShadow = true;
  group.add(torso);

  for (let i = -2; i <= 2; i++) {
    const spike = new THREE.Mesh(boxGeo(0.18, 0.35, 0.24), scaleMat);
    spike.position.set(0, 0.58, i * 0.45);
    group.add(spike);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.25, 1.25);
  const neck = new THREE.Mesh(boxGeo(0.55, 0.55, 0.9), bodyMat);
  neck.position.set(0, 0.1, 0.4);
  headPivot.add(neck);

  const skull = new THREE.Mesh(boxGeo(0.78, 0.66, 0.92), bodyMat);
  skull.position.set(0, 0.22, 1.05);
  headPivot.add(skull);

  const snout = new THREE.Mesh(boxGeo(0.54, 0.36, 0.52), scaleMat);
  snout.position.set(0, 0.12, 1.62);
  headPivot.add(snout);

  const lHorn = new THREE.Mesh(boxGeo(0.12, 0.45, 0.14), scaleMat);
  lHorn.position.set(0.28, 0.65, 0.85);
  lHorn.rotation.x = -0.4;
  const rHorn = new THREE.Mesh(boxGeo(0.12, 0.45, 0.14), scaleMat);
  rHorn.position.set(-0.28, 0.65, 0.85);
  rHorn.rotation.x = -0.4;
  headPivot.add(lHorn, rHorn);

  const lEye = new THREE.Mesh(boxGeo(0.1, 0.12, 0.14), eyeMat);
  lEye.position.set(0.38, 0.28, 1.28);
  const rEye = new THREE.Mesh(boxGeo(0.1, 0.12, 0.14), eyeMat);
  rEye.position.set(-0.38, 0.28, 1.28);
  headPivot.add(lEye, rEye);
  group.add(headPivot);

  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(0.55, 0.25, 0.3);
  const lSpar = new THREE.Mesh(boxGeo(2.6, 0.14, 0.22), bodyMat);
  lSpar.position.set(1.3, 0, 0);
  const lMembrane = new THREE.Mesh(boxGeo(2.5, 0.06, 1.45), wingMat);
  lMembrane.position.set(1.25, -0.02, -0.68);
  leftWingPivot.add(lSpar, lMembrane);
  group.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(-0.55, 0.25, 0.3);
  const rSpar = new THREE.Mesh(boxGeo(2.6, 0.14, 0.22), bodyMat);
  rSpar.position.set(-1.3, 0, 0);
  const rMembrane = new THREE.Mesh(boxGeo(2.5, 0.06, 1.45), wingMat);
  rMembrane.position.set(-1.25, -0.02, -0.68);
  rightWingPivot.add(rSpar, rMembrane);
  group.add(rightWingPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -1.2);
  const tailSeg1 = new THREE.Mesh(boxGeo(0.5, 0.46, 1.1), bodyMat);
  tailSeg1.position.set(0, 0, -0.55);
  const tailSeg2 = new THREE.Mesh(boxGeo(0.32, 0.32, 1.1), scaleMat);
  tailSeg2.position.set(0, 0.06, -1.55);
  tailPivot.add(tailSeg1, tailSeg2);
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
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.6,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  const core = new THREE.Mesh(boxGeo(0.24, 0.24, 0.24), coreMat);
  group.add(core);

  const wingGeo = boxGeo(0.32, 0.22, 0.03);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(0.2, 0.06, 0.05);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(-0.2, 0.06, 0.05);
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

export function createCustomArmGroup(skin: SkinConfig): THREE.Group {
  const g = new THREE.Group();
  const w = skin.armStyle === 'slim' ? 0.14 : skin.armStyle === 'armored' ? 0.22 : 0.18;
  const mat = new THREE.MeshStandardMaterial({
    color: skin.armColor || skin.skinTone || '#d9a77e',
    roughness: skin.armStyle === 'armored' ? 0.35 : skin.armStyle === 'crystal' ? 0.18 : 0.75,
    metalness: skin.armStyle === 'armored' ? 0.65 : 0.05,
    emissive: skin.armStyle === 'crystal' ? skin.armColor || '#a855f7' : '#000000',
    emissiveIntensity: skin.armStyle === 'crystal' ? 0.35 : 0,
  });
  const arm = new THREE.Mesh(boxGeo(w, 0.52, w), mat);
  arm.position.set(0.36, -0.34, -0.48);
  arm.rotation.set(0.55, -0.3, 0.18);
  g.add(arm);

  if (skin.armStyle === 'clawed') {
    const clawMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    for (let i = -1; i <= 1; i += 2) {
      const claw = new THREE.Mesh(boxGeo(0.04, 0.14, 0.04), clawMat);
      claw.position.set(i * 0.05, -0.28, -0.02);
      arm.add(claw);
    }
  }
  return g;
}

/**
 * Additional Detailed 3D Creatures & Morphs (facing local -Z)
 */
export function createTurtleMesh(): { group: THREE.Group; headPivot: THREE.Group; flippers: THREE.Mesh[] } {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.7 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const shell = new THREE.Mesh(boxGeo(0.74, 0.28, 0.88), shellMat);
  shell.position.y = 0.24;
  shell.castShadow = true;
  const scute = new THREE.Mesh(boxGeo(0.56, 0.1, 0.68), trimMat);
  scute.position.y = 0.4;
  group.add(shell, scute);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.22, -0.44);
  const head = new THREE.Mesh(boxGeo(0.28, 0.24, 0.34), skinMat);
  head.position.set(0, 0.02, -0.16);
  const lEye = new THREE.Mesh(boxGeo(0.05, 0.06, 0.05), eyeMat);
  lEye.position.set(-0.14, 0.06, -0.22);
  const rEye = new THREE.Mesh(boxGeo(0.05, 0.06, 0.05), eyeMat);
  rEye.position.set(0.14, 0.06, -0.22);
  headPivot.add(head, lEye, rEye);
  group.add(headPivot);

  const fGeo = boxGeo(0.42, 0.08, 0.22);
  const fl = new THREE.Mesh(fGeo, skinMat);
  fl.position.set(-0.5, 0.16, -0.22);
  const fr = new THREE.Mesh(fGeo, skinMat);
  fr.position.set(0.5, 0.16, -0.22);
  const bl = new THREE.Mesh(boxGeo(0.3, 0.08, 0.2), skinMat);
  bl.position.set(-0.34, 0.14, 0.36);
  const br = new THREE.Mesh(boxGeo(0.3, 0.08, 0.2), skinMat);
  br.position.set(0.34, 0.14, 0.36);
  group.add(fl, fr, bl, br);

  return { group, headPivot, flippers: [fl, fr, bl, br] };
}

export function createOctopusMesh(): { group: THREE.Group; headPivot: THREE.Group; tentacles: THREE.Mesh[] } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.45 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.9, 0);
  const dome = new THREE.Mesh(boxGeo(0.68, 0.68, 0.68), bodyMat);
  dome.position.y = 0.22;
  const spot = new THREE.Mesh(boxGeo(0.5, 0.22, 0.72), spotMat);
  spot.position.y = 0.34;
  const lEye = new THREE.Mesh(boxGeo(0.12, 0.12, 0.05), eyeMat);
  lEye.position.set(-0.2, 0.15, -0.35);
  const rEye = new THREE.Mesh(boxGeo(0.12, 0.12, 0.05), eyeMat);
  rEye.position.set(0.2, 0.15, -0.35);
  headPivot.add(dome, spot, lEye, rEye);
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
    group.add(t);
    tentacles.push(t);
  }
  return { group, headPivot, tentacles };
}

export function createFrogMesh(): { group: THREE.Group; headPivot: THREE.Group; legs: THREE.Mesh[] } {
  const group = new THREE.Group();
  const frogMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.55 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const body = new THREE.Mesh(boxGeo(0.56, 0.34, 0.62), frogMat);
  body.position.y = 0.28;
  const belly = new THREE.Mesh(boxGeo(0.46, 0.14, 0.52), bellyMat);
  belly.position.y = 0.14;
  group.add(body, belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.42, -0.22);
  const head = new THREE.Mesh(boxGeo(0.5, 0.24, 0.34), frogMat);
  head.position.set(0, 0.04, -0.1);
  const eyeBulgeL = new THREE.Mesh(boxGeo(0.14, 0.14, 0.14), bellyMat);
  eyeBulgeL.position.set(-0.18, 0.18, -0.14);
  const pupilL = new THREE.Mesh(boxGeo(0.08, 0.08, 0.05), eyeMat);
  pupilL.position.set(-0.18, 0.18, -0.21);
  const eyeBulgeR = new THREE.Mesh(boxGeo(0.14, 0.14, 0.14), bellyMat);
  eyeBulgeR.position.set(0.18, 0.18, -0.14);
  const pupilR = new THREE.Mesh(boxGeo(0.08, 0.08, 0.05), eyeMat);
  pupilR.position.set(0.18, 0.18, -0.21);
  headPivot.add(head, eyeBulgeL, pupilL, eyeBulgeR, pupilR);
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
  group.add(fl, fr, bl, br);

  return { group, headPivot, legs: [fl, fr, bl, br] };
}

export function createCrabMesh(): { group: THREE.Group; headPivot: THREE.Group; claws: [THREE.Mesh, THREE.Mesh] } {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const shell = new THREE.Mesh(boxGeo(0.8, 0.28, 0.56), shellMat);
  shell.position.y = 0.26;
  group.add(shell);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.42, -0.24);
  const stalkL = new THREE.Mesh(boxGeo(0.06, 0.16, 0.06), clawMat);
  stalkL.position.set(-0.16, 0.06, 0);
  const eL = new THREE.Mesh(boxGeo(0.07, 0.07, 0.07), eyeMat);
  eL.position.set(-0.16, 0.16, -0.02);
  const stalkR = new THREE.Mesh(boxGeo(0.06, 0.16, 0.06), clawMat);
  stalkR.position.set(0.16, 0.06, 0);
  const eR = new THREE.Mesh(boxGeo(0.07, 0.07, 0.07), eyeMat);
  eR.position.set(0.16, 0.16, -0.02);
  headPivot.add(stalkL, eL, stalkR, eR);
  group.add(headPivot);

  const cL = new THREE.Mesh(boxGeo(0.26, 0.22, 0.34), clawMat);
  cL.position.set(-0.48, 0.32, -0.34);
  const cR = new THREE.Mesh(boxGeo(0.26, 0.22, 0.34), clawMat);
  cR.position.set(0.48, 0.32, -0.34);
  group.add(cL, cR);

  for (let i = -1; i <= 1; i++) {
    const lLeg = new THREE.Mesh(boxGeo(0.32, 0.08, 0.08), shellMat);
    lLeg.position.set(-0.52, 0.14, i * 0.18);
    lLeg.rotation.z = 0.35;
    const rLeg = new THREE.Mesh(boxGeo(0.32, 0.08, 0.08), shellMat);
    rLeg.position.set(0.52, 0.14, i * 0.18);
    rLeg.rotation.z = -0.35;
    group.add(lLeg, rLeg);
  }
  return { group, headPivot, claws: [cL, cR] };
}

export function createDolphinMesh(): { group: THREE.Group; headPivot: THREE.Group; tailPivot: THREE.Group } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.35 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const body = new THREE.Mesh(boxGeo(0.52, 0.48, 1.35), bodyMat);
  body.position.y = 0.65;
  const belly = new THREE.Mesh(boxGeo(0.46, 0.16, 1.2), bellyMat);
  belly.position.y = 0.44;
  const dorsal = new THREE.Mesh(boxGeo(0.1, 0.34, 0.34), bodyMat);
  dorsal.position.set(0, 0.98, 0.1);
  dorsal.rotation.x = 0.35;
  group.add(body, belly, dorsal);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.66, -0.68);
  const head = new THREE.Mesh(boxGeo(0.44, 0.4, 0.45), bodyMat);
  head.position.set(0, 0, -0.2);
  const snout = new THREE.Mesh(boxGeo(0.22, 0.18, 0.38), bellyMat);
  snout.position.set(0, -0.06, -0.52);
  const lEye = new THREE.Mesh(boxGeo(0.05, 0.07, 0.07), eyeMat);
  lEye.position.set(-0.22, 0.04, -0.24);
  const rEye = new THREE.Mesh(boxGeo(0.05, 0.07, 0.07), eyeMat);
  rEye.position.set(0.22, 0.04, -0.24);
  headPivot.add(head, snout, lEye, rEye);
  group.add(headPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.65, 0.68);
  const fluke = new THREE.Mesh(boxGeo(0.68, 0.08, 0.36), bodyMat);
  fluke.position.set(0, 0, 0.28);
  tailPivot.add(fluke);
  group.add(tailPivot);

  return { group, headPivot, tailPivot };
}

export function createPenguinMesh(): { group: THREE.Group; headPivot: THREE.Group; legs: [THREE.Mesh, THREE.Mesh] } {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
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
  const face = new THREE.Mesh(boxGeo(0.34, 0.26, 0.08), whiteMat);
  face.position.set(0, 0.16, -0.18);
  const beak = new THREE.Mesh(boxGeo(0.14, 0.1, 0.2), beakMat);
  beak.position.set(0, 0.12, -0.28);
  const eL = new THREE.Mesh(boxGeo(0.06, 0.06, 0.04), eyeMat);
  eL.position.set(-0.1, 0.22, -0.21);
  const eR = new THREE.Mesh(boxGeo(0.06, 0.06, 0.04), eyeMat);
  eR.position.set(0.1, 0.22, -0.21);
  headPivot.add(head, face, beak, eL, eR);
  group.add(headPivot);

  const fL = new THREE.Mesh(boxGeo(0.18, 0.12, 0.26), beakMat);
  fL.position.set(-0.14, 0.06, -0.04);
  const fR = new THREE.Mesh(boxGeo(0.18, 0.12, 0.26), beakMat);
  fR.position.set(0.14, 0.06, -0.04);
  group.add(fL, fR);

  return { group, headPivot, legs: [fL, fR] };
}

export function createCreeperMorphMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const mat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  const body = new THREE.Mesh(boxGeo(0.5, 0.88, 0.34), mat);
  body.position.y = 0.84;
  bodyPivot.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.28, 0);
  const head = new THREE.Mesh(boxGeo(0.52, 0.52, 0.52), mat);
  head.position.y = 0.26;
  const eL = new THREE.Mesh(boxGeo(0.1, 0.1, 0.04), darkMat);
  eL.position.set(-0.11, 0.32, -0.26);
  const eR = new THREE.Mesh(boxGeo(0.1, 0.1, 0.04), darkMat);
  eR.position.set(0.11, 0.32, -0.26);
  const mouth = new THREE.Mesh(boxGeo(0.22, 0.16, 0.04), darkMat);
  mouth.position.set(0, 0.15, -0.26);
  headPivot.add(head, eL, eR, mouth);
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
  bodyPivot.add(fl, fr, bl, br);

  return { group, bodyPivot, headPivot, leftArm: fl, rightArm: fr, leftLeg: bl, rightLeg: br };
}

export function createGolemMorphMesh(): PlayerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.05;
  group.add(bodyPivot);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.48, metalness: 0.25 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.8 });

  const chest = new THREE.Mesh(boxGeo(0.95, 0.85, 0.56), ironMat);
  chest.position.y = 0.42;
  const waist = new THREE.Mesh(boxGeo(0.55, 0.35, 0.42), ironMat);
  waist.position.y = -0.15;
  const vine = new THREE.Mesh(boxGeo(0.97, 0.22, 0.58), vineMat);
  vine.position.y = 0.36;
  bodyPivot.add(chest, waist, vine);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.85, 0);
  const head = new THREE.Mesh(boxGeo(0.46, 0.56, 0.46), ironMat);
  head.position.y = 0.28;
  const nose = new THREE.Mesh(boxGeo(0.12, 0.22, 0.12), ironMat);
  nose.position.set(0, 0.18, -0.26);
  const eL = new THREE.Mesh(boxGeo(0.08, 0.06, 0.04), eyeMat);
  eL.position.set(-0.11, 0.32, -0.23);
  const eR = new THREE.Mesh(boxGeo(0.08, 0.06, 0.04), eyeMat);
  eR.position.set(0.11, 0.32, -0.23);
  headPivot.add(head, nose, eL, eR);
  bodyPivot.add(headPivot);

  const armGeo = new THREE.BoxGeometry(0.28, 1.35, 0.3);
  armGeo.translate(0, -0.6, 0);
  const leftArm = new THREE.Mesh(armGeo, ironMat);
  leftArm.position.set(-0.62, 0.72, 0);
  const rightArm = new THREE.Mesh(armGeo, ironMat);
  rightArm.position.set(0.62, 0.72, 0);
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
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x163d4a, roughness: 0.48, metalness: 0.18 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.25,
    roughness: 0.25,
  });

  // Broad Armored Torso + Glowing Sculk Ribcage Heart
  const torso = new THREE.Mesh(boxGeo(1.06, 1.15, 0.58), slateMat);
  torso.position.y = 0.56;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const shoulderPlate = new THREE.Mesh(boxGeo(1.16, 0.28, 0.64), armorMat);
  shoulderPlate.position.y = 1.02;
  bodyPivot.add(shoulderPlate);

  const core = new THREE.Mesh(boxGeo(0.56, 0.54, 0.08), coreMat);
  core.position.set(0, 0.56, -0.29);
  bodyPivot.add(core);

  // Rib bars framing the glowing sculk heart
  for (const ry of [0.38, 0.56, 0.74]) {
    const lRib = new THREE.Mesh(boxGeo(0.24, 0.09, 0.06), boneMat);
    lRib.position.set(-0.24, ry, -0.31);
    const rRib = new THREE.Mesh(boxGeo(0.24, 0.09, 0.06), boneMat);
    rRib.position.set(0.24, ry, -0.31);
    bodyPivot.add(lRib, rRib);
  }

  // Independent Head Pivot + Blind Skull + Flared Sculk Ear Tendrils
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.16, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(boxGeo(0.74, 0.68, 0.58), armorMat);
  head.position.y = 0.34;
  head.castShadow = true;
  headPivot.add(head);

  const faceBrow = new THREE.Mesh(boxGeo(0.62, 0.16, 0.06), boneMat);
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
  headPivot.add(leftEar, rightEar);

  // Massive Warden Arms with Pale Sculk Claws
  const armGeo = new THREE.BoxGeometry(0.34, 1.52, 0.36);
  armGeo.translate(0, -0.68, 0);
  const leftArm = new THREE.Mesh(armGeo, slateMat);
  leftArm.position.set(-0.72, 0.96, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, slateMat);
  rightArm.position.set(0.72, 0.96, 0);
  rightArm.castShadow = true;

  const lWrist = new THREE.Mesh(boxGeo(0.38, 0.24, 0.4), boneMat);
  lWrist.position.set(0, -1.32, 0);
  leftArm.add(lWrist);
  const rWrist = new THREE.Mesh(boxGeo(0.38, 0.24, 0.4), boneMat);
  rWrist.position.set(0, -1.32, 0);
  rightArm.add(rWrist);
  bodyPivot.add(leftArm, rightArm);

  // Heavy Sturdy Legs
  const legGeo = new THREE.BoxGeometry(0.38, 0.88, 0.38);
  legGeo.translate(0, -0.44, 0);
  const leftLeg = new THREE.Mesh(legGeo, armorMat);
  leftLeg.position.set(-0.26, 0, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, armorMat);
  rightLeg.position.set(0.26, 0, 0);
  rightLeg.castShadow = true;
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
 * Builds either a Humanoid Avatar (with Arm Style & Accessories) OR 20 Creature Morphs
 * — all supporting independent Head Look!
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

    if (morph === 'fish') {
      const fish = createFishMesh('clownfish');
      fish.group.rotation.y = Math.PI;
      fish.group.position.y = 0.75;
      fish.group.scale.setScalar(1.65);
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

  // Standard Humanoid Avatar
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.9, 0);
  group.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: skin.skinTone || '#d9a77e', roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: skin.shirtColor || '#06b6d4', roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: skin.pantsColor || '#3b4d8f', roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: skin.hairColor || '#4a2e18', roughness: 0.85 });
  const armMat = new THREE.MeshStandardMaterial({
    color: skin.armColor || skin.skinTone || '#d9a77e',
    roughness: skin.armStyle === 'armored' ? 0.35 : skin.armStyle === 'crystal' ? 0.2 : 0.72,
    metalness: skin.armStyle === 'armored' ? 0.65 : 0.04,
    emissive: skin.armStyle === 'crystal' ? skin.armColor || '#a855f7' : '#000000',
    emissiveIntensity: skin.armStyle === 'crystal' ? 0.35 : 0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: skin.eyeColor || '#1e3a8a',
    emissive: skin.preset === 'enderman' ? skin.eyeColor : '#000000',
    emissiveIntensity: skin.preset === 'enderman' ? 0.9 : 0,
  });

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.6, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(boxGeo(0.5, 0.5, 0.5), skinMat);
  head.position.set(0, 0.25, 0);
  head.castShadow = true;
  headPivot.add(head);

  const hairTop = new THREE.Mesh(boxGeo(0.52, 0.14, 0.52), hairMat);
  hairTop.position.set(0, 0.21, 0);
  head.add(hairTop);

  const hairBack = new THREE.Mesh(boxGeo(0.52, 0.32, 0.1), hairMat);
  hairBack.position.set(0, 0.02, 0.22);
  head.add(hairBack);

  const lEye = new THREE.Mesh(boxGeo(0.09, 0.07, 0.03), eyeMat);
  lEye.position.set(-0.11, 0.02, -0.25);
  const rEye = new THREE.Mesh(boxGeo(0.09, 0.07, 0.03), eyeMat);
  rEye.position.set(0.11, 0.02, -0.25);
  head.add(lEye, rEye);

  if (skin.preset === 'creeper') {
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
    const m1 = new THREE.Mesh(boxGeo(0.16, 0.1, 0.03), mouthMat);
    m1.position.set(0, -0.09, -0.252);
    const m2 = new THREE.Mesh(boxGeo(0.24, 0.08, 0.03), mouthMat);
    m2.position.set(0, -0.15, -0.252);
    head.add(m1, m2);
  } else if (skin.preset === 'knight') {
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.25 });
    const helm = new THREE.Mesh(boxGeo(0.54, 0.2, 0.54), visorMat);
    helm.position.set(0, 0.18, 0);
    head.add(helm);
  }

  if (skin.accessory === 'crown') {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.22 });
    const band = new THREE.Mesh(boxGeo(0.54, 0.1, 0.54), goldMat);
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
    const lh = new THREE.Mesh(boxGeo(0.09, 0.28, 0.09), hornMat);
    lh.position.set(-0.26, 0.35, -0.05);
    lh.rotation.z = 0.35;
    const rh = new THREE.Mesh(boxGeo(0.09, 0.28, 0.09), hornMat);
    rh.position.set(0.26, 0.35, -0.05);
    rh.rotation.z = -0.35;
    head.add(lh, rh);
  } else if (skin.accessory === 'goggles') {
    const goggleFrame = new THREE.Mesh(
      boxGeo(0.52, 0.15, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.15 }),
    );
    goggleFrame.position.set(0, 0.02, -0.25);
    head.add(goggleFrame);
  }

  const torso = new THREE.Mesh(boxGeo(0.5, 0.75, 0.26), shirtMat);
  torso.position.set(0, 0.22, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  if (skin.preset === 'clownfish') {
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
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
    });
    const lw = new THREE.Mesh(boxGeo(0.62, 0.55, 0.06), wingMat);
    lw.position.set(-0.42, 0.32, 0.22);
    lw.rotation.y = 0.45;
    const rw = new THREE.Mesh(boxGeo(0.62, 0.55, 0.06), wingMat);
    rw.position.set(0.42, 0.32, 0.22);
    rw.rotation.y = -0.45;
    bodyPivot.add(lw, rw);
  }

  const armW = skin.armStyle === 'slim' ? 0.18 : skin.armStyle === 'armored' ? 0.28 : 0.24;
  const armGeo = new THREE.BoxGeometry(armW, 0.72, armW);
  armGeo.translate(0, -0.28, 0);
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-(0.25 + armW * 0.52), 0.52, 0);
  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.25 + armW * 0.52, 0.52, 0);

  if (skin.armStyle === 'clawed') {
    const clawMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    const lc = new THREE.Mesh(boxGeo(0.14, 0.14, 0.08), clawMat);
    lc.position.set(0, -0.66, -0.06);
    leftArm.add(lc);
    const rc = new THREE.Mesh(boxGeo(0.14, 0.14, 0.08), clawMat);
    rc.position.set(0, -0.66, -0.06);
    rightArm.add(rc);
  }
  bodyPivot.add(leftArm, rightArm);

  const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
  legGeo.translate(0, -0.34, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.13, -0.15, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.13, -0.15, 0);
  bodyPivot.add(leftLeg, rightLeg);

  if (nameTag) {
    group.add(createNameTagSprite(nameTag));
  }

  return { group, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg };
}
