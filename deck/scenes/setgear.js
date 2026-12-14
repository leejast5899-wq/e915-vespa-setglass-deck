// Act 6: setgear — 器材點交與調色筆記（八角柔光體積光束 5200K → 3800K 冷藍雨夜實時變燈 × 翠綠滿電 NP-FZ100 × VisionOS 調色卡）
import * as THREE from 'three';
import { stage, E, lerp } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { cinemaWorld, dampSlateFloor } from './lib/pbr-studio.js';
import {
  PAL, kraftPlinth, paperCinemaRig, paperLightStand, paperGearCrate, setGlassPanel,
} from './lib/vespa-setglass-kit.js';
import { LIVE, LUT_META, ensureLiveUI } from './lib/live-demo.js';

const S = byId('setgear');

export const setgear = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 28, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.26, threshold: 1.2, contrast: 1.03, saturation: 0.94, vignette: 0.28, grain: 0.024, ca: 0.0008, halation: 0.12 },
    });
    const { scene, cam } = st; scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'studio', envI: 1.48,
      fog: '#151320', density: 0.028,
      keyColor: '#ffbe76', keyIntensity: 3.3, keyPos: [-4.6, 5.6, 4.4],
      rimColor: '#56dcff', rimIntensity: 2.8, rimPos: [5.2, 3.6, -4.0],
      violetColor: '#ffb060', violetIntensity: 2.4, violetPos: [-2.0, 2.2, 0.8],
      backdropOpts: { top: '#0c1020', mid: '#211c32', bottom: '#2d2022', glowL: '#4a2816', glowR: '#12293e' },
    });

    const floor = dampSlateFloor({ size: 48, color: '#13151e', wetness: 0.84 });
    scene.add(floor.mesh);

    // Octagonal COB softbox with live volumetric mist cone shifting 5200K -> 3800K!
    const lightStand = paperLightStand(W, { scale: 1.04, beamColor: '#ffdfb0' });
    lightStand.group.position.set(-2.15, 0, -0.35);
    lightStand.group.rotation.y = 0.25;
    scene.add(lightStand.group);

    const crateCCU = paperGearCrate(W, { accent: PAL.amber, label: '文大免費借用' });
    crateCCU.group.position.set(-1.25, 0, 0.65);
    crateCCU.group.rotation.y = 0.28;
    scene.add(crateCCU.group);

    const crateSelf = paperGearCrate(W, { accent: PAL.emerald, label: '自備 ZV-E1' });
    crateSelf.group.position.set(0.95, 0, 0.65);
    crateSelf.group.rotation.y = -0.28;
    scene.add(crateSelf.group);

    const plinth = kraftPlinth(W, { r: 1.08, h: 0.20, accent: PAL.amber });
    plinth.group.position.set(1.65, 0, -0.55);
    scene.add(plinth.group);
    const camRig = paperCinemaRig(W, { scale: 1.08, showAudioTray: true });
    camRig.group.position.set(1.55, plinth.topY, -0.55);
    camRig.group.rotation.y = -0.75;
    scene.add(camRig.group);

    const gearPanel = setGlassPanel(W, { kind: 'gear', w: 2.35, h: 1.46 });
    gearPanel.group.position.set(-0.3, 1.56, -1.25);
    gearPanel.group.rotation.y = 0.08;
    const lutPanel = setGlassPanel(W, { kind: 'lut', w: 2.28, h: 1.42 });
    lutPanel.group.position.set(0.35, 1.56, -0.95);
    lutPanel.group.rotation.y = -0.1;
    scene.add(gearPanel.group, lutPanel.group);

    const warmKey = new THREE.Color('#ebd2b4'), coolKey = new THREE.Color('#acc4d8');
    const warmAccent = new THREE.Color('#d8b48e'), coolAccent = new THREE.Color('#8eb4c8');
    const warmFog = new THREE.Color('#17161e'), coolFog = new THREE.Color('#121a24');
    const warmEmit = new THREE.Color('#eed8b8'), coolEmit = new THREE.Color('#a4c4d8');

    let curLutK = 0;
    const cut = rig(cam, [
      { p: [0.25, 1.32, 5.25], t: [0.52, 1.04, -0.25], fov: 32 },
      { p: [0.35, 1.34, 5.45], t: [1.15, 1.22, -0.45], fov: 32, ease: 2.7 },
      { p: [-0.25, 1.48, 4.65], t: [0.78, 1.54, -0.95], fov: 26, ease: 2.8 },
    ], {
      ease: 2.7,
      orbit: true,
      drift: (s, P, T, state) => {
        const b2 = s.k(2, 0, 2.8, E.io2);
        P.x += Math.sin(s.t * 0.18) * 0.06 * (1 - b2);
        P.z -= 0.22 * b2 * curLutK;
        state.fov = lerp(state.fov, 23.5, b2 * curLutK);
      },
    });

    ensureLiveUI();
    const sh = shell(ctx, st, 'setgear', { scrimStrength: 0.44 });

    return {
      update(s) {
        const lv = LIVE.setgear;
        const lutObj = LUT_META.find((l) => l.id === lv.lut) || LUT_META[0];
        const lutK = lv.manual ? lutObj.k : s.k(2, 0.3, 2.8, E.io3);
        curLutK = lutK;
        cut(s);
        if (lv.panelDirty) {
          gearPanel.redraw();
          lutPanel.redraw();
          lv.panelDirty = false;
        }
        W.keyLight.color.copy(warmKey).lerp(coolKey, lutK);
        W.accentLight.color.copy(warmAccent).lerp(coolAccent, lutK);
        W.fogObj.color.copy(warmFog).lerp(coolFog, lutK);
        lightStand.diffM.emissive.copy(warmEmit).lerp(coolEmit, lutK);
        lightStand.volMat.color.copy(warmEmit).lerp(coolEmit, lutK);
        lutPanel.edgeBarM.color.copy(warmAccent).lerp(coolAccent, lutK);
        lutPanel.edgeBarM.emissive.copy(warmAccent).lerp(coolAccent, lutK);

        const autoCheck = s.k(1, 0.5, 4.5, E.lin);
        crateSelf.cells.forEach((c, i) => {
          const item = lv.gear[4 + i];
          const pop = lv.manual ? (item && item.checked ? 1 : 0) : Math.max(0, Math.min(1, autoCheck * 4 - i));
          c.position.y = 0.42 + pop * 0.12 + Math.sin(s.t * 2 + i) * 0.014;
        });

        gearPanel.group.visible = lutK < 0.92;
        gearPanel.mat.opacity = lerp(0.96, 0.0, lutK);
        lutPanel.group.visible = lutK > 0.05;
        lutPanel.mat.opacity = lerp(0.0, 0.96, lutK);
        lutPanel.group.position.y = 1.56 + Math.sin(s.t * 1.2) * 0.028;
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
