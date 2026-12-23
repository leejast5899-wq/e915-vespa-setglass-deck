// Vespa Pride 3D scene (three.js r181): procedural studio IBL, GPU tiering, adaptive resolution,
// render-on-demand, and no shading of pixels hidden behind the mobile bottom sheet.
import * as THREE from 'three';
import {
  CAMERAS, CALIPERS, EXHAUSTS, GRIPS, LIVERIES, SHOCKS, TRIMS, findById
} from './config.js';
import { createStudioEnvMap } from './env-map.js';
import { VespaOrbitController } from './orbit-controller.js';
import { createQualityGovernor } from './quality-governor.js';

const PRIDE_STRIPES = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'];

function canvasTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// A 1x1 white map keeps USE_MAP permanently defined on materials whose map is optional
// (titanium trim, rainbow rims, crosswalk floor), so switching options never recompiles a shader.
function makeWhiteTexture() {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCrosswalkTexture() {
  const [c, ctx] = makeCanvas(1024, 1024);
  ctx.fillStyle = '#242936';
  ctx.fillRect(0, 0, 1024, 1024);
  const w = 1024 / 6;
  PRIDE_STRIPES.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(i * w + 10, 140, w - 20, 744);
  });
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TAIPEI PRIDE', 512, 955);
  return canvasTexture(c);
}

// The gradient is smooth, so 256px is visually identical to the old 512px at a quarter of the memory.
function makePaintTexture(colors) {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  colors.forEach((col, idx) => g.addColorStop(idx / Math.max(1, colors.length - 1), col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return canvasTexture(c);
}

function makeTiTexture() {
  const [c, ctx] = makeCanvas(256, 64);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#eab308');
  g.addColorStop(0.45, '#a855f7');
  g.addColorStop(0.75, '#3b82f6');
  g.addColorStop(1, '#22d3ee');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 64);
  return canvasTexture(c);
}

function makeStickerTex(txt) {
  const [c, ctx] = makeCanvas(256, 96);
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
  return canvasTexture(c);
}

function makePlateTex(txt) {
  const [c, ctx] = makeCanvas(256, 128);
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
  return canvasTexture(c);
}

function makeDashDialTex() {
  const [c, ctx] = makeCanvas(128, 128);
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
  return canvasTexture(c);
}

function makeFlagTex() {
  const [c, ctx] = makeCanvas(256, 192);
  PRIDE_STRIPES.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * 32, 256, 32);
  });
  return canvasTexture(c);
}

// Repeated identical parts (spring coils, spokes, disc teeth...) become one draw call each.
// The material passed here must not also be used by a plain Mesh: three.js re-resolves the shader
// program every time one material alternates between instanced and non-instanced objects.
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _one = new THREE.Vector3(1, 1, 1);
const _mat4 = new THREE.Matrix4();

function instanced(geometry, material, placements) {
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
  placements.forEach(([px, py, pz, rx = 0, ry = 0, rz = 0], i) => {
    _pos.set(px, py, pz);
    _quat.setFromEuler(_euler.set(rx, ry, rz));
    mesh.setMatrixAt(i, _mat4.compose(_pos, _quat, _one));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

const easeOutQuint = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 5);

// Render-resolution steps the quality governor can fall back to on slow GPUs.
const RES_SCALES = [1, 0.82, 0.67, 0.55];
const MIN_PIXEL_RATIO = 0.75;
// With nothing but the flag and the underglow moving, 30 fps is indistinguishable and halves GPU work.
const AMBIENT_FRAME_MS = 1000 / 30;
// Mirrors `.console-sheet { transition: height 0.28s cubic-bezier(0.22, 1, 0.36, 1) }` in app.css.
const SHEET_TRANSITION_MS = 280;
// The sheet's top corners are rounded (22px), so the scene must stay painted a little below its top edge.
const SHEET_CORNER_MARGIN = 26;
const MOBILE_MAX_WIDTH = 901;
// Four full revs alive at once; only frantic tapping ever reaches it.
const MAX_BUBBLES = 144;

export function createVespaScene(canvas, options = {}) {
  const stageWrap = canvas.parentElement;
  const onUserInteract = options.onUserInteract || (() => {});
  const onFirstFrame = options.onFirstFrame || (() => {});

  // Lightweight GPU tiering. Many budget Android phones report 8 slow cores, so memory counts too.
  const cores = navigator.hardwareConcurrency || 6;
  const memoryGb = navigator.deviceMemory || 8;
  const isLowTier = cores <= 4 || memoryGb <= 4;
  const maxDpr = isLowTier ? 1.5 : 2;
  const shadowSize = isLowTier ? 512 : 1024;

  let resLevel = 0;
  const pixelRatioFor = (level) =>
    Math.max(MIN_PIXEL_RATIO, Math.min(window.devicePixelRatio || 1, maxDpr) * RES_SCALES[level]);

  let stageW = stageWrap.clientWidth || 390;
  const frostCanvas = options.frostCanvas || null;
  const frostCtx = frostCanvas ? frostCanvas.getContext('2d', { alpha: false }) : null;
  const FROST_INTERVAL_MS = 250; // ~4 Hz low-res frosted tint behind the mobile sheet
  let lastFrostAt = -Infinity;
  let frostDirty = true;
  let frostUpdates = 0;

  let stageH = Math.max(1, stageWrap.clientHeight || 600);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
  renderer.setPixelRatio(pixelRatioFor(resLevel));
  renderer.setSize(stageW, stageH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // The key light never moves, so the shadow map is only redrawn when the scooter does.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c0816');
  scene.fog = new THREE.Fog('#0c0816', 7.5, 21);

  const camera = new THREE.PerspectiveCamera(40, stageW / stageH, 0.1, 100);
  camera.position.set(3.25, 1.62, 3.55);

  let currentCameraId = 'hero';
  let autoSpin = true;
  let bikeRotGoal = null;
  let currentUnderglow = 'rainbow';
  let currentExhaust = 'akrapovic';
  let revShake = 0;
  let flameLife = 0;
  let flagWaving = false;

  const controls = new VespaOrbitController(camera, canvas, {
    minDistance: 1.25,
    maxDistance: 9.5,
    onInteractStart: () => {
      bikeRotGoal = null;
      onUserInteract();
    },
    onDoubleTap: () => {
      setCameraPreset(currentCameraId, false);
    },
    onChange: () => schedule()
  });

  // Procedural HDRI environment map (one PMREM bake per showroom, the previous one is freed).
  let envPack = null;
  function applyEnv(showroomId) {
    const next = createStudioEnvMap(renderer, showroomId);
    if (envPack) envPack.envRT.dispose();
    envPack = next;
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

  // Switched off through intensity, never through `visible`: changing the light count would
  // recompile every lit material the first time the underglow is turned off.
  const UNDER_LIGHT_INTENSITY = 2.8;
  const underLight = new THREE.PointLight('#ff4d8d', UNDER_LIGHT_INTENSITY, 3.8);
  underLight.position.set(0, 0.16, 0);
  scene.add(underLight);

  // Stage
  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  const whiteTex = makeWhiteTexture();
  let crosswalkTex = null; // 1024px canvas, only built when the crosswalk showroom is first selected

  const floorMat = new THREE.MeshStandardMaterial({
    map: whiteTex,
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
  const pillarGeo = new THREE.CylinderGeometry(0.036, 0.036, 3.8, 16);
  ['#ff3b8d', '#22d3ee', '#a855f7', '#ff8a3d'].forEach((col, i) => {
    const ang = -Math.PI * 0.78 + i * 0.48;
    const pMesh = new THREE.Mesh(pillarGeo, new THREE.MeshBasicMaterial({ color: col }));
    pMesh.position.set(Math.cos(ang) * 4.2, 1.9, Math.sin(ang) * 4.2);
    pillarsGroup.add(pMesh);
  });
  stageGroup.add(pillarsGroup);

  const tiTex = makeTiTexture();
  const dashDialTex = makeDashDialTex();
  const flagTex = makeFlagTex();

  // Texture caches: each livery / sticker is drawn once, then swapped instantly.
  const paintTextures = new Map();
  const getPaintTexture = (liveryId) => {
    let tex = paintTextures.get(liveryId);
    if (!tex) {
      tex = makePaintTexture(findById(LIVERIES, liveryId).colors);
      paintTextures.set(liveryId, tex);
    }
    return tex;
  };
  const stickerTextures = new Map();
  const getStickerTexture = (text) => {
    let tex = stickerTextures.get(text);
    if (!tex) {
      tex = makeStickerTex(text);
      stickerTextures.set(text, tex);
    }
    return tex;
  };

  // Shared PBR materials tuned for HDRI clearcoat reflections
  const paintMat = new THREE.MeshPhysicalMaterial({
    map: whiteTex,
    roughness: 0.12,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: whiteTex,
    color: '#e2e8f0',
    metalness: 0.94,
    roughness: 0.12,
    envMapIntensity: 1.35
  });
  // rimMat, springMat, wallMat, gripMat, leverMat, turnLightMat and underglowMat are only ever used
  // by instanced meshes; toothMat / rubberInstMat are instanced twins of two static materials.
  const rimMat = new THREE.MeshStandardMaterial({
    map: whiteTex,
    color: '#18181b',
    metalness: 0.86,
    roughness: 0.22,
    envMapIntensity: 1.1
  });
  const darkRubberMat = new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.86, metalness: 0.05 });
  const rubberInstMat = darkRubberMat.clone();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: '#8b4e2b', roughness: 0.62 });
  const caliperMat = new THREE.MeshPhysicalMaterial({
    map: whiteTex,
    color: '#dc2626',
    metalness: 0.58,
    roughness: 0.18,
    clearcoat: 0.95,
    envMapIntensity: 1.25
  });
  const discOuterMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.92, roughness: 0.18 });
  const toothMat = discOuterMat.clone();
  const discInnerMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.88, roughness: 0.22 });
  const springMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.45, roughness: 0.28 });
  const reservoirMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.92, roughness: 0.18 });
  const leverMat = new THREE.MeshStandardMaterial({ color: '#ef4444', metalness: 0.86, roughness: 0.2 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.78 });
  const underglowMat = new THREE.MeshBasicMaterial({ color: '#ff4d8d' });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: '#ff1f4b' });
  const turnLightMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  const stickerMat = new THREE.MeshBasicMaterial({ map: whiteTex });
  const plateMat = new THREE.MeshBasicMaterial({ map: whiteTex });
  let plateTex = null;

  const vespa = new THREE.Group();
  scene.add(vespa);

  // Wheels (rear at x = -0.62, front at x = 0.76)
  const WHEEL_X = [-0.62, 0.76];
  const WHEEL_Y = 0.30;
  const tireGeo = new THREE.TorusGeometry(0.22, 0.082, 20, 44);
  const hubGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.13, 16);
  WHEEL_X.forEach((x) => {
    const tire = new THREE.Mesh(tireGeo, darkRubberMat);
    tire.position.set(x, WHEEL_Y, 0);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, trimMat);
    hub.position.set(x, WHEEL_Y, 0);
    hub.rotation.x = Math.PI / 2;
    vespa.add(tire, hub);
  });
  vespa.add(
    instanced(
      new THREE.TorusGeometry(0.185, 0.025, 12, 40),
      wallMat,
      WHEEL_X.flatMap((x) => [[x, WHEEL_Y, 0.068], [x, WHEEL_Y, -0.068]])
    ),
    instanced(
      new THREE.CylinderGeometry(0.145, 0.145, 0.10, 24),
      rimMat,
      WHEEL_X.map((x) => [x, WHEEL_Y, 0, Math.PI / 2, 0, 0])
    ),
    instanced(
      new THREE.BoxGeometry(0.26, 0.024, 0.115),
      rimMat,
      WHEEL_X.flatMap((x) => [0, 1, 2, 3, 4].map((i) => [x, WHEEL_Y, 0, 0, 0, (i * Math.PI) / 5]))
    )
  );

  // Front Brake Assembly
  const brakeGroup = new THREE.Group();
  brakeGroup.position.set(0.76, 0.30, 0.095);

  const discOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.012, 32), discOuterMat);
  discOuter.rotation.x = Math.PI / 2;
  const discInner = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.015, 20), discInnerMat);
  discInner.rotation.x = Math.PI / 2;
  brakeGroup.add(discOuter, discInner);

  const waveTeeth = instanced(
    new THREE.BoxGeometry(0.025, 0.022, 0.013),
    toothMat,
    Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return [Math.cos(a) * 0.142, Math.sin(a) * 0.142, 0, 0, 0, a];
    })
  );
  brakeGroup.add(waveTeeth);

  const drillGroup = instanced(
    new THREE.CylinderGeometry(0.008, 0.008, 0.016, 8),
    rubberInstMat,
    Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return [Math.cos(a) * 0.118, Math.sin(a) * 0.118, 0, Math.PI / 2, 0, 0];
    })
  );
  drillGroup.visible = false;
  brakeGroup.add(drillGroup);

  const caliperGroup = new THREE.Group();
  caliperGroup.position.set(-0.088, -0.072, 0.016);
  caliperGroup.rotation.z = -0.65;
  const calBody = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.06, 0.048), caliperMat);
  const calPistonGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.054, 16);
  const calPiston1 = new THREE.Mesh(calPistonGeo, trimMat);
  calPiston1.rotation.x = Math.PI / 2;
  calPiston1.position.x = -0.019;
  const calPiston2 = new THREE.Mesh(calPistonGeo, trimMat);
  calPiston2.rotation.x = Math.PI / 2;
  calPiston2.position.x = 0.019;
  caliperGroup.add(calBody, calPiston1, calPiston2);
  brakeGroup.add(caliperGroup);
  vespa.add(brakeGroup);

  // Shocks
  const damperGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.28, 12);
  const coilGeo = new THREE.TorusGeometry(0.032, 0.008, 8, 16);
  const reservoirGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.12, 14);
  const coilPlacements = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => [0, i * 0.022, 0, Math.PI / 2, 0, 0]);
  function createShock(x, y, z, rotZ, scaleVal = 1) {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.z = rotZ;
    sg.scale.setScalar(scaleVal);
    const res = new THREE.Mesh(reservoirGeo, reservoirMat);
    res.position.set(-0.042, 0.05, 0.022);
    sg.add(new THREE.Mesh(damperGeo, trimMat), instanced(coilGeo, springMat, coilPlacements), res);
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
  const cowlGeo = new THREE.SphereGeometry(0.27, 28, 22);
  [-0.19, 0.19].forEach((z) => {
    const cowl = new THREE.Mesh(cowlGeo, paintMat);
    cowl.scale.set(1.55, 0.72, 0.45);
    cowl.position.set(-0.55, 0.54, z);
    cowl.castShadow = true;
    rearBodyGroup.add(cowl);
  });
  vespa.add(rearBodyGroup);

  const gtsGills = new THREE.Group();
  gtsGills.visible = false;
  const gillGeo = new THREE.BoxGeometry(0.14, 0.014, 0.025);
  [-0.31, 0.31].forEach((z) => {
    for (let i = 0; i < 3; i++) {
      const gill = new THREE.Mesh(gillGeo, trimMat);
      gill.position.set(-0.46 - i * 0.05, 0.58 - i * 0.035, z);
      gill.rotation.z = 0.25;
      gtsGills.add(gill);
    }
  });
  vespa.add(gtsGills);

  const pxGroup = new THREE.Group();
  pxGroup.visible = false;
  const boxCowlGeo = new THREE.BoxGeometry(0.68, 0.30, 0.16);
  [-0.22, 0.22].forEach((z) => {
    const boxCowl = new THREE.Mesh(boxCowlGeo, paintMat);
    boxCowl.position.set(-0.57, 0.52, z);
    boxCowl.castShadow = true;
    pxGroup.add(boxCowl);
  });
  const spareTire = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.065, 16, 32), darkRubberMat);
  spareTire.position.set(-0.55, 0.52, -0.30);
  pxGroup.add(spareTire);
  vespa.add(pxGroup);

  // Tail light & turn signals recessed onto the rear body contour
  const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.15), trimMat);
  tailHousing.position.set(-1.05, 0.66, 0);
  const tailLens = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.056, 0.12), tailLightMat);
  tailLens.position.set(-1.082, 0.66, 0);
  vespa.add(
    tailHousing,
    tailLens,
    instanced(new THREE.BoxGeometry(0.028, 0.028, 0.055), turnLightMat, [[-1.08, 0.60, -0.14], [-1.08, 0.60, 0.14]])
  );

  const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.014, 10, 24, Math.PI), trimMat);
  grabRail.rotation.x = Math.PI / 2;
  grabRail.rotation.z = Math.PI / 2;
  grabRail.position.set(-0.75, 0.85, 0);
  vespa.add(grabRail);

  // Side kickstand
  const kickLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.28, 10), trimMat);
  kickLeg.position.set(0.04, 0.15, -0.22);
  kickLeg.rotation.x = -0.58;
  kickLeg.rotation.z = 0.22;
  const kickFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12), darkRubberMat);
  kickFoot.position.set(0.02, 0.01, -0.29);
  vespa.add(kickLeg, kickFoot);

  // Floorboard & spine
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

  // Front legshield, classic tie & 3 horncast louvers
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
  shieldGroup.add(
    tie,
    instanced(
      new THREE.BoxGeometry(0.022, 0.018, 0.052),
      rubberInstMat,
      [0, 1, 2].map((i) => [0.205, 0.06 - i * 0.052, 0])
    ),
    instanced(new THREE.BoxGeometry(0.025, 0.028, 0.055), turnLightMat, [[0.17, -0.06, -0.14], [0.17, -0.06, 0.14]])
  );
  vespa.add(shieldGroup);

  // Front sticker
  const stickerPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.095), stickerMat);
  stickerPlate.position.set(0.71, 0.76, 0);
  stickerPlate.rotation.y = Math.PI / 2;
  stickerPlate.rotation.x = -0.28;
  vespa.add(stickerPlate);

  // Front fork & mudguard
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

  // Handlebar, illuminated gauge dial, levers & grips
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
  vespa.add(
    handlebar,
    instanced(
      new THREE.CylinderGeometry(0.029, 0.029, 0.13, 14),
      gripMat,
      [-0.28, 0.28].map((z) => [0.52, 1.15, z, Math.PI / 2, 0, 0])
    ),
    instanced(
      new THREE.BoxGeometry(0.018, 0.015, 0.13),
      leverMat,
      [-0.28, 0.28].map((z) => [0.57, 1.14, z * 0.94, 0, z > 0 ? 0.18 : -0.18, 0])
    )
  );

  // Headlight variants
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

  // 4 mirror sets (geometry shared between the left and right side)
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
  const mirrorGeo = {
    s1: new THREE.CylinderGeometry(0.01, 0.01, 0.24, 10),
    m1: new THREE.CylinderGeometry(0.058, 0.058, 0.018, 20),
    s2: new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8),
    m2: new THREE.BoxGeometry(0.025, 0.055, 0.12),
    s3: new THREE.CylinderGeometry(0.012, 0.012, 0.07, 10),
    m3: new THREE.CylinderGeometry(0.052, 0.052, 0.02, 20),
    s4: new THREE.CylinderGeometry(0.01, 0.01, 0.17, 10),
    m4: new THREE.CylinderGeometry(0.058, 0.058, 0.02, 6)
  };
  [-1, 1].forEach((side) => {
    const s1 = new THREE.Mesh(mirrorGeo.s1, trimMat);
    s1.position.set(0.52, 1.27, side * 0.24);
    s1.rotation.x = side * 0.25;
    const m1 = new THREE.Mesh(mirrorGeo.m1, trimMat);
    m1.rotation.z = Math.PI / 2;
    m1.position.set(0.52, 1.38, side * 0.29);
    mirrorSets.round_chrome.add(s1, m1);

    const s2 = new THREE.Mesh(mirrorGeo.s2, darkRubberMat);
    s2.position.set(0.52, 1.21, side * 0.27);
    s2.rotation.x = side * 0.55;
    const m2 = new THREE.Mesh(mirrorGeo.m2, darkRubberMat);
    m2.position.set(0.50, 1.26, side * 0.34);
    m2.rotation.x = side * 0.15;
    mirrorSets.horn_black.add(s2, m2);

    const s3 = new THREE.Mesh(mirrorGeo.s3, trimMat);
    s3.rotation.x = Math.PI / 2;
    s3.position.set(0.52, 1.15, side * 0.35);
    const m3 = new THREE.Mesh(mirrorGeo.m3, darkRubberMat);
    m3.rotation.z = Math.PI / 2;
    m3.position.set(0.50, 1.21, side * 0.37);
    mirrorSets.bar_end.add(s3, m3);

    const s4 = new THREE.Mesh(mirrorGeo.s4, tiPipeMat);
    s4.position.set(0.52, 1.23, side * 0.26);
    s4.rotation.x = side * 0.35;
    const m4 = new THREE.Mesh(mirrorGeo.m4, tiPipeMat);
    m4.rotation.z = Math.PI / 2;
    m4.position.set(0.51, 1.31, side * 0.32);
    mirrorSets.hex_ti.add(s4, m4);
  });
  Object.entries(mirrorSets).forEach(([k, g]) => {
    g.visible = k === 'bar_end';
    vespa.add(g);
  });

  // 4 exhaust systems + backfire flame cone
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

  // Underglow neon
  const underglowBars = instanced(
    new THREE.BoxGeometry(0.74, 0.022, 0.03),
    underglowMat,
    [[0.05, 0.23, -0.18], [0.05, 0.23, 0.18]]
  );
  vespa.add(underglowBars);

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
  const crashLoopGeo = new THREE.TorusGeometry(0.22, 0.014, 10, 28, Math.PI * 1.1);
  [-0.25, 0.25].forEach((z) => {
    const g = new THREE.Mesh(crashLoopGeo, trimMat);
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

  // License plate (readable outward from behind)
  const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), plateMat);
  plateMesh.position.set(-1.18, 0.48, 0);
  plateMesh.rotation.y = -Math.PI / 2;
  vespa.add(plateMesh);

  // Rear rack & accessories
  const rackGroup = new THREE.Group();
  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.024, 0.26), trimMat);
  rackFrame.position.set(-0.92, 0.84, 0);
  rackGroup.add(rackFrame);

  const flagGroup = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.70, 10), trimMat);
  pole.position.set(-0.96, 1.18, 0.10);
  flagGroup.add(pole);
  const flagGeo = new THREE.PlaneGeometry(0.46, 0.30, 18, 6);
  flagGeo.attributes.position.setUsage(THREE.DynamicDrawUsage);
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
  const flowerGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14);
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#facc15' });
  [-0.06, 0.06].forEach((z, idx) => {
    const fl = new THREE.Mesh(flowerGeo, flowerMat);
    fl.rotation.z = 0.5;
    fl.position.set(-0.94 + idx * 0.04, 1.13, z);
    basketGroup.add(fl);
  });
  rackGroup.add(basketGroup);
  vespa.add(rackGroup);

  // Rainbow exhaust bubbles: a fixed pool, so a rev never allocates materials or grows without bound.
  const bubbleGeo = new THREE.SphereGeometry(0.064, 12, 12);
  const bubbleCols = ['#ff3b5c', '#ff8a3d', '#fde047', '#34d399', '#38bdf8', '#a855f7'];
  const bubbles = [];
  let liveBubbles = 0;
  function spawnBubbles(count) {
    for (let i = 0; i < count; i++) {
      let b = bubbles.find((item) => item.life <= 0);
      if (!b) {
        if (bubbles.length >= MAX_BUBBLES) break;
        const mesh = new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.94 }));
        vespa.add(mesh);
        b = { mesh, vx: 0, vy: 0, vz: 0, life: 0 };
        bubbles.push(b);
      }
      b.mesh.material.color.set(bubbleCols[i % bubbleCols.length]);
      b.mesh.material.opacity = 0.94;
      b.mesh.position.set(
        -1.10 - Math.random() * 0.15,
        0.30 + (Math.random() - 0.5) * 0.09,
        0.22 + (Math.random() - 0.5) * 0.10
      );
      b.mesh.scale.setScalar(0.55 + Math.random() * 1.1);
      b.mesh.visible = true;
      b.vx = -1.45 - Math.random() * 1.4;
      b.vy = 0.55 + Math.random() * 1.15;
      b.vz = (Math.random() - 0.5) * 0.72;
      b.life = 1.0;
      liveBubbles++;
    }
  }
  spawnBubbles(8);

  // ---------------------------------------------------------------------------------------------
  // State application: only the parts whose option actually changed are touched.
  let applied = null;
  let shadowDirty = true;
  let dirty = true;

  function applyState(state) {
    const prev = applied || {};
    const changed = (key) => prev[key] !== state[key];

    if (changed('model')) {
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
      shadowDirty = true;
    }

    if (changed('livery')) paintMat.map = getPaintTexture(state.livery);

    if (changed('finish')) {
      if (state.finish === 'gloss') {
        paintMat.roughness = 0.12; paintMat.metalness = 0.22; paintMat.clearcoat = 1.0; paintMat.clearcoatRoughness = 0.06;
      } else if (state.finish === 'matte') {
        paintMat.roughness = 0.68; paintMat.metalness = 0.12; paintMat.clearcoat = 0.1; paintMat.clearcoatRoughness = 0.5;
      } else {
        paintMat.roughness = 0.20; paintMat.metalness = 0.74; paintMat.clearcoat = 0.96; paintMat.clearcoatRoughness = 0.08;
      }
    }

    if (changed('saddle')) saddleMat.color.set(state.saddle);

    if (changed('caliper')) {
      const cal = findById(CALIPERS, state.caliper);
      caliperMat.map = cal.ti ? tiTex : whiteTex;
      caliperMat.color.set(cal.ti ? '#ffffff' : cal.color);
    }

    if (changed('disc')) {
      waveTeeth.visible = state.disc === 'goldwave';
      drillGroup.visible = state.disc === 'drilled';
      discInnerMat.color.set(state.disc === 'goldwave' ? '#eab308' : state.disc === 'drilled' ? '#38bdf8' : '#64748b');
    }

    if (changed('shock')) {
      const sh = findById(SHOCKS, state.shock);
      springMat.color.set(sh.spring);
      reservoirMat.color.set(sh.res);
    }

    if (changed('exhaust')) {
      currentExhaust = state.exhaust;
      Object.entries(exhaustSets).forEach(([k, g]) => { g.visible = k === state.exhaust; });
      flameMat.color.set(findById(EXHAUSTS, state.exhaust).flame || '#fb923c');
    }

    if (changed('rim')) {
      rimMat.map = state.rim === 'rainbow' ? tiTex : whiteTex;
      rimMat.color.set(state.rim === 'black' ? '#18181b' : state.rim === 'rainbow' ? '#ffffff' : '#cbd5e1');
    }
    if (changed('tire')) {
      wallMat.color.set(state.tire === 'white' ? '#f8fafc' : state.tire === 'neon' ? '#ff4d8d' : '#18181b');
    }

    if (changed('mirror')) {
      Object.entries(mirrorSets).forEach(([k, g]) => { g.visible = k === state.mirror; });
    }

    if (changed('trim')) {
      const tr = findById(TRIMS, state.trim);
      trimMat.map = tr.ti ? tiTex : whiteTex;
      trimMat.color.set(tr.ti ? '#ffffff' : tr.color);
    }
    if (changed('grip')) {
      const gr = findById(GRIPS, state.grip);
      leverMat.color.set(gr.lever);
      gripMat.color.set(gr.grip);
    }

    if (changed('windshield')) {
      wsSmoke.visible = state.windshield === 'smoke';
      wsTall.visible = state.windshield === 'tall';
    }
    if (changed('rack')) {
      rackGroup.visible = state.rack !== 'none';
      flagGroup.visible = state.rack === 'flag';
      caseGroup.visible = state.rack === 'case';
      basketGroup.visible = state.rack === 'basket';
      flagWaving = state.rack === 'flag';
    }

    if (changed('sticker')) stickerMat.map = getStickerTexture(state.sticker);
    if (changed('plate')) {
      const next = makePlateTex(state.plate);
      plateMat.map = next;
      if (plateTex) plateTex.dispose();
      plateTex = next;
    }

    if (changed('crashbar')) crashbarGroup.visible = state.crashbar;
    if (changed('headlight')) {
      beamCone.visible = state.headlight;
      lensMat.color.set(state.headlight ? '#fef08a' : '#475569');
    }

    if (changed('underglow')) {
      currentUnderglow = state.underglow;
      const off = state.underglow === 'off';
      underglowBars.visible = !off;
      underLight.intensity = off ? 0 : UNDER_LIGHT_INTENSITY;
      if (!off && state.underglow !== 'rainbow') {
        underglowMat.color.set(state.underglow);
        underLight.color.set(state.underglow);
      }
    }

    if (changed('showroom')) {
      applyEnv(state.showroom);
      const setStage = (bg, fogNear, fogFar, floorMap, floorColor, floorRough, floorMetal, pillars, ring, hemi, pink, cyan, exposure) => {
        scene.background.set(bg);
        scene.fog.color.set(bg);
        scene.fog.near = fogNear;
        scene.fog.far = fogFar;
        floorMat.map = floorMap;
        floorMat.color.set(floorColor);
        floorMat.roughness = floorRough;
        floorMat.metalness = floorMetal;
        pillarsGroup.visible = pillars;
        ringMat.color.set(ring);
        hemiLight.intensity = hemi;
        rimPink.intensity = pink;
        rimCyan.intensity = cyan;
        renderer.toneMappingExposure = exposure;
      };
      if (state.showroom === 'ximen') {
        setStage('#0c0816', 7.5, 21, whiteTex, '#141022', 0.24, 0.56, true, '#ff4d8d', 0.82, 4.6, 4.0, 1.16);
      } else if (state.showroom === 'crosswalk') {
        if (!crosswalkTex) crosswalkTex = makeCrosswalkTexture();
        setStage('#161b30', 7.5, 21, crosswalkTex, '#ffffff', 0.52, 0.24, false, '#facc15', 1.12, 2.2, 2.2, 1.12);
      } else if (state.showroom === 'sunset') {
        setStage('#3b1846', 7.5, 21, whiteTex, '#2c1338', 0.32, 0.48, false, '#fb923c', 1.0, 3.2, 1.8, 1.18);
      } else {
        // Apple Store seamless cyclorama white studio (minimal color cast, clean soft contact floor)
        setStage('#f5f5f7', 6.5, 16, whiteTex, '#eef0f4', 0.48, 0.08, false, '#d2d2d7', 1.65, 0.2, 0.2, 1.06);
      }
    }

    applied = { ...state };
    frostDirty = true;
    invalidate();
  }

  // ---------------------------------------------------------------------------------------------
  // Viewport: view offset keeps the scooter centred above the mobile sheet, the scissor skips the
  // pixels the sheet covers (they are filled with the flat background colour instead of shaded).
  let insetGoal = 0;      // sheet height the UI asked for (CSS px)
  let insetFrom = 0;
  let insetNow = 0;       // eased value driving the camera view offset
  let insetStart = 0;     // performance.now() when the current sheet transition began
  let insetAnimating = false;
  let scissorInset = 0;   // sheet height that is safe to cut at right now
  let scissorOn = false;

  function applyProjection() {
    camera.aspect = stageW / stageH;
    if (insetNow > 0 && stageW < MOBILE_MAX_WIDTH) {
      camera.setViewOffset(stageW, stageH, 0, Math.round((insetNow + 84) * 0.46), stageW, stageH);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();

    const hidden = stageW < MOBILE_MAX_WIDTH ? Math.floor(scissorInset - SHEET_CORNER_MARGIN) : 0;
    if (hidden > 16 && hidden < stageH) {
      renderer.setScissor(0, hidden, stageW, stageH - hidden);
      renderer.setScissorTest(true);
      scissorOn = true;
    } else if (scissorOn) {
      renderer.setScissorTest(false);
      scissorOn = false;
    }
  }

  function applySize() {
    const ratio = pixelRatioFor(resLevel);
    if (Math.abs(ratio - renderer.getPixelRatio()) > 0.001) renderer.setPixelRatio(ratio);
    renderer.setSize(stageW, stageH, false);
    applyProjection();
  }

  function resize() {
    const w = stageWrap.clientWidth || 390;
    const h = Math.max(1, stageWrap.clientHeight || 600);
    const ratio = pixelRatioFor(resLevel);
    if (w === stageW && h === stageH && Math.abs(ratio - renderer.getPixelRatio()) < 0.001) return;
    stageW = w;
    stageH = h;
    applySize();
    frostDirty = true;
    governor.reset();
    // Resizing clears the drawing buffer; repaint in the same frame so it never flashes empty.
    if (started) renderNow();
  }

  // mode 'instant'  : the sheet is already at this height (first layout, window resize)
  //      'drag'     : the sheet follows a finger; it may move back down before the next frame
  //      'animated' : the sheet is travelling there with its CSS transition (or fading in / out)
  function setBottomInset(px, mode = 'instant') {
    const next = Math.max(0, Number(px) || 0);
    if (mode === 'animated' && started && next !== insetNow) {
      insetFrom = insetNow;
      insetGoal = next;
      insetStart = performance.now();
      insetAnimating = true;
      // While the sheet is moving, never cut higher than its lowest position.
      scissorInset = Math.min(scissorInset, next);
    } else if (mode === 'drag') {
      insetGoal = insetNow = next;
      insetAnimating = false;
      scissorInset = Math.min(scissorInset, next);
    } else {
      if (!insetAnimating && next === insetNow && next === scissorInset) return;
      insetGoal = insetNow = scissorInset = next;
      insetAnimating = false;
    }
    applyProjection();
    frostDirty = true;
    invalidate();
  }

  function setAutoSpin(enabled) {
    autoSpin = Boolean(enabled);
    schedule();
  }

  function setCameraPreset(presetId, instant = false) {
    const cfg = CAMERAS.find((c) => c.id === presetId) || CAMERAS[0];
    currentCameraId = cfg.id;
    if (cfg.alignBike) {
      // Smoothly rotate the bike back to angle 0 along the shortest path
      const norm = ((vespa.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      vespa.rotation.y = norm;
      bikeRotGoal = 0;
    } else {
      bikeRotGoal = null;
    }
    // Pull back on narrow portrait viewports so the full bike & rainbow flag fit cleanly
    const aspect = stageW / stageH;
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
    invalidate();
  }

  function triggerRev() {
    spawnBubbles(currentExhaust === 'ti' ? 36 : 28);
    revShake = 1.0;
    flameLife = currentExhaust === 'stock' ? 0.45 : 1.0;
    schedule();
  }

  // ---------------------------------------------------------------------------------------------
  // Drawing
  const flagPos = flagGeo.attributes.position;
  let elapsed = 0;
  let framesRendered = 0;
  let framesSkipped = 0;

  function updateFrost(now) {
    if (!frostCtx || stageW >= MOBILE_MAX_WIDTH || insetNow <= 0) return;
    if (!frostDirty && now - lastFrostAt < FROST_INTERVAL_MS) return;

    const fw = frostCanvas.width || 24;
    const fh = frostCanvas.height || 24;
    const dpr = canvas.height / Math.max(1, stageH);
    const sheetTopCss = Math.max(0, stageH - insetNow);
    const hidden = Math.floor(scissorInset - SHEET_CORNER_MARGIN);
    const renderedBottomCss = scissorOn ? Math.max(0, stageH - hidden) : stageH;
    const sampleTopCss = Math.max(0, sheetTopCss - 56);
    const sampleBotCss = Math.max(sampleTopCss + 16, Math.min(renderedBottomCss - 2, sheetTopCss + 20));
    const sy = Math.floor(sampleTopCss * dpr);
    const sh = Math.max(2, Math.min(canvas.height - sy, Math.floor((sampleBotCss - sampleTopCss) * dpr)));
    const sw = canvas.width;

    // Fill with stage background first so corners/empty rows never flash
    frostCtx.fillStyle = scene.background.getStyle();
    frostCtx.fillRect(0, 0, fw, fh);

    if (sw > 0 && sh > 0) {
      frostCtx.imageSmoothingEnabled = true;
      frostCtx.imageSmoothingQuality = 'high';
      frostCtx.drawImage(canvas, 0, sy, sw, sh, 0, 0, fw, fh);
    }

    // Adaptive Apple frosted tint matching light white studio vs dark graphite stages
    const isLight = applied && applied.showroom === 'studio';
    const grad = frostCtx.createLinearGradient(0, 0, 0, fh);
    if (isLight) {
      grad.addColorStop(0, 'rgba(248, 248, 250, 0.80)');
      grad.addColorStop(0.55, 'rgba(245, 245, 247, 0.91)');
      grad.addColorStop(1, 'rgba(245, 245, 247, 0.97)');
    } else {
      grad.addColorStop(0, 'rgba(28, 28, 30, 0.82)');
      grad.addColorStop(0.55, 'rgba(22, 22, 24, 0.92)');
      grad.addColorStop(1, 'rgba(16, 16, 18, 0.97)');
    }
    frostCtx.fillStyle = grad;
    frostCtx.fillRect(0, 0, fw, fh);

    lastFrostAt = now;
    frostDirty = false;
    frostUpdates++;
  }

  function draw() {
    // Ambient loops are evaluated from absolute time, so skipped frames cost nothing.
    if (flagWaving) {
      for (let i = 0; i < flagPos.count; i++) {
        const x = flagPos.getX(i);
        flagPos.setZ(i, Math.sin(x * 12 + elapsed * 5.2) * 0.025 * (0.25 - x));
      }
      flagPos.needsUpdate = true;
    }
    if (currentUnderglow === 'rainbow') {
      const hue = (elapsed * 0.18) % 1;
      underglowMat.color.setHSL(hue, 0.95, 0.6);
      underLight.color.setHSL(hue, 0.95, 0.55);
    }

    if (shadowDirty) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
    }
    if (scissorOn) {
      renderer.setScissorTest(false);
      renderer.setClearColor(scene.background, 1);
      renderer.clear(true, false, false);
      renderer.setScissorTest(true);
    }
    renderer.render(scene, camera);
    updateFrost(performance.now());
    framesRendered++;
    dirty = false;
  }

  function captureFrame(targetW = 960, targetH = 620) {
    const prevRatio = renderer.getPixelRatio();

    // Render cleanly without the mobile bottom inset offset or scissor
    renderer.setScissorTest(false);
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

    // Restore the live viewport and repaint it in the same task
    renderer.setPixelRatio(prevRatio);
    renderer.setSize(stageW, stageH, false);
    scissorOn = false;
    applyProjection();
    draw();
    return out;
  }

  // ---------------------------------------------------------------------------------------------
  // Frame loop: runs only while something is moving, and is fully stopped when the tab is hidden,
  // a modal covers the stage, or the WebGL context is lost.
  const governor = createQualityGovernor({
    levelCount: RES_SCALES.length,
    onChange: (level) => {
      resLevel = level;
      applySize();
      dirty = true;
    }
  });

  let rafId = 0;
  let started = false;
  let suspended = false;
  let contextLost = false;
  let disposed = false;
  let firstFrameDone = false;
  let lastTick = 0;
  let lastRender = 0;
  let wasFullRate = false;

  const canRun = () => started && !suspended && !contextLost && !disposed && !document.hidden;

  function schedule() {
    if (!rafId && canRun()) rafId = requestAnimationFrame(tick);
  }

  function invalidate() {
    dirty = true;
    schedule();
  }

  function halt() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    lastTick = 0;
    wasFullRate = false;
    governor.interrupt();
  }

  function renderNow() {
    if (!started || contextLost || disposed) return;
    draw();
    lastRender = performance.now();
  }

  function tick(time) {
    rafId = 0;
    // Waking from idle: assume one nominal frame so the first frame already reacts to the input.
    const frameMs = lastTick ? time - lastTick : 1000 / 60;
    const dt = Math.min(frameMs / 1000, 0.05);
    lastTick = time;
    elapsed += dt;

    let fullRate = false;

    if (bikeRotGoal !== null) {
      const alpha = 1 - Math.exp(-8 * dt);
      vespa.rotation.y += (bikeRotGoal - vespa.rotation.y) * alpha;
      if (Math.abs(vespa.rotation.y - bikeRotGoal) < 0.004) {
        vespa.rotation.y = bikeRotGoal;
        bikeRotGoal = null;
      }
      shadowDirty = true;
      fullRate = true;
    } else if (autoSpin && !controls.dragging) {
      vespa.rotation.y += 0.2 * dt;
      shadowDirty = true;
      fullRate = true;
    }

    if (revShake > 0) {
      vespa.position.y = Math.sin(elapsed * 62) * 0.013 * revShake;
      revShake = Math.max(0, revShake - 1.25 * dt);
      shadowDirty = true;
      fullRate = true;
    } else if (vespa.position.y !== 0) {
      vespa.position.y = 0;
      shadowDirty = true;
      dirty = true;
    }

    if (flameLife > 0) {
      flameCone.visible = true;
      const flicker = 0.72 + Math.random() * 0.52;
      flameCone.scale.set(0.85 + flameLife * 0.45, flicker * (0.55 + flameLife * 0.9), 0.85 + flameLife * 0.45);
      flameMat.opacity = Math.min(0.9, flameLife * 0.85);
      flameLife = Math.max(0, flameLife - 2.3 * dt);
      fullRate = true;
    } else if (flameCone.visible) {
      flameCone.visible = false;
      dirty = true;
    }

    if (liveBubbles > 0) {
      for (const b of bubbles) {
        if (b.life <= 0) continue;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.life -= 0.42 * dt;
        if (b.life <= 0) {
          b.life = 0;
          b.mesh.visible = false;
          liveBubbles--;
        } else {
          b.mesh.material.opacity = b.life * 0.92;
        }
      }
      fullRate = true;
    }

    if (insetAnimating) {
      const t = performance.now() - insetStart;
      insetNow = insetFrom + (insetGoal - insetFrom) * easeOutQuint(t / SHEET_TRANSITION_MS);
      // Keep the wider scissor until the CSS transition has certainly finished.
      if (t >= SHEET_TRANSITION_MS + 60) {
        insetNow = scissorInset = insetGoal;
        insetAnimating = false;
      }
      applyProjection();
      fullRate = true;
    }

    if (controls.update(dt)) fullRate = true;

    const ambient = flagWaving || currentUnderglow === 'rainbow';
    const ambientDue = ambient && time - lastRender >= AMBIENT_FRAME_MS - 2;

    if (dirty || fullRate || ambientDue) {
      draw();
      lastRender = time;
      if (!firstFrameDone) {
        firstFrameDone = true;
        onFirstFrame();
      }
    } else {
      framesSkipped++;
    }

    // Only back-to-back full-rate frames say anything about GPU headroom.
    if (fullRate && wasFullRate) governor.sample(frameMs);
    else governor.interrupt();
    wasFullRate = fullRate;

    if (fullRate || ambient) {
      schedule();
    } else {
      lastTick = 0; // fully idle: nothing is scheduled until something invalidates the frame
    }
  }

  function resume() {
    if (!canRun()) return;
    lastTick = 0;
    invalidate();
  }

  function setSuspended(value) {
    const next = Boolean(value);
    if (next === suspended) return;
    suspended = next;
    if (suspended) halt();
    else resume();
  }

  const onVisibility = () => {
    if (document.hidden) halt();
    else resume();
  };
  document.addEventListener('visibilitychange', onVisibility);

  // three.js rebuilds its own GL objects after a context restore, but render-target contents
  // (the PMREM environment and the shadow map) are gone and must be baked again.
  const onContextLost = (event) => {
    event.preventDefault();
    contextLost = true;
    halt();
  };
  const onContextRestored = () => {
    contextLost = false;
    if (applied) applyEnv(applied.showroom);
    shadowDirty = true;
    scissorOn = false;
    frostDirty = true;
    applySize();
    governor.reset();
    resume();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(stageWrap);

  // ---------------------------------------------------------------------------------------------
  // Boot: build everything, then let the GPU compile shaders in the background (the UI stays
  // responsive) and start drawing when they are ready.
  applySize();
  setCameraPreset('hero', true);
  if (options.initialState) applyState(options.initialState);

  function start() {
    if (started || disposed) return;
    started = true;
    // The first frame is drawn right away, even in a background tab or behind a modal.
    if (!contextLost) {
      draw();
      lastRender = performance.now();
      firstFrameDone = true;
      onFirstFrame();
    }
    resume();
  }
  let compileFallback = setTimeout(start, 4000);
  renderer
    .compileAsync(scene, camera)
    .catch((err) => console.warn('Shader precompile failed, falling back to on-demand compile:', err))
    .then(() => {
      clearTimeout(compileFallback);
      compileFallback = 0;
      start();
    });

  return {
    applyState,
    setCameraPreset,
    setBottomInset,
    setAutoSpin,
    setSuspended,
    triggerRev,
    captureFrame,
    resize,
    // Read-only numbers for automated verification and field debugging
    getPerf: () => ({
      tier: isLowTier ? 'low' : 'high',
      pixelRatio: renderer.getPixelRatio(),
      resLevel,
      governor: governor.getPhase(),
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      programs: renderer.info.programs ? renderer.info.programs.length : 0,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      framesRendered,
      framesSkipped,
      scissor: scissorOn ? Math.floor(scissorInset - SHEET_CORNER_MARGIN) : 0,
      frostUpdates,
      running: rafId !== 0
    }),
    dispose() {
      disposed = true;
      halt();
      if (compileFallback) clearTimeout(compileFallback);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      resizeObserver.disconnect();
      controls.dispose();
      if (envPack) envPack.envRT.dispose();
      renderer.dispose();
    }
  };
}
