// Act 1: spark — 桌面上的原型機（Apple Keynote 級雙 App 合體展示：Vespa Pride 3D × SetGlass VisionOS 空間毛玻璃）
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor } from './lib/pbr-studio.js';
import {
  PAL, kraftPlinth, paperVespa, vespaConfiguratorHUD, paperCinemaRig, setGlassPanel, paperPrototypeBox,
} from './lib/vespa-setglass-kit.js';
import { playCueFoley } from './lib/live-demo.js';

const S = byId('spark');

export const spark = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 28, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.26, threshold: 1.2, contrast: 1.03, saturation: 0.98, vignette: 0.28, grain: 0.024, ca: 0.0008, halation: 0.12 },
    });
    const { scene, cam } = st;
    scene.add(cam);

    // Act 1: Afternoon architectural lab atmosphere (soft warm-grey daylight so Act 2's night garage feels like a real time shift)
    const W = cinemaWorld(ctx, scene, {
      envPreset: 'dawn', envI: 1.56,
      fog: '#1b1f2b', density: 0.020,
      keyColor: '#ffe2be', keyIntensity: 3.6, keyPos: [-5.2, 6.2, 4.8],
      rimColor: '#a6d2ee', rimIntensity: 2.8, rimPos: [5.6, 4.0, -4.4],
      violetColor: '#d8aa7e', violetIntensity: 1.8, violetPos: [-4.4, 2.6, -4.6],
      hemiIntensity: 0.56,
      backdropOpts: { top: '#131a2c', mid: '#262d40', bottom: '#363034', glowL: '#6e472e', glowR: '#234460' },
    });

    const floor = dampSlateFloor({ size: 54, color: '#242934', wetness: 0.42 });
    scene.add(floor.mesh);

    // Subtle distant studio columns pushed wide & far back (no bright vertical lines piercing behind floating UI cards)
    const towerM = new THREE.MeshStandardMaterial({ color: '#242936', metalness: 0.16, roughness: 0.80 });
    const slitM = new THREE.MeshStandardMaterial({ color: '#dec2a2', emissive: '#c89e74', emissiveIntensity: 0.28 });
    [[-6.8, 4.2, 1.5], [-4.5, 5.4, 1.3], [4.8, 5.6, 1.4], [7.0, 4.0, 1.4]].forEach(([x, h, w], idx) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.9), towerM);
      b.position.set(x, h / 2, -10.6 - (idx % 2) * 1.4);
      scene.add(b);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.025, h * 0.72, 0.03), slitM);
      slit.position.set(x + (x < 0 ? w * 0.45 : -w * 0.45), h * 0.48, b.position.z + 0.46);
      scene.add(slit);
    });

    const plinth = kraftPlinth(W, { r: 2.45, h: 0.24, accent: PAL.cyan });
    scene.add(plinth.group);

    const protoBox = paperPrototypeBox(W, { size: 0.68 });
    protoBox.group.position.set(0, plinth.topY, 0.24);
    scene.add(protoBox.group);

    // LEFT: Upgraded Vespa Pride 3D (caramel leather, smoked windshield, whitewalls, silk rainbow flag, rainbow underglow) + floating 6-orb HUD
    const vespaStage = new THREE.Group();
    vespaStage.position.set(-0.96, plinth.topY, -0.02);
    const vespa = paperVespa(W, { paint: 'violet', variant: 'sprint', showFlag: true, underglow: true, headBeam: true, scale: 1.04 });
    vespa.group.rotation.y = 0.46;
    vespaStage.add(vespa.group);
    const hud = vespaConfiguratorHUD({ orbPos: [-0.08, 1.48, -0.58], orbSpread: 0.28, callouts: false });
    hud.pillG.rotation.y = 0.24;
    hud.pillG.scale.setScalar(0.76);
    vespaStage.add(hud.group);
    scene.add(vespaStage);

    // RIGHT: Sony ZV-E1 + Audio Tray + 4 Emerald-Bar Batteries + Layered VisionOS Spatial Frosted Glass Cards
    const setStage = new THREE.Group();
    setStage.position.set(0.92, plinth.topY, 0.14);
    const camRig = paperCinemaRig(W, { scale: 1.02, showAudioTray: true });
    camRig.group.rotation.y = -0.54;
    setStage.add(camRig.group);
    const glassCard = setGlassPanel(W, { kind: 'callsheet', w: 1.46, h: 0.90 });
    glassCard.group.position.set(-0.14, 1.06, -0.52);
    glassCard.group.rotation.y = -0.18;
    const lutMini = setGlassPanel(W, { kind: 'lut', w: 0.90, h: 0.56 });
    lutMini.group.position.set(1.20, 1.54, -0.58);
    lutMini.group.rotation.y = -0.32;
    setStage.add(glassCard.group, lutMini.group);
    scene.add(setStage);

    const glowL = sprite('#9a84bc', 2.2, 0.26); glowL.mesh.position.set(-1.35, 0.95, -0.65);
    const glowR = sprite('#88b8cc', 2.2, 0.28); glowR.mesh.position.set(1.35, 1.05, -0.55);
    scene.add(glowL.mesh, glowR.mesh);

    const cut = rig(cam, [
      { p: [0.25, 2.85, 3.85], t: [0, 0.42, 0.24], fov: 32 },
      { p: [-0.10, 1.02, 4.95], t: [0.0, 0.92, -0.10], fov: 35, ease: 2.8 },
      { p: [2.75, 1.28, 4.85], t: [-0.12, 0.88, -0.05], fov: 21, ease: 2.6 },
    ], {
      ease: 2.6,
      drift: (s, P, T) => {
        const settle = s.k(1, 0, 2.5, E.io2);
        P.x += Math.sin(s.t * 0.22) * (0.06 + 0.08 * settle);
        P.y -= (1 - settle) * Math.min(0.18, s.t * 0.028);
        T.y += Math.sin(s.t * 0.26) * 0.015;
      },
    });

    const sh = shell(ctx, st, 'spark', { scrimStrength: 0.45 });

    return {
      update(s) {
        cut(s);
        const foldK = s.k(0, 1.0, 4.2, E.io3);
        const bloomK = s.k(1, 0.0, 2.4, E.io3);
        protoBox.setFold(foldK * (1 - 0.58 * bloomK), clamp(foldK * 0.75 + bloomK * 0.65));
        protoBox.group.rotation.y = s.t * 0.22;
        protoBox.group.position.y = plinth.topY + 0.035 * Math.sin(s.t * 1.4) * bloomK;
        protoBox.group.scale.setScalar(lerp(1.0, 0.4, bloomK));
        protoBox.group.position.z = lerp(0.24, 1.28, bloomK);

        const riseL = s.k(1, 0.4, 2.8, E.out3);
        const riseR = s.k(1, 0.9, 3.3, E.out3);
        vespaStage.visible = riseL > 0.005;
        vespaStage.scale.setScalar(Math.max(0.001, riseL));
        vespaStage.position.y = plinth.topY - (1 - riseL) * 0.32;
        vespa.group.rotation.y = 0.46 + Math.sin(s.t * 0.42) * 0.12;
        vespa.rev(s.k(1, 3.2, 4.6, E.io2) * (1 - s.k(1, 5.2, 6.8, E.io2)) * 0.55, s.t);
        hud.setActive('rainbow', s.t);

        setStage.visible = riseR > 0.005;
        setStage.scale.setScalar(Math.max(0.001, riseR));
        setStage.position.y = plinth.topY - (1 - riseR) * 0.32;
        glassCard.group.position.y = 1.06 + Math.sin(s.t * 1.2) * 0.024;
        lutMini.group.position.y = 1.54 + Math.cos(s.t * 1.3) * 0.020;
        camRig.clap((1 - s.k(1, 3.4, 3.85, E.out3)) * riseR);
        s.once('spark_unfold', s.at(1) >= 0.45, () => playCueFoley('mech', 0.48));
        s.once('spark_clap', s.at(1) >= 3.82, () => playCueFoley('clap', 0.52));

        glowL.U.uI.value = 0.12 + 0.24 * riseL;
        glowR.U.uI.value = 0.12 + 0.26 * riseR;

        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
