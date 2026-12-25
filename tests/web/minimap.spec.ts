import { expect, test, type Page } from '@playwright/test';
import { go, guard, open, press, st, step } from './kit';
/* eslint-disable @typescript-eslint/no-explicit-any */
const map = (p: Page, watch?: number) => p.evaluate((w) => (window as any).__t.map(w), watch);
const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), away = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y);
const mint = (c: number[]) => c[1] > c[0] + 20 && c[3] > 200, UI = async (p: Page) => p.evaluate(() => (window as any).__looks as string[]);
/** Everything the small map promises, held against the 3D scene. Returns what was looked at. */
export function look(m: any, ui: string[], who: string, slack = 1.5) {
  const on = m.cars.map((c: any, i: number) => (c.on ? i : -1)).filter((i: number) => i >= 0); expect(m.dots.map((d: any) => d.i).sort(), who + ': one mark for each car').toEqual(on); expect(m.dots.at(-1).i, who + ': the car followed is on top').toBe(m.me);
  let colour = 0; for (const [n, d] of m.dots.entries()) { const e = m.cars[d.i].e; expect(Math.hypot(d.x - e[0], d.y - e[1]), `${who}: car ${d.i} is where it stands in the scene`).toBeLessThan(slack); for (const [v, max] of [[d.x, m.size[0]], [d.y, m.size[1]]]) { expect(v).toBeGreaterThan(6); expect(v).toBeLessThan(max - 6); } if (d.i !== m.me && !d.human && m.dots.slice(n + 1).every((o: any) => away(o, d) > (o.i === m.me ? 21 : 13))) { expect(far(d.px, hex(ui[d.ch])), `${who}: car ${d.i} has its own colour`).toBeLessThan(12); colour++; } }
  let ahead = 0; for (const a of m.ahead) if (m.dots.every((d: any) => away(d, { x: a.u, y: a.v }) > (d.i === m.me ? 19 : 11))) { expect(mint(a.px), `${who}: ${a.d} units ahead is lit`).toBe(true); ahead++; }
  return { colour, ahead };
}
/** The map is painted twenty times a second, so four drawn frames bring it up to date. */
const settle = async (p: Page) => { for (let i = 0; i < 4; i++) await step(p, 1, true); };
for (const k of [0, 1, 2]) test(`the small map, course ${k}: three whole laps`, async ({ page }, info) => {
  test.setTimeout(500000); const bad = guard(page); await open(page, { taught: true, name: '图', raced: true }); await press(page, '#start'); await press(page, '.menu .jelly'); await go(page, k); const ui = await UI(page);
  let colour = 0, ahead = 0, shots = 0, plank = 0, right = 0, jumps = 0; const seen = new Set<number>(); await settle(page); const m0 = await map(page); expect(m0.track).toBe(k); expect(m0.shown).toBe(true);
  // the whole ring is drawn, inside the picture
  for (const r of m0.ring) { expect(r.a).toBeGreaterThan(200); expect(r.u).toBeGreaterThan(8); expect(r.u).toBeLessThan(m0.size[0] - 8); expect(r.v).toBeGreaterThan(8); expect(r.v).toBeLessThan(m0.size[1] - 8); }
  // on screen, clear of the pause button and the place number
  const [a, ...others] = m0.boxes; expect(a[0]).toBeGreaterThanOrEqual(0); expect(a[1]).toBeGreaterThanOrEqual(0); expect(a[2]).toBeLessThanOrEqual(m0.view[0]); expect(a[3]).toBeLessThanOrEqual(m0.view[1]); for (const b of others) if (b) expect(Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1).toBe(false); expect(others[0]).toBeTruthy();
  for (let i = 0; i < 400 && (await st(page)).mode === 'race' && (await st(page)).finish < 0; i++) {
    await page.evaluate((i) => { const t = (window as any).__t, c = (window as any).__g.race.cars[0]; for (let n = 0; n < 53 && t.state().mode === 'race'; n++) { if (n % 30 === 0) t.auto(); c.level = 3; if (i % 2) c.brain.plank = true; t.step(1, false); } }, i); if ((await st(page)).mode !== 'race' || (await st(page)).finish >= 0) break; await settle(page); if ((await st(page)).finish >= 0) break;
    let m = await map(page); if (m.dots.some((d: any) => Math.hypot(d.x - m.cars[d.i].e[0], d.y - m.cars[d.i].e[1]) > 1.5)) { jumps++; await settle(page); m = await map(page); } /* two cars changed places since the last painting, at most a twentieth of a second ago */ const s = await st(page), o = look(m, ui, `course ${k}, ${(s.now / 60).toFixed(1)} s`); colour += o.colour; ahead += o.ahead; shots++; plank += m.cars.filter((c: any) => c.path).length; seen.add(Math.floor((m.cars[0].s / 1765) * 12));
    // the map is not a mirror image: what is right of the car on screen is right of it on the map
    if (!m.cars[0].path && Math.abs(s.heading) < 0.4 && s.spin === 0 && m.seen[1] > m.seen[0]) { const [r, c] = [m.right, m.mid], f = m.ahead[1], x = f.u - c[0], y = f.v - c[1]; void x; void y; const h = await page.evaluate(() => { const g = (window as any).__g, q = g.race.cars[0].k; return q.path; }); if (!h) { const T = m.dots.at(-1), dx = c[0] - T.x, dy = c[1] - T.y; if (Math.hypot(dx, dy) > 2.5) { expect(dx * (r[1] - c[1]) - dy * (r[0] - c[0]), 'right is right').toBeGreaterThan(0); right++; } } }
  }
  console.log(info.project.name, 'course', k, 'looks', shots, 'colours', colour, 'lit road', ahead, 'on the shortcut', plank, 'left and right', right, 'caught mid-jump', jumps, 'parts of the lap', seen.size); expect(shots).toBeGreaterThan(100); expect(jumps).toBeLessThan(8); expect(colour).toBeGreaterThan(80); expect(ahead).toBeGreaterThan(200); expect(plank).toBeGreaterThan(0); expect(right).toBeGreaterThan(40); expect(seen.size).toBeGreaterThanOrEqual(11); expect(bad).toEqual([]);
});
test('the small map keeps up: falling, swapping places, changing course, turning the phone, and empty seats', async ({ page }, info) => {
  test.setTimeout(300000); const bad = guard(page); await open(page, { taught: true, name: '图', raced: true }); await press(page, '#start'); await press(page, '.menu .jelly'); await go(page, 2); const ui = await UI(page); await page.evaluate(() => { (window as any).__g.race.useItems = () => {}; }); await step(page, 400); await settle(page); const before = await map(page); look(before, ui, 'start');
  // it moves while you move, twenty times a second
  await page.evaluate(() => (window as any).__t.auto()); await step(page, 200); let last = '', moved = 0; for (let i = 0; i < 10; i++) { await settle(page); const m = await map(page), d = m.dots.at(-1), n = d.x.toFixed(3) + d.y.toFixed(3); if (n !== last) moved++; last = n; } expect(moved).toBeGreaterThanOrEqual(9);
  // off the shortcut, carried back
  await page.evaluate(() => { const k = (window as any).__g.race.cars[0].k; k.path = 1; k.s = 60; k.lat = 0; }); await settle(page); look(await map(page), ui, 'on the shortcut'); await page.evaluate(() => { (window as any).__g.race.cars[0].k.lat = 4.4; }); for (let i = 0; i < 8; i++) { await step(page, 14); await settle(page); look(await map(page), ui, 'carried back ' + i, 3); }
  // two cars change places in one instant
  await page.evaluate(() => { const g = (window as any).__g.race, a = g.cars[0].k, b = g.cars[3].k; for (const q of ['s', 'lat', 'h', 'path', 'y']) { const z = a[q]; a[q] = b[q]; b[q] = z; } g.cars[0].k.drift = 0; }); await step(page, 40); await settle(page); look(await map(page), ui, 'after changing places', 3);
  // the screen turns and grows
  const v = page.viewportSize()!; for (const s of [{ width: 600, height: 340 }, { width: 393, height: 780 }, v]) { await page.setViewportSize(s); await page.waitForTimeout(500); await settle(page); const m = await map(page); look(m, ui, `${s.width} by ${s.height}`, 3); expect(m.shown).toBe(true); for (const [i, z] of [m.view[0], m.view[1], m.view[0], m.view[1]].entries()) { expect(m.boxes[0][i]).toBeGreaterThanOrEqual(-1); expect(m.boxes[0][i]).toBeLessThanOrEqual(z + 1); } }
  // another course: another map
  const other = before.ring.map((r: any) => [r.u, r.v]); await press(page, '.hud .corner button'); await page.evaluate(() => ([...document.querySelectorAll('.card .cream')].pop() as HTMLElement).click()); await page.locator('.menu').waitFor(); await press(page, '.menu .jelly'); await go(page, 1); await step(page, 300); await settle(page); const now = await map(page); look(now, ui, 'the next course'); expect(now.ring.filter((r: any, i: number) => Math.hypot(r.u - other[i][0], r.v - other[i][1]) > 8).length).toBeGreaterThan(60);
  // seats nobody took are not on the map
  await page.evaluate(() => { const r = (window as any).__g.race; for (const i of [2, 5, 6]) r.absent[i] = true; }); await step(page, 30); await settle(page); const few = await map(page); expect(few.dots.length).toBe(5); look(few, ui, 'five cars'); expect(bad).toEqual([]); void info;
});
test('the small map stays away during the school', async ({ page }) => { await open(page, { name: '学' }); await press(page, '#start'); await page.waitForFunction(() => (window as any).__t.state().mode === 'tutorial'); await step(page, 20, true); expect((await map(page)).shown).toBe(false); });
