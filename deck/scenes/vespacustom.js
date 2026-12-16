// Act 3: vespacustom — 驕傲烤漆與硬派改裝（85mm 微距：六顆懸浮金屬烤漆色球＋青紫導線標註卡鉗與燒鈦管）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor } from './lib/pbr-studio.js';
import { PAL, PRIDE_SWATCH_KEYS, kraftPlinth, paperVespa, vespaConfiguratorHUD } from './lib/vespa-setglass-kit.js';
import { LIVE, CALIPER_META, SHOCK_META, ensureLiveUI, syncAutoState, playCueFoley } from './lib/live-demo.js';

const S = byId('vespacustom');

export const vespacustom = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 26, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.08, bloom: 0.26, threshold: 1.2, contrast: 1.03, saturation: 0.98, vignette: 0.28, grain: 0.024, ca: 0.0008, halation: 0.12 },
    });
    const { scene, cam } = st; scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'neon', envI: 1.68,
      fog: '#0c0918', density: 0.028,
      keyColor: '#ffbe7a', keyIntensity: 3.3, keyPos: [4.8, 5.8, 4.4],
      rimColor: '#56dcff', rimIntensity: 3.5, rimPos: [-5.2, 3.2, -3.8],
      violetColor: '#f0549e', violetIntensity: 2.9, violetPos: [-2.4, 1.5, 2.2],
      backdropOpts: { top: '#070512', mid: '#1b102d', bottom: '#241326', glowL: '#4a1834', glowR: '#122944' },
    });

    const floor = dampSlateFloor({ size: 46, color: '#0f1119', wetness: 0.86 });
    scene.add(floor.mesh);

    const plinth = kraftPlinth(W, { r: 1.75, h: 0.24, accent: PAL.neonPink });
    scene.add(plinth.group);

    const vespa = paperVespa(W, {
      paint: 'rainbow', variant: 'sprint', caliper: PAL.bremboRed, shock: PAL.ohlinsGold, exhaust: 'titanium', showFlag: true, underglow: true, headBeam: true, scale: 1.38,
    });
    vespa.group.position.set(0, plinth.topY, 0);
    vespa.group.rotation.y = 0.22;
    scene.add(vespa.group);

    // Floating dark-glass 3D configurator HUD: 6 glowing metallic pride paint spheres + luminous callout leader lines to caliper & exhaust!
    const hud = vespaConfiguratorHUD({
      orbPos: [0, 1.88, -0.78],
      orbSpread: 0.38,
      callouts: true,
      caliperAnchor: [0.68, plinth.topY + 0.32, 0.14],
      exhaustAnchor: [-0.74, plinth.topY + 0.36, 0.36],
    });
    scene.add(hud.group);

    const gPink = sprite('#b87898', 2.2, 0.22); gPink.mesh.position.set(-2.3, 1.2, -1.1);
    const gCyan = sprite('#8cb8cc', 2.2, 0.22); gCyan.mesh.position.set(2.3, 1.1, -0.9);
    scene.add(gPink.mesh, gCyan.mesh);

    const cut = rig(cam, [
      { p: [2.35, 1.24, 4.35], t: [0.46, 0.94, -0.24], fov: 30 },
      { p: [2.58, 0.96, 4.08], t: [0.62, 0.74, -0.14], fov: 28, ease: 2.5 },
      { p: [-2.48, 0.98, 4.48], t: [0.34, 0.74, 0.14], fov: 28, ease: 2.4 },
    ], {
      ease: 2.4,
      orbit: true,
      drift: (s, P) => {
        P.x += Math.sin(s.t * 0.26) * 0.08;
        P.y += Math.sin(s.t * 0.42) * 0.02;
      },
    });

    ensureLiveUI();
    const sh = shell(ctx, st, 'vespacustom', { scrimStrength: 0.45 });

    return {
      update(s) {
        cut(s);
        const lv = LIVE.vespa;
        const total = PRIDE_SWATCH_KEYS.length;
        const prog = s.k(0, 0.8, 5.8, E.lin) * 2.5 + s.k(1, 0.4, 8.8, E.lin) * 3.5;
        const autoPaint = PRIDE_SWATCH_KEYS[Math.min(total - 1, Math.floor(prog))];
        const pKey = lv.manual ? lv.paint : autoPaint;
        vespa.setPaint(pKey);
        if (lv.manual) vespa.setVariant(lv.variant);
        vespa.setFlagVisible(lv.flag);
        vespa.setHeadBeamVisible(lv.headBeam);
        vespa.setPlate(lv.plateText);
        hud.setActive(pKey, s.t);

        const upgradeK = s.k(1, 2.2, 4.5, E.io2);
        const autoCalId = upgradeK > 0.5 ? 'gold' : 'red';
        const autoShkId = 'ohlins';
        const autoExhId = s.k(2, 0.2, 1.5, E.lin) > 0.3 ? 'titanium' : 'carbon';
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
        const calMeta = CALIPER_META.find((c) => c.id === (lv.manual ? lv.caliper : autoCalId)) || CALIPER_META[0];
        const shkMeta = SHOCK_META.find((c) => c.id === (lv.manual ? lv.shock : autoShkId)) || SHOCK_META[0];
        vespa.setUpgrades({
          caliperHex: lv.manual ? calMeta.hex : (autoCalId === 'gold' ? '#f0b828' : PAL.bremboRed),
          shockHex: lv.manual ? shkMeta.hex : PAL.ohlinsGold,
          exhaustType: lv.manual ? lv.exhaust : autoExhId,
        });
        const manRev = lv.revUntil > performance.now() ? Math.min(1, (lv.revUntil - performance.now()) / 350) : 0;
        if (manRev > 0.005) vespa.rev(manRev, s.t);
        else vespa.flutterFlag(s.t, 1.0);
        vespa.group.rotation.y = 0.22 + (lv.spin ? Math.sin(s.t * 0.25) * 0.12 : 0);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
