import { Stage } from '../src/render/stage'; import { Race } from '../src/sim/race';
import { useTrack } from '../src/sim/track'; useTrack(Number(new URLSearchParams(location.search).get('t') ?? 0));
const cv = document.querySelector('canvas')!, st = new Stage(cv); const N = [0, 1, 2, 3, 4, 5, 6, 7]; st.auto = false;
let r: Race;
(window as any).shot = (o: any) => {
  st.setQuality(o.q || 'high'); st.resize(o.w || 1100, o.h || 508);
  if (o.port) { const im = st.portraits(); const c = document.createElement('canvas'); c.width = 1408; c.height = 176; return Promise.all(im.map((s) => new Promise<HTMLImageElement>((k) => { const x = new Image(); x.onload = () => k(x); x.src = s; }))).then((a) => { const g = c.getContext('2d')!; g.fillStyle = '#fbd'; g.fillRect(0, 0, 1408, 176); a.forEach((x, i) => g.drawImage(x, i * 176, 0)); return { calls: 0, tris: 0, img: c.toDataURL('image/jpeg') }; }); }
  if (!r || o.fresh !== false) { r = new Race({ chars: N, grid: o.grid || [3, 1, 4, 2, 0, 5, 6, 7], ctrl: N.map((i) => (i ? 'ai' : 'me')) as any, seed: o.seed || 3, me: 0 }); r.cars[0].auto = true; st.bind(r); if (o.shield) for (const c of r.cars) c.r = { ...c.r } as any; }
  st.shot = o.shot || { kind: 'chase', car: 0 }; if (o.shot?.kind === 'podium') st.setPodium(r.order); let n = 0;
  const until = o.t; while (r.now < until) { r.tick(); st.ticked(); const ev = r.events.splice(0); for (const e of ev) st.react(e, 0); n++; if (until - r.now < 80) { stepLight(1 / 60); } if (o.on && ev.some((e: any) => e.t === o.on.t && e.i === (o.on.i ?? 0) && (o.on.k === undefined || e.kind === o.on.k || e.tier === o.on.k || e.what === o.on.k)) && r.now > (o.on.after || 0)) { for (let j = 0; j < (o.on.wait ?? 6); j++) { r.tick(); st.ticked(); for (const e of r.events.splice(0)) st.react(e, 0); stepLight(1 / 60); } break; } }
  if (o.mood !== undefined) st.setMoodGoal(o.mood, true); (st as any).snapWorld(); st.draw(1 / 60, 1, 0); return { calls: st.gl.info.render.calls, tris: st.gl.info.render.triangles, img: cv.toDataURL('image/jpeg', 0.92), now: r.now, place: r.cars[0].place };
};
function stepLight(dt: number) { st.draw(dt, 1, 0, true); }
function old(dt: number) { const g = st.gl.render, w = st.world.update, p = (st as any).post.render; (st.gl as any).render = () => {}; (st as any).post.render = () => {}; st.world.update = () => {}; st.draw(dt, 1, 0); st.gl.render = g; st.world.update = w; (st as any).post.render = p; }
(window as any).ready = true;

(window as any).census = () => { const o: [string, number][] = []; st.world.scene.traverse((m: any) => { if (!m.isMesh || !m.visible || !m.parent.visible) return; const n = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; if (!m.isInstancedMesh && m.frustumCulled) { return; } o.push([(m.isInstancedMesh ? m.count + 'x' + n : '' + n), m.isInstancedMesh ? m.count * n : n]); }); const s = o.reduce((a, b) => a + b[1], 0); return o.length + ' always-drawn sum ' + s + ' :: ' + o.sort((a, b) => b[1] - a[1]).slice(0, 30).map((x) => x[0]).join('  '); };
