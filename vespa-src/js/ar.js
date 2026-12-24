// Packs the current scooter as a USDZ file for Quick Look on iPhone and iPad, at real size.
import * as THREE from 'three';
import { USDZExporter } from '../vendor/three/USDZExporter.js';
import { createScooter } from './scooter/assembly.js';
import { getDetail, mergeGeos, setDetail } from './scooter/geo.js';

export function supportsQuickLook() {
  const a = document.createElement('a');
  return Boolean(a.relList && a.relList.supports && a.relList.supports('ar'));
}

const isPlaceholder = (tex) => tex && tex.isDataTexture;

function plainMaterial(src) {
  const o = {
    color: src.color ? src.color.clone() : new THREE.Color('#ffffff'),
    roughness: src.roughness ?? 0.6,
    metalness: src.metalness ?? 0,
    map: src.map && !isPlaceholder(src.map) ? src.map : null,
    side: src.side
  };
  if (src.isMeshBasicMaterial) { o.emissive = o.color.clone(); if (o.map) { o.emissive.set('#000000'); } }
  if (src.emissiveMap) o.color.set('#ffffff');
  else if (src.emissive && src.emissiveIntensity) o.emissive = src.emissive.clone().multiplyScalar(src.emissiveIntensity);
  const m = new THREE.MeshStandardMaterial(o);
  if (src.transparent) { m.transparent = true; m.opacity = src.opacity; }
  if (m.side === THREE.DoubleSide) m.side = THREE.FrontSide;
  return m;
}

// Cut-out decals (badge, sticker) rely on texture alpha, which Quick Look draws as solid boxes.
const isDecal = (mat) => mat.transparent && mat.map;

// One mesh per material keeps the file small and quick to open.
export function collectForExport(scooter) {
  scooter.root.updateMatrixWorld(true);
  const inv = scooter.lean.matrixWorld.clone().invert();
  const groups = new Map();
  const walk = (o) => {
    if (!o.visible) return;
    if (o.isMesh && !o.material.isShaderMaterial && !isDecal(o.material)) {
      const list = groups.get(o.material) || [];
      const g = o.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (o.material.side === THREE.DoubleSide) {
        // Quick Look culls back faces, so two-sided sheets get a flipped copy.
        const b = g.clone();
        const i = b.index.array.slice();
        for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; }
        b.setIndex(new THREE.BufferAttribute(i, 1));
        const n = b.attributes.normal;
        for (let k = 0; k < n.array.length; k++) n.array[k] *= -1;
        list.push(b);
      }
      list.push(g);
      groups.set(o.material, list);
    }
    for (const c of o.children) walk(c);
  };
  for (const part of Object.values(scooter.parts)) walk(part);
  const root = new THREE.Scene();
  for (const [mat, list] of groups) {
    const mesh = new THREE.Mesh(mergeGeos(list), plainMaterial(mat));
    mesh.name = mat.name || 'part';
    root.add(mesh);
  }
  return root;
}

// The AR copy is built from scratch with a lighter mesh: the file is plain text inside a zip, so
// every triangle costs time and memory on the phone.
export async function buildUsdz(state, fonts) {
  const before = getDetail();
  let scooter;
  try {
    setDetail(0.5);
    scooter = createScooter(fonts, { high: false });
    scooter.applyState(state, { animate: false });
  } finally {
    setDetail(before);
  }
  const root = collectForExport(scooter);
  const data = await new USDZExporter().parseAsync(root, { quickLookCompatible: true, maxTextureSize: 1024 });
  for (const o of [root, scooter.root]) o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
  return new Blob([data], { type: 'model/vnd.usdz+zip' });
}
