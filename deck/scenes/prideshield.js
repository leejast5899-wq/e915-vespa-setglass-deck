// Act 6: prideshield — SafePride 驕傲同行：5D 旁觀者介入法、假來電與一鍵偽裝脫身
// 3D Titanium Smartphone + Rainbow Shield + 5 elevated 5D holographic cards + Taiwan real hotlines.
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
  PRIDE_COLORS, SAFEPRIDE_5D, SAFEPRIDE_SCENARIOS, SAFEPRIDE_HOTLINES, makeRainbowShield3D,
} from './lib/safepride-kit.js';
import { LIVE, ensureLiveUI, playCueFoley } from './lib/live-demo.js';

const S = byId('prideshield');

function make5DCardTex(step, active = false) {
  return canvasTex(512, 620, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, active ? 'rgba(26, 38, 66, 0.96)' : 'rgba(14, 18, 34, 0.90)');
    bg.addColorStop(1, active ? 'rgba(14, 22, 42, 0.98)' : 'rgba(9, 12, 24, 0.92)');
    c.fillStyle = bg;
    rrect(c, 8, 8, W - 16, H - 16, 32);
    c.fill();
    c.strokeStyle = step.color;
    c.lineWidth = active ? 8 : 4;
    c.stroke();

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = step.color;
    c.font = font(900, 34, 'mono');
    c.fillText(`${step.num} · ${step.en.toUpperCase()}`, W * 0.5, 76);

    c.fillStyle = '#ffffff';
    c.font = font(900, 68, 'sans');
    c.fillText(step.zh, W * 0.5, 162);

    // Tag pill
    c.fillStyle = 'rgba(255,255,255,0.12)';
    rrect(c, 122, 222, 268, 48, 24);
    c.fill();
    c.fillStyle = step.color;
    c.font = font(800, 24, 'sans');
    c.fillText(step.tag, W * 0.5, 246);

    // Quote bubble
    c.fillStyle = 'rgba(255,255,255,0.08)';
    rrect(c, 36, 304, W - 72, 134, 20);
    c.fill();
    c.fillStyle = '#f8f6f0';
    c.font = font(700, 26, 'sans');
    const q = step.bubble;
    if (q.length > 13) {
      c.fillText(q.slice(0, 13), W * 0.5, 350);
      c.fillText(q.slice(13), W * 0.5, 392);
    } else {
      c.fillText(q, W * 0.5, 370);
    }

    // Bottom short tip
    c.fillStyle = '#c8d8f0';
    c.font = font(500, 22, 'sans');
    const tip = step.tip;
    for (let i = 0; i < 2; i++) {
      const ln = tip.slice(i * 15, (i + 1) * 15);
      if (ln) c.fillText(ln, W * 0.5, 492 + i * 38);
    }
  }, { srgb: true });
}

function drawPhoneScreen(canvas, mode, scenarioId) {
  const c = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);

  if (mode === 'fakecall') {
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#101b2e');
    bg.addColorStop(1, '#070a14');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Dynamic island
    c.fillStyle = '#000';
    rrect(c, W * 0.5 - 82, 22, 164, 42, 21);
    c.fill();

    c.textAlign = 'center';
    c.fillStyle = '#8ceeff';
    c.font = font(700, 24, 'mono');
    c.fillText('SafePride 5 秒假來電', W * 0.5, 136);

    // Caller avatar circle
    c.fillStyle = 'rgba(92,216,238,0.22)';
    c.beginPath(); c.arc(W * 0.5, 300, 88, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#5cd8ee';
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = '#ffffff';
    c.font = font(900, 58, 'sans');
    c.fillText('安', W * 0.5, 302);

    c.fillStyle = '#ffffff';
    c.font = font(900, 54, 'sans');
    c.fillText('室友小安', W * 0.5, 446);
    c.fillStyle = 'rgba(218,228,248,0.82)';
    c.font = font(500, 26, 'sans');
    c.fillText('行動電話・來電中…', W * 0.5, 504);

    // Prompt script
    c.fillStyle = 'rgba(255,255,255,0.08)';
    rrect(c, 42, 568, W - 84, 128, 22);
    c.fill();
    c.fillStyle = '#ffd696';
    c.font = font(700, 22, 'sans');
    c.fillText('接聽後自然說：', W * 0.5, 608);
    c.fillStyle = '#fff';
    c.font = font(600, 23, 'sans');
    c.fillText('「好！我到光華路 7-11 了！」', W * 0.5, 654);

    // Red decline & green accept circles
    c.fillStyle = '#e5484d';
    c.beginPath(); c.arc(146, 840, 56, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#30a46c';
    c.beginPath(); c.arc(W - 146, 840, 56, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff';
    c.font = font(800, 24, 'sans');
    c.fillText('掛斷', 146, 922);
    c.fillText('接聽', W - 146, 922);
    return;
  }

  if (mode === 'disguise') {
    // Clean, realistic CWA Taiwan Weather screen (double-Esc quick exit)
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#eef5fb');
    bg.addColorStop(1, '#d8e9f8');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Blue top header
    c.fillStyle = '#0b5cab';
    c.fillRect(0, 0, W, 118);
    c.fillStyle = '#000';
    rrect(c, W * 0.5 - 82, 22, 164, 38, 19);
    c.fill();
    c.textAlign = 'center';
    c.fillStyle = '#ffffff';
    c.font = font(800, 28, 'sans');
    c.fillText('交通部中央氣象署', W * 0.5, 90);

    c.fillStyle = '#0f2848';
    c.font = font(800, 34, 'sans');
    c.fillText('臺北市士林區・陽明山', W * 0.5, 198);
    c.fillStyle = '#0b5cab';
    c.font = font(900, 116, 'mono');
    c.fillText('18°', W * 0.5, 342);
    c.fillStyle = '#355070';
    c.font = font(700, 30, 'sans');
    c.fillText('多雲有霧・降雨機率 40%', W * 0.5, 442);

    const rows = [['今夜 22:00', '16° / 霧'], ['明日 08:00', '17° / 多雲'], ['明日 14:00', '21° / 晴時多雲']];
    rows.forEach(([t, v], i) => {
      const y = 524 + i * 96;
      c.fillStyle = '#ffffff';
      rrect(c, 36, y, W - 72, 74, 18);
      c.fill();
      c.textAlign = 'left';
      c.fillStyle = '#1f3652';
      c.font = font(700, 24, 'sans');
      c.fillText(t, 64, y + 38);
      c.textAlign = 'right';
      c.fillStyle = '#0b5cab';
      c.font = font(700, 24, 'sans');
      c.fillText(v, W - 64, y + 38);
    });

    c.textAlign = 'center';
    c.fillStyle = '#526880';
    c.font = font(700, 20, 'sans');
    c.fillText('連按兩下 Esc 立即偽裝跳轉此頁', W * 0.5, 906);
    return;
  }

  // Default: SafePride active scenario screen
  const sc = SAFEPRIDE_SCENARIOS.find((x) => x.id === scenarioId) || SAFEPRIDE_SCENARIOS[1];
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#161b34');
  bg.addColorStop(1, '#0d1122');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Rainbow top edge
  PRIDE_COLORS.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect((i * W) / 6, 0, W / 6 + 1, 14);
  });
  c.fillStyle = '#000';
  rrect(c, W * 0.5 - 82, 24, 164, 38, 19);
  c.fill();

  c.textAlign = 'left';
  c.fillStyle = '#3df28e';
  c.font = font(800, 22, 'mono');
  c.fillText('SAFEPRIDE 實境演練', 40, 112);

  c.fillStyle = '#ffffff';
  c.font = font(900, 34, 'sans');
  c.fillText(sc.label, 40, 174);

  c.fillStyle = 'rgba(255,255,255,0.08)';
  rrect(c, 36, 228, W - 72, 176, 22);
  c.fill();
  c.fillStyle = '#ffd696';
  c.font = font(700, 22, 'sans');
  c.fillText('常見情境', 60, 268);
  c.fillStyle = '#f8f6f0';
  c.font = font(700, 28, 'sans');
  c.fillText(sc.short, 60, 326);

  c.fillStyle = 'rgba(61,242,142,0.16)';
  rrect(c, 36, 444, W - 72, 248, 22);
  c.fill();
  c.strokeStyle = '#3df28e';
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = '#3df28e';
  c.font = font(800, 23, 'sans');
  c.fillText('建議安全應變', 60, 492);
  c.fillStyle = '#ffffff';
  c.font = font(600, 25, 'sans');
  for (let i = 0; i < 3; i++) {
    const ln = sc.safeTip.slice(i * 14, (i + 1) * 14);
    if (ln) c.fillText(ln, 60, 548 + i * 44);
  }

  // Bottom quick action chips
  c.fillStyle = '#5b4ee6';
  rrect(c, 36, 756, W - 72, 74, 20);
  c.fill();
  c.textAlign = 'center';
  c.fillStyle = '#ffffff';
  c.font = font(800, 26, 'sans');
  c.fillText('啟動 5 秒假來電脱身', W * 0.5, 794);

  c.fillStyle = 'rgba(255,255,255,0.12)';
  rrect(c, 36, 850, W - 72, 70, 20);
  c.fill();
  c.fillStyle = '#d4e2f8';
  c.font = font(700, 24, 'sans');
  c.fillText('連按兩下 Esc → 中央氣象署偽裝', W * 0.5, 886);
}

function makeHotlineCardTex() {
  return canvasTex(620, 520, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(14, 18, 34, 0.92)';
    rrect(c, 8, 8, W - 16, H - 16, 28);
    c.fill();
    c.strokeStyle = 'rgba(255, 118, 128, 0.65)';
    c.lineWidth = 4;
    c.stroke();

    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = '#ff8b94';
    c.font = font(800, 22, 'mono');
    c.fillText('台灣真實求助專線（免登入）', 36, 52);

    SAFEPRIDE_HOTLINES.forEach((hl, i) => {
      const y = 104 + i * 66;
      c.fillStyle = hl.urgent ? 'rgba(229,72,77,0.18)' : 'rgba(255,255,255,0.06)';
      rrect(c, 32, y - 24, W - 64, 54, 14);
      c.fill();
      c.fillStyle = hl.urgent ? '#ffb3b8' : '#8ceeff';
      c.font = font(900, 24, 'mono');
      c.fillText(hl.num, 48, y + 3);
      c.textAlign = 'right';
      c.fillStyle = '#f2f6ff';
      c.font = font(700, 20, 'sans');
      c.fillText(hl.label, W - 48, y + 3);
      c.textAlign = 'left';
    });
  }, { srgb: true });
}

export const prideshield = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 30, near: 0.05, far: 220,
      look: {
        tone: 'agx', exposure: 1.08, bloom: 0.40, threshold: 1.08, knee: 0.28,
        radius: 0.72, contrast: 1.08, saturation: 1.08, vignette: 0.22,
        grain: 0.005, ca: 0, halation: 0.20,
        lift: [0.010, 0.008, 0.024], gain: [1.03, 1.00, 1.05], warm: 0.04,
      },
    });
    const { scene, cam } = st;
    scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'night', envI: 1.56,
      fog: '#121328', density: 0.017,
      keyColor: '#f0e2ff', keyIntensity: 3.3, keyPos: [-4.6, 5.8, 4.6],
      rimColor: '#7ce4ff', rimIntensity: 2.9, rimPos: [5.2, 3.8, -4.4],
      violetColor: '#e879f9', violetIntensity: 2.2, violetPos: [-4.4, 3.0, -3.8],
      hemiIntensity: 0.62,
      backdropOpts: { top: '#0d0f22', mid: '#1f163b', bottom: '#241a32', glowL: '#4c1d5e', glowR: '#15445c' },
    });

    const floor = dampSlateFloor({ size: 54, color: '#141626', wetness: 0.56 });
    scene.add(floor.mesh);

    const plinth = kraftPlinth(W, { r: 2.35, h: 0.22, accent: PAL.neonPink });
    scene.add(plinth.group);

    // Sculpted 3D Pride Shield floating beside smartphone
    const shield = makeRainbowShield3D({ scale: 0.78 });
    shield.group.position.set(-0.56, 1.18, 0.05);
    scene.add(shield.group);

    // 3D Titanium Smartphone with dynamic screen canvas
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(0.68, 1.14, 0.28);
    phoneGroup.rotation.y = -0.18;
    phoneGroup.scale.setScalar(0.88);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 1.88, 0.095),
      new THREE.MeshStandardMaterial({ color: '#2b3042', metalness: 0.92, roughness: 0.16, envMapIntensity: 2.0 })
    );
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 512;
    screenCanvas.height = 980;
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = 8;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 1.72),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    screen.position.z = 0.052;
    phoneGroup.add(body, screen);
    scene.add(phoneGroup);

    // 5 elevated semicircular 5D Bystander holo-cards fanned cleanly ABOVE shield + phone
    const cards5d = SAFEPRIDE_5D.map((step, i) => {
      const ang = -0.78 + i * 0.39;
      const r = 2.65;
      const activeTex = make5DCardTex(step, true);
      const idleTex = make5DCardTex(step, false);
      const mat = new THREE.MeshBasicMaterial({ map: idleTex, transparent: true, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 1.09), mat);
      const basePos = new THREE.Vector3(Math.sin(ang) * r, 2.52 + (i === 2 ? 0.10 : 0), -Math.cos(ang) * r + 0.92);
      mesh.position.copy(basePos);
      mesh.rotation.y = ang * 0.56;
      mesh.userData.noShadow = true;
      scene.add(mesh);
      return { step, mesh, mat, activeTex, idleTex, basePos, phase: i * 0.8 };
    });

    // Left floating Taiwan real hotline card
    const hotlineCard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 1.16),
      new THREE.MeshBasicMaterial({ map: makeHotlineCardTex(), transparent: true, side: THREE.DoubleSide })
    );
    hotlineCard.position.set(-2.06, 1.24, 0.18);
    hotlineCard.rotation.y = 0.24;
    hotlineCard.userData.noShadow = true;
    scene.add(hotlineCard);

    const mist = createVolumetricMist(scene, { layers: 4, width: 18, height: 5.0, zStart: -3.5, zStep: -2.0, yCenter: 2.0, color1: '#f0549e', color2: '#5cd8ee', opacity: 0.14 });
    const shaftL = createVolumetricShaft({ width: 2.6, height: 7.6, pos: [-2.2, 3.5, -2.6], rot: [0, 0, -0.32], color: '#f0549e', opacity: 0.10 });
    const shaftR = createVolumetricShaft({ width: 2.6, height: 7.6, pos: [2.2, 3.5, -2.6], rot: [0, 0, 0.30], color: '#5cd8ee', opacity: 0.10 });
    scene.add(shaftL.mesh, shaftR.mesh);

    const refl = createPlanarReflector(ctx, scene, cam, { y: plinth.topY, hide: [floor.mesh, plinth.group] });
    attachPlanarReflection(plinth.inlayMat, refl, { strength: 0.56, distort: 0.008, fresnelPow: 2.2 });
    st.beforeRender = () => refl.update();

    const cut = rig(cam, [
      { p: [0.18, 1.88, 7.65], t: [-0.08, 1.56, -0.35], fov: 34 },
      { p: [0.58, 1.58, 6.25], t: [-0.02, 1.28, -0.05], fov: 33, ease: 2.6 },
      { p: [-0.15, 2.15, 7.85], t: [-0.08, 1.72, -0.55], fov: 34, ease: 2.8 },
    ], {
      ease: 2.6,
      orbit: true,
      drift: (s, P) => {
        P.x += Math.sin(s.t * 0.24) * 0.05;
        P.y += Math.cos(s.t * 0.20) * 0.025;
      },
    });

    ensureLiveUI();
    const sh = shell(ctx, st, 'prideshield', { scrimStrength: 0.38 });
    let lastPhoneKey = '';

    return {
      update(s) {
        cut(s);
        shield.update(s.t);
        shield.group.position.y = 1.18 + Math.sin(s.t * 1.4) * 0.04;
        phoneGroup.position.y = 1.14 + Math.cos(s.t * 1.3) * 0.03;
        mist.update(s.t);
        shaftL.update(s.t);
        shaftR.update(s.t);

        const ps = LIVE.prideshield;
        // Auto-showcase fake call on beat 1 and CWA disguise on beat 2 when user hasn't manually overridden
        if (!ps.manual) {
          if (s.beat === 0 && ps.phoneMode !== 'scenario') { ps.phoneMode = 'scenario'; ps.dirty = true; }
          else if (s.beat === 1 && s.at(1) > 0.2 && ps.phoneMode !== 'fakecall') { ps.phoneMode = 'fakecall'; ps.dirty = true; }
          else if (s.beat === 2 && s.at(2) > 0.2 && ps.phoneMode !== 'disguise') { ps.phoneMode = 'disguise'; ps.dirty = true; }
        }

        const pKey = `${ps.phoneMode}|${ps.scenario}|${ps.dirty}`;
        if (pKey !== lastPhoneKey) {
          lastPhoneKey = pKey;
          ps.dirty = false;
          drawPhoneScreen(screenCanvas, ps.phoneMode, ps.scenario);
          screenTex.needsUpdate = true;
        }

        // Highlight active 5D card
        cards5d.forEach((c) => {
          const isOn = c.step.id === ps.active5d;
          c.mat.map = isOn ? c.activeTex : c.idleTex;
          c.mesh.scale.setScalar(isOn ? 1.12 : 0.94);
          c.mesh.position.y = c.basePos.y + Math.sin(s.t * 1.3 + c.phase) * 0.03 + (isOn ? 0.12 : 0);
          c.mesh.position.z = c.basePos.z + (isOn ? 0.30 : 0);
        });
        hotlineCard.position.y = 1.24 + Math.sin(s.t * 1.0) * 0.02;

        s.once('shield_ping', s.at(1) >= 0.4, () => playCueFoley('check', 0.45));
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
