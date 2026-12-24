// Test ride: the scooter stays near the origin while the street scrolls past. Pure state, no DOM.
import * as THREE from 'three';
import { PRIDE } from './scooter/textures.js';

const TAU = Math.PI * 2;
const HEARTS = 14;
const SPACING = 13;
export const LANE = 3.1;

function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.30);
  s.bezierCurveTo(-0.46, 0.02, -0.34, 0.36, -0.14, 0.34);
  s.bezierCurveTo(-0.05, 0.33, 0, 0.26, 0, 0.20);
  s.bezierCurveTo(0, 0.26, 0.05, 0.33, 0.14, 0.34);
  s.bezierCurveTo(0.34, 0.36, 0.46, 0.02, 0, -0.30);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.10, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 14 });
  g.translate(0, 0, -0.05);
  g.rotateY(Math.PI / 2);
  return g;
}

// Top speed and pull depend on the exhaust and body, so a build feels different on the road.
export function rideTuning(state) {
  const top = { sprint: 98, primavera: 95, gts: 122, v946: 96, px: 88 }[state.model] ?? 95;
  const pipe = { stock: 0, akrapovic: 4, polini: 6, ti: 8 }[state.exhaust] ?? 0;
  return { top: top + pipe, pull: 1 + pipe / 30 };
}

export function createRide(scene) {
  const hearts = new THREE.InstancedMesh(heartGeometry(), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }), HEARTS);
  hearts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hearts.frustumCulled = false;
  hearts.visible = false;
  hearts.castShadow = false;
  const c = new THREE.Color();
  for (let i = 0; i < HEARTS; i++) hearts.setColorAt(i, c.set(PRIDE[i % 6]));
  scene.add(hearts);

  const st = { on: false, speed: 0, throttle: 0, steer: 0, z: 0, lean: 0, dist: 0, hearts: 0, rpm: 0.12 };
  const items = [];
  let nextAt = 0;
  let tuning = { top: 95, pull: 1 };
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const e = new THREE.Euler();
  // Hearts come in gentle weaves instead of random scatter, so there is a line to ride.
  const laneAt = (d) => Math.sin(d * 0.055) * 1.75 + Math.sin(d * 0.021 + 1.3) * 0.7;

  return {
    st,
    start(state) {
      Object.assign(st, { on: true, speed: 0, throttle: 0, steer: 0, z: 0, lean: 0, dist: 0, hearts: 0, rpm: 0.12 });
      tuning = rideTuning(state);
      items.length = 0;
      nextAt = 26;
      for (let i = 0; i < HEARTS; i++) { items.push({ at: nextAt, z: laneAt(nextAt), got: 0 }); nextAt += SPACING; }
      hearts.visible = true;
    },
    stop() { st.on = false; hearts.visible = false; },
    top: () => tuning.top,
    // Returns the number of hearts collected this step.
    update(dt, t) {
      const target = tuning.top * st.throttle;
      const rate = st.throttle > 0 ? 0.62 * tuning.pull : 0.85;
      st.speed += (target - st.speed) * (1 - Math.exp(-rate * dt));
      if (st.speed < 0.05 && !st.throttle) st.speed = 0;
      const mps = st.speed / 3.6;
      st.dist += mps * dt;
      const grip = Math.min(1, st.speed / 24);
      const wantLean = st.steer * 0.42 * grip;
      st.lean += (wantLean - st.lean) * (1 - Math.exp(-6 * dt));
      st.z = Math.max(-LANE, Math.min(LANE, st.z + st.lean * dt * (4 + mps * 0.42)));
      if (Math.abs(st.z) === LANE) st.lean *= Math.exp(-8 * dt);
      const wantRpm = 0.12 + (st.throttle ? 0.30 : 0) * st.throttle + 0.58 * (st.speed / tuning.top);
      st.rpm += (wantRpm - st.rpm) * (1 - Math.exp(-7 * dt));

      let got = 0;
      for (let i = 0; i < HEARTS; i++) {
        const it = items[i];
        const x = it.at - st.dist;
        if (!it.got && x < 0.9 && x > -0.9 && Math.abs(it.z - st.z) < 0.62) { it.got = 0.001; st.hearts++; got++; }
        if (it.got) it.got += dt * 3.2;
        if (x < -7) { it.at = nextAt; it.z = laneAt(nextAt); it.got = 0; nextAt += SPACING; }
        const k = it.got ? Math.max(0, 1 - it.got) : 1;
        p.set(x + (it.got ? 0 : 0), 0.62 + Math.sin(t * 2.6 + i) * 0.06 + it.got * 1.2, it.z);
        q.setFromEuler(e.set(0, t * 1.7 + (i / HEARTS) * TAU, 0));
        s.setScalar(Math.max(0.0001, (it.got ? 0.75 + it.got : 0.75) * k));
        hearts.setMatrixAt(i, m.compose(p, q, s));
      }
      hearts.instanceMatrix.needsUpdate = true;
      return got;
    }
  };
}
