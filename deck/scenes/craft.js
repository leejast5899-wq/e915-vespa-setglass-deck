// Act 7: craft — 兩座工坊的共同邏輯（台北晨曦觀景展台：Vespa Pride 3D 空間選配 × SetGlass VisionOS 毛玻璃匯流）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor } from './lib/pbr-studio.js';
import {
  PAL, kraftPlinth, paperVespa, vespaConfiguratorHUD, paperCinemaRig, setGlassPanel,
} from './lib/vespa-setglass-kit.js';

const S = byId('craft');

export const craft = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 28, near: 0.05, far: 240,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.26, threshold: 1.2, contrast: 1.03, saturation: 0.98, vignette: 0.28, grain: 0.024, ca: 0.0008, halation: 0.12 },
    });
    const { scene, cam } = st; scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'dawn', envI: 1.58,
      fog: '#151324', density: 0.022,
      keyColor: '#ffca8e', keyIntensity: 3.4, keyPos: [3.5, 4.8, -6.5],
      rimColor: '#56dcff', rimIntensity: 2.9, rimPos: [5.5, 3.4, 3.8],
      violetColor: '#9e62ff', violetIntensity: 2.5, violetPos: [-5.2, 2.8, 3.2],
      backdropOpts: { top: '#0c0e22', mid: '#2c2246', bottom: '#4d2c28', glowL: '#5c301c', glowR: '#1a2f4d' },
    });

    const floor = dampSlateFloor({ size: 58, color: '#13141e', wetness: 0.88 });
    scene.add(floor.mesh);

    const glassTowerM = new THREE.MeshPhysicalMaterial({ color: '#1b202b', metalness: 0.32, roughness: 0.62, clearcoat: 0.15 });
    [[-10, 4.5], [-6.5, 6.2], [-3.2, 3.8], [3.5, 4.2], [6.8, 6.8], [10.4, 4.8]].forEach(([x, h]) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.4), glassTowerM);
      t.position.set(x, h / 2, -11.5);
      scene.add(t);
    });

    const plinth = kraftPlinth(W, { r: 2.5, h: 0.26, accent: PAL.amber });
    scene.add(plinth.group);

    const vespa = paperVespa(W, { paint: 'violet', variant: 'sprint', showFlag: true, underglow: true, headBeam: true, scale: 1.15 });
    vespa.group.position.set(-0.88, plinth.topY, 0.15);
    vespa.group.rotation.y = 0.55;
    scene.add(vespa.group);

    const hud = vespaConfiguratorHUD({ orbPos: [-1.72, 2.74, -0.52], orbSpread: 0.26, callouts: false });
    hud.pillG.rotation.y = 0.22;
    hud.pillG.scale.setScalar(0.75);
    scene.add(hud.group);

    const camRig = paperCinemaRig(W, { scale: 1.12, showAudioTray: true });
    camRig.group.position.set(0.88, plinth.topY, 0.22);
    camRig.group.rotation.y = -0.52;
    scene.add(camRig.group);

    const callCard = setGlassPanel(W, { kind: 'callsheet', w: 1.62, h: 1.0 });
    callCard.group.position.set(1.78, 2.02, -0.52);
    callCard.group.rotation.y = -0.22;
    const specCard = setGlassPanel(W, { kind: 'spec', w: 1.62, h: 1.0 });
    specCard.group.position.set(-1.78, 2.02, -0.52);
    specCard.group.rotation.y = 0.22;
    scene.add(callCard.group, specCard.group);

    const bridgeGlow = sprite('#e2c8a4', 2.6, 0.24); bridgeGlow.mesh.position.set(0, 1.25, -0.3);
    scene.add(bridgeGlow.mesh);

    const cut = rig(cam, [
      { p: [-3.45, 1.38, 4.75], t: [0.15, 1.36, -0.05], fov: 26 },
      { p: [0.0, 1.56, 6.25], t: [0, 1.48, -0.30], fov: 36, ease: 2.8 },
      { p: [0.0, 2.95, 7.35], t: [0, 1.38, -1.60], fov: 39, ease: 3.4 },
    ], {
      ease: 2.8,
      drift: (s, P) => {
        const crane = s.k(2, 0, 3.0, E.io2);
        P.x += Math.sin(s.t * 0.2) * 0.1 * (1 - crane);
        P.y += crane * Math.min(0.32, Math.max(0, s.t - 16) * 0.035);
      },
    });

    const sh = shell(ctx, st, 'craft', { scrimStrength: 0.42 });

    return {
      update(s) {
        cut(s);
        const k = s.k(1, 0.4, 3.0, E.io3);
        vespa.group.position.x = -0.88 + k * 0.12;
        vespa.flutterFlag(s.t, 0.9);
        hud.setActive('chameleon', s.t);
        camRig.group.position.x = 0.88 - k * 0.12;
        callCard.group.position.y = 2.02 + Math.sin(s.t * 1.1) * 0.03;
        specCard.group.position.y = 2.02 + Math.cos(s.t * 1.1) * 0.03;
        bridgeGlow.U.uI.value = 0.16 + 0.24 * k;
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
