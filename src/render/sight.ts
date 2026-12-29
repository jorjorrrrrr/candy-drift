// Is a car really to be seen, or does a hill, a wall or another car stand before
// it? The graphics card is asked, by drawing an unseen box where each car is.
import * as THREE from 'three';
export class Sight {
  readonly group = new THREE.Group(); private boxes: THREE.Mesh[] = []; private asked: (WebGLQuery | null)[] = []; private free: WebGLQuery[] = []; /** seconds: above nought seen for so long, below nought hidden for so long */ private since: number[] = Array(8).fill(-9); private raw: boolean[] = Array(8).fill(false); private open = -1;
  constructor(private r: THREE.WebGLRenderer, bend: THREE.IUniform) {
    const gl = r.getContext() as WebGL2RenderingContext, g = new THREE.BoxGeometry(1.5, 1.25, 1.7), m = new THREE.ShaderMaterial({ uniforms: { uBend: bend }, vertexShader: 'uniform float uBend;void main(){vec4 w=modelMatrix*vec4(position,1.);vec2 d=w.xz-cameraPosition.xz;float q=dot(d,d);w.y-=uBend*q/(1.+q*4e-6);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', transparent: true, depthWrite: false, colorWrite: false });
    for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(g, m); b.frustumCulled = false; b.renderOrder = 90; b.matrixAutoUpdate = true; this.asked.push(null);
      b.onBeforeRender = () => { if (this.asked[i] || this.open >= 0) return; const q = this.free.pop() ?? gl.createQuery(); if (!q) return; gl.beginQuery(gl.ANY_SAMPLES_PASSED, q); this.asked[i] = q; this.open = i; };
      b.onAfterRender = () => { if (this.open !== i) return; gl.endQuery(gl.ANY_SAMPLES_PASSED); this.open = -1; }; this.boxes.push(b); this.group.add(b); }
  }
  /** Every frame, once the cars stand where they will be drawn. */
  place(i: number, car: THREE.Object3D, drawn: boolean) { const b = this.boxes[i]; b.visible = drawn; b.position.set(0, 1.35, 0).applyQuaternion(car.quaternion).add(car.position); b.quaternion.copy(car.quaternion); if (!drawn) { this.raw[i] = false; } }
  /** Fetch the answers that are ready; they come a frame or two late. */
  read(dt: number) { const gl = this.r.getContext() as WebGL2RenderingContext; for (let i = 0; i < 8; i++) { const q = this.asked[i]; if (q && this.open !== i && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { this.raw[i] = this.boxes[i].visible && !!gl.getQueryParameter(q, gl.QUERY_RESULT); this.asked[i] = null; this.free.push(q); } const s = this.since[i]; this.since[i] = this.raw[i] ? Math.max(0, s) + dt : Math.min(0, s) - dt; } }
  /** Long enough in view to earn a name, or only just gone. */
  sees(i: number, was: boolean) { const s = this.since[i]; return was ? s > -0.14 : s > 0.05; }
  forget() { this.since.fill(-9); this.raw.fill(false); }
  get now() { return [...this.raw]; }
}
