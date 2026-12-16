// Cinema-grade soft-lit PBR studio environment, feathered silk softbox HDR PMREM dome,
// matte-vs-specular damp slate/asphalt floor, and PCFSoftShadowMap studio lighting.
import * as THREE from 'three';

const ENV_CACHE = new WeakMap();
let MAPS = null;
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
  t.anisotropy = isLowTier() ? 2 : 4;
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
  tex.anisotropy = isLowTier() ? 2 : 4;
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

  const pmrem = new THREE.PMREMGenerator(gfx.r);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(
    preset === 'mist' ? '#121b28' : preset === 'dawn' ? '#191826' : '#12141e'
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
  softbox('#fff2e2', preset === 'mist' ? 2.1 : 2.5, 20, 11.5, [0, 8.6, 0.5], [Math.PI / 2, 0, 0]);
  // Restrained 3400K warm practical tungsten bounce (left-front)
  softbox('#ffcea0', preset === 'mist' ? 1.45 : 1.9, 12.0, 7.8, [-9.2, 3.8, 5.2], [0, Math.PI / 3, 0]);
  // Quiet misty 4400K overcast Taipei blue-hour fill (right-back)
  softbox('#a4cae4', preset === 'neon' ? 1.95 : 1.7, 10.5, 8.2, [9.2, 3.6, -4.4], [0, -Math.PI * 0.65, 0]);
  // Muted aubergine-violet / slate secondary edge fill (left-back)
  softbox(preset === 'mist' ? '#7ea2c6' : '#a894ce', preset === 'neon' ? 1.65 : 1.35, 8.8, 7.0, [-8.5, 4.0, -6.2], [0, Math.PI * 0.72, 0]);
  // Subtle front low wrap fill so dark metal bevels remain legible without flattening shadows
  softbox('#cfd8e6', 0.95, 16, 4.8, [0, 1.8, 10.2], [0, Math.PI, 0]);

  if (preset === 'neon') {
    softbox('#d97aa8', 1.25, 5.2, 6.0, [5.6, 2.8, -8.5], [0, -0.4, 0]);
  } else if (preset === 'dawn') {
    softbox('#f2c598', 1.75, 14, 4.8, [0, 2.8, -9.5], [0, 0, 0]);
  }

  // Dark light-absorbing floor plane inside env dome for authentic underside falloff
  const envFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: '#07080d', side: THREE.DoubleSide })
  );
  envFloor.position.set(0, -6.5, 0);
  envFloor.rotation.x = -Math.PI / 2;
  envScene.add(envFloor);

  const prevTarget = gfx.r.getRenderTarget();
  const rt = pmrem.fromScene(envScene, 0.045);
  gfx.r.setRenderTarget(prevTarget);
  pmrem.dispose();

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
    metalness: 0.06 + w * 0.04,
    roughness: 0.94 - w * 0.28,
    roughnessMap: maps.asphaltRough,
    envMapIntensity: 0.84 + w * 0.46,
  };
  // Use lighter MeshStandardMaterial on mobile & low-end/iGPU PCs to avoid expensive dual-lobe clearcoat over huge floor area
  const mat = low
    ? new THREE.MeshStandardMaterial(commonOpts)
    : new THREE.MeshPhysicalMaterial({
        ...commonOpts,
        clearcoat: Math.min(0.42, w * 0.40),
        clearcoatRoughness: 0.22,
        reflectivity: 0.65,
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
  // Soft-light compression: keep HDR reflections rich and wrap-around while preventing metallic clipping
  scene.environmentIntensity = Math.min(1.12, Math.max(0.84, envI * 0.66));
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
