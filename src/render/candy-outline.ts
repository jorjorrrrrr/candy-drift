import * as THREE from 'three';
import { env } from './candy';
/** A deep grape outline so useful things stand out against any sky. */
export function outline(w = 0.06, bob = false, color = '#2b1547') {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...env, uC: { value: new THREE.Color(color) }, uW: { value: w } } as never, vertexShader: `uniform float uBend,uTime,uW;void main(){vec3 q=position+normal*uW;\n#ifdef USE_INSTANCING\nvec4 p=modelMatrix*instanceMatrix*vec4(q,1.);${bob ? 'float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;p.y+=sin(uTime*3.2+ph)*.16;' : ''}\n#else\nvec4 p=modelMatrix*vec4(q,1.);\n#endif\nvec2 d=p.xz-cameraPosition.xz;float z=dot(d,d);p.y-=uBend*z/(1.+z*4e-6);gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `uniform vec3 uC;void main(){gl_FragColor=vec4(pow(uC,vec3(1./2.2)),1.);}` });
}
