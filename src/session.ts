// The host's notebook: who sits where, who picked what, points, cups.
// A solo game is simply a room with one person in it and no wires.
import * as R from './rules';
import { Race, rng, type Ev } from './sim/race';
import { S } from './ui/strings';
import { TRACKS, useTrack } from './sim/track';
export const MAX_PEOPLE = 8;

export interface Person { id: string; name: string; newbie: boolean; away: boolean; gone: boolean; seat: number }
export interface Result { order: number[]; times: number[]; gain: number[]; scores: number[]; raceNo: number; champion: number; titles: Record<number, string>; settled?: boolean; /** seats nobody drove */ absent: boolean[] }
export interface Room { phase: 'lobby' | 'pick' | 'race' | 'awards'; code: string; people: Person[]; chars: number[]; scores: number[]; raceNo: number; picks: Record<string, number>; turn: string; left: number; result: Result | null; solo: boolean; /** fill the empty places with computers? */ bots: boolean; /** 0..2 one course, 3 a new one every race */ map: number; track: number }
export interface StartMsg { chars: number[]; grid: number[]; seed: number; seats: Record<number, string>; raceNo: number; track: number; absent: boolean[] }
const N8 = [0, 1, 2, 3, 4, 5, 6, 7];

export class Session {
  room: Room; race: Race | null = null; private order: number[] | null = null; private rnd: () => number; private limit = Infinity; private queue: string[] = []; private tokens = new Map<string, string>(); banned = new Set<string>(); private ready = new Set<string>(); running = false; private waitT = 0; private overT = -1; epoch: number[] = Array(8).fill(0); heard = new Map<string, number>(); seed: number;
  /** wired to the screen and the network by main */
  tell: (id: string | '*', m: { t: string; [k: string]: unknown }) => void = () => {}; changed: () => void = () => {}; starts: (m: StartMsg) => void = () => {}; events: (l: Ev[]) => void = () => {}; gentle = false; ended: () => void = () => {};
  constructor(readonly solo: boolean, me: { name: string; newbie: boolean }, seed = (Math.random() * 1e9) | 0) { this.seed = seed; this.rnd = rng(seed); this.room = { phase: 'lobby', code: '', people: [{ id: 'h', name: me.name, newbie: me.newbie, away: false, gone: false, seat: 0 }], chars: [...N8], scores: Array(8).fill(0), raceNo: 0, picks: {}, turn: '', left: 0, result: null, solo, bots: true, map: TRACKS, track: 0 }; }
  /** The host decides these before a race. */
  choose(o: { bots?: boolean; map?: number }) { const r = this.room; if (r.phase === 'race') return; if (o.bots !== undefined) r.bots = o.bots; if (o.map !== undefined && o.map >= 0 && o.map <= TRACKS) r.map = o.map; this.changed(); }
  private lastTrack = -1;
  person(id: string) { return this.room.people.find((p) => p.id === id); } at(seat: number) { return this.room.people.find((p) => p.seat === seat); }
  private unique(name: string, id: string) { if (!name) return name; const used = new Set(this.room.people.filter((p) => p.id !== id).map((p) => p.name)); if (!used.has(name)) return name; let n = 2; while (used.has(name + n)) n++; return name + n; }
  /** Someone knocks. Returns their id, or why not. */
  enter(id: string, name: string, newbie: boolean, token: string): { ok: string; back: boolean } | { no: 'full' | 'kicked' } {
    if (this.banned.has(token)) return { no: 'kicked' }; const old = this.room.people.find((p) => this.tokens.get(p.id) === token && token); if (old) { old.gone = false; old.away = true; this.changed(); return { ok: old.id, back: true }; }
    if (this.room.people.length >= MAX_PEOPLE) return { no: 'full' }; this.tokens.set(id, token); this.room.people.push({ id, name: this.unique(name, id), newbie, away: false, gone: false, seat: -1 }); if (this.room.phase === 'lobby' || (this.room.phase === 'pick' && !this.queue.length)) this.seatAll(); this.changed(); return { ok: id, back: false };
  }
  leave(id: string, forGood = false) {
    const p = this.person(id); if (!p) return; if (this.room.phase === 'race' && p.seat >= 0 && !forGood) { p.gone = true; this.away(p, true); this.ready.add(id); this.changed(); return; }
    if (p.seat >= 0 && this.race && this.room.phase === 'race') { this.race.cars[p.seat].ctrl = 'ai'; this.race.cars[p.seat].human = false; } this.room.people = this.room.people.filter((q) => q !== p); delete this.room.picks[id]; if (this.room.turn === id) this.nextTurn(); else { this.queue = this.queue.filter((q) => q !== id); this.changed(); }
  }
  kick(id: string) { const t = this.tokens.get(id); if (t) this.banned.add(t); this.leave(id, true); }
  private seatAll() { for (const p of this.room.people) if (p.seat < 0) { const free = N8.find((s) => !this.at(s)); if (free !== undefined) p.seat = free; } }
  private away(p: Person, on: boolean) { p.away = on; const c = this.race?.cars[p.seat]; if (c && this.room.phase === 'race') { c.ctrl = on ? 'ai' : 'net'; if (on) c.input = { steer: 0, gas: true, drift: false }; } }

  // ---------------------------------------------------------- choosing
  startPick() {
    const r = this.room; if (r.phase !== 'lobby' && r.phase !== 'awards') return; r.people = r.people.filter((p) => !p.gone); if (r.raceNo >= R.RACES) { r.raceNo = 0; r.scores = Array(8).fill(0); } this.seatAll(); r.phase = 'pick'; r.result = null; r.picks = {}; r.turn = ''; this.queue = [];
    if (this.order && !this.solo) { this.queue = [...this.order].reverse().map((s) => this.at(s)?.id).filter((x): x is string => !!x); for (const p of r.people) if (!this.queue.includes(p.id)) this.queue.push(p.id); this.nextTurn(); return; }
    if (this.solo) { r.picks.h = r.chars[0]; this.limit = Infinity; } else this.limit = 20; r.left = this.solo ? 0 : 20; this.changed();
  }
  private nextTurn() { const id = this.queue.shift(); if (!id) { this.race0(); return; } this.room.turn = id; this.limit = 5; this.room.left = 5; this.changed(); }
  pick(id: string, ch: number) {
    const r = this.room; if (r.phase !== 'pick' || !(ch >= 0 && ch < 8) || !Number.isInteger(ch) || !this.person(id)) return; if (r.turn && r.turn !== id) return; if (Object.entries(r.picks).some(([p, c]) => c === ch && p !== id)) { this.tell(id, { t: 'taken', ch }); return; }
    r.picks[id] = ch; if (r.turn) { this.nextTurn(); return; } this.changed(); if (!this.solo && r.people.every((p) => r.picks[p.id] !== undefined)) this.limit = Math.min(this.limit, 1.6);
  }
  /** Everyone sits down and the race is set out on the grid. */
  race0() {
    const r = this.room; if (r.phase === 'race') return; r.people = r.people.filter((p) => !p.gone); this.seatAll(); const first = [...r.people.map((p) => p.seat), ...N8.filter((s) => !this.at(s))], picks = N8.map((s) => { const p = this.at(s); return p ? r.picks[p.id] ?? -1 : -1; });
    // someone who did nothing keeps last time's dessert if it is still free
    const wanted = new Set(picks.filter((c) => c >= 0)); if (this.order) for (const p of r.people) if (picks[p.seat] < 0 && !wanted.has(r.chars[p.seat])) { picks[p.seat] = r.chars[p.seat]; wanted.add(picks[p.seat]); }
    r.chars = R.assign(picks, first); let grid: number[]; if (this.order) grid = R.nextGrid(this.order); else { grid = [...N8]; for (let i = 7; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [grid[i], grid[j]] = [grid[j], grid[i]]; } }
    // nobody in a seat and no computers wanted: the seat stays empty, and the grid closes up
    const absent = N8.map((s) => !this.at(s) && !r.bots && !this.solo && r.people.length > 1); grid = [...grid.filter((s) => !absent[s]), ...grid.filter((s) => absent[s])]; r.track = r.map < TRACKS ? r.map : (this.lastTrack + 1) % TRACKS; this.lastTrack = r.track; useTrack(r.track);
    r.phase = 'race'; r.turn = ''; r.result = null; const m: StartMsg = { track: r.track, absent, chars: r.chars, grid, seed: (this.rnd() * 1e9) | 0, seats: Object.fromEntries(r.people.map((p) => [p.seat, p.id])), raceNo: r.raceNo };
    this.race = new Race({ chars: m.chars, grid, seed: m.seed, me: 0, gentle: this.gentle, absent, ctrl: N8.map((s) => { const p = this.at(s); return !p ? 'ai' : p.id === 'h' ? 'me' : 'net'; }) }); this.ready.clear(); this.hostReady = false; this.running = false; this.waitT = 0; this.overT = -1; this.epoch.fill(0); this.heard.clear(); for (const p of r.people) p.away = false; this.changed(); this.starts(m); this.tell('*', { t: 'race', m });
  }
  isReady(id: string) { this.ready.add(id); }
  /** set once my own screen has finished building the course */ hostReady = false;
  again() { const r = this.room; if (r.phase !== 'awards') return; if (this.solo) { if (r.raceNo >= R.RACES) { r.raceNo = 0; r.scores = Array(8).fill(0); } r.picks = { h: r.chars[0] }; r.phase = 'pick'; this.race0(); } else this.startPick(); }

  // ---------------------------------------------------------- running
  /** Real seconds pass. */
  clock(dt: number) {
    const r = this.room; if (r.phase === 'pick' && this.limit < Infinity) { const was = Math.ceil(this.limit); this.limit -= dt; r.left = Math.max(0, Math.ceil(this.limit)); if (this.limit <= 0) { if (r.turn) this.nextTurn(); else this.race0(); } else if (Math.ceil(this.limit) !== was) this.changed(); }
    if (r.phase === 'race' && !this.running) { this.waitT += dt; const late = r.people.filter((p) => p.id !== 'h' && !this.ready.has(p.id)); if (this.hostReady && ((!late.length && this.waitT > 0.3) || this.waitT > 30)) { for (const p of late) this.away(p, true); this.running = true; const t = performance.now(); for (const p of r.people) this.heard.set(p.id, t); this.tell('*', { t: 'run' }); if (late.length) this.changed(); } }
    if (r.phase === 'race' && this.running) for (const p of r.people) if (p.id !== 'h' && p.seat >= 0 && !p.away && performance.now() - (this.heard.get(p.id) ?? 0) > 2000) { this.away(p, true); this.changed(); }
  }
  /** A friend's car speaks. */
  car(id: string, a: Float32Array) { const p = this.person(id), r = this.race; if (!p || !r || p.seat < 0 || this.room.phase !== 'race' || !this.running) return; this.heard.set(id, performance.now()); if (p.away) { this.epoch[p.seat]++; r.cars[p.seat].heard = -1; this.away(p, false); this.tell(id, { t: 'yours', x: r.handOver(p.seat), e: this.epoch[p.seat], now: r.now }); this.changed(); return; } if (a[1] !== this.epoch[p.seat]) return; r.hear(p.seat, a); }
  tick() {
    const r = this.race; if (!r || !this.running) return; r.tick(); if (r.over && this.overT < 0) this.overT = 0; const ev = r.events.splice(0); if (ev.length) this.events(ev); if (this.overT >= 0 && ++this.overT > 165) this.finish();
  }
  /** Points, titles, and maybe a champion. */
  finish(settled = false) {
    const r = this.race, m = this.room; if (!r || m.phase !== 'race') return; this.order = [...r.order]; m.scores = R.addRace(m.scores, this.order).map((v, s) => (r.absent[s] ? 0 : v)); m.raceNo++; const gain = N8.map((s) => (r.absent[s] ? 0 : R.points(this.order!.indexOf(s)))), people = m.people.filter((p) => p.seat >= 0);
    m.result = { order: this.order, times: r.cars.map((c) => c.finish), gain, scores: m.scores, raceNo: m.raceNo, champion: m.raceNo >= R.RACES ? R.champion(m.scores, this.order) : -1, titles: titles(r, people.map((p) => p.seat)), settled, absent: [...r.absent] }; m.phase = 'awards'; this.running = false; m.people = m.people.filter((p) => !p.gone); for (const p of m.people) { p.away = false; p.newbie = false; } this.changed(); this.ended();
  }
}

/** One nice thing to say about each person, never the same twice. */
export function titles(r: Race, seats: number[]): Record<number, string> {
  const T = S.titles, out: Record<number, string> = {}, used = new Set<string>(); type C = [number, string, string]; const all: (C & { seat?: number })[] = []; const who: number[] = [];
  for (const s of seats) { const c = r.cars[s], t = c.tally, add = (w: number, k: string, x: string) => { if (w > 0) { all.push([w, k, x]); who.push(s); } }; const end = c.finish >= 0 ? c.finish : r.now;
    add(t.lastPass > 0 && end - t.lastPass < 240 ? 100 : 0, 'last', T.last); add(c.place <= 3 && t.worst >= Math.max(5, r.field - 1) ? 92 : 0, 'rise', T.rise); add(t.swapped >= 2 ? 80 + t.swapped : 0, 'swapped', T.swapped(t.swapped)); add(t.gold >= 3 ? 70 + t.gold : 0, 'drift', T.drift); add(t.falls >= 2 ? 68 + t.falls : 0, 'dive', T.dive); add(t.blocked >= 2 ? 66 + t.blocked : 0, 'shield', T.shield); add(t.hits >= 3 ? 60 + t.hits : 0, 'prank', T.prank); add(t.pads >= 4 ? 55 + t.pads : 0, 'pads', T.pads); add(c.place === 1 ? 52 : 0, 'lead', T.lead); add(t.passes >= 6 ? 40 + t.passes * 0.5 : 0, 'pass', T.pass(t.passes)); add(t.walls >= 14 ? 38 : 0, 'wall', T.wall); add(t.hurt >= 4 ? 30 : 0, 'brave', T.brave); add(1, 'calm' + s, T.calm); }
  for (const i of all.map((_, i) => i).sort((a, b) => all[b][0] - all[a][0])) { const s = who[i], [, k, x] = all[i]; if (out[s] || used.has(k)) continue; out[s] = x; used.add(k); } return out;
}
