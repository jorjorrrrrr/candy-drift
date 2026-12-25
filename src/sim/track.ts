// Strawberry Cake Mountain: one closed road that winds up round a layer cake
// and swoops back down over the milk sea. Cars live in road coordinates:
// s = how far along, lat = how far right of the middle.
export type V3 = [number, number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const polar = (deg: number, r: number, y: number): V3 => [r * Math.cos(rad(deg)), y, r * Math.sin(rad(deg))];

/** Control points of the main road, in driving order. */
export const MAIN_POINTS: V3[] = [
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

export const main = new Road(MAIN_POINTS, true);
export const L = main.length;

const near = (x: number, z: number, y: number) => { let b = 0, bd = 1e9; for (let s = 0; s < L; s++) { const f = main.frame(s), d = (f.x - x) ** 2 + (f.z - z) ** 2 + (f.y - y) ** 2 * 4; if (d < bd) { bd = d; b = s; } } return b; };
/** Where the wafer plank leaves the road and joins it again. */
export const PLANK_A = near(-178, 120, 27) + 4, PLANK_B = near(-168, 230, 6) + 24;
export const PLANK_SIDE = -1; // it leaves on the left
const pa = main.point(PLANK_A, PLANK_SIDE * (HALF - 3)), pb = main.point(PLANK_B, PLANK_SIDE * (HALF - 3.5));
const fa = main.frame(PLANK_A), fb = main.frame(PLANK_B);
// one smooth left-hand sweep: easy to read, but there is nothing to lean on
const chord = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]), pull = chord * 1.15, IN = 0.72, ex = fb.tx * Math.cos(IN) + fb.rx * Math.sin(IN), ez = fb.tz * Math.cos(IN) + fb.rz * Math.sin(IN);
export const plank = new Road(Array.from({ length: 13 }, (_, i): V3 => {
  const t = i / 12, a = 2 * t ** 3 - 3 * t ** 2 + 1, b = t ** 3 - 2 * t ** 2 + t, c = -2 * t ** 3 + 3 * t ** 2, d = t ** 3 - t ** 2;
  return [a * pa[0] + b * fa.tx * pull + c * pb[0] + d * ex * pull, pa[1] + (pb[1] - pa[1]) * (t * 0.75 + 0.25 * t * t * (3 - 2 * t)), a * pa[2] + b * fa.tz * pull + c * pb[2] + d * ez * pull];
}), false, 1, 0.8);

export interface Pad { s: number; lat: number; len: number; half: number }
export const PADS: Pad[] = [
  { s: near(158, 128, 6.5) + 16, lat: 5.4, len: 11, half: 1.9 },   // outside of the first corner's exit
  { s: near(-124, -98, 29) + 2, lat: 5.6, len: 11, half: 1.8 },    // hugging the outer edge round the back
  { s: near(-214, -20, 44) + 6, lat: -5.6, len: 11, half: 1.8 },   // on the bridge, right at the edge
];
export const JAR_ROWS = [near(-40, 194, 5), near(176, -14, 13.5), near(-134, 6, 34.5) + 6, near(56, -42, 54) + 10];
/** Towards the sunset (and, later, the moon). It never moves. */
export const SUN: V3 = [-0.93, 0.36, -0.06];
export const JARS_PER_ROW = 8;
export const jarLat = (i: number) => -6.4 + (12.8 / 7) * i;
/** A jam ramp across the whole road: everybody flies. */
export const RAMP = { s: near(-108, -72, 57) + 8, len: 9, rise: 1.9 };
/** Grid places: two by two behind the line. */
export const START_S = near(14, -149, 24);
export const gridSlot = (i: number) => ({ s: main.wrap(START_S - 7 - Math.floor(i / 2) * 6.2 - (i % 2) * 3.1), lat: i % 2 ? 3.1 : -3.1 });
/** Distance round the lap, counted from the finish line. */
export const fromLine = (s: number) => main.wrap(s - START_S);
