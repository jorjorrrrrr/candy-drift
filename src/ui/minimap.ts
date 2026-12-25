// The whole course at a glance: where the road bends next, and where everyone is.
import { main, plank, START_S, L } from '../sim/track';
import { mainS } from '../sim/kin';
import type { Race } from '../sim/race';
import { LOOKS } from '../render/karts';
const W = 192, H = 148;
export class MiniMap {
  el = document.createElement('canvas'); private g = this.el.getContext('2d')!; private base = document.createElement('canvas'); private k = 1; private ox = 0; private oz = 0; private wait = 0; private faces: HTMLImageElement[] = []; private px = 2;
  /** where the cars were last drawn, for the tests */ dots: { i: number; x: number; y: number }[] = [];
  constructor() { this.el.className = 'map'; this.el.setAttribute('aria-hidden', 'true'); }
  private at(x: number, z: number): [number, number] { return [(x - this.ox) * this.k + W / 2, (z - this.oz) * this.k + H / 2]; }
  spot(s: number): [number, number] { const f = main.frame(s); return this.at(f.x, f.z); }
  begin(r: Race, faces: string[]) {
    this.px = Math.min(3, Math.max(2, window.devicePixelRatio || 1)); for (const c of [this.el, this.base]) { c.width = W * this.px; c.height = H * this.px; } let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let s = 0; s < L; s += 8) { const f = main.frame(s); a = Math.min(a, f.x); b = Math.max(b, f.x); c = Math.min(c, f.z); d = Math.max(d, f.z); }
    this.ox = (a + b) / 2; this.oz = (c + d) / 2; this.k = Math.min((W - 30) / (b - a), (H - 30) / (d - c)); const g = this.base.getContext('2d')!; g.setTransform(this.px, 0, 0, this.px, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
    const line = (len: number, p: (s: number) => [number, number]) => { g.beginPath(); for (let s = 0; s <= len; s += 6) { const [x, y] = p(s); if (s) g.lineTo(x, y); else g.moveTo(x, y); } }, small = (s: number) => { const f = plank.frame(s); return this.at(f.x, f.z); };
    line(plank.length, small); g.strokeStyle = '#2b1547'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#f0b46a'; g.lineWidth = 2.4; g.stroke(); line(L + 6, (s) => this.spot(s)); g.strokeStyle = '#2b1547'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#fff6ea'; g.lineWidth = 6.5; g.stroke();
    const f = main.frame(START_S), [x, y] = this.spot(START_S); g.beginPath(); g.moveTo(x - f.rx * 8, y - f.rz * 8); g.lineTo(x + f.rx * 8, y + f.rz * 8); g.strokeStyle = '#2b1547'; g.lineWidth = 4; g.stroke(); this.faces = r.cars.map((q) => { const i = new Image(); i.src = faces[q.ch]; return i; }); this.wait = 0;
  }
  draw(r: Race, me: number, dt: number) {
    this.wait -= dt; if (this.wait > 0) return; this.wait = 0.05; const g = this.g; g.setTransform(this.px, 0, 0, this.px, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(this.base, 0, 0, W, H); g.lineJoin = g.lineCap = 'round';
    // the stretch I am about to drive, fading out
    const s0 = mainS(r.cars[me].k), far = 210; for (let i = 0; i < 14; i++) { g.beginPath(); for (let j = 0; j <= 3; j++) { const [x, y] = this.spot(s0 + 6 + ((i + j / 3) * far) / 14); if (j) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = `rgba(23,190,160,${1 - i / 15})`; g.lineWidth = 6.5; g.stroke(); }
    this.dots = []; for (const i of [...r.order].reverse()) if (i !== me && !r.absent[i]) this.dot(r, i, false); this.dot(r, me, true);
  }
  private dot(r: Race, i: number, big: boolean) {
    const k = r.cars[i].k, f = (k.path ? plank : main).frame(k.s), [x, y] = this.at(f.x + f.rx * k.lat, f.z + f.rz * k.lat), g = this.g, R = big ? 9.5 : r.cars[i].human ? 7.5 : 6; this.dots.push({ i, x, y });
    if (big) { const a = Math.atan2(f.tz, f.tx); g.beginPath(); g.moveTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17); g.lineTo(x + Math.cos(a + 2.0) * 10.5, y + Math.sin(a + 2.0) * 10.5); g.lineTo(x + Math.cos(a - 2.0) * 10.5, y + Math.sin(a - 2.0) * 10.5); g.closePath(); g.fillStyle = '#f2467a'; g.strokeStyle = '#2b1547'; g.lineWidth = 2.5; g.stroke(); g.fill(); }
    g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = big ? '#fff' : LOOKS[r.cars[i].ch].ui; g.fill(); g.strokeStyle = big ? '#f2467a' : r.cars[i].human ? '#fff' : '#2b1547'; g.lineWidth = big ? 3 : 2; g.stroke(); const im = this.faces[i]; if (im?.complete && im.naturalWidth && (big || r.cars[i].human)) g.drawImage(im, x - R * 0.95, y - R * 1.0, R * 1.9, R * 1.9);
  }
}
