// Puts the parts together: variants are built the first time they are needed and kept.
import * as THREE from 'three';
import { CALIPERS, GRIPS, LIVERIES, PARTS, SHOCKS, TRIMS, findById } from '../config.js';
import {
  EXHAUST_TIP, FLAG, buildBasket, buildBody, buildCaliper, buildCase, buildControls, buildCrashbars, buildDisc, buildEngine,
  buildExhaust, buildFlagPole, buildFork, buildMirrors, buildRack, buildRim, buildShock, buildTyre, buildWindshield
} from './build.js';
import { V } from './geo.js';
import { createMaterials } from './materials.js';
import { FRONT_X, REAR_X, SPECS } from './specs.js';
import { badgeTexture, dialTexture, flagTexture, paintTexture, plateTexture, stickerTexture } from './textures.js';

const STEER_AT = V(0.392, 0.93, 0);
const STEER_AXIS = V(0.392 - 0.58, 0.93 - 0.518, 0).normalize();

export function createScooter(fonts, { high = true } = {}) {
  const { M, white, ti } = createMaterials(fonts);
  const root = new THREE.Group();
  const lean = new THREE.Group();
  root.add(lean);
  const steer = new THREE.Group();
  steer.position.copy(STEER_AT);
  const steerIn = new THREE.Group();
  steerIn.position.copy(STEER_AT).negate();
  steer.add(steerIn);
  lean.add(steer);

  const FRONT = new Set(['head', 'controls', 'mirrors', 'windshield', 'fender', 'forkShock', 'wheelF', 'disc', 'caliper']);
  const parts = {};
  for (const id of Object.keys(PARTS)) {
    const g = new THREE.Group();
    g.userData.part = id;
    g.userData.travel = V(...PARTS[id].explode);
    g.userData.pop = 0;
    parts[id] = g;
    (FRONT.has(id) ? steerIn : lean).add(g);
  }

  // Wheels and disc turn inside their part, so the part itself can still travel in the exploded view.
  const spinF = new THREE.Group();
  const spinR = new THREE.Group();
  const spinD = new THREE.Group();
  const caliperAt = new THREE.Group();
  parts.wheelF.add(spinF);
  parts.wheelR.add(spinR);
  parts.disc.add(spinD);
  parts.caliper.add(caliperAt);

  const cache = new Map();
  function variant(slot, key, build) {
    const id = `${slot.uuid}/${key}`;
    let obj = cache.get(id);
    if (!obj && key !== 'none') {
      obj = build();
      cache.set(id, obj);
      slot.add(obj);
    }
    for (const child of slot.children) if (child.userData.variant !== undefined) child.visible = false;
    if (obj) { obj.userData.variant = key; obj.visible = true; }
  }
  // A slot is a group dedicated to one swappable thing inside a part.
  const slots = {};
  const slot = (parent, name) => {
    const k = `${name}`;
    if (!slots[k]) { slots[k] = new THREE.Group(); parent.add(slots[k]); }
    return slots[k];
  };

  parts.controls.add(buildControls(M));
  const crash = buildCrashbars(M);
  parts.crashbar.add(crash);
  const rackFrame = buildRack(M);
  parts.rack.add(rackFrame);

  // Number plate
  const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.200, 0.100), M.plate);
  plateMesh.rotation.y = -Math.PI / 2;
  plateMesh.rotation.x = 0;
  const plateHolder = new THREE.Group();
  plateHolder.add(plateMesh);
  plateHolder.rotation.z = -0.30;
  parts.tail.add(plateHolder);

  // Waving flag
  const flagGeo = new THREE.PlaneGeometry(FLAG.w, FLAG.h, 26, 8);
  flagGeo.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const flagTex = flagTexture();
  // A little self-light keeps the six colours true under neon and at dusk.
  const flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, emissive: '#ffffff', emissiveMap: flagTex, emissiveIntensity: 0.38, color: '#c4c4c4', side: THREE.DoubleSide, roughness: 0.72 }));
  flagMesh.position.set(FLAG.x - FLAG.w / 2 - 0.006, FLAG.y1 - FLAG.h / 2 - 0.02, 0.094);
  flagMesh.castShadow = true;
  const flagBase = flagGeo.attributes.position.array.slice();

  // Underglow strips
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ff4d8d' });
  const strips = new THREE.Group();
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.010, 0.012), glowMat);
    m.position.set(0.06, 0.176, s * 0.108);
    strips.add(m);
  }
  parts.floor.add(strips);

  const paints = new Map();
  const getPaint = (livery, graphic) => {
    const k = `${livery.id}/${graphic}`;
    if (!paints.has(k)) {
      if (paints.size > 5) { const [old, tex] = paints.entries().next().value; tex.dispose(); paints.delete(old); }
      paints.set(k, paintTexture(livery, graphic, high ? 2048 : 1024));
    }
    return paints.get(k);
  };

  let plateTex = null;
  let stickerTex = null;
  let applied = null;
  let wheelR = 0.228;

  function setTex(mat, prevTex, next) {
    mat.map = next;
    if (prevTex) prevTex.dispose();
    return next;
  }

  function pop(ids, amount = 1) {
    for (const id of ids) parts[id].userData.pop = Math.max(parts[id].userData.pop, amount);
  }

  // Touches only what changed. Returns the list of changed keys.
  function applyState(state, { animate = true } = {}) {
    const prev = applied || {};
    const ch = (k) => prev[k] !== state[k];
    const changed = Object.keys(state).filter(ch);
    if (!changed.length) return changed;
    const S = SPECS[state.model];
    wheelR = S.wheel.r;
    const size = `${S.wheel.r}/${S.wheel.tyre}`;
    const popped = [];

    if (ch('model')) {
      const key = `body/${state.model}`;
      if (!cache.has(key)) cache.set(key, buildBody(state.model, M));
      const body = cache.get(key);
      for (const [id, obj] of Object.entries(body)) variant(slot(parts[id], `body-${id}`), state.model, () => obj);
      const [px, py] = body.tail.userData.plateAt;
      plateHolder.position.set(px - 0.010, py, 0);
      spinF.position.set(FRONT_X, wheelR, 0);
      spinR.position.set(REAR_X, wheelR, 0);
      spinD.position.set(FRONT_X, wheelR, 0);
      caliperAt.position.set(FRONT_X, wheelR, 0);
      variant(slot(spinF, 'tyreF'), size, () => buildTyre(S.wheel, M));
      variant(slot(spinR, 'tyreR'), size, () => buildTyre(S.wheel, M));
      variant(slot(parts.forkShock, 'fork'), size, () => buildFork(M, wheelR));
      variant(slot(parts.engine, 'engine'), size, () => buildEngine(M, wheelR));
      popped.push(...Object.keys(parts));
    }
    if (ch('model') || ch('rim')) {
      variant(slot(spinF, 'rimF'), `${size}/${state.rim}`, () => buildRim(state.rim, S.wheel, M));
      variant(slot(spinR, 'rimR'), `${size}/${state.rim}`, () => buildRim(state.rim, S.wheel, M));
      M.rim.map = state.rim === 'rainbow' ? ti : white;
      M.rim.color.set({ silver: '#d3d8de', black: '#1c1c21', rainbow: '#ffffff' }[state.rim]);
      M.rim.roughness = state.rim === 'black' ? 0.32 : 0.2;
      M.rimLip.color.set(state.rim === 'black' ? '#c9ced5' : '#f1f4f7');
      if (!ch('model')) popped.push('wheelF', 'wheelR');
    }
    if (ch('disc')) {
      variant(slot(spinD, 'disc'), state.disc, () => buildDisc(state.disc, M));
      M.discInner.color.set({ stock: '#7d828a', goldwave: '#e2ab2e', drilled: '#2f8fe0' }[state.disc]);
      popped.push('disc');
    }
    if (ch('caliper')) {
      const cal = findById(CALIPERS, state.caliper);
      const radial = state.caliper !== 'stock';
      variant(slot(caliperAt, 'caliper'), radial ? 'radial' : 'stock', () => buildCaliper(radial, M));
      M.caliper.map = cal.ti ? ti : white;
      M.caliper.color.set({ stock: '#a9aeb6', brembo_red: '#d81e28', brembo_gold: '#d9a021', cnc_rainbow: '#ffffff' }[state.caliper]);
      M.caliper.metalness = cal.ti ? 1 : state.caliper === 'brembo_gold' ? 0.75 : 0.25;
      popped.push('caliper');
    }
    if (ch('model') || ch('shock')) {
      const sh = findById(SHOCKS, state.shock);
      const res = state.shock !== 'stock';
      variant(slot(parts.forkShock, 'shockF'), `${res}`, () => buildShock([0.612, 0.480, 0.132], [0.716, 0.255, 0.132], M, { r: 0.021, reservoir: res }));
      variant(slot(parts.engine, 'shockL'), `${res}`, () => buildShock([-0.80, 0.50, -0.108], [-0.70, 0.245, -0.124], M, { reservoir: res, resSide: -1 }));
      variant(slot(parts.engine, 'shockR'), state.model === 'gts' ? `${res}` : 'none', () => buildShock([-0.80, 0.50, 0.108], [-0.70, 0.245, 0.112], M, { reservoir: res, resSide: -1 }));
      M.spring.color.set({ stock: '#232327', ohlins: '#ffc51a', rpm: '#e01c5a', ti: '#25c3d8' }[state.shock]);
      M.reservoir.color.set({ stock: '#6f757e', ohlins: '#d99a22', rpm: '#8a35d6', ti: '#a46be8' }[state.shock]);
      if (ch('shock') && sh) popped.push('forkShock');
    }
    if (ch('exhaust')) {
      variant(slot(parts.exhaust, 'exhaust'), state.exhaust, () => buildExhaust(state.exhaust, M));
      popped.push('exhaust');
    }
    if (ch('tire')) M.wall.color.set({ white: '#f8f5ee', black: '#1b1b1e', neon: '#ff3f86' }[state.tire]);
    if (ch('mirror')) {
      variant(slot(parts.mirrors, 'mirror'), state.mirror, () => buildMirrors(state.mirror, M));
      popped.push('mirrors');
    }
    if (ch('trim')) {
      const tr = findById(TRIMS, state.trim);
      M.trim.map = tr.ti ? ti : white;
      M.trim.color.set({ chrome: '#eef1f4', black: '#202026', titanium: '#ffffff', gold: '#eebb52' }[state.trim]);
      M.trim.roughness = state.trim === 'black' ? 0.28 : 0.09;
    }
    if (ch('grip')) {
      const gr = findById(GRIPS, state.grip);
      M.lever.color.set({ stock: '#c6cbd2', redgold: '#d2242f', purple: '#a65cf0' }[state.grip] || gr.lever);
      M.grip.color.set({ stock: '#1b1b1f', redgold: '#c9962a', purple: '#e2508f' }[state.grip] || gr.grip);
      popped.push('controls');
    }
    if (ch('windshield')) {
      variant(slot(parts.windshield, 'screen'), state.windshield, () => buildWindshield(state.windshield === 'tall', M));
      popped.push('windshield');
    }
    if (ch('rack')) {
      rackFrame.visible = state.rack !== 'none';
      variant(slot(parts.rack, 'load'), state.rack, () => {
        if (state.rack === 'case') return buildCase(M);
        if (state.rack === 'basket') return buildBasket(M);
        const g = buildFlagPole(M);
        g.add(flagMesh);
        return g;
      });
      popped.push('rack');
    }
    if (ch('crashbar')) { crash.visible = state.crashbar; popped.push('crashbar'); }
    if (ch('saddle')) {
      M.seat.color.set(state.saddle);
      const c = new THREE.Color(state.saddle);
      const lum = c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
      M.piping.color.set(lum > 0.45 ? '#8a5a3a' : '#f4ead8');
      M.seatDark.color.copy(c).multiplyScalar(0.45);
      if (applied) popped.push('seat');
    }

    const livery = findById(LIVERIES, state.livery);
    if (ch('livery') || ch('graphic')) {
      M.paint.map = getPaint(livery, state.graphic);
      const irid = Boolean(livery.iridescent);
      if ((M.paint.iridescence > 0) !== irid) M.paint.needsUpdate = true;
      M.paint.iridescence = irid ? 1 : 0;
      M.paint.iridescenceIOR = 1.8;
      M.paint.iridescenceThicknessRange = [220, 520];
      const light = new THREE.Color(livery.base);
      M.badge.color.set(light.r * 0.3 + light.g * 0.6 + light.b * 0.1 > 0.55 && state.graphic !== 'fade' ? '#5b5f68' : '#f4f6f8');
    }
    if (ch('finish') || ch('livery')) {
      const irid = Boolean(livery.iridescent);
      const f = { gloss: [0.36, 0, 1, 0.03], matte: [0.62, 0, 0, 0.5], pearl: [0.34, 0.55, 1, 0.05] }[state.finish];
      M.paint.roughness = irid ? Math.min(f[0], 0.3) : f[0];
      M.paint.metalness = irid && state.finish !== 'matte' ? 0.62 : f[1];
      if ((M.paint.clearcoat > 0) !== (f[2] > 0)) M.paint.needsUpdate = true;
      M.paint.clearcoat = f[2];
      M.paint.clearcoatRoughness = f[3];
    }
    if (ch('sticker') || ch('livery')) stickerTex = setTex(M.sticker, stickerTex, stickerTexture(state.sticker, livery, fonts.display));
    if (ch('plate')) plateTex = setTex(M.plate, plateTex, plateTexture(state.plate));
    if (ch('headlight')) M.lamp.color.set(state.headlight ? '#fff6da' : '#8f8d92');
    if (ch('underglow')) {
      strips.visible = state.underglow !== 'off';
      if (state.underglow !== 'off' && state.underglow !== 'rainbow') glowMat.color.set(state.underglow);
    }

    if (animate && applied) pop(popped, ch('model') ? 0.55 : 1);
    applied = { ...state };
    return changed;
  }

  const off = V(0, 0, 0);
  // e: 0 assembled .. 1 exploded. Returns true while any part is still popping into place.
  function place(e, dt) {
    let busy = false;
    for (const g of Object.values(parts)) {
      const u = g.userData;
      if (u.pop > 0) {
        u.pop = Math.max(0, u.pop - dt * 2.4);
        busy = true;
      }
      const k = e + u.pop * u.pop * (3 - 2 * u.pop) * 0.34 * (1 - e);
      g.position.copy(off.copy(u.travel).multiplyScalar(k));
    }
    return busy;
  }

  const fp = flagGeo.attributes.position;
  const fn = flagGeo.attributes.normal;
  function waveFlag(t, wind = 0) {
    const amp = 0.034 + wind * 0.018;
    const sp = 4.6 + wind * 9;
    for (let i = 0; i < fp.count; i++) {
      const bx = flagBase[i * 3];
      const by = flagBase[i * 3 + 1];
      const d = FLAG.w / 2 - bx; // distance from the pole
      const k = Math.min(1, d / 0.16);
      const ph = d * 13.5 - t * sp + by * 2.4;
      const z = Math.sin(ph) * amp * k * (0.6 + d);
      const slope = Math.cos(ph) * amp * k * (0.6 + d) * 13.5;
      fp.setXYZ(i, bx + d * d * 0.05, by - d * d * (0.20 - wind * 0.16), z);
      const l = Math.hypot(slope, 1);
      fn.setXYZ(i, slope / l, 0, 1 / l);
    }
    fp.needsUpdate = true;
    fn.needsUpdate = true;
  }
  waveFlag(0);

  return {
    root, lean, parts, M, glowMat, strips,
    applyState, place, pop, waveFlag,
    hasFlag: () => Boolean(applied) && applied.rack === 'flag',
    getWheelRadius: () => wheelR,
    spinWheels(angle) { spinF.rotation.z = spinR.rotation.z = spinD.rotation.z = -angle; },
    setSteer(a) { steer.quaternion.setFromAxisAngle(STEER_AXIS, a); },
    exhaustTip: () => EXHAUST_TIP[applied ? applied.exhaust : 'akrapovic'],
    lampAt: () => { const n = SPECS[applied ? applied.model : 'sprint'].nacelle; const k = n[n.length - 1]; return [k[0] + 0.03, k[1], 0]; },
    // The display face can finish loading after the first frame.
    refreshFonts() {
      if (!applied) return;
      stickerTex = setTex(M.sticker, stickerTex, stickerTexture(applied.sticker, findById(LIVERIES, applied.livery), fonts.display));
      M.badge.map.dispose();
      M.badge.map = badgeTexture(fonts.display);
      M.dial.map.dispose();
      M.dial.map = dialTexture(fonts.ui);
    }
  };
}
