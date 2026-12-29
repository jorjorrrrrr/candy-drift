// The camera, the lights and every reaction on screen. It only looks at the
// race; it never changes it.
import { Sight } from './sight';
import * as THREE from 'three';
import { World } from './world';
import { env, RAMP, setMood, setSoft } from './candy';
import { Clutter, Silk, Sugar } from './fx';
import { Fleet, KartView, LOOKS } from './karts';
import type { Ev, Race } from '../sim/race';
import { main, plank, START_S, JARS_PER_ROW, JAR_ROWS, JETS, FALLS, TRACK, jarLat, jetUp, fallDown, type Frame } from '../sim/track';
import { rampLift, TOP } from '../sim/kin';
import { tier } from '../rules';

const V3 = THREE.Vector3, GOLD = new THREE.Color('#ffc233'), PINK = new THREE.Color('#ff3f94'), WHITE = new THREE.Color('#fff6ee'), MINT = new THREE.Color('#3fe0c0');
const TIER = [WHITE, WHITE, PINK, GOLD], CANDY = ['#ff5d8f', '#3fe0c0', '#ffd23f', '#9a6bff', '#7fd0ff', '#ffffff'].map((c) => new THREE.Color(c));
const rnd = (a = 1) => (Math.random() * 2 - 1) * a, any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
interface Pose3 { p: THREE.Vector3; q: THREE.Quaternion; up: THREE.Vector3; ground: THREE.Vector3; h: number }
export type Quality = 'high' | 'mid' | 'low';
const QUART: Record<Quality, { ratio: number; far: number; dust: number; bloom: boolean; soft: boolean }> = { high: { ratio: 2, far: 1, dust: 1, bloom: true, soft: true }, mid: { ratio: 1.5, far: 0.85, dust: 0.75, bloom: false, soft: true }, low: { ratio: 1, far: 0.6, dust: 0.45, bloom: false, soft: false } };

export type Shot = { kind: 'chase'; car: number } | { kind: 'intro' } | { kind: 'show'; ch: number } | { kind: 'podium' } | { kind: 'grid' };

export class Stage {
  gl: THREE.WebGLRenderer; cam = new THREE.PerspectiveCamera(60, 2, 0.25, 1500); world = new World(); karts: KartView[] = []; private fleet = new Fleet(); sugar = new Sugar(); private silk = new Silk(); private clutter = new Clutter();
  private hist: Pose3[][] = []; private lag = 0; private slow = 0; race: Race | null = null; shot: Shot = { kind: 'intro' }; shotT = 0; mood = 0; private moodGoal = 0; time = 0;
  private cp = new V3(0, 60, 260); private cl = new V3(); private yaw = 0; private fov = 60; private pull = 0; private shake = 0; private roll = 0; private pushIn = 0; steady = false; private murk = 0; private lines = 0;
  quality: Quality = 'high'; private scale = 1; private frames = 0; private slowFor = 0; private lastFps = 60; auto = true; w = 2; h = 1; private post: Post; private over: THREE.Mesh; private ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private overScene = new THREE.Scene();
  private showKart: KartView | null = null; private podium: number[] = []; private pop = new Float32Array(32).fill(-9999); private spinSeed: number[] = Array(8).fill(1); private swapFlash = 0; heard: (e: Ev) => void = () => {};
  constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: import.meta.env.MODE === 'test' }); this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl.info.autoReset = false;
    this.sight = new Sight(this.gl, env.uBend); this.world.own(); this.lodge(); this.post = new Post(this.gl); setMood(0);
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uL: { value: 0 }, uTime: env.uTime, uA: { value: 2 }, uG: { value: new THREE.Vector3(1, 1, 1) }, uV: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 v;uniform float uL,uTime,uA,uV;uniform vec3 uG;${RAMP}float h(float n){return fract(sin(n*127.1)*43758.5);}void main(){vec2 q=v*vec2(min(uA,1.9)*.6,1.);float a=atan(q.y,q.x)*18.;float r=length(v*vec2(.86,1.));float id=floor(a),f=abs(fract(a)-.5);float tk=floor(uTime*22.);float k=step(.62,h(id+tk*3.7))*ramp(.5,.1,f+ .28*(1.4-r));float ln=k*ramp(.72,1.25,r+.2*h(id*3.1+tk))*uL;float vg=ramp(.85,1.6,r)*.34*uV;gl_FragColor=vec4(mix(vec3(.17,.05,.25),uG,step(.001,ln)),max(ln*.6,vg));}` });
    this.over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); this.over.frustumCulled = false; this.overScene.add(this.over);
    this.bake(); setSoft(true);
  }
  readonly sight: Sight; private bake() { this.world.bakeShadows(this.gl, Math.min(4096, this.gl.capabilities.maxTextureSize)); }
  private lodge() { this.world.scene.add(this.fleet.shadows, this.fleet.wheels, this.sugar.mesh, this.silk.mesh, this.clutter.group, this.sight.group); }
  /** Does the world on screen still belong to an older course? */
  get stale() { return this.world.course !== TRACK; }
  /** Build the course that is laid out now. Takes a moment. */
  rebuild() { if (!this.stale) return; for (const k of this.karts) this.world.scene.remove(k.root); if (this.showKart) { this.world.scene.remove(this.showKart.root); this.showKart.dispose(); this.showKart = null; } this.world.dispose(); this.world = new World(); this.world.own(); this.lodge(); for (const k of this.karts) this.world.scene.add(k.root); this.bake(); setSoft(QUART[this.quality].soft); setMood(this.mood); this.introS = START_S + 10; }
  setQuality(q: Quality) { this.quality = q; this.scale = 1; setSoft(QUART[q].soft); this.sugar.budget = QUART[q].dust; this.resize(this.w, this.h); }
  resize(w: number, h: number) { this.w = w; this.h = h; const r = Math.min(window.devicePixelRatio || 1, QUART[this.quality].ratio) * this.scale; this.gl.setPixelRatio(r); this.gl.setSize(w, h, false); this.post.size(Math.round(w * r), Math.round(h * r)); this.cam.aspect = w / h; }
  /** Little portraits of everyone, drawn once by the same renderer. */
  portraits(size = 176): string[] {
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, 0.1, 50), out: string[] = [], cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d')!, rt = new THREE.WebGLRenderTarget(size * 2, size * 2, { samples: 4 }), px = new Uint8Array(size * size * 16), sh = env.uShadowOn.value, fg = env.uFog.value; env.uShadowOn.value = 0; env.uFog.value = 0; env.uBend.value = 0;
    for (let i = 0; i < 8; i++) { const k = new KartView(i); s.add(k.root); k.root.rotation.y = 1.25; k.update({ slip: 0, steer: 0, y: 0, speed: 0, drift: 0, spin: 0, cloud: false, boost: false, lap: 0, pitch: 0, happy: 0, sad: 0, dip: 0 }, 0.001); c.position.set(-3.5 + 0, 2.5, 5.0); const f = new V3(Math.sin(1.25), 0, Math.cos(1.25)); c.position.set(f.x * 5.6 + 1.2, 2.5, f.z * 5.6 + 1.6); c.lookAt(f.x * 0.1, i === 6 ? 1.15 : 1.5, 0); this.gl.setRenderTarget(rt); this.gl.setClearColor(0, 0); this.gl.clear(); this.gl.render(s, c); this.gl.readRenderTargetPixels(rt, 0, 0, size * 2, size * 2, px); const im = new ImageData(size * 2, size * 2); for (let y = 0; y < size * 2; y++) im.data.set(px.subarray((size * 2 - 1 - y) * size * 8, (size * 2 - y) * size * 8), y * size * 8); const t = document.createElement('canvas'); t.width = t.height = size * 2; t.getContext('2d')!.putImageData(im, 0, 0); g.clearRect(0, 0, size, size); g.drawImage(t, 0, 0, size, size); out.push(cv.toDataURL('image/png')); s.remove(k.root); k.dispose(); }
    this.gl.setRenderTarget(null); rt.dispose(); env.uShadowOn.value = sh; env.uFog.value = fg; env.uBend.value = 0.00028; return out;
  }

  bind(r: Race) {
    this.rebuild();
    for (const k of this.karts) { this.world.scene.remove(k.root); k.dispose(); }
    this.race = r; this.karts = r.cars.map((c) => { const k = new KartView(c.ch); this.world.scene.add(k.root); return k; }); this.sight.forget(); this.hist = []; this.lag = this.slow = 0; this.pop.fill(-9999); this.murk = 0; this.swapFlash = 0;
    { const a = r.cars.map((_, i) => this.place(i)); this.hist.push(a, a); } this.mood = this.moodGoal = 0; this.snap();
  }
  snap() { this.shotT = 0; this.cutNow = true; } private cutNow = true;
  setMoodGoal(m: number, now = false) { this.moodGoal = m; if (now) this.mood = m; }

  private place(i: number): Pose3 {
    const k = this.race!.cars[i].k, road = k.path ? plank : main, f = road.frame(k.s, {} as Frame), lift = k.path ? 0 : rampLift(k.s), a = k.h + k.slip * 0.9, c = Math.cos(a), s = Math.sin(a), up = new V3(f.ux, f.uy, f.uz), ground = new V3(f.x + f.rx * k.lat, f.y + f.ry * k.lat, f.z + f.rz * k.lat).addScaledVector(up, lift);
    const fw = new V3(f.tx * c + f.rx * s, f.ty * c + f.ry * s, f.tz * c + f.rz * s).normalize(); if (lift > 0.02) fw.y += 0.2; const x = new V3().crossVectors(up, fw).normalize(), z = new V3().crossVectors(x, up); if (this.race!.absent[i]) ground.y -= 900; return { p: ground.clone().addScaledVector(up, k.y), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z)), up, ground, h: k.y };
  }
  /** Call once after every tick. */
ticked() { if (!this.race) return; this.hist.push(this.race.cars.map((_, i) => this.place(i))); if (this.hist.length > 48) this.hist.shift(); }
  /** Half a second of slow motion for my eyes only; the race itself never waits. */
  slowmo() { this.slow = 0.5; this.pull = 1.2; }

  /** Something happened in the race: answer it, all in the same frame. */
  react(e: Ev, me: number) {
    this.heard(e); const at = (i: number) => this.karts[i].root.position, S = this.sugar; const near = (i: number) => i === me || at(i).distanceToSquared(this.cam.position) < 4900;
    switch (e.t) {
      case 'boost': case 'pad': case 'start': {
        if (!near(e.i)) break; const t = e.t === 'boost' ? e.tier : 3, p = at(e.i), f = new V3(0, 0, 1).applyQuaternion(this.karts[e.i].root.quaternion), n = [0, 14, 26, 46][t] * (e.i === me ? 1 : 0.4), c = TIER[t];
        for (let j = 0; j < n; j++) { const a = Math.random() * 6.28, v = 3 + Math.random() * (5 + t * 3); S.add(j % 3 ? 3 : 1, p.x - f.x * 1.6, p.y + 0.7, p.z - f.z * 1.6, Math.cos(a) * v - f.x * v * 0.9 + f.x * 14, Math.abs(Math.sin(a)) * v * 0.9 + 1, Math.sin(a) * v - f.z * v * 0.9 + f.z * 14, 0.45 + Math.random() * 0.35, j % 3 ? 0.42 : 0.9, j % 4 ? c : any(CANDY), { g: 14, vr: rnd(12), add: j % 3 ? 0 : 0.8 }); }
        S.add(2, p.x - f.x, p.y + 0.8, p.z - f.z, f.x * 16, 0, f.z * 16, 0.32, 1.6, c, { grow: 3 + t, add: 0.6 }); this.karts[e.i].squash(2.5 + t);
        if (e.i === me) { this.pull = Math.max(this.pull, 0.45 + t * 0.25); env.uFlash.value = 0.05 + t * 0.045; this.shake = Math.max(this.shake, 0.1 * t); } break;
      }
      case 'jar': { const p = main.point(JAR_ROWS[e.row], jarLat(e.jar), 1); this.pop[e.row * JARS_PER_ROW + e.jar] = this.time; if (!near(e.i)) break; const v = this.race!.cars[e.i].k.v * 0.55, f = main.frame(JAR_ROWS[e.row]); for (let j = 0; j < (e.i === me ? 26 : 9); j++) S.add(j % 2 ? 5 : 3, p[0] + rnd(0.5), p[1] + rnd(0.6), p[2] + rnd(0.5), rnd(6) + f.tx * v, 2 + Math.random() * 7, rnd(6) + f.tz * v, 0.5 + Math.random() * 0.4, 0.3 + Math.random() * 0.3, j % 2 ? MINT : any(CANDY), { g: 18, vr: rnd(16) }); this.karts[e.i].squash(1.6); break; }
      case 'hit': {
        const k = this.karts[e.i], p = at(e.i); if (e.broke) { for (let j = 0; j < 26; j++) S.add(5, p.x + rnd(1.4), p.y + 1 + rnd(1.2), p.z + rnd(1.4), rnd(9), 2 + Math.random() * 6, rnd(9), 0.7, 0.35 + Math.random() * 0.35, j % 2 ? MINT : WHITE, { g: 13, vr: rnd(14) }); k.squash(3); if (e.i === me) this.shake = 0.4; break; }
        k.hit = 1; this.spinSeed[e.i] = Math.random() < 0.5 ? -1 : 1; if (e.kind === 1) { k.squash(-9); for (let j = 0; j < 22; j++) S.add(j % 3 ? 0 : 2, p.x + rnd(), p.y + 1 + rnd(), p.z + rnd(), rnd(8), rnd(6) + 2, rnd(8), 0.5, 0.5 + Math.random() * 0.6, j % 2 ? PINK : WHITE, { grow: 0.6, drag: 2 }); if (e.i === me) this.shake = 0.8; }
        else if (e.kind === 2) { for (let j = 0; j < 14; j++) S.add(4, p.x + rnd(1.4), p.y + 1 + rnd(1), p.z + rnd(1.4), rnd(3), 1 + rnd(1.5), rnd(3), 0.8, 1.4 + Math.random(), any([PINK, WHITE]), { grow: 0.7, drag: 2 }); k.squash(4); }
        else if (e.kind === 3) { k.squash(4); if (e.i === me) this.shake = 0.35; }
        else { for (const i of [e.i, e.by]) { const q = this.place(i).p; for (let j = 0; j < 20; j++) S.add(1, q.x + rnd(1.6), q.y + Math.random() * 3, q.z + rnd(1.6), rnd(4), 5 + Math.random() * 7, rnd(4), 0.6, 0.8, j % 2 ? MINT : PINK, { add: 0.7 }); } if (e.i === me || e.by === me) { this.swapFlash = 1; env.uFlash.value = 0.34; this.pull = 1; } } break;
      }
      case 'wall': if (near(e.i)) { const p = at(e.i); for (let j = 0; j < 8; j++) S.add(4, p.x + rnd(), p.y + 0.6, p.z + rnd(), rnd(4), 2 + Math.random() * 3, rnd(4), 0.45, 0.6, WHITE, { g: 7, grow: 0.5 }); this.karts[e.i].squash(3); if (e.i === me) this.shake = Math.max(this.shake, Math.min(0.5, e.v / 40)); } break;
      case 'bump': if (near(e.i)) { this.karts[e.i].squash(3); this.karts[e.j].squash(3); const a = at(e.i), b = at(e.j); for (let j = 0; j < 7; j++) S.add(1, (a.x + b.x) / 2, a.y + 0.9, (a.z + b.z) / 2, rnd(6), 2 + rnd(3), rnd(6), 0.35, 0.6, WHITE, { add: 0.5 }); if (e.i === me || e.j === me) this.shake = Math.max(this.shake, 0.22); } break;
      case 'land': if (near(e.i)) { this.karts[e.i].squash(Math.min(8, e.v * 0.42)); const p = at(e.i); for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.28; S.add(4, p.x, p.y + 0.3, p.z, Math.cos(a) * 6, 1.4, Math.sin(a) * 6, 0.45, 0.8, WHITE, { grow: 0.9, drag: 3 }); } if (e.i === me) this.shake = Math.max(this.shake, Math.min(0.6, e.v / 28)); } break;
      case 'jump': this.karts[e.i].squash(-4); break;
      case 'splash': if (near(e.i)) { const p = at(e.i), c = new THREE.Color('#6b2f14'); for (let j = 0; j < 26; j++) S.add(j % 4 ? 0 : 5, p.x + rnd(1.4), p.y + 1.4 + rnd(1), p.z + rnd(1.4), rnd(8), 2 + Math.random() * 6, rnd(8), 0.55, 0.5 + Math.random() * 0.5, c, { g: 15 }); this.karts[e.i].squash(8); if (e.i === me) this.shake = 0.5; } break;
      case 'jet': if (near(e.i)) { const p = at(e.i); for (let j = 0; j < 26; j++) S.add(j % 3 ? 0 : 2, p.x + rnd(1.6), p.y + rnd(0.6), p.z + rnd(1.6), rnd(5), 6 + Math.random() * 9, rnd(5), 0.7, 0.35 + Math.random() * 0.5, j % 2 ? MINT : WHITE, { g: 12 }); this.karts[e.i].squash(-9); this.karts[e.i].cheer = 1; if (e.i === me) this.pull = Math.max(this.pull, 0.8); } break;
      case 'use': this.karts[e.i].squash(3); this.karts[e.i].cheer = 0.4; if (e.what === 24) this.karts[e.i].squash(4); break;
      case 'pass': this.karts[e.i].cheer = 1; if (e.j !== undefined && this.karts[e.j]?.ch === 2) this.karts[e.j].hit = Math.max(this.karts[e.j].hit, 0.7); break;
      case 'gone': break;
      case 'finish': { const p = at(e.i); this.karts[e.i].cheer = 2; if (near(e.i)) this.confetti(p, e.i === me ? 90 : 30); if (e.i === me) env.uFlash.value = 0.25; break; }
      case 'lap': if (e.i === me) this.setMoodGoal(Math.min(2, e.lap)); break;
    }
  }
  popped(p: [number, number, number]) { for (let j = 0; j < 16; j++) this.sugar.add(j % 2 ? 0 : 5, p[0] + rnd(1.4), p[1] + 1.4 + rnd(1.2), p[2] + rnd(1.4), rnd(7), rnd(6) + 2, rnd(7), 0.45, 0.4, PINK, { drag: 1 }); }
  confetti(p: THREE.Vector3, n: number) { for (let j = 0; j < n; j++) this.sugar.add(3, p.x + rnd(6), p.y + 4 + Math.random() * 6, p.z + rnd(6), rnd(6), 2 + Math.random() * 5, rnd(6), 1.6 + Math.random(), 0.42, any(CANDY), { g: 5, vr: rnd(12), drag: 0.8 }); }

  /** alpha: how far between the last two ticks. */
  draw(dt: number, alpha: number, me: number, quick = false) {
    this.time += dt; this.shotT += dt; env.uTime.value = this.time; const r = this.race;
    this.mood += Math.max(-dt / 2, Math.min(dt / 2, this.moodGoal - this.mood)); setMood(this.mood); env.uFlash.value *= Math.exp(-dt * 9); env.uPulse.value = Math.max(0, Math.sin(this.time * 7.3)) ** 4;
    if (this.slow > 0) { this.slow -= dt; this.lag = Math.min(40, this.lag + dt * 60 * 0.68); } else this.lag = Math.max(0, this.lag - dt * 60 * 0.3); if (r) this.cars(r, dt, alpha, me);
    this.world.setJars((i) => { const d = this.time - this.pop[i]; return d < 0.95 ? 0 : d < 1.25 ? (d - 0.95) / 0.3 : 1; }, this.cam.position);
    if (r) { const now = r.now + alpha, e = this.cam.position; this.world.act(now); for (const j of JETS) if (jetUp(j, now) > 0.5 && Math.random() < 0.5) { const p = main.point(j.s, j.lat); if ((p[0] - e.x) ** 2 + (p[2] - e.z) ** 2 < 9000) this.sugar.add(0, p[0] + rnd(1.6), p[1] + 9 + rnd(1.5), p[2] + rnd(1.6), rnd(6), 4 + rnd(2), rnd(6), 0.7, 0.5 + Math.random() * 0.4, WHITE, { g: 13 }); } for (const f of FALLS) for (const s of [-1, 1]) if (fallDown(f, s, now) > 0.95 && Math.random() < 0.4) { const p = main.point(f.s, s * 4.1 + rnd(3.4), 0.3); if ((p[0] - e.x) ** 2 + (p[2] - e.z) ** 2 < 6000) this.sugar.add(4, p[0], p[1], p[2], rnd(3), 2 + Math.random() * 2, rnd(3), 0.5, 1.1, new THREE.Color('#c08a5a'), { grow: 0.6 }); } }
    this.sugar.update(dt); this.camera(dt, me); if (quick) return; this.world.update(this.cam, QUART[this.quality].far, this.cutFrame);
    const m = this.over.material as THREE.ShaderMaterial; m.uniforms.uL.value = this.lines; m.uniforms.uA.value = this.cam.aspect; this.gl.info.reset();
    if (QUART[this.quality].bloom) this.post.render(this.world.scene, this.cam, env.uNight.value); else { this.gl.setRenderTarget(null); this.gl.render(this.world.scene, this.cam); }
    this.gl.autoClear = false; this.gl.render(this.overScene, this.ortho); this.gl.autoClear = true; this.pace(dt);
  }
  private cutFrame = false;
  private cars(r: Race, dt: number, alpha: number, me: number) {
    const tt = Math.max(0, this.hist.length - 2 + alpha - this.lag), i0 = Math.min(this.hist.length - 2, Math.floor(tt)), A = this.hist[i0], B = this.hist[i0 + 1]; alpha = Math.min(1, tt - i0); const shells: { p: THREE.Vector3; k: number }[] = [], marks: { p: THREE.Vector3; k: number }[] = [], podium = this.shot.kind === 'podium';
    for (let i = 0; i < 8; i++) {
      const c = r.cars[i], k = this.karts[i], b = B[i], a = A[i].p.distanceToSquared(b.p) > 90 ? b : A[i], v = k.root; v.position.lerpVectors(a.p, b.p, alpha); v.quaternion.slerpQuaternions(a.q, b.q, alpha); const spin = c.r.dtor_spin, up = b.up; let yaw = 0, happy = 0, sad = 0;
      if (spin > 0 && !podium) { const u = 1 - spin / (c.slip ? 48 : 60), e = 1 - (1 - u) ** 2; yaw = c.slip ? Math.sin(u * 14) * 0.9 * (1 - u) : e * Math.PI * 4 * this.spinSeed[i]; }
      if (podium && !r.absent[i]) { const pl = this.podium.indexOf(i); happy = pl === 0 ? 1 : pl === 1 ? 0.55 : pl === 2 ? 0.35 : 0; sad = pl > 5 ? 0.4 : 0; this.stand(v, pl); }
      v.visible = this.shot.kind !== 'show' && (i === me || podium || v.position.distanceToSquared(this.cam.position) > 4); k.tint.uFade.value = i === me || podium || (this.shot.kind !== 'chase' && this.shot.kind !== 'intro') ? 1 : Math.max(0, Math.min(1, (v.position.distanceTo(this.cam.position) - 3.4) / 2.6));
      if (yaw) v.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), yaw));
      const speed = podium ? 0 : c.k.v, drift = podium ? 0 : c.k.drift, d2 = v.position.distanceToSquared(this.cam.position); k.detail(i !== me && d2 > 420 ? 1 : 0);
      k.update({ slip: podium ? 0 : c.k.slip, steer: podium ? 0 : c.k.steer, y: c.k.y, speed, drift, spin, cloud: c.r.dtor_cloud > 0, boost: !podium && c.r.dtor_boost > 0, lap: c.p.dtor_lap + (c.finish >= 0 ? -3 : 0), pitch: c.k.y > 0.1 ? -Math.min(0.28, c.k.vy * 0.022) : 0, happy, sad, dip: c.input.drift || c.k.hop > 0 ? 1 : 0 }, dt);
      const g = b.ground.clone().lerpVectors(a.ground, b.ground, alpha); if (podium && !r.absent[i]) g.copy(v.position); this.fleet.set(i, k, g, up, podium ? 0 : c.k.y);
      // golden glow while boosting, grape mist when clouded
      const gl = k.tint.uGlow.value, boost = c.r.dtor_boost > 0; if (c.r.dtor_cloud > 0) gl.set(1, 0.55, 0.8, 0.5); else if (boost) gl.set(1, 0.72, 0.2, 0.34); else gl.w *= 0.9; if (c.r.dtor_immune > 0 && spin === 0) gl.set(1, 1, 1, 0.25 + 0.25 * Math.sin(this.time * 24));
      const sd = new V3(1, 0, 0).applyQuaternion(v.quaternion), fw = new V3(0, 0, 1).applyQuaternion(v.quaternion), t = tier(c.r.dtor_drift), rear = v.position.clone().addScaledVector(fw, -1.1), lw = rear.clone().addScaledVector(sd, 0.95), rw = rear.clone().addScaledVector(sd, -0.95), slide = !podium && !!c.k.drift && c.k.y < 0.3;
      this.silk.update(i, slide, t, lw, rw, sd, up, dt);
      if (d2 < 6400 && !podium) {
        if (slide && Math.random() < 0.75) { const w = Math.random() < 0.5 ? lw : rw, col = TIER[t]; for (let j = 0; j < (i === me ? 1 + t : 1); j++) this.sugar.add(t ? (Math.random() < 0.5 ? 1 : 3) : 4, w.x, w.y + 0.25, w.z, fw.x * c.k.v * 0.45 + rnd(3) + sd.x * c.k.drift * 5, 2 + Math.random() * (3 + t), fw.z * c.k.v * 0.45 + rnd(3) + sd.z * c.k.drift * 5, 0.3 + Math.random() * 0.25, t ? 0.34 + t * 0.1 : 0.5, col, { g: 14, vr: rnd(10), add: t ? 0.6 : 0 }); }
        if (boost && Math.random() < 0.9) { const s = Math.random() < 0.5 ? 0.4 : -0.4; this.sugar.add(0, rear.x + sd.x * s - fw.x * 0.5, rear.y + 0.75, rear.z + sd.z * s - fw.z * 0.5, fw.x * c.k.v * 0.7, 0.5, fw.z * c.k.v * 0.7, 0.24, 0.95, Math.random() < 0.6 ? GOLD : PINK, { grow: -0.5, add: 0.95 }); }
        if (c.ch === 6 && Math.random() < 0.12) this.sugar.add(1, v.position.x + rnd(0.6), v.position.y + 1.5 + rnd(0.4), v.position.z + rnd(0.6), fw.x * c.k.v * 0.8 + rnd(3), 3 + rnd(2), fw.z * c.k.v * 0.8 + rnd(3), 0.35, 0.45, any(CANDY), { add: 0.7, g: 9 });
        if (c.k.rescue > 0) { for (const o of [0, 1]) this.sugar.add(4, v.position.x + rnd(1.8), v.position.y - 0.4 + rnd(0.4), v.position.z + rnd(1.8), rnd(0.6), 0.3 + o * 0, rnd(0.6), 0.5, 1.7, any([PINK, WHITE]), { grow: 0.2 }); }
      }
      if (c.r.dtor_shield && c.finish < 0) shells.push({ p: v.position, k: 1 }); if (c.swap && this.karts[c.swap.at]) { const u = 1 - (c.swap.when - r.now) / 60; marks.push({ p: this.karts[c.swap.at].root.position, k: 1 - u }, { p: v.position, k: 1 - u }); }
    }
    for (let i = 0; i < 8; i++) this.sight.place(i, this.karts[i].root, i !== me && this.shot.kind === 'chase' && !r.absent[i] && this.karts[i].root.visible && this.karts[i].tint.uFade.value > 0.6); this.sight.read(dt);
    this.fleet.flush(); this.silk.flush(); this.silk.mesh.visible = !podium && this.shot.kind !== 'show'; this.clutter.things(r.things, r.now + alpha, dt); this.clutter.shells(shells, marks); this.fleet.wheels.visible = this.fleet.shadows.visible = true; this.clutter.group.visible = this.shot.kind !== 'show' && !podium;
  }

  // --- standing on the cake for prizes
  setPodium(order: number[]) { this.podium = order; }
  private stand(v: THREE.Object3D, pl: number) { const f = main.frame(START_S + 26, {} as Frame), lat = [0, -4.4, 4.4, -6.5, 6.5, -3.2, 3.2, 0][pl], back = [0, 1.4, 1.8, 9, 9, 10.5, 10.5, 12.5][pl]; const p = main.point(START_S + 26 + back, lat, [0, 0, 0, 0, 0, 0, 0, 0][pl]); v.position.set(...p); v.rotation.set(0, Math.atan2(-f.tx, -f.tz) + lat * 0.035, 0); if (Math.random() < 0.012 && pl === 0) this.confetti(v.position, 26); }

  private camera(dt: number, me: number) {
    const cam = this.cam, s = this.shot, cut = this.cutNow; this.cutNow = false; this.cutFrame = cut; const T = this.shotT; let goalFov = 58, roll = 0; this.lines *= Math.exp(-dt * 5); let murk = 0; const portrait = this.cam.aspect < 1;
    if (s.kind === 'chase' && this.race) {
      const c = this.race.cars[s.car], k = c.k, v = this.karts[s.car].root, road = k.path ? plank : main, f = road.frame(k.s, {} as Frame), a = k.h * 0.72 + k.slip * 0.2, base = Math.atan2(f.tx, f.tz) - a; let d = base - this.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; this.yaw = cut ? base : this.yaw + d * (1 - Math.exp(-dt * (k.drift ? 6.5 : 8)));
      const boost = c.r.dtor_boost > 0 && !this.steady; this.pull += ((boost ? 0.75 : 0) - this.pull) * (1 - Math.exp(-dt * (boost ? 5 : 2.6))); if (this.steady) this.pull = 0; const sp = Math.min(1, k.v / TOP), dist = 6.3 + this.pull * 1.35 + sp * 0.5, high = 3.0 + this.pull * 0.25 + (k.y > 0.3 ? 0.5 : 0);
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), slope = f.ty, goal = new V3(v.position.x - fx * dist, v.position.y - slope * dist * 0.85 + high - k.y * 0.45, v.position.z - fz * dist); const look = new V3(v.position.x + fx * 7, v.position.y + slope * 7 + 1.05 - k.y * 0.4, v.position.z + fz * 7);
      if (cut || this.cp.distanceToSquared(goal) > 1600) { this.cp.copy(goal); this.cl.copy(look); } else { const q = 1 - Math.exp(-dt * 26); this.cp.x += (goal.x - this.cp.x) * q; this.cp.z += (goal.z - this.cp.z) * q; this.cp.y += (goal.y - this.cp.y) * (1 - Math.exp(-dt * 11)); this.cl.lerp(look, 1 - Math.exp(-dt * 24)); }
      goalFov = 57 + sp * 4 + this.pull * 15; roll = this.steady ? 0 : -k.drift * 0.035 - k.steer * 0.012; if (boost) this.lines = Math.max(this.lines, 0.75); murk = c.r.dtor_cloud > 0 && s.car === me ? Math.min(1, c.r.dtor_cloud / 25) : 0;
    } else if (s.kind === 'grid' && this.race) { // the three seconds before the lights
      const v = this.karts[me].root.position, f = main.frame(START_S - 10, {} as Frame), u = Math.min(1, T / 2.4), e = u * u * (3 - 2 * u), an = Math.atan2(f.tx, f.tz) + Math.PI * (1 - e) * 0.94, R = 9.5 - 2.6 * e; this.cp.set(v.x - Math.sin(an) * R, v.y + 1.3 + 1.7 * e + 1.8 * Math.sin(e * Math.PI), v.z - Math.cos(an) * R); this.cl.set(v.x + f.tx * 7 * e, v.y + 1.1, v.z + f.tz * 7 * e); this.yaw = Math.atan2(f.tx, f.tz); goalFov = 50 + 7 * e;
    } else if (s.kind === 'show') { // choosing a dessert
      if (!this.showKart || this.showKart.ch !== s.ch) { if (this.showKart) { this.world.scene.remove(this.showKart.root); this.showKart.dispose(); } this.showKart = new KartView(s.ch); this.world.scene.add(this.showKart.root); this.showKart.cheer = 1; this.showKart.squash(-6); }
      const p = main.point(START_S + 30, 0, 0.02), k = this.showKart; k.root.position.set(...p); k.root.rotation.set(0, this.time * 0.75, 0); k.update({ slip: 0, steer: 0, y: 0, speed: 0, drift: 0, spin: 0, cloud: false, boost: false, lap: 0, pitch: 0, happy: 0, sad: 0, dip: 0 }, dt); const f = main.frame(START_S + 30, {} as Frame); for (let i = 0; i < 8; i++) this.fleet.set(i, k, i ? new V3(0, -900, 0) : k.root.position, new V3(f.ux, f.uy, f.uz), 0); this.fleet.flush();
      const wide = Math.max(1, (portrait ? 0.85 : 1.6) / cam.aspect), off = portrait ? 0 : 1.9; this.cp.set(p[0] - f.tx * 6.6 * wide + f.rx * -1.5, p[1] + 2.5 * (portrait ? 1.5 : 1), p[2] - f.tz * 6.6 * wide + f.rz * -1.5); this.cl.set(p[0] + f.rx * off, p[1] + (portrait ? 0.1 : 1.05), p[2] + f.rz * off); goalFov = 46;
    } else if (s.kind === 'podium') { const f = main.frame(START_S + 26, {} as Frame), p = main.point(START_S + 26, 0, 0), a = Math.sin(T * 0.22) * 0.5, wide = Math.max(1, 1.5 / cam.aspect); this.cp.set(p[0] - (f.tx * Math.cos(a) - f.tz * Math.sin(a)) * 11.5 * wide, p[1] + 3.4, p[2] - (f.tz * Math.cos(a) + f.tx * Math.sin(a)) * 11.5 * wide); this.cl.set(p[0] - f.rx * (portrait ? 0 : 2.3), p[1] + (portrait ? -1 : 1.7), p[2] - f.rz * (portrait ? 0 : 2.3)); goalFov = 48;
    } else if (this.race) { // opening: skim the glaze while all eight slide past, then wander
      const lead = this.race.cars[this.race.order[0]].k, mid = this.race.cars[this.race.order[4]].k, u = T;
      if (u < 5.2) { const S0 = this.introS, s0 = S0 + 12 * u, p = main.point(s0, 6.3 - 0.5 * u, 0.75 + u * 0.16), q = main.point(s0 - 22 + u * u * 3.2, -0.6, 1.4); this.cp.set(...p); this.cl.lerp(new V3(...q), cut ? 1 : 1 - Math.exp(-dt * 7)); goalFov = 66; roll = Math.sin(u) * 0.05; }
      else { const n = Math.floor((u - 5.2) / 7), w = (u - 5.2) % 7, c = n % 4; if (w < dt * 1.5) this.cutFrame = true;
        if (c === 0) { const p = main.point(lead.s + 11 - w * 1.0, Math.sin(w * 0.5) * 4 - 1, 1.3 + w * 0.12), q = main.point(lead.s - 5, 0, 1); this.cp.set(...p); this.cl.set(...q); goalFov = 62; }
        else if (c === 1) { const an = this.time * 0.11 + 2.2; const C = [[-18, 14, 46, 165], [20, 5, 20, 205], [-10, -10, 38, 200]][TRACK]; this.cp.set(C[0] + Math.cos(an) * C[3], 98, C[1] + Math.sin(an) * C[3]); this.cl.set(C[0], C[2], C[1]); goalFov = 48; }
        else if (c === 2) { const p = main.point(mid.s - 9, 5.5, 2.2), q = main.point(mid.s + 10, -1, 1); this.cp.set(...p); this.cl.set(...q); goalFov = 72; }
        else { const f = main.frame(mid.s, {} as Frame); this.cp.set(f.x + f.rx * 24 - f.tx * 10, f.y + 8, f.z + f.rz * 24 - f.tz * 10); this.cl.set(f.x + f.tx * 4, f.y + 1, f.z + f.tz * 4); goalFov = 44; } }
    }
    if (s.kind !== 'show' && this.showKart) { this.world.scene.remove(this.showKart.root); this.showKart.dispose(); this.showKart = null; }
    const asp = cam.aspect, want = asp < 1.45 ? 2 * Math.atan(Math.tan((goalFov * Math.PI) / 360) * Math.min(2.1, 1.45 / asp)) * (180 / Math.PI) : goalFov; this.fov = cut || s.kind !== 'chase' ? want : this.fov + (want - this.fov) * (1 - Math.exp(-dt * 8)); this.shake *= Math.exp(-dt * 6.5); this.murk += (murk - this.murk) * (1 - Math.exp(-dt * 7)); env.uMurk.value = this.murk < 0.01 ? 0 : this.murk; this.roll += (roll - this.roll) * (1 - Math.exp(-dt * 6)); const sh = this.steady ? 0 : this.shake;
    cam.position.copy(this.cp); cam.position.x += Math.sin(this.time * 71) * sh * 0.35; cam.position.y += Math.sin(this.time * 83) * sh * 0.35; cam.up.set(0, 1, 0); cam.lookAt(this.cl); cam.rotateZ(this.roll + Math.sin(this.time * 57) * sh * 0.03); cam.fov = this.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  introS = START_S + 10;

  /** Slow phones first lose pixels, then extras; they never lose the game. */
  private pace(dt: number) {
    if (!this.auto || dt > 0.25) return; this.frames++; this.slowFor += dt; if (this.slowFor < 1.6) return; const fps = this.frames / this.slowFor; this.frames = 0; this.slowFor = 0; this.lastFps = fps;
    if (fps < 50) { if (this.scale > 0.72) { this.scale = Math.max(0.7, this.scale - 0.15); this.resize(this.w, this.h); } else if (this.quality !== 'low') this.setQuality(this.quality === 'high' ? 'mid' : 'low'); else if (this.scale > 0.5) { this.scale = 0.5; this.resize(this.w, this.h); } }
  }
  /** Redo distance choices at once, for a frame that jumped. */
  snapWorld() { this.world.update(this.cam, QUART[this.quality].far, true); }
  get fps() { return this.lastFps; }
}

/** Soft halo round bright sugar. Only on machines that have power to spare. */
class Post {
  private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private c: THREE.WebGLRenderTarget; private q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private s = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private bright: THREE.ShaderMaterial; private blur: THREE.ShaderMaterial; private mix: THREE.ShaderMaterial;
  constructor(private gl: THREE.WebGLRenderer) {
    const rt = (samples: number) => new THREE.WebGLRenderTarget(4, 4, { samples, depthBuffer: samples > 0 }); this.a = rt(4); this.b = rt(0); this.c = rt(0); const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'; const mk = (u: Record<string, THREE.IUniform>, f: string) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'precision highp float;varying vec2 v;' + RAMP + f, depthTest: false, depthWrite: false });
    this.bright = mk({ t: { value: null }, n: { value: 0 }, p: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform float n;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)c+=texture2D(t,v+vec2(i,j)*p).rgb;c*=.25;float l=max(c.r,max(c.g,c.b)),m=min(c.r,min(c.g,c.b));float k=ramp(mix(.93,.72,n),1.02,mix(m*.35+l*.65,l,n));gl_FragColor=vec4(c*k,1.);}');
    this.blur = mk({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
    this.mix = mk({ t: { value: null }, g: { value: null }, k: { value: 0.5 } }, 'uniform sampler2D t,g;uniform float k;void main(){vec3 c=texture2D(t,v).rgb,b=texture2D(g,v).rgb*k;gl_FragColor=vec4(1.-(1.-c)*(1.-min(b,1.)),1.);}'); this.q.frustumCulled = false; this.s.add(this.q);
  }
  size(w: number, h: number) { this.a.setSize(w, h); const x = Math.max(2, w >> 2), y = Math.max(2, h >> 2); this.b.setSize(x, y); this.c.setSize(x, y); this.bright.uniforms.p.value.set(1 / w, 1 / h); }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.q.material = m; this.gl.setRenderTarget(to); this.gl.render(this.s, this.cam); }
  render(scene: THREE.Scene, cam: THREE.Camera, night: number) {
    this.gl.setRenderTarget(this.a); this.gl.render(scene, cam); this.bright.uniforms.t.value = this.a.texture; this.bright.uniforms.n.value = night; this.pass(this.bright, this.b);
    for (const k of [1, 2.3]) { this.blur.uniforms.t.value = this.b.texture; this.blur.uniforms.d.value.set(k / this.b.width, 0); this.pass(this.blur, this.c); this.blur.uniforms.t.value = this.c.texture; this.blur.uniforms.d.value.set(0, k / this.b.height); this.pass(this.blur, this.b); }
    this.mix.uniforms.t.value = this.a.texture; this.mix.uniforms.g.value = this.b.texture; this.mix.uniforms.k.value = 0.5 + night * 0.35; this.pass(this.mix, null);
  }
}
export { LOOKS };
