// Vespa Pride 3D scene (three.js r181): renderer, camera, interaction and the frame loop.
// The scooter lives in scooter/, the showrooms in stages.js, the test ride in ride.js.
// Render-on-demand, GPU tiering, and no shading of pixels hidden behind the mobile bottom sheet.
import * as THREE from 'three';
import { CAMERAS, EXHAUSTS, LIVERIES, PARTS, SIDE_PANEL_MQ, findById } from './config.js';
import { createEffects } from './effects.js';
import { createStudioEnvMap } from './env-map.js';
import { VespaOrbitController } from './orbit-controller.js';
import { createQualityGovernor } from './quality-governor.js';
import { createRide } from './ride.js';
import { createScooter } from './scooter/assembly.js';
import { setDetail } from './scooter/geo.js';
import { createStages } from './stages.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOutQuint = (x) => 1 - Math.pow(1 - clamp01(x), 5);
const easeInOut = (x) => { const k = clamp01(x); return k * k * k * (k * (k * 6 - 15) + 10); };

const RES_SCALES = [1, 0.82, 0.67, 0.55];
const MIN_PIXEL_RATIO = 0.75;
// With only the flag, sea or underglow moving, 30 fps is indistinguishable and halves GPU work.
const AMBIENT_FRAME_MS = 1000 / 30;
// Mirrors the `.console-sheet` height transition in app.css.
const SHEET_TRANSITION_MS = 340;
const SHEET_CORNER_MARGIN = 26;
const INTRO_S = 2.6;
// On phones the scooter sits a little below the middle of the free area, clear of the title.
const INSET_BIAS = 58;

// Metres that must fit in the free part of the viewport, per camera: [width, height]
const FIT = { hero: [2.72, 1.92], heroFlag: [2.98, 2.0], front: [1.35, 1.25], brake: [0.86, 0.72], rear: [1.50, 1.35], cockpit: [1.05, 0.90], top: [2.45, 1.3], part: [1.45, 1.15], explode: [3.45, 2.40], explodeNarrow: [3.45, 2.5] };

// Camera moves for the hands-off show: slow, close, like a commercial.
const SHOTS = [
  { from: [[2.9, 0.42, 2.3], [0.30, 0.55, 0]], to: [[3.5, 0.70, 0.9], [0.32, 0.62, 0]], s: 5.2 },
  { from: [[1.55, 0.34, 0.95], [0.78, 0.26, 0.05]], to: [[1.10, 0.48, 1.25], [0.66, 0.34, 0.05]], s: 4.6 },
  { from: [[-0.10, 0.92, 2.2], [-0.42, 0.55, 0]], to: [[-1.35, 0.72, 1.95], [-0.62, 0.48, 0]], s: 5.0 },
  { from: [[-2.1, 1.75, -1.5], [-0.2, 0.75, 0]], to: [[-2.7, 1.15, 0.2], [-0.2, 0.70, 0]], s: 5.0 },
  { from: [[-0.95, 1.50, 0.35], [0.35, 1.02, 0]], to: [[-0.45, 1.36, -0.15], [0.40, 1.02, 0]], s: 4.4 },
  { from: [[0.6, 2.9, 3.0], [-0.05, 0.5, 0]], to: [[2.42, 1.36, 3.62], [-0.19, 0.68, 0]], s: 5.6 }
];

export function createVespaScene(canvas, options = {}) {
  const stageWrap = canvas.parentElement;
  const cb = {
    interact: options.onUserInteract || (() => {}),
    firstFrame: options.onFirstFrame || (() => {}),
    pick: options.onPickPart || (() => {}),
    labels: options.onLabels || (() => {}),
    ride: options.onRideTick || (() => {}),
    heart: options.onHeart || (() => {})
  };
  const fonts = options.fonts || { display: 'Georgia, serif', ui: 'sans-serif' };
  const reduceMotion = Boolean(options.reduceMotion);

  // Lightweight GPU tiering. Many budget Android phones report 8 slow cores, so memory counts too.
  const cores = navigator.hardwareConcurrency || 6;
  const memoryGb = navigator.deviceMemory || 8;
  const forced = options.tier;
  const isLowTier = forced ? forced === 'low' : cores <= 4 || memoryGb <= 4;
  const maxDpr = isLowTier ? 1.5 : 2;
  const sidePanel = window.matchMedia(SIDE_PANEL_MQ);
  setDetail(isLowTier ? 0.62 : sidePanel.matches && window.innerWidth > 900 ? 1 : 0.8);

  let resLevel = 0;
  const pixelRatioFor = (level) =>
    Math.max(MIN_PIXEL_RATIO, Math.min(window.devicePixelRatio || 1, maxDpr) * RES_SCALES[level]);

  let stageW = stageWrap.clientWidth || 390;
  let stageH = Math.max(1, stageWrap.clientHeight || 600);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatioFor(resLevel));
  renderer.setSize(stageW, stageH, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // The key light never moves, so the shadow map is only redrawn when the scooter does.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, stageW / stageH, 0.08, 140);
  camera.position.set(2.55, 1.30, 3.55);

  const stages = createStages(renderer, scene, fonts, { high: !isLowTier });
  const scooter = createScooter(fonts, { high: !isLowTier });
  const vespa = scooter.root;
  scene.add(vespa);
  const fx = createEffects(scooter.lean);
  vespa.add(stages.contact);
  vespa.add(fx.pool);
  const ride = createRide(scene);

  let currentCameraId = 'hero';
  let autoSpin = true;
  let bikeRotGoal = null;
  let revShake = 0;
  let applied = null;
  let shadowDirty = true;
  let dirty = true;
  let explode = 0;
  let explodeGoal = 0;
  let director = null;
  let intro = options.intro && !reduceMotion ? 0 : null;
  let envPack = null;
  let envKey = '';

  const controls = new VespaOrbitController(camera, canvas, {
    minDistance: 0.75,
    maxDistance: 8.2,
    onInteractStart: () => {
      bikeRotGoal = null;
      intro = null;
      if (director) stopDirector();
      cb.interact();
    },
    onTap: (x, y) => pick(x, y),
    onDoubleTap: () => setCameraPreset('hero', false),
    onChange: () => schedule()
  });

  /* ------------------------------------------ state ------------------------------------------ */
  function applyEnv(state) {
    const livery = findById(LIVERIES, state.livery);
    const key = state.showroom === 'studio' ? `studio/${livery.id}` : state.showroom;
    if (key === envKey) return;
    envKey = key;
    const next = createStudioEnvMap(renderer, state.showroom, state.showroom === 'studio' ? livery.stage : null);
    if (envPack) envPack.envRT.dispose();
    envPack = next;
    scene.environment = next.texture;
  }

  const GLOW = {
    studio: { beam: 0.0, lamp: 0.13, tail: 0.10, pool: 0.42, add: false },
    ximen: { beam: 0.42, lamp: 0.95, tail: 0.60, pool: 0.85, add: true },
    crosswalk: { beam: 0.0, lamp: 0.13, tail: 0.08, pool: 0.26, add: false },
    sunset: { beam: 0.20, lamp: 0.65, tail: 0.40, pool: 0.55, add: true }
  };

  function applyGlow(state) {
    const g = GLOW[state.showroom];
    const on = state.headlight;
    fx.beam.visible = on && g.beam > 0;
    fx.beamMat.uniforms.uK.value = g.beam;
    fx.lampGlow.visible = on;
    fx.lampGlow.material.opacity = g.lamp;
    fx.tailGlow.visible = on;
    fx.tailGlow.material.opacity = g.tail;
    const at = scooter.lampAt();
    fx.lampGlow.position.set(at[0] + 0.02, at[1], 0);
    fx.beam.position.set(at[0], at[1], 0);
    fx.pool.visible = state.underglow !== 'off';
    fx.poolMat.opacity = g.pool;
    const blending = g.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    if (fx.poolMat.blending !== blending) { fx.poolMat.blending = blending; fx.poolMat.needsUpdate = true; }
    if (state.underglow !== 'off' && state.underglow !== 'rainbow') fx.poolMat.color.set(state.underglow);
  }

  function applyState(state, opts = {}) {
    const first = !applied;
    const changed = scooter.applyState(state, { animate: !first && !reduceMotion && opts.animate !== false });
    if (!changed.length) return;
    const has = (...keys) => keys.some((k) => changed.includes(k));
    if (has('showroom', 'livery')) {
      stages.set(state.showroom, state.livery);
      applyEnv(state);
      maxDistanceFor(state.showroom);
    }
    if (has('showroom', 'headlight', 'underglow', 'model')) applyGlow(state);
    applied = { ...state };
    shadowDirty = true;
    invalidate();
  }

  // Never back out through the scenery.
  function maxDistanceFor(showroom) {
    controls.maxDistance = explodeGoal > 0 ? { ximen: 8.0, crosswalk: 9.2 }[showroom] || 12 : 8.2;
  }

  /* ------------------------------------------ picking ------------------------------------------ */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function partAt(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(Object.values(scooter.parts), true);
    for (const h of hits) {
      let o = h.object;
      let shown = true;
      let id = null;
      while (o) { if (!o.visible) shown = false; if (o.userData.part) { id = o.userData.part; break; } o = o.parent; }
      if (shown && id) return id;
    }
    return null;
  }
  function pick(x, y) {
    if (ride.st.on) return;
    const id = partAt(x, y);
    if (!id) return;
    if (!reduceMotion) scooter.pop([id], 0.62);
    cb.pick(id);
    invalidate();
  }

  /* ------------------------------------------ viewport ------------------------------------------ */
  // The view offset keeps the scooter centred above the mobile sheet; the scissor skips covered pixels.
  let insetGoal = 0;
  let insetFrom = 0;
  let insetNow = 0;
  let insetStart = 0;
  let insetAnimating = false;
  let scissorInset = 0;
  let scissorOn = false;

  const isNarrow = () => !sidePanel.matches;

  function baseFov() {
    const a = stageW / stageH;
    return a >= 1.1 ? 30 : a >= 0.75 ? 35 : 43;
  }
  let fovNow = baseFov();
  let fovBoost = 0;

  function applyProjection() {
    camera.aspect = stageW / stageH;
    camera.fov = fovNow + fovBoost;
    if (insetNow > 0 && isNarrow()) {
      camera.setViewOffset(stageW, stageH, 0, Math.round((insetNow - INSET_BIAS) * 0.5), stageW, stageH);
    } else if (!isNarrow() && !ride.st.on) {
      // Desktop: a touch lower, so the title has room above the scooter.
      camera.setViewOffset(stageW, stageH, 0, -Math.round(stageH * 0.035), stageW, stageH);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    const hidden = isNarrow() ? Math.floor(scissorInset - SHEET_CORNER_MARGIN) : 0;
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
    stages.mirror.setSize(Math.min(1024, stageW * ratio * 0.5), Math.min(1024, stageH * ratio * 0.5));
    fovNow = baseFov();
    applyProjection();
  }

  function resize() {
    const w = stageWrap.clientWidth || 390;
    const h = Math.max(1, stageWrap.clientHeight || 600);
    const ratio = pixelRatioFor(resLevel);
    if (w === stageW && h === stageH && Math.abs(ratio - renderer.getPixelRatio()) < 0.001) return;
    const flipped = (w / h > 1) !== (stageW / stageH > 1);
    stageW = w;
    stageH = h;
    applySize();
    if (flipped && !ride.st.on) setCameraPreset(currentCameraId, true);
    governor.reset();
    // Resizing clears the drawing buffer; repaint in the same frame so it never flashes empty.
    if (started) renderNow();
  }

  // mode 'instant' | 'drag' (follows a finger) | 'animated' (travels with the CSS transition)
  function setBottomInset(px, mode = 'instant') {
    const next = Math.max(0, Number(px) || 0);
    if (mode === 'animated' && started && next !== insetNow) {
      insetFrom = insetNow;
      insetGoal = next;
      insetStart = performance.now();
      insetAnimating = true;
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
    // The free area changed a lot: refit the current framing.
    if (mode !== 'drag' && !ride.st.on && !director) setCameraPreset(currentCameraId, !started, { keepAngle: started });
    invalidate();
  }

  /* ------------------------------------------ camera ------------------------------------------ */
  function fitted(pos, look, fit, height = stageH, width = stageW, inset = insetGoal) {
    const d = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]);
    const tan = Math.tan(THREE.MathUtils.degToRad(fovNow) / 2);
    const free = isNarrow() && width === stageW ? Math.max(0.3, (height - inset - 176) / height) : 0.86;
    const need = Math.max(fit[0] / (2 * tan * (width / height)), fit[1] / (2 * tan * free));
    // Wide screens keep the composed distance; tight ones back away until everything fits.
    const pull = Math.max(0.86, need / d);
    return look.map((v, i) => v + (pos[i] - v) * pull);
  }

  function alignBike() {
    const n = ((vespa.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    vespa.rotation.y = n;
    bikeRotGoal = 0;
  }

  // Without the flag the scooter is shorter, so the hero framing moves forward with it.
  function heroView() {
    const dx = applied && applied.rack !== 'flag' ? 0.13 : 0;
    const c = CAMERAS[0];
    stages.setAxis(c.look[0] + dx);
    return { ...c, pos: [c.pos[0] + dx, c.pos[1], c.pos[2]], look: [c.look[0] + dx, c.look[1], c.look[2]] };
  }

  // id: a camera from config.js, or 'part:<partId>' for a close-up of one part
  function setCameraPreset(id, instant = false, { keepAngle = false } = {}) {
    let cfg = CAMERAS.find((c) => c.id === id);
    let fit = FIT[id];
    if (!cfg && id.startsWith('part:')) {
      const part = PARTS[id.slice(5)];
      if (part.view) { cfg = { ...part.view, alignBike: true }; fit = FIT.part; } else cfg = CAMERAS.find((c) => c.id === part.cam);
    }
    if (!cfg) id = 'hero';
    if (id === 'hero') cfg = heroView();
    currentCameraId = id;
    fit = fit || FIT[cfg.id] || FIT.part;
    if (id === 'hero' && applied && applied.rack === 'flag') fit = FIT.heroFlag;
    if (explodeGoal > 0) fit = isNarrow() ? FIT.explodeNarrow : FIT.explode;
    if (cfg.alignBike) alignBike(); else if (!keepAngle) bikeRotGoal = null;
    let pos = cfg.pos;
    if (keepAngle) {
      const o = controls.goalOffset();
      pos = cfg.look.map((v, i) => v + o[i]);
      const d = Math.hypot(...o);
      const d0 = Math.hypot(...cfg.pos.map((v, i) => v - cfg.look[i]));
      pos = cfg.look.map((v, i) => v + (o[i] / d) * d0);
    }
    controls.flyTo(fitted(pos, cfg.look, fit), cfg.look, instant);
    invalidate();
  }

  function setAutoSpin(enabled) {
    autoSpin = Boolean(enabled);
    schedule();
  }

  function triggerRev() {
    const ex = applied ? applied.exhaust : 'stock';
    fx.burst(ex === 'ti' ? 46 : ex === 'stock' ? 22 : 36, scooter.exhaustTip(), findById(EXHAUSTS, ex).flame, ex === 'stock' ? 0.3 : 1);
    revShake = 1.0;
    schedule();
  }

  /* ------------------------------------------ exploded view ------------------------------------------ */
  function setExploded(on) {
    explodeGoal = on ? (isNarrow() ? 0.72 : 1) : 0;
    if (applied) maxDistanceFor(applied.showroom);
    intro = null;
    if (on) alignBike();
    if (reduceMotion) explode = explodeGoal;
    setCameraPreset('hero', reduceMotion);
    if (on) alignBike();
    if (!on) cb.labels(null);
    invalidate();
  }
  const labelIds = ['mirrors', 'windshield', 'controls', 'seat', 'rack', 'cowlR', 'exhaust', 'forkShock', 'wheelF', 'disc', 'caliper', 'shield'];
  const tmp = new THREE.Vector3();
  function emitLabels() {
    if (explode < 0.3 || explodeGoal === 0) return;
    const list = [];
    for (const id of labelIds) {
      if (id === 'windshield' && applied.windshield === 'none') continue;
      const g = scooter.parts[id];
      tmp.set(...PARTS[id].anchor);
      g.localToWorld(tmp);
      tmp.project(camera);
      list.push({ id, x: (tmp.x * 0.5 + 0.5) * stageW, y: (-tmp.y * 0.5 + 0.5) * stageH });
    }
    cb.labels(list, { w: stageW, h: stageH, inset: insetNow, k: clamp01((explode - 0.3) / 0.35) });
  }

  /* ------------------------------------------ hands-off show ------------------------------------------ */
  function startDirector() {
    director = { i: 0, t: 0 };
    alignBike();
    schedule();
  }
  function stopDirector() {
    if (!director) return;
    director = null;
    controls.syncFromCamera();
    schedule();
  }
  const dFrom = new THREE.Vector3();
  const dTo = new THREE.Vector3();
  const dLook = new THREE.Vector3();
  function runDirector(dt) {
    director.t += dt;
    const shot = SHOTS[director.i % SHOTS.length];
    if (director.t > shot.s) { director.i++; director.t = 0; return runDirector(0); }
    const k = easeInOut(director.t / shot.s) * 0.5 + (director.t / shot.s) * 0.5;
    const wide = stageW / stageH < 0.8 ? 1.32 : 1;
    dLook.set(...shot.from[1]).lerp(dTo.set(...shot.to[1]), k);
    dFrom.set(...shot.from[0]).lerp(dTo.set(...shot.to[0]), k).sub(dLook).multiplyScalar(wide).add(dLook);
    camera.position.copy(dFrom);
    camera.lookAt(dLook);
    return true;
  }

  /* ------------------------------------------ test ride ------------------------------------------ */
  const rideCam = new THREE.Vector3();
  const rideLook = new THREE.Vector3();
  let rideBlend = 0;
  function startRide() {
    if (!applied) return;
    intro = null;
    director = null;
    explodeGoal = 0;
    explode = 0;
    bikeRotGoal = null;
    vespa.rotation.y = 0;
    controls.enabled = false;
    ride.start(applied);
    stages.setRiding(true);
    rideBlend = 0;
    applyProjection();
    rideCam.copy(camera.position);
    controls.targetToVector(rideLook);
    shadowDirty = true;
    invalidate();
  }
  function stopRide() {
    if (!ride.st.on) return;
    ride.stop();
    stages.setRiding(false);
    vespa.position.set(0, 0, 0);
    scooter.lean.rotation.x = 0;
    scooter.setSteer(0);
    fovBoost = 0;
    applyProjection();
    controls.enabled = true;
    setCameraPreset('hero', true);
    shadowDirty = true;
    invalidate();
  }
  const want = new THREE.Vector3();
  const wantLook = new THREE.Vector3();
  function runRide(dt) {
    const st = ride.st;
    const got = ride.update(dt, elapsed);
    const portrait = stageW / stageH < 0.8;
    vespa.position.z = st.z;
    vespa.rotation.y = -st.lean * 0.22;
    scooter.lean.rotation.x = st.lean;
    scooter.lean.position.y = Math.sin(elapsed * 38) * 0.0016 * Math.min(1, st.speed / 40);
    scooter.setSteer(st.lean * 0.42);
    wheelAngle += (st.speed / 3.6 / scooter.getWheelRadius()) * dt;
    stages.scrollTo(st.dist);
    const rush = st.speed / ride.top();
    want.set((portrait ? -4.5 : -3.35) - rush * 0.5, (portrait ? 2.05 : 1.55) - rush * 0.25, st.z * 0.72 + (portrait ? 0.75 : 1.35));
    wantLook.set(portrait ? 1.7 : 1.15, portrait ? 0.62 : 0.80, st.z * 0.86);
    rideBlend = Math.min(1, rideBlend + dt / 1.4);
    const a = rideBlend < 1 ? 1 - Math.pow(1 - easeInOut(rideBlend), dt * 60 / 8) : 1 - Math.exp(-6 * dt);
    rideCam.lerp(want, a);
    rideLook.lerp(wantLook, a);
    camera.position.copy(rideCam);
    if (rush > 0.55 && !reduceMotion) { camera.position.y += Math.sin(elapsed * 47) * 0.003 * rush; }
    camera.lookAt(rideLook);
    camera.rotateZ(-st.lean * 0.10);
    const boost = rush * 11;
    if (Math.abs(boost - fovBoost) > 0.02) { fovBoost = boost; applyProjection(); }
    if (got) cb.heart(st.hearts);
    cb.ride(st, ride.top());
    shadowDirty = true;
  }

  /* ------------------------------------------ drawing ------------------------------------------ */
  let elapsed = 0;
  let wheelAngle = 0;
  let framesRendered = 0;
  let framesSkipped = 0;
  const hsl = new THREE.Color();

  function pose() {
    if (scooter.hasFlag()) scooter.waveFlag(elapsed, ride.st.on ? Math.min(1, ride.st.speed / 70) : 0);
    if (applied && applied.underglow === 'rainbow') {
      hsl.setHSL((elapsed * 0.10) % 1, 0.95, 0.56);
      scooter.glowMat.color.copy(hsl);
      fx.poolMat.color.copy(hsl);
    }
    scooter.spinWheels(wheelAngle);
    const spread = ride.st.on ? 0 : explode;
    fx.lampGlow.material.opacity = GLOW[applied ? applied.showroom : 'studio'].lamp * (1 - spread);
    fx.beam.visible = Boolean(applied && applied.headlight && GLOW[applied.showroom].beam > 0 && spread < 0.05);
    fx.tailGlow.visible = Boolean(applied && applied.headlight && spread < 0.05);
  }

  function draw() {
    pose();
    // Portrait framings stand further back; the haze must not swallow the scooter there.
    const base = stages.looks[applied ? applied.showroom : 'studio'].fog;
    if (!ride.st.on) {
      const extra = Math.max(0, camera.position.length() - 4.6);
      scene.fog.near = base[0] + extra;
      scene.fog.far = base[1] + extra;
    }
    stages.update(camera, elapsed);
    if (shadowDirty) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
    }
    if (stages.needsMirror()) stages.renderMirror(camera);
    if (scissorOn) {
      renderer.setScissorTest(false);
      renderer.setClearColor(scene.background, 1);
      renderer.clear(true, false, false);
      renderer.setScissorTest(true);
    }
    renderer.render(scene, camera);
    emitLabels();
    framesRendered++;
    dirty = false;
  }

  // view: 'current' keeps what is on screen, 'hero' always frames the whole scooter for posters.
  function captureFrame(targetW = 960, targetH = 620, { view = 'current' } = {}) {
    const prevRatio = renderer.getPixelRatio();
    const keep = { p: camera.position.clone(), q: camera.quaternion.clone(), r: vespa.rotation.y, f: fovNow, b: fovBoost, e: explode };
    renderer.setScissorTest(false);
    fovNow = 30;
    camera.clearViewOffset();
    camera.fov = 30;
    camera.aspect = targetW / targetH;
    if (view === 'hero') {
      vespa.rotation.y = 0;
      explode = 0;
      scooter.place(0, 0);
      const c = heroView();
      camera.position.set(...fitted(c.pos, c.look, applied && applied.rack === 'flag' ? [2.95, 2.10] : [2.42, 1.85], targetH, targetW, 0));
      camera.lookAt(...c.look);
      if (targetH > 600) camera.setViewOffset(targetW, targetH, 0, -Math.round(targetH * 0.045), targetW, targetH);
      renderer.shadowMap.needsUpdate = true;
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setPixelRatio(1);
    renderer.setSize(targetW, targetH, false);
    stages.mirror.setSize(targetW / 2, targetH / 2);
    pose();
    stages.update(camera, elapsed);
    if (stages.needsMirror()) stages.renderMirror(camera);
    renderer.render(scene, camera);
    const out = document.createElement('canvas');
    out.width = targetW;
    out.height = targetH;
    out.getContext('2d').drawImage(canvas, 0, 0, targetW, targetH);

    // Restore the live viewport and repaint it in the same task
    camera.position.copy(keep.p);
    camera.quaternion.copy(keep.q);
    vespa.rotation.y = keep.r;
    explode = keep.e;
    fovBoost = keep.b;
    scooter.place(easeInOut(explode), 0);
    renderer.setPixelRatio(prevRatio);
    scissorOn = false;
    applySize();
    shadowDirty = true;
    if (started) draw();
    return out;
  }

  /* ------------------------------------------ frame loop ------------------------------------------ */
  // Runs only while something is moving; fully stopped when the tab is hidden or a modal covers the stage.
  const governor = createQualityGovernor({
    levelCount: RES_SCALES.length,
    onChange: (level) => {
      resLevel = level;
      stages.setMirror(level < 2);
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

  // Advances everything by dt seconds. Returns true while the picture needs the full frame rate.
  function step(dt) {
    elapsed += dt;
    let full = false;

    if (ride.st.on) {
      runRide(dt);
      full = true;
    } else {
      if (bikeRotGoal !== null) {
        vespa.rotation.y += (bikeRotGoal - vespa.rotation.y) * (1 - Math.exp(-8 * dt));
        if (Math.abs(vespa.rotation.y - bikeRotGoal) < 0.004) {
          vespa.rotation.y = bikeRotGoal;
          bikeRotGoal = null;
        }
        shadowDirty = true;
        full = true;
      } else if (autoSpin && !controls.dragging && !director && explodeGoal === 0 && intro === null) {
        vespa.rotation.y += 0.22 * dt;
        shadowDirty = true;
        full = true;
      }
    }

    if (intro !== null) {
      // Opening shot: the parts fly together while the camera comes round to the front.
      intro += dt / INTRO_S;
      const k = easeOutQuint(intro);
      explode = 1 - easeInOut(Math.min(1, intro * 1.25));
      vespa.rotation.y = -1.5 * (1 - k);
      shadowDirty = true;
      full = true;
      if (intro >= 1) { intro = null; explode = 0; vespa.rotation.y = 0; }
    } else if (explode !== explodeGoal) {
      const d = explodeGoal - explode;
      explode = Math.abs(d) < 0.002 ? explodeGoal : explode + Math.sign(d) * Math.min(Math.abs(d), dt / 1.05);
      shadowDirty = true;
      full = true;
    }
    if (scooter.place(easeInOut(explode), dt)) { shadowDirty = true; full = true; }

    if (revShake > 0) {
      if (!ride.st.on) scooter.lean.position.y = Math.sin(elapsed * 62) * 0.0055 * revShake;
      revShake = Math.max(0, revShake - 1.0 * dt);
      shadowDirty = true;
      full = true;
      if (revShake === 0) scooter.lean.position.y = 0;
    }
    if (fx.update(dt, elapsed)) full = true;

    if (insetAnimating) {
      const t = performance.now() - insetStart;
      insetNow = insetFrom + (insetGoal - insetFrom) * easeOutQuint(t / SHEET_TRANSITION_MS);
      // Keep the wider scissor until the CSS transition has certainly finished.
      if (t >= SHEET_TRANSITION_MS + 60) {
        insetNow = scissorInset = insetGoal;
        insetAnimating = false;
      }
      applyProjection();
      full = true;
    }

    if (director) { runDirector(dt); full = true; } else if (!ride.st.on && controls.update(dt)) full = true;
    return full;
  }

  function tick(time) {
    rafId = 0;
    // Waking from idle: assume one nominal frame so the first frame already reacts to the input.
    const frameMs = lastTick ? time - lastTick : 1000 / 60;
    lastTick = time;
    const fullRate = step(Math.min(frameMs / 1000, 0.05));

    const ambient = scooter.hasFlag() || (applied && applied.underglow === 'rainbow') || stages.isAnimated();
    const ambientDue = ambient && time - lastRender >= AMBIENT_FRAME_MS - 2;
    if (dirty || fullRate || ambientDue) {
      draw();
      lastRender = time;
    } else {
      framesSkipped++;
    }

    // Only back-to-back full-rate frames say anything about GPU headroom.
    if (fullRate && wasFullRate) governor.sample(frameMs);
    else governor.interrupt();
    wasFullRate = fullRate;

    if (fullRate || ambient) schedule();
    else lastTick = 0; // fully idle until something invalidates the frame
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
    envKey = '';
    if (applied) applyEnv(applied);
    shadowDirty = true;
    scissorOn = false;
    applySize();
    governor.reset();
    resume();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(stageWrap);

  /* ------------------------------------------ boot ------------------------------------------ */
  applySize();
  if (options.initialState) applyState(options.initialState);
  setCameraPreset('hero', true);
  if (intro !== null) { explode = 1; vespa.rotation.y = -1.5; }
  scooter.place(easeInOut(explode), 0);

  function start() {
    if (started || disposed) return;
    started = true;
    // The first frame is drawn right away, even in a background tab or behind a modal.
    if (!contextLost) {
      draw();
      lastRender = performance.now();
      if (!firstFrameDone) {
        firstFrameDone = true;
        cb.firstFrame();
      }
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
    setExploded,
    startDirector,
    stopDirector,
    startRide,
    stopRide,
    setThrottle: (v) => { ride.st.throttle = clamp01(v); schedule(); },
    setSteer: (v) => { ride.st.steer = Math.max(-1, Math.min(1, v)); schedule(); },
    triggerRev,
    captureFrame,
    resize,
    refreshFonts() {
      scooter.refreshFonts();
      stages.refreshFonts();
      invalidate();
    },
    getScooter: () => scooter,
    // Deterministic stepping for tests and still renders: stops the clock and draws one frame.
    debug: {
      freeze() { halt(); suspended = true; },
      step(seconds, n = 1) { for (let i = 0; i < n; i++) step(seconds / n); draw(); },
      setRotation(a) { bikeRotGoal = null; intro = null; vespa.rotation.y = a; shadowDirty = true; },
      setCamera(pos, look) { controls.flyTo(pos, look, true); },
      partAt
    },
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
      stages.mirror.dispose();
      if (envPack) envPack.envRT.dispose();
      renderer.dispose();
    }
  };
}
