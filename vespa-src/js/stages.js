// The four showrooms and the ride scenery. Everything is procedural: canvas textures, merged boxes, one sky shader.
import * as THREE from 'three';
import { LIVERIES, findById } from './config.js';
import { addWetReflection, createFloorMirror, studioFloorMaterial } from './reflection.js';
import { PRIDE, canvasTexture, contactTexture, glowTexture, makeCanvas } from './scooter/textures.js';
import { V, ellipsoid, mergeGeos, tube } from './scooter/geo.js';

const TAU = Math.PI * 2;
const rng = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

/* ------------------------------------------ sky ------------------------------------------ */
function createSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, fog: false,
    uniforms: {
      uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector3(0, 0.1, -1) }, uSunCol: { value: new THREE.Color() }, uSunK: { value: 0 }, uCloud: { value: 0 }, uCloudCol: { value: new THREE.Color() }, uShift: { value: 0 }
    },
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=(projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.)).xyww; }',
    fragmentShader: `uniform vec3 uTop,uMid,uLow,uSun,uSunCol,uCloudCol; uniform float uSunK,uCloud,uShift; varying vec3 vD;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 d=normalize(vD); float y=d.y;
        vec3 c=y>0.?mix(uLow,mix(uMid,uTop,smoothstep(.12,.75,y)),smoothstep(0.,.20,y)):uLow;
        float s=dot(d,normalize(uSun));
        c+=uSunCol*uSunK*(pow(max(s,0.),18.)*.30+pow(max(s,0.),160.)*.45);
        if(uCloud>0.&&y>.015){
          vec2 q=vec2(atan(d.x,-d.z)*2.6+uShift,y*11.);
          float k=n(q*1.3)*.55+n(q*2.9+7.)*.3+n(q*6.1)*.15;
          float m=smoothstep(.50,.72,k)*smoothstep(.015,.10,y)*smoothstep(.72,.30,y);
          c=mix(c,uCloudCol,m*uCloud);
        }
        c=mix(c,uSunCol*1.0,smoothstep(.99840,.99880,s)*step(.001,uSunK));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

/* ------------------------------------------ sign atlas ------------------------------------------ */
const ATLAS_W = 1280;
const ATLAS_H = 1024;
const VERTICAL = [
  ['彩虹咖啡', '#e5232b', '#fff6df'], ['唱片行', '#ffd91a', '#2a1546'], ['冰果室', '#12a07a', '#ffffff'], ['照相館', '#fdf6ea', '#c2187a'],
  ['刺青', '#1b1330', '#ff4fa3'], ['古著', '#2454d6', '#ffe14a'], ['滷味', '#ff7a1a', '#2a0f08'], ['愛情電影', '#c2187a', '#ffffff'],
  ['書店', '#fff1c9', '#1c5a48'], ['理髮廳', '#ffffff', '#1d3fb0']
];
const BLOCKS = [['PRIDE', '#26104a', null], ['西門町', '#fff3d6', '#d11f52'], ['OPEN', '#0f0a1e', '#38e0ff'], ['相愛', '#e5232b', '#ffffff'], ['LOVE', '#ffd1e3', '#8a1290']];

function drawAtlas(fonts) {
  const [c, ctx] = makeCanvas(ATLAS_W, ATLAS_H);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  VERTICAL.forEach(([text, bg, fg], i) => {
    const x = i * 128;
    ctx.fillStyle = bg;
    ctx.fillRect(x, 0, 128, 512);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 11, 11, 106, 490);
    ctx.fillStyle = fg;
    const step = 452 / text.length;
    const size = Math.min(92, step * 0.88);
    ctx.font = `900 ${size}px ${fonts.ui}`;
    [...text].forEach((ch, k) => ctx.fillText(ch, x + 64, 34 + step * (k + 0.5)));
  });
  BLOCKS.forEach(([text, bg, fg], i) => {
    const x = i * 256;
    ctx.fillStyle = bg;
    ctx.fillRect(x, 512, 256, 256);
    if (!fg) {
      PRIDE.forEach((col, k) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 13;
        ctx.beginPath(); ctx.arc(x + 128, 512 + 176, 116 - k * 14, Math.PI, 0); ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      ctx.font = `66px ${fonts.display}`;
      ctx.fillText('Pride', x + 128, 512 + 212);
      return;
    }
    ctx.strokeStyle = fg;
    ctx.lineWidth = 7;
    ctx.strokeRect(x + 16, 528, 224, 224);
    ctx.fillStyle = fg;
    const latin = /^[A-Z]+$/.test(text);
    ctx.font = latin ? `${text.length > 4 ? 60 : 68}px ${fonts.display}` : `900 ${text.length > 2 ? 68 : 96}px ${fonts.ui}`;
    ctx.fillText(latin ? text[0] + text.slice(1).toLowerCase() : text, x + 128, 644);
  });
  // Facade strip: 20 window bays, lit from a mask so night and day can share it
  const r = rng(77);
  const F = ctx.createLinearGradient(0, 768, 0, 1024);
  F.addColorStop(0, '#ffffff'); F.addColorStop(1, '#f0f0f0');
  ctx.fillStyle = F;
  ctx.fillRect(0, 768, ATLAS_W, 256);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 20; col++) {
    const x = col * 64;
    const y = 768 + row * 64;
    ctx.fillStyle = `rgb(${90 + r() * 40},${105 + r() * 40},${125 + r() * 40})`;
    ctx.fillRect(x + 13, y + 13, 38, 36);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(x + 30, y + 13, 3, 36);
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    ctx.fillRect(x + 9, y + 50, 46, 5);
  }
  return canvasTexture(c, { aniso: 4 });
}

function drawLitWindows() {
  const [c, ctx] = makeCanvas(640, 128);
  const r = rng(191);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 640, 128);
  const cols = ['#ffd58a', '#ffedc4', '#8fd6ff', '#ff9ecb', '#ffc46b'];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 20; col++) {
    if (r() < 0.52) continue;
    ctx.globalAlpha = 0.35 + r() * 0.65;
    ctx.fillStyle = cols[Math.floor(r() * cols.length)];
    ctx.fillRect(col * 32 + 6.5, row * 32 + 6.5, 19, 18);
  }
  return canvasTexture(c);
}

// Box whose four walls sample one atlas rectangle [u0, v0, u1, v1] (v from the top of the canvas).
function atlasBox(w, h, d, rect, { repeatX = 1, faces = 'xz', edge = null } = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const [u0, t0, u1, t1] = rect;
  for (let f = 0; f < 6; f++) {
    const isX = f < 2;
    const isY = f === 2 || f === 3;
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      let u = uv.getX(i);
      let v = uv.getY(i);
      if (isY || (faces === 'z' && isX) || (faces === 'x' && !isX)) { u = edge ? edge[0] : 0.02; v = edge ? edge[1] : 0.02; }
      uv.setXY(i, u0 + (u1 - u0) * u * repeatX, 1 - (t1 + (t0 - t1) * v));
    }
  }
  return g;
}

const signRect = (i) => (i < 10
  ? [i * 0.1, 0, (i + 1) * 0.1, 0.5]
  : [(i - 10) * 0.2, 0.5, (i - 9) * 0.2, 0.75]);

function tintGeo(g, hex) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

function mergeTinted(list) {
  const colors = [];
  for (const g of list) colors.push(g.attributes.color.array.slice());
  const m = mergeGeos(list);
  const all = new Float32Array(m.attributes.position.count * 3);
  let k = 0;
  for (const c of colors) { all.set(c, k); k += c.length; }
  m.setAttribute('color', new THREE.BufferAttribute(all, 3));
  return m;
}

const DAY_WALLS = ['#f6cfa8', '#f3b7a6', '#cfe3d8', '#f7e7c4', '#c9d8ee', '#e9c6d6', '#ffffff', '#d9d2c4'];

/* ------------------------------------------ stages ------------------------------------------ */
export function createStages(renderer, scene, fonts, { high = true } = {}) {
  const mirror = createFloorMirror(renderer, scene);
  const sky = createSky();
  scene.add(sky);
  scene.fog = new THREE.Fog('#ffffff', 10, 40);
  scene.background = new THREE.Color('#ffffff');

  const lights = {
    hemi: new THREE.HemisphereLight('#ffffff', '#888888', 0.4),
    key: new THREE.DirectionalLight('#ffffff', 2),
    fill: new THREE.DirectionalLight('#ffffff', 0.4),
    a: new THREE.PointLight('#ff3d9a', 0, 9, 1.6),
    b: new THREE.PointLight('#27d6ff', 0, 9, 1.6)
  };
  const { key } = lights;
  key.castShadow = true;
  key.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 18;
  Object.assign(key.shadow.camera, { left: -1.9, right: 1.9, top: 1.9, bottom: -1.9 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 5;
  scene.add(key.target);
  scene.add(...Object.values(lights));

  let atlas = drawAtlas(fonts);
  const litWindows = drawLitWindows();
  const glowTex = glowTexture();
  const signMat = new THREE.MeshBasicMaterial({ map: atlas, color: '#ffffff' });
  signMat.color.setScalar(1.05);
  const nightWall = new THREE.MeshStandardMaterial({ color: '#2b2450', roughness: 0.9, emissive: '#ffffff', emissiveMap: litWindows, emissiveIntensity: 0.42, vertexColors: true });
  const dayWall = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.92, vertexColors: true });

  /* studio */
  const studio = new THREE.Group();
  const studioFloor = new THREE.Mesh(new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2), studioFloorMaterial(mirror));
  const archPivot = new THREE.Group();
  const archMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const arch = new THREE.Mesh(new THREE.BufferGeometry(), archMat);
  arch.position.z = -2.3;
  archPivot.position.x = -0.19; // same axis as the hero camera
  archPivot.add(arch);
  studio.add(studioFloor, archPivot);
  function paintArch(livery) {
    const cols = livery.stripes;
    const R1 = 1.74;
    const R0 = 0.84;
    const w = (R1 - R0) / cols.length;
    const list = cols.map((col, i) => tintGeo(new THREE.RingGeometry(R1 - w * (i + 1), R1 - w * i, 96, 1, 0, Math.PI), col));
    arch.geometry.dispose();
    arch.geometry = mergeTinted(list);
  }

  // Shadow catchers shared by all stages: they sit just above whichever floor is showing.
  const shadowMat = new THREE.ShadowMaterial({ color: '#2a1040', opacity: 0.26, fog: false });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), shadowMat);
  shadowPlane.position.y = 0.0015;
  shadowPlane.receiveShadow = true;
  const contactMat = new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, depthWrite: false, toneMapped: false, fog: false, color: '#000000' });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4).rotateX(-Math.PI / 2), contactMat);
  contact.position.y = 0.003;
  contact.renderOrder = 1;
  scene.add(shadowPlane);

  /* night street */
  const ximen = new THREE.Group();
  const [asphaltC, actx] = makeCanvas(512, 512);
  const ar = rng(31);
  actx.fillStyle = '#8a8a8e';
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 15000; i++) {
    const g = 90 + ar() * 110;
    actx.fillStyle = `rgba(${g},${g},${g + 4},.55)`;
    actx.fillRect(ar() * 512, ar() * 512, 1 + ar() * 1.8, 1 + ar() * 1.8);
  }
  const asphalt = canvasTexture(asphaltC, { repeat: [14, 14], aniso: 8 });
  const wetFloorMat = addWetReflection(new THREE.MeshStandardMaterial({ map: asphalt, color: '#3b3650', roughness: 0.62, metalness: 0 }), mirror, { k: 0.72, puddles: 0.62 });
  const wetFloor = new THREE.Mesh(new THREE.CircleGeometry(26, 48).rotateX(-Math.PI / 2), wetFloorMat);
  wetFloor.receiveShadow = true;
  ximen.add(wetFloor);
  let glowPoints = null;
  {
    const r = rng(9);
    const signs = [];
    const walls = [];
    const glows = [];
    const N = 32;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU + (r() - 0.5) * 0.10;
      const h = 5.4 + r() * 5.0;
      const w = 2.9 + r() * 0.7;
      const R = 11.0 + r() * 1.8;
      const u0 = Math.floor(r() * 14) / 20;
      const wall = atlasBox(w, h, 2, [u0, 0, u0 + 0.25, Math.min(1, Math.round(h / 1.6) / 4)], { edge: [0, 0] });
      tintGeo(wall, ['#3a2f66', '#2c2852', '#43306a', '#2a2a5a'][i % 4]);
      wall.rotateY(-a - Math.PI / 2);
      wall.translate(Math.cos(a) * R, h / 2, Math.sin(a) * R);
      walls.push(wall);
      // One tall blade sign on nearly every building, a block sign on some
      const kind = i % 10;
      const sh = 2.7 + r() * 1.2;
      const sw = sh / 4;
      const sR = 8.6 + r() * 1.3;
      const sa = a + 0.10;
      const s = atlasBox(sw, sh, 0.16, signRect(kind), { faces: 'z', edge: [0.05, 0.02] });
      s.rotateY(-sa + Math.PI / 2 + Math.PI + (r() - 0.5) * 0.5);
      const sy = 0.9 + r() * 1.5;
      s.translate(Math.cos(sa) * sR, sy + sh / 2 - 0.6, Math.sin(sa) * sR);
      signs.push(s);
      glows.push([Math.cos(sa) * sR * 0.93, sy + sh / 2 - 0.6, Math.sin(sa) * sR * 0.93, kind === 4 ? '#ff4fa3' : VERTICAL[kind][1], sh * 1.35]);
      if (i % 3 === 0) {
        const b = atlasBox(1.6, 1.6, 0.14, signRect(10 + (i / 3) % 5), { faces: 'z', edge: [0.03, 0.03] });
        const ba = a - 0.13;
        b.rotateY(-ba + Math.PI / 2 + Math.PI);
        b.translate(Math.cos(ba) * 9.0, 1.7 + r() * 0.5, Math.sin(ba) * 9.0);
        signs.push(b);
        glows.push([Math.cos(ba) * 8.3, 1.9, Math.sin(ba) * 8.3, ['#b06cff', '#ffd9a0', '#38e0ff', '#ff4040', '#ff9ec8'][(i / 3) % 5], 2.6]);
      }
    }
    // Festoon bulbs on slack cables across the street
    const cables = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI + 0.3;
      const A = V(Math.cos(a) * 9, 4.9, Math.sin(a) * 9);
      const B = V(-Math.cos(a) * 9, 4.7, -Math.sin(a) * 9);
      const pts = [];
      for (let k = 0; k <= 18; k++) {
        const t = k / 18;
        const p = A.clone().lerp(B, t);
        p.y -= Math.sin(t * Math.PI) * 1.0;
        pts.push(p);
        if (k % 2) glows.push([p.x, p.y - 0.05, p.z, PRIDE[(k >> 1) % 6], 0.42]);
      }
      cables.push(tube(pts, 0.008, { segs: 24, radial: 4 }));
    }
    ximen.add(new THREE.Mesh(mergeTinted(walls), nightWall), new THREE.Mesh(mergeGeos(signs), signMat), new THREE.Mesh(mergeGeos(cables), new THREE.MeshBasicMaterial({ color: '#0d0a18' })));
    glowPoints = makeGlows(glows, glowTex);
    ximen.add(glowPoints);
  }

  /* daytime rainbow crossing */
  const crossing = new THREE.Group();
  const crossTex = (() => {
    const S = 2048;
    const [c, ctx] = makeCanvas(S, S);
    const r = rng(5);
    ctx.fillStyle = '#6b6a70';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 52000; i++) {
      const g = 78 + r() * 74;
      ctx.fillStyle = `rgba(${g},${g},${g + 5},.6)`;
      ctx.fillRect(r() * S, r() * S, 1 + r() * 2.2, 1 + r() * 2.2);
    }
    const m = S / 9; // 9 m across
    const bar = (x, w, z0, z1, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(S / 2 + x * m, S / 2 + z0 * m, w * m, (z1 - z0) * m);
      // worn paint
      for (let i = 0; i < 900; i++) { ctx.fillStyle = 'rgba(90,88,96,.30)'; ctx.fillRect(S / 2 + (x + r() * w) * m, S / 2 + (z0 + r() * (z1 - z0)) * m, 1 + r() * 3, 1 + r() * 3); }
    };
    PRIDE.forEach((col, i) => bar(-2.05 + i * 0.70, 0.54, -2.1, 2.1, col));
    bar(-2.55, 0.12, -4.4, 4.4, '#f4f2ec');
    bar(2.42, 0.12, -4.4, 4.4, '#f4f2ec');
    return canvasTexture(c, { aniso: 8 });
  })();
  const dayFloor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: crossTex, roughness: 0.92 }));
  dayFloor.position.y = 0.0006;
  dayFloor.receiveShadow = true;
  const dayGround = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTexture(asphaltC, { repeat: [16, 16] }), color: '#a9a7ad', roughness: 0.95 }));
  dayGround.position.y = -0.004;
  crossing.add(dayFloor, dayGround);
  {
    const r = rng(21);
    const walls = [];
    const signs = [];
    const green = [];
    const N = 30;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const h = 4.2 + Math.floor(r() * 4) * 1.5;
      const R = 13 + r() * 2.2;
      const u0 = Math.floor(r() * 14) / 20;
      const w = atlasBox(3.0, h, 3, [u0, 0.75, u0 + 0.25, 0.75 + 0.25 * Math.min(1, h / 6.4)], { edge: [0.01, 0.99] });
      tintGeo(w, DAY_WALLS[Math.floor(r() * DAY_WALLS.length)]);
      w.rotateY(-a - Math.PI / 2);
      w.translate(Math.cos(a) * R, h / 2, Math.sin(a) * R);
      walls.push(w);
      if (i % 2 === 0) {
        const s = atlasBox(0.7, 2.8, 0.18, signRect((i / 2) % 10), { faces: 'z', edge: [0.05, 0.02] });
        s.rotateY(-a + Math.PI / 2 + Math.PI + 0.4);
        s.translate(Math.cos(a + 0.09) * 10.8, 3.2 + r(), Math.sin(a + 0.09) * 10.8);
        signs.push(s);
      } else {
        const x = Math.cos(a + 0.05) * 9.6;
        const z = Math.sin(a + 0.05) * 9.6;
        const t = tube([V(x, 0, z), V(x + 0.05, 1.7, z)], 0.07, { segs: 4, radial: 7 });
        green.push(tintGeo(t, '#7a5a44'));
        for (let k = 0; k < 4; k++) green.push(tintGeo(ellipsoid(0.62 + r() * 0.2, 0.55, 0.62 + r() * 0.2, [x + (r() - 0.5) * 0.7, 2.0 + r() * 0.7, z + (r() - 0.5) * 0.7], 12), ['#4f8f4a', '#5fa356', '#3f7d43'][k % 3]));
      }
    }
    const curb = tintGeo(new THREE.TorusGeometry(8.7, 0.11, 6, 80).rotateX(Math.PI / 2), '#d9d6cf');
    const walk = tintGeo(new THREE.RingGeometry(8.7, 16, 80).rotateX(-Math.PI / 2).translate(0, 0.09, 0), '#cfc6bb');
    crossing.add(new THREE.Mesh(mergeTinted(walls), dayWall), new THREE.Mesh(mergeGeos(signs), new THREE.MeshLambertMaterial({ map: atlas })), new THREE.Mesh(mergeTinted([...green, curb, walk]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
  }

  /* sunset pier */
  const coast = new THREE.Group();
  const seaMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uNear: { value: new THREE.Color('#3d3f86') }, uFar: { value: new THREE.Color('#ff9b6e') }, uSunCol: { value: new THREE.Color('#ffd9a0') }, uSun: { value: new THREE.Vector3(0, 0.08, -1) } },
    toneMapped: false, fog: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uT; uniform vec3 uNear,uFar,uSunCol,uSun; varying vec3 vW;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 V=normalize(cameraPosition-vW); float dist=length(vW-cameraPosition);
        vec2 q=vW.xz; float e=.06*min(1.,14./dist)+.012;
        float a=n(q*vec2(1.1,2.6)+uT*.35)+.6*n(q*vec2(2.7,5.9)-uT*.5);
        float b=n(q*vec2(1.1,2.6)+vec2(.2,0)+uT*.35)+.6*n(q*vec2(2.7,5.9)+vec2(.2,0)-uT*.5);
        float c=n(q*vec2(1.1,2.6)+vec2(0,.2)+uT*.35)+.6*n(q*vec2(2.7,5.9)+vec2(0,.2)-uT*.5);
        vec3 N=normalize(vec3((a-b)*e*9.,1.,(a-c)*e*9.));
        float fr=pow(1.-max(dot(N,V),0.),3.);
        vec3 col=mix(uNear,uFar,clamp(fr*1.05,0.,1.));
        vec3 H=normalize(V+normalize(uSun));
        float sp=pow(max(dot(N,H),0.),240.)*3.2+pow(max(dot(N,H),0.),40.)*.32;
        col+=uSunCol*sp;
        col=mix(col,uFar,smoothstep(18.,46.,dist)*.75);
        gl_FragColor=vec4(min(col,vec3(1.)),1.);
        #include <colorspace_fragment>
      }`
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(48, 48).rotateX(-Math.PI / 2), seaMat);
  sea.position.y = -0.42;
  const deckTex = (() => {
    const [c, ctx] = makeCanvas(1024, 1024);
    const r = rng(12);
    for (let i = 0; i < 26; i++) {
      const y = (i * 1024) / 26;
      const k = 0.82 + r() * 0.3;
      ctx.fillStyle = `rgb(${168 * k},${118 * k},${92 * k})`;
      ctx.fillRect(0, y, 1024, 1024 / 26);
      for (let j = 0; j < 26; j++) { ctx.strokeStyle = `rgba(60,28,30,${0.06 + r() * 0.12})`; ctx.lineWidth = 1 + r(); const yy = y + r() * 39; ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(340, yy + r() * 5, 680, yy - r() * 5, 1024, yy + r() * 3); ctx.stroke(); }
      ctx.fillStyle = 'rgba(28,10,22,.85)';
      ctx.fillRect(0, y - 1.5, 1024, 3.5);
      const jx = r() * 1024;
      ctx.fillRect(jx, y, 3, 39);
      ctx.fillStyle = 'rgba(30,14,20,.7)';
      for (const dx of [-9, 10]) for (const dy of [9, 29]) { ctx.beginPath(); ctx.arc(jx + dx, y + dy, 2.2, 0, TAU); ctx.fill(); }
    }
    return canvasTexture(c, { aniso: 8 });
  })();
  const pierMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.62 });
  const pier = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.05, 0.16, 72), [new THREE.MeshStandardMaterial({ color: '#5a3442', roughness: 0.8 }), pierMat, pierMat]);
  pier.position.y = -0.08;
  pier.receiveShadow = true;
  coast.add(sea, pier);
  const duskMat = new THREE.MeshBasicMaterial({ color: '#5d3b74', toneMapped: false, fog: false });
  {
    // Far shore: a long reclining ridge, like the mountain across the river mouth at Tamsui
    const pos = [];
    const idx = [];
    const M = 160;
    const ridge = (a) => {
      const g = (c, w, h) => h * Math.exp(-Math.pow((a - c) / w, 2));
      return 0.35 + g(-2.35, 0.30, 2.3) + g(-2.05, 0.16, 1.7) + g(-2.62, 0.20, 1.5) + g(-1.80, 0.12, 0.8) + g(0.6, 0.6, 1.2) + g(1.2, 0.3, 0.9) + 0.10 * Math.sin(a * 23) + 0.06 * Math.sin(a * 51);
    };
    for (let i = 0; i <= M; i++) {
      const a = -Math.PI + (i / M) * TAU;
      const open = Math.min(1, Math.abs(a + 1.94) / 0.26); // leave the sun a gap to set in
      pos.push(Math.cos(a) * 44, -0.6, Math.sin(a) * 44, Math.cos(a) * 44, -0.42 + Math.max(0, ridge(a)) * 0.62 * open, Math.sin(a) * 44);
      if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    duskMat.side = THREE.DoubleSide;
    coast.add(new THREE.Mesh(g, duskMat));
    const posts = [];
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.98 + (i / 8) * Math.PI * 0.96;
      const x = Math.cos(a) * 2.92;
      const z = Math.sin(a) * 2.92;
      posts.push(tube([V(x, -0.5, z), V(x, 0.52, z)], 0.045, { segs: 3, radial: 10 }));
    }
    const rope = [];
    for (let i = 0; i < 8; i++) {
      const a0 = -Math.PI * 0.98 + (i / 8) * Math.PI * 0.96;
      const a1 = -Math.PI * 0.98 + ((i + 1) / 8) * Math.PI * 0.96;
      const pts = [];
      for (let k = 0; k <= 8; k++) { const t = k / 8; const x = Math.cos(a0) * (1 - t) + Math.cos(a1) * t; const z = Math.sin(a0) * (1 - t) + Math.sin(a1) * t; pts.push(V(x * 2.92, 0.46 - Math.sin(t * Math.PI) * 0.13, z * 2.92)); }
      rope.push(tube(pts, 0.014, { segs: 12, radial: 6 }));
    }
    const wood = new THREE.Mesh(mergeGeos(posts), new THREE.MeshStandardMaterial({ color: '#6b4250', roughness: 0.8 }));
    const ropes = new THREE.Mesh(mergeGeos(rope), new THREE.MeshStandardMaterial({ color: '#ead7bd', roughness: 0.9 }));
    wood.castShadow = false;
    coast.add(wood, ropes);
  }
  
  const groups = { studio, ximen, crosswalk: crossing, sunset: coast };
  for (const g of Object.values(groups)) { g.visible = false; scene.add(g); }

  /* ------------------------------------------ ride world ------------------------------------------ */
  let ride = null;
  const LOOP = 72;
  function buildRide() {
    const world = new THREE.Group();
    const roadC = (() => {
      const [c, ctx] = makeCanvas(1024, 1024); // 9 m long (x) by 9 m wide (y)
      const r = rng(3);
      ctx.fillStyle = '#77757c';
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 24000; i++) { const g = 88 + r() * 64; ctx.fillStyle = `rgba(${g},${g},${g + 5},.55)`; ctx.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2); }
      ctx.fillStyle = '#f6f3ea';
      ctx.fillRect(0, 60, 1024, 14);
      ctx.fillRect(0, 950, 1024, 14);
      ctx.fillStyle = '#ffd23a';
      ctx.fillRect(0, 340, 480, 13);
      ctx.fillStyle = '#f6f3ea';
      ctx.fillRect(0, 668, 480, 13);
      return c;
    })();
    const roadTex = canvasTexture(roadC, { repeat: [14, 1], aniso: 8 });
    const roadMat = addWetReflection(new THREE.MeshStandardMaterial({ map: roadTex, color: '#ffffff', roughness: 0.8 }), mirror, { k: 0, puddles: 0.6, scale: 0.7 });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(126, 9).rotateX(-Math.PI / 2), roadMat);
    road.position.set(35, 0, 0);
    road.receiveShadow = true;
    world.add(road);

    const scroll = new THREE.Group();
    world.add(scroll);
    const mark = (() => {
      const [c, ctx] = makeCanvas(512, 512);
      ctx.fillStyle = '#f6f3ea';
      ctx.font = `900 380px ${fonts.ui}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.translate(256, 256);
      ctx.rotate(Math.PI / 2);
      ctx.fillText('慢', 0, 10);
      return canvasTexture(c, { aniso: 8 });
    })();
    const zebra = mergeTinted(PRIDE.flatMap((col, i) => [0, 1].map((k) => tintGeo(new THREE.PlaneGeometry(0.62, 7.4).rotateX(-Math.PI / 2).translate(18 + i * 0.86 + k * LOOP, 0.004, 0), col))));
    scroll.add(new THREE.Mesh(zebra, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })));
    const slow = mergeGeos([0, 1].flatMap((k) => [6, 44].map((x) => new THREE.PlaneGeometry(3.4, 1.7).rotateX(-Math.PI / 2).translate(x + k * LOOP, 0.0035, 1.45))));
    scroll.add(new THREE.Mesh(slow, new THREE.MeshStandardMaterial({ map: mark, transparent: true, roughness: 0.8, depthWrite: false })));

    const cityWalls = [];
    const citySigns = [];
    const cityGlow = [];
    const greens = [];
    const lamps = [];
    const palms = [];
    const r = rng(404);
    for (const side of [-1, 1]) {
      let x = 0;
      let n = 0;
      while (x < LOOP - 2) {
        const w = Math.min(3 + Math.floor(r() * 3), LOOP - x);
        const h = 4.5 + Math.floor(r() * 5) * 1.5;
        const col = DAY_WALLS[Math.floor(r() * DAY_WALLS.length)];
        const u0 = Math.floor(r() * 12) / 20;
        const kind = Math.floor(r() * 10);
        const block = 10 + Math.floor(r() * 5);
        const sy = 2.8 + r() * 1.6;
        for (const k of [0, 1]) {
          const g = atlasBox(w - 0.08, h, 4, [u0, 0.75, u0 + 0.05 * Math.round(w * 1.4), 0.75 + 0.25 * Math.min(1, h / 7)], { edge: [0.01, 0.99] });
          tintGeo(g, col);
          g.translate(x + w / 2 + k * LOOP, h / 2, side * 9.4);
          cityWalls.push(g);
          const s = atlasBox(0.16, 2.6, 0.72, signRect(kind), { faces: 'x', edge: [0.05, 0.02] });
          s.translate(x + 0.6 + k * LOOP, sy + 0.8, side * 6.85);
          citySigns.push(s);
          cityGlow.push([x + 0.6 + k * LOOP, sy + 0.8, side * 6.2, kind === 4 ? '#ff4fa3' : VERTICAL[kind][1], 3.4]);
          const f = atlasBox(1.7, 1.2, 0.12, signRect(block), { faces: 'z', edge: [0.03, 0.03] });
          f.translate(x + w * 0.62 + k * LOOP, 2.25, side * 7.32);
          citySigns.push(f);
          if (n % 2 === 0) {
            const tx = x + w - 0.3 + k * LOOP;
            lamps.push(tube([V(tx, 0, side * 5.3), V(tx, 3.7, side * 5.3), V(tx, 4.1, side * 4.8), V(tx, 4.12, side * 4.2)], 0.045, { segs: 14, radial: 7 }));
            cityGlow.push([tx, 4.05, side * 4.2, '#ffe2ac', 1.7]);
            palms.push(...palm(tx, side * 5.6, 3.4 + r()));
          } else {
            const tx = x + w - 0.6 + k * LOOP;
            greens.push(tintGeo(tube([V(tx, 0, side * 5.6), V(tx, 1.6, side * 5.6)], 0.07, { segs: 3, radial: 6 }), '#7a5a44'));
            for (let q = 0; q < 3; q++) greens.push(tintGeo(ellipsoid(0.62, 0.56, 0.62, [tx + (q - 1) * 0.35, 2 + (q % 2) * 0.45, side * 5.6], 10), ['#4f8f4a', '#5fa356', '#3f7d43'][q]));
          }
        }
        x += w;
        n++;
      }
    }
    const city = new THREE.Group();
    const cityWall = new THREE.Mesh(mergeTinted(cityWalls), dayWall);
    const citySign = new THREE.Mesh(mergeGeos(citySigns), signMat);
    const lampMesh = new THREE.Mesh(mergeGeos(lamps), new THREE.MeshStandardMaterial({ color: '#3a3440', roughness: 0.5, metalness: 0.4 }));
    const greenMesh = new THREE.Mesh(mergeTinted(greens), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    const cityGlows = makeGlows(cityGlow, glowTex);
    city.add(cityWall, citySign, lampMesh, greenMesh, cityGlows);
    const walkGeo = [-1, 1].map((s) => new THREE.BoxGeometry(LOOP * 2, 0.14, 3).translate(LOOP, 0.07, s * 6.0));
    const walk = new THREE.Mesh(mergeGeos(walkGeo), new THREE.MeshStandardMaterial({ color: '#cbc3ba', roughness: 0.95 }));
    walk.position.x = -30;
    city.add(walk);
    scroll.add(city);

    const shore = new THREE.Group();
    const palmMesh = new THREE.Mesh(mergeGeos(palms), new THREE.MeshStandardMaterial({ color: '#3a2348', roughness: 0.9 }));
    const rails = [];
    for (let x = 0; x < LOOP * 2; x += 2) for (const s of [-1, 1]) rails.push(new THREE.BoxGeometry(0.08, 0.7, 0.08).translate(x, 0.35, s * 4.9));
    for (const s of [-1, 1]) for (const y of [0.42, 0.68]) rails.push(new THREE.BoxGeometry(LOOP * 2, 0.06, 0.05).translate(LOOP, y, s * 4.9));
    const railMesh = new THREE.Mesh(mergeGeos(rails), new THREE.MeshStandardMaterial({ color: '#f3dcd0', roughness: 0.6 }));
    railMesh.position.x = -30;
    shore.add(palmMesh, railMesh);
    scroll.add(shore);
    const sea2 = new THREE.Mesh(new THREE.PlaneGeometry(150, 150).rotateX(-Math.PI / 2), seaMat);
    sea2.position.y = -0.42;
    world.add(sea2);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9b3ae', roughness: 1 }));
    far.position.y = -0.03;
    world.add(far);

    ride = { world, road, roadMat, roadTex, scroll, city, shore, sea2, far, cityWall, cityGlows, greenMesh, walk };
    world.visible = false;
    scene.add(world);
    return ride;
  }

  function palm(x, z, h) {
    const out = [tube([V(x, 0, z), V(x + 0.12, h * 0.5, z), V(x + 0.34, h, z)], [0.09, 0.07, 0.05], { segs: 10, radial: 7 })];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      out.push(tube([V(x + 0.34, h, z), V(x + 0.34 + dx * 0.6, h + 0.24, z + dz * 0.6), V(x + 0.34 + dx * 1.25, h - 0.28, z + dz * 1.25)], [0.02, 0.13, 0.01], { segs: 9, radial: 5, flat: 0.25 }));
    }
    return out;
  }

  /* ------------------------------------------ look table ------------------------------------------ */
  const LOOKS = {
    studio: {
      sky: null, fog: [30, 60], exposure: 1.10,
      hemi: ['#ffffff', '#d8c4cc', 0.62], key: ['#fffaf3', 2.6, [2.6, 6.2, 3.4]], fill: ['#ffffff', 0.35, [-4, 2, 3]], a: 0, b: 0,
      shadow: 0.24, contact: 0.62, mirror: true
    },
    ximen: {
      sky: ['#0d0a26', '#1d1440', '#3a1f5e'], fog: [9, 26], exposure: 1.12, fogCol: '#1c1238',
      hemi: ['#8f7be0', '#1a1030', 0.55], key: ['#e8eaff', 1.7, [2.2, 6.4, 3.0]], fill: ['#ff9ad0', 0.5, [4, 1.4, 4]], a: 16, b: 14,
      shadow: 0.55, contact: 0.95, mirror: true
    },
    crosswalk: {
      sky: ['#2f86e0', '#7fbef2', '#dff0fb'], fog: [16, 42], exposure: 1.04, fogCol: '#dcecf8', cloud: 0.92, cloudCol: '#ffffff',
      hemi: ['#d6ebff', '#9a948c', 0.75], key: ['#fff4dc', 3.4, [3.6, 6.4, 3.2]], fill: ['#cfe6ff', 0.4, [-4, 3, 2]], a: 0, b: 0,
      shadow: 0.40, contact: 0.70, mirror: false
    },
    sunset: {
      sky: ['#4a4a9e', '#d9699a', '#ffab72'], fog: [18, 60], exposure: 1.08, fogCol: '#ffab72', cloud: 0.55, cloudCol: '#ffd0a8',
      sun: [[-0.46, 0.060, -0.885], '#fff0cc', 1.0],
      hemi: ['#ffb7a0', '#5a3560', 0.75], key: ['#ffd6b0', 2.3, [2.6, 5.4, 4.2]], fill: ['#ff9a6a', 1.5, [-1.0, 1.4, -5]], a: 0, b: 0,
      shadow: 0.42, contact: 0.85, mirror: false
    }
  };

  let current = 'studio';
  let mirrorOn = high;
  let riding = false;
  let livery = LIVERIES[0];
  const hideInMirror = [studioFloor, shadowPlane, contact, wetFloor];

  function apply() {
    const L = LOOKS[current];
    for (const [id, g] of Object.entries(groups)) g.visible = id === current && !riding;
    const stageCol = new THREE.Color(livery.stage);
    scene.background.copy(stageCol);
    studioFloor.material.uniforms.uColor.value.copy(stageCol);
    // Without the reflection pass the floors must not sample its empty target.
    studioFloor.material.uniforms.uK.value = mirrorOn ? 0.2 : 0;
    wetFloorMat.userData.wet.uWetK.value = mirrorOn ? 0.72 : 0;
    wetFloorMat.roughness = mirrorOn ? 0.62 : 0.34;
    const deep = stageCol.clone().multiplyScalar(0.30).lerp(new THREE.Color(livery.ink), 0.35);
    const plain = current === 'studio' && !riding;
    shadowMat.color.copy(plain ? deep : new THREE.Color('#05030a'));
    shadowMat.opacity = plain ? 0.30 : L.shadow;
    contactMat.color.copy(plain ? deep.clone().multiplyScalar(0.6) : new THREE.Color('#000000'));
    contactMat.opacity = L.contact;
    shadowPlane.visible = plain;

    // The studio has no scenery of its own to ride through, so it borrows a pastel street under its backdrop colour.
    const skyCols = L.sky || [livery.stage, livery.stage, '#fff6f2'];
    sky.visible = !plain;
    const u = sky.material.uniforms;
    u.uTop.value.set(skyCols[0]); u.uMid.value.set(skyCols[1]); u.uLow.value.set(skyCols[2]);
    u.uCloud.value = L.cloud ?? (L.sky ? 0 : 0.8);
    u.uCloudCol.value.set(L.cloudCol ?? '#ffffff');
    const sun = L.sun;
    u.uSunK.value = sun ? sun[2] : 0;
    if (sun) { u.uSun.value.set(...(riding ? [1, 0.075, -0.32] : sun[0])); u.uSunCol.value.set(sun[1]); }
    seaMat.uniforms.uSun.value.copy(u.uSun.value).normalize();
    scene.fog.color.set(L.fogCol ?? '#fff6f2');
    if (!L.sky) scene.fog.color.lerp(stageCol, 0.35);
    [scene.fog.near, scene.fog.far] = riding ? (L.sky ? [22, 66] : [22, 60]) : L.fog;
    renderer.toneMappingExposure = L.exposure;
    lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(plain ? livery.stage : L.hemi[1]); lights.hemi.intensity = L.hemi[2];
    for (const k of ['key', 'fill']) { lights[k].color.set(L[k][0]); lights[k].intensity = L[k][1]; lights[k].position.set(...L[k][2]); }
    lights.a.intensity = L.a; lights.a.position.set(1.4, 1.5, 2.6);
    lights.b.intensity = L.b; lights.b.position.set(-2.6, 1.6, 1.2);

    if (riding) {
      const w = ride || buildRide();
      w.world.visible = true;
      const night = current === 'ximen';
      const beach = current === 'sunset';
      w.city.visible = !beach;
      w.shore.visible = beach;
      w.sea2.visible = beach;
      w.far.visible = !beach;
      w.cityGlows.visible = night;
      w.cityWall.material = night ? nightRideWall() : dayWall;
      w.greenMesh.visible = !night;
      w.walk.material.color.set(night ? '#4a4166' : '#cbc3ba');
      w.far.material.color.set(night ? '#1a1430' : '#c9c2bc');
      w.roadMat.color.set(night ? '#4c4664' : beach ? '#f2c4b8' : '#ffffff');
      w.roadMat.roughness = night ? 0.55 : 0.85;
      w.roadMat.userData.wet.uWetK.value = night && mirrorOn ? 0.6 : 0;
      signMat.color.setScalar(night ? 1.1 : 0.92);
    } else {
      if (ride) ride.world.visible = false;
      signMat.color.setScalar(1.05);
    }
  }

  let nightRide = null;
  function nightRideWall() {
    if (!nightRide) nightRide = new THREE.MeshStandardMaterial({ color: '#5a4b8a', roughness: 0.9, emissive: '#ffffff', emissiveMap: rideLit(), emissiveIntensity: 0.75, vertexColors: true });
    return nightRide;
  }
  // The ride facades use the atlas UVs, so the lit-window map is drawn into the same quarter of the canvas.
  function rideLit() {
    const [c, ctx] = makeCanvas(1280, 1024);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1280, 1024);
    const r = rng(191);
    const cols = ['#ffd58a', '#ffedc4', '#8fd6ff', '#ff9ecb', '#ffc46b'];
    for (let row = 0; row < 4; row++) for (let col = 0; col < 20; col++) {
      if (r() < 0.5) continue;
      ctx.globalAlpha = 0.3 + r() * 0.7;
      ctx.fillStyle = cols[Math.floor(r() * cols.length)];
      ctx.fillRect(col * 64 + 13, 768 + row * 64 + 13, 38, 36);
    }
    return canvasTexture(c);
  }

  return {
    contact, lights, mirror, looks: LOOKS,
    set(showroom, liveryId) {
      const nextLivery = findById(LIVERIES, liveryId);
      if (nextLivery !== livery || !arch.geometry.attributes.position) paintArch(nextLivery);
      livery = nextLivery;
      current = showroom;
      apply();
    },
    // Dropped when the device cannot keep up.
    setMirror(on) { if (high && on !== mirrorOn) { mirrorOn = on; apply(); } },
    setRiding(on) { riding = on; apply(); },
    // World moves toward the rider; the scenery repeats every LOOP metres.
    scrollTo(distance) {
      if (!ride) return;
      ride.scroll.position.x = -(distance % LOOP) - 20;
      ride.roadTex.offset.x = (distance / 9) % 1;
      ride.roadMat.userData.wet.uWetShift.value = distance % 500;
      sky.material.uniforms.uShift.value = distance * 0.0012;
    },
    // Keeps the backdrop centred on whatever the hero camera is centred on.
    setAxis(x) { archPivot.position.x = x; },
    needsMirror: () => mirrorOn && (current === 'ximen' || (current === 'studio' && !riding)),
    isAnimated: () => current === 'sunset',
    renderMirror(camera) { mirror.render(camera, ride ? [...hideInMirror, ride.road] : hideInMirror); },
    update(camera, elapsed) {
      if (studio.visible) archPivot.rotation.y = Math.atan2(camera.position.x - archPivot.position.x, camera.position.z);
      seaMat.uniforms.uT.value = elapsed;
    },
    refreshFonts() {
      const next = drawAtlas(fonts);
      atlas.image = next.image;
      atlas.needsUpdate = true;
    }
  };
}

function makeGlows(list, tex) {
  const n = list.length;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const c = new THREE.Color();
  list.forEach(([x, y, z, hex, s], i) => {
    pos.set([x, y, z], i * 3);
    c.set(hex);
    col.set([c.r, c.g, c.b], i * 3);
    size[i] = s;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: tex }, uH: { value: 800 }, uK: { value: 0.20 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'attribute vec3 color; attribute float size; uniform float uH; varying vec3 vC; void main(){ vC=color; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(1024.,size*uH*projectionMatrix[1][1]*.5/-m.z); }',
    fragmentShader: 'uniform sampler2D uMap; uniform float uK; varying vec3 vC; void main(){ float a=texture2D(uMap,gl_PointCoord).a; gl_FragColor=vec4(vC*a*uK,1.);\n#include <colorspace_fragment>\n}'
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.onBeforeRender = (renderer) => { m.uniforms.uH.value = renderer.getRenderTarget() ? renderer.getRenderTarget().height : renderer.domElement.height; };
  return p;
}
