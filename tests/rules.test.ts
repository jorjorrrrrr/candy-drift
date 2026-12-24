// The second check: the proved rules, after the turn into JavaScript, are
// thrown at 10,000 random cases each. R1-R12 are the numbers in SPEC.md.
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import * as R from '../src/rules';

const N = { numRuns: 10000 };
const ch = fc.integer({ min: 0, max: 7 });
const perm = fc.shuffledSubarray([0, 1, 2, 3, 4, 5, 6, 7], { minLength: 8, maxLength: 8 });
const car = ch.chain((c) => fc.tuple(fc.constant(c), fc.integer({ min: 0, max: 1 }), fc.integer({ min: 0, max: 4 }),
  fc.integer({ min: 0, max: R.boostCap(c) }), fc.integer({ min: 0, max: 20000 }), fc.integer({ min: 0, max: 180 }),
  fc.integer({ min: 0, max: 60 }), fc.integer({ min: 0, max: 180 })))
  .map(([c, ...rest]) => ({ ch: c, car: R.makeCar(rest) }));
const pg = fc.tuple(fc.integer({ min: 0, max: 5 }), fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 999 })).map(([a, b, c]) => R.prog(a, b, c));
const isPerm = (a: number[]) => a.length === 8 && new Set(a).size === 8 && a.every((x) => x >= 0 && x < 8);

describe('proved rules, after translation', () => {
  it('R1 characters and grid places are never shared', () => fc.assert(fc.property(fc.array(fc.integer({ min: -1, max: 7 }), { minLength: 8, maxLength: 8 }), perm, (picks, first) => {
    const c = R.assign(picks, first);
    expect(isPerm(c)).toBe(true);
    if (picks[first[0]] >= 0) expect(c[first[0]]).toBe(picks[first[0]]);
  }), N));
  it('R2 eight places, and a swap loses or doubles nobody', () => fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 9 }), { minLength: 8, maxLength: 8 }), fc.array(pg, { minLength: 8, maxLength: 8 }), perm, (keys, ps, p) => {
    const o = R.places(keys);
    expect(isPerm(o)).toBe(true);
    for (let i = 1; i < 8; i++) expect(keys[o[i - 1]]).toBeGreaterThanOrEqual(keys[o[i]]);
    const s = R.swapProgress(ps, p[0], p[1]);
    expect(s.map(R.total).sort()).toEqual(ps.map(R.total).sort());
  }), N));
  it('R3 one shield, used up by exactly one attack', () => fc.assert(fc.property(car, fc.integer({ min: 1, max: 4 }), fc.integer({ min: 1, max: 4 }), ({ ch, car }, a, b) => {
    const h = R.attack(car, ch, a);
    if (car.dtor_immune > 0) { expect(h.car).toBe(car); return; }
    expect(h.landed).toBe(car.dtor_shield === 0);
    expect(h.car.dtor_shield).toBe(0);
    if (car.dtor_shield) expect(R.attack(h.car, ch, b).landed).toBe(true);
    expect(R.bump(car, ch).dtor_shield).toBe(car.dtor_shield);
  }), N));
  it('R4 one item in hand, nothing wasted', () => fc.assert(fc.property(car, fc.boolean(), fc.boolean(), fc.integer({ min: 1, max: 4 }), ({ ch, car }, f, t, item) => {
    const u = R.useItem(car, ch, f, t);
    if (u.what === 0) expect(u.car.dtor_item).toBe(car.dtor_item);
    else if (u.what !== 14) expect(u.car.dtor_item).toBe(0);
    if (f && !t && (car.dtor_item === 2 || car.dtor_item === 4)) expect(u.what).toBe(0);
    if (car.dtor_item) expect(R.pickUp(car, ch, item).dtor_item).toBe(car.dtor_item);
  }), N));
  it('R5 chances add up to 100, no swap for the first five', () => fc.assert(fc.property(fc.integer({ min: 1, max: 8 }), fc.boolean(), (rank, late) => {
    const c = [1, 2, 3, 4].map((i) => R.chance(rank, late, i));
    expect(c.reduce((a, b) => a + b)).toBe(100);
    const n = [0, 0, 0, 0, 0];
    for (let r = 0; r < 100; r++) n[R.roll(rank, late, r)]++;
    expect(n.slice(1)).toEqual(c);
    if (rank <= 5 || late) expect(n[4]).toBe(0);
  }), N));
  it('R6 no swaps at the end', () => fc.assert(fc.property(car, perm, fc.array(fc.integer({ min: 0, max: 400 }), { minLength: 8, maxLength: 8 }), fc.boolean(), fc.integer({ min: 0, max: 7 }), ({ ch, car }, o, gaps, late, me) => {
    expect(R.calmDown(car, ch).dtor_item).not.toBe(4);
    const t = R.swapTarget(o, me, gaps, Array(8).fill(true), late);
    if (late) expect(t).toBe(-1);
    if (t >= 0) { expect(o.indexOf(t)).toBeLessThan(o.indexOf(me)); expect(gaps[t]).toBeLessThanOrEqual(180); }
  }), N));
  it('R7 a boost never adds up, a cloud stops the drift', () => fc.assert(fc.property(car, ({ ch, car }) => {
    const r = R.releaseDrift(car, ch);
    expect(r.dtor_boost).toBeLessThanOrEqual(ch === 7 ? 138 : 132);
    expect(r.dtor_boost).toBe(Math.max(car.dtor_boost, R.tierTicks(R.tier(car.dtor_drift), ch)));
    if (car.dtor_cloud > 0) expect(R.tick(car, ch, true, true).dtor_drift).toBeLessThanOrEqual(car.dtor_drift);
  }), N));
  it('R8 catching up stays within 5%', () => fc.assert(fc.property(fc.integer({ min: 0, max: 100000 }), fc.boolean(), (g, b) => {
    const p = R.catchUp(g, b);
    expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(50);
    if (b) expect(p).toBe(0);
  }), N));
  it('R9 laps only count sector by sector', () => fc.assert(fc.property(fc.array(fc.tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 999 })), { maxLength: 120 }), (steps) => {
    let p = R.prog(0, 0, 0), passed = 0;
    for (const [s, q] of steps) { const n = R.advance(p, s, q); if (n.dtor_cp !== p.dtor_cp) passed++; p = n; }
    expect(p.dtor_lap).toBe(Math.floor(passed / 24));
  }), N));
  it('R10 the race ends 30 seconds after the winner', () => fc.assert(fc.property(fc.integer({ min: 0, max: 99999 }), fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 0, max: 4 }), (first, d, left) => {
    expect(R.raceOver(first, first + d, left)).toBe(left === 0 || d >= 1800);
  }), N));
  it('R11 the points are given once each and one champion is found', () => fc.assert(fc.property(fc.array(perm, { minLength: 4, maxLength: 4 }), (races) => {
    let s = Array(8).fill(0);
    for (const o of races) { const n = R.addRace(s, o); expect(o.map((c) => n[c] - s[c])).toEqual([10, 8, 6, 5, 4, 3, 2, 1]); s = n; }
    const c = R.champion(s, races[3]);
    expect(s[c]).toBe(Math.max(...s));
    expect(races[3].find((x) => s[x] === s[c])).toBe(c);
  }), N));
  it('R12 the next grid is the last result turned round', () => fc.assert(fc.property(perm, (o) => {
    expect(R.nextGrid(o)).toEqual([...o].reverse());
  }), N));
});
