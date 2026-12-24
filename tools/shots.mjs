// node tools/shots.mjs out.jpg '<json list of shots>' : a contact sheet
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
const [, , out, list, page = 'look.html'] = process.argv; const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const p = await b.newPage({ viewport: { width: 960, height: 444 } }); p.on('console', (m) => console.log(m.text().slice(0, 1500))); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5199/' + page); await p.waitForFunction('window.ready', null, { timeout: 90000 });
const shots = JSON.parse(list); let i = 0; const files = [];
for (const s of shots) { const r = await p.evaluate((o) => (o.cast ? window.cast(o) : window.shot(o)), s); console.log(JSON.stringify(s), r.calls, 'calls', r.tris, 'tris'); const f = `/tmp/shot_${i++}.jpg`; writeFileSync(f, Buffer.from(r.img.split(',')[1], 'base64')); files.push(f); }
if (process.env.CENSUS) console.log(await p.evaluate(() => window.census())); await b.close(); if (files.length > 1) execSync(`montage ${files.join(' ')} -tile ${files.length > 3 ? 2 : 1}x -geometry +4+4 ${out}`); else execSync(`cp ${files[0]} ${out}`);
