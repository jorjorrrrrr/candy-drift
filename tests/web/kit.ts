import { expect, type Page } from '@playwright/test';
/* eslint-disable @typescript-eslint/no-explicit-any */
export const PEER = { host: 'localhost', port: 9100, path: '/p', secure: false, config: { iceServers: [] } };
/** Watches a page for errors and for talking to strangers. */
export function guard(p: Page) { const bad: string[] = []; p.on('pageerror', (e) => bad.push('error: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|favicon/.test(m.text())) bad.push('console: ' + m.text()); }); p.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', ''].includes(u.hostname) && !['blob:', 'data:'].includes(u.protocol)) bad.push('stranger: ' + r.url()); }); return bad; }
export async function open(p: Page, o: { query?: string; taught?: boolean; name?: string; raced?: boolean } = {}) {
  await p.addInitScript(([peer, taught, name, raced]) => { (window as any).__peer = peer; if (!localStorage.getItem('set')) { localStorage.setItem('set', '1'); if (taught) localStorage.setItem('candy-drift.taught', 'true'); if (raced) localStorage.setItem('candy-drift.raced', 'true'); if (name) { localStorage.setItem('candy-drift.named', 'true'); localStorage.setItem('candy-drift.cfg', JSON.stringify({ name, quality: 'low' })); } } }, [PEER, !!o.taught, o.name ?? '', !!o.raced] as const);
  await p.goto('./' + (o.query ?? '')); await p.waitForFunction('window.__t'); await p.evaluate(() => (window as any).__t.manual(true)); }
export const st = (p: Page) => p.evaluate(() => (window as any).__t.state());
export const step = (p: Page, n: number, draw = false) => p.evaluate(([n, d]) => (window as any).__t.step(n, d), [n, draw] as const);
export async function press(p: Page, sel: string) { const l = p.locator(sel).first(); await l.waitFor(); await l.dispatchEvent('click'); }
export async function raceOut(p: Page, max = 14000) { await p.evaluate((max) => { const t = (window as any).__t; for (let i = 0; i < max; i++) { if (t.state().mode !== 'race') return; if (i % 60 === 0) t.auto(); t.step(1, false); } }, max); expect((await st(p)).mode).toBe('awards'); }
/** Fingers: real touch events at places given as parts of the screen. */
export async function finger(p: Page, type: 'touchstart' | 'touchmove' | 'touchend', id: number, x: number, y: number) { await p.evaluate(([type, id, x, y]) => { const el = document.getElementById('view')!, X = (x as number) * innerWidth, Y = (y as number) * innerHeight, t = { identifier: id, clientX: X, clientY: Y, target: el }; const e = new Event(type as string, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'changedTouches', { value: [t] }); Object.defineProperty(e, 'touches', { value: type === 'touchend' ? [] : [t] }); el.dispatchEvent(e); }, [type, id, x, y] as const); }
export const tilt = (p: Page, beta: number, gamma: number) => p.evaluate(([b, g]) => { const e = new Event('deviceorientation'); Object.assign(e, {}); Object.defineProperty(e, 'beta', { value: b }); Object.defineProperty(e, 'gamma', { value: g }); dispatchEvent(e); }, [beta, gamma] as const);
/** From the character screen of a solo game: choose a course and wait for the grid. */
export async function go(p: Page, map = 0) { await press(p, '.jelly.big'); await press(p, `[data-map="${map}"]`); await p.waitForFunction(() => (window as any).__t.state().mode === 'race', null, { timeout: 30000 }); }
