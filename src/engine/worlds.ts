import * as THREE from 'three';
import type { EnvironmentTheme, SceneProp, TimeOfDay } from '../types/story';
import { createSkyGradientTexture, type ProceduralTextureSet } from './textures';

export interface WorldController {
  root: THREE.Group;
  applySceneAtmosphere: (
    scene: THREE.Scene,
    theme: EnvironmentTheme,
    timeOfDay: TimeOfDay,
    prop: SceneProp
  ) => void;
  update: (time: number) => void;
  dispose: () => void;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Composite 5-part procedural storybook tree
 */
function createStorybookTree(
  woodMat: THREE.Material,
  foliageMat: THREE.Material,
  scale: number,
  geometries: THREE.BufferGeometry[]
): THREE.Group {
  const g = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.3, 1.85, 10);
  geometries.push(trunkGeo);
  const trunk = new THREE.Mesh(trunkGeo, woodMat);
  trunk.position.y = 0.925;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const canopySpecs = [
    { r: 1.05, y: 2.1, x: 0, z: 0 },
    { r: 0.82, y: 2.75, x: 0.24, z: 0.1 },
    { r: 0.78, y: 2.65, x: -0.28, z: -0.14 },
    { r: 0.62, y: 3.35, x: 0, z: 0.04 },
  ];
  for (const s of canopySpecs) {
    const cGeo = new THREE.IcosahedronGeometry(s.r, 1);
    geometries.push(cGeo);
    const crown = new THREE.Mesh(cGeo, foliageMat);
    crown.position.set(s.x, s.y, s.z);
    crown.scale.set(1.06, 0.88, 1.02);
    crown.castShadow = true;
    crown.receiveShadow = true;
    g.add(crown);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Composite 10-part multi-story European storybook townhouse / bakery / cottage
 */
function createTownHouse(
  opts: {
    width: number;
    height: number;
    depth: number;
    wallColor: number;
    roofColor: number;
    trimColor: number;
    shutterColor: number;
    stories: 1 | 2;
    hasBalcony?: boolean;
    hasAwning?: boolean;
  },
  woodMat: THREE.Material,
  windowGlowMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[]
): THREE.Group {
  const g = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({ color: opts.wallColor, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: opts.roofColor, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: opts.trimColor, roughness: 0.78 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: opts.shutterColor, roughness: 0.65 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7b7874, roughness: 0.94 });
  materials.push(wallMat, roofMat, trimMat, shutterMat, stoneMat);

  // Stone foundation plinth
  const baseGeo = new THREE.BoxGeometry(opts.width + 0.16, 0.34, opts.depth + 0.16);
  const bodyGeo = new THREE.BoxGeometry(opts.width, opts.height, opts.depth);
  const roofGeo = new THREE.ConeGeometry(Math.max(opts.width, opts.depth) * 0.82, 1.55, 4);
  const chimneyGeo = new THREE.BoxGeometry(0.42, 1.15, 0.42);
  const doorGeo = new THREE.BoxGeometry(0.72, 1.24, 0.12);
  const frameGeo = new THREE.BoxGeometry(0.84, 1.32, 0.08);
  const winGeo = new THREE.BoxGeometry(0.5, 0.58, 0.1);
  const shutterGeo = new THREE.BoxGeometry(0.16, 0.58, 0.08);
  const sillGeo = new THREE.BoxGeometry(0.66, 0.08, 0.22);
  geometries.push(baseGeo, bodyGeo, roofGeo, chimneyGeo, doorGeo, frameGeo, winGeo, shutterGeo, sillGeo);

  const base = new THREE.Mesh(baseGeo, stoneMat);
  base.position.y = 0.17;
  base.receiveShadow = true;
  g.add(base);

  const body = new THREE.Mesh(bodyGeo, wallMat);
  body.position.y = 0.34 + opts.height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Roof rotated 45 deg so square cone forms crisp gabled pyramid
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 0.34 + opts.height + 0.72;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(opts.width / Math.max(opts.width, opts.depth) * 1.12, 1, opts.depth / Math.max(opts.width, opts.depth) * 1.12);
  roof.castShadow = true;
  g.add(roof);

  // Stone chimney
  const chimney = new THREE.Mesh(chimneyGeo, stoneMat);
  chimney.position.set(opts.width * 0.28, 0.34 + opts.height + 1.0, -opts.depth * 0.2);
  chimney.castShadow = true;
  g.add(chimney);

  // Front door + trim + doorstep
  const fz = opts.depth / 2;
  const frame = new THREE.Mesh(frameGeo, trimMat);
  frame.position.set(0, 0.96, fz + 0.02);
  const door = new THREE.Mesh(doorGeo, woodMat);
  door.position.set(0, 0.92, fz + 0.05);
  g.add(frame, door);

  const stepGeo = new THREE.BoxGeometry(1.12, 0.16, 0.42);
  geometries.push(stepGeo);
  const step = new THREE.Mesh(stepGeo, stoneMat);
  step.position.set(0, 0.08, fz + 0.22);
  g.add(step);

  // Optional shopfront striped awning
  if (opts.hasAwning) {
    const awningGeo = new THREE.BoxGeometry(opts.width * 0.88, 0.12, 0.72);
    geometries.push(awningGeo);
    const awning = new THREE.Mesh(awningGeo, shutterMat);
    awning.position.set(0, 1.82, fz + 0.32);
    awning.rotation.x = 0.32;
    awning.castShadow = true;
    g.add(awning);
  }

  // Windows (ground flanking + optional upper story)
  const addWindow = (wx: number, wy: number) => {
    const w = new THREE.Mesh(winGeo, windowGlowMat);
    w.position.set(wx, wy, fz + 0.03);
    const sL = new THREE.Mesh(shutterGeo, shutterMat);
    sL.position.set(wx - 0.33, wy, fz + 0.04);
    const sR = new THREE.Mesh(shutterGeo, shutterMat);
    sR.position.set(wx + 0.33, wy, fz + 0.04);
    const sill = new THREE.Mesh(sillGeo, trimMat);
    sill.position.set(wx, wy - 0.32, fz + 0.08);
    g.add(w, sL, sR, sill);
  };

  if (opts.width >= 2.8) {
    addWindow(-opts.width * 0.3, 1.25);
    addWindow(opts.width * 0.3, 1.25);
  }
  if (opts.stories === 2) {
    const wy2 = 0.34 + opts.height * 0.72;
    addWindow(-opts.width * 0.26, wy2);
    addWindow(opts.width * 0.26, wy2);
    if (opts.hasBalcony) {
      const balGeo = new THREE.BoxGeometry(opts.width * 0.62, 0.12, 0.48);
      const railGeo = new THREE.BoxGeometry(opts.width * 0.62, 0.42, 0.06);
      geometries.push(balGeo, railGeo);
      const bal = new THREE.Mesh(balGeo, trimMat);
      bal.position.set(0, wy2 - 0.38, fz + 0.24);
      const rail = new THREE.Mesh(railGeo, woodMat);
      rail.position.set(0, wy2 - 0.12, fz + 0.46);
      g.add(bal, rail);
    }
  }

  return g;
}

/**
 * Ornate storybook cast-iron streetlamp with warm amber globe
 */
function createStreetLamp(
  ironMat: THREE.Material,
  lampGlowMat: THREE.Material,
  geometries: THREE.BufferGeometry[]
): THREE.Group {
  const g = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(0.14, 0.2, 0.45, 10);
  const poleGeo = new THREE.CylinderGeometry(0.055, 0.08, 2.55, 10);
  const capGeo = new THREE.ConeGeometry(0.24, 0.22, 8);
  const globeGeo = new THREE.SphereGeometry(0.19, 14, 12);
  geometries.push(baseGeo, poleGeo, capGeo, globeGeo);

  const base = new THREE.Mesh(baseGeo, ironMat);
  base.position.y = 0.225;
  const pole = new THREE.Mesh(poleGeo, ironMat);
  pole.position.y = 1.5;
  pole.castShadow = true;
  const globe = new THREE.Mesh(globeGeo, lampGlowMat);
  globe.position.y = 2.9;
  const cap = new THREE.Mesh(capGeo, ironMat);
  cap.position.y = 3.16;

  g.add(base, pole, globe, cap);
  return g;
}

/**
 * Park bench & picket fence segment
 */
function createParkBench(woodMat: THREE.Material, ironMat: THREE.Material, geometries: THREE.BufferGeometry[]): THREE.Group {
  const g = new THREE.Group();
  const seatGeo = new THREE.BoxGeometry(1.5, 0.08, 0.46);
  const backGeo = new THREE.BoxGeometry(1.5, 0.44, 0.08);
  const legGeo = new THREE.BoxGeometry(0.08, 0.48, 0.42);
  geometries.push(seatGeo, backGeo, legGeo);

  const seat = new THREE.Mesh(seatGeo, woodMat);
  seat.position.set(0, 0.42, 0);
  seat.castShadow = true;
  const back = new THREE.Mesh(backGeo, woodMat);
  back.position.set(0, 0.72, -0.2);
  back.rotation.x = -0.15;
  back.castShadow = true;
  const legL = new THREE.Mesh(legGeo, ironMat);
  legL.position.set(-0.6, 0.24, 0);
  const legR = new THREE.Mesh(legGeo, ironMat);
  legR.position.set(0.6, 0.24, 0);
  g.add(seat, back, legL, legR);
  return g;
}

function createFenceRow(count: number, mat: THREE.Material, geometries: THREE.BufferGeometry[]): THREE.Group {
  const g = new THREE.Group();
  const postGeo = new THREE.BoxGeometry(0.11, 0.78, 0.09);
  const railGeo = new THREE.BoxGeometry(count * 0.48, 0.07, 0.06);
  geometries.push(postGeo, railGeo);

  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(postGeo, mat);
    p.position.set((i - (count - 1) / 2) * 0.48, 0.39, 0);
    p.castShadow = true;
    g.add(p);
  }
  const r1 = new THREE.Mesh(railGeo, mat);
  r1.position.y = 0.56;
  const r2 = new THREE.Mesh(railGeo, mat);
  r2.position.y = 0.24;
  g.add(r1, r2);
  return g;
}

/**
 * Rotating Storybook Windmill for Meadow theme
 */
function createWindmill(
  woodMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[]
): { group: THREE.Group; sails: THREE.Group } {
  const group = new THREE.Group();
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xa64438, roughness: 0.72 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfdf8ee, roughness: 0.75 });
  materials.push(plasterMat, roofMat, sailMat);

  const towerGeo = new THREE.CylinderGeometry(0.85, 1.45, 4.4, 12);
  const roofGeo = new THREE.ConeGeometry(1.18, 1.4, 12);
  const doorGeo = new THREE.BoxGeometry(0.68, 1.15, 0.14);
  geometries.push(towerGeo, roofGeo, doorGeo);

  const tower = new THREE.Mesh(towerGeo, plasterMat);
  tower.position.y = 2.2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 5.05;
  roof.castShadow = true;
  const door = new THREE.Mesh(doorGeo, woodMat);
  door.position.set(0, 0.58, 1.28);
  group.add(tower, roof, door);

  const sails = new THREE.Group();
  sails.position.set(0, 3.65, 1.15);
  const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 12);
  hubGeo.rotateX(Math.PI / 2);
  const sparGeo = new THREE.BoxGeometry(0.14, 2.35, 0.08);
  const bladeGeo = new THREE.BoxGeometry(0.46, 1.75, 0.04);
  geometries.push(hubGeo, sparGeo, bladeGeo);

  sails.add(new THREE.Mesh(hubGeo, woodMat));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(sparGeo, woodMat);
    spar.position.y = 1.15;
    const blade = new THREE.Mesh(bladeGeo, sailMat);
    blade.position.set(0.24, 1.38, 0.03);
    arm.add(spar, blade);
    sails.add(arm);
  }
  group.add(sails);

  return { group, sails };
}

/**
 * Coastal Striped Lighthouse for Beach theme
 */
function createLighthouse(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  glowMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.78 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc8453a, roughness: 0.72 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x243447, roughness: 0.45, metalness: 0.35 });
  materials.push(whiteMat, redMat, capMat);

  for (let i = 0; i < 4; i++) {
    const rBot = 1.18 - i * 0.16;
    const rTop = 1.02 - i * 0.16;
    const segGeo = new THREE.CylinderGeometry(rTop, rBot, 1.15, 16);
    geometries.push(segGeo);
    const seg = new THREE.Mesh(segGeo, i % 2 === 0 ? whiteMat : redMat);
    seg.position.y = 0.575 + i * 1.12;
    seg.castShadow = true;
    g.add(seg);
  }
  const lampGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.65, 14);
  const domeGeo = new THREE.ConeGeometry(0.68, 0.8, 14);
  geometries.push(lampGeo, domeGeo);
  const lamp = new THREE.Mesh(lampGeo, glowMat);
  lamp.position.y = 4.82;
  const dome = new THREE.Mesh(domeGeo, capMat);
  dome.position.y = 5.52;
  g.add(lamp, dome);
  return g;
}

/**
 * Town Clock Tower / Observatory for Night Sky theme
 */
function createClockTower(
  windowGlowMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[]
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x22334a, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7b8ea3, roughness: 0.72 });
  materials.push(stoneMat, roofMat, trimMat);

  const shaftGeo = new THREE.BoxGeometry(1.85, 5.2, 1.85);
  const spireGeo = new THREE.ConeGeometry(1.55, 2.5, 4);
  const clockGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.14, 20);
  clockGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.TorusGeometry(0.58, 0.06, 10, 22);
  geometries.push(shaftGeo, spireGeo, clockGeo, rimGeo);

  const shaft = new THREE.Mesh(shaftGeo, stoneMat);
  shaft.position.y = 2.6;
  shaft.castShadow = true;
  const spire = new THREE.Mesh(spireGeo, roofMat);
  spire.position.y = 6.45;
  spire.rotation.y = Math.PI / 4;
  const clock = new THREE.Mesh(clockGeo, windowGlowMat);
  clock.position.set(0, 4.1, 0.94);
  const rim = new THREE.Mesh(rimGeo, trimMat);
  rim.position.set(0, 4.1, 1.0);
  g.add(shaft, spire, clock, rim);
  return g;
}

function buildStoryProps(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[]
): Record<SceneProp, THREE.Group> {
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe2b355, metalness: 0.85, roughness: 0.24 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffbd4a,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7d5336, roughness: 0.78 });
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xea6f82, roughness: 0.55 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x45804b, roughness: 0.72 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xf9f3e4, roughness: 0.85 });
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x3b638f, roughness: 0.62 });
  materials.push(brassMat, glowMat, woodMat, petalMat, stemMat, pageMat, coverMat);

  const lantern = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.14, 12);
  const coreGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.34, 12);
  const capGeo = new THREE.ConeGeometry(0.24, 0.2, 8);
  geometries.push(baseGeo, coreGeo, capGeo);
  const lBase = new THREE.Mesh(baseGeo, brassMat);
  lBase.position.y = 0.07;
  const lCore = new THREE.Mesh(coreGeo, glowMat);
  lCore.position.y = 0.31;
  const lCap = new THREE.Mesh(capGeo, brassMat);
  lCap.position.y = 0.56;
  lantern.add(lBase, lCore, lCap);

  const book = new THREE.Group();
  const cGeo = new THREE.BoxGeometry(0.46, 0.06, 0.58);
  const pGeo = new THREE.BoxGeometry(0.4, 0.07, 0.52);
  geometries.push(cGeo, pGeo);
  const lC = new THREE.Mesh(cGeo, coverMat);
  lC.position.set(-0.22, 0.1, 0);
  lC.rotation.z = 0.24;
  const rC = new THREE.Mesh(cGeo, coverMat);
  rC.position.set(0.22, 0.1, 0);
  rC.rotation.z = -0.24;
  const lP = new THREE.Mesh(pGeo, pageMat);
  lP.position.set(-0.21, 0.14, 0);
  lP.rotation.z = 0.24;
  const rP = new THREE.Mesh(pGeo, pageMat);
  rP.position.set(0.21, 0.14, 0);
  rP.rotation.z = -0.24;
  book.add(lC, rC, lP, rP);

  const flower = new THREE.Group();
  const stGeo = new THREE.CylinderGeometry(0.04, 0.055, 0.62, 10);
  const ceGeo = new THREE.SphereGeometry(0.14, 14, 12);
  const peGeo = new THREE.SphereGeometry(0.13, 12, 10);
  geometries.push(stGeo, ceGeo, peGeo);
  const st = new THREE.Mesh(stGeo, stemMat);
  st.position.y = 0.31;
  flower.add(st);
  const ce = new THREE.Mesh(ceGeo, glowMat);
  ce.position.y = 0.64;
  flower.add(ce);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(peGeo, petalMat);
    p.scale.set(1.18, 0.44, 0.85);
    p.position.set(Math.cos(a) * 0.22, 0.63, Math.sin(a) * 0.22);
    p.rotation.y = -a;
    flower.add(p);
  }

  const star = new THREE.Group();
  const oGeo = new THREE.OctahedronGeometry(0.24, 0);
  const hGeo = new THREE.TorusGeometry(0.35, 0.025, 10, 24);
  geometries.push(oGeo, hGeo);
  const cr = new THREE.Mesh(oGeo, glowMat);
  cr.position.y = 0.62;
  const ha = new THREE.Mesh(hGeo, brassMat);
  ha.position.y = 0.62;
  ha.rotation.x = Math.PI / 3;
  star.add(cr, ha);

  const basket = new THREE.Group();
  const bGeo = new THREE.CylinderGeometry(0.32, 0.22, 0.34, 16);
  const haGeo = new THREE.TorusGeometry(0.28, 0.03, 8, 20, Math.PI);
  const aGeo = new THREE.SphereGeometry(0.095, 12, 10);
  geometries.push(bGeo, haGeo, aGeo);
  const bowl = new THREE.Mesh(bGeo, woodMat);
  bowl.position.y = 0.17;
  const handle = new THREE.Mesh(haGeo, woodMat);
  handle.position.y = 0.32;
  basket.add(bowl, handle);
  for (let i = 0; i < 3; i++) {
    const ap = new THREE.Mesh(aGeo, petalMat);
    ap.position.set((i - 1) * 0.12, 0.36, i === 1 ? 0.06 : -0.04);
    basket.add(ap);
  }

  const none = new THREE.Group();
  [lantern, book, flower, star, basket].forEach((grp) => grp.position.set(0, 0, -0.75));
  return { lantern, book, flower, star, basket, none };
}

export function createStorybookWorld(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): WorldController {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // Shared materials
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodAlbedo, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.42, metalness: 0.72 });
  const whiteWoodMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.8 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x3b7a4a, roughness: 0.84, flatShading: true });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x386143, roughness: 0.94 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb84d,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b8,
    emissive: 0xffba42,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  materials.push(woodMat, ironMat, whiteWoodMat, foliageMat, hillMat, windowGlowMat, lampGlowMat);

  // Extended terrain ground
  const groundGeo = new THREE.CircleGeometry(46, 48);
  groundGeo.rotateX(-Math.PI / 2);
  geometries.push(groundGeo);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.groundTextures.village,
    roughness: 0.92,
    metalness: 0.02,
  });
  materials.push(groundMat);
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  // Cobblestone road strip where 2D CharAI characters stand & walk
  const roadGeo = new THREE.PlaneGeometry(34, 4.2);
  roadGeo.rotateX(-Math.PI / 2);
  geometries.push(roadGeo);
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x8e8376,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.push(roadMat);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, 0.015, 0.2);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // Rolling background hills
  const hillGeo = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
  geometries.push(hillGeo);
  const hillSpecs = [
    { x: -14, z: -17, sx: 11, sy: 4.0, sz: 8 },
    { x: 0, z: -21, sx: 15, sy: 5.2, sz: 9 },
    { x: 14, z: -16, sx: 11, sy: 4.2, sz: 8 },
    { x: -22, z: -5, sx: 9, sy: 3.2, sz: 10 },
    { x: 22, z: -4, sx: 9, sy: 3.0, sz: 10 },
  ];
  for (const h of hillSpecs) {
    const hm = new THREE.Mesh(hillGeo, hillMat);
    hm.position.set(h.x, -0.3, h.z);
    hm.scale.set(h.sx, h.sy, h.sz);
    root.add(hm);
  }

  // -------------------------------------------------------------------------
  // THEME 1: VILLAGE (European Storybook Town Street full of houses & shops)
  // -------------------------------------------------------------------------
  const villageGroup = new THREE.Group();
  const h1 = createTownHouse(
    { width: 3.4, height: 3.6, depth: 2.8, wallColor: 0xf4e4cb, roofColor: 0xb64b3b, trimColor: 0xffffff, shutterColor: 0x3b6e5c, stories: 2, hasBalcony: true },
    woodMat, windowGlowMat, geometries, materials
  );
  h1.position.set(-5.2, 0, -5.2);
  h1.rotation.y = 0.28;

  const h2 = createTownHouse(
    { width: 3.1, height: 2.8, depth: 2.5, wallColor: 0xedd3b4, roofColor: 0x8f4332, trimColor: 0xf9f4ea, shutterColor: 0xc2543e, stories: 1, hasAwning: true },
    woodMat, windowGlowMat, geometries, materials
  );
  h2.position.set(-1.3, 0, -6.2);
  h2.rotation.y = 0.05;

  const h3 = createTownHouse(
    { width: 3.5, height: 4.1, depth: 2.8, wallColor: 0xd9e3ea, roofColor: 0x3a4e6b, trimColor: 0xf5f5f5, shutterColor: 0x4b6a88, stories: 2, hasBalcony: true },
    woodMat, windowGlowMat, geometries, materials
  );
  h3.position.set(2.9, 0, -6.0);
  h3.rotation.y = -0.14;

  const h4 = createTownHouse(
    { width: 3.0, height: 3.0, depth: 2.6, wallColor: 0xf2d9d4, roofColor: 0xa64940, trimColor: 0xfff8f0, shutterColor: 0x5c7c58, stories: 2 },
    woodMat, windowGlowMat, geometries, materials
  );
  h4.position.set(6.8, 0, -4.6);
  h4.rotation.y = -0.35;

  const lampVL = createStreetLamp(ironMat, lampGlowMat, geometries);
  lampVL.position.set(-3.6, 0, -2.5);
  const lampVR = createStreetLamp(ironMat, lampGlowMat, geometries);
  lampVR.position.set(3.8, 0, -2.5);
  const benchV = createParkBench(woodMat, ironMat, geometries);
  benchV.position.set(0.6, 0, -2.85);
  const fenceVL = createFenceRow(6, whiteWoodMat, geometries);
  fenceVL.position.set(-6.4, 0, -2.9);
  const fenceVR = createFenceRow(6, whiteWoodMat, geometries);
  fenceVR.position.set(6.6, 0, -2.9);
  const treeV1 = createStorybookTree(woodMat, foliageMat, 1.05, geometries);
  treeV1.position.set(-8.6, 0, -4.2);
  const treeV2 = createStorybookTree(woodMat, foliageMat, 1.15, geometries);
  treeV2.position.set(9.4, 0, -5.8);
  villageGroup.add(h1, h2, h3, h4, lampVL, lampVR, benchV, fenceVL, fenceVR, treeV1, treeV2);
  root.add(villageGroup);

  // -------------------------------------------------------------------------
  // THEME 2: FOREST (Cozy woodland cottage + arched timber footbridge + grove)
  // -------------------------------------------------------------------------
  const forestGroup = new THREE.Group();
  const cottageF = createTownHouse(
    { width: 3.4, height: 2.5, depth: 2.6, wallColor: 0xead8be, roofColor: 0x6f432c, trimColor: 0xcab190, shutterColor: 0x456e4b, stories: 1, hasAwning: true },
    woodMat, windowGlowMat, geometries, materials
  );
  cottageF.position.set(-2.4, 0, -5.8);
  cottageF.rotation.y = 0.22;

  const cabinF = createTownHouse(
    { width: 2.8, height: 2.1, depth: 2.2, wallColor: 0x9e714c, roofColor: 0x4f3524, trimColor: 0xd9c2a2, shutterColor: 0x3b6342, stories: 1 },
    woodMat, windowGlowMat, geometries, materials
  );
  cabinF.position.set(4.5, 0, -6.5);
  cabinF.rotation.y = -0.3;

  // Forest wooden bridge arc backdrop
  const bridgeGeo = new THREE.TorusGeometry(2.2, 0.2, 8, 20, Math.PI);
  geometries.push(bridgeGeo);
  const bridge = new THREE.Mesh(bridgeGeo, woodMat);
  bridge.position.set(1.2, -0.5, -4.4);
  bridge.rotation.y = 0.1;

  const lampF = createStreetLamp(ironMat, lampGlowMat, geometries);
  lampF.position.set(-0.2, 0, -3.1);

  const forestTrees = [
    { x: -6.4, z: -4.2, s: 1.25 },
    { x: -4.2, z: -7.5, s: 1.05 },
    { x: 1.6, z: -7.8, s: 1.2 },
    { x: 6.8, z: -4.0, s: 1.3 },
    { x: -8.8, z: -2.2, s: 1.35 },
    { x: 8.8, z: -2.4, s: 1.15 },
  ];
  forestTrees.forEach((tc, i) => {
    const tr = createStorybookTree(woodMat, foliageMat, tc.s, geometries);
    tr.position.set(tc.x, 0, tc.z);
    tr.rotation.y = seededRand(i + 2) * Math.PI * 2;
    forestGroup.add(tr);
  });
  forestGroup.add(cottageF, cabinF, bridge, lampF);
  forestGroup.visible = false;
  root.add(forestGroup);

  // -------------------------------------------------------------------------
  // THEME 3: MEADOW (Windmill farmhouse + red barn + white fence + hay bales)
  // -------------------------------------------------------------------------
  const meadowGroup = new THREE.Group();
  const { group: windmill, sails: windmillSails } = createWindmill(woodMat, geometries, materials);
  windmill.position.set(-3.2, 0, -6.2);

  const barn = createTownHouse(
    { width: 4.0, height: 2.8, depth: 3.0, wallColor: 0xb24739, roofColor: 0x5c362a, trimColor: 0xf6f3ec, shutterColor: 0xf6f3ec, stories: 1 },
    woodMat, windowGlowMat, geometries, materials
  );
  barn.position.set(3.4, 0, -6.6);
  barn.rotation.y = -0.2;

  const fenceM1 = createFenceRow(9, whiteWoodMat, geometries);
  fenceM1.position.set(-4.0, 0, -2.9);
  const fenceM2 = createFenceRow(9, whiteWoodMat, geometries);
  fenceM2.position.set(4.2, 0, -2.9);

  const hayMat = new THREE.MeshStandardMaterial({ color: 0xdeb75b, roughness: 0.92 });
  materials.push(hayMat);
  const hayGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.65, 14);
  hayGeo.rotateZ(Math.PI / 2);
  geometries.push(hayGeo);
  const hay1 = new THREE.Mesh(hayGeo, hayMat);
  hay1.position.set(0.8, 0.45, -3.9);
  const hay2 = new THREE.Mesh(hayGeo, hayMat);
  hay2.position.set(1.65, 0.45, -4.1);
  meadowGroup.add(windmill, barn, fenceM1, fenceM2, hay1, hay2);
  meadowGroup.visible = false;
  root.add(meadowGroup);

  // -------------------------------------------------------------------------
  // THEME 4: NIGHT SKY (Hillside clock tower town skyline with warm lights)
  // -------------------------------------------------------------------------
  const nightGroup = new THREE.Group();
  const clockTower = createClockTower(windowGlowMat, geometries, materials);
  clockTower.position.set(0, 0, -7.2);

  const nHouseL = createTownHouse(
    { width: 3.2, height: 3.4, depth: 2.6, wallColor: 0x394b61, roofColor: 0x1e2b3d, trimColor: 0x6f849c, shutterColor: 0x263447, stories: 2, hasBalcony: true },
    woodMat, windowGlowMat, geometries, materials
  );
  nHouseL.position.set(-4.2, 0, -5.8);
  nHouseL.rotation.y = 0.25;

  const nHouseR = createTownHouse(
    { width: 3.4, height: 3.2, depth: 2.6, wallColor: 0x424a5e, roofColor: 0x222938, trimColor: 0x7b859c, shutterColor: 0x2b3242, stories: 2 },
    woodMat, windowGlowMat, geometries, materials
  );
  nHouseR.position.set(4.2, 0, -5.8);
  nHouseR.rotation.y = -0.25;

  const lampNL = createStreetLamp(ironMat, lampGlowMat, geometries);
  lampNL.position.set(-3.2, 0, -2.5);
  const lampNR = createStreetLamp(ironMat, lampGlowMat, geometries);
  lampNR.position.set(3.2, 0, -2.5);
  const benchN = createParkBench(woodMat, ironMat, geometries);
  benchN.position.set(0, 0, -2.9);
  nightGroup.add(clockTower, nHouseL, nHouseR, lampNL, lampNR, benchN);
  nightGroup.visible = false;
  root.add(nightGroup);

  // -------------------------------------------------------------------------
  // THEME 5: BEACH (Lighthouse, wooden pier, thatched cabana huts & ocean)
  // -------------------------------------------------------------------------
  const beachGroup = new THREE.Group();
  const lighthouse = createLighthouse(geometries, materials, lampGlowMat);
  lighthouse.position.set(-4.4, 0, -6.5);

  const cabana = createTownHouse(
    { width: 3.0, height: 2.0, depth: 2.4, wallColor: 0xeee0c3, roofColor: 0xc2984e, trimColor: 0xf7efe0, shutterColor: 0x3b8ea5, stories: 1, hasAwning: true },
    woodMat, windowGlowMat, geometries, materials
  );
  cabana.position.set(4.0, 0, -5.6);
  cabana.rotation.y = -0.28;

  const waterGeo = new THREE.PlaneGeometry(72, 28, 12, 6);
  waterGeo.rotateX(-Math.PI / 2);
  geometries.push(waterGeo);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x2c8bb8,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.88,
  });
  materials.push(waterMat);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, 0.04, -14.8);
  beachGroup.add(lighthouse, cabana, waterMesh);
  beachGroup.visible = false;
  root.add(beachGroup);

  // Floating magical fireflies / ambient dust motes
  const moteCount = 32;
  const moteGeo = new THREE.SphereGeometry(0.042, 8, 8);
  geometries.push(moteGeo);
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xffe89e, transparent: true, opacity: 0.72 });
  materials.push(moteMat);
  const moteInstanced = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  moteInstanced.frustumCulled = false;
  root.add(moteInstanced);

  // Moon / Sun celestial orb
  const orbGeo = new THREE.SphereGeometry(1.45, 24, 20);
  geometries.push(orbGeo);
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xfff4d1 });
  materials.push(orbMat);
  const celestialOrb = new THREE.Mesh(orbGeo, orbMat);
  celestialOrb.position.set(-7.5, 9.5, -19);
  root.add(celestialOrb);

  // Story props
  const props = buildStoryProps(geometries, materials);
  Object.values(props).forEach((grp) => {
    grp.visible = false;
    root.add(grp);
  });

  // Balanced 3-point warm/cool Studio PBR Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xaad5ff, 0x3b4a34, 0.92);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.15);
  keyLight.position.set(6.5, 11.5, 7.5);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -11;
  keyLight.shadow.camera.right = 11;
  keyLight.shadow.camera.top = 11;
  keyLight.shadow.camera.bottom = -11;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x8bc2ff, 0.85);
  rimLight.position.set(-6, 5.5, -7);
  root.add(rimLight);

  let activeSkyTex: THREE.CanvasTexture | null = null;
  let activePropKey: SceneProp = 'none';
  let currentThemeKey = '';
  const scratchDummy = new THREE.Object3D();

  return {
    root,
    applySceneAtmosphere: (scene, theme, timeOfDay, prop) => {
      const signature = `${theme}_${timeOfDay}`;
      if (signature !== currentThemeKey) {
        currentThemeKey = signature;
        if (activeSkyTex) activeSkyTex.dispose();
        activeSkyTex = createSkyGradientTexture(timeOfDay, theme);
        scene.background = activeSkyTex;

        groundMat.map = textures.groundTextures[theme];
        groundMat.needsUpdate = true;

        const isNight = timeOfDay === 'night' || theme === 'night_sky';
        const isSunset = timeOfDay === 'sunset';

        const fogHex = isNight ? 0x182b44 : isSunset ? 0xd6967a : timeOfDay === 'morning' ? 0xcfe4f3 : 0xb7dcf2;
        scene.fog = new THREE.FogExp2(fogHex, isNight ? 0.026 : 0.02);

        windowGlowMat.emissiveIntensity = isNight ? 1.85 : isSunset ? 1.15 : 0.35;
        lampGlowMat.emissiveIntensity = isNight ? 2.2 : isSunset ? 1.4 : 0.45;

        if (isNight) {
          keyLight.color.setHex(0xb8d4ff);
          keyLight.intensity = 1.15;
          hemiLight.color.setHex(0x4b6e9e);
          hemiLight.groundColor.setHex(0x1b2938);
          hemiLight.intensity = 0.72;
          celestialOrb.material.color.setHex(0xfff2c2);
          celestialOrb.position.set(6.5, 8.8, -18);
          moteMat.opacity = 0.92;
        } else if (isSunset) {
          keyLight.color.setHex(0xffb67a);
          keyLight.intensity = 2.2;
          hemiLight.color.setHex(0x8899cc);
          hemiLight.groundColor.setHex(0x4a3b34);
          hemiLight.intensity = 0.85;
          celestialOrb.material.color.setHex(0xffa764);
          celestialOrb.position.set(-7.0, 5.2, -19);
          moteMat.opacity = 0.65;
        } else {
          keyLight.color.setHex(0xfff1d6);
          keyLight.intensity = 2.15;
          hemiLight.color.setHex(0x9fd0ff);
          hemiLight.groundColor.setHex(0x445a3d);
          hemiLight.intensity = 0.95;
          celestialOrb.material.color.setHex(0xfff8dc);
          celestialOrb.position.set(-8.0, 10.5, -19);
          moteMat.opacity = 0.42;
        }

        villageGroup.visible = theme === 'village';
        forestGroup.visible = theme === 'forest';
        meadowGroup.visible = theme === 'meadow';
        nightGroup.visible = theme === 'night_sky';
        beachGroup.visible = theme === 'beach';

        roadMesh.visible = theme === 'village' || theme === 'night_sky' || theme === 'forest';
        roadMat.color.setHex(theme === 'night_sky' ? 0x3b4452 : theme === 'forest' ? 0x7c654d : 0x8f8578);
        hillMat.color.setHex(
          theme === 'night_sky' ? 0x1d3145 : theme === 'beach' ? 0xc4a97d : theme === 'forest' ? 0x2d5539 : 0x467346
        );
      }

      if (activePropKey !== prop) {
        activePropKey = prop;
        (Object.keys(props) as SceneProp[]).forEach((k) => {
          props[k].visible = k === prop;
        });
      }
    },

    update: (time) => {
      // Rotate meadow windmill sails continuously
      if (meadowGroup.visible) {
        windmillSails.rotation.z = -time * 0.45;
      }

      // Gentle ocean heave in beach theme
      if (beachGroup.visible) {
        waterMesh.position.y = 0.04 + Math.sin(time * 1.6) * 0.05;
      }

      // Floating dust motes / fireflies
      for (let i = 0; i < moteCount; i++) {
        const angle = seededRand(i + 10) * Math.PI * 2 + time * (0.07 + (i % 4) * 0.025);
        const radius = 2.0 + seededRand(i + 50) * 7.5;
        const y = 0.8 + seededRand(i + 90) * 3.8 + Math.sin(time * 1.5 + i) * 0.25;
        const pulse = 0.6 + Math.sin(time * 3.0 + i * 1.7) * 0.35;
        scratchDummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius - 2.4);
        scratchDummy.scale.setScalar(pulse);
        scratchDummy.updateMatrix();
        moteInstanced.setMatrixAt(i, scratchDummy.matrix);
      }
      moteInstanced.instanceMatrix.needsUpdate = true;

      if (activePropKey === 'star') {
        props.star.rotation.y = time * 1.4;
        props.star.position.y = Math.sin(time * 2.4) * 0.14;
      }
    },

    dispose: () => {
      if (activeSkyTex) activeSkyTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
