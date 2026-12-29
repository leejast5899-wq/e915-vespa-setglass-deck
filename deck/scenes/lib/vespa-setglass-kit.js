// Apple-Keynote-Grade Photorealistic 3D PBR Prop, Vehicle & VisionOS Spatial Glass Kit
// Aligned with art-src/style.md, keyart.prompt.md, vespa_pride_hero.prompt.md & setglass_hero.prompt.md
import * as THREE from 'three';
import { canvasTex, rrect, font, sprite } from './paper-kit.js';
import { getPBRMaps, contactShadow, enhanceFresnelRim } from './pbr-studio.js';
import { hasGLB, loadGLB } from './gltf.js';
import { LIVE, VARIANT_META, PAINT_META, CALIPER_META, SHOCK_META, EXHAUST_META, STAGE_META, calcVespaBudget, calcShotProgress, calcOverallProgress } from './live-demo.js';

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

function makeClearcoatMat(hex, { iridescence = 0.12, roughness = 0.14, metalness = 0.48 } = {}) {
  const maps = getPBRMaps();
  if (isLowTier()) {
    return enhanceFresnelRim(new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      metalness: Math.min(0.68, metalness + 0.12),
      roughness: Math.max(0.10, roughness - 0.04),
      normalMap: maps.flakeNormal,
      normalScale: new THREE.Vector2(0.04, 0.04),
      envMapIntensity: 1.85,
    }), { color: '#dceeff', strength: 0.46, power: 3.0 });
  }
  return enhanceFresnelRim(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    metalness,
    roughness,
    normalMap: maps.flakeNormal,
    normalScale: new THREE.Vector2(0.04, 0.04),
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 0.96,
    iridescence: Math.min(0.85, iridescence * 0.72),
    iridescenceIOR: 1.42,
    envMapIntensity: 1.85,
  }), { color: '#dceeff', strength: 0.50, power: 3.0 });
}

function makeAluminumMat(hex = '#c4cbd4', { roughness = 0.22, metalness = 0.92 } = {}) {
  const maps = getPBRMaps();
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    metalness,
    roughness: Math.min(roughness, 0.22),
    bumpMap: maps.brushedBump,
    bumpScale: 0.004,
    envMapIntensity: 1.85,
  });
}

function makeCarbonMat() {
  const maps = getPBRMaps();
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6e8ec'),
    map: maps.carbonColor,
    bumpMap: maps.carbonBump,
    bumpScale: 0.008,
    metalness: 0.24,
    roughness: 0.32,
    envMapIntensity: 1.35,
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
      metalness: 0.48,
      roughness: 0.04,
      envMapIntensity: 2.2,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c1522'),
    metalness: 0.18,
    roughness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    iridescence: 0.85,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [260, 560],
    reflectivity: 1.0,
    envMapIntensity: 2.3,
  });
}

// ---------------------------------------------------------------- Mirror Obsidian-Carbon & Machined Aluminum Plinth
export function kraftPlinth(_W, { r = 1.65, h = 0.24, accent = PAL.cyan } = {}) {
  const G = new THREE.Group();
  const slateM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#191c24'),
    metalness: 0.24,
    roughness: 0.36,
    bumpMap: getPBRMaps().asphaltBump,
    bumpScale: 0.004,
    envMapIntensity: 1.45,
  });
  const cncRingM = makeAluminumMat('#d4dce8', { roughness: 0.10, metalness: 0.96 });
  cncRingM.envMapIntensity = 2.2;
  const darkCncM = makeAluminumMat('#222630', { roughness: 0.22, metalness: 0.88 });
  darkCncM.envMapIntensity = 1.75;
  const inlayMat = isLowTier()
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#10131a'),
        metalness: 0.42,
        roughness: 0.10,
        envMapIntensity: 1.85,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0e1118'),
        metalness: 0.34,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        reflectivity: 1.0,
        envMapIntensity: 1.95,
      });
  const ledCol = new THREE.Color(accent);
  const ledM = new THREE.MeshStandardMaterial({
    color: ledCol,
    emissive: ledCol,
    emissiveIntensity: 2.15,
    metalness: 0.35,
    roughness: 0.18,
  });

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.07, h * 0.52, 48), darkCncM);
  lower.position.y = h * 0.26;
  G.add(lower);

  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(r * 1.015, 0.015, 10, 64), ledM);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = h * 0.54;
  G.add(ledRing);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 1.01, h * 0.44, 48), slateM);
  upper.position.y = h * 0.76;
  G.add(upper);

  const bevelRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.975, 0.02, 12, 64), cncRingM);
  bevelRing.rotation.x = Math.PI / 2;
  bevelRing.position.y = h * 0.98;
  G.add(bevelRing);

  const inlay = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.012, 48), inlayMat);
  inlay.position.y = h + 0.002;
  G.add(inlay);

  // Inner chamfer calibration groove + 12 machined chrome hex perimeter fasteners
  const grooveM = makeAluminumMat('#6a7280', { roughness: 0.25, metalness: 0.92 });
  const groove = new THREE.Mesh(new THREE.TorusGeometry(r * 0.935, 0.007, 8, 64), grooveM);
  groove.rotation.x = Math.PI / 2;
  groove.position.y = h + 0.004;
  G.add(groove);

  const boltGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.014, 6);
  const bolts = new THREE.InstancedMesh(boltGeo, cncRingM, 12);
  const _bd = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    _bd.position.set(Math.cos(a) * (r * 0.975), h + 0.004, Math.sin(a) * (r * 0.975));
    _bd.rotation.set(0, a, 0);
    _bd.updateMatrix();
    bolts.setMatrixAt(i, _bd.matrix);
  }
  bolts.instanceMatrix.needsUpdate = true;
  bolts.userData.noShadow = true;
  G.add(bolts);

  const sh = contactShadow(r * 1.38, 0.8);
  sh.position.y = 0.004;
  G.add(sh);

  return { group: G, topY: h + 0.01, inlay, inlayMat };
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
  return cachedTex(`plate:${text}`, () => canvasTex(512, 256, (g, w, h) => { g.save(); g.scale(2, 2); drawPlate(g, w / 2, h / 2, text); g.restore(); }, { srgb: true }));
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

// Cached 512x512 gradient livery textures for non-rainbow pride paint presets on the 1:1 Blender GLB
const LIVERY_GRADIENTS = {
  sunset:    ['#ff5e62', '#ff9966', '#f76b8a', '#9c4dca'],
  neon:      ['#ff2e88', '#8b5cf6', '#38bdf8', '#22d3ee'],
  pastel:    ['#7cc4fa', '#f9a8d4', '#f8fafc', '#f9a8d4', '#7cc4fa'],
  chameleon: ['#0fb99d', '#22d3ee', '#4f46e5', '#a855f7'],
};

function makeLiveryTex(paintKey) {
  const stops = LIVERY_GRADIENTS[paintKey];
  if (!stops) return null;
  return cachedTex(`livery:${paintKey}`, () => canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    stops.forEach((col, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), col));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // Subtle satin pearl band across the scooter curves
    const sheen = g.createLinearGradient(0, 0, 0, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, w, h);
  }, { srgb: true }));
}

function makeTitaniumTex() {
  return cachedTex('exhaust_burnt_ti', () => canvasTex(512, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0.0, '#c29b5a');
    gr.addColorStop(0.28, '#9b6bc2');
    gr.addColorStop(0.55, '#3b82f6');
    gr.addColorStop(0.82, '#22d3ee');
    gr.addColorStop(1.0, '#5a7ea6');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // Subtle TIG weld heat rings
    g.strokeStyle = 'rgba(255,240,210,0.22)';
    g.lineWidth = 3;
    for (let x = 90; x < w; x += 110) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
  }, { srgb: true }));
}

function makeRoundHeadlightAddon(chromeM, headLensM) {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.088, 28), chromeM);
  housing.rotation.z = Math.PI / 2;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.071, 0.011, 12, 28), chromeM);
  bezel.rotation.y = Math.PI / 2;
  bezel.position.x = -0.044;
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.018, 28), headLensM);
  lens.rotation.z = Math.PI / 2;
  lens.position.x = -0.04;
  g.add(housing, bezel, lens);
  return g;
}

function makeVespaFromGLB({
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

  const low = isLowTier();
  const chromeM = makeAluminumMat('#cfd6df', { roughness: 0.18, metalness: 0.94 });
  const aluM = makeAluminumMat('#c2c8d2', { roughness: 0.28, metalness: 0.88 });
  const headLensM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff6e8'),
    emissive: new THREE.Color('#ffe2b4'),
    emissiveIntensity: 1.35,
    roughness: 0.08,
  });
  const titaniumM = low
    ? new THREE.MeshStandardMaterial({
        map: makeTitaniumTex(),
        metalness: 0.96,
        roughness: 0.11,
        envMapIntensity: 2.25,
      })
    : new THREE.MeshPhysicalMaterial({
        map: makeTitaniumTex(),
        metalness: 0.96,
        roughness: 0.11,
        iridescence: 0.85,
        iridescenceIOR: 1.55,
        iridescenceThicknessRange: [220, 480],
        clearcoat: 0.7,
        clearcoatRoughness: 0.04,
        envMapIntensity: 2.25,
      });

  // Mount 1:1 Blender Vespa rotated -90° around Y so:
  //   Front points -X, Rear points +X, Brembo/Öhlins/Exhaust hero side faces +Z (toward camera!)
  //   centerXZ: false keeps the exact wheelbase midpoint (0, 0) as the turntable pivot!
  const refs = {
    bodyPrimary: null,
    bodySecondary: null,
    bodyPrimaryOrigMap: null,
    bodySecondaryOrigCol: null,
    saddle: null,
    saddleOrigPos: null,
    caliperMat: null,
    ohlinsMat: null,
    exhaustCan: null,
    exhaustOrigMat: null,
    plateMesh: null,
    plateMat: null,
    flagCloth: null,
    flagOrigPos: null,
    flagHardware: null,
    headlightHex: null,
    taillightLens: null,
    taillightOrigEmissive: 1.1,
    wheelFront: null,
    wheelRear: null,
    grabRail: null,
    underglowMesh: null,
    roundLamp: null,
    saddleArm: null,
    spareWheel: null,
    sc: 0.8809,
  };

  let curPaint = paint;
  let curVariant = variant;
  let curCaliper = caliper;
  let curShock = shock;
  let curExhaust = exhaust;
  let curPlateText = plateText;
  let customPlateTex = null;
  let curFlag = showFlag;
  let curBeam = headBeam;

  // Headlight beam & refined optical glow (aligned to -X facing headlight at (-0.48, 0.874, 0))
  const headFx = new THREE.Group();
  headFx.position.set(-0.505, 0.874, 0);
  const headGlow = sprite('#ffe8c4', 0.34, 1.15);
  headGlow.mesh.position.set(-0.04, 0, 0);
  let headBeamMesh = null;
  if (headBeam) {
    const beamGeo = new THREE.ConeGeometry(0.42, 1.9, 28, 1, true);
    beamGeo.translate(0, -0.95, 0);
    const beamMat = makeSoftBeamMat('#f4e4cc', 0.19);
    headBeamMesh = new THREE.Mesh(beamGeo, beamMat);
    headBeamMesh.position.set(-0.02, -0.01, 0);
    headBeamMesh.rotation.z = -Math.PI / 2 - 0.14;
    headBeamMesh.userData.noShadow = true;
    headFx.add(headBeamMesh);
  }
  headFx.add(headGlow.mesh);
  headFx.visible = headBeam;
  root.add(headFx);

  // Subtle ruby taillight glow & dual-layer exhaust rev flame (blue core + amber-orange streak, no washed-out white blob)
  const tailGlow = sprite('#e03048', 0.34, 0.95);
  tailGlow.mesh.position.set(0.89, 0.55, 0);
  root.add(tailGlow.mesh);

  const revFlare = sprite('#38bdf8', 0.28, 0);
  revFlare.mesh.position.set(0.80, 0.34, 0.19);
  const revTrail = sprite('#ff5a36', 0.44, 0);
  revTrail.mesh.position.set(0.92, 0.36, 0.19);
  root.add(revFlare.mesh, revTrail.mesh);

  // Subtle damp-asphalt rainbow reflection wash beneath chassis
  const underglowGroup = new THREE.Group();
  if (underglow) {
    const mutedPride = ['#c43c4e', '#d07436', '#cfa83c', '#369862', '#3668b4', '#7a52b0'];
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
      new THREE.PlaneGeometry(1.75, 0.86),
      new THREE.MeshBasicMaterial({
        map: ugTex,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ugPlane.rotation.x = -Math.PI / 2;
    ugPlane.position.set(0, 0.011, 0);
    ugPlane.userData.noShadow = true;
    underglowGroup.add(ugPlane);
  }
  G.add(underglowGroup);

  const sh = contactShadow(1.12, 0.78);
  sh.position.y = 0.005;
  G.add(sh);

  const applyPaint = () => {
    if (!refs.bodyPrimary) return;
    const p = PAINT_PRESETS[curPaint] || PAINT_PRESETS.violet;
    const mats = Array.isArray(refs.bodyPrimary.material) ? refs.bodyPrimary.material : [refs.bodyPrimary.material];
    const m = mats[0];
    if (!m) return;
    if (curPaint === 'rainbow') {
      m.map = refs.bodyPrimaryOrigMap;
      m.color.set('#ffffff');
      m.metalness = 0.36;
      m.roughness = 0.13;
      if ('clearcoat' in m) { m.clearcoat = 1.0; m.clearcoatRoughness = 0.03; }
      if ('iridescence' in m) m.iridescence = 0.38;
      m.envMapIntensity = 1.9;
    } else if (LIVERY_GRADIENTS[curPaint]) {
      m.map = makeLiveryTex(curPaint);
      m.color.set('#ffffff');
      m.metalness = 0.44;
      m.roughness = 0.13;
      if ('clearcoat' in m) { m.clearcoat = 1.0; m.clearcoatRoughness = 0.03; }
      if ('iridescence' in m) m.iridescence = Math.min(0.72, p.iridescence + 0.18);
      m.envMapIntensity = 1.9;
    } else {
      m.map = null;
      m.color.set(p.hex);
      m.metalness = 0.54;
      m.roughness = 0.13;
      if ('clearcoat' in m) { m.clearcoat = 1.0; m.clearcoatRoughness = 0.03; }
      if ('iridescence' in m) m.iridescence = Math.min(0.72, p.iridescence + 0.15);
      m.envMapIntensity = 1.9;
    }
    enhanceFresnelRim(m, { color: '#dceeff', strength: 0.52, power: 3.0 });
    m.needsUpdate = true;

    if (refs.bodySecondary) {
      const sMats = Array.isArray(refs.bodySecondary.material) ? refs.bodySecondary.material : [refs.bodySecondary.material];
      const sm = sMats[0];
      if (sm) {
        if (curPaint === 'rainbow' || curPaint === 'pastel') {
          sm.color.copy(refs.bodySecondaryOrigCol || new THREE.Color('#f0eee8'));
        } else if (curPaint === 'sunset') {
          sm.color.set('#e8d5cc');
        } else if (curPaint === 'chameleon') {
          sm.color.set('#223c42');
        } else if (curPaint === 'neon') {
          sm.color.set('#232542');
        } else {
          sm.color.set(p.hex).lerp(new THREE.Color('#d8dadf'), 0.28);
        }
        sm.metalness = 0.26;
        sm.roughness = 0.16;
        if ('clearcoat' in sm) { sm.clearcoat = 0.88; sm.clearcoatRoughness = 0.04; }
        sm.envMapIntensity = 1.6;
        sm.needsUpdate = true;
      }
    }
  };

  const applyVariant = () => {
    if (!refs.bodyPrimary) return;
    const is946 = curVariant === '946';
    const isGts = curVariant === 'gts';
    const isPri = curVariant === 'primavera';
    const isPx = curVariant === 'px';

    if (refs.headlightHex) refs.headlightHex.visible = !isPri;
    if (refs.roundLamp) refs.roundLamp.visible = isPri;
    if (refs.grabRail) refs.grabRail.visible = isGts || curVariant === 'sprint' || isPri;
    if (refs.spareWheel) refs.spareWheel.visible = isPx;
    if (refs.saddleArm) refs.saddleArm.visible = is946;

    if (refs.saddle && refs.saddleOrigPos) {
      refs.saddle.position.copy(refs.saddleOrigPos);
      if (is946) {
        refs.saddle.position.y += 0.055;
        refs.saddle.position.z += 0.04;
        refs.saddle.scale.set(0.84, 0.85, 0.72);
      } else {
        refs.saddle.scale.set(1, 1, 1);
      }
    }

    // Wide-body GTS cruiser proportion vs agile 946 sculpture
    if (refs.glbGroup) {
      refs.glbGroup.scale.set(isGts ? 1.12 : is946 ? 0.94 : 1.0, 1.0, isGts ? 1.06 : 1.0);
    }
  };

  const applyUpgrades = () => {
    if (refs.caliperMat && curCaliper) {
      refs.caliperMat.color.set(curCaliper).lerp(new THREE.Color('#1e1f24'), 0.12);
      refs.caliperMat.metalness = 0.88;
      refs.caliperMat.roughness = 0.14;
      refs.caliperMat.envMapIntensity = 2.1;
      refs.caliperMat.needsUpdate = true;
    }
    if (refs.ohlinsMat && curShock) {
      refs.ohlinsMat.color.set(curShock).lerp(new THREE.Color('#1e1f24'), 0.1);
      refs.ohlinsMat.metalness = 0.88;
      refs.ohlinsMat.roughness = 0.14;
      refs.ohlinsMat.envMapIntensity = 2.1;
      refs.ohlinsMat.needsUpdate = true;
    }
    if (refs.exhaustCan) {
      refs.exhaustCan.material = curExhaust === 'carbon' ? (refs.exhaustOrigMat || titaniumM) : titaniumM;
    }
  };

  const applyPlate = () => {
    if (!refs.plateMat) return;
    const clean = String(curPlateText || 'PRIDE-946').trim().slice(0, 10).toUpperCase() || 'PRIDE-946';
    if (!customPlateTex) {
      customPlateTex = canvasTex(512, 256, (g, w, h) => { g.save(); g.scale(2, 2); drawPlate(g, w / 2, h / 2, clean); g.restore(); }, { srgb: true });
      customPlateTex.flipY = false;
    } else {
      const cv = customPlateTex.image;
      if (cv) {
        drawPlate(cv.getContext('2d'), cv.width, cv.height, clean);
        customPlateTex.needsUpdate = true;
      }
    }
    refs.plateMat.map = customPlateTex;
    refs.plateMat.needsUpdate = true;
  };

  const applyFlag = () => {
    if (refs.flagCloth) refs.flagCloth.visible = Boolean(curFlag);
    if (refs.flagHardware) refs.flagHardware.visible = Boolean(curFlag);
  };

  const glb = loadGLB('hero_vespa_pride', {
    h: 1.24,
    ry: -Math.PI / 2,
    centerXZ: false,
    envMapIntensity: 1.35,
    cloneMaterials: true,
    onReady(model, grp) {
      refs.glbGroup = grp;
      // Capture named dynamic nodes
      model.traverse((node) => {
        const n = node.name || '';
        if (n === 'Body_Primary') {
          refs.bodyPrimary = node;
          const m = Array.isArray(node.material) ? node.material[0] : node.material;
          if (m) refs.bodyPrimaryOrigMap = m.map || null;
        } else if (n === 'Body_Secondary') {
          refs.bodySecondary = node;
          const m = Array.isArray(node.material) ? node.material[0] : node.material;
          if (m && m.color) refs.bodySecondaryOrigCol = m.color.clone();
        } else if (n === 'Saddle_Group') {
          refs.saddle = node;
          refs.saddleOrigPos = node.position.clone();
        } else if (n === 'Caliper_Body') {
          const m = Array.isArray(node.material) ? node.material[0] : node.material;
          refs.caliperMat = m || null;
        } else if (n === 'Ohlins_Spring') {
          const m = Array.isArray(node.material) ? node.material[0] : node.material;
          refs.ohlinsMat = m || null;
        } else if (n === 'Exhaust_Can') {
          refs.exhaustCan = node;
          refs.exhaustOrigMat = node.material;
        } else if (n === 'LicensePlate_Card') {
          refs.plateMesh = node;
          const m = Array.isArray(node.material) ? node.material[0] : node.material;
          refs.plateMat = m || null;
        } else if (n === 'Flag_Cloth') {
          refs.flagCloth = node;
          if (node.geometry && node.geometry.attributes.position) {
            // Unpack POSITION safely (handles glTF InterleavedBufferAttribute with byteStride=32!)
            const pAttr = node.geometry.attributes.position;
            const packed = new Float32Array(pAttr.count * 3);
            for (let i = 0; i < pAttr.count; i++) {
              packed[i * 3] = pAttr.getX(i);
              packed[i * 3 + 1] = pAttr.getY(i);
              packed[i * 3 + 2] = pAttr.getZ(i);
            }
            const cleanAttr = new THREE.BufferAttribute(packed, 3);
            node.geometry = node.geometry.clone();
            node.geometry.setAttribute('position', cleanAttr);
            refs.flagOrigPos = new Float32Array(packed);
          }
        } else if (n === 'Flag_Hardware') {
          refs.flagHardware = node;
          refs.flagHardwareOrigPos = node.position.clone();
        } else if (n === 'Headlight_Hex') {
          refs.headlightHex = node;
        } else if (n === 'Taillight_Lens') {
          refs.taillightLens = node;
          const m = Array.isArray(node.material) ? node.material[0] : node.material;
          if (m && 'emissiveIntensity' in m) refs.taillightOrigEmissive = m.emissiveIntensity;
        } else if (n === 'Wheel_Front') {
          refs.wheelFront = node;
        } else if (n === 'Wheel_Rear') {
          refs.wheelRear = node;
        } else if (n === 'GrabRail_GTS') {
          refs.grabRail = node;
          refs.grabRailOrigPos = node.position.clone();
        } else if (n === 'Underglow_Strips') {
          refs.underglowMesh = node;
        } else if (n === 'Windshield_Smoke') {
          refs.windshield = node;
          refs.windshieldOrigPos = node.position.clone();
        }
        if (n === 'Caliper_Body') { refs.caliperNode = node; refs.caliperOrigPos = node.position.clone(); }
        if (n === 'Ohlins_Spring') { refs.ohlinsNode = node; refs.ohlinsOrigPos = node.position.clone(); }
        if (n === 'Exhaust_Can') { refs.exhaustOrigPos = node.position.clone(); }
        // Boost reflective chrome/glass/metal PBR + HDR emissives while stripping KHR_materials_transmission (no double pass!)
        if (node.isMesh && node.material) {
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          for (const m of mats) {
            const mn = `${n} ${m.name || ''}`;
            if ('transmission' in m && m.transmission > 0) {
              m.transmission = 0;
              m.transparent = true;
              m.opacity = m.name === 'Mat_Glass_Smoke' ? 0.44 : 0.30;
              m.roughness = 0.03;
              m.metalness = 0.18;
              if ('clearcoat' in m) { m.clearcoat = 1.0; m.clearcoatRoughness = 0.02; }
              m.envMapIntensity = 2.4;
              m.depthWrite = false;
              m.needsUpdate = true;
            } else if ((m.metalness ?? 0) >= 0.45 || /Chrome|Metal|Rim|Disc|Mirror|Trim|Hardware|Fork|Rail|Exhaust/i.test(mn)) {
              m.roughness = Math.min(m.roughness ?? 0.3, 0.14);
              m.metalness = Math.max(m.metalness ?? 0.8, 0.90);
              m.envMapIntensity = 2.2;
              m.needsUpdate = true;
            }
            if (m.name === 'Mat_LED_Headlight' || m.name === 'Mat_LED_DRL') {
              m.emissiveIntensity = 2.6;
            } else if (n === 'Taillight_Lens') {
              m.emissiveIntensity = 2.3;
              refs.taillightOrigEmissive = 2.3;
            } else if (m.name === 'Mat_Underglow') {
              m.emissiveIntensity = 1.9;
            }
          }
          if (n === 'Flag_Cloth' || n === 'Underglow_Strips' || n === 'Windshield_Smoke' || n === 'Taillight_Lens') {
            node.userData.noShadow = true;
            node.castShadow = false;
          }
        }
      });

      // Add retro chrome round headlamp for Primavera variant (in deck root space aligned to (-0.48, 0.874, 0))
      refs.roundLamp = makeRoundHeadlightAddon(chromeM, headLensM);
      refs.roundLamp.position.set(-0.485, 0.874, 0);
      refs.roundLamp.visible = false;
      root.add(refs.roundLamp);

      // Add cantilevered brushed-aluminum saddle arm for Vespa 946 variant
      refs.saddleArm = new THREE.Mesh(
        beveledShape([[-0.22, -0.02], [0.22, -0.02], [0.16, 0.045], [-0.14, 0.045]], 0.14, { bevel: 0.012, segs: 3 }),
        aluM
      );
      refs.saddleArm.position.set(0.32, 0.65, 0);
      refs.saddleArm.rotation.z = -0.18;
      refs.saddleArm.visible = false;
      root.add(refs.saddleArm);

      // Add real cloned whitewall spare wheel mounted on the side for PX 150 variant
      if (refs.wheelRear) {
        refs.spareWheel = refs.wheelRear.clone(true);
        refs.spareWheel.scale.setScalar(0.84 * model.scale.x);
        refs.spareWheel.position.set(0.45, 0.42, -0.25);
        refs.spareWheel.rotation.set(0, 0, 0);
        refs.spareWheel.visible = false;
        root.add(refs.spareWheel);
      }

      if (refs.underglowMesh) refs.underglowMesh.visible = Boolean(underglow);

      applyPaint();
      applyVariant();
      applyUpgrades();
      applyPlate();
      applyFlag();
    },
  });

  root.add(glb.group);

  // Expanding 3D exhaust shockwave ring + holographic vertical scan ring for dramatic morphs & backfire rev
  const shockMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#60a5fa'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shockRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 10, 28), shockMat);
  shockRing.rotation.y = Math.PI / 2;
  shockRing.position.set(0.84, 0.34, 0.19);
  shockRing.userData.noShadow = true;
  shockRing.visible = false;
  root.add(shockRing);

  const scanMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#5cd8ee'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const scanRing = new THREE.Mesh(new THREE.RingGeometry(1.04, 1.16, 64), scanMat);
  scanRing.rotation.x = -Math.PI / 2;
  scanRing.position.y = 0.05;
  scanRing.userData.noShadow = true;
  scanRing.visible = false;
  root.add(scanRing);

  G.scale.setScalar(scale);

  return {
    group: G,
    root,
    isGLB: true,
    tailGlow,
    revFlare,
    underglowGroup,
    getAnchors() {
      // Exact local coordinates inside G (scaled by scale) for Act 3 leader lines
      return {
        caliper: [-0.66 * scale, 0.255 * scale, 0.075 * scale],
        exhaust: [0.56 * scale, 0.275 * scale, 0.215 * scale],
      };
    },
    setPaint(name) {
      if (curPaint === name) return;
      curPaint = name;
      applyPaint();
    },
    setVariant(v) {
      if (curVariant === v) return;
      curVariant = v;
      applyVariant();
    },
    setUpgrades({ caliperHex, shockHex, exhaustType } = {}) {
      if (caliperHex) curCaliper = caliperHex;
      if (shockHex) curShock = shockHex;
      if (exhaustType) curExhaust = exhaustType;
      applyUpgrades();
    },
    setPlate(text) {
      const clean = String(text || 'PRIDE-946').trim().slice(0, 10).toUpperCase() || 'PRIDE-946';
      if (clean === curPlateText) return;
      curPlateText = clean;
      applyPlate();
    },
    setFlagVisible(on) {
      curFlag = Boolean(on);
      applyFlag();
    },
    setHeadBeamVisible(on) {
      curBeam = Boolean(on);
      headFx.visible = curBeam;
    },
    flutterFlag(t, wind = 1.0) {
      if (!curFlag || !refs.flagCloth || !refs.flagOrigPos) return;
      const pos = refs.flagCloth.geometry.attributes.position;
      const orig = refs.flagOrigPos;
      // In GLB space flag pole is around z = -1.13, cloth trails toward z = -1.567
      const zMin = -1.13;
      const span = 0.44;
      for (let i = 0; i < pos.count; i++) {
        const x = orig[i * 3];
        const y = orig[i * 3 + 1];
        const z = orig[i * 3 + 2];
        const dist = Math.max(0, Math.min(1, (zMin - z) / span));
        const wave = Math.sin(t * 6.5 * wind - dist * 5.2 + y * 3.0) * 0.032 * dist;
        pos.setX(i, x + wave);
      }
      pos.needsUpdate = true;
    },
    setExplode(k = 0) {
      const e = Math.max(0, Math.min(1, k));
      // GLB local frame rotated -90° around Y: local +X faces camera (+Z), local +Z is front (-X), local +Y is up
      if (refs.caliperNode && refs.caliperOrigPos) {
        refs.caliperNode.position.set(
          refs.caliperOrigPos.x + e * 0.42,
          refs.caliperOrigPos.y - e * 0.04,
          refs.caliperOrigPos.z + e * 0.24
        );
      }
      if (refs.ohlinsNode && refs.ohlinsOrigPos) {
        refs.ohlinsNode.position.set(
          refs.ohlinsOrigPos.x + e * 0.46,
          refs.ohlinsOrigPos.y + e * 0.22,
          refs.ohlinsOrigPos.z - e * 0.08
        );
      }
      if (refs.exhaustCan && refs.exhaustOrigPos) {
        refs.exhaustCan.position.set(
          refs.exhaustOrigPos.x + e * 0.56,
          refs.exhaustOrigPos.y - e * 0.02,
          refs.exhaustOrigPos.z - e * 0.26
        );
      }
      if (refs.saddle && refs.saddleOrigPos) {
        refs.saddle.position.y = refs.saddleOrigPos.y + (curVariant === '946' ? 0.055 : 0) + e * 0.34;
      }
      if (refs.windshield && refs.windshieldOrigPos) {
        refs.windshield.position.set(
          refs.windshieldOrigPos.x,
          refs.windshieldOrigPos.y + e * 0.32,
          refs.windshieldOrigPos.z + e * 0.26
        );
      }
      if (refs.grabRail && refs.grabRailOrigPos) {
        refs.grabRail.position.set(
          refs.grabRailOrigPos.x,
          refs.grabRailOrigPos.y + e * 0.18,
          refs.grabRailOrigPos.z - e * 0.28
        );
      }
    },
    setScanRing(yNorm = -1, colorHex = '#5cd8ee') {
      if (yNorm < 0 || yNorm > 1) {
        scanRing.visible = false;
        scanMat.opacity = 0;
        return;
      }
      scanRing.visible = true;
      scanRing.position.y = 0.08 + yNorm * 1.24;
      const edge = Math.sin(yNorm * Math.PI);
      scanMat.color.set(colorHex);
      scanMat.opacity = 0.85 * edge;
      scanRing.scale.setScalar(0.92 + 0.16 * edge);
    },
    setFlameColor(hex) {
      if (!hex) return;
      const c = new THREE.Color(hex);
      if (revFlare.mesh.material.uniforms?.uC) revFlare.mesh.material.uniforms.uC.value.set(c.r, c.g, c.b);
      if (revTrail.mesh.material.uniforms?.uC) revTrail.mesh.material.uniforms.uC.value.set(c.r, c.g, c.b);
      shockMat.color.copy(c);
    },
    rev(intensity, t) {
      root.position.y = Math.sin(t * 48) * 0.008 * intensity;
      root.rotation.z = 0.02 * intensity * Math.sin(t * 24);
      // Wheel axle in GLB space is X -> rotate.x spins wheels forward cleanly!
      if (refs.wheelFront) refs.wheelFront.rotation.x = t * (0.6 + 7.5 * intensity);
      if (refs.wheelRear) refs.wheelRear.rotation.x = t * (0.6 + 7.5 * intensity);
      if (refs.taillightLens) {
        const m = Array.isArray(refs.taillightLens.material) ? refs.taillightLens.material[0] : refs.taillightLens.material;
        if (m && 'emissiveIntensity' in m) m.emissiveIntensity = refs.taillightOrigEmissive + 1.8 * intensity;
      }
      tailGlow.U.uI.value = 0.95 + 1.35 * intensity;
      revFlare.U.uI.value = 1.45 * intensity * (0.65 + 0.35 * Math.sin(t * 36));
      revTrail.U.uI.value = 1.05 * intensity;
      if (intensity > 0.18) {
        shockRing.visible = true;
        const ph = (t * 3.8) % 1.0;
        shockRing.position.set(0.84 + ph * 0.95, 0.34 + ph * 0.06, 0.19);
        shockRing.scale.setScalar(0.6 + ph * 2.4);
        shockMat.opacity = (1.0 - ph) * 0.85 * intensity;
      } else {
        shockRing.visible = false;
        shockMat.opacity = 0;
      }
      this.flutterFlag(t, 1.0 + intensity * 2.2);
    },
  };
}

export function paperVespa(_W, opts = {}) {
  if (hasGLB('hero_vespa_pride')) {
    return makeVespaFromGLB(opts);
  }
  const {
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
  } = opts;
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

  // Sculpted front fender arching cleanly OVER the front tire + chrome crest
  const fender = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.18, 24, 1, false, -0.95, 1.9), bodyM);
  fender.rotation.x = Math.PI / 2;
  fender.rotation.z = 0;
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
        customPlateTex = canvasTex(512, 256, (g, w, h) => { g.save(); g.scale(2, 2); drawPlate(g, w / 2, h / 2, clean); g.restore(); }, { srgb: true });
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
      ? enhanceFresnelRim(new THREE.MeshStandardMaterial({
          color: new THREE.Color(p.hex),
          metalness: 0.65,
          roughness: 0.09,
          normalMap: maps.flakeNormal,
          normalScale: new THREE.Vector2(0.04, 0.04),
          emissive: new THREE.Color(p.hex),
          emissiveIntensity: 0.14,
          envMapIntensity: 2.2,
        }), { color: p.hex, strength: 0.65, power: 2.6 })
      : enhanceFresnelRim(new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(p.hex),
          metalness: 0.58,
          roughness: 0.07,
          normalMap: maps.flakeNormal,
          normalScale: new THREE.Vector2(0.04, 0.04),
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          iridescence: 0.72,
          emissive: new THREE.Color(p.hex),
          emissiveIntensity: 0.14,
          envMapIntensity: 2.2,
        }), { color: p.hex, strength: 0.65, power: 2.6 });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.112, low ? 16 : 24, low ? 16 : 24), orbMat);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.144, 0.007, 8, 32),
      new THREE.MeshStandardMaterial({
        color: '#f2f7ff',
        emissive: '#bde4ff',
        emissiveIntensity: 2.4,
        transparent: true,
        opacity: 0.94,
      })
    );
    halo.visible = i === 0;
    og.add(sphere, halo);
    pillG.add(og);
    return { key, og, sphere, halo };
  });
  G.add(pillG);

  // Restrained hairline white-silver callout leader lines with dynamic CanvasTexture spec badges
  const calloutGroup = new THREE.Group();
  const calloutUpdaters = {};
  if (callouts) {
    const drawBadge = (g, w, h, title, sub, accent) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(12, 18, 32, 0.92)';
      rrect(g, 3, 3, w - 6, h - 6, 18);
      g.fill();
      g.strokeStyle = 'rgba(218, 234, 252, 0.62)';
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
    };

    const makeCallout = (key, from, bend, to, { title = '', sub = '', accent = '#82e8ff' } = {}) => {
      const cg = new THREE.Group();
      const lineMat = new THREE.LineBasicMaterial({ color: '#d6e0ec', transparent: true, opacity: 0.65 });
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(...from),
          new THREE.Vector3(...bend),
          new THREE.Vector3(...to),
        ]),
        lineMat
      );
      const nodeMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.72 });
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), nodeMat);
      node.position.set(...from);
      const pw = 0.68, ph = 0.175;
      const tex = canvasTex(768, 208, (g, w, h) => { g.save(); g.scale(2, 2); drawBadge(g, w / 2, h / 2, title, sub, accent); g.restore(); }, { srgb: true });
      const cx = to[0] + (to[0] >= bend[0] ? pw / 2 + 0.02 : -pw / 2 - 0.02);
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(pw, ph),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.96, side: THREE.DoubleSide })
      );
      badge.position.set(cx, to[1], to[2] + 0.01);
      badge.userData.noShadow = true;
      cg.add(line, node, badge);
      let lastKey = `${title}|${sub}|${accent}`;
      calloutUpdaters[key] = (nt, ns, na = accent) => {
        const nk = `${nt}|${ns}|${na}`;
        if (nk === lastKey) return;
        lastKey = nk;
        const cv = tex.image;
        if (cv) {
          const ctx2 = cv.getContext('2d');
          ctx2.save(); ctx2.setTransform(2, 0, 0, 2, 0, 0);
          drawBadge(ctx2, 384, 104, nt, ns, na);
          ctx2.restore();
          tex.needsUpdate = true;
        }
        nodeMat.color.set(na);
        nodeMat.emissive.set(na);
      };
      return cg;
    };

    calloutGroup.add(
      makeCallout(
        'caliper',
        caliperAnchor,
        [caliperAnchor[0] - 0.16, caliperAnchor[1] + 0.24, caliperAnchor[2] + 0.14],
        [caliperAnchor[0] - 0.30, caliperAnchor[1] + 0.24, caliperAnchor[2] + 0.14],
        { title: 'Brembo 紅對四卡鉗', sub: '前輪煞車升級 · 剎車更穩', accent: '#f26a6a' }
      ),
      makeCallout(
        'exhaust',
        exhaustAnchor,
        [exhaustAnchor[0] + 0.16, exhaustAnchor[1] + 0.22, exhaustAnchor[2] + 0.12],
        [exhaustAnchor[0] + 0.28, exhaustAnchor[1] + 0.22, exhaustAnchor[2] + 0.12],
        { title: '手工燒鈦排氣管', sub: '彩色燒鈦管 · 高亢聲浪', accent: '#7cd8ff' }
      )
    );
  }
  G.add(calloutGroup);

  return {
    group: G,
    pillG,
    calloutGroup,
    setCallouts({ caliperTitle, caliperSub, caliperAccent, exhaustTitle, exhaustSub, exhaustAccent } = {}) {
      if (calloutUpdaters.caliper && caliperTitle) calloutUpdaters.caliper(caliperTitle, caliperSub, caliperAccent);
      if (calloutUpdaters.exhaust && exhaustTitle) calloutUpdaters.exhaust(exhaustTitle, exhaustSub, exhaustAccent);
    },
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
  const bodyM = enhanceFresnelRim(makeAluminumMat('#1e222a', { roughness: 0.24, metalness: 0.78 }), { color: '#a8e4ff', strength: 0.42, power: 3.2 });
  const cageM = enhanceFresnelRim(makeAluminumMat('#343c48', { roughness: 0.20, metalness: 0.88 }), { color: '#a8e4ff', strength: 0.48, power: 3.0 });
  const silverM = makeAluminumMat('#d4dce8', { roughness: 0.12, metalness: 0.96 });
  const carbonM = makeCarbonMat();
  const rubberM = makeKnurledRubberMat('#17181d');
  const glassM = makeOpticalGlassMat();
  const emeraldLedM = new THREE.MeshStandardMaterial({
    color: '#5eff9e',
    emissive: '#3df28e',
    emissiveIntensity: 2.35,
    roughness: 0.2,
  });

  const camG = new THREE.Group();
  if (hasGLB('hero_zv_e1_rig')) {
    // Real Blender-crafted Sony ZV-E1 cinema rig on carbon monopod (24-70mm lens, orange ring, deadcat mic, live HUD LCD, T7 SSD)
    const glbRig = loadGLB('hero_zv_e1_rig', {
      h: 0.68,
      x: 0.04,
      y: 0,
      z: -0.02,
      ry: -Math.PI / 2,
      envMapIntensity: 1.8,
      onReady(model) {
        model.traverse((node) => {
          if (!node.isMesh || !node.material) return;
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          for (const m of mats) {
            const mn = `${node.name || ''} ${m.name || ''}`;
            if (/Lens|Glass|Optic|LCD/i.test(mn)) {
              m.roughness = 0.04;
              m.envMapIntensity = 2.35;
              if (m.name === 'CamLCD') m.emissiveIntensity = 1.05;
            } else if ((m.metalness ?? 0) >= 0.4 || /Cage|Metal|Ring|Alu|SSD|Mount|Tripod/i.test(mn)) {
              m.roughness = Math.min(m.roughness ?? 0.35, 0.20);
              m.metalness = Math.max(m.metalness ?? 0.75, 0.84);
              m.envMapIntensity = 2.05;
              enhanceFresnelRim(m, { color: '#a8e4ff', strength: 0.48, power: 3.0 });
            } else {
              m.roughness = Math.min(m.roughness ?? 0.45, 0.32);
              m.envMapIntensity = 1.65;
              enhanceFresnelRim(m, { color: '#a8e4ff', strength: 0.42, power: 3.2 });
            }
            if (m.name !== 'CamLCD' && m.emissiveIntensity && m.emissiveIntensity > 0.2) {
              m.emissiveIntensity = 2.5;
            }
            m.needsUpdate = true;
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
  const slateTex = cachedTex('slate_face', () => canvasTex(768, 600, (g, w, h) => {
    g.save(); g.scale(2, 2); w /= 2; h /= 2;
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
    g.restore();
  }, { srgb: true }));
  const acrylicSide = makeAluminumMat('#1f222a', { roughness: 0.20, metalness: 0.55 });
  const acrylicFace = new THREE.MeshStandardMaterial({ map: slateTex, roughness: 0.12, metalness: 0.15, envMapIntensity: 1.85 });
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
      new THREE.MeshStandardMaterial({ color: '#4ee6ff', emissive: '#5cd8ee', emissiveIntensity: 2.1 })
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
  const accentCol = kind === 'lut' ? '#ffb868' : kind === 'spec' ? '#a674ff' : kind === 'previs' ? '#f3d65f' : '#7ae8ff';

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
      const pct = calcOverallProgress();
      const frac = Math.max(0.04, pct / 100);
      g.fillText('SETGLASS · 通告單', 68, 60);
      g.fillStyle = '#f8f6f0';
      g.font = font(800, 44, 'serif');
      g.fillText('《夜雨》陽明山大仁館', 42, 132);
      g.fillStyle = '#ffd696';
      g.font = font(600, 22, 'sans');
      g.fillText('18°C · 傍晚降雨 70% · 通告2/5 · 到場4/5 · 鏡2/10 · 器材9/12', 42, 178);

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
        ['07:30', '劇組集合・器材點交', 'DONE'],
        ['08:30', '陳設打光・定裝試鏡', 'DONE'],
        ['09:30', `A 機開拍 ${s[0].id}–S2-02`, s[2].status],
        ['12:30', '放飯充電・DIT 備份', 'NEXT'],
        ['17:30', '轉場夜戲・S3-01–S3-04', 'NEXT'],
      ];
      rows.forEach(([tm, desc, st], i) => {
        const y = 224 + i * 76;
        g.fillStyle = st === 'LIVE' ? 'rgba(92, 216, 238, 0.14)' : 'rgba(255,255,255,0.06)';
        rrect(g, 42, y - 28, cw - 84, 62, 16); g.fill();
        const dotCol = st === 'DONE' ? '#3df28e' : st === 'LIVE' ? '#5cd8ee' : '#6c7a94';
        g.fillStyle = dotCol;
        g.beginPath(); g.arc(74, y + 3, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffb868'; g.font = font(700, 26, 'mono'); g.fillText(tm, 102, y + 4);
        g.fillStyle = '#f2eee6'; g.font = font(500, 26, 'sans'); g.fillText(desc, 214, y + 4);
        g.fillStyle = dotCol;
        g.font = font(700, 22, 'mono'); g.fillText(st, cw - 136, y + 4);
      });
    } else if (kind === 'shotlist') {
      g.fillText('SETGLASS · 示範 S1 場 4 鏡', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 38, 'serif');
      g.fillText('全片 10 鏡 / 260 分鐘（S1-01～04）', 42, 136);
      const shots = LIVE.setcall.shots.map((x) => [x.id, `${x.lens} · ${x.label}`, x.status]);
      shots.forEach(([id, info, badge], i) => {
        const y = 230 + i * 94;
        g.fillStyle = badge === 'LIVE' ? 'rgba(92, 216, 238, 0.16)' : 'rgba(255,255,255,0.06)';
        rrect(g, 42, y - 32, cw - 84, 74, 18); g.fill();
        const dotCol = badge === 'DONE' ? '#3df28e' : badge === 'LIVE' ? '#ffbe68' : '#7a879e';
        g.fillStyle = dotCol;
        g.beginPath(); g.arc(74, y + 5, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#88e6ff'; g.font = font(700, 29, 'mono'); g.fillText(id, 102, y + 6);
        g.fillStyle = '#f8f5ef'; g.font = font(500, 24, 'sans'); g.fillText(info, 224, y + 6);
        g.fillStyle = dotCol;
        g.font = font(700, 24, 'mono'); g.fillText(badge, cw - 144, y + 6);
      });
    } else if (kind === 'gear') {
      g.fillText('SETGLASS · 器材雙清單', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 40, 'serif');
      g.fillText('文大借用 × 自備點交（9 / 12 · 75%）', 42, 134);
      const cols = [
        { x: 42, head: '文大免費借用（4/6）', col: '#ffb868', items: [
          { label: 'Aputure 300d II', checked: true },
          { label: 'Light Dome II 柔光罩', checked: true },
          { label: 'MKH 416 Boom 組', checked: true },
          { label: 'Zoom F6 錄音機 ⚠', checked: false },
          { label: 'Manfrotto 504X', checked: true },
          { label: 'C-Stand 魔術腿 ⚠', checked: false },
        ] },
        { x: 528, head: '自備器材與電池（5/6）', col: '#5cd8ee', items: [
          { label: 'Sony ZV-E1 主機', checked: true },
          { label: 'FE 35 / 50mm f/1.8', checked: true },
          { label: 'NP-FZ100 × 4 顆', checked: true },
          { label: 'Sony V90 128GB × 2', checked: true },
          { label: '防雨罩／拭鏡紙', checked: true },
          { label: 'VND 2–5 減光鏡 ⚠', checked: false },
        ] },
      ];
      cols.forEach((c) => {
        g.fillStyle = 'rgba(255,255,255,0.06)';
        rrect(g, c.x, 186, 454, 412, 22); g.fill();
        g.fillStyle = c.col; g.font = font(700, 26, 'sans'); g.fillText(c.head, c.x + 26, 228);
        c.items.forEach((it, idx) => {
          const y = 282 + idx * 54;
          g.fillStyle = it.checked ? '#3df28e' : '#ffad42';
          rrect(g, c.x + 26, y - 10, 20, 20, 5); g.fill();
          g.fillStyle = it.checked ? '#f2eee6' : '#ffd28a';
          g.font = font(it.checked ? 500 : 700, 23, 'sans'); g.fillText(it.label, c.x + 58, y + 1);
        });
      });
    } else if (kind === 'lut') {
      g.fillText('SETGLASS · 調色筆記', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 42, 'serif');
      g.fillText('大仁館實景 LUT 與光比參數', 42, 136);
      const luts = [
        { id: 'dusk', name: 'Warm Film Dusk', sub: '機身 WB 4600K +6M · 夕陽逆光暖金', c1: '#f5a14e', c2: '#6b3b5a' },
        { id: 'rain', name: 'Cool Rainy Night', sub: 'WB 3800K -4G · 5600K燈+1/2CTB 冷藍', c1: '#42b8e8', c2: '#1a2d5c' },
        { id: 'day', name: 'Japanese Daylight', sub: '機身 WB 5500K +2M · 陰天窗邊柔光', c1: '#8ed6c6', c2: '#d5e6dc' },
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
    } else if (kind === 'previs') {
      g.fillText('204 教室 · 3D 打光預演', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 42, 'serif');
      g.fillText('文化大仁館 204 教室實景', 42, 134);
      g.fillStyle = '#f3d65f'; g.font = font(600, 22, 'sans');
      g.fillText('1:1 丈量空間 · 網頁直接開啟 · 沒網路也能用', 42, 178);

      const bx = cw - 118, by = 114, br = 54;
      g.fillStyle = 'rgba(31, 61, 52, 0.88)';
      g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#f3d65f'; g.lineWidth = 6;
      g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#f3d65f'; g.font = font(800, 32, 'mono'); g.textAlign = 'center';
      g.fillText('204', bx, by + 2);
      g.textAlign = 'left';

      const rows = [
        ['鏡頭遠近', '廣角到特寫，藍框即時看取景範圍', '鏡頭', '#93cfe9'],
        ['自由排燈', '最多放 8 盞燈，還能開關窗光與日光燈', '8 盞燈', '#f3d65f'],
        ['亮暗檢查', '自動模擬教室反光，標出過亮與太暗處', '測光', '#3df28e'],
        ['存分鏡圖', '一鍵存成高畫質鏡位圖，傳給劇組照拍', '存圖', '#ffad5e'],
      ];
      rows.forEach(([k, desc, tag, col], i) => {
        const y = 248 + i * 86;
        g.fillStyle = i === 0 ? 'rgba(147, 207, 233, 0.14)' : 'rgba(255,255,255,0.06)';
        rrect(g, 42, y - 30, cw - 84, 70, 18); g.fill();
        g.fillStyle = col;
        g.beginPath(); g.arc(74, y + 5, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = col; g.font = font(700, 26, 'sans'); g.fillText(k, 102, y + 6);
        g.fillStyle = '#f2eee6'; g.font = font(500, 25, 'sans'); g.fillText(desc, 238, y + 6);
        g.fillStyle = col; g.font = font(700, 21, 'sans'); g.textAlign = 'right'; g.fillText(tag, cw - 72, y + 6); g.textAlign = 'left';
      });
    } else {
      const budget = calcVespaBudget();
      const plate = (LIVE.vespa.plateText || LIVE.vespastage.plateText || 'PRIDE-946').trim() || 'PRIDE-946';
      g.fillText('VESPA PRIDE 3D · 規格單', 68, 60);
      g.fillStyle = '#f8f6f0'; g.font = font(800, 42, 'serif');
      g.fillText(`${plate} 客製改裝預算`, 42, 136);
      budget.items.forEach(([k, val], i) => {
        const y = 222 + i * 68;
        const shortK = k.replace('外觀底盤套件（碟/框/鏡/桿/風鏡）', '外觀基礎套件（輪框/後照鏡/風鏡）');
        g.fillStyle = '#f2eee6'; g.font = font(500, 26, 'sans'); g.fillText(shortK, 48, y);
        g.fillStyle = '#ffc068'; g.font = font(700, 27, 'mono'); g.fillText(`NT$ ${val.toLocaleString()}`, cw - 252, y);
      });
      g.fillStyle = 'rgba(158, 98, 255, 0.28)';
      rrect(g, 42, 488, cw - 84, 70, 18); g.fill();
      g.strokeStyle = 'rgba(166, 116, 255, 0.65)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#ffffff'; g.font = font(800, 32, 'sans'); g.fillText('改裝示意合計', 68, 524);
      g.fillStyle = '#82e8ff'; g.font = font(800, 34, 'mono'); g.fillText(`NT$ ${budget.total.toLocaleString()}`, cw - 270, 524);
      g.fillStyle = 'rgba(200, 214, 234, 0.72)'; g.font = font(500, 20, 'sans');
      g.fillText('※ 參考示意零件價，不含車價、工資與法規驗車', 48, 594);
    }
  };

  const low = isLowTier();
  const pScale = low ? 1 : 1.5;
  const tex = canvasTex(Math.round(1024 * pScale), Math.round(640 * pScale), (g) => {
    g.save();
    g.scale(pScale, pScale);
    drawPanel(g, 1024, 640);
    g.restore();
  }, { srgb: true });
  tex.anisotropy = low ? 4 : 8;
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

  // Optically reflective sapphire-glass VisionOS slab + vivid HDR glowing top rim
  const glassSlabM = low
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#182436'),
        metalness: 0.22,
        roughness: 0.06,
        transparent: true,
        opacity: 0.40,
        envMapIntensity: 2.1,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#182436'),
        metalness: 0.16,
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        transparent: true,
        opacity: 0.38,
        envMapIntensity: 2.25,
      });
  const slabMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.026), glassSlabM);
  G.add(slabMesh);

  const rimTint = new THREE.Color(accentCol);
  const edgeBarM = new THREE.MeshStandardMaterial({
    color: rimTint,
    emissive: rimTint,
    emissiveIntensity: 1.95,
    transparent: true,
    opacity: 0.88,
  });
  const topBevel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.006, 0.03), edgeBarM);
  topBevel.position.y = h / 2 + 0.02;
  const botRail = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.88, 0.005, 0.028),
    new THREE.MeshStandardMaterial({ color: '#dce8f6', metalness: 0.92, roughness: 0.14, envMapIntensity: 2.0 })
  );
  botRail.position.y = -h / 2 - 0.02;
  G.add(topBevel, botRail);
  // Crisp corner registration ticks (Apple VisionOS precision hardware bevels)
  const tickM = new THREE.MeshStandardMaterial({ color: rimTint, emissive: rimTint, emissiveIntensity: 1.4 });
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const tk = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.008, 0.032), tickM);
      tk.position.set(sx * (w / 2 - 0.012), sy * (h / 2 + 0.018), 0);
      tk.userData.noShadow = true;
      G.add(tk);
    }
  }

  return { group: G, mat, edgeBarM, redraw };
}

// ---------------------------------------------------------------- CNC Titanium & Smoked-Glass Holographic Prism Core (Act 1)
export function paperPrototypeBox(_W, { size = 0.66 } = {}) {
  const G = new THREE.Group();
  const aluM = makeAluminumMat('#d4dce8', { roughness: 0.10, metalness: 0.96 });
  aluM.envMapIntensity = 2.25;
  const darkM = enhanceFresnelRim(makeAluminumMat('#1a1d26', { roughness: 0.18, metalness: 0.90 }), { color: '#9ee8ff', strength: 0.45, power: 3.0 });
  const cyanRimM = new THREE.MeshStandardMaterial({
    color: '#9ee8ff', emissive: '#38bdf8', emissiveIntensity: 2.45, roughness: 0.18, metalness: 0.5,
  });
  const amberRimM = new THREE.MeshStandardMaterial({
    color: '#ffd6a0', emissive: '#ff9233', emissiveIntensity: 2.45, roughness: 0.18, metalness: 0.5,
  });
  const glassM = isLowTier()
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#182a3e'),
        metalness: 0.28,
        roughness: 0.04,
        transparent: true,
        opacity: 0.48,
        envMapIntensity: 2.2,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#182a3e'),
        metalness: 0.18,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        transparent: true,
        opacity: 0.48,
        envMapIntensity: 2.35,
      });

  // Circular stepped CNC base pedestal
  const baseLower = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.56, size * 0.62, 0.036, 40), darkM);
  baseLower.position.y = 0.018;
  const baseTop = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.46, size * 0.52, 0.022, 40), aluM);
  baseTop.position.y = 0.044;
  G.add(baseLower, baseTop);

  // Four smoked-glass aperture petals that open outward gracefully
  const flaps = [];
  const dirs = [
    { p: [0, 0.052, size * 0.34], ry: 0 },
    { p: [0, 0.052, -size * 0.34], ry: Math.PI },
    { p: [size * 0.34, 0.052, 0], ry: Math.PI / 2 },
    { p: [-size * 0.34, 0.052, 0], ry: -Math.PI / 2 },
  ];
  for (const d of dirs) {
    const piv = new THREE.Group();
    piv.position.set(...d.p);
    piv.rotation.y = d.ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(size * 0.64, size * 0.42, 0.016), darkM);
    frame.position.y = size * 0.21;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(size * 0.54, size * 0.32, 0.02), glassM);
    pane.position.y = size * 0.21;
    piv.add(frame, pane);
    G.add(piv);
    flaps.push({ piv });
  }

  // Dual counter-rotating holographic gyroscope rings (SetGlass cyan × Vespa amber)
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(size * 0.28, 0.008, 12, 48), cyanRimM);
  ringA.position.y = 0.30;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(size * 0.22, 0.007, 12, 48), amberRimM);
  ringB.position.y = 0.30;
  ringB.rotation.x = Math.PI / 3;
  G.add(ringA, ringB);

  const coreMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.088, 0),
    enhanceFresnelRim(new THREE.MeshStandardMaterial({ color: '#ffe0b0', emissive: '#ffac58', emissiveIntensity: 2.5, roughness: 0.10, metalness: 0.88, envMapIntensity: 2.2 }), { color: '#fff2d8', strength: 0.65, power: 2.4 })
  );
  coreMesh.position.set(0, 0.30, 0);
  const coreGlow = sprite('#f2be7a', 0.56, 0);
  coreGlow.mesh.position.set(0, 0.30, 0);
  coreGlow.mesh.userData.noShadow = true;
  G.add(coreMesh, coreGlow.mesh);

  return {
    group: G,
    setFold(fold, glowAmt = 0) {
      const ang = (1 - fold) * (Math.PI / 2 - 0.08);
      flaps.forEach(({ piv }) => { piv.rotation.x = ang; });
      coreMesh.rotation.y += 0.024;
      coreMesh.rotation.x += 0.01;
      ringA.rotation.y += 0.018;
      ringA.rotation.z = Math.sin(coreMesh.rotation.y * 0.5) * 0.35;
      ringB.rotation.x -= 0.022;
      ringB.rotation.y += 0.014;
      const sc = 0.45 + 0.65 * glowAmt;
      coreMesh.scale.setScalar(sc);
      ringA.scale.setScalar(0.55 + 0.55 * glowAmt);
      ringB.scale.setScalar(0.55 + 0.55 * glowAmt);
      coreGlow.U.uI.value = glowAmt * 1.15;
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
    const m = isLowTier()
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex),
          metalness: 0.06,
          roughness: 0.36,
          roughnessMap: maps.asphaltRough,
          bumpMap: maps.asphaltBump,
          bumpScale: 0.006,
          envMapIntensity: 1.2,
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(hex),
          metalness: 0.06,
          roughness: 0.34,
          clearcoat: 0.55,
          clearcoatRoughness: 0.16,
          roughnessMap: maps.asphaltRough,
          bumpMap: maps.asphaltBump,
          bumpScale: 0.006,
          envMapIntensity: 1.35,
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
  const steelM = enhanceFresnelRim(makeAluminumMat('#2a2e38', { roughness: 0.20, metalness: 0.90 }), { color: '#b4dcff', strength: 0.45, power: 3.0 });
  steelM.envMapIntensity = 1.9;
  const chromeM = makeAluminumMat('#d8e0ec', { roughness: 0.09, metalness: 0.96 });
  chromeM.envMapIntensity = 2.25;
  const fabricM = new THREE.MeshStandardMaterial({ color: '#181a20', roughness: 0.88, metalness: 0.06, envMapIntensity: 0.65 });
  const diffM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff4e4'),
    emissive: new THREE.Color(beamColor),
    emissiveIntensity: 2.4,
    roughness: 0.25,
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
  // Ribbed COB heatsink fins + U-yoke + red anodized locking tilt handle + Bowens speedring collar
  for (let f = 0; f < 4; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.205, 0.205), steelM);
    fin.position.set(-0.10 + f * 0.045, 0, 0);
    head.add(fin);
  }
  const yokeL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.26, 0.024), steelM);
  yokeL.position.set(-0.02, -0.05, 0.125);
  const yokeR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.26, 0.024), steelM);
  yokeR.position.set(-0.02, -0.05, -0.125);
  const yokeBot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.275), steelM);
  yokeBot.position.set(-0.02, -0.18, 0);
  const lockHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.075, 10),
    new THREE.MeshStandardMaterial({ color: '#d92832', metalness: 0.78, roughness: 0.22, envMapIntensity: 1.8 })
  );
  lockHandle.rotation.x = Math.PI / 2;
  lockHandle.position.set(-0.02, -0.02, 0.165);
  const bowens = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.014, 10, 24), chromeM);
  bowens.rotation.y = Math.PI / 2;
  bowens.position.x = 0.14;
  head.add(yokeL, yokeR, yokeBot, lockHandle, bowens);

  // V-mount power ballast mounted to stand mast + weighted matte-black sandbag draped on tripod base
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.14), steelM);
  ballast.position.set(-0.06, 0.92, 0);
  const balLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.045, 0.014),
    new THREE.MeshStandardMaterial({ color: '#5eff9e', emissive: '#3df28e', emissiveIntensity: 2.2 })
  );
  balLed.position.set(-0.118, 0.96, 0.03);
  const sandbag = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.085, 0.18),
    fabricM
  );
  sandbag.position.set(0.16, 0.06, 0.16);
  sandbag.rotation.set(0.15, 0.45, -0.2);
  G.add(ballast, balLed, sandbag);

  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.14, 0.40, 8), fabricM);
  cone.rotation.z = -Math.PI / 2; cone.position.x = 0.28;
  const diff = new THREE.Mesh(new THREE.CircleGeometry(0.43, 8), diffM);
  diff.rotation.y = Math.PI / 2; diff.position.x = 0.482;
  const glow = sprite(beamColor, 1.35, 0.98); glow.mesh.position.x = 0.56;

  // Feathered Fresnel volumetric mist cone (zero plastic funnel seam)
  const volGeo = new THREE.ConeGeometry(1.45, 3.6, 24, 1, true);
  volGeo.translate(0, -1.8, 0);
  const volMat = makeSoftBeamMat(beamColor, 0.20);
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
  const caseM = isLowTier()
    ? enhanceFresnelRim(new THREE.MeshStandardMaterial({
        color: new THREE.Color('#1f242e'),
        roughness: 0.26,
        metalness: 0.32,
        bumpMap: getPBRMaps().asphaltBump,
        bumpScale: 0.003,
        envMapIntensity: 1.65,
      }), { color: accent, strength: 0.38, power: 3.0 })
    : enhanceFresnelRim(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#1f242e'),
        roughness: 0.26,
        metalness: 0.28,
        clearcoat: 0.65,
        clearcoatRoughness: 0.12,
        bumpMap: getPBRMaps().asphaltBump,
        bumpScale: 0.003,
        envMapIntensity: 1.65,
      }), { color: accent, strength: 0.38, power: 3.0 });
  const latchM = makeAluminumMat('#d4dce8', { roughness: 0.11, metalness: 0.96 });
  latchM.envMapIntensity = 2.15;
  const cellBodyM = makeAluminumMat('#1a1c22', { roughness: 0.28, metalness: 0.72 });
  // Vivid HDR emerald charge status strips
  const emeraldLedM = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5eff9e'),
    emissive: new THREE.Color('#3df28e'),
    emissiveIntensity: 2.35,
    roughness: 0.18,
  });

  const base = new THREE.Mesh(
    beveledShape([[-0.46, 0], [0.46, 0], [0.46, 0.34], [-0.46, 0.34]], 0.54, { bevel: 0.025, segs: 3 }),
    caseM
  );
  base.position.y = 0.015;
  G.add(base);

  const trimGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.012, 0.014),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.85, roughness: 0.2 })
  );
  trimGlow.position.set(0, 0.33, 0.295);
  G.add(trimGlow);

  // Structural Pelican reinforcement ribs + top chrome folding carry handle + pressure valve + rubber corner bumpers
  for (let ri = 0; ri < 4; ri++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.016, 0.56), caseM);
    rib.position.set(0, 0.075 + ri * 0.068, 0);
    G.add(rib);
  }
  const carryH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.042), latchM);
  carryH.position.set(0, 0.365, 0.08);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.026, 14), latchM);
  valve.rotation.x = Math.PI / 2;
  valve.position.set(-0.34, 0.095, 0.295);
  G.add(carryH, valve);
  const bumperM = makeKnurledRubberMat('#121318');
  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.26, 0.26]) {
      const bmp = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 0.055), bumperM);
      bmp.position.set(sx, 0.038, sz);
      G.add(bmp);
    }
  }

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

  const badgeTex = canvasTex(640, 176, (g, w, h) => {
    g.save(); g.scale(2, 2); w /= 2; h /= 2;
    g.fillStyle = '#10121a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = accent; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#f2f6fc'; g.font = font(700, 30, 'mono'); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, w / 2, h / 2);
    g.restore();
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

// ---------------------------------------------------------------- Flying 4:5 Vespa Pride 3D Specification Poster Card (Act 4)
export function makePosterCard3D(_W, { w = 1.18, h = 1.48 } = {}) {
  const G = new THREE.Group();
  const drawPoster = (g, cw, ch) => {
    const st = LIVE.vespastage;
    const budget = calcVespaBudget(st);
    const variant = VARIANT_META.find((x) => x.id === st.variant) || VARIANT_META[3];
    const paint = PAINT_META.find((x) => x.id === st.paint) || PAINT_META[4];
    const stageMeta = STAGE_META.find((x) => x.id === st.stage) || STAGE_META[0];
    const cal = CALIPER_META.find((x) => x.id === st.caliper) || CALIPER_META[0];
    const shk = SHOCK_META.find((x) => x.id === st.shock) || SHOCK_META[2];
    const exh = EXHAUST_META.find((x) => x.id === st.exhaust) || EXHAUST_META[1];
    const plate = (LIVE.vespa.plateText || st.plateText || 'PRIDE-946').trim() || 'PRIDE-946';

    g.clearRect(0, 0, cw, ch);
    const bg = g.createLinearGradient(0, 0, cw, ch);
    bg.addColorStop(0, '#121526');
    bg.addColorStop(0.5, '#0b0d18');
    bg.addColorStop(1, '#1a1228');
    g.fillStyle = bg;
    rrect(g, 10, 10, cw - 20, ch - 20, 44);
    g.fill();
    // Rainbow top hairline bar
    const rb = g.createLinearGradient(28, 0, cw - 28, 0);
    ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'].forEach((c, i) => rb.addColorStop(i / 5, c));
    g.fillStyle = rb;
    rrect(g, 28, 28, cw - 56, 12, 6);
    g.fill();
    g.strokeStyle = 'rgba(220, 232, 255, 0.45)';
    g.lineWidth = 3;
    rrect(g, 10, 10, cw - 20, ch - 20, 44);
    g.stroke();

    g.fillStyle = '#9aa8c4';
    g.font = font(700, 20, 'sans');
    g.fillText('VESPA PRIDE 3D · 專屬規格海報', 52, 88);
    g.fillStyle = '#ffffff';
    g.font = font(900, 56, 'sans');
    g.fillText(variant.label, 52, 152);
    g.fillStyle = '#a8e4ff';
    g.font = font(600, 28, 'sans');
    g.fillText(`${paint.label} · ${stageMeta.label}`, 52, 198);

    // Preview viewport panel inside poster
    const pv = g.createLinearGradient(52, 234, cw - 52, 578);
    pv.addColorStop(0, '#501850');
    pv.addColorStop(0.5, '#1e2c5c');
    pv.addColorStop(1, '#123d52');
    g.fillStyle = pv;
    rrect(g, 52, 234, cw - 104, 340, 28);
    g.fill();
    g.strokeStyle = 'rgba(255, 130, 200, 0.65)';
    g.lineWidth = 3;
    g.stroke();
    // Stage badge inside preview
    const stageShort = stageMeta.label.replace(/夜$/, '');
    g.fillStyle = 'rgba(255,255,255,0.14)';
    rrect(g, 76, 258, Math.max(128, stageShort.length * 26 + 44), 38, 19);
    g.fill();
    g.fillStyle = '#fff';
    g.font = font(700, 20, 'sans');
    g.fillText(stageShort, 98, 284);
    g.strokeStyle = '#ff6ec7';
    g.lineWidth = 8;
    g.beginPath(); g.arc(cw / 2, 422, 92, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#e8f4ff';
    g.font = font(800, 34, 'mono');
    g.textAlign = 'center';
    g.fillText(plate, cw / 2, 434);
    g.textAlign = 'left';

    // 4 live spec cells synced with active build (plain Traditional Chinese)
    const specs = [
      ['前煞車', `${cal.label}（升級碟盤）`],
      ['後避震', `${shk.label}`],
      ['排氣管', exh.label],
      ['外觀套件', '黑化輪框 / 燻黑風鏡'],
    ];
    specs.forEach(([k, v], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const sx = 52 + col * 340, sy = 626 + row * 102;
      g.fillStyle = 'rgba(255,255,255,0.06)';
      rrect(g, sx, sy, 322, 84, 18); g.fill();
      g.fillStyle = '#8fa4c8'; g.font = font(700, 18, 'sans'); g.fillText(k, sx + 22, sy + 28);
      g.fillStyle = '#f8f9fc'; g.font = font(700, 22, 'sans'); g.fillText(v, sx + 22, sy + 62);
    });

    g.fillStyle = 'rgba(130, 180, 255, 0.16)';
    rrect(g, 52, 838, 224, 58, 16); g.fill();
    g.fillStyle = '#fde047'; g.font = font(800, 28, 'mono'); g.textAlign = 'center'; g.fillText(plate, 164, 876); g.textAlign = 'left';

    g.textAlign = 'right';
    g.fillStyle = '#9aa8c4'; g.font = font(500, 18, 'sans'); g.fillText('參考示意零件總計', cw - 52, 852);
    g.fillStyle = '#5cd8ee'; g.font = font(900, 40, 'mono'); g.fillText(`NT$ ${budget.total.toLocaleString()}`, cw - 52, 892);
    g.textAlign = 'center';
    g.fillStyle = 'rgba(200, 212, 232, 0.68)'; g.font = font(500, 18, 'sans');
    g.fillText('大傳 3B 徐子薇設計  ·  複製網址即可分享整台車', cw / 2, 932);
    g.textAlign = 'left';
  };

  const low = isLowTier();
  const pScale = low ? 1 : 1.5;
  const tex = canvasTex(Math.round(768 * pScale), Math.round(960 * pScale), (g) => {
    g.save();
    g.scale(pScale, pScale);
    drawPoster(g, 768, 960);
    g.restore();
  }, { srgb: true });
  tex.anisotropy = low ? 4 : 8;
  const redraw = () => {
    const cv = tex.image;
    if (!cv) return;
    const g = cv.getContext('2d');
    g.save();
    g.setTransform(pScale, 0, 0, pScale, 0, 0);
    drawPoster(g, 768, 960);
    g.restore();
    tex.needsUpdate = true;
  };

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
  face.position.z = 0.022;
  face.userData.noShadow = true;

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.036, h + 0.036, 0.026),
    new THREE.MeshStandardMaterial({
      color: '#12182a', metalness: 0.25, roughness: 0.14, transparent: true, opacity: 0.66, envMapIntensity: 1.9,
    })
  );
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.044, 0.014, 0.034),
    new THREE.MeshStandardMaterial({ color: '#ff8ad8', emissive: '#ff52b8', emissiveIntensity: 2.2 })
  );
  rim.position.y = h / 2 + 0.022;
  G.add(slab, face, rim);
  return { group: G, redraw };
}

// ---------------------------------------------------------------- Holographic 3D Energy / Storage Gauge Pillar (Act 6)
export function makeEnergyPillar({
  accent = '#3df28e', title = 'NP-FZ100 × 4', value = '約錄 5h 20m', pct = 0.84, h = 0.92,
} = {}) {
  const G = new THREE.Group();
  const baseM = makeAluminumMat('#262e3d', { roughness: 0.16, metalness: 0.92 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.08, 24), baseM);
  base.position.y = 0.04;
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.125, h, 24),
    new THREE.MeshPhysicalMaterial({
      color: '#c8ecff', metalness: 0.1, roughness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.26, depthWrite: false, envMapIntensity: 2.3,
    })
  );
  tube.position.y = 0.08 + h / 2;
  tube.userData.noShadow = true;

  const fillH = Math.max(0.08, h * pct);
  const fluidMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accent),
    emissive: new THREE.Color(accent),
    emissiveIntensity: 2.0,
    transparent: true,
    opacity: 0.88,
    roughness: 0.15,
  });
  const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, fillH, 20), fluidMat);
  fluid.position.y = 0.08 + fillH / 2;
  fluid.userData.noShadow = true;

  const topRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.01, 10, 32),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 2.4 })
  );
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.08 + h;

  const pTex = canvasTex(640, 224, (g, cw, ch) => {
    g.save(); g.scale(2, 2); cw /= 2; ch /= 2;
    g.clearRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(10, 18, 32, 0.90)';
    rrect(g, 4, 4, cw - 8, ch - 8, 20); g.fill();
    g.strokeStyle = accent; g.lineWidth = 3; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#d8e8f8'; g.font = font(700, 24, 'mono'); g.fillText(title, cw / 2, 38);
    g.fillStyle = '#ffffff'; g.font = font(800, 32, 'sans'); g.fillText(value, cw / 2, 78);
    g.restore();
  }, { srgb: true });
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.25),
    new THREE.MeshBasicMaterial({ map: pTex, transparent: true, side: THREE.DoubleSide })
  );
  plaque.position.y = 0.08 + h + 0.22;
  plaque.userData.noShadow = true;

  G.add(base, tube, fluid, topRing, plaque);
  return { group: G, fluid, fluidMat, topRing };
}
