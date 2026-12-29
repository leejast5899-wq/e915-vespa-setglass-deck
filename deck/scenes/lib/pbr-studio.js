// Cinema-grade soft-lit PBR studio environment, feathered silk softbox HDR PMREM dome,
// matte-vs-specular damp slate/asphalt floor, and PCFSoftShadowMap studio lighting.
import * as THREE from 'three';

const ENV_CACHE = new WeakMap();
const PMREM_CACHE = new WeakMap();
let MAPS = null;

function getSharedPMREM(r) {
  let p = PMREM_CACHE.get(r);
  if (!p) {
    p = new THREE.PMREMGenerator(r);
    p.compileEquirectangularShader();
    p.compileCubemapShader();
    PMREM_CACHE.set(r, p);
  }
  return p;
}
let CONTACT_SHADOW_TEX = null;
const IS_MOBILE = (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) || (typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || ''));
const isLowTier = (gfx) => Boolean(IS_MOBILE || gfx?.isLowEnd || (typeof window !== 'undefined' && window.__GPU_TIER === 'low'));

function makeCanvas(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  return cv;
}

function makeRepeatTex(cv, rx = 1, ry = 1, srgb = false) {
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = isLowTier() ? 4 : 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

const EMBEDDED_TEX = new Map();
function loadEmbeddedRepeatTex(key, rx = 9, ry = 9, srgb = false) {
  if (EMBEDDED_TEX.has(key)) return EMBEDDED_TEX.get(key);
  const uri = typeof window !== 'undefined' && window.__ASSETS && window.__ASSETS[key];
  if (!uri) return null;
  const img = new Image();
  const tex = new THREE.Texture(img);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = isLowTier() ? 4 : 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  img.onload = () => {
    tex.needsUpdate = true;
    // Free raw Base64 data URI from JS heap after GPU upload (iOS Safari RAM hygiene)
    if (typeof window !== 'undefined' && window.__ASSETS && window.__ASSETS[key]) {
      delete window.__ASSETS[key];
    }
  };
  img.src = uri;
  EMBEDDED_TEX.set(key, tex);
  return tex;
}

// Deterministic pseudo-random for crisp repeatable procedural micro-textures
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Diffused silk softbox radial-cosine falloff texture (zero harsh rectangular specular clipping)
function makeSoftboxTexture() {
  const cv = makeCanvas(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const ny = (y / (h - 1)) * 2 - 1;
      for (let x = 0; x < w; x++) {
        const nx = (x / (w - 1)) * 2 - 1;
        // Super-elliptical soft silk diffuser: broad creamy core with buttery edge roll-off
        const r2 = Math.pow(Math.abs(nx), 2.4) + Math.pow(Math.abs(ny), 2.4);
        const falloff = Math.max(0, 1 - r2);
        const wgt = Math.pow(falloff, 1.85);
        const v = Math.round(wgt * 255);
        const k = (y * w + x) * 4;
        d[k] = v;
        d[k + 1] = v;
        d[k + 2] = v;
        d[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Procedural PBR micro-surface texture library (generated once, 100% offline)
export function getPBRMaps() {
  if (MAPS) return MAPS;
  const low = isLowTier();
  const s256 = low ? 128 : 256;
  const s512 = low ? 256 : 512;

  // 1. Ultra-fine satin automotive metallic flake normal map (subtle shimmer, zero noisy speckle)
  const flakeCv = makeCanvas(s256, s256, (g, w, h) => {
    const img = g.createImageData(w, h);
    const d = img.data;
    const R = mulberry32(946);
    for (let i = 0; i < w * h; i++) {
      const k = i * 4;
      const spark = R() > 0.78 ? 1.0 : 0.3;
      d[k] = Math.round(128 + (R() - 0.5) * 22 * spark);
      d[k + 1] = Math.round(128 + (R() - 0.5) * 22 * spark);
      d[k + 2] = 254;
      d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });

  // 2. CNC-machined fine brushed aluminum bump map
  const brushedCv = makeCanvas(s256, s256, (g, w, h) => {
    const R = mulberry32(300);
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const v = Math.round(114 + R() * 28);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, w, 1);
      for (let s = 0; s < 2; s++) {
        const sv = Math.round(98 + R() * 56);
        g.fillStyle = `rgba(${sv},${sv},${sv},0.35)`;
        g.fillRect(R() * w, y, 28 + R() * 84, 1);
      }
    }
  });

  // 3. 2x2 diagonal twill unpolished matte carbon fiber albedo & bump
  const carbonColorCv = makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#14161b';
    g.fillRect(0, 0, w, h);
    const cell = 8;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const phase = ((x / cell) + (y / cell)) % 4;
        const hi = phase < 2;
        const grad = hi
          ? g.createLinearGradient(x, y, x + cell, y)
          : g.createLinearGradient(x, y, x, y + cell);
        grad.addColorStop(0, '#121419');
        grad.addColorStop(0.5, hi ? '#2b2f38' : '#1f232b');
        grad.addColorStop(1, '#111318');
        g.fillStyle = grad;
        g.fillRect(x, y, cell - 0.5, cell - 0.5);
      }
    }
  });
  const carbonBumpCv = makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#686868';
    g.fillRect(0, 0, w, h);
    const cell = 8;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const phase = ((x / cell) + (y / cell)) % 4;
        g.fillStyle = phase < 2 ? '#bcbcbc' : '#909090';
        g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
  });

  // 4. Diamond-knurled rubber bump map (tires, grips, cinema lens focus rings)
  const knurlCv = makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#3a3a3a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#bcbcbc';
    g.lineWidth = 2.5;
    for (let i = -w; i < w * 2; i += 12) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
      g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke();
    }
  });

  // 5. Dry-to-damp dark mineral basalt / Taipei asphalt roughness + micro-grain bump
  // Predominantly light-absorbing matte mineral concrete with selective soft damp patches (no oily plastic sheen)
  const asphaltRoughCv = makeCanvas(s512, s512, (g, w, h) => {
    const R = mulberry32(3800);
    g.fillStyle = '#d4d4d4';
    g.fillRect(0, 0, w, h);
    const grainN = IS_MOBILE ? 1800 : 6500;
    for (let i = 0; i < grainN; i++) {
      const v = Math.round(188 + R() * 52);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(R() * w, R() * h, 1 + R() * 2.5, 1 + R() * 2.5);
    }
    // Restrained damp moisture patches (soft satin reflections, stronger puddle contrast on rainy stages)
    const patchN = IS_MOBILE ? 8 : 14;
    const pScale = w / 512;
    for (let i = 0; i < patchN; i++) {
      const px = R() * w, py = R() * h, pr = (44 + R() * 112) * pScale;
      const gr = g.createRadialGradient(px, py, pr * 0.10, px, py, pr);
      gr.addColorStop(0, 'rgba(34,34,34,0.88)');
      gr.addColorStop(0.52, 'rgba(92,92,92,0.52)');
      gr.addColorStop(1, 'rgba(212,212,212,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
    }
  });

  const asphaltBumpCv = makeCanvas(s512, s512, (g, w, h) => {
    const R = mulberry32(416);
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    const bumpN = IS_MOBILE ? 3000 : 12000;
    for (let i = 0; i < bumpN; i++) {
      const v = Math.round(104 + R() * 48);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
    }
  });

  MAPS = {
    flakeNormal: makeRepeatTex(flakeCv, 14, 14, false),
    brushedBump: makeRepeatTex(brushedCv, 3, 3, false),
    carbonColor: makeRepeatTex(carbonColorCv, 6, 6, true),
    carbonBump: makeRepeatTex(carbonBumpCv, 6, 6, false),
    knurlBump: makeRepeatTex(knurlCv, 6, 3, false),
    asphaltRough: makeRepeatTex(asphaltRoughCv, 5, 5, false),
    asphaltBump: makeRepeatTex(asphaltBumpCv, 7, 7, false),
    asphaltDiff: loadEmbeddedRepeatTex('ground_asphalt_diff', 10, 10, true),
    asphaltNormal: loadEmbeddedRepeatTex('ground_asphalt_nor', 10, 10, false),
  };
  return MAPS;
}

// ---------------------------------------------------------------- HDR PMREM Diffused Silk Softbox Environment
// One massive overhead silk diffuser + restrained 3400K warm bounce & 4400K overcast Taipei blue-hour fill
export function getStudioEnv(gfx, preset = 'studio') {
  const key = isLowTier(gfx) ? 'studio' : preset;
  let byPreset = ENV_CACHE.get(gfx.r);
  if (!byPreset) { byPreset = new Map(); ENV_CACHE.set(gfx.r, byPreset); }
  if (byPreset.has(key)) return byPreset.get(key);
  preset = key;

  const pmrem = getSharedPMREM(gfx.r);

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(
    preset === 'white' ? '#e8edf5' : preset === 'mist' ? '#121b28' : preset === 'dawn' ? '#191826' : '#12141e'
  );

  const softboxTex = makeSoftboxTexture();
  const softbox = (color, intensity, w, h, pos, rot) => {
    const c = new THREE.Color(color).multiplyScalar(intensity);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: softboxTex,
        color: c,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    envScene.add(m);
  };

  // Primary huge overhead diffused silk softbox (creamy Apple industrial-design highlight ribbon)
  softbox('#fff4e6', preset === 'mist' ? 2.6 : 3.2, 22, 10.5, [0, 8.6, 0.4], [Math.PI / 2, 0, 0]);
  // Crisp twin automotive light-tunnel strips overhead for vivid sculpted lacquer reflection bands
  softbox('#f8fbff', preset === 'mist' ? 1.75 : 2.2, 22, 1.25, [0, 7.6, -2.6], [Math.PI / 2.2, 0, 0]);
  softbox('#fff0dc', preset === 'mist' ? 1.45 : 1.85, 20, 1.05, [0, 7.2, 3.8], [Math.PI / 1.85, 0, 0]);
  // Restrained warm practical gold ribbon (left-front)
  softbox('#ffd9a8', preset === 'mist' ? 1.8 : 2.4, 12.5, 7.8, [-9.2, 3.8, 5.2], [0, Math.PI / 3, 0]);
  // Crisp cool cyan edge-catchlight ribbon (right-back)
  softbox('#8fe4ff', preset === 'neon' ? 2.55 : 2.15, 11.0, 8.2, [9.2, 3.6, -4.4], [0, -Math.PI * 0.65, 0]);
  // Sculpted lateral edge catchlight ribbons
  softbox(preset === 'mist' ? '#b8dcff' : '#a894ce', preset === 'neon' ? 2.1 : 1.75, 9.2, 7.0, [-8.5, 4.0, -6.2], [0, Math.PI * 0.72, 0]);
  // Crisp front low wrap fill so dark chrome/metal bevels catch bright specular reflections
  softbox('#e2ecf8', 1.45, 18, 4.6, [0, 1.8, 10.2], [0, Math.PI, 0]);

  if (preset === 'neon') {
    softbox('#ff78b8', 2.05, 6.0, 6.2, [5.6, 2.8, -8.5], [0, -0.4, 0]);
    softbox('#60e8ff', 1.85, 6.0, 5.2, [-6.0, 2.6, -7.8], [0, 0.5, 0]);
  } else if (preset === 'dawn') {
    softbox('#ffb878', 2.35, 16, 4.8, [0, 2.8, -9.5], [0, 0, 0]);
    softbox('#9cd8ff', 1.65, 12, 4.2, [8.0, 5.2, -5.0], [0, -0.9, 0]);
  } else if (preset === 'mist') {
    softbox('#b8dcff', 2.1, 16, 5.2, [0, 4.5, -9.0], [0, 0, 0]);
  }

  // Dark light-absorbing floor plane inside env dome (bright diffused floor for Apple white studio preset)
  const envFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: preset === 'white' ? '#d4dce6' : '#07080d', side: THREE.DoubleSide })
  );
  if (preset === 'white') {
    softbox('#ffffff', 2.8, 24, 14, [0, 8.2, 0], [Math.PI / 2, 0, 0]);
    softbox('#f4f7fc', 2.2, 22, 10, [0, 2.5, 10.2], [0, Math.PI, 0]);
    softbox('#eef3fa', 2.0, 22, 10, [0, 2.5, -10.2], [0, 0, 0]);
  }
  envFloor.position.set(0, -6.5, 0);
  envFloor.rotation.x = -Math.PI / 2;
  envScene.add(envFloor);

  const prevTarget = gfx.r.getRenderTarget();
  const rt = pmrem.fromScene(envScene, 0.04);
  gfx.r.setRenderTarget(prevTarget);

  envScene.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });
  softboxTex.dispose();

  byPreset.set(preset, rt.texture);
  return rt.texture;
}

// ---------------------------------------------------------------- Soft Ground Ambient-Occlusion Contact Shadow
// Shares a single radial-gradient CanvasTexture across the entire deck to avoid allocating dozens of redundant GPU textures
export function contactShadow(radius = 1.2, opacity = 0.52) {
  if (!CONTACT_SHADOW_TEX) {
    const cv = makeCanvas(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, w * 0.06, w / 2, h / 2, w * 0.48);
      gr.addColorStop(0, 'rgba(2, 3, 6, 1.0)');
      gr.addColorStop(0.55, 'rgba(3, 4, 8, 0.48)');
      gr.addColorStop(1, 'rgba(3, 4, 8, 0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    CONTACT_SHADOW_TEX = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: CONTACT_SHADOW_TEX, transparent: true, opacity: opacity * 0.74, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.userData.noShadow = true;
  return m;
}

// ---------------------------------------------------------------- Quiet Dark Slate Atmospheric Cyclorama Dome
export function studioBackdrop({
  top = '#07080f', mid = '#111420', bottom = '#16161e', glowL = '#2c1e18', glowR = '#122230',
} = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uMid: { value: new THREE.Color(mid) },
      uBot: { value: new THREE.Color(bottom) },
      uGL: { value: new THREE.Color(glowL) },
      uGR: { value: new THREE.Color(glowR) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uTop, uMid, uBot, uGL, uGR;
      void main() {
        float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = mix(uBot, uMid, smoothstep(0.28, 0.62, h));
        c = mix(c, uTop, smoothstep(0.56, 0.94, h));
        // Subtle, quiet horizon atmospheric bounce (never harsh neon lobes)
        float band = exp(-pow((vDir.y - 0.08) * 3.8, 2.0));
        c += uGL * smoothstep(0.25, -0.85, vDir.x) * band * 0.36;
        c += uGR * smoothstep(-0.25, 0.85, vDir.x) * band * 0.40;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), mat);
  mesh.userData.noShadow = true;
  return mesh;
}

// ---------------------------------------------------------------- Matte-to-Damp Dark Mineral Slate / Asphalt Surface
export function dampSlateFloor({ size = 56, color = '#14161e', wetness = 0.68 } = {}) {
  const maps = getPBRMaps();
  const low = isLowTier();
  const w = Math.max(0, Math.min(1, wetness));
  const hasReal = Boolean(maps.asphaltDiff && maps.asphaltNormal);
  // Real asphalt diffuse is already dark mineral grey (~0.4 sRGB), so lift tint slightly to preserve grain legibility
  const baseCol = hasReal
    ? new THREE.Color(color).lerp(new THREE.Color('#4a5468'), 0.54)
    : new THREE.Color(color);
  const commonOpts = {
    color: baseCol,
    ...(hasReal ? {
      map: maps.asphaltDiff,
      normalMap: maps.asphaltNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
    } : {
      bumpMap: maps.asphaltBump,
      bumpScale: 0.008,
    }),
    metalness: 0.08 + w * 0.08,
    roughness: 0.88 - w * 0.34,
    roughnessMap: maps.asphaltRough,
    envMapIntensity: 1.15 + w * 0.65,
  };
  // Use lighter MeshStandardMaterial on mobile & low-end/iGPU PCs to avoid expensive dual-lobe clearcoat over huge floor area
  const mat = low
    ? new THREE.MeshStandardMaterial(commonOpts)
    : new THREE.MeshPhysicalMaterial({
        ...commonOpts,
        clearcoat: Math.min(0.68, w * 0.62),
        clearcoatRoughness: 0.12,
        reflectivity: 0.85,
      });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.receiveShadowOnly = true;
  return { mesh, mat };
}

// ---------------------------------------------------------------- Subtractive Soft-Lit Cinema World + PCFSoftShadowMap
export function cinemaWorld(ctx, scene, {
  envPreset = 'studio',
  envI = 0.86,
  fog = '#0c0e16',
  density = 0.024,
  keyColor = '#ffd8b0',       // Restrained 3400K warm practical tungsten key
  keyIntensity = 1.35,
  keyPos = [-5.5, 6.2, 4.8],
  rimColor = '#9ecae6',       // Quiet misty 4400K overcast blue-hour rim
  rimIntensity = 0.82,
  rimPos = [5.8, 3.8, -4.5],
  violetColor = '#9b84c8',    // Muted ambient accent
  violetIntensity = 0.6,
  violetPos = [-4.8, 2.8, -5.2],
  hemiSky = '#5c7292',
  hemiGround = '#1a1820',
  hemiIntensity = 0.42,
  shadowExtent = 6.8,
  shadowFar = 26,
  backdropOpts = {},
} = {}) {
  // Enable automatic shadow-casting/receiving binding for all solid scene meshes in gfx.draw()
  scene.userData._autoShadow = true;
  scene.userData._shadowChildCount = -1;

  scene.environment = getStudioEnv(ctx.gfx, envPreset);
  // Crisp automotive-grade HDR reflections across lacquer, chrome, glass & damp stone
  scene.environmentIntensity = Math.min(1.62, Math.max(1.22, envI * 0.90));
  scene.fog = new THREE.FogExp2(fog, density);

  const skyDome = studioBackdrop(backdropOpts);
  scene.add(skyDome);

  const low = isLowTier(ctx?.gfx);
  // Lift deep shadow floor smoothly so dark areas retain tonal nuance (no crushed-black pockets)
  const hemi = new THREE.HemisphereLight('#8ca0be', '#252430', Math.min(0.92, Math.max(0.62, hemiIntensity * (low ? 1.46 : 1.18))));
  scene.add(hemi);

  // Single grounded shadow-casting soft key light (subtractive intensity + softened color temperature)
  const softKeyColor = new THREE.Color(keyColor).lerp(new THREE.Color('#fff5ea'), 0.32);
  const softKeyI = Math.min(1.65, keyIntensity * 0.48);
  const keyLight = new THREE.DirectionalLight(softKeyColor, softKeyI);
  keyLight.position.set(...keyPos);
  const shadowsOn = Boolean(ctx?.gfx?.r?.shadowMap?.enabled);
  keyLight.castShadow = shadowsOn;
  if (shadowsOn) {
    // 1024 shadow map on ordinary/iGPU PCs (75% less depth fill vs 2048); 1536 on high-end GPUs
    const smSize = low ? 1024 : (ctx?.gfx?.gpuTier === 'mid' ? 1024 : 1536);
    keyLight.shadow.mapSize.set(smSize, smSize);
    keyLight.shadow.camera.left = -shadowExtent;
    keyLight.shadow.camera.right = shadowExtent;
    keyLight.shadow.camera.top = shadowExtent;
    keyLight.shadow.camera.bottom = -shadowExtent;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = shadowFar;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.024;
    keyLight.shadow.radius = low ? 2.2 : 3.8;
  }
  scene.add(keyLight);

  // Subtle restrained rim light (softened away from harsh electric cyan)
  const softRimColor = new THREE.Color(rimColor).lerp(new THREE.Color('#c8dced'), 0.42);
  const softRimI = Math.min(0.85, rimIntensity * 0.24);
  const rimLight = new THREE.DirectionalLight(softRimColor, softRimI);
  rimLight.position.set(...rimPos);
  scene.add(rimLight);

  // Muted secondary accent light (keeps API compatibility for scenes like setgear LUT shift)
  const softAccentColor = new THREE.Color(violetColor).lerp(new THREE.Color('#d2cce0'), 0.35);
  const softAccentI = Math.min(0.68, violetIntensity * 0.24);
  const accentLight = new THREE.PointLight(softAccentColor, softAccentI, 18, 1.8);
  accentLight.position.set(...violetPos);
  scene.add(accentLight);

  // Gentle broad front-fill bounce (skip extra PointLight BRDF on low-end GPUs; already compensated in hemi lift)
  let fillLight = null;
  if (!low) {
    fillLight = new THREE.PointLight('#ede5dc', 0.48, 16, 1.8);
    fillLight.position.set(0.6, 2.6, 4.6);
    scene.add(fillLight);
  }

  return {
    skyDome, hemi, keyLight, rimLight, accentLight, fillLight,
    fogObj: scene.fog,
    tick() {},
  };
}

// ---------------------------------------------------------------- Fresnel Rim Glow Shader Injection
// Adds view-dependent grazing specular halo to reflective metals, lacquers, carbon & camera housings.
export function enhanceFresnelRim(material, { color = '#cce8ff', strength = 0.55, power = 3.2 } = {}) {
  if (!material || material.userData._fresnelRim || material.userData._planarRefl) return material;
  material.userData._fresnelRim = true;
  material.customProgramCacheKey = () => 'fresnel_rim_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimCol = { value: new THREE.Color(color) };
    shader.uniforms.uRimStr = { value: strength };
    shader.uniforms.uRimPow = { value: power };
    material.userData._rimUniforms = shader.uniforms;
    shader.fragmentShader =
      `uniform vec3 uRimCol;\nuniform float uRimStr;\nuniform float uRimPow;\n` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float _fresRim = pow(max(1.0 - clamp(abs(dot(normalize(geometryNormal), normalize(geometryViewDir))), 0.0, 1.0), 1e-4), uRimPow);
outgoingLight += uRimCol * (_fresRim * uRimStr);
#include <opaque_fragment>`
      );
  };
  material.needsUpdate = true;
  return material;
}

// ---------------------------------------------------------------- Local HDR CubeCamera Self-Reflection Probe
// Captures nearby 3D props, neon signs, orbs, glass panels & vehicles into a PMREM cubemap so surfaces reflect each other.
// Zero per-frame runtime cost: baked once after settle + re-baked on stage/LUT switches.
export function createLocalEnvProbe(ctx, scene, { pos = [0, 1.05, 0], size = 48 } = {}) {
  const low = isLowTier(ctx?.gfx);
  if (low) {
    return {
      cubeCam: null,
      requestBake() { return true; },
      step() { return true; },
      bake() { return true; },
    };
  }
  const cubeRT = new THREE.WebGLCubeRenderTarget(size, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const cubeCam = new THREE.CubeCamera(0.18, 65, cubeRT);
  cubeCam.position.set(...pos);
  if (ctx.gfx.r.coordinateSystem !== undefined) {
    cubeCam.coordinateSystem = ctx.gfx.r.coordinateSystem;
  }
  cubeCam.updateCoordinateSystem();
  const pmrem = getSharedPMREM(ctx.gfx.r);
  let lastEnvRT = null;
  let pendingStep = -1; // -1 = idle, 0..5 = render 1 cubemap face per frame, 6 = finalize PMREM
  let pendingHide = [];

  const finalizePMREM = () => {
    const r = ctx.gfx.r;
    const prevTarget = r.getRenderTarget();
    const nextEnv = pmrem.fromCubemap(cubeRT.texture);
    r.setRenderTarget(prevTarget);
    if (lastEnvRT) lastEnvRT.dispose();
    lastEnvRT = nextEnv;
    scene.environment = nextEnv.texture;
  };

  const renderFace = (faceIdx) => {
    const r = ctx.gfx.r;
    const camChild = cubeCam.children[faceIdx];
    if (!camChild) return;
    cubeCam.updateMatrixWorld(true);
    const hidden = [];
    for (const obj of pendingHide) {
      if (obj && obj.visible) { obj.visible = false; hidden.push(obj); }
    }
    const prevTarget = r.getRenderTarget();
    const prevShadowUpdate = r.shadowMap.needsUpdate;
    r.shadowMap.needsUpdate = false;
    r.setRenderTarget(cubeRT, faceIdx);
    r.clear(true, true, false);
    r.render(scene, camChild);
    r.setRenderTarget(prevTarget);
    r.shadowMap.needsUpdate = prevShadowUpdate;
    for (const obj of hidden) obj.visible = true;
  };

  const requestBake = (hideList = [], probePos = null) => {
    if (probePos) cubeCam.position.set(...probePos);
    pendingHide = hideList || [];
    // Headless static captures bake synchronously so every single frame has full self-reflection
    if (ctx.qs && ctx.qs.has('headless')) {
      for (let f = 0; f < 6; f++) renderFace(f);
      finalizePMREM();
      pendingStep = -1;
      return true;
    }
    pendingStep = 0;
    return true;
  };

  const step = () => {
    if (pendingStep < 0) return true;
    if (ctx.deck && ctx.deck.trans) return false;
    if (pendingStep < 6) {
      renderFace(pendingStep);
      pendingStep++;
      return false;
    }
    finalizePMREM();
    pendingStep = -1;
    return true;
  };

  return {
    cubeCam,
    requestBake,
    step,
    bake(hideList = [], probePos = null) {
      requestBake(hideList, probePos);
      if (ctx.qs && ctx.qs.has('headless')) return true;
      return step();
    },
  };
}

// ---------------------------------------------------------------- Real-Time HDR Planar Mirror Reflector
// Renders the scene mirrored across horizontal plane y into a HalfFloat render target so floors/plinths reflect
// the 3D Vespa, ZV-E1, glass panels, glowing rings & headlights (including HDR bloom/halation in reflections!).
const _REFL_BIAS = new THREE.Matrix4().set(
  0.5, 0.0, 0.0, 0.5,
  0.0, 0.5, 0.0, 0.5,
  0.0, 0.0, 0.5, 0.5,
  0.0, 0.0, 0.0, 1.0
);

export function createPlanarReflector(ctx, scene, cam, { y = 0, hide = [] } = {}) {
  const low = isLowTier(ctx?.gfx);
  const rt = new THREE.WebGLRenderTarget(low ? 224 : 400, low ? 126 : 225, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    samples: 0,
  });
  const mirrorCam = new THREE.PerspectiveCamera();
  const uReflMatrix = { value: new THREE.Matrix4() };
  const uReflTime = { value: 0 };
  const uRainRipple = { value: 0 };
  const tReflect = { value: rt.texture };
  const _fwd = new THREE.Vector3();
  const _tgt = new THREE.Vector3();
  const _up = new THREE.Vector3();
  let _frame = 0;
  let _hasRendered = false;

  return {
    rt,
    tReflect,
    uReflMatrix,
    uReflTime,
    uRainRipple,
    setRain(t, amount = 0) {
      uReflTime.value = t;
      uRainRipple.value = amount;
    },
    update() {
      if (_hasRendered && ctx.deck && ctx.deck.trans) return;
      if (low && (_frame++ & 1)) return;
      const r = ctx.gfx.r;
      mirrorCam.fov = cam.fov;
      mirrorCam.aspect = cam.aspect;
      mirrorCam.near = cam.near;
      mirrorCam.far = cam.far;
      mirrorCam.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z);
      _fwd.set(0, 0, -1).applyQuaternion(cam.quaternion);
      _tgt.copy(cam.position).add(_fwd);
      _tgt.y = 2 * y - _tgt.y;
      _up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      _up.y = -_up.y;
      mirrorCam.up.copy(_up);
      mirrorCam.lookAt(_tgt);
      mirrorCam.updateMatrixWorld(true);
      mirrorCam.updateProjectionMatrix();
      uReflMatrix.value.copy(_REFL_BIAS).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);

      const hidden = [];
      for (const obj of hide) {
        if (obj && obj.visible) { obj.visible = false; hidden.push(obj); }
      }
      const prevRT = r.getRenderTarget();
      const prevShadowUpdate = r.shadowMap.needsUpdate;
      r.shadowMap.needsUpdate = false;
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 1);
      r.clear(true, true, false);
      r.render(scene, mirrorCam);
      _hasRendered = true;
      r.setRenderTarget(prevRT);
      r.shadowMap.needsUpdate = prevShadowUpdate;
      for (const obj of hidden) obj.visible = true;
    },
  };
}

export function attachPlanarReflection(material, refl, { strength = 0.6, distort = 0.014, fresnelPow = 2.4, roughnessWeight = 0.65 } = {}) {
  if (!material || !refl || material.userData._planarRefl) return material;
  material.userData._planarRefl = true;
  material.customProgramCacheKey = () => 'planar_refl_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tReflect = refl.tReflect;
    shader.uniforms.uReflMatrix = refl.uReflMatrix;
    shader.uniforms.uReflTime = refl.uReflTime;
    shader.uniforms.uRainRipple = refl.uRainRipple;
    shader.uniforms.uReflStr = { value: strength };
    shader.uniforms.uReflDistort = { value: distort };
    shader.uniforms.uReflFres = { value: fresnelPow };
    shader.uniforms.uReflRoughW = { value: roughnessWeight };
    material.userData._planarUniforms = shader.uniforms;
    shader.vertexShader =
      `uniform mat4 uReflMatrix;\nvarying vec4 vReflUv;\nvarying vec3 vReflWorldPos;\n` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vec4 _reflWp = modelMatrix * vec4( transformed, 1.0 );
vReflWorldPos = _reflWp.xyz;
vReflUv = uReflMatrix * _reflWp;`
      );
    shader.fragmentShader =
      `uniform sampler2D tReflect;\nuniform float uReflTime, uRainRipple, uReflStr, uReflDistort, uReflFres, uReflRoughW;\nvarying vec4 vReflUv;\nvarying vec3 vReflWorldPos;\n` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `vec2 _ruv = vReflUv.xy / max(vReflUv.w, 0.0001);
_ruv += geometryNormal.xz * uReflDistort;
if (uRainRipple > 0.01) {
  vec2 _rpUv = vReflWorldPos.xz * 1.65;
  vec2 _rpCell = floor(_rpUv);
  vec2 _rpF = fract(_rpUv) - 0.5;
  float _rpHash = fract(sin(dot(_rpCell, vec2(127.1, 311.7))) * 43758.5453);
  float _rpPhase = fract(uReflTime * 0.92 + _rpHash * 6.2831);
  float _rpDist = length(_rpF);
  float _rpRing = sin((_rpDist - _rpPhase * 0.48) * 52.0) * exp(-abs(_rpDist - _rpPhase * 0.48) * 16.0) * (1.0 - _rpPhase);
  _ruv += normalize(_rpF + vec2(0.0001)) * (_rpRing * 0.014 * uRainRipple);
}
float _inBounds = step(0.002, _ruv.x) * step(_ruv.x, 0.998) * step(0.002, _ruv.y) * step(_ruv.y, 0.998);
vec3 _rc = _inBounds > 0.5 ? clamp(texture2D(tReflect, clamp(_ruv, 0.002, 0.998)).rgb, 0.0, 16.0) : vec3(0.0);
float _rf = mix(0.38, 1.0, pow(max(1.0 - clamp(abs(dot(normalize(geometryNormal), normalize(geometryViewDir))), 0.0, 1.0), 1e-4), uReflFres));
float _rMask = clamp(1.0 - roughnessFactor * uReflRoughW, 0.08, 1.0);
outgoingLight += _rc * (uReflStr * _rf * _rMask);
#include <opaque_fragment>`
      );
  };
  material.needsUpdate = true;
  return material;
}

// ---------------------------------------------------------------- Depth-Layered Volumetric Mist Planes
// Single shared ShaderMaterial scrolling 2-octave procedural value noise across opposing depth planes (zero hard edges).
export function createVolumetricMist(scene, {
  layers = 5, width = 18, height = 5.4, zStart = -2.2, zStep = -2.0, yCenter = 1.85,
  color1 = '#ffd6a8', color2 = '#6ab8e8', opacity = 0.22,
} = {}) {
  const low = isLowTier();
  const count = low ? Math.min(3, layers) : layers;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor1: { value: new THREE.Color(color1) },
      uColor2: { value: new THREE.Color(color2) },
      uOpacity: { value: opacity },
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
      uniform float uTime, uOpacity;
      uniform vec3 uColor1, uColor2;
      float _hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float _noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = _hash(i);
        float b = _hash(i + vec2(1.0, 0.0));
        float c = _hash(i + vec2(0.0, 1.0));
        float d = _hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      void main() {
        float n1 = _noise(vUv * vec2(3.6, 2.2) + vec2(uTime * 0.045, -uTime * 0.015));
        float n2 = _noise(vUv * vec2(6.8, 3.8) - vec2(uTime * 0.032, uTime * 0.012));
        float mist = n1 * 0.62 + n2 * 0.38;
        float vBell = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.36, vUv.y);
        float hFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float alpha = mist * vBell * hFade * uOpacity;
        vec3 col = mix(uColor1, uColor2, smoothstep(0.18, 0.82, vUv.x));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, height);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(((i % 2) * 2 - 1) * 0.45, yCenter + (i % 3) * 0.14, zStart + i * zStep);
    m.userData.noShadow = true;
    group.add(m);
  }
  scene.add(group);
  return {
    group,
    mat,
    setColors(c1, c2) {
      if (c1) mat.uniforms.uColor1.value.set(c1);
      if (c2) mat.uniforms.uColor2.value.set(c2);
    },
    setOpacity(a) { mat.uniforms.uOpacity.value = a; },
    update(t) { mat.uniforms.uTime.value = t; },
  };
}

// ---------------------------------------------------------------- Volumetric God-Ray Light Shaft Plane
export function createVolumetricShaft({
  width = 2.6, height = 7.4, pos = [0, 3.4, -2.2], rot = [0, 0, -0.36],
  color = '#ffdca8', opacity = 0.18,
} = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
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
      uniform float uTime, uOpacity;
      uniform vec3 uColor;
      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float gauss = exp(-x * x * 4.2);
        float axial = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
        float shimmer = 0.88 + 0.12 * sin(vUv.y * 14.0 - uTime * 0.9 + vUv.x * 6.0);
        float a = gauss * axial * shimmer * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  mesh.userData.noShadow = true;
  return {
    mesh,
    mat,
    setColor(hex) { mat.uniforms.uColor.value.set(hex); },
    setOpacity(a) { mat.uniforms.uOpacity.value = a; },
    update(t) { mat.uniforms.uTime.value = t; },
  };
}

// ---------------------------------------------------------------- Instanced Multi-Depth Cinema Rain + Ground Splashes
// Exactly 2 draw calls total (slanted rain streaks + pulsing ground concentric splash rings).
export function createRainSystem(scene, {
  count = 300, splashes = 44, area = [13, 5.8, 8.5], floorY = 0.018, color = '#cfe8ff', slant = 0.14,
} = {}) {
  const low = isLowTier();
  const nStreaks = low ? Math.floor(count * 0.5) : count;
  const nSplashes = low ? Math.floor(splashes * 0.5) : splashes;
  const [ax, ay, az] = area;
  const group = new THREE.Group();

  const streakGeo = new THREE.CylinderGeometry(0.0012, 0.0022, 0.62, 4);
  const streakMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const streakMesh = new THREE.InstancedMesh(streakGeo, streakMat, nStreaks);
  streakMesh.userData.noShadow = true;

  const seeds = [];
  for (let i = 0; i < nStreaks; i++) {
    seeds.push({
      x: (((i * 73.13) % 100) / 100 - 0.5) * ax,
      y0: (((i * 41.77) % 100) / 100) * ay,
      z: -3.8 + (((i * 29.31) % 100) / 100) * az,
      spd: 4.8 + (i % 7) * 0.55,
      len: 0.72 + (i % 5) * 0.18,
    });
  }

  const splashGeo = new THREE.RingGeometry(0.028, 0.048, 12);
  splashGeo.rotateX(-Math.PI / 2);
  const splashMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const splashMesh = new THREE.InstancedMesh(splashGeo, splashMat, nSplashes);
  splashMesh.userData.noShadow = true;

  const sSeeds = [];
  for (let i = 0; i < nSplashes; i++) {
    sSeeds.push({
      x: (((i * 91.17 + 13) % 100) / 100 - 0.5) * (ax * 0.78),
      z: -2.6 + (((i * 53.39 + 7) % 100) / 100) * (az * 0.72),
      ph: ((i * 37.9) % 100) / 100,
      spd: 0.9 + (i % 5) * 0.16,
    });
  }

  const _d = new THREE.Object3D();
  group.add(streakMesh, splashMesh);
  scene.add(group);

  return {
    group,
    setColor(hex) {
      streakMat.color.set(hex);
      splashMat.color.set(hex);
    },
    update(t, intensity = 1) {
      const on = intensity > 0.02;
      group.visible = on;
      if (!on) return;
      streakMat.opacity = 0.24 * intensity;
      splashMat.opacity = 0.34 * intensity;
      for (let i = 0; i < nStreaks; i++) {
        const s = seeds[i];
        const y = floorY + ((s.y0 - t * s.spd) % ay + ay) % ay;
        _d.position.set(s.x - (ay - y) * slant * 0.25, y, s.z);
        _d.rotation.set(0, 0, slant);
        _d.scale.set(1, s.len, 1);
        _d.updateMatrix();
        streakMesh.setMatrixAt(i, _d.matrix);
      }
      streakMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < nSplashes; i++) {
        const sp = sSeeds[i];
        const ph = (t * sp.spd + sp.ph) % 1.0;
        const sc = 0.4 + ph * 2.1;
        _d.position.set(sp.x, floorY + 0.002, sp.z);
        _d.rotation.set(0, 0, 0);
        _d.scale.set(sc, 1, sc);
        _d.updateMatrix();
        splashMesh.setMatrixAt(i, _d.matrix);
      }
      splashMesh.instanceMatrix.needsUpdate = true;
    },
  };
}
