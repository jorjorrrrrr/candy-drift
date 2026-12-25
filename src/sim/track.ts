// Three courses. Only one is in use at a time; useTrack() swaps every exported
// value at once. Cars live in road coordinates: s = how far along, lat = how
// far right of the middle.
export type V3 = [number, number, number];

/** Strawberry Cake Mountain: winds up round a layer cake, swoops down over the milk sea. */
const CAKE: V3[] = [
  [-92, 5, 192], [-40, 5, 194], [20, 5, 194], [78, 5, 190],            // the shore road
  [128, 5.4, 170], [158, 6.5, 128],                                     // long left-hander
  [150, 8.5, 82], [170, 11, 38],                                        // esses along the shore
  [176, 13.5, -14], [146, 17, -62], [136, 20.5, -110],                  // up onto the first cake
  [92, 23.5, -143], [36, 24, -149], [-24, 24, -149],                    // THE START, straight at the sun
  [-80, 25.5, -140], [-124, 29, -98], [-122, 32.5, -42],                // first corner: a long left, made for drifting
  [-134, 34.5, 6], [-112, 37, 58], [-62, 39.5, 92], [-6, 42, 98],
  [46, 44.5, 88], [80, 47.5, 48], [82, 50.5, 0], [56, 54, -42],          // second layer
  [10, 57, -62], [-44, 58.5, -58],                                      // the summit, facing the sunset
  [-108, 57, -72], [-172, 51, -66], [-214, 44, -20],                    // leap off the cake
  [-204, 38, 36], [-168, 33, 74], [-178, 27, 120],                      // swooping bridge
  [-206, 21, 156], [-226, 15, 192], [-206, 9, 226], [-168, 6, 230], [-130, 5, 208],
];
/** Chocolate Factory: a figure of eight that leaps over itself, past belts and falling chocolate. */
const CHOCO: V3[] = [
  [170, 17, -150], [100, 16, -154], [40, 16, -152], [-20, 15.5, -138],  // the start, facing the sun
  [-70, 14.5, -96], [-102, 13.5, -38], [-128, 12, 24], [-146, 11, 88],  // down the long diagonal, under the bridge
  [-196, 11.5, 126], [-250, 14, 104], [-272, 17.5, 44], [-252, 21, -14],// the right-hand loop, climbing
  [-268, 24, -74], [-236, 27, -128], [-178, 29, -150], [-122, 30.5, -130],
  [-74, 31.5, -88], [-24, 32, -40], [26, 32, 4], [70, 31, 52],          // over the top
  [84, 29, 110], [120, 26, 158], [182, 23, 172], [236, 20.5, 138],      // the left-hand loop, behind the great fall
  [250, 19, 78], [222, 18.5, 22], [240, 18, -38], [234, 17.5, -102], [208, 17.2, -138],
];
/** Ice Cream Mountain: hairpins up the scoops, then a long slippery ride down past the soda springs. */
const SNOW: V3[] = [
  [120, 10, -172], [50, 10, -174], [-20, 10.5, -172], [-92, 12.5, -171],
  [-141, 15, -165], [-171, 19, -132], [-142, 22.5, -101], [-84, 26, -92], // first hairpin
  [-14, 29, -98], [48, 32.5, -93], [89, 35, -84], [112, 38, -51], [93, 41, -18],     // second hairpin, the other way
  [54, 43.5, -8], [-8, 46, -14], [-72, 48.5, -8], [-132, 51, -18],        // the leap at the sunset
  [-180, 53, 8], [-192, 54.5, 56], [-156, 54.5, 98], [-96, 52, 108],    // round the summit
  [-36, 46, 96], [24, 39.5, 110], [84, 33, 98], [144, 27, 110],         // the slippery ride
  [198, 20.5, 88], [226, 15.5, 34], [204, 12.5, -24], [216, 10.8, -84], [202, 10, -138], [166, 10, -168],
];
/** The wafer plank: shorter, narrow, and nothing stops you falling off. */
export const HALF = 8, PLANK_HALF = 3.1;

export interface Frame { x: number; y: number; z: number; tx: number; ty: number; tz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; k: number }

function catmull(p0: V3, p1: V3, p2: V3, p3: V3, t: number): V3 {
  // centripetal, so tight corners never loop
  const d = (a: V3, b: V3) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) || 1e-6;
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), u = t1 + (t2 - t1) * t;
  const mix = (a: V3, b: V3, ta: number, tb: number): V3 => { const w = (u - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]; };
  const A = mix(p0, p1, t0, t1), B = mix(p1, p2, t1, t2), C = mix(p2, p3, t2, t3);
  const m2 = (a: V3, b: V3, ta: number, tb: number) => mix(a, b, ta, tb);
  return m2(m2(A, B, t0, t2), m2(B, C, t1, t3), t1, t2);
}

export class Road {
  readonly n: number; readonly length: number; readonly step: number;
  private readonly d: Float32Array; // 13 numbers a sample
  constructor(points: V3[], readonly closed: boolean, spacing = 1, bankScale = 1) {
    const raw: V3[] = [], m = points.length, segs = closed ? m : m - 1;
    const at = (i: number): V3 => closed ? points[(i + m) % m] : i < 0 ? [2 * points[0][0] - points[1][0], 2 * points[0][1] - points[1][1], 2 * points[0][2] - points[1][2]] : i >= m ? [2 * points[m - 1][0] - points[m - 2][0], 2 * points[m - 1][1] - points[m - 2][1], 2 * points[m - 1][2] - points[m - 2][2]] : points[i];
    for (let i = 0; i < segs; i++) for (let j = 0; j < 40; j++) raw.push(catmull(at(i - 1), at(i), at(i + 1), at(i + 2), j / 40));
    if (!closed) raw.push(points[m - 1]);
    // even spacing
    const cum = [0], cnt = raw.length;
    for (let i = 1; i <= (closed ? cnt : cnt - 1); i++) { const a = raw[i - 1], b = raw[i % cnt]; cum.push(cum[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
    this.length = cum[cum.length - 1];
    this.n = Math.round(this.length / spacing); this.step = this.length / this.n;
    const count = closed ? this.n : this.n + 1, P: V3[] = [];
    let q = 0;
    for (let i = 0; i < count; i++) {
      const s = i * this.step;
      while (q < cum.length - 2 && cum[q + 1] < s) q++;
      const w = (s - cum[q]) / Math.max(1e-9, cum[q + 1] - cum[q]), a = raw[q % cnt], b = raw[(q + 1) % cnt];
      P.push([a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]);
    }
    if (closed) for (let pass = 0; pass < 2; pass++) { // soften the corners a touch
      const src = P.map((p) => [...p] as V3), R = 9;
      for (let i = 0; i < count; i++) for (let a = 0; a < 3; a++) { let sum = 0, w = 0; for (let j = -R; j <= R; j++) { const c = R + 1 - Math.abs(j); sum += src[(i + j + count) % count][a] * c; w += c; } P[i][a] = sum / w; }
    }
    const g = (i: number) => closed ? (i + count) % count : Math.max(0, Math.min(count - 1, i));
    const smooth = (src: number[], r: number) => src.map((_, i) => { let t = 0, w = 0; for (let j = -r; j <= r; j++) { const c = r + 1 - Math.abs(j); t += src[g(i + j)] * c; w += c; } return t / w; });
    const T: V3[] = P.map((_, i) => { const a = P[g(i - 1)], b = P[g(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; });
    let k = T.map((_, i) => { const a = T[g(i - 2)], b = T[g(i + 2)]; const h = Math.atan2(a[0] * b[2] - a[2] * b[0], a[0] * b[0] + a[2] * b[2]); return h / (4 * this.step); });
    k = smooth(k, 6);
    const bank = smooth(k.map((c) => Math.max(-0.2, Math.min(0.2, c * 6.5)) * bankScale), 14);
    this.d = new Float32Array(count * 13);
    for (let i = 0; i < count; i++) {
      const t = T[i], hl = Math.hypot(t[0], t[2]) || 1;
      // right = tangent x up, flat, then rolled into the corner
      let r: V3 = [-t[2] / hl, 0, t[0] / hl];
      const u0: V3 = [r[1] * t[2] - r[2] * t[1], r[2] * t[0] - r[0] * t[2], r[0] * t[1] - r[1] * t[0]];
      const c = Math.cos(bank[i]), sn = Math.sin(bank[i]);
      const rr: V3 = [r[0] * c - u0[0] * sn, r[1] * c - u0[1] * sn, r[2] * c - u0[2] * sn];
      const uu: V3 = [u0[0] * c + r[0] * sn, u0[1] * c + r[1] * sn, u0[2] * c + r[2] * sn];
      this.d.set([...P[i], ...t, ...rr, ...uu, k[i]], i * 13);
    }
  }
  wrap(s: number) { return this.closed ? ((s % this.length) + this.length) % this.length : Math.max(0, Math.min(this.length, s)); }
  frame(s: number, out: Frame = {} as Frame): Frame {
    const f = this.wrap(s) / this.step, i = Math.floor(f), w = f - i, c = this.d.length / 13;
    const a = (this.closed ? i % c : Math.min(i, c - 1)) * 13, b = (this.closed ? (i + 1) % c : Math.min(i + 1, c - 1)) * 13, d = this.d, m = (j: number) => d[a + j] + (d[b + j] - d[a + j]) * w;
    out.x = m(0); out.y = m(1); out.z = m(2); out.tx = m(3); out.ty = m(4); out.tz = m(5); out.rx = m(6); out.ry = m(7); out.rz = m(8); out.ux = m(9); out.uy = m(10); out.uz = m(11); out.k = m(12);
    return out;
  }
  curve(s: number) { const f = this.wrap(s) / this.step, c = this.d.length / 13; return this.d[(this.closed ? Math.round(f) % c : Math.min(Math.round(f), c - 1)) * 13 + 12]; }
  point(s: number, lat: number, h = 0): V3 { const f = this.frame(s); return [f.x + f.rx * lat + f.ux * h, f.y + f.ry * lat + f.uy * h, f.z + f.rz * lat + f.uz * h]; }
  /** The nearest place on the road to a point, searched round a guess. */
  project(x: number, y: number, z: number, near: number, reach: number) {
    let best = 0, bd = 1e9;
    for (let o = -reach; o <= reach; o += this.step) { const f = this.frame(near + o); const dd = (f.x - x) ** 2 + (f.z - z) ** 2 + 0.2 * (f.y - y) ** 2; if (dd < bd) { bd = dd; best = near + o; } }
    const f = this.frame(best), along = (x - f.x) * f.tx + (y - f.y) * f.ty + (z - f.z) * f.tz;
    const g = this.frame(best + along);
    return { s: this.wrap(best + along), lat: (x - g.x) * g.rx + (y - g.y) * g.ry + (z - g.z) * g.rz };
  }
}

export interface Pad { s: number; lat: number; len: number; half: number }
/** A belt that carries you sideways: push is metres a second to the right. */
export interface Belt { s: number; len: number; push: number }
/** Two curtains of chocolate side by side; one is always open. */
export interface Fall { s: number; every: number }
/** A soda spring: throws whoever stands on it into the air. */
export interface Jet { s: number; lat: number; every: number; at: number }
export interface Ice { s: number; len: number }
interface Plan { points: V3[]; bridge?: [V3, V3]; start: V3; plank: [V3, number, V3, number, -1 | 1, number]; pads: [V3, number, number][]; rows: [V3, number][]; ramp: [V3, number]; belts: [V3, number, number][]; falls: [V3, number, number][]; jets: [V3, number, number][]; ice: [V3, number, number][] }
const PLANS: Plan[] = [
  { points: CAKE, start: [14, 24, -149], plank: [[-178, 27, 120], 4, [-168, 6, 230], 24, -1, 0.72], pads: [[[158, 6.5, 128], 16, 5.4], [[-124, 29, -98], 2, 5.6], [[-214, 44, -20], 6, -5.6]], rows: [[[-40, 5, 194], 0], [[176, 13.5, -14], 0], [[-134, 34.5, 6], 6], [[56, 54, -42], 10]], ramp: [[-108, 57, -72], 8], belts: [], falls: [], jets: [], ice: [] },
  { points: CHOCO, bridge: [[-160, 29.6, -148], [44, 31.8, 22]], start: [62, 16, -153], plank: [[-253, 20.8, -8], 0, [-156, 29.5, -147], 0, 1, 0.5], pads: [[[-250, 14, 104], 4, -5.6], [[236, 20.5, 138], 4, 5.6], [[234, 17.5, -102], -4, 5.5]], rows: [[[-102, 13.5, -38], 0], [[-262, 22.6, -44], 0], [[48, 31.6, 27], 0], [[222, 18.5, 22], 0]], ramp: [[-116, 30.7, -125], 0], belts: [[[-14, 32, -31], 36, 4.4], [[-226, 27.4, -134], 32, -4.4]], falls: [[[-40, 15.2, -124], 0, 230], [[132, 25.4, 165], 0, 190]], jets: [], ice: [] },
  { points: SNOW, start: [30, 10, -174], plank: [[92, 32, 98], 0, [204, 12.5, -24], 6, -1, 0.5], pads: [[[-171, 19, -132], 6, 5.6], [[112, 38, -51], 4, -5.6], [[-156, 54.5, 98], 4, 5.6]], rows: [[[-84, 26, -92], 0], [[54, 43.5, -8], 0], [[-96, 52, 108], 0], [[216, 10.8, -84], 0]], ramp: [[8, 45.3, -13], 0], belts: [], falls: [], jets: [[[0, 42, 104], -3.6, 210], [[24, 39.5, 110], 3.6, 210], [[226, 15.5, 34], 0, 180]], ice: [[[-40, 27.6, -94], 74, 0], [[-20, 44.5, 98], 92, 0], [[212, 13.5, 0], 60, 0]] },
];
export const TRACKS = PLANS.length;
export const JARS_PER_ROW = 8;
export const jarLat = (i: number) => -6.4 + (12.8 / 7) * i;
/** Towards the sunset (and, later, the moon). It never moves. */
export const SUN: V3 = [-0.93, 0.36, -0.06];

function build(id: number) {
  const p = PLANS[id], main = new Road(p.points, true), L = main.length;
  const near = ([x, y, z]: V3) => { let b = 0, bd = 1e9; for (let s = 0; s < L; s++) { const f = main.frame(s), d = (f.x - x) ** 2 + (f.z - z) ** 2 + (f.y - y) ** 2 * 4; if (d < bd) { bd = d; b = s; } } return b; };
  // where the wafer plank leaves the road and joins it again
  const [va, da, vb, db, side, IN] = p.plank, A = near(va) + da, B = near(vb) + db, pa = main.point(A, side * (HALF - 3)), pb = main.point(B, side * (HALF - 3.5)), fa = main.frame(A), fb = main.frame(B);
  // one smooth sweep: easy to read, but there is nothing to lean on
  const chord = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]), pull = chord * 1.15, ex = fb.tx * Math.cos(IN) - side * fb.rx * Math.sin(IN), ez = fb.tz * Math.cos(IN) - side * fb.rz * Math.sin(IN);
  const plank = new Road(Array.from({ length: 13 }, (_, i): V3 => {
    const t = i / 12, a = 2 * t ** 3 - 3 * t ** 2 + 1, b = t ** 3 - 2 * t ** 2 + t, c = -2 * t ** 3 + 3 * t ** 2, d = t ** 3 - t ** 2;
    return [a * pa[0] + b * fa.tx * pull + c * pb[0] + d * ex * pull, pa[1] + (pb[1] - pa[1]) * (t * 0.75 + 0.25 * t * t * (3 - 2 * t)), a * pa[2] + b * fa.tz * pull + c * pb[2] + d * ez * pull];
  }), false, 1, 0.8);
  return { main, L, plank, A, B, side, bridge: p.bridge ? [near(p.bridge[0]), near(p.bridge[1])] as [number, number] : null, start: near(p.start), pads: p.pads.map(([v, o, lat]): Pad => ({ s: near(v) + o, lat, len: 11, half: 1.85 })), rows: p.rows.map(([v, o]) => near(v) + o), ramp: { s: near(p.ramp[0]) + p.ramp[1], len: 9, rise: 1.9 },
    belts: p.belts.map(([v, len, push]): Belt => ({ s: near(v), len, push })), falls: p.falls.map(([v, o, every]): Fall => ({ s: near(v) + o, every })), jets: p.jets.map(([v, lat, every], i): Jet => ({ s: near(v), lat, every, at: i * 90 })), ice: p.ice.map(([v, len]): Ice => ({ s: near(v), len })) };
}
const made: ReturnType<typeof build>[] = [];
/** Which course is laid out now, and everything about it. */
export let TRACK = -1, main: Road, plank: Road, L = 0, PLANK_A = 0, PLANK_B = 0, PLANK_SIDE: -1 | 1 = -1, START_S = 0, PADS: Pad[] = [], JAR_ROWS: number[] = [], RAMP = { s: 0, len: 9, rise: 1.9 }, BELTS: Belt[] = [], FALLS: Fall[] = [], JETS: Jet[] = [], ICE: Ice[] = [], /** the stretch that stands on pillars */ BRIDGE: [number, number] | null = null;
export function useTrack(id: number) {
  if (!PLANS[id]) id = 0; if (id === TRACK) return; const m = (made[id] ??= build(id)); TRACK = id; main = m.main; plank = m.plank; L = m.L; PLANK_A = m.A; PLANK_B = m.B; PLANK_SIDE = m.side; START_S = m.start; PADS = m.pads; JAR_ROWS = m.rows; RAMP = m.ramp; BELTS = m.belts; FALLS = m.falls; JETS = m.jets; ICE = m.ice; BRIDGE = m.bridge;
}
useTrack(0);
/** Grid places: two by two behind the line. */
export const gridSlot = (i: number) => ({ s: main.wrap(START_S - 7 - Math.floor(i / 2) * 6.2 - (i % 2) * 3.1), lat: i % 2 ? 3.1 : -3.1 });
/** Distance round the lap, counted from the finish line. */
export const fromLine = (s: number) => main.wrap(s - START_S);
const turn = (now: number, every: number) => (((now + 100000 * every) % (2 * every)) / every);
/** Which side is blocked now: -1 left, 1 right. */
export const fallSide = (f: Fall, now: number): -1 | 1 => (turn(now, f.every) < 1 ? -1 : 1);
/** 0..1: how far a curtain has come down on that side, with a trickle first as a warning. */
export const fallDown = (f: Fall, side: number, now: number) => { const t = turn(now, f.every), mine = side < 0 ? t < 1 : t >= 1, u = t % 1; return mine ? Math.min(1, u * f.every / 12) : 1 - Math.min(1, u * f.every / 14); };
export const fallSoon = (f: Fall, side: number, now: number) => fallSide(f, now) !== side && turn(now, f.every) % 1 > 1 - 60 / f.every;
/** 0..1: how high the spring stands. It bubbles for a second before it blows. */
export const jetUp = (j: Jet, now: number) => { const u = (((now + j.at + 100000 * j.every) % j.every)); return u < 70 ? Math.min(1, u / 6) * Math.min(1, (70 - u) / 14) : 0; };
export const jetSoon = (j: Jet, now: number) => ((now + j.at + 100000 * j.every) % j.every) > j.every - 60;
export const within = (s: number, from: number, len: number) => main.wrap(s - from) < len;
