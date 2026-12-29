// Act 4: vespastage — 霓虹展台與拉轉試車（建築級西門紅樓磚造拱窗 × 台北 101 市府切換 × 濕瀝青彩虹斑馬線 × 無遮擋預算面板）
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { sprite, canvasTex, rrect, font } from './lib/paper-kit.js';
import { cinemaWorld, dampSlateFloor, createLocalEnvProbe, createPlanarReflector, attachPlanarReflection, createVolumetricMist, createVolumetricShaft, createRainSystem } from './lib/pbr-studio.js';
import { paperVespa, vespaConfiguratorHUD, rainbowCrosswalk, setGlassPanel, makePosterCard3D } from './lib/vespa-setglass-kit.js';
import { LIVE, CALIPER_META, SHOCK_META, ensureLiveUI, playCueFoley } from './lib/live-demo.js';

const S = byId('vespastage');

function makeRedBrickTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5c2624';
    g.fillRect(0, 0, w, h);
    const rows = 16, cols = 8;
    const rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = ((r * 17 + c * 31) & 15) - 7;
        g.fillStyle = `rgb(${112 + shade * 2}, ${46 + shade}, ${40 + shade})`;
        g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    // Subtle weathering & mortar horizontal belt courses
    g.fillStyle = 'rgba(220, 206, 190, 0.24)';
    g.fillRect(0, h * 0.48, w, 12);
    g.fillRect(0, h * 0.04, w, 10);
  }, { srgb: true });
}

function makeArchedWindowTex() {
  return canvasTex(128, 224, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // Warm cream stone arch frame
    g.fillStyle = '#c8bfb0';
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2 - 4, Math.PI, 0, false);
    g.lineTo(w - 4, h - 4);
    g.lineTo(4, h - 4);
    g.closePath();
    g.fill();
    // Warm interior window glow
    const wg = g.createLinearGradient(0, 24, 0, h - 16);
    wg.addColorStop(0, '#ffd898');
    wg.addColorStop(0.6, '#d99a52');
    wg.addColorStop(1, '#7a4424');
    g.fillStyle = wg;
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2 - 14, Math.PI, 0, false);
    g.lineTo(w - 14, h - 14);
    g.lineTo(14, h - 14);
    g.closePath();
    g.fill();
    // Dark wood mullions
    g.fillStyle = '#2d1c16';
    g.fillRect(w / 2 - 3, 14, 6, h - 28);
    g.fillRect(14, h * 0.42, w - 28, 6);
    g.fillRect(14, h * 0.68, w - 28, 6);
  }, { srgb: true });
}

function buildXimenRedHouse() {
  const g = new THREE.Group();
  const brickTex = makeRedBrickTex();
  brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping;
  brickTex.repeat.set(4, 1.5);
  const brickM = new THREE.MeshStandardMaterial({ map: brickTex, metalness: 0.04, roughness: 0.86 });
  const trimM = new THREE.MeshStandardMaterial({ color: '#c4b8a6', metalness: 0.08, roughness: 0.42, envMapIntensity: 1.35 });
  const roofM = new THREE.MeshStandardMaterial({ color: '#1d2230', metalness: 0.48, roughness: 0.34, envMapIntensity: 1.4 });
  const winMat = new THREE.MeshBasicMaterial({ map: makeArchedWindowTex(), transparent: true });

  // Lower octagonal brick pavilion
  const octBase = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.3, 0.36, 8), trimM);
  octBase.position.y = 0.18;
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.18, 2.8, 8), brickM);
  oct.position.y = 1.76;
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.24, 0.2, 8), trimM);
  cornice.position.y = 3.24;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.58, 1.25, 8), roofM);
  roof.position.y = 3.96;
  // Upper lantern finial
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.45, 8), trimM);
  cupola.position.y = 4.55;
  const cupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.42, 8), roofM);
  cupolaRoof.position.y = 4.96;
  g.add(octBase, oct, cornice, roof, cupola, cupolaRoof);

  // 8 corner brick pilasters + 8 pitched roof hip ridge ribs for authentic Red House architecture
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.84, 0.18), trimM);
    pil.position.set(Math.sin(a) * 2.12, 1.76, Math.cos(a) * 2.12);
    pil.rotation.y = a;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.85, 0.08), roofM);
    rib.position.set(Math.sin(a) * 1.24, 3.92, Math.cos(a) * 1.24);
    rib.rotation.order = 'YXZ';
    rib.rotation.y = a;
    rib.rotation.x = 1.06;
    g.add(pil, rib);
  }

  // Place arched classical windows with stone sills & keystones on front-facing facets
  for (const ang of [-Math.PI / 4, 0, Math.PI / 4]) {
    const rFace = 2.02;
    const wg = new THREE.Group();
    wg.position.set(Math.sin(ang) * rFace, 1.85, Math.cos(ang) * rFace);
    wg.rotation.y = ang;
    for (const dx of [-0.36, 0.36]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.86), winMat);
      win.position.set(dx, 0.32, 0.04);
      win.userData.noShadow = true;
      const sillU = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.12), trimM);
      sillU.position.set(dx, -0.11, 0.06);
      const lowerWin = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.78), winMat);
      lowerWin.position.set(dx, -0.74, 0.04);
      lowerWin.userData.noShadow = true;
      const sillL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.12), trimM);
      sillL.position.set(dx, -1.14, 0.06);
      wg.add(win, sillU, lowerWin, sillL);
    }
    // White horizontal trim band
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 0.08), trimM);
    belt.position.set(0, -0.22, 0.02);
    wg.add(belt);
    g.add(wg);
  }

  // Vertical retro neon signboard: 西門紅樓
  const signTex = canvasTex(128, 384, (ctx, w, h) => {
    ctx.fillStyle = '#18101c';
    rrect(ctx, 8, 8, w - 16, h - 16, 18);
    ctx.fill();
    ctx.strokeStyle = '#ff5ea8';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#ffe8a8';
    ctx.font = font(900, 62, 'serif');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['西', '門', '紅', '樓'].forEach((ch, idx) => ctx.fillText(ch, w / 2, 72 + idx * 80));
  }, { srgb: true });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 1.56),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  sign.position.set(2.38, 2.25, 0.85);
  sign.userData.noShadow = true;
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.05), roofM);
  signPost.position.set(2.12, 2.6, 0.85);
  g.add(sign, signPost);

  const pavWash = new THREE.PointLight('#ffb06a', 2.2, 9.5, 1.5);
  pavWash.position.set(0.4, 2.1, 3.2);
  g.add(pavWash);

  // Wrought-iron double-globe retro streetlamp flanking the Red House plaza
  const lampG = new THREE.Group();
  lampG.position.set(2.95, 0, 2.15);
  const ironM = new THREE.MeshStandardMaterial({ color: '#1b1f28', metalness: 0.82, roughness: 0.28, envMapIntensity: 1.6 });
  const globeM = new THREE.MeshStandardMaterial({ color: '#fff2d8', emissive: '#ffbe70', emissiveIntensity: 2.3 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.065, 3.2, 10), ironM);
  post.position.y = 1.6;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.045), ironM);
  cross.position.y = 3.12;
  const glL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), globeM); glL.position.set(-0.34, 3.28, 0);
  const glR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), globeM); glR.position.set(0.34, 3.28, 0);
  lampG.add(post, cross, glL, glR);
  g.add(lampG);
  return g;
}

function buildTaipei101Skyline() {
  const g = new THREE.Group();
  const towerM = new THREE.MeshStandardMaterial({ color: '#1e2f46', metalness: 0.78, roughness: 0.16, envMapIntensity: 2.0 });
  const winGlowM = new THREE.MeshStandardMaterial({ color: '#9ee8ff', emissive: '#4cc4e6', emissiveIntensity: 1.85 });
  // 8 stepped pagoda tiers of Taipei 101
  for (let i = 0; i < 8; i++) {
    const w = 0.72 - i * 0.015;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.62, w * 0.48, 0.52, 4), towerM);
    seg.rotation.y = Math.PI / 4;
    seg.position.y = 0.85 + i * 0.52;
    g.add(seg);
    const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.03, w * 0.78), winGlowM);
    band.position.y = 1.09 + i * 0.52;
    g.add(band);
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.75, 1.05), towerM);
  base.position.y = 0.375;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.08, 1.15, 8), winGlowM);
  spire.position.y = 5.45;
  g.add(base, spire);
  // Surrounding Xinyi buildings with stepped rooftop setbacks
  [[-2.6, 2.6, 1.2], [-1.4, 1.9, 1.0], [1.5, 2.4, 1.1], [2.8, 3.1, 1.3]].forEach(([x, h, w]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.9), towerM);
    b.position.set(x, h / 2, -0.4);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.28, 0.68), towerM);
    crown.position.set(x, h + 0.14, -0.4);
    g.add(b, crown);
  });
  return g;
}

export const vespastage = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 38, near: 0.05, far: 200,
      look: { tone: 'agx', exposure: 1.06, bloom: 0.66, threshold: 0.85, knee: 0.55, radius: 0.94, contrast: 1.08, saturation: 1.04, vignette: 0.26, grain: 0.02, ca: 0.0016, halation: 0.50, lift: [0.004, 0.014, 0.028], gain: [1.04, 1.0, 1.05] },
    });
    const { scene, cam } = st; scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'neon', envI: 1.72,
      fog: '#090714', density: 0.022,
      keyColor: '#ffb468', keyIntensity: 3.3, keyPos: [-4.6, 5.4, 5.4],
      rimColor: '#4edcff', rimIntensity: 3.5, rimPos: [5.0, 3.6, -3.5],
      violetColor: '#f0549e', violetIntensity: 2.9, violetPos: [-3.2, 2.2, -3.8],
      hemiIntensity: 0.58,
      backdropOpts: { top: '#05040e', mid: '#1b0d24', bottom: '#2e1222', glowL: '#621d38', glowR: '#0c344a' },
    });

    const road = dampSlateFloor({ size: 58, color: '#0f1119', wetness: 0.94 });
    scene.add(road.mesh);

    const crosswalk = rainbowCrosswalk(W, { w: 5.0, d: 1.95 });
    crosswalk.position.set(-0.2, 0.008, 0);
    scene.add(crosswalk);

    // Roadside concrete curb & storm drain grate flanking the wet crosswalk
    const curbM = new THREE.MeshStandardMaterial({ color: '#262b36', metalness: 0.14, roughness: 0.48, envMapIntensity: 1.2 });
    const curb = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.11, 0.34), curbM);
    curb.position.set(-0.6, 0.055, -2.55);
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.02, 0.38), new THREE.MeshStandardMaterial({ color: '#1b1f26', metalness: 0.86, roughness: 0.32 }));
    grate.position.set(1.65, 0.012, -2.18);
    scene.add(curb, grate);

    const mist = createVolumetricMist(scene, { layers: 5, width: 18, height: 5.4, zStart: -2.6, zStep: -1.9, yCenter: 2.1, color1: '#ff6ca8', color2: '#4cd6ff', opacity: 0.24 });
    const sBeamL = createVolumetricShaft({ width: 2.4, height: 7.2, pos: [-2.0, 3.2, -3.0], rot: [0, 0, -0.32], color: '#ff8ec0', opacity: 0.14 });
    const sBeamR = createVolumetricShaft({ width: 2.6, height: 7.2, pos: [2.2, 3.2, -3.2], rot: [0, 0, 0.34], color: '#64d8ff', opacity: 0.14 });
    scene.add(sBeamL.mesh, sBeamR.mesh);
    const rain = createRainSystem(scene, { count: 280, splashes: 42, area: [13, 5.8, 8.2], floorY: 0.018, color: '#cce8ff', slant: 0.14 });

    // Architectural Ximen Red House (ximen stage)
    const pavG = buildXimenRedHouse();
    pavG.position.set(-3.75, 0, -5.95);
    pavG.rotation.y = 0.24;
    scene.add(pavG);

    // Taipei 101 & Xinyi skyline (cityhall stage)
    const cityG = buildTaipei101Skyline();
    cityG.position.set(-2.2, 0, -8.5);
    cityG.visible = false;
    scene.add(cityG);

    // Distant boulevard neon accents far outside the spec panel sightline (zero poles crossing UI!)
    const neonG = new THREE.Group();
    const magM = new THREE.MeshStandardMaterial({ color: '#ff8cc4', emissive: '#ff4da6', emissiveIntensity: 2.15 });
    const cynM = new THREE.MeshStandardMaterial({ color: '#a0eaff', emissive: '#38d8ff', emissiveIntensity: 2.15 });
    [[-6.8, -5.2, magM], [10.5, -5.8, cynM]].forEach(([x, z, m]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 0.08), m);
      p.position.set(x, 1.7, z);
      neonG.add(p);
    });
    scene.add(neonG);

    // Subtle distant streetlamp bokeh sprites along horizon
    [[-4.2, 2.2, -9.5, '#ffbe7a'], [4.2, 2.4, -9.8, '#82dcff'], [0.4, 2.0, -10.5, '#e890c4']].forEach(([x, y, z, col]) => {
      const sp = sprite(col, 1.2, 0.26);
      sp.mesh.position.set(x, y, z);
      neonG.add(sp.mesh);
    });

    // 1:1 Blender Chameleon 946 Vespa angled rear-3/4 showing PRIDE-946 plate, taillight, flag & exhaust!
    const vespa = paperVespa(W, {
      paint: 'chameleon', variant: '946', plateText: 'PRIDE-946', showFlag: true, underglow: true, headBeam: true, scale: 1.28,
    });
    vespa.group.position.set(-0.98, 0.04, 0.12);
    vespa.group.rotation.y = 2.05;
    scene.add(vespa.group);

    // Floating 6-orb palette pill neatly above the scooter & clear of Red House neon sign
    const hud = vespaConfiguratorHUD({ orbPos: [-0.35, 2.12, -0.78], orbSpread: 0.28, callouts: false });
    hud.pillG.rotation.y = 0.14;
    hud.pillG.scale.setScalar(0.74);
    scene.add(hud.group);

    // Unobstructed VisionOS budget spec panel + flying 4:5 Vespa Pride 3D shareable specification poster!
    const specPanel = setGlassPanel(W, { kind: 'spec', w: 1.98, h: 1.24 });
    specPanel.group.position.set(1.22, 1.26, -0.82);
    specPanel.group.rotation.y = -0.2;
    scene.add(specPanel.group);

    const poster3D = makePosterCard3D(W, { w: 0.96, h: 1.20 });
    poster3D.group.scale.setScalar(0.0001);
    poster3D.group.position.set(0, -5, 0);
    scene.add(poster3D.group);

    const g1 = sprite('#b87898', 2.4, 0.22); g1.mesh.position.set(-2.6, 1.8, -3.4);
    const g2 = sprite('#8cb8cc', 2.4, 0.22); g2.mesh.position.set(2.4, 1.4, -2.0);
    scene.add(g1.mesh, g2.mesh);

    let curRev = 0;
    const cut = rig(cam, [
      { p: [0.65, 0.92, 5.45], t: [0.15, 1.02, -0.65], fov: 38, roll: 0 },
      { p: [-2.45, 0.98, 4.95], t: [0.12, 0.96, -0.28], fov: 40, roll: -1.2, ease: 2.3 },
      { p: [1.12, 1.28, 4.95], t: [1.05, 1.26, -0.68], fov: 31, roll: 0, ease: 2.6 },
    ], {
      ease: 2.5,
      orbit: true,
      drift: (s, P, T, state) => {
        P.x += Math.sin(s.t * 0.3) * 0.08;
        if (curRev > 0.01) {
          const kick = curRev * curRev;
          P.x += Math.sin(s.t * 46) * 0.012 * kick;
          P.y += Math.cos(s.t * 53) * 0.01 * kick;
          state.fov += 1.6 * curRev;
          state.roll -= 0.7 * curRev;
        }
      },
    });

    ensureLiveUI();
    const refl = createPlanarReflector(ctx, scene, cam, { y: 0.015, hide: [road.mesh, crosswalk] });
    attachPlanarReflection(road.mat, refl, { strength: 0.64, distort: 0.022, fresnelPow: 2.3, roughnessWeight: 0.72 });
    st.beforeRender = () => refl.update();
    const probe = createLocalEnvProbe(ctx, scene, { pos: [-0.98, 1.1, 0.35] });
    let lastProbeStage = '';
    const sh = shell(ctx, st, 'vespastage', { scrimStrength: 0.44 });

    const STAGE_THEMES = {
      ximen:    { key: '#ffb468', rim: '#4edcff', vio: '#f0549e', fog: '#090814', floor: '#0f1119', pav: true,  city: false, cw: true,  neon: true,  exp: 1.08 },
      cityhall: { key: '#ffe0a8', rim: '#56f0c8', vio: '#a864ff', fog: '#0a0e1a', floor: '#101420', pav: false, city: true,  cw: true,  neon: true,  exp: 1.09 },
      sunset:   { key: '#ff9456', rim: '#ff6eb4', vio: '#8258e8', fog: '#1b0f1e', floor: '#19141d', pav: false, city: false, cw: false, neon: false, exp: 1.12 },
      studio:   { key: '#fff6ea', rim: '#d8e8f8', vio: '#c6d2e4', fog: '#d2d8e2', floor: '#dfe3ea', pav: false, city: false, cw: false, neon: false, exp: 1.16 },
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
        road.mat.color.set(stg.floor);
        pavG.visible = stg.pav;
        cityG.visible = stg.city;
        crosswalk.visible = stg.cw;
        neonG.visible = stg.neon;
        st.look.exposure = stg.exp;
        const isRainy = lv.stage === 'ximen' || lv.stage === 'cityhall';
        const isStudio = lv.stage === 'studio';
        st.look.lift = isStudio ? [0, 0, 0] : [0.004, 0.014, 0.028];
        st.look.gain = isStudio ? [1, 1, 1] : [1.04, 1.0, 1.05];
        st.look.warm = lv.stage === 'sunset' ? 0.22 : 0.0;
        if (road.mat.userData._planarUniforms) {
          road.mat.userData._planarUniforms.uReflStr.value = isStudio ? 0.34 : 0.64;
        }
        refl.setRain(s.t, isRainy ? 1.0 : 0.0);
        rain.update(s.t, isRainy ? 0.95 : 0.0);
        mist.setOpacity(isStudio ? 0.05 : isRainy ? 0.24 : 0.16);
        mist.update(s.t);
        sBeamL.mesh.visible = !isStudio;
        sBeamR.mesh.visible = !isStudio;
        sBeamL.update(s.t);
        sBeamR.update(s.t);
        if (s.t > 0.25 && lastProbeStage !== lv.stage) {
          lastProbeStage = lv.stage;
          probe.requestBake([vespa.group]);
        }
        probe.step();
        if (vespa.setFlameColor) vespa.setFlameColor(lv.exhaust === 'carbon' ? '#fb923c' : '#60a5fa');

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
        }

        vespa.rev(curRev, s.t);
        hud.setActive(lv.manual ? lv.paint : 'chameleon', s.t);
        const showSpec = lv.manual ? 1 : s.k(2, 0.0, 1.6, E.out3);
        const posterK = s.k(1, 5.2, 7.6, E.out3);
        specPanel.group.scale.setScalar(0.86 + 0.14 * showSpec);
        specPanel.group.position.y = 1.26 + Math.sin(s.t * 1.1) * 0.025;
        specPanel.mat.opacity = 0.78 + 0.2 * showSpec;
        if (posterK > 0.01) {
          poster3D.group.scale.setScalar(0.18 + 0.82 * posterK);
          poster3D.group.position.set(
            -0.42 + posterK * 2.30,
            1.24 + posterK * 0.08 + Math.sin(s.t * 1.4) * 0.025,
            -0.45 + posterK * 0.25
          );
          poster3D.group.rotation.y = (1 - posterK) * Math.PI * 1.8 - 0.20;
          specPanel.group.position.x = 1.22 - posterK * 0.88;
        } else {
          poster3D.group.scale.setScalar(0.0001);
          poster3D.group.position.set(0, -5, 0);
          specPanel.group.position.x = 1.22;
        }
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
