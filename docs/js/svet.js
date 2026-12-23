// Svet: rozlozenie mesta, kolizie, trasa
import * as THREE from 'three';
import { geo, mat, matSvetlo, ziarovky, U, TEX, stiahni, rozbal, MATY } from './grafika.js';

export class Svet {
  constructor(g) { this.g = g; this.vid = []; this.mt = {}; }
  mat(sk) { return this.mt[sk] || (this.mt[sk] = sk === 'svetlo' ? matSvetlo() : mat(sk)); }
  async nacitaj(L, pr) {
    this.L = L; this.T = L.trasa; this.dlzka = this.T[this.T.length - 1][0]; const pal = new Uint8Array(L.pal.length * 3); L.pal.forEach((h, i) => { const n = parseInt(h, 16); pal[3 * i] = n >> 16; pal[3 * i + 1] = n >> 8 & 255; pal[3 * i + 2] = n & 255; });
    const tl = new THREE.ImageBitmapLoader(); tl.setOptions({ imageOrientation: 'none' });
    const tex = async (f) => { const b = await stiahni('tex/' + f, pr), t = new THREE.Texture(await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.needsUpdate = true; return t; };
    const zoz = []; for (const k of ['omietka', 'kamen', 'strecha', 'drevo', 'sneh', 'cesta']) for (const x of ['d', 'n']) zoz.push(tex(k + '_' + x + '.webp').then((t) => { TEX[k + '_' + x] = t; }));
    zoz.push(tex('svetlo.png').then((t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; U.tL.value = t; }), tex('tien.png').then((t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; U.tA.value = t; }));
    zoz.push(stiahni('tex/obloha.jpg', pr).then(async (b) => { const t = new THREE.Texture(await createImageBitmap(b, { imageOrientation: 'flipY' })); t.flipY = false; t.needsUpdate = true; this.g.obloha(t); }));
    const bin = (f) => stiahni('data/' + f, pr).then((b) => rozbal(b, pal)); const [me, ku, mo, po] = await Promise.all([bin('mesto.bin'), bin('kulisy.bin'), bin('modely.bin'), bin('postavy.bin'), ...zoz]);
    U.mapa.value.set(...L.mapa); this.M = {}; for (const V of [ku, mo]) for (const n in V) this.M[n] = V[n].map((p) => ({ g: geo(p, true), sk: p.sk })); this.P = po;
    this.mesto(me); this.predmety();
  }
  pridaj(o, c, r) { o.matrixAutoUpdate = false; o.updateMatrix(); o.matrixWorld.copy(o.matrix); this.g.s.add(o); this.vid.push({ o, x: c.x, z: c.z, r }); }
  mesto(V) {
    for (const n in V) for (const p of V[n]) {
      const m = new THREE.Mesh(geo(p, false), this.mat(p.sk)); m.position.set(...p.mn); m.scale.setScalar(p.s); m.castShadow = p.sk !== 'svetlo' && p.sk !== 'cesta'; m.receiveShadow = p.sk !== 'svetlo';
      const s = m.geometry.boundingSphere; this.pridaj(m, new THREE.Vector3().copy(s.center).multiplyScalar(p.s).add(m.position), s.radius * p.s);
    }
  }
  kocka(f) {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), n = g.attributes.position.count, c = new Uint8Array(4 * n), h = parseInt(f, 16); for (let i = 0; i < n; i++) c.set([h >> 16, h >> 8 & 255, h & 255, 255], 4 * i);
    g.setAttribute('farba', new THREE.BufferAttribute(c, 4, true)); g.deleteAttribute('uv'); return g;
  }
  predmety() {
    const B = 64, Z = {}, D = new THREE.Object3D(), bun = (x, z) => Math.floor(x / B) + '_' + Math.floor(z / B); this.M.Kocka_stone2 = [{ g: this.kocka('b9b4aa'), sk: 'kamen' }]; this.M.Kocka_stone3 = [{ g: this.kocka('97938c'), sk: 'kamen' }];
    for (const m in this.L.inst) {
      if (!this.M[m]) { console.warn('chyba model', m); continue; }
      const K = {}, bb = this.L.mbody[m] || []; for (const t of this.L.inst[m]) { (K[bun(t[0], t[2])] ||= []).push(t); const c = Math.cos(t[3]), s = Math.sin(t[3]); for (const b of bb) { const x = b[0] * t[4], z = b[2] * t[6], X = t[0] + x * c + z * s, Q = t[2] - x * s + z * c; (Z[bun(X, Q)] ||= []).push([X, t[1] + b[1] * t[5], Q, b[3], b[4]]); } }
      for (const k in K) for (const p of this.M[m]) {
        const I = new THREE.InstancedMesh(p.g, this.mat(p.sk), K[k].length); K[k].forEach((t, i) => { D.position.set(t[0], t[1], t[2]); D.rotation.set(0, t[3], 0); D.scale.set(t[4], t[5], t[6]); D.updateMatrix(); I.setMatrixAt(i, D.matrix); });
        I.computeBoundingSphere(); I.castShadow = p.sk !== 'svetlo' && !/Zem_plocha|SnehPas|Kolajnice/.test(m); I.receiveShadow = p.sk !== 'svetlo'; this.pridaj(I, I.boundingSphere.center, I.boundingSphere.radius); if (m.startsWith('SV_Ulica')) this.vid[this.vid.length - 1].tab = K[k];
      }
    }
    for (const b of this.L.ziar.dom) (Z[bun(b[0], b[2])] ||= []).push(b);
    for (const k in Z) { const p = ziarovky(Z[k]); p.geometry.computeBoundingSphere(); const s = p.geometry.boundingSphere; this.pridaj(p, s.center, s.radius); }
    // kolizie v bunkach 8 m
    this.kol = {}; for (const k of this.L.kol) { const r = Math.hypot(k[3], k[4]) + 1, q = { x: k[0], z: k[1], c: Math.cos(k[2]), s: Math.sin(k[2]), hx: k[3], hz: k[4], y0: k[5], y1: k[6] }; for (let i = Math.floor((q.x - r) / 8); i <= Math.floor((q.x + r) / 8); i++) for (let j = Math.floor((q.z - r) / 8); j <= Math.floor((q.z + r) / 8); j++) (this.kol[i + '_' + j] ||= []).push(q); }
    this.jamy = this.L.hra.BP_Prepadlisko.filter((j) => !j.Model).map((j) => ({ x: j.p[0], z: j.p[2], c: Math.cos(j.y), s: Math.sin(j.y), hx: 1.62, hz: 8 }));
  }
  viditelnost(p, d) { for (const v of this.vid) v.o.visible = Math.hypot(v.x - p.x, v.z - p.z) - v.r < d; }
  // samostatny predmet
  model(n, sc = 1, tien = true) { const G = new THREE.Group(); for (const p of this.M[n] || []) { const m = new THREE.Mesh(p.g, this.mat(p.sk)); m.castShadow = tien && p.sk !== 'svetlo'; m.receiveShadow = tien; G.add(m); } const b = this.L.mbody[n]; if (b) G.add(ziarovky(b)); G.scale.setScalar(sc); return G; }
  bod(s, lat = 0) { const T = this.T, i = Math.max(0, Math.min(T.length - 1, this.idx(s))), t = T[i], d = s - t[0]; return new THREE.Vector3(t[1] + t[3] * d - t[4] * lat, 0, t[2] + t[4] * d + t[3] * lat); }
  idx(s) { let a = 0, b = this.T.length - 1; while (a < b) { const m = a + b >> 1; if (this.T[m][0] < s) a = m + 1; else b = m; } return a > 0 && s - this.T[a - 1][0] < this.T[a][0] - s ? a - 1 : a; }
  smer(s) { const t = this.T[this.idx(s)]; return Math.atan2(-t[4], t[3]); }
  // najblizsi bod trasy; i0 = naposledy
  najdi(p, i0 = -1) { const T = this.T; let a = 0, b = T.length, n = 1e9, i = 0; if (i0 >= 0) { a = Math.max(0, i0 - 14); b = Math.min(T.length, i0 + 15); } for (let k = a; k < b; k++) { const d = (T[k][1] - p.x) ** 2 + (T[k][2] - p.z) ** 2; if (d < n) { n = d; i = k; } } return i; }
  sNa(p, i) { const t = this.T[i]; return Math.max(0, Math.min(this.dlzka, t[0] + Math.max(-1, Math.min(1, (p.x - t[1]) * t[3] + (p.z - t[2]) * t[4])))); }
  // drzi bod v ulici, vrati vzdialenost, o ktoru bol mimo
  ulica(p, r, i0, posun = true) {
    const T = this.T; let n = 1e9, X = 0, Z = 0; for (let k = Math.max(0, i0 - 26), e = Math.min(T.length - 1, i0 + 27); k < e; k++) {
      // usek medzi dvoma bodmi trasy; susedne useky maju spolocnu hranu, takze v zakrute nevznikne vyrez
      const t = T[k], q = T[k + 1], sx = q[1] - t[1], sz = q[2] - t[2], l2 = sx * sx + sz * sz; if (l2 < 1e-6) continue; const x = p.x - t[1], z = p.z - t[2], ax = -t[4], az = t[3], bx = -q[4] - ax, bz = q[3] - az;
      let f = Math.max(0, Math.min(1, (x * sx + z * sz) / l2)), l = 0, rx = ax, rz = az; for (let m = 0; m < 4; m++) { rx = ax + bx * f; rz = az + bz * f; const X0 = x - sx * f, Z0 = z - sz * f; l = (X0 * rx + Z0 * rz) / (rx * rx + rz * rz); f = Math.max(0, Math.min(1, f + ((X0 - l * rx) * sx + (Z0 - l * rz) * sz) / Math.max(.15 * l2, l2 + l * (bx * sx + bz * sz)))); }
      rx = ax + bx * f; rz = az + bz * f; const lo = -(t[5] + (q[5] - t[5]) * f) + r, hi = t[6] + (q[6] - t[6]) * f - r, l0 = lo > hi ? 0 : Math.max(lo, Math.min(hi, l)), cx = sx * f + rx * l0, cz = sz * f + rz * l0, d = (x - cx) ** 2 + (z - cz) ** 2;
      if (d < n) { n = d; X = t[1] + cx; Z = t[2] + cz; if (d < 4e-4) return 0; }
    }
    if (posun) { p.x = X; p.z = Z; } return Math.sqrt(n);
  }
  // vytlaci z predmetov; vrati vysku podlahy pod nohami
  podlaha(p, r, krok = .38) {
    let y = 0; for (const j of this.jamy) { const x = p.x - j.x, z = p.z - j.z, u = x * j.c - z * j.s; if (Math.abs(u) < j.hx && Math.abs(x * j.s + z * j.c) < j.hz) { y = -2.1; if (p.y < -.4) { const w = Math.max(-j.hx + r, Math.min(j.hx - r, u)) - u; p.x += w * j.c; p.z -= w * j.s; } } }
    this.naraz = false; const K = this.kol[Math.floor(p.x / 8) + '_' + Math.floor(p.z / 8)]; if (K) for (const q of K) {
      const x = p.x - q.x, z = p.z - q.z, u = x * q.c - z * q.s, w = x * q.s + z * q.c, au = Math.abs(u) - q.hx, aw = Math.abs(w) - q.hz; if (au > r || aw > r) continue;
      if (p.y >= q.y1 - krok) { if (au < r * .6 && aw < r * .6) y = Math.max(y, q.y1); continue; } if (p.y + 1.7 < q.y0) continue;
      let du = 0, dw = 0; if (au > 0 && aw > 0) { const d = Math.hypot(au, aw); if (d >= r) continue; du = au / d * (r - d); dw = aw / d * (r - d); } else if (au > aw) du = r - au; else dw = r - aw;
      du *= u < 0 ? -1 : 1; dw *= w < 0 ? -1 : 1; p.x += du * q.c + dw * q.s; p.z += -du * q.s + dw * q.c; this.naraz = true;
    } return y;
  }
}
