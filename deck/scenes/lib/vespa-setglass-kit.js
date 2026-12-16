// Apple-Keynote-Grade Photorealistic 3D PBR Prop, Vehicle & VisionOS Spatial Glass Kit
// Aligned with art-src/style.md, keyart.prompt.md, vespa_pride_hero.prompt.md & setglass_hero.prompt.md
import * as THREE from 'three';
import { canvasTex, rrect, font, sprite } from './paper-kit.js';
import { getPBRMaps, contactShadow } from './pbr-studio.js';
import { hasGLB, loadGLB } from './gltf.js';
import { LIVE, calcVespaBudget, calcShotProgress } from './live-demo.js';

const IS_MOBILE = (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) || (typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || ''));
const isLowTier = () => IS_MOBILE || (typeof window !== 'undefined' && window.__GPU_TIER === 'low');

const STATIC_TEX_CACHE = new Map();
function cachedTex(key, factory) {
  if (STATIC_TEX_CACHE.has(key)) return STATIC_TEX_CACHE.get(key);
  const t = factory();
  STATIC_TEX_CACHE.set(key, t);
  return t;
}

export const PAL = {
  slate: '#1a1d26',
  slateDark: '#10121a',
  aluminum: '#cfd5de',
  anodizedDark: '#232630',
  violet: '#6238a8',
  violetDeep: '#2e1a58',
  charcoal: '#171920',
  amber: '#ffaf5a',
  cyan: '#5cd8ee',
  emerald: '#3df28e',
  neonPink: '#f0549e',
  neonViolet: '#9e62ff',
  bremboRed: '#d91f26',
  ohlinsGold: '#f0b828',
  caramelLeather: '#8c532c',
  titanium: '#6aa4ff',
  rainbow: ['#e8384f', '#f57c26', '#f2cf2e', '#32b868', '#2c82ff', '#8d52ff'],
};

// Beveled smooth 3D extruded shape for micro-surface specular catchlights
function beveledShape(pts, depth, { bevel = 0.028, segs = 4, curve = false } = {}) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  if (curve && pts.length >= 4) {
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1], curr = pts[i];
      const next = pts[(i + 1) % pts.length];
      const mx = (curr[0] + next[0]) * 0.5, my = (curr[1] + next[1]) * 0.5;
      if (i === 1) sh.lineTo((prev[0] + curr[0]) * 0.5, (prev[1] + curr[1]) * 0.5);
      sh.quadraticCurveTo(curr[0], curr[1], mx, my);
    }
    sh.closePath();
  } else {
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: segs,
    curveSegments: 16,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

// Reusable PBR material factories (editorial quiet-luxury roughness contrast)
function makeSoftBeamMat(hex = '#f2e6d4', opacity = 0.13) {
  const col = new THREE.Color(hex);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: col },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float fres = pow(abs(dot(normalize(vNorm), normalize(vView))), 2.1);
        float axial = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float a = fres * axial * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
  mat.color = col; // exposes Three.Color reference for live LUT tinting
  return mat;
}

function makeClearcoatMat(hex, { iridescence = 0.12, roughness = 0.22, metalness = 0.42 } = {}) {
  const maps = getPBRMaps();
  if (isLowTier()) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      metalness: Math.min(0.62, metalness + 0.1),
      roughness: Math.max(0.14, roughness - 0.06),
      normalMap: maps.flakeNormal,
      normalScale: new THREE.Vector2(0.04, 0.04),
      envMapIntensity: 1.32,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    metalness,
    roughness,
    normalMap: maps.flakeNormal,
    normalScale: new THREE.Vector2(0.04, 0.04),
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.9,
    iridescence: iridescence * 0.42,
    iridescenceIOR: 1.38,
    envMapIntensity: 1.2,
  });
}

function makeAluminumMat(hex = '#c4cbd4', { roughness = 0.34, metalness = 0.86 } = {}) {
  const maps = getPBRMaps();
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    metalness,
    roughness,
    bumpMap: maps.brushedBump,
    bumpScale: 0.004,
    envMapIntensity: 1.05,
  });
}

function makeCarbonMat() {
  const maps = getPBRMaps();
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6e8ec'),
    map: maps.carbonColor,
    bumpMap: maps.carbonBump,
    bumpScale: 0.008,
    metalness: 0.14,
    roughness: 0.58,
    envMapIntensity: 0.8,
  });
}

function makeKnurledRubberMat(hex = '#181a1f') {
  const maps = getPBRMaps();
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    metalness: 0.02,
    roughness: 0.9,
    bumpMap: maps.knurlBump,
    bumpScale: 0.01,
    envMapIntensity: 0.45,
  });
}

function makeOpticalGlassMat() {
  if (isLowTier()) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0c1522'),
      metalness: 0.35,
      roughness: 0.06,
      envMapIntensity: 1.45,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c1522'),
    metalness: 0.12,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: 0.62,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [260, 560],
    reflectivity: 0.95,
    envMapIntensity: 1.45,
  });
}

// ---------------------------------------------------------------- Matte Volcanic Basalt & Bead-Blasted Aluminum Plinth
export function kraftPlinth(_W, { r = 1.65, h = 0.24, accent = PAL.cyan } = {}) {
  const G = new THREE.Group();
  const slateM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#191c24'),
    metalness: 0.06,
    roughness: 0.72,
    bumpMap: getPBRMaps().asphaltBump,
    bumpScale: 0.005,
    envMapIntensity: 0.7,
  });
  const cncRingM = makeAluminumMat('#9ca4b0', { roughness: 0.28, metalness: 0.9 });
  const darkCncM = makeAluminumMat('#22252e', { roughness: 0.42, metalness: 0.78 });
  const carbonM = makeCarbonMat();
  const accentRingCol = new THREE.Color(accent).lerp(new THREE.Color('#b8c2d0'), 0.65);
  const ledM = new THREE.MeshStandardMaterial({
    color: accentRingCol,
    emissive: accentRingCol,
    emissiveIntensity: 0.16,
    metalness: 0.72,
    roughness: 0.32,
  });

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.07, h * 0.52, 48), darkCncM);
  lower.position.y = h * 0.26;
  G.add(lower);

  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(r * 1.015, 0.012, 10, 64), ledM);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = h * 0.54;
  G.add(ledRing);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 1.01, h * 0.44, 48), slateM);
  upper.position.y = h * 0.76;
  G.add(upper);

  const bevelRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.975, 0.018, 12, 64), cncRingM);
  bevelRing.rotation.x = Math.PI / 2;
  bevelRing.position.y = h * 0.98;
  G.add(bevelRing);

  const inlay = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.012, 48), carbonM);
  inlay.position.y = h + 0.002;
  G.add(inlay);

  const sh = contactShadow(r * 1.38, 0.8);
  sh.position.y = 0.004;
  G.add(sh);

  return { group: G, topY: h + 0.01 };
}

// ---------------------------------------------------------------- Automotive Clearcoat PBR Vespa Pride 3D Model
// 6 Pride paint spheres from vespa_pride_hero.prompt.md + hero aurora violet & champagne bronze
export const PAINT_PRESETS = {
  kraft:     { hex: '#9c7852', iridescence: 0.12, stripe: true,  label: 'Champagne' },
  violet:    { hex: '#4a2f72', iridescence: 0.35, stripe: true,  label: 'Aurora Violet' },
  rainbow:   { hex: '#443f8e', iridescence: 0.48, stripe: true,  label: 'Classic Rainbow' },
  sunset:    { hex: '#b4565e', iridescence: 0.42, stripe: true,  label: 'Sunset Coral-Violet' },
  neon:      { hex: '#384c96', iridescence: 0.52, stripe: true,  label: 'Neon Magenta-Blue' },
  pastel:    { hex: '#7f9cb8', iridescence: 0.38, stripe: true,  label: 'Pastel Trans' },
  chameleon: { hex: '#2c7a76', iridescence: 0.65, stripe: true,  label: 'Holographic Chameleon' },
  mint:      { hex: '#4b8c78', iridescence: 0.22, stripe: false, label: 'Italian Mint' },
};

export const PRIDE_SWATCH_KEYS = ['rainbow', 'sunset', 'neon', 'pastel', 'chameleon', 'mint'];

function drawPlate(g, w, h, text = 'PRIDE-946') {
  const clean = String(text || 'PRIDE-946').trim().slice(0, 10).toUpperCase() || 'PRIDE-946';
  g.fillStyle = '#f2f3f6';
  rrect(g, 4, 4, w - 8, h - 8, 10);
  g.fill();
  g.strokeStyle = '#181a22';
  g.lineWidth = 5;
  g.stroke();
  PAL.rainbow.forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(14 + i * ((w - 28) / 6), 12, (w - 28) / 6 + 1, 10);
  });
  g.fillStyle = '#121318';
  const sz = clean.length > 8 ? 34 : 40;
  g.font = font(800, sz, 'mono');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(clean, w / 2, h * 0.62);
}

function makePlateTex(text = 'PRIDE-946') {
  return cachedTex(`plate:${text}`, () => canvasTex(256, 128, (g, w, h) => drawPlate(g, w, h, text), { srgb: true }));
}

function makePrideFlagTex() {
  return cachedTex('pride_flag', () => canvasTex(256, 168, (g, w, h) => {
    const bh = h / PAL.rainbow.length;
    PAL.rainbow.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(0, i * bh, w, bh + 1);
    });
    // Subtle silk diagonal sheen
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }, { srgb: true }));
}

export function paperVespa(_W, {
  paint = 'violet',
  variant = 'sprint',
  caliper = PAL.bremboRed,
  shock = PAL.ohlinsGold,
  exhaust = 'titanium',
  plateText = 'PRIDE-946',
  showFlag = true,
  underglow = true,
  headBeam = true,
  scale = 1,
} = {}) {
  const G = new THREE.Group();
  const root = new THREE.Group();
  G.add(root);

  const preset = PAINT_PRESETS[paint] || PAINT_PRESETS.violet;
  const bodyM = makeClearcoatMat(preset.hex, { iridescence: preset.iridescence, roughness: 0.22, metalness: 0.42 });
  const chromeM = makeAluminumMat('#cfd6df', { roughness: 0.2, metalness: 0.92 });
  const forgedBlackM = makeAluminumMat('#1f222a', { roughness: 0.46, metalness: 0.76 });
  const goldAnodizedM = makeAluminumMat('#c89c3c', { roughness: 0.3, metalness: 0.86 });
  const low = isLowTier();
  const redGoldLeverM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a62c32'),
    metalness: 0.82,
    roughness: 0.24,
    envMapIntensity: 0.95,
  });
  // Fine-grain oiled caramel-brown stitched leather saddle (zero diamond rubber bump)
  const seatM = low
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#7c4c2c'),
        metalness: 0.02,
        roughness: 0.78,
        envMapIntensity: 0.58,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#7c4c2c'),
        metalness: 0.02,
        roughness: 0.78,
        sheen: 0.45,
        sheenColor: new THREE.Color('#b07d52'),
        sheenRoughness: 0.62,
        envMapIntensity: 0.55,
      });
  const tireM = makeKnurledRubberMat('#17181d');
  const whitewallM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dedad0'),
    roughness: 0.72,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });
  const rotorM = makeAluminumMat('#aeb6c0', { roughness: 0.28, metalness: 0.9 });
  const caliperM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b0262c'),
    metalness: 0.76,
    roughness: 0.24,
    envMapIntensity: 0.98,
  });
  const shockM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfa032'),
    metalness: 0.8,
    roughness: 0.24,
    envMapIntensity: 0.98,
  });
  const carbonM = makeCarbonMat();
  const titaniumM = low
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#667ea8'),
        metalness: 0.9,
        roughness: 0.22,
        envMapIntensity: 1.25,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#667ea8'),
        metalness: 0.9,
        roughness: 0.26,
        iridescence: 0.55,
        iridescenceIOR: 1.55,
        iridescenceThicknessRange: [200, 480],
        clearcoat: 0.22,
        envMapIntensity: 1.25,
      });
  const smokedGlassM = low
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#161b24'),
        metalness: 0.15,
        roughness: 0.08,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        envMapIntensity: 1.25,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#161b24'),
        metalness: 0.05,
        roughness: 0.1,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        envMapIntensity: 1.25,
      });
  const headLensM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff6e8'),
    emissive: new THREE.Color('#ffe2b4'),
    emissiveIntensity: 1.35,
    roughness: 0.08,
  });
  const tailLensM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c82436'),
    emissive: new THREE.Color('#d62a3e'),
    emissiveIntensity: 1.15,
    roughness: 0.14,
  });

  // Wheels: Vintage whitewall tires + forged matte-black 5-spoke rims + gold-core wave floating disc
  const WR = 0.22;
  const makeWheel = (x, z = 0, isFront = false) => {
    const wg = new THREE.Group();
    wg.position.set(x, WR, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(WR - 0.056, 0.058, 16, 36), tireM);
    wg.add(tire);
    // Crisp vintage whitewall rings on both sides of tire
    for (const zs of [-1, 1]) {
      const ww = new THREE.Mesh(new THREE.RingGeometry(WR - 0.098, WR - 0.062, 32), whitewallM);
      ww.position.z = zs * 0.052;
      if (zs < 0) ww.rotation.y = Math.PI;
      wg.add(ww);
    }
    // Forged matte-black wheel rim with subtle machined outer lip
    const rimOuter = new THREE.Mesh(new THREE.TorusGeometry(WR - 0.094, 0.017, 12, 32), forgedBlackM);
    const rimLip = new THREE.Mesh(new THREE.TorusGeometry(WR - 0.088, 0.004, 8, 32), chromeM);
    rimLip.position.z = 0.014;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.092, 18), forgedBlackM);
    hub.rotation.x = Math.PI / 2;
    wg.add(rimOuter, rimLip, hub);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, WR - 0.1, 0.028), forgedBlackM);
      spoke.position.set(Math.cos(a) * 0.064, Math.sin(a) * 0.064, 0);
      spoke.rotation.z = a - Math.PI / 2;
      wg.add(spoke);
    }
    // Gold-core wave floating brake disc on front wheel
    if (isFront) {
      const outerDisc = new THREE.Mesh(new THREE.CylinderGeometry(WR - 0.1, WR - 0.1, 0.013, 18), rotorM);
      outerDisc.rotation.x = Math.PI / 2; outerDisc.position.z = 0.05;
      const goldCore = new THREE.Mesh(new THREE.CylinderGeometry(WR - 0.132, WR - 0.132, 0.016, 16), goldAnodizedM);
      goldCore.rotation.x = Math.PI / 2; goldCore.position.z = 0.051;
      wg.add(outerDisc, goldCore);
    }
    return wg;
  };
  const frontW = makeWheel(0.56, 0, true);
  const rearW = makeWheel(-0.52, 0, false);
  root.add(frontW, rearW);

  // CNC front fork + Anodized Brembo 4-piston caliper + Yellow-spring Gold Piggyback Öhlins shock
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.42, 14), forgedBlackM);
  fork.position.set(0.49, WR + 0.18, 0.045);
  fork.rotation.z = -0.24;
  root.add(fork);

  const caliperMesh = new THREE.Mesh(
    beveledShape([[-0.048, -0.048], [0.048, -0.048], [0.052, 0.048], [-0.042, 0.052]], 0.052, { bevel: 0.012, segs: 3 }),
    caliperM
  );
  caliperMesh.position.set(0.48, WR - 0.01, 0.075);
  root.add(caliperMesh);

  const shockGroup = new THREE.Group();
  shockGroup.position.set(0.53, WR + 0.17, 0.092);
  shockGroup.rotation.z = -0.22;
  const shockShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 12), chromeM);
  shockGroup.add(shockShaft);
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.009, 8, 18), shockM);
    ring.rotation.x = Math.PI / 2 + 0.14;
    ring.position.y = -0.09 + i * 0.036;
    shockGroup.add(ring);
  }
  const shockCan = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.145, 16), goldAnodizedM);
  shockCan.position.set(0.048, 0.05, 0.012);
  const canCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 16), forgedBlackM);
  canCap.position.set(0.048, 0.128, 0.012);
  shockGroup.add(shockCan, canCap);
  root.add(shockGroup);

  // Sculpted, beveled automotive Vespa steel monocoque chassis
  const mainBodyPts = [
    [-0.78, 0.30], [-0.84, 0.56], [-0.66, 0.72], [-0.14, 0.68],
    [-0.02, 0.35], [0.29, 0.34], [0.42, 0.88], [0.54, 0.90],
    [0.44, 0.28], [0.28, 0.20], [-0.18, 0.20], [-0.62, 0.22],
  ];
  const mainBody = new THREE.Mesh(beveledShape(mainBodyPts, 0.28, { bevel: 0.044, segs: 5, curve: true }), bodyM);
  root.add(mainBody);

  // Front tie horn cover & chrome vents
  const tie = new THREE.Mesh(
    beveledShape([[-0.068, 0], [0.068, 0], [0.046, 0.52], [-0.046, 0.52]], 0.036, { bevel: 0.012, segs: 3 }),
    bodyM
  );
  tie.position.set(0.505, 0.38, 0);
  tie.rotation.y = Math.PI / 2;
  tie.rotation.x = 0.24;
  root.add(tie);
  for (let i = 0; i < 3; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.065 - i * 0.008), chromeM);
    vent.position.set(0.525 - i * 0.012, 0.50 + i * 0.055, 0);
    root.add(vent);
  }

  // Sculpted front fender + chrome crest
  const fender = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.18, 24, 1, false, -0.35, 1.88), bodyM);
  fender.rotation.x = Math.PI / 2;
  fender.rotation.z = 0.55;
  fender.position.set(0.56, WR + 0.02, 0);
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.022), chromeM);
  crest.position.set(0.66, WR + 0.275, 0);
  crest.rotation.z = -0.38;
  root.add(fender, crest);

  // Wasp-waist side cowls + glossy metallic 6-color Pride side pinstripe
  const cowlPts = [[-0.80, 0.32], [-0.84, 0.58], [-0.56, 0.72], [-0.18, 0.66], [-0.14, 0.36], [-0.52, 0.24]];
  const cowlGeo = beveledShape(cowlPts, 0.075, { bevel: 0.036, segs: 4, curve: true });
  const cowlL = new THREE.Mesh(cowlGeo, bodyM); cowlL.position.z = 0.19;
  const cowlR = new THREE.Mesh(cowlGeo, bodyM); cowlR.position.z = -0.19;
  root.add(cowlL, cowlR);

  // Chrome side crash bars curving cleanly along the rear cowls (vespa_pride_hero.prompt.md)
  for (const zs of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 0.33, zs * 0.24),
      new THREE.Vector3(-0.48, 0.31, zs * 0.305),
      new THREE.Vector3(-0.77, 0.42, zs * 0.285),
      new THREE.Vector3(-0.84, 0.52, zs * 0.21),
    ]);
    const barMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.012, 10, false), chromeM);
    root.add(barMesh);
  }

  const stripeGroup = new THREE.Group();
  const mutedPride = ['#b8404e', '#c6733c', '#c8aa44', '#3d8f62', '#3d6ea8', '#7356a6'];
  mutedPride.forEach((hex, idx) => {
    const sm = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      metalness: 0.38,
      roughness: 0.18,
      envMapIntensity: 1.05,
    });
    const yOff = 0.35 + idx * 0.022;
    const stripGeo = beveledShape([[-0.73, yOff], [-0.21, yOff + 0.06], [-0.21, yOff + 0.079], [-0.73, yOff + 0.019]], 0.01, { bevel: 0.004, segs: 2 });
    const sL = new THREE.Mesh(stripGeo, sm); sL.position.z = 0.258;
    const sR = new THREE.Mesh(stripGeo, sm); sR.position.z = -0.258;
    stripeGroup.add(sL, sR);
  });
  stripeGroup.visible = !!preset.stripe;
  root.add(stripeGroup);

  // Warm caramel-brown stitched leather saddle (standard vs cantilevered 946)
  const stdSeat = new THREE.Mesh(
    beveledShape([[-0.72, 0.70], [-0.66, 0.87], [-0.28, 0.85], [-0.08, 0.78], [-0.12, 0.68]], 0.24, { bevel: 0.036, segs: 4, curve: true }),
    seatM
  );
  const floatSeat = new THREE.Mesh(
    beveledShape([[-0.58, 0.74], [-0.52, 0.84], [-0.16, 0.83], [-0.04, 0.76], [-0.10, 0.71]], 0.21, { bevel: 0.032, segs: 4, curve: true }),
    seatM
  );
  floatSeat.position.y = 0.055;
  floatSeat.visible = variant === '946';
  stdSeat.visible = variant !== '946';
  root.add(stdSeat, floatSeat);

  // Side-mounted spare wheel (PX 150)
  const spareWheel = makeWheel(-0.48, -0.32, false);
  spareWheel.scale.setScalar(0.82);
  spareWheel.visible = variant === 'px';
  root.add(spareWheel);

  // Chrome Rear Rack + Small Fluttering Silk 6-Color Rainbow Pride Flag!
  const flagGroup = new THREE.Group();
  const rackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.74, 0.68, -0.12),
    new THREE.Vector3(-0.95, 0.68, -0.11),
    new THREE.Vector3(-0.95, 0.68, 0.11),
    new THREE.Vector3(-0.74, 0.68, 0.12),
  ]);
  const rack = new THREE.Mesh(new THREE.TubeGeometry(rackCurve, 18, 0.011, 8, false), chromeM);
  flagGroup.add(rack);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.44, 10), chromeM);
  pole.position.set(-0.92, 0.89, 0.09);
  pole.rotation.z = 0.16;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), goldAnodizedM);
  finial.position.set(-0.955, 1.11, 0.09);
  flagGroup.add(pole, finial);

  const flagGeo = new THREE.PlaneGeometry(0.28, 0.175, 12, 4);
  flagGeo.translate(-0.14, 0, 0); // anchor right edge on flagpole so it streams backward
  const flagOrigPos = new Float32Array(flagGeo.attributes.position.array);
  const flagMat = new THREE.MeshStandardMaterial({
    map: makePrideFlagTex(),
    roughness: 0.44,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(-0.945, 1.00, 0.09);
  flagGroup.add(flagMesh);
  flagGroup.visible = showFlag;
  root.add(flagGroup);

  // Sculpted steering headset, red-gold CNC levers, smoked short sport windshield, retro round bar-end mirrors & hexagonal LED projector headlight
  const headG = new THREE.Group();
  headG.position.set(0.39, 0.96, 0);
  root.add(headG);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 16), bodyM);
  bar.rotation.x = Math.PI / 2;
  headG.add(bar);

  // Smoked short sport windshield
  const shieldGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.24, 24, 1, true, -0.78, 1.56);
  const shield = new THREE.Mesh(shieldGeo, smokedGlassM);
  shield.position.set(-0.08, 0.20, 0);
  shield.rotation.y = Math.PI / 2;
  shield.rotation.x = -0.26;
  headG.add(shield);
  for (const zs of [-0.09, 0.09]) {
    const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8), chromeM);
    stay.position.set(0.05, 0.11, zs);
    stay.rotation.z = 0.22;
    headG.add(stay);
  }

  for (const zs of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.145, 16), tireM);
    grip.rotation.x = Math.PI / 2;
    grip.position.z = zs * 0.30;
    // Anodized red-gold CNC brake lever
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.125), redGoldLeverM);
    lever.position.set(0.048, -0.006, zs * 0.29);
    lever.rotation.y = zs * -0.15;
    const leverPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), goldAnodizedM);
    leverPivot.position.set(0.036, -0.006, zs * 0.23);
    // Retro round bar-end mirror
    const barEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 16), chromeM);
    barEnd.rotation.x = Math.PI / 2;
    barEnd.position.z = zs * 0.38;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 10), chromeM);
    stem.position.set(0, 0.10, zs * 0.365);
    stem.rotation.x = zs * 0.24;
    const mirBack = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.022, 22), chromeM);
    mirBack.rotation.z = Math.PI / 2;
    mirBack.position.set(0, 0.20, zs * 0.39);
    const mirGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 22), makeOpticalGlassMat());
    mirGlass.rotation.z = Math.PI / 2;
    mirGlass.position.set(-0.012, 0.20, zs * 0.39);
    headG.add(grip, lever, leverPivot, barEnd, stem, mirBack, mirGlass);
  }

  const lampSegs = variant === 'sprint' ? 6 : 24;
  const lampCasing = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.095, 0.13, lampSegs), bodyM);
  lampCasing.rotation.z = Math.PI / 2;
  lampCasing.position.set(0.05, 0.02, 0);
  const lampBezel = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.012, 10, lampSegs), chromeM);
  lampBezel.rotation.y = Math.PI / 2;
  lampBezel.position.set(0.112, 0.02, 0);
  const lampLens = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.024, lampSegs), headLensM);
  lampLens.rotation.z = Math.PI / 2;
  lampLens.position.set(0.106, 0.02, 0);
  const headGlow = sprite('#ffe4bc', 0.52, 0.92);
  headGlow.mesh.position.set(0.15, 0.02, 0);
  headG.add(lampCasing, lampBezel, lampLens, headGlow.mesh);

  // Feathered Fresnel volumetric LED headlight mist beam (zero hard cone edges)
  let headBeamMesh = null;
  if (headBeam) {
    const beamGeo = new THREE.ConeGeometry(0.46, 1.85, 28, 1, true);
    beamGeo.translate(0, -0.925, 0);
    const beamMat = makeSoftBeamMat('#f4e2c8', 0.15);
    headBeamMesh = new THREE.Mesh(beamGeo, beamMat);
    headBeamMesh.position.set(0.13, 0.01, 0);
    headBeamMesh.rotation.z = Math.PI / 2 + 0.14;
    headBeamMesh.userData.noShadow = true;
    headG.add(headBeamMesh);
  }

  // Ruby LED taillight + chrome surround + PRIDE-946 plate
  const tailFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.16), chromeM);
  tailFrame.position.set(-0.84, 0.56, 0);
  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.086, 0.136), tailLensM);
  tailMesh.position.set(-0.855, 0.56, 0);
  const tailGlow = sprite('#d8344c', 0.42, 0.78);
  tailGlow.mesh.position.set(-0.91, 0.56, 0);
  root.add(tailFrame, tailMesh, tailGlow.mesh);

  const plateFaceMat = new THREE.MeshStandardMaterial({ map: makePlateTex(plateText), roughness: 0.2, metalness: 0.15 });
  let curPlateText = plateText;
  let customPlateTex = null;
  const plateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.125, 0.245),
    [
      forgedBlackM,
      plateFaceMat,
      forgedBlackM, forgedBlackM, forgedBlackM, forgedBlackM,
    ]
  );
  plateMesh.position.set(-0.88, 0.37, 0);
  plateMesh.rotation.z = -0.16;
  root.add(plateMesh);

  // Performance Exhaust (Matte Carbon Akrapovič vs Hand-Welded Heat-Blued Burnt Titanium)
  const exhaustG = new THREE.Group();
  exhaustG.position.set(-0.56, 0.25, 0.25);
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.064, 0.44, 22), exhaust === 'carbon' ? carbonM : titaniumM);
  muffler.rotation.z = Math.PI / 2 - 0.18;
  const clampBand = new THREE.Mesh(new THREE.TorusGeometry(0.059, 0.008, 8, 20), chromeM);
  clampBand.rotation.y = Math.PI / 2;
  clampBand.rotation.x = -0.18;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.085, 20), titaniumM);
  tip.rotation.z = Math.PI / 2 - 0.18;
  tip.position.set(-0.23, 0.042, 0);
  const revFlare = sprite('#5cd8ff', 0.54, 0);
  revFlare.mesh.position.set(-0.30, 0.055, 0);
  const revTrail = sprite('#ff4268', 0.72, 0);
  revTrail.mesh.position.set(-0.42, 0.08, 0);
  exhaustG.add(muffler, clampBand, tip, revFlare.mesh, revTrail.mesh);
  root.add(exhaustG);

  // Subtle damp-asphalt ambient tint under chassis (NO cheap RGB LED gaming bricks)
  const underglowGroup = new THREE.Group();
  if (underglow) {
    const ugTex = cachedTex('vespa_underglow', () => canvasTex(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(w * 0.12, 0, w * 0.88, 0);
      mutedPride.forEach((col, i) => gr.addColorStop(i / (mutedPride.length - 1), col));
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in';
      const rg = g.createRadialGradient(w / 2, h / 2, w * 0.05, w / 2, h / 2, w * 0.46);
      rg.addColorStop(0, 'rgba(255,255,255,0.62)');
      rg.addColorStop(0.55, 'rgba(255,255,255,0.22)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, w, h);
    }, { srgb: true }));
    const ugPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 0.88),
      new THREE.MeshBasicMaterial({
        map: ugTex,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ugPlane.rotation.x = -Math.PI / 2;
    ugPlane.position.set(-0.04, 0.011, 0);
    ugPlane.userData.noShadow = true;
    underglowGroup.add(ugPlane);
  }
  G.add(underglowGroup);

  const sh = contactShadow(1.06, 0.78);
  sh.position.y = 0.005;
  G.add(sh);
  G.scale.setScalar(scale);

  return {
    group: G,
    root,
    wheels: [frontW, rearW],
    tailGlow,
    revFlare,
    caliperMesh,
    shockGroup,
    exhaustG,
    underglowGroup,
    setPaint(name) {
      const p = PAINT_PRESETS[name] || PAINT_PRESETS.violet;
      bodyM.color.set(p.hex);
      if ('iridescence' in bodyM) bodyM.iridescence = isLowTier() ? 0 : p.iridescence * 0.42;
      stripeGroup.visible = !!p.stripe;
    },
    setVariant(v) {
      floatSeat.visible = v === '946';
      stdSeat.visible = v !== '946';
      spareWheel.visible = v === 'px';
      const wScale = v === 'gts' ? 1.13 : v === '946' ? 0.93 : 1.0;
      mainBody.scale.set(v === 'gts' ? 1.08 : 1.0, 1.0, wScale);
      cowlL.position.z = 0.19 * wScale;
      cowlR.position.z = -0.19 * wScale;
      stripeGroup.scale.z = wScale;
    },
    setUpgrades({ caliperHex, shockHex, exhaustType } = {}) {
      if (caliperHex) {
        caliperM.color.set(caliperHex).lerp(new THREE.Color('#222226'), 0.18);
      }
      if (shockHex) {
        shockM.color.set(shockHex).lerp(new THREE.Color('#222226'), 0.14);
      }
      if (exhaustType) {
        muffler.material = exhaustType === 'carbon' ? carbonM : titaniumM;
      }
    },
    setPlate(text) {
      const clean = String(text || 'PRIDE-946').trim().slice(0, 10).toUpperCase() || 'PRIDE-946';
      if (clean === curPlateText) return;
      curPlateText = clean;
      if (!customPlateTex) {
        customPlateTex = canvasTex(256, 128, (g, w, h) => drawPlate(g, w, h, clean), { srgb: true });
        plateFaceMat.map = customPlateTex;
        plateFaceMat.needsUpdate = true;
      } else {
        const cv = customPlateTex.image;
        if (cv) {
          drawPlate(cv.getContext('2d'), cv.width, cv.height, clean);
          customPlateTex.needsUpdate = true;
        }
      }
    },
    setFlagVisible(on) {
      flagGroup.visible = Boolean(on);
    },
    setHeadBeamVisible(on) {
      if (headBeamMesh) headBeamMesh.visible = Boolean(on);
      headGlow.mesh.visible = Boolean(on);
    },
    flutterFlag(t, wind = 1.0) {
      if (!flagGroup.visible) return;
      const pos = flagGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = flagOrigPos[i * 3];
        const y = flagOrigPos[i * 3 + 1];
        const dist = Math.abs(x) / 0.28; // 0 at pole, 1 at trailing edge
        const wave = Math.sin(t * 6.5 * wind - dist * 5.2 + y * 3.0) * 0.028 * dist;
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
    },
    rev(intensity, t) {
      root.position.y = Math.sin(t * 48) * 0.011 * intensity;
      root.rotation.z = 0.028 * intensity * Math.sin(t * 24);
      frontW.rotation.z = -t * (0.6 + 6.5 * intensity);
      rearW.rotation.z = -t * (0.6 + 6.5 * intensity);
      tailGlow.U.uI.value = 0.8 + 1.6 * intensity;
      revFlare.U.uI.value = 1.6 * intensity * (0.65 + 0.35 * Math.sin(t * 36));
      revTrail.U.uI.value = 1.1 * intensity;
      this.flutterFlag(t, 1.0 + intensity * 2.2);
    },
  };
}

// ---------------------------------------------------------------- Floating Dark-Glass Spatial Configurator HUD
// Six glowing metallic pride paint spheres + delicate luminous cyan-violet callout leader lines
export function vespaConfiguratorHUD({
  orbPos = [0, 1.55, -0.55],
  orbSpread = 0.36,
  callouts = true,
  caliperAnchor = [0.66, 0.56, 0.14],
  exhaustAnchor = [-0.78, 0.58, 0.36],
} = {}) {
  const G = new THREE.Group();
  const maps = getPBRMaps();

  // Sleek translucent dark-glass spatial pill backing for the 6 pride spheres
  const pillW = orbSpread * 6 + 0.28;
  const pillH = 0.44;
  const pillG = new THREE.Group();
  pillG.position.set(...orbPos);

  const low = isLowTier();
  const glassM = low
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#161c26'),
        metalness: 0.12,
        roughness: 0.18,
        transparent: true,
        opacity: 0.48,
        envMapIntensity: 1.05,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#161c26'),
        metalness: 0.08,
        roughness: 0.2,
        clearcoat: 0.55,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: 0.44,
        envMapIntensity: 1.05,
      });
  const pillMesh = new THREE.Mesh(
    beveledShape([[-pillW / 2, -pillH / 2], [pillW / 2, -pillH / 2], [pillW / 2, pillH / 2], [-pillW / 2, pillH / 2]], 0.036, { bevel: 0.022, segs: 3 }),
    glassM
  );
  pillG.add(pillMesh);

  // Razor-thin white specular bevel border around smoky glass pill
  const rimPts = [
    new THREE.Vector3(-pillW / 2 - 0.01, -pillH / 2 - 0.01, 0.024),
    new THREE.Vector3(pillW / 2 + 0.01, -pillH / 2 - 0.01, 0.024),
    new THREE.Vector3(pillW / 2 + 0.01, pillH / 2 + 0.01, 0.024),
    new THREE.Vector3(-pillW / 2 - 0.01, pillH / 2 + 0.01, 0.024),
    new THREE.Vector3(-pillW / 2 - 0.01, -pillH / 2 - 0.01, 0.024),
  ];
  const pillRim = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(rimPts),
    new THREE.LineBasicMaterial({ color: '#d8e4f0', transparent: true, opacity: 0.42 })
  );
  pillG.add(pillRim);

  // Six tactile automotive lacquer sample spheres (no glowing neon balls)
  const orbs = PRIDE_SWATCH_KEYS.map((key, i) => {
    const p = PAINT_PRESETS[key];
    const og = new THREE.Group();
    const x = -orbSpread * 2.5 + i * orbSpread;
    og.position.set(x, 0, 0.09);
    const orbMat = low
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(p.hex),
          metalness: 0.52,
          roughness: 0.16,
          normalMap: maps.flakeNormal,
          normalScale: new THREE.Vector2(0.04, 0.04),
          emissive: new THREE.Color(p.hex),
          emissiveIntensity: 0.04,
          envMapIntensity: 1.25,
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(p.hex),
          metalness: 0.45,
          roughness: 0.2,
          normalMap: maps.flakeNormal,
          normalScale: new THREE.Vector2(0.04, 0.04),
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          iridescence: p.iridescence * 0.45,
          emissive: new THREE.Color(p.hex),
          emissiveIntensity: 0.04,
          envMapIntensity: 1.15,
        });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.112, low ? 16 : 24, low ? 16 : 24), orbMat);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.144, 0.006, 8, 32),
      new THREE.MeshStandardMaterial({
        color: '#e8eff6',
        emissive: '#cfe4f5',
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.85,
      })
    );
    halo.visible = i === 0;
    og.add(sphere, halo);
    pillG.add(og);
    return { key, og, sphere, halo };
  });
  G.add(pillG);

  // Restrained hairline white-silver callout leader lines with real readable CanvasTexture spec badges
  const calloutGroup = new THREE.Group();
  if (callouts) {
    const makeCallout = (from, bend, to, { title = '', sub = '', accent = '#82e8ff' } = {}) => {
      const cg = new THREE.Group();
      const lineMat = new THREE.LineBasicMaterial({ color: '#d6e0ec', transparent: true, opacity: 0.62 });
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(...from),
          new THREE.Vector3(...bend),
          new THREE.Vector3(...to),
        ]),
        lineMat
      );
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 12, 12),
        new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.65 })
      );
      node.position.set(...from);
      const pw = 0.64, ph = 0.165;
      const tex = cachedTex(`callout:${title}:${sub}`, () => canvasTex(384, 104, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = 'rgba(14, 20, 34, 0.90)';
        rrect(g, 3, 3, w - 6, h - 6, 18);
        g.fill();
        g.strokeStyle = 'rgba(214, 232, 250, 0.58)';
        g.lineWidth = 2.5;
        g.stroke();
        g.fillStyle = accent;
        g.fillRect(18, 22, 6, h - 44);
        g.fillStyle = '#f6f8fc';
        g.font = font(700, 30, 'sans');
        g.textBaseline = 'middle';
        g.fillText(title, 36, 40);
        g.fillStyle = '#a8bdd4';
        g.font = font(500, 20, 'mono');
        g.fillText(sub, 36, 74);
      }, { srgb: true }));
      const cx = to[0] + (to[0] >= bend[0] ? pw / 2 + 0.02 : -pw / 2 - 0.02);
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(pw, ph),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.96, side: THREE.DoubleSide })
      );
      badge.position.set(cx, to[1], to[2] + 0.01);
      badge.userData.noShadow = true;
      cg.add(line, node, badge);
      return cg;
    };

    calloutGroup.add(
      makeCallout(
        caliperAnchor,
        [caliperAnchor[0] + 0.30, caliperAnchor[1] + 0.28, caliperAnchor[2] + 0.12],
        [caliperAnchor[0] + 0.50, caliperAnchor[1] + 0.28, caliperAnchor[2] + 0.12],
        { title: 'Brembo 對四卡鉗', sub: 'CNC 陽極 · 浮動碟', accent: '#f26a6a' }
      ),
      makeCallout(
        exhaustAnchor,
        [exhaustAnchor[0] - 0.30, exhaustAnchor[1] + 0.28, exhaustAnchor[2] + 0.10],
        [exhaustAnchor[0] - 0.50, exhaustAnchor[1] + 0.28, exhaustAnchor[2] + 0.10],
        { title: '手工燒鈦排氣管', sub: '藍紫金熱染 · 輕量管', accent: '#7cd8ff' }
      )
    );
  }
  G.add(calloutGroup);

  return {
    group: G,
    pillG,
    calloutGroup,
    setActive(paintKey, t = 0) {
      orbs.forEach((o, i) => {
        const active = o.key === paintKey;
        o.halo.visible = active;
        o.og.position.y = Math.sin(t * 2.0 + i * 0.7) * 0.025 + (active ? 0.03 : 0);
        o.sphere.scale.setScalar(active ? 1.16 : 0.94);
        o.sphere.rotation.y = t * 0.6 + i;
      });
      pillG.position.y = orbPos[1] + Math.sin(t * 1.1) * 0.022;
    },
  };
}

// ---------------------------------------------------------------- Bead-Blasted Sony ZV-E1 + Matte CNC Cage + 35mm Prime + Zoom F6 / MKH416 Tray + Slate
export function paperCinemaRig(_W, { scale = 1, showAudioTray = true } = {}) {
  const G = new THREE.Group();
  const bodyM = makeAluminumMat('#1e2026', { roughness: 0.52, metalness: 0.68 });
  const cageM = makeAluminumMat('#343942', { roughness: 0.38, metalness: 0.84 });
  const silverM = makeAluminumMat('#c2c8d2', { roughness: 0.24, metalness: 0.92 });
  const carbonM = makeCarbonMat();
  const rubberM = makeKnurledRubberMat('#17181d');
  const glassM = makeOpticalGlassMat();
  const emeraldLedM = new THREE.MeshStandardMaterial({
    color: '#46c880',
    emissive: '#38b870',
    emissiveIntensity: 1.05,
    roughness: 0.28,
  });

  const camG = new THREE.Group();
  if (hasGLB('hero_zv_e1_rig')) {
    // Real Blender-crafted Sony ZV-E1 cinema rig on carbon monopod (24-70mm lens, orange ring, deadcat mic, live HUD LCD, T7 SSD)
    // Rotated -90deg around Y so lens points along +X and articulated LCD faces +Z (matching original rig layout)
    const glbRig = loadGLB('hero_zv_e1_rig', {
      h: 0.68,
      x: 0.04,
      y: 0,
      z: -0.02,
      ry: -Math.PI / 2,
      envMapIntensity: 1.32,
      onReady(model) {
        model.traverse((node) => {
          if (!node.isMesh || !node.material) return;
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          for (const m of mats) {
            // Keep AgX soft-lit roll-off: restrain REC LED & LCD emissive so zero blown-out white pixels occur
            if (m.name === 'CamLCD') {
              m.emissiveIntensity = 0.62;
              m.roughness = 0.14;
            } else if (m.emissiveIntensity && m.emissiveIntensity > 1.5) {
              m.emissiveIntensity = 1.35;
            }
          }
        });
      },
    });
    camG.add(glbRig.group);
  } else {
    const body = new THREE.Mesh(
      beveledShape([[-0.22, -0.13], [0.22, -0.13], [0.22, 0.13], [-0.22, 0.13]], 0.26, { bevel: 0.022, segs: 3 }),
      bodyM
    );
    body.position.set(0, 0.18, 0);
    camG.add(body);

    // CNC anodized half-cage + top handle
    const cageTop = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.028, 0.32), cageM);
    cageTop.position.set(0, 0.345, 0);
    const cageSide = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.33, 0.30), cageM);
    cageSide.position.set(-0.24, 0.18, 0);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 16), rubberM);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.02, 0.465, 0);
    const handleMount = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.06), cageM);
    handleMount.position.set(0.09, 0.40, 0);
    camG.add(cageTop, cageSide, handle, handleMount);

    // Multi-coated 35mm cinema prime lens + carbon matte box + cyan-magenta optical flare
    const mountRing = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.032, 28), silverM);
    mountRing.rotation.z = Math.PI / 2; mountRing.position.set(0.245, 0.18, 0);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.116, 0.19, 28), bodyM);
    barrel.rotation.z = Math.PI / 2; barrel.position.set(0.34, 0.18, 0);
    const focusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.068, 28), rubberM);
    focusRing.rotation.z = Math.PI / 2; focusRing.position.set(0.35, 0.18, 0);
    const redRing = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.005, 8, 28), new THREE.MeshStandardMaterial({ color: '#e53835', emissive: '#e53835', emissiveIntensity: 0.45 }));
    redRing.rotation.y = Math.PI / 2; redRing.position.set(0.41, 0.18, 0);
    const matteBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.35), carbonM);
    matteBox.position.set(0.47, 0.18, 0);
    const frontGlass = new THREE.Mesh(new THREE.SphereGeometry(0.092, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), glassM);
    frontGlass.rotation.z = -Math.PI / 2;
    frontGlass.position.set(0.44, 0.18, 0);
    const lensFlareC = sprite('#8cd0e6', 0.2, 0.34); lensFlareC.mesh.position.set(0.54, 0.20, 0.04);
    const lensFlareM = sprite('#c88ca8', 0.16, 0.22); lensFlareM.mesh.position.set(0.54, 0.16, -0.04);
    camG.add(mountRing, barrel, focusRing, redRing, matteBox, frontGlass, lensFlareC.mesh, lensFlareM.mesh);

    // Articulating OLED monitor + tiny restrained red REC tally LED
    const monFrame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.175, 0.26), cageM);
    monFrame.position.set(-0.08, 0.20, 0.25); monFrame.rotation.y = 0.35;
    const monScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.155),
      new THREE.MeshStandardMaterial({ color: '#1b2e3d', emissive: '#428aa8', emissiveIntensity: 0.48, roughness: 0.16 })
    );
    monScreen.position.set(-0.068, 0.20, 0.25); monScreen.rotation.y = Math.PI / 2 + 0.35;
    const tally = sprite('#d83242', 0.11, 1.25);
    tally.mesh.position.set(0.22, 0.31, 0.16);
    camG.add(monFrame, monScreen, tally.mesh);
  }
  G.add(camG);

  // Matte-black Acrylic Clapperboard (proportioned realistically beside ZV-E1 monopod, cached textures)
  const slateG = new THREE.Group();
  slateG.position.set(0.45, 0, 0.36);
  slateG.rotation.y = -0.35;
  slateG.scale.setScalar(0.74);
  const slateTex = cachedTex('slate_face', () => canvasTex(384, 300, (g, w, h) => {
    g.fillStyle = '#14161c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(224,230,238,0.78)'; g.lineWidth = 4;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.beginPath();
    g.moveTo(10, 108); g.lineTo(w - 10, 108);
    g.moveTo(10, 202); g.lineTo(w - 10, 202);
    g.moveTo(w * 0.5, 108); g.lineTo(w * 0.5, 202);
    g.stroke();
    g.fillStyle = '#eceff4';
    g.font = font(800, 36, 'mono'); g.fillText('SETGLASS', 28, 72);
    g.font = font(600, 30, 'mono'); g.fillText('S1-01', 30, 168); g.fillText('35mm', 216, 168);
    g.fillStyle = '#8ec8dc'; g.fillText('夜雨 · TAKE 2', 30, 260);
  }, { srgb: true }));
  const acrylicSide = makeAluminumMat('#1f222a', { roughness: 0.38, metalness: 0.35 });
  const acrylicFace = new THREE.MeshStandardMaterial({ map: slateTex, roughness: 0.32, metalness: 0.08, envMapIntensity: 0.72 });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.29, 0.024),
    [acrylicSide, acrylicSide, acrylicSide, acrylicSide, acrylicFace, acrylicSide]
  );
  board.position.y = 0.145;
  slateG.add(board);

  const stickPivot = new THREE.Group();
  stickPivot.position.set(-0.19, 0.295, 0);
  const stickTex = cachedTex('slate_stick', () => canvasTex(384, 60, (g, w, h) => {
    g.fillStyle = '#111218'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#eef3fa';
    for (let x = -24; x < w + 24; x += 64) {
      g.beginPath(); g.moveTo(x, h); g.lineTo(x + 30, h); g.lineTo(x + 50, 0); g.lineTo(x + 20, 0); g.closePath(); g.fill();
    }
  }, { srgb: true }));
  const stick = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.052, 0.026),
    [acrylicSide, acrylicSide, acrylicSide, acrylicSide, new THREE.MeshStandardMaterial({ map: stickTex, roughness: 0.16, metalness: 0.1 }), acrylicSide]
  );
  stick.position.set(0.19, 0.026, 0);
  stickPivot.add(stick);
  slateG.add(stickPivot);
  G.add(slateG);

  // Dark anodized gear tray: compact 32-bit audio recorder (Zoom F6) + shotgun boom mic (MKH416) + 4 emerald-LED NP-FZ100 batteries (setglass_hero.prompt.md)
  const audioTrayG = new THREE.Group();
  if (showAudioTray) {
    audioTrayG.position.set(-0.52, 0, 0.34);
    audioTrayG.rotation.y = 0.25;
    const tray = new THREE.Mesh(
      beveledShape([[-0.34, -0.18], [0.34, -0.18], [0.34, 0.18], [-0.34, 0.18]], 0.022, { bevel: 0.008, segs: 2 }),
      cageM
    );
    tray.rotation.x = Math.PI / 2;
    tray.position.y = 0.014;
    audioTrayG.add(tray);

    // Compact 32-bit audio recorder (Zoom F6 style)
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.068, 0.14), bodyM);
    rec.position.set(-0.18, 0.058, -0.02);
    const recLcd = new THREE.Mesh(
      new THREE.PlaneGeometry(0.10, 0.036),
      new THREE.MeshStandardMaterial({ color: '#1a384c', emissive: '#5cd8ee', emissiveIntensity: 1.2 })
    );
    recLcd.position.set(-0.18, 0.068, 0.052);
    audioTrayG.add(rec, recLcd);
    for (let k = 0; k < 3; k++) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 10), silverM);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(-0.23 + k * 0.05, 0.038, 0.056);
      audioTrayG.add(knob);
    }

    // Shotgun boom mic (Sennheiser MKH416 style) resting alongside
    const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 14), bodyM);
    mic.rotation.z = Math.PI / 2;
    mic.position.set(0.02, 0.038, -0.11);
    const micRing = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.014, 14), silverM);
    micRing.rotation.z = Math.PI / 2;
    micRing.position.set(0.09, 0.038, -0.11);
    audioTrayG.add(mic, micRing);

    // 4 matte-black NP-FZ100 batteries lined up neatly with tiny pinhole emerald status LEDs
    for (let b = 0; b < 4; b++) {
      const bat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.088, 0.044), bodyM);
      bat.position.set(0.01 + b * 0.072, 0.068, 0.04);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.046), emeraldLedM);
      led.position.set(0.01 + b * 0.072, 0.098, 0.04);
      audioTrayG.add(bat, led);
    }
  }
  G.add(audioTrayG);

  const sh = contactShadow(0.76, 0.74);
  sh.position.set(0.05, 0.005, 0.16);
  G.add(sh);

  G.scale.setScalar(scale);
  return {
    group: G,
    camG,
    slateG,
    audioTrayG,
    clap(openAmt) { stickPivot.rotation.z = openAmt * 0.42; },
  };
}

// ---------------------------------------------------------------- Apple VisionOS-Style Spatial Frosted Glassmorphism Panel
// Crystal specular bevels, optical refraction, glowing circular completion ring, emerald dots & ambient-tinted LUT rims
export function setGlassPanel(_W, { kind = 'callsheet', w = 2.4, h = 1.48 } = {}) {
  const G = new THREE.Group();
  const accentCol = kind === 'lut' ? '#ffb868' : kind === 'spec' ? '#a674ff' : '#7ae8ff';

  const drawPanel = (g, cw, ch) => {
    g.clearRect(0, 0, cw, ch);
    // Translucent refractive frosted VisionOS glass gradient
    const bg = g.createLinearGradient(0, 0, cw, ch);
    bg.addColorStop(0, 'rgba(28, 42, 66, 0.80)');
    bg.addColorStop(0.5, 'rgba(14, 22, 38, 0.86)');
    bg.addColorStop(1, 'rgba(20, 32, 54, 0.82)');
    g.fillStyle = bg;
    rrect(g, 10, 10, cw - 20, ch - 20, 40);
    g.fill();

    // Diagonal Apple VisionOS crystal optical sheen
    const sheen = g.createLinearGradient(0, 0, cw * 0.8, ch * 0.8);
    sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
    sheen.addColorStop(0.32, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(0.45, 'rgba(130,234,255,0.10)');
    sheen.addColorStop(0.52, 'rgba(255,255,255,0.0)');
    sheen.addColorStop(1, 'rgba(176,124,255,0.08)');
    g.fillStyle = sheen;
    rrect(g, 10, 10, cw - 20, ch - 20, 40);
    g.fill();

    // Top crystal highlight bevel rim
    const rimGrad = g.createLinearGradient(0, 0, cw, ch);
    rimGrad.addColorStop(0, 'rgba(235, 248, 255, 0.92)');
    rimGrad.addColorStop(0.45, 'rgba(124, 230, 255, 0.65)');
    rimGrad.addColorStop(1, 'rgba(176, 124, 255, 0.72)');
    g.strokeStyle = rimGrad;
    g.lineWidth = 4;
    g.stroke();

    // Capsule header pill
    g.fillStyle = 'rgba(124, 232, 255, 0.16)';
    rrect(g, 42, 36, 308, 48, 24);
    g.fill();
    g.strokeStyle = 'rgba(180, 240, 255, 0.42)';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#92eeff';
    g.font = font(700, 23, 'sans');
    g.textBaseline = 'middle';

    if (kind === 'callsheet') {
      const pct = calcShotProgress();
      const frac = Math.max(0.04, pct / 100);
      g.fillText('SETGLASS · 通告單', 68, 60);
      g.fillStyle = '#f8f6f0';
      g.font = font(800, 46, 'serif');
      g.fillText('《夜雨》陽明山大仁館', 42, 136);

      const rx = cw - 118, ry = 114, rr = 58;
      g.lineWidth = 11;
      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.beginPath(); g.arc(rx, ry, rr, 0, Math.PI * 2); g.stroke();
      const ringG = g.createLinearGradient(rx - rr, ry - rr, rx + rr, ry + rr);
      ringG.addColorStop(0, '#5cd8ee'); ringG.addColorStop(1, '#3df28e');
      g.strokeStyle = ringG;
      g.lineCap = 'round';
      g.beginPath(); g.arc(rx, ry, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); g.stroke();
      g.fillStyle = '#ffffff'; g.font = font(800, 28, 'mono'); g.textAlign = 'center';
      g.fillText(`${pct}%`, rx, ry + 2);
      g.textAlign = 'left';

      const s = LIVE.setcall.shots;
      const rows = [
        ['07:30', '全組大仁館報到・架燈測試', 'DONE'],
        [s[0].time, `${s[0].id} ${s[0].label}（${s[0].lens}）`, s[0].status],
        [s[2].time, `${s[2].id} ${s[2].label}（${s[2].lens}）`, s[2].status],
        [s[3].time, `${s[3].id} ${s[3].label}（3800K）`, s[3].status],
      ];
      rows.forEach(([tm, desc, st], i) => {
        const y = 236 + i * 92;
        g.fillStyle = st === 'LIVE' ? 'rgba(92, 216, 238, 0.14)' : 'rgba(255,255,255,0.06)';
        rrect(g, 42, y - 32, cw - 84, 72, 18); g.fill();
        const dotCol = st === 'DONE' ? '#3df28e' : st === 'LIVE' ? '#5cd8ee' : '#6c7a94';
        g.fillStyle = dotCol;
        g.beginPath(); g.arc(74, y + 4, 10, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffb868'; g.font = font(700, 27, 'mono'); g.fillText(tm, 104, y + 5);
        g.fillStyle = '#f2eee6'; g.font = font(500, 28, 'sans'); g.fillText(desc, 218, y + 5);
        g.fillStyle = dotCol;
        g.font = font(700, 24, 'mono'); g.fillText(st, cw - 142, y + 5);
      });
    } else if (kind === 'shotlist') {
      g.fillText('SETGLASS · 動態分鏡', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 44, 'serif');
      g.fillText('SHOT LIST｜預計 260 分鐘', 42, 136);
      const shots = LIVE.setcall.shots.map((x) => [x.id, `${x.lens} · ${x.label}`, x.status]);
      shots.forEach(([id, info, badge], i) => {
        const y = 230 + i * 94;
        g.fillStyle = badge === 'LIVE' ? 'rgba(92, 216, 238, 0.16)' : 'rgba(255,255,255,0.06)';
        rrect(g, 42, y - 32, cw - 84, 74, 18); g.fill();
        const dotCol = badge === 'DONE' ? '#3df28e' : badge === 'LIVE' ? '#ffbe68' : '#7a879e';
        g.fillStyle = dotCol;
        g.beginPath(); g.arc(74, y + 5, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#88e6ff'; g.font = font(700, 29, 'mono'); g.fillText(id, 102, y + 6);
        g.fillStyle = '#f8f5ef'; g.font = font(500, 27, 'sans'); g.fillText(info, 224, y + 6);
        g.fillStyle = dotCol;
        g.font = font(700, 24, 'mono'); g.fillText(badge, cw - 144, y + 6);
      });
    } else if (kind === 'gear') {
      const done = LIVE.setgear.gear.filter((x) => x.checked).length;
      g.fillText('SETGLASS · 器材雙清單', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 42, 'serif');
      g.fillText(`文大借用 × 自備點交（${done}/8）`, 42, 136);
      const ccu = LIVE.setgear.gear.filter((x) => x.group === 'ccu');
      const self = LIVE.setgear.gear.filter((x) => x.group === 'self');
      const cols = [
        { x: 42, head: '文大免費借用', col: '#ffb868', items: ccu },
        { x: 528, head: '自備器材與電池', col: '#5cd8ee', items: self },
      ];
      cols.forEach((c) => {
        g.fillStyle = 'rgba(255,255,255,0.06)';
        rrect(g, c.x, 192, 454, 398, 22); g.fill();
        g.fillStyle = c.col; g.font = font(700, 28, 'sans'); g.fillText(c.head, c.x + 28, 240);
        c.items.forEach((it, idx) => {
          const y = 312 + idx * 68;
          g.fillStyle = it.checked ? '#3df28e' : 'rgba(255,255,255,0.16)';
          rrect(g, c.x + 26, y - 10, 22, 22, 6); g.fill();
          g.fillStyle = it.checked ? '#f2eee6' : '#8a96ac';
          g.font = font(500, 26, 'sans'); g.fillText(it.label, c.x + 62, y + 2);
        });
      });
    } else if (kind === 'lut') {
      g.fillText('SETGLASS · 調色筆記', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 42, 'serif');
      g.fillText('大仁館實景 LUT 與光比參數', 42, 136);
      const luts = [
        { id: 'dusk', name: 'Warm Film Dusk', sub: '5200K · 暖金黃昏拱廊', c1: '#f5a14e', c2: '#6b3b5a' },
        { id: 'rain', name: 'Cool Rainy Night', sub: '3800K · Tint -4G 冷藍雨夜', c1: '#42b8e8', c2: '#1a2d5c' },
        { id: 'day', name: 'Japanese Daylight', sub: '5600K · 柔霧日系自然光', c1: '#8ed6c6', c2: '#d5e6dc' },
      ];
      luts.forEach((l, i) => {
        const y = 216 + i * 130;
        const active = LIVE.setgear.lut === l.id;
        if (active) {
          g.fillStyle = 'rgba(92, 216, 238, 0.14)';
          rrect(g, 32, y - 10, cw - 64, 118, 24); g.fill();
        }
        const gr = g.createLinearGradient(42, y, 240, y + 98);
        gr.addColorStop(0, l.c1); gr.addColorStop(1, l.c2);
        g.fillStyle = gr; rrect(g, 42, y, 200, 98, 20); g.fill();
        g.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.45)'; g.lineWidth = active ? 4 : 2; g.stroke();
        g.fillStyle = '#f8f6f0'; g.font = font(700, 30, 'mono'); g.fillText(l.name, 270, y + 34);
        g.fillStyle = active ? '#8ceeff' : '#bad0e6'; g.font = font(500, 26, 'sans'); g.fillText(l.sub, 270, y + 76);
      });
    } else {
      const budget = calcVespaBudget();
      g.fillText('VESPA PRIDE 3D · 規格單', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 42, 'serif');
      g.fillText('PRIDE-946 客製改裝預算', 42, 136);
      budget.items.forEach(([k, val], i) => {
        const y = 226 + i * 78;
        g.fillStyle = '#f2eee6'; g.font = font(500, 28, 'sans'); g.fillText(k, 48, y);
        g.fillStyle = '#ffc068'; g.font = font(700, 28, 'mono'); g.fillText(`NT$ ${val.toLocaleString()}`, cw - 252, y);
      });
      g.fillStyle = 'rgba(158, 98, 255, 0.28)';
      rrect(g, 42, 524, cw - 84, 74, 18); g.fill();
      g.strokeStyle = 'rgba(166, 116, 255, 0.65)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#ffffff'; g.font = font(800, 34, 'sans'); g.fillText('改裝估價合計', 68, 562);
      g.fillStyle = '#82e8ff'; g.font = font(800, 36, 'mono'); g.fillText(`NT$ ${budget.total.toLocaleString()}`, cw - 270, 562);
    }
  };

  const low = isLowTier();
  const pScale = low ? 0.5 : 1;
  const tex = canvasTex(Math.round(1024 * pScale), Math.round(640 * pScale), (g) => {
    g.save();
    g.scale(pScale, pScale);
    drawPanel(g, 1024, 640);
    g.restore();
  }, { srgb: true });
  tex.anisotropy = low ? 2 : 4;
  const redraw = () => {
    const cv = tex.image;
    if (!cv) return;
    const g = cv.getContext('2d');
    g.save();
    g.setTransform(pScale, 0, 0, pScale, 0, 0);
    drawPanel(g, 1024, 640);
    g.restore();
    tex.needsUpdate = true;
  };

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.z = 0.025;
  G.add(mesh);

  // Optically understated Apple VisionOS frosted glass slab + razor-thin specular top rim
  const glassSlabM = low
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#18202c'),
        metalness: 0.1,
        roughness: 0.18,
        transparent: true,
        opacity: 0.36,
        envMapIntensity: 1.1,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#18202c'),
        metalness: 0.06,
        roughness: 0.18,
        clearcoat: 0.55,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: 0.34,
        envMapIntensity: 1.1,
      });
  const slabMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.026), glassSlabM);
  G.add(slabMesh);

  const rimTint = new THREE.Color(accentCol).lerp(new THREE.Color('#dce4ee'), 0.72);
  const edgeBarM = new THREE.MeshStandardMaterial({
    color: rimTint,
    emissive: rimTint,
    emissiveIntensity: 0.32,
    transparent: true,
    opacity: 0.58,
  });
  const topBevel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.006, 0.03), edgeBarM);
  topBevel.position.y = h / 2 + 0.02;
  G.add(topBevel);

  return { group: G, mat, edgeBarM, redraw };
}

// ---------------------------------------------------------------- Machined Aluminum & Glass Prototype Core (Act 1)
export function paperPrototypeBox(_W, { size = 0.66 } = {}) {
  const G = new THREE.Group();
  const aluM = makeAluminumMat('#b4becb', { roughness: 0.2, metalness: 0.95 });
  const darkM = makeAluminumMat('#20232c', { roughness: 0.26, metalness: 0.92 });
  const glassM = isLowTier()
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#1c334a'),
        metalness: 0.22,
        roughness: 0.08,
        transparent: true,
        opacity: 0.56,
        envMapIntensity: 1.9,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#1c334a'),
        metalness: 0.15,
        roughness: 0.06,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.56,
        envMapIntensity: 2.1,
      });

  const base = new THREE.Mesh(new THREE.BoxGeometry(size, 0.03, size), darkM);
  base.position.y = 0.015;
  G.add(base);

  const flaps = [];
  const dirs = [
    { p: [0, 0.02, size / 2], ry: 0 },
    { p: [0, 0.02, -size / 2], ry: Math.PI },
    { p: [size / 2, 0.02, 0], ry: Math.PI / 2 },
    { p: [-size / 2, 0.02, 0], ry: -Math.PI / 2 },
  ];
  for (const d of dirs) {
    const piv = new THREE.Group();
    piv.position.set(...d.p);
    piv.rotation.y = d.ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.62, 0.02), aluM);
    frame.position.y = size * 0.31;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(size * 0.84, size * 0.48, 0.026), glassM);
    pane.position.y = size * 0.31;
    piv.add(frame, pane);
    G.add(piv);
    flaps.push({ piv });
  }

  const coreMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.105, 0),
    new THREE.MeshStandardMaterial({ color: '#ecc898', emissive: '#d8a05c', emissiveIntensity: 1.25, roughness: 0.24 })
  );
  coreMesh.position.set(0, 0.29, 0);
  // Keep halo radius (0.23) strictly below y=0.29 so the billboard NEVER intersects the plinth floor with a hard cut edge
  const coreGlow = sprite('#e8bc82', 0.46, 0);
  coreGlow.mesh.position.set(0, 0.29, 0);
  coreGlow.mesh.userData.noShadow = true;
  G.add(coreMesh, coreGlow.mesh);

  return {
    group: G,
    setFold(fold, glowAmt = 0) {
      const ang = (1 - fold) * (Math.PI / 2 - 0.05);
      flaps.forEach(({ piv }) => { piv.rotation.x = ang; });
      coreMesh.rotation.y += 0.02;
      coreMesh.scale.setScalar(0.4 + 0.72 * glowAmt);
      coreGlow.U.uI.value = glowAmt * 0.78;
    },
  };
}

// ---------------------------------------------------------------- Damp Taipei Rainbow Crosswalk (Authentic Matte Weathered Road Paint)
export function rainbowCrosswalk(_W, { w = 4.8, d = 1.9 } = {}) {
  const G = new THREE.Group();
  const maps = getPBRMaps();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.6, 0.028, d + 0.5),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#14161e'),
      roughness: 0.82,
      roughnessMap: maps.asphaltRough,
      bumpMap: maps.asphaltBump,
      bumpScale: 0.008,
      envMapIntensity: 0.72,
    })
  );
  base.position.y = 0.014;
  base.receiveShadow = true;
  base.castShadow = false;
  base.userData.receiveShadowOnly = true;
  G.add(base);

  const roadPaintCols = ['#9e3c46', '#ad6538', '#b0963e', '#3a7a56', '#385e8c', '#624b8a'];
  const bw = w / roadPaintCols.length;
  roadPaintCols.forEach((hex, i) => {
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      metalness: 0.02,
      roughness: 0.74,
      roughnessMap: maps.asphaltRough,
      bumpMap: maps.asphaltBump,
      bumpScale: 0.006,
      envMapIntensity: 0.65,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.84, 0.008, d), m);
    bar.position.set(-w / 2 + (i + 0.5) * bw, 0.032, 0);
    bar.receiveShadow = true;
    bar.castShadow = false;
    bar.userData.receiveShadowOnly = true;
    G.add(bar);
  });
  return G;
}

// ---------------------------------------------------------------- Aputure 300d II + Octagonal Light Dome II + Feathered Volumetric Mist Beam
export function paperLightStand(_W, { scale = 1, beamColor = '#f4d9b4' } = {}) {
  const G = new THREE.Group();
  const steelM = makeAluminumMat('#262932', { roughness: 0.42, metalness: 0.84 });
  const chromeM = makeAluminumMat('#bac2cc', { roughness: 0.24, metalness: 0.9 });
  const fabricM = new THREE.MeshStandardMaterial({ color: '#181a20', roughness: 0.92, metalness: 0.02, envMapIntensity: 0.45 });
  const diffM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff4e4'),
    emissive: new THREE.Color(beamColor),
    emissiveIntensity: 1.35,
    roughness: 0.4,
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 2.2, 14), chromeM);
  pole.position.y = 1.1; G.add(pole);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.86, 10), steelM);
    leg.position.set(Math.cos(a) * 0.34, 0.22, Math.sin(a) * 0.34);
    leg.rotation.z = -Math.cos(a) * 1.05;
    leg.rotation.x = Math.sin(a) * 1.05;
    G.add(leg);
  }
  const head = new THREE.Group();
  head.position.set(0, 2.15, 0);
  head.rotation.z = -0.28;
  const lampBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.19, 0.19), steelM);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.14, 0.40, 8), fabricM);
  cone.rotation.z = -Math.PI / 2; cone.position.x = 0.28;
  const diff = new THREE.Mesh(new THREE.CircleGeometry(0.43, 8), diffM);
  diff.rotation.y = Math.PI / 2; diff.position.x = 0.482;
  const glow = sprite(beamColor, 1.15, 0.72); glow.mesh.position.x = 0.56;

  // Feathered Fresnel volumetric mist cone (zero plastic funnel seam)
  const volGeo = new THREE.ConeGeometry(1.45, 3.6, 24, 1, true);
  volGeo.translate(0, -1.8, 0);
  const volMat = makeSoftBeamMat(beamColor, 0.13);
  const volBeam = new THREE.Mesh(volGeo, volMat);
  volBeam.position.x = 0.50;
  volBeam.rotation.z = Math.PI / 2;
  volBeam.userData.noShadow = true;

  head.add(lampBody, cone, diff, glow.mesh, volBeam);
  G.add(head);

  const sh = contactShadow(0.65, 0.55); sh.position.y = 0.005; G.add(sh);
  G.scale.setScalar(scale);
  return { group: G, diffM, volMat, glow };
}

// ---------------------------------------------------------------- Matte Pelican-Style Equipment Case & Pinhole-LED NP-FZ100 Cells
export function paperGearCrate(_W, { accent = PAL.cyan, label = 'GEAR' } = {}) {
  const G = new THREE.Group();
  const caseM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1f222a'),
    roughness: 0.68,
    metalness: 0.18,
    bumpMap: getPBRMaps().asphaltBump,
    bumpScale: 0.003,
    envMapIntensity: 0.65,
  });
  const latchM = makeAluminumMat('#9ea6b2', { roughness: 0.3, metalness: 0.88 });
  const cellBodyM = makeAluminumMat('#1a1c22', { roughness: 0.48, metalness: 0.52 });
  // Restrained pinhole emerald green charge status strips
  const emeraldLedM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#44c87e'),
    emissive: new THREE.Color('#38b46e'),
    emissiveIntensity: 1.05,
    roughness: 0.28,
  });

  const base = new THREE.Mesh(
    beveledShape([[-0.46, 0], [0.46, 0], [0.46, 0.34], [-0.46, 0.34]], 0.54, { bevel: 0.025, segs: 3 }),
    caseM
  );
  base.position.y = 0.015;
  G.add(base);

  for (const sx of [-0.28, 0.28]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.03), latchM);
    latch.position.set(sx, 0.24, 0.29);
    G.add(latch);
  }

  const cells = [];
  for (let i = 0; i < 4; i++) {
    const cg = new THREE.Group();
    cg.position.set(-0.27 + i * 0.18, 0.42, -0.05);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.20, 0.105), cellBodyM);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.01, 0.108), emeraldLedM);
    bar.position.y = 0.062;
    cg.add(body, bar);
    G.add(cg);
    cells.push(cg);
  }

  const badgeTex = canvasTex(320, 88, (g, w, h) => {
    g.fillStyle = '#10121a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = accent; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#f2f6fc'; g.font = font(700, 30, 'mono'); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, w / 2, h / 2);
  }, { srgb: true });
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.14),
    new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.24, metalness: 0.22 })
  );
  badge.position.set(0, 0.16, 0.302);
  G.add(badge);

  const sh = contactShadow(0.75, 0.72); sh.position.y = 0.004; G.add(sh);
  return { group: G, cells };
}
