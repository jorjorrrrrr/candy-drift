import * as THREE from 'three';
import { World } from '../src/render/world';
import { env, setMood } from '../src/render/candy';
import { main, START_S, useTrack } from '../src/sim/track';
useTrack(Number(new URLSearchParams(location.search).get('t') ?? 0));
const cv = document.querySelector('canvas')!, gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
let t0 = performance.now(); const w = new World(); const t1 = performance.now(); w.bakeShadows(gl, 4096); console.log('world ms', (t1 - t0) | 0, 'bake', (performance.now() - t1) | 0);
(window as any).shot = (o: any) => {
  gl.setSize(o.w || 960, o.h || 444); const cam = new THREE.PerspectiveCamera(o.fov || 60, (o.w || 960) / (o.h || 444), 0.3, 1400); setMood(o.mood || 0); env.uTime.value = 3;
  if (o.pos) { cam.position.set(...(o.pos as [number, number, number])); cam.lookAt(...(o.at as [number, number, number])); }
  else { const s = START_S + o.s, p = main.point(s, o.lat || 0, o.up || 3.1), q = main.point(s + 16, (o.lat || 0) * 0.6, 1.4); cam.position.set(...p); cam.lookAt(...q); }
  cam.updateMatrixWorld(); w.act(o.now ?? 40); w.update(cam, 1, true); gl.info.reset(); gl.render(w.scene, cam); return { calls: gl.info.render.calls, tris: gl.info.render.triangles, img: cv.toDataURL('image/jpeg', 0.9) };
};
(window as any).ready = true;

(window as any).census = () => { const o: [string, number][] = []; w.scene.traverse((m: any) => { if (!m.isMesh || !m.visible) return; const n = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; o.push([(m.isInstancedMesh ? m.count + 'x' + n : '' + n) + ' @' + (m.parent === w.scene ? 'scene' : 'stat'), m.isInstancedMesh ? m.count * n : n]); }); return o.sort((a, b) => b[1] - a[1]).slice(0, 40).map((x) => x[0] + '=' + Math.round(x[1])).join('  '); };
import { KartView, Fleet } from '../src/render/karts';
const ks = Array.from({ length: 8 }, (_, i) => new KartView(i)), fl = new Fleet(); let on = false;
(window as any).cast = (o: any) => {
  if (!on) { on = true; ks.forEach((k) => w.scene.add(k.root)); w.scene.add(fl.wheels, fl.shadows); }
  const s0 = START_S + (o.s ?? 20); ks.forEach((k, i) => { const s = s0 + Math.floor(i / 4) * 5.2, lat = (i % 4 - 1.5) * 3.3 * (o.flip ? -1 : 1), f = main.frame(s, {} as any), p = main.point(s, lat); k.root.position.set(...p); k.root.rotation.set(0, Math.atan2(f.tx, f.tz) + (o.yaw ?? 0), 0); for (let j = 0; j < 40; j++) k.update({ slip: o.slip ?? 0, steer: 0, y: 0, speed: 5, drift: o.slip ? 1 : 0, spin: 0, cloud: false, boost: false, lap: 0, pitch: 0, happy: 0, sad: 0, dip: 0 }, 1 / 60); fl.set(i, k, new THREE.Vector3(...p), new THREE.Vector3(f.ux, f.uy, f.uz), 0); }); fl.flush();
  return (window as any).shot({ pos: main.point(s0 + (o.cs ?? -9), o.cl ?? 0, o.up ?? 3.4), at: main.point(s0 + 2.5, 0, 0.8), mood: o.mood, w: 1200, h: 555, fov: o.fov ?? 45 });
};
