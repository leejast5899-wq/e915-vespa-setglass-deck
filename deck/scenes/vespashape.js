// Act 2: vespashape — 五副經典車架（暗調車庫 × 白壁輪胎＋焦糖皮座＋煙燻風鏡＋VisionOS 規格柱）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor } from './lib/pbr-studio.js';
import { PAL, kraftPlinth, paperVespa } from './lib/vespa-setglass-kit.js';
import { LIVE, ensureLiveUI } from './lib/live-demo.js';

const S = byId('vespashape');
const VARIANTS = ['sprint', 'primavera', 'gts', '946', 'px'];

export const vespashape = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 28, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.26, threshold: 1.2, contrast: 1.03, saturation: 0.98, vignette: 0.3, grain: 0.024, ca: 0.0008, halation: 0.12 },
    });
    const { scene, cam } = st; scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'studio', envI: 1.58,
      fog: '#0a0c16', density: 0.03,
      keyColor: '#ffba72', keyIntensity: 3.3, keyPos: [-5.0, 5.6, 5.0],
      rimColor: '#56dcff', rimIntensity: 3.3, rimPos: [5.4, 3.4, -4.2],
      violetColor: '#9e62ff', violetIntensity: 2.6, violetPos: [-3.8, 2.5, -4.4],
      backdropOpts: { top: '#050710', mid: '#121325', bottom: '#171422', glowL: '#3c2114', glowR: '#162344' },
    });

    const floor = dampSlateFloor({ size: 48, color: '#10121b', wetness: 0.8 });
    scene.add(floor.mesh);

    const archM = new THREE.MeshPhysicalMaterial({ color: '#20232c', metalness: 0.45, roughness: 0.64, clearcoat: 0.0 });
    const ledStripM = new THREE.MeshStandardMaterial({ color: '#e6edf4', emissive: '#c2d8ea', emissiveIntensity: 0.85 });
    for (let i = -2; i <= 2; i++) {
      const z = -2.0 - i * 1.45;
      const colL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), archM); colL.position.set(-3.5, 1.8, z);
      const colR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), archM); colR.position.set(3.5, 1.8, z);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(7.22, 0.22, 0.22), archM); beam.position.set(0, 3.6, z);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.035, 0.035), ledStripM); tube.position.set(0, 3.46, z + 0.08);
      scene.add(colL, colR, beam, tube);
    }

    const turntable = new THREE.Group();
    const plinth = kraftPlinth(W, { r: 1.55, h: 0.24, accent: PAL.neonViolet });
    turntable.add(plinth.group);
    const vespa = paperVespa(W, { paint: 'kraft', variant: 'sprint', showFlag: true, underglow: true, headBeam: true, scale: 1.32 });
    vespa.group.position.y = plinth.topY;
    turntable.add(vespa.group);
    scene.add(turntable);

    const pillarM = new THREE.MeshPhysicalMaterial({
      color: '#181e28', metalness: 0.08, roughness: 0.22, clearcoat: 0.45, transparent: true, opacity: 0.42,
    });
    const edgeGlowM = new THREE.MeshStandardMaterial({ color: '#8e86a4', emissive: '#787092', emissiveIntensity: 0.35 });
    const cyanGlowM = new THREE.MeshStandardMaterial({ color: '#d4e2ee', emissive: '#b4d0e4', emissiveIntensity: 0.85 });
    const markers = VARIANTS.map((_, i) => {
      const mg = new THREE.Group();
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.03), pillarM);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.038), edgeGlowM);
      rim.position.y = 0.36;
      mg.add(pane, rim);
      const a = -0.68 + i * 0.34;
      mg.position.set(Math.sin(a) * 3.1, 0.65, -Math.cos(a) * 2.5 - 0.3);
      mg.rotation.y = -a * 0.7;
      scene.add(mg);
      return { mg, rim };
    });

    const g1 = sprite('#d8a87a', 2.2, 0.22); g1.mesh.position.set(-2.2, 1.3, -1.2);
    const g2 = sprite('#8eb8cc', 2.2, 0.22); g2.mesh.position.set(2.2, 1.3, -1.2);
    scene.add(g1.mesh, g2.mesh);

    const cut = rig(cam, [
      { p: [0.0, 0.68, 4.65], t: [0, 0.85, -0.30], fov: 37 },
      { p: [-2.95, 1.12, 4.15], t: [0.68, 1.04, 0.28], fov: 33, ease: 2.7 },
      { p: [2.85, 2.35, 4.55], t: [0.42, 0.74, -0.55], fov: 24, ease: 2.6 },
    ], {
      ease: 2.6,
      orbit: true,
      drift: (s, P) => {
        P.x += Math.sin(s.t * 0.28) * 0.16;
        P.z -= Math.min(0.28, s.t * 0.018) * (1 - s.k(2, 0, 1.8, E.io2));
      },
    });

    ensureLiveUI();
    const sh = shell(ctx, st, 'vespashape', { scrimStrength: 0.45 });

    return {
      update(s) {
        cut(s);
        if (LIVE.vespashape.spin) turntable.rotation.y += 0.0046;
        vespa.flutterFlag(s.t, 0.85);
        const autoIdx = Math.min(VARIANTS.length - 1, Math.floor(s.k(1, 0.4, 9.2, E.lin) * VARIANTS.length));
        const activeVar = LIVE.vespashape.manual ? LIVE.vespashape.variant : VARIANTS[autoIdx];
        const idx = Math.max(0, VARIANTS.indexOf(activeVar));
        vespa.setVariant(activeVar);
        vespa.setPaint(idx >= 2 ? 'violet' : 'kraft');
        markers.forEach(({ mg, rim }, i) => {
          const active = i === idx;
          mg.position.y = 0.65 + (active ? 0.24 : 0) + Math.sin(s.t * 1.6 + i) * 0.025;
          rim.material = active ? cyanGlowM : edgeGlowM;
        });
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
