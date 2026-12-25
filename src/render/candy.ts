// The one material everything is made of: candy that lets the sunset through.
// Four looks (gummy, syrup, cake, sugar) are just numbers on each corner of a
// shape, so the whole world shares one program and very few draw calls.
import * as THREE from 'three';
import { SUN } from '../sim/track';

const lin = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); }; // three converts to linear
export interface Mood { top: string; mid: string; hor: string; sun: string; amb: string; ground: string; fog: number; sunPow: number; night: number; sea: string; cloud: string; cloudDark: string }
/** Lap one, lap two, last lap. */
const PEACH: Mood[] = [
  { top: '#3f86ea', mid: '#ff9fb4', hor: '#ffc6b4', sun: '#ffcf8e', amb: '#b9b4f2', ground: '#ff8f93', fog: 0.00115, sunPow: 2.2, night: 0, sea: '#ff86a6', cloud: '#fff0e6', cloudDark: '#ff9dc0' },
  { top: '#4a3aa8', mid: '#f2467a', hor: '#ff9560', sun: '#ff9f5c', amb: '#9a7ad8', ground: '#e8557a', fog: 0.0015, sunPow: 2.1, night: 0.25, sea: '#e0487e', cloud: '#ffb27e', cloudDark: '#a83a86' },
  { top: '#0d0628', mid: '#33186e', hor: '#a03a9c', sun: '#a9b8ff', amb: '#5a46b8', ground: '#4a2478', fog: 0.0016, sunPow: 0.75, night: 1, sea: '#3a1a6a', cloud: '#7a56c0', cloudDark: '#2b1547' },
];
/** Chocolate Factory: mint sky over cocoa, then ember, then neon. */
const COCOA: Mood[] = [
  { top: '#1fa3b8', mid: '#9fe0cf', hor: '#ffd9b0', sun: '#ffd79a', amb: '#b8c6dc', ground: '#b8764a', fog: 0.00115, sunPow: 2.15, night: 0, sea: '#a3521f', cloud: '#fff6e6', cloudDark: '#d9b48f' },
  { top: '#37245f', mid: '#c8433a', hor: '#ffa23f', sun: '#ff9a4a', amb: '#a783b8', ground: '#a84a26', fog: 0.0015, sunPow: 2.1, night: 0.25, sea: '#8a3412', cloud: '#ffb668', cloudDark: '#7a2f4a' },
  { top: '#04131f', mid: '#0d3b4c', hor: '#b5532a', sun: '#ffd0a0', amb: '#3f6a86', ground: '#4a2a20', fog: 0.0016, sunPow: 0.72, night: 1, sea: '#4a1c0c', cloud: '#3f6f80', cloudDark: '#0c2733' },
];
/** Ice Cream Mountain: clear cold blue, then lilac dusk, then green northern lights. */
const FROST: Mood[] = [
  { top: '#1f6fe0', mid: '#8fd0ff', hor: '#ffe4ec', sun: '#ffe3bd', amb: '#b4cdf7', ground: '#a9d4f5', fog: 0.0012, sunPow: 1.75, night: 0, sea: '#4fc9e8', cloud: '#ffffff', cloudDark: '#bcd8f7' },
  { top: '#3b3aa6', mid: '#b277e0', hor: '#ffb0a0', sun: '#ffb489', amb: '#a598ea', ground: '#b58ad8', fog: 0.0015, sunPow: 1.95, night: 0.25, sea: '#7a86e0', cloud: '#ffd2cf', cloudDark: '#8a68c4' },
  { top: '#030a2a', mid: '#123a6e', hor: '#2fae9a', sun: '#bfe6ff', amb: '#4a78c4', ground: '#2c4f8a', fog: 0.0016, sunPow: 0.78, night: 1, sea: '#0f4a7a', cloud: '#5f9ad0', cloudDark: '#12305c' },
];
export interface Look3 { moods: Mood[]; road: [string, string, string]; shoulder: [string, string]; lights: [string, string]; wall: [string, string, string, string, string, string]; rope: [string, string, string]; lamps: [string, string]; land: [string, string]; deck: string; aurora: number; gate: string; dough: string }
export const THEMES: Look3[] = [
  { moods: PEACH, road: ['#ffe2dc', '#ffbcc4', '#fff7ee'], shoulder: ['#f96188', '#fff9f3'], lights: ['#ff89c4', '#89ffe7'], wall: ['#f7c57c', '#ffdea3', '#fff3e7', '#ffc4bc', '#ee3059', '#ffeeec'], rope: ['#fff1e0', '#ff8fb0', '#8ff0da'], lamps: ['#ff4d8d', '#3fe0c0'], land: ['#ffe3d3', '#ffc4c9'], deck: '#ffd9a8', aurora: 0, gate: '#ff8dbc', dough: '#f0ae5c' },
  { moods: COCOA, road: ['#a9714a', '#7d4a2e', '#d9a87a'], shoulder: ['#ff8a2a', '#fff1dc'], lights: ['#ffab4a', '#58e6e0'], wall: ['#5a2f1c', '#7c472a', '#e8a04a', '#ffd9a0', '#c8742a', '#f6d2a2'], rope: ['#fff1dc', '#ff9a3f', '#5fe0d0'], lamps: ['#ff9a2a', '#35dcd6'], land: ['#c08552', '#96592f'], deck: '#f0b46a', aurora: 0, gate: '#fff0d8', dough: '#7a4526' },
  { moods: FROST, road: ['#dcefff', '#a9d6fb', '#ffffff'], shoulder: ['#3a8dff', '#ffffff'], lights: ['#7fd0ff', '#c79bff'], wall: ['#bfe6ff', '#e6f6ff', '#ffffff', '#ffd4e4', '#ff7fae', '#ffffff'], rope: ['#ffffff', '#8fd0ff', '#ffb3d1'], lamps: ['#4aa8ff', '#ff6fb0'], land: ['#ffffff', '#cfe8ff'], deck: '#f0c890', aurora: 1, gate: '#7f8cff', dough: '#f3c98a' },
];
let MOODS = PEACH;
const V = () => ({ value: new THREE.Vector3() });
export const env = {
  uTop: V(), uMid: V(), uHor: V(), uSunCol: V(), uAmb: V(), uGround: V(), uSea: V(), uCloud: V(), uCloudDark: V(),
  uSun: { value: new THREE.Vector3(...SUN).normalize() }, uFog: { value: 0.002 }, uNight: { value: 0 }, uTime: { value: 0 },
  uShadow: { value: null as THREE.Texture | null }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 }, uBend: { value: 0.00028 }, uFlash: { value: 0 }, uPulse: { value: 0 },
  uMurk: { value: 0 }, uAurora: { value: 0 }, uRA: V(), uRB: V(), uRC: V(), uSA: V(), uSB: V(), uLA: V(), uLB: V(), uW0: V(), uW1: V(), uW2: V(), uW3: V(), uW4: V(), uW5: V(), uGate: V(), uRes: { value: new THREE.Vector2(1, 1) },
};
const KEYS = [['uTop', 'top'], ['uMid', 'mid'], ['uHor', 'hor'], ['uSunCol', 'sun'], ['uAmb', 'amb'], ['uGround', 'ground'], ['uSea', 'sea'], ['uCloud', 'cloud'], ['uCloudDark', 'cloudDark']] as const;
/** Paint the shared shader for one course. */
export function useTheme(id: number) { const h = THEMES[id], put = (u: keyof typeof env, c: string) => (env[u].value as THREE.Vector3).copy(lin(c)); MOODS = h.moods; put('uRA', h.road[0]); put('uRB', h.road[1]); put('uRC', h.road[2]); put('uSA', h.shoulder[0]); put('uSB', h.shoulder[1]); put('uLA', h.lights[0]); put('uLB', h.lights[1]); h.wall.forEach((c, i) => put(('uW' + i) as 'uW0', c)); put('uGate', h.gate); env.uAurora.value = h.aurora; }
/** t: 0 peach afternoon, 1 berry sunset, 2 grape night, anything between blends. */
export function setMood(t: number) {
  const a = MOODS[Math.floor(Math.min(1.999, t))], b = MOODS[Math.min(2, Math.floor(Math.min(1.999, t)) + 1)], w = Math.min(1, t - Math.floor(Math.min(1.999, t)));
  for (const [u, k] of KEYS) (env[u].value as THREE.Vector3).copy(lin(a[k])).lerp(lin(b[k]), w);
  env.uSunCol.value.multiplyScalar(a.sunPow + (b.sunPow - a.sunPow) * w);
  env.uFog.value = a.fog + (b.fog - a.fog) * w; env.uNight.value = a.night + (b.night - a.night) * w;
}

/** Our own soft step: running the built-in one backwards is undefined on some phone chips. */
export const RAMP = 'float ramp(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}';
export const SKY = /* glsl */ `
${RAMP}
uniform vec3 uTop,uMid,uHor,uSunCol,uAmb,uGround,uSun,uSea,uCloud,uCloudDark;uniform float uFog,uNight,uTime,uFlash,uMurk,uPulse;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uMid,ramp(0.,.16,h));c=mix(c,uTop,ramp(.08,.5,h));
 float s=max(dot(d,uSun),0.);c+=uSunCol*(pow(s,8.)*.13+pow(s,40.)*.2)*(1.-.45*uNight);return c;}
vec3 tone(vec3 c){c=max(c,0.);c+=uFlash*vec3(1.,.93,.85);
 float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.14);c=max(c,0.);
 c=c*(1.+c*.16)/(1.+c*.62);           // soft shoulder, keeps candy colours from burning out
 c=pow(c*1.1,vec3(1./2.2));return mix(c,c*c*(3.-2.*c),.32);}
`;
const VERT = /* glsl */ `
attribute vec4 mat;varying vec3 vC,vN,vW;varying vec4 vM;varying vec4 vS;varying vec3 vL;uniform float uBend,uTime,uPulse;uniform mat4 uShadowM;
#ifdef ROAD
attribute vec2 road;varying vec2 vR;
#endif
#ifdef TINT
uniform vec4 uJig;
#endif
void main(){
 vec3 p=position;vec3 n=normal;vL=position;
 #ifdef TINT
 float jy=max(p.y,0.);p.x+=uJig.x*jy*jy;p.z+=uJig.y*jy*jy;p.y*=1.+uJig.z*(1.-.3*jy);p.xz*=1.-uJig.z*.45;p.x+=sin(p.y*7.+uTime*18.)*uJig.w;
 #endif
 #ifdef USE_INSTANCING
 vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);n=mat3(instanceMatrix)*n;
 #ifdef BOB
 float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;w.y+=sin(uTime*3.2+ph)*.16;
 #endif
 #else
 vec4 w=modelMatrix*vec4(p,1.);
 #endif
 #ifdef SWAY
 float a=uTime*1.3+w.x*.05+w.z*.07;w.xz+=vec2(sin(a),cos(a*.8))*position.y*position.y*.0016;
 #endif
 vC=color;
 #ifdef WALL
 vL=color;
 #endif
 #ifdef USE_INSTANCING_COLOR
 vC=color*instanceColor;
 if(mat.w<.5)vC=color;
 #endif
 #ifdef ROAD
 vR=road;
 #endif
 vM=mat;vN=normalize(mat3(modelMatrix)*n);vW=w.xyz;vS=uShadowM*vec4(w.xyz+vN*.35,1.);
 vec2 d=w.xz-cameraPosition.xz;float q=dot(d,d);w.y-=uBend*q/(1.+q*4e-6);
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG = /* glsl */ `
precision highp float;
varying vec3 vC,vN,vW,vL;varying vec4 vM,vS;uniform sampler2D uShadow;uniform float uShadowOn;
#ifdef ROAD
varying vec2 vR;
#endif
#ifdef TINT
uniform vec3 uTint;uniform vec4 uGlow;uniform float uFade;
#endif
uniform vec3 uRA,uRB,uRC,uSA,uSB,uLA,uLB,uW0,uW1,uW2,uW3,uW4,uW5,uGate;
${SKY}
float lit(){
 if(uShadowOn<.5)return 1.;
 vec3 s=vS.xyz/vS.w*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)return 1.;s.z-=.0009;
 #ifdef SOFT
 vec2 t=1./vec2(textureSize(uShadow,0)),f=fract(s.xy/t-.5),b=(floor(s.xy/t-.5)+.5)*t;
 float a=step(s.z,texture2D(uShadow,b).r),c=step(s.z,texture2D(uShadow,b+vec2(t.x,0)).r),d=step(s.z,texture2D(uShadow,b+vec2(0,t.y)).r),e=step(s.z,texture2D(uShadow,b+t).r);
 return mix(mix(a,c,f.x),mix(d,e,f.x),f.y);
 #else
 return step(s.z,texture2D(uShadow,s.xy).r);
 #endif
}
void main(){
 #ifdef TINT
 if(uFade<.99){vec2 g=mod(floor(gl_FragCoord.xy),4.);float th=fract(g.x*.5+g.y*.25+mod(g.x*g.y,3.)*.19);if(th>=uFade)discard;}
 #endif
 vec3 N=normalize(vN),E=normalize(cameraPosition-vW);if(!gl_FrontFacing)N=-N;
 vec3 base=vC;float gloss=vM.x,thin=vM.y,glow=vM.z;float dist=length(cameraPosition-vW);
 #ifdef PAINT
 if(vM.w>2.5){float a=atan(vL.y,vL.x),e=vL.z+.0;float R=vM.w-3.;float ed=e/R+.11+.055*sin(a*9.)+.035*sin(a*17.+1.);float ic=ramp(-.006,.006,ed);float lip=ramp(.05,0.,abs(ed-.02))*ic;base=mix(base*(.86+.2*noise(vL.xy*3./R)),uGate,ic);gloss=mix(.08,.95,ic);thin=mix(.1,.5,ic);glow*=ic;N=normalize(N+vec3(0.,-.5*lip,0.));}
 else if(vM.w>1.5){vec2 q=vL.xy-vec2(0.,9.6);float r=length(q),a=atan(q.y,q.x);float st=sin(a*2.+r*3.3);float w=fwidth(st)+.03;base=mix(vec3(1.,.93,.86),base,ramp(-w,w,st+.05));base*=.92+.08*cos(r*9.);}
 #endif
 #ifdef TINT
 base*=uTint;
 #endif
 #ifdef ROAD
 ROADCODE
 #endif
 #ifdef WALL
 { // a slice of shortcake: sponge, cream, berries, and icing running down from the top
  float down=vL.z,al=vL.x; float wob=(noise(vec2(al*.12,down*.3))-.5)*1.4;float y=mod(down+wob,11.);
  float grain=noise(vec2(al*3.1,down*3.1))*.5+noise(vec2(al*7.,down*7.))*.5;
  vec3 sponge=mix(uW0,uW1,grain);sponge*=1.-.35*ramp(.62,.8,noise(vec2(al*1.7,down*2.3)));
  vec3 cream=uW2;float cr=ramp(4.7,4.9,y)*(1.-ramp(7.9,8.1,y));
  base=mix(sponge,cream,cr);gloss=.08+.25*cr;thin=.1+.25*cr;
  vec2 g=vec2(al*.36,(y-6.4)*.62);vec2 gi=vec2(floor(g.x),0.),gf=vec2(fract(g.x)-.5,g.y);float r=.30+.16*hash(gi+3.7);float be=length(gf*vec2(1.,.72)-vec2((hash(gi)-.5)*.3,(hash(gi+9.)-.5)*.3));
  if(be<r&&cr>.5){float in1=ramp(r*.2,r,be);base=mix(uW3,uW4,in1);gloss=.7;thin=.8;}
  float lob=1.3+2.6*pow(noise(vec2(al*.33,2.)),1.6)+1.1*abs(sin(al*.55));float ed=lob-down;
  if(ed>0.){base=uW5;gloss=.75;thin=.45;float rim=ramp(.75,0.,ed);N=normalize(N+vec3(0.,-rim*.9,0.));}
  base*=mix(.62,1.,ramp(26.,2.,down));glow=ed>0.?.16:0.;
 }
 #endif
 #ifdef CREAM
 {float n1=noise(vW.xz*.22)+.5*noise(vW.xz*.6);base=mix(base,base*(uRB*.36+.64),ramp(.55,1.05,n1)*.6);
  vec2 g=vW.xz*.9;vec2 id=floor(g);vec2 f=fract(g)-.5;float a=hash(id)*6.28;f=mat2(cos(a),-sin(a),sin(a),cos(a))*(f-vec2(hash(id+2.)-.5,hash(id+5.)-.5)*.4);
  float spk=ramp(.075,.05,length(vec2(max(abs(f.x)-.13,0.),f.y)))*step(.62,hash(id+7.))*ramp(90.,40.,dist);
  vec3 sc=.5+.5*cos(6.28*(hash(id+1.)+vec3(0.,.33,.67)));base=mix(base,mix(sc,vec3(1.,.4,.5),.25),spk);gloss+=spk*.5;
  N=normalize(N+vec3(noise(vW.xz*.5)-.5,0.,noise(vW.zx*.5+9.)-.5)*.5);}
 #endif
 float NL=dot(N,uSun),sh=lit(),NV=max(dot(N,E),0.);
 float df=clamp((NL+.32)/1.32,0.,1.);df*=df*.35+.65;
 float direct=df*mix(.0,1.,sh);
 vec3 amb=mix(uGround*.55,uAmb,N.y*.5+.5)*.78;amb+=uHor*.16*(1.-abs(N.y));
 vec3 c=base*(amb+uSunCol*direct*.72);
 // light coming through from behind
 vec3 H=normalize(uSun+N*.35);float back=pow(max(dot(E,-H),0.),2.2);
 c+=thin*base*mix(base,vec3(1.),.12)*uSunCol*(back*1.5*(.35+.65*sh)+.16);
 float fr=pow(1.-NV,4.);vec3 R=reflect(-E,N);
 vec3 rc=R.y>0.?skyBase(R):mix(uGround*.7,uHor,.35*exp(R.y*3.));
 c=mix(c,rc,gloss*(.05+.62*fr));
 float sp=pow(max(dot(N,normalize(uSun+E)),0.),mix(18.,150.,gloss));
 c+=uSunCol*sp*gloss*1.35*sh;
 c+=fr*(1.-gloss)*.22*uMid;
 #ifdef BOB
 float beat=.5+.5*sin(uTime*4.+vW.x);c+=base*(.18+.3*beat)+fr*vec3(.2,1.,.8)*.7;
 #endif
 c+=base*glow*(uNight*uNight*1.9)*(1.+.25*uPulse);
 #ifdef TINT
 c=mix(c,uGlow.rgb*(.6+fr*1.6),uGlow.a*(.25+.75*fr));
 #endif
 #ifdef ROAD
 c+=roadGlow;
 #endif
 vec3 vd=-E;float fo=1.-exp(-pow(dist*uFog,1.35));vec3 fc=skyBase(normalize(vec3(vd.x,max(vd.y,.0)+.03,vd.z)));
 c=mix(c,fc,clamp(fo,0.,1.));
 if(uMurk>0.){float m=ramp(7.,24.,dist)*uMurk;float pu=noise(gl_FragCoord.xy*.006+uTime*.25)*.5+noise(gl_FragCoord.xy*.017-uTime*.2)*.3;c=mix(c,mix(mix(vec3(1.,.62,.78),vec3(1.,.86,.93),pu),mix(vec3(.42,.12,.5),vec3(.72,.3,.72),pu),uNight),m*.96);}
 gl_FragColor=vec4(tone(c),1.);
}`;
const ROAD = /* glsl */ `
 vec3 roadGlow=vec3(0.);
 { float s=vR.x,x=vR.y,ax=abs(x);
  float n1=noise(vec2(s*.045,x*.16)+4.),n2=noise(vec2(s*.11+n1*3.,x*.34+n1*2.));
  vec3 a=uRA,b=uRB,cr=uRC;
  float sw=ramp(.42,.5,n2)*(1.-ramp(.58,.68,n2));
  base=mix(a,cr,ramp(.35,.75,n1));base=mix(base,b,sw*.55);
  // two piped cream lines and dashes so speed is easy to read
  float px=fwidth(x)+.02;
  float edge=ramp(.16+px,.16,abs(ax-6.55));
  float dash=ramp(.17+px,.17,ax)*ramp(.0,.06,.5-abs(fract(s/9.)-.5)-.24);
  float ln=max(edge,dash);base=mix(base,vec3(1.,.98,.95),ln);
  // chevrons of darker jam at the shoulders
  float sho=ramp(6.7,6.8,ax);float st=step(.5,fract(s/3.4));base=mix(base,mix(uSA,uSB,st),sho);
  // sprinkles set in the glaze
  vec2 g=vec2(s*.55,x*.55),id=floor(g),f=fract(g)-.5;float an=hash(id)*6.28;f=mat2(cos(an),-sin(an),sin(an),cos(an))*(f-vec2(hash(id+2.)-.5,hash(id+5.)-.5)*.4);
  float spk=ramp(.06,.035,length(vec2(max(abs(f.x)-.12,0.),f.y)))*step(.72,hash(id+7.))*(1.-sho)*ramp(70.,25.,dist);
  vec3 sc=.55+.45*cos(6.28*(hash(id+1.)+vec3(0.,.33,.67)));base=mix(base,sc,spk*.85);
  // the glaze ripples a little, so the sky swims in it
  vec2 w=vec2(noise(vW.xz*.55+3.)-.5,noise(vW.zx*.55+7.)-.5)*.10+vec2(noise(vW.xz*2.1)-.5,noise(vW.zx*2.1)-.5)*.035;w*=ramp(120.,20.,dist)*.8+.2;
  N=normalize(N+vec3(w.x,0.,w.y));gloss=mix(.95,.55,max(ln,sho));thin=.1;glow=ln*.75+sho*.32+spk*.6;
  // kerb lights mirrored in the glaze at night
  float e=pow(clamp(ax/8.,0.,1.),3.);vec3 kc=mix(uLA,uLB,step(.5,fract(s/40.)));
  roadGlow=kc*e*uNight*uNight*.62*(.75+.25*sin(s*.9));
 }`;
const FOREVER = { side: THREE.DoubleSide } as const;
export let soft = true;
const made: THREE.ShaderMaterial[] = [];
const keep = (m: THREE.ShaderMaterial) => { m.addEventListener('dispose', () => { const i = made.indexOf(m); if (i >= 0) made.splice(i, 1); }); };
export function setSoft(on: boolean) { soft = on; for (const m of made) { if (on) m.defines!.SOFT = 1; else delete m.defines!.SOFT; m.needsUpdate = true; } }
export function candy(defs: string[] = [], extra: Record<string, THREE.IUniform> = {}, opt: THREE.ShaderMaterialParameters = {}) {
  const defines: Record<string, number> = {}; for (const d of defs) defines[d] = 1; if (soft) defines.SOFT = 1;
  const m = new THREE.ShaderMaterial({ defines, uniforms: { ...env, ...extra } as never, vertexShader: VERT, fragmentShader: FRAG.replace('ROADCODE', ROAD), vertexColors: true, ...opt });
  if (defs.includes('BOTH')) m.side = FOREVER.side;
  made.push(m); keep(m); return m;
}
useTheme(0);
