// Postavicky: vlastna kostra so 14 klbmi a pohyby pocitane za behu
import * as THREE from 'three';
import { geo } from './grafika.js';
const RODIC = [-1, 0, 1, 2, 1, 4, 1, 6, 0, 8, 9, 0, 11, 12], G = {};
const [PAN, HRU, KRK, HLA, PR, LR, PL, LL, SR, KR, CR, SL, KL, CL] = RODIC.keys();
export class Postava {
  constructor(svet, n) {
    this.o = new THREE.Group(); this.f = Math.random() * 6; const K = svet.L.kostra[n]; const b = this.b = K.map(() => new THREE.Bone());
    K.forEach((q, i) => { const r = RODIC[i], w = r < 0 ? [0, 0, 0] : K[r]; b[i].position.set(q[0] - w[0], q[1] - w[1], q[2] - w[2]); if (r >= 0) b[r].add(b[i]); }); this.vys = K[0][1]; this.o.add(b[0]); this.o.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(b); G[n] ||= svet.P[n].map((p) => ({ g: geo(p, true), sk: p.sk }));
    for (const p of G[n]) { const m = new THREE.SkinnedMesh(p.g, svet.mat(p.sk)); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.8); m.castShadow = p.sk === 'telo'; m.receiveShadow = true; this.o.add(m); m.bind(sk, new THREE.Matrix4()); }
  }
  poza(i, x, y, z, k) { const r = this.b[i].rotation; r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; }
  hyb(dt, rezim, v = 0) {
    const k = Math.min(1, dt * 12), P = this.poza.bind(this); this.f += dt * (rezim === 'beh' ? 3 + v * 1.9 : 2); const s = Math.sin(this.f), c = Math.cos(this.f); let y = this.vys;
    if (rezim === 'beh') { const a = Math.min(1, v / 4) * .85; y += Math.abs(c) * .05 * a - .03; P(PAN, .12, 0, 0, k); P(HRU, .1, -s * .15, 0, k); P(HLA, -.12, 0, s * .06, k); P(SR, -s * a, 0, 0, k); P(SL, s * a, 0, 0, k); P(KR, Math.max(0, c) * a * 1.5 + .1, 0, 0, k); P(KL, Math.max(0, -c) * a * 1.5 + .1, 0, 0, k); P(CR, 0, 0, 0, k); P(CL, 0, 0, 0, k); P(PR, -1.25 + s * .25, 0, .35, k); P(LR, -.55, 0, 0, k); P(PL, -1.05 - s * .25, 0, -.35, k); P(LL, -.6, 0, 0, k); }
    else if (rezim === 'hryz') { P(HRU, .3 + s * .12, 0, 0, k); P(HLA, .15 * c, 0, 0, k); P(PR, -1.7 + .5 * s, 0, .4, k); P(PL, -1.4 - .4 * s, 0, -.4, k); }
    else if (rezim === 'let') { P(PAN, -.9, 0, 0, k); P(PR, -2.4 + s * .5, 0, -.6, k); P(PL, -2.4 - s * .5, 0, .6, k); P(SR, -.9 + .3 * s, 0, 0, k); P(SL, -.6 - .3 * s, 0, 0, k); P(KR, .8, 0, 0, k); P(KL, .5, 0, 0, k); P(HLA, .3, 0, 0, k); }
    else if (rezim === 'omraceny') { P(PAN, 0, 0, s * .1, k); P(HRU, .25, 0, s * .16, k); P(HLA, .3, 0, c * .25, k); P(PR, 0, 0, .5, k); P(PL, 0, 0, -.5, k); P(LR, 0, 0, 0, k); P(LL, 0, 0, 0, k); P(SR, 0, 0, 0, k); P(SL, 0, 0, 0, k); P(KR, .1, 0, 0, k); P(KL, .1, 0, 0, k); }
    else if (rezim === 'spi') { P(PAN, 0, 0, 0, k); P(HRU, .45 + s * .04, 0, 0, k); P(HLA, .6, 0, .2, k); P(PR, 0, 0, .55, k); P(PL, 0, 0, -.55, k); P(LR, 0, 0, 0, k); P(LL, 0, 0, 0, k); P(SR, 0, 0, 0, k); P(SL, 0, 0, 0, k); P(KR, 0, 0, 0, k); P(KL, 0, 0, 0, k); }
    else if (rezim === 'poklona') { P(PAN, .15, 0, 0, k); P(HRU, .75 + s * .3, 0, 0, k); P(HLA, .2, 0, 0, k); P(PR, -.5, 0, .3, k); P(PL, -.5, 0, -.3, k); P(SR, -.2 + s * .2, 0, 0, k); P(SL, -.2 - s * .2, 0, 0, k); }
    else { const r = rezim === 'rec' ? 1 : 0; y += s * .008; P(PAN, 0, 0, 0, k); P(HRU, 0, s * .04, 0, k); P(HLA, r * s * .1, Math.sin(this.f * .4) * .25, 0, k); P(PR, r ? -1 + .3 * s : 0, 0, r ? .1 : .5, k); P(LR, r ? -.9 : -.15, 0, 0, k); P(PL, 0, 0, -.5, k); P(LL, -.15, 0, 0, k); P(SR, 0, 0, 0, k); P(SL, 0, 0, 0, k); P(KR, 0, 0, 0, k); P(KL, 0, 0, 0, k); }
    this.b[0].position.y += (y - this.b[0].position.y) * k;
  }
}
