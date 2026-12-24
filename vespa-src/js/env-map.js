// Procedural studio environments baked with PMREMGenerator: a graded dome plus soft-edged light banks.
// The paint reads as car paint because the banks have shape and there is something dark between them.
import * as THREE from 'three';

// dome: [zenith, horizon, ground] as [hex, intensity]
// banks: [hex, intensity, width, height, azimuth°, elevation°, distance, roll°]
const ENV_PROFILES = {
  studio: {
    dome: [['#ffffff', 0.42], ['#d9d4dc', 0.50], ['#8f8890', 0.34]],
    banks: [
      ['#ffffff', 7.5, 9, 4.2, 20, 74, 9, 0],
      ['#ffffff', 6.2, 1.5, 7.5, 62, 22, 9, 6],
      ['#fff6ee', 4.2, 4.6, 5.2, -58, 28, 9, 0],
      ['#ffffff', 5.0, 8, 0.7, 180, 34, 9, 0],
      ['#141018', 1, 5.5, 9, 105, 8, 8.4, 0],
      ['#141018', 1, 4.5, 9, 14, -2, 8.4, 0]
    ]
  },
  ximen: {
    dome: [['#1a1440', 0.50], ['#4a2a78', 0.62], ['#150c22', 0.5]],
    banks: [
      ['#eaf0ff', 5.4, 7, 2.4, 10, 72, 9, 0],
      ['#ff3d9a', 9.0, 1.1, 8, -58, 20, 9, 8],
      ['#27d6ff', 8.4, 1.1, 8, 66, 20, 9, -8],
      ['#ffb03a', 6.4, 3.2, 1.0, 150, 26, 9, 0],
      ['#a45cff', 6.6, 3.6, 1.0, 205, 30, 9, 0],
      ['#ffe9c8', 3.0, 3.0, 2.0, 25, 16, 9, 0]
    ]
  },
  crosswalk: {
    dome: [['#5fa9f2', 0.95], ['#e6f1fb', 1.05], ['#6d6a70', 0.50]],
    banks: [
      ['#fffaf0', 15, 2.6, 2.6, 48, 54, 9, 0],
      ['#ffffff', 2.6, 8, 2.6, -70, 24, 9, 0],
      ['#ffffff', 2.4, 7, 2.0, 160, 28, 9, 0],
      ['#2c2a33', 1, 6, 3.0, 100, 2, 8.4, 0],
      ['#2c2a33', 1, 6, 3.0, -20, 0, 8.4, 0]
    ]
  },
  sunset: {
    dome: [['#3b3a86', 0.62], ['#ff9d6b', 1.10], ['#3a2038', 0.46]],
    banks: [
      ['#ffd08a', 16, 2.6, 2.0, 205, 9, 9, 0],
      ['#ff7d5a', 4.2, 12, 1.6, 200, 5, 9.2, 0],
      ['#ffd9c0', 3.4, 5.0, 3.4, 40, 48, 9, 0],
      ['#b78cff', 2.6, 5, 4, -60, 28, 9, 0]
    ]
  }
};

function softEdge() {
  const S = 128;
  const data = new Uint8Array(S * S * 4);
  const edge = (t) => { const d = Math.min(t, 1 - t) / 0.16; const k = Math.min(1, Math.max(0, d)); return k * k * (3 - 2 * k); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = 255 * edge((x + 0.5) / S) * edge((y + 0.5) / S);
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createStudioEnvMap(renderer, showroomId = 'studio', tint = null) {
  const cfg = ENV_PROFILES[showroomId] || ENV_PROFILES.studio;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const disposables = [];

  const dome = new THREE.SphereGeometry(20, 24, 24);
  const [zenith, horizon, ground] = cfg.dome.map(([hex, k]) => new THREE.Color(hex).multiplyScalar(k));
  // In the photo studio the coloured backdrop bounces into the paint.
  if (tint) {
    horizon.lerp(new THREE.Color(tint).multiplyScalar(0.62), 0.72);
    ground.lerp(new THREE.Color(tint).multiplyScalar(0.46), 0.80);
  }
  const p = dome.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / 20;
    if (h >= 0) c.lerpColors(horizon, zenith, Math.pow(h, 0.6)); else c.lerpColors(horizon, ground, Math.pow(-h, 0.35));
    col.set([c.r, c.g, c.b], i * 3);
  }
  dome.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const domeMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(dome, domeMat));
  disposables.push(dome, domeMat);

  const soft = softEdge();
  disposables.push(soft);
  cfg.banks.forEach(([hex, power, w, h, az, el, dist, roll], i) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(power), map: soft, transparent: true, side: THREE.DoubleSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    const a = THREE.MathUtils.degToRad(az);
    const e = THREE.MathUtils.degToRad(el);
    mesh.position.set(Math.sin(a) * Math.cos(e) * dist, Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist);
    mesh.lookAt(0, 0.4, 0);
    mesh.rotateZ(THREE.MathUtils.degToRad(roll));
    mesh.renderOrder = power <= 1 ? 1 : 2 + i;
    envScene.add(mesh);
    disposables.push(geo, mat);
  });

  const envRT = pmrem.fromScene(envScene, 0.015);
  for (const d of disposables) d.dispose();
  pmrem.dispose();
  return { envRT, texture: envRT.texture };
}
