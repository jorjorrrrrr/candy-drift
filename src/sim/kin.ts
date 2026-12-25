// How a car moves. This is the part that is tuned by feel; it is not proved.
// It lives in road coordinates, so it is cheap, never tunnels through a wall
// and costs only a handful of numbers to send to a friend.
import { main, plank, L, HALF, PLANK_HALF, PLANK_A, PLANK_B, PLANK_SIDE, RAMP, BELTS, FALLS, JETS, ICE, fallDown, jetUp, within, type Frame } from './track';

export const DT = 1 / 60;
export const TOP = 40;

/** rev: the start-boost press when the gas is automatic. */
export interface Input { steer: number; gas: boolean; drift: boolean; rev?: boolean }
export interface Stats { top: number; accel: number; turn: number; weight: number; boost: number }
/** 0 pudding, 1 macaron, 2 chili candy, 3 marshmallow, 4 donut, 5 ice cream, 6 popping candy, 7 chocolate */
export const STATS: Stats[] = [
  { top: 1.0, accel: 1.0, turn: 1.0, weight: 1.0, boost: 1.0 },
  { top: 0.99, accel: 1.0, turn: 1.0, weight: 0.95, boost: 1.0 },
  { top: 1.01, accel: 1.0, turn: 0.95, weight: 1.0, boost: 1.0 },
  { top: 1.0, accel: 0.95, turn: 0.98, weight: 1.7, boost: 1.0 },
  { top: 1.0, accel: 1.0, turn: 1.05, weight: 0.95, boost: 0.97 },
  { top: 0.99, accel: 1.02, turn: 1.0, weight: 0.95, boost: 1.0 },
  { top: 0.995, accel: 1.05, turn: 1.02, weight: 0.7, boost: 1.0 },
  { top: 1.0, accel: 0.98, turn: 0.98, weight: 1.15, boost: 1.0 },
];

export interface Kin {
  s: number; lat: number; h: number; v: number;    // along, across, heading against the road, speed
  y: number; vy: number;                           // height above the road
  path: 0 | 1;                                     // main road or wafer plank
  drift: -1 | 0 | 1; slip: number; hop: number;    // which way it slides, how far the tail hangs out
  steer: number;                                   // smoothed, for the wheels and the lean
  rescue: number;                                  // ticks left in the cotton candy cloud
  stuck: number; wrong: number; pressed: number;
  slide: number;                                   // which way it really travels; differs from h only on ice
}
export const newKin = (s: number, lat: number): Kin => ({ s, lat, h: 0, v: 0, y: 0, vy: 0, path: 0, drift: 0, slip: 0, hop: 0, steer: 0, rescue: 0, stuck: 0, wrong: 0, pressed: 0, slide: 0 });

/** What the rules say about the car right now. */
export interface Mods { boost: boolean; spin: boolean; grains: boolean; cloud: boolean; catchUp: number; go: boolean; pace: number; now?: number }
export interface Moved { wall: number; landed: number; fell: boolean; jumped: boolean; turning: boolean; reset: boolean; splash: boolean; jet: boolean }
const f: Frame = {} as Frame;
export const roadOf = (k: Kin) => (k.path ? plank : main);
/** Where the car is round the lap even while it is on the plank. */
export const mainS = (k: Kin) => (k.path ? PLANK_A + (k.s / plank.length) * (PLANK_B - PLANK_A) : k.s);

export function step(k: Kin, inp: Input, m: Mods, st: Stats): Moved {
  const out: Moved = { wall: 0, landed: 0, fell: false, jumped: false, turning: false, reset: false, splash: false, jet: false };
  if (k.rescue > 0) { k.rescue--; k.v = 0; k.y = 1.2 * (k.rescue / 90) * 4; k.drift = 0; k.slip *= 0.9; if (k.rescue === 0) { k.y = 0; k.v = TOP * 0.45; } return out; }
  const road = roadOf(k); road.frame(k.s, f);
  let steer = m.spin ? 0 : Math.max(-1, Math.min(1, inp.steer));
  k.steer += (steer - k.steer) * 0.28;

  // ---- speed
  const top = TOP * st.top * m.pace * (1 + m.catchUp / 1000) * (m.boost ? 1 + 0.3 * st.boost : 1) * (m.grains ? 0.7 : 1);
  if (m.spin && !m.grains) k.v *= 0.955;
  else if (!m.go) k.v = 0;
  else if (inp.gas) {
    if (k.v < top) k.v = Math.min(top, k.v + (m.boost ? 62 : 21 * st.accel * (1.18 - 0.75 * (k.v / top))) * DT);
    else k.v += (top - k.v) * (m.boost ? 0.05 : 0.028);
  } else k.v = Math.max(0, k.v - 13 * DT);
  // a slide costs a hair of speed; that is what the boost pays back
  if (k.drift && !m.boost) k.v -= k.v * 0.0009;

  // ---- drift: press, hop, slide the way you are steering
  if (inp.drift) k.pressed++; else k.pressed = 0;
  if (inp.drift && !k.drift && !m.spin && k.v > 13 && k.y <= 0.05 && Math.abs(k.steer) > 0.12 && k.pressed >= 7) { k.drift = k.steer > 0 ? 1 : -1; k.hop = 1; }
  if ((!inp.drift || m.spin || k.v < 9) && k.drift) k.drift = 0;
  k.hop = Math.max(0, k.hop - 0.085);

  // ---- turning
  const grip = Math.min(1, k.v / 14) * st.turn * (k.y > 0.3 ? 0.35 : 1);
  const w = k.drift ? (k.drift * 1.12 + k.steer * 0.98) * grip : k.steer * (1.42 - 0.12 * Math.min(1, k.v / TOP)) * grip;
  const now = m.now ?? 0, icy = !k.path && k.y < 0.3 && ICE.some((z) => within(k.s, z.s, z.len));
  const ds = (k.v * Math.cos(k.h) * DT) / Math.max(0.35, 1 - f.k * k.lat);
  k.h += w * DT - f.k * ds;
  // let go of the wheel and the car settles along the road by itself
  if (!k.drift && Math.abs(steer) < 0.08) k.h *= 1 - 0.035 * Math.min(1, k.v / 20);
  while (k.h > Math.PI) k.h -= 2 * Math.PI; while (k.h < -Math.PI) k.h += 2 * Math.PI;
  k.slip += ((k.drift ? k.drift * (0.42 + 0.16 * k.drift * k.steer) : k.steer * 0.07) - k.slip) * (k.drift ? 0.13 : 0.16);
  out.turning = !!k.drift && w * k.drift > 0.3;
  // on ice the car goes on travelling the old way for a moment; a slide needs less of it
  k.slide += (k.h - k.slide) * (icy ? (k.drift ? 0.095 : 0.075) : 0.5); if (Math.abs(k.h - k.slide) > 1.2) k.slide = k.h;
  const s0 = k.s; k.s += ds; k.lat += k.v * Math.sin(icy ? k.slide : k.h) * DT;
  if (!k.path && k.y < 0.2) {
    for (const b of BELTS) if (within(k.s, b.s, b.len)) k.lat += b.push * DT;
    for (const j of JETS) if (Math.abs(main.wrap(k.s - j.s + 50) - 50) < 2.6 && Math.abs(k.lat - j.lat) < 2.5 && jetUp(j, now) > 0.5) { k.vy = 15.5; k.y = 0.05; out.jet = true; }
  }
  if (!k.path && k.y < 6) for (const c of FALLS) { const d = main.wrap(c.s - s0); if (d <= ds && ds > 0 && fallDown(c, k.lat < 0 ? -1 : 1, now) > 0.6) { k.v *= 0.5; k.drift = 0; out.splash = true; } }

  // ---- up and down
  if (k.y > 0 || k.vy > 0) { k.vy -= 34 * DT; k.y += k.vy * DT; if (k.y <= 0) { out.landed = -k.vy; k.y = 0; k.vy = 0; } }
  if (!k.path) {
    const r = k.s - RAMP.s;
    if (r > 0 && r < RAMP.len && k.y <= 0.02 && k.v > 16) { /* on the ramp: the drawing lifts the car */ }
    else if (r >= RAMP.len && r - ds < RAMP.len && k.v > 16) { k.y = RAMP.rise; k.vy = 7.5 + k.v * 0.13; out.jumped = true; }
  }

  // ---- edges
  if (!k.path) {
    const edge = HALF - 1.25, a = k.s - PLANK_A;
    if (a > -4 && a < 15 && k.lat * PLANK_SIDE > edge - 1.4 && k.h * PLANK_SIDE > 0.04 && k.v > 5) {
      const p = main.frame(k.s), x = p.x + p.rx * k.lat, y = p.y + p.ry * k.lat, z = p.z + p.rz * k.lat, q = plank.project(x, y, z, 12, 18), g = plank.frame(q.s);
      k.h = angle(p, g, k.h); k.path = 1; k.s = q.s; k.lat = Math.max(-1.6, Math.min(1.6, q.lat)); k.h *= 0.3;
    } else if (Math.abs(k.lat) > edge) {
      const side = Math.sign(k.lat), into = Math.max(0, Math.sin(k.h) * side);
      k.lat = side * edge; out.wall = into * k.v;
      k.v *= 1 - Math.min(0.32, into * 0.55); k.h = -side * Math.min(0.12, into * 0.35);
      if (into > 0.5) k.drift = 0;
    }
  } else {
    if (k.s >= plank.length - 0.5) {
      const p = plank.frame(plank.length - 0.6), x = p.x + p.rx * k.lat, y = p.y + p.ry * k.lat, z = p.z + p.rz * k.lat, q = main.project(x, y, z, PLANK_B, 10), g = main.frame(q.s);
      k.h = angle(p, g, k.h); k.path = 0; k.s = q.s; k.lat = Math.max(-HALF + 1.4, Math.min(HALF - 1.4, q.lat));
    } else if (k.s < 0) k.s = 0;
    else if (Math.abs(k.lat) > PLANK_HALF + 0.5 && k.y < 0.1) { out.fell = true; const s = mainS(k); k.path = 0; k.s = s; k.lat = 0; k.h = 0; k.v = 0; k.rescue = 90; k.drift = 0; }
  }
  if (!k.path) k.s = main.wrap(k.s);

  // ---- never stuck, never the wrong way for long
  const back = Math.abs(k.h) > 2;
  k.wrong = back && k.v > 2 ? k.wrong + 1 : 0;
  k.stuck = m.go && inp.gas && !m.spin && k.v < TOP * 0.05 ? k.stuck + 1 : 0;
  if (k.wrong > 90 || k.stuck > 120) { k.lat = 0; k.h = 0; k.v = TOP * 0.3; k.wrong = k.stuck = 0; k.drift = 0; if (k.path) { k.s = mainS(k); k.path = 0; } out.reset = true; }
  return out;
}
/** Carry a heading over from one road to another. */
function angle(a: Frame, b: Frame, h: number) {
  const turn = Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz);
  return h - turn;
}
/** How much the ramp lifts a car that is still on it. */
export const rampLift = (s: number) => { const r = main.wrap(s - RAMP.s); return r > 0 && r < RAMP.len ? RAMP.rise * Math.pow(r / RAMP.len, 1.5) : 0; };
export { L };
