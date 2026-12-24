// Shared PBR materials. Options recolour or re-map these; they never add new shaders at runtime.
import * as THREE from 'three';
import { badgeTexture, carbonTexture, dialTexture, titaniumTexture, whiteTexture } from './textures.js';

export function createMaterials(fonts) {
  const white = whiteTexture();
  const ti = titaniumTexture();
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    paint: new THREE.MeshPhysicalMaterial({
      map: white, roughness: 0.34, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1, side: THREE.FrontSide
    }),
    trim: std({ map: white, color: '#eef1f4', metalness: 1, roughness: 0.09, envMapIntensity: 1.15 }),
    metal: std({ color: '#a3a7ad', metalness: 0.92, roughness: 0.42 }),
    rubber: std({ color: '#17171a', roughness: 0.88 }),
    plastic: std({ color: '#1d1d21', roughness: 0.58, side: THREE.DoubleSide }),
    dark: std({ color: '#141417', roughness: 0.34, metalness: 0.3 }),
    seat: std({ color: '#8b4e2b', roughness: 0.56 }),
    seatDark: std({ color: '#5b321c', roughness: 0.5 }),
    piping: std({ color: '#f4ead8', roughness: 0.5 }),
    rim: std({ map: white, color: '#cfd4da', metalness: 0.95, roughness: 0.24 }),
    rimLip: std({ color: '#f1f4f7', metalness: 1, roughness: 0.10 }),
    wall: std({ color: '#f7f4ec', roughness: 0.62 }),
    disc: std({ color: '#c9ced4', metalness: 1, roughness: 0.30, side: THREE.DoubleSide }),
    discInner: std({ color: '#e2ab2e', metalness: 0.95, roughness: 0.26, side: THREE.DoubleSide }),
    caliper: new THREE.MeshPhysicalMaterial({ map: white, color: '#d81e28', metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }),
    spring: std({ color: '#ffc81e', metalness: 0.15, roughness: 0.30 }),
    reservoir: std({ color: '#d99a22', metalness: 1, roughness: 0.22 }),
    lever: std({ color: '#d2242f', metalness: 0.9, roughness: 0.24 }),
    grip: std({ color: '#1b1b1f', roughness: 0.74 }),
    mirror: std({ color: '#dfe8f0', metalness: 1, roughness: 0.02, envMapIntensity: 1.3 }),
    ti: std({ map: ti, metalness: 1, roughness: 0.20, envMapIntensity: 1.25 }),
    carbon: new THREE.MeshPhysicalMaterial({ map: carbonTexture(), metalness: 0.35, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06 }),
    blue: std({ color: '#1f7fd6', metalness: 0.9, roughness: 0.24 }),
    reflector: std({ color: '#ffffff', metalness: 1, roughness: 0.14, envMapIntensity: 1.4 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff6da' }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }),
    tailLens: new THREE.MeshPhysicalMaterial({ color: '#c3101c', emissive: '#ff1a28', emissiveIntensity: 0.55, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }),
    amber: new THREE.MeshPhysicalMaterial({ color: '#ff9414', emissive: '#ff8a00', emissiveIntensity: 0.22, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }),
    dial: new THREE.MeshBasicMaterial({ map: dialTexture(fonts.ui) }),
    badge: std({ map: badgeTexture(fonts.display), color: '#f2f5f8', metalness: 1, roughness: 0.16, transparent: true, depthWrite: false, envMapIntensity: 1.3 }),
    sticker: std({ map: white, roughness: 0.4, transparent: true, depthWrite: false }),
    plate: std({ map: white, roughness: 0.42 }),
    smoke: new THREE.MeshPhysicalMaterial({ color: '#1b2230', transparent: true, opacity: 0.62, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    clear: new THREE.MeshPhysicalMaterial({ color: '#d9ecf7', transparent: true, opacity: 0.24, roughness: 0.03, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    leather: std({ color: '#8d4a26', roughness: 0.52 }),
    leatherDark: std({ color: '#4f2915', roughness: 0.5 }),
    brass: std({ color: '#e0b25a', metalness: 1, roughness: 0.24 }),
    wicker: std({ color: '#c08a4a', roughness: 0.82 }),
    leaf: std({ color: '#3f7a38', roughness: 0.7 }),
    petal: std({ color: '#ffc30f', roughness: 0.6 }),
    seed: std({ color: '#4a2a12', roughness: 0.9 })
  };
  for (const [name, m] of Object.entries(M)) m.name = name;
  return { M, white, ti };
}
