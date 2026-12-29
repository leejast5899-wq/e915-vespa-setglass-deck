// Act 5: setcall — 霧雨中的通告與分鏡（文化大學大仁館宮殿式拱廊雨夜 × 細長景深雨絲 × 三層 VisionOS 空間毛玻璃無裁切）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite, canvasTex, rrect, font } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor, createLocalEnvProbe, createPlanarReflector, attachPlanarReflection, createVolumetricMist, createVolumetricShaft, createRainSystem } from './lib/pbr-studio.js';
import { PAL, kraftPlinth, paperCinemaRig, paperLightStand, setGlassPanel } from './lib/vespa-setglass-kit.js';
import { LIVE, LUT_META, ensureLiveUI, playCueFoley } from './lib/live-demo.js';

const S = byId('setcall');

function buildDaRenColonnade() {
  const g = new THREE.Group();
  const stoneM = new THREE.MeshStandardMaterial({ color: '#3b4658', metalness: 0.18, roughness: 0.32, envMapIntensity: 1.45 });
  const trimM = new THREE.MeshStandardMaterial({ color: '#242b36', metalness: 0.18, roughness: 0.42, envMapIntensity: 1.3 });
  const redWoodM = new THREE.MeshStandardMaterial({ color: '#56292c', metalness: 0.18, roughness: 0.24, envMapIntensity: 1.5 });
  const roofM = new THREE.MeshStandardMaterial({ color: '#1b2230', metalness: 0.42, roughness: 0.34, envMapIntensity: 1.4 });
  const warmSconceM = new THREE.MeshStandardMaterial({ color: '#ffe6c0', emissive: '#ffae58', emissiveIntensity: 2.1 });

  // Stone colonnade pillars with molded pedestals, bracket capitals & subtle warm sconces
  for (let i = -3; i <= 3; i++) {
    const x = i * 2.1;
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.24, 6), trimM);
    pedBase.position.set(x, 0.12, -4.4);
    const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.14, 6), stoneM);
    pedCap.position.set(x, 0.31, -4.4);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 3.15, 22), stoneM);
    col.position.set(x, 1.97, -4.4);
    // Traditional Chinese dougong-inspired bracket capital
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.58), redWoodM);
    cap1.position.set(x, 3.55, -4.4);
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.68), redWoodM);
    cap2.position.set(x, 3.7, -4.4);
    g.add(pedBase, pedCap, col, cap1, cap2);

    if (Math.abs(i) === 1 || Math.abs(i) === 3) {
      const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.08), warmSconceM);
      sconce.position.set(x, 2.35, -4.16);
      g.add(sconce);
    }
    // Hanging warm Chinese palace lanterns suspended beneath the deep corridor eaves
    if (i === -2 || i === 0 || i === 2) {
      const lx = x + 1.05;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 6), trimM);
      cord.position.set(lx, 3.68, -3.55);
      const lCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.06, 8), redWoodM);
      lCap.position.set(lx, 3.44, -3.55);
      const lBody = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), warmSconceM);
      lBody.scale.set(1, 1.25, 1);
      lBody.position.set(lx, 3.24, -3.55);
      const lGlow = sprite('#ffb868', 0.85, 0.38);
      lGlow.mesh.position.set(lx, 3.24, -3.55);
      g.add(cord, lCap, lBody, lGlow.mesh);
    }
  }
  // Wet stone courtyard threshold step running along the colonnade
  const step = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.12, 0.85), stoneM);
  step.position.set(0, 0.06, -3.85);
  g.add(step);

  // Timber architrave beam & deep palace-style sweeping tile roof eaves
  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.28, 0.85), redWoodM);
  beam.position.set(0, 3.88, -4.4);
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.18, 1.85), trimM);
  soffit.position.set(0, 4.08, -4.25);
  const eaveTrim = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.14, 0.18), roofM);
  eaveTrim.position.set(0, 4.02, -3.3);
  const roofSlope = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.26, 2.6), roofM);
  roofSlope.position.set(0, 4.6, -4.55);
  roofSlope.rotation.x = 0.42;
  g.add(beam, soffit, eaveTrim, roofSlope);

  // Subtle rear corridor wall with warm recessed arcade windows for real architectural depth
  const backWallTex = canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#18202c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = 36 + i * 124;
      const wg = ctx.createLinearGradient(0, 62, 0, 198);
      wg.addColorStop(0, 'rgba(255, 204, 138, 0.26)');
      wg.addColorStop(1, 'rgba(180, 118, 62, 0.08)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(x + 28, 92, 28, Math.PI, 0, false);
      ctx.lineTo(x + 56, 198);
      ctx.lineTo(x, 198);
      ctx.closePath();
      ctx.fill();
    }
  }, { srgb: true });
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 4.8),
    new THREE.MeshBasicMaterial({ map: backWallTex, transparent: true, opacity: 0.72 })
  );
  backWall.position.set(0, 2.2, -6.8);
  backWall.userData.noShadow = true;
  g.add(backWall);

  return g;
}

export const setcall = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 30, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.34, threshold: 1.12, knee: 0.28, radius: 0.72, contrast: 1.09, saturation: 1.04, vignette: 0.24, grain: 0.006, ca: 0, halation: 0.18, lift: [0.004, 0.016, 0.028], gain: [0.95, 1.02, 1.07] },
    });
    const { scene, cam } = st; scene.add(cam);

    // Act 5: Yangmingshan 07:30 misty blue-grey rainy morning
    const W = cinemaWorld(ctx, scene, {
      envPreset: 'mist', envI: 1.56,
      fog: '#142232', density: 0.028,
      keyColor: '#d0e6f8', keyIntensity: 3.1, keyPos: [4.2, 6.2, 4.5],
      rimColor: '#6ad8f4', rimIntensity: 3.2, rimPos: [-4.8, 3.8, -4.0],
      violetColor: '#ffc280', violetIntensity: 1.8, violetPos: [-3.2, 2.4, -2.6],
      hemiIntensity: 0.62,
      backdropOpts: { top: '#0c1828', mid: '#1d344a', bottom: '#283f50', glowL: '#3a342c', glowR: '#1a445c' },
    });

    const ground = dampSlateFloor({ size: 54, color: '#18212d', wetness: 0.92 });
    scene.add(ground.mesh);

    const hall = buildDaRenColonnade();
    scene.add(hall);

    // Dirty foreground stone pillar silhouette on far-left edge for cinematic depth framing
    const fgColM = new THREE.MeshStandardMaterial({ color: '#161d28', metalness: 0.02, roughness: 0.92 });
    const fgCol = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.0, 16), fgColM);
    fgCol.position.set(-3.85, 2.0, 1.45);
    scene.add(fgCol);

    // Background octagonal COB LED softbox cutting warm-golden tungsten beam through rain mist
    const backLight = paperLightStand(W, { scale: 1.0, beamColor: '#ffd498' });
    backLight.group.position.set(-4.35, 0, -2.45);
    backLight.group.rotation.y = -0.18;
    scene.add(backLight.group);

    const plinth = kraftPlinth(W, { r: 1.62, h: 0.22, accent: PAL.cyan });
    plinth.group.position.set(0.18, 0.1, 0.56);
    scene.add(plinth.group);

    // Foreground ZV-E1 cinema camera + Audio Tray + 4 Emerald-Bar Batteries + Acrylic Slate (clearly visible above headline!)
    const camRig = paperCinemaRig(W, { scale: 1.12, showAudioTray: true });
    camRig.group.position.set(0.22, plinth.topY + 0.1, 0.52);
    camRig.group.rotation.y = -0.32;
    scene.add(camRig.group);
    const camRim = new THREE.PointLight('#a6cde4', 0.72, 3.8, 1.8);
    camRim.position.set(0.32, plinth.topY + 1.15, -0.28);
    scene.add(camRim);

    // Three layered Apple VisionOS spatial frosted glass cards — ALL 100% separated inside letterbox safe zone!
    const callPanel = setGlassPanel(W, { kind: 'callsheet', w: 1.94, h: 1.22 });
    callPanel.group.position.set(-1.18, 1.78, -0.95);
    callPanel.group.rotation.y = 0.18;

    const shotPanel = setGlassPanel(W, { kind: 'shotlist', w: 1.94, h: 1.22 });
    shotPanel.group.position.set(1.06, 1.78, -0.95);
    shotPanel.group.rotation.y = -0.18;

    const lutFloat = setGlassPanel(W, { kind: 'lut', w: 1.18, h: 0.74 });
    lutFloat.group.position.set(1.68, 2.80, -1.78);
    lutFloat.group.rotation.y = -0.24;
    scene.add(callPanel.group, shotPanel.group, lutFloat.group);

    // 5 floating 3D Crew Check-in Holo-Badges flipping in when the clapperboard snaps!
    const CREW = [
      ['林予安', '導演', true],
      ['陳柏翰', 'DP 攝影', true],
      ['張庭瑜', '燈光', true],
      ['許家瑋', '收音', true],
      ['吳品萱', 'DIT', false],
    ];
    const crewCards = CREW.map(([name, role, arrived], i) => {
      const tex = canvasTex(440, 192, (g, w, h) => {
        g.save(); g.scale(2, 2); w /= 2; h /= 2;
        g.clearRect(0, 0, w, h);
        g.fillStyle = arrived ? 'rgba(14, 34, 46, 0.90)' : 'rgba(42, 30, 16, 0.90)';
        rrect(g, 4, 4, w - 8, h - 8, 20); g.fill();
        g.strokeStyle = arrived ? '#3df28e' : '#ffad42'; g.lineWidth = 3; g.stroke();
        g.fillStyle = arrived ? '#3df28e' : '#ffad42';
        g.beginPath(); g.arc(28, h / 2, 8, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.font = font(700, 26, 'sans'); g.textBaseline = 'middle'; g.fillText(name, 48, 36);
        g.fillStyle = arrived ? '#9ee6ff' : '#ffd28a'; g.font = font(500, 19, 'sans'); g.fillText(arrived ? `${role} · 已到` : `${role} · 未報到`, 48, 68);
        g.restore();
      }, { srgb: true });
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.66, 0.29),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
      );
      const CREW_X = [-2.06, -1.36, -0.66, 1.12, 1.82];
      mesh.position.set(CREW_X[i], 0.98, -0.58);
      mesh.scale.setScalar(0.90);
      mesh.userData.noShadow = true;
      scene.add(mesh);
      return mesh;
    });

    // Upgraded instanced cinema rain + ground splash rings + Yangmingshan volumetric fog & skylight shafts
    const rain = createRainSystem(scene, { count: 320, splashes: 48, area: [13, 5.8, 8.6], floorY: 0.018, color: '#d0e8ff', slant: 0.15 });
    const mist = createVolumetricMist(scene, { layers: 5, width: 18, height: 5.8, zStart: -2.0, zStep: -1.8, yCenter: 2.2, color1: '#6e90b0', color2: '#a8cbe4', opacity: 0.28 });
    const shaftA = createVolumetricShaft({ width: 2.6, height: 7.4, pos: [-2.4, 3.3, -2.5], rot: [0, 0, -0.32], color: '#d8eeff', opacity: 0.15 });
    const shaftB = createVolumetricShaft({ width: 2.4, height: 7.4, pos: [2.2, 3.3, -2.9], rot: [0, 0, -0.28], color: '#ffd8a8', opacity: 0.12 });
    scene.add(shaftA.mesh, shaftB.mesh);

    const mistGlow = sprite('#8cb6cc', 3.4, 0.22); mistGlow.mesh.position.set(0, 1.8, -2.5);
    scene.add(mistGlow.mesh);

    // Pulled back slightly so lutFloat (top), slate (bottom), ZV-E1 & BOTH cards breathe cleanly!
    const cut = rig(cam, [
      { p: [0.95, 1.32, 6.55], t: [0.22, 1.52, -0.95], fov: 40 },
      { p: [-0.22, 1.46, 6.45], t: [0.18, 1.56, -0.92], fov: 37, ease: 3.0 },
      { p: [0.68, 1.56, 6.05], t: [0.42, 1.52, -0.95], fov: 36, ease: 2.9 },
    ], {
      ease: 2.9,
      orbit: true,
      drift: (s, P) => {
        P.x += Math.min(0.18, s.t * 0.01);
      },
    });

    const warmKey = new THREE.Color('#efd4b0'), coolKey = new THREE.Color('#c8e2f6');
    const warmFog = new THREE.Color('#201b22'), coolFog = new THREE.Color('#142232');
    const warmEmit = new THREE.Color('#ffd498'), coolEmit = new THREE.Color('#9cd0ea');
    let lastLutId = '';

    ensureLiveUI();
    const refl = createPlanarReflector(ctx, scene, cam, { y: 0.01, hide: [ground.mesh] });
    attachPlanarReflection(ground.mat, refl, { strength: 0.56, distort: 0.022, fresnelPow: 2.4, roughnessWeight: 0.70 });
    st.beforeRender = () => refl.update();
    const probe = createLocalEnvProbe(ctx, scene, { pos: [0.22, 1.15, 0.52] });
    let lastProbeLut = '';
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
        } else {
          // One-Take Day 1 Time-Lapse across S1 Overcast (Beat 0) → S2 Golden Sunset (Beat 1) → S3 Pouring Rainstorm (Beat 2)!
          const duskK = s.k(1, 0.2, 2.8, E.io2) * (1 - s.k(2, 0.0, 2.0, E.io2));
          const stormK = s.k(2, 0.0, 2.0, E.io2);
          W.keyLight.color.set('#d0e6f8').lerp(new THREE.Color('#ffba6e'), duskK).lerp(new THREE.Color('#9ec4e2'), stormK);
          W.fogObj.color.set('#223042').lerp(new THREE.Color('#2b1e22'), duskK).lerp(new THREE.Color('#0e1c2e'), stormK);
          backLight.diffM.emissive.set('#d8ecff').lerp(new THREE.Color('#ffc478'), duskK).lerp(new THREE.Color('#7cd0ff'), stormK);
          backLight.volMat.color.copy(backLight.diffM.emissive);
          st.look.warm = 0.28 * duskK;
          st.look.lift = [0.004 + 0.012 * duskK - 0.004 * stormK, 0.016 - 0.008 * duskK, 0.028 - 0.014 * duskK + 0.006 * stormK];
          st.look.gain = [0.95 + 0.12 * duskK, 1.02 - 0.02 * duskK, 1.07 - 0.16 * duskK];
        }
        // Flip 5 crew check-in badges sequentially after clapperboard snaps
        crewCards.forEach((cm, i) => {
          const ck = s.k(1, 0.4 + i * 0.28, 1.15 + i * 0.28, E.out3);
          if (ck > 0.02) {
            cm.scale.setScalar(0.90);
            cm.rotation.x = (1 - ck) * Math.PI * 0.5;
            cm.position.y = 0.98 + Math.sin(s.t * 1.4 + i) * 0.014;
            cm.material.opacity = ck;
          } else {
            cm.scale.setScalar(0.0001);
            cm.position.y = -2.5;
            cm.material.opacity = 0;
          }
        });
        const rainIntensity = sg.manual ? 0.85 : (0.28 + 0.72 * s.k(2, 0.0, 2.0, E.io2) - 0.20 * s.k(1, 0.2, 2.4, E.io2) * (1 - s.k(2, 0.0, 2.0, E.io2)));
        const callIn = s.k(1, 0.2, 1.6, E.out3);
        const shotIn = s.k(2, 0.1, 1.5, E.out3);
        callPanel.group.position.y = 1.78 + 0.06 * callIn + Math.sin(s.t * 1.1) * 0.022;
        shotPanel.group.position.y = 1.78 + 0.06 * shotIn + Math.cos(s.t * 1.1) * 0.022;
        lutFloat.group.position.y = 2.80 + Math.sin(s.t * 1.35) * 0.02;
        const autoClap = 1 - s.k(1, 2.5, 2.95, E.out3);
        const manRem = lv.clapUntil - performance.now();
        const manClap = manRem > 0 ? Math.sin(Math.min(1, manRem / 650) * Math.PI) : 0;
        camRig.clap(Math.max(autoClap, manClap));
        s.once('setcall_clap', s.at(1) >= 2.92, () => playCueFoley('clap', 0.72));
        s.once('setcall_shot', s.at(2) >= 0.25, () => playCueFoley('check', 0.48));
        rain.update(s.t, rainIntensity);
        refl.setRain(s.t, rainIntensity);
        mist.update(s.t);
        shaftA.update(s.t);
        shaftB.update(s.t);
        const effLut = sg.manual ? sg.lut : 'init';
        if (s.t > 0.25 && lastProbeLut !== effLut) {
          lastProbeLut = effLut;
          probe.requestBake([camRig.group]);
        }
        probe.step();
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
