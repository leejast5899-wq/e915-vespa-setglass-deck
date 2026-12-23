// Upgraded Vespa Pride 3D Scene (Three.js r181, HDRI studio reflections, GPU tiering, zero texture leaks).
import * as THREE from 'three';
import {
  CAMERAS, CALIPERS, EXHAUSTS, GRIPS, LIVERIES, SHOCKS, TRIMS, findById
} from './config.js';
import { createStudioEnvMap } from './env-map.js';
import { VespaOrbitController } from './orbit-controller.js';

function makeCrosswalkTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#242936';
  ctx.fillRect(0, 0, 1024, 1024);
  const stripes = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'];
  const w = 1024 / 6;
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(i * w + 10, 140, w - 20, 744);
  });
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TAIPEI PRIDE', 512, 955);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePaintTexture(colors) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  colors.forEach((col, idx) => g.addColorStop(idx / Math.max(1, colors.length - 1), col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTiTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#eab308');
  g.addColorStop(0.45, '#a855f7');
  g.addColorStop(0.75, '#3b82f6');
  g.addColorStop(1, '#22d3ee');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStickerTex(txt) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#140f24';
  ctx.fillRect(0, 0, 256, 96);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#ff4d8d');
  grad.addColorStop(0.5, '#facc15');
  grad.addColorStop(1, '#22d3ee');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, 128, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePlateTex(txt) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#e40303');
  grad.addColorStop(0.5, '#ffed00');
  grad.addColorStop(1, '#732982');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 18);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 40px "SF Mono", Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt || 'PRIDE-946', 128, 74);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDashDialTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(64, 64, 48, Math.PI * 0.78, Math.PI * 2.22);
  ctx.stroke();
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.78 + (i / 8) * Math.PI * 1.44;
    ctx.strokeStyle = i >= 6 ? '#ff4d8d' : '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34);
    ctx.lineTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
    ctx.stroke();
  }
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(86, 40);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(64, 64, 6, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeFlagTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');
  ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * 32, 256, 32);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function replaceTexture(mat, newTex) {
  const old = mat.map;
  mat.map = newTex;
  mat.needsUpdate = true;
  if (old && old !== newTex) old.dispose();
}

export function createVespaScene(canvas, options = {}) {
  const stageWrap = canvas.parentElement;
  const onUserInteract = options.onUserInteract || (() => {});

  // Lightweight GPU tiering
  const isLowTier = (navigator.hardwareConcurrency || 6) <= 4;
  const maxDpr = isLowTier ? 1.5 : 2;
  const shadowSize = isLowTier ? 512 : 1024;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(stageWrap.clientWidth || 390, stageWrap.clientHeight || 600, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c0816');
  scene.fog = new THREE.Fog('#0c0816', 7.5, 21);

  const camera = new THREE.PerspectiveCamera(
    40,
    (stageWrap.clientWidth || 390) / Math.max(1, stageWrap.clientHeight || 600),
    0.1,
    100
  );
  camera.position.set(3.25, 1.62, 3.55);

  let currentCameraId = 'hero';
  let autoSpin = true;
  let bikeRotGoal = null;
  let bottomInsetPx = 0;
  let currentShowroom = 'ximen';
  let currentUnderglow = 'rainbow';
  let currentExhaust = 'akrapovic';
  let revShake = 0;
  let flameLife = 0;

  const controls = new VespaOrbitController(camera, canvas, {
    minDistance: 1.25,
    maxDistance: 9.5,
    onInteractStart: () => {
      bikeRotGoal = null;
      onUserInteract();
    },
    onDoubleTap: () => {
      setCameraPreset(currentCameraId, false);
    }
  });

  // Procedural HDRI Environment Map
  let envPack = createStudioEnvMap(renderer, 'ximen');
  scene.environment = envPack.texture;

  function applyEnv(showroomId) {
    if (envPack) envPack.envRT.dispose();
    envPack = createStudioEnvMap(renderer, showroomId);
    scene.environment = envPack.texture;
  }

  // Lighting
  const hemiLight = new THREE.HemisphereLight('#c4b5fd', '#1e1b4b', 0.82);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff5eb', 2.15);
  keyLight.position.set(3.8, 6.2, 3.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -2.2;
  keyLight.shadow.camera.right = 2.2;
  keyLight.shadow.camera.top = 2.2;
  keyLight.shadow.camera.bottom = -2.2;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const frontFill = new THREE.DirectionalLight('#e0f2fe', 0.9);
  frontFill.position.set(3, 1.5, 5);
  scene.add(frontFill);

  const rimPink = new THREE.PointLight('#ff3b8d', 4.6, 12);
  rimPink.position.set(-3.2, 2.2, -2.5);
  scene.add(rimPink);

  const rimCyan = new THREE.PointLight('#22d3ee', 4.0, 12);
  rimCyan.position.set(3.2, 2.0, -2.8);
  scene.add(rimCyan);

  const underLight = new THREE.PointLight('#ff4d8d', 2.8, 3.8);
  underLight.position.set(0, 0.16, 0);
  scene.add(underLight);

  // Stage
  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  const floorMat = new THREE.MeshStandardMaterial({
    color: '#141022',
    roughness: 0.24,
    metalness: 0.56,
    envMapIntensity: 0.9
  });
  const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(7.5, 64), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  stageGroup.add(floorMesh);

  const ringMat = new THREE.MeshBasicMaterial({ color: '#ff4d8d', side: THREE.DoubleSide });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.72, 1.80, 64), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.004;
  stageGroup.add(ringMesh);

  const pillarsGroup = new THREE.Group();
  ['#ff3b8d', '#22d3ee', '#a855f7', '#ff8a3d'].forEach((col, i) => {
    const ang = -Math.PI * 0.78 + i * 0.48;
    const pMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 3.8, 16),
      new THREE.MeshBasicMaterial({ color: col })
    );
    pMesh.position.set(Math.cos(ang) * 4.2, 1.9, Math.sin(ang) * 4.2);
    pillarsGroup.add(pMesh);
  });
  stageGroup.add(pillarsGroup);

  const crosswalkTex = makeCrosswalkTexture();
  const tiTex = makeTiTexture();
  const dashDialTex = makeDashDialTex();
  const flagTex = makeFlagTex();

  // Shared PBR Materials enhanced for HDRI clearcoat reflections
  const paintMat = new THREE.MeshPhysicalMaterial({
    map: makePaintTexture(LIVERIES[0].colors),
    roughness: 0.12,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.94,
    roughness: 0.12,
    envMapIntensity: 1.35
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    metalness: 0.86,
    roughness: 0.22,
    envMapIntensity: 1.1
  });
  const darkRubberMat = new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.86, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: '#8b4e2b', roughness: 0.62 });
  const caliperMat = new THREE.MeshPhysicalMaterial({
    color: '#dc2626',
    metalness: 0.58,
    roughness: 0.18,
    clearcoat: 0.95,
    envMapIntensity: 1.25
  });
  const discOuterMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.92, roughness: 0.18 });
  const discInnerMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.88, roughness: 0.22 });
  const springMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.45, roughness: 0.28 });
  const reservoirMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.92, roughness: 0.18 });
  const leverMat = new THREE.MeshStandardMaterial({ color: '#ef4444', metalness: 0.86, roughness: 0.2 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.78 });
  const underglowMat = new THREE.MeshBasicMaterial({ color: '#ff4d8d' });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: '#ff1f4b' });
  const turnLightMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  const stickerMat = new THREE.MeshBasicMaterial({ map: makeStickerTex('LOVE WINS') });
  const plateMat = new THREE.MeshBasicMaterial({ map: makePlateTex('PRIDE-946') });

  const vespa = new THREE.Group();
  scene.add(vespa);

  // Wheels
  function createWheel(xPos) {
    const wg = new THREE.Group();
    wg.position.set(xPos, 0.30, 0);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.082, 20, 44), darkRubberMat);
    tire.castShadow = true;
    wg.add(tire);
    const wallL = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.025, 12, 40), wallMat);
    wallL.position.z = 0.068;
    const wallR = wallL.clone();
    wallR.position.z = -0.068;
    wg.add(wallL, wallR);
    const rimRing = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.10, 24), rimMat);
    rimRing.rotation.x = Math.PI / 2;
    wg.add(rimRing);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.115), rimMat);
      sp.rotation.z = (i * Math.PI) / 5;
      wg.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.13, 16), trimMat);
    hub.rotation.x = Math.PI / 2;
    wg.add(hub);
    return wg;
  }
  vespa.add(createWheel(-0.62), createWheel(0.76));

  // Front Brake Assembly
  const brakeGroup = new THREE.Group();
  brakeGroup.position.set(0.76, 0.30, 0.095);

  const discOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.012, 32), discOuterMat);
  discOuter.rotation.x = Math.PI / 2;
  const discInner = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.015, 20), discInnerMat);
  discInner.rotation.x = Math.PI / 2;
  brakeGroup.add(discOuter, discInner);

  const waveTeeth = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.022, 0.013), discOuterMat);
    const a = (i / 12) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * 0.142, Math.sin(a) * 0.142, 0);
    tooth.rotation.z = a;
    waveTeeth.add(tooth);
  }
  brakeGroup.add(waveTeeth);

  const drillGroup = new THREE.Group();
  drillGroup.visible = false;
  for (let i = 0; i < 16; i++) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 8), darkRubberMat);
    h.rotation.x = Math.PI / 2;
    const a = (i / 16) * Math.PI * 2;
    h.position.set(Math.cos(a) * 0.118, Math.sin(a) * 0.118, 0);
    drillGroup.add(h);
  }
  brakeGroup.add(drillGroup);

  const caliperGroup = new THREE.Group();
  caliperGroup.position.set(-0.088, -0.072, 0.016);
  caliperGroup.rotation.z = -0.65;
  const calBody = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.06, 0.048), caliperMat);
  const calPiston1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.054, 16), trimMat);
  calPiston1.rotation.x = Math.PI / 2;
  calPiston1.position.x = -0.019;
  const calPiston2 = calPiston1.clone();
  calPiston2.position.x = 0.019;
  caliperGroup.add(calBody, calPiston1, calPiston2);
  brakeGroup.add(caliperGroup);
  vespa.add(brakeGroup);

  // Shocks
  function createShock(x, y, z, rotZ, scaleVal = 1) {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.z = rotZ;
    sg.scale.setScalar(scaleVal);
    const damper = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 12), trimMat);
    sg.add(damper);
    for (let i = -4; i <= 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 16), springMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = i * 0.022;
      sg.add(coil);
    }
    const res = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 14), reservoirMat);
    res.position.set(-0.042, 0.05, 0.022);
    sg.add(res);
    return sg;
  }
  const frontShock = createShock(0.73, 0.36, 0.132, 0.22, 0.78);
  const rearShockL = createShock(-0.56, 0.45, 0.24, -0.18, 1.0);
  const rearShockR = createShock(-0.56, 0.45, -0.24, -0.18, 1.0);
  rearShockR.visible = false;
  vespa.add(frontShock, rearShockL, rearShockR);

  // Rear Body Variants
  const rearBodyGroup = new THREE.Group();
  const rearBody = new THREE.Mesh(new THREE.SphereGeometry(0.37, 36, 28), paintMat);
  rearBody.scale.set(1.48, 0.82, 0.86);
  rearBody.position.set(-0.56, 0.57, 0);
  rearBody.castShadow = true;
  rearBodyGroup.add(rearBody);
  [-0.19, 0.19].forEach((z) => {
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 22), paintMat);
    cowl.scale.set(1.55, 0.72, 0.45);
    cowl.position.set(-0.55, 0.54, z);
    cowl.castShadow = true;
    rearBodyGroup.add(cowl);
  });
  vespa.add(rearBodyGroup);

  const gtsGills = new THREE.Group();
  gtsGills.visible = false;
  [-0.31, 0.31].forEach((z) => {
    for (let i = 0; i < 3; i++) {
      const gill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.025), trimMat);
      gill.position.set(-0.46 - i * 0.05, 0.58 - i * 0.035, z);
      gill.rotation.z = 0.25;
      gtsGills.add(gill);
    }
  });
  vespa.add(gtsGills);

  const pxGroup = new THREE.Group();
  pxGroup.visible = false;
  [-0.22, 0.22].forEach((z) => {
    const boxCowl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.30, 0.16), paintMat);
    boxCowl.position.set(-0.57, 0.52, z);
    boxCowl.castShadow = true;
    pxGroup.add(boxCowl);
  });
  const spareTire = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.065, 16, 32), darkRubberMat);
  spareTire.position.set(-0.55, 0.52, -0.30);
  pxGroup.add(spareTire);
  vespa.add(pxGroup);

  // Tail light & turn signals recessed nicely onto rear body contour
  const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.15), trimMat);
  tailHousing.position.set(-1.05, 0.66, 0);
  const tailLens = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.056, 0.12), tailLightMat);
  tailLens.position.set(-1.082, 0.66, 0);
  vespa.add(tailHousing, tailLens);

  [-0.14, 0.14].forEach((z) => {
    const blinkR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.055), turnLightMat);
    blinkR.position.set(-1.08, 0.60, z);
    vespa.add(blinkR);
  });

  const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.014, 10, 24, Math.PI), trimMat);
  grabRail.rotation.x = Math.PI / 2;
  grabRail.rotation.z = Math.PI / 2;
  grabRail.position.set(-0.75, 0.85, 0);
  vespa.add(grabRail);

  // Side Kickstand (New detail!)
  const kickLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.28, 10), trimMat);
  kickLeg.position.set(0.04, 0.15, -0.22);
  kickLeg.rotation.x = -0.58;
  kickLeg.rotation.z = 0.22;
  const kickFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12), darkRubberMat);
  kickFoot.position.set(0.02, 0.01, -0.29);
  vespa.add(kickLeg, kickFoot);

  // Floorboard & Spine
  const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.46), paintMat);
  floorboard.position.set(0.06, 0.29, 0);
  floorboard.castShadow = true;
  vespa.add(floorboard);
  const floorMats = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.015, 0.36), darkRubberMat);
  floorMats.position.set(0.05, 0.33, 0);
  vespa.add(floorMats);
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.65, 20), paintMat);
  tunnel.rotation.z = Math.PI / 2;
  tunnel.position.set(0.06, 0.35, 0);
  vespa.add(tunnel);

  // Front Legshield, Classic Tie & 3 Horncast Louvers (New detail!)
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0.51, 0.68, 0);
  shieldGroup.rotation.z = 0.28;
  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.27, 0.78, 28, 1, false, -Math.PI * 0.46, Math.PI * 0.92),
    paintMat
  );
  shield.rotation.y = Math.PI / 2;
  shield.scale.set(1, 1, 0.68);
  shield.castShadow = true;
  shieldGroup.add(shield);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.078), trimMat);
  tie.position.set(0.18, 0.02, 0);
  shieldGroup.add(tie);
  for (let i = 0; i < 3; i++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.052), darkRubberMat);
    louver.position.set(0.205, 0.06 - i * 0.052, 0);
    shieldGroup.add(louver);
  }
  [-0.14, 0.14].forEach((z) => {
    const blinkF = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.028, 0.055), turnLightMat);
    blinkF.position.set(0.17, -0.06, z);
    shieldGroup.add(blinkF);
  });
  vespa.add(shieldGroup);

  // Front Sticker
  const stickerPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.095), stickerMat);
  stickerPlate.position.set(0.71, 0.76, 0);
  stickerPlate.rotation.y = Math.PI / 2;
  stickerPlate.rotation.x = -0.28;
  vespa.add(stickerPlate);

  // Front Fork & Mudguard
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 14), trimMat);
  fork.position.set(0.69, 0.56, 0);
  fork.rotation.z = 0.25;
  vespa.add(fork);
  const fender = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42),
    paintMat
  );
  fender.scale.set(1.15, 0.75, 0.65);
  fender.position.set(0.75, 0.41, 0);
  fender.rotation.z = -0.22;
  fender.castShadow = true;
  vespa.add(fender);

  // Saddles
  const stdSaddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.44, 12, 24), saddleMat);
  stdSaddle.rotation.z = Math.PI / 2;
  stdSaddle.scale.set(0.65, 1, 1.12);
  stdSaddle.position.set(-0.36, 0.87, 0);
  stdSaddle.castShadow = true;
  vespa.add(stdSaddle);

  const v946Saddle = new THREE.Group();
  v946Saddle.visible = false;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.16), trimMat);
  arm.position.set(-0.26, 0.76, 0);
  arm.rotation.z = 0.52;
  const floatSeat = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 10, 20), saddleMat);
  floatSeat.rotation.z = Math.PI / 2;
  floatSeat.scale.set(0.52, 1, 1.08);
  floatSeat.position.set(-0.36, 0.89, 0);
  v946Saddle.add(arm, floatSeat);
  vespa.add(v946Saddle);

  // Handlebar, Illuminated Gauge Dial (New detail!), Levers & Grips
  const headCowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), paintMat);
  headCowl.scale.set(1.05, 0.85, 1.35);
  headCowl.position.set(0.56, 1.15, 0);
  vespa.add(headCowl);

  const dashDial = new THREE.Mesh(
    new THREE.CircleGeometry(0.056, 24),
    new THREE.MeshBasicMaterial({ map: dashDialTex })
  );
  dashDial.position.set(0.422, 1.185, 0);
  dashDial.rotation.order = 'YXZ';
  dashDial.rotation.set(-0.35, -Math.PI / 2, 0);
  vespa.add(dashDial);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.64, 16), trimMat);
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(0.52, 1.15, 0);
  vespa.add(handlebar);

  [-0.28, 0.28].forEach((z) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.13, 14), gripMat);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.52, 1.15, z);
    vespa.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.015, 0.13), leverMat);
    lever.position.set(0.57, 1.14, z * 0.94);
    lever.rotation.y = z > 0 ? 0.18 : -0.18;
    vespa.add(lever);
  });

  // Headlight Variants
  const lensMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const headRoundGroup = new THREE.Group();
  const bezelR = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 12, 28), trimMat);
  bezelR.rotation.y = Math.PI / 2;
  bezelR.position.set(0.68, 1.15, 0);
  const lensR = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), lensMat);
  lensR.rotation.y = Math.PI / 2;
  lensR.position.set(0.686, 1.15, 0);
  headRoundGroup.add(bezelR, lensR);
  vespa.add(headRoundGroup);

  const headHexGroup = new THREE.Group();
  const hexBody = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 6), trimMat);
  hexBody.rotation.z = Math.PI / 2;
  hexBody.position.set(0.68, 1.15, 0);
  const hexLens = new THREE.Mesh(new THREE.CircleGeometry(0.088, 6), lensMat);
  hexLens.rotation.y = Math.PI / 2;
  hexLens.position.set(0.702, 1.15, 0);
  headHexGroup.add(hexBody, hexLens);
  vespa.add(headHexGroup);
  headRoundGroup.visible = false;
  headHexGroup.visible = true;

  const beamConeMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 24, 1, true), beamConeMat);
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.set(1.78, 1.05, 0);
  vespa.add(beamCone);

  // 4 Mirror Sets
  const tiPipeMat = new THREE.MeshStandardMaterial({
    map: tiTex,
    metalness: 0.9,
    roughness: 0.16,
    envMapIntensity: 1.3
  });
  const mirrorSets = {
    round_chrome: new THREE.Group(),
    horn_black: new THREE.Group(),
    bar_end: new THREE.Group(),
    hex_ti: new THREE.Group()
  };
  [-1, 1].forEach((side) => {
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 10), trimMat);
    s1.position.set(0.52, 1.27, side * 0.24);
    s1.rotation.x = side * 0.25;
    const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.018, 20), trimMat);
    m1.rotation.z = Math.PI / 2;
    m1.position.set(0.52, 1.38, side * 0.29);
    mirrorSets.round_chrome.add(s1, m1);

    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8), darkRubberMat);
    s2.position.set(0.52, 1.21, side * 0.27);
    s2.rotation.x = side * 0.55;
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 0.12), darkRubberMat);
    m2.position.set(0.50, 1.26, side * 0.34);
    m2.rotation.x = side * 0.15;
    mirrorSets.horn_black.add(s2, m2);

    const s3 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 10), trimMat);
    s3.rotation.x = Math.PI / 2;
    s3.position.set(0.52, 1.15, side * 0.35);
    const m3 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 20), darkRubberMat);
    m3.rotation.z = Math.PI / 2;
    m3.position.set(0.50, 1.21, side * 0.37);
    mirrorSets.bar_end.add(s3, m3);

    const s4 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.17, 10), tiPipeMat);
    s4.position.set(0.52, 1.23, side * 0.26);
    s4.rotation.x = side * 0.35;
    const m4 = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 6), tiPipeMat);
    m4.rotation.z = Math.PI / 2;
    m4.position.set(0.51, 1.31, side * 0.32);
    mirrorSets.hex_ti.add(s4, m4);
  });
  Object.entries(mirrorSets).forEach(([k, g]) => {
    g.visible = k === 'bar_end';
    vespa.add(g);
  });

  // 4 Exhaust Systems + Backfire Flame Cone
  const exhaustSets = {
    stock: new THREE.Group(),
    akrapovic: new THREE.Group(),
    polini: new THREE.Group(),
    ti: new THREE.Group()
  };
  const carbonMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.34, metalness: 0.48 });

  const exS1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 12), trimMat);
  exS1.rotation.z = Math.PI / 2;
  exS1.position.set(-0.62, 0.24, 0.21);
  const exS2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.34, 16), trimMat);
  exS2.rotation.z = Math.PI / 2;
  exS2.position.set(-0.82, 0.25, 0.21);
  const exSM = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), darkRubberMat);
  exSM.rotation.y = -Math.PI / 2;
  exSM.position.set(-0.992, 0.25, 0.21);
  exhaustSets.stock.add(exS1, exS2, exSM);

  const exA1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.38, 12), trimMat);
  exA1.rotation.z = Math.PI / 2;
  exA1.position.set(-0.60, 0.24, 0.22);
  const exA2 = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.42, 6), carbonMat);
  exA2.rotation.z = Math.PI / 2 - 0.16;
  exA2.position.set(-0.85, 0.30, 0.23);
  const exA3 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.08, 6), darkRubberMat);
  exA3.rotation.z = Math.PI / 2 - 0.16;
  exA3.position.set(-1.05, 0.33, 0.23);
  exhaustSets.akrapovic.add(exA1, exA2, exA3);

  const exP1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.45, 14), darkRubberMat);
  exP1.rotation.z = Math.PI / 2 - 0.28;
  exP1.position.set(-0.75, 0.29, 0.22);
  const exP2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.26, 16),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.72, roughness: 0.2 })
  );
  exP2.rotation.z = Math.PI / 2 - 0.28;
  exP2.position.set(-0.92, 0.34, 0.22);
  exhaustSets.polini.add(exP1, exP2);

  const exT1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.40, 14), tiPipeMat);
  exT1.rotation.z = Math.PI / 2 - 0.12;
  exT1.position.set(-0.63, 0.25, 0.22);
  const exT2 = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.048, 0.40, 20), tiPipeMat);
  exT2.rotation.z = Math.PI / 2 - 0.18;
  exT2.position.set(-0.88, 0.30, 0.23);
  exhaustSets.ti.add(exT1, exT2);

  Object.entries(exhaustSets).forEach(([k, g]) => {
    g.visible = k === 'akrapovic';
    vespa.add(g);
  });

  // Backfire flame cone
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#fb923c',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const flameCone = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.42, 16), flameMat);
  flameCone.rotation.z = Math.PI / 2 + 0.16;
  flameCone.position.set(-1.24, 0.35, 0.23);
  flameCone.visible = false;
  vespa.add(flameCone);

  // Underglow Neon
  const underglowBars = [];
  [-0.18, 0.18].forEach((z) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.022, 0.03), underglowMat);
    bar.position.set(0.05, 0.23, z);
    vespa.add(bar);
    underglowBars.push(bar);
  });

  // Windshields
  const wsSmoke = new THREE.Group();
  const wsSmokeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.18, 0.20, 20, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
    new THREE.MeshPhysicalMaterial({ color: '#1e293b', transparent: true, opacity: 0.65, roughness: 0.08, side: THREE.DoubleSide })
  );
  wsSmokeMesh.rotation.y = Math.PI / 2;
  wsSmokeMesh.rotation.z = -0.18;
  wsSmokeMesh.position.set(0.50, 1.31, 0);
  wsSmoke.add(wsSmokeMesh);
  vespa.add(wsSmoke);

  const wsTall = new THREE.Group();
  wsTall.visible = false;
  const wsTallMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.20, 0.38, 24, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
    new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.34, roughness: 0.05, side: THREE.DoubleSide })
  );
  wsTallMesh.rotation.y = Math.PI / 2;
  wsTallMesh.rotation.z = -0.14;
  wsTallMesh.position.set(0.47, 1.39, 0);
  wsTall.add(wsTallMesh);
  vespa.add(wsTall);

  // Crash bars
  const crashbarGroup = new THREE.Group();
  [-0.25, 0.25].forEach((z) => {
    const g = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 10, 28, Math.PI * 1.1), trimMat);
    g.rotation.y = Math.PI / 2;
    g.position.set(-0.55, 0.54, z * 1.25);
    crashbarGroup.add(g);
  });
  const fg = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.014, 10, 28, Math.PI), trimMat);
  fg.rotation.x = Math.PI / 2;
  fg.rotation.z = -Math.PI / 2;
  fg.position.set(0.54, 0.42, 0);
  crashbarGroup.add(fg);
  vespa.add(crashbarGroup);

  // License Plate (readable outward from behind)
  const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), plateMat);
  plateMesh.position.set(-1.18, 0.48, 0);
  plateMesh.rotation.y = -Math.PI / 2;
  vespa.add(plateMesh);

  // Rear Rack & Accessories
  const rackGroup = new THREE.Group();
  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.024, 0.26), trimMat);
  rackFrame.position.set(-0.92, 0.84, 0);
  rackGroup.add(rackFrame);

  const flagGroup = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.70, 10), trimMat);
  pole.position.set(-0.96, 1.18, 0.10);
  flagGroup.add(pole);
  const flagGeo = new THREE.PlaneGeometry(0.46, 0.30, 18, 6);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.58 })
  );
  flagMesh.position.set(-1.19, 1.38, 0.10);
  flagGroup.add(flagMesh);
  rackGroup.add(flagGroup);

  const caseGroup = new THREE.Group();
  caseGroup.visible = false;
  const suitcase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.32), new THREE.MeshStandardMaterial({ color: '#9c522b', roughness: 0.6 }));
  suitcase.position.set(-0.94, 0.97, 0);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.25, 0.04), new THREE.MeshStandardMaterial({ color: '#f5c249' }));
  strap.position.set(-0.94, 0.97, 0.08);
  caseGroup.add(suitcase, strap);
  rackGroup.add(caseGroup);

  const basketGroup = new THREE.Group();
  basketGroup.visible = false;
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), new THREE.MeshStandardMaterial({ color: '#d99b52', roughness: 0.85 }));
  basket.position.set(-0.94, 0.96, 0);
  basketGroup.add(basket);
  [-0.06, 0.06].forEach((z, idx) => {
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14), new THREE.MeshStandardMaterial({ color: '#facc15' }));
    fl.rotation.z = 0.5;
    fl.position.set(-0.94 + idx * 0.04, 1.13, z);
    basketGroup.add(fl);
  });
  rackGroup.add(basketGroup);
  vespa.add(rackGroup);

  // Rainbow Exhaust Bubbles
  const particles = [];
  const bubbleGeo = new THREE.SphereGeometry(0.064, 12, 12);
  const bubbleCols = ['#ff3b5c', '#ff8a3d', '#fde047', '#34d399', '#38bdf8', '#a855f7'];
  function spawnBubbles(count) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: bubbleCols[i % bubbleCols.length],
        transparent: true,
        opacity: 0.94
      });
      const m = new THREE.Mesh(bubbleGeo, mat);
      m.position.set(
        -1.10 - Math.random() * 0.15,
        0.30 + (Math.random() - 0.5) * 0.09,
        0.22 + (Math.random() - 0.5) * 0.10
      );
      m.scale.setScalar(0.55 + Math.random() * 1.1);
      m.userData = {
        vx: -1.45 - Math.random() * 1.4,
        vy: 0.55 + Math.random() * 1.15,
        vz: (Math.random() - 0.5) * 0.72,
        life: 1.0
      };
      vespa.add(m);
      particles.push(m);
    }
  }
  spawnBubbles(8);

  // State application
  function applyState(state) {
    // Model
    headRoundGroup.visible = state.model !== 'sprint';
    headHexGroup.visible = state.model === 'sprint';
    stdSaddle.visible = state.model !== 'v946';
    v946Saddle.visible = state.model === 'v946';
    rearBodyGroup.visible = state.model !== 'px';
    pxGroup.visible = state.model === 'px';
    gtsGills.visible = state.model === 'gts';
    rearShockR.visible = state.model === 'gts';
    if (state.model === 'gts') rearBodyGroup.scale.set(1.12, 1.06, 1.16);
    else if (state.model === 'v946') rearBodyGroup.scale.set(1.06, 0.78, 0.86);
    else rearBodyGroup.scale.set(1, 1, 1);

    // Livery & finish
    const liv = findById(LIVERIES, state.livery);
    replaceTexture(paintMat, makePaintTexture(liv.colors));
    if (state.finish === 'gloss') {
      paintMat.roughness = 0.12; paintMat.metalness = 0.22; paintMat.clearcoat = 1.0; paintMat.clearcoatRoughness = 0.06;
    } else if (state.finish === 'matte') {
      paintMat.roughness = 0.68; paintMat.metalness = 0.12; paintMat.clearcoat = 0.1; paintMat.clearcoatRoughness = 0.5;
    } else {
      paintMat.roughness = 0.20; paintMat.metalness = 0.74; paintMat.clearcoat = 0.96; paintMat.clearcoatRoughness = 0.08;
    }

    // Saddle
    saddleMat.color.set(state.saddle);

    // Caliper
    const cal = findById(CALIPERS, state.caliper);
    caliperMat.map = cal.ti ? tiTex : null;
    caliperMat.color.set(cal.ti ? '#ffffff' : cal.color);
    caliperMat.needsUpdate = true;

    // Disc
    waveTeeth.visible = state.disc === 'goldwave';
    drillGroup.visible = state.disc === 'drilled';
    discInnerMat.color.set(state.disc === 'goldwave' ? '#eab308' : state.disc === 'drilled' ? '#38bdf8' : '#64748b');

    // Shock
    const sh = findById(SHOCKS, state.shock);
    springMat.color.set(sh.spring);
    reservoirMat.color.set(sh.res);

    // Exhaust
    currentExhaust = state.exhaust;
    Object.entries(exhaustSets).forEach(([k, g]) => { g.visible = k === state.exhaust; });
    const ex = findById(EXHAUSTS, state.exhaust);
    flameMat.color.set(ex.flame || '#fb923c');

    // Rim & Tire
    rimMat.map = state.rim === 'rainbow' ? tiTex : null;
    rimMat.color.set(state.rim === 'black' ? '#18181b' : state.rim === 'rainbow' ? '#ffffff' : '#cbd5e1');
    rimMat.needsUpdate = true;
    wallMat.color.set(state.tire === 'white' ? '#f8fafc' : state.tire === 'neon' ? '#ff4d8d' : '#18181b');

    // Mirror
    Object.entries(mirrorSets).forEach(([k, g]) => { g.visible = k === state.mirror; });

    // Trim & Grip
    const tr = findById(TRIMS, state.trim);
    trimMat.map = tr.ti ? tiTex : null;
    trimMat.color.set(tr.ti ? '#ffffff' : tr.color);
    trimMat.needsUpdate = true;
    const gr = findById(GRIPS, state.grip);
    leverMat.color.set(gr.lever);
    gripMat.color.set(gr.grip);

    // Windshield & Rack
    wsSmoke.visible = state.windshield === 'smoke';
    wsTall.visible = state.windshield === 'tall';
    rackGroup.visible = state.rack !== 'none';
    flagGroup.visible = state.rack === 'flag';
    caseGroup.visible = state.rack === 'case';
    basketGroup.visible = state.rack === 'basket';

    // Sticker & Plate (with proper old texture disposal)
    replaceTexture(stickerMat, makeStickerTex(state.sticker));
    replaceTexture(plateMat, makePlateTex(state.plate));

    // Toggles
    crashbarGroup.visible = state.crashbar;
    beamCone.visible = state.headlight;
    lensMat.color.set(state.headlight ? '#fef08a' : '#475569');

    // Underglow
    currentUnderglow = state.underglow;
    const ugOff = state.underglow === 'off';
    underglowBars.forEach((b) => { b.visible = !ugOff; });
    underLight.visible = !ugOff;
    if (!ugOff && state.underglow !== 'rainbow') {
      underglowMat.color.set(state.underglow);
      underLight.color.set(state.underglow);
    }

    // Showroom + dynamic HDRI environment
    if (state.showroom !== currentShowroom) {
      currentShowroom = state.showroom;
      applyEnv(currentShowroom);
    }
    if (state.showroom === 'ximen') {
      scene.background.set('#0c0816'); scene.fog.color.set('#0c0816');
      floorMat.map = null; floorMat.color.set('#141022'); floorMat.roughness = 0.24;
      pillarsGroup.visible = true; ringMat.color.set('#ff4d8d'); hemiLight.intensity = 0.82;
      renderer.toneMappingExposure = 1.16;
    } else if (state.showroom === 'crosswalk') {
      scene.background.set('#161b30'); scene.fog.color.set('#161b30');
      floorMat.map = crosswalkTex; floorMat.color.set('#ffffff'); floorMat.roughness = 0.52;
      pillarsGroup.visible = false; ringMat.color.set('#facc15'); hemiLight.intensity = 1.12;
      renderer.toneMappingExposure = 1.12;
    } else if (state.showroom === 'sunset') {
      scene.background.set('#3b1846'); scene.fog.color.set('#3b1846');
      floorMat.map = null; floorMat.color.set('#2c1338'); floorMat.roughness = 0.32;
      pillarsGroup.visible = false; ringMat.color.set('#fb923c'); hemiLight.intensity = 1.0;
      renderer.toneMappingExposure = 1.18;
    } else {
      scene.background.set('#eceef4'); scene.fog.color.set('#eceef4');
      floorMat.map = null; floorMat.color.set('#e2e6ef'); floorMat.roughness = 0.38;
      pillarsGroup.visible = false; ringMat.color.set('#a855f7'); hemiLight.intensity = 1.55;
      renderer.toneMappingExposure = 1.05;
    }
    floorMat.needsUpdate = true;
  }

  // Apply subtle vertical offset to keep the scooter centered nicely above the sheet + quick dock
  function applyProjection() {
    const w = stageWrap.clientWidth || 390;
    const h = Math.max(1, stageWrap.clientHeight || 600);
    camera.aspect = w / h;
    if (bottomInsetPx > 0 && w < 901) {
      camera.setViewOffset(w, h, 0, Math.round((bottomInsetPx + 84) * 0.46), w, h);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }

  function resize() {
    const w = stageWrap.clientWidth || 390;
    const h = Math.max(1, stageWrap.clientHeight || 600);
    renderer.setSize(w, h, false);
    applyProjection();
  }

  function setBottomInset(px) {
    bottomInsetPx = Math.max(0, Number(px) || 0);
    applyProjection();
  }

  function setAutoSpin(enabled) {
    autoSpin = Boolean(enabled);
  }

  function setCameraPreset(presetId, instant = false) {
    const cfg = CAMERAS.find((c) => c.id === presetId) || CAMERAS[0];
    currentCameraId = cfg.id;
    if (cfg.alignBike) {
      // Smoothly rotate bike back to angle 0 along the shortest path
      const norm = ((vespa.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      vespa.rotation.y = norm;
      bikeRotGoal = 0;
    } else {
      bikeRotGoal = null;
    }
    // Pull back on narrow portrait viewports so the full bike & rainbow flag fit cleanly
    const aspect = (stageWrap.clientWidth || 390) / Math.max(1, stageWrap.clientHeight || 600);
    let pull = 1.0;
    if (aspect < 0.85) {
      if (cfg.id === 'hero') pull = 1.48;
      else if (cfg.id === 'front' || cfg.id === 'rear') pull = 1.34;
      else if (cfg.id === 'brake') pull = 1.22;
      else if (cfg.id === 'top') pull = 1.38;
    }
    const look = cfg.look;
    const pos = [
      look[0] + (cfg.pos[0] - look[0]) * pull,
      look[1] + (cfg.pos[1] - look[1]) * pull,
      look[2] + (cfg.pos[2] - look[2]) * pull
    ];
    controls.flyTo(pos, look, instant);
  }

  function triggerRev() {
    spawnBubbles(currentExhaust === 'ti' ? 36 : 28);
    revShake = 1.0;
    flameLife = currentExhaust === 'stock' ? 0.45 : 1.0;
  }

  function captureFrame(targetW = 960, targetH = 620) {
    const prevW = stageWrap.clientWidth || 390;
    const prevH = Math.max(1, stageWrap.clientHeight || 600);
    const prevRatio = renderer.getPixelRatio();

    // Render cleanly without mobile bottom inset offset
    camera.clearViewOffset();
    camera.aspect = targetW / targetH;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(1);
    renderer.setSize(targetW, targetH, false);
    renderer.render(scene, camera);

    const out = document.createElement('canvas');
    out.width = targetW;
    out.height = targetH;
    out.getContext('2d').drawImage(canvas, 0, 0, targetW, targetH);

    // Restore live viewport
    renderer.setPixelRatio(prevRatio);
    renderer.setSize(prevW, prevH, false);
    applyProjection();
    renderer.render(scene, camera);
    return out;
  }

  // Animation loop with visibility pause & frame-rate independence
  const clock = new THREE.Clock();
  const flagPos = flagGeo.attributes.position;
  let rafId = 0;
  let elapsed = 0;
  let paused = false;

  function renderFrame(dt) {
    elapsed += dt;

    if (bikeRotGoal !== null) {
      const alpha = 1 - Math.exp(-8 * dt);
      vespa.rotation.y += (bikeRotGoal - vespa.rotation.y) * alpha;
      if (Math.abs(vespa.rotation.y - bikeRotGoal) < 0.004) {
        vespa.rotation.y = bikeRotGoal;
        bikeRotGoal = null;
      }
    } else if (autoSpin && !controls.dragging) {
      vespa.rotation.y += 0.2 * dt;
    }

    if (revShake > 0) {
      vespa.position.y = Math.sin(elapsed * 62) * 0.013 * revShake;
      revShake = Math.max(0, revShake - 1.25 * dt);
    } else {
      vespa.position.y = 0;
    }

    if (flameLife > 0) {
      flameCone.visible = true;
      const flicker = 0.72 + Math.random() * 0.52;
      flameCone.scale.set(0.85 + flameLife * 0.45, flicker * (0.55 + flameLife * 0.9), 0.85 + flameLife * 0.45);
      flameMat.opacity = Math.min(0.9, flameLife * 0.85);
      flameLife = Math.max(0, flameLife - 2.3 * dt);
    } else {
      flameCone.visible = false;
    }

    for (let i = 0; i < flagPos.count; i++) {
      const x = flagPos.getX(i);
      flagPos.setZ(i, Math.sin(x * 12 + elapsed * 5.2) * 0.025 * (0.25 - x));
    }
    flagPos.needsUpdate = true;

    if (currentUnderglow === 'rainbow') {
      const hue = (elapsed * 0.18) % 1;
      underglowMat.color.setHSL(hue, 0.95, 0.6);
      underLight.color.setHSL(hue, 0.95, 0.55);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.position.z += p.userData.vz * dt;
      p.userData.life -= 0.42 * dt;
      p.material.opacity = Math.max(0, p.userData.life * 0.92);
      if (p.userData.life <= 0) {
        vespa.remove(p);
        p.material.dispose();
        particles.splice(i, 1);
      }
    }

    controls.update(dt);
    renderer.render(scene, camera);
  }

  function animate() {
    if (paused) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    renderFrame(dt);
  }

  const onVisibility = () => {
    if (document.hidden) {
      paused = true;
      cancelAnimationFrame(rafId);
    } else {
      paused = false;
      clock.getDelta();
      animate();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(stageWrap);

  resize();
  setCameraPreset('hero', true);
  animate();

  return {
    applyState,
    setCameraPreset,
    setBottomInset,
    setAutoSpin,
    triggerRev,
    captureFrame,
    resize,
    dispose() {
      paused = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      resizeObserver.disconnect();
      controls.dispose();
      if (envPack) envPack.envRT.dispose();
      renderer.dispose();
    }
  };
}
