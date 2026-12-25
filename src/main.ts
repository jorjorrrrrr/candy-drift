import './ui/style.css';
import { Stage, type Quality } from './render/stage';
import { Race, type Ev } from './sim/race';
import { DT } from './sim/kin';
import * as R from './rules';
import { Sound } from './audio/sound';
import { Controls } from './ui/input';
import { Hud, type Seat } from './ui/hud';
import { Session, type Room, type StartMsg } from './session';
import { cleanCode, Guest, Host, type Link, type Msg } from './net/room';
import { clockText, h, letters, shortName, store, trimName } from './ui/dom';
import { CUP, GEAR, SPROUT } from './ui/icons';
import { EN_NAME, S, VERSION } from './ui/strings';

const $ = (id: string) => document.getElementById(id)!, app = $('app'), ui = $('ui'), canvas = $('view') as HTMLCanvasElement, TEST = import.meta.env.MODE === 'test';
const N8 = [0, 1, 2, 3, 4, 5, 6, 7];
const cfg = { name: '', tilt: true, sense: 1, quality: 'auto' as 'auto' | Quality, motion: true, music: 0.6, sfx: 0.9, ...store.get('cfg', {}) }; const saveCfg = () => store.set('cfg', cfg);

class Game {
  stage = new Stage(canvas); sound = new Sound(); ctl = new Controls(app); faces: string[] = Array(8).fill(''); hud = new Hud(this.faces, () => this.pause()); screen: HTMLElement | null = null;
  mode: 'title' | 'menu' | 'tutorial' | 'race' | 'awards' = 'title'; race!: Race; me = 0; session: Session | null = null; host: Host | null = null; guest: Guest | null = null; room: Room | null = null; myId = 'h'; seats: Record<number, string> = {}; paused = false; private acc = 0; private last = 0; private n = 0; private guestRun = false; private epoch = 0; private lastFast = 0; private hold = 0; private held = false; private watching = -1; private endT = -1; private lesson = 0; private lessonT = 0; private wake: { release(): Promise<void> } | null = null; private invited = cleanCode(new URLSearchParams(location.search).get('room') ?? ''); private hidAt = 0; private backT = -1; speed = 1; manual = false; blind = false; private token = this.myToken(); private rejoin = 0; seedNext: number | undefined; private overlay: HTMLElement | null = null; private lockOn = false;
  constructor() {
    this.applyCfg(); this.stage.heard = () => {}; this.ctl.throwItem = (f) => this.throwItem(f); this.ctl.tiltDead = () => { if (this.mode === 'race' || this.mode === 'tutorial') this.hud.shout(S.tiltOff, 'small', 2600); }; this.ctl.onKey = (k) => { if (k === 'Escape' && (this.mode === 'race' || this.mode === 'tutorial')) this.paused ? this.unpause() : this.pause(); if (k === 'Space' && this.watching >= 0) this.nextWatch(); }; app.addEventListener('click', (e) => { if (this.watching >= 0 && !(e.target as HTMLElement).closest('button')) this.nextWatch(); });
    addEventListener('resize', () => this.layout()); screen.orientation?.addEventListener?.('change', () => this.layout()); document.addEventListener('visibilitychange', () => this.visibility()); addEventListener('contextmenu', (e) => { if ((e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault(); }); document.addEventListener('gesturestart', (e) => e.preventDefault());
    this.attract(); this.layout(); this.title(); requestAnimationFrame((t) => { this.last = t; this.frame(t); }); setTimeout(() => this.draw8(), 700); const b = $('boot'); b.style.opacity = '0'; setTimeout(() => b.remove(), 600);
  }
  /** Portraits wait until the world is already moving. */
  private draw8() { if (!this.faces[0]) this.stage.portraits().forEach((s, i) => { this.faces[i] = s; }); }
  private myToken() { let t = ''; try { t = sessionStorage.getItem('cd.token') ?? ''; if (!t) sessionStorage.setItem('cd.token', (t = crypto.randomUUID?.() ?? String(Math.random()).slice(2) + Date.now())); } catch { t = String(Math.random()).slice(2); } return t; }
  applyCfg() { this.ctl.opt = { tilt: cfg.tilt, sense: cfg.sense }; this.stage.steady = !cfg.motion; this.sound.volumes(cfg.music, cfg.sfx); this.stage.auto = cfg.quality === 'auto'; const cheap = this.ctl.touch || (navigator.hardwareConcurrency ?? 4) < 4; this.stage.setQuality(cfg.quality === 'auto' ? (cheap ? 'mid' : 'high') : cfg.quality); }

  // ---------------------------------------------------------- the frame
  /** The race is always wide. If the phone is upright, the stage turns itself. */
  layout() {
    const vw = innerWidth, vh = innerHeight, racing = (this.mode === 'race' || this.mode === 'tutorial') && this.ctl.touch, ang = (screen.orientation?.angle ?? Number((window as unknown as { orientation?: number }).orientation ?? 0) + 360) % 360; let rot = 0;
    if (racing) { if (!this.lockOn) { this.ctl.lock = vw >= vh ? ang : (ang + 90) % 360; this.lockOn = true; } rot = (this.ctl.lock - ang + 360) % 360; if (rot % 180 === 0 && vw < vh) rot = 90; else if (rot % 180 === 90 && vw >= vh) rot = 0; } else this.lockOn = false;
    const side = rot % 180 === 90, w = side ? vh : vw, H = side ? vw : vh; app.style.width = w + 'px'; app.style.height = H + 'px'; app.style.transform = rot === 90 ? `translate(${vw}px,0) rotate(90deg)` : rot === 270 ? `translate(0,${vh}px) rotate(-90deg)` : rot === 180 ? `translate(${vw}px,${vh}px) rotate(180deg)` : ''; this.ctl.rot = rot; ui.style.setProperty('--uw', w + 'px'); ui.style.setProperty('--uh', Math.min(H, w * 0.75) + 'px'); ui.classList.toggle('tall', H > w); this.stage.resize(w, H);
  }
  private frame(ts: number) { requestAnimationFrame((t) => this.frame(t)); if (this.manual) return; const raw = (ts - this.last) / 1000; this.last = ts; this.advance(Math.max(0, Math.min(raw, 0.25)) * this.speed); this.paint(Math.min(raw, 0.1), this.blind); }
  /** Move the world on by some seconds. */
  advance(dt: number) {
    if (this.session && !this.paused && !this.held) this.session.clock(dt); this.net(dt); this.count3(dt); const live = !this.paused && !this.held && this.backT < 0; if (!live) { this.acc = 0; return; }
    this.acc += dt; let cap = Math.max(8, Math.ceil(dt * 70)); while (this.acc >= DT && cap-- > 0) { this.acc -= DT; this.step(); } if (cap <= 0) this.acc = 0;
  }
  private step() {
    const r = this.race; this.n++; const mine = r.cars[this.me];
    if (this.mode === 'race' || this.mode === 'tutorial') { if (mine.finish < 0 && !mine.auto) { mine.input = this.ctl.read(DT); this.ctl.drifting = !!mine.k.drift; } }
    if (this.mode === 'race' && this.session) { this.session.tick(); if (this.host && this.session.running && this.n % 3 === 0) this.host.fastAll(r.snapshot().buffer); }
    else if (this.mode === 'race' && this.guest) { if (this.guestRun) { r.tick(); const ev = r.events.splice(0).filter((e) => 'i' in e && (e.i === this.me || (e.t === 'bump' && e.j === this.me))); this.show(ev); const own = ev.filter((e) => ['boost', 'pad', 'start', 'wall', 'land', 'jump', 'fell', 'bump'].includes(e.t)); if (own.length) this.guest.send({ t: 'mine', l: own }); if (this.n % 2 === 0) this.guest.fast(r.mine(this.epoch).buffer); } }
    else if (this.mode === 'awards') { /* everyone stands still for the photo */ }
    else { r.tick(); this.show(r.events.splice(0)); if (this.mode === 'tutorial') this.teach(); else if (r.now > 60 * 170) this.attract(); }
    this.stage.ticked(); if (this.mode === 'race') this.beats(r);
  }
  paint(dt: number, quick = false) { const r = this.race, racing = this.mode === 'race' || this.mode === 'tutorial'; this.stage.draw(this.paused ? 0 : dt, this.acc / DT, racing ? this.me : -1, quick); if (quick) return; this.sound.frame(racing ? r : null, this.me, racing && !this.paused && !this.held && this.endT < 0); this.sound.pump(); if (racing) this.hud.update(r, this.me, this.ctl, this.stage, dt, this.watching >= 0); }
  private show(l: Ev[]) { const r = this.race, racing = this.mode === 'race' || this.mode === 'tutorial', me = racing ? this.me : -1; for (const e of l) { if (e.t === 'gone' && e.pop) { /* the burst is drawn by the hit */ } this.stage.react(e, me); if (racing) { this.sound.hear(e, r, me); this.hud.on(e, r, me); this.mark(e); } } }

  /** The big moments of my own race. */
  private mark(e: Ev) {
    const r = this.race, me = this.me; if (e.t === 'go') { if (this.mode === 'race') { this.hud.shout(S.goShout, 'count gold', 950); this.sound.count(0); this.sound.music(1); } }
    if (e.t === 'lap' && e.i === me && this.mode === 'race') { const best = store.get('best', 0); if (e.lap < 3) { this.sound.music(e.lap + 1); if (e.lap === 2) this.hud.shout(S.last, 'gold', 1800); } if (e.ticks > 0 && (!best || e.ticks < best)) { store.set('best', e.ticks); setTimeout(() => this.hud.best(e.ticks), e.lap === 2 ? 1500 : e.lap === 3 ? 2300 : 0); } if (navigator.vibrate && e.lap === 2) navigator.vibrate([30, 40, 30]); }
    if (e.t === 'boost' && e.i === me && navigator.vibrate) navigator.vibrate([0, 12, 20, 36][e.tier]); if (e.t === 'hit' && e.i === me && navigator.vibrate) navigator.vibrate(45);
    if (e.t === 'finish') { const m = r.cars[me]; if (e.i === me) { this.stage.slowmo(); this.hud.shout(S.place(e.place), 'gold', 2400); this.endT = 0; const ahead = r.cars.find((c) => c.place === e.place - 1); if (ahead && ahead.finish >= 0 && e.at - ahead.finish < 60) this.close(e.at - ahead.finish); } else if (m.finish >= 0 && e.place === m.place + 1 && e.at - m.finish < 60) this.close(e.at - m.finish); }
  }
  private close(ticks: number) { setTimeout(() => this.hud.shout(S.only((Math.max(1, ticks) / 60).toFixed(2)), 'small', 2200), 500); }
  private beats(r: Race) {
    if (r.now === -170) this.ctl.calibrate(); if (r.now === -180 || r.now === -120 || r.now === -60) { const n = -r.now / 60; this.hud.shout(String(n), 'count', 950); this.sound.count(n); } if (r.now === -62 && this.stage.shot.kind === 'grid') this.stage.shot = { kind: 'chase', car: this.me };
    if (this.endT >= 0) { this.endT++; if (this.endT === 160 && !r.over && this.watching < 0) { this.sound.music(0); this.nextWatch(); } }
  }
  private nextWatch() { const r = this.race; if (this.mode !== 'race') return; const pool = N8.filter((i) => i !== this.me && r.cars[i].finish < 0 && this.seats[i]), all = pool.length ? pool : r.order.filter((i) => i !== this.me && r.cars[i].finish < 0); if (!all.length) { this.watching = -1; this.stage.shot = { kind: 'chase', car: this.me }; this.stage.snap(); return; } const at = all.indexOf(this.watching); this.watching = all[(at + 1) % all.length]; this.stage.shot = { kind: 'chase', car: this.watching }; this.stage.snap(); this.swapOverlay(h('div.watch.ink', {}, S.watch(this.nameAt(this.watching)), h('br'), h('small', {}, S.watchTip))); }
  private swapOverlay(e: HTMLElement | null) { this.overlay?.remove(); this.overlay = e; if (e) ui.append(e); }

  private throwItem(f: boolean) { if (this.paused || this.held) return; if (this.guest) { if (this.race.cars[this.me].r.dtor_item) this.guest.send({ t: 'use', f }); } else this.race.use(this.me, f); }

  // ---------------------------------------------------------- screens
  put(e: HTMLElement | null) { this.screen?.remove(); this.screen = e; if (e) ui.append(e); }
  private btn(cls: string, text: string, fn: () => void, sub?: string) { return h<'button'>('button.' + cls, { onclick: () => { this.sound.click(); fn(); } }, text, sub ? h('small', {}, sub) : null); }
  private logo(mini = false) { return h('div.logo' + (mini ? '.mini' : ''), { role: 'heading', 'aria-label': S.title }, ...S.title.split('').map((c, i) => h('span', { 'data-c': c, style: { '--i': i } }, c))); }
  /** Eight cars slide past while nobody is playing. */
  attract() { const g = [...N8].sort(() => Math.random() - 0.5); this.race = new Race({ chars: N8, grid: g, ctrl: N8.map(() => 'ai'), seed: 11, me: 0 }); for (const c of this.race.cars) c.level = 3; this.me = 0; const r = this.race; while (r.now < 150) r.tick(); r.events.length = 0; this.stage.bind(r); this.stage.introS = Math.max(...r.cars.map((c) => c.k.s)) + 46; this.stage.shot = { kind: 'intro' }; this.stage.snap(); }
  title() { this.mode = 'title'; this.put(h('div.screen.title', {}, h('div', {}, this.logo(), h('div.en.ink', { style: { 'text-align': 'center' } }, EN_NAME.toUpperCase())), h<'button'>('button.jelly.big.pulse', { onclick: () => void this.start(), id: 'start' }, S.start))); }
  /** The one tap that may ask the phone for things. */
  private async start() {
    this.sound.start(); this.draw8(); this.sound.squeeze(); const tilt = this.ctl.allowTilt(); this.full(); this.sound.music(0); (document.getElementById('start') as HTMLButtonElement | null)?.setAttribute('disabled', ''); const ok = await tilt; if (this.ctl.touch && !ok) this.ctl.tiltOk = false;
    if (!store.get('named', false)) this.askName(() => this.afterName()); else this.afterName();
  }
  private full() { if (!this.ctl.touch || /iPhone|iPad|iPod/.test(navigator.userAgent)) return; const d = document.documentElement; d.requestFullscreen?.({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {}); }
  private afterName() { if (this.invited) { const c = this.invited; this.invited = ''; void this.join(c); } else if (!store.get('taught', false)) this.tutorial(); else this.menu(); }
  askName(done: () => void) {
    const inp = h<'input'>('input.field', { value: cfg.name, placeholder: S.chars[0], autocomplete: 'off', id: 'name', enterKeyHint: 'done', 'aria-label': S.nameAsk }), n = h('span.muted', {}); const fix = (e?: Event) => { if ((e as InputEvent | undefined)?.isComposing) return; const t = trimName(inp.value); if (t !== inp.value) inp.value = t; n.textContent = `${letters(t).length} / 30`; }; inp.addEventListener('input', fix); inp.addEventListener('compositionend', () => fix()); fix();
    const go = () => { cfg.name = trimName(inp.value).trim(); saveCfg(); store.set('named', true); inp.blur(); scrollTo(0, 0); done(); }; inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) go(); });
    this.put(h('div.screen.center', {}, h('div.card.col', { style: { width: 'min(26em,94%)' } }, h('h2', {}, S.nameAsk), inp, h('div.row', { style: { 'justify-content': 'space-between' } }, h('span.muted', {}, S.nameHint), n), this.btn('jelly', S.next, go))));
  }
  menu() { this.drop(); this.mode = 'menu'; this.lockOn = false; this.hud.el.remove(); this.ctl.live = false; if (this.race.alone || this.race.over || this.stage.shot.kind !== 'intro') this.attract(); this.sound.music(0); this.layout(); this.put(h('div.screen.menu', {}, this.logo(true), h('div.corner', {}, h<'button'>('button.round', { svg: GEAR, onclick: () => { this.sound.click(); this.settings(() => this.menu()); }, 'aria-label': S.settings })), this.btn('jelly', S.solo, () => this.solo(), S.soloSub), this.btn('jelly.mint', S.friends, () => this.friends(), S.friendsSub))); }
  private drop() { this.session = null; this.host?.close(); this.host = null; this.guest?.close(); this.guest = null; this.room = null; this.paused = this.held = false; this.backT = -1; this.watching = -1; this.endT = -1; this.guestRun = false; this.myId = 'h'; this.seats = {}; this.swapOverlay(null); void this.wake?.release().catch(() => {}); this.wake = null; if (location.search) history.replaceState(null, '', location.pathname); }
  settings(back: () => void) {
    const seg = (opts: string[], at: number, set: (i: number) => void) => { const b = opts.map((o, i) => h<'button'>('button' + (i === at ? '.on' : ''), { onclick: () => { b.forEach((x, j) => x.classList.toggle('on', j === i)); set(i); saveCfg(); this.applyCfg(); this.sound.click(); } }, o)); return h('div.seg', {}, ...b); }, line = (t: string, e: Node) => h('div.line', {}, h('span', {}, t), e), vol = (k: 'music' | 'sfx') => h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: String(cfg[k]), oninput: (e: Event) => { cfg[k] = Number((e.target as HTMLInputElement).value); saveCfg(); this.applyCfg(); }, 'aria-label': S[k] }), Q = ['auto', 'high', 'mid', 'low'] as const, best = store.get('best', 0), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator as unknown as { standalone?: boolean }).standalone;
    this.put(h('div.screen.center.veil', {}, h('div.card.set.scroll', {}, h('div.line', {}, h('h2', {}, S.settings), this.btn('jelly', S.ok, back)), line(S.name, h<'button'>('button.quiet', { onclick: () => this.askName(() => this.settings(back)) }, shortName(cfg.name || S.chars[0], 10))), this.ctl.touch ? line(S.steerBy, seg([S.tilt, S.thumb], cfg.tilt ? 0 : 1, (i) => { cfg.tilt = i === 0; this.ctl.opt.tilt = cfg.tilt; if (cfg.tilt) void this.ctl.allowTilt(); })) : null, this.ctl.touch ? line(S.sense, seg(S.senses, cfg.sense, (i) => { cfg.sense = i; })) : null, line(S.music, vol('music')), line(S.sfx, vol('sfx')), line(S.pic, seg(S.pics, Q.indexOf(cfg.quality), (i) => { cfg.quality = Q[i]; })), line(S.shakeCam, seg([S.on, S.off], cfg.motion ? 0 : 1, (i) => { cfg.motion = i === 0; })), best ? line(S.fast, h('b', {}, clockText(best))) : null, line('', h('div.row', {}, this.btn('jelly.cream', S.redo, () => this.tutorial()))), ios ? h('p.muted', {}, S.addHome) : null, h('p.muted', {}, `${EN_NAME} ${VERSION}`))));
  }

  // ---------------------------------------------------------- thirty seconds of school
  tutorial() {
    this.drop(); this.mode = 'tutorial'; this.me = 0; this.race = new Race({ chars: N8, grid: N8, ctrl: ['me', 'ai', 'ai', 'ai', 'ai', 'ai', 'ai', 'ai'], seed: 1, me: 0, alone: true }); this.race.now = 20; this.stage.bind(this.race); this.stage.shot = { kind: 'chase', car: 0 }; this.stage.snap(); this.lesson = 1; this.lessonT = 0; this.hud.coach = true; this.hud.begin([], this.race, this.ctl.touch); this.enterRace(); this.sound.music(1); this.put(null); this.swapOverlay(h('div.corner', { style: { right: 'calc(5.6em + var(--sr))' } }, this.btn('quiet', S.skip, () => this.taught()))); this.lessonText();
  }
  private lessonText() { const t = this.ctl.tilting, k = !this.ctl.touch, n = this.lesson; this.hud.shout([S.t1, S.t1, S.t2, S.t3, S.tDone][n], 'small', 1700); this.hud.thumbs(!k && ((n === 2 && t) || (n === 3 && t) || (n === 1 && !t)), !k && ((n === 1 && t) || (n === 2 && !t) || (n === 3 && !t))); }
  private teach() {
    const c = this.race.cars[0], t = this.ctl.tilting, k = !this.ctl.touch, H = this.hud; const moving = c.k.v > 6;
    if (this.lesson === 1) { H.tell(!moving && (k || t) ? (k ? S.hGasKey : S.gasHold) : k ? S.t1Key : t ? S.t1Tilt : S.t1Pad, 'c'); if (Math.abs(c.input.steer) > 0.45 && moving) this.lessonT++; if (this.lessonT > 26) { this.lesson = 2; this.lessonT = 0; this.sound.pick(); this.lessonText(); } }
    else if (this.lesson === 2) { const T = R.tier(c.r.dtor_drift); H.tell(T > 0 && c.k.drift ? S.t2Go : k ? S.t2Key : t ? S.t2Hold : S.t2Pad, 'c'); if (c.r.dtor_boost > 0 && !c.k.drift && c.tally.pads === this.lessonT) { this.lesson = 3; this.sound.pick(); c.r = R.pickUp(c.r, c.ch, R.DASH); this.lessonText(); } this.lessonT = c.tally.pads; }
    else if (this.lesson === 3) { H.tell(k ? S.t3Key : t ? S.t3Hold : S.t3Pad, 'c'); if (!c.r.dtor_item) { this.lesson = 4; this.lessonT = 0; H.tell(null); this.sound.pick(); this.lessonText(); this.stage.confetti(this.stage.karts[0].root.position, 60); this.stage.karts[0].cheer = 2; } }
    else if (++this.lessonT > 100) this.taught();
  }
  private taught() { store.set('taught', true); this.hud.coach = false; this.hud.thumbs(false, false); this.swapOverlay(null); this.menu(); }

  // ---------------------------------------------------------- racing
  private enterRace() { this.ctl.clear(); this.ctl.live = true; this.ctl.calibrate(); this.layout(); ui.prepend(this.hud.el); this.hud.el.style.opacity = '1'; const w = (navigator as unknown as { wakeLock?: { request(k: string): Promise<{ release(): Promise<void> }> } }).wakeLock; w?.request('screen').then((x) => { this.wake = x; }).catch(() => {}); }
  private nameAt(i: number) { const p = this.room?.people.find((q) => q.seat === i); return p ? p.name || S.chars[this.race.cars[i].ch] : S.chars[this.race.cars[i].ch]; }
  private seatList(): Seat[] { return N8.map((i) => { const p = this.room?.people.find((q) => q.seat === i); return { name: p?.name ?? '', bot: !p || p.away, newbie: !!p?.newbie }; }); }
  private begin(r: Race, me: number, m: StartMsg) {
    this.mode = 'race'; this.race = r; this.me = me; this.seats = m.seats; this.watching = -1; this.endT = -1; this.acc = 0; this.paused = this.held = false; this.backT = -1; this.stage.bind(r); this.stage.shot = { kind: 'grid' }; this.stage.snap(); this.put(null); this.swapOverlay(null); this.hud.coach = false; this.hud.thumbs(false, false); this.hud.begin(this.seatList(), r, this.ctl.touch); this.hud.names(this.seatList(), r); this.sound.music(-1); this.enterRace();
  }
  pause() {
    if (this.mode !== 'race' && this.mode !== 'tutorial') return; if (this.overlayPause) return; const solo = !this.host && !this.guest; if (solo) { this.paused = true; this.sound.music(-1); } const close = () => { this.overlayPause?.remove(); this.overlayPause = null; }; const quit = () => { close(); this.paused = false; if (this.mode === 'tutorial') this.taught(); else this.menu(); };
    this.overlayPause = h('div.screen.center.veil', {}, h('div.card.col', { style: { 'min-width': '17em' } }, h('h2', {}, S.paused), this.btn('jelly', S.resume, () => this.unpause()), this.ctl.touch && this.ctl.tilting ? this.btn('jelly.cream', S.recal, () => { this.ctl.calibrate(); this.unpause(); }) : null, this.btn('jelly.cream', S.quit, quit))); ui.append(this.overlayPause);
  }
  private overlayPause: HTMLElement | null = null;
  unpause() { if (!this.overlayPause) return; this.overlayPause.remove(); this.overlayPause = null; if (this.paused) { this.paused = false; this.ctl.clear(); this.ctl.calibrate(); if (this.mode === 'race' && this.race.now > 0) this.backT = 3; else this.sound.music(this.mode === 'tutorial' ? 1 : -1); } }
  /** Three, two, one, after any break. */
  private count3(dt: number) { if (this.backT < 0) return; const was = Math.ceil(this.backT); if (this.backT === 3) { this.hud.shout('3', 'count', 950); this.sound.count(3); } this.backT -= dt; const now = Math.ceil(this.backT); if (this.backT <= 0) { this.backT = -1; this.sound.count(0); this.sound.music(Math.min(3, this.race.cars[this.me].p.dtor_lap + 1)); return; } if (now !== was) { this.hud.shout(String(now), 'count', 950); this.sound.count(now); } }
  private visibility() {
    const hid = document.hidden; if (hid) { this.hidAt = Date.now(); this.sound.sleep(true); if (this.host && this.mode === 'race' && this.session?.running) { this.held = true; this.host.all({ t: 'hold' }); } else if (!this.host && !this.guest && (this.mode === 'race' || this.mode === 'tutorial')) this.pause(); }
    else { this.sound.sleep(false); this.last = performance.now(); if (this.host && this.held) { this.held = false; if (Date.now() - this.hidAt > 15000) this.session?.finish(true); else { this.host.all({ t: 'back' }); this.backT = 3; } } }
  }

  solo() { this.drop(); const s = new Session(true, { name: cfg.name, newbie: !store.get('raced', false) }, this.seedNext); s.gentle = !store.get('raced', false); this.runSession(s); const ch = store.get('ch', 0); s.room.chars = [ch, ...N8.filter((c) => c !== ch)]; s.startPick(); }
  private runSession(s: Session) {
    this.session = s; this.room = s.room; this.myId = 'h'; s.changed = () => { this.host?.all({ t: 'room', r: s.room }); this.onRoom(s.room); }; s.starts = (m) => { this.room = s.room; this.begin(s.race!, 0, m); }; s.events = (l) => { const r = s.race!; this.host?.all({ t: 'ev', l: l.map((e) => [e, r.extra(e) ?? 0]) }); this.show(l); }; s.ended = () => { store.set('raced', true); s.gentle = false; };
    s.tell = (id, m) => { if (id === '*') this.host?.all(m); else if (id === 'h') this.fromHost(m); else for (const [l, p] of this.pid) if (p === id) this.host?.links.get(l)?.send(m); };
  }
  /** Whatever the room looks like now, draw it. */
  onRoom(r: Room) {
    this.room = r; if (r.phase === 'lobby') this.lobby(r); else if (r.phase === 'pick') this.picking(r); else if (r.phase === 'awards') this.awards(r); else if (this.mode === 'race') this.hud.names(this.seatList(), this.race); else if (!this.race || this.mode !== ('race' as string)) { if (!r.people.find((p) => p.id === this.myId && p.seat >= 0) || this.guest) this.put(h('div.screen.center', {}, h('div.card', {}, S.waitNext))); }
  }

  // ---------------------------------------------------------- choosing a dessert
  private chosen = 0; private lastTurn = '';
  private picking(r: Room) {
    if (this.mode === 'race' || this.mode === 'awards') { this.hud.el.remove(); this.swapOverlay(null); this.ctl.live = false; } this.mode = 'menu'; this.layout(); this.stage.setMoodGoal(0, true); this.sound.music(0); const mine = r.picks[this.myId], turn = r.turn && r.turn !== this.myId, by = (c: number) => Object.entries(r.picks).find(([p, x]) => x === c && p !== this.myId)?.[0], show = mine ?? this.chosen; if (r.turn === this.myId && this.lastTurn !== r.turn) this.sound.pick(); this.lastTurn = r.turn;
    if (this.stage.shot.kind !== 'show' || this.stage.shot.ch !== show) { const cut = this.stage.shot.kind !== 'show'; this.stage.shot = { kind: 'show', ch: show }; if (cut) this.stage.snap(); } const nm = (id: string) => { const p = r.people.find((q) => q.id === id); return p?.name || (id === this.myId ? S.you : S.friends.slice(1, 3)); };
    const take = (c: number) => { if (turn || by(c) !== undefined) return; this.sound.pick(); this.sound.cry(c, true, 0.7); this.chosen = c; if (r.solo) store.set('ch', c); if (this.session) this.session.pick('h', c); else this.guest?.send({ t: 'pick', ch: c }); };
    const grid = h('div.grid8', {}, ...N8.map((c) => { const b = by(c); return h<'button'>('button' + (c === mine ? '.on' : b !== undefined ? '.gone' : ''), { onclick: () => take(c), 'aria-label': S.chars[c], 'data-ch': c, ...(b !== undefined ? { 'data-by': shortName(nm(b), 5) } : {}) }, h('img', { src: this.faces[c], alt: '' })); }));
    const head = r.turn ? (turn ? S.pickTurn(shortName(nm(r.turn), 10)) : S.yourTurn) : S.pick;
    const e = h('div.screen.pick', {}, h('div.timer.ink', {}, head + (r.solo ? '' : ` ${r.left}`)), h('div.corner.l', {}, this.btn('quiet', r.solo ? S.back : S.leave, () => this.menu())), h('div.who', {}, h('b.ink', {}, S.chars[show]), h('p.ink', {}, S.kinds[show]), h('p.ink', {}, S.moods[show]), h('p.ink', {}, S.perks[show])), h('div.row.end', { style: { 'align-items': 'flex-end', 'justify-content': 'space-between' } }, grid, r.solo ? this.btn('jelly.big', S.go, () => this.session?.race0()) : null)); if (this.screen?.classList.contains('pick')) e.style.animation = 'none'; this.put(e);
  }

  // ---------------------------------------------------------- prizes
  private awards(r: Room) {
    const q = r.result; if (!q) return; if (this.mode === 'race') { this.hud.el.remove(); } this.mode = 'awards'; this.ctl.live = false; this.watching = -1; this.swapOverlay(null); this.overlayPause?.remove(); this.overlayPause = null; this.held = false; this.layout(); this.sound.music(0); this.stage.setPodium(q.champion >= 0 ? [q.champion, ...q.order.filter((s) => s !== q.champion)] : q.order); this.stage.shot = { kind: 'podium' }; this.stage.snap(); this.stage.setMoodGoal(2, true);
    const mySeat = r.people.find((p) => p.id === this.myId)?.seat ?? -1, name = (s: number) => { const p = r.people.find((x) => x.seat === s); return p?.name || S.chars[r.chars[s]]; }, solo = !this.host && !this.guest, cup = q.champion >= 0;
    const list = standing(q), rows = h('div.rows', {}, ...list.map((s, i) => h('div' + (s === mySeat ? '.me' : ''), { style: { '--i': 7 - i } }, h('b', {}, String(i + 1)), h('img', { src: this.faces[r.chars[s]], alt: S.chars[r.chars[s]] }), h('div.n', {}, h('span', {}, name(s)), q.titles[s] ? h('em', {}, q.titles[s]) : null), h('span.t', {}, q.times[s] >= 0 ? clockText(q.times[s]) : S.notDone), h('span.p', {}, h('i', {}, '+' + q.gain[s]), String(q.scores[s])))));
    const again = this.guest ? h('p.ink', {}, S.hostAgain) : this.btn('jelly', cup ? S.newCup : S.again, () => { this.session!.again(); });
    this.put(h('div.screen.awards', {}, rows, h('div.side', {}, h('div', {}, q.settled ? h('p.ink', {}, S.settled) : null, cup ? h('div.ink.top.champ', {}, h('span', { svg: CUP, style: { display: 'inline-block', width: '2em', 'vertical-align': '-.5em' } }), S.champion, h('div', {}, shortName(name(q.champion), 12))) : h('div.ink.top', {}, S.race(q.raceNo))), h('div.col', {}, again, this.btn('jelly.cream', S.image, () => void this.photo(r)), this.btn('jelly.cream', solo ? S.home : S.leave, () => this.menu()))))); if (cup) this.sound.cry(r.chars[q.champion], true);
  }
  /** A picture for the group chat: places, titles, and the way in. */
  async photo(r: Room): Promise<Blob | null> {
    const q = r.result!, W = 1080, H = 1440, c = h<'canvas'>('canvas', { width: W, height: H }), g = c.getContext('2d')!, font = (px: number) => `900 ${px}px "PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif`, w0 = this.stage.w, h0 = this.stage.h, shot = this.stage.shot; this.stage.resize(1080, 620); this.stage.snap(); this.stage.draw(0, 1, -1); g.drawImage(canvas, 0, 0, W, 620); this.stage.shot = shot; this.stage.resize(w0, h0); const bg = g.createLinearGradient(0, 560, 0, H); bg.addColorStop(0, '#5b2a8c'); bg.addColorStop(1, '#2b1547'); g.fillStyle = bg; g.beginPath(); g.moveTo(0, 620); for (let i = 0; i <= 9; i++) { g.quadraticCurveTo(i * 120 - 60, 560, i * 120, 610); } g.lineTo(W, H); g.lineTo(0, H); g.fill();
    const ink = (t: string, x: number, y: number, px: number, col = '#fff3e0', al: CanvasTextAlign = 'left', max = 900) => { g.font = font(px); g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = px * 0.26; g.strokeStyle = '#2b1547'; g.strokeText(t, x, y, max); g.fillStyle = col; g.fillText(t, x, y, max); }; ink(S.title, 54, 118, 92, '#ff8fb4'); if (q.champion >= 0) { const p = r.people.find((x) => x.seat === q.champion); ink(`${S.champion}  ${shortName(p?.name || S.chars[r.chars[q.champion]], 12)}`, 540, 700, 56, '#ffc233', 'center'); }
    const im = await Promise.all(this.faces.map((s) => new Promise<HTMLImageElement>((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = s; }))); const y0 = q.champion >= 0 ? 735 : 670, st = (1330 - y0) / 8; standing(q).forEach((s, i) => { const y = y0 + i * st, p = r.people.find((x) => x.seat === s), mine = !!p; g.fillStyle = mine ? '#ffd0df' : 'rgba(255,243,224,.14)'; g.beginPath(); g.roundRect(50, y, W - 100, st - 10, 26); g.fill(); g.textBaseline = 'middle'; const col = mine ? '#2b1547' : '#fff3e0', m = y + (st - 10) / 2; g.fillStyle = col; g.textAlign = 'left'; g.font = font(42); g.fillText(String(i + 1), 78, m); g.drawImage(im[r.chars[s]], 126, m - 36, 72, 72); g.font = font(36); g.fillText(shortName(p?.name || S.chars[r.chars[s]], 10), 214, m, 380); if (q.titles[s]) { g.font = font(29); g.fillStyle = '#c21a57'; g.fillText(q.titles[s], 610, m, 300); } g.font = font(38); g.fillStyle = col; g.textAlign = 'right'; g.fillText(String(q.scores[s]), W - 82, m); g.textBaseline = 'alphabetic'; });
    ink(location.origin + location.pathname, 540, 1396, 34, '#3fe0c0', 'center'); const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); if (!blob) return null; const f = new File([blob], 'candy-drift.png', { type: 'image/png' }); const nav = navigator as Navigator & { canShare?: (d: object) => boolean }; if (this.ctl.touch && nav.canShare?.({ files: [f] })) { try { await nav.share({ files: [f] }); return blob; } catch { /* closed the sheet */ return blob; } } const a = h<'a'>('a', { href: URL.createObjectURL(blob), download: 'candy-drift.png' }); document.body.append(a); a.click(); a.remove(); return blob;
  }

  // ---------------------------------------------------------- friends
  friends() { const inp = h<'input'>('input.field.code', { maxLength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, id: 'code', placeholder: '····', 'aria-label': S.codeAsk }); inp.addEventListener('input', (e) => { if ((e as InputEvent).isComposing) return; inp.value = cleanCode(inp.value); if (inp.value.length === 4) void this.join(inp.value); }); this.put(h('div.screen.center', {}, h('div.corner.l', {}, this.btn('quiet', S.back, () => this.menu())), h('div.row.duo', { style: { gap: '1.6em' } }, h('div.card.col', { style: { width: 'min(17em,92vw)' } }, h('h2', {}, S.open), h('p.muted', {}, S.hostTip), this.btn('jelly', S.open, () => void this.openRoom())), h('div.card.col', { style: { 'align-items': 'center' } }, h('h2', {}, S.join), h('p.muted', {}, S.codeAsk), inp)))); }
  private busy(t: string) { this.put(h('div.screen.center', {}, h('div.corner.l', {}, this.btn('quiet', S.back, () => this.menu())), h('div.card', {}, t))); }
  private notice(t: string, again?: () => void, tips?: string[], label = S.retry) { this.put(h('div.screen.center', {}, h('div.card.col', { style: { 'max-width': '26em' } }, h('b', {}, t), tips ? h('div', {}, ...tips.map((x, i) => h('p', {}, `${i + 1}. ${x}`))) : null, h('div.row', {}, again ? this.btn('jelly', label, again) : null, this.btn('jelly.cream', S.home, () => this.menu()))))); }
  async openRoom() {
    this.drop(); this.busy(S.loading); const H = new Host(), s = new Session(false, { name: cfg.name, newbie: !store.get('raced', false) }, this.seedNext); this.host = H; this.runSession(s);
    H.onJoin = (l, m) => { if (m.v !== VERSION) { l.send({ t: 'no', why: 'version' }); setTimeout(() => l.close(), 400); return; } const id = `g${Math.random().toString(36).slice(2, 8)}`, a = s.enter(id, trimName(String(m.name ?? '')).trim(), !!m.newbie, String(m.token ?? '')); if ('no' in a) { l.send({ t: 'no', why: a.no }); setTimeout(() => l.close(), 400); return; } for (const [x, p] of [...this.pid]) if (p === a.ok && x !== l.id) { this.pid.delete(x); H.links.get(x)?.close(); } this.pid.set(l.id, a.ok); l.send({ t: 'hi', id: a.ok, r: s.room }); const p = s.person(a.ok); if (s.room.phase === 'race' && p && p.seat >= 0 && s.race) l.send({ t: 'race', m: { chars: s.room.chars, grid: N8, seed: 1, seats: Object.fromEntries(s.room.people.filter((x) => x.seat >= 0).map((x) => [x.seat, x.id])), raceNo: s.room.raceNo }, late: true, things: s.race.things, finished: s.race.cars.map((c) => c.finish) }); this.sound.pick(); };
    H.onLeave = (l) => { const p = this.pid.get(l.id); this.pid.delete(l.id); if (p) s.leave(p); }; H.onFast = (l, a) => { const p = this.pid.get(l.id); if (p) s.car(p, a); };
    H.onMsg = (l, m) => { const id = this.pid.get(l.id), p = id ? s.person(id) : undefined; if (!id || !p) return; if (m.t === 'pick') s.pick(id, Number(m.ch)); else if (m.t === 'ready') s.isReady(id); else if (m.t === 'bye') s.leave(id, true); else if (m.t === 'use' && s.race && s.running && p.seat >= 0 && !p.away) s.race.use(p.seat, !!m.f); else if (m.t === 'mine' && s.race && p.seat >= 0 && Array.isArray(m.l)) { const l2 = (m.l as Ev[]).slice(0, 12).filter((e) => e && 'i' in e && e.i === p.seat && ['boost', 'pad', 'start', 'wall', 'land', 'jump', 'fell', 'bump'].includes(e.t)); const y = s.race.cars[p.seat].tally; for (const e of l2) { if (e.t === 'boost') { if (e.tier === 3) y.gold++; } else if (e.t === 'pad') y.pads++; else if (e.t === 'wall') y.walls++; else if (e.t === 'fell') y.falls++; } if (l2.length) { this.show(l2); H.all({ t: 'ev', l: l2.map((e) => [e, 0]) }, l.id); } } };
    try { s.room.code = await H.open(); if (this.host !== H) return; this.lobby(s.room); } catch { if (this.host === H) { this.drop(); this.notice(S.netDown, () => void this.openRoom()); } }
  }
  private pid = new Map<string, string>();
  private lobby(r: Room) {
    this.mode = 'menu'; if (this.stage.shot.kind !== 'intro') this.attract(); if (!r.code && this.host) return; const link = `${location.origin}${location.pathname}?room=${r.code}`; const share = async () => { const nav = navigator as Navigator & { share?: (d: object) => Promise<void> }; try { if (this.ctl.touch && nav.share) { await nav.share({ title: S.title, url: link }); return; } await navigator.clipboard.writeText(link); this.toast(S.copied); } catch { this.toast(link); } };
    const list = h('div.people', {}, ...[0, 1, 2, 3].map((i) => { const p = r.people[i]; return p ? h('div', {}, p.newbie ? h('span.sprout', { svg: SPROUT, title: S.newbie }) : null, h('span', {}, p.name || S.chars[0]), p.id === 'h' ? h('span.tag', {}, S.host) : null, p.id === this.myId ? h('span.tag', {}, S.you) : null, this.host && p.id !== 'h' ? h<'button'>('button', { onclick: () => this.kick(p.id) }, S.kick) : null) : h('div.none', {}, S.waiting); }));
    this.put(h('div.screen.center', {}, h('div.corner.l', {}, this.btn('quiet', S.leave, () => this.menu())), h('div.row.duo', { style: { gap: '1.6em', 'align-items': 'stretch' } }, h('div.card.col', { style: { 'justify-content': 'center', 'align-items': 'center' } }, h('span.muted', {}, S.roomCode), h('div.codebig', { id: 'roomcode' }, r.code), this.btn('jelly.mint', S.share, () => void share())), h('div.card.col', { style: { 'max-width': '24em' } }, list, this.host ? this.btn('jelly', S.begin, () => this.session?.startPick()) : h('p', {}, S.waitHost), h('p.muted', { style: { 'font-size': '.72em' } }, S.ip))))); if (this.screen) this.screen.style.animation = 'none';
  }
  private kick(id: string) { for (const [l, p] of this.pid) if (p === id) { const k = this.host?.links.get(l); k?.send({ t: 'no', why: 'kicked' }); this.pid.delete(l); setTimeout(() => k?.close(), 300); } this.session?.kick(id); }
  toast(t: string) { const e = h('div.feed', { style: { top: 'auto', bottom: '1.2em' } }, h('div', {}, t)); ui.append(e); setTimeout(() => e.remove(), 2600); }
  async join(code: string, back = false) {
    if (!back) { this.drop(); this.busy(S.connecting); } const G = new Guest(code); this.guest?.close(); this.guest = G; G.onMsg = (m) => { if (this.guest === G) this.fromHost(m); }; G.onFast = (a) => { if (this.guest !== G || this.mode !== 'race' || !this.guestRun) return; this.lastFast = performance.now(); if (this.hold) { this.hold = 0; this.held = false; this.swapOverlay(null); } this.race.apply(a); }; G.onLost = () => { if (this.guest === G) this.lost(code); };
    try { await G.join({ t: 'hello', name: cfg.name, newbie: !store.get('raced', false), token: this.token }); } catch (e) { if (this.guest !== G) return; const why = (e as Error).message; if (back) { this.lost(code); return; } this.drop(); if (why === 'none') this.notice(S.noRoom, () => this.friends()); else if (why === 'server') this.notice(S.netDown, () => void this.join(code)); else this.notice(S.netFail, () => void this.join(code), S.netTips); }
  }
  /** The line to the host went quiet: knock again for fifteen seconds. */
  private lost(code: string) {
    const racing = this.mode === 'race' && this.room?.phase === 'race'; if (!this.rejoin) { this.rejoin = performance.now(); if (racing) { this.held = true; this.hold = performance.now(); this.swapOverlay(h('div.watch.ink', {}, S.offline)); } else if (this.mode !== 'awards') this.busy(S.offline); }
    if (performance.now() - this.rejoin < 15000) { setTimeout(() => { if (this.guest && this.guest.code === code) void this.join(code, true); }, 1200); return; } this.rejoin = 0; if (racing) this.settle(); else if (this.mode === 'awards') { this.guest?.close(); this.guest = null; if (this.screen) this.noAgain(this.screen); } else { this.drop(); this.notice(S.hostGone); }
  }
  /** The host is not coming back; everyone keeps the place they had. */
  private settle() { const r = this.room; if (!r || r.phase !== 'race') return; this.hold = 0; this.held = false; this.guestRun = false; const order = [...this.race.order], gain = N8.map((s) => R.points(order.indexOf(s))); const g = this.guest; this.guest = null; g?.close(); this.awards({ ...r, phase: 'awards', result: { order, times: this.race.cars.map((c) => c.finish), gain, scores: R.addRace(r.scores, order), raceNo: r.raceNo + 1, champion: -1, titles: {}, settled: true } }); this.put(this.noAgain(this.screen!)); }
  private noAgain(e: HTMLElement) { e.querySelectorAll('.side .col > :first-child').forEach((x) => x.remove()); return e; }
  private beat = 0;
  private net(dt: number) { this.beat += dt; if (this.host && this.beat > 3) { this.beat = 0; const t = performance.now(); for (const l of [...this.host.links.values()]) { if (t - l.heard > 12000) l.close(); else l.send({ t: 'ping', at: t }); } } if (!this.guest || this.mode !== 'race' || !this.guestRun || document.hidden) return; const t = performance.now(); if (!this.hold && t - this.lastFast > 1500) { this.hold = t; this.held = true; this.swapOverlay(h('div.watch.ink', {}, S.hostAway)); } if (this.hold && !this.rejoin && t - this.hold > 15000) this.settle(); }
  private fromHost(m: Msg) {
    switch (m.t) {
      case 'hi': this.myId = String(m.id); this.rejoin = 0; if (this.mode !== 'race') this.onRoom(m.r as Room); else this.room = m.r as Room; break; case 'room': this.onRoom(m.r as Room); break; case 'taken': this.toast(S.taken(S.chars[Number(m.ch)])); break;
      case 'no': { const w = String(m.why); this.drop(); if (w === 'version') this.notice(S.version, () => location.reload(), undefined, S.refresh); else this.notice(w === 'full' ? S.full : w === 'kicked' ? S.kicked : S.noRoom, w === 'full' ? () => this.friends() : undefined); break; }
      case 'race': { const q = m.m as StartMsg, seat = Number(Object.entries(q.seats).find(([, id]) => id === this.myId)?.[0] ?? -1); if (seat < 0) break; const keep = m.late && this.mode === 'race' && this.race.guest; if (!keep) { const r = new Race({ chars: q.chars, grid: q.grid, seed: q.seed, me: seat, guest: true, ctrl: N8.map((i) => (i === seat ? 'me' : q.seats[i] ? 'net' : 'ai')) }); if (this.room) this.room.phase = 'race'; this.begin(r, seat, q); this.epoch = 0; this.guestRun = false; } if (m.late) { this.race.things = (m.things as Race['things']) ?? []; (m.finished as number[]).forEach((f, i) => { this.race.cars[i].finish = f; }); this.guestRun = true; this.lastFast = performance.now(); this.held = false; this.hold = 0; this.swapOverlay(null); this.stage.shot = { kind: 'chase', car: seat }; this.stage.snap(); } this.guest?.send({ t: 'ready' }); break; }
      case 'run': this.guestRun = true; this.lastFast = performance.now(); break; case 'ev': if (this.mode === 'race' && Array.isArray(m.l)) { const out: Ev[] = []; for (const [e, x] of m.l as [Ev, number[] | 0][]) if (this.race.told(e, x || undefined)) out.push(e); this.show(out); } break;
      case 'yours': this.race.takeOver(m.x as number[]); this.race.now = Number(m.now) + 3; this.epoch = Number(m.e); this.stage.snap(); this.stage.setMoodGoal(Math.min(2, this.race.cars[this.me].p.dtor_lap)); break;
      case 'hold': if (this.mode === 'race') { this.hold = performance.now(); this.held = true; this.swapOverlay(h('div.watch.ink', {}, S.hostAway)); } break; case 'back': if (this.mode === 'race') { this.hold = 0; this.held = false; this.lastFast = performance.now() + 3200; this.swapOverlay(null); this.backT = 3; } break;
    }
  }
}
/** After the fourth race the whole cup is what counts. */
function standing(q: NonNullable<Room['result']>) { return q.champion < 0 ? q.order : [...q.order].sort((a, b) => q.scores[b] - q.scores[a] || q.order.indexOf(a) - q.order.indexOf(b)); }
const game = new Game();
if (TEST) (window as unknown as { __g: Game }).__g = game;
if (TEST) void import('./testkit').then((m) => m.install(game as never));
