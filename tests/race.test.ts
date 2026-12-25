import { describe, expect, it } from 'vitest';
import { Race } from '../src/sim/race';
import { TOP } from '../src/sim/kin';
const perm = [0, 1, 2, 3, 4, 5, 6, 7];
const run = (seed: number, drive: 'none' | 'ai', gentle: boolean) => {
  const r = new Race({ chars: perm, grid: [1, 2, 3, 4, 0, 5, 6, 7], ctrl: ['me', 'ai', 'ai', 'ai', 'ai', 'ai', 'ai', 'ai'], seed, gentle, me: 0 });
  const seen: Record<string, number> = {}; let worst = 0, leadSwaps = 0, last = -1;
  if (drive === 'ai') r.cars[0].auto = true;
  while (!r.over && r.now < 60 * 400) {
    if (drive === 'none') { // a beginner: holds gas, steers a bit, never drifts, never throws
      const c = r.cars[0]; r.cars[0].auto = false; const f = beginner(r); c.input = f;
    }
    r.tick();
    for (const e of r.events.splice(0)) { const k = e.t + (e.t === 'hit' ? e.kind + (e.broke ? 'x' : '') : e.t === 'boost' ? e.tier : ''); seen[k] = (seen[k] || 0) + 1; }
    expect(new Set(r.order).size).toBe(8);
    for (const c of r.cars) { expect(Number.isFinite(c.k.s + c.k.lat + c.k.v)).toBe(true); expect(c.k.v).toBeLessThan(TOP * 1.5); }
    if (r.now > 300 && r.cars[0].finish < 0 && r.cars[0].place > 1) worst = Math.max(worst, r.gap(r.order[r.cars[0].place - 2], 0) / 60);
    if (r.order[0] !== last) { leadSwaps++; last = r.order[0]; }
  }
  return { r, seen, worst, leadSwaps };
};
import { main, TRACKS, useTrack } from '../src/sim/track';
function beginner(r: Race) { const k = r.cars[0].k, a = main.curve(k.s + 14); return { steer: Math.max(-1, Math.min(1, a * 22 - k.lat * 0.07 - k.h * 2)), gas: r.now > 5, drift: false }; }
const info = (n: string, o: ReturnType<typeof run>) => console.log(n, 'me', o.r.cars[0].place, 'times', o.r.order.map((i) => o.r.cars[i].finish < 0 ? '--' : (o.r.cars[i].finish / 60).toFixed(1)).join(' '), 'worst gap', o.worst.toFixed(1), 'lead changes', o.leadSwaps, JSON.stringify(o.seen));
const NAMES = ['cake', 'chocolate', 'snow'];
describe('whole races', () => {
  for (let k = 0; k < TRACKS; k++) {
    for (const s of [1, 2, 3]) it(`${NAMES[k]}: computer drives seat 0, seed ${s}`, () => { useTrack(k); const o = run(s, 'ai', false); info(NAMES[k], o); expect(o.r.over).toBe(true); expect(o.r.cars[0].finish).toBeGreaterThan(0); });
    for (const s of [1, 2, 3, 4, 5]) it(`${NAMES[k]}: a beginner who never drifts is never left alone, seed ${s}`, () => { useTrack(k); const o = run(s, 'none', true); info(NAMES[k] + ' beginner', o); expect(o.r.over).toBe(true); expect(o.worst).toBeLessThan(5); });
    for (const n of [2, 3, 5, 7]) it(`${NAMES[k]}: only ${n} cars, empty seats stay empty`, () => { useTrack(k); const absent = perm.map((i) => i >= n), r = new Race({ chars: perm, grid: perm, ctrl: perm.map((i) => (i ? 'ai' : 'me')), seed: n, absent, me: 0 }); r.cars[0].auto = true; while (!r.over && r.now < 60 * 400) { r.tick(); for (const e of r.events.splice(0) as any[]) for (const q of e.t === 'swap' || e.t === 'swapoff' ? ['i', 'at'] : ['i', 'j', 'by']) if (typeof e[q] === 'number' && e[q] >= 0) expect(e[q], e.t + ' ' + q).toBeLessThan(n); expect(r.order.slice(0, n).every((i) => i < n)).toBe(true); expect(r.cars.slice(0, n).map((c) => c.place).sort()).toEqual(perm.slice(0, n).map((i) => i + 1)); } expect(r.over).toBe(true); });
  }
});
