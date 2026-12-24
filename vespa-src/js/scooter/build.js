// Builds the scooter as separate parts, so each one can be tapped, swapped and pulled apart.
import * as THREE from 'three';
import {
  Bag, V, box, cyl, ellipsoid, hull, lathe, mirrorZ, plate, roundRect, sectionPoint, sectionTracks,
  sectorHole, skin, track, tube
} from './geo.js';
import { FRONT_X, REAR_X, SPECS } from './specs.js';

const TAU = Math.PI * 2;

/* ---------------------------------- body panels (per model) ---------------------------------- */

function shieldSurface(def) {
  const curve = new THREE.CatmullRomCurve3(def.line.map(([x, y]) => V(x, y, 0)));
  const ts = def.width.map((_, i) => i / (def.width.length - 1));
  const width = track(ts, def.width);
  const sweep = track(ts, def.sweep);
  return (u, v, off = 0) => {
    const c = curve.getPoint(v);
    const t = curve.getTangent(v);
    return V(c.x + t.y * off - sweep(v) * Math.pow(Math.abs(u), 2.3), c.y - t.x * off, width(v) * u);
  };
}

function patch(surface, u0, u1, v0, v1, off, nu, nv) {
  const rows = [];
  for (let j = 0; j <= nv; j++) {
    const row = [];
    for (let i = 0; i <= nu; i++) row.push(surface(u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv, off));
    rows.push(row);
  }
  return rows;
}

// Decals carry their own 0..1 UV across the patch.
function decal(rows, flip) {
  const geo = skin(rows, { flip });
  const R = rows.length;
  const C = rows[0].length;
  const uv = new Float32Array(R * C * 2);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    uv[(r * C + c) * 2] = c / (C - 1);
    uv[(r * C + c) * 2 + 1] = r / (R - 1);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function beltLine(keys, phiR, off = 0, n = 26) {
  const T = sectionTracks(keys);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const p = sectionPoint(T, T.x1 + (T.x0 - T.x1) * (i / n), phiR);
    p.z += off;
    pts.push(p);
  }
  return pts;
}

export function buildBody(modelId, M) {
  const S = SPECS[modelId];
  const parts = {};

  // Tail monocoque with lamp, plate bracket and rear hugger
  const tail = new Bag();
  tail.add('paint', hull(S.tail, { along: 46, around: 40, cap: 0.022 }));
  const TT = sectionTracks(S.tail);
  const tx = TT.x0;
  const ty = TT.yc(tx);
  tail.add('trim', hull([
    [tx - 0.012, ty + 0.012, 0.050, 0.046, 0.066, 3.2, 3.2], [tx + 0.05, ty + 0.012, 0.056, 0.052, 0.074, 3.2, 3.2]
  ], { along: 4, around: 28, cap: 0.004 }));
  tail.add('tailLens', hull([
    [tx - 0.030, ty + 0.012, 0.036, 0.034, 0.052, 3.0, 3.0], [tx, ty + 0.012, 0.042, 0.038, 0.058, 3.0, 3.0]
  ], { along: 4, around: 28, cap: 0.012 }));
  // Black tail plank that carries the number plate
  const plank = [];
  for (let j = 0; j <= 10; j++) {
    const t = j / 10;
    const w = 0.052 + 0.018 * Math.sin(t * Math.PI);
    plank.push([V(tx + 0.09 - t * 0.135, ty - 0.055 - t * 0.215, w), V(tx + 0.082 - t * 0.135, ty - 0.055 - t * 0.215, 0), V(tx + 0.09 - t * 0.135, ty - 0.055 - t * 0.215, -w)]);
  }
  tail.add('plastic', skin(plank), skin(plank, { flip: true }));
  tail.add('tailLens', ellipsoid(0.006, 0.014, 0.024, [tx - 0.052, ty - 0.225, 0], 12));
  for (const s of [-1, 1]) {
    tail.add('trim', ellipsoid(0.024, 0.017, 0.014, [tx + 0.035, ty - 0.045, s * 0.100], 14));
    tail.add('amber', ellipsoid(0.021, 0.014, 0.012, [tx + 0.026, ty - 0.045, s * 0.104], 14));
  }
  parts.tail = tail.build(M);
  parts.tail.userData.plateAt = [tx - 0.036, ty - 0.148];

  // Side cowls: separate panels so they can lift off the frame
  for (const side of ['R', 'L']) {
    const bag = new Bag();
    const cowlGeo = hull(S.cowl, { along: 46, around: 40, cap: 0.026 });
    const conv = side === 'R' ? (g) => g : mirrorZ;
    bag.add('paint', conv(cowlGeo));
    const TC = sectionTracks(S.cowl);
    const strip = beltLine(S.cowl, 0.02, 0.0015).filter((p) => p.x < -0.165 && p.x > -0.86);
    bag.add('trim', conv(tube(strip, [0.0012, 0.0042, 0.0046, 0.0042, 0.0012], { segs: 44, radial: 8 })));
    if (S.swage) {
      const low = beltLine(S.cowl, -0.62, 0.001).filter((p) => p.x < -0.2 && p.x > -0.80);
      bag.add('trim', conv(tube(low, [0.001, 0.0026, 0.0026, 0.001], { segs: 40, radial: 6 })));
    }
    if (S.gills && side === 'R') {
      for (let i = 0; i < 4; i++) {
        const x = -0.225 - i * 0.034;
        const a = sectionPoint(TC, x, 0.62);
        const b = sectionPoint(TC, x - 0.010, 0.16);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        mid.z = sectionPoint(TC, x - 0.005, 0.38).z + 0.001;
        bag.add('dark', tube([a, mid, b], [0.003, 0.0078, 0.003], { segs: 12, radial: 8, flat: 0.8 }));
        const o = V(-0.009, 0, 0.0018);
        bag.add('trim', tube([a.clone().add(o), mid.clone().add(o), b.clone().add(o)], [0.001, 0.0026, 0.001], { segs: 12, radial: 6 }));
      }
    }
    // "Pride" script badge follows the panel surface
    const rows = [];
    for (let j = 0; j <= 6; j++) {
      const row = [];
      for (let i = 0; i <= 14; i++) {
        const x = side === 'R' ? -0.70 + 0.19 * (i / 14) : -0.51 - 0.19 * (i / 14);
        const p = sectionPoint(TC, x, 0.18 + 0.50 * (j / 6), 1.004);
        p.z += 0.0014;
        if (side === 'L') p.z *= -1;
        row.push(p);
      }
      rows.push(row);
    }
    bag.add('badge', decal(rows, true));
    parts[`cowl${side}`] = bag.build(M);
  }

  // Seat with piping, stitched step and grab rail
  const seat = new Bag();
  seat.add('seat', hull(S.seat, { along: 50, around: 44, cap: 0.024 }));
  const pipe = [...beltLine(S.seat, 0, 0.002), ...beltLine(S.seat, Math.PI, -0.002).reverse()];
  pipe.forEach((p) => { p.y -= 0.006; });
  seat.add('piping', tube(pipe, 0.0042, { segs: 90, radial: 7, closed: true }));
  const TS = sectionTracks(S.seat);
  const seam = (x) => Array.from({ length: 13 }, (_, i) => sectionPoint(TS, x + 0.012 * Math.cos((i / 12) * Math.PI * 2), 0.08 + (i / 12) * (Math.PI - 0.16), 1.004));
  if (!S.floating) {
    for (const x of [-0.17, -0.25, -0.33, -0.41, -0.58, -0.66]) seat.add('piping', tube(seam(x), 0.0016, { segs: 24, radial: 5 }));
    const strapPts = Array.from({ length: 15 }, (_, i) => sectionPoint(TS, -0.50, -0.12 + (i / 14) * (Math.PI + 0.24), 1.012));
    seat.add('seatDark', tube(strapPts, 0.010, { segs: 30, radial: 8, flat: 0.28 }));
    const r = S.seat[S.seat.length - 1];
    seat.add('trim', tube([
      V(-0.60, 0.752, 0.158), V(-0.72, 0.770, 0.152), V(r[0] - 0.045, 0.800, 0.105), V(r[0] - 0.072, 0.808, 0),
      V(r[0] - 0.045, 0.800, -0.105), V(-0.72, 0.770, -0.152), V(-0.60, 0.752, -0.158)
    ], 0.0085, { segs: 60, radial: 10 }));
  } else {
    // Cantilever: one swept aluminium arm carries the solo seat
    seat.add('trim', hull([
      [-0.30, 0.640, 0.020, 0.030, 0.050, 3, 3], [-0.24, 0.690, 0.022, 0.024, 0.046, 3, 3],
      [-0.20, 0.735, 0.026, 0.022, 0.044, 3, 3], [-0.17, 0.765, 0.012, 0.022, 0.044, 3, 3]
    ], { along: 20, around: 20, cap: 0.016 }));
    seat.add('trim', hull([[-0.56, 0.780, 0.010, 0.010, 0.060, 3, 3], [-0.17, 0.768, 0.012, 0.012, 0.050, 3, 3]], { along: 12, around: 18, cap: 0.012 }));
    for (const s of [-1, 1]) seat.add('spring', tube([V(-0.33, 0.665, s * 0.03), V(-0.42, 0.772, s * 0.03)], 0.011, { segs: 8, radial: 10 }));
  }
  parts.seat = seat.build(M);

  // Legshield, horncast, inner glovebox, edge beading
  const surf = shieldSurface(S.shield);
  const shield = new Bag();
  shield.add('paint', skin(patch(surf, -1, 1, 0, 1, 0, 34, 54)));
  shield.add('paint', skin(patch(surf, -0.985, 0.985, 0, 0.995, -0.014, 34, 40), { flip: true }));
  const edge = [];
  for (let i = 2; i <= 40; i++) edge.push(surf(1, i / 40, -0.007));
  for (let i = 1; i < 10; i++) edge.push(surf(1 - i / 5, 1, -0.007));
  for (let i = 40; i >= 2; i--) edge.push(surf(-1, i / 40, -0.007));
  shield.add('trim', tube(edge, 0.0095, { segs: 190, radial: 9 }));
  // Horncast ridge
  const cast = [];
  const cw = track([0, 0.25, 0.7, 1], [0.010, 0.032, 0.046, 0.054]);
  const ch = track([0, 0.2, 0.75, 1], [0.004, 0.026, 0.040, 0.034]);
  for (let j = 0; j <= 36; j++) {
    const t = j / 36;
    const v = 0.40 + t * 0.585;
    const row = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI;
      const p = surf(0, v, -0.004 + ch(t) * Math.pow(Math.sin(a), 0.75));
      p.z = cw(t) * Math.cos(a);
      row.push(p);
    }
    cast.push(row);
  }
  shield.add('paint', skin(cast, { flip: true }));
  const crown = [];
  for (let i = 0; i <= 20; i++) crown.push(surf(0, 0.415 + (i / 20) * 0.20, -0.004 + ch((0.015 + (i / 20) * 0.20) / 0.585) + 0.001));
  shield.add('trim', tube(crown, [0.001, 0.0032, 0.0036, 0.001], { segs: 20, radial: 7 }));
  for (let i = 0; i < 6; i++) {
    const v = 0.735 + i * 0.026;
    const t = (v - 0.40) / 0.585;
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const a = 0.55 + (k / 10) * (Math.PI - 1.1);
      const p = surf(0, v, -0.004 + ch(t) * Math.pow(Math.sin(a), 0.75) + 0.001);
      p.z = cw(t) * Math.cos(a);
      pts.push(p);
    }
    shield.add(i % 2 ? 'trim' : 'dark', tube(pts, 0.0042, { segs: 14, radial: 7 }));
  }
  // Inner fairing: a pocket that swells out of the back of the shield, with lid, lock and bag hook
  const soft = (k, e) => Math.max(0, 1 - Math.pow(Math.abs(k), e));
  const pocket = [];
  for (let j = 0; j <= 26; j++) {
    const k = (j / 13) - 1;
    const row = [];
    for (let i = 0; i <= 26; i++) {
      const u = (i / 13) - 1;
      row.push(surf(u * 0.86, 0.655 + k * 0.215, -0.012 - 0.085 * Math.pow(soft(u, 5) * soft(k, 5), 0.6)));
    }
    pocket.push(row);
  }
  shield.add('plastic', skin(pocket, { flip: true }));
  const lid = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU;
    const c = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.45);
    const d = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.45);
    lid.push(surf(c * 0.60, 0.665 + d * 0.120, -0.097));
  }
  shield.add('dark', tube(lid, 0.0022, { segs: 90, radial: 5, closed: true }));
  const lock = surf(0, 0.745, -0.099);
  shield.add('trim', cyl(0.010, 0.010, { axis: 'x', at: [lock.x, lock.y, 0] }),
    tube([V(lock.x + 0.01, lock.y + 0.075, 0), V(lock.x - 0.024, lock.y + 0.064, 0), V(lock.x - 0.030, lock.y + 0.040, 0)], 0.005, { segs: 12, radial: 8 }));
  for (const s of [-1, 1]) {
    const c = surf(s * 0.74, 0.665, 0.006);
    const g = ellipsoid(0.016, 0.026, 0.034, [0, 0, 0], 18);
    const lens = ellipsoid(0.016, 0.021, 0.029, [0.005, 0, 0], 18);
    for (const [mat, e] of [['trim', g], ['amber', lens]]) {
      e.rotateY(s * -0.42);
      e.translate(c.x, c.y, c.z);
      shield.add(mat, e);
    }
  }
  // Wrap sticker on the rider's right side of the shield
  const stick = [];
  for (let j = 0; j <= 6; j++) {
    const row = [];
    for (let i = 0; i <= 14; i++) row.push(surf(0.93 - 0.70 * (i / 14), 0.785 + 0.052 * (j / 6), 0.0022));
    stick.push(row);
  }
  shield.add('sticker', decal(stick, true));
  if (S.spare) {
    const R = 0.185;
    shield.add('rubber', lathe([[R - 0.06, -0.032], [R - 0.03, -0.040], [R - 0.008, -0.034], [R, 0], [R - 0.008, 0.034], [R - 0.03, 0.040], [R - 0.06, 0.032]], { axis: 'x', at: [0.335, 0.474, 0], segs: 44 }));
    shield.add('trim', lathe([[0, 0.012], [0.03, 0.012], [0.06, 0.004], [0.10, 0.010], [R - 0.058, 0.018], [R - 0.058, -0.018], [0.10, -0.010], [0, -0.012]], { axis: 'x', at: [0.335, 0.474, 0], segs: 40 }));
  }
  parts.shield = shield.build(M);

  // Floor: painted pan, centre tunnel, rubber runners, underbody
  const floor = new Bag();
  floor.add('paint', hull([
    [-0.17, 0.258, 0.018, 0.026, 0.176, 6, 4], [0.05, 0.254, 0.018, 0.028, 0.196, 6, 4], [0.31, 0.258, 0.018, 0.028, 0.197, 6, 4]
  ], { along: 18, around: 44, cap: 0.012 }));
  floor.add('paint', hull([
    [-0.18, 0.280, 0.110, 0.02, 0.078, 2.6, 3], [-0.08, 0.278, 0.052, 0.02, 0.062, 2.6, 3], [0.18, 0.276, 0.044, 0.02, 0.058, 2.6, 3], [0.36, 0.280, 0.075, 0.02, 0.070, 2.6, 3]
  ], { along: 22, around: 28, cap: 0.02 }));
  for (const z of [0.088, 0.114, 0.140, 0.166]) {
    for (const s of [-1, 1]) floor.add('rubber', box(0.40, 0.007, 0.013, { r: 0.003, at: [0.085, 0.2735, s * z] }));
  }
  for (const s of [-1, 1]) {
    floor.add('trim', tube([V(-0.175, 0.262, s * 0.182), V(-0.02, 0.258, s * 0.202), V(0.16, 0.257, s * 0.205), V(0.315, 0.262, s * 0.204)], 0.0075, { segs: 30, radial: 9 }));
  }
  floor.add('plastic', hull([[-0.24, 0.215, 0.03, 0.045, 0.105, 4, 4], [0.05, 0.212, 0.03, 0.045, 0.125, 4, 4], [0.34, 0.225, 0.03, 0.035, 0.105, 4, 4]], { along: 10, around: 24, cap: 0.02 }));
  // Side stand (deployed) and folded centre stand
  floor.add('trim', tube([V(-0.02, 0.205, -0.115), V(-0.06, 0.12, -0.165), V(-0.075, 0.012, -0.215)], [0.010, 0.009, 0.008], { segs: 16, radial: 9 }));
  floor.add('rubber', cyl(0.020, 0.010, { axis: 'y', at: [-0.076, 0.006, -0.216] }));
  floor.add('plastic', tube([V(-0.14, 0.17, 0.12), V(-0.26, 0.120, 0.13), V(-0.30, 0.115, 0), V(-0.26, 0.120, -0.13), V(-0.14, 0.17, -0.12)], 0.010, { segs: 36, radial: 9 }));
  parts.floor = floor.build(M);

  // Handlebar nacelle, lamp and dash
  const head = new Bag();
  head.add('paint', hull(S.nacelle, { along: 24, around: 44, capFront: 0.004, capRear: 0.024 }));
  head.add('paint', tube([V(0.378, 0.925, 0), V(0.364, 0.965, 0), V(0.352, 1.005, 0)], [0.066, 0.056, 0.060], { segs: 14, radial: 26 }));
  for (const s of [-1, 1]) {
    head.add('paint', tube([V(0.356, 1.034, s * 0.05), V(0.346, 1.034, s * 0.12), V(0.328, 1.028, s * 0.19), V(0.312, 1.022, s * 0.238)], [0.048, 0.040, 0.031, 0.025], { segs: 22, radial: 22 }));
    head.add('plastic', box(0.030, 0.026, 0.034, { at: [0.306, 1.030, s * 0.226], r: 0.006 }));
  }
  const nose = S.nacelle[S.nacelle.length - 1];
  const lx = nose[0] + 0.004;
  const ly = nose[1];
  const R = S.lampR;
  if (S.head === 'hex') {
    const hex = (w, h) => {
      const s = new THREE.Shape();
      const pts = [[-0.62, 1], [0.62, 1], [1, 0.12], [0.56, -1], [-0.56, -1], [-1, 0.12]].map(([a, b]) => new THREE.Vector2(a * w, b * h));
      const r = 0.24;
      pts.forEach((p, i) => {
        const prev = pts[(i + 5) % 6];
        const next = pts[(i + 1) % 6];
        const a = p.clone().lerp(prev, r);
        const b = p.clone().lerp(next, r);
        if (i === 0) s.moveTo(a.x, a.y); else s.lineTo(a.x, a.y);
        s.quadraticCurveTo(p.x, p.y, b.x, b.y);
      });
      s.closePath();
      return s;
    };
    const rot = [0, Math.PI / 2, 0];
    const ring = hex(0.090, 0.078);
    ring.holes.push(hex(0.078, 0.066));
    head.add('trim', plate(ring, 0.030, { bevel: 0.004, rot, at: [lx + 0.004, ly, 0], curve: 8 }));
    head.add('dark', plate(hex(0.079, 0.067), 0.008, { bevel: 0.001, rot, at: [lx - 0.004, ly, 0], curve: 8 }));
    const drl = hex(0.072, 0.060);
    drl.holes.push(hex(0.065, 0.053));
    head.add('lamp', plate(drl, 0.006, { bevel: 0.001, rot, at: [lx + 0.006, ly, 0], curve: 8 }));
    for (const [y, w] of [[0.021, 0.076], [-0.020, 0.062]]) {
      head.add('reflector', box(w, 0.030, 0.012, { rot, at: [lx + 0.002, ly + y, 0], r: 0.006 }));
      for (const z of [-0.3, 0.3]) head.add('lamp', ellipsoid(0.007, 0.010, 0.013, [lx + 0.009, ly + y, z * w], 12));
    }
    head.add('glass', plate(hex(0.077, 0.065), 0.006, { bevel: 0.0026, rot, at: [lx + 0.015, ly, 0], curve: 8 }));
  } else {
    head.add('trim', lathe([[R - 0.004, -0.004], [R + 0.010, 0], [R + 0.013, 0.010], [R + 0.008, 0.020], [R - 0.004, 0.022], [R - 0.008, 0.014]], { axis: 'x', at: [lx, ly, 0], segs: 56 }));
    head.add('reflector', lathe([[0, -0.010], [R * 0.35, -0.006], [R * 0.7, 0.004], [R - 0.003, 0.018]], { axis: 'x', at: [lx, ly, 0], segs: 48 }));
    head.add('lamp', ellipsoid(0.012, 0.018, 0.018, [lx + 0.010, ly, 0], 16));
    if (modelId === 'v946') head.add('lamp', new THREE.TorusGeometry(R * 0.80, 0.0036, 8, 48).rotateY(Math.PI / 2).translate(lx + 0.016, ly, 0));
    else head.add('lamp', lathe([[R * 0.50, 0], [R * 0.62, 0.002], [R * 0.62, 0.004], [R * 0.50, 0.004]], { axis: 'x', at: [lx + 0.006, ly, 0], segs: 40 }));
    head.add('glass', lathe([[0, 0.034], [R * 0.4, 0.032], [R * 0.75, 0.026], [R - 0.005, 0.018]], { axis: 'x', at: [lx, ly, 0], segs: 48 }));
  }
  // Speedometer pod tilted to the rider
  const pod = [
    ['trim', lathe([[0.036, -0.012], [0.050, -0.006], [0.054, 0.004], [0.052, 0.012], [0.046, 0.014], [0.044, 0.008]], { axis: 'y', segs: 48 })],
    ['dark', lathe([[0, 0.006], [0.045, 0.006]], { axis: 'y', segs: 32 })]
  ];
  const dial = new THREE.CircleGeometry(0.0445, 40);
  dial.rotateX(-Math.PI / 2);
  dial.rotateY(-Math.PI / 2);
  dial.translate(0, 0.0085, 0);
  pod.push(['dial', dial]);
  for (const [mat, g] of pod) {
    g.rotateZ(0.66);
    g.translate(0.292, 1.086, 0);
    head.add(mat, g);
  }
  parts.head = head.build(M);

  // Front mudguard
  const F = new Bag();
  const wr = S.wheel.r;
  const top = track([0, 0.25, 0.55, 1], [wr + 0.012, wr + 0.036, wr + 0.048, wr + 0.022]);
  const low = track([0, 0.25, 0.6, 1], [wr - 0.012, wr - 0.052, wr - 0.060, wr - 0.024]);
  const wid = track([0, 0.12, 0.4, 0.75, 1], [0.030, 0.062, 0.084, 0.082, 0.062]);
  const guard = (off) => {
    const rows = [];
    for (let j = 0; j <= 48; j++) {
      const t = j / 48;
      const th = 0.24 + t * 2.62;
      const row = [];
      for (let i = 0; i <= 26; i++) {
        const a = (i / 26) * Math.PI;
        const rr = low(t) + (top(t) - low(t)) * Math.pow(Math.sin(a), 2 / 2.7) + off;
        const w = (wid(t) + off) * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 2 / 2.7);
        row.push(V(FRONT_X + Math.cos(th) * rr, wr + Math.sin(th) * rr, w));
      }
      rows.push(row);
    }
    return rows;
  };
  const outer = guard(0);
  F.add('paint', skin(outer, { flip: true }));
  F.add('plastic', skin(guard(-0.004)));
  const lip = [...outer.map((r) => r[0].clone()), ...outer[48].slice(1, 26).map((p) => p.clone()), ...outer.map((r) => r[26].clone()).reverse(), ...outer[0].slice(1, 26).map((p) => p.clone()).reverse()];
  F.add('trim', tube(lip, 0.0042, { segs: 170, radial: 7, closed: true }));
  if (S.crest) {
    const ridge = [];
    for (let i = 0; i <= 14; i++) {
      const t = 0.10 + (i / 14) * 0.34;
      const th = 0.24 + t * 2.62;
      ridge.push(V(FRONT_X + Math.cos(th) * (top(t) + 0.003), wr + Math.sin(th) * (top(t) + 0.003), 0));
    }
    F.add('trim', tube(ridge, [0.001, 0.006, 0.0075, 0.002], { segs: 26, radial: 9 }));
  }
  parts.fender = F.build(M);
  return parts;
}

/* ---------------------------------- wheels, brake, suspension ---------------------------------- */

export function buildTyre(size, M) {
  const { r, rim, tyre: w } = size;
  const bag = new Bag();
  const profile = [
    [rim - 0.006, -w * 0.72], [rim + 0.004, -w * 0.86], [rim + (r - rim) * 0.45, -w * 1.02], [r - 0.018, -w * 0.94], [r - 0.006, -w * 0.62],
    [r, 0], [r - 0.006, w * 0.62], [r - 0.018, w * 0.94], [rim + (r - rim) * 0.45, w * 1.02], [rim + 0.004, w * 0.86], [rim - 0.006, w * 0.72]
  ];
  bag.add('rubber', lathe(profile, { segs: 72 }));
  // Tread blocks
  for (let i = 0; i < 44; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.021, 0.006, w * 0.56);
      g.rotateY(s * 0.42);
      g.translate(0, r - 0.0046, s * w * 0.29);
      g.rotateX(0);
      g.rotateZ((i / 44) * TAU + (s > 0 ? TAU / 88 : 0));
      bag.add('rubber', g);
    }
  }
  for (const s of [-1, 1]) {
    const a = rim + 0.010;
    const b = rim + (r - rim) * 0.62;
    const pr = [[a, s * w * 0.915], [a + 0.004, s * (w * 0.95 + 0.0016)], [(a + b) / 2, s * (w * 1.02 + 0.0018)], [b - 0.003, s * (w * 1.0 + 0.0014)], [b, s * w * 0.975]];
    bag.add('wall', lathe(s > 0 ? pr.slice().reverse() : pr, { segs: 72 }));
  }
  return bag.build(M);
}

export function buildRim(style, size, M) {
  const { rim: R, tyre: w } = size;
  const bag = new Bag();
  const barrel = [[R, w * 0.86], [R + 0.004, w * 0.80], [R - 0.004, w * 0.70], [R - 0.016, w * 0.46], [R - 0.022, 0], [R - 0.016, -w * 0.46], [R - 0.004, -w * 0.70], [R + 0.004, -w * 0.80], [R, -w * 0.86]];
  bag.add('rim', lathe(barrel, { segs: 64 }));
  bag.add('rim', lathe(barrel.map(([a, b]) => [a - 0.003, b]).reverse(), { segs: 64 }));
  bag.add('rimLip', new THREE.TorusGeometry(R - 0.001, 0.0042, 6, 48).translate(0, 0, w * 0.83), new THREE.TorusGeometry(R - 0.001, 0.0042, 6, 48).translate(0, 0, -w * 0.83));
  const face = new THREE.Shape();
  face.absarc(0, 0, R - 0.014, 0, TAU);
  const n = { silver: 5, black: 10, rainbow: 8 }[style];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const step = TAU / n;
    if (style === 'silver') {
      face.holes.push(sectorHole(0.050, R - 0.026, a + step * 0.17, a + step * 0.83, { round: 0.2 }));
    } else if (style === 'black') {
      face.holes.push(sectorHole(0.058, R - 0.026, a + step * 0.16, a + step * 0.84, { round: 0.2 }));
    } else {
      face.holes.push(sectorHole(0.052, R - 0.024, a + step * 0.14, a + step * 0.70, { skew: 0.42, round: 0.26 }));
    }
  }
  bag.add('rim', plate(face, 0.026, { bevel: 0.004, at: [0, 0, 0.004], curve: 30 }));
  bag.add('rim', cyl(0.036, w * 1.7, { segs: 28 }));
  for (const s of [-1, 1]) {
    bag.add('rimLip', cyl(0.024, 0.010, { at: [0, 0, s * w * 0.88], segs: 24 }));
    bag.add('dark', cyl(0.012, 0.012, { at: [0, 0, s * w * 0.95], segs: 6 }));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      bag.add('rimLip', cyl(0.0048, 0.030, { at: [Math.cos(a) * 0.034, Math.sin(a) * 0.034, s * 0.012], segs: 6, bevel: 0.0008 }));
    }
  }
  return bag.build(M);
}

export const DISC_Z = 0.074;

export function buildDisc(style, M) {
  const bag = new Bag();
  const R = 0.108;
  const outer = new THREE.Shape();
  if (style === 'goldwave') {
    const N = 144;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU;
      const r = R + 0.0042 * Math.sin(a * 10);
      if (i) outer.lineTo(Math.cos(a) * r, Math.sin(a) * r); else outer.moveTo(r, 0);
    }
  } else outer.absarc(0, 0, R, 0, TAU);
  const inner = new THREE.Path();
  inner.absarc(0, 0, 0.068, 0, TAU, true);
  outer.holes.push(inner);
  // Small holes are plain 10-gons: nobody can tell, and it saves thousands of triangles.
  const hole = (r, a, s) => outer.holes.push(new THREE.Path(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.cos(a) * r + Math.cos(-i * TAU / 10) * s, Math.sin(a) * r + Math.sin(-i * TAU / 10) * s))));
  if (style === 'drilled') for (let i = 0; i < 36; i++) hole(0.077 + (i % 3) * 0.0105, (i / 36) * TAU, 0.0032);
  else if (style === 'goldwave') for (let i = 0; i < 10; i++) { hole(0.080, (i / 10) * TAU, 0.0042); hole(0.093, (i / 10) * TAU + 0.2, 0.0036); }
  else for (let i = 0; i < 12; i++) hole(0.088, (i / 12) * TAU, 0.0036);
  bag.add('disc', plate(outer, 0.0055, { bevel: 0.0008, curve: 26, bevelSegments: 1 }));
  // Floating carrier
  const car = new THREE.Shape();
  car.absarc(0, 0, 0.066, 0, TAU);
  for (let i = 0; i < 6; i++) car.holes.push(sectorHole(0.032, 0.056, (i / 6) * TAU + 0.17, (i / 6) * TAU + 0.88, { round: 0.25 }));
  bag.add('discInner', plate(car, 0.009, { bevel: 0.0016, curve: 20, bevelSegments: 1 }));
  const rivets = style === 'stock' ? 6 : 10;
  for (let i = 0; i < rivets; i++) {
    const a = (i / rivets) * TAU + 0.1;
    bag.add(style === 'stock' ? 'disc' : 'discInner', cyl(0.0056, 0.012, { at: [Math.cos(a) * 0.067, Math.sin(a) * 0.067, 0], segs: 12 }));
  }
  const g = bag.build(M);
  g.position.z = DISC_Z;
  return g;
}

export function buildCaliper(radial, M) {
  const bag = new Bag();
  const shape = new THREE.Shape();
  const a0 = -0.44;
  const a1 = 0.44;
  const r0 = 0.070;
  const r1 = radial ? 0.126 : 0.120;
  const N = 12;
  for (let i = 0; i <= N; i++) { const a = a0 + ((a1 - a0) * i) / N; const r = r1 - 0.007 * Math.pow(Math.abs(i / N - 0.5) * 2, 3); const x = Math.cos(a) * r; const y = Math.sin(a) * r; if (i) shape.lineTo(x, y); else shape.moveTo(x, y); }
  for (let i = N; i >= 0; i--) { const a = a0 * 0.86 + ((a1 - a0) * 0.86 * i) / N; shape.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  shape.closePath();
  for (const s of [-1, 1]) bag.add('caliper', plate(shape, 0.017, { bevel: 0.0042, at: [0, 0, s * 0.0145], curve: 6, bevelSegments: 3 }));
  // Bridge over the disc edge
  for (const a of radial ? [-0.33, 0, 0.33] : [-0.3, 0.3]) {
    const g = box(0.014, 0.022, 0.036, { r: 0.003 });
    g.translate(0.118, 0, 0);
    g.rotateZ(a);
    bag.add('caliper', g);
  }
  for (const a of radial ? [-0.23, 0.23] : [0]) {
    const x = Math.cos(a) * 0.094;
    const y = Math.sin(a) * 0.094;
    bag.add('trim', lathe([[0, 0.002], [0.0105, 0.002], [0.0125, 0.0008], [0.0135, -0.004]].reverse(), { at: [x, y, 0.0245], segs: 24 }));
    bag.add('dark', lathe([[0.0082, 0.0024], [0.0092, 0.0028], [0.0102, 0.0024]].reverse(), { at: [x, y, 0.0245], segs: 24 }));
  }
  for (const a of [-0.40, 0.40]) bag.add('trim', cyl(0.0050, 0.052, { at: [Math.cos(a) * 0.112, Math.sin(a) * 0.112, 0], segs: 6 }));
  const g = bag.build(M);
  g.position.z = DISC_Z;
  g.rotation.z = Math.PI + 0.42;
  return g;
}

// Spring and damper between two points, with an optional piggyback reservoir.
export function buildShock(top, bottom, M, { r = 0.024, turns = 7, wire = 0.0046, reservoir = true, resSide = 1 } = {}) {
  const bag = new Bag();
  const a = V(...top);
  const b = V(...bottom);
  const len = a.distanceTo(b);
  const g = new THREE.Group();
  const y0 = len * 0.20;
  const y1 = len * 0.80;
  const N = turns * 22;
  const coil = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const th = t * turns * TAU;
    coil.push(V(Math.cos(th) * r, y0 + (y1 - y0) * t, Math.sin(th) * r));
  }
  bag.add('spring', tube(coil, wire, { segs: N, radial: 7 }));
  bag.add('trim', cyl(0.0075, len * 0.94, { axis: 'y', at: [0, len / 2, 0], segs: 14 }));
  bag.add('reservoir', cyl(r * 0.62, len * 0.36, { axis: 'y', at: [0, y1 - len * 0.12, 0], segs: 22 }));
  bag.add('reservoir', cyl(r * 1.24, 0.008, { axis: 'y', at: [0, y0 - 0.002, 0], segs: 26 }), cyl(r * 1.24, 0.010, { axis: 'y', at: [0, y1 + 0.004, 0], segs: 26 }));
  for (const y of [0, len]) bag.add('dark', cyl(0.013, 0.026, { axis: 'z', at: [0, y, 0], segs: 18 }));
  if (reservoir) {
    const x = -r * 1.95 * resSide;
    bag.add('reservoir', cyl(0.0145, len * 0.42, { axis: 'y', at: [x, y1 - len * 0.13, 0.004], segs: 22, bevel: 0.004 }));
    bag.add('trim', cyl(0.0150, 0.006, { axis: 'y', at: [x, y1 - len * 0.13, 0.004], segs: 22 }));
    bag.add('reservoir', box(Math.abs(x), 0.016, 0.018, { at: [x / 2, len * 0.90, 0.002] }));
  }
  bag.build(M, { group: g });
  g.position.copy(b);
  g.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize());
  return g;
}

export function buildFork(M, wheelR) {
  const bag = new Bag();
  bag.add('metal', tube([V(0.392, 0.93, 0), V(0.448, 0.735, 0), V(0.500, 0.585, 0), V(0.580, 0.518, 0)], 0.022, { segs: 14, radial: 16 }));
  bag.add('metal', tube([V(0.576, 0.525, 0.0), V(0.588, 0.478, 0.052), V(0.602, 0.41, 0.103), V(0.618, 0.315, 0.108), V(0.628, 0.262, 0.106)], [0.022, 0.022, 0.018, 0.016, 0.015], { segs: 30, radial: 14 }));
  bag.add('metal', hull([[0.618, 0.250, 0.018, 0.018, 0.012, 2.4, 2.4, 0.104], [0.69, wheelR + 0.010, 0.014, 0.014, 0.010, 2.4, 2.4, 0.104], [FRONT_X + 0.004, wheelR, 0.020, 0.020, 0.012, 2.2, 2.2, 0.104]], { along: 14, around: 18, cap: 0.014 }));
  bag.add('trim', cyl(0.011, 0.034, { at: [FRONT_X, wheelR, 0.106], segs: 6 }), cyl(0.012, 0.030, { at: [0.620, 0.250, 0.106], segs: 18 }));
  bag.add('dark', tube([V(0.655, 0.235, 0.098), V(0.640, 0.300, 0.128), V(0.612, 0.400, 0.126), V(0.586, 0.490, 0.050), V(0.560, 0.540, 0.012)], 0.0042, { segs: 34, radial: 7 }));
  return bag.build(M);
}

export function buildEngine(M, wheelR) {
  const bag = new Bag();
  const y = wheelR;
  bag.add('metal', hull([
    [-0.76, y - 0.004, 0.050, 0.050, 0.030, 2.6, 2.6, -0.106], [REAR_X, y, 0.078, 0.076, 0.040, 2.4, 2.4, -0.110],
    [-0.52, y + 0.012, 0.062, 0.060, 0.042, 2.8, 2.8, -0.112], [-0.38, y + 0.024, 0.076, 0.072, 0.042, 2.6, 2.6, -0.112], [-0.30, y + 0.030, 0.050, 0.050, 0.034, 2.6, 2.6, -0.106]
  ], { along: 34, around: 30, cap: 0.018 }));
  bag.add('plastic', lathe([[0, -0.010], [0.040, -0.010], [0.052, -0.004], [0.056, 0.004]], { at: [-0.38, y + 0.024, -0.150], segs: 32 }));
  for (let i = 0; i < 5; i++) bag.add('metal', cyl(0.0048, 0.012, { at: [-0.74 + i * 0.10, y - 0.048 + (i % 2) * 0.004, -0.145], segs: 6 }));
  // Cylinder with cooling fins, just visible ahead of the wheel
  for (let i = 0; i < 7; i++) bag.add('metal', box(0.007, 0.104, 0.120, { at: [-0.345 + i * 0.016, 0.290, 0.02], r: 0.003 }));
  bag.add('plastic', hull([[-0.40, 0.285, 0.055, 0.075, 0.095, 4, 4], [-0.22, 0.285, 0.045, 0.060, 0.080, 4, 4]], { along: 6, around: 22, cap: 0.014 }));
  bag.add('metal', cyl(0.018, 0.21, { at: [REAR_X, y, 0], segs: 18 }), cyl(0.044, 0.026, { at: [REAR_X, y, 0.064], segs: 26 }));
  // Rear hugger
  const rows = [];
  for (let j = 0; j <= 22; j++) {
    const th = 1.75 + (j / 22) * 1.45;
    const row = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      row.push(V(REAR_X + Math.cos(th) * (wheelR + 0.006 + 0.014 * Math.sin(a)), wheelR + Math.sin(th) * (wheelR + 0.006 + 0.014 * Math.sin(a)), 0.068 * Math.cos(a)));
    }
    rows.push(row);
  }
  bag.add('plastic', skin(rows, { flip: true }), skin(rows));
  return bag.build(M);
}

/* ---------------------------------- exhausts ---------------------------------- */

function canister(profile, segs, from, to, sharp = false) {
  const geo = lathe(profile, { axis: 'y', segs, sharp });
  const a = V(...from);
  const b = V(...to);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()));
  geo.translate(a.x, a.y, a.z);
  return geo;
}

export const EXHAUST_TIP = {
  stock: [-1.005, 0.312, 0.178], akrapovic: [-1.052, 0.392, 0.190], polini: [-1.060, 0.420, 0.186], ti: [-1.080, 0.408, 0.190]
};

export function buildExhaust(id, M) {
  const bag = new Bag();
  const pipeMat = id === 'ti' ? 'ti' : id === 'polini' ? 'dark' : 'trim';
  const header = [V(-0.30, 0.215, 0.055), V(-0.37, 0.165, 0.105), V(-0.47, 0.175, 0.150), V(-0.56, 0.222, 0.172), V(-0.63, 0.252, 0.178)];
  bag.add(pipeMat, tube(header, id === 'polini' ? [0.016, 0.018, 0.024, 0.032] : [0.015, 0.016, 0.017, 0.018], { segs: 40, radial: 16 }));
  bag.add('metal', box(0.022, 0.100, 0.010, { at: [-0.700, 0.262, 0.112], r: 0.004, rot: [0, 0, 0.2] }));
  if (id === 'stock') {
    const f = [-0.60, 0.238, 0.178];
    const t = [-0.985, 0.306, 0.178];
    bag.add('plastic', canister([[0, 0], [0.034, 0.004], [0.052, 0.024], [0.056, 0.06], [0.056, 0.30], [0.050, 0.345], [0.030, 0.368], [0, 0.372]], 40, f, t));
    bag.add('trim', canister([[0.0575, 0.10], [0.0605, 0.106], [0.0605, 0.270], [0.0575, 0.276]], 40, f, t));
    bag.add('trim', canister([[0.013, 0.365], [0.0145, 0.372], [0.0145, 0.412], [0.011, 0.412], [0.010, 0.372]], 20, f, t));
  } else if (id === 'akrapovic') {
    const f = [-0.61, 0.246, 0.180];
    const t = [-1.045, 0.390, 0.190];
    bag.add('ti', canister([[0.018, 0], [0.024, 0.012], [0.050, 0.066]], 6, f, t, true));
    bag.add('carbon', canister([[0.050, 0.066], [0.0600, 0.076], [0.0660, 0.350], [0.0640, 0.358]], 6, f, t, true));
    bag.add('dark', canister([[0.0645, 0.352], [0.0665, 0.356], [0.0600, 0.432], [0.030, 0.452], [0.026, 0.440], [0.024, 0.40], [0, 0.40]], 6, f, t, true));
    bag.add('ti', canister([[0.0660, 0.214], [0.0690, 0.216], [0.0692, 0.234], [0.0660, 0.236]], 6, f, t, true));
    bag.add('metal', box(0.012, 0.075, 0.018, { at: [-0.812, 0.392, 0.176], r: 0.003, rot: [0, 0, -0.2] }));
  } else if (id === 'polini') {
    const f = [-0.61, 0.246, 0.178];
    const t = [-1.05, 0.416, 0.186];
    bag.add('dark', canister([[0.030, 0], [0.050, 0.05], [0.060, 0.11], [0.056, 0.17], [0.034, 0.218], [0.024, 0.236]], 30, f, t));
    bag.add('blue', canister([[0.024, 0.236], [0.040, 0.244], [0.0425, 0.252], [0.0425, 0.420], [0.040, 0.428]], 34, f, t));
    bag.add('trim', canister([[0.0425, 0.420], [0.0445, 0.424], [0.0430, 0.448], [0.024, 0.462], [0.022, 0.452], [0.020, 0.42], [0, 0.42]], 34, f, t));
    bag.add('trim', canister([[0.0425, 0.300], [0.0450, 0.302], [0.0450, 0.316], [0.0425, 0.318]], 34, f, t));
  } else {
    const f = [-0.61, 0.246, 0.180];
    const t = [-1.05, 0.398, 0.190];
    bag.add('ti', canister([[0.018, 0], [0.026, 0.020], [0.048, 0.080], [0.056, 0.100], [0.0565, 0.370], [0.052, 0.384]], 44, f, t));
    bag.add('dark', canister([[0.052, 0.384], [0.048, 0.396], [0.040, 0.398], [0.034, 0.380], [0, 0.360]], 44, f, t));
    bag.add('ti', canister([[0.030, 0.360], [0.032, 0.366], [0.032, 0.490], [0.028, 0.490], [0.027, 0.38]], 30, f, t));
    for (const d of [0.112, 0.352]) bag.add('trim', canister([[0.0565, d], [0.0588, d + 0.002], [0.0588, d + 0.010], [0.0565, d + 0.012]], 44, f, t));
  }
  return bag.build(M);
}

/* ---------------------------------- cockpit options ---------------------------------- */

export function buildControls(M) {
  const bag = new Bag();
  for (const s of [-1, 1]) {
    const a = V(0.312, 1.022, s * 0.236);
    const b = V(0.292, 1.018, s * 0.362);
    const ribs = Array.from({ length: 27 }, (_, i) => (i % 2 ? 0.0202 : 0.0180));
    bag.add('grip', tube([a.clone().lerp(b, 0.10), b], ribs, { segs: 52, radial: 16 }));
    bag.add('trim', tube([a, a.clone().lerp(b, 0.12)], 0.0195, { segs: 6, radial: 18 }));
    bag.add('trim', ellipsoid(0.019, 0.019, 0.012, [b.x - 0.001, b.y, b.z + s * 0.004], 18));
    bag.add('lever', tube([V(0.334, 1.014, s * 0.222), V(0.372, 1.008, s * 0.250), V(0.378, 1.002, s * 0.305), V(0.362, 0.998, s * 0.352)], [0.0085, 0.0068, 0.0058, 0.0050], { segs: 30, radial: 10, flat: 1.5 }));
    bag.add('lever', ellipsoid(0.0095, 0.0095, 0.0095, [0.361, 0.998, s * 0.354], 14));
    bag.add('lever', cyl(0.012, 0.018, { axis: 'y', at: [0.335, 1.014, s * 0.222], segs: 18 }));
    bag.add('dark', tube([V(0.350, 1.008, s * 0.214), V(0.400, 0.990, s * 0.150), V(0.396, 0.955, s * 0.060)], 0.0036, { segs: 20, radial: 6 }));
  }
  return bag.build(M);
}

export function buildMirrors(id, M) {
  const bag = new Bag();
  const head = (geoBack, geoFace, c, yaw, s) => {
    for (const [mat, g] of [[id === 'hex_ti' ? 'ti' : id === 'round_chrome' ? 'trim' : 'dark', geoBack], ['mirror', geoFace]]) {
      g.rotateY(s * yaw);
      g.translate(c[0], c[1], s * c[2]);
      bag.add(mat, g);
    }
  };
  for (const s of [-1, 1]) {
    if (id === 'round_chrome') {
      bag.add('trim', tube([V(0.338, 1.045, s * 0.165), V(0.362, 1.120, s * 0.200), V(0.352, 1.205, s * 0.262), V(0.338, 1.245, s * 0.290)], 0.0052, { segs: 30, radial: 9 }));
      head(lathe([[0, 0.030], [0.030, 0.026], [0.052, 0.012], [0.060, -0.004], [0.057, -0.010]].reverse(), { axis: 'x', segs: 40 }), lathe([[0.056, -0.0085], [0, -0.0085]].reverse(), { axis: 'x', segs: 40 }), [0.332, 1.272, 0.300], 0.16, s);
    } else if (id === 'horn_black') {
      bag.add('dark', tube([V(0.338, 1.045, s * 0.180), V(0.356, 1.095, s * 0.225), V(0.350, 1.125, s * 0.272)], [0.0095, 0.0075, 0.0070], { segs: 22, radial: 10, flat: 1.4 }));
      const blade = () => {
        const sh = new THREE.Shape();
        sh.moveTo(-0.052, -0.022); sh.quadraticCurveTo(0.02, -0.040, 0.078, -0.006); sh.quadraticCurveTo(0.088, 0.018, 0.060, 0.028);
        sh.quadraticCurveTo(0.0, 0.036, -0.046, 0.022); sh.quadraticCurveTo(-0.062, 0.0, -0.052, -0.022);
        return sh;
      };
      const flip = s > 0 ? -Math.PI / 2 : -Math.PI / 2;
      const back = plate(blade(), 0.018, { bevel: 0.006, bevelSegments: 3 });
      const face = plate(blade(), 0.002, { bevel: 0 });
      face.scale(0.90, 0.86, 1);
      for (const g of [back, face]) { if (s < 0) { g.rotateY(Math.PI); } g.rotateY(flip); }
      face.translate(-0.0105, 0, 0);
      head(back, face, [0.346, 1.142, 0.318], 0.14, s);
    } else if (id === 'bar_end') {
      bag.add('trim', cyl(0.0145, 0.022, { at: [0.289, 1.017, s * 0.376], segs: 20 }));
      bag.add('trim', tube([V(0.288, 1.018, s * 0.378), V(0.300, 1.052, s * 0.392), V(0.304, 1.078, s * 0.392)], 0.0060, { segs: 16, radial: 9 }));
      head(lathe([[0, 0.016], [0.036, 0.014], [0.046, 0.006], [0.047, -0.006], [0.043, -0.008]].reverse(), { axis: 'x', segs: 40 }), lathe([[0.043, -0.006], [0, -0.006]].reverse(), { axis: 'x', segs: 40 }), [0.300, 1.118, 0.392], 0.10, s);
    } else {
      bag.add('ti', tube([V(0.338, 1.045, s * 0.175), V(0.360, 1.125, s * 0.225), V(0.345, 1.190, s * 0.285)], 0.0062, { segs: 24, radial: 6 }));
      head(lathe([[0, 0.020], [0.044, 0.016], [0.060, 0.002], [0.060, -0.008], [0.054, -0.010]].reverse(), { axis: 'x', segs: 6, sharp: true }), lathe([[0.054, -0.0085], [0, -0.0085]].reverse(), { axis: 'x', segs: 6 }), [0.336, 1.222, 0.305], 0.14, s);
    }
  }
  return bag.build(M);
}

export function buildWindshield(tall, M) {
  const H = tall ? 0.42 : 0.22;
  const bag = new Bag();
  const at = (u, v) => {
    const w = (tall ? 0.215 : 0.172) * (1 - 0.30 * Math.pow(v, 3.2));
    const lift = H * v * (1 - 0.10 * Math.pow(Math.abs(u), 3) * v);
    return V(0.476 - v * H * 0.42 + v * v * H * 0.10 - (0.095 + 0.02 * v) * Math.pow(Math.abs(u), 2), 1.088 + lift, w * u);
  };
  const rows = [];
  for (let j = 0; j <= 20; j++) rows.push(Array.from({ length: 27 }, (_, i) => at(i / 13 - 1, j / 20)));
  bag.add(tall ? 'clear' : 'smoke', skin(rows));
  const rim = [];
  for (let i = 0; i <= 20; i++) rim.push(at(1, i / 20));
  for (let i = 1; i < 20; i++) rim.push(at(1 - i / 10, 1));
  for (let i = 20; i >= 0; i--) rim.push(at(-1, i / 20));
  for (let i = 1; i < 20; i++) rim.push(at(-1 + i / 10, 0));
  bag.add(tall ? 'trim' : 'dark', tube(rim, 0.0034, { segs: 150, radial: 7, closed: true }));
  for (const s of [-1, 1]) {
    bag.add('trim', tube([V(0.392, 1.075, s * 0.076), V(0.425, 1.115, s * 0.088), at(s * 0.52, tall ? 0.20 : 0.34)], 0.0052, { segs: 14, radial: 9 }));
    const p = at(s * 0.52, tall ? 0.20 : 0.34);
    bag.add('trim', cyl(0.0095, 0.010, { axis: 'x', at: [p.x + 0.002, p.y, p.z], segs: 18 }));
  }
  return bag.build(M);
}

/* ---------------------------------- protection and luggage ---------------------------------- */

export function buildCrashbars(M) {
  const bag = new Bag();
  for (const s of [-1, 1]) {
    bag.add('trim', tube([
      V(0.452, 0.300, s * 0.170), V(0.530, 0.268, s * 0.212), V(0.590, 0.330, s * 0.226), V(0.578, 0.430, s * 0.222), V(0.520, 0.500, s * 0.208), V(0.448, 0.520, s * 0.186)
    ], 0.0095, { segs: 50, radial: 11 }));
    bag.add('trim', tube([V(0.575, 0.330, s * 0.226), V(0.52, 0.392, s * 0.216), V(0.455, 0.405, s * 0.186)], 0.0072, { segs: 20, radial: 9 }));
    bag.add('trim', tube([
      V(-0.19, 0.250, s * 0.165), V(-0.205, 0.300, s * 0.262), V(-0.26, 0.395, s * 0.300), V(-0.44, 0.430, s * 0.304), V(-0.60, 0.415, s * 0.292), V(-0.70, 0.352, s * 0.262), V(-0.70, 0.300, s * 0.170)
    ], 0.0095, { segs: 60, radial: 11 }));
  }
  return bag.build(M);
}

export function buildRack(M) {
  const bag = new Bag();
  const y = 0.812;
  const loop = [V(-0.80, y, 0.085), V(-0.95, y + 0.006, 0.112), V(-1.075, y + 0.012, 0.096), V(-1.100, y + 0.014, 0), V(-1.075, y + 0.012, -0.096), V(-0.95, y + 0.006, -0.112), V(-0.80, y, -0.085), V(-0.785, y - 0.002, 0)];
  bag.add('trim', tube(loop, 0.0080, { segs: 80, radial: 10, closed: true }));
  for (const z of [-0.055, -0.018, 0.018, 0.055]) bag.add('trim', tube([V(-0.79, y, z), V(-0.94, y + 0.007, z), V(-1.092, y + 0.013, z)], 0.0050, { segs: 12, radial: 8 }));
  for (const s of [-1, 1]) {
    bag.add('trim', tube([V(-1.00, y + 0.008, s * 0.108), V(-0.965, 0.735, s * 0.098), V(-0.885, 0.655, s * 0.082)], 0.0072, { segs: 18, radial: 9 }));
    bag.add('trim', tube([V(-0.81, y, s * 0.085), V(-0.79, 0.77, s * 0.082), V(-0.775, 0.735, s * 0.078)], 0.0072, { segs: 12, radial: 9 }));
  }
  return bag.build(M);
}

export const FLAG = { x: -1.075, y0: 0.82, y1: 1.56, w: 0.52, h: 0.34 };

export function buildFlagPole(M) {
  const bag = new Bag();
  bag.add('trim', tube([V(FLAG.x, FLAG.y0, 0.094), V(FLAG.x, FLAG.y1, 0.094)], 0.0065, { segs: 6, radial: 12 }));
  bag.add('trim', ellipsoid(0.013, 0.016, 0.013, [FLAG.x, FLAG.y1 + 0.016, 0.094], 18));
  bag.add('trim', cyl(0.013, 0.05, { axis: 'y', at: [FLAG.x, FLAG.y0 + 0.02, 0.094] }));
  return bag.build(M);
}

export function buildCase(M) {
  const bag = new Bag();
  const c = [-0.945, 0.945, 0];
  bag.add('leather', box(0.250, 0.232, 0.360, { at: c, r: 0.030 }));
  for (const y of [-0.014, 0.034]) bag.add('leatherDark', box(0.254, 0.008, 0.364, { at: [c[0], c[1] + y, 0], r: 0.003 }));
  for (const z of [-0.105, 0.105]) {
    bag.add('leatherDark', box(0.258, 0.240, 0.030, { at: [c[0], c[1], z], r: 0.032 }));
    for (const x of [-1, 1]) bag.add('brass', box(0.012, 0.034, 0.038, { at: [c[0] + x * 0.130, c[1] + 0.02, z], r: 0.004 }));
  }
  bag.add('leatherDark', tube([V(c[0] - 0.02, 1.062, -0.055), V(c[0] - 0.02, 1.094, -0.030), V(c[0] - 0.02, 1.094, 0.030), V(c[0] - 0.02, 1.062, 0.055)], 0.0085, { segs: 24, radial: 9 }));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    bag.add('brass', ellipsoid(0.018, 0.018, 0.018, [c[0] + sx * 0.112, c[1] + sy * 0.103, sz * 0.168], 10));
  }
  return bag.build(M);
}

export function buildBasket(M) {
  const bag = new Bag();
  const y0 = 0.828;
  const y1 = 1.010;
  const at = (a, t, off = 0) => {
    const e = 2 / 5;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const kx = (0.105 + 0.022 * t + off) * Math.sign(c) * Math.pow(Math.abs(c), e);
    const kz = (0.135 + 0.026 * t + off) * Math.sign(s) * Math.pow(Math.abs(s), e);
    return V(-0.945 + kx, y0 + (y1 - y0) * t, kz);
  };
  const wall = [];
  for (let j = 0; j <= 30; j++) wall.push(Array.from({ length: 129 }, (_, i) => at((i / 128) * TAU, j / 30, 0.0040 * Math.sin((i / 128) * TAU * 32 + (Math.floor(j / 2) % 2) * Math.PI) * (j % 2 ? 1 : 0.2))));
  bag.add('wicker', skin(wall, { flip: false }), skin(wall, { flip: true }));
  for (const t of [0, 1]) bag.add('wicker', tube(Array.from({ length: 48 }, (_, i) => at((i / 48) * TAU, t)), 0.0085, { segs: 110, radial: 8, closed: true }));
  bag.add('leaf', ellipsoid(0.105, 0.050, 0.135, [-0.945, 0.975, 0], 20));
  // Sunflowers
  const flowers = [[-0.94, 1.115, 0.075, 0.35, 0.5], [-0.90, 1.150, -0.03, 0.9, -0.1], [-1.01, 1.095, -0.075, -0.3, -0.6], [-0.985, 1.165, 0.03, -0.5, 0.15], [-0.88, 1.085, 0.02, 1.2, 0.2]];
  for (const [x, y, z, tx, tz] of flowers) {
    const n = V(tx, 1.0, tz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n);
    const put = (mat, g) => { g.applyQuaternion(q); g.translate(x, y, z); bag.add(mat, g); };
    put('seed', lathe([[0.022, 0], [0.020, 0.006], [0.010, 0.010], [0, 0.011]], { axis: 'y', segs: 20 }));
    for (let i = 0; i < 26; i++) {
      const ring = i % 2;
      const g = ellipsoid(0.017, 0.0022, 0.0066, [0.032 + ring * 0.003, 0.001 - ring * 0.003, 0], 8);
      g.rotateZ(ring ? -0.10 : 0.16);
      g.rotateY((i / 26) * TAU);
      put('petal', g);
    }
    bag.add('leaf', tube([V(-0.945 + (x + 0.945) * 0.4, 0.95, z * 0.4), V(x, y - 0.05, z), V(x, y, z)], 0.0036, { segs: 10, radial: 6 }));
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const g = ellipsoid(0.040, 0.003, 0.018, [0.035, 0, 0], 10);
    g.rotateZ(0.45);
    g.rotateY(a);
    g.translate(-0.945 + Math.cos(a) * 0.05, 1.02 + (i % 3) * 0.012, -Math.sin(a) * 0.07);
    bag.add('leaf', g);
  }
  return bag.build(M);
}
