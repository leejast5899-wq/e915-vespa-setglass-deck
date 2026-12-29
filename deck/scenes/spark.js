// Act 1: spark — 桌面上的原型機（Apple Keynote 級雙 App 合體展示：1:1 Blender Vespa Pride 3D × Sony ZV-E1 × SetGlass VisionOS）
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor, createLocalEnvProbe, createPlanarReflector, attachPlanarReflection, createVolumetricMist, createVolumetricShaft } from './lib/pbr-studio.js';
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
      look: { tone: 'agx', exposure: 1.06, bloom: 0.56, threshold: 0.88, knee: 0.55, radius: 0.90, contrast: 1.05, saturation: 1.04, vignette: 0.26, grain: 0.02, ca: 0.0012, halation: 0.36, lift: [0.0, 0.008, 0.018], gain: [1.03, 1.01, 0.98], warm: 0.06 },
    });
    const { scene, cam } = st;
    scene.add(cam);

    // Act 1: Architectural design lab — afternoon warm-slate daylight contrast before Act 2's night garage
    const W = cinemaWorld(ctx, scene, {
      envPreset: 'dawn', envI: 1.62,
      fog: '#191e2b', density: 0.018,
      keyColor: '#ffe4c4', keyIntensity: 3.7, keyPos: [-5.2, 6.4, 5.0],
      rimColor: '#a6d2ee', rimIntensity: 2.9, rimPos: [5.6, 4.0, -4.4],
      violetColor: '#d8aa7e', violetIntensity: 1.7, violetPos: [-4.4, 2.6, -4.6],
      hemiIntensity: 0.62,
      backdropOpts: { top: '#111728', mid: '#232a3c', bottom: '#302b30', glowL: '#63412b', glowR: '#203d58' },
    });

    const floor = dampSlateFloor({ size: 54, color: '#212632', wetness: 0.44 });
    scene.add(floor.mesh);

    // Clean architectural studio curved ribs & overhead diffused light rail (NO vertical slits piercing UI cards!)
    const ribM = new THREE.MeshStandardMaterial({ color: '#242a3a', metalness: 0.62, roughness: 0.24, envMapIntensity: 1.6 });
    const railM = new THREE.MeshStandardMaterial({ color: '#fff2e0', emissive: '#ffd9aa', emissiveIntensity: 1.75, roughness: 0.25 });
    const wallM = new THREE.MeshStandardMaterial({ color: '#161a24', metalness: 0.18, roughness: 0.72, envMapIntensity: 1.1 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), wallM);
    backWall.position.set(0, 4.5, -10.8);
    scene.add(backWall);
    [-8.5, -5.6, 5.6, 8.5].forEach((x) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.7), ribM);
      col.position.set(x, 3.8, -10.2);
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.92), ribM);
      flange.position.set(x, 5.82, -10.1);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 1.0), ribM);
      foot.position.set(x, 0.08, -10.1);
      scene.add(col, flange, foot);
    });
    // Overhead architectural skylight louver mullions
    for (let li = -4; li <= 4; li++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 2.2), ribM);
      louver.position.set(li * 1.4, 6.26, -8.8);
      louver.rotation.x = 0.22;
      scene.add(louver);
    }
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.32, 0.9), ribM);
    headerBeam.position.set(0, 6.2, -9.8);
    const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.045, 0.16), railM);
    lightStrip.position.set(0, 5.98, -9.6);
    scene.add(headerBeam, lightStrip);

    const mist = createVolumetricMist(scene, { layers: 4, width: 18, height: 5.0, zStart: -3.2, zStep: -1.8, yCenter: 2.0, color1: '#ffd6aa', color2: '#6eb4e8', opacity: 0.14 });
    const shaftL = createVolumetricShaft({ width: 2.8, height: 7.8, pos: [-2.0, 3.6, -2.6], rot: [0, 0, -0.34], color: '#ffe4bc', opacity: 0.13 });
    const shaftR = createVolumetricShaft({ width: 2.6, height: 7.8, pos: [2.2, 3.6, -2.8], rot: [0, 0, 0.32], color: '#9cd8ff', opacity: 0.12 });
    scene.add(shaftL.mesh, shaftR.mesh);

    // Subtle floor ring accent outlining the lab showcase stage
    const stageHalo = new THREE.Mesh(
      new THREE.RingGeometry(2.72, 2.75, 64),
      new THREE.MeshBasicMaterial({ color: '#b4d0e8', transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    stageHalo.rotation.x = -Math.PI / 2;
    stageHalo.position.y = 0.01;
    stageHalo.userData.noShadow = true;
    scene.add(stageHalo);

    const plinth = kraftPlinth(W, { r: 2.52, h: 0.24, accent: PAL.cyan });
    scene.add(plinth.group);

    const protoBox = paperPrototypeBox(W, { size: 0.72 });
    protoBox.group.position.set(0, plinth.topY, 0.28);
    scene.add(protoBox.group);

    // LEFT: 1:1 Blender Vespa Pride 3D angled 3/4 toward camera showing front shield, Brembo, Öhlins & pride livery!
    const vespaStage = new THREE.Group();
    vespaStage.position.set(-1.18, plinth.topY, 0.08);
    const vespa = paperVespa(W, { paint: 'rainbow', variant: 'sprint', showFlag: true, underglow: true, headBeam: true, scale: 1.02 });
    vespa.group.rotation.y = 0.56;
    vespaStage.add(vespa.group);
    const hud = vespaConfiguratorHUD({ orbPos: [0.02, 1.56, -0.64], orbSpread: 0.28, callouts: false });
    hud.pillG.rotation.y = 0.22;
    hud.pillG.scale.setScalar(0.76);
    vespaStage.add(hud.group);
    scene.add(vespaStage);

    // RIGHT: Preloaded Blender Sony ZV-E1 + Audio Tray + 4 Emerald-Bar Batteries + VisionOS Glass Cards
    const setStage = new THREE.Group();
    setStage.position.set(1.08, plinth.topY, 0.16);
    const camRig = paperCinemaRig(W, { scale: 1.02, showAudioTray: true });
    camRig.group.rotation.y = -0.52;
    setStage.add(camRig.group);
    const glassCard = setGlassPanel(W, { kind: 'callsheet', w: 1.48, h: 0.92 });
    glassCard.group.position.set(-0.10, 1.12, -0.56);
    glassCard.group.rotation.y = -0.16;
    const lutMini = setGlassPanel(W, { kind: 'lut', w: 0.92, h: 0.58 });
    lutMini.group.position.set(1.16, 1.52, -0.62);
    lutMini.group.rotation.y = -0.28;
    setStage.add(glassCard.group, lutMini.group);
    scene.add(setStage);

    const glowL = sprite('#9a84bc', 2.2, 0.24); glowL.mesh.position.set(-1.35, 0.95, -0.75);
    const glowR = sprite('#88b8cc', 2.2, 0.26); glowR.mesh.position.set(1.35, 1.05, -0.65);
    scene.add(glowL.mesh, glowR.mesh);

    const cut = rig(cam, [
      { p: [0.22, 2.72, 3.85], t: [0, 0.44, 0.24], fov: 32 },
      { p: [0.02, 1.08, 5.25], t: [0.02, 0.92, -0.06], fov: 35, ease: 2.8 },
      { p: [2.65, 1.32, 4.95], t: [-0.08, 0.90, -0.05], fov: 22, ease: 2.6 },
    ], {
      ease: 2.6,
      drift: (s, P, T) => {
        const settle = s.k(1, 0, 2.5, E.io2);
        P.x += Math.sin(s.t * 0.22) * (0.05 + 0.07 * settle);
        P.y -= (1 - settle) * Math.min(0.16, s.t * 0.024);
        T.y += Math.sin(s.t * 0.26) * 0.012;
      },
    });

    const refl = createPlanarReflector(ctx, scene, cam, { y: plinth.topY, hide: [floor.mesh, plinth.group, stageHalo] });
    attachPlanarReflection(plinth.inlayMat, refl, { strength: 0.62, distort: 0.008, fresnelPow: 2.2 });
    st.beforeRender = () => refl.update();
    const probe = createLocalEnvProbe(ctx, scene, { pos: [0, 1.05, 0.18] });
    let probeInitial = false;
    let probeFull = false;

    // Expanding 3D Energy Pulse Ring rocketing outward from CNC prism to split-open both workshops!
    const pulseMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#68e4ff'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const pulseRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.032, 12, 64), pulseMat);
    pulseRing.rotation.x = Math.PI / 2;
    pulseRing.position.set(0, plinth.topY + 0.06, 0.28);
    pulseRing.userData.noShadow = true;
    scene.add(pulseRing);

    const sh = shell(ctx, st, 'spark', { scrimStrength: 0.44 });

    return {
      update(s) {
        cut(s);
        const foldK = s.k(0, 1.0, 4.2, E.io3);
        const bloomK = s.k(1, 0.0, 2.4, E.io3);
        const pWave = s.k(1, 0.0, 1.85, E.out3);
        if (pWave > 0.01 && pWave < 0.99) {
          pulseRing.visible = true;
          pulseRing.scale.setScalar(0.8 + pWave * 9.5);
          pulseMat.opacity = (1.0 - pWave) * 0.92;
          pulseMat.color.set('#68e4ff').lerp(new THREE.Color('#ffaa58'), pWave);
        } else {
          pulseRing.visible = false;
          pulseMat.opacity = 0;
        }
        protoBox.setFold(foldK * (1 - 0.56 * bloomK), clamp(foldK * 0.78 + bloomK * 0.62));
        protoBox.group.rotation.y = s.t * 0.2;
        protoBox.group.position.y = plinth.topY + 0.03 * Math.sin(s.t * 1.4) * bloomK;
        protoBox.group.scale.setScalar(lerp(1.0, 0.46, bloomK));
        protoBox.group.position.z = lerp(0.28, 1.34, bloomK);

        const riseL = s.k(1, 0.4, 2.8, E.out3);
        const riseR = s.k(1, 0.9, 3.3, E.out3);
        if (riseL > 0.005) {
          vespaStage.scale.setScalar(riseL);
          vespaStage.position.y = plinth.topY - (1 - riseL) * 0.3;
        } else {
          vespaStage.scale.setScalar(0.0001);
          vespaStage.position.y = -2.5;
        }
        vespa.group.rotation.y = 0.56 + Math.sin(s.t * 0.42) * 0.1;
        vespa.rev(s.k(1, 3.2, 4.6, E.io2) * (1 - s.k(1, 5.2, 6.8, E.io2)) * 0.5, s.t);
        hud.setActive('rainbow', s.t);

        if (riseR > 0.005) {
          setStage.scale.setScalar(riseR);
          setStage.position.y = plinth.topY - (1 - riseR) * 0.3;
        } else {
          setStage.scale.setScalar(0.0001);
          setStage.position.y = -2.5;
        }
        glassCard.group.position.y = 1.12 + Math.sin(s.t * 1.2) * 0.02;
        lutMini.group.position.y = 1.52 + Math.cos(s.t * 1.3) * 0.018;
        camRig.clap((1 - s.k(1, 3.4, 3.85, E.out3)) * riseR);
        s.once('spark_unfold', s.at(1) >= 0.45, () => playCueFoley('mech', 0.48));
        s.once('spark_clap', s.at(1) >= 3.82, () => playCueFoley('clap', 0.52));

        if (!probeInitial && s.t > 0.2) { probeInitial = true; probe.requestBake([protoBox.group]); }
        if (!probeFull && riseL >= 0.95 && riseR >= 0.95) { probeFull = true; probe.requestBake([protoBox.group]); }
        probe.step();

        glowL.U.uI.value = 0.12 + 0.22 * riseL;
        glowR.U.uI.value = 0.12 + 0.24 * riseR;
        mist.update(s.t);
        shaftL.update(s.t);
        shaftR.update(s.t);

        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
