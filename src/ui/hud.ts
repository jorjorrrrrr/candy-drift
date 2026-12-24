import * as THREE from 'three';
import type { Ev, Race } from '../sim/race';
import { fromLine } from '../sim/track';
import { mainS } from '../sim/kin';
import { tier } from '../rules';
import type { Controls } from './input';
import { clockText, h, shortName, store } from './dom';
import { ITEM, PAUSE, SHIELD, SPROUT, UP } from './icons';
import { S } from './strings';
import type { Stage } from '../render/stage';

export interface Seat { name: string; bot: boolean; newbie: boolean }
const RING = 2 * Math.PI * 46;
export class Hud {
  el: HTMLElement; private rank = h('b.ink', {}, '1'); private rankBox: HTMLElement; private lap = h('div.lapbox.ink'); private slot: HTMLElement; private inn = h('div.in'); private arc: SVGCircleElement; private up: HTMLElement; private dn: HTMLElement; private feed = h('div.feed'); private labels = h('div.labels'); private tags: HTMLElement[] = []; private shoutBox = h('div'); private hint = h('div.hint.ink', { hidden: true }); private tl = h('div.thumb.l.ink'); private tr = h('div.thumb.r.ink'); private pad = h('div.padk', { hidden: true }, h('i')); private last: Record<string, unknown> = {}; private seen: number[] = store.get('seen', [0, 0, 0, 0, 0]); private learned = store.get('learned', { drift: false, gas: false }); private showWay = 0; private still = 0; coach = false; private tagText: string[] = [];
  constructor(private portraits: string[], onPause: () => void) {
    this.rankBox = h('div.rank', {}, this.rank, h('i.ink', {}, '/8')); this.slot = h('div.slot', { svg: `<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#2b1547" stroke-opacity=".55" stroke-width="9"/><circle class="a" cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" transform="rotate(-90 50 50)" stroke-dasharray="0 999"/>${[3600 / 13200, 7800 / 13200, 1].map((k) => { const a = k * 6.283 - 1.571, c = Math.cos(a), s = Math.sin(a); return `<path d="M${50 + c * 40} ${50 + s * 40}L${50 + c * 53} ${50 + s * 53}" stroke="#2b1547" stroke-width="4" stroke-linecap="round"/>`; }).join('')}</svg>` }); this.arc = this.slot.querySelector('.a')!;
    this.up = h('div.way.up.ink'); this.dn = h('div.way.dn.ink'); this.slot.append(this.inn, this.up, this.dn); this.el = h('div.hud', {}, this.labels, this.tl, this.tr, this.pad, this.rankBox, this.lap, this.slot, h('div.corner', {}, h('button.round', { svg: PAUSE, onclick: onPause, 'aria-label': S.paused })), this.feed, this.hint, this.shoutBox); for (let i = 0; i < 8; i++) { const d = h('div', { hidden: true }); this.tags.push(d); this.labels.append(d); }
  }
  private set(k: string, v: unknown, f: () => void) { if (this.last[k] !== v) { this.last[k] = v; f(); } }
  begin(seats: Seat[], race: Race, touch: boolean) { this.last = {}; this.showWay = 0; this.still = 0; this.feed.replaceChildren(); this.shoutBox.replaceChildren(); this.hint.hidden = true; this.rankBox.style.visibility = this.lap.style.visibility = race.alone ? 'hidden' : ''; this.tagText = seats.map((s, i) => s.name || S.chars[race.cars[i].ch]); this.tags.forEach((d, i) => { const s = seats[i]; d.className = s?.bot ? 'bot' : ''; }); void touch; }
  names(seats: Seat[], race: Race) { this.tagText = seats.map((s, i) => s.name || S.chars[race.cars[i].ch]); this.tags.forEach((d, i) => { d.className = seats[i]?.bot ? 'bot' : ''; }); this.last = {}; this.sprouts = seats.map((s) => s.newbie); }
  private sprouts: boolean[] = [];
  shout(text: string, cls = '', ms = 1500) { const e = h('div.shout.ink' + (cls ? '.' + cls.split(' ').join('.') : ''), {}, text); if (!cls.includes('stay')) for (const o of Array.from(this.shoutBox.children)) if (o.className === e.className) o.remove(); this.shoutBox.append(e); setTimeout(() => e.remove(), ms); }
  private say(...k: (Node | null)[]) { const d = h('div', {}, ...k.filter((x): x is Node => !!x)); this.feed.append(d); while (this.feed.children.length > 2) this.feed.firstChild!.remove(); setTimeout(() => d.remove(), 2600); }
  private face(r: Race, i: number) { return h<'img'>('img', { src: this.portraits[r.cars[i].ch], alt: S.chars[r.cars[i].ch] }); }
  on(e: Ev, r: Race, me: number) {
    const pic = (n: number) => h('span', { svg: ITEM[n], style: { display: 'contents' } }), sh = () => h('span', { svg: SHIELD, style: { display: 'contents' } });
    if (e.t === 'jar' && e.i === me) { this.seen[e.item]++; store.set('seen', this.seen); this.showWay = this.seen[e.item] <= 3 ? 1 : 0; }
    else if (e.t === 'hit' && (e.i === me || e.by === me) && !(e.i === me && e.by === me)) { this.say(this.face(r, e.by), pic(e.kind), h('span', {}, '→'), this.face(r, e.i), e.broke ? sh() : null); }
    else if (e.t === 'swap' && e.at === me) this.say(this.face(r, e.i), pic(4), h('span', {}, '→'), this.face(r, me)); else if (e.t === 'boost' && e.i === me && !this.learned.drift) { this.learned.drift = true; store.set('learned', this.learned); }
  }
  tell(text: string | null, where: 'l' | 'r' | 'c' = 'c', key?: string) { this.set('hint', (text ?? '') + where + (key ?? ''), () => { this.hint.hidden = !text; this.hint.className = 'hint ink ' + where; this.hint.replaceChildren(...(text ? [document.createTextNode(text)] : [])); }); }
  /** Once a frame; touches the page only where something changed. */
  update(r: Race, me: number, c: Controls, stage: Stage, dt: number, watching: boolean) {
    const m = r.cars[me], k = m.k; this.set('rank', m.place, () => { const was = Number(this.rank.textContent); this.rank.textContent = String(m.place); if (m.place < was) { this.rankBox.classList.remove('bump'); void this.rankBox.offsetWidth; this.rankBox.classList.add('bump'); } }); const lap = Math.min(3, m.p.dtor_lap + 1); this.set('lap', lap, () => { this.lap.textContent = `${S.lap} ${lap}/3`; });
    const it = m.r.dtor_item; this.set('item', it, () => { this.inn.innerHTML = ITEM[it]; this.slot.classList.toggle('has', it > 0); if (!it) this.showWay = 0; });
    this.set('ways', `${it}${this.showWay}${c.touch}`, () => { const show = it > 0 && (!c.touch || this.showWay > 0); for (const [el, key, txt, f] of [[this.up, 'E', S.ups[it], true], [this.dn, 'Q', S.downs[it], false]] as const) { el.classList.toggle('show', show); el.replaceChildren(c.touch ? h('span', { svg: UP, style: { display: 'contents' } }) : h('kbd', {}, key), document.createTextNode(txt)); void f; } });
    const d = m.r.dtor_drift, t = tier(d); this.set('arc', Math.round((Math.min(1, d / 13200) * 100)), () => { this.arc.style.strokeDasharray = `${(Math.min(1, d / 13200) * RING) / 1} 999`; this.arc.style.opacity = d > 60 ? '1' : '0'; }); this.set('tier', t, () => { this.arc.style.stroke = ['#ffd9ec', '#ffffff', '#ff3f94', '#ffc233'][t]; this.arc.style.strokeWidth = String([6, 7, 9, 12][t]); });
    // small nudges, each only until it has been done once
    if (!this.coach && !watching) { const f = fromLine(mainS(k)), tl = c.tilting, key = !c.touch; if (r.now > 90 && k.v < 4 && !m.input.gas && k.rescue === 0 && m.r.dtor_spin === 0) this.still += dt; else this.still = 0; const right = !c.touch || !tl;
      if (this.still > 0.6) this.tell(key ? S.hGasKey : S.hGas, key ? 'c' : 'r'); else if (!this.learned.drift && r.now > 0 && t > 0 && k.drift) this.tell(S.hRelease, key ? 'c' : right ? 'r' : 'l'); else if (!this.learned.drift && r.now > 0 && ((f > 62 && f < 185) || (f > 440 && f < 700)) && !k.drift) this.tell(key ? S.hDriftKey : right ? S.hDriftPad : S.hDrift, key ? 'c' : right ? 'r' : 'l'); else this.tell(null); }
    const early = c.touch && !watching && (r.now < 200 || this.coach); this.set('thumbs', `${early}${c.tilting}`, () => { this.tl.classList.toggle('show', early); this.tr.classList.toggle('show', early); const [a, b] = c.tilting ? [S.t2, '油门'] : [S.t1, S.t2]; this.tl.textContent = a; this.tr.textContent = b; });
    this.pad.hidden = !c.pad; if (c.pad) { this.pad.style.transform = `translate(${c.pad.x}px,${c.pad.y}px)`; (this.pad.firstChild as HTMLElement).style.transform = `translateX(${c.pad.v * 2.9}em)`; }
    const v = new THREE.Vector3(), cam = stage.cam, watch = stage.shot.kind === 'chase' ? stage.shot.car : -1;
    r.cars.forEach((o, i) => { const el = this.tags[i]; if (i === me || i === watch || r.alone || stage.shot.kind !== 'chase') { this.set('v' + i, 0, () => { el.hidden = true; }); return; } const p = stage.karts[i].root.position, d2 = p.distanceTo(cam.position); v.copy(p); v.y += 3.1; const q = (v.x - cam.position.x) ** 2 + (v.z - cam.position.z) ** 2; v.y -= 0.00028 * q; v.project(cam); const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && d2 < 150 && d2 > 4.5; if (!vis) { this.set('v' + i, 0, () => { el.hidden = true; }); return; } const far = d2 > 48; this.set('v' + i, far ? 'f' + o.place : 'n' + this.tagText[i], () => { el.hidden = false; el.classList.toggle('far', far); el.classList.toggle('ink', far); el.replaceChildren(); if (!far && this.sprouts[i]) el.append(h('span', { svg: SPROUT, style: { display: 'contents' } })); el.append(document.createTextNode(far ? String(o.place) : shortName(this.tagText[i]))); }); el.style.transform = `translate(${((v.x + 1) / 2) * stage.w}px,${((1 - v.y) / 2) * stage.h}px) translate(-50%,-100%)`; });
  }
  thumbs(l: boolean, r: boolean) { this.tl.classList.toggle('glow', l); this.tr.classList.toggle('glow', r); }
  best(ticks: number) { this.shout(`${S.best} ${clockText(ticks)}`, 'gold small', 2000); }
}
