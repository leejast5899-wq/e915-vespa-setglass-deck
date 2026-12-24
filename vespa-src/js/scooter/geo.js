// Surface-modelling helpers: every body panel is a skin over spline-driven sections, in metres,
// in bike space (x forward, y up, z to the rider's right, ground at y = 0).
import * as THREE from 'three';

const TAU = Math.PI * 2;

// Segment counts scale with this, so phones build lighter meshes from the same definitions.
let detail = 1;
export function setDetail(k) { detail = k; }
export const getDetail = () => detail;
const seg = (n, min) => Math.max(min, Math.round(n * detail));
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

// Monotone cubic interpolation: section curves never overshoot between their key values.
export function track(xs, ys) {
  const n = xs.length;
  const d = [];
  const m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

// Turns rows of points into an indexed, smooth-shaded surface.
export function skin(rows, { closed = false, flip = false } = {}) {
  const R = rows.length;
  const C = rows[0].length;
  const pos = new Float32Array(R * C * 3);
  let k = 0;
  for (const row of rows) for (const p of row) { pos[k++] = p.x; pos[k++] = p.y; pos[k++] = p.z; }
  const index = [];
  const cols = closed ? C : C - 1;
  for (let r = 0; r < R - 1; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * C + c;
      const b = r * C + ((c + 1) % C);
      const e = a + C;
      const f = b + C;
      if (flip) index.push(a, b, e, b, f, e);
      else index.push(a, e, b, b, e, f);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Rows that collapse to a point (rounded ends) share one averaged normal, so tips shade cleanly.
  const nor = geo.attributes.normal;
  for (const r of [0, R - 1]) {
    const row = rows[r];
    if (row[0].distanceTo(row[Math.floor(C / 2)]) > 1e-5) continue;
    const avg = V(0, 0, 0);
    for (let c = 0; c < C; c++) avg.add(V(nor.getX(r * C + c), nor.getY(r * C + c), nor.getZ(r * C + c)));
    avg.normalize();
    for (let c = 0; c < C; c++) nor.setXYZ(r * C + c, avg.x, avg.y, avg.z);
  }
  return geo;
}

// Section keys: [x, yCentre, up, down, halfWidth, exponentUp, exponentDown, zCentre]
export function sectionTracks(keys) {
  const sorted = [...keys].sort((a, b) => a[0] - b[0]);
  const xs = sorted.map((s) => s[0]);
  const col = (i, d) => track(xs, sorted.map((s) => s[i] ?? d));
  return {
    x0: xs[0], x1: xs[xs.length - 1],
    yc: col(1), up: col(2), dn: col(3), w: col(4), nu: col(5, 2.4), nd: col(6, 2.4), z: col(7, 0)
  };
}

export function sectionPoint(T, x, phi, scale = 1, dx = 0) {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const n = s >= 0 ? T.nu(x) : T.nd(x);
  const h = s >= 0 ? T.up(x) : T.dn(x);
  return V(x + dx, T.yc(x) + h * scale * spow(s, 2 / n), T.z(x) + T.w(x) * scale * spow(c, 2 / n));
}

// Closed hull along x with rounded ends.
export function hull(keys, { along = 40, around = 36, cap = 0.03, capFront = cap, capRear = cap } = {}) {
  along = seg(along, 4);
  around = seg(around / 2, 6) * 2;
  const T = sectionTracks(keys);
  const rows = [];
  const capSteps = seg(6, 4);
  const ring = (x, scale, dx) => {
    const row = [];
    for (let i = 0; i < around; i++) row.push(sectionPoint(T, x, (i / around) * TAU, scale, dx));
    return row;
  };
  for (let i = 0; i < capSteps; i++) {
    const a = (i / capSteps) * Math.PI / 2;
    rows.push(ring(T.x0, Math.sin(a), -capRear * Math.cos(a)));
  }
  for (let i = 0; i <= along; i++) rows.push(ring(T.x0 + (T.x1 - T.x0) * (i / along), 1, 0));
  for (let i = capSteps - 1; i >= 0; i--) {
    const a = (i / capSteps) * Math.PI / 2;
    rows.push(ring(T.x1, Math.sin(a), capFront * Math.cos(a)));
  }
  return skin(rows, { closed: true, flip: false });
}

// Tube with a radius that can change along its length; ends are rounded off.
export function tube(points, radius, { segs = 32, radial = 10, closed = false, flat = 1, tension = 0.5 } = {}) {
  segs = seg(segs, 3);
  radial = seg(radial, 5);
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : V(...p))), closed, 'catmullrom', tension);
  const frames = curve.computeFrenetFrames(segs, closed);
  const rows = [];
  const at = Array.isArray(radius) ? track(radius.map((_, i) => i / (radius.length - 1)), radius) : () => radius;
  const ring = (i, scale, push) => {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const r = at(t) * scale;
    const row = [];
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * TAU;
      row.push(p.clone()
        .addScaledVector(frames.normals[i], Math.cos(a) * r)
        .addScaledVector(frames.binormals[i], Math.sin(a) * r * flat)
        .addScaledVector(frames.tangents[i], push));
    }
    return row;
  };
  if (!closed) {
    for (const a of [0, 0.4, 0.9]) rows.push(ring(0, Math.sin(a), -at(0) * Math.cos(a)));
  }
  for (let i = 0; i <= segs; i++) rows.push(ring(i, 1, 0));
  if (!closed) {
    for (const a of [0.9, 0.4, 0]) rows.push(ring(segs, Math.sin(a), at(1) * Math.cos(a)));
  }
  return skin(rows, { closed: true, flip: true });
}

const AXES = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };

// Solid of revolution. Profile points are [radius, offsetAlongAxis].
export function lathe(profile, { axis = 'z', at = [0, 0, 0], segs = 40, sharp = false } = {}) {
  if (segs > 12) segs = seg(segs, 12);
  let pts = profile;
  if (sharp) pts = profile.flatMap((p, i) => (i && i < profile.length - 1 ? [p, p] : [p]));
  const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-5), y)), segs);
  const e = AXES[axis];
  geo.rotateX(e[0]);
  geo.rotateZ(e[2]);
  geo.translate(...at);
  return geo;
}

export function cyl(r, len, { axis = 'z', at = [0, 0, 0], segs = 20, bevel = Math.min(r, len) * 0.18, r2 = r } = {}) {
  const h = len / 2;
  return lathe(
    [[0, -h], [r - bevel, -h], [r - bevel * 0.3, -h + bevel * 0.3], [r, -h + bevel],
      [r2, h - bevel], [r2 - bevel * 0.3, h - bevel * 0.3], [r2 - bevel, h], [0, h]],
    { axis, at, segs, sharp: true }
  );
}

// Flat profile given a thickness and a soft edge. The shape lies in x/y, thickness runs along z.
export function plate(shape, depth, { bevel = 0.002, at = [0, 0, 0], curve = 10, rot = null, bevelSegments = 2 } = {}) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(1e-4, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: -bevel, bevelSegments, curveSegments: curve
  });
  geo.translate(0, 0, -depth / 2 + bevel);
  if (rot) { geo.rotateX(rot[0]); geo.rotateY(rot[1]); geo.rotateZ(rot[2]); }
  geo.translate(...at);
  return geo;
}

export function roundRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function box(w, h, d, { r = Math.min(w, h, d) * 0.22, at = [0, 0, 0], rot = null } = {}) {
  return plate(roundRect(w, h, r), d, { bevel: Math.min(r * 0.8, d * 0.3), at, rot, curve: 4 });
}

export function ellipsoid(rx, ry, rz, at, segs = 20) {
  const n = seg(segs, 8);
  const geo = new THREE.SphereGeometry(1, n, Math.round(n * 0.7));
  geo.scale(rx, ry, rz);
  geo.translate(...at);
  return geo;
}

// Rounded window between two radii of a wheel or a disc, as a closed path (for Shape.holes).
export function sectorHole(r1, r2, a0, a1, { skew = 0, round = 0.22 } = {}) {
  const pts = [];
  const N = 7;
  const p = (r, a) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  const da = a1 - a0;
  const dr = r2 - r1;
  const ra = da * round;
  const rr = dr * round;
  for (let i = 0; i <= N; i++) pts.push(p(r1, a0 + ra + ((da - 2 * ra) * i) / N));
  for (let i = 0; i <= N; i++) pts.push(p(r1 + rr + ((dr - 2 * rr) * i) / N, a1 + (skew * i) / N));
  for (let i = N; i >= 0; i--) pts.push(p(r2, a0 + skew + ra + ((da - 2 * ra) * i) / N));
  for (let i = N; i >= 0; i--) pts.push(p(r1 + rr + ((dr - 2 * rr) * i) / N, a0 + (skew * i) / N));
  return new THREE.Path(pts.reverse());
}

// Planar side projection: the livery is one continuous graphic that flows across every panel.
export const PAINT_X = [-1.05, 1.05];
export const PAINT_Y = [0.1, 1.15];
export function sideProjectUV(geo, dx = 0) {
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) + dx - PAINT_X[0]) / (PAINT_X[1] - PAINT_X[0]);
    uv[i * 2 + 1] = (p.getY(i) - PAINT_Y[0]) / (PAINT_Y[1] - PAINT_Y[0]);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

export function mergeGeos(list) {
  let vCount = 0;
  let iCount = 0;
  for (const g of list) {
    vCount += g.attributes.position.count;
    iCount += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(vCount * 3);
  const nor = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  let v = 0;
  let k = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array.subarray(0, n * 3), v * 3);
    nor.set(g.attributes.normal.array.subarray(0, n * 3), v * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, n * 2), v * 2);
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.array[i] + v;
    else for (let i = 0; i < n; i++) idx[k++] = v + i;
    v += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

export function mirrorZ(geo) {
  const g = geo.clone();
  g.scale(1, 1, -1);
  const i = g.index.array;
  for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; }
  return g;
}

// Collects geometry per material, then emits one merged mesh per material.
export class Bag {
  constructor() { this.lists = new Map(); }
  add(material, ...geos) {
    if (!this.lists.has(material)) this.lists.set(material, []);
    this.lists.get(material).push(...geos);
    return this;
  }
  both(material, geo) { return this.add(material, mirrorZ(geo), geo); }
  build(materials, { paintDx = 0, group = new THREE.Group(), shadow = true } = {}) {
    for (const [key, list] of this.lists) {
      const geo = mergeGeos(list);
      if (key === 'paint') sideProjectUV(geo, paintDx);
      const mesh = new THREE.Mesh(geo, materials[key]);
      if (!materials[key]) throw new Error(`unknown material ${key}`);
      mesh.castShadow = shadow && !materials[key].transparent;
      mesh.name = key;
      group.add(mesh);
    }
    return group;
  }
}
