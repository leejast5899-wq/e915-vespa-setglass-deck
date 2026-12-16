// Act 5: setcall — 霧雨中的通告與分鏡（陽明山大仁館石柱拱廊 3800K 雨夜 × 背景八角柔光體積光束 × 三層 VisionOS 空間毛玻璃）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor } from './lib/pbr-studio.js';
import { PAL, kraftPlinth, paperCinemaRig, paperLightStand, setGlassPanel } from './lib/vespa-setglass-kit.js';
import { LIVE, LUT_META, ensureLiveUI, playCueFoley } from './lib/live-demo.js';

const S = byId('setcall');

export const setcall = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 28, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.26, threshold: 1.2, contrast: 1.03, saturation: 0.96, vignette: 0.28, grain: 0.024, ca: 0.0008, halation: 0.12 },
    });
    const { scene, cam } = st; scene.add(cam);

    // Act 5: Yangmingshan 07:30 misty blue-grey rainy morning (clear atmospheric contrast vs Ximen midnight)
    const W = cinemaWorld(ctx, scene, {
      envPreset: 'mist', envI: 1.52,
      fog: '#142232', density: 0.032,
      keyColor: '#d0e6f8', keyIntensity: 3.0, keyPos: [4.2, 6.2, 4.5],
      rimColor: '#6ad8f4', rimIntensity: 3.1, rimPos: [-4.8, 3.8, -4.0],
      violetColor: '#ffc280', violetIntensity: 1.8, violetPos: [-3.2, 2.4, -2.6],
      hemiIntensity: 0.56,
      backdropOpts: { top: '#0c1828', mid: '#1d344a', bottom: '#283f50', glowL: '#3a342c', glowR: '#1a445c' },
    });

    const ground = dampSlateFloor({ size: 52, color: '#18212d', wetness: 0.9 });
    scene.add(ground.mesh);

    // Architectural wet stone colonnade of Da-Ren Hall (lightweight MeshStandardMaterial)
    const stoneM = new THREE.MeshStandardMaterial({ color: '#303946', metalness: 0.02, roughness: 0.88 });
    const eaveM = new THREE.MeshStandardMaterial({ color: '#212732', metalness: 0.08, roughness: 0.84 });
    for (let i = -2; i <= 2; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.5, 20), stoneM);
      col.position.set(i * 2.15, 1.75, -4.4);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.62), eaveM);
      base.position.set(i * 2.15, 0.12, -4.4);
      scene.add(col, base);
    }
    const eaves = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.36, 1.4), eaveM);
    eaves.position.set(0, 3.65, -4.35);
    scene.add(eaves);

    // Dirty foreground stone pillar silhouette on far-left edge for Edward Yang / Mark Lee depth framing
    const fgColM = new THREE.MeshStandardMaterial({ color: '#161d28', metalness: 0.02, roughness: 0.92 });
    const fgCol = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 3.8, 16), fgColM);
    fgCol.position.set(-3.25, 1.9, 1.55);
    scene.add(fgCol);

    // Background octagonal COB LED softbox cutting warm-golden tungsten volumetric beam through thin rain mist (setglass_hero.prompt.md)
    const backLight = paperLightStand(W, { scale: 1.02, beamColor: '#ffd498' });
    backLight.group.position.set(-4.35, 0, -2.55);
    backLight.group.rotation.y = -0.18;
    scene.add(backLight.group);

    const plinth = kraftPlinth(W, { r: 1.65, h: 0.22, accent: PAL.cyan });
    plinth.group.position.set(0, 0, 0.42);
    scene.add(plinth.group);

    // Foreground ZV-E1 cinema camera + Zoom F6 / MKH416 audio tray + 4 emerald-bar NP-FZ100 batteries + acrylic slate
    const camRig = paperCinemaRig(W, { scale: 1.32, showAudioTray: true });
    camRig.group.position.set(0.06, plinth.topY, 0.38);
    camRig.group.rotation.y = -0.32;
    scene.add(camRig.group);
    // Subtle cool rim fill behind the camera rig so dark matte body separates cleanly from rainy arcade columns
    const camRim = new THREE.PointLight('#a6cde4', 0.65, 3.6, 1.8);
    camRim.position.set(0.18, plinth.topY + 1.05, -0.38);
    scene.add(camRim);

    // Three layered Apple VisionOS spatial frosted glassmorphism cards (setglass_hero.prompt.md)
    const callPanel = setGlassPanel(W, { kind: 'callsheet', w: 2.05, h: 1.28 });
    callPanel.group.position.set(-1.12, 1.52, -0.95);
    callPanel.group.rotation.y = 0.20;

    const shotPanel = setGlassPanel(W, { kind: 'shotlist', w: 2.05, h: 1.28 });
    shotPanel.group.position.set(1.06, 1.52, -0.95);
    shotPanel.group.rotation.y = -0.20;

    const lutFloat = setGlassPanel(W, { kind: 'lut', w: 1.35, h: 0.84 });
    lutFloat.group.position.set(1.35, 2.74, -1.55);
    lutFloat.group.rotation.y = -0.28;
    scene.add(callPanel.group, shotPanel.group, lutFloat.group);

    const rainCount = 140;
    const rainGeo = new THREE.CylinderGeometry(0.0028, 0.0028, 0.46, 4);
    const rainMat = new THREE.MeshBasicMaterial({ color: '#b8d4e6', transparent: true, opacity: 0.22 });
    const rain = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rainCount; i++) {
      const rx = ((i * 73.1) % 100) / 100 - 0.5;
      const ry = ((i * 41.7) % 100) / 100;
      const rz = ((i * 29.3) % 100) / 100;
      dummy.position.set(rx * 10, 0.5 + ry * 4.5, -3.5 + rz * 5.8);
      dummy.rotation.set(0, 0, 0.11);
      dummy.updateMatrix();
      rain.setMatrixAt(i, dummy.matrix);
    }
    scene.add(rain);

    const mistGlow = sprite('#8cb6cc', 3.2, 0.24); mistGlow.mesh.position.set(0, 1.8, -2.5);
    scene.add(mistGlow.mesh);

    const cut = rig(cam, [
      { p: [1.35, 1.05, 5.95], t: [0.55, 1.44, -1.05], fov: 38 },
      { p: [-0.25, 1.32, 5.65], t: [0.62, 1.50, -0.95], fov: 30, ease: 3.0 },
      { p: [1.45, 1.44, 3.85], t: [1.55, 1.52, -0.95], fov: 24, ease: 2.9 },
    ], {
      ease: 2.9,
      orbit: true,
      drift: (s, P) => {
        // Restrained lateral dolly track (Hou Hsiao-hsien / Mark Lee Ping-bin) instead of sinusoidal bob
        P.x += Math.min(0.22, s.t * 0.012);
      },
    });

    const warmKey = new THREE.Color('#efd4b0'), coolKey = new THREE.Color('#c8e2f6');
    const warmFog = new THREE.Color('#201b22'), coolFog = new THREE.Color('#142232');
    const warmEmit = new THREE.Color('#ffd498'), coolEmit = new THREE.Color('#9cd0ea');
    let lastLutId = '';

    ensureLiveUI();
    const sh = shell(ctx, st, 'setcall', { scrimStrength: 0.44 });

    return {
      update(s) {
        cut(s);
        const lv = LIVE.setcall;
        const sg = LIVE.setgear;
        if (lv.panelDirty) {
          callPanel.redraw();
          shotPanel.redraw();
          lv.panelDirty = false;
        }
        if (sg.manual) {
          const lutObj = LUT_META.find((l) => l.id === sg.lut) || LUT_META[1];
          const k = lutObj.k;
          W.keyLight.color.copy(warmKey).lerp(coolKey, k);
          W.fogObj.color.copy(warmFog).lerp(coolFog, k);
          backLight.diffM.emissive.copy(warmEmit).lerp(coolEmit, k);
          backLight.volMat.color.copy(warmEmit).lerp(coolEmit, k);
          if (sg.lut !== lastLutId) {
            lastLutId = sg.lut;
            lutFloat.redraw();
          }
        }
        const callIn = s.k(1, 0.2, 1.6, E.out3);
        const shotIn = s.k(2, 0.1, 1.5, E.out3);
        callPanel.group.position.y = 1.52 + 0.12 * callIn + Math.sin(s.t * 1.1) * 0.026;
        shotPanel.group.position.y = 1.52 + 0.12 * shotIn + Math.cos(s.t * 1.1) * 0.026;
        lutFloat.group.position.y = 2.74 + Math.sin(s.t * 1.35) * 0.024;
        const autoClap = 1 - s.k(1, 2.5, 2.95, E.out3);
        const manRem = lv.clapUntil - performance.now();
        const manClap = manRem > 0 ? Math.sin(Math.min(1, manRem / 650) * Math.PI) : 0;
        camRig.clap(Math.max(autoClap, manClap));
        s.once('setcall_clap', s.at(1) >= 2.92, () => playCueFoley('clap', 0.72));
        s.once('setcall_shot', s.at(2) >= 0.25, () => playCueFoley('check', 0.48));
        rain.position.y = -((s.t * 3.0) % 1.4);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
