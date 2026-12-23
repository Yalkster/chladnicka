// Vykreslovanie: nacitanie sieti, materialy s mapou svetla lamp, sneh, ziarovky, kvalita
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const KVALITY = [
  { n: 'Nízka', pr: .8, tien: 0, post: false, dohlad: 90, sneh: 700, detail: 0, vz: 0 },
  { n: 'Stredná', pr: 1, tien: 1024, post: true, dohlad: 150, sneh: 1600, detail: 1, vz: 0 },
  { n: 'Vysoká', pr: 1.5, tien: 2048, post: true, dohlad: 260, sneh: 3200, detail: 1, vz: 4 }];

export const U = { cas: { value: 0 }, tL: { value: null }, tA: { value: null }, mapa: { value: new THREE.Vector4() }, lampy: { value: 1 } };
export const TEX = {};

// ---------- subory ----------
export async function stiahni(url, prirastok) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  const c = r.body.getReader(), k = []; let n = 0;
  for (;;) { const { done, value } = await c.read(); if (done) break; k.push(value); n += value.length; prirastok(value.length); }
  return new Blob(k);
}
export async function rozbal(blob, pal) {
  const b = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const h = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))), Z = 4 + h, V = {};
  for (const m in H) {
    let o = Z + H[m].o; const cast = [];
    for (const p of H[m].p) {
      const n = p.n, kus = (l) => { const s = b.slice(o, o + l); o += l; return s; };
      const x = new Uint16Array(kus(2 * n)), y = new Uint16Array(kus(2 * n)), z = new Uint16Array(kus(2 * n)), N = new Int8Array(kus(3 * n)), C = new Uint8Array(kus(n));
      let J, W; if (H[m].r) { J = new Uint8Array(kus(4 * n)); W = new Uint8Array(kus(4 * n)); }
      const I = p.w ? new Uint32Array(kus(4 * p.i)) : new Uint16Array(kus(2 * p.i));
      const nn = new Int8Array(4 * n), cc = new Uint8Array(4 * n);
      for (let i = 0; i < n; i++) { nn[4 * i] = N[3 * i]; nn[4 * i + 1] = N[3 * i + 1]; nn[4 * i + 2] = N[3 * i + 2]; const q = 3 * C[i]; cc[4 * i] = pal[q]; cc[4 * i + 1] = pal[q + 1]; cc[4 * i + 2] = pal[q + 2]; cc[4 * i + 3] = 255; }
      cast.push({ sk: p.sk, n, x, y, z, nn, cc, I, J, W, mn: p.mn, s: p.s });
    }
    V[m] = cast;
  }
  return V;
}
export function geo(p, presne) {
  const g = new THREE.BufferGeometry(), n = p.n;
  if (presne) { const a = new Float32Array(3 * n), k = p.s / 65535; for (let i = 0; i < n; i++) { a[3 * i] = p.mn[0] + p.x[i] * k; a[3 * i + 1] = p.mn[1] + p.y[i] * k; a[3 * i + 2] = p.mn[2] + p.z[i] * k; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
  else { const a = new Uint16Array(4 * n); for (let i = 0; i < n; i++) { a[4 * i] = p.x[i]; a[4 * i + 1] = p.y[i]; a[4 * i + 2] = p.z[i]; } g.setAttribute('position', new THREE.BufferAttribute(a, 4, true)); }
  g.setAttribute('normal', new THREE.BufferAttribute(p.nn, 4, true)); g.setAttribute('farba', new THREE.BufferAttribute(p.cc, 4, true)); g.setIndex(new THREE.BufferAttribute(p.I, 1));
  if (p.J) { g.setAttribute('skinIndex', new THREE.BufferAttribute(p.J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(p.W, 4, true)); }
  if (!presne) { const o = 1; g.boundingSphere = new THREE.Sphere(); let mx = 0, my = 0, mz = 0; for (let i = 0; i < n; i++) { if (p.x[i] > mx) mx = p.x[i]; if (p.y[i] > my) my = p.y[i]; if (p.z[i] > mz) mz = p.z[i]; } const c = new THREE.Vector3(mx, my, mz).multiplyScalar(.5 / 65535); g.boundingSphere.set(c, c.length()); }
  return g;
}

// ---------- materialy ----------
const VLAST = { // velkost textury v metroch, sila hrbolov, drsnost, kovovost
  omietka: { t: 'omietka', v: 3.2, h: .9, r: .92 }, kamen: { t: 'kamen', v: 3.4, h: 1, r: .9 }, strecha: { t: 'strecha', v: 2.6, h: 1.1, r: .85 }, drevo: { t: 'drevo', v: 1.6, h: .8, r: .8 },
  sneh: { t: 'sneh', v: 2.2, h: .55, r: .75 }, cesta: { t: 'cesta', v: 3.1, h: 1.25, r: .7 }, kov: { r: .32, m: .75 }, ine: { r: .5 }, telo: { r: .72 }, vidlicka: { r: .3, m: .8 } };
let DET = 1;
const VP = `attribute vec4 farba; varying vec3 vF; varying vec3 vW; varying vec3 vNW;\n`;
const VK = `#include <project_vertex>
 { vec4 wq=vec4(transformed,1.); vec3 nq=objectNormal;
 #ifdef USE_INSTANCING
  wq=instanceMatrix*wq; nq=mat3(instanceMatrix)*nq;
 #endif
 wq=modelMatrix*wq; vW=wq.xyz; vNW=mat3(modelMatrix)*nq; vF=pow(farba.rgb,vec3(2.2)); }`;
const FP = `varying vec3 vF; varying vec3 vW; varying vec3 vNW; uniform sampler2D tL; uniform sampler2D tA; uniform vec4 mapa; uniform float lampy; uniform float cas;
#ifdef TEXT
uniform sampler2D tD; uniform sampler2D tN;
#endif
float hsh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float sum(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y); }
vec3 svet(vec2 u){ vec3 c=texture2D(tL,u).rgb; c*=c*6.; return c/(1.+dot(c,vec3(.3,.5,.2))*.55); }
`;
export const MATY = [];
export function mat(sk, o = {}) {
  const v = VLAST[sk] || VLAST.ine, m = new THREE.MeshStandardMaterial({ roughness: v.r, metalness: v.m || 0, envMapIntensity: 1, ...o });
  m.defines = { ...(v.t && !o.bezTextury ? { TEXT: 1 } : {}), ...(sk === 'cesta' ? { CESTA: 1 } : {}), ...(sk === 'strecha' ? { STRECHA: 1 } : {}), DET: DET };
  m.customProgramCacheKey = () => sk + JSON.stringify(m.defines); MATY.push(m);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tL: U.tL, tA: U.tA, mapa: U.mapa, lampy: U.lampy, cas: U.cas });
    if (v.t) { s.uniforms.tD = { value: TEX[v.t + '_d'] }; s.uniforms.tN = { value: TEX[v.t + '_n'] }; }
    s.vertexShader = VP + s.vertexShader.replace('#include <project_vertex>', VK);
    s.fragmentShader = FP + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  vec3 nW=normalize(vNW)*(gl_FrontFacing?1.:-1.), nWd=nW; diffuseColor.rgb*=vF; float dr=0.; vec2 lu=(vW.xz+nW.xz*.7-mapa.xy)/mapa.zw; float ao=mix(texture2D(tA,lu).r,1.,smoothstep(0.,8.,vW.y));
  #ifdef TEXT
   vec3 tT=abs(nW.y)>.96?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),nW)), tB=cross(nW,tT); vec2 uT=vec2(dot(vW,tT),dot(vW,tB))/${(v.v || 1).toFixed(2)};
   vec3 dt=texture2D(tD,uT).rgb, nt=texture2D(tN,uT).rgb;
   #ifdef CESTA
    diffuseColor.rgb=pow(dt,vec3(2.2))*vec3(.95,1.,1.12)*1.15; float sn=sum(vW.xz*.23)*.62+sum(vW.xz*.9)*.25+sum(vW.xz*4.)*.13+(1.-ao)*.75; sn=smoothstep(.66,.86,sn+(dt.g-.35)*.25)*step(.6,nW.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.78,.9),sn);
   #elif defined(STRECHA)
    float sn=smoothstep(.34,.62,sum(vW.xz*.35)*.6+sum(vW.xz*1.3)*.25+dt.g*.45)*smoothstep(.3,.6,nW.y); diffuseColor.rgb=mix(diffuseColor.rgb*dt*2.,vec3(.7,.76,.88),sn);
   #else
    diffuseColor.rgb*=mix(vec3(1.),dt*2.,${sk === 'sneh' ? '.6' : '1.'});
   #endif
   vec2 nx=(nt.xy*2.-1.)*${(v.h || 1).toFixed(2)};
   #if defined(CESTA)||defined(STRECHA)
    nx*=1.-.75*sn;
   #endif
   nWd=normalize(tT*nx.x+tB*nx.y+nW*sqrt(max(.05,1.-dot(nx,nx))));
  #endif`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;
  #ifdef TEXT
   roughnessFactor=clamp(nt.z*${(v.r * 1.15).toFixed(2)},.08,1.);
  #endif
  #ifdef CESTA
   roughnessFactor=mix(clamp(nt.z*.62,.16,1.),.85,sn);
  #endif`)
      .replace('#include <normal_fragment_maps>', `normal=normalize((viewMatrix*vec4(nWd,0.)).xyz);`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao;
  { vec3 lm=svet(lu)*lampy; float hf=exp(-max(vW.y-3.4,0.)*.36);
  #if DET==1
   vec2 e=vec2(1.1)/mapa.zw; const vec3 K=vec3(.4,.4,.2); float l0=dot(lm,K)+.03; float gx=dot(svet(lu+vec2(e.x,0.))-svet(lu-vec2(e.x,0.)),K), gz=dot(svet(lu+vec2(0.,e.y))-svet(lu-vec2(0.,e.y)),K);
   vec3 ld=normalize(vec3(gx/l0*1.1,1.05-.12*vW.y,gz/l0*1.1)+nW*.35); vec3 vd=normalize(cameraPosition-vW); float nl=max(dot(nWd,ld),0.); vec3 hh=normalize(ld+vd); float a=roughnessFactor*roughnessFactor+.02; float sp=pow(max(dot(nWd,hh),0.),2./(a*a)-1.)/(a*3.5);
   reflectedLight.directDiffuse+=diffuseColor.rgb*(1.-.7*metalness)*lm*hf*(.28+.85*nl); reflectedLight.directSpecular+=lm*hf*min(sp,9.)*nl*mix(vec3(.045),diffuseColor.rgb,metalness);
  #else
   reflectedLight.directDiffuse+=diffuseColor.rgb*lm*hf*.8;
  #endif
  }`);
  };
  return m;
}
export function matSvetlo(k = 1.55) {
  const m = new THREE.MeshBasicMaterial();
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec4 farba; varying vec3 vF; varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 wq=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   wq=instanceMatrix*wq;
  #endif
  vW=(modelMatrix*wq).xyz; vF=pow(farba.rgb,vec3(2.2));`);
    s.fragmentShader = 'varying vec3 vF; varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', `float sk=fract(sin(dot(floor(vW.xz*.45),vec2(12.9,78.2)))*43758.5); diffuseColor.rgb=vF*vec3(1.,.86,.62)*${k.toFixed(2)}*(.45+.75*sk)*(vW.y<3.2?1.15:.7);`);
  }; m.customProgramCacheKey = () => 'svetlo' + k; return m;
}
const FARBY = [[1, .62, .26], [1, .07, .04], [.08, .22, 1], [.07, 1, .18], [1, .6, .06]];
export function ziarovky(zoz) { // [x,y,z,r mm,farba]
  const n = zoz.length, p = new Float32Array(3 * n), c = new Float32Array(4 * n); zoz.forEach((b, i) => { p.set([b[0], b[1], b[2]], 3 * i); c.set([...FARBY[b[4]], b[3] / 1000], 4 * i); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('fr', new THREE.BufferAttribute(c, 4)); return new THREE.Points(g, matZiar);
}
export const matZiar = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { cas: U.cas, vys: { value: 900 } },
  vertexShader: `attribute vec4 fr; varying vec4 vC; uniform float cas; uniform float vys; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; float s=fr.w*3.4*vys*projectionMatrix[1][1]/max(.1,-q.z); float m=max(s,1.8); gl_PointSize=min(m,60.); float bl=.82+.18*sin(cas*2.2+position.x*7.+position.z*5.); vC=vec4(fr.rgb*bl,min(1.,s*s/(m*m)+.12)*smoothstep(170.,60.,-q.z)); }`,
  fragmentShader: `varying vec4 vC; void main(){ float r=length(gl_PointCoord*2.-1.); if(r>1.) discard; float j=smoothstep(.62,.3,r), z=pow(1.-r,2.); gl_FragColor=vec4(mix(vC.rgb*1.6,(vC.rgb+.35)*2.6,j),vC.a*clamp(j+z*.55,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });

// ---------- scena ----------
export class Grafika {
  constructor(platno) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: platno, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    this.s = new THREE.Scene(); this.k = new THREE.PerspectiveCamera(56, 1, .12, 700); this.s.fog = new THREE.FogExp2(0x2a3b5c, .0085);
    const d = this.sl = new THREE.DirectionalLight(0xffc49a, .85); this.smer = new THREE.Vector3(-.394, .616, -.682).normalize(); d.shadow.camera.left = d.shadow.camera.bottom = -30; d.shadow.camera.right = d.shadow.camera.top = 30; d.shadow.camera.near = 1; d.shadow.camera.far = 140; d.shadow.bias = -.0006; d.shadow.normalBias = .05; this.s.add(d, d.target);
    this.blik = [0, 1].map(() => { const l = new THREE.PointLight(0xffb060, 0, 14, 1.6); this.s.add(l); return l; });
    this.aura = new THREE.PointLight(0xffffff, 0, 8, 1.6); this.s.add(this.aura);
    this.mierka = 1; this.kv = 2; addEventListener('resize', () => this.velkost());
  }
  obloha(t) {
    t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; this.s.background = t; this.s.backgroundIntensity = .62;
    const p = new THREE.PMREMGenerator(this.r); this.s.environment = p.fromEquirectangular(t).texture; this.s.environmentIntensity = .62; p.dispose();
  }
  sneh() {
    const n = 3200, p = new Float32Array(3 * n), f = new Float32Array(n); for (let i = 0; i < n; i++) { p[3 * i] = Math.random() * 36; p[3 * i + 1] = Math.random() * 18; p[3 * i + 2] = Math.random() * 36; f[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('f', new THREE.BufferAttribute(f, 1));
    this.vl = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { cas: U.cas, vys: matZiar.uniforms.vys }, vertexShader: `attribute float f; uniform float cas; uniform float vys; varying float a; void main(){ vec3 B=vec3(36.,18.,36.); vec3 p=position; p.y-=cas*(.7+f*.9); p.x+=sin(cas*.6+f*40.)*.5+cas*.25; p.z+=cos(cas*.5+f*60.)*.5; p=mod(p-cameraPosition,B)-B*.5+cameraPosition; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float s=(.018+.03*f)*vys*projectionMatrix[1][1]/max(.3,-q.z); gl_PointSize=clamp(s,1.2,26.); a=smoothstep(.3,1.4,-q.z)*smoothstep(18.,10.,-q.z)*min(1.,s/1.2); }`,
      fragmentShader: `varying float a; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vec3(.85,.9,1.),a*.8*smoothstep(1.,.2,r));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.vl.frustumCulled = false; this.s.add(this.vl);
  }
  kvalita(i) {
    this.kv = i; const q = KVALITY[i]; this.r.shadowMap.enabled = this.sl.castShadow = q.tien > 0; if (q.tien) { this.sl.shadow.mapSize.set(q.tien, q.tien); if (this.sl.shadow.map) { this.sl.shadow.map.dispose(); this.sl.shadow.map = null; } }
    this.k.far = q.dohlad + 40; this.s.fog.density = [.016, .011, .0082][i]; DET = q.detail; for (const m of MATY) { m.defines.DET = DET; m.needsUpdate = true; }
    if (this.vl) this.vl.geometry.setDrawRange(0, q.sneh);
    if (this.c) { this.c.dispose(); this.c = null; }
    if (q.post) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.vz }); this.c = new EffectComposer(this.r, rt); this.c.addPass(new RenderPass(this.s, this.k));
      this.b = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .55, 1.15); this.c.addPass(this.b); this.c.addPass(new OutputPass());
      this.c.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tDiffuse; varying vec2 u; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c=mix(c*vec3(.95,.99,1.07),c*vec3(1.04,1.,.95),smoothstep(.1,.7,l)); c=(c-.5)*1.05+.5; vec2 q=u-.5; c*=1.-dot(q,q)*.62; gl_FragColor=vec4(c,1.); }` }));
    }
    this.mierka = 1; this.velkost();
  }
  velkost() {
    const w = innerWidth, h = innerHeight, q = KVALITY[this.kv], pr = Math.min(devicePixelRatio || 1, q.pr) * (q.pr < 1 ? q.pr : 1) * this.mierka; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); if (this.c) { this.c.setPixelRatio(pr); this.c.setSize(w, h); this.b.setSize(w * pr * .5, h * pr * .5); }
    this.k.aspect = w / h; this.k.updateProjectionMatrix(); matZiar.uniforms.vys.value = h * pr * .5;
  }
  // ked nestiha, zniz rozlisenie; ked ma rezervu, vrat ho
  prisposob(dt) {
    this.pt = (this.pt || 16) * .97 + dt * 1000 * .03; this.pc = (this.pc || 0) + dt; if (this.pc < 1.5) return; this.pc = 0;
    if (this.pt > 21 && this.mierka > .55) { this.mierka = Math.max(.55, this.mierka - .12); this.velkost(); } else if (this.pt < 13 && this.mierka < 1) { this.mierka = Math.min(1, this.mierka + .06); this.velkost(); }
  }
  kresli(stred) {
    this.r.info.reset(); const t = this.sl.target.position, z = 60 / 2048; t.set(Math.round(stred.x / z / 8) * z * 8, 0, Math.round(stred.z / z / 8) * z * 8); this.sl.position.copy(t).addScaledVector(this.smer, 70);
    this.c ? this.c.render() : this.r.render(this.s, this.k);
  }
}
