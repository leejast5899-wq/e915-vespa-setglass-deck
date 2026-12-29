// Act 2: vespashape — 五副經典車架（1:1 Blender Vespa × 暖琥珀鋼構改裝車庫 × 五座 VisionOS 規格碑）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite, canvasTex, rrect, font } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor, getStudioEnv, createLocalEnvProbe, createPlanarReflector, attachPlanarReflection, createVolumetricMist, createVolumetricShaft } from './lib/pbr-studio.js';
import { PAL, kraftPlinth, paperVespa } from './lib/vespa-setglass-kit.js';
import { LIVE, CALIPER_META, SHOCK_META, MODEL_DEFAULT_BUILD, ensureLiveUI, syncAutoState, playCueFoley } from './lib/live-demo.js';

const S = byId('vespashape');
const VARIANTS = ['sprint', 'primavera', 'gts', '946', 'px'];
const VARIANT_LABELS = [
  ['01', 'SPRINT 150', '六角運動頭燈'],
  ['02', 'PRIMAVERA', '經典鍍鉻圓燈'],
  ['03', 'GTS 300', '寬體巡航鋼骨'],
  ['04', 'VESPA 946', '懸浮單座雕塑'],
  ['05', 'PX 150', '側掛復古備胎'],
];

function makeVariantPlaqueTex(no, name, sub, active) {
  return canvasTex(512, 768, (g, w, h) => {
    g.save(); g.scale(2, 2); w /= 2; h /= 2;
    g.clearRect(0, 0, w, h);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, active ? 'rgba(66, 46, 98, 0.92)' : 'rgba(20, 22, 32, 0.80)');
    bg.addColorStop(1, active ? 'rgba(22, 24, 40, 0.94)' : 'rgba(12, 13, 20, 0.84)');
    g.fillStyle = bg;
    rrect(g, 8, 8, w - 16, h - 16, 26);
    g.fill();
    g.strokeStyle = active ? 'rgba(255, 214, 148, 0.95)' : 'rgba(180, 194, 218, 0.28)';
    g.lineWidth = active ? 5 : 2;
    g.stroke();
    if (active) {
      g.fillStyle = '#ffcb74';
      g.fillRect(36, 36, 56, 6);
    }
    g.fillStyle = active ? '#ffd896' : 'rgba(210, 220, 238, 0.45)';
    g.font = font(800, 34, 'mono');
    g.fillText(no, 36, 86);
    g.fillStyle = active ? '#ffffff' : 'rgba(235, 238, 245, 0.62)';
    g.font = font(800, 28, 'mono');
    g.fillText(name, 36, 214);
    g.fillStyle = active ? '#d8e6f8' : 'rgba(180, 192, 212, 0.48)';
    g.font = font(500, 24, 'sans');
    g.fillText(sub, 36, 264);
    g.fillStyle = active ? '#3df28e' : 'rgba(255,255,255,0.14)';
    g.beginPath();
    g.arc(w - 44, 68, 8, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }, { srgb: true });
}

export const vespashape = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 28, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.09, bloom: 0.36, threshold: 1.12, knee: 0.28, radius: 0.72, contrast: 1.07, saturation: 1.05, vignette: 0.24, grain: 0.006, ca: 0, halation: 0.20, lift: [0.006, 0.006, 0.018], gain: [1.06, 1.0, 0.92], warm: 0.20 },
    });
    const { scene, cam } = st; scene.add(cam);

    // Warm amber-tungsten Taipei custom garage palette
    const W = cinemaWorld(ctx, scene, {
      envPreset: 'studio', envI: 1.62,
      fog: '#151216', density: 0.022,
      keyColor: '#ffc47c', keyIntensity: 3.6, keyPos: [-5.0, 5.8, 5.0],
      rimColor: '#98c4dc', rimIntensity: 2.8, rimPos: [5.4, 3.4, -4.2],
      violetColor: '#d98a4a', violetIntensity: 2.2, violetPos: [-3.8, 2.5, -4.4],
      hemiIntensity: 0.72,
      backdropOpts: { top: '#0c0b10', mid: '#1d171c', bottom: '#281d18', glowL: '#543018', glowR: '#1a2736' },
    });

    const floor = dampSlateFloor({ size: 48, color: '#18151a', wetness: 0.72 });
    scene.add(floor.mesh);

    // Upgraded steel garage portal arches with vivid HDR linear LED ceiling channels & floor bay strip
    const archM = new THREE.MeshStandardMaterial({ color: '#2b2b34', metalness: 0.78, roughness: 0.20, envMapIntensity: 1.75 });
    const ledStripM = new THREE.MeshStandardMaterial({ color: '#fff2dc', emissive: '#ffd29a', emissiveIntensity: 2.0 });
    for (let i = -2; i <= 2; i++) {
      const z = -2.2 - i * 1.55;
      const colL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.24), archM); colL.position.set(-4.1, 1.9, z);
      const colR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.24), archM); colR.position.set(4.1, 1.9, z);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.44, 0.22, 0.24), archM); beam.position.set(0, 3.8, z);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.032, 0.045), ledStripM); tube.position.set(0, 3.66, z + 0.08);
      // Bolted steel baseplates, diagonal gusset corner braces & pendant fixtures
      const bpL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), archM); bpL.position.set(-4.1, 0.04, z);
      const bpR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), archM); bpR.position.set(4.1, 0.04, z);
      const gusL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.14), archM); gusL.position.set(-3.7, 3.45, z); gusL.rotation.z = 0.72;
      const gusR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.14), archM); gusR.position.set(3.7, 3.45, z); gusR.rotation.z = -0.72;
      scene.add(colL, colR, beam, tube, bpL, bpR, gusL, gusR);
      if (i === -1 || i === 1) {
        const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 8.2, 8), archM);
        conduit.rotation.z = Math.PI / 2;
        conduit.position.set(0, 3.55, z - 0.16);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 12), archM);
        shade.position.set(i * 2.1, 3.22, z);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), ledStripM);
        bulb.position.set(i * 2.1, 3.12, z);
        scene.add(conduit, shade, bulb);
      }
    }
    const mist = createVolumetricMist(scene, { layers: 4, width: 16, height: 4.8, zStart: -2.4, zStep: -1.7, yCenter: 1.85, color1: '#ffb870', color2: '#6a8cb8', opacity: 0.18 });
    const gShaftL = createVolumetricShaft({ width: 2.6, height: 6.8, pos: [-2.1, 3.0, -2.1], rot: [0, 0, -0.35], color: '#ffd08e', opacity: 0.14 });
    const gShaftR = createVolumetricShaft({ width: 2.4, height: 6.8, pos: [2.1, 3.0, -2.6], rot: [0, 0, 0.34], color: '#9abce8', opacity: 0.11 });
    scene.add(gShaftL.mesh, gShaftR.mesh);
    const bayLineM = new THREE.MeshBasicMaterial({ color: '#c49662', transparent: true, opacity: 0.22 });
    const bayRing = new THREE.Mesh(new THREE.RingGeometry(1.92, 1.95, 64), bayLineM);
    bayRing.rotation.x = -Math.PI / 2;
    bayRing.position.y = 0.008;
    bayRing.userData.noShadow = true;
    scene.add(bayRing);

    const turntable = new THREE.Group();
    const plinth = kraftPlinth(W, { r: 1.58, h: 0.24, accent: PAL.neonViolet });
    turntable.add(plinth.group);
    const vespa = paperVespa(W, { paint: 'rainbow', variant: 'sprint', showFlag: true, underglow: true, headBeam: true, scale: 1.24 });
    vespa.group.position.y = plinth.topY;
    vespa.group.rotation.y = 0.38; // front-left 3/4 showcasing Brembo, Öhlins & exhaust side toward cam!
    turntable.add(vespa.group);
    scene.add(turntable);

    // Five legible VisionOS variant spec plaques arranged in a compact safe arc behind the turntable (zero left clipping!)
    const plaques = VARIANT_LABELS.map(([no, name, sub], i) => {
      const mg = new THREE.Group();
      const texActive = makeVariantPlaqueTex(no, name, sub, true);
      const texIdle = makeVariantPlaqueTex(no, name, sub, false);
      const mat = new THREE.MeshBasicMaterial({ map: texIdle, transparent: true, opacity: 0.94, side: THREE.DoubleSide });
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.02), mat);
      pane.userData.noShadow = true;
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(0.70, 1.04, 0.028),
        new THREE.MeshStandardMaterial({ color: '#181a24', metalness: 0.28, roughness: 0.28, transparent: true, opacity: 0.48 })
      );
      slab.position.z = -0.02;
      mg.add(slab, pane);
      const a = -0.66 + i * 0.33;
      mg.position.set(Math.sin(a) * 2.55 - 0.15, 1.56, -Math.cos(a) * 2.45 - 0.35);
      mg.rotation.y = -a * 0.55;
      scene.add(mg);
      return { mg, mat, texActive, texIdle };
    });

    const g1 = sprite('#d8a87a', 2.2, 0.22); g1.mesh.position.set(-2.2, 1.3, -1.4);
    const g2 = sprite('#8eb8cc', 2.2, 0.22); g2.mesh.position.set(2.2, 1.3, -1.4);
    scene.add(g1.mesh, g2.mesh);

    const cut = rig(cam, [
      { p: [0.05, 0.98, 5.15], t: [-0.08, 0.94, -0.35], fov: 37, roll: 0 },
      { p: [-2.15, 1.18, 4.95], t: [0.35, 0.98, -0.18], fov: 34, roll: -1.4, ease: 2.3 },
      { p: [2.65, 2.25, 4.95], t: [0.35, 0.82, -0.45], fov: 26, roll: 0.6, ease: 2.6 },
    ], {
      ease: 2.6,
      orbit: true,
      drift: (s, P) => {
        P.x += Math.sin(s.t * 0.28) * 0.12;
        P.z -= Math.min(0.24, s.t * 0.015) * (1 - s.k(2, 0, 1.8, E.io2));
      },
    });

    // Apple Pure-White Studio ↔ Dark Ximen Neon Garage flip shockwave ring!
    const flipMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff6ec7'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const flipRing = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.055, 14, 64), flipMat);
    flipRing.rotation.x = Math.PI / 2;
    flipRing.position.set(0, plinth.topY + 0.08, 0);
    flipRing.userData.noShadow = true;
    scene.add(flipRing);

    const whiteEnv = getStudioEnv(ctx.gfx, 'white');
    const darkEnv = getStudioEnv(ctx.gfx, 'studio');
    const whiteFloor = new THREE.Color('#e6ebf2'), darkFloor = new THREE.Color('#18151a');
    const whiteFog = new THREE.Color('#dde4ee'), darkFog = new THREE.Color('#151216');
    const whiteKey = new THREE.Color('#ffffff'), darkKey = new THREE.Color('#ffc47c');
    const whiteTop = new THREE.Color('#f4f7fc'), darkTop = new THREE.Color('#0c0b10');
    const whiteMid = new THREE.Color('#e6ecf4'), darkMid = new THREE.Color('#1d171c');
    const whiteBot = new THREE.Color('#d8e0ec'), darkBot = new THREE.Color('#281d18');
    let lastVarIdx = -1;
    let scanT = 0;

    ensureLiveUI();
    const refl = createPlanarReflector(ctx, scene, cam, { y: plinth.topY, hide: [floor.mesh, plinth.group, bayRing] });
    attachPlanarReflection(plinth.inlayMat, refl, { strength: 0.66, distort: 0.007, fresnelPow: 2.2 });
    st.beforeRender = () => refl.update();
    const probe = createLocalEnvProbe(ctx, scene, { pos: [0, 1.45, 0.55] });
    let probeBaked = false;
    let flippedDark = false;
    const sh = shell(ctx, st, 'vespashape', { scrimStrength: 0.74 });

    return {
      update(s) {
        cut(s);
        // Flip seamlessly from Apple Pure-White Studio (Beat 0) → Dark Neon Custom Garage (Beat 1+)!
        const flipK = s.k(1, 0.0, 1.4, E.io3);
        const fWave = s.k(1, 0.0, 1.35, E.out3);
        if (fWave > 0.01 && fWave < 0.99) {
          flipRing.visible = true;
          flipRing.scale.setScalar(0.5 + fWave * 8.2);
          flipMat.opacity = (1.0 - fWave) * 0.95;
          flipMat.color.set('#38bdf8').lerp(new THREE.Color('#ff5ea8'), fWave);
        } else {
          flipRing.visible = false;
          flipMat.opacity = 0;
        }
        floor.mat.color.copy(whiteFloor).lerp(darkFloor, flipK);
        W.fogObj.color.copy(whiteFog).lerp(darkFog, flipK);
        W.keyLight.color.copy(whiteKey).lerp(darkKey, flipK);
        W.skyDome.material.uniforms.uTop.value.copy(whiteTop).lerp(darkTop, flipK);
        W.skyDome.material.uniforms.uMid.value.copy(whiteMid).lerp(darkMid, flipK);
        W.skyDome.material.uniforms.uBot.value.copy(whiteBot).lerp(darkBot, flipK);
        st.look.warm = 0.20 * flipK;
        st.look.exposure = 1.02 + 0.07 * flipK;
        st.look.lift = [0.006 * flipK, 0.006 * flipK, 0.018 * flipK];
        st.look.gain = [1.0 + 0.06 * flipK, 1.0, 1.0 - 0.08 * flipK];
        mist.setOpacity(0.06 + 0.14 * flipK);
        gShaftL.setOpacity(0.04 + 0.12 * flipK);
        gShaftR.setOpacity(0.04 + 0.09 * flipK);
        if (flipK < 0.45 && !probeBaked) scene.environment = whiteEnv;
        else if (flipK >= 0.45 && !flippedDark) {
          flippedDark = true;
          scene.environment = darkEnv;
          probe.requestBake([vespa.group]);
        }
        probe.step();
        const lv = LIVE.vespa;
        if (lv.spin) turntable.rotation.y += 0.0042;
        const autoIdx = Math.min(VARIANTS.length - 1, Math.floor(s.k(1, 0.4, 8.6, E.lin) * VARIANTS.length));
        const activeVar = lv.manual ? lv.variant : VARIANTS[autoIdx];
        const idx = Math.max(0, VARIANTS.indexOf(activeVar));
        const autoPaint = idx === 0 || idx === 3 ? 'rainbow' : idx === 1 ? 'mint' : idx === 2 ? 'violet' : 'kraft';
        if (!lv.manual) {
          const prevVar = LIVE.vespashape.variant;
          const defBuild = MODEL_DEFAULT_BUILD[activeVar] || MODEL_DEFAULT_BUILD.sprint;
          syncAutoState('vespashape', { variant: activeVar, paint: autoPaint, ...defBuild });
          if (activeVar !== prevVar) s.once(`v_${activeVar}`, true, () => playCueFoley('mech', 0.55));
        }
        vespa.setVariant(activeVar);
        if (idx !== lastVarIdx) {
          lastVarIdx = idx;
          scanT = s.t;
        }
        const scanProg = (s.t - scanT) / 0.85;
        if (vespa.setScanRing) vespa.setScanRing(scanProg >= 0 && scanProg <= 1 ? scanProg : -1, flipK > 0.5 ? '#c084fc' : '#38bdf8');
        // Playful subtle bounce on variant morph!
        const bounceY = scanProg >= 0 && scanProg <= 1 ? Math.sin(scanProg * Math.PI) * 0.065 : 0;
        vespa.group.position.y = plinth.topY + bounceY;
        vespa.setPaint(lv.manual ? lv.paint : autoPaint);
        vespa.setFlagVisible(lv.flag);
        vespa.setHeadBeamVisible(lv.headBeam);
        vespa.setPlate(lv.plateText);
        const effBuild = lv.manual ? lv : (MODEL_DEFAULT_BUILD[activeVar] || MODEL_DEFAULT_BUILD.sprint);
        const cal = CALIPER_META.find((c) => c.id === effBuild.caliper) || CALIPER_META[0];
        const shk = SHOCK_META.find((c) => c.id === effBuild.shock) || SHOCK_META[0];
        vespa.setUpgrades({ caliperHex: cal.hex, shockHex: shk.hex, exhaustType: effBuild.exhaust });
        const manRev = lv.revUntil > performance.now() ? Math.min(1, (lv.revUntil - performance.now()) / 350) : 0;
        if (manRev > 0.005) vespa.rev(manRev, s.t);
        else vespa.flutterFlag(s.t, 0.85);
        plaques.forEach(({ mg, mat, texActive, texIdle }, i) => {
          const active = i === idx;
          mg.position.y = 1.56 + (active ? 0.16 : 0) + Math.sin(s.t * 1.5 + i) * 0.02;
          mat.map = active ? texActive : texIdle;
          mat.opacity = active ? 0.98 : 0.62;
        });
        mist.update(s.t);
        gShaftL.update(s.t);
        gShaftR.update(s.t);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
