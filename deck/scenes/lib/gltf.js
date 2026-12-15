// Lightweight offline GLB loader for e915-vespa-setglass-deck
// Parses embedded Base64 `.glb` assets from window.__ASSETS via ArrayBuffer (100% offline, zero fetch/XHR).
import * as THREE from 'three';
import { GLTFLoader } from '@three-addons/GLTFLoader.js';

const loader = new GLTFLoader();
const modelCache = new Map();
const pendingCache = new Map();

const IS_MOBILE = typeof window !== 'undefined' && (
  (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) ||
  /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '')
);

function dataUriToArrayBuffer(uri) {
  const b64 = uri.slice(uri.indexOf(',') + 1);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export function hasGLB(key) {
  return Boolean(key) && (
    modelCache.has(key) ||
    pendingCache.has(key) ||
    Boolean(typeof window !== 'undefined' && window.__ASSETS && window.__ASSETS[key])
  );
}

/**
 * Mount an embedded `.glb` asset from `deck/assets/<key>.glb` into a positioned THREE.Group.
 * Shares one parsed geometry/texture cache across scenes, normalizes height to `h`,
 * and frees the raw Base64 data URI from JS heap after parse for iOS Safari RAM safety.
 */
export function loadGLB(key, {
  h = 0.80, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0,
  envMapIntensity = 1.05, centerXZ = true, castShadow = true, onReady = null,
} = {}) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.set(rx, ry, rz);

  const hasCached = modelCache.has(key);
  const hasPending = pendingCache.has(key);
  const uri = typeof window !== 'undefined' && window.__ASSETS && window.__ASSETS[key];
  if (!hasCached && !hasPending && !uri) return { group: grp, ready: false };

  const mount = (entry) => {
    const { scene: srcScene, box, size, center } = entry;
    const model = srcScene.clone(true);
    const doCast = castShadow && (!IS_MOBILE || h < 4.0);
    model.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = doCast;
      node.receiveShadow = true;
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if ('envMapIntensity' in m) m.envMapIntensity = envMapIntensity;
        }
      }
    });
    const s = size.y > 1e-4 ? h / size.y : 1;
    model.scale.setScalar(s);
    model.position.set(centerXZ ? -center.x * s : 0, -box.min.y * s, centerXZ ? -center.z * s : 0);
    grp.add(model);
    if (onReady) onReady(model, grp);
  };

  if (hasCached) {
    mount(modelCache.get(key));
  } else if (hasPending) {
    pendingCache.get(key).push(mount);
  } else {
    const waiters = [mount];
    pendingCache.set(key, waiters);
    const buf = dataUriToArrayBuffer(uri);
    loader.parse(buf, '', (gltf) => {
      const aniso = IS_MOBILE ? 2 : 8;
      gltf.scene.traverse((node) => {
        if (!node.isMesh || !node.material) return;
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if (m.aoMap && 'aoMapIntensity' in m) m.aoMapIntensity = 1.1;
          if (IS_MOBILE && 'clearcoat' in m) m.clearcoat = 0;
          for (const tk of ['map', 'normalMap', 'roughnessMap']) {
            if (m[tk]) m[tk].anisotropy = aniso;
          }
        }
      });
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const entry = { scene: gltf.scene, box, size, center };
      modelCache.set(key, entry);
      pendingCache.delete(key);
      if (typeof window !== 'undefined' && window.__ASSETS && window.__ASSETS[key]) {
        delete window.__ASSETS[key];
      }
      for (const fn of waiters) fn(entry);
    }, (err) => {
      pendingCache.delete(key);
      console.error(`[loadGLB] failed to parse "${key}":`, err);
    });
  }
  return { group: grp, ready: true };
}
