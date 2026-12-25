// Eight desserts and the little cars they drive. Everything is built from
// rounded shapes; all acting is squash, stretch and lean.
import * as THREE from 'three';
import { Build, CAKE, GUMMY, SHINY, SUGAR, SYRUP, mixHex, type Mat } from './geo';
import { candy, env, SKY } from './candy';

export interface Look { body: string; trim: string; icing: string; hub: string; ui: string }
export const LOOKS: Look[] = [
  { body: '#ff9f43', trim: '#fff1d6', icing: '#c4561a', hub: '#ffcf6b', ui: '#ffcf6b' },
  { body: '#8f6bf0', trim: '#f3e8ff', icing: '#ff9ed0', hub: '#c9b2ff', ui: '#b794ff' },
  { body: '#e8203f', trim: '#2f2338', icing: '#ff8a1f', hub: '#ff5a3d', ui: '#ff4d4d' },
  { body: '#7cc4ff', trim: '#ffffff', icing: '#ffd3e6', hub: '#e6f4ff', ui: '#a9dcff' },
  { body: '#ff5fa2', trim: '#ffe0b0', icing: '#fff0f6', hub: '#ff9ac6', ui: '#ff7fb8' },
  { body: '#35c9a6', trim: '#fff6e8', icing: '#ff8fb0', hub: '#9af0d8', ui: '#6fe6c6' },
  { body: '#2f7bff', trim: '#ffe14d', icing: '#ffffff', hub: '#7fd0ff', ui: '#5aa8ff' },
  { body: '#6b3a26', trim: '#e9d9ff', icing: '#ff5d8f', hub: '#c98a5e', ui: '#d29a74' },
];
type B = Build;
const INK = '#2b1140';
const eyes = (b: B, y: number, z: number, gap: number, r: number, o: { lid?: string; angry?: boolean; lash?: boolean; sleepy?: boolean; tilt?: number } = {}) => {
  for (const s of [-1, 1]) {
    b.ball('#ffffff', [0.7, 0, 0.15], { p: [s * gap, y, z], s: [r, r * 1.15, r * 0.5] }, 14, 10);
    b.ball(INK, SHINY, { p: [s * gap * 0.94, y - r * 0.06, z + r * 0.32], s: [r * 0.6, r * 0.74, r * 0.3] }, 12, 8);
    b.ball('#ffffff', [0, 0, 1], { p: [s * gap * 0.94 + r * 0.2, y + r * 0.26, z + r * 0.6], s: r * 0.2 }, 6, 5);
    if (o.lid) b.ball(o.lid, SUGAR, { p: [s * gap, y + r * (o.sleepy ? 0.5 : 0.72), z - r * 0.02], s: [r * 1.12, r * (o.sleepy ? 0.8 : 0.62), r * 0.62] }, 12, 8);
    if (o.angry) b.box(INK, CAKE, [r * 1.7, r * 0.42, r * 0.4], r * 0.18, { p: [s * gap, y + r * 1.25, z + r * 0.2], r: [0, 0, s * 0.42] }, 1);
    if (o.lash) for (const k of [0, 1]) b.box(INK, CAKE, [r * 0.8, r * 0.2, r * 0.2], r * 0.09, { p: [s * (gap + r * 1.0), y + r * (0.55 + k * 0.4), z + r * 0.05], r: [0, 0, s * (0.45 + k * 0.3)] }, 1);
  }
};
const cheeks = (b: B, y: number, z: number, gap: number, c = '#ff7f9f') => { for (const s of [-1, 1]) b.ball(c, SUGAR, { p: [s * gap, y, z], s: [0.13, 0.09, 0.05] }, 10, 6); };
const smile = (b: B, y: number, z: number, w: number, c = INK) => b.tube(c, CAKE, [[-w, 0.03, 0], [-w * 0.5, -0.06, 0.025], [0, -0.085, 0.03], [w * 0.5, -0.06, 0.025], [w, 0.03, 0]], 0.03, 12, 5, { p: [0, y, z] });
const hands = (b: B, c: string, m: Mat = GUMMY) => { for (const s of [-1, 1]) b.ball(c, m, { p: [s * 0.52, 0.42, 0.56], s: [0.19, 0.17, 0.19] }, 12, 8); };

/** Driver shapes sit with their seat at y = 0 and look down +z. */
const DRIVERS: ((b: B, x: B) => void)[] = [
  (b, x) => { // 晃晃: custard pudding, caramel cap about to slide off
    b.lathe((_x, y) => mixHex('#ffb52e', '#ffe08a', y / 1.2), [0.85, 1, 0.2], [[0, 0], [0.86, 0], [0.92, 0.12], [0.7, 1.12], [0.62, 1.24], [0, 1.26]], {}, 28);
    const cap = new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), q = cap.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), y = q.getY(i); if (y < 0.35) q.setY(i, y - (0.35 - y) * (0.6 + 1.7 * Math.max(0, Math.sin(a * 5 + 0.6)))); } cap.computeVertexNormals();
    x.add(cap, (_a, y) => mixHex('#8a3208', '#d9731d', y + 0.4), [1, 0.7, 0.25], { p: [0, 1.13, 0], s: [0.71, 0.26, 0.71] }); x.ball('#fff3e6', SUGAR, { p: [0.03, 1.44, 0], s: [0.24, 0.16, 0.24] }, 12, 8); x.ball('#e8123c', [1, 0.9, 0.4], { p: [0.03, 1.64, 0], s: 0.15 }, 12, 9);
    eyes(b, 0.72, 0.74, 0.27, 0.17); cheeks(b, 0.52, 0.8, 0.46); smile(b, 0.5, 0.84, 0.1); hands(b, '#ffc65a');
  },
  (b, x) => { // 马卡: macaron with shades; the filling is the mouth
    const shell = (g: B, y: number, up: number) => { g.lathe(() => '#a981f7', [0.35, 0.5, 0.12], [[0, up * 0.5], [0.55, up * 0.45], [0.86, up * 0.22], [0.88, 0]], { p: [0, y, 0] }, 28); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; g.ball('#8f63e6', CAKE, { p: [Math.cos(a) * 0.84, y + up * -0.02, Math.sin(a) * 0.84], s: [0.11, 0.07, 0.11] }, 6, 5); } };
    shell(b, 0.52, -1); b.add(new THREE.CylinderGeometry(0.76, 0.76, 0.16, 24), '#ffd0ea', SUGAR, { p: [0, 0.6, 0] }); b.box('#ff5d8f', GUMMY, [0.26, 0.07, 0.3], 0.03, { p: [0.1, 0.64, 0.72] }, 1);
    shell(x, 0.74, 1); for (const s of [-1, 1]) { x.box('#1b0c2e', SHINY, [0.46, 0.27, 0.12], 0.055, { p: [s * 0.27, 0.98, 0.76], r: [-0.25, s * 0.22, s * -0.06] }, 2); x.box('#3fe0c0', [0, 0, 1], [0.2, 0.035, 0.03], 0.01, { p: [s * 0.27 - 0.06, 1.04, 0.83], r: [-0.25, s * 0.22, 0.5] }, 1); } x.box('#1b0c2e', SHINY, [0.24, 0.07, 0.08], 0.03, { p: [0, 1.03, 0.82] }, 1); hands(b, '#a981f7', SUGAR);
  },
  (b, x) => { // 呛呛: hard-candy chilli with a short fuse
    const prof: [number, number, number, number][] = [[0, 0, 0, 0.52], [0, 0.3, 0.03, 0.66], [0, 0.72, 0.03, 0.64], [0, 1.12, 0, 0.5], [0, 1.45, -0.08, 0.32], [0.02, 1.7, -0.26, 0.15], [0.03, 1.82, -0.46, 0.03]];
    const c = new THREE.CatmullRomCurve3(prof.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), N = 22, S = 22, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N, p = c.getPoint(t), u = t * (prof.length - 1), k = Math.min(prof.length - 2, Math.floor(u)), w = u - k, r = prof[k][3] * (1 - w) + prof[k + 1][3] * w; for (let j = 0; j <= S; j++) { const a = (j / S) * 6.283; pos.push(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r); if (i < N && j < S) { const q = i * (S + 1) + j; idx.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add(g, (_x, y) => mixHex('#ff5a1f', '#e00f2f', y / 1.0), [1, 0.9, 0.3]);
    b.torus('#3aa655', SUGAR, 0.5, 0.12, { p: [0, 0.06, 0], r: [Math.PI / 2, 0, 0] }, 8, 18); eyes(b, 0.86, 0.56, 0.23, 0.16, { angry: true }); b.box('#fff', SUGAR, [0.3, 0.1, 0.06], 0.03, { p: [0, 0.58, 0.68] }, 1); hands(b, '#ff3b30');
    for (const [px, s, col] of [[0, 1, '#ff7a1a'], [0, 0.62, '#ffd84d']] as const) x.lathe(col, [0, 1, 1.1], [[0, 0.95], [0.1, 0.62], [0.27, 0.28], [0.22, 0.04], [0, 0]], { p: [px, 1.72 + (1 - s) * 0.05, -0.3 + (1 - s) * 0.25], s }, 12);
  },
  (b) => { // 棉墩: a very calm, very big marshmallow
    b.box((_x, y) => mixHex('#ffc2dc', '#fffaf6', y * 1.1 + 0.6), [0.12, 0.9, 0.12], [1.85, 1.5, 1.6], 0.52, { p: [0, 0.76, -0.05] }, 5); eyes(b, 0.92, 0.7, 0.34, 0.15, { lid: '#fff0f4', sleepy: true }); cheeks(b, 0.72, 0.74, 0.56, '#ff9dbb'); b.box(INK, CAKE, [0.2, 0.045, 0.05], 0.02, { p: [0, 0.68, 0.76] }, 1); hands(b, '#fff3f3', SUGAR);
  },
  (b, x) => { // 圈圈: a doughnut you can see through
    x.torus('#f0ae5c', [0.12, 0.2, 0.05], 0.66, 0.36, { p: [0, 1, 0], r: [0, 0, 0] }, 14, 30); x.torus((px, py, z) => (z > -0.06 + 0.07 * Math.sin(Math.atan2(py, px) * 7) ? '#ff5fa2' : '#f0ae5c'), [0.95, 0.5, 0.2], 0.66, 0.375, { p: [0, 1, 0.02] }, 16, 44);
    for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.66 + (((i * 7) % 7) / 6 - 0.5) * 0.44, z = Math.sqrt(Math.max(0.01, 0.38 ** 2 - (r - 0.66) ** 2)); x.ball(['#fff6d0', '#3fe0c0', '#ffd23f', '#9a6bff'][i % 4], GUMMY, { p: [Math.cos(a) * r, 1 + Math.sin(a) * r, (i % 3 ? 1 : -1) * z + 0.02], s: [0.03, 0.085, 0.03], r: [0, 0, a * 3] }, 5, 4); }
    b.box('#f0ae5c', CAKE, [0.8, 0.3, 0.7], 0.14, { p: [0, 0.1, 0] }, 2); eyes(x, 1.66, 0.34, 0.2, 0.16); smile(x, 1.42, 0.4, 0.1); hands(b, '#ff7fb8');
  },
  (b, x) => { // 淋淋: soft serve who hates the heat
    b.lathe((px, y, z) => { const a = Math.atan2(z, px), u = Math.sin(a * 7 + y * 12), w = Math.sin(a * 7 - y * 12); return u > 0.82 || w > 0.82 ? '#b86a24' : '#f2b765'; }, CAKE, [[0, 0], [0.42, 0], [0.7, 0.62], [0.74, 0.7], [0.6, 0.72]], {}, 48);
    const n = 5; for (let i = 0; i < n; i++) { const r = 0.74 - i * 0.145; x.torus((_a, _b, z) => mixHex('#ff9dc0', '#ffe3ee', z * 2 + 0.5), [0.7, 0.9, 0.18], r * 0.52, r * 0.46, { p: [Math.sin(i * 1.7) * 0.03, 0.86 + i * 0.235, 0], r: [Math.PI / 2, 0.08, 0] }, 10, 22); } x.ball('#ffe3ee', [0.7, 0.9, 0.18], { p: [0.02, 1.98, 0], s: [0.09, 0.17, 0.09] }, 8, 8);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; x.ball('#ffa9c8', [0.8, 0.9, 0.18], { p: [Math.cos(a) * 0.71, 0.66 - (i % 3) * 0.05, Math.sin(a) * 0.71], s: [0.1, 0.19 + (i % 3) * 0.05, 0.1] }, 8, 8); }
    eyes(x, 1.06, 0.62, 0.23, 0.16, { lash: true }); cheeks(x, 0.88, 0.7, 0.42); smile(x, 0.86, 0.75, 0.08); for (const s of [-1, 1]) x.ball('#3fe0c0', GUMMY, { p: [0.36 + s * 0.16, 1.5, 0.22], s: [0.17, 0.12, 0.08], r: [0, 0, s * 0.4] }, 10, 7); x.ball('#fff', GUMMY, { p: [0.36, 1.5, 0.27], s: 0.075 }, 8, 6); hands(b, '#ffb9d2');
  },
  (b, x) => { // 噼啪: popping candy, the smallest and the loudest
    b.ball((_a, y) => mixHex('#1c5cff', '#55c8ff', y * 0.6 + 0.5), [0.95, 1, 0.5], { p: [0, 0.5, 0], s: [0.56, 0.54, 0.54] }, 18, 13); for (let i = 0; i < 15; i++) { const y = 1 - (i / 14) * 1.7, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)), d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > 0.45 && d.y < 0.7) continue; const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); b.lathe(i % 3 ? '#7fe0ff' : '#ffe14d', [1, 1, 0.9], [[0, 0.42], [0.1, 0.3], [0.17, 0]], { p: [d.x * 0.46, 0.5 + d.y * 0.44, d.z * 0.46], r: [e.x, e.y, e.z] }, 6); }
    eyes(b, 0.62, 0.48, 0.2, 0.17); b.ball(INK, CAKE, { p: [0, 0.34, 0.5], s: [0.19, 0.12, 0.07] }, 12, 8); b.ball('#ff5d8f', GUMMY, { p: [0, 0.29, 0.54], s: [0.1, 0.05, 0.04] }, 8, 6); hands(b, '#4fb4ff'); void x;
  },
  (b, x) => { // 阿拽: a chocolate bar with his chin up and a foil cape
    b.box('#4a2214', [0.7, 0.12, 0], [1.3, 1.5, 0.6], 0.13, { p: [0, 0.8, 0], r: [-0.14, 0, 0] }, 3); for (const sx of [-1, 1]) for (const sy of [0, 1, 2]) for (const sz of [-1, 1]) b.box('#6b3520', [0.85, 0.15, 0.03], [0.54, 0.4, 0.14], 0.06, { p: [sx * 0.305, 0.34 + sy * 0.46, sz * 0.3 - (sy - 1) * 0.065 + 0.0], r: [-0.14, 0, 0] }, 2);
    eyes(b, 1.02, 0.42, 0.26, 0.16, { lid: '#4a2214', sleepy: true }); b.box(INK, CAKE, [0.26, 0.05, 0.05], 0.02, { p: [0.06, 0.68, 0.48], r: [0, 0, 0.22] }, 1); hands(b, '#8a4a2c', SUGAR);
    const cape = new THREE.PlaneGeometry(1.7, 1.75, 12, 10), q = cape.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = 0.875 - q.getY(i); q.setXYZ(i, u * (0.72 + v * 0.34), -v, -v * 0.42 - 0.09 * Math.sin(u * 9) * (0.3 + v)); } cape.computeVertexNormals(); x.add(cape, (px, _y, z) => (Math.sin(px * 14 + z * 9) > 0.3 ? '#ffffff' : '#c9b8ff'), [1, 0.2, 0.25], { p: [0, 1.55, -0.42] }); x.torus('#ff5d8f', SHINY, 0.4, 0.09, { p: [0, 1.52, -0.05], r: [Math.PI / 2 - 0.15, 0, 0], s: [1.5, 1, 1] }, 7, 20);
  },
];
function chassis(b: B, l: Look, i: number) {
  const wide = i === 3 ? 1.12 : i === 6 ? 0.9 : 1;
  b.box(l.body, [0.95, 0.35, 0.12], [1.62 * wide, 0.44, 2.75], 0.21, { p: [0, 0.5, 0] }, 3); b.ball(l.body, [0.95, 0.35, 0.12], { p: [0, 0.55, 1.22], s: [0.74 * wide, 0.33, 0.66] }, 20, 12);
  for (const s of [-1, 1]) { b.ball(l.trim, [0.8, 0.3, 0.15], { p: [s * 0.9 * wide, 0.5, -0.05], s: [0.24, 0.26, 0.78] }, 14, 10); b.ball('#fff3c4', [0.6, 0.6, 2.6], { p: [s * 0.4, 0.62, 1.74], s: [0.15, 0.13, 0.08] }, 10, 7); b.ball('#ff2f55', [0.6, 0.6, 2.4], { p: [s * 0.55 * wide, 0.62, -1.36], s: [0.17, 0.09, 0.06] }, 10, 6);
    b.add(new THREE.CylinderGeometry(0.17, 0.21, 0.62, Build.q < 1 ? 8 : 14, 6), (x, y, z) => (Math.sin(y * 24 + Math.atan2(z, x)) > 0 ? '#8a4a22' : '#f3c078'), CAKE, { p: [s * 0.36, 0.62, -1.46], r: [-1.15, 0, 0] }); }
  b.torus(l.icing, [0.75, 0.5, 0.2], 0.66 * wide, 0.15, { p: [0, 0.74, -0.18], r: [Math.PI / 2, 0, 0], s: [1.04, 1.18, 1] }, 9, 26);
  // icing running over the nose
  for (let k = 0; k < 5; k++) b.ball(l.icing, [0.8, 0.5, 0.2], { p: [(k - 2) * 0.23 * wide, 0.66 + (k % 2) * 0.02 - Math.abs(k - 2) * 0.03, 0.94 + (k % 2) * 0.16], s: [0.14, 0.14, 0.34 + (k % 2) * 0.1] }, 9, 7);
  b.torus(INK, SHINY, 0.24, 0.05, { p: [0, 1.02, 0.5], r: [-0.6, 0, 0] }, 6, 16);
  if (i !== 7) { b.box(l.trim, [0.8, 0.3, 0.15], [1.7 * wide, 0.1, 0.42], 0.05, { p: [0, 1.22, -1.36], r: [0.2, 0, 0] }, 2); for (const s of [-1, 1]) { b.box(l.body, SYRUP, [0.1, 0.5, 0.26], 0.04, { p: [s * 0.55, 0.96, -1.3] }, 1); b.ball(l.icing, GUMMY, { p: [s * 0.86 * wide, 1.23, -1.36], s: [0.1, 0.17, 0.26] }, 9, 7); } }
}
function wheelGeo() { const b = new Build(); b.torus('#3a2030', [0.5, 0, 0], 0.31, 0.155, { r: [0, Math.PI / 2, 0], s: [1, 1, 1.15] }, 7, 16); b.ball('#ffffff', [0.9, 0.5, 0.4, 1], { s: [0.17, 0.31, 0.31] }, 10, 6); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; b.ball('#ffffff', [0.9, 0.4, 0.3], { p: [s * 0.15, Math.cos(a) * 0.18, Math.sin(a) * 0.18], s: [0.05, 0.075, 0.075] }, 5, 3); } return b.done(); }

const cache: { car: THREE.BufferGeometry; body: THREE.BufferGeometry; extra: THREE.BufferGeometry | null }[][] = [];
function parts(ch: number, lo: number) {
  cache[lo] ??= []; return (cache[lo][ch] ??= (() => { Build.q = lo ? 0.42 : 1; const c = new Build(), d = new Build(), x = new Build(); chassis(c, LOOKS[ch], ch); DRIVERS[ch](d, x); Build.q = 1; const e = x.done(); return { car: c.done(), body: d.done(), extra: e.index!.count ? e : null }; })());
}
export interface Pose { slip: number; steer: number; y: number; speed: number; drift: number; spin: number; cloud: boolean; boost: boolean; lap: number; pitch: number; happy: number; sad: number; dip: number }
/** One car with its driver. Feed it a pose every frame. */
export class KartView {
  root = new THREE.Group(); tilt = new THREE.Group(); private seat = new THREE.Group(); private car: THREE.Mesh; private body: THREE.Mesh; private extra: THREE.Mesh | null = null; private lo = 0;
  readonly tint = { uTint: { value: new THREE.Vector3(1, 1, 1) }, uGlow: { value: new THREE.Vector4(1, 0.8, 0.3, 0) }, uJig: { value: new THREE.Vector4(0, 0, 0, 0) }, uFade: { value: 1 } }; private still = { uFade: this.tint.uFade, uTint: this.tint.uTint, uGlow: this.tint.uGlow, uJig: { value: new THREE.Vector4(0, 0, 0, 0) } };
  private sx = 0; private vx = 0; private sz = 0; private vz = 0; private sq = 0; private vq = 0; private lean = 0; private roll = 0; private turn = 0; hit = 0; cheer = 0; private t = Math.random() * 9; wheels: THREE.Matrix4[] = [0, 1, 2, 3].map(() => new THREE.Matrix4()); private spinA = 0; private flick = 1; private melt = 0;
  constructor(public ch: number) {
    const p = parts(ch, 0), m = candy(['TINT', 'BOTH'], this.still), d = candy(['TINT', 'BOTH'], this.tint); this.car = new THREE.Mesh(p.car, m); this.body = new THREE.Mesh(p.body, d); if (p.extra) this.extra = new THREE.Mesh(p.extra, d);
    this.seat.position.set(0, 0.66, -0.18); const k = [1, 1.02, 1, 1.06, 1, 0.95, 0.98, 1][ch]; this.seat.scale.setScalar(k); this.seat.add(this.body); if (this.extra) this.seat.add(this.extra); this.tilt.add(this.car, this.seat); this.root.add(this.tilt); for (const x of [this.car, this.body, this.extra]) if (x) x.frustumCulled = false; this.root.scale.setScalar(1.08);
  }
  detail(lo: number) { if (lo === this.lo) return; this.lo = lo; const p = parts(this.ch, lo); this.car.geometry = p.car; this.body.geometry = p.body; if (this.extra) this.extra.geometry = p.extra!; }
  squash(v: number) { this.vq -= v; }
  update(p: Pose, dt: number) {
    this.t += dt; const t = this.t, soft = [1.9, 0.7, 0.7, 1.35, 0.6, 1.1, 0.8, 0.35][this.ch], stiff = this.ch === 3 ? 60 : this.ch === 0 ? 150 : 210, damp = this.ch === 3 ? 4.5 : this.ch === 0 ? 5 : 11;
    const f = (a: number, v: number, goal: number) => { v += ((goal - a) * stiff - v * damp) * dt; return [a + v * dt, v]; };
    [this.sx, this.vx] = f(this.sx, this.vx, (p.slip * 0.42 + p.steer * 0.12 * Math.min(1, p.speed / 12)) * soft * 0.42); [this.sz, this.vz] = f(this.sz, this.vz, (p.boost ? -0.17 : 0) * soft); [this.sq, this.vq] = f(this.sq, this.vq, 0);
    const wob = Math.sin(t * 9) * 0.012 * soft * Math.min(1, p.speed / 10); this.tint.uJig.value.set(this.sx + wob, this.sz, Math.max(-0.45, Math.min(0.4, this.sq + Math.sin(t * 2.6) * 0.012)), this.hit > 0 ? 0.03 * this.hit : 0);
    this.lean += (p.steer * 0.1 + p.slip * 0.13 - this.lean) * Math.min(1, dt * 9); this.roll += ((p.drift ? -p.drift * 0.07 : 0) - this.roll) * Math.min(1, dt * 10);
    this.hit = Math.max(0, this.hit - dt * 1.1); this.cheer = Math.max(0, this.cheer - dt * 0.8);
    this.tilt.rotation.set(p.pitch + (p.boost ? -0.05 : 0), 0, this.roll + this.lean * -0.35 + Math.sin(t * 31) * 0.004 * Math.min(1, p.speed / 25)); this.tilt.position.y = p.dip * -0.1 + Math.abs(Math.sin(t * 17)) * 0.012 * Math.min(1, p.speed / 20);
    this.seat.rotation.set(p.boost ? -0.16 : 0, 0, this.lean * 0.7); this.seat.position.y = 0.66 + (this.cheer > 0 ? Math.abs(Math.sin(this.cheer * 11)) * 0.28 : 0) + p.happy * Math.abs(Math.sin(t * 6)) * 0.35; this.seat.rotation.y = p.happy ? Math.sin(t * 3) * 0.4 : 0; this.seat.rotation.x += p.sad * 0.3;
    const e = this.extra; if (e) {
      e.position.set(0, 0, 0); e.rotation.set(0, 0, 0); e.scale.setScalar(1);
      if (this.ch === 0) { e.position.x = this.sx * 0.35; e.rotation.z = -this.sx * 0.35; }
      else if (this.ch === 1) { const o = Math.max(0, Math.sin(t * (p.boost ? 16 : 3.2))) * (p.boost || this.hit || p.happy ? 0.16 : 0.035); e.position.y = o; e.rotation.x = -o * 1.1; }
      else if (this.ch === 2) { this.flick += ((p.boost || this.hit || this.cheer ? 1.75 : 0.72) - this.flick) * Math.min(1, dt * 6); e.scale.set(1, 1, 1); const s = this.flick * (1 + 0.18 * Math.sin(t * 23) + 0.1 * Math.sin(t * 41)); e.scale.setScalar(s); e.position.set(0, 1.72 * (1 - s), -0.3 * (1 - s)); this.tint.uTint.value.set(1 + this.hit * 0.4, 1 - this.hit * 0.35, 1 - this.hit * 0.35); }
      else if (this.ch === 4) { this.spinA += dt * (this.cheer > 0 ? 13 : 0); if (!this.cheer) this.spinA *= 1 - Math.min(1, dt * 6); e.rotation.y = p.happy ? t * 5 : this.spinA; }
      else if (this.ch === 5) { this.melt += (Math.min(1, p.lap / 3) - this.melt) * Math.min(1, dt * 0.6); const m = p.happy ? 0 : this.melt; e.scale.set(1 + m * 0.14, 1 - m * 0.2, 1 + m * 0.14); e.position.y = m * 0.13; }
      else if (this.ch === 7) { e.position.set(0, 1.55, -0.42); e.rotation.x = -Math.min(1, p.speed / 34) * 0.85 + Math.sin(t * 13) * 0.07; e.translateY(-1.55); e.translateZ(0.42); }
    }
    this.turn -= p.speed * dt * 2.1; this.root.updateMatrixWorld(true); const o = new THREE.Object3D(), w = this.ch === 3 ? 1.02 : this.ch === 6 ? 0.86 : 0.92;
    [[-w, 0.94], [w, 0.94], [-w, -0.92], [w, -0.92]].forEach(([x, z], i) => { o.position.set(x, i < 2 ? 0.42 : 0.47, z); o.rotation.set(0, 0, 0); if (i < 2) o.rotation.y = -(p.steer * 0.42 - p.slip * 0.55); o.rotateX(-this.turn); o.scale.setScalar(i < 2 ? 0.92 : 1.05); o.updateMatrix(); this.wheels[i].multiplyMatrices(this.root.matrixWorld, o.matrix); if (this.tint.uFade.value < 0.35) this.wheels[i].makeScale(0, 0, 0); });
  }
  dispose() { (this.car.material as THREE.Material).dispose(); (this.body.material as THREE.Material).dispose(); }
}
/** Wheels and shadows of every car in two draw calls. */
export class Fleet {
  wheels: THREE.InstancedMesh; shadows: THREE.InstancedMesh; private o = new THREE.Object3D();
  constructor(n = 8) {
    this.wheels = new THREE.InstancedMesh(wheelGeo(), candy([]), n * 4); this.wheels.frustumCulled = false; this.wheels.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 12), 3);
    const g = new THREE.PlaneGeometry(1, 1, 4, 4); g.rotateX(-Math.PI / 2);
    this.shadows = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: env as never, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: `varying vec2 v;varying vec4 vS;uniform float uBend;uniform mat4 uShadowM;void main(){v=uv*2.-1.;vec4 p=instanceMatrix*vec4(position,1.);vS=uShadowM*vec4(p.xyz+vec3(0.,.5,0.),1.);vec2 d=p.xz-cameraPosition.xz;float q=dot(d,d);p.y-=uBend*q/(1.+q*4e-6);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `precision highp float;varying vec2 v;varying vec4 vS;uniform sampler2D uShadow;uniform float uShadowOn;${SKY}void main(){float c=smoothstep(1.,.25,length((v-vec2(-.42,0.))*vec2(2.1,1.25)));float l=smoothstep(1.,.3,length((v-vec2(.02,0.))*vec2(1.02,1.5)));if(uShadowOn>.5){vec3 s=vS.xyz/vS.w*.5+.5;l*=step(s.z-.001,texture2D(uShadow,s.xy).r);}float a=max(c*.62,l*.42);gl_FragColor=vec4(.20,.05,.30,a);}` }), n); this.shadows.frustumCulled = false; this.shadows.renderOrder = 1;
  }
  set(i: number, k: KartView, ground: THREE.Vector3, up: THREE.Vector3, height: number) {
    for (let j = 0; j < 4; j++) { this.wheels.setMatrixAt(i * 4 + j, k.wheels[j]); this.wheels.setColorAt(i * 4 + j, new THREE.Color(LOOKS[k.ch].hub)); }
    const o = this.o, s = Math.max(0.35, 1 - height * 0.12); o.position.copy(ground).addScaledVector(up, 0.06); o.position.x += 1.75 * s + height * 1.6; o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); o.scale.set(6.4 * s, 1, 3.5 * s); o.updateMatrix(); this.shadows.setMatrixAt(i, o.matrix);
  }
  flush() { this.wheels.instanceMatrix.needsUpdate = true; this.wheels.instanceColor!.needsUpdate = true; this.shadows.instanceMatrix.needsUpdate = true; }
}
