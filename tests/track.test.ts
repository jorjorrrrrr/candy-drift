import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as T from '../src/sim/track';
import * as R from '../src/rules';
import { mainS, newKin, STATS, step } from '../src/sim/kin';
import { newBrain, think } from '../src/sim/ai';
const N = 240;
/** The course as N points, centred and brought to one size. */
const shape = (k: number) => { T.useTrack(k); const p = Array.from({ length: N }, (_, i) => T.main.frame((i * T.L) / N)).map((f) => [f.x, f.z]), cx = p.reduce((a, b) => a + b[0], 0) / N, cz = p.reduce((a, b) => a + b[1], 0) / N, r = Math.sqrt(p.reduce((a, b) => a + (b[0] - cx) ** 2 + (b[1] - cz) ** 2, 0) / N); return p.map((q) => [(q[0] - cx) / r, (q[1] - cz) / r]); };
/** The best fit of b on a, over every turn, starting point, direction and mirror image: 0 the same, 1 nothing alike. */
const unlike = (a: number[][], b: number[][]) => { let best = 9; for (const mir of [1, -1]) for (const dir of [1, -1]) for (let o = 0; o < N; o++) { let c = 0, s = 0; for (let i = 0; i < N; i++) { const q = b[(((o + dir * i) % N) + N) % N], x = q[0] * mir, y = q[1]; c += a[i][0] * x + a[i][1] * y; s += a[i][1] * x - a[i][0] * y; } best = Math.min(best, 1 - Math.hypot(c, s) / N); } return best; };
describe('the three courses', () => {
  it('no two routes are alike, even turned round or mirrored', () => { const s = [0, 1, 2].map(shape); expect(unlike(s[0], s[0].map((p) => [p[1], -p[0]]))).toBeLessThan(0.001); for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) { const u = unlike(s[a], s[b]); console.log('route', a, 'and', b, 'differ by', u.toFixed(3)); expect(u).toBeGreaterThan(0.05); } });
  for (let k = 0; k < T.TRACKS; k++) {
    it(`course ${k}: where the road passes itself there is room above`, () => { T.useTrack(k); const p = Array.from({ length: Math.floor(T.L / 4) }, (_, i) => ({ s: i * 4, f: { ...T.main.frame(i * 4) } })); let cross = 0; for (const a of p) for (const b of p) { const d = Math.min(Math.abs(a.s - b.s), T.L - Math.abs(a.s - b.s)); if (d < 80 || a.s >= b.s) continue; if (Math.hypot(a.f.x - b.f.x, a.f.z - b.f.z) < 2 * T.HALF) { cross++; expect(Math.abs(a.f.y - b.f.y)).toBeGreaterThan(6); } } console.log('course', k, 'length', T.L | 0, 'near crossings', cross); if (k === 1) expect(cross).toBeGreaterThan(0); });
    it(`course ${k}: the shortcut can be driven three laps running, and pays`, () => { T.useTrack(k); const time = (plank: boolean) => { let falls = 0, used = 0, ticks = 0; for (let sd = 1; sd < 6; sd++) { let seed = sd * 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, k1 = newKin(T.START_S, 0), b = newBrain(3, rnd); let c = R.fresh(), t = 0, dist = 0, last = k1.s, was = false, pp = 0; while (dist < T.L * 3 && t < 14000) { b.plank = plank && (b.plank || T.main.wrap(T.PLANK_A - k1.s) < 64); const i = think(b, k1, c.dtor_drift, 3, false, 1, t, [], rnd), m = step(k1, i, { boost: c.dtor_boost > 0, spin: false, grains: false, cloud: false, catchUp: 0, go: true, pace: 1, now: t }, STATS[0]); if (was && !k1.drift) c = R.releaseDrift(c, 0); was = !!k1.drift; c = R.tick(c, 0, !!k1.drift, m.turning); if (m.fell) falls++; if (k1.path && !pp) used++; pp = k1.path; let d = mainS(k1) - last; if (d < -T.L / 2) d += T.L; if (d > T.L / 2) d -= T.L; dist += d; last = mainS(k1); t++; } ticks += t; } return { falls, used, s: ticks / 60 / 15 }; }; const a = time(false), b = time(true); console.log('course', k, 'lap', a.s.toFixed(2), 'with the shortcut', b.s.toFixed(2)); expect(b.used).toBe(15); expect(b.falls).toBe(0); expect(a.falls).toBe(0); expect(b.s).toBeLessThan(a.s); });
  }
  it('a chocolate curtain always leaves one side open, and warns before it falls', () => { T.useTrack(1); expect(T.FALLS.length).toBeGreaterThan(0); for (const f of T.FALLS) { let l = 0, r = 0; for (let t = 0; t < 7200; t++) { const a = T.fallDown(f, -1, t) > 0.6, b = T.fallDown(f, 1, t) > 0.6; expect(a && b).toBe(false); l += +a; r += +b; } expect(l).toBeGreaterThan(600); expect(r).toBeGreaterThan(600); } });
});
it('the numbers in the rules page are the real ones', () => {
  const t = readFileSync('src/ui/help.ts', 'utf8'), has = (s: string) => expect(t).toContain(s); const sec = (n: number) => String(Math.round(n / 6) / 10);
  for (const [need, tier] of [[3600, 1], [7800, 2], [13200, 3]]) { expect(R.tier(need)).toBe(tier); expect(R.tier(need - 1)).toBe(tier - 1); let c = R.fresh(); for (let i = 0; i < need / 100; i++) c = R.tick(c, 0, true, true); const b = R.releaseDrift(c, 0).dtor_boost; has(`'${sec(need / 100)} 秒', '${sec(b)} 秒'`); }
  expect([0, 1, 2, 3, 4, 5, 6, 7].map((p) => R.points(p))).toEqual([10, 8, 6, 5, 4, 3, 2, 1]); has("'10', '8', '6', '5', '4', '3', '2', '1'"); has('最多提升 5%'); expect(R.catchUp(9999, false)).toBe(50);
});
