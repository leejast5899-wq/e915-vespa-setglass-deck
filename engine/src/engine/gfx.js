// Renderer, render targets, fullscreen passes, HDR post (bloom + grade) and final present.
import * as THREE from 'three';
import { HASH, COLOR } from './glsl.js';

const VERT = `precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const FRAG_HEAD = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
in vec2 vUv; out vec4 o; uniform vec2 uRes; uniform float uTime;
`;

export function createGfx(canvas, { headless = false, qs = null } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: headless });
  const isMobile = (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
  const gl = r.getContext();
  const dbgExt = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = dbgExt ? String(gl.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL) || '') : '';
  const isSoftwareGPU = /swiftshader|llvmpipe|software|basic render|microsoft basic|warp/i.test(rendererName);
  const forcedQ = qs && typeof qs.get === 'function' ? (qs.get('quality') || '').toLowerCase() : '';
  const hasHd = Boolean(qs && typeof qs.has === 'function' && qs.has('hd'));
  const hasPc = Boolean(qs && typeof qs.has === 'function' && qs.has('pc'));
  let gpuTier = 'mid';
  if (forcedQ === 'low' || forcedQ === 'mid' || forcedQ === 'high') {
    gpuTier = forcedQ;
  } else if (hasHd) {
    gpuTier = 'high';
  } else if (hasPc) {
    gpuTier = 'mid';
  } else if (isMobile || isSoftwareGPU) {
    gpuTier = 'low';
  } else if (/apple gpu|apple m[1-9]|rtx|gtx 1[6-9]|gtx 2|rx [6-9]|radeon pro|arc a/i.test(rendererName)) {
    gpuTier = 'high';
  } else if (/intel|uhd|hd graphics|iris|radeon\(tm\) graphics|vega [0-9]/i.test(rendererName)) {
    gpuTier = 'mid';
  } else if (/mali|adreno|powervr/i.test(rendererName)) {
    gpuTier = 'low';
  } else if ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
             (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4)) {
    gpuTier = 'low';
  }
  const isLowEnd = gpuTier === 'low';
  if (typeof window !== 'undefined') window.__GPU_TIER = gpuTier;

  r.autoClear = false;
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.shadowMap.enabled = headless || (!isMobile && !isSoftwareGPU);
  r.shadowMap.type = (isLowEnd && !headless) ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.needsUpdate = true;
  // Disable synchronous shader-error glGetProgramParameter stalls in production so KHR_parallel_shader_compile works smoothly
  r.debug.checkShaderErrors = Boolean(qs && typeof qs.has === 'function' && qs.has('debug'));
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');

  const _tmpScale = new THREE.Vector3();
  const bindSceneShadows = (scene) => {
    if (!r.shadowMap.enabled || !scene?.userData?._autoShadow) return;
    if (scene.userData._shadowChildCount === scene.children.length) return;
    scene.userData._shadowChildCount = scene.children.length;
    scene.userData._shadowWarmFrames = 3;
    scene.updateMatrixWorld(true);
    const minCastRadius = isLowEnd ? 0.14 : 0.085;
    scene.traverse((obj) => {
      if (!obj.isMesh || obj.userData?.noShadow) return;
      if (obj.userData?.receiveShadowOnly) {
        obj.castShadow = false;
        obj.receiveShadow = true;
        return;
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const primary = mats[0];
      if (!primary) return;
      if (primary.side === THREE.BackSide || primary.blending === THREE.AdditiveBlending || primary.depthWrite === false) return;
      const isGhost = primary.transparent && (primary.opacity ?? 1) < 0.72;
      if (isGhost) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        return;
      }
      // Skip tiny decorative parts (screws, LEDs, thin trim) from shadow depth pass to cut draw calls drastically
      let worldRad = 1;
      if (obj.geometry) {
        if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
        if (obj.geometry.boundingSphere) {
          obj.getWorldScale(_tmpScale);
          worldRad = obj.geometry.boundingSphere.radius * Math.max(Math.abs(_tmpScale.x), Math.abs(_tmpScale.y), Math.abs(_tmpScale.z));
        }
      }
      obj.castShadow = worldRad >= minCastRadius;
      obj.receiveShadow = true;
    });
  };

  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  tri.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const cam = new THREE.Camera();
  const targets = new Set();
  // dyn (3D scene) targets are allocated once at full size; a lower q3 only shrinks the viewport they are drawn into, so
  // quality changes and per-transition scaling never reallocate GPU memory (no hitch). _vs = the used fraction (for sampling).
  const vp = (t) => { const w = Math.max(1, Math.round(t.width * g.q3)), h = Math.max(1, Math.round(t.height * g.q3)); t.viewport.set(0, 0, w, h); t.scissor.set(0, 0, w, h); t.scissorTest = g.q3 < 1; t._vs = [w / t.width, h / t.height]; };
  const fit = (t) => { t.setSize(Math.max(1, Math.round(g.W * t._scale)), Math.max(1, Math.round(g.H * t._scale))); if (t._dyn) vp(t); };

  const g = {
    THREE, r, gl, isMobile, gpuTier, isLowEnd, isSoftwareGPU, perfLv: 0, W: 2, H: 2, aspect: 1, q: 1, q3: 1, owner: null, errors: [],
    // dyn targets (the 3D scene buffers) are additionally scaled by q3, so a weak GPU can render the scene smaller while
    // text, slides and UI drawn after post stay at full resolution
    target({ scale = 1, w = 0, h = 0, samples = 0, depth = false, dyn = false, type = THREE.HalfFloatType, filter = THREE.LinearFilter, wrap = THREE.ClampToEdgeWrapping, mips = false, format = THREE.RGBAFormat } = {}) {
      const es = scale;
      // Drop MSAA on mobile & integrated/low-end GPUs; cap desktop MSAA at 2x to halve HalfFloat FBO resolve bandwidth
      const effSamples = headless ? samples : ((isMobile || isLowEnd) ? 0 : Math.min(samples, 2));
      const rt = new THREE.WebGLRenderTarget(w || Math.max(1, Math.round(g.W * es)), h || Math.max(1, Math.round(g.H * es)), {
        samples: effSamples, depthBuffer: depth, type, format, minFilter: mips ? THREE.LinearMipmapLinearFilter : filter, magFilter: filter, wrapS: wrap, wrapT: wrap, generateMipmaps: mips,
      });
      rt._scale = scale; rt._dyn = dyn; rt._fixed = !!w; if (dyn) vp(rt); rt._owner = g.owner; rt._parked = false;
      targets.add(rt);
      return rt;
    },
    free(rt) { targets.delete(rt); rt.dispose(); },
    park(owner, on) {
      for (const t of targets) if (t._owner === owner && !t._fixed && t._parked !== on) {
        t._parked = on;
        if (on) t.setSize(2, 2); else fit(t);
      }
    },
    resize(w, h, cw = w, ch = h) {
      g.W = w; g.H = h; g.aspect = w / h;
      r.setSize(cw, ch, false);
      for (const t of targets) if (!t._fixed && !t._parked) fit(t);
    },
    setQ3(v) { if (v === g.q3) return; g.q3 = v; for (const t of targets) if (t._dyn && !t._fixed) vp(t); },
    // fullscreen fragment pass. frag gets FRAG_HEAD (vUv, o, uRes, uTime) prepended.
    pass(frag, uniforms = {}, { blending = THREE.NoBlending, transparent = false, defines = {} } = {}) {
      const u = { uRes: { value: new THREE.Vector2() }, uTime: { value: 0 } };
      for (const k in uniforms) { const v = uniforms[k]; u[k] = v && typeof v === 'object' && 'value' in v ? v : { value: v }; }
      const def = Object.entries(defines).map(([k, v]) => `#define ${k} ${v}\n`).join('');
      const material = new THREE.RawShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_HEAD + def + frag, uniforms: u, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending, transparent });
      const mesh = new THREE.Mesh(tri, material); mesh.frustumCulled = false;
      const sc = new THREE.Scene(); sc.add(mesh); sc.matrixWorldAutoUpdate = false;
      return {
        u, material,
        render(rt, clear = false) { u.uRes.value.set(rt ? rt.width : g.W, rt ? rt.height : g.H); r.setRenderTarget(rt || null); if (clear) r.clear(); r.render(sc, cam); },
        dispose() { material.dispose(); },
      };
    },
    draw(scene, camera, rt, { clear = true, color = null, alpha = 1 } = {}) {
      bindSceneShadows(scene);
      if (r.shadowMap.enabled && scene?.userData?._autoShadow) {
        const stride = headless ? 1 : (isLowEnd ? 4 : gpuTier === 'mid' ? 2 : 2);
        const warmLeft = scene.userData._shadowWarmFrames || 0;
        const fc = (scene.userData._shadowFrame = ((scene.userData._shadowFrame || 0) + 1));
        if (warmLeft > 0 || scene.userData._shadowDirty || fc % stride === 0) {
          r.shadowMap.needsUpdate = true;
          if (warmLeft > 0) scene.userData._shadowWarmFrames = warmLeft - 1;
          scene.userData._shadowDirty = false;
        }
      }
      r.setRenderTarget(rt || null);
      if (clear) { if (color !== null) r.setClearColor(color, alpha); else r.setClearColor(0x000000, 1); r.clear(true, true, false); }
      r.render(scene, camera);
    },
    copy(src, dst) { copyP.u.tA.value = src.texture || src; copyP.render(dst); },
    time(fn, n = 12) {
      const px = new Uint8Array(4); const sync = () => { r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      fn(); sync(); const t0 = performance.now(); for (let i = 0; i < n; i++) fn(); sync(); return (performance.now() - t0) / n;
    },
  };
  const copyP = g.pass('uniform sampler2D tA; void main(){ o=texture(tA,vUv); }', { tA: null });

  // ---- bloom: energy-conserving down/up chain (4-level on desktop, 3-level on mobile/iGPU to slash fullscreen bandwidth)
  const LV = headless ? 6 : ((isMobile || isLowEnd) ? 3 : 4), down = [], up = [];
  for (let i = 0; i < LV; i++) { const s = 1 / (2 << i); down.push(g.target({ scale: s })); up.push(g.target({ scale: s })); }
  const dP = g.pass(`uniform sampler2D tA; uniform vec2 uPx,uSS; uniform float uThr,uKnee,uFirst;
    vec3 s(vec2 d){ vec3 c=texture(tA,min((vUv+d*uPx/uSS)*uSS,uSS-uPx*.5)).rgb; c=clamp(c,0.,400.); if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); float rq=clamp(l-uThr+uKnee,0.,2.*uKnee); rq=rq*rq/(4.*uKnee+1e-4); float k=max(rq,l-uThr)/max(l,1e-4); c*=k; c/=1.+dot(c,vec3(.2126,.7152,.0722))*.1; } return c; }
    void main(){ vec3 c=s(vec2(0))*.125; c+=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125; c+=(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625; c+=(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125; o=vec4(c,1.); }`,
    { tA: null, uPx: new THREE.Vector2(), uSS: new THREE.Vector2(1, 1), uThr: 1, uKnee: 0.5, uFirst: 0 });
  const uP = g.pass(`uniform sampler2D tA,tB; uniform vec2 uPx; uniform float uR;
    void main(){ vec3 c=vec3(0); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=w*texture(tA,vUv+vec2(x,y)*uPx).rgb; } o=vec4(texture(tB,vUv).rgb+c/16.*uR,1.); }`,
    { tA: null, tB: null, uPx: new THREE.Vector2(), uR: 1 });
  const grade = g.pass(COLOR + HASH + `
    uniform sampler2D tA,tB; uniform vec2 uSS,uTexel; uniform float uExp,uBloom,uTone,uCon,uSat,uVig,uGrain,uCA,uHal,uFade,uWarm,uSplit,uSharp; uniform vec3 uLift,uGain,uFadeC;
    vec3 agx(vec3 v){ const mat3 M=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
      v=M*v; v=clamp(log2(max(v,1e-10)),-12.47393,4.026069); v=(v+12.47393)/(4.026069+12.47393);
      vec3 x2=v*v,x4=x2*x2; v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
      const mat3 I=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
      return pow(max(I*v,0.),vec3(2.2)); }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec2 d=vUv-.5; vec3 c;
      if(uCA>0.){ vec2 k=d*dot(d,d)*uCA; c=vec3(texture(tA,(vUv-k)*uSS).r,texture(tA,vUv*uSS).g,texture(tA,(vUv+k)*uSS).b); } else c=texture(tA,vUv*uSS).rgb;
      c=max(c,0.);
      if(uSharp>0.){
        vec2 uv0=vUv*uSS, hi=uSS-uTexel*.5;
        vec3 n=max(texture(tA,clamp(uv0+vec2(0.,uTexel.y),vec2(0.),hi)).rgb,0.);
        vec3 s=max(texture(tA,clamp(uv0-vec2(0.,uTexel.y),vec2(0.),hi)).rgb,0.);
        vec3 e=max(texture(tA,clamp(uv0+vec2(uTexel.x,0.),vec2(0.),hi)).rgb,0.);
        vec3 w=max(texture(tA,clamp(uv0-vec2(uTexel.x,0.),vec2(0.),hi)).rgb,0.);
        vec3 cT=c/(1.+c), nT=n/(1.+n), sT=s/(1.+s), eT=e/(1.+e), wT=w/(1.+w);
        vec3 avgT=(nT+sT+eT+wT)*.25;
        vec3 mn=min(cT,min(min(nT,sT),min(eT,wT))), mx=max(cT,max(max(nT,sT),max(eT,wT)));
        float lMin=min(mn.r,min(mn.g,mn.b)), lMax=max(mx.r,max(mx.g,mx.b));
        float amp=sqrt(clamp(min(lMin,1.-lMax)/max(lMax,1e-4),0.,1.));
        vec3 detail=clamp(cT-avgT,vec3(-.18),vec3(.18));
        c=max(c+detail*(amp*uSharp*1.35)*(1.+c*.5),0.);
      }
      vec3 b=texture(tB,vUv).rgb; c+=b*uBloom*vec3(1.+uHal*.35,1.,1.-uHal*.35); c*=uExp;
      c*=mix(vec3(1.),vec3(1.06,1.,.92),uWarm);
      if(uTone>1.5) c=aces(c); else if(uTone>.5) c=agx(c); else c=clamp(c,0.,1.);
      c=toSrgb(c); c=(c-.5)*uCon+.5; c=mix(vec3(luma(c)),c,uSat); c=c*uGain+uLift*(1.-c);
      if(uSplit>0.0&&uSplit<1.0){
        vec3 rawSlog=toSrgb(clamp(texture(tA,vUv*uSS).rgb*uExp,0.,1.));
        rawSlog=mix(vec3(luma(rawSlog)),rawSlog,0.34)*0.84+vec3(0.085,0.088,0.092);
        float side=smoothstep(uSplit-0.0025,uSplit+0.0025,vUv.x);
        c=mix(rawSlog,c,side);
        float laser=exp(-abs(vUv.x-uSplit)*280.0);
        c+=vec3(0.42,0.92,1.25)*laser*0.95;
      }
      c*=1.-uVig*smoothstep(.25,1.05,length(d*vec2(uRes.x/uRes.y,1.)*1.1)); c=mix(c,uFadeC,uFade);
      if(uGrain>0.){ float n=hash13(vec3(gl_FragCoord.xy,fract(uTime*7.3)*97.)); c+=(n-.5)*uGrain*(1.-abs(luma(c)-.5)); }
      o=vec4(clamp(c,0.,1.),1.); }`,
    { tA: null, tB: null, uSS: new THREE.Vector2(1, 1), uTexel: new THREE.Vector2(1 / 1920, 1 / 1080), uExp: 1, uBloom: 0, uTone: 1, uCon: 1, uSat: 1, uVig: 0, uGrain: 0, uCA: 0, uHal: 0, uFade: 0, uWarm: 0, uSplit: -1, uSharp: 0.72, uLift: new THREE.Vector3(), uGain: new THREE.Vector3(1, 1, 1), uFadeC: new THREE.Vector3() });
  const black = up[LV - 1];

  // look: { exposure, bloom, threshold, knee, radius, tone:'agx'|'aces'|'none', contrast, saturation, vignette, grain, ca, halation, lift, gain, fade, fadeColor, warm, split, time }
  g.post = (src, dst, L = {}) => {
    const { exposure = 1, bloom = 0, threshold = 1, knee = 0.5, radius = 0.85, tone = 'agx', contrast = 1, saturation = 1, vignette = 0, grain = 0, ca = 0, halation = 0, lift = [0, 0, 0], gain = [1, 1, 1], fade = 0, fadeColor = [0, 0, 0], warm = 0, split = -1, time = 0 } = L;
    // g.lite / adaptive perfLv >= 4 skips the bloom chain to keep weak GPUs locked smooth
    const skipBloom = Boolean(g.lite) || (!headless && g.perfLv >= 4);
    const lowPost = !headless && (isMobile || isLowEnd || g.perfLv >= 3);
    if (bloom > 0 && !skipBloom) {
      let s = src;
      for (let i = 0; i < LV; i++) { dP.u.tA.value = s.texture; dP.u.uPx.value.set(1 / s.width, 1 / s.height); dP.u.uFirst.value = i ? 0 : 1; if (i === 0 && src._vs) dP.u.uSS.value.set(...src._vs); else dP.u.uSS.value.set(1, 1); dP.u.uThr.value = threshold; dP.u.uKnee.value = knee; dP.render(down[i]); s = down[i]; }
      let u = down[LV - 1];
      for (let i = LV - 2; i >= 0; i--) { uP.u.tA.value = u.texture; uP.u.tB.value = down[i].texture; uP.u.uPx.value.set(1 / u.width, 1 / u.height); uP.u.uR.value = radius; uP.render(up[i]); u = up[i]; }
    }
    const G = grade.u;
    G.tA.value = src.texture; if (src._vs) G.uSS.value.set(...src._vs); else G.uSS.value.set(1, 1); G.tB.value = bloom > 0 && !skipBloom ? up[0].texture : black.texture; G.uExp.value = exposure; G.uBloom.value = bloom / LV * 1.05;
    G.uTone.value = tone === 'aces' ? 2 : tone === 'agx' ? 1 : 0; G.uCon.value = contrast; G.uSat.value = saturation; G.uVig.value = vignette; G.uGrain.value = g.still || lowPost ? 0 : grain;
    G.uCA.value = lowPost ? 0 : ca; G.uHal.value = halation; G.uLift.value.set(...lift); G.uGain.value.set(...gain); G.uFade.value = fade; G.uFadeC.value.set(...fadeColor); G.uWarm.value = warm; G.uSplit.value = split; G.uTime.value = time;
    G.uTexel.value.set(1 / Math.max(1, src.width), 1 / Math.max(1, src.height));
    G.uSharp.value = g.lite ? 0 : (L.sharp ?? (isMobile ? 0.48 : 0.72));
    grade.render(dst);
  };
  const pres = g.pass(HASH + `uniform sampler2D tA; uniform float uBlack; void main(){ vec3 c=texture(tA,vUv).rgb*(1.-uBlack); float n=hash13(vec3(gl_FragCoord.xy,fract(uTime)*61.))+hash13(vec3(gl_FragCoord.xy,fract(uTime)*61.+7.))-1.; o=vec4(c+n/255.,1.); }`, { tA: null, uBlack: 0 });
  g.present = (rt, time = 0, blackout = 0) => { pres.u.tA.value = rt.texture; pres.u.uTime.value = g.still ? 0 : time; pres.u.uBlack.value = blackout; pres.render(null); };
  r.debug.onShaderError = (glc, program, vs, fs) => {
    const log = (s) => (glc.getShaderInfoLog(s) || '').trim();
    const msg = 'shader error: ' + (log(vs) || '') + ' ' + (log(fs) || '') + ' ' + (glc.getProgramInfoLog(program) || '');
    g.errors.push(msg.slice(0, 2000)); console.error(msg.slice(0, 2000));
  };
  return g;
}

// Logical 1920x1080 stage that fills the window: the safe 16:9 box is always visible, extra area extends it.
export function createView() {
  const cam = new THREE.OrthographicCamera(0, 1920, 0, 1080, -1000, 1000);
  const v = {
    x0: 0, y0: 0, w: 1920, h: 1080, x1: 1920, y1: 1080, scale: 1, cam, ppu: 1,
    resize(W, H) {
      const s = Math.min(W / 1920, H / 1080);
      v.scale = s; v.w = W / s; v.h = H / s; v.x0 = (1920 - v.w) / 2; v.y0 = (1080 - v.h) / 2; v.x1 = v.x0 + v.w; v.y1 = v.y0 + v.h;
      cam.left = v.x0; cam.right = v.x1; cam.top = v.y0; cam.bottom = v.y1; cam.updateProjectionMatrix();
    },
    toClip(x, y) { return [(x - v.x0) / v.w * 2 - 1, 1 - (y - v.y0) / v.h * 2]; },
    fromClip(x, y) { return [v.x0 + (x * 0.5 + 0.5) * v.w, v.y0 + (0.5 - y * 0.5) * v.h]; },
  };
  return v;
}

// An overlay layer drawn with the logical orthographic camera.
export class Overlay {
  constructor(gfx, view) { this.gfx = gfx; this.view = view; this.scene = new THREE.Scene(); }
  add(...items) { for (const it of items) this.scene.add(it.mesh || it); return items[0]; }
  render(rt) { const r = this.gfx.r; r.setRenderTarget(rt || null); r.render(this.scene, this.view.cam); }
}
