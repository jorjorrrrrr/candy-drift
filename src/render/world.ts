// Strawberry Cake Mountain, all of it made here out of numbers: no downloads.
import * as THREE from 'three';
import { main, plank, L, HALF, PLANK_HALF, PLANK_A, PLANK_B, PLANK_SIDE, PADS, RAMP, START_S, SUN, JAR_ROWS, JARS_PER_ROW, jarLat, type Road, type Frame } from '../sim/track';
import { rampLift } from '../sim/kin';
import { rng } from '../sim/race';
import { Build, CAKE, GUMMY, SHINY, SUGAR, SYRUP, mixHex, tinted, type Mat } from './geo';
import { SKY, candy, env } from './candy';
import { outline } from './candy-outline';

const CORE: [number, number] = [-18, 14], CORE_R = 44, CORE_TOP = 68;
const from = (s: number) => main.wrap(s + START_S);
/** Where the road sits on cake, and where it is a bridge. Counted from the line. */
const LAND_IN = 1330, LEAP = 812;
export const onBridge = (s: number) => { const f = main.wrap(s - START_S); return f > LEAP && f < LAND_IN; };

function ribbon(road: Road, s0: number, s1: number, stepS: number, lats: number[], place: (f: Frame, s: number, lat: number, i: number) => { p: number[]; n: number[]; c: number[]; m: Mat; r?: number[] }, flip = false) {
  const n = Math.max(1, Math.ceil((s1 - s0) / stepS)), pos: number[] = [], nor: number[] = [], col: number[] = [], mat: number[] = [], rd: number[] = [], idx: number[] = [], w = lats.length; let hasR = false;
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n, f = road.frame(s, {} as Frame);
    lats.forEach((lat, j) => { const v = place(f, s, lat, j); pos.push(...v.p); nor.push(...v.n); col.push(...v.c); mat.push(v.m[0], v.m[1], v.m[2], v.m[3] ?? 0); if (v.r) { hasR = true; rd.push(...v.r); } if (i < n && j < w - 1) { const a = i * w + j, b = a + 1, c = a + w, d = c + 1; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); } });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('mat', new THREE.Float32BufferAttribute(mat, 4)); if (hasR) g.setAttribute('road', new THREE.Float32BufferAttribute(rd, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere!.radius += 18;
  return g;
}
const hexv = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/** Things repeated many times; only those near and in front get drawn, and the far ones are cut more simply. */
class Crowd {
  near!: THREE.InstancedMesh; away!: THREE.InstancedMesh; private all: { m: THREE.Matrix4; x: number; z: number; y: number; r: number; c?: THREE.Color }[] = [];
  constructor(private readonly g: THREE.BufferGeometry, private readonly lo: THREE.BufferGeometry, private readonly mat: THREE.Material, private readonly far = 260, private readonly swap = 46) {}
  put(x: number, y: number, z: number, ry: number, s: number | [number, number, number], c?: string, tilt = 0) { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(tilt, ry, tilt * 0.4, 'YXZ'); if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s); o.updateMatrix(); this.all.push({ m: o.matrix.clone(), x, y, z, r: 14, c: c ? new THREE.Color(c) : undefined }); return this; }
  seal() { const mk = (g: THREE.BufferGeometry) => { const m = new THREE.InstancedMesh(g, this.mat, Math.max(1, this.all.length)); m.frustumCulled = false; if (this.all[0]?.c) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.all.length * 3), 3); return m; }; this.near = mk(this.g); this.away = mk(this.lo); this.show(null); return [this.near, this.away]; }
  show(cam: THREE.PerspectiveCamera | null, cap = 1) {
    const d = new THREE.Vector3(); if (cam) cam.getWorldDirection(d); let n = 0, k = 0; const f = this.far * cap, sw = this.swap * cap;
    for (const a of this.all) {
      let q = 0; if (cam) { const x = a.x - cam.position.x, z = a.z - cam.position.z; q = x * x + z * z; if (q > f * f) continue; const fw = x * d.x + z * d.z; if (fw < -a.r) continue; const sd = Math.abs(x * d.z - z * d.x); if (sd > fw * 1.55 + 26) continue; }
      if (q < sw * sw && cam) { this.near.setMatrixAt(n, a.m); if (a.c) this.near.setColorAt(n, a.c); n++; } else { this.away.setMatrixAt(k, a.m); if (a.c) this.away.setColorAt(k, a.c); k++; }
    }
    for (const [m, c] of [[this.near, n], [this.away, k]] as const) { m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}

export class World {
  scene = new THREE.Scene(); private crowds: Crowd[] = []; private stat = new THREE.Group(); private sky: THREE.Mesh; private sea: THREE.Mesh; private clouds!: THREE.Mesh;
  jars!: THREE.InstancedMesh; private jarBack!: THREE.InstancedMesh; private rnd = rng(20261225); private tick = 0; private jarBase: THREE.Matrix4[] = [];
  private spots: [number, number, number][] = []; private kerbs: THREE.Mesh[][] = [[], []];
  constructor() {
    for (let s = 0; s < L; s += 3) { const f = main.frame(s); this.spots.push([f.x, f.y, f.z]); } for (let s = 0; s < plank.length; s += 4) this.spots.push(plank.point(s, 0));
    this.scene.add(this.stat);
    this.roads(); this.cake(); this.props(); this.jarsAndPads();
    this.sea = this.makeSea(); this.sky = this.makeSky(); this.scene.add(this.sea, this.sky); this.makeClouds(); this.islands();
  }
  private clear(x: number, z: number, y: number, r: number) { for (const p of this.spots) if ((p[0] - x) ** 2 + (p[2] - z) ** 2 < r * r && y > p[1] - 24 && y < p[1] + 9) return false; return true; }

  private roads() {
    const road = candy(['ROAD']), slab = candy(['BOTH']), W = hexv('#ffd9a8'), chunk = L / 16;
    const surf = (f: Frame, s: number, lat: number) => { const h = rampLift(s); return { p: [f.x + f.rx * lat + f.ux * h, f.y + f.ry * lat + f.uy * h, f.z + f.rz * lat + f.uz * h], n: [f.ux, f.uy, f.uz], c: [1, 1, 1], m: SYRUP, r: [main.wrap(s - START_S), lat] }; };
    for (let i = 0; i < 16; i++) {
      const a = i * chunk, b = a + chunk; let cuts = [a, b]; const rs = RAMP.s, re = RAMP.s + RAMP.len;
      if (rs > a && rs < b) cuts = [a, rs, re - 0.02, b]; if (re > b && rs < b && rs > a) cuts = [a, rs, b]; else if (re > a && re < b && rs < a) cuts = [a, re - 0.02, b];
      for (let q = 0; q < cuts.length - 1; q++) { const g = ribbon(main, cuts[q] + (q && cuts[q] > re - 1 ? 0.04 : 0), cuts[q + 1], cuts[q + 1] - cuts[q] < 14 ? 0.9 : 1.6, [-HALF - 0.4, -6.75, -3.4, 0, 3.4, 6.75, HALF + 0.4], surf); this.stat.add(new THREE.Mesh(g, road)); }
    }
    { // the face of the ramp, striped like a warning
      const f = main.frame(RAMP.s + RAMP.len), b = new Build(), ry = Math.atan2(f.tx, f.tz);
      for (let i = 0; i < 9; i++) { const lat = -8 + i * 2; b.box(i % 2 ? '#fff3e0' : '#f2467a', GUMMY, [1.9, RAMP.rise + 1.2, 0.5], 0.2, { p: [f.x + f.rx * lat, f.y + f.ry * lat + 0.35, f.z + f.rz * lat], r: [0, ry, 0] }); }
      this.stat.add(new THREE.Mesh(b.done(), slab));
    }
    { // a mint arrow at the turn-off: this way, if you dare
      const b = new Build(), f = main.frame(PLANK_A - 7, {} as Frame), p = main.point(PLANK_A - 7, PLANK_SIDE * (HALF + 2.6), 0), ry = Math.atan2(-f.tx, -f.tz), at = (x: number, y: number): [number, number, number] => [p[0] + Math.cos(ry) * x, p[1] + y, p[2] - Math.sin(ry) * x], M: Mat = [0.8, 0.7, 1.8], sg = PLANK_SIDE;
      b.add(new THREE.CylinderGeometry(0.2, 0.24, 5, 8), '#fff6ea', CAKE, { p: at(0, 1.4) }); b.box('#2b1547', SHINY, [4.5, 2.7, 0.3], 0.14, { p: at(0, 4.4), r: [0, ry, 0] }, 2); b.box('#3fe0c0', M, [2.2, 0.6, 0.5], 0.2, { p: at(-0.4 * sg, 4.4), r: [0, ry, 0] }, 2); for (const u of [-1, 1]) b.box('#3fe0c0', M, [1.5, 0.6, 0.5], 0.2, { p: at(0.85 * sg, 4.4 + u * 0.42), r: [0, ry, -u * 0.8 * sg] }, 2);
      this.stat.add(new THREE.Mesh(b.done(), slab));
    }
    // piped icing along both edges, one long rope with a dollop every 2 units
    const kerbM = candy([]), pink = hexv('#ff8fb0'), cream = hexv('#fff1e0'), mint = hexv('#8ff0da');
    const rope = (rd: Road, side: number, off: number, a: number, b: number, rad: number, cols: number[][], skip?: (s: number) => boolean) => {
      for (const lod of [0, 1]) { const step = lod ? 1.085 : 0.5, n = Math.ceil((b - a) / step), RS = lod ? 3 : 6, pos: number[] = [], nor: number[] = [], col: number[] = [], mat: number[] = [], idx: number[] = [], f = {} as Frame;
      for (let i = 0; i <= n; i++) {
        const s = a + ((b - a) * i) / n, ph = (s / 2.17) % 1, r = rad * (0.62 + 0.52 * Math.sin(Math.PI * ph) ** 0.7), rs = -Math.cos(Math.PI * ph) * 0.45; rd.frame(s, f); const c = cols[Math.floor(s / 2.17) % cols.length], lift = rd === main ? rampLift(s) : 0;
        for (let j = 0; j <= RS; j++) {
          const t = Math.PI * (-0.15 + (1.3 * j) / RS), cx = Math.cos(t) * side, cy = Math.sin(t), o = off * side + cx * r, h = cy * r * 1.25 + lift;
          pos.push(f.x + f.rx * o + f.ux * h, f.y + f.ry * o + f.uy * h, f.z + f.rz * o + f.uz * h);
          const nx = f.rx * cx + f.ux * cy + f.tx * rs, ny = f.ry * cx + f.uy * cy + f.ty * rs, nz = f.rz * cx + f.uz * cy + f.tz * rs, l = Math.hypot(nx, ny, nz); nor.push(nx / l, ny / l, nz / l); col.push(c[0], c[1], c[2]); mat.push(0.6, 0.55, 0.42, 0);
          if (i < n && j < RS && !skip?.(s)) { const q = i * (RS + 1) + j; if (side > 0) idx.push(q, q + 1, q + RS + 1, q + 1, q + RS + 2, q + RS + 1); else idx.push(q, q + RS + 1, q + 1, q + 1, q + RS + 1, q + RS + 2); }
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('mat', new THREE.Float32BufferAttribute(mat, 4)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere!.radius += 18; const m = new THREE.Mesh(g, kerbM); m.visible = !!lod; this.stat.add(m); this.kerbs[lod].push(m); }
    };
    const gapIn = (s: number) => s > PLANK_A - 3 && s < PLANK_A + 15, gapOut = (s: number) => s > PLANK_B - 17 && s < PLANK_B + 1;
    for (let i = 0; i < 32; i++) { const h = chunk / 2; rope(main, 1, HALF + 0.35, i * h, (i + 1) * h, 0.66, [cream, pink]); rope(main, -1, HALF + 0.35, i * h, (i + 1) * h, 0.66, [cream, mint], PLANK_SIDE < 0 ? (s) => gapIn(s) || gapOut(s) : undefined); }
    // the bridge deck: a thick wafer
    const deck = (rd: Road, a: number, b: number, half: number, th: number, step = 3) => {
      const prof = [[half, 0], [half + 0.5, -0.1], [half + 0.5, -th], [0, -th - 0.5], [-half - 0.5, -th], [-half - 0.5, -0.1], [-half, 0]], ns = [[0.7, 0.7], [1, 0.2], [0.7, -0.7], [0, -1], [-0.7, -0.7], [-1, 0.2], [-0.7, 0.7]];
      this.stat.add(new THREE.Mesh(ribbon(rd, a, b, step, [0, 1, 2, 3, 4, 5, 6], (f, s, _l, j) => { const [o, h] = prof[j], [x, y] = ns[j], c = Math.floor(s / 1.6) % 2 ? W : [W[0] * 0.8, W[1] * 0.66, W[2] * 0.5]; const P0 = [f.x + f.rx * o + f.ux * h, f.y + f.ry * o + f.uy * h, f.z + f.rz * o + f.uz * h]; return { p: rd === plank ? tuck(P0, s) : P0, n: [f.rx * x + f.ux * y, f.ry * x + f.uy * y, f.rz * x + f.uz * y], c, m: CAKE }; }), slab)); };
    for (let s = LEAP; s < LAND_IN; s += 74) deck(main, from(s), from(s) + Math.min(74, LAND_IN - s), HALF + 0.6, 1.6);
    // where the plank overlaps the road it slips underneath, so no edge sticks up
    const tuck = (p: number[], s: number) => { const e = s < plank.length / 2 ? PLANK_A : PLANK_B, q = main.project(p[0], p[1], p[2], e + (s < plank.length / 2 ? s : s - plank.length), 14); if (Math.abs(q.lat) < HALF + 0.9 && Math.abs(q.s - e) < 40) { const g = main.point(q.s, q.lat); p[1] = Math.min(p[1], g[1] - 0.3 - (HALF + 0.9 - Math.abs(q.lat)) * 0.12); } return p; };
    // the wafer plank: a wafer grid, no icing, no mercy
    const wafer = ribbon(plank, 0, plank.length, 0.8, [-PLANK_HALF, -1.35, 0, 1.35, PLANK_HALF], (f, s, lat) => { const e = Math.floor(s / 1.6) % 2, c = hexv(e ? '#ffc98a' : '#eaa35c'); return { p: tuck([f.x + f.rx * lat, f.y + f.ry * lat + 0.03, f.z + f.rz * lat], s), n: [f.ux, f.uy, f.uz], c, m: [0.3, 0.2, 0.12] }; });
    this.stat.add(new THREE.Mesh(wafer, slab)); deck(plank, 0, plank.length, PLANK_HALF, 0.7, 1.6);
    { const b = new Build(); for (let s = 6; s < plank.length - 6; s += 6) for (const sd of [-1, 1]) { const p = plank.point(s, sd * (PLANK_HALF + 0.1), 0.25), y0 = p[1]; if (tuck([...p], s)[1] < y0 - 0.01) continue; b.ball(sd > 0 ? '#ff5d8f' : '#ffc233', [0.8, 0.8, 1.2], { p, s: 0.34 }, 10, 8); } this.stat.add(new THREE.Mesh(b.done(), kerbM)); }
  }

  private cake() {
    const wall = candy(['WALL', 'BOTH']), top = candy(['CREAM', 'BOTH']);
    // outer wall: a slice of shortcake, from the road down to the milk
    const rows = [0, 0.5, 1.4, 3, 6, 11, 18, 28, 60], a = LAND_IN, b = L + LEAP;
    for (let s = a; s < b; s += (b - a) / 14) {
      const e = s + (b - a) / 14;
      this.stat.add(new THREE.Mesh(ribbon(main, from(0) + s, from(0) + e, 2.4, rows, (f, q, d) => { const down = Math.min(d, f.y + 4), bulge = 8.9 + 0.5 * Math.sin(Math.min(1, d / 1.6) * Math.PI / 2) + down * 0.07 + Math.sin(q * 0.13) * Math.min(1, d / 6) * 0.7; return { p: [f.x + f.rx * bulge, f.y - down - 0.15, f.z + f.rz * bulge], n: [f.rx * 0.97, d < 1 ? 0.6 : 0.1, f.rz * 0.97], c: [main.wrap(q - START_S), 0, down], m: CAKE }; }, true), wall));
      // the top of each layer, spiralling in towards the middle
      const creamA = hexv('#ffe3d3'), creamB = hexv('#ffc4c9');
      this.stat.add(new THREE.Mesh(ribbon(main, from(0) + s, from(0) + e, 3.2, [0, 0.04, 0.12, 0.25, 0.42, 0.6, 0.8, 1], (f, q, t) => {
        const x0 = f.x - f.rx * 8.5, z0 = f.z - f.rz * 8.5, y0 = f.y - f.ry * 8.5 - 0.15, dx = CORE[0] - x0, dz = CORE[1] - z0, d = Math.hypot(dx, dz), w = Math.max(6, d - CORE_R + 4) * t;
        const hump = Math.sin(t * Math.PI) * (1.6 + 1.5 * Math.sin(q * 0.05) + 1.2 * Math.sin(q * 0.113 + 2)) + t * 2, c = creamA.map((v, i) => v + (creamB[i] - v) * (0.5 + 0.5 * Math.sin(q * 0.04 + t * 5)));
        return { p: [x0 + (dx / d) * w, y0 + hump, z0 + (dz / d) * w], n: [-dx / d * 0.18, 0.98, -dz / d * 0.18], c, m: [0.25, 0.3, 0.05] };
      }), top));
    }
    // the two cut faces where the spiral begins and ends
    for (const [s, drop, sign] of [[from(LAND_IN), 9, -1], [from(LEAP), 30, 1]] as const) {
      const f = main.frame(s), x0 = f.x + f.rx * 9.2, z0 = f.z + f.rz * 9.2, dx = CORE[0] - x0, dz = CORE[1] - z0, d = Math.hypot(dx, dz), n = [f.tx * sign, 0, f.tz * sign], N = 24, pos: number[] = [], nor: number[] = [], col: number[] = [], mat: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) for (let j = 0; j <= 4; j++) { const t = i / N, near = i < 6 ? i / 6 : 1, base = i < 6 ? 0 : (i - 6) / (N - 6); const lx = 9.2 - near * 17.7, px = f.x + f.rx * lx, pz = f.z + f.rz * lx, qx = CORE[0] - px, qz = CORE[1] - pz, q = Math.hypot(qx, qz), w = Math.max(6, q - CORE_R + 4) * base; pos.push(px + (qx / q) * w, f.y - 0.2 + Math.sin(base * Math.PI) * 1.6 * (i < 6 ? 0 : 1) + base * 2 - (drop * j) / 4, pz + (qz / q) * w); nor.push(...n); col.push(t * d, 0, (drop * j) / 4); mat.push(CAKE[0], CAKE[1], CAKE[2], 0); if (i < N && j < 4) { const k = i * 5 + j; idx.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('mat', new THREE.Float32BufferAttribute(mat, 4)); g.setIndex(idx); this.stat.add(new THREE.Mesh(g, wall));
    }
    { // the top layer
      const g = new THREE.CylinderGeometry(CORE_R, CORE_R + 1.5, CORE_TOP - 26, 72, 12, true), p = g.attributes.position, c = new Float32Array(p.count * 3), m = new Float32Array(p.count * 4), h = CORE_TOP - 26;
      for (let i = 0; i < p.count; i++) { const th = Math.atan2(p.getZ(i), p.getX(i)); c[i * 3] = (th + Math.PI) * CORE_R; c[i * 3 + 2] = h / 2 - p.getY(i); m[i * 4] = 0.08; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('mat', new THREE.BufferAttribute(m, 4)); g.deleteAttribute('uv'); const w = new THREE.Mesh(g, wall); w.position.set(CORE[0], CORE_TOP - h / 2, CORE[1]); this.stat.add(w);
      const b = new Build(), at = (x: number, y: number, z: number): [number, number, number] => [CORE[0] + x, CORE_TOP + y, CORE[1] + z];
      b.lathe('#ffeae0', SUGAR, [[0, 5], [10, 4.6], [26, 2], [CORE_R - 1, 1], [CORE_R + 0.6, -0.4], [CORE_R - 0.5, -1.2]], { p: at(0, 0, 0) }, 64);
      for (let i = 0; i < 26; i++) { const t = (i / 26) * Math.PI * 2; this.dollop(b, at(Math.cos(t) * (CORE_R - 3), 0.6, Math.sin(t) * (CORE_R - 3)), 3.1, i % 2 ? '#fff3e8' : '#ffb3c6'); }
      this.stat.add(new THREE.Mesh(b.done(), candy([])));
      const s = new Build(); this.strawberry(s, at(0, 4, 0), 17, true);
      for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2 + 0.3, x = Math.cos(t) * 29, z = Math.sin(t) * 29, c2 = ['#ff7da5', '#7fe0ff', '#ffd76a', '#b79bff'][i % 4]; s.add(new THREE.CylinderGeometry(1.25, 1.25, 15, 14, 12), (_x, y, _z) => (Math.sin(y * 1.5 + Math.atan2(_z, _x)) > 0.2 ? '#fff6ec' : c2), GUMMY, { p: at(x, 9, z) }); s.ball('#fff0b0', [0, 1, 6], { p: at(x, 18.6, z), s: [0.9, 1.9, 0.9] }, 12, 10); s.ball('#ffb347', [0, 1, 5], { p: at(x, 18, z), s: [1.2, 1.5, 1.2] }, 12, 10); }
      this.stat.add(new THREE.Mesh(s.done(), candy([])));
    }
  }
  private dollop(b: Build, p: [number, number, number], r: number, c: string) { b.add(new THREE.LatheGeometry([[0, 1.5], [0.12, 1.32], [0.34, 1.05], [0.42, 0.98], [0.64, 0.7], [0.72, 0.62], [0.96, 0.3], [1, 0.12], [0.9, -0.1]].map((q) => new THREE.Vector2(q[0], q[1])), Build.q < 1 ? 7 : 14), c, [0.5, 0.55, 0.3], { p, s: r }); }
  private strawberry(b: Build, p: [number, number, number], r: number, seeds = true) {
    const g = new THREE.SphereGeometry(1, r > 5 ? 40 : Build.q < 1 ? 9 : 18, r > 5 ? 30 : Build.q < 1 ? 7 : 13), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = y > 0 ? 1 - 0.10 * y : 1 - 0.02 * y; const w = 0.78 * (1 - 0.34 * Math.max(0, y) ** 1.4) * k; q.setXYZ(i, q.getX(i) * w * 1.08, y * 1.02 + 0.55, q.getZ(i) * w * 1.08); }
    g.computeVertexNormals(); b.add(g, (_x, y) => mixHex('#ffb0a0', '#f0153f', (y + 0.45) * 2.2), [0.85, 0.95, 0.22], { p, s: r });
    if (seeds) for (let i = 0; i < 80; i++) { const y = 0.95 - (i / 80) * 1.55, t = i * 2.399963, w = 0.78 * 1.08 * (1 - 0.34 * Math.max(0, y) ** 1.4) * (y > 0 ? 1 - 0.1 * y : 1 - 0.02 * y) * Math.sqrt(Math.max(0, 1 - y * y)); b.ball('#ffe08a', [0.6, 0.2, 0.3], { p: [p[0] + Math.cos(t) * w * r, p[1] + (y * 1.02 + 0.55) * r, p[2] + Math.sin(t) * w * r], s: [r * 0.03, r * 0.045, r * 0.03] }, 5, 3); }
  }

  private props() {
    const R = this.rnd, M = candy([]), SW = candy(['SWAY']), PS = candy(['SWAY', 'PAINT']), PM = candy(['PAINT']); const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
    const mk = (f: (b: Build) => void, mat: THREE.Material = M, far = 240, swap = 46) => { const b = new Build(), q = new Build(); f(b); Build.q = 0.42; f(q); Build.q = 1; const c = new Crowd(b.done(), q.done(), mat, far, swap); this.crowds.push(c); return c; };
    const lolly = (a: string, b: string) => mk((g) => { void b; g.add(new THREE.CylinderGeometry(0.22, 0.26, 8, 8), '#fff6ea', SUGAR, { p: [0, 4, 0] }); g.ball(a, [0.95, 0.9, 0.55, 2], { p: [0, 9.6, 0], r: [Math.PI / 2, 0, 0], s: [2.9, 0.62, 2.9] }, 30, 9); g.torus('#fff6ea', [0.8, 0.6, 0.4], 2.82, 0.24, { p: [0, 9.6, 0] }, 6, 32); }, PS);
    const lol = [lolly('#ff3d78', '#fff1e6'), lolly('#35cfc0', '#fff6d8'), lolly('#9a6bff', '#ffd1ec'), lolly('#ff8a3d', '#fff0c2')];
    const fluff = (a: string, c2: string) => mk((g) => { // cotton candy trees, glowing when the sun is behind them
      g.add(new THREE.CylinderGeometry(0.24, 0.3, 5, 8), '#fff6ea', SUGAR, { p: [0, 2.5, 0] });
      for (const [x, y, z, r] of [[0, 6.6, 0, 2.7], [1.7, 5.8, 0.5, 1.7], [-1.6, 5.9, 0.7, 1.8], [0.2, 5.7, -1.7, 1.7], [0.3, 8.7, 0.1, 1.75], [-0.4, 5.6, 1.7, 1.6]]) { const s = new THREE.SphereGeometry(1, Build.q < 1 ? 7 : 16, Build.q < 1 ? 5 : 11), q = s.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 + 0.05 * Math.sin(q.getX(i) * 6 + y) * Math.cos(q.getY(i) * 6 + z); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } g.add(s, (_a, yy) => mixHex(c2, a, yy * 0.5 + 0.5), [0.05, 1.2, 0.12], { p: [x, y, z], s: r }); }
    }, SW);
    const trees = [fluff('#ffc4dd', '#ff86b7'), fluff('#c9e6ff', '#92b8ff'), fluff('#fff0c9', '#ffc98a')];
    const cane = mk((g) => { const pts: [number, number, number][] = [[0, 0, 0], [0, 4, 0], [0, 7.6, 0], [0.6, 9.4, 0], [2, 10.1, 0], [3.4, 9.3, 0], [3.8, 7.8, 0]]; const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), Build.q < 1 ? 30 : 60, 0.56, Build.q < 1 ? 5 : 9), n = t.attributes.position.count, uv = t.attributes.uv; let i = 0; g.add(t, () => { const u = uv.getX(i), v = uv.getY(i); i = (i + 1) % n; return Math.sin(u * 62 + v * 6.283) > 0 ? '#f2305f' : '#fff6ee'; }, [0.95, 0.5, 0.5]); });
    const berry = mk((g) => { this.dollop(g, [0, 0, 0], 1.9, '#fff3e8'); this.strawberry(g, [0, 1.7, 0], 1.7, false); for (let i = 0; i < 5; i++) { const t = i * 1.257; g.ball('#59c36a', [0.4, 0.6, 0.1], { p: [Math.cos(t) * 0.75, 1.75, Math.sin(t) * 0.75], s: [0.62, 0.12, 0.3], r: [0, -t, 0] }, 8, 6); } });
    const maca = mk((g) => { [['#ffb0c8', '#ff7fa6'], ['#bdf0d2', '#6fd6a4'], ['#e2cbff', '#b28cf5']].forEach(([a, c], i) => { const y = 0.95 + i * 1.95; for (const s of [-1, 1]) { g.ball(a, [0.3, 0.45, 0.08], { p: [0, y + s * 0.48, 0], s: [2 - i * 0.12, 0.62, 2 - i * 0.12] }, 24, 10); g.torus(c, CAKE, 1.86 - i * 0.12, 0.16, { p: [0, y + s * 0.26, 0], r: [Math.PI / 2, 0, 0] }, 6, 28); } g.add(new THREE.CylinderGeometry(1.78 - i * 0.12, 1.78 - i * 0.12, 0.44, 24), '#fff6ea', SUGAR, { p: [0, y, 0] }); }); });
    const cup = mk((g) => { g.lathe((x, _y, z) => (Math.sin(Math.atan2(z, x) * 18) > 0 ? '#f2467a' : '#ff8bab'), [0.3, 0.3, 0.05], [[0, 0], [1.6, 0], [2.3, 2.6], [2.0, 2.7]], {}, 54); g.lathe('#fff3e8', [0.45, 0.6, 0.2], [[2.5, 2.4], [2.7, 3.1], [2, 3.7], [2.1, 4.2], [1.3, 4.9], [1.3, 5.2], [0.5, 6], [0, 6.4]], {}, 22); g.ball('#e8123c', [1, 0.8, 0.5], { p: [0, 6.7, 0], s: 0.75 }, 16, 12); if (Build.q === 1) for (let i = 0; i < 26; i++) { const t = i * 2.4, y = 3 + (i % 9) * 0.32, r = 2.62 - (y - 3) * 0.72; g.ball(['#3fe0c0', '#ffd23f', '#9a6bff', '#ff5d8f'][i % 4], GUMMY, { p: [Math.cos(t) * r, y, Math.sin(t) * r], s: [0.09, 0.22, 0.09], r: [t, t, 0] }, 5, 3); } });
    const drop = mk((g) => { g.lathe('#ffffff', tinted([0.7, 1, 1.5]), [[0, 1.25], [0.62, 1.1], [0.86, 0.1]], {}, 11); }, M, 230, 34);
    const roll = mk((g) => { g.add(new THREE.CylinderGeometry(1, 1, 9, Build.q < 1 ? 8 : 18, Build.q < 1 ? 8 : 24), (x, y, z) => (Math.sin(y * 3.2 + Math.atan2(z, x)) > 0.25 ? '#8a4a22' : '#f3c078'), CAKE, { p: [0, 4.2, 0] }); g.add(new THREE.CylinderGeometry(0.72, 0.72, 0.3, 16), '#fff3e8', SUGAR, { p: [0, 8.65, 0] }); });
    const ring = mk((g) => { g.torus('#f3b76a', [0.1, 0.1, 0.3, 5.1], 2.1, 1.02, {}, 14, 34); if (Build.q === 1) for (let i = 0; i < 30; i++) { const t = i * 2.4, r = 2.1 + ((i * 7) % 5 - 2) * 0.24; g.ball(['#fff6d0', '#3fe0c0', '#ffd23f', '#9a6bff'][i % 4], GUMMY, { p: [Math.cos(t) * r, Math.sin(t) * r, 1.02 - Math.abs(r - 2.1) * 0.35], s: [0.07, 0.2, 0.07], r: [0, 0, t * 3] }, 6, 4); } }, PM);
    const gum = mk((g) => { g.lathe('#ffffff', tinted([0.8, 1.2, 0.5]), [[0, 1.6], [0.9, 1.5], [1.3, 0.8], [1.45, 0], [0, 0]], {}, 16); }, M, 200);
    // lamps on both kerbs: a beat you can feel as you speed up
    for (let s = 0; s < L; s += 13.5) { const f = main.frame(s, {} as Frame); if (s > RAMP.s - 1 && s < RAMP.s + RAMP.len + 1) continue; for (const sd of [-1, 1]) { if (sd === PLANK_SIDE && ((s > PLANK_A - 6 && s < PLANK_A + 18) || (s > PLANK_B - 20 && s < PLANK_B + 4))) continue; const lat = sd * (HALF + 1.55); drop.put(f.x + f.rx * lat, f.y + f.ry * lat - 0.1, f.z + f.rz * lat, 0, 0.72, Math.floor(s / 40) % 2 ? '#ff4d8d' : '#3fe0c0'); } }
    // plant the inside of every layer; nothing may stand where a car can go
    for (let s = LAND_IN; s < L + LEAP - 12; s += 3.1) {
      const f = main.frame(from(s), {} as Frame), x0 = f.x - f.rx * 8.5, z0 = f.z - f.rz * 8.5, d = Math.hypot(CORE[0] - x0, CORE[1] - z0), dx = (CORE[0] - x0) / d, dz = (CORE[1] - z0) / d, y0 = f.y - f.ry * 8.5 - 0.15;
      const w = Math.max(6, d - CORE_R + 4), spot = (o: number) => { const t = o / w; return [x0 + dx * o, y0 + Math.sin(t * Math.PI) * (1.6 + 1.5 * Math.sin(from(s) * 0.05) + 1.2 * Math.sin(from(s) * 0.113 + 2)) + t * 2 - 0.25, z0 + dz * o]; };
      const o = 4 + R() * R() * Math.min(46, w - 8), p = spot(o); if (!this.clear(p[0], p[2], p[1], 12.2)) continue;
      const k = R(), z = 0.8 + R() * 0.5;
      if (k < 0.24) pick(trees).put(p[0], p[1], p[2], R() * 6, z * (o > 14 ? 1.5 : 1)); else if (k < 0.42) pick(lol).put(p[0], p[1], p[2], Math.atan2(f.x - p[0], f.z - p[2]) + (R() - 0.5), z); else if (k < 0.52) berry.put(p[0], p[1], p[2], R() * 6, 0.9 + R() * 0.9); else if (k < 0.6) maca.put(p[0], p[1], p[2], R() * 6, 0.8 + R() * 0.5); else if (k < 0.68) cup.put(p[0], p[1], p[2], R() * 6, 0.8 + R() * 0.7); else if (k < 0.75) cane.put(p[0], p[1], p[2], R() * 6, 0.8 + R() * 0.4); else if (k < 0.8) roll.put(p[0], p[1] - 0.5, p[2], 0, 0.8 + R() * 0.4, undefined, 0.12); else if (k < 0.85) ring.put(p[0], p[1] + 2, p[2], Math.atan2(f.x - p[0], f.z - p[2]), 0.9 + R() * 0.5); else for (let i = 0; i < 3; i++) gum.put(p[0] + R() * 4 - 2, p[1], p[2] + R() * 4 - 2, 0, 0.5 + R() * 0.7, pick(['#ff5d8f', '#3fe0c0', '#ffa63d', '#9a6bff', '#8fd94a']));
    }
    // giants standing in the milk outside, and pillars under the bridge
    for (let s = LAND_IN + 6; s < L + 420; s += 27) { const f = main.frame(from(s), {} as Frame), o = 16 + R() * 26 + f.y * 0.12, x = f.x + f.rx * o, z = f.z + f.rz * o; if (!this.clear(x, z, f.y, 15)) continue; const k = R(); if (k < 0.45) pick(lol).put(x, -2, z, Math.atan2(-f.rx, -f.rz) + (R() - 0.5), 1.3 + f.y / 11 + R() * 0.5); else if (k < 0.75) cane.put(x, -2, z, R() * 6, 1.5 + f.y / 9); else cup.put(x, -2, z, R() * 6, 2 + f.y / 12); }
    const pil = mk((g) => { g.add(new THREE.CylinderGeometry(1, 1, 1, Build.q < 1 ? 7 : 12, 20), (x, y, z) => (Math.sin(y * 26 + Math.atan2(z, x)) > 0 ? '#f2305f' : '#fff6ee'), [0.9, 0.45, 0.35], { p: [0, -0.5, 0] }); }, M, 400);
    for (let s = LEAP + 26; s < LAND_IN - 20; s += 31) { const f = main.frame(from(s), {} as Frame); for (const o of [-6, 6]) { const x = f.x + f.rx * o, z = f.z + f.rz * o, y = f.y + f.ry * o; let floor = -3; for (const p of this.spots) if ((p[0] - x) ** 2 + (p[2] - z) ** 2 < 170 && p[1] < y - 5) floor = -99; if (floor < -50) continue; pil.put(x, y - 1.5, z, 0, [1.15, y + 4, 1.15]); } }
    // arches over the road, hung with lamps
    const arch = new Build(); for (const at of [230, 420, 600, 905, 1180, 1450, 1600, 1850]) { const f = main.frame(from(at), {} as Frame), ry = Math.atan2(f.tx, f.tz), R0 = 10.4, pts: [number, number, number][] = []; for (let i = 0; i <= 16; i++) { const t = Math.PI * (i / 16); pts.push([Math.cos(t) * R0, Math.sin(t) * 9.4 - 1, 0]); } const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 72, 0.72, 9), uv = t.attributes.uv, n = uv.count; let i = 0; const col = at % 100 === 50 ? '#35cfc0' : '#f2305f'; arch.add(t, () => { const c = Math.sin(uv.getX(i) * 88 + uv.getY(i) * 6.283) > 0 ? col : '#fff6ee'; i = (i + 1) % n; return c; }, [0.95, 0.5, 0.6], { p: [f.x, f.y, f.z], r: [0, ry, 0] }); for (let j = 1; j < 12; j++) { const a = Math.PI * (j / 12), x = Math.cos(a) * (R0 - 1.1), y = Math.sin(a) * 8.2 - 1; arch.ball(['#ffd76a', '#ff5d8f', '#3fe0c0'][j % 3], [0.6, 1, 2.6], { p: [f.x + f.rx * x * -1, f.y + y, f.z + f.rz * x * -1], s: 0.4 }, 10, 8); } }
    this.stat.add(new THREE.Mesh(arch.done(), M));
    { // the start gate is a doughnut you drive through
      const b = new Build(), f = main.frame(START_S, {} as Frame), ry = Math.atan2(f.tx, f.tz) + Math.PI, p: [number, number, number] = [f.x, f.y + 4.6, f.z], w = (x: number, y: number, z: number): [number, number, number] => [p[0] + Math.cos(ry) * x + Math.sin(ry) * z, p[1] + y, p[2] - Math.sin(ry) * x + Math.cos(ry) * z];
      const hoop = new Build(); hoop.torus('#f0ae5c', [0.1, 0.1, 0.12, 5.7], 12.2, 2.7, {}, 20, 64); const hm = new THREE.Mesh(hoop.done(), PM); hm.position.set(...p); hm.rotation.y = ry; this.stat.add(hm);
      for (let i = 0; i < 120; i++) { const a = i * 2.39996, d = (((i * 13) % 11) / 10 - 0.5) * 3.6, z = Math.sqrt(Math.max(0, 2.74 ** 2 - d * d)); b.ball(['#fff6d0', '#3fe0c0', '#ffd23f', '#9a6bff', '#ffffff'][i % 5], [0.8, 0.6, 1.1], { p: w(Math.cos(a) * (12.2 + d), Math.sin(a) * (12.2 + d), z), s: [0.16, 0.5, 0.16], r: [0, ry, a * 5] }, 6, 4); }
      // the line itself: cookie and cream squares
      for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) { const lat = -7.5 + i, c = main.point(START_S - 1.6 + j * 1.05, lat, 0.035); b.add(new THREE.BoxGeometry(1, 0.02, 1.05), (i + j) % 2 ? '#3b1d2e' : '#fffaf2', [0.7, 0, 0.35], { p: c, r: [0, ry, 0] }); }
      this.stat.add(new THREE.Mesh(b.done(), M));
    }
    for (const c of this.crowds) this.stat.add(...c.seal());
  }

  private jarsAndPads() {
    const b = new Build(); Build.q = 0.55;
    b.lathe('#54efd2', [0.95, 1.1, 0.7], [[0, 0.1], [0.62, 0.1], [0.82, 0.4], [0.86, 1.1], [0.74, 1.5], [0.5, 1.62], [0, 1.64]], {}, 20);
    b.lathe('#fff3e0', [0.6, 0.3, 0.4], [[0, 2.02], [0.5, 2], [0.62, 1.84], [0.6, 1.6], [0.4, 1.58]], {}, 18); b.ball('#ff5d8f', GUMMY, { p: [0, 2.14, 0], s: 0.2 }, 12, 8);
    for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2, r: [number, number, number] = [0, -t + Math.PI / 2, 0]; b.ball('#fff8ee', [0.6, 0.3, 0.9], { p: [Math.cos(t) * 0.84, 0.86, Math.sin(t) * 0.84], s: [0.3, 0.3, 0.09], r }, 12, 10); b.ball('#ff4d8d', [0.8, 0.5, 0.9], { p: [Math.cos(t) * 0.9, 0.86, Math.sin(t) * 0.9], s: [0.18, 0.18, 0.09], r }, 10, 8); }
    const hull = new Build(); hull.lathe('#fff', SYRUP, [[0, 0.05], [0.66, 0.08], [0.86, 0.4], [0.88, 1.1], [0.72, 1.55], [0.62, 1.8], [0.45, 2.05], [0, 2.2]], {}, 20); Build.q = 1; const g = b.done(), n = JAR_ROWS.length * JARS_PER_ROW; this.jars = new THREE.InstancedMesh(g, candy(['BOB']), n); this.jarBack = new THREE.InstancedMesh(hull.done(), outline(0.075, true), n); this.jars.frustumCulled = this.jarBack.frustumCulled = false;
    const o = new THREE.Object3D(); for (let r = 0; r < JAR_ROWS.length; r++) for (let j = 0; j < JARS_PER_ROW; j++) { const f = main.frame(JAR_ROWS[r], {} as Frame), p = main.point(JAR_ROWS[r], jarLat(j), 0.35); o.position.set(...p); o.rotation.set(0, Math.atan2(f.tx, f.tz), 0); o.scale.setScalar(0.92); o.updateMatrix(); this.jarBase.push(o.matrix.clone()); }
    this.setJars(() => 1); this.scene.add(this.jars, this.jarBack);
    for (const p of PADS) {
      const geo = ribbon(main, p.s, p.s + p.len, 0.7, [-1, -0.5, 0, 0.5, 1], (f, s, t) => { const lat = p.lat + t * p.half, h = 0.05 + 0.05 * (1 - t * t); return { p: [f.x + f.rx * lat + f.ux * h, f.y + f.ry * lat + f.uy * h, f.z + f.rz * lat + f.uz * h], n: [f.ux, f.uy, f.uz], c: [(s - p.s) / p.len, t, 0], m: SYRUP }; });
      const m = new THREE.ShaderMaterial({ uniforms: env as never, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: `attribute vec3 color;varying vec2 v;varying vec3 w;uniform float uBend;void main(){v=color.xy;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec2 d=p.xz-cameraPosition.xz;float q=dot(d,d);p.y-=uBend*q/(1.+q*4e-6);gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `precision highp float;varying vec2 v;varying vec3 w;${SKY}void main(){float e=1.-smoothstep(.78,1.,abs(v.y)+.12*sin(v.x*22.));float en=smoothstep(0.,.05,v.x)*smoothstep(1.,.95,v.x);float ch=fract(v.x*4.-abs(v.y)*.55-uTime*2.6);float a=smoothstep(.0,.12,ch)*smoothstep(.5,.38,ch);vec3 c=mix(vec3(1.,.42,.02),vec3(1.,.93,.5),a);float rim=smoothstep(.55,.8,abs(v.y));c=mix(c,vec3(.35,.06,.32),rim*.75);c*=1.15+.25*uNight;gl_FragColor=vec4(tone(c*1.35),e*en*.97);}` });
      this.scene.add(new THREE.Mesh(geo, m));
    }
  }
  /** 1 = standing there, 0 = just smashed, in between = growing back. */
setJars(size: (i: number) => number, eye?: THREE.Vector3) {
    const m = new THREE.Matrix4(), s = new THREE.Matrix4(); let n = 0; for (let i = 0; i < this.jarBase.length; i++) { const e = this.jarBase[i].elements; if (eye && (e[12] - eye.x) ** 2 + (e[14] - eye.z) ** 2 > 32000) continue; const k = size(i); if (k <= 0) continue; m.copy(this.jarBase[i]).multiply(s.makeScale(k, k, k)); this.jars.setMatrixAt(n, m); this.jarBack.setMatrixAt(n++, m); }
    for (const j of [this.jars, this.jarBack]) { j.count = n; j.visible = n > 0; j.instanceMatrix.needsUpdate = true; }
  }

  private makeSea() {
    const g = new THREE.RingGeometry(1, 900, 72, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), k = (r / 900) ** 1.6 * 900 / Math.max(r, 1e-6); p.setXYZ(i, x * k, 0, -y * k); }
    const m = new THREE.ShaderMaterial({ uniforms: env as never, vertexShader: `varying vec3 w;varying vec4 vS;uniform float uBend;uniform mat4 uShadowM;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vS=uShadowM*vec4(w+vec3(0.,.4,0.),1.);vec2 d=p.xz-cameraPosition.xz;float q=dot(d,d);p.y-=uBend*q/(1.+q*4e-6);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `precision highp float;varying vec3 w;varying vec4 vS;uniform sampler2D uShadow;uniform float uShadowOn;${SKY}
      void main(){vec3 E=normalize(cameraPosition-w);float dist=length(cameraPosition-w);vec2 p=w.xz;float t=uTime;
      float a=noise(p*.09+t*.22),b=noise(p*.21-vec2(t*.3,t*.17)),c=noise(p*.62+vec2(t*.5,-t*.4));float dm=smoothstep(420.,30.,dist);
      vec3 N=normalize(vec3((a-.5)*.42+(b-.5)*.34+(c-.5)*.24*dm,1.,(noise(p*.1+7.-t*.2)-.5)*.42+(noise(p*.23+t*.26)-.5)*.34));
      float sh=1.;if(uShadowOn>.5){vec3 s=vS.xyz/vS.w*.5+.5;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.)sh=step(s.z-.0012,texture2D(uShadow,s.xy).r);}
      vec3 base=mix(uSea,uSea*1.18+.03,smoothstep(.35,.85,a*.6+b*.4));vec3 col=base*(uAmb*.62+uSunCol*.36*(.35+.65*sh));
      float fr=pow(1.-max(dot(N,E),0.),4.);vec3 R=reflect(-E,N);R.y=abs(R.y);col=mix(col,skyBase(R),.10+.72*fr);
      float g=pow(max(dot(R,uSun),0.),220.);col+=uSunCol*g*2.6*sh;col+=uSunCol*pow(max(dot(R,uSun),0.),18.)*.22*sh;
      float fo=smoothstep(.70,.74,noise(p*.33+vec2(t*.12,0.))*.6+c*.4)*dm*dm*.16;col=mix(col,vec3(1.,.93,.92)*(uAmb*.6+uSunCol*.4*sh+.1),fo);
      float f=1.-exp(-pow(dist*uFog*1.15,1.5));vec3 vd=-E;col=mix(col,skyBase(normalize(vec3(vd.x,.02,vd.z))),f);gl_FragColor=vec4(tone(col),1.);}` });
    const s = new THREE.Mesh(g, m); s.frustumCulled = false; return s;
  }
  private makeSky() {
    const m = new THREE.ShaderMaterial({ uniforms: env as never, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `precision highp float;varying vec3 d;${SKY}
      float fbm(vec2 p){mat2 m=mat2(.80,.60,-.60,.80);p=m*p;float a=noise(p)*.5;p=m*m*p*2.03+3.;a+=noise(p)*.29;p=m*p*2.1+7.;return a+noise(p)*.21;}
      void main(){vec3 v=normalize(d);vec3 c=skyBase(v);float s=dot(v,uSun);
      // sun, later a biscuit moon with a bite out of it
      vec3 rt=normalize(cross(uSun,vec3(0.,1.,0.))),up=cross(rt,uSun);vec2 q=vec2(dot(v,rt),dot(v,up))/.075;float r=length(q);if(s>0.){float dk=smoothstep(1.,.93,r);
       vec3 sunc=mix(vec3(1.5,1.25,.8),vec3(1.7,.95,.5),smoothstep(0.,.25,uNight));float bite=smoothstep(.40,.46,length(q-vec2(.86,.62)))*smoothstep(.26,.31,length(q-vec2(.42,.95)));float cr=noise(q*4.+3.)*.25+noise(q*9.)*.12;
       vec3 mo=vec3(1.,.90,.72)*(1.02-cr);for(int i=0;i<5;i++){float a=float(i)*1.256+.5;float ch=smoothstep(.17,.12,length(q-vec2(cos(a),sin(a))*.52));mo=mix(mo,vec3(.62,.42,.5),ch*.7);}
       float n=smoothstep(.35,.95,uNight);c=mix(c,mix(sunc*1.6,mo*1.25,n),dk*mix(1.,bite,n));c+=uSunCol*.10*exp(-r*.55);}
      if(uNight>.3&&v.y>0.){vec2 g=vec2(atan(v.z,v.x)*26.,v.y*34.);vec2 id=floor(g),f=fract(g)-.5;float h=hash(id);vec2 o=vec2(hash(id+3.),hash(id+8.))-.5;float st=smoothstep(.10*h+.03,.0,length(f-o*.7))*step(.66,h)*(.55+.45*sin(uTime*2.4+h*60.));c+=vec3(1.,.93,1.)*st*1.5*(uNight-.3)*smoothstep(.02,.25,v.y);
       float mw=fbm(vec2(v.x*2.+v.y,v.z*2.-v.y*2.)*1.6);c+=vec3(.55,.2,.55)*pow(mw,3.)*.7*(uNight-.3);}
      if(v.y>.015){vec2 p=v.xz/(v.y+.13);float n=fbm(p*.85+uTime*.008);float w=smoothstep(.50,.82,n)*smoothstep(.015,.2,v.y)*.85*(1.-.75*smoothstep(.93,.995,s));float n2=fbm(p*.85+uSun.xz*.16+uTime*.008);vec3 cl=mix(uCloudDark,uCloud,clamp(.55+(n-n2)*3.2+pow(max(s,0.),3.)*.4,0.,1.));c=mix(c,cl*(1.+.7*pow(max(s,0.),8.)*(1.-uNight)),w);}
      gl_FragColor=vec4(tone(c),1.);}` });
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); s.frustumCulled = false; s.renderOrder = 5; return s;
  }
  private makeClouds() {
    // big soft heaps of cotton candy floating round the mountain, lit from behind
    const R = rng(77), b = new Build();
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * Math.PI * 2 + R() * 0.3, r = 300 + R() * 170, y = 26 + R() * 95, s = 15 + R() * 20, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      for (let j = 0; j < 7; j++) { const o = (j - 3) * 0.62, rr = s * (1 - Math.abs(o) * 0.3) * (0.7 + R() * 0.5), g = new THREE.SphereGeometry(1, 12, 8), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), yy = q.getY(k), z = q.getZ(k), w = 1 + 0.1 * Math.sin(x * 6 + j) * Math.sin(yy * 7 + i) + 0.06 * Math.sin(z * 11); q.setXYZ(k, x * w, Math.max(-0.42, yy) * w, z * w); } b.add(g, '#ffffff', [0, 1.1, 0.02], { p: [cx - Math.sin(a) * o * s * 1.3, y + R() * s * 0.3, cz + Math.cos(a) * o * s * 1.3], s: [rr, rr * 0.72, rr] }); }
    }
    const m = new THREE.ShaderMaterial({ uniforms: env as never, vertexShader: `varying vec3 vN,w;uniform float uBend;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vN=normalize(mat3(modelMatrix)*normal);vec2 d=p.xz-cameraPosition.xz;float q=dot(d,d);p.y-=uBend*.35*q/(1.+q*4e-6);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `precision highp float;varying vec3 vN,w;${SKY}void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-w);float nl=dot(N,uSun)*.5+.5;float fr=pow(1.-max(dot(N,E),0.),2.);float bk=pow(max(dot(-E,uSun),0.),3.);vec3 c=mix(uCloudDark,uCloud,smoothstep(.15,.95,nl*.7+N.y*.25+.1));c+=uSunCol*(fr*bk*.9+bk*.12);vec3 h=skyBase(normalize(vec3(-E.x,max(-E.y,0.)+.03,-E.z)));c=mix(c,h,.30+.45*smoothstep(.2,1.,fr)*(1.-bk));gl_FragColor=vec4(tone(c),1.);}` });
    this.clouds = new THREE.Mesh(b.done(), m); this.clouds.frustumCulled = false; this.scene.add(this.clouds);
  }
  private islands() {
    const b = new Build(), R = rng(5);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.35 + R() * 0.25, r = 330 + R() * 150, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 18 + R() * 22, k = i % 3;
      if (Math.cos(a - Math.PI) > 0.965) continue; // keep the sun's own patch of sea empty
      if (k === 0) { b.lathe('#f3c98a', CAKE, [[0, 0.1], [1.7, 0.12], [2, -0.2], [2, -1]], { p: [x, 0, z], s }, 20); b.lathe((_x, y) => (y > 0.95 ? '#fff6ee' : y > 0.5 ? '#ffc4d6' : '#ff8fb4'), [0.4, 0.6, 0.1], [[1.5, 0], [1.4, 0.5], [0.95, 0.7], [0.95, 1.05], [0.5, 1.25], [0.45, 1.6], [0, 2]], { p: [x, 0, z], s }, 22); b.ball('#e8123c', [1, 0.9, 0.6], { p: [x, 2.1 * s, z], s: s * 0.25 }, 14, 10); }
      else if (k === 1) { for (let j = 0; j < 3; j++) b.ball(['#c9b2ff', '#ffd0e2', '#bff0e0'][j], [0.4, 0.7, 0.1], { p: [x + (j - 1) * s * 0.85, s * (j === 1 ? 0.75 : 0.3), z], s: s * (j === 1 ? 0.95 : 0.7) }, 22, 14); b.ball('#e8123c', [1, 0.9, 0.6], { p: [x, 1.8 * s, z], s: s * 0.22 }, 12, 8); }
      else { b.lathe('#f0ae5c', CAKE, [[0, 1.1], [1.2, 1.1], [1.35, 0.9], [1.4, -0.4]], { p: [x, 0, z], s }, 24); b.lathe('#ff7fb0', [0.9, 0.5, 0.2], [[0, 1.24], [1.2, 1.2], [1.44, 0.9], [1.42, 0.55], [1.3, 0.6]], { p: [x, 0, z], s }, 24); b.torus('#fff3e8', SUGAR, 0.8, 0.2, { p: [x, 1.3 * s, z], r: [Math.PI / 2, 0, 0], s }, 8, 20); }
    }
    const m = new THREE.Mesh(b.done(), candy([])); m.frustumCulled = false; this.scene.add(m);
  }

  /** The sun never moves, so its long shadows are painted once and kept. */
  bakeShadows(gl: THREE.WebGLRenderer, size: number) {
    const cam = new THREE.OrthographicCamera(-250, 250, 135, -120, 1, 760), c = new THREE.Vector3(-42, 24, 42), s = new THREE.Vector3(...SUN).normalize();
    cam.position.copy(c).addScaledVector(s, 380); cam.lookAt(c); cam.updateMatrixWorld();
    const rt = new THREE.WebGLRenderTarget(size, size / 2, { depthTexture: new THREE.DepthTexture(size, size / 2, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
    for (const k of this.crowds) k.show(null);
    const only = new THREE.Scene(); only.overrideMaterial = m; only.add(this.stat); const old = gl.getRenderTarget(); gl.setRenderTarget(rt); gl.clear(); gl.render(only, cam); gl.setRenderTarget(old); this.scene.add(this.stat); m.dispose();
    env.uShadow.value = rt.depthTexture; env.uShadowOn.value = 1; env.uShadowM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  }
  update(cam: THREE.PerspectiveCamera, far = 1, force = false) {
    this.sea.position.set(cam.position.x, 0, cam.position.z);
    if (force || this.tick++ % 6 === 0) { for (const c of this.crowds) c.show(cam, far); this.kerbs[0].forEach((m, i) => { const b = m.geometry.boundingSphere!, near = cam.position.distanceTo(b.center) - b.radius + 18 < 26 * far; m.visible = near; this.kerbs[1][i].visible = !near; }); }
  }
}
