// The scooter is modelled in code, so its proportions can be checked without a GPU.
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';
import { test } from 'node:test';

// `three` resolves to the vendored build, exactly as in tools/build-vespa.mjs.
const THREE_URL = new URL('../vespa-src/vendor/three/three.module.js', import.meta.url).href;
if (nodeModule.registerHooks) {
  nodeModule.registerHooks({ resolve: (name, ctx, next) => (name === 'three' ? { url: THREE_URL, shortCircuit: true } : next(name, ctx)) });
} else {
  // Node older than 22.15
  nodeModule.register(`data:text/javascript,export const resolve=(n,c,next)=>n==='three'?{url:${JSON.stringify(THREE_URL)},shortCircuit:true}:next(n,c)`);
}

const THREE = await import(THREE_URL);
const { hull, tube, cyl, box, track } = await import('../vespa-src/js/scooter/geo.js');
const build = await import('../vespa-src/js/scooter/build.js');
const { SPECS } = await import('../vespa-src/js/scooter/specs.js');
const { MODELS, EXHAUSTS, MIRRORS, RIMS, DISCS } = await import('../vespa-src/js/config.js');
const { createRide, rideTuning } = await import('../vespa-src/js/ride.js');

const materials = new Proxy({}, { get: (t, k) => (t[k] ||= Object.assign(new THREE.MeshBasicMaterial(), { name: k })) });

// Signed volume: positive when the faces of a closed surface point outward.
function volume(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position;
  let v = 0;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    v += a.dot(b.cross(c)) / 6;
  }
  return v;
}

function check(name, group) {
  let meshes = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    for (const key of ['position', 'normal']) {
      const arr = o.geometry.attributes[key].array;
      assert.ok(arr.every(Number.isFinite), `${name}/${o.name}: ${key} has NaN`);
    }
  });
  assert.ok(meshes > 0, `${name} is empty`);
}

test('closed surfaces face outward', () => {
  assert.ok(volume(hull([[-1, 0, 1, 1, 1, 2, 2], [1, 0, 1, 1, 1, 2, 2]])) > 0, 'hull');
  assert.ok(volume(tube([[0, 0, 0], [0, 0.5, 0.1], [0, 1, 0]], 0.1)) > 0, 'tube');
  for (const axis of ['x', 'y', 'z']) assert.ok(volume(cyl(0.5, 1, { axis })) > 0, `cylinder ${axis}`);
  assert.ok(volume(box(0.2, 0.1, 0.3)) > 0, 'box');
});

test('section curves never overshoot their key values', () => {
  const f = track([0, 1, 2, 3], [0, 1, 1, 0]);
  for (let x = 0; x <= 3; x += 0.05) assert.ok(f(x) >= -1e-9 && f(x) <= 1 + 1e-9, String(x));
});

test('all five bodies build cleanly at real scooter size', () => {
  assert.deepEqual(Object.keys(SPECS).sort(), MODELS.map((m) => m.id).sort());
  for (const { id } of MODELS) {
    const root = new THREE.Group();
    for (const [part, group] of Object.entries(build.buildBody(id, materials))) {
      check(`${id}/${part}`, group);
      root.add(group);
    }
    const size = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
    assert.ok(size.x > 1.7 && size.x < 2.2, `${id} length ${size.x.toFixed(2)} m`);
    assert.ok(size.y > 0.9 && size.y < 1.3, `${id} height ${size.y.toFixed(2)} m`);
    assert.ok(size.z > 0.45 && size.z < 0.75, `${id} width ${size.z.toFixed(2)} m`);
  }
});

test('every option that swaps a part has geometry', () => {
  const wheel = SPECS.sprint.wheel;
  for (const { id } of EXHAUSTS) { check(id, build.buildExhaust(id, materials)); assert.ok(build.EXHAUST_TIP[id], id); }
  for (const { id } of MIRRORS) check(id, build.buildMirrors(id, materials));
  for (const { id } of RIMS) check(id, build.buildRim(id, wheel, materials));
  for (const { id } of DISCS) check(id, build.buildDisc(id, materials));
  for (const tall of [true, false]) check('screen', build.buildWindshield(tall, materials));
  for (const f of ['buildControls', 'buildCrashbars', 'buildRack', 'buildFlagPole', 'buildCase', 'buildBasket']) check(f, build[f](materials));
});

test('the ride reaches its top speed, stays on the road, and hearts can be collected', () => {
  const ride = createRide(new THREE.Scene());
  const build0 = { model: 'gts', exhaust: 'ti' };
  ride.start(build0);
  ride.st.throttle = 1;
  ride.st.steer = 1;
  for (let i = 0; i < 60 * 20; i++) ride.update(1 / 60, i / 60);
  assert.ok(Math.abs(ride.st.speed - rideTuning(build0).top) < 1, `speed ${ride.st.speed}`);
  assert.ok(Math.abs(ride.st.z) <= 3.1 + 1e-9);

  // A rider who follows the weave picks up hearts.
  ride.start(build0);
  ride.st.throttle = 1;
  for (let i = 0; i < 60 * 25; i++) {
    const ahead = ride.st.dist + 6;
    const lane = Math.sin(ahead * 0.055) * 1.75 + Math.sin(ahead * 0.021 + 1.3) * 0.7;
    ride.st.steer = Math.max(-1, Math.min(1, (lane - ride.st.z) * 1.6));
    ride.update(1 / 60, i / 60);
  }
  assert.ok(ride.st.hearts >= 8, `hearts ${ride.st.hearts}`);
  ride.st.throttle = 0;
  for (let i = 0; i < 60 * 12; i++) ride.update(1 / 60, i / 60);
  assert.equal(ride.st.speed, 0);
});
