// Act 6: setgear — 器材點交與調色筆記（完整 3D 現場切燈示範：八角柔光體積光束 機身 WB 4600K → WB 3800K + 5600K 燈加 1/2 CTB × 雙器材箱 × ZV-E1 × LUT 面板）
import * as THREE from 'three';
import { stage, E, lerp } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { cinemaWorld, dampSlateFloor, createLocalEnvProbe, createPlanarReflector, attachPlanarReflection, createVolumetricMist, createVolumetricShaft, createRainSystem } from './lib/pbr-studio.js';
import {
  PAL, kraftPlinth, paperCinemaRig, paperLightStand, paperGearCrate, setGlassPanel, makeEnergyPillar,
} from './lib/vespa-setglass-kit.js';
import { LIVE, LUT_META, ensureLiveUI, syncAutoState, playCueFoley } from './lib/live-demo.js';

const S = byId('setgear');

export const setgear = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 30, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.36, threshold: 1.12, knee: 0.28, radius: 0.72, contrast: 1.08, saturation: 1.04, vignette: 0.24, grain: 0.006, ca: 0, halation: 0.20, lift: [0.012, 0.006, 0.014], gain: [1.07, 1.0, 0.91], warm: 0.30 },
    });
    const { scene, cam } = st; scene.add(cam);

    // Act 6: Warm Dusk 5200K shifting live into Cool Rainy Night 3800K
    const W = cinemaWorld(ctx, scene, {
      envPreset: 'studio', envI: 1.56,
      fog: '#1e1920', density: 0.024,
      keyColor: '#ffc880', keyIntensity: 3.5, keyPos: [-4.6, 5.6, 4.4],
      rimColor: '#6ad8f6', rimIntensity: 2.9, rimPos: [5.2, 3.6, -4.0],
      violetColor: '#ffb868', violetIntensity: 2.6, violetPos: [-2.0, 2.2, 0.8],
      hemiIntensity: 0.62,
      backdropOpts: { top: '#111322', mid: '#2c2232', bottom: '#3e2924', glowL: '#66381c', glowR: '#163046' },
    });

    const floor = dampSlateFloor({ size: 50, color: '#141720', wetness: 0.84 });
    scene.add(floor.mesh);

    // Subtle studio floor light grid line echoing real film set stage
    const rimRing = new THREE.Mesh(
      new THREE.RingGeometry(2.85, 2.88, 64),
      new THREE.MeshBasicMaterial({ color: '#7ea4c0', transparent: true, opacity: 0.18, side: THREE.DoubleSide })
    );
    rimRing.rotation.x = -Math.PI / 2;
    rimRing.position.y = 0.008;
    rimRing.userData.noShadow = true;
    scene.add(rimRing);

    // Octagonal COB softbox with live volumetric mist cone shifting 5200K -> 3800K!
    const lightStand = paperLightStand(W, { scale: 0.98, beamColor: '#ffdfb0' });
    lightStand.group.position.set(-2.38, 0, -0.38);
    lightStand.group.rotation.y = 0.24;
    scene.add(lightStand.group);

    // Sleek dark matte-slate studio gear riser so crate labels clear the bottom-left headline
    const riserH = 0.30;
    const riser = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, riserH, 0.92),
      new THREE.MeshStandardMaterial({ color: '#1b202a', roughness: 0.36, metalness: 0.32, envMapIntensity: 1.4 })
    );
    riser.position.set(-0.28, riserH / 2, -0.32);
    riser.castShadow = true;
    riser.receiveShadow = true;
    const riserRail = new THREE.Mesh(
      new THREE.BoxGeometry(2.57, 0.022, 0.025),
      new THREE.MeshStandardMaterial({ color: '#c8d2de', roughness: 0.22, metalness: 0.92, envMapIntensity: 1.8 })
    );
    riserRail.position.set(-0.28, riserH - 0.012, 0.145);
    scene.add(riser, riserRail);

    const crateCCU = paperGearCrate(W, { accent: PAL.amber, label: '文大免費借用' });
    crateCCU.group.position.set(-0.95, riserH, -0.32);
    crateCCU.group.rotation.y = 0.26;
    scene.add(crateCCU.group);

    const crateSelf = paperGearCrate(W, { accent: PAL.emerald, label: '自備 ZV-E1' });
    crateSelf.group.position.set(0.38, riserH, -0.26);
    crateSelf.group.rotation.y = -0.22;
    scene.add(crateSelf.group);

    // Amber pulsing alert ring hovering above the unchecked Zoom F6 / C-Stand / VND crate
    const alertMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffaa38'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const alertRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 10, 40), alertMat);
    alertRing.rotation.x = Math.PI / 2;
    alertRing.position.set(-0.95, riserH + 0.44, -0.32);
    alertRing.userData.noShadow = true;
    scene.add(alertRing);

    // 3D Holographic NP-FZ100 Battery & V90 Card Remaining-Time Energy Pillars rising in Beat 1!
    const batPillar = makeEnergyPillar({ accent: '#3df28e', title: 'NP-FZ100 × 4', value: '約錄 5h 20m', pct: 0.84, h: 0.78 });
    batPillar.group.position.set(2.15, 0.0, -0.18);
    batPillar.group.rotation.y = -0.22;
    const sdPillar = makeEnergyPillar({ accent: '#5cd8ee', title: 'V90 128GB × 2', value: '剩餘 196 GB', pct: 0.76, h: 1.08 });
    sdPillar.group.position.set(3.05, 0.0, -0.42);
    sdPillar.group.rotation.y = -0.34;
    scene.add(batPillar.group, sdPillar.group);

    const plinth = kraftPlinth(W, { r: 1.05, h: 0.2, accent: PAL.amber });
    plinth.group.position.set(1.68, 0, -0.15);
    scene.add(plinth.group);
    const camRig = paperCinemaRig(W, { scale: 1.04, showAudioTray: true });
    camRig.group.position.set(1.62, plinth.topY, -0.15);
    camRig.group.rotation.y = -0.68;
    scene.add(camRig.group);

    const gearPanel = setGlassPanel(W, { kind: 'gear', w: 2.15, h: 1.34 });
    gearPanel.group.position.set(-0.35, 1.78, -1.25);
    gearPanel.group.rotation.y = 0.1;
    const lutPanel = setGlassPanel(W, { kind: 'lut', w: 2.08, h: 1.3 });
    lutPanel.group.position.set(0.18, 1.78, -1.15);
    lutPanel.group.rotation.y = -0.1;
    scene.add(gearPanel.group, lutPanel.group);

    const warmKey = new THREE.Color('#ebd2b4'), coolKey = new THREE.Color('#9ec4e2');
    const warmAccent = new THREE.Color('#e2b682'), coolAccent = new THREE.Color('#6ab4dc');
    const warmFog = new THREE.Color('#19161e'), coolFog = new THREE.Color('#101b28');
    const warmEmit = new THREE.Color('#f2d4a8'), coolEmit = new THREE.Color('#86c8ee');

    let curLutK = 0;
    // Beat 2 pulled wide so softbox + live volumetric 3800K beam + crates + ZV-E1 + LUT card ALL share the frame!
    const cut = rig(cam, [
      { p: [0.18, 1.36, 5.75], t: [0.15, 1.00, -0.35], fov: 35 },
      { p: [0.28, 1.38, 5.95], t: [0.22, 1.04, -0.32], fov: 35, ease: 2.7 },
      { p: [-0.28, 1.52, 6.45], t: [0.05, 1.06, -0.52], fov: 36, ease: 2.8 },
    ], {
      ease: 2.7,
      orbit: true,
      drift: (s, P, T, state) => {
        const b2 = s.k(2, 0, 2.8, E.io2);
        P.x += Math.sin(s.t * 0.18) * 0.06 * (1 - b2);
        P.z -= 0.18 * b2 * curLutK;
        state.fov = lerp(state.fov, 32.5, b2 * curLutK);
      },
    });

    ensureLiveUI();
    const refl = createPlanarReflector(ctx, scene, cam, { y: 0.01, hide: [floor.mesh, rimRing] });
    attachPlanarReflection(floor.mat, refl, { strength: 0.60, distort: 0.018, fresnelPow: 2.3, roughnessWeight: 0.68 });
    st.beforeRender = () => refl.update();
    const probe = createLocalEnvProbe(ctx, scene, { pos: [0.15, 1.25, 0.25] });
    let lastProbeLut = '';
    const mist = createVolumetricMist(scene, { layers: 4, width: 16, height: 5.0, zStart: -2.2, zStep: -1.7, yCenter: 1.9, color1: '#ffb870', color2: '#c8926a', opacity: 0.20 });
    const backShaft = createVolumetricShaft({ width: 2.8, height: 7.4, pos: [-1.8, 3.2, -2.0], rot: [0, 0, -0.36], color: '#ffcf92', opacity: 0.14 });
    scene.add(backShaft.mesh);
    const rain = createRainSystem(scene, { count: 260, splashes: 38, area: [12, 5.6, 8.0], floorY: 0.018, color: '#bfe6ff', slant: 0.14 });
    const mistWarm1 = new THREE.Color('#ffb870'), mistCool1 = new THREE.Color('#429ec8');
    const mistWarm2 = new THREE.Color('#c8926a'), mistCool2 = new THREE.Color('#7cd8f4');
    const sh = shell(ctx, st, 'setgear', { scrimStrength: 0.44 });

    return {
      update(s) {
        const lv = LIVE.setgear;
        const autoLutK = s.k(2, 0.3, 2.8, E.io3);
        if (!lv.manual) {
          const autoLutId = autoLutK > 0.45 ? 'rain' : 'dusk';
          if (syncAutoState('setgear', { lut: autoLutId })) {
            lv.panelDirty = true;
            if (autoLutId === 'rain') s.once('gear_lut_rain', true, () => playCueFoley('lut', 0.62));
          }
        }
        const lutObj = LUT_META.find((l) => l.id === lv.lut) || LUT_META[0];
        const lutK = lv.manual ? lutObj.k : autoLutK;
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
        s.once('gear_chk1', autoCheck >= 0.35, () => playCueFoley('check', 0.44));
        s.once('gear_chk2', autoCheck >= 0.85, () => playCueFoley('check', 0.48));
        crateSelf.cells.forEach((c, i) => {
          const item = lv.gear[4 + i];
          const pop = lv.manual ? (item && item.checked ? 1 : 0) : Math.max(0, Math.min(1, autoCheck * 4 - i));
          c.position.y = 0.42 + pop * 0.12 + Math.sin(s.t * 2 + i) * 0.014;
        });

        // Cross-scene clapperboard reactivity when triggered from SetGlass Console
        const manClapRem = LIVE.setcall.clapUntil - performance.now();
        camRig.clap(manClapRem > 0 ? Math.sin(Math.min(1, manClapRem / 650) * Math.PI) : 0);

        gearPanel.group.visible = lutK < 0.92;
        gearPanel.mat.opacity = lerp(0.96, 0.0, lutK);
        lutPanel.group.visible = lutK > 0.05;
        lutPanel.mat.opacity = lerp(0.0, 0.96, lutK);
        lutPanel.group.position.y = 1.78 + Math.sin(s.t * 1.2) * 0.024;
        // Air-drop crates settle into place on Beat 0 + pulsing amber warning ring over unchecked gear
        const dropK = s.k(0, 0.1, 1.3, E.out3);
        crateCCU.group.position.y = riserH + (1 - dropK) * 1.15;
        crateSelf.group.position.y = riserH + (1 - s.k(0, 0.25, 1.5, E.out3)) * 1.15;
        alertRing.position.y = riserH + 0.48 + Math.sin(s.t * 4.2) * 0.06;
        alertMat.opacity = (0.45 + 0.45 * Math.sin(s.t * 5.0)) * (1 - lutK * 0.65);

        // Energy pillars rise on Beat 1 showing ZV-E1 battery & V90 remaining time
        const pilK = s.k(1, 0.3, 1.8, E.out3);
        const pilK2 = s.k(1, 0.5, 2.0, E.out3);
        if (pilK > 0.01) {
          batPillar.group.position.y = 0;
          batPillar.group.scale.set(1, Math.max(0.001, pilK), 1);
          sdPillar.group.position.y = 0;
          sdPillar.group.scale.set(1, Math.max(0.001, pilK2), 1);
        } else {
          batPillar.group.position.y = -2.5;
          batPillar.group.scale.setScalar(0.0001);
          sdPillar.group.position.y = -2.5;
          sdPillar.group.scale.setScalar(0.0001);
        }

        // Live Cinema DI grading + SHOWSTOPPER full-screen S-Log3 ↔ Cool Rainy Night laser wipe on Beat 2!
        st.look.warm = lerp(0.30, 0.0, lutK);
        st.look.lift = [lerp(0.012, 0.0, lutK), lerp(0.006, 0.016, lutK), lerp(0.014, 0.032, lutK)];
        st.look.gain = [lerp(1.07, 0.93, lutK), lerp(1.0, 1.02, lutK), lerp(0.91, 1.08, lutK)];
        if (!lv.manual && s.at(2) > 0) {
          const wipeT = s.k(2, 0.35, 4.4, E.io2);
          st.look.split = wipeT < 0.985 ? lerp(0.94, 0.02, wipeT) : -1;
        } else {
          st.look.split = -1;
        }
        mist.mat.uniforms.uColor1.value.copy(mistWarm1).lerp(mistCool1, lutK);
        mist.mat.uniforms.uColor2.value.copy(mistWarm2).lerp(mistCool2, lutK);
        mist.update(s.t);
        backShaft.mat.uniforms.uColor.value.copy(warmEmit).lerp(coolEmit, lutK);
        backShaft.update(s.t);
        const rSmooth = Math.max(0, Math.min(1, (lutK - 0.35) / 0.55));
        const rainAmt = rSmooth * rSmooth * (3 - 2 * rSmooth);
        rain.update(s.t, rainAmt);
        refl.setRain(s.t, rainAmt);
        if (s.t > 0.25 && lastProbeLut !== lv.lut) {
          lastProbeLut = lv.lut;
          probe.requestBake([camRig.group]);
        }
        probe.step();
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
