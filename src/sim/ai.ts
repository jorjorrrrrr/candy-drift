// The computer drivers. They use the same car and the same controls as you;
// only how well they drift and how tidy their line is changes.
import { main, plank, HALF, PLANK_A, PLANK_SIDE, PADS, JAR_ROWS, jarLat, JARS_PER_ROW, FALLS, fallSide, BELTS, ICE, within } from './track';
import { mainS, TOP, type Input, type Kin } from './kin';
import { tier } from '../rules';

export interface Brain { lane: number; wobble: number; plank: boolean; wait: number; jar: number; seed: number }
export const newBrain = (i: number, rnd: () => number): Brain => ({ lane: (rnd() - 0.5) * 6, wobble: rnd() * 6.28, plank: false, wait: 60 + Math.floor(rnd() * 180), jar: Math.floor(rnd() * JARS_PER_ROW), seed: i });

/** level: the best drift it goes for. 1 white (relaxed), 2 pink (normal), 3 gold (chasing). */
export function think(b: Brain, k: Kin, drift: number, level: number, clouded: boolean, item: number, now: number, avoid: { s: number; lat: number }[], rnd: () => number): Input {
  const road = k.path ? plank : main, ms = mainS(k);
  if (now % 240 === b.seed * 30) { b.lane = (rnd() - 0.5) * 7; b.jar = Math.floor(rnd() * JARS_PER_ROW); }
  const look = 9 + k.v * 0.42, kNow = road.curve(k.s + k.v * 0.12), kAhead = road.curve(k.s + look), kFar = road.curve(k.s + look * 1.9);
  // cut towards the inside, keep a lane of its own
  let want = k.path ? 0 : Math.max(-HALF + 2.3, Math.min(HALF - 2.3, (kAhead + kFar) * 95 + b.lane * 0.55));
  if (!k.path) {
    if (!item) for (const r of JAR_ROWS) { const d = main.wrap(r - ms); if (d < 55) want = jarLat(b.jar); }
    for (const p of PADS) { const d = main.wrap(p.s - ms); if (d < 50 && (b.seed + Math.floor(now / 2000)) % 3 === 0) want = p.lat; }
    const toPlank = main.wrap(PLANK_A - ms);
    if (toPlank > 60 && toPlank < 64) b.plank = level === 3 && rnd() < 0.35;
    if (b.plank && toPlank < 60) want = PLANK_SIDE * (HALF - 1);
    if (toPlank > 100) b.plank = b.plank && toPlank > main.length - 40;
    if (b.plank && toPlank > main.length - 14) want = PLANK_SIDE * HALF;
    for (const f of FALLS) { const d = main.wrap(f.s - ms); if (d < 62) { const side = fallSide(f, now + (d / Math.max(12, k.v)) * 60 + (level === 1 ? 26 * Math.sin(b.wobble + now * 0.01) : 0)); want = -side * 4.3; } }
    for (const z of BELTS) if (within(ms, z.s - 6, z.len + 6)) want -= Math.sign(z.push) * 2.2;
    for (const a of avoid) { const d = main.wrap(a.s - ms); if (d < 32 && Math.abs(a.lat - k.lat) < 2.6 && level > 1) want = a.lat > 0 ? a.lat - 4 : a.lat + 4; }
  }
  const sloppy = (level === 3 ? 0.12 : level === 2 ? 0.5 : 1.1) * Math.sin(now * 0.021 + b.wobble) + (clouded ? 3.4 * Math.sin(now * 0.05 + b.wobble) : 0);
  // going for the plank: straight on where the road turns away
  const near = b.plank && !k.path ? main.wrap(PLANK_A - ms) : -1, past = near > main.length - 16, off = past || (near >= 0 && near < look), kA = off ? (past ? 0 : kNow) : kAhead, kN = past ? kNow * 0.5 : kNow;
  const heading = Math.atan2(want + sloppy - k.lat, look * (off || (near >= 0 && near < 60) ? 0.7 : 1.15));
  const icy = !k.path && ICE.some((z) => within(ms, z.s, z.len)), need = kA * k.v * 0.62 + kN * k.v * 0.38 + (heading - (icy ? k.slide * 0.55 + k.h * 0.45 : k.h)) * (icy ? 2.3 : 3.1);
  // drift when the corner is long and tight enough
  const bend = (Math.abs(kNow) + Math.abs(kAhead)) / 2, same = kNow * kAhead > 0;
  let hold = !!k.drift;
  if (!hold) hold = !k.path && !(near >= 0 && (near < 45 || past)) && same && bend > (level === 1 ? 0.019 : 0.0135) && k.v > TOP * 0.55 && !clouded && Math.abs(k.steer) > 0.1 && Math.sign(k.steer) === Math.sign(kAhead) && Math.abs(k.lat + Math.sign(kAhead) * 1.5) < HALF - 1;
  else {
    const goal = Math.min(3, level), done = tier(drift) >= goal, straight = kAhead * k.drift < 0.003 && kFar * k.drift < 0.006;
    if (done && bend < 0.02) hold = false;
    if (kAhead * k.drift < -0.009) hold = false; // the road bends the other way now
    if (straight && (tier(drift) > 0 || Math.abs(k.h) > 0.5)) hold = false;
    if (k.lat * k.drift > HALF - 2.4 && k.h * k.drift > 0.1) hold = false;
  }
  const steer = k.drift && hold ? (need / Math.max(0.5, Math.min(1, k.v / 14)) - k.drift * 1.12) / 0.98 : need / 1.32;
  return { steer: Math.max(-1, Math.min(1, steer)), gas: true, drift: hold };
}
