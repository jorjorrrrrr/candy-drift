// The page's only door to the proved rules (rules/Rules.dfy).
// It turns lists into plain arrays; it decides nothing itself.
import { Rules, _dafny } from './generated.js';

const R = Rules.__default;
const seq = (a: readonly unknown[]) => _dafny.Seq.of(...a);
const arr = <T>(s: any): T[] => Array.from(s as Iterable<T>);

export interface CarRules { readonly dtor_shield: number; readonly dtor_item: number; readonly dtor_boost: number; readonly dtor_drift: number; readonly dtor_cloud: number; readonly dtor_spin: number; readonly dtor_immune: number }
export interface Prog { readonly dtor_lap: number; readonly dtor_cp: number; readonly dtor_pos: number }

export const CARS = 8, LAPS = 3, SECTORS = 24, RACES = 4, TPS = 60;
export const NONE = 0, BUBBLE = 1, CLOUD = 2, DASH = 3, SWAP = 4, GRAINS = 3;
export const SWAP_TICKS = 72, PAD_TICKS = 60, START_TICKS = 48, DASH_TICKS = 120;

export const fresh = (): CarRules => R.Fresh();
export const makeCar = (a: number[]): CarRules => Rules.Car.create_Car(a[0], a[1], a[2], a[3], a[4], a[5], a[6]);
export const packCar = (c: CarRules) => [c.dtor_shield, c.dtor_item, c.dtor_boost, c.dtor_drift, c.dtor_cloud, c.dtor_spin, c.dtor_immune];
export const tick = (c: CarRules, ch: number, drifting: boolean, turning: boolean): CarRules => R.Tick(c, ch, drifting, turning);
export const tier = (drift: number): number => R.Tier(drift);
export const tierTicks = (t: number, ch: number): number => R.TierTicks(t, ch);
export const boostCap = (ch: number): number => R.BoostCap(ch);
export const giveBoost = (c: CarRules, ch: number, t: number): CarRules => R.GiveBoost(c, ch, t);
export const releaseDrift = (c: CarRules, ch: number): CarRules => R.ReleaseDrift(c, ch);
export const attack = (c: CarRules, ch: number, kind: number) => {
  const h = R.Attack(c, ch, kind);
  return { car: h.dtor_car as CarRules, landed: h.dtor_landed as boolean, broke: h.dtor_broke as boolean };
};
export const bump = (c: CarRules, ch: number): CarRules => R.Bump(c, ch);
export const useItem = (c: CarRules, ch: number, forward: boolean, hasTarget: boolean) => {
  const u = R.UseItem(c, ch, forward, hasTarget);
  return { car: u.dtor_car as CarRules, what: u.dtor_what as number };
};
export const spendSwap = (c: CarRules, ch: number): CarRules => R.SpendSwap(c, ch);
export const swapDone = (c: CarRules, ch: number): CarRules => R.SwapDone(c, ch);
export const calmHit = (c: CarRules, ch: number): CarRules => R.CalmHit(c, ch);
export const pickUp = (c: CarRules, ch: number, item: number): CarRules => R.PickUp(c, ch, item);
export const calmDown = (c: CarRules, ch: number): CarRules => R.CalmDown(c, ch);
export const chance = (rank: number, late: boolean, item: number): number => R.Chance(rank, late, item);
export const fieldRank = (place: number, field: number): number => R.FieldRank(Math.max(1, Math.min(8, place)), Math.max(1, Math.min(8, field)));
export const roll = (rank: number, late: boolean, r: number): number => R.Roll(rank, late, r);
export const catchUp = (gap: number, boosting: boolean): number => R.CatchUp(Math.max(0, Math.min(1000000, Math.round(gap))), boosting);

export const prog = (lap: number, cp: number, pos: number): Prog => Rules.Prog.create_Prog(lap, cp, pos);
export const total = (p: Prog): number => R.Total(p);
export const advance = (p: Prog, sector: number, pos: number): Prog => R.Advance(p, sector, pos);
export const isLate = (p: Prog): boolean => R.Late(p);
export const places = (keys: number[]): number[] => arr(R.Places(seq(keys)));
export const swapProgress = (ps: Prog[], a: number, b: number): Prog[] => arr(R.SwapProgress(seq(ps), a, b));
export const swapTarget = (order: number[], me: number, gaps: number[], able: boolean[], late: boolean): number =>
  R.SwapTarget(seq(order), me, seq(gaps), seq(able), late);
export const raceOver = (first: number, now: number, humansLeft: number): boolean => R.RaceOver(first, now, humansLeft);
export const points = (place: number): number => R.Points(place);
export const addRace = (scores: number[], order: number[]): number[] => arr(R.AddRace(seq(scores), seq(order)));
export const champion = (scores: number[], last: number[]): number => R.Champion(seq(scores), seq(last));
export const nextGrid = (order: number[]): number[] => arr(R.NextGrid(seq(order)));
export const assign = (picks: number[], first: number[]): number[] => arr(R.Assign(seq(picks), seq(first)));
