// Act 2: vespashape — 五副經典車架（暗調車庫 × 白壁輪胎＋焦糖皮座＋煙燻風鏡＋VisionOS 規格柱）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor } from './lib/pbr-studio.js';
import { PAL, kraftPlinth, paperVespa } from './lib/vespa-setglass-kit.js';
import { LIVE, CALIPER_META, SHOCK_META, ensureLiveUI, syncAutoState, playCueFoley } from './lib/live-demo.js';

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

    // Warm amber-tungsten Taipei custom garage palette (distinct from Act 1 afternoon & Act 3 neon purple)
    const W = cinemaWorld(ctx, scene, {
      envPreset: 'studio', envI: 1.54,
      fog: '#141114', density: 0.026,
      keyColor: '#ffbe70', keyIntensity: 3.5, keyPos: [-5.0, 5.6, 5.0],
      rimColor: '#98c4dc', rimIntensity: 2.6, rimPos: [5.4, 3.4, -4.2],
      violetColor: '#d98a4a', violetIntensity: 2.2, violetPos: [-3.8, 2.5, -4.4],
      backdropOpts: { top: '#0c0b10', mid: '#1d171c', bottom: '#281d18', glowL: '#543018', glowR: '#1a2736' },
    });

    const floor = dampSlateFloor({ size: 48, color: '#161418', wetness: 0.72 });
    scene.add(floor.mesh);

    const archM = new THREE.MeshStandardMaterial({ color: '#242228', metalness: 0.48, roughness: 0.62 });
    const ledStripM = new THREE.MeshStandardMaterial({ color: '#fff0d8', emissive: '#e6be8c', emissiveIntensity: 0.82 });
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
        const lv = LIVE.vespa;
        if (lv.spin) turntable.rotation.y += 0.0046;
        const autoIdx = Math.min(VARIANTS.length - 1, Math.floor(s.k(1, 0.4, 8.6, E.lin) * VARIANTS.length));
        const activeVar = lv.manual ? lv.variant : VARIANTS[autoIdx];
        if (!lv.manual) {
          const prevVar = LIVE.vespashape.variant;
          syncAutoState('vespashape', { variant: activeVar });
          if (activeVar !== prevVar) s.once(`v_${activeVar}`, true, () => playCueFoley('mech', 0.55));
        }
        const idx = Math.max(0, VARIANTS.indexOf(activeVar));
        vespa.setVariant(activeVar);
        vespa.setPaint(lv.manual ? lv.paint : (idx >= 2 ? 'violet' : 'kraft'));
        vespa.setFlagVisible(lv.flag);
        vespa.setHeadBeamVisible(lv.headBeam);
        vespa.setPlate(lv.plateText);
        if (lv.manual) {
          const cal = CALIPER_META.find((c) => c.id === lv.caliper) || CALIPER_META[0];
          const shk = SHOCK_META.find((c) => c.id === lv.shock) || SHOCK_META[0];
          vespa.setUpgrades({ caliperHex: cal.hex, shockHex: shk.hex, exhaustType: lv.exhaust });
        }
        const manRev = lv.revUntil > performance.now() ? Math.min(1, (lv.revUntil - performance.now()) / 350) : 0;
        if (manRev > 0.005) vespa.rev(manRev, s.t);
        else vespa.flutterFlag(s.t, 0.85);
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
