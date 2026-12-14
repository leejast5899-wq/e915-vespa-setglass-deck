// Act 8: finale — 《街頭與片場》終幕（7 大章節地圖・Vespa Pride 3D × SetGlass・大傳 3B 第 11 組）
import * as THREE from 'three';
import { E, clamp } from '@engine/scene.js';
import { byId, SCRIPT } from '../script.js';
import { shell } from './lib/shell.js';
import { ensureLiveUI } from './lib/live-demo.js';

const S = byId('finale');
const AMBER = '#f4b86a', PAPERC = '#f5eee2', DIM = '#b6b0c4', VIOLET = '#b07cff', CYAN = '#5cd8ee';

export const finale = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const { gfx, view } = ctx;
    const st = { ov: ctx.overlay(), post: null };
    const art = ctx.tex('keyart', { srgb: false });
    const bg = gfx.pass(`uniform sampler2D tA; uniform vec4 uView; uniform float uZ,uA,uT;
      void main(){ vec2 L=vec2(uView.x+vUv.x*uView.z, uView.y+(1.-vUv.y)*uView.w); vec2 q=L/vec2(1920.,1080.);
        vec2 c=vec2(.62,.44); vec2 u=(q-c)/uZ+c; vec3 a=texture(tA,vec2(u.x,1.-u.y)).rgb;
        float l=dot(a,vec3(.3,.59,.11)); a=mix(vec3(l),a,.82)*vec3(.92,.86,1.06);
        float veil=.58+.26*smoothstep(.42,.75,q.x)+.18*(1.-smoothstep(.0,.38,q.x))*smoothstep(.1,.6,q.y);
        veil+=.22*smoothstep(.55,1.1,length((q-vec2(.5))*vec2(1.3,1.)));
        vec3 night=vec3(.045,.038,.075); a=mix(a,night,clamp(veil,0.,.93));
        a+=vec3(.16,.07,.24)*smoothstep(.6,0.,length(q-vec2(.78,.22)))*.38;
        a+=vec3(.04,.16,.22)*smoothstep(.55,0.,length(q-vec2(.86,.82)))*.35;
        a+=vec3(.22,.11,.03)*smoothstep(.55,0.,length(q-vec2(.16,.78)))*.32;
        float g=fract(sin(dot(vUv*vec2(1920.,1080.)+uT,vec2(12.9898,78.233)))*43758.5453)-.5;
        o=vec4(a*uA+g*.012,1.); }`,
      { tA: art, uView: new THREE.Vector4(), uZ: 1.06, uA: 0, uT: 0 });

    const ov = st.ov, T = (str, o) => ov.add(ctx.text(str, { shadow: 0, valign: 'middle', order: 5, ...o }));
    const X = 150;
    const kick = T('終幕　·　七個章節，兩座互動工坊', { x: X + 86, y: 242, size: 20, weight: 400, color: AMBER, tracking: 0.45 });
    const kickRule = ov.add(new ctx.Panel({ x: X, y: 242, w: 64, h: 1, color: AMBER, order: 5 }));
    const title = T('街頭與片場', { x: X - 6, y: 356, size: 122, weight: 900, font: 'serif', color: PAPERC, tracking: 0.06 });
    const sub = T('VESPA PRIDE 3D × SETGLASS 華岡片場助手', { x: X, y: 468, size: 24, weight: 600, font: 'serif', color: VIOLET, tracking: 0.08 });
    const credit = T('115-1 傳播研究專題（E915｜李明愷老師）', { x: X, y: 530, size: 18, weight: 400, color: DIM, tracking: 0.16 });

    // Seven story chapters mapped dynamically in one balanced column on the right
    const archiveItems = SCRIPT.filter((q) => q.slide);
    const LX = 1060, L0 = 228, LG = 84;
    const lessons = archiveItems.map((q, i) => ({
      no: T(String(i + 1).padStart(2, '0'), { x: LX, y: L0 + i * LG, size: 20, weight: 500, font: 'mono', color: i < 4 ? AMBER : CYAN, tracking: 0.08 }),
      t: T(q.title, { x: LX + 56, y: L0 + i * LG, size: 30, weight: 600, font: 'serif', color: PAPERC, tracking: 0.04 }),
      dot: ov.add(new ctx.Panel({ x: LX - 24, y: L0 + i * LG - 2, w: 6, h: 6, r: 3, color: i < 4 ? VIOLET : CYAN, order: 5 })),
    }));
    const spineH = LG * Math.max(lessons.length - 1, 1);
    const spine = ov.add(new ctx.Panel({ x: LX - 22, y: L0, w: 1, h: spineH, color: AMBER, order: 4 }));

    // b1: closing team credit
    const rule = ov.add(new ctx.Panel({ x: X, y: 678, w: 580, h: 1, color: AMBER, color2: 'rgba(0,0,0,0)', gradAngle: 0, order: 5 }));
    const close = T('大傳 3B 第 11 組 · 實機互動成果展', { x: X, y: 730, size: 26, weight: 500, font: 'serif', color: '#e9e0cc', tracking: 0.1 });
    const site = T('感謝聆聽', { x: X - 4, y: 824, size: 74, weight: 700, font: 'serif', color: AMBER, tracking: 0.08 });
    const siteSub = T('李丞凱 · 孔祥暐 · 徐子薇 · 潘培哲　｜　按 T 可隨時跳轉任一幕', { x: X, y: 896, size: 18, weight: 400, color: DIM, tracking: 0.14 });

    ensureLiveUI();
    const sh = shell(ctx, st, 'finale', { scrimStrength: 0 });
    return {
      update(s) {
        sh.update(s);
        const out = 1 - clamp(s.exit * 1.6);
        bg.u.uA.value = (0.25 + 0.75 * s.k(0, 0, 1.6, E.out2)) * out;
        bg.u.uZ.value = 1.075 - 0.075 * E.out3(clamp(s.t / 40));
        bg.u.uT.value = Math.floor(s.t * 24);
        const sh1 = (txt, a, z, style = 'fade') => txt.show(s.k(0, a, z, E.lin) * out, { style, by: style === 'blur' ? 'glyph' : 'line', stagger: style === 'blur' ? 0.5 : 0 });
        sh1(kick, 0.2, 1.0); kickRule.alpha(s.k(0, 0.2, 1.0, E.lin) * out);
        title.show(s.k(0, 0.4, 2.2, E.lin) * out, { style: 'blur', by: 'glyph', stagger: 0.55 });
        sh1(sub, 1.5, 2.5); credit.alpha = 0.78; sh1(credit, 1.9, 2.9);
        const spk = s.k(0, 1.0, 2.4, E.io2);
        spine.alpha(0.35 * spk * out); spine.set(LX - 22, L0, 1, spineH * spk);
        lessons.forEach((q, i) => {
          const a = 1.15 + i * 0.28, k = s.k(0, a, a + 0.65, E.lin) * out;
          q.no.show(k, { style: 'fade', by: 'line', stagger: 0 });
          q.t.show(k, { style: 'rise', by: 'line', stagger: 0 });
          q.dot.alpha(k);
        });
        const r = s.k(1, 0.3, 1.5, E.io3);
        rule.set(X, 678, 580 * r, 1); rule.alpha(0.7 * out * (r > 0 ? 1 : 0));
        close.show(s.k(1, 0.8, 1.8, E.lin) * out, { style: 'fade', by: 'line', stagger: 0 });
        site.show(s.k(1, 1.6, 3.2, E.lin) * out, { style: 'blur', by: 'glyph', stagger: 0.5 });
        siteSub.alpha = 0.82; siteSub.show(s.k(1, 2.5, 3.5, E.lin) * out, { style: 'fade', by: 'line', stagger: 0 });
      },
      render(rt, s) {
        bg.u.uView.value.set(view.x0, view.y0, view.w, view.h);
        bg.render(rt); if (st.post) st.post(rt, s); ov.render(rt);
      },
    };
  },
};
