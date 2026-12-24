// Only in the test build: a fixed clock, a text view of the race, and hands.
// vite drops this file from the real site (checked by tests/build.test.ts).
import { fromLine, JAR_ROWS, main, PADS } from './sim/track';
import { mainS } from './sim/kin';
import { tier } from './rules';
import { S } from './ui/strings';
/* eslint-disable @typescript-eslint/no-explicit-any */
export function install(g: any) {
  (window as any).__t = {
    state() { const r = g.race, m = r.cars[g.me], k = m.k, s = mainS(k); return { mode: g.mode, phase: g.room?.phase ?? null, now: r.now, me: g.me, place: m.place, lap: m.p.dtor_lap, finish: m.finish, speed: Math.round(k.v), along: Math.round(fromLine(s)), lat: +k.lat.toFixed(1), heading: +k.h.toFixed(2), curve: [0, 15, 30, 50, 80].map((d) => +(main.curve(s + d) * 100).toFixed(1)), item: S.items[m.r.dtor_item], shield: m.r.dtor_shield, boost: m.r.dtor_boost, drift: k.drift, tier: tier(m.r.dtor_drift), cloud: m.r.dtor_cloud, spin: m.r.dtor_spin, places: r.cars.map((c: any) => c.place), chars: r.cars.map((c: any) => c.ch), dists: r.cars.map((_: any, i: number) => Math.round(r.dist(i))), jars: Math.min(...JAR_ROWS.map((x) => Math.round(main.wrap(x - s)))), pad: Math.min(...PADS.map((x) => Math.round(main.wrap(x.s - s)))), things: r.things.length, paused: g.paused, held: g.held, tilting: g.ctl.tilting, over: r.over, watching: g.watching }; },
    auto(on = true) { g.race.cars[g.me].auto = on; }, speed(n: number) { g.speed = n; }, manual(on: boolean) { g.manual = on; g.last = performance.now(); }, step(n: number, draw = true) { for (let i = 0; i < n; i++) { g.advance(1 / 60 + 1e-9); g.paint(1 / 60, true); } if (draw) { g.stage.snapWorld(); g.paint(1 / 60); } }, give(item: number) { const r = g.race.cars[g.me].r; g.race.cars[g.me].r = Object.assign(Object.create(Object.getPrototypeOf(r)), r, { item }); }, seed(n: number) { g.seedNext = n; }, info() { return { calls: g.stage.gl.info.render.calls, tris: g.stage.gl.info.render.triangles, fps: g.stage.fps, q: g.stage.quality }; }, mood(n: number) { g.stage.setMoodGoal(n, true); }, photo: async () => { const b = await g.photo(g.room); return b ? b.size : 0; },
  };
}
