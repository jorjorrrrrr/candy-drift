import { expect, test, type Browser, type Page } from '@playwright/test';
import { guard, open, press, st } from './kit';
/* eslint-disable @typescript-eslint/no-explicit-any */
const free = (p: Page, speed = 1) => p.evaluate((s) => { const t = (window as any).__t; t.blind(true); t.manual(false); t.speed(s); }, speed);
async function person(b: Browser, name: string, query = '', raced = true) { const c = await b.newContext({ viewport: { width: 420, height: 220 }, reducedMotion: 'reduce' }); const p = await c.newPage(), bad = guard(p); await open(p, { name, query, taught: name !== '新朋友', raced }); await free(p); return { p, bad, c, name }; }
const code = async (p: Page) => { await p.waitForFunction(() => (document.getElementById('roomcode')?.textContent ?? '').length === 4); return (await p.textContent('#roomcode'))!; };
async function party(b: Browser, n: number) { const all = [await person(b, '房主')]; await press(all[0].p, '#start'); await press(all[0].p, '.menu .mint'); await press(all[0].p, '.card .jelly'); const c = await code(all[0].p); for (let i = 1; i < n; i++) { const g = await person(b, ['', '新朋友', '小二', '小三'][i], i % 2 ? `?room=${c}` : '', i !== 1); await press(g.p, '#start'); if (i % 2 === 0) { await press(g.p, '.menu .mint'); await g.p.locator('#code').fill(c.toLowerCase()); } await g.p.waitForSelector('#roomcode', { timeout: 20000 }); all.push(g); } return { all, c }; }
const autos = (ps: { p: Page }[]) => Promise.all(ps.map(({ p }) => p.evaluate(() => { const t = (window as any).__t; clearInterval((window as any).__a); (window as any).__a = setInterval(() => { if (t.state().mode === 'race') t.auto(); }, 200); })));
const until = (p: Page, f: string, ms = 60000) => p.waitForFunction(f, null, { timeout: ms, polling: 200 });

test('P4 P10 four friends, a cup of four races, one leaves half way', async ({ browser }) => {
  test.setTimeout(1500_000); const { all } = await party(browser, 4), [h, ...g] = all; await expect(h.p.locator('.people > div:not(.none)')).toHaveCount(4); await autos(all); for (const x of all) await free(x.p, 2.5); await press(h.p, '.card .jelly:not(.mint)');
  let last: number[] = [], scores = Array(8).fill(0);
  for (let race = 0; race < 5; race++) {
    let here = race < 2 ? all : all.filter((x) => x.name !== '小三');
    await Promise.all(here.map(({ p }) => until(p, `window.__t.state().phase==='pick'||window.__t.state().phase==='race'`)));
    if (race === 0) { for (const [i, { p }] of here.entries()) await press(p, `[data-ch="${i + 3}"]`); }
    else { const turn = await h.p.evaluate(() => { const g = (window as any).__g; return [g.room.phase, g.room.turn, g.room.people.map((x: any) => [x.id, x.seat])]; }); if (turn[0] === 'pick') { const seatOf = Object.fromEntries(turn[2]); const humans = [...last].reverse().filter((s) => turn[2].some((x: any) => x[1] === s)); expect(humans.length).toBe(here.length); expect(humans.indexOf(seatOf[turn[1]])).toBeGreaterThanOrEqual(0); if (race < 4) { expect(seatOf[turn[1]]).toBe(humans[0]); } } }
    await Promise.all(here.map(({ p }) => until(p, `window.__t.state().mode==='race'`, 40000))); const sets = await Promise.all(here.map(async ({ p }) => (await st(p)).chars.join())); expect(new Set(sets).size).toBe(1); expect(new Set(sets[0].split(',')).size).toBe(8);
    if (race > 0) expect(await h.p.evaluate(() => { const r = (window as any).__g.race; return r.cars.map((c: any, i: number) => [i, c.place]).sort((a: any, b: any) => a[1] - b[1]).map((x: any) => x[0]); }).then((x: number[]) => x)).toEqual((await st(h.p)).now < -10 ? [...last].reverse() : expect.anything());
    if (race === 1) { await until(h.p, 'window.__t.state().now>600'); await all[3].c.close(); here = all.slice(0, 3); await until(h.p, `window.__g.room.people.length===3||window.__g.room.people.some((x)=>x.gone)`, 40000); }
    await Promise.all(here.map(({ p }) => until(p, `window.__t.state().phase==='awards'`, 240000)));
    const res = await Promise.all(here.map(({ p }) => p.evaluate(() => { const r = (window as any).__g.room.result; return { order: r.order, scores: r.scores, titles: Object.keys(r.titles).length, champion: r.champion, raceNo: r.raceNo }; }))); for (const r of res) expect(r).toEqual(res[0]); const r0 = res[0]; if (race === 4) scores = Array(8).fill(0); r0.order.forEach((s: number, i: number) => { scores[s] += [10, 8, 6, 5, 4, 3, 2, 1][i]; }); expect(r0.scores).toEqual(scores); expect(r0.titles).toBeGreaterThanOrEqual(race === 1 ? 3 : here.length); if (race === 3) { expect(r0.champion).toBeGreaterThanOrEqual(0); expect(r0.scores[r0.champion]).toBe(Math.max(...scores)); expect(await h.p.evaluate(() => (window as any).__t.photo())).toBeGreaterThan(50000); } else expect(r0.champion).toBe(-1); expect(r0.raceNo).toBe(race === 4 ? 1 : race + 1); last = r0.order; if (race < 4) await press(h.p, '.side .jelly:not(.cream)');
    console.log('race', race + 1, 'order', r0.order.join(' '), 'scores', scores.join(' '));
  }
  for (const x of all.slice(0, 3)) expect(x.bad).toEqual([]); void g; for (const x of all.slice(0, 3)) await x.c.close();
});

test('P5 fifth person, wrong code, two hands on one dessert', async ({ browser }) => {
  const { all, c } = await party(browser, 4), h = all[0]; const five = await person(browser, '第五人', `?room=${c}`); await press(five.p, '#start'); await expect(five.p.getByText('已经满 4 个人')).toBeVisible({ timeout: 20000 }); const lost = await person(browser, '迷路', '?room=ZZZZ'); await press(lost.p, '#start'); await expect(lost.p.getByText('找不到这个房间')).toBeVisible({ timeout: 20000 });
  await press(h.p, '.card .jelly:not(.mint)'); await Promise.all(all.map(({ p }) => p.waitForSelector('[data-ch="4"]'))); await Promise.all([press(all[1].p, '[data-ch="4"]'), press(all[2].p, '[data-ch="4"]')]); await h.p.waitForTimeout(800); const picks = await h.p.evaluate(() => (window as any).__g.room.picks); expect(Object.values(picks).filter((x) => x === 4)).toHaveLength(1); await expect(h.p.locator('[data-ch="4"].gone')).toHaveCount(1); await Promise.all(all.map(({ p }) => until(p, `window.__t.state().mode==='race'`, 40000))); for (const x of [...all, five, lost]) await x.c.close();
});

test('P6 a friend drops and returns; the host is away for 10 and for 20 seconds', async ({ browser }) => {
  test.setTimeout(400_000); const { all } = await party(browser, 3), [h, a, b] = all; await autos(all); await press(h.p, '.card .jelly:not(.mint)'); for (const [i, { p }] of all.entries()) await press(p, `[data-ch="${i}"]`); await until(h.p, 'window.__t.state().now>200', 60000);
  // the friend's page freezes for three seconds, as when switching apps
  await a.p.evaluate(() => (window as any).__t.manual(true)); await until(h.p, `window.__g.room.people[1].away===true`, 15000); expect(await h.p.evaluate(() => (window as any).__g.race.cars[1].ctrl)).toBe('ai'); await free(a.p); await until(h.p, `window.__g.room.people[1].away===false`, 15000); expect(await h.p.evaluate(() => (window as any).__g.race.cars[1].ctrl)).toBe('net');
  // the line is cut; it finds its own way back to the same seat
  await a.p.evaluate(() => (window as any).__g.guest.wire.c.close()); await h.p.waitForTimeout(1000); await until(h.p, `window.__g.race.cars[1].ctrl==='net'&&!window.__g.room.people[1].gone`, 25000);
  const hide = (on: boolean) => h.p.evaluate((on) => { Object.defineProperty(document, 'hidden', { value: on, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, on);
  await hide(true); await until(b.p, 'window.__t.state().held===true', 8000); const at = (await st(b.p)).now; await h.p.waitForTimeout(10000); expect(Math.abs((await st(b.p)).now - at)).toBeLessThan(90); await hide(false); await until(b.p, `window.__t.state().now>${at + 120}`, 25000); expect((await st(b.p)).mode).toBe('race');
  await hide(true); await until(b.p, `window.__t.state().mode==='awards'`, 25000); await expect(b.p.getByText('房主没有回来')).toBeVisible(); const o1 = await b.p.evaluate(() => (window as any).__t.state().places.length); expect(o1).toBe(8); await h.p.waitForTimeout(4000); await hide(false); await until(h.p, `window.__t.state().phase==='awards'`, 10000); for (const x of all) { expect(x.bad).toEqual([]); await x.c.close(); }
});
