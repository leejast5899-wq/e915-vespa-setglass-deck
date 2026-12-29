// Act 3: vespacustom — 驕傲烤漆與硬派改裝（1:1 Blender Vespa 黃金 3/4 微距：完整 6 色球＋動態卡鉗／排氣標註）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor, createLocalEnvProbe, createPlanarReflector, attachPlanarReflection, createVolumetricMist, createVolumetricShaft } from './lib/pbr-studio.js';
import { PAL, PRIDE_SWATCH_KEYS, kraftPlinth, paperVespa, vespaConfiguratorHUD } from './lib/vespa-setglass-kit.js';
import { LIVE, CALIPER_META, SHOCK_META, EXHAUST_META, ensureLiveUI, syncAutoState, playCueFoley } from './lib/live-demo.js';

const S = byId('vespacustom');

export const vespacustom = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 28, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.07, bloom: 0.62, threshold: 0.86, knee: 0.55, radius: 0.92, contrast: 1.05, saturation: 1.08, vignette: 0.26, grain: 0.02, ca: 0.0015, halation: 0.48, lift: [0.016, 0.004, 0.026], gain: [1.02, 1.0, 1.06] },
    });
    const { scene, cam } = st; scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'neon', envI: 1.72,
      fog: '#0d0919', density: 0.025,
      keyColor: '#ffbe7a', keyIntensity: 3.5, keyPos: [4.6, 5.8, 4.6],
      rimColor: '#56dcff', rimIntensity: 3.6, rimPos: [-5.2, 3.2, -3.8],
      violetColor: '#f0549e', violetIntensity: 2.8, violetPos: [-2.4, 1.5, 2.2],
      hemiIntensity: 0.62,
      backdropOpts: { top: '#070512', mid: '#1b102d', bottom: '#241326', glowL: '#4a1834', glowR: '#122944' },
    });

    const floor = dampSlateFloor({ size: 46, color: '#0f1119', wetness: 0.86 });
    scene.add(floor.mesh);

    const plinth = kraftPlinth(W, { r: 1.75, h: 0.24, accent: PAL.neonPink });
    scene.add(plinth.group);

    // 1:1 Blender Vespa facing slightly front-left (+Z side shows Brembo caliper, gold wave disc, Öhlins shock & exhaust!)
    const vespa = paperVespa(W, {
      paint: 'rainbow', variant: 'sprint', caliper: PAL.bremboRed, shock: PAL.ohlinsGold, exhaust: 'titanium', showFlag: true, underglow: true, headBeam: true, scale: 1.22,
    });
    vespa.group.position.set(-0.28, plinth.topY, 0);
    vespa.group.rotation.y = 0.16;
    scene.add(vespa.group);

    const anchors = vespa.getAnchors ? vespa.getAnchors() : { caliper: [-0.78, 0.30, 0.08], exhaust: [0.68, 0.33, 0.24] };
    const calWorld = [
      vespa.group.position.x + anchors.caliper[0],
      plinth.topY + anchors.caliper[1],
      vespa.group.position.z + anchors.caliper[2],
    ];
    const exhWorld = [
      vespa.group.position.x + anchors.exhaust[0],
      plinth.topY + anchors.exhaust[1],
      vespa.group.position.z + anchors.exhaust[2],
    ];

    // Floating 6-orb paint pill cleanly BELOW top letterbox + live-updating caliper/exhaust callouts inside safe frame!
    const hud = vespaConfiguratorHUD({
      orbPos: [-0.30, 1.84, -0.58],
      orbSpread: 0.30,
      callouts: true,
      caliperAnchor: calWorld,
      exhaustAnchor: exhWorld,
    });
    hud.pillG.scale.setScalar(0.84);
    scene.add(hud.group);

    const gPink = sprite('#b87898', 2.2, 0.22); gPink.mesh.position.set(-2.3, 1.2, -1.1);
    const gCyan = sprite('#8cb8cc', 2.2, 0.22); gCyan.mesh.position.set(2.3, 1.1, -0.9);
    scene.add(gPink.mesh, gCyan.mesh);

    const mist = createVolumetricMist(scene, { layers: 4, width: 16, height: 4.8, zStart: -2.0, zStep: -1.6, yCenter: 1.8, color1: '#ff64aa', color2: '#4ad4ff', opacity: 0.20 });
    const beamP = createVolumetricShaft({ width: 2.4, height: 6.8, pos: [-2.2, 3.0, -1.8], rot: [0, 0, -0.44], color: '#ff64aa', opacity: 0.14 });
    const beamC = createVolumetricShaft({ width: 2.4, height: 6.8, pos: [2.2, 3.0, -1.9], rot: [0, 0, 0.42], color: '#58dcff', opacity: 0.14 });
    scene.add(beamP.mesh, beamC.mesh);

    // Framed cleanly so left Exhaust callout, 6 orbs, scooter & right LIVE HUD NEVER overlap or clip
    const cut = rig(cam, [
      { p: [-0.08, 1.22, 5.55], t: [0.22, 0.98, -0.15], fov: 33 },
      { p: [-0.92, 1.08, 5.45], t: [0.28, 0.92, -0.12], fov: 32, ease: 2.5 },
      { p: [1.02, 1.08, 5.45], t: [0.24, 0.92, -0.08], fov: 32, ease: 2.4 },
    ], {
      ease: 2.4,
      orbit: true,
      drift: (s, P) => {
        P.x += Math.sin(s.t * 0.24) * 0.06;
        P.y += Math.sin(s.t * 0.4) * 0.015;
      },
    });

    ensureLiveUI();
    const refl = createPlanarReflector(ctx, scene, cam, { y: plinth.topY, hide: [floor.mesh, plinth.group] });
    attachPlanarReflection(plinth.inlayMat, refl, { strength: 0.68, distort: 0.006, fresnelPow: 2.1 });
    st.beforeRender = () => refl.update();
    const probe = createLocalEnvProbe(ctx, scene, { pos: [-0.28, 1.25, 0.45] });
    let probeBaked = false;
    const sh = shell(ctx, st, 'vespacustom', { scrimStrength: 0.44 });

    return {
      update(s) {
        cut(s);
        if (!probeBaked && s.t > 0.25) { probeBaked = true; probe.requestBake([vespa.group]); }
        probe.step();
        const lv = LIVE.vespa;
        const total = PRIDE_SWATCH_KEYS.length;
        const prog = s.k(0, 0.8, 5.8, E.lin) * 2.5 + s.k(1, 0.4, 8.8, E.lin) * 3.5;
        const autoPaint = PRIDE_SWATCH_KEYS[Math.min(total - 1, Math.floor(prog))];
        const pKey = lv.manual ? lv.paint : autoPaint;
        vespa.setPaint(pKey);
        vespa.setVariant(lv.manual ? lv.variant : 'sprint');
        vespa.setFlagVisible(lv.flag);
        vespa.setHeadBeamVisible(lv.headBeam);
        vespa.setPlate(lv.plateText);
        hud.setActive(pKey, s.t);

        // Beats 0–1: locked to Brembo red ($6,800) + Öhlins ($18,500) + burnt titanium ($16,800) — zero mid-beat jumps!
        // Beat 2: switches cleanly to Brembo gold ($7,200) + Öhlins ($18,500) + carbon Akrapovič ($13,000)
        const isBeat2 = s.at(2) > 0;
        const autoCalId = isBeat2 ? 'gold' : 'red';
        const autoShkId = 'ohlins';
        const autoExhId = isBeat2 ? 'carbon' : 'titanium';
        if (!lv.manual) {
          const prevPaint = LIVE.vespacustom.paint;
          const prevCal = LIVE.vespacustom.caliper;
          const prevExh = LIVE.vespacustom.exhaust;
          syncAutoState('vespacustom', {
            paint: pKey,
            caliper: autoCalId,
            shock: autoShkId,
            exhaust: autoExhId,
          });
          if (pKey !== prevPaint) s.once(`p_${pKey}`, true, () => playCueFoley('paint', 0.55));
          if (autoCalId !== prevCal) s.once(`c_${autoCalId}`, true, () => playCueFoley('mech', 0.6));
          if (autoExhId !== prevExh) s.once(`e_${autoExhId}`, true, () => playCueFoley('mech', 0.6));
        }
        const activeCalId = lv.manual ? lv.caliper : autoCalId;
        const activeShkId = lv.manual ? lv.shock : autoShkId;
        const activeExhId = lv.manual ? lv.exhaust : autoExhId;
        const calMeta = CALIPER_META.find((c) => c.id === activeCalId) || CALIPER_META[0];
        const shkMeta = SHOCK_META.find((c) => c.id === activeShkId) || SHOCK_META[0];
        const exhMeta = EXHAUST_META.find((e) => e.id === activeExhId) || EXHAUST_META[0];
        vespa.setUpgrades({
          caliperHex: calMeta.hex,
          shockHex: shkMeta.hex,
          exhaustType: activeExhId,
        });
        // Dramatic Exploded Mechanical Assembly on Beat 1 (smooth float-out, hold, snap-lock back in!)
        const exUp = s.k(1, 0.35, 2.2, E.out3);
        const exDown = s.k(1, 7.2, 9.0, E.io3);
        const explodeK = exUp * (1 - exDown);
        if (vespa.setExplode) vespa.setExplode(explodeK);
        if (vespa.setFlameColor) vespa.setFlameColor(activeExhId === 'carbon' ? '#fb923c' : '#60a5fa');
        s.once('explode_lock', s.at(1) >= 8.9, () => playCueFoley('mech', 0.65));
        const b2Rev = s.k(2, 0.6, 1.8, E.out2) * (1 - s.k(2, 3.6, 5.0, E.in2));
        hud.setCallouts({
          caliperTitle: `${calMeta.label} 對四卡鉗`,
          caliperSub: 'CNC 陽極 · 金芯浮動碟',
          caliperAccent: calMeta.hex,
          exhaustTitle: exhMeta.label,
          exhaustSub: activeExhId === 'carbon' ? '斜紋碳纖 · 競技尾段' : '藍紫金熱染 · 輕量管',
          exhaustAccent: activeExhId === 'carbon' ? '#a6b4c8' : '#7cd8ff',
        });

        const manRev = lv.revUntil > performance.now() ? Math.min(1, (lv.revUntil - performance.now()) / 350) : 0;
        const totRev = Math.max(manRev, b2Rev * 0.92);
        if (totRev > 0.005) vespa.rev(totRev, s.t);
        else vespa.flutterFlag(s.t, 1.0);
        vespa.group.rotation.y = 0.16 + (lv.spin ? Math.sin(s.t * 0.25) * 0.08 : 0);
        mist.update(s.t);
        beamP.update(s.t);
        beamC.update(s.t);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
