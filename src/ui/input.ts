// Thumbs, tilt and keys. Two thumbs never leave their place: right holds the
// gas, left holds the drift and flicks items up or down, the phone itself steers.
import type { Input } from '../sim/kin';
export interface Options { tilt: boolean; sense: number }
const SENSE = [32, 25, 18];
export class Controls {
  touch = false; opt: Options = { tilt: true, sense: 1 }; tiltOk = false; private seen = 0; /** which way the race stage faces the phone: 90 or 270 */ lock = 90; private centre = 0; private raw = 0; private keys = new Set<string>();
  private left: { id: number; x: number; y: number; ox: number; t: number; flicked: boolean; track: { x: number; y: number; t: number }[] } | null = null; private right: { id: number; y: number; flicked: boolean; track: { x: number; y: number; t: number }[] } | null = null; private regrip = 0; throwItem: (forward: boolean) => void = () => {}; onKey: (k: string) => void = () => {}; /** menus get the key first; true means it was used */ menu: (k: string) => boolean = () => false; /** the window stopped listening to the keyboard */ away: () => void = () => {}; live = false; private smooth = 0; rot = 0; pad: { x: number; y: number; v: number } | null = null; tiltDead: () => void = () => {};
  constructor(el: HTMLElement) {
    // Some Chinese input methods hide the key's place on the board, so fall back to its letter.
    const NAMES: Record<string, string> = { ' ': 'Space', Enter: 'Enter', s: 'KeyS', ArrowDown: 'ArrowDown', w: 'KeyW', a: 'KeyA', d: 'KeyD', e: 'KeyE', q: 'KeyQ', Escape: 'Escape', ArrowUp: 'ArrowUp', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight' }, code = (e: KeyboardEvent) => e.code || NAMES[e.key.length === 1 ? e.key.toLowerCase() : e.key] || (e.keyCode >= 65 && e.keyCode <= 90 ? 'Key' + String.fromCharCode(e.keyCode) : '');
    addEventListener('keydown', (e) => { const T = e.target as HTMLInputElement | null, c = code(e); if (T?.tagName === 'INPUT') { if (c === 'Escape' || c === 'ArrowUp' || c === 'ArrowDown') this.menu(c); return; } if (!c || e.ctrlKey || e.metaKey || e.altKey) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c) || (c === 'Enter' && !this.live)) e.preventDefault(); const fresh = !this.keys.has(c); this.touch = false; this.keys.add(c); if (e.repeat || !fresh) return; if (this.live) { if (c === 'KeyE') this.throwItem(true); if (c === 'KeyQ') this.throwItem(false); } if (!this.menu(c)) this.onKey(c); });
    addEventListener('keyup', (e) => this.keys.delete(code(e))); addEventListener('blur', () => { this.keys.clear(); this.left = this.right = null; this.away(); });
    const o = { passive: false } as const; el.addEventListener('touchstart', (e) => this.down(e), o); el.addEventListener('touchmove', (e) => this.move(e), o); el.addEventListener('touchend', (e) => this.up(e), o); el.addEventListener('touchcancel', (e) => this.up(e), o);
    addEventListener('deviceorientation', (e) => { if (e.beta === null || e.gamma === null) return; this.seen = performance.now(); this.tiltOk = true; this.gravity(e.beta, e.gamma); });
    this.touch = matchMedia('(pointer: coarse)').matches;
  }
  /** Which way is up, as the phone feels it: x to its right edge, y to its top edge. */
  private ux = 0; private uy = 0; private mean = 0;
  private gravity(beta: number, gamma: number) { const b = (beta * Math.PI) / 180, g = (gamma * Math.PI) / 180; this.ux = -Math.cos(b) * Math.sin(g); this.uy = Math.sin(b); this.raw = this.angle(); this.mean += (this.raw - this.mean) * 0.12; }
  /** How far the right side of the picture dips, in degrees. Level is always 0. */
  private angle() { const right = this.lock === 90 ? -this.uy : this.lock === 270 ? this.uy : this.lock === 180 ? -this.ux : this.ux; return (Math.asin(Math.max(-1, Math.min(1, -right))) * 180) / Math.PI; }
  private lift(lock: number) { return lock === 90 ? this.ux : lock === 270 ? -this.ux : lock === 180 ? -this.uy : this.uy; }
  /** Of two ways to hold it, the one gravity agrees with. A phone lying flat cannot tell, so keep the guess. */
  choose(a: number, b: number, guess: number) { const d = this.lift(a) - this.lift(b); return performance.now() - this.seen > 1000 || Math.abs(d) < 0.7 ? guess : d > 0 ? a : b; }
  /** Clearly still held upright. A phone lying flat is not. */
  get upright() { return performance.now() - this.seen < 1000 && this.uy > 0.5 && this.uy > Math.abs(this.ux) * 1.4; }
  setLock(l: number) { if (l === this.lock) return; this.lock = l; this.raw = this.mean = this.angle(); this.smooth = 0; }
  /** Must be called from a tap. False means: use the thumb instead. */
  async allowTilt(): Promise<boolean> {
    const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined; if (!this.touch || !this.opt.tilt) return false; if (!D) return false;
    try { if (D.requestPermission && (await D.requestPermission()) !== 'granted') return false; } catch { return false; }
    const t = performance.now(); while (performance.now() - t < 1000) { if (this.seen > t - 200) return true; await new Promise((r) => setTimeout(r, 50)); } return false;
  }
  get tilting() { return this.touch && this.opt.tilt && this.tiltOk; }
  /** Take how it is held now as straight ahead, but never far from level: level must feel level. */
  calibrate() { this.centre = Math.max(-7, Math.min(7, this.mean)); }
  level() { this.centre = 0; this.smooth = 0; }
  private at(t: Touch) { const w = innerWidth, h = innerHeight; switch (this.rot) { case 90: return { x: t.clientY, y: w - t.clientX, w: h }; case 270: return { x: h - t.clientY, y: t.clientX, w: h }; case 180: return { x: w - t.clientX, y: h - t.clientY, w }; default: return { x: t.clientX, y: t.clientY, w }; } }
  private down(e: TouchEvent) { this.touch = true; if (!this.live || (e.target as HTMLElement).closest('button')) return; e.preventDefault(); const now = performance.now(); for (const t of Array.from(e.changedTouches)) { const p = this.at(t); if ((p.x < p.w / 2) === this.tilting) this.regrip = 0; if (p.x < p.w / 2) { if (!this.left) this.left = { id: t.identifier, x: p.x, y: p.y, ox: p.x, t: now, flicked: false, track: [{ x: p.x, y: p.y, t: now }] }; } else if (!this.right) this.right = { id: t.identifier, y: p.y, flicked: false, track: [{ x: p.x, y: p.y, t: now }] }; } }
  private move(e: TouchEvent) {
    if (!this.live) return; e.preventDefault(); const now = performance.now(); for (const t of Array.from(e.changedTouches)) { const p = this.at(t); for (const [s, side] of [[this.left, 'l'], [this.right, 'r']] as const) { if (!s || s.id !== t.identifier) continue; s.track.push({ x: p.x, y: p.y, t: now }); while (s.track.length > 1 && now - s.track[0].t > 150) s.track.shift(); if (side === 'l') this.left!.x = p.x; if ((side === 'l') !== this.tilting) continue; const far = s.track.reduce((m, q) => (Math.abs(p.y - q.y) > Math.abs(m) ? p.y - q.y : m), 0); if (!s.flicked && Math.abs(far) > 40) { s.flicked = true; this.throwItem(far < 0); } } }
  }
  private up(e: TouchEvent) { const now = performance.now(); for (const t of Array.from(e.changedTouches)) { if (this.left?.id === t.identifier) { if (this.left.flicked && this.tilting) this.regrip = now + 250; this.left = null; } if (this.right?.id === t.identifier) { if (this.right.flicked && !this.tilting) this.regrip = now + 250; this.right = null; } } }
  read(dt: number): Input {
    const now = performance.now(), K = this.keys, on = (...c: string[]) => c.some((x) => K.has(x)); this.pad = null;
    if (!this.touch || K.size) { const g = (on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0); this.smooth += (g - this.smooth) * Math.min(1, dt * (g === 0 ? 16 : 11)); if (Math.abs(this.smooth) < 0.02) this.smooth = 0; return { steer: this.smooth, gas: on('KeyW', 'ArrowUp'), drift: on('Space') }; }
    if (this.tilting) { if (now - this.seen > 1000) { this.tiltOk = false; this.tiltDead(); } let a = this.raw - this.centre; const dead = 1.4; a = Math.abs(a) < dead ? 0 : a - Math.sign(a) * dead; const v = Math.max(-1, Math.min(1, a / (SENSE[this.opt.sense] - dead))); this.smooth += (v - this.smooth) * Math.min(1, dt * 22); return { steer: this.smooth, gas: !!this.right, drift: this.held(this.left, now) }; }
    let v = 0; if (this.left) { v = Math.max(-1, Math.min(1, (this.left.x - this.left.ox) / [80, 62, 46][this.opt.sense])); this.pad = { x: this.left.ox, y: this.left.y, v }; } this.smooth += (v - this.smooth) * Math.min(1, dt * 24); return { steer: this.smooth, gas: true, rev: !!this.right, drift: this.held(this.right, now) };
  }
  /** A flick is over in a blink: a held thumb stays a drift, and so does one that comes straight back. */
  private held(s: { flicked: boolean } | null, now: number) { return !!s || (this.drifting && now < this.regrip); }
  drifting = false;
  /** Pressed right now, for the start boost without a gas thumb. */
  get rightDown() { return !!this.right; } get leftDown() { return !!this.left; }
  clear() { this.left = this.right = null; this.keys.clear(); this.regrip = 0; }
}
