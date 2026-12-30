// Act 5: pridemap — SafePride 驕傲同行：文化大學 3D 同志友善安全地圖（中心展示幕）
// Real 10 PCCU/Taipei seed spots, 30–50m privacy blur domes, animated safe walking route, interactive anonymous drops.
import * as THREE from 'three';
import { stage, E } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { canvasTex, rrect, font } from './lib/paper-kit.js';
import {
  cinemaWorld, dampSlateFloor, createPlanarReflector, attachPlanarReflection,
  createVolumetricMist, createVolumetricShaft,
} from './lib/pbr-studio.js';
import { PAL, kraftPlinth } from './lib/vespa-setglass-kit.js';
import {
  PRIDE_COLORS, SAFEPRIDE_SPOTS, makeSafePrideMapTex, createRadarSweepDisk,
} from './lib/safepride-kit.js';
import { LIVE, ensureLiveUI, playCueFoley } from './lib/live-demo.js';

const S = byId('pridemap');

const MAP_W = 4.35, MAP_D = 3.65, BOARD_H = 0.08;

function makeMiniSignTex(text, accent = '#5cd8ee') {
  return canvasTex(384, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(10, 16, 30, 0.90)';
    rrect(c, 4, 8, w - 8, h - 16, 20);
    c.fill();
    c.strokeStyle = accent;
    c.lineWidth = 4;
    c.stroke();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffffff';
    c.font = font(800, 34, 'sans');
    c.fillText(text, w * 0.5, h * 0.5);
  }, { srgb: true });
}

function drawSpotCard(canvas, spot, petitions = 0) {
  const c = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);

  const isWarn = spot.type === 'warning';
  const accent = isWarn ? (spot.pending ? '#ffd24c' : '#ff6e52') : '#3df28e';

  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, 'rgba(18, 24, 44, 0.94)');
  bg.addColorStop(1, 'rgba(10, 14, 26, 0.96)');
  c.fillStyle = bg;
  rrect(c, 8, 8, W - 16, H - 16, 30);
  c.fill();
  c.strokeStyle = accent;
  c.lineWidth = 4;
  c.stroke();

  // Top status pill
  c.fillStyle = isWarn ? 'rgba(255,110,82,0.22)' : 'rgba(61,242,142,0.20)';
  rrect(c, 34, 34, 286, 46, 23);
  c.fill();
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillStyle = accent;
  c.font = font(800, 22, 'sans');
  c.fillText(
    isWarn ? (spot.pending ? '⚠ 待核實提醒（< 3 票）' : '⚠ 暗處提醒・模糊保護') : '● 友善亮燈守護據點',
    54, 57
  );

  // Confirmations pill
  c.textAlign = 'right';
  c.fillStyle = '#e8f0ff';
  c.font = font(800, 22, 'mono');
  c.fillText(`+${spot.confirmations} 確認`, W - 38, 57);

  // Spot name (wrapped cleanly to 2 lines if needed)
  c.textAlign = 'left';
  c.fillStyle = '#ffffff';
  c.font = font(900, 32, 'sans');
  const title = spot.name;
  if (title.length > 15) {
    c.fillText(title.slice(0, 15), 34, 118);
    c.fillText(title.slice(15), 34, 158);
  } else {
    c.fillText(title, 34, 128);
  }

  // Zone + address
  c.fillStyle = '#9ae2ff';
  c.font = font(700, 21, 'sans');
  c.fillText(spot.zone, 34, 206);
  c.fillStyle = 'rgba(218, 228, 248, 0.78)';
  c.font = font(500, 19, 'sans');
  c.fillText(spot.address.slice(0, 26), 34, 240);

  // Description (simple char-chunk wrap for crisp CJK readability)
  c.fillStyle = '#f2f6ff';
  c.font = font(500, 22, 'sans');
  const desc = spot.desc;
  for (let i = 0; i < 3; i++) {
    const line = desc.slice(i * 19, (i + 1) * 19);
    if (!line) break;
    c.fillText(line, 34, 294 + i * 34);
  }

  // Bottom bar: Privacy / Petition info
  c.fillStyle = 'rgba(255,255,255,0.08)';
  rrect(c, 34, H - 84, W - 68, 52, 16);
  c.fill();
  c.fillStyle = isWarn ? '#ffd696' : '#8ceeff';
  c.font = font(700, 20, 'sans');
  c.fillText(
    isWarn
      ? `座標自動模糊 30–50m　·　連署改善：${petitions} 票`
      : '24H 可即時導航至 Google 地圖步行路線',
    52, H - 58
  );
}

function makeAnonRuleCardTex() {
  return canvasTex(560, 240, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(18, 22, 42, 0.90)';
    rrect(c, 6, 6, W - 12, H - 12, 24);
    c.fill();
    c.strokeStyle = 'rgba(194, 139, 255, 0.55)';
    c.lineWidth = 3;
    c.stroke();

    // Top rainbow thin stripe
    c.save();
    rrect(c, 6, 6, W - 12, 10, 5);
    c.clip();
    PRIDE_COLORS.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(6 + (i * (W - 12)) / 6, 6, (W - 12) / 6 + 2, 10);
    });
    c.restore();

    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = '#c28bff';
    c.font = font(800, 21, 'mono');
    c.fillText('隱私與防濫用機制', 30, 48);

    const rows = [
      ['30–50m', '警告座標自動偏移，不洩漏通報者位置', '#ff9642'],
      ['≥ 3 人', '他人確認後才轉正式提醒，防惡意檢舉', '#3df28e'],
      ['30 天', '提醒逾期自動歸檔・60 秒冷卻防洗版', '#5cd8ee'],
    ];
    rows.forEach(([badge, txt, col], i) => {
      const y = 96 + i * 48;
      c.fillStyle = col;
      c.font = font(900, 22, 'mono');
      c.fillText(badge, 30, y);
      c.fillStyle = '#eef4ff';
      c.font = font(600, 20, 'sans');
      c.fillText(txt, 126, y);
    });
  }, { srgb: true });
}

export const pridemap = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 30, near: 0.05, far: 220,
      look: {
        tone: 'agx', exposure: 1.08, bloom: 0.40, threshold: 1.08, knee: 0.28,
        radius: 0.72, contrast: 1.08, saturation: 1.08, vignette: 0.22,
        grain: 0.005, ca: 0, halation: 0.20,
        lift: [0.008, 0.008, 0.022], gain: [1.02, 1.01, 1.04], warm: 0.02,
      },
    });
    const { scene, cam } = st;
    scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'night', envI: 1.55,
      fog: '#111526', density: 0.017,
      keyColor: '#dbeeff', keyIntensity: 3.3, keyPos: [-4.6, 6.2, 4.8],
      rimColor: '#9ee8ff', rimIntensity: 2.8, rimPos: [5.4, 3.8, -4.6],
      violetColor: '#c28bff', violetIntensity: 2.2, violetPos: [-4.8, 3.2, -3.4],
      hemiIntensity: 0.62,
      backdropOpts: { top: '#0c1022', mid: '#1a1b38', bottom: '#231c38', glowL: '#362260', glowR: '#164258' },
    });

    const floor = dampSlateFloor({ size: 56, color: '#141826', wetness: 0.56 });
    scene.add(floor.mesh);

    const plinth = kraftPlinth(W, { r: 2.72, h: 0.24, accent: PAL.emerald });
    scene.add(plinth.group);

    // Map board group mounted cleanly on top of plinth
    const mapGroup = new THREE.Group();
    mapGroup.position.set(0, plinth.topY + 0.02, 0);
    scene.add(mapGroup);

    // Beveled dark-titanium frame slab
    const frameSlab = new THREE.Mesh(
      new THREE.BoxGeometry(MAP_W + 0.16, BOARD_H, MAP_D + 0.16),
      new THREE.MeshStandardMaterial({ color: '#1a2034', metalness: 0.80, roughness: 0.22, envMapIntensity: 1.8 })
    );
    frameSlab.position.y = BOARD_H * 0.5;
    mapGroup.add(frameSlab);

    // Glowing rainbow torus perimeter accent
    const prideRimMat = new THREE.MeshStandardMaterial({
      color: '#ffffff', emissive: '#8d52ff', emissiveIntensity: 1.45, roughness: 0.2,
    });
    const prideRim = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.018, 10, 80), prideRimMat);
    prideRim.rotation.x = Math.PI / 2;
    prideRim.position.y = 0.02;
    prideRim.userData.noShadow = true;
    mapGroup.add(prideRim);

    // Tactical PCCU campus map surface
    const mapTex = makeSafePrideMapTex({ hiRes: true });
    const mapBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(MAP_W, MAP_D),
      new THREE.MeshStandardMaterial({
        map: mapTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: mapTex,
        emissiveIntensity: 0.42,
        roughness: 0.26,
        metalness: 0.14,
        envMapIntensity: 1.2,
      })
    );
    mapBoard.rotation.x = -Math.PI / 2;
    mapBoard.position.y = BOARD_H + 0.004;
    mapGroup.add(mapBoard);

    // Rotating additive radar sweep wedge
    const radar = createRadarSweepDisk(1.88);
    radar.mesh.position.y = BOARD_H + 0.014;
    mapGroup.add(radar.mesh);

    // Stylized 3D campus landmark buildings (dark glass + glowing accent roof cap)
    const bldgMat = new THREE.MeshStandardMaterial({ color: '#1e2c48', metalness: 0.52, roughness: 0.26, envMapIntensity: 1.6 });
    const landmarks = [
      { label: '大恩館', x: 0.10, z: -0.22, w: 0.44, d: 0.28, h: 0.34, col: '#5cd8ee' },
      { label: '大孝館 205', x: -0.45, z: 0.34, w: 0.36, d: 0.26, h: 0.28, col: '#3df28e' },
      { label: '光華路 26 巷', x: -1.16, z: -0.05, w: 0.30, d: 0.24, h: 0.16, col: '#3df28e' },
      { label: '7-11 24H', x: 1.06, z: -0.82, w: 0.24, d: 0.22, h: 0.18, col: '#3df28e' },
      { label: '麥當勞', x: 0.72, z: -1.04, w: 0.24, d: 0.20, h: 0.16, col: '#ffd85e' },
      { label: '山仔后派出所', x: 1.48, z: 0.14, w: 0.32, d: 0.26, h: 0.26, col: '#5ca8ff' },
    ];
    landmarks.forEach((lm) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(lm.w, lm.h, lm.d), bldgMat);
      box.position.set(lm.x, BOARD_H + lm.h * 0.5, lm.z);
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(lm.w + 0.02, 0.02, lm.d + 0.02),
        new THREE.MeshStandardMaterial({ color: lm.col, emissive: lm.col, emissiveIntensity: 1.35, roughness: 0.2 })
      );
      cap.position.set(lm.x, BOARD_H + lm.h + 0.01, lm.z);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(0.66, 0.165),
        new THREE.MeshBasicMaterial({ map: makeMiniSignTex(lm.label, lm.col), transparent: true, side: THREE.DoubleSide, depthWrite: false })
      );
      sign.position.set(lm.x, BOARD_H + 0.72, lm.z);
      sign.renderOrder = 8;
      sign.userData.noShadow = true;
      mapGroup.add(box, cap, sign);
    });

    // 10 live interactive 3D spot pins + warning 30–50m privacy blur domes
    const pinObjs = SAFEPRIDE_SPOTS.map((sp, i) => {
      const pg = new THREE.Group();
      pg.position.set(sp.x, BOARD_H, sp.z);
      const col = new THREE.Color(sp.color);

      const stemMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.25, roughness: 0.24 });
      const headMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.0, roughness: 0.12 });
      const isWarn = sp.type === 'warning';
      const stemH = isWarn ? 0.28 : 0.44;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, stemH, 10), stemMat);
      stem.position.y = stemH * 0.5;
      pg.add(stem);

      const head = new THREE.Mesh(
        isWarn ? new THREE.OctahedronGeometry(0.085, 0) : new THREE.SphereGeometry(0.072, 16, 16),
        headMat
      );
      head.position.y = stemH + 0.08;
      pg.add(head);

      const haloRing = new THREE.Mesh(
        new THREE.RingGeometry(0.11, 0.155, 28),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
      );
      haloRing.rotation.x = -Math.PI / 2;
      haloRing.position.y = 0.018;
      haloRing.userData.noShadow = true;
      pg.add(haloRing);

      let dome = null;
      if (isWarn) {
        const dr = sp.blurR || 0.38;
        dome = new THREE.Mesh(
          new THREE.SphereGeometry(dr, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshBasicMaterial({
            color: col, transparent: true, opacity: 0.19,
            depthWrite: false, side: THREE.DoubleSide,
          })
        );
        dome.userData.noShadow = true;
        pg.add(dome);
        const rim = new THREE.Mesh(
          new THREE.RingGeometry(dr - 0.018, dr, 40),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
        );
        rim.rotation.x = -Math.PI / 2;
        rim.position.y = 0.015;
        rim.userData.noShadow = true;
        pg.add(rim);
      }

      mapGroup.add(pg);
      return { spot: sp, group: pg, head, headMat, stem, haloRing, dome, baseY: stemH + 0.08, phase: i * 0.65 };
    });

    // Pre-warmed pool of 6 anonymous user-dropped report pins (with 30–50m blur dome)
    const anonPool = Array.from({ length: 6 }, () => {
      const ag = new THREE.Group();
      ag.visible = false;
      const col = new THREE.Color('#ff80b5');
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.026, 0.36, 10),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.5 })
      );
      stem.position.y = 0.18;
      const head = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2 })
      );
      head.position.y = 0.44;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide })
      );
      dome.userData.noShadow = true;
      ag.add(stem, head, dome);
      mapGroup.add(ag);
      return { group: ag, head, dome };
    });

    // Animated emerald Safe Walking Route dodging all warning domes (光華路 26 巷 → 大孝館 → 大恩館 → 麥當勞 → 7-11 → 派出所)
    const routeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.16, BOARD_H + 0.06, -0.05),
      new THREE.Vector3(-0.78, BOARD_H + 0.08, 0.26),
      new THREE.Vector3(-0.45, BOARD_H + 0.09, 0.34),
      new THREE.Vector3(-0.14, BOARD_H + 0.08, 0.06),
      new THREE.Vector3(0.10, BOARD_H + 0.09, -0.22),
      new THREE.Vector3(0.46, BOARD_H + 0.08, -0.68),
      new THREE.Vector3(0.72, BOARD_H + 0.09, -1.04),
      new THREE.Vector3(1.06, BOARD_H + 0.09, -0.82),
      new THREE.Vector3(1.30, BOARD_H + 0.08, -0.34),
      new THREE.Vector3(1.48, BOARD_H + 0.08, 0.14),
    ]);
    const routeGroup = new THREE.Group();
    const routeTube = new THREE.Mesh(
      new THREE.TubeGeometry(routeCurve, 72, 0.036, 10, false),
      new THREE.MeshBasicMaterial({ color: '#3df28e', transparent: true, opacity: 0.85 })
    );
    routeTube.userData.noShadow = true;
    routeGroup.add(routeTube);
    const routeGlow = new THREE.Mesh(
      new THREE.TubeGeometry(routeCurve, 72, 0.072, 8, false),
      new THREE.MeshBasicMaterial({ color: '#3df28e', transparent: true, opacity: 0.20, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    routeGlow.userData.noShadow = true;
    routeGroup.add(routeGlow);

    // 5 glowing runner orbs gliding along the safe route
    const runners = Array.from({ length: 5 }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.058, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#d6ffea' })
      );
      m.userData.noShadow = true;
      routeGroup.add(m);
      return { mesh: m, offset: i / 5 };
    });
    mapGroup.add(routeGroup);

    // Left floating live spot detail card
    const spotCanvas = document.createElement('canvas');
    spotCanvas.width = 680;
    spotCanvas.height = 500;
    const spotTex = new THREE.CanvasTexture(spotCanvas);
    spotTex.colorSpace = THREE.SRGBColorSpace;
    spotTex.anisotropy = 8;
    const spotCard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 1.09),
      new THREE.MeshBasicMaterial({ map: spotTex, transparent: true, side: THREE.DoubleSide })
    );
    spotCard.position.set(-2.06, 1.88, -1.42);
    spotCard.rotation.y = 0.24;
    spotCard.userData.noShadow = true;
    scene.add(spotCard);

    // Upper-center-back anonymous privacy & anti-abuse rule card (clear of right console!)
    const anonCard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.65),
      new THREE.MeshBasicMaterial({ map: makeAnonRuleCardTex(), transparent: true, side: THREE.DoubleSide })
    );
    anonCard.position.set(0.45, 1.98, -2.05);
    anonCard.rotation.y = -0.06;
    anonCard.userData.noShadow = true;
    scene.add(anonCard);

    // Subtle volumetric fog & twin pride light shafts
    const mist = createVolumetricMist(scene, { layers: 4, width: 20, height: 5.2, zStart: -3.8, zStep: -2.0, yCenter: 2.0, color1: '#7a52d4', color2: '#3df28e', opacity: 0.14 });
    const shaftL = createVolumetricShaft({ width: 2.8, height: 7.8, pos: [-2.4, 3.6, -2.8], rot: [0, 0, -0.34], color: '#c28bff', opacity: 0.11 });
    const shaftR = createVolumetricShaft({ width: 2.6, height: 7.8, pos: [2.4, 3.6, -2.8], rot: [0, 0, 0.32], color: '#5cd8ee', opacity: 0.11 });
    scene.add(shaftL.mesh, shaftR.mesh);

    const refl = createPlanarReflector(ctx, scene, cam, { y: plinth.topY, hide: [floor.mesh, plinth.group] });
    attachPlanarReflection(plinth.inlayMat, refl, { strength: 0.56, distort: 0.008, fresnelPow: 2.2 });
    st.beforeRender = () => refl.update();

    // Camera beats framed left-of-center so right-side SafePride console never occludes the map!
    const cut = rig(cam, [
      { p: [0.18, 3.85, 8.25], t: [-0.08, 0.92, -0.25], fov: 34 },
      { p: [-0.62, 3.05, 7.15], t: [-0.25, 0.96, -0.30], fov: 34, ease: 2.6 },
      { p: [0.22, 5.55, 5.85], t: [0.05, 0.45, -0.22], fov: 35, ease: 2.8 },
    ], {
      ease: 2.6,
      orbit: true,
      drift: (s, P) => {
        P.x += Math.sin(s.t * 0.22) * 0.06;
        P.y += Math.sin(s.t * 0.19) * 0.03;
      },
    });

    ensureLiveUI();
    const sh = shell(ctx, st, 'pridemap', { scrimStrength: 0.38 });
    const _tmpVec = new THREE.Vector3();
    let lastSpotKey = '';

    return {
      update(s) {
        cut(s);
        radar.update(s.t);
        mist.update(s.t);
        shaftL.update(s.t);
        shaftR.update(s.t);

        const pm = LIVE.pridemap;
        // Cycle rainbow rim glow subtly
        const hue = (s.t * 0.08) % 1;
        prideRimMat.emissive.setHSL(hue, 0.85, 0.58);

        // Update 10 real campus pins according to live filter & selectedId
        const activeSpot = SAFEPRIDE_SPOTS.find((x) => x.id === pm.selectedId) || SAFEPRIDE_SPOTS[0];
        pinObjs.forEach((po) => {
          const matchFilter = pm.filter === 'all' || po.spot.type === pm.filter;
          const isSel = po.spot.id === activeSpot.id;
          po.group.scale.setScalar(matchFilter ? (isSel ? 1.28 : 1.0) : 0.36);
          po.head.position.y = po.baseY + Math.sin(s.t * 2.4 + po.phase) * 0.032 + (isSel ? 0.08 : 0);
          po.head.rotation.y = s.t * 1.1 + po.phase;
          po.haloRing.scale.setScalar(isSel ? 1.45 + Math.sin(s.t * 5.0) * 0.18 : 1.0 + Math.sin(s.t * 2.0 + po.phase) * 0.08);
          po.haloRing.material.opacity = matchFilter ? (isSel ? 0.95 : 0.48) : 0.12;
          po.headMat.emissiveIntensity = matchFilter ? (isSel ? 2.8 : 1.75) : 0.45;
          if (po.dome) {
            po.dome.visible = matchFilter;
            const pulse = 1.0 + Math.sin(s.t * 1.8 + po.phase) * 0.05;
            po.dome.scale.set(pulse, pulse, pulse);
            po.dome.material.opacity = isSel ? 0.30 : 0.17;
          }
        });

        // Update anonymous dropped pins
        const drops = pm.anonDrops || [];
        anonPool.forEach((ap, i) => {
          const d = drops[i];
          if (!d) { ap.group.visible = false; return; }
          ap.group.visible = true;
          ap.group.position.set(d.x, BOARD_H, d.z);
          ap.head.rotation.y = s.t * 2.4 + i;
          ap.head.position.y = 0.44 + Math.sin(s.t * 3.0 + i) * 0.04;
          const ds = 1.0 + Math.sin(s.t * 2.6 + i) * 0.06;
          ap.dome.scale.set(ds, ds, ds);
        });

        // Update animated safe walking route
        const showRoute = !!pm.showRoute;
        routeGroup.visible = showRoute;
        if (showRoute) {
          runners.forEach((r) => {
            const u = (s.t * 0.14 + r.offset) % 1;
            routeCurve.getPointAt(u, _tmpVec);
            r.mesh.position.copy(_tmpVec);
          });
        }

        // Redraw floating spot detail card only when spot / petition changes
        const key = `${activeSpot.id}|${pm.petitions}|${pm.dirty}`;
        if (key !== lastSpotKey) {
          lastSpotKey = key;
          pm.dirty = false;
          drawSpotCard(spotCanvas, activeSpot, pm.petitions || 0);
          spotTex.needsUpdate = true;
        }
        spotCard.position.y = 1.88 + Math.sin(s.t * 1.1) * 0.025;
        anonCard.position.y = 1.98 + Math.cos(s.t * 1.0) * 0.02;

        // Beat transitions subtly highlight key moments when not overridden
        if (!pm.manual && s.beat === 1 && s.at(1) > 0.3 && pm.selectedId !== 'seed-warn-huagang-side') {
          pm.selectedId = 'seed-warn-huagang-side';
          pm.dirty = true;
        } else if (!pm.manual && s.beat === 2 && s.at(2) > 0.3 && pm.selectedId !== 'seed-711-pccu') {
          pm.selectedId = 'seed-711-pccu';
          pm.dirty = true;
        }
        s.once('pridemap_ping', s.at(1) >= 0.4, () => playCueFoley('check', 0.45));

        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
