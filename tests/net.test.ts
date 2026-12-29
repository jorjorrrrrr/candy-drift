import { describe, expect, it } from 'vitest';
import { Race } from '../src/sim/race';
import { L, main, useTrack } from '../src/sim/track';
import { mainS } from '../src/sim/kin';
import * as R from '../src/rules';
const N8 = [0, 1, 2, 3, 4, 5, 6, 7];
const gap = (r: Race, a: number, b: number) => { const d = Math.abs(mainS(r.cars[a].k) - mainS(r.cars[b].k)); return Math.min(d, L - d); };
/** A host (seat 0) and two friends (1, 2) with real wires between them: slow, uneven, losing and mixing up the fast messages. */
function room(seed: number, trip: number, eventTrip: number, loss: number) {
  let q = seed * 7919 + 1; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; const mk = (me: number, guest: boolean) => { const r = new Race({ chars: N8, grid: N8, seed, me, guest, ctrl: N8.map((i) => (i === me ? 'me' : i < 3 ? 'net' : 'ai')) }); r.cars[me].auto = true; return r; };
  const host = mk(0, false), g = [mk(1, true), mk(2, true)]; const post: { at: number; f: () => void }[] = []; let t = 0; const send = (d: number, f: () => void) => post.push({ at: t + d, f }); const last = [0, 0]; (host as any).useItems = () => {};
  const step = () => {
    t++; host.tick(); const ev = host.events.splice(0).map((e) => [e, host.extra(e)] as const); for (const [n, x] of g.entries()) { if (ev.length) { last[n] = Math.max(last[n] + 1, t + eventTrip + Math.floor(rnd() * 3)); send(last[n] - t, () => { for (const [e, z] of ev) x.told(e, z); }); } if (t % 3 === 0 && rnd() > loss) { const s = host.snapshot(); send(trip + Math.floor(rnd() * 6), () => x.apply(s)); } x.tick(); x.events.length = 0; if (t % 2 === 0 && rnd() > loss) { const m = x.mine(0); send(trip + Math.floor(rnd() * 6), () => host.hear(n + 1, m)); } }
    for (let i = 0; i < post.length; ) if (post[i].at <= t) { const [p] = post.splice(i, 1); p.f(); } else i++;
  };
  return { host, g, step };
}
describe('changing places over a real wire', () => {
  for (const [name, trip, ev, loss] of [['next door', 1, 1, 0], ['a normal line', 5, 6, 0.05], ['a slow line', 14, 18, 0.15], ['facts later than places', 4, 30, 0.1], ['places later than facts', 16, 3, 0.1]] as const) for (const [by, at] of [[1, 0], [0, 1], [1, 2]]) it(`${name}: ${by} takes the place of ${at}, and nobody is seen twice`, () => {
    useTrack(0); for (let seed = 1; seed < 5; seed++) { const { host, g, step } = room(seed, trip, ev, loss); for (let i = 0; i < 900; i++) step();
      // draw the two well apart, then swap
      const all = [host, ...g], put = (s: number, v: number) => { for (const r of all) { r.cars[s].k = { ...r.cars[s].k, path: 0, s: main.wrap(400 + v), lat: 0, h: 0, drift: 0, rescue: 0, y: 0 }; r.cars[s].p = R.prog(1, 5, 0); } }; put(by, 0); put(at, 70); for (let i = 0; i < 40; i++) step(); expect(gap(host, by, at)).toBeGreaterThan(25);
      const c = host.cars[by]; c.place = 5; host.cars[at].place = 4; c.r = R.pickUp(R.fresh(), c.ch, R.SWAP); host.cars[at].r = R.fresh(); (host as any).order = [...N8.filter((x) => x !== by && x !== at).slice(0, 3), at, by, ...N8.filter((x) => x !== by && x !== at).slice(3)]; c.swap = { at, when: host.now + 1 }; const behind = mainS(c.k); let done = -1; const min = all.map(() => 1e9), wrong = all.map(() => 0);
      for (let i = 0; i < 160; i++) { step(); if (done < 0 && !c.swap) { done = i; expect(gap(host, by, at)).toBeGreaterThan(25); } if (done >= 0) all.forEach((r, n) => { min[n] = Math.min(min[n], gap(r, by, at)); }); if (done >= 0 && i > done) { const d = main.wrap(mainS(host.cars[by].k) - behind); if (d < 25 || d > L / 2) wrong[0]++; } }
      expect(done, 'the swap took place').toBeGreaterThanOrEqual(0); expect(Math.min(...min), `seed ${seed}: the two cars never stand in one spot (${min.map((x) => x.toFixed(0))})`).toBeGreaterThan(12); expect(wrong[0], 'the host never throws the car back').toBe(0);
      const h = host.cars.map((x) => mainS(x.k)); for (const r of g) for (const i of [by, at]) { const d = Math.abs(mainS(r.cars[i].k) - h[i]); expect(Math.min(d, L - d), 'all screens agree again').toBeLessThan(30); } }
  });
});
