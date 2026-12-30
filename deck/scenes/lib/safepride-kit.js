// SafePride 驕傲同行 — 3D Map Diorama, Rainbow Shield, Tactical Texture & Real Data Kit
// All spots, scenarios, 5D bystander guides, and Taiwan hotlines mirror coming-out-app/js/seed-data.js.
import * as THREE from 'three';
import { canvasTex, rrect, font } from './paper-kit.js';
import { getPBRMaps } from './pbr-studio.js';

export const PRIDE_COLORS = ['#e40303', '#ff8c00', '#ffed00', '#00b34a', '#2470ff', '#9b4dff'];

export const SAFEPRIDE_SPOTS = [
  {
    id: 'seed-pccu-counseling',
    type: 'friendly',
    subType: 'campus_support',
    short: '大孝館 205',
    name: '文化大學學生諮商中心（大孝館 205）',
    zone: '文化大學校內',
    address: '臺北市士林區華岡路 55 號大孝館 2 樓 205 室',
    desc: '校內心理輔導與性別友善資源，可預約諮商與出櫃壓力支持。',
    confirmations: 28,
    pending: false,
    x: -0.45, z: 0.34,
    h: 0.36,
    color: '#3df28e',
  },
  {
    id: 'seed-pccu-daen',
    type: 'friendly',
    subType: 'safe_hub',
    short: '大恩館大廳',
    name: '文化大學大恩館・明亮大廳與校安點',
    zone: '文化大學校內',
    address: '臺北市士林區華岡路 55 號大恩館',
    desc: '校區核心樞紐，照明與監視充足，晚間等車可停留或找校安。',
    confirmations: 22,
    pending: false,
    x: 0.10, z: -0.22,
    h: 0.42,
    color: '#5cd8ee',
  },
  {
    id: 'seed-guanghua-26',
    type: 'friendly',
    subType: 'safe_hub',
    short: '光華路 26 巷',
    name: '光華路 26 巷美食街（後門商圈）',
    zone: '光華路 26 巷美食街',
    address: '臺北市士林區光華路 26 巷',
    desc: '夜間燈火通明、學生人流多，返宿優先選擇這條明亮步行軸。',
    confirmations: 35,
    pending: false,
    x: -1.16, z: -0.05,
    h: 0.28,
    color: '#3df28e',
  },
  {
    id: 'seed-711-pccu',
    type: 'friendly',
    subType: 'convenience_24h',
    short: '7-ELEVEN 24H',
    name: '7-ELEVEN 文大門市（24H 守護站）',
    zone: '山仔后格致路商圈',
    address: '臺北市士林區格致路 57 號',
    desc: '24H 營業有店員與監視器，被尾隨或騷擾可立刻入內庇護。',
    confirmations: 31,
    pending: false,
    x: 1.06, z: -0.82,
    h: 0.30,
    color: '#3df28e',
  },
  {
    id: 'seed-mcd-ym',
    type: 'friendly',
    subType: 'safe_hub',
    short: '麥當勞陽明山',
    name: '麥當勞陽明山餐廳（安心等候點）',
    zone: '山仔后格致路商圈',
    address: '臺北市士林區格致路 62 號',
    desc: '格致路亮燈門市，等候紅5／260公車或朋友接應時更安心。',
    confirmations: 24,
    pending: false,
    x: 0.72, z: -1.04,
    h: 0.26,
    color: '#ffd85e',
  },
  {
    id: 'seed-police-shanzihou',
    type: 'friendly',
    subType: 'police',
    short: '山仔后派出所',
    name: '士林分局山仔后派出所',
    zone: '山仔后格致路商圈',
    address: '臺北市士林區格致路 39 號',
    desc: '距文大最近的 24H 警政據點，遇緊急威脅或需報案直接前往。',
    confirmations: 40,
    pending: false,
    x: 1.48, z: 0.14,
    h: 0.38,
    color: '#5ca8ff',
  },
  {
    id: 'seed-hotline-tw',
    type: 'friendly',
    subType: 'ngo',
    short: '同志諮詢熱線',
    name: '台灣同志諮詢熱線協會（古亭總會）',
    zone: '台北市區・捷運古亭',
    address: '羅斯福路二段 70 號 12 樓（古亭 7 號出口）',
    desc: '提供同儕諮詢熱線、性別友善資源轉介與社群支持活動。',
    confirmations: 52,
    pending: false,
    x: 0.16, z: 1.32,
    h: 0.34,
    color: '#c28bff',
  },
  {
    id: 'seed-warn-huagang-side',
    type: 'warning',
    subType: 'lighting',
    short: '華岡側巷暗處',
    name: '華岡路側巷・夜間起霧照明偏暗區',
    zone: '華岡路／仰德大道口',
    address: '座標已自動模糊 30–50m 保護通報者',
    desc: '夜間起霧能見度低、路面濕滑，建議結伴或改走光華路主燈光線。',
    confirmations: 6,
    pending: false,
    x: -1.32, z: 0.88,
    h: 0.24,
    color: '#ff6e52',
    blurR: 0.42,
  },
  {
    id: 'seed-warn-alley-slope',
    type: 'warning',
    subType: 'blindspot',
    short: '光華下坡死角',
    name: '光華路外圍下坡・轉角視線死角',
    zone: '光華路 26 巷美食街',
    address: '座標已自動模糊 30–50m 保護通報者',
    desc: '深夜打烊後人流少且轉角視線受阻，獨行避免戴降噪耳機。',
    confirmations: 4,
    pending: false,
    x: -0.44, z: -0.96,
    h: 0.24,
    color: '#ff9642',
    blurR: 0.38,
  },
  {
    id: 'seed-warn-bus-night',
    type: 'warning',
    subType: 'harassment',
    short: '格致候車提醒',
    name: '格致路外圍・末班候車處不友善言語',
    zone: '山仔后格致路商圈',
    address: '座標已自動模糊 30–50m（未滿 3 票・待核實）',
    desc: '曾有夜間等車遇不友善嘲諷，建議移至 7-11 或麥當勞亮燈處候車。',
    confirmations: 2,
    pending: true,
    x: 0.96, z: 0.72,
    h: 0.22,
    color: '#ffd24c',
    blurR: 0.35,
  },
];

export const SAFEPRIDE_5D = [
  {
    id: 'distract',
    num: '01',
    en: 'Distract',
    zh: '分散注意',
    color: '#3df28e',
    tag: '最安全首選',
    bubble: '「嗨！原來你在這，我找你超久了！」',
    tip: '不直接對嗆，假裝認識或問路，自然打斷騷擾並帶離。',
  },
  {
    id: 'delegate',
    num: '02',
    en: 'Delegate',
    zh: '尋求支援',
    color: '#5cd8ee',
    tag: '人多更安全',
    bubble: '「請問店員可以幫個忙嗎？外面有人需要協助。」',
    tip: '立刻找 7-11 店員、司機、校安、站務員或同學同行。',
  },
  {
    id: 'document',
    num: '03',
    en: 'Document',
    zh: '紀錄存證',
    color: '#ffd24c',
    tag: '勿自行公審',
    bubble: '「我在安全距離幫你錄下時間與地標。」',
    tip: '先有人陪當事人，再保持距離紀錄，交由本人決定報案。',
  },
  {
    id: 'delay',
    num: '04',
    en: 'Delay',
    zh: '事後關懷',
    color: '#ff96c0',
    tag: '陪伴減孤單',
    bubble: '「你還好嗎？我陪你走去 7-11 等朋友來。」',
    tip: '事件結束後上前確認安全與情緒，問對方需要什麼幫忙。',
  },
  {
    id: 'direct',
    num: '05',
    en: 'Direct',
    zh: '安全制止',
    color: '#a87dff',
    tag: '評估再出手',
    bubble: '「請停止這樣騷擾別人，這樣很不尊重人。」',
    tip: '僅在亮燈且周圍有人時簡短劃界，隨即轉向保護當事人。',
  },
];

export const SAFEPRIDE_SCENARIOS = [
  { id: 'campus_bus', label: '文大公車／校園分組', short: '紅5／260 貼標籤玩笑', safeTip: '平靜劃界或離開現場後，找大孝館 205 諮商中心支持。' },
  { id: 'street', label: '光華路／格致路夜歸', short: '晚上 11 點後方尾隨吹口哨', safeTip: '不回頭對峙！快步進 7-11／麥當勞並啟用假來電。' },
  { id: 'transit', label: '捷運與夜班公車酸言', short: '陌生乘客嘲諷還偷拍', safeTip: '移動至對講機或司機旁，由站務／司機依法協助。' },
  { id: 'work', label: '打工／職場刻板玩笑', short: '休息室被逼問性向', safeTip: '用中性句型帶開不強迫出櫃，留存紀錄保障權益。' },
];

export const SAFEPRIDE_HOTLINES = [
  { num: '110', label: '緊急報案專線', note: '24H 警政即時救援', urgent: true },
  { num: '113', label: '全國保護專線', note: '24H 免費・跟騷／性別暴力', urgent: true },
  { num: '1925', label: '衛福部安心專線', note: '24H 免費心理支持', urgent: false },
  { num: '(02) 2392-1969', label: '同志諮詢熱線・台北', note: '週一至五 14:00–22:00', urgent: false },
  { num: '(07) 281-1265', label: '同志諮詢熱線・高雄', note: '週一至五 14:00–22:00', urgent: false },
  { num: '1980', label: '張老師輔導專線', note: '校園適應與情緒陪伴', urgent: false },
];

// High-craft dark tactical PCCU / Yangmingshan campus safety map texture
export function makeSafePrideMapTex({ hiRes = true } = {}) {
  const S = hiRes ? 1536 : 768;
  return canvasTex(S, S, (g, w, h) => {
    const k = S / 1536;
    const toPx = (x, z) => [(x / 4.35 + 0.5) * w, (z / 3.65 + 0.5) * h];

    // Deep midnight slate radial base
    const bg = g.createRadialGradient(w * 0.5, h * 0.45, 40 * k, w * 0.5, h * 0.5, w * 0.72);
    bg.addColorStop(0, '#18243d');
    bg.addColorStop(0.55, '#10182b');
    bg.addColorStop(1, '#090d18');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Subtle Yangmingshan topographic contour rings
    g.save();
    g.strokeStyle = 'rgba(130, 185, 240, 0.08)';
    g.lineWidth = 2 * k;
    for (let r = 120; r <= 780; r += 82) {
      g.beginPath();
      g.ellipse(w * 0.46, h * 0.44, r * 1.15 * k, r * 0.86 * k, -0.22, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();

    // Tactical precision grid
    g.strokeStyle = 'rgba(92, 216, 238, 0.09)';
    g.lineWidth = 1.5 * k;
    const step = 96 * k;
    for (let x = step; x < w; x += step) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    for (let y = step; y < h; y += step) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }

    // Campus block footprints (stylized urban fabric)
    const blocks = [
      [-1.75, -1.25, 0.65, 0.45, 'rgba(36, 54, 88, 0.55)'],
      [-0.78, -0.36, 0.54, 0.52, 'rgba(42, 66, 108, 0.62)'],
      [-0.12, -0.58, 0.62, 0.42, 'rgba(48, 76, 120, 0.62)'],
      [0.42, -0.10, 0.46, 0.44, 'rgba(38, 60, 96, 0.55)'],
      [-1.55, 0.14, 0.52, 0.34, 'rgba(42, 62, 92, 0.50)'],
      [0.88, -1.32, 0.58, 0.38, 'rgba(48, 68, 102, 0.58)'],
      [1.22, -0.28, 0.52, 0.54, 'rgba(44, 62, 100, 0.56)'],
      [0.24, 0.42, 0.50, 0.36, 'rgba(38, 52, 86, 0.48)'],
    ];
    for (const [bx, bz, bw, bd, fill] of blocks) {
      const [px, py] = toPx(bx, bz);
      const pw = (bw / 4.35) * w, ph = (bd / 3.65) * h;
      g.fillStyle = fill;
      rrect(g, px, py, pw, ph, 14 * k);
      g.fill();
      g.strokeStyle = 'rgba(138, 200, 255, 0.20)';
      g.lineWidth = 2 * k;
      g.stroke();
    }

    // Major illuminated roads
    const road = (pts, col, lw, dash = []) => {
      g.save();
      g.strokeStyle = col;
      g.lineWidth = lw * k;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.setLineDash(dash.map((d) => d * k));
      g.beginPath();
      pts.forEach(([rx, rz], i) => {
        const [px, py] = toPx(rx, rz);
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      });
      g.stroke();
      g.restore();
    };

    // Road glow halo
    road([[-2.05, 0.04], [-1.15, -0.05], [-0.45, 0.34], [0.10, -0.22], [0.72, -1.04], [1.06, -0.82], [2.05, -0.52]], 'rgba(92, 216, 238, 0.22)', 48);
    // Main lit spine (光華路 26 巷 → 大恩館 → 格致路)
    road([[-2.05, 0.04], [-1.15, -0.05], [-0.45, 0.34], [0.10, -0.22], [0.72, -1.04], [1.06, -0.82], [2.05, -0.52]], '#2c4a6e', 26);
    road([[-2.05, 0.04], [-1.15, -0.05], [-0.45, 0.34], [0.10, -0.22], [0.72, -1.04], [1.06, -0.82], [2.05, -0.52]], 'rgba(130, 232, 255, 0.60)', 3.5, [14, 14]);

    // Gezhi Rd north-south east corridor (格致路 → 派出所)
    road([[1.06, -0.82], [1.48, 0.14], [1.18, 1.38]], 'rgba(92, 216, 238, 0.16)', 38);
    road([[1.06, -0.82], [1.48, 0.14], [1.18, 1.38]], '#263e5c', 22);
    road([[1.06, -0.82], [1.48, 0.14], [1.18, 1.38]], 'rgba(130, 232, 255, 0.45)', 2.5, [12, 12]);

    // Secondary darker alleys (Huagang side lane & slope)
    road([[-1.72, 1.12], [-1.32, 0.88], [-0.45, 0.34]], 'rgba(255, 110, 82, 0.18)', 22);
    road([[-1.72, 1.12], [-1.32, 0.88], [-0.45, 0.34]], 'rgba(255, 140, 100, 0.42)', 2.5, [8, 10]);
    road([[-1.15, -0.05], [-0.44, -0.96], [0.72, -1.04]], 'rgba(255, 150, 66, 0.16)', 20);
    road([[-1.15, -0.05], [-0.44, -0.96], [0.72, -1.04]], 'rgba(255, 170, 96, 0.38)', 2.5, [8, 10]);

    // Dashed city link toward Guting MRT (同志諮詢熱線總會)
    road([[0.10, -0.22], [0.16, 1.32]], 'rgba(194, 139, 255, 0.42)', 4, [10, 12]);

    // Subtle zone labels
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const labelZone = (tx, tz, txt, col = 'rgba(210, 228, 250, 0.72)', sz = 24) => {
      const [px, py] = toPx(tx, tz);
      g.font = font(700, Math.round(sz * k), 'sans');
      g.fillStyle = 'rgba(8, 12, 24, 0.65)';
      g.fillText(txt, px + 2 * k, py + 2 * k);
      g.fillStyle = col;
      g.fillText(txt, px, py);
    };
    labelZone(-1.35, -0.45, '光華路 26 巷商圈', '#98f0c8', 22);
    labelZone(0.08, -0.60, '文化大學 華岡校區', '#9ae2ff', 24);
    labelZone(1.22, -1.28, '山仔后格致路 24H 區', '#ffe28a', 22);
    labelZone(-1.32, 1.36, '華岡側巷（夜間起霧）', '#ffa08a', 20);
    labelZone(0.16, 1.56, '往市區・捷運古亭總會', '#d8b6ff', 20);

    // Top-left tactical header badge
    g.save();
    g.fillStyle = 'rgba(10, 16, 30, 0.80)';
    rrect(g, 36 * k, 32 * k, 412 * k, 62 * k, 16 * k);
    g.fill();
    g.strokeStyle = 'rgba(92, 216, 238, 0.45)';
    g.lineWidth = 2 * k;
    g.stroke();
    g.textAlign = 'left';
    g.fillStyle = '#3df28e';
    g.beginPath(); g.arc(64 * k, 63 * k, 7 * k, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.font = font(800, Math.round(25 * k), 'sans');
    g.fillText('SafePride 華岡安全地圖', 84 * k, 63 * k);
    g.restore();

    // Bottom pride bar strip
    const barH = 12 * k;
    PRIDE_COLORS.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect((i * w) / 6, h - barH, w / 6 + 1, barH);
    });
  }, { srgb: true });
}

// Additive shader radar sweep wedge (zero lighting cost)
export function createRadarSweepDisk(radius = 2.02) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color('#3df28e') },
      uColorB: { value: new THREE.Color('#5cd8ee') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float sweep = mod(ang - uTime * 1.15 + 6.2831853, 6.2831853);
        float wedge = smoothstep(1.35, 0.0, sweep) * 0.24 * (1.0 - r * 0.45);
        float edge = smoothstep(0.06, 0.0, sweep) * 0.36;
        float rings = (smoothstep(0.014, 0.0, abs(r - 0.33)) + smoothstep(0.014, 0.0, abs(r - 0.66)) + smoothstep(0.018, 0.0, abs(r - 0.98))) * 0.22;
        vec3 col = mix(uColorB, uColorA, r);
        float alpha = (wedge + edge + rings) * smoothstep(1.0, 0.92, r);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.userData.noShadow = true;
  mesh.renderOrder = 3;
  return {
    mesh,
    update(t) { mat.uniforms.uTime.value = t; },
  };
}

// Sculpted 3D Pride Rainbow Shield with brushed titanium rim and glowing glass core
export function makeRainbowShield3D({ scale = 1.0 } = {}) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 0.78);
  s.quadraticCurveTo(0.60, 0.64, 0.66, 0.16);
  s.quadraticCurveTo(0.64, -0.44, 0, -0.86);
  s.quadraticCurveTo(-0.64, -0.44, -0.66, 0.16);
  s.quadraticCurveTo(-0.60, 0.64, 0, 0.78);

  const rimGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 4,
    curveSegments: 24,
  });
  rimGeo.translate(0, 0, -0.05);
  rimGeo.computeVertexNormals();

  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dfe6f4'),
    metalness: 0.94,
    roughness: 0.14,
    bumpMap: getPBRMaps().metalBrush,
    bumpScale: 0.002,
    envMapIntensity: 2.1,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  g.add(rim);

  const shieldTex = canvasTex(512, 640, (c, w, h) => {
    PRIDE_COLORS.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(0, (i * h) / 6, w, h / 6 + 2);
    });
    const gloss = c.createLinearGradient(0, 0, w, h);
    gloss.addColorStop(0, 'rgba(255,255,255,0.42)');
    gloss.addColorStop(0.45, 'rgba(255,255,255,0.06)');
    gloss.addColorStop(1, 'rgba(10,14,28,0.34)');
    c.fillStyle = gloss;
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,255,255,0.96)';
    c.font = font(900, 128, 'sans');
    c.fillText('5D', w * 0.5, h * 0.44);
    c.font = font(700, 42, 'sans');
    c.fillText('驕傲守護', w * 0.5, h * 0.62);
  }, { srgb: true });

  const innerGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.185,
    bevelEnabled: false,
    curveSegments: 24,
  });
  innerGeo.translate(0, 0, -0.0925);
  // Normalize planar UVs to [0..1] so the 6-stripe pride gradient maps evenly
  const pos = innerGeo.attributes.position;
  const uv = innerGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + 0.66) / 1.32, (pos.getY(i) + 0.86) / 1.64);
  }
  uv.needsUpdate = true;

  const coreMat = new THREE.MeshStandardMaterial({
    map: shieldTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: shieldTex,
    emissiveIntensity: 0.42,
    metalness: 0.22,
    roughness: 0.18,
    envMapIntensity: 1.5,
  });
  const core = new THREE.Mesh(innerGeo, coreMat);
  core.scale.set(0.87, 0.87, 1.0);
  g.add(core);

  // Orbiting glowing halo ring
  const haloMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9ae8ff'),
    emissive: new THREE.Color('#5cd8ee'),
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.5,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.016, 12, 64), haloMat);
  halo.rotation.x = Math.PI / 2 - 0.32;
  halo.userData.noShadow = true;
  g.add(halo);

  g.scale.setScalar(scale);
  return {
    group: g,
    halo,
    coreMat,
    update(t) {
      halo.rotation.z = t * 0.65;
      halo.rotation.y = Math.sin(t * 0.8) * 0.22;
      g.rotation.y = Math.sin(t * 0.52) * 0.18;
    },
  };
}

// Floating glass overview panel replacing legacy SetGlass previs card in Act 1 & Act 7
export function makeSafePrideOverviewPanel(_W, { w = 1.56, h = 0.98 } = {}) {
  const tex = canvasTex(780, 490, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, 'rgba(20, 26, 48, 0.94)');
    bg.addColorStop(1, 'rgba(12, 16, 30, 0.96)');
    c.fillStyle = bg;
    rrect(c, 8, 8, W - 16, H - 16, 32);
    c.fill();
    c.strokeStyle = 'rgba(168, 224, 255, 0.45)';
    c.lineWidth = 3;
    c.stroke();

    // Top rainbow accent bar clipped cleanly inside card
    c.save();
    rrect(c, 8, 8, W - 16, 14, 7);
    c.clip();
    PRIDE_COLORS.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(8 + (i * (W - 16)) / 6, 8, (W - 16) / 6 + 2, 14);
    });
    c.restore();

    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = '#3df28e';
    c.font = font(700, 22, 'mono');
    c.fillText('APP 02 · SAFEPRIDE 驕傲同行', 42, 62);

    c.fillStyle = '#ffffff';
    c.font = font(900, 44, 'sans');
    c.fillText('友善地圖 × 出櫃模擬對話', 42, 118);

    // 2x2 stat pills
    const pills = [
      ['15 處', '友善與提醒據點（7 深談）', '#3df28e', 42, 174],
      ['5 位', '台灣家庭出櫃模擬對話', '#ff9642', 402, 174],
      ['5D', '旁觀者介入與父母專線', '#5cd8ee', 42, 294],
      ['5 秒', '假來電・氣象局偽裝', '#c28bff', 402, 294],
    ];
    for (const [big, sub, col, px, py] of pills) {
      c.fillStyle = 'rgba(255,255,255,0.06)';
      rrect(c, px, py, 336, 98, 20);
      c.fill();
      c.strokeStyle = col;
      c.lineWidth = 2.5;
      c.stroke();
      c.fillStyle = col;
      c.font = font(900, 38, 'mono');
      c.fillText(big, px + 24, py + 38);
      c.fillStyle = '#dbe6f8';
      c.font = font(600, 22, 'sans');
      c.fillText(sub, px + 24, py + 74);
    }

    c.fillStyle = 'rgba(210, 224, 245, 0.85)';
    c.font = font(600, 21, 'sans');
    c.fillText('匿名回報自動偏移 30–50m　·　≥3 人核實防濫用', 42, 434);
  }, { srgb: true });

  const g = new THREE.Group();
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
  plane.userData.noShadow = true;
  g.add(plane);
  return { group: g, mesh: plane };
}

// Compact 3D miniature SafePride map pedestal used in Act 1 (spark) & Act 7 (craft)
export function miniPrideMapPedestal(_W, { scale = 1.0 } = {}) {
  const g = new THREE.Group();

  // Sleek dark aluminum base
  const baseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d2334'),
    metalness: 0.78,
    roughness: 0.24,
    envMapIntensity: 1.8,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.32), baseMat);
  base.position.y = 0.04;
  g.add(base);

  // Rainbow accent edge trim
  const trimGeo = new THREE.BoxGeometry(1.58, 0.018, 1.34);
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5cd8ee'),
    emissive: new THREE.Color('#5cd8ee'),
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.y = 0.075;
  g.add(trim);

  // Tactical map surface
  const mapTex = makeSafePrideMapTex({ hiRes: false });
  const mapMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 1.24),
    new THREE.MeshStandardMaterial({
      map: mapTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: mapTex,
      emissiveIntensity: 0.36,
      roughness: 0.28,
      metalness: 0.16,
    })
  );
  mapMesh.rotation.x = -Math.PI / 2;
  mapMesh.position.y = 0.086;
  g.add(mapMesh);

  // Mini radar sweep
  const radar = createRadarSweepDisk(0.58);
  radar.mesh.position.y = 0.095;
  g.add(radar.mesh);

  // Mini 3D campus pins
  const pins = [];
  SAFEPRIDE_SPOTS.slice(0, 9).forEach((sp, i) => {
    const mx = (sp.x / 4.35) * 1.42;
    const mz = (sp.z / 3.65) * 1.18;
    const col = new THREE.Color(sp.color);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.018, sp.type === 'friendly' ? 0.22 : 0.14, 8),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.3, roughness: 0.25 })
    );
    stem.position.set(mx, 0.086 + (sp.type === 'friendly' ? 0.11 : 0.07), mz);
    g.add(stem);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(sp.type === 'friendly' ? 0.042 : 0.036, 12, 12),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.9, roughness: 0.15 })
    );
    orb.position.set(mx, 0.086 + (sp.type === 'friendly' ? 0.25 : 0.17), mz);
    g.add(orb);
    pins.push({ orb, baseY: orb.position.y, phase: i * 0.7 });

    if (sp.type === 'warning') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })
      );
      dome.position.set(mx, 0.086, mz);
      dome.userData.noShadow = true;
      g.add(dome);
    }
  });

  // Mini glowing safe route curve
  const pts = [
    new THREE.Vector3(-0.38, 0.11, -0.02),
    new THREE.Vector3(-0.14, 0.11, 0.11),
    new THREE.Vector3(0.04, 0.11, -0.07),
    new THREE.Vector3(0.24, 0.11, -0.34),
    new THREE.Vector3(0.35, 0.11, -0.26),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const route = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.016, 8, false),
    new THREE.MeshBasicMaterial({ color: '#3df28e', transparent: true, opacity: 0.88 })
  );
  route.userData.noShadow = true;
  g.add(route);

  g.scale.setScalar(scale);
  return {
    group: g,
    update(t) {
      radar.update(t);
      pins.forEach((p) => {
        p.orb.position.y = p.baseY + Math.sin(t * 2.2 + p.phase) * 0.018;
      });
    },
  };
}
