// Builds rounded toy shapes out of primitives and glues them into one mesh.
import * as THREE from 'three';
export type Mat = [gloss: number, thin: number, glow: number, tint?: number];
export const GUMMY: Mat = [0.75, 0.9, 0.25], SYRUP: Mat = [0.95, 0.25, 0.1], CAKE: Mat = [0.08, 0.1, 0], SUGAR: Mat = [0.35, 0.35, 0.1], SHINY: Mat = [1, 0, 0];
export const tinted = (m: Mat): Mat => [m[0], m[1], m[2], 1];
export interface At { p?: [number, number, number]; r?: [number, number, number]; s?: [number, number, number] | number }
type Paint = string | ((x: number, y: number, z: number, n: THREE.Vector3) => string | THREE.Color);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

export class Build {
  /** how finely round things are cut: 1 near, less far away */ static q = 1;
  private static n(v: number, lo: number) { return Math.max(lo, Math.round(v * Build.q)); }
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private mat: number[] = []; private idx: number[] = [];
  add(g: THREE.BufferGeometry, paint: Paint, mat: Mat, at: At = {}) {
    const p = g.attributes.position, n = g.attributes.normal, base = this.pos.length / 3, s = at.s ?? 1;
    E.set(...(at.r ?? [0, 0, 0])); Q.setFromEuler(E); P.set(...(at.p ?? [0, 0, 0])); if (typeof s === 'number') S.set(s, s, s); else S.set(...s);
    M.compose(P, Q, S); const nm = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), ly = p.getY(i), lz = p.getZ(i); q.set(n.getX(i), n.getY(i), n.getZ(i));
      const c = typeof paint === 'string' ? C.set(paint) : C.set(paint(lx, ly, lz, q) as THREE.ColorRepresentation);
      v.set(lx, ly, lz).applyMatrix4(M); q.applyMatrix3(nm).normalize();
      this.pos.push(v.x, v.y, v.z); this.nor.push(q.x, q.y, q.z); this.col.push(c.r, c.g, c.b); this.mat.push(mat[0], mat[1], mat[2], mat[3] ?? 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    return this;
  }
  ball(paint: Paint, mat: Mat, at: At, w = 20, h = 14) { return this.add(new THREE.SphereGeometry(1, Build.n(w, 5), Build.n(h, 4)), paint, mat, at); }
  tube(paint: Paint, mat: Mat, pts: [number, number, number][], r: number, seg = 24, rs = 8, at: At = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((x) => new THREE.Vector3(...x))), Build.n(seg, 4), r, Build.n(rs, 4)), paint, mat, at); }
  lathe(paint: Paint, mat: Mat, pts: [number, number][], at: At = {}, seg = 24) { return this.add(new THREE.LatheGeometry(Build.q < 0.6 ? pts.map((p) => new THREE.Vector2(...p)) : smooth(pts), Build.n(seg, 7)), paint, mat, at); }
  box(paint: Paint, mat: Mat, size: [number, number, number], round: number, at: At = {}, seg = 3) { return this.add(roundBox(size, round, Build.n(seg, 1)), paint, mat, at); }
  torus(paint: Paint, mat: Mat, R: number, r: number, at: At = {}, rs = 12, ts = 28, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(R, r, Build.n(rs, 5), Build.n(ts, 10), arc), paint, mat, at); }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('mat', new THREE.Float32BufferAttribute(this.mat, 4)); g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}
/** Lathe outlines get their corners rounded off. */
function smooth(pts: [number, number][]) {
  const o: THREE.Vector2[] = [];
  pts.forEach((p, i) => {
    if (i === 0 || i === pts.length - 1) { o.push(new THREE.Vector2(...p)); return; }
    const a = pts[i - 1], b = pts[i + 1], k = 0.32;
    const u = [p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k], w = [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k];
    for (const t of [0, 0.5, 1]) o.push(new THREE.Vector2((1 - t) ** 2 * u[0] + 2 * t * (1 - t) * p[0] + t * t * w[0], (1 - t) ** 2 * u[1] + 2 * t * (1 - t) * p[1] + t * t * w[1]));
  });
  return o;
}
export function roundBox([w, h, d]: [number, number, number], r: number, seg = 3) {
  const n = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3();
  const half = [w / 2, h / 2, d / 2], map = (t: number, H: number) => { const i = Math.round((t + 0.5) * n); return i <= seg ? -H + r - r * Math.cos((i / seg) * Math.PI / 2) * 1 : H - r + r * Math.cos(((n - i) / seg) * Math.PI / 2); };
  for (let i = 0; i < p.count; i++) {
    v.set(map(p.getX(i), half[0]), map(p.getY(i), half[1]), map(p.getZ(i), half[2]));
    c.set(Math.max(-half[0] + r, Math.min(half[0] - r, v.x)), Math.max(-half[1] + r, Math.min(half[1] - r, v.y)), Math.max(-half[2] + r, Math.min(half[2] - r, v.z)));
    v.sub(c); if (v.lengthSq() < 1e-9) v.set(nn.getX(i), nn.getY(i), nn.getZ(i)); v.normalize(); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); nn.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export const mixHex = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
