// Act 7: setprevis — 204 教室 3D 打光與機位預演（實景測繪 7.64×7.725×2.775m 微縮模型 × 黑板粉筆平面圖 × 動態焦段視錐 × 鏡位卡匯出）
import * as THREE from 'three';
import { stage, E, lerp } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { canvasTex, rrect, font } from './lib/paper-kit.js';
import {
  cinemaWorld, dampSlateFloor, createLocalEnvProbe,
  createPlanarReflector, attachPlanarReflection,
  createVolumetricMist, createVolumetricShaft,
} from './lib/pbr-studio.js';
import { kraftPlinth, paperCinemaRig } from './lib/vespa-setglass-kit.js';
import { LIVE, ensureLiveUI, syncAutoState, playCueFoley } from './lib/live-demo.js';

const S = byId('setprevis');

const ROOM_W = 7.64, ROOM_D = 7.725, ROOM_H = 2.775;
const SC = 0.42; // 3.21 × 3.24 × 1.17 m diorama
const RW = ROOM_W * SC, RD = ROOM_D * SC, RH = ROOM_H * SC;
const toD = (rx, rz) => [(rx - ROOM_W * 0.5) * SC, (rz - ROOM_D * 0.5) * SC];

const DESK_GROUPS = [
  { label: 'A', x: 1.95, z: 2.35, ry: 0.14 },
  { label: 'B', x: 4.55, z: 2.15, ry: -0.10 },
  { label: 'C', x: 1.80, z: 5.05, ry: -0.06 },
  { label: 'D', x: 4.95, z: 5.35, ry: 0.18 },
  { label: 'E', x: 3.45, z: 3.85, ry: 0.0 },
];

const PREVIS_PRESETS = {
  scout: {
    label: '勘景柔光', key: '#fff2d8', fill: '#cfe8ff', back: '#f3d65f',
    keyI: 2.2, fillI: 1.5, backI: 1.2, winCol: '#cde6f2', winI: 0.9, fluoI: 0.85,
    fog: '#0f1c19', amb: '#cde2dc', tempLabel: '5600K 窗光 + 日光燈',
  },
  threepoint: {
    label: '標準三點', key: '#ffdfa0', fill: '#9fd8f0', back: '#ffe59c',
    keyI: 3.5, fillI: 1.1, backI: 2.8, winCol: '#6d9cb0', winI: 0.42, fluoI: 0.22,
    fog: '#101b18', amb: '#b8d0c8', tempLabel: 'Key 4300K / Rim 5600K',
  },
  dusk: {
    label: '黃昏窗光', key: '#ffae60', fill: '#648ec4', back: '#ffd08a',
    keyI: 3.9, fillI: 0.9, backI: 2.4, winCol: '#ff9e52', winI: 1.45, fluoI: 0.14,
    fog: '#1b1818', amb: '#c8b4a0', tempLabel: '3200K 夕陽 + 4600K WB',
  },
  night: {
    label: '夜戲冷藍', key: '#7ad4f8', fill: '#2c5884', back: '#ffb870',
    keyI: 3.4, fillI: 0.75, backI: 2.7, winCol: '#2e6a9c', winI: 0.58, fluoI: 0.08,
    fog: '#0b1420', amb: '#7ca2c0', tempLabel: '3800K WB + 1/2 CTB',
  },
};

function makeFloorplanTex() {
  return canvasTex(1024, 1024, (c, W, H) => {
    c.fillStyle = '#17302a';
    c.fillRect(0, 0, W, H);
    // Subtle chalk slate vignette
    const g = c.createRadialGradient(W * 0.5, H * 0.5, 60, W * 0.5, H * 0.5, W * 0.72);
    g.addColorStop(0, 'rgba(52,96,82,0.42)');
    g.addColorStop(1, 'rgba(10,24,20,0.45)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // 1m chalk grid
    c.strokeStyle = 'rgba(243,241,232,0.12)';
    c.lineWidth = 2;
    const stepX = (W - 96) / ROOM_W;
    const stepZ = (H - 96) / ROOM_D;
    for (let i = 0; i <= 8; i++) {
      const x = 48 + i * stepX;
      c.beginPath(); c.moveTo(x, 48); c.lineTo(x, H - 48); c.stroke();
      const y = 48 + i * stepZ;
      c.beginPath(); c.moveTo(48, y); c.lineTo(W - 48, y); c.stroke();
    }

    // Outer room chalk border
    c.strokeStyle = 'rgba(243,241,232,0.82)';
    c.lineWidth = 5;
    c.strokeRect(48, 48, W - 96, H - 96);

    // Blackboard & podium highlight at top (north)
    c.fillStyle = '#0f231e';
    c.fillRect(190, 48, W - 380, 32);
    c.strokeStyle = '#a97f4f';
    c.lineWidth = 4;
    c.strokeRect(190, 48, W - 380, 32);

    // Window notches on left wall (west)
    c.strokeStyle = '#93cfe9';
    c.lineWidth = 8;
    for (const wy of [190, 410, 630]) {
      c.beginPath(); c.moveTo(48, wy); c.lineTo(48, wy + 150); c.stroke();
    }

    // Chalk labels
    c.fillStyle = 'rgba(243,241,232,0.72)';
    c.font = font(600, 26, 'sans');
    c.textAlign = 'center';
    c.fillText('黑板 / 講台  7.64m', W * 0.5, 118);
    c.save();
    c.translate(92, H * 0.5);
    c.rotate(-Math.PI / 2);
    c.fillStyle = 'rgba(147,207,233,0.88)';
    c.fillText('窗光側  7.725m', 0, 0);
    c.restore();

    // Floorplan chalk corner ticks
    c.fillStyle = 'rgba(243,214,95,0.88)';
    c.font = font(600, 22, 'mono');
    c.textAlign = 'right';
    c.fillText('ROOM 204 · 1:1 MEASURED', W - 66, H - 68);
  });
}

function makeBlueprintCardTex() {
  return canvasTex(768, 960, (c, W, H) => {
    c.fillStyle = '#142c26';
    rrect(c, 0, 0, W, H, 28); c.fill();
    c.strokeStyle = 'rgba(243,241,232,0.34)';
    c.lineWidth = 4;
    rrect(c, 10, 10, W - 20, H - 20, 22); c.stroke();
    // Wooden chalk-tray accent top/bottom
    c.fillStyle = '#a97f4f';
    c.fillRect(10, H - 28, W - 20, 18);

    c.fillStyle = '#f3d65f';
    c.font = font(700, 24, 'mono');
    c.fillText('PREVIS · CHALK FLOORPLAN', 44, 62);
    c.fillStyle = '#f3f1e8';
    c.font = font(700, 44, 'sans');
    c.fillText('204 教室實景測繪圖', 44, 118);
    c.fillStyle = '#b3c6bc';
    c.font = font(500, 22, 'mono');
    c.fillText('7.64 × 7.725 × 2.775 m  |  WebGL2 GI', 44, 158);

    // Mini chalk room plot
    const px = 76, py = 200, pw = W - 152, ph = 520;
    c.fillStyle = '#1f3d34';
    rrect(c, px, py, pw, ph, 14); c.fill();
    c.strokeStyle = 'rgba(243,241,232,0.8)';
    c.lineWidth = 3.5;
    c.strokeRect(px, py, pw, ph);

    // Grid
    c.strokeStyle = 'rgba(243,241,232,0.14)';
    c.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) {
      c.beginPath(); c.moveTo(px + pw * i / 6, py); c.lineTo(px + pw * i / 6, py + ph); c.stroke();
      c.beginPath(); c.moveTo(px, py + ph * i / 6); c.lineTo(px + pw, py + ph * i / 6); c.stroke();
    }
    // Windows left
    c.strokeStyle = '#93cfe9'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(px, py + 70); c.lineTo(px, py + 170); c.stroke();
    c.beginPath(); c.moveTo(px, py + 215); c.lineTo(px, py + 315); c.stroke();
    c.beginPath(); c.moveTo(px, py + 360); c.lineTo(px, py + 460); c.stroke();

    // Desk rectangles (chalk outline)
    c.fillStyle = 'rgba(169,127,79,0.52)';
    c.strokeStyle = 'rgba(243,241,232,0.72)';
    c.lineWidth = 2;
    DESK_GROUPS.forEach((d) => {
      const dx = px + (d.x / ROOM_W) * pw;
      const dy = py + (d.z / ROOM_D) * ph;
      c.save(); c.translate(dx, dy); c.rotate(d.ry);
      c.fillRect(-44, -22, 88, 44); c.strokeRect(-44, -22, 88, 44);
      c.restore();
    });

    // Camera frustum cone (blue)
    const cx = px + 0.30 * pw, cy = py + 0.80 * ph;
    const ax = px + 0.62 * pw, ay = py + 0.50 * ph;
    c.fillStyle = 'rgba(147,207,233,0.16)';
    c.strokeStyle = '#93cfe9'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(px + 0.44 * pw, py + 0.22 * ph); c.lineTo(px + 0.90 * pw, py + 0.48 * ph); c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = '#93cfe9';
    c.beginPath(); c.arc(cx, cy, 13, 0, Math.PI * 2); c.fill();

    // Lights (yellow) + dashed throw lines
    const lights = [
      [px + 0.22 * pw, py + 0.36 * ph, 'Key'],
      [px + 0.78 * pw, py + 0.74 * ph, 'Fill'],
      [px + 0.72 * pw, py + 0.22 * ph, 'Rim'],
    ];
    lights.forEach(([lx, ly, lbl]) => {
      c.setLineDash([8, 7]);
      c.strokeStyle = 'rgba(243,214,95,0.68)';
      c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(lx, ly); c.lineTo(ax, ay); c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#f3d65f';
      c.beginPath(); c.arc(lx, ly, 12, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f3f1e8';
      c.font = font(600, 18, 'mono');
      c.fillText(lbl, lx + 16, ly + 6);
    });

    // Actors (pink)
    for (const [mx, my, lbl] of [[ax, ay, 'A'], [px + 0.68 * pw, py + 0.68 * ph, 'B']]) {
      c.fillStyle = '#f4a199';
      c.beginPath(); c.arc(mx, my, 11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#f3f1e8'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#f3f1e8';
      c.font = font(700, 18, 'mono');
      c.fillText(lbl, mx + 14, my - 8);
    }

    // Legend row
    const ly0 = 768;
    const legs = [['#f3d65f', '燈具 (最多 8 盞)'], ['#93cfe9', '攝影機位 / 視錐'], ['#f4a199', '演員站位']];
    legs.forEach(([col, txt], i) => {
      const lx = 58 + i * 228;
      c.fillStyle = col;
      c.beginPath(); c.arc(lx, ly0, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f3f1e8';
      c.font = font(600, 22, 'sans');
      c.fillText(txt, lx + 20, ly0 + 8);
    });

    // Footer tags
    c.fillStyle = 'rgba(243,241,232,0.10)';
    rrect(c, 44, 818, W - 88, 92, 16); c.fill();
    c.fillStyle = '#f3d65f';
    c.font = font(700, 22, 'sans');
    c.fillText('支援：Web Worker 光能傳遞 · 假色曝光 · 單點測光', 70, 858);
    c.fillStyle = '#b3c6bc';
    c.font = font(500, 20, 'sans');
    c.fillText('本機自動存檔 · 復原/重做 · 輸出 1080p 鏡位卡 JPG', 70, 892);
  });
}

function drawShotCardCanvas(ctx, W, H, focal, presetId, fcOn) {
  const pr = PREVIS_PRESETS[presetId] || PREVIS_PRESETS.threepoint;
  ctx.fillStyle = '#0f1b17';
  rrect(ctx, 0, 0, W, H, 28); ctx.fill();
  ctx.strokeStyle = fcOn ? '#ff6a3d' : '#f3d65f';
  ctx.lineWidth = 4;
  rrect(ctx, 8, 8, W - 16, H - 16, 22); ctx.stroke();

  // Header
  ctx.fillStyle = fcOn ? '#ff6a3d' : '#f3d65f';
  ctx.font = font(700, 22, 'mono');
  ctx.fillText(fcOn ? 'SHOT CARD · FALSE COLOR PREVIEW' : 'SETGLASS · 鏡位卡 JPG 輸出預覽', 36, 52);
  ctx.fillStyle = '#f3f1e8';
  ctx.font = font(700, 38, 'sans');
  ctx.fillText(`S1-01｜${pr.label}`, 36, 102);

  // Mock viewport thumbnail (top half)
  const vx = 36, vy = 128, vw = W - 72, vh = 320;
  const grad = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
  if (fcOn) {
    grad.addColorStop(0, '#2948c4');
    grad.addColorStop(0.32, '#24b47e');
    grad.addColorStop(0.55, '#c9cbd0');
    grad.addColorStop(0.76, '#f2c94c');
    grad.addColorStop(1, '#eb3d34');
  } else if (presetId === 'dusk') {
    grad.addColorStop(0, '#3a221c');
    grad.addColorStop(0.5, '#8c5328');
    grad.addColorStop(1, '#ffbe6e');
  } else if (presetId === 'night') {
    grad.addColorStop(0, '#0a1424');
    grad.addColorStop(0.55, '#19456b');
    grad.addColorStop(1, '#58b8e2');
  } else {
    grad.addColorStop(0, '#18322a');
    grad.addColorStop(0.5, '#3b5c4d');
    grad.addColorStop(1, '#e8cf9a');
  }
  ctx.fillStyle = grad;
  rrect(ctx, vx, vy, vw, vh, 14); ctx.fill();
  // Rule-of-thirds frame lines
  ctx.strokeStyle = 'rgba(243,241,232,0.38)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(vx + vw / 3, vy); ctx.lineTo(vx + vw / 3, vy + vh);
  ctx.moveTo(vx + vw * 2 / 3, vy); ctx.lineTo(vx + vw * 2 / 3, vy + vh);
  ctx.moveTo(vx, vy + vh / 3); ctx.lineTo(vx + vw, vy + vh / 3);
  ctx.moveTo(vx, vy + vh * 2 / 3); ctx.lineTo(vx + vw, vy + vh * 2 / 3);
  ctx.stroke();

  // Mini focal badge inside viewport
  ctx.fillStyle = 'rgba(13,18,16,0.78)';
  rrect(ctx, vx + 16, vy + 16, 178, 44, 10); ctx.fill();
  ctx.fillStyle = '#93cfe9';
  ctx.font = font(700, 22, 'mono');
  ctx.fillText(`${focal}mm · T2.8`, vx + 30, vy + 46);

  // Spec grid
  ctx.fillStyle = '#f3f1e8';
  ctx.font = font(600, 26, 'mono');
  ctx.fillText(`LENS   ${focal}mm Full-Frame (16:9)`, 36, 504);
  ctx.fillText(`COLOR  ${pr.tempLabel}`, 36, 548);
  ctx.fillStyle = '#b3c6bc';
  ctx.font = font(500, 22, 'sans');
  ctx.fillText('1 Softbox Key (70%)  ·  2 Panel Fill (7%)  ·  3 COB Rim (6%)', 36, 598);

  // Exposure bar at bottom
  ctx.fillStyle = '#17302a';
  rrect(ctx, 36, 628, W - 72, 72, 14); ctx.fill();
  const fcCols = ['#3654d1', '#2db37a', '#d8dadf', '#f3d65f', '#e8483c'];
  fcCols.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(58 + i * 116, 648, 104, 16);
  });
  ctx.fillStyle = '#f3f1e8';
  ctx.font = font(500, 19, 'mono');
  ctx.fillText('IRE -2   42   70   85   100+   (假色曝光參考)', 58, 688);
}

function makeFrustumGeo(focal = 35, depth = 1.65) {
  // Full-frame 36×20.25mm (16:9) sensor angle -> half-width / half-height at `depth`
  const hRad = 2 * Math.atan(36 / (2 * focal));
  const vRad = 2 * Math.atan(20.25 / (2 * focal));
  const hw = Math.tan(hRad * 0.5) * depth;
  const hh = Math.tan(vRad * 0.5) * depth;
  const pts = [
    0, 0, 0,  -hw, hh, depth,
    0, 0, 0,   hw, hh, depth,
    0, 0, 0,   hw, -hh, depth,
    0, 0, 0,  -hw, -hh, depth,
    -hw, hh, depth,   hw, hh, depth,
    hw, hh, depth,    hw, -hh, depth,
    hw, -hh, depth,  -hw, -hh, depth,
    -hw, -hh, depth, -hw, hh, depth,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

export const setprevis = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, {
      sky: null, fov: 30, near: 0.05, far: 200,
      look: {
        tone: 'agx', exposure: 1.05, bloom: 0.52, threshold: 0.88, knee: 0.55, radius: 0.88,
        contrast: 1.06, saturation: 1.04, vignette: 0.25, grain: 0.02, ca: 0.0012, halation: 0.36,
        lift: [0.004, 0.012, 0.010], gain: [1.03, 1.01, 0.96], warm: 0.08,
      },
    });
    const { scene, cam } = st; scene.add(cam);

    const W = cinemaWorld(ctx, scene, {
      envPreset: 'studio', envI: 1.48,
      fog: '#0f1c19', density: 0.021,
      keyColor: '#ffdfa0', keyIntensity: 3.1, keyPos: [-4.4, 5.8, 4.2],
      rimColor: '#93cfe9', rimIntensity: 2.8, rimPos: [4.8, 3.8, -3.6],
      violetColor: '#f3d65f', violetIntensity: 1.7, violetPos: [-2.2, 2.2, 1.6],
      hemiIntensity: 0.62,
      backdropOpts: { top: '#0a1412', mid: '#17302a', bottom: '#233830', glowL: '#3a3012', glowR: '#122f3c' },
    });

    const floor = dampSlateFloor({ size: 50, color: '#0f1715', wetness: 0.80 });
    scene.add(floor.mesh);

    // Subtle chalk plinth echoing the blackboard design language
    const plinth = kraftPlinth(W, { r: 2.48, h: 0.16, accent: '#f3d65f' });
    plinth.group.position.set(-0.22, 0, -0.18);
    scene.add(plinth.group);

    // 204 Classroom Cutaway Diorama resting on plinth.topY
    const room = new THREE.Group();
    room.position.set(-0.22, plinth.topY + 0.01, -0.18);
    scene.add(room);

    const fpTex = makeFloorplanTex();
    const roomFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(RW, RD),
      new THREE.MeshStandardMaterial({ map: fpTex, roughness: 0.72, metalness: 0.08 }),
    );
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.receiveShadow = true;
    room.add(roomFloor);

    // L-shaped cutaway walls (North chalkboard wall + West window wall)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#c4c7bd', roughness: 0.88, metalness: 0.04 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(RW, RH, 0.07), wallMat);
    backWall.position.set(0, RH * 0.5, -RD * 0.5);
    backWall.castShadow = true; backWall.receiveShadow = true;
    room.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.07, RH, RD), wallMat);
    leftWall.position.set(-RW * 0.5, RH * 0.5, 0);
    leftWall.castShadow = true; leftWall.receiveShadow = true;
    room.add(leftWall);

    // Blackboard + wooden chalk tray + podium + classroom TV
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(RW * 0.56, RH * 0.44, 0.03),
      new THREE.MeshStandardMaterial({ color: '#142c24', roughness: 0.82, metalness: 0.05 }),
    );
    board.position.set(-0.08, RH * 0.54, -RD * 0.5 + 0.05);
    room.add(board);

    const woodMat = new THREE.MeshStandardMaterial({ color: '#a97f4f', roughness: 0.66, metalness: 0.06 });
    const tray = new THREE.Mesh(new THREE.BoxGeometry(RW * 0.58, 0.035, 0.075), woodMat);
    tray.position.set(-0.08, RH * 0.31, -RD * 0.5 + 0.07);
    room.add(tray);

    const podium = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.40, 0.32), woodMat);
    podium.position.set(0.62, 0.20, -RD * 0.5 + 0.44);
    podium.castShadow = true;
    room.add(podium);

    const tv = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.34, 0.035),
      new THREE.MeshStandardMaterial({ color: '#171c22', emissive: '#1e3a4c', emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.5 }),
    );
    tv.position.set(1.18, RH * 0.58, -RD * 0.5 + 0.06);
    room.add(tv);

    // Three frosted windows on West wall (emissive shifts with preset!)
    const winMat = new THREE.MeshStandardMaterial({
      color: '#cde6f2', emissive: '#cde6f2', emissiveIntensity: 0.9, roughness: 0.18, metalness: 0.12,
    });
    for (const wz of [-0.95, 0.0, 0.95]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.035, RH * 0.56, 0.72), winMat);
      pane.position.set(-RW * 0.5 + 0.045, RH * 0.54, wz);
      room.add(pane);
    }

    // Floating overhead fluorescent ceiling bars (cutaway cue)
    const fluoMat = new THREE.MeshBasicMaterial({ color: '#f4f6ee', transparent: true, opacity: 0.85 });
    for (const fz of [-0.9, 0.25]) {
      for (const fx of [-0.72, 0.72]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.05), fluoMat);
        bar.position.set(fx, RH + 0.02, fz);
        bar.userData.noShadow = true;
        room.add(bar);
      }
    }

    // 5 Rotated Desk Groups (A–E)
    const legMat = new THREE.MeshStandardMaterial({ color: '#2b3230', roughness: 0.6, metalness: 0.5 });
    DESK_GROUPS.forEach((d) => {
      const [dx, dz] = toD(d.x, d.z);
      const dg = new THREE.Group();
      dg.position.set(dx, 0, dz);
      dg.rotation.y = d.ry;
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.036, 0.34), woodMat);
      top.position.y = 0.28;
      top.castShadow = true; top.receiveShadow = true;
      dg.add(top);
      for (const lx of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.26), legMat);
        leg.position.set(lx, 0.14, 0);
        dg.add(leg);
      }
      room.add(dg);
    });

    // Two stylized Actors + glowing pink chalk rings (#f4a199)
    const actorBodyMat = new THREE.MeshStandardMaterial({ color: '#d8ccc2', roughness: 0.68, metalness: 0.08 });
    const ringPinkMat = new THREE.MeshBasicMaterial({ color: '#f4a199', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    function makeActor(rx, rz, sitting = false) {
      const [ax, az] = toD(rx, rz);
      const g = new THREE.Group();
      g.position.set(ax, 0, az);
      const h = sitting ? 0.42 : 0.62;
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, h * 0.62, 16), actorBodyMat);
      torso.position.y = h * 0.35 + (sitting ? 0.12 : 0.08);
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), actorBodyMat);
      head.position.y = h + (sitting ? 0.10 : 0.06);
      head.castShadow = true;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.185, 32), ringPinkMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.012;
      ring.userData.noShadow = true;
      g.add(torso, head, ring);
      room.add(g);
      return g;
    }
    const actorA = makeActor(4.86, 3.95, false);
    makeActor(4.95, 5.10, true);

    // 3-Point Cinema Light Rig (Key softbox, Fill panel, Back rim COB)
    function makeLightFixture(rx, rz, y, colorHex, labelColor) {
      const [lx, lz] = toD(rx, rz);
      const g = new THREE.Group();
      g.position.set(lx, 0, lz);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, y, 8), legMat);
      stand.position.y = y * 0.5;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.10, 0.14, 24),
        new THREE.MeshBasicMaterial({ color: labelColor, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.014;
      ring.userData.noShadow = true;
      const headMat = new THREE.MeshStandardMaterial({
        color: '#222628', emissive: colorHex, emissiveIntensity: 2.2, roughness: 0.35, metalness: 0.3,
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), headMat);
      head.position.y = y;
      // Soft gradient volumetric light cone aimed along local +Z (no harsh flat end seam)
      const coneMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(colorHex) }, uOpacity: { value: 0.14 } },
        vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
          void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uColor; uniform float uOpacity;
          void main(){ float f=pow(max(vUv.y,0.),1.6)*smoothstep(0.,0.22,vUv.y); float edge=pow(abs(dot(vN,vV)),0.85); gl_FragColor=vec4(uColor, f*edge*uOpacity); }`,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.18, 20, 1, true), coneMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = 0.62;
      cone.userData.noShadow = true;
      head.add(cone);
      g.add(stand, ring, head);
      // Aim head toward actor A
      const tgt = new THREE.Vector3(actorA.position.x, 0.5, actorA.position.z);
      head.lookAt(room.position.x + tgt.x, room.position.y + tgt.y, room.position.z + tgt.z);
      room.add(g);
      return { g, head, headMat, coneMat, tgt };
    }
    const keyFix = makeLightFixture(2.15, 2.75, 0.88, '#ffdfa0', '#f3d65f');
    const fillFix = makeLightFixture(6.35, 5.95, 0.72, '#9fd8f0', '#f3d65f');
    const backFix = makeLightFixture(5.85, 1.65, 1.02, '#ffe59c', '#f3d65f');

    // Cinema Camera Rig + dynamic focal-length wireframe frustum (#93cfe9)
    const [camX, camZ] = toD(2.15, 6.25);
    const camGroup = new THREE.Group();
    camGroup.position.set(camX, 0, camZ);
    const camRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.19, 28),
      new THREE.MeshBasicMaterial({ color: '#93cfe9', transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
    );
    camRing.rotation.x = -Math.PI / 2;
    camRing.position.y = 0.014;
    camRing.userData.noShadow = true;
    const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.52, 8), legMat);
    tripod.position.y = 0.26;
    const cineRig = paperCinemaRig(W, { scale: 0.42, showAudioTray: false });
    cineRig.group.position.y = 0.52;
    camGroup.add(camRing, tripod, cineRig.group);
    room.add(camGroup);

    const frustumMat = new THREE.LineBasicMaterial({ color: '#93cfe9', transparent: true, opacity: 0.78 });
    let curFocal = 35;
    const frustum = new THREE.LineSegments(makeFrustumGeo(curFocal, 1.12), frustumMat);
    frustum.position.set(0, 0.56, 0.08);
    camGroup.add(frustum);
    // Point camera group directly toward Actor A
    camGroup.lookAt(room.position.x + actorA.position.x, room.position.y, room.position.z + actorA.position.z);

    // Left-back floating Chalkboard Floorplan Card (clear of West wall across all angles)
    const bpTex = makeBlueprintCardTex();
    const bpCard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 1.90),
      new THREE.MeshBasicMaterial({ map: bpTex, transparent: true, opacity: 0.95, side: THREE.DoubleSide }),
    );
    bpCard.position.set(-2.98, 1.64, -1.78);
    bpCard.rotation.y = 0.34;
    bpCard.userData.noShadow = true;
    scene.add(bpCard);

    // Right-front 3D Shot Card (pre-warmed! visible=true always, collapsed via scale+y)
    const scCanvas = document.createElement('canvas');
    scCanvas.width = 768; scCanvas.height = 736;
    const scCtx = scCanvas.getContext('2d');
    drawShotCardCanvas(scCtx, scCanvas.width, scCanvas.height, 35, 'threepoint', false);
    const scTex = new THREE.CanvasTexture(scCanvas);
    scTex.colorSpace = THREE.SRGBColorSpace;
    const shotCard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 1.50),
      new THREE.MeshBasicMaterial({ map: scTex, transparent: true, opacity: 0.98, side: THREE.DoubleSide }),
    );
    shotCard.position.set(1.88, -4.0, 0.85);
    shotCard.rotation.y = -0.34;
    shotCard.scale.setScalar(0.0001);
    shotCard.userData.noShadow = true;
    scene.add(shotCard);

    let lastCardKey = '35|threepoint|0';

    const cut = rig(cam, [
      { p: [-0.35, 2.38, 6.45], t: [-0.08, 0.72, -0.25], fov: 35 },
      { p: [0.58, 1.92, 5.75], t: [-0.15, 0.68, -0.18], fov: 34, ease: 2.6 },
      { p: [0.22, 1.85, 6.15], t: [0.18, 0.84, -0.05], fov: 35, ease: 2.6 },
    ], {
      ease: 2.6,
      orbit: true,
      drift: (s, P) => {
        P.x += Math.sin(s.t * 0.22) * 0.08;
      },
    });

    ensureLiveUI();
    const refl = createPlanarReflector(ctx, scene, cam, { y: 0.01, hide: [floor.mesh] });
    attachPlanarReflection(floor.mat, refl, { strength: 0.52, distort: 0.014, fresnelPow: 2.4, roughnessWeight: 0.72 });
    st.beforeRender = () => refl.update();
    const probe = createLocalEnvProbe(ctx, scene, { pos: [-0.22, 1.2, 0.1], size: 48 });
    let lastProbePreset = '';
    const mist = createVolumetricMist(scene, {
      layers: 2, width: 15, height: 4.8, zStart: -2.4, zStep: -2.1, yCenter: 1.85,
      color1: '#1f3d34', color2: '#6b6226', opacity: 0.14,
    });
    const shaft = createVolumetricShaft({
      width: 2.6, height: 7.0, pos: [-2.4, 3.0, -1.6], rot: [0, 0, -0.34],
      color: '#f3d65f', opacity: 0.12,
    });
    scene.add(shaft.mesh);
    const sh = shell(ctx, st, 'setprevis', { scrimStrength: 0.44 });

    const tmpC = new THREE.Color();
    return {
      update(s) {
        const lv = LIVE.setprevis;
        if (!lv.manual) {
          const autoPreset = s.at(2) > 0 ? 'night' : (s.at(1) > 0 ? 'threepoint' : 'scout');
          const autoFocal = s.at(2) > 0 ? 50 : (s.at(1) > 0 ? 35 : 24);
          if (syncAutoState('setprevis', { preset: autoPreset, focal: autoFocal === 24 ? 18 : autoFocal })) {
            lv.dirty = true;
            if (autoPreset === 'threepoint') s.once('pv_3pt', true, () => playCueFoley('lut', 0.52));
          }
        }
        const pr = PREVIS_PRESETS[lv.preset] || PREVIS_PRESETS.threepoint;
        cut(s);

        // Update dynamic camera frustum cone when focal length changes
        if (lv.focal !== curFocal) {
          curFocal = lv.focal;
          frustum.geometry.dispose();
          frustum.geometry = makeFrustumGeo(curFocal, 1.12);
        }

        // Smooth lighting preset interpolation (zero extra PointLight shader cost)
        W.keyLight.color.lerp(tmpC.set(pr.key), 0.08);
        W.keyLight.intensity = lerp(W.keyLight.intensity, pr.keyI, 0.08);
        W.rimLight.color.lerp(tmpC.set(pr.fill), 0.08);
        W.accentLight.color.lerp(tmpC.set(pr.back), 0.08);
        W.fogObj.color.lerp(tmpC.set(pr.fog), 0.08);
        winMat.color.lerp(tmpC.set(pr.winCol), 0.08);
        winMat.emissive.lerp(tmpC.set(pr.winCol), 0.08);
        winMat.emissiveIntensity = lerp(winMat.emissiveIntensity, pr.winI, 0.08);
        fluoMat.opacity = lerp(fluoMat.opacity, pr.fluoI, 0.08);

        keyFix.headMat.emissive.lerp(tmpC.set(pr.key), 0.08);
        keyFix.coneMat.uniforms.uColor.value.lerp(tmpC.set(pr.key), 0.08);
        keyFix.coneMat.uniforms.uOpacity.value = lerp(keyFix.coneMat.uniforms.uOpacity.value, Math.min(0.24, pr.keyI * 0.068), 0.08);
        fillFix.headMat.emissive.lerp(tmpC.set(pr.fill), 0.08);
        fillFix.coneMat.uniforms.uColor.value.lerp(tmpC.set(pr.fill), 0.08);
        fillFix.coneMat.uniforms.uOpacity.value = lerp(fillFix.coneMat.uniforms.uOpacity.value, Math.min(0.16, pr.fillI * 0.08), 0.08);
        backFix.headMat.emissive.lerp(tmpC.set(pr.back), 0.08);
        backFix.coneMat.uniforms.uColor.value.lerp(tmpC.set(pr.back), 0.08);
        backFix.coneMat.uniforms.uOpacity.value = lerp(backFix.coneMat.uniforms.uOpacity.value, Math.min(0.22, pr.backI * 0.065), 0.08);

        // Gently orbit fixtures on Beat 1 to show live drag choreography
        const sweep = s.at(1) > 0 ? Math.sin(s.t * 0.55) * 0.18 : 0;
        const [kx, kz] = toD(2.15 + sweep * 1.4, 2.75 - sweep * 0.9);
        keyFix.g.position.set(kx, 0, kz);
        keyFix.head.lookAt(room.position.x + actorA.position.x, room.position.y + 0.5, room.position.z + actorA.position.z);

        // Refresh floating 3D Shot Card texture only when parameters change
        const fcFlag = lv.manual ? Boolean(lv.falseColor) : (s.at(2) > 0.35 && s.at(2) < 3.6);
        const cardKey = `${lv.focal}|${lv.preset}|${fcFlag ? 1 : 0}`;
        if (cardKey !== lastCardKey) {
          lastCardKey = cardKey;
          drawShotCardCanvas(scCtx, scCanvas.width, scCanvas.height, lv.focal, lv.preset, fcFlag);
          scTex.needsUpdate = true;
        }

        // Pre-warmed Shot Card rises cleanly on Beat 2
        const cardK = s.k(2, 0.15, 1.35, E.out3);
        if (cardK > 0.01) {
          shotCard.position.y = lerp(0.55, 1.42, cardK) + Math.sin(s.t * 1.3) * 0.022;
          shotCard.scale.setScalar(lerp(0.5, 1.0, cardK));
        } else {
          shotCard.position.y = -4.0;
          shotCard.scale.setScalar(0.0001);
        }
        bpCard.position.y = 1.64 + Math.sin(s.t * 1.1 + 1.0) * 0.02;

        // False color laser split wipe during Beat 2 autoplay (or instant on manual toggle)
        if (lv.manual) {
          st.look.split = lv.falseColor ? 0.50 : -1;
        } else if (s.at(2) > 0) {
          const wt = s.k(2, 0.35, 3.8, E.io2);
          st.look.split = wt < 0.98 ? lerp(0.92, 0.04, wt) : -1;
        } else {
          st.look.split = -1;
        }

        mist.update(s.t);
        shaft.mat.uniforms.uColor.value.copy(keyFix.headMat.emissive);
        shaft.update(s.t);
        if (s.t > 0.25 && lastProbePreset !== lv.preset) {
          lastProbePreset = lv.preset;
          probe.requestBake([room]);
        }
        probe.step();
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
