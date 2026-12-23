// Castice, vlny, blesky a lietajuce jedlo
import * as THREE from 'three';
import { matZiar, U } from './grafika.js';
const N = 900;
export class Efekty {
  constructor(svet) {
    this.sv = svet; const s = this.s = svet.g.s, g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(3 * N); this.c = new Float32Array(4 * N); this.v = new Float32Array(3 * N); this.z = new Float32Array(N); this.zm = new Float32Array(N); this.f = new Float32Array(4 * N); this.i = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('fr', new THREE.BufferAttribute(this.c, 4)); this.b = new THREE.Points(g, matZiar); this.b.frustumCulled = false; s.add(this.b);
    this.vl = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.visible = false; s.add(m); return { m, t: 1, T: 1, r: 1 }; });
    this.j = []; for (const n of ['SV_J_Kapor', 'SV_J_Kolac', 'SV_J_Hrniec', 'SV_J_Medovnik', 'SV_J_Salat', 'SV_J_Vypraz']) for (let k = 0; k < 2; k++) { const o = svet.model(n, 1.15); o.visible = false; s.add(o); this.j.push({ o, v: new THREE.Vector3(), t: 0 }); }
    this.bl = []; const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 3.2, 6), transparent: true, side: 2, depthWrite: false }); for (let k = 0; k < 8; k++) { const q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 6 * 3), 3)), m); q.visible = false; q.frustumCulled = false; s.add(q); this.bl.push({ q, t: 0 }); }
  }
  iskry(x, y, z, n, f, sila = 5, vel = .05, T = .8, hore = 1) { for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % N, a = Math.random() * 6.28, u = Math.random() * 2 - 1, w = Math.sqrt(1 - u * u), q = sila * (.35 + Math.random() * .75); this.p.set([x, y, z], 3 * i); this.v.set([Math.cos(a) * w * q, u * q + hore * sila * .4, Math.sin(a) * w * q], 3 * i); this.f.set([...f, vel * (.6 + Math.random())], 4 * i); this.z[i] = this.zm[i] = T * (.6 + Math.random() * .7); } }
  vlna(x, y, z, r, f = 0xffd27a, T = .5) { const w = this.vl.reduce((a, b) => a.t / a.T > b.t / b.T ? a : b); w.t = 0; w.T = T; w.r = r; w.m.position.set(x, y, z); w.m.material.color.set(f); w.m.visible = true; }
  jedlo(x, y, z, sm, n, sila) { for (let k = 0; k < n; k++) { const j = this.j[Math.floor(Math.random() * this.j.length)]; j.t = 1.1; j.o.visible = true; j.o.position.set(x, y, z); const a = sm + (Math.random() - .5) * .7, q = sila * (.7 + Math.random() * .5); j.v.set(Math.cos(a) * q, 2 + Math.random() * 3, -Math.sin(a) * q); } }
  blesk(a, b) {
    const w = this.bl.reduce((p, q) => p.t < q.t ? p : q); w.t = .22; w.q.visible = true; const P = w.q.geometry.attributes.position, R = P.array, d = new THREE.Vector3().subVectors(b, a), n = new THREE.Vector3(-d.z, 0, d.x).normalize(), c = [a.clone()]; for (let k = 1; k < 12; k++) c.push(a.clone().addScaledVector(d, k / 12).addScaledVector(n, (Math.random() - .5) * .9).add(new THREE.Vector3(0, (Math.random() - .5) * .9, 0))); c.push(b.clone());
    for (let k = 0; k < 12; k++) { const h = .06 * (1 - k / 14), A = c[k], B = c[k + 1]; R.set([A.x, A.y - h, A.z, B.x, B.y - h, B.z, A.x, A.y + h, A.z, B.x, B.y - h, B.z, B.x, B.y + h, B.z, A.x, A.y + h, A.z], 18 * k); } P.needsUpdate = true; this.iskry(b.x, b.y, b.z, 12, [.3, .6, 1], 3, .05, .5);
  }
  krok(dt) {
    for (let i = 0; i < N; i++) { if (this.z[i] <= 0) { this.c[4 * i + 3] = 0; continue; } this.z[i] -= dt; const k = 3 * i; this.v[k + 1] -= 9 * dt; this.p[k] += this.v[k] * dt; this.p[k + 1] = Math.max(.03, this.p[k + 1] + this.v[k + 1] * dt); this.p[k + 2] += this.v[k + 2] * dt; this.c[4 * i] = this.f[4 * i]; this.c[4 * i + 1] = this.f[4 * i + 1]; this.c[4 * i + 2] = this.f[4 * i + 2]; this.c[4 * i + 3] = this.f[4 * i + 3] * Math.max(0, this.z[i] / this.zm[i]); }
    this.g.attributes.position.needsUpdate = this.g.attributes.fr.needsUpdate = true;
    for (const w of this.vl) if (w.m.visible) { w.t += dt; const k = w.t / w.T; if (k >= 1) w.m.visible = false; else { w.m.scale.setScalar(w.r * (1 - (1 - k) ** 3) + .01); w.m.material.opacity = (1 - k) ** 2 * .3; } }
    for (const j of this.j) if (j.t > 0) { j.t -= dt; j.v.y -= 14 * dt; j.o.position.addScaledVector(j.v, dt); if (j.o.position.y < .1) { j.o.position.y = .1; j.v.y *= -.4; } j.o.rotation.x += dt * 7; j.o.rotation.z += dt * 5; if (j.t <= 0) j.o.visible = false; }
    for (const b of this.bl) if (b.t > 0) { b.t -= dt; if (b.t <= 0) b.q.visible = false; }
  }
}
