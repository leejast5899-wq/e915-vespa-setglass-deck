// Act 4: vespastage — 霓虹展台與拉轉試車（西門紅樓雨夜濕瀝青 × 彩虹斑馬線 × 彩虹底燈 × 小彩虹旗 × 懸浮色票與估價單）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor } from './lib/pbr-studio.js';
import { paperVespa, vespaConfiguratorHUD, rainbowCrosswalk, setGlassPanel } from './lib/vespa-setglass-kit.js';
import { LIVE, CALIPER_META, SHOCK_META, ensureLiveUI, playCueFoley } from './lib/live-demo.js';

const S = byId('vespastage');

export const vespastage = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 39, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.27, threshold: 1.24, contrast: 1.03, saturation: 0.98, vignette: 0.28, grain: 0.024, ca: 0.0008, halation: 0.12 },
    });
    const { scene, cam } = st; scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'neon', envI: 1.7,
      fog: '#090713', density: 0.025,
      keyColor: '#ffb468', keyIntensity: 3.1, keyPos: [-4.6, 5.2, 5.4],
      rimColor: '#4edcff', rimIntensity: 3.6, rimPos: [5.0, 3.6, -3.5],
      violetColor: '#f0549e', violetIntensity: 3.0, violetPos: [-3.2, 2.2, -3.8],
      backdropOpts: { top: '#05040e', mid: '#1b0d24', bottom: '#2e1222', glowL: '#621d38', glowR: '#0c344a' },
    });

    const road = dampSlateFloor({ size: 52, color: '#0e1018', wetness: 0.94 });
    scene.add(road.mesh);

    const crosswalk = rainbowCrosswalk(W, { w: 4.8, d: 1.9 });
    crosswalk.position.set(0, 0.008, 0);
    scene.add(crosswalk);

    // Ximen Red House octagonal dark-brick pavilion silhouette + warm wall-washer + neon magenta/cyan rim pillars
    const brickM = new THREE.MeshStandardMaterial({ color: '#583134', metalness: 0.04, roughness: 0.86 });
    const archGlowM = new THREE.MeshStandardMaterial({ color: '#f0cfa0', emissive: '#d8a066', emissiveIntensity: 0.56 });
    const pavG = new THREE.Group();
    pavG.position.set(-2.35, 0, -6.2);
    const oct = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.15, 2.6, 8), brickM);
    oct.position.y = 1.3;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.15, 8), new THREE.MeshPhysicalMaterial({ color: '#1b1d26', metalness: 0.65, roughness: 0.35 }));
    roof.position.y = 3.15;
    pavG.add(oct, roof);
    for (let i = -2; i <= 2; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.06), archGlowM);
      win.position.set(i * 0.65, 1.35, 2.04);
      pavG.add(win);
    }
    const pavWash = new THREE.PointLight('#ffb06a', 1.85, 8.5, 1.6);
    pavWash.position.set(0.35, 1.85, 2.85);
    pavG.add(pavWash);
    scene.add(pavG);

    // Neon magenta & cyan rim light pillars reflecting off wet asphalt (vespa_pride_hero.prompt.md)
    const neonMag = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 3.2, 0.08),
      new THREE.MeshStandardMaterial({ color: '#c486a4', emissive: '#a86486', emissiveIntensity: 0.72 })
    );
    neonMag.position.set(-3.4, 1.6, -2.8);
    const neonCyn = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 3.2, 0.08),
      new THREE.MeshStandardMaterial({ color: '#94bfd4', emissive: '#6ea4be', emissiveIntensity: 0.72 })
    );
    neonCyn.position.set(3.4, 1.6, -2.8);
    scene.add(neonMag, neonCyn);

    // Chameleon 946 Vespa with fluttering silk rainbow flag, rainbow LED underglow & volumetric headlight beam
    const vespa = paperVespa(W, {
      paint: 'chameleon', variant: '946', plateText: 'PRIDE-946', showFlag: true, underglow: true, headBeam: true, scale: 1.42,
    });
    vespa.group.position.set(-0.82, 0.045, 0.05);
    vespa.group.rotation.y = 0.55;
    scene.add(vespa.group);

    // Floating 6-orb dark-glass palette pill above the scooter (lifted cleanly clear of mirrors & Red House eaves)
    const hud = vespaConfiguratorHUD({ orbPos: [-0.96, 2.14, -0.62], orbSpread: 0.30, callouts: false });
    hud.pillG.rotation.y = 0.25;
    hud.pillG.scale.setScalar(0.76);
    scene.add(hud.group);

    // VisionOS refractive frosted glassmorphism NT$ 68,500 budget spec panel
    const specPanel = setGlassPanel(W, { kind: 'spec', w: 1.95, h: 1.22 });
    specPanel.group.position.set(1.08, 1.28, -0.68);
    specPanel.group.rotation.y = -0.18;
    scene.add(specPanel.group);

    const g1 = sprite('#b87898', 2.4, 0.24); g1.mesh.position.set(-2.4, 1.8, -3.2);
    const g2 = sprite('#8cb8cc', 2.4, 0.24); g2.mesh.position.set(2.3, 1.4, -1.6);
    scene.add(g1.mesh, g2.mesh);

    let curRev = 0;
    const cut = rig(cam, [
      { p: [1.35, 0.78, 5.45], t: [0.48, 0.98, -0.65], fov: 38, roll: 0 },
      { p: [-4.15, 0.96, 4.15], t: [-0.15, 0.86, 0.08], fov: 42, roll: -1.6, ease: 2.3 },
      { p: [1.35, 1.28, 4.35], t: [1.35, 1.24, -0.68], fov: 25, roll: 0, ease: 2.6 },
    ], {
      ease: 2.5,
      orbit: true,
      drift: (s, P, T, state) => {
        P.x += Math.sin(s.t * 0.32) * 0.1;
        if (curRev > 0.01) {
          const kick = curRev * curRev;
          P.x += Math.sin(s.t * 46) * 0.014 * kick;
          P.y += Math.cos(s.t * 53) * 0.012 * kick;
          state.fov += 1.8 * curRev;
          state.roll -= 0.9 * curRev;
        }
      },
    });

    ensureLiveUI();
    const sh = shell(ctx, st, 'vespastage', { scrimStrength: 0.44 });

    const STAGE_THEMES = {
      ximen: { key: '#ffb468', rim: '#4edcff', vio: '#f0549e', fog: '#090814', pav: true, cw: true, neon: true, exp: 1.06 },
      cityhall: { key: '#ffe0a8', rim: '#56f0c8', vio: '#a864ff', fog: '#0a0e1a', pav: false, cw: true, neon: true, exp: 1.08 },
      sunset: { key: '#ff9456', rim: '#ff6eb4', vio: '#8258e8', fog: '#1b0f1e', pav: false, cw: false, neon: false, exp: 1.1 },
      studio: { key: '#fff2e2', rim: '#cbe8ff', vio: '#b6c4dc', fog: '#181b24', pav: false, cw: false, neon: false, exp: 1.12 },
    };

    return {
      update(s) {
        const lv = LIVE.vespastage;
        const autoRev = s.k(1, 2.0, 3.4, E.out2) * (1 - s.k(1, 7.2, 9.0, E.in2));
        const manualRev = lv.revUntil > performance.now() ? Math.min(1, (lv.revUntil - performance.now()) / 350) : 0;
        curRev = Math.max(autoRev, manualRev);
        s.once('stage_rev', s.at(1) >= 2.0, () => playCueFoley('rev', 0.65));
        s.once('stage_spec', s.at(2) >= 0.25, () => playCueFoley('mech', 0.45));
        cut(s);
        const stg = STAGE_THEMES[lv.stage] || STAGE_THEMES.ximen;
        W.keyLight.color.set(stg.key);
        W.rimLight.color.set(stg.rim);
        W.accentLight.color.set(stg.vio);
        W.fogObj.color.set(stg.fog);
        pavG.visible = stg.pav;
        crosswalk.visible = stg.cw;
        neonMag.visible = stg.neon;
        neonCyn.visible = stg.neon;
        st.look.exposure = stg.exp;

        if (lv.manual) {
          const v = LIVE.vespa;
          vespa.setVariant(lv.variant);
          vespa.setPaint(lv.paint);
          vespa.setFlagVisible(v.flag);
          vespa.setHeadBeamVisible(v.headBeam);
          vespa.setPlate(v.plateText);
          const cal = CALIPER_META.find((c) => c.id === lv.caliper) || CALIPER_META[0];
          const shk = SHOCK_META.find((c) => c.id === lv.shock) || SHOCK_META[0];
          vespa.setUpgrades({ caliperHex: cal.hex, shockHex: shk.hex, exhaustType: lv.exhaust });
          if (lv.specDirty) { specPanel.redraw(); lv.specDirty = false; }
        } else {
          vespa.setFlagVisible(LIVE.vespa.flag);
          vespa.setHeadBeamVisible(LIVE.vespa.headBeam);
          vespa.setPlate(LIVE.vespa.plateText);
        }

        vespa.rev(curRev, s.t);
        hud.setActive(lv.manual ? lv.paint : 'chameleon', s.t);
        const showSpec = lv.manual ? 1 : s.k(2, 0.0, 1.6, E.out3);
        specPanel.group.scale.setScalar(0.84 + 0.16 * showSpec);
        specPanel.group.position.y = 1.28 + Math.sin(s.t * 1.1) * 0.03;
        specPanel.mat.opacity = 0.68 + 0.28 * showSpec;
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
