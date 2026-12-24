// Small moving effects: exhaust bubbles, backfire, headlight beam, underglow pool.
import * as THREE from 'three';
import { PRIDE, glowTexture } from './scooter/textures.js';

const MAX = 160;

export function createEffects(parent) {
  const tex = glowTexture();

  // Rainbow soap bubbles: one draw call, fixed pool.
  const pos = new Float32Array(MAX * 3);
  const col = new Float32Array(MAX * 3);
  const dat = new Float32Array(MAX * 2); // size, alpha
  const vel = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('dat', new THREE.BufferAttribute(dat, 2).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { uH: { value: 800 } },
    vertexShader: 'attribute vec3 color; attribute vec2 dat; uniform float uH; varying vec3 vC; varying float vA; void main(){ vC=color; vA=dat.y; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=dat.x*uH*projectionMatrix[1][1]*.5/-m.z; }',
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); if(r>1.) discard;
        float rim=smoothstep(.55,1.,r)*smoothstep(1.,.94,r);
        float spec=smoothstep(.22,.0,length(p-vec2(-.36,-.40)));
        gl_FragColor=vec4(mix(vC,vec3(1.),spec*.9),vA*(.34+rim*.62+spec*.6));
        #include <colorspace_fragment>
      }`
  });
  const bubbles = new THREE.Points(geo, mat);
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 5;
  bubbles.visible = false;
  bubbles.onBeforeRender = (r) => { mat.uniforms.uH.value = r.getRenderTarget() ? r.getRenderTarget().height : r.domElement.height; };
  parent.add(bubbles);
  let live = 0;
  const c = new THREE.Color();

  // Backfire: a tapered plume, white-hot at the pipe
  const flameMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uCol: { value: new THREE.Color('#fb923c') }, uA: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'uniform float uT; varying float vK; varying vec3 vN,vV; void main(){ vK=uv.y; vec3 p=position; float w=sin(uT*90.+p.y*30.)*.012*vK; p.x+=w; p.z+=w*.6; vec4 m=modelViewMatrix*vec4(p,1.); vN=normalMatrix*normal; vV=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uA; varying float vK; varying vec3 vN,vV; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); vec3 c=mix(vec3(1.,.97,.86),uCol,smoothstep(.05,.55,vK)); gl_FragColor=vec4(c,uA*pow(1.-vK,1.2)*smoothstep(0.,.55,f)); \n#include <colorspace_fragment>\n}'
  });
  const flameGeo = new THREE.CylinderGeometry(0.004, 0.034, 0.42, 20, 8, true).translate(0, 0.21, 0);
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.rotation.z = Math.PI / 2 - 0.30;
  flame.visible = false;
  flame.renderOrder = 6;
  parent.add(flame);

  // Headlight beam with soft falloff along and across the cone
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uK: { value: 0.2 }, uCol: { value: new THREE.Color('#ffe9b0') } },
    vertexShader: 'varying float vK; varying vec3 vN,vV; void main(){ vK=1.-uv.y; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform float uK; uniform vec3 uCol; varying float vK; varying vec3 vN,vV; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),1.6); float a=pow(1.-vK,2.1)*f*uK; gl_FragColor=vec4(uCol*a,1.); }'
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.92, 3.4, 40, 1, true).translate(0, -1.7, 0), beamMat);
  beam.rotation.z = Math.PI / 2 - 0.05;
  beam.renderOrder = 4;
  parent.add(beam);

  const spriteMat = () => new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
  const lampGlow = new THREE.Sprite(spriteMat());
  lampGlow.material.color.set('#ffe6a8');
  lampGlow.scale.setScalar(0.55);
  lampGlow.renderOrder = 4;
  const tailGlow = new THREE.Sprite(spriteMat());
  tailGlow.material.color.set('#ff2436');
  tailGlow.scale.setScalar(0.42);
  tailGlow.position.set(-1.02, 0.58, 0);
  tailGlow.renderOrder = 4;
  parent.add(lampGlow, tailGlow);

  // Coloured light pool under the floor
  const poolMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.25).rotateX(-Math.PI / 2), poolMat);
  pool.position.set(0.03, 0.005, 0);
  pool.renderOrder = 2;
  parent.add(pool);

  let flameLife = 0;

  return {
    pool, poolMat, beam, beamMat, lampGlow, tailGlow, flame, bubbles,
    burst(count, tip, flameHex, strength) {
      for (let k = 0; k < count; k++) {
        const i = life.findIndex((v) => v <= 0);
        if (i < 0) break;
        pos.set([tip[0] - 0.03 - Math.random() * 0.05, tip[1] + (Math.random() - 0.5) * 0.05, tip[2] + (Math.random() - 0.5) * 0.05], i * 3);
        vel.set([-0.7 - Math.random() * 1.7, 0.25 + Math.random() * 0.95, (Math.random() - 0.5) * 0.7], i * 3);
        c.set(PRIDE[k % 6]);
        col.set([c.r, c.g, c.b], i * 3);
        dat[i * 2] = 0.045 + Math.random() * 0.095;
        life[i] = 0.75 + Math.random() * 0.5;
        live++;
      }
      geo.attributes.color.needsUpdate = true;
      flame.position.set(...tip);
      flameMat.uniforms.uCol.value.set(flameHex);
      flameLife = strength;
      bubbles.visible = live > 0;
    },
    // Returns true while something is still moving.
    update(dt, t) {
      if (live > 0) {
        live = 0;
        for (let i = 0; i < MAX; i++) {
          if (life[i] <= 0) { dat[i * 2 + 1] = 0; continue; }
          life[i] -= dt * 0.55;
          const drag = Math.exp(-1.7 * dt);
          vel[i * 3] *= drag;
          vel[i * 3 + 2] *= drag;
          vel[i * 3 + 1] = vel[i * 3 + 1] * drag + 0.34 * dt;
          for (let k = 0; k < 3; k++) pos[i * 3 + k] += vel[i * 3 + k] * dt;
          dat[i * 2 + 1] = Math.max(0, Math.min(1, life[i] * 2.2));
          if (life[i] > 0) live++;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.dat.needsUpdate = true;
        bubbles.visible = live > 0;
      }
      if (flameLife > 0) {
        flame.visible = true;
        const f = 0.75 + Math.random() * 0.5;
        flame.scale.set(1 + flameLife * 0.5, f * (0.5 + flameLife * 0.8), 1 + flameLife * 0.5);
        flameMat.uniforms.uA.value = Math.min(1, flameLife * 1.4);
        flameMat.uniforms.uT.value = t;
        flameLife = Math.max(0, flameLife - 2.1 * dt);
        if (flameLife === 0) flame.visible = false;
        return true;
      }
      return live > 0;
    }
  };
}
