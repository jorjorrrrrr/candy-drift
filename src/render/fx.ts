// Everything that flies, glows or pops.
import * as THREE from 'three';
import { SKY, env } from './candy';
import { outline } from './candy-outline';
import type { Thing } from '../sim/race';
import { main, plank } from '../sim/track';
import { Build, GUMMY, SHINY } from './geo';
import { candy } from './candy';

const BEND = 'vec2 bd=w.xz-cameraPosition.xz;float bq=dot(bd,bd);w.y-=uBend*bq/(1.+bq*4e-6);';
/** At most 300 bits of sugar in the air, all in one draw call. */
export class Sugar {
  static readonly MAX = 300; mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute;
  private p = Array.from({ length: Sugar.MAX }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 0, max: 1, size: 1, grow: 0, r: 0, gr: 0, bl: 0, add: 0, kind: 0, rot: 0, vr: 0, drag: 0 })); private i = 0; budget = 1;
  constructor() {
    const q = new THREE.PlaneGeometry(1, 1); this.g.index = q.index; this.g.setAttribute('position', q.attributes.position); this.g.setAttribute('uv', q.attributes.uv);
    const mk = (n: string) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(Sugar.MAX * 4), 4); x.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, x); return x; }; this.a = mk('a'); this.b = mk('b'); this.c = mk('c');
    const m = new THREE.ShaderMaterial({ uniforms: env as never, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 a,b,c;varying vec2 v;varying vec4 k,e;uniform float uBend;void main(){v=uv*2.-1.;k=b;e=c;vec4 w=vec4(a.xyz,1.);${BEND}vec4 m=viewMatrix*w;float s=sin(c.y),o=cos(c.y);m.xy+=mat2(o,s,-s,o)*position.xy*a.w;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `precision highp float;varying vec2 v;varying vec4 k,e;${SKY}void main(){float r=length(v),al=0.;vec3 c=k.rgb;
      if(e.x<.5){al=smoothstep(1.,.0,r);al*=al;}else if(e.x<1.5){float s=max(0.,1.-abs(v.x)*3.4)*max(0.,1.-abs(v.y))+max(0.,1.-abs(v.y)*3.4)*max(0.,1.-abs(v.x));al=clamp(s*1.6+smoothstep(.4,0.,r)*.8,0.,1.);c=mix(c,vec3(1.),smoothstep(.35,.0,r));}
      else if(e.x<2.5){al=smoothstep(.12,.0,abs(r-.82));}else if(e.x<3.5){vec2 q=vec2(max(abs(v.x)-.5,0.),v.y);float d=length(q);al=smoothstep(.34,.26,d);c*=.8+.45*smoothstep(.3,-.2,length(q-vec2(0.,.12)));}
      else if(e.x<4.5){float n=noise(v*2.2+e.y*3.)*.5;al=smoothstep(1.,.35,r+n*.6)*.9;c=mix(c*.82,c*1.12,smoothstep(-.6,.7,v.y+n));}
      else{vec2 q=abs(v);float d=max(q.x,q.y)*.75+min(q.x,q.y)*.25;al=smoothstep(.72,.64,d);c*=.75+.6*step(0.,v.x*.6+v.y);}
      al*=k.a;gl_FragColor=vec4(pow(c,vec3(1./2.2))*al,al*(1.-e.z));}` });
    this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
  }
  /** kind: 0 soft glow, 1 twinkle, 2 ring, 3 sprinkle, 4 puff, 5 shard */
  add(kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, col: THREE.Color, o: { g?: number; grow?: number; add?: number; vr?: number; drag?: number } = {}) {
    if (this.budget < 1 && Math.random() > this.budget) return; const p = this.p[(this.i = (this.i + 1) % Sugar.MAX)]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.size = size; p.kind = kind; p.r = col.r; p.gr = col.g; p.bl = col.b; p.g = o.g ?? 0; p.grow = o.grow ?? 0; p.add = o.add ?? 0; p.rot = Math.random() * 6.28; p.vr = o.vr ?? 0; p.drag = o.drag ?? 0;
  }
  update(dt: number) {
    let n = 0; const A = this.a.array as Float32Array, B = this.b.array as Float32Array, C = this.c.array as Float32Array;
    for (const p of this.p) {
      if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) continue; const k = 1 - p.drag * dt; p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; const u = p.life / p.max, i = n * 4;
      A[i] = p.x; A[i + 1] = p.y; A[i + 2] = p.z; A[i + 3] = p.size * (1 + p.grow * (1 - u)); B[i] = p.r; B[i + 1] = p.gr; B[i + 2] = p.bl; B[i + 3] = Math.min(1, u * 2.4); C[i] = p.kind; C[i + 1] = p.rot; C[i + 2] = p.add; n++;
    }
    this.g.instanceCount = n; this.mesh.visible = n > 0; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
  }
}

/** Threads of spun sugar from the back wheels: white, then pink, then gold, each thicker. */
export class Silk {
  static readonly N = 26; mesh: THREE.Mesh; private pos: Float32Array; private inf: Float32Array; private col: Float32Array; private g = new THREE.BufferGeometry(); private h: { x: number; y: number; z: number; nx: number; ny: number; nz: number; w: number; t: number; on: boolean }[][] = [];
  constructor(cars = 8) {
    const n = cars * 2 * Silk.N * 2; this.pos = new Float32Array(n * 3); this.inf = new Float32Array(n * 2); this.col = new Float32Array(n * 3); const idx: number[] = [];
    for (let k = 0; k < cars * 2; k++) { this.h.push([]); for (let i = 0; i < Silk.N - 1; i++) { const a = (k * Silk.N + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.g.setAttribute('inf', new THREE.BufferAttribute(this.inf, 2)); this.g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); this.g.setIndex(idx);
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: env as never, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: `attribute vec2 inf;attribute vec3 color;varying vec2 f;varying vec3 c;uniform float uBend;void main(){f=inf;c=color;vec4 w=vec4(position,1.);${BEND}gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `precision highp float;varying vec2 f;varying vec3 c;uniform float uTime;void main(){if(f.y<=.001)discard;float x=abs(f.x);float th=.75+.25*sin(f.x*17.+f.y*30.);vec3 k=mix(c*1.25+.12,c,smoothstep(0.,.6,x))*th;k=mix(k,vec3(.17,.04,.25),smoothstep(.68,.8,x));float a=smoothstep(1.,.9,x)*min(1.,f.y*1.5);gl_FragColor=vec4(pow(k,vec3(1./2.2)),a);}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  private static COL = [new THREE.Color('#ffd9ec'), new THREE.Color('#ffffff'), new THREE.Color('#ff3f94'), new THREE.Color('#ffb400')];
  update(car: number, on: boolean, tier: number, L: THREE.Vector3, R: THREE.Vector3, side: THREE.Vector3, up: THREE.Vector3, dt: number) {
    for (const k of [0, 1]) {
      const q = this.h[car * 2 + k], p = k ? R : L; for (const s of q) s.t -= dt * 1.5; while (q.length && q[q.length - 1].t <= 0) q.pop();
      const w = [0.13, 0.2, 0.31, 0.46][tier], last = q[0];
      if (on || (last?.on)) { if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 0.75) q.unshift({ x: p.x + up.x * 0.1, y: p.y + up.y * 0.1, z: p.z + up.z * 0.1, nx: side.x, ny: side.y, nz: side.z, w: on ? w : 0, t: on ? 1 : 0.0, on }); if (q.length > Silk.N) q.pop(); }
      const b = (car * 2 + k) * Silk.N * 2, c = Silk.COL[tier];
      for (let i = 0; i < Silk.N; i++) {
        const s = q[Math.min(i, q.length - 1)], dead = !s || i >= q.length || !s.on || (q[i + 1] && !q[i + 1].on && i + 1 < q.length); const head = i === 0 && on && s;
        for (const e of [0, 1]) { const v = b + i * 2 + e, sg = e ? 1 : -1; if (!s) { this.inf[v * 2 + 1] = 0; continue; } const x = head ? p.x + up.x * 0.1 : s.x, y = head ? p.y + up.y * 0.1 : s.y, z = head ? p.z + up.z * 0.1 : s.z; this.pos[v * 3] = x + s.nx * s.w * sg; this.pos[v * 3 + 1] = y + s.ny * s.w * sg; this.pos[v * 3 + 2] = z + s.nz * s.w * sg; this.inf[v * 2] = sg; this.inf[v * 2 + 1] = dead ? 0 : s.t; this.col[v * 3] = c.r; this.col[v * 3 + 1] = c.g; this.col[v * 3 + 2] = c.b; }
      }
    }
  }
  flush() { for (const n of ['position', 'inf', 'color']) this.g.attributes[n].needsUpdate = true; }
}

const film = (frag: string, o: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ uniforms: env as never, transparent: true, depthWrite: false, ...o, vertexShader: `varying vec3 vN,w3,l;varying float vI;uniform float uBend,uTime;void main(){l=position;vec3 p=position;\n#ifdef USE_INSTANCING\nvI=instanceMatrix[3].x+instanceMatrix[3].z;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vN=normalize(mat3(instanceMatrix)*normal);\n#else\nvI=0.;vec4 w=modelMatrix*vec4(p,1.);vN=normalize(mat3(modelMatrix)*normal);\n#endif\nw3=w.xyz;${BEND}gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `precision highp float;varying vec3 vN,w3,l;varying float vI;${SKY}void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-w3);float nv=abs(dot(N,E)),fr=pow(1.-nv,2.2);${frag}}` });

/** Things lying on or flying over the road. */
export class Clutter {
  group = new THREE.Group(); private bub: THREE.InstancedMesh; private bubLine: THREE.InstancedMesh; private puff: THREE.InstancedMesh; private grain: THREE.InstancedMesh; shell: THREE.InstancedMesh; mark: THREE.InstancedMesh; private o = new THREE.Object3D();
  constructor() {
    const N = 24, im = (g: THREE.BufferGeometry, m: THREE.Material, n: number, order = 6) => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; x.count = 0; x.renderOrder = order; this.group.add(x); return x; };
    const s = new THREE.SphereGeometry(1, 26, 18);
    this.bub = im(s, film(`vec3 c=mix(vec3(1.,.30,.62),vec3(1.,.72,.88),fr);c+=.35*cos(6.28*(nv*1.3+vec3(0.,.33,.67))+l.y*2.)*.35;float sp=pow(max(dot(reflect(-E,N),uSun),0.),40.)+smoothstep(.93,.96,dot(N,normalize(vec3(-.4,.75,0.)+E*.8)));c+=sp;gl_FragColor=vec4(tone(c*1.1+vec3(.25,.02,.12)*uNight),clamp(.42+fr*.55+sp,0.,1.));`), N);
    this.bubLine = im(new THREE.SphereGeometry(1, 18, 12), outline(0.05), N, 5);
    const p = new Build(); for (const [x, y, z, r] of [[0, 0.9, 0, 1.35], [1.5, 0.6, 0.5, 1], [-1.5, 0.65, -0.3, 1.05], [0.4, 0.6, 1.7, 1], [-0.5, 0.6, -1.8, 1.05], [1.2, 0.5, -1.4, 0.85], [-1.3, 0.5, 1.4, 0.9], [2.5, 0.35, -0.3, 0.7], [-2.5, 0.4, 0.4, 0.75]]) p.ball('#fff', GUMMY, { p: [x, y, z], s: r }, 12, 8);
    this.puff = im(p.done(), film(`float n=noise(w3.xz*1.4+uTime*.5)*.5+noise(w3.xy*2.3-uTime*.3)*.5;vec3 c=mix(vec3(1.,.45,.72),vec3(1.,.90,.96),clamp(N.y*.5+.5+(n-.5)*.8,0.,1.))*(uAmb*.5+.55+uSunCol*.16);gl_FragColor=vec4(tone(c),clamp(.93-fr*.75,0.,1.));`), N);
    const g = new Build(); let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const cs = ['#ff3d78', '#3fe0c0', '#7fd0ff', '#ffffff', '#b06bff'];
    for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = Math.sqrt(R()), k = 0.13 + R() * 0.17; g.add(new THREE.OctahedronGeometry(1, 0), cs[i % 5], [1, 0.8, 1], { p: [Math.cos(a) * r * 2.5, k * 0.7, Math.sin(a) * r * 4.4], s: k, r: [R() * 3, R() * 3, 0] }); }
    this.grain = im(g.done(), candy([]), N, 0);
    this.shell = im(new THREE.IcosahedronGeometry(1, 2), film(`float hx=smoothstep(.93,1.,max(max(abs(sin(l.x*5.+l.y*3.)),abs(sin(l.y*5.-l.z*3.))),abs(sin(l.z*5.+l.x*3.))));vec3 c=mix(vec3(.55,1.,.93),vec3(1.,.95,1.),fr)+hx*.25;float sp=pow(max(dot(N,normalize(uSun+E)),0.),60.);float sw=smoothstep(.12,0.,abs(fract(l.y*.5-uTime*.45)-.5));gl_FragColor=vec4(tone(c*1.2+sp+sw*.4),clamp(.10+fr*.72+hx*.10+sp+sw*.14,0.,.92));`), 8, 8);
    this.mark = im(new THREE.TorusGeometry(1, 0.09, 6, 30), film(`float b=step(.5,fract(uTime*5.));gl_FragColor=vec4(mix(vec3(.25,.95,.8),vec3(1.,.3,.6),b),.95);`), 16, 9); void SHINY;
  }
  things(list: Thing[], now: number, dt: number) {
    let b = 0, c = 0, g = 0; const o = this.o; void dt;
    for (const t of list) {
      const road = t.path ? plank : main, age = now - t.born, fly = Math.max(1, t.lands - t.born), u = Math.min(1, age / fly), left = t.until - now, p = road.point(t.s, t.lat); if (u < 1) { const q = main.point(t.fromS, t.fromLat); for (const i of [0, 1, 2]) p[i] = q[i] + (p[i] - q[i]) * u; p[1] += Math.sin(u * Math.PI) * (fly > 20 ? 5.5 : 1) + (1 - u); }
      const f = road.frame(t.s), out = Math.min(1, left / 16); o.rotation.set(0, Math.atan2(f.tx, f.tz), 0);
      if (t.kind === 1 && b < 24) { const k = (u < 1 ? 0.35 + u * 0.4 : Math.min(1, 0.75 + (now - t.lands) / 12) * (1 + 0.05 * Math.sin(now * 0.09 + t.phase))) * 1.75 * out, wob = 0.05 * Math.sin(now * 0.13 + t.phase); o.position.set(p[0], p[1] + k * 0.98 + 0.12 * Math.sin(now * 0.05 + t.phase), p[2]); o.scale.set(k * (1 + wob), k * (1 - wob), k * (1 + wob)); o.updateMatrix(); this.bub.setMatrixAt(b, o.matrix); this.bubLine.setMatrixAt(b++, o.matrix); }
      else if (t.kind === 2 && c < 24) { const k = (0.3 + 0.7 * u) * out * 1.15; o.position.set(...p); o.rotation.y += now * 0.004; o.scale.set(k, k * (1 + 0.06 * Math.sin(now * 0.08)), k); o.updateMatrix(); this.puff.setMatrixAt(c++, o.matrix); }
      else if (t.kind === 3 && g < 24) { o.position.set(...p); o.position.y += 0.04; o.scale.set(u * out, u * out * (1 + 0.5 * Math.abs(Math.sin(now * 0.3 + t.phase))), u * out); o.updateMatrix(); this.grain.setMatrixAt(g++, o.matrix); }
    }
    this.bub.count = this.bubLine.count = b; this.puff.count = c; this.grain.count = g; for (const m of [this.bub, this.bubLine, this.puff, this.grain]) { m.instanceMatrix.needsUpdate = true; m.visible = m.count > 0; }
  }
  shells(list: { p: THREE.Vector3; k: number }[], marks: { p: THREE.Vector3; k: number }[]) {
    const o = this.o; this.shell.count = list.length; list.forEach((s, i) => { o.position.copy(s.p); o.position.y += 1.15; o.rotation.set(0, env.uTime.value * 0.7, 0); o.scale.set(1.95 * s.k, 1.7 * s.k, 2.15 * s.k); o.updateMatrix(); this.shell.setMatrixAt(i, o.matrix); });
    let n = 0; for (const s of marks) for (const y of [0.4, 2.3]) { if (n >= 16) break; o.position.copy(s.p); o.position.y += y + Math.sin(env.uTime.value * 7 + y) * 0.25; o.rotation.set(Math.PI / 2, 0, 0); o.scale.setScalar(2.1 * (0.8 + 0.5 * s.k)); o.updateMatrix(); this.mark.setMatrixAt(n++, o.matrix); }
    this.mark.count = n; for (const m of [this.shell, this.mark]) { m.instanceMatrix.needsUpdate = true; m.visible = m.count > 0; }
  }
}
