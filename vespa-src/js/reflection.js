// Planar floor reflection: the scene is rendered once more from below the floor into a small,
// mip-mapped target, and the floor shader blends it in with distance blur.
import * as THREE from 'three';

export function createFloorMirror(renderer, scene) {
  const rt = new THREE.WebGLRenderTarget(256, 256, {
    type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0
  });
  const cam = new THREE.PerspectiveCamera();
  const uniforms = { uRefl: { value: rt.texture }, uReflM: { value: new THREE.Matrix4() } };
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const pos = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3();
  const hidden = [];

  return {
    uniforms,
    setSize(w, h) {
      const W = Math.max(16, Math.round(w));
      const H = Math.max(16, Math.round(h));
      if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
    },
    render(camera, hide) {
      camera.updateMatrixWorld();
      pos.setFromMatrixPosition(camera.matrixWorld);
      camera.getWorldDirection(dir);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      cam.position.set(pos.x, -pos.y, pos.z);
      cam.up.set(up.x, -up.y, up.z);
      cam.lookAt(pos.x + dir.x, -(pos.y + dir.y), pos.z + dir.z);
      cam.updateMatrixWorld();
      cam.projectionMatrix.copy(camera.projectionMatrix);
      cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      uniforms.uReflM.value.multiplyMatrices(bias, cam.projectionMatrix).multiply(cam.matrixWorldInverse);

      hidden.length = 0;
      for (const o of hide) if (o.visible) { o.visible = false; hidden.push(o); }
      const prev = renderer.getRenderTarget();
      const scissor = renderer.getScissorTest();
      renderer.setScissorTest(false);
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.setRenderTarget(prev);
      renderer.setScissorTest(scissor);
      for (const o of hidden) o.visible = true;
    },
    dispose() { rt.dispose(); }
  };
}

const NOISE = `
float vnHash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(vnHash(i),vnHash(i+vec2(1,0)),f.x),mix(vnHash(i+vec2(0,1)),vnHash(i+vec2(1,1)),f.x),f.y); }`;

// Seamless studio floor: exactly the backdrop colour, with a polished reflection near the scooter.
export function studioFloorMaterial(mirror) {
  return new THREE.ShaderMaterial({
    uniforms: { ...mirror.uniforms, uColor: { value: new THREE.Color('#ffffff') }, uK: { value: 0.2 } },
    toneMapped: false,
    vertexShader: `uniform mat4 uReflM; varying vec4 vR; varying vec3 vW;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uReflM*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D uRefl; uniform vec3 uColor; uniform float uK; varying vec4 vR; varying vec3 vW;
      void main(){
        vec2 uv=vR.xy/vR.w; float d=length(vW.xz);
        vec3 r=vec3(0.); vec2 px=1.5/vec2(textureSize(uRefl,0));
        r+=textureLod(uRefl,uv,1.2).rgb*.4;
        r+=textureLod(uRefl,uv+px*vec2(2,1),1.6).rgb*.15; r+=textureLod(uRefl,uv-px*vec2(2,1),1.6).rgb*.15;
        r+=textureLod(uRefl,uv+px*vec2(-1,2),1.6).rgb*.15; r+=textureLod(uRefl,uv-px*vec2(-1,2),1.6).rgb*.15;
        float k=uK*smoothstep(3.6,.3,d);
        gl_FragColor=vec4(mix(uColor,min(r,vec3(1.)),k),1.);
        #include <colorspace_fragment>
      }`
  });
}

// Adds wet reflections to a standard floor material.
export function addWetReflection(material, mirror, { k = 0.5, puddles = 0.6, scale = 1.1 } = {}) {
  const u = { uWetK: { value: k }, uPuddle: { value: puddles }, uWetShift: { value: 0 } };
  material.userData.wet = u;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mirror.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uReflM; varying vec4 vR; varying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w=modelMatrix*vec4(transformed,1.); vWp=w.xyz; vR=uReflM*w; }');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uRefl; uniform float uWetK, uPuddle, uWetShift; varying vec4 vR; varying vec3 vWp;${NOISE}`)
      .replace('#include <tonemapping_fragment>', `{
        vec2 q=vec2(vWp.x+uWetShift,vWp.z);
        float n=vnoise(q*${scale.toFixed(2)})*.65+vnoise(q*${(scale * 2.7).toFixed(2)})*.35;
        float pud=smoothstep(.42,.60,n);
        float grain=vnoise(q*46.)-.5;
        vec2 uv=vR.xy/vR.w+vec2(grain*.012,grain*.020)*(1.-pud*.9);
        float lod=mix(2.6,.5,pud);
        vec3 r=textureLod(uRefl,uv,lod).rgb*.5+textureLod(uRefl,uv+vec2(0.,.006),lod+.6).rgb*.25+textureLod(uRefl,uv-vec2(0.,.006),lod+.6).rgb*.25;
        vec3 V=normalize(cameraPosition-vWp); float fr=pow(1.-clamp(V.y,0.,1.),2.2);
        float amt=uWetK*mix(1.-uPuddle,1.,pud)*mix(.45,1.,fr)*smoothstep(26.,6.,length(vWp.xz));
        gl_FragColor.rgb=mix(gl_FragColor.rgb*mix(1.,.62,pud*uPuddle),r,amt);
      }
      #include <tonemapping_fragment>`);
  };
  return material;
}
