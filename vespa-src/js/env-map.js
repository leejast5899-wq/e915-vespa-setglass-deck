// Procedural HDRI studio light-box environment map baked via Three.js PMREMGenerator.
import * as THREE from 'three';

const ENV_PROFILES = {
  ximen: {
    bg: '#140c28',
    top: '#f8fafc', topMul: 2.2,
    left: '#ff3b8d', leftMul: 3.4,
    right: '#22d3ee', rightMul: 3.0,
    rear: '#a855f7', rearMul: 2.4,
    front: '#e0f2fe', frontMul: 1.5,
    floor: '#2b1b4d', floorMul: 0.9
  },
  crosswalk: {
    bg: '#1b2036',
    top: '#ffffff', topMul: 2.8,
    left: '#facc15', leftMul: 2.3,
    right: '#38bdf8', rightMul: 2.5,
    rear: '#ec4899', rearMul: 2.0,
    front: '#fff7ed', frontMul: 1.8,
    floor: '#475569', floorMul: 1.1
  },
  sunset: {
    bg: '#3f1a46',
    top: '#fed7aa', topMul: 2.5,
    left: '#fb923c', leftMul: 3.6,
    right: '#f472b6', rightMul: 2.6,
    rear: '#a855f7', rearMul: 2.3,
    front: '#fde68a', frontMul: 1.7,
    floor: '#4a1d4f', floorMul: 1.0
  },
  studio: {
    bg: '#f2f3f6',
    top: '#ffffff', topMul: 2.8,
    left: '#ffffff', leftMul: 2.4,
    right: '#f4f6fa', rightMul: 2.2,
    rear: '#ffffff', rearMul: 2.1,
    front: '#ffffff', frontMul: 2.0,
    floor: '#e5e7eb', floorMul: 1.5
  }
};

export function createStudioEnvMap(renderer, showroomId = 'ximen') {
  const cfg = ENV_PROFILES[showroomId] || ENV_PROFILES.ximen;
  // fromScene() only needs the cubemap path, so the equirectangular shader is never compiled.
  const pmrem = new THREE.PMREMGenerator(renderer);

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(cfg.bg);

  const disposables = [];
  const addPanel = (w, h, colorHex, intensity, pos, rot) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // Overhead softbox strip
  addPanel(14, 5, cfg.top, cfg.topMul, [0, 8, 0], [Math.PI / 2, 0, 0]);
  // Narrow bright rim line for crisp automotive clearcoat highlights
  addPanel(12, 0.9, '#ffffff', cfg.topMul * 1.35, [0, 7.6, 2.2], [Math.PI / 2, 0, 0]);
  // Left & Right neon / softbox banks
  addPanel(10, 4.2, cfg.left, cfg.leftMul, [-9, 3.2, 0], [0, Math.PI / 2, 0]);
  addPanel(10, 4.2, cfg.right, cfg.rightMul, [9, 3.2, 0], [0, -Math.PI / 2, 0]);
  // Rear & Front fill cards
  addPanel(12, 3.5, cfg.rear, cfg.rearMul, [0, 3.5, -9], [0, 0, 0]);
  addPanel(9, 2.8, cfg.front, cfg.frontMul, [0, 2.8, 9], [0, Math.PI, 0]);
  // Ground bounce card
  addPanel(18, 18, cfg.floor, cfg.floorMul, [0, -4, 0], [-Math.PI / 2, 0, 0]);

  const envRT = pmrem.fromScene(envScene, 0.04);

  for (const d of disposables) d.dispose();
  pmrem.dispose();

  return { envRT, texture: envRT.texture };
}
