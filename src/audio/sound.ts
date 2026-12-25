// Every sound is made here, from oscillators and noise. No files, no samples.
import type { Ev, Race } from '../sim/race';
import { main, plank, TRACK } from '../sim/track';
import { tier } from '../rules';
type T = OscillatorType;
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** How each driver sounds: pitch, wobble, and whether it goes up or down. */
const VOICE = [
  { f: 330, wob: 26, w: 'triangle', win: [0, 5, 9, 12], ouch: [7, 2, 5, -1] }, { f: 247, wob: 6, w: 'square', win: [0, 7], ouch: [2, 0] }, { f: 220, wob: 34, w: 'sawtooth', win: [0, 4, 12, 16], ouch: [14, 10, 5] }, { f: 131, wob: 4, w: 'triangle', win: [0, 3, 5], ouch: [0, -3, -5] },
  { f: 392, wob: 14, w: 'triangle', win: [0, 4, 7, 4, 7, 12], ouch: [9, 7, 9, 2] }, { f: 440, wob: 18, w: 'triangle', win: [0, 7, 12, 11], ouch: [12, 16, 9] }, { f: 587, wob: 40, w: 'square', win: [0, 12, 7, 19], ouch: [12, 0, 12, -5] }, { f: 165, wob: 5, w: 'sawtooth', win: [0, 2, 0], ouch: [3, 1, -4] },
] as const;

export class Sound {
  ctx: AudioContext | null = null; private out!: GainNode; private mus!: GainNode; private sfx!: GainNode; private lp!: BiquadFilterNode; private duck!: GainNode; private noiseBuf!: AudioBuffer; vol = { music: 0.6, sfx: 0.9 };
  private eng: { o: OscillatorNode; o2: OscillatorNode; lfo: OscillatorNode; g: GainNode; f: BiquadFilterNode; car: number }[] = []; private rust!: { g: GainNode; f: BiquadFilterNode }; private lastTier = 0; private wind!: GainNode;
  // music
  private next = 0; private step = 0; private layer = -1; private bpm = 126; private key = 0; private playing = false; private muffled = false; private chainT = 0; private place = 0;
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return; const c = (this.ctx = new AC({ latencyHint: 'interactive' })); try { (navigator as unknown as { audioSession?: { type: string } }).audioSession!.type = 'playback'; } catch { /* only some iPhones have it */ }
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.out = c.createGain(); this.out.gain.value = 0.85; this.lp.connect(comp); comp.connect(this.out); this.out.connect(c.destination);
    this.duck = c.createGain(); this.duck.connect(this.lp); this.mus = c.createGain(); this.mus.connect(this.duck); this.sfx = c.createGain(); this.sfx.connect(this.lp); this.volumes(this.vol.music, this.vol.sfx);
    const b = (this.noiseBuf = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (let i = 0; i < 3; i++) { // gummy engines: soft toots that crowd together as you speed up
      const o = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator(), am = c.createGain(), dep = c.createGain(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'triangle'; o2.type = 'square'; lfo.type = 'sine'; am.gain.value = 0.5; dep.gain.value = 0.5; lfo.connect(dep); dep.connect(am.gain); f.type = 'lowpass'; f.Q.value = 5; const h = c.createGain(); h.gain.value = 0.22; o.connect(am); o2.connect(h); h.connect(am); am.connect(f); f.connect(g); g.gain.value = 0; g.connect(this.sfx); o.start(); o2.start(); lfo.start(); this.eng.push({ o, o2, lfo, g, f, car: -1 });
    }
    const loop = (type: BiquadFilterType, fr: number, q: number) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = fr; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.sfx); s.start(); return { g, f }; };
    this.rust = loop('bandpass', 5200, 0.9); this.wind = loop('bandpass', 700, 0.6).g; if (c.state !== 'running') void c.resume();
  }
  volumes(m: number, s: number) { this.vol = { music: m, sfx: s }; if (this.ctx) { this.mus.gain.value = m * 0.62; this.sfx.gain.value = s; } }
  sleep(on: boolean) { if (!this.ctx) return; if (on) void this.ctx.suspend(); else void this.ctx.resume(); }

  private env(g: GainNode, t: number, a: number, d: number, v: number) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  tone(f: number, dur: number, v: number, o: { type?: T; to?: number; at?: number; a?: number; bus?: AudioNode; lp?: number; det?: number } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (o.at ?? 0), s = c.createOscillator(), g = c.createGain(); s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + dur); if (o.det) s.detune.value = o.det; this.env(g, t, o.a ?? 0.004, dur, v); let n: AudioNode = s; if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; s.connect(l); n = l; } n.connect(g); g.connect(o.bus ?? this.sfx); s.start(t); s.stop(t + dur + (o.a ?? 0) + 0.05);
  }
  noise(dur: number, v: number, o: { type?: BiquadFilterType; f?: number; to?: number; q?: number; at?: number; a?: number; bus?: AudioNode } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (o.at ?? 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; f.type = o.type ?? 'bandpass'; f.Q.value = o.q ?? 1; f.frequency.setValueAtTime(o.f ?? 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur); this.env(g, t, o.a ?? 0.003, dur, v); s.connect(f); f.connect(g); g.connect(o.bus ?? this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.1);
  }
  private quiet(d = 0.35, to = 0.45) { if (!this.ctx) return; const t = this.ctx.currentTime, g = this.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.015); g.setTargetAtTime(1, t + d, 0.14); }
  cry(ch: number, win: boolean, v = 1) { const k = VOICE[ch], c = this.ctx; if (!c) return; const seq = win ? k.win : k.ouch; let at = 0.03; for (const n of seq) { const f = k.f * 2 ** (n / 12), d = win ? 0.13 : 0.1, t = c.currentTime + at, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), b1 = c.createBiquadFilter(); o.type = k.w; o.frequency.setValueAtTime(f * (win ? 0.92 : 1.12), t); o.frequency.exponentialRampToValueAtTime(f, t + d); l.frequency.value = 17; lg.gain.value = k.wob; l.connect(lg); lg.connect(o.frequency); b1.type = 'bandpass'; b1.Q.value = 1.6; b1.frequency.setValueAtTime(win ? 700 : 1500, t); b1.frequency.linearRampToValueAtTime(win ? 1700 : 600, t + d); this.env(g, t, 0.012, d * 1.25, 0.5 * v); o.connect(b1); b1.connect(g); g.connect(this.sfx); o.start(t); l.start(t); o.stop(t + d * 1.6 + 0.1); l.stop(t + d * 1.6 + 0.1); at += d * 0.92; } }

  click() { this.tone(880, 0.07, 0.16, { to: 1320 }); } back() { this.tone(660, 0.08, 0.14, { to: 440 }); } pick() { for (const [i, n] of [76, 83, 88].entries()) this.tone(hz(n), 0.14, 0.16, { at: i * 0.05, type: 'triangle' }); }
  squeeze() { this.noise(0.3, 0.14, { f: 500, to: 1500, q: 3 }); this.tone(240, 0.24, 0.12, { to: 620, type: 'triangle' }); }
  count(n: number) { this.quiet(); if (n > 0) { this.tone(hz(72), 0.22, 0.34, { type: 'triangle' }); this.tone(hz(60), 0.22, 0.2, { type: 'square', lp: 1200 }); } else { for (const m of [72, 76, 79, 84]) this.tone(hz(m), 0.62, 0.2, { type: 'triangle' }); this.tone(hz(60), 0.5, 0.2, { type: 'square', lp: 1800 }); this.noise(0.5, 0.18, { type: 'highpass', f: 6000 }); } }
  boost(t: number, v = 1) { // a can of soda: "pop", then the fizz
    if (v > 0.8) this.quiet(0.4, 0.35); this.tone(170 + 60 * t, 0.09, 0.55 * v, { to: 720 + t * 160 }); this.noise(0.03, 0.5 * v, { f: 2600, q: 0.7 }); this.noise(0.3 + t * 0.24, (0.14 + t * 0.08) * v, { type: 'highpass', f: 2600, to: 7600, at: 0.025, a: 0.02 }); if (t > 1) this.tone(hz(60), 0.34 + t * 0.1, 0.14 * v, { type: 'sawtooth', to: hz(60 + t * 6), lp: 2400, at: 0.02 }); if (t > 2) { for (const [i, m] of [84, 88, 91, 96].entries()) this.tone(hz(m), 0.3, 0.13 * v, { at: 0.03 + i * 0.045, type: 'triangle' }); this.tone(70, 0.4, 0.55 * v, { to: 38 }); }
  }
  private chime(t: number) { const m = [0, 79, 86, 91][t]; this.tone(hz(m), 0.32, 0.26, { type: 'triangle' }); this.tone(hz(m + 12), 0.24, 0.12); if (t === 3) { this.tone(hz(m + 5), 0.45, 0.2, { at: 0.06, type: 'triangle' }); this.noise(0.25, 0.08, { type: 'highpass', f: 8000 }); } }
  /** Answer one thing that happened. v: how loud, by distance. */
  hear(e: Ev, race: Race, me: number) {
    if (!this.ctx) return; const mine = 'i' in e && e.i === me; const v = (i: number) => { if (i === me) return 1; const g = Math.abs(race.dist(i) - race.dist(me)); return Math.max(0, 0.5 - g / 90); };
    switch (e.t) {
      case 'boost': if (v(e.i) > 0.05) this.boost(e.tier, v(e.i)); break; case 'start': if (mine) this.boost(3); break;
      case 'pad': { const k = v(e.i); if (k < 0.05) break; this.noise(0.22, 0.3 * k, { f: 400, to: 2400, q: 2.5 }); this.tone(196, 0.55, 0.22 * k, { type: 'sawtooth', to: 1180, lp: 2600 }); break; }
      case 'jar': { const k = v(e.i); if (k < 0.05) break; for (let i = 0; i < 6; i++) this.tone(1900 + Math.random() * 3600, 0.09 + Math.random() * 0.12, 0.13 * k, { at: i * 0.016 * (1 + Math.random()), type: 'triangle' }); this.noise(0.16, 0.34 * k, { type: 'highpass', f: 3800 }); if (mine) for (let i = 0; i < 4; i++) this.tone(hz(84 + i * 3), 0.08, 0.1, { at: 0.1 + i * 0.05 }); break; }
      case 'use': { const k = v(e.i); if (k < 0.05) break; if (e.what === 11 || e.what === 21) this.tone(300, 0.24, 0.3 * k, { to: e.what === 11 ? 980 : 180 }); else if (e.what === 12 || e.what === 22) this.noise(0.5, 0.26 * k, { type: 'lowpass', f: 1800, to: 300 }); else if (e.what === 13) { for (let i = 0; i < 22; i++) this.noise(0.018, 0.42 * k, { f: 2600 + Math.random() * 4200, q: 5, at: 0.34 * (1 - (1 - i / 22) ** 1.8) }); this.boost(3, k); } else if (e.what === 23) for (let i = 0; i < 14; i++) this.noise(0.02, 0.34 * k, { f: 2400 + Math.random() * 4000, q: 5, at: i * 0.026 }); else if (e.what === 24) { this.tone(hz(88), 0.5, 0.24 * k, { type: 'triangle' }); this.tone(hz(95), 0.6, 0.16 * k, { at: 0.05 }); } break; }
      case 'swap': if (mine || e.at === me) { let t = 0, g = 0.2; while (t < 0.98) { this.tone(e.at === me ? 1480 : 1180, 0.05, 0.24, { at: t, type: 'square', lp: 4000 }); t += g; g = Math.max(0.055, g * 0.84); } } break;
      case 'swapoff': if (mine || e.at === me) this.tone(500, 0.2, 0.2, { to: 240, type: 'triangle' }); break;
      case 'hit': { const k = Math.max(v(e.i), e.by === me ? 0.6 : 0); if (k < 0.05) break; if (e.broke) { for (let i = 0; i < 9; i++) this.tone(1500 + Math.random() * 3000, 0.12, 0.13 * k, { at: i * 0.013, type: 'triangle' }); this.noise(0.22, 0.4 * k, { type: 'highpass', f: 2600 }); break; } if (mine) this.quiet(0.6, 0.3); if (e.kind === 1) { this.tone(230, 0.26, 0.65 * k, { to: 62 }); this.noise(0.1, 0.4 * k, { type: 'lowpass', f: 1300 }); } else if (e.kind === 2) this.noise(0.6, 0.35 * k, { type: 'lowpass', f: 900, to: 200 }); else if (e.kind === 3) for (let i = 0; i < 12; i++) this.noise(0.03, 0.3 * k, { f: 1800 + Math.random() * 3000, q: 4, at: i * 0.03 }); else { this.noise(0.36, 0.45, { f: 600, to: 5200, q: 2 }); this.tone(260, 0.3, 0.32, { to: 1700, type: 'triangle' }); } this.cry(race.cars[e.i].ch, false, k); break; }
      case 'wall': if (mine) { this.tone(150, 0.13, 0.4 * Math.min(1, e.v / 16), { to: 70 }); this.noise(0.12, 0.22, { type: 'lowpass', f: 900 }); } break; case 'bump': { const k = Math.max(v(e.i), v(e.j)); if (k > 0.1) this.tone(210, 0.13, 0.34 * k, { to: 340, type: 'triangle' }); break; }
      case 'jump': if (mine) this.tone(300, 0.42, 0.2, { to: 900, type: 'triangle' }); break; case 'land': if (mine) { this.tone(130, 0.18, 0.55, { to: 55 }); this.noise(0.1, 0.2, { type: 'lowpass', f: 700 }); } break; case 'fell': if (mine) { this.tone(700, 0.8, 0.25, { to: 120, type: 'triangle' }); this.cry(race.cars[me].ch, false); } break;
      case 'pass': if (mine) { this.tone(hz(83), 0.09, 0.12, { type: 'triangle' }); this.tone(hz(88), 0.12, 0.12, { at: 0.06, type: 'triangle' }); } break;
      case 'lap': if (mine && e.lap < 3) { this.quiet(1, 0.3); const s = e.lap === 2 ? [79, 79, 79, 84, 88, 91] : [76, 79, 84]; s.forEach((m, i) => this.tone(hz(m), 0.2, 0.26, { at: i * (e.lap === 2 ? 0.095 : 0.1), type: 'square', lp: 3800 })); } break;
      case 'finish': if (mine) { this.quiet(2, 0.2); [72, 76, 79, 84, 79, 84, 88, 91].forEach((m, i) => { this.tone(hz(m), 0.3, 0.24, { at: i * 0.1, type: 'triangle' }); this.tone(hz(m - 12), 0.26, 0.12, { at: i * 0.1, type: 'square', lp: 2400 }); }); this.noise(1.2, 0.16, { type: 'highpass', f: 6500, at: 0.7 }); setTimeout(() => this.cry(race.cars[me].ch, e.place <= 3), 850); } break;
      case 'splash': if (mine) { this.quiet(0.4, 0.4); this.noise(0.42, 0.5, { type: 'lowpass', f: 1500, to: 260, a: 0.012 }); for (let i = 0; i < 4; i++) this.tone(260 - i * 34, 0.12, 0.26, { to: 110 + i * 20, at: 0.05 + i * 0.075 }); } break;
      case 'jet': if (mine) { this.quiet(0.4, 0.4); this.noise(0.75, 0.42, { type: 'highpass', f: 1400, to: 7200, a: 0.02 }); this.tone(190, 0.6, 0.36, { to: 1250, type: 'triangle' }); } break;
      case 'gone': if (e.pop) this.noise(0.08, 0.12, { type: 'highpass', f: 1500 }); break;
    }
  }
  /** Continuous sounds, once a frame. */
  frame(race: Race | null, me: number, live: boolean) {
    const c = this.ctx; if (!c) return; const t = c.currentTime, M = race?.cars[me];
    const cloud = !!M && live && M.r.dtor_cloud > 0; if (cloud !== this.muffled) { this.muffled = cloud; this.lp.frequency.cancelScheduledValues(t); this.lp.frequency.setTargetAtTime(cloud ? 420 : 20000, t, cloud ? 0.05 : 0.18); }
    const near = race && live ? race.cars.map((_, i) => i).sort((a, b) => (a === me ? -1 : Math.abs(race.dist(a) - race.dist(me))) - (b === me ? -1 : Math.abs(race.dist(b) - race.dist(me)))) : [];
    this.eng.forEach((e, n) => { const i = near[n]; if (i === undefined || !race) { e.g.gain.setTargetAtTime(0, t, 0.06); return; } const k = race.cars[i], v = k.k.v / 40, d = i === me ? 0 : Math.abs(race.dist(i) - race.dist(me)), base = [92, 104, 88, 70, 98, 110, 132, 80][k.ch], b = k.r.dtor_boost > 0 ? 1.28 : 1, f = base * (1 + v * 1.25) * b * (k.input.gas || race.now >= 0 ? 1 : 0.85); e.o.frequency.setTargetAtTime(f, t, 0.05); e.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05); e.lfo.frequency.setTargetAtTime(9 + v * 17 * b, t, 0.06); e.f.frequency.setTargetAtTime(500 + v * 900 * b, t, 0.05); e.g.gain.setTargetAtTime(k.finish >= 0 && i !== me ? 0 : i === me ? 0.10 + 0.05 * v : Math.max(0, 0.085 - d * 0.0016), t, 0.06); });
    if (!M || !live) { this.rust.g.gain.setTargetAtTime(0, t, 0.05); this.wind.gain.setTargetAtTime(0, t, 0.1); this.lastTier = 0; return; }
    const dr = !!M.k.drift && M.k.y < 0.3, ti = dr ? tier(M.r.dtor_drift) : 0; this.rust.g.gain.setTargetAtTime(dr ? (0.11 + ti * 0.035) * (0.72 + 0.28 * Math.sin(t * 43)) : 0, t, 0.025); this.rust.f.frequency.setTargetAtTime(3800 + ti * 1300 + Math.random() * 900, t, 0.03); this.wind.gain.setTargetAtTime(M.r.dtor_boost > 0 ? 0.16 : 0.02 * (M.k.v / 40), t, 0.08); if (ti > this.lastTier) this.chime(ti); this.lastTier = ti; void main; void plank;
  }

  // ------------------------------------------------------------ the music
  /** -1 silent, 0 menu, 1..3 one more layer every lap. */
  music(layer: number) { if (layer === this.layer) return; this.layer = layer; const place = layer > 0 ? TRACK : 0; this.place = place; this.bpm = (layer === 3 ? 150 : layer === 0 ? 112 : 132) + [0, -8, 6][place]; this.key = (layer === 3 ? 2 : 0) + [0, -5, 3][place]; if (layer >= 0 && !this.playing && this.ctx) { this.playing = true; this.next = this.ctx.currentTime + 0.05; this.step = 0; } if (layer < 0) this.playing = false; }
  /** Keep a little music queued ahead. */
  pump() {
    const c = this.ctx; if (!c || c.state !== 'running') return; if (this.layer >= 0 && !this.playing) { this.playing = true; this.next = c.currentTime + 0.05; } if (!this.playing) return; if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.16) { this.note(this.step, this.next - c.currentTime); this.next += 60 / this.bpm / 4 * (this.step % 2 ? 0.92 : 1.08); this.step = (this.step + 1) % 256; }
  }
  private note(s: number, at: number) {
    at = Math.max(0, at); const bar = Math.floor(s / 16), q = s % 16, L = this.layer, k = this.key, B = this.mus, sec = Math.floor(bar / 8);
    const root = [53, 55, 52, 57, 53, 55, 48, 48, 50, 55, 52, 57, 53, 55, 60, 55][bar], minor = [0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0][bar], ch = [0, minor ? 3 : 4, 7, minor ? 10 : 11];
    const pl = [[0, 2, 1, 3, 2, 1, 3, 2], [0, 0, 2, 0, 3, 0, 2, 1], [3, 2, 1, 0, 3, 1, 2, 0]][this.place][(s >> 1) % 8], up = [24, 12, 36][this.place]; if (q % 2 === 0) this.tone(hz(root + up + ch[pl] + k), this.place === 2 ? 0.34 : 0.17, L === 0 ? 0.1 : this.place === 1 ? 0.085 : 0.062, { type: this.place === 1 ? 'square' : this.place === 2 ? 'sine' : 'triangle', lp: this.place === 1 ? 1500 : undefined, at, bus: B });
    if (this.place === 1 && L >= 1 && q % 8 === 6) { this.noise(0.05, 0.16, { f: 3200, q: 9, at, bus: B }); this.tone(1240, 0.05, 0.05, { type: 'square', lp: 3000, at, bus: B }); } if (this.place === 2 && L >= 1 && q % 4 === 2) this.noise(0.05, 0.055, { type: 'highpass', f: 9500, at, bus: B }); if (L === 0 && q === 0) for (const n of ch.slice(0, 3)) this.tone(hz(root + 12 + n), 1.7, 0.035, { type: 'sawtooth', lp: 900, a: 0.25, at, bus: B });
    if (L < 1) { if (q === 0 || q === 10) this.tone(hz(root - 12), 0.4, 0.17, { at, bus: B }); if (q % 8 === 4) this.noise(0.05, 0.06, { type: 'highpass', f: 7000, at, bus: B }); return; }
    if (q % 4 === 0) { this.tone(150, 0.16, 0.5, { to: 46, at, bus: B }); } if ([0, 3, 6, 8, 11, 14].includes(q)) this.tone(hz(root - 12 + (q === 14 ? 7 : q === 6 ? 12 : 0) + k), 0.17, 0.2, { type: 'square', lp: 620, at, bus: B });
    if (L >= 2) { if (q % 8 === 4) { this.noise(0.13, 0.24, { f: 1900, q: 0.8, at, bus: B }); } if (q % 2) this.noise(0.035, 0.09, { type: 'highpass', f: 8000, at, bus: B }); if ([2, 5, 8, 13].includes(q)) for (const n of ch) this.tone(hz(root + 12 + n + k), 0.11, 0.045, { type: 'sawtooth', lp: 2500, at, bus: B, det: 6 }); }
    // the tune: enters on lap two in the second half, sings out on the last lap
    const TUNE: Record<number, number> = { 0: 81, 3: 84, 6: 88, 8: 86, 11: 84, 14: 86, 16: 83, 19: 86, 22: 91, 24: 88, 28: 86, 32: 83, 35: 86, 38: 88, 40: 83, 44: 79, 48: 84, 51: 83, 54: 81, 56: 76, 60: 79, 64: 81, 67: 84, 70: 88, 72: 89, 75: 88, 78: 86, 80: 86, 83: 91, 86: 93, 88: 91, 92: 86, 96: 88, 100: 84, 102: 86, 104: 88, 108: 91, 112: 96, 118: 95, 120: 91, 124: 88 };
    const m = TUNE[s % 128]; if (m && (L >= 3 || (L === 2 && sec === 1))) { this.tone(hz(m + k - (sec && s % 128 > 110 ? 0 : 0)), 0.24, 0.115, { type: 'square', lp: 3600, at, bus: B }); this.tone(hz(m + k), 0.3, 0.07, { type: 'triangle', at: at + 0.008, bus: B, det: 9 }); if (L >= 3) this.tone(hz(m + k + 12), 0.14, 0.035, { at, bus: B }); }
  }
}
