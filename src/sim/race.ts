// One race. The host (or a solo player) runs this for all eight cars; a guest
// runs the same class but only drives its own car and copies the rest.
// Every rule question (hits, items, places, laps, boosts) is asked of the
// proved rules; this file only finds out who touched what.
import * as R from '../rules';
import { main, plank, L, HALF, PADS, JAR_ROWS, JARS_PER_ROW, jarLat, gridSlot, fromLine, PLANK_A } from './track';
import { newKin, step, mainS, STATS, TOP, DT, type Input, type Kin, type Mods } from './kin';
import { newBrain, think, type Brain } from './ai';

export const START = -210;           // ticks before "go"
export type Ctrl = 'me' | 'ai' | 'net';
export interface Thing { id: number; kind: number; s: number; lat: number; path: 0 | 1; born: number; lands: number; until: number; owner: number; fromS: number; fromLat: number; phase: number }
export type Ev =
  | { t: 'go' } | { t: 'jar'; i: number; row: number; jar: number; item: number }
  | { t: 'use'; i: number; what: number; at?: number }
  | { t: 'drop'; o: Thing } | { t: 'gone'; id: number; pop: boolean }
  | { t: 'hit'; i: number; by: number; kind: number; broke: boolean }
  | { t: 'swap'; i: number; at: number } | { t: 'swapoff'; i: number; at: number }
  | { t: 'pad'; i: number } | { t: 'boost'; i: number; tier: number } | { t: 'start'; i: number }
  | { t: 'wall'; i: number; v: number } | { t: 'land'; i: number; v: number } | { t: 'jump'; i: number } | { t: 'fell'; i: number } | { t: 'reset'; i: number }
  | { t: 'bump'; i: number; j: number; v: number }
  | { t: 'lap'; i: number; lap: number; ticks: number } | { t: 'finish'; i: number; place: number; at: number }
  | { t: 'pass'; i: number; j: number } | { t: 'calm' } | { t: 'over' };
export interface Tally { gold: number; pink: number; hits: number; hurt: number; swapped: number; passes: number; lastPass: number; falls: number; pads: number; walls: number; blocked: number; best: number; worst: number }
const newTally = (): Tally => ({ gold: 0, pink: 0, hits: 0, hurt: 0, swapped: 0, passes: 0, lastPass: -1, falls: 0, pads: 0, walls: 0, blocked: 0, best: 0, worst: 0 });

export interface Car {
  ch: number; ctrl: Ctrl; human: boolean;
  k: Kin; r: R.CarRules; p: R.Prog; brain: Brain;
  input: Input; place: number; finish: number; lapStart: number; prevS: number;
  gasSince: number; started: boolean; useAt: number; swap: { at: number; when: number } | null;
  tally: Tally; level: number; auto: boolean; slip: boolean;
}
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export interface Setup { chars: number[]; grid: number[]; ctrl: Ctrl[]; seed: number; gentle?: boolean; guest?: boolean; me: number }

export class Race {
  now = START; cars: Car[]; things: Thing[] = []; events: Ev[] = [];
  /** when each jar comes back */ jars = new Int32Array(JAR_ROWS.length * JARS_PER_ROW).fill(-100000);
  order: number[]; over = false; first = -1; late = false; private nextId = 1; private rnd: () => number;
  private hitBy = new Map<number, Set<number>>(); readonly guest: boolean; readonly me: number; private gentle: boolean;
  private lastWatch: number[] = [];
  constructor(o: Setup) {
    this.rnd = rng(o.seed); this.guest = !!o.guest; this.me = o.me; this.gentle = !!o.gentle;
    this.cars = o.chars.map((ch, i) => {
      const slot = gridSlot(o.grid.indexOf(i));
      return { ch, ctrl: o.ctrl[i], human: o.ctrl[i] !== 'ai', k: newKin(slot.s, slot.lat), r: R.fresh(), p: R.prog(0, 0, 0), brain: newBrain(i, this.rnd), input: { steer: 0, gas: false, drift: false }, place: o.grid.indexOf(i) + 1, finish: -1, lapStart: 0, prevS: slot.s, gasSince: 1e9, started: false, useAt: -1, swap: null, tally: newTally(), level: 2, auto: false, slip: false };
    });
    this.order = [...o.grid];
  }
  private emit(e: Ev) { this.events.push(e); }

  /** Distance driven since the start line, in road units. */
  dist(i: number) {
    const c = this.cars[i], f = fromLine(mainS(c.k));
    const base = c.p.dtor_lap * L + f;
    if (c.p.dtor_cp === 0 && f > L / 2) return base - L;               // just behind the line
    if (c.p.dtor_cp === R.SECTORS - 1 && f < L / 2) return base + L;
    return base;
  }
  gap(a: number, b: number) { return ((this.dist(a) - this.dist(b)) / TOP) * R.TPS; }

  /** One sixtieth of a second. */
  tick() {
    this.now++;
    const now = this.now, go = now >= 0;
    if (now === 0) this.emit({ t: 'go' });
    if (!this.guest) this.watch();
    const lead = this.order[0];
    for (let i = 0; i < 8; i++) {
      const c = this.cars[i];
      if (this.guest && i !== this.me) continue;
      c.prevS = c.k.s; const prevPath = c.k.path;
      if (c.ctrl === 'net') { this.coast(c); }
      else {
        if (c.ctrl === 'ai' || c.finish >= 0 || c.auto) {
          c.input = think(c.brain, c.k, c.r.dtor_drift, c.finish >= 0 ? 1 : c.level, c.r.dtor_cloud > 0, c.r.dtor_item, now, this.things.filter((o) => o.owner !== i && now > o.lands), this.rnd);
          if (!go) c.input.gas = now > -30 - c.brain.seed * 7;
          if (!go) c.input.drift = false;
        }
        // the start boost: press gas between "1" and just after "go"
        if (c.input.gas) { if (c.gasSince === 1e9) c.gasSince = now; } else c.gasSince = 1e9;
        if (!c.started && go && c.gasSince <= 12) { c.started = true; if (c.gasSince >= -60) { c.r = R.giveBoost(c.r, c.ch, R.START_TICKS); this.emit({ t: 'start', i }); } }
        if (now > 12) c.started = true;
        const gap = Math.max(0, this.gap(lead, i));
        const m: Mods = { boost: c.r.dtor_boost > 0, spin: c.r.dtor_spin > 0, grains: c.r.dtor_spin > 0 && c.slip, cloud: c.r.dtor_cloud > 0, catchUp: c.finish >= 0 ? 0 : R.catchUp(gap, c.r.dtor_boost > 0), go, pace: c.finish >= 0 ? 0.62 : 1 };
        const was = c.k.drift, mv = step(c.k, c.input, m, STATS[c.ch]);
        if (was && !c.k.drift) { const t = R.tier(c.r.dtor_drift); if (!m.spin) { c.r = R.releaseDrift(c.r, c.ch); if (t) { this.emit({ t: 'boost', i, tier: t }); if (t === 3) c.tally.gold++; if (t === 2) c.tally.pink++; } } }
        c.r = R.tick(c.r, c.ch, !!c.k.drift, mv.turning);
        if (mv.wall > 5) { this.emit({ t: 'wall', i, v: mv.wall }); c.tally.walls++; }
        if (mv.jumped) this.emit({ t: 'jump', i });
        if (mv.landed > 3) this.emit({ t: 'land', i, v: mv.landed });
        if (mv.fell) { this.emit({ t: 'fell', i }); c.tally.falls++; }
        if (mv.reset) this.emit({ t: 'reset', i });
      }
      if (!c.k.path && !prevPath && c.k.rescue === 0) this.pads(c, i);
      if (!this.guest) this.progress(c, i);
      else if (i === this.me) this.progress(c, i, true);
    }
    if (go) this.bumps();
    if (!this.guest && go) { this.jarsAndThings(); this.swaps(); this.places(); this.useItems(); }
  }

  /** Someone else's car between two of their messages. */
  private coast(c: Car) {
    const k = c.k, f = k.path ? plank : main; if (this.now < 0) return;
    if (k.rescue > 0) { k.rescue--; return; }
    const cv = f.curve(k.s), ds = (k.v * Math.cos(k.h) * DT) / Math.max(0.35, 1 - cv * k.lat);
    k.s = f.wrap(k.s + ds); k.lat = Math.max(-HALF, Math.min(HALF, k.lat + k.v * Math.sin(k.h) * DT)); k.h += (k.drift * 1.1 + k.steer) * DT * 0.9 - cv * ds;
    c.r = R.tick(c.r, c.ch, !!k.drift, false);
  }

  private pads(c: Car, i: number) {
    for (const p of PADS) {
      const d = main.wrap(c.k.s - p.s);
      if (d < p.len && Math.abs(c.k.lat - p.lat) < p.half + 0.9 && c.k.y < 0.3 && c.r.dtor_spin === 0) {
        const old = d - c.k.v * DT * 1.05;
        c.r = R.giveBoost(c.r, c.ch, R.PAD_TICKS);
        if (old <= 0) { this.emit({ t: 'pad', i }); c.tally.pads++; }
      }
    }
  }

  private progress(c: Car, i: number, quiet = false) {
    if (this.now < 0) return;
    const f = fromLine(mainS(c.k)) / L * R.SECTORS, sector = Math.min(R.SECTORS - 1, Math.floor(f)), pos = Math.min(999, Math.floor((f - sector) * 1000));
    if (c.p.dtor_lap === 0 && c.p.dtor_cp === 0 && sector > 12) return;
    const lap = c.p.dtor_lap; c.p = R.advance(c.p, sector, pos);
    if (c.p.dtor_lap > lap && c.finish < 0 && c.p.dtor_lap <= R.LAPS) {
      this.emit({ t: 'lap', i, lap: c.p.dtor_lap, ticks: this.now - c.lapStart }); c.lapStart = this.now;
      if (c.p.dtor_lap >= R.LAPS && !quiet) {
        c.finish = this.now; if (this.first < 0) this.first = this.now;
        c.swap = null; this.places(); this.emit({ t: 'finish', i, place: c.place, at: this.now });
      }
    }
  }

  private bumps() {
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
      const A = this.cars[a], B = this.cars[b], x = A.k, y = B.k;
      if (x.path !== y.path || Math.abs(x.y - y.y) > 1.4 || x.rescue || y.rescue) continue;
      let ds = y.s - x.s; if (!x.path) { if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L; }
      const dl = y.lat - x.lat; if (Math.abs(ds) > 3.1 || Math.abs(dl) > 2.3) continue;
      const mineA = !this.guest ? A.ctrl !== 'net' : a === this.me, mineB = !this.guest ? B.ctrl !== 'net' : b === this.me;
      const over = 1 - Math.hypot(ds / 3.1, dl / 2.3); if (over <= 0) continue;
      const wa = STATS[A.ch].weight, wb = STATS[B.ch].weight, fa = wb / (wa + wb), fb = wa / (wa + wb);
      const sl = dl === 0 ? 1 : Math.sign(dl), push = over * 0.62, rel = Math.hypot(x.v - y.v, (Math.sin(x.h) * x.v - Math.sin(y.h) * y.v));
      if (mineA) { x.lat -= sl * push * fa; x.h -= sl * push * 0.09 * fa; x.v += (ds > 0 ? -1 : 1) * over * 1.1 * fa; }
      if (mineB) { y.lat += sl * push * fb; y.h += sl * push * 0.09 * fb; y.v += (ds > 0 ? 1 : -1) * over * 1.1 * fb; }
      if (rel > 5 && (this.now + a * 7 + b) % 12 === 0 && (mineA || mineB)) this.emit({ t: 'bump', i: a, j: b, v: rel });
    }
  }

  private jarsAndThings() {
    const now = this.now;
    for (let i = 0; i < 8; i++) {
      const c = this.cars[i]; if (c.finish >= 0 || c.k.rescue || c.k.path) continue;
      const moved = main.wrap(c.k.s - c.prevS);
      if (moved < 20 && c.r.dtor_item === 0 && c.k.y < 1.6) for (let r = 0; r < JAR_ROWS.length; r++) {
        const d = main.wrap(JAR_ROWS[r] - c.prevS); if (d > moved + 1e-6) continue;
        let best = -1, bd = 1.75; for (let j = 0; j < JARS_PER_ROW; j++) { const g = Math.abs(jarLat(j) - c.k.lat); if (g < bd && this.jars[r * JARS_PER_ROW + j] <= now) { bd = g; best = j; } }
        if (best < 0) continue;
        this.jars[r * JARS_PER_ROW + best] = now + 60;
        const item = R.roll(c.place, this.late, Math.floor(this.rnd() * 100));
        c.r = R.pickUp(c.r, c.ch, item); c.useAt = now + 60 + Math.floor(this.rnd() * 180);
        this.emit({ t: 'jar', i, row: r, jar: best, item });
      }
    }
    for (const o of [...this.things]) {
      if (now >= o.until) { this.remove(o, false); continue; }
      if (now < o.lands) continue;
      for (let i = 0; i < 8; i++) {
        const c = this.cars[i]; if (c.finish >= 0 || c.k.rescue || c.k.path !== o.path || c.k.y > 1.5) continue;
        if (o.owner === i && (o.kind !== R.BUBBLE || now - o.born < 180)) continue;
        let ds = c.k.s - o.s; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L;
        const rs = o.kind === R.BUBBLE ? 2.6 : o.kind === R.CLOUD ? 4.6 : 5, rl = o.kind === R.BUBBLE ? 2.35 : o.kind === R.CLOUD ? 3.6 : 2.7;
        const seen = this.hitBy.get(o.id)!;
        if (Math.hypot(ds / rs, (c.k.lat - o.lat) / rl) > 1) { continue; }
        if (seen.has(i)) continue;
        if (o.kind !== R.BUBBLE) seen.add(i);
        if (this.hit(i, o.owner, o.kind) && o.kind === R.BUBBLE) { this.remove(o, true); break; }
      }
    }
  }
  private remove(o: Thing, pop: boolean) { this.things = this.things.filter((x) => x !== o); this.hitBy.delete(o.id); this.emit({ t: 'gone', id: o.id, pop }); }

  /** True when it did something, even if only to a shield. */
  private hit(i: number, by: number, kind: number) {
    const c = this.cars[i], h = R.attack(c.r, c.ch, kind); c.r = h.car;
    if (!h.landed && !h.broke) return false;
    if (h.landed) { c.tally.hurt++; if (kind !== R.CLOUD) c.slip = kind === R.GRAINS; if (by >= 0 && by !== i) this.cars[by].tally.hits++; if (kind === R.BUBBLE) { c.k.vy = 9; c.k.y = Math.max(c.k.y, 0.05); c.k.drift = 0; } if (kind !== R.CLOUD) this.cancel(i); } else c.tally.blocked++;
    this.emit({ t: 'hit', i, by, kind, broke: h.broke }); return true;
  }
  private cancel(i: number) { const c = this.cars[i]; if (c.swap) { this.emit({ t: 'swapoff', i, at: c.swap.at }); c.swap = null; } }

  private able(i: number) { const c = this.cars[i]; return c.finish < 0 && c.r.dtor_spin === 0 && c.k.rescue === 0 && c.k.y < 0.6 && c.r.dtor_immune === 0; }
  swapPick(i: number) { return R.swapTarget(this.order, i, this.cars.map((_, j) => Math.max(0, Math.min(100000, Math.round(this.gap(j, i))))), this.cars.map((_, j) => this.able(j)), this.late); }

  /** The player (or a computer) throws what it holds. */
  use(i: number, forward: boolean): boolean {
    const c = this.cars[i]; if (this.guest || this.now < 0 || c.finish >= 0 || c.k.rescue || c.swap) return false;
    const item = c.r.dtor_item, me = this.order.indexOf(i);
    const front = me > 0 ? this.order[me - 1] : -1;
    const target = item === R.SWAP ? this.swapPick(i) : front >= 0 && this.cars[front].finish < 0 ? front : -1;
    const u = R.useItem(c.r, c.ch, forward, target >= 0); if (!u.what) return false;
    c.r = u.car; this.emit({ t: 'use', i, what: u.what, at: target });
    const road = c.k.path ? plank : main;
    const put = (kind: number, ds: number, lat: number, fly: number, life: number) => {
      let path = c.k.path, s = c.k.s + ds; if (path && (s > plank.length - 3 || s < 0)) { path = 0; s = mainS(c.k) + ds; lat = -3; }
      const o: Thing = { id: this.nextId++, kind, s: path ? s : main.wrap(s), lat: Math.max(-HALF + 1.6, Math.min(HALF - 1.6, lat)), path, born: this.now, lands: this.now + fly, until: this.now + fly + life, owner: i, fromS: road.wrap(c.k.s), fromLat: c.k.lat, phase: this.rnd() * 6.28 };
      this.things.push(o); this.hitBy.set(o.id, new Set()); this.emit({ t: 'drop', o });
    };
    switch (u.what) {
      case 11: { // fly at whoever is just ahead, else swell further down the road
        let ds = 48, lat = c.k.lat + c.k.h * 12; if (front >= 0) { const g = this.dist(front) - this.dist(i); if (g < 75 && this.cars[front].k.path === c.k.path) { ds = g + this.cars[front].k.v * 0.62 + 5; lat = this.cars[front].k.lat; } }
        put(R.BUBBLE, ds, lat, 34, 900); break;
      }
      case 21: put(R.BUBBLE, -3.6, c.k.lat, 8, 900); break;
      case 12: this.hit(target, i, R.CLOUD); break;
      case 22: put(R.CLOUD, -4.5, c.k.lat, 8, 300); break;
      case 23: put(R.GRAINS, -5, c.k.lat, 8, 240); break;
      case 14: c.swap = { at: target, when: this.now + 60 }; this.emit({ t: 'swap', i, at: target }); break;
    }
    return true;
  }

  private swaps() {
    for (let i = 0; i < 8; i++) {
      const c = this.cars[i], sw = c.swap; if (!sw) continue;
      if (this.late || c.r.dtor_item !== R.SWAP || !this.able2(i)) { this.cancel(i); continue; }
      if (this.now < sw.when) continue;
      const t = this.cars[sw.at];
      if (!this.able(sw.at) || t.place > c.place) { this.cancel(i); continue; }
      c.swap = null; const h = R.attack(t.r, t.ch, R.SWAP); t.r = h.car; c.r = R.spendSwap(c.r, c.ch);
      if (h.broke) { t.tally.blocked++; this.emit({ t: 'hit', i: sw.at, by: i, kind: R.SWAP, broke: true }); continue; }
      const ps = R.swapProgress(this.cars.map((x) => x.p), i, sw.at); c.p = ps[i]; t.p = ps[sw.at];
      const k = c.k; c.k = { ...t.k, drift: 0, pressed: 0 }; t.k = { ...k, drift: 0, pressed: 0 };
      const ls = c.lapStart; c.lapStart = t.lapStart; t.lapStart = ls;
      c.prevS = c.k.s; t.prevS = t.k.s;
      c.r = R.swapDone(c.r, c.ch);
      c.tally.hits++; t.tally.hurt++; t.tally.swapped++;
      this.emit({ t: 'hit', i: sw.at, by: i, kind: R.SWAP, broke: false });
    }
  }
  private able2(i: number) { const c = this.cars[i]; return c.finish < 0 && c.r.dtor_spin === 0 && c.k.rescue === 0; }

  private places() {
    const keys = this.cars.map((c, i) => c.finish >= 0 ? 90000000 - c.finish : c.p.dtor_lap || c.p.dtor_cp ? R.total(c.p) : Math.round(this.dist(i)) + (this.dist(i) < 0 ? 0 : 0));
    const old = this.order; this.order = R.places(keys);
    this.order.forEach((i, n) => {
      const c = this.cars[i], was = c.place; c.place = n + 1;
      if (was > n + 1 && this.now > 120 && c.finish < 0) { c.tally.passes += was - n - 1; c.tally.lastPass = this.now; const j = old[n]; if (j !== i) this.emit({ t: 'pass', i, j }); }
      if (this.now > 600) { c.tally.worst = Math.max(c.tally.worst, n + 1); }
    });
    const lead = this.cars[this.order[0]];
    if (!this.late && (lead.finish >= 0 || R.isLate(lead.p))) { this.late = true; this.emit({ t: 'calm' }); for (const c of this.cars) c.r = R.calmDown(c.r, c.ch); }
    const left = this.cars.filter((c) => c.human && c.finish < 0).length;
    if (!this.over && this.first >= 0 && R.raceOver(this.first, this.now, left)) { this.over = true; this.emit({ t: 'over' }); }
  }

  /** How hard the computers try: they watch the people, never their own speed. */
  private watch() {
    const people = this.order.filter((i) => this.cars[i].human), bots = this.order.filter((i) => !this.cars[i].human);
    if (!people.length || this.now < 0) return;
    if (this.now % 300 === 0) this.lastWatch = bots.slice(-2);
    for (const i of bots) {
      const at = this.lastWatch.includes(i) && people.length > 1 ? people[people.length - 1] : people[0], ahead = this.gap(at, i) / 60; // seconds the person is in front
      const c = this.cars[i]; c.level = this.gentle ? 1 : ahead > 2.5 ? 3 : ahead < -1.5 ? 1 : 2;
      // computers that are far ahead take the long way round corners
      if (ahead < -3) c.brain.lane = 5.2 * (i % 2 ? 1 : -1);
    }
  }
  private useItems() {
    for (let i = 0; i < 8; i++) {
      const c = this.cars[i]; if ((c.ctrl !== 'ai' && !c.auto) || c.finish >= 0 || !c.r.dtor_item || this.now < c.useAt) continue;
      const it = c.r.dtor_item, behind = this.order[c.place], near = behind !== undefined && this.gap(i, behind) < 60;
      let fwd = true;
      if (it === R.BUBBLE) fwd = c.place > 2 || !near; else if (it === R.CLOUD) fwd = c.place > 1 && this.rnd() < 0.75; else if (it === R.GRAINS && c.place === 1 && near) fwd = false; else if (it === R.SWAP) fwd = this.swapPick(i) >= 0 && this.rnd() < 0.7;
      if (it === R.DASH && fwd && Math.abs(main.curve(c.k.s + 25)) > 0.018 && this.now < c.useAt + 120) continue;
      if (!this.use(i, fwd) && !this.use(i, !fwd)) c.useAt = this.now + 60;
    }
  }

  // ------------------------------------------------------------- the network
  static readonly PER = 22;
  /** Everything a guest needs to draw this moment. */
  snapshot(): Float32Array<ArrayBuffer> {
    const a = new Float32Array(3 + 8 * Race.PER); a[0] = this.now; a[1] = this.first; a[2] = this.late ? 1 : 0;
    this.cars.forEach((c, i) => { const k = c.k, b = 3 + i * Race.PER; a.set([k.path, k.s, k.lat, k.h, k.v, k.y, k.slip, k.steer, k.drift, k.rescue, ...R.packCar(c.r), c.p.dtor_lap, c.p.dtor_cp, c.p.dtor_pos, c.finish, c.place], b); });
    return a;
  }
  /** What a guest tells the host about its own car. */
  mine(): Float32Array<ArrayBuffer> { const c = this.cars[this.me], k = c.k; return new Float32Array([this.now, k.path, k.s, k.lat, k.h, k.v, k.y, k.slip, k.steer, k.drift, k.rescue, c.r.dtor_boost, c.r.dtor_drift, k.vy]); }
  /** The host believes a guest about where its own car is, nothing else. */
  hear(i: number, a: Float32Array) {
    const c = this.cars[i], k = c.k; if (a.length < 14 || c.ctrl !== 'net' || !a.every(Number.isFinite)) return;
    k.path = a[1] ? 1 : 0; const road = k.path ? plank : main; k.s = road.wrap(a[2]); k.lat = Math.max(-HALF, Math.min(HALF, a[3])); k.h = a[4]; k.v = Math.max(0, Math.min(TOP * 1.45, a[5])); k.y = Math.max(0, a[6]); k.slip = a[7]; k.steer = a[8]; k.drift = Math.sign(a[9]) as -1 | 0 | 1; k.rescue = Math.max(0, Math.min(90, a[10])); k.vy = 0;
    const p = R.packCar(c.r); p[2] = Math.max(0, Math.min(R.boostCap(c.ch), Math.round(a[11]))); p[3] = Math.max(0, Math.min(20000, Math.round(a[12]))); c.r = R.makeCar(p);
  }
}
export { PLANK_A };
