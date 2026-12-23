// Chladnicka na uteku: hlavna slucka, hrac, hladosi, nastrahy, schopnosti, menu
import * as THREE from 'three';
import { Grafika, KVALITY, U, stiahni } from './grafika.js';
import { Svet } from './svet.js?v=3';
import { Postava } from './postavy.js';
import { Efekty } from './efekty.js';
import { Zvuk } from './zvuk.js';
import { UTOK, AU, HRYZ } from './texty.js';

const $ = (i) => document.getElementById(i), V3 = THREE.Vector3, rnd = (a) => a[Math.floor(Math.random() * a.length)], cl = (x, a, b) => Math.max(a, Math.min(b, x));
const uhol = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const pam = { daj(k, d) { try { return localStorage.getItem('chl_' + k) ?? d; } catch { return d; } }, uloz(k, v) { try { localStorage.setItem('chl_' + k, v); } catch { } } };
const TYP = [{ z: 1, v: 3.9, d: 8, s: 4.2 }, { z: 1, v: 5.3, d: 6, s: 3.5 }, { z: 3, v: 3, d: 15, s: 8 }], PODOBY = [['SK_Hlados0a', 'SK_Hlados0b', 'SK_Hlados0c'], ['SK_Hlados1a', 'SK_Hlados1b'], ['SK_Hlados2a', 'SK_Hlados2b']];
const ULICE = [[81, 'Hurbanovo námestie'], [170, 'Michalská brána'], [300, 'Michalská'], [503, 'Ventúrska'], [682, 'Panská'], [738, 'Rybárska brána'], [768, 'Hlavné námestie'], [1e9, '']];
const NARAZ = 5, zv = new Zvuk(); let g, sv, ef, L, S;
const vstup = { k: new Set(), zamok: false }, stav = { rezim: 'nacitanie', cas: 0, spom: 1, spomT: 0 };
const H = { p: new V3(), v: new V3(), n: new V3(), y: 0, i: 0, s: 0, zem: true, zas: 100, nez: 0, cd1: 0, cd2: 0, cd3: 0, odlozeny: 0, sklz: 0, dv1: 0, dv2: 0, zasah: 0, yaw: 0, pitch: -.2, arm: 5, tras: 0, zas1: 0, zas2: 0, akt: 0, akc: 0, akp: 0, chk: null, odohnani: 0, smrti: 0, oba: 1 };
const hl = [], fig = [], pasce = [], veci = [], bub = []; let novinyPrve = true;

// ---------- vystavba ----------
function postavHraca() {
  H.o = new THREE.Group(); H.telo = new THREE.Group(); H.o.add(H.telo); H.telo.add(sv.model('SV_Chladnicka_Telo'));
  H.d1 = sv.model('SV_Dvere_Horne'); H.d1.position.set(.341, 1.203, -.512); H.d2 = sv.model('SV_Dvere_Dolne'); H.d2.position.set(.341, .114, -.512); H.telo.add(H.d1, H.d2);
  H.cap = { 0: ['SV_Santa', -.06, 1.76, .2, 1.9], 5: ['SV_Jaster', .28, 1.72, 0, 1.15], 6: ['SV_Alobal', 0, 1.76, 0, 1.05], 1: ['SV_Antena', 0, 1.76, 0, 1] }; for (const k in H.cap) { const [n, x, y, z, s] = H.cap[k], o = sv.model(n, s); o.position.set(x, y, z); H.telo.add(o); H.cap[k] = o; }
  H.stit = new THREE.Mesh(new THREE.SphereGeometry(1.55, 32, 20), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending })); H.stit.position.y = .95; H.stit.visible = false; H.o.add(H.stit); g.s.add(H.o);
  H.holuby = [0, 1, 2].map(() => { const o = sv.model('SV_Holub', 1.3); o.visible = false; g.s.add(o); return { o, ciel: null, t: 0 }; });
  H.kopie = [0, 1, 2, 3, 4].map(() => { const o = new THREE.Group(); o.add(sv.model('SV_Chladnicka_Telo')); const a = sv.model('SV_Dvere_Horne'), b = sv.model('SV_Dvere_Dolne'); a.position.copy(H.d1.position); b.position.copy(H.d2.position); o.add(a, b); o.visible = false; g.s.add(o); return { o, p: new V3() }; });
  H.obl = []; for (let i = 0; i < 26; i++) { const o = sv.model('SV_Oblak', 1, false); o.visible = false; g.s.add(o); H.obl.push({ o, t: 0, p: new V3(), r: 1 }); }
  S = L.schop;
}
function postavLudi() {
  L.hra.BP_Hlados.forEach((d) => { const n = PODOBY[d.t], q = new Postava(sv, n[d.i % n.length]), vk = .96 + (d.i * 37 % 10) / 100 + (d.t === 2 ? .12 : d.t === 1 ? -.05 : 0); q.o.scale.setScalar(vk); q.o.rotation.order = 'YXZ'; g.s.add(q.o); hl.push({ q, d, t: TYP[d.t], vk, p: new V3(), v: new V3(), y: 0, bt: 0, i0: 0 }); });
  L.hra.BP_Figura.forEach((d) => { const q = new Postava(sv, 'SK_' + d.n); q.o.position.set(...d.p); q.o.rotation.y = d.y + Math.PI / 2; g.s.add(q.o); fig.push({ q, d, y0: d.y + Math.PI / 2, t: 0, k: 0, p: new V3(...d.p), i: 0 }); });
}
function postavVeci() {
  for (const d of L.hra.BP_PohybPasca) { const o = sv.model(d.Model); o.rotation.y = d.y; g.s.add(o); pasce.push({ d, o, typ: 'jazda', t: -Math.random() * 2, x: d.Posun0 / 100, sm: 1, cd: 0, zv: 0, dl: d.Dlzka / 100, rych: d.Rychlost / 100 }); }
  const km = new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: .4, depthWrite: false }), kg = new THREE.CircleGeometry(1.2, 32).rotateX(-Math.PI / 2);
  for (const d of L.hra.BP_PadaKvetinac) { const o = sv.model('SV_Cencule', 1.6), k = new THREE.Mesh(kg, km); k.position.set(d.p[0], .05, d.p[2]); o.position.set(d.p[0], d.Vyska / 100, d.p[2]); g.s.add(o, k); pasce.push({ d, o, k, typ: 'cencul', st: 0, t: 0, h: d.Vyska / 100 }); }
  for (const d of L.hra.BP_Mlaka) { const o = sv.model('SV_Ladplocha', 1, false); o.position.set(...d.p); o.rotation.y = d.y; g.s.add(o); pasce.push({ d, o, typ: 'lad' }); }
  for (const d of L.hra.BP_Prepadlisko) pasce.push({ d, typ: d.Model ? 'kanal' : 'jama' });
  const vec = (d, typ, o, h, x = {}) => { o.position.set(d.p[0], d.p[1] + h, d.p[2]); o.rotation.y = d.y; g.s.add(o); veci.push({ d, typ, o, h, je: true, p: new V3(...d.p), ...x }); };
  for (const d of L.hra.BP_Taska) vec(d, 'taska', sv.model('SV_Taska', 1.3), .4);
  for (const d of L.hra.BP_Noviny) { const o = new THREE.Group(), i = sv.model('SV_Blesk', .6); i.position.y = .83; o.add(sv.model('SV_Noviny', 1.35), i); vec(d, 'noviny', o, .95); }
  for (const d of L.hra.BP_Checkpoint) vec(d, 'oddych', sv.model('SV_Oddych'), 0); vec(L.hra.BP_Ciel[0], 'ciel', sv.model('SV_Ciel'), 0);
}

// ---------- hlasky ----------
function bublina(z, t, T = 2.4) { z.bt = T; z.btx = t; }
let poslHl = 0;
function kresliBubliny() {
  if (!bub.length) for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.hidden = true; $('bubliny').append(d); bub.push(d); }
  const k = [], w = innerWidth, h = innerHeight, q = new V3(), R = []; if (stav.rezim === 'hra') for (const z of [...hl, ...fig]) if (z.bt > 0 && (!z.st || z.st < 4)) { const d = z.p.distanceTo(H.p); if (d < 26) k.push([d, z]); }
  k.sort((a, b) => a[0] - b[0]); let n = 0; for (const [d, z] of k) {
    if (n >= 4) break; q.set(z.p.x, z.p.y + 2.35 * (z.vk || 1), z.p.z).project(g.k); if (q.z > 1 || Math.abs(q.x) > 1.05 || Math.abs(q.y) > 1.1) continue; const e = bub[n]; if (e.textContent !== z.btx) { e.textContent = z.btx; e.w = 0; } e.hidden = false; if (!e.w) { e.w = e.offsetWidth; e.h = e.offsetHeight; }
    const m = cl(1.15 - d / 40, .7, 1), bw = e.w * m, bh = e.h * m; let x = cl((q.x * .5 + .5) * w - bw / 2, 6, w - bw - 6), y = (.5 - q.y * .5) * h - bh; for (let c = 0; c < 6; c++) { const o = R.find((r) => x < r[0] + r[2] + 6 && x + bw + 6 > r[0] && y < r[1] + r[3] + 4 && y + bh + 4 > r[1]); if (!o) break; y = o[1] - bh - 5; } if (y < ($('titulok').classList.contains('vidno') ? 245 : 130)) continue;
    R.push([x, y, bw, bh]); e.style.transform = `translate(${x}px,${y}px) scale(${m})`; e.style.transformOrigin = '0 0'; n++;
  } for (; n < 4; n++) if (!bub[n].hidden) bub[n].hidden = true;
}
let sprT, titT, oprT, zobT;
function sprava(t, T = 2.6) { const e = $('sprava'); e.textContent = t; e.classList.add('vidno'); clearTimeout(sprT); sprT = setTimeout(() => e.classList.remove('vidno'), T * 1000); }

// ---------- hrac ----------
function skoc(p, yaw) { H.p.copy(p); H.v.set(0, 0, 0); H.n.set(0, 0, 0); H.i = sv.najdi(p); H.s = sv.sNa(p, H.i); H.y = yaw; H.yaw = yaw; H.pitch = -.2; H.sklz = 0; H.nez = 1.2; }
function novaHra() {
  Object.assign(H, { zas: 100, zas1: 0, zas2: 0, akt: 0, akc: 0, cd1: 0, cd2: 0, cd3: 0, odohnani: 0, smrti: 0, chk: null, dv1: 0, dv2: 0, odlozeny: 0, zasah: 0 }); stav.cas = 0; novinyPrve = true; konSch(true);
  for (const h of hl) obnov(h); for (const v of veci) { v.je = true; v.o.visible = true; } const t = new V3(82.68, 0, -203.34); skoc(t, 173.08 * Math.PI / 180); hraj(); sprava('Ubráň štedrú večeru a dobehni k zásuvke na trhoch!', 4); zv.hraj('checkpoint', .5);
}
function obnov(h) { h.st = 0; h.z = h.t.z; h.p.set(h.d.p[0], 0, h.d.p[1]); h.v.set(0, 0, 0); h.i0 = sv.najdi(h.p); h.y = sv.smer(h.d.s) + Math.PI; h.c = 0; h.cdh = 0; h.bt = 0; h.fl = 0; h.spi = 0; h.kr = 0; h.q.o.visible = true; h.q.o.scale.setScalar(h.vk); h.q.o.rotation.set(0, h.y + Math.PI / 2, 0); h.vid = h.q.b; h.maVid = true; vidlicka(h, true); }
function vidlicka(h, a) { h.maVid = a; for (const m of h.q.o.children) if (m.isSkinnedMesh && m.geometry !== undefined && m.material === sv.mt.vidlicka) m.visible = a; }
function odCheckpointu() { if (!H.chk) { novaHra(); return; } H.zas = Math.max(60, H.chk.zas); H.akt && konSch(true); skoc(H.chk.p, H.chk.y); for (const h of hl) if (h.st !== 4) { if (h.d.s > H.s - 5) obnov(h); } hraj(); }
function zran(d, x, z, sila) {
  if (H.nez > 0 || stav.rezim !== 'hra') return false; if (H.akt === 6) return false; H.zas = Math.max(0, H.zas - d); H.nez = 1; H.zasah = 1; H.tras = .35; const q = Math.hypot(x, z) || 1; H.n.x += x / q * sila; H.n.z += z / q * sila; zv.hraj('zasah', .8); ef.iskry(H.p.x, H.p.y + 1.1, H.p.z, 16, [1, .5, .15], 4, .05, .6); if (H.zas <= 0) koniec(false); return true;
}
function utok(dolne) {
  if (stav.rezim !== 'hra') return; if (dolne) { if (H.cd2 > 0) return; H.cd2 = 2.4; H.odlozeny = .12; H.dv2 = .55; H.y = H.yaw; } else { if (H.cd1 > 0) return; H.cd1 = .65; H.dv1 = .38; H.y = H.yaw; vybuch(false); }
}
function vybuch(dolne) {
  const c = Math.cos(H.yaw), s = -Math.sin(H.yaw), x = H.p.x + c * .7, z = H.p.z + s * .7, y = H.p.y + (dolne ? .6 : 1.45); zv.hraj(dolne ? 'vybuchdole' : 'vybuchhore', .9); H.tras = Math.max(H.tras, dolne ? .4 : .16);
  const b = g.blik[dolne ? 1 : 0]; b.position.set(x + c, y, z + s); b.intensity = dolne ? 110 : 60; if (dolne) { ef.vlna(H.p.x, H.p.y + .15, H.p.z, 6.2, 0xffb45a, .5); ef.vlna(H.p.x, H.p.y + .7, H.p.z, 4.6, 0x9fd8ff, .4); ef.iskry(x, y, z, 70, [1, .55, .2], 8, .07, .8); ef.iskry(x, y, z, 40, [.6, .8, 1], 7, .06, .9); ef.jedlo(x, y, z, H.yaw, 4, 7); } else { for (let i = 1; i < 9; i++) ef.iskry(x + c * i, y, z + s * i, 7, i % 2 ? [1, .6, .25] : [.6, .8, 1], 2.4, .06, .5, .2); ef.jedlo(x, y, z, H.yaw, 2, 13); }
  for (const h of hl) { if (h.st > 2) continue; const dx = h.p.x - H.p.x, dz = h.p.z - H.p.z, d = Math.hypot(dx, dz), a = dx * c + dz * s, l = Math.abs(-dx * s + dz * c); if (Math.abs(h.p.y - H.p.y) > 2.6) continue; if (dolne ? d < 6.2 : (a > -.4 && a < 9.8 && l < 1.9)) trafen(h, dolne ? 2 : 1, dolne ? dx : c, dolne ? dz : s, dolne ? 17 : 10.5); }
  if (H.akt === 1) blesky();
}
function trafen(h, d, x, z, sila) {
  h.z -= d; const q = Math.hypot(x, z) || 1; h.v.set(x / q * sila * .62, 5.2, z / q * sila * .62); if (h.z <= 0) porazeny(h); else { h.st = 2; h.c = 1; } if (Math.random() < .7) bublina(h, rnd(AU), 1.8); zv.hraj('au', cl(1 - h.p.distanceTo(H.p) / 25, 0, .7));
}
function porazeny(h, odid) { h.st = 3; h.c = odid ? 4.5 : 3.2; h.odid = odid; h.fl = 0; h.spi = 0; H.odohnani++; }
function uhyb() {
  if (H.cd3 > 0 || stav.rezim !== 'hra') return; H.cd3 = 1.1; H.nez = Math.max(H.nez, .4); const m = smerVstupu(), x = m ? m.x : Math.cos(H.y), z = m ? m.z : -Math.sin(H.y); H.n.x += x * 16.5; H.n.z += z * 16.5; zv.hraj('uhyb', .7); ef.iskry(H.p.x, H.p.y + .3, H.p.z, 14, [.8, .9, 1], 3, .04, .5);
}
function skok() { if (!H.zem && H.vzd > .12 || stav.rezim !== 'hra') return; H.v.y = H.akt === 3 ? 10.6 : 7.6; H.zem = false; H.vzd = 1; zv.hraj('skok', .6); }
function smerVstupu() { const k = vstup.k, f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0); if (!f && !r) return null; const c = Math.cos(H.yaw), s = -Math.sin(H.yaw), n = Math.hypot(f, r); return { x: (c * f - s * r) / n, z: (s * f + c * r) / n }; }
function krokHraca(dt) {
  for (const k of ['cd1', 'cd2', 'cd3', 'nez', 'sklz', 'dv1', 'dv2']) H[k] = Math.max(0, H[k] - dt); if (H.odlozeny > 0 && (H.odlozeny -= dt) <= 0) vybuch(true);
  const m = smerVstupu(), v = 6.2, k = H.sklz > 0 ? 1.2 : H.zem ? 14 : 5; const tx = m ? m.x * v : 0, tz = m ? m.z * v : 0, a = 1 - Math.exp(-k * dt); H.v.x += (tx - H.v.x) * a; H.v.z += (tz - H.v.z) * a; const f = Math.exp(-(H.zem ? 6.5 : 3.5) * dt); H.n.x *= f; H.n.z *= f;
  if (m) H.y += uhol(Math.atan2(-m.z, m.x) - H.y) * (1 - Math.exp(-11 * dt)); const G = 9.8 * (H.akt === 3 ? (H.v.y > 0 ? 1.15 : .42) : 1.65); H.v.y -= G * dt;
  const n = Math.max(1, Math.ceil(Math.hypot(H.v.x + H.n.x, H.v.z + H.n.z, H.v.y) * dt / .3)); let pod = 0; for (let i = 0; i < n; i++) { H.p.x += (H.v.x + H.n.x) * dt / n; H.p.z += (H.v.z + H.n.z) * dt / n; H.p.y += H.v.y * dt / n; pod = sv.podlaha(H.p, .46); sv.ulica(H.p, .5, H.i); if (H.p.y <= pod && H.v.y <= 0) { if (H.v.y < -6) { H.tras = Math.max(H.tras, .1); H.stl = .16; } H.p.y = pod; H.v.y = 0; H.zem = true; } }
  if (H.p.y > pod + .06) { H.vzd = (H.vzd || 0) + dt; if (H.vzd > .05) H.zem = false; } else H.vzd = 0;
  H.i = sv.najdi(H.p, H.i); H.s = sv.sNa(H.p, H.i); const r = Math.hypot(H.v.x, H.v.z); H.kr = (H.kr || 0) + r * dt * 2.1; H.stl = Math.max(0, (H.stl || 0) - dt); const w = H.zem ? Math.min(1, r / 6) : 0;
  H.o.position.copy(H.p); H.o.rotation.y = H.y; H.telo.rotation.set(Math.sin(H.kr) * .07 * w, 0, -.09 * w + (H.zem ? 0 : cl(H.v.y * .012, -.12, .12))); H.telo.position.y = Math.abs(Math.sin(H.kr)) * .07 * w; const q = 1 - H.stl * .9; H.telo.scale.set(1 + (1 - q) * .5, q, 1 + (1 - q) * .5);
  const dv = (d, t, T, u) => { const z = t > 0 ? Math.sin(Math.min(1, (T - t) / T * 1.6) * Math.PI / 1.6 * .8 + .0) : 0; d.rotation.y += ((t > 0 ? u * Math.min(1, (T - t) / .09) : 0) - d.rotation.y) * (1 - Math.exp(-(t > 0 ? 40 : 12) * dt)); }; dv(H.d1, H.dv1, .38, 2.18); dv(H.d2, H.dv2, .55, 2.27);
  H.o.visible = !(H.nez > 0 && H.zasah > .02 && Math.floor(stav.cas * 14) % 2) || H.arm < 0; H.zasah = Math.max(0, H.zasah - dt * 1.6); $('zasah').style.opacity = H.zasah * .5;
}

// ---------- hladosi ----------
const tmp = new V3();
function krokLudi(dt) {
  const ak = []; for (const h of hl) { h.dist = h.p.distanceTo(H.p); if (h.st === 1) ak.push(h); } ak.sort((a, b) => a.dist - b.dist); ak.forEach((h, i) => { h.por = i; }); const dohl = KVALITY[g.kv].dohlad * .55;
  for (const h of hl) {
    if (h.st === 4) continue; h.cdh -= dt; h.bt -= dt; h.fl = Math.max(0, h.fl - dt); h.spi = Math.max(0, h.spi - dt); h.kr = 0; const o = h.q.o, daleko = h.dist > dohl && h.st === 0; o.visible = !daleko; if (daleko) continue;
    let rez = 'stoj', vx = 0, vz = 0, rych = 0; const dx = H.p.x - h.p.x, dz = H.p.z - h.p.z, d = Math.hypot(dx, dz) || 1;
    if (h.st === 0) { if (h.dist < 19 && Math.abs(sv.T[h.i0][0] - H.s) < 26) { h.st = 1; h.c = 0; if (stav.cas > poslHl) { poslHl = stav.cas + 1.6; bublina(h, rnd(UTOK)); } } }
    else if (h.st === 1) {
      h.c += dt; if (h.dist > 42) { h.st = 0; }
      const plocho = H.akt === 2 && h.dist < 26, klana = H.akt === 5 && d < 6.2, spi = h.spi > 0; let cx = H.p.x, cz = H.p.z, cd = d;
      if (H.akt === 7) { let n = 1e9; for (const k of H.kopie) { const e = Math.hypot(k.p.x - h.p.x, k.p.z - h.p.z); if (e < n) { n = e; cx = k.p.x; cz = k.p.z; cd = e; } } }
      else if (h.por >= NARAZ && d < 9) { const a = Math.atan2(-dz, -dx) + (h.d.i % 2 ? .5 : -.5), r = 4.3 + .45 * (h.d.i % 5); cx = H.p.x + Math.cos(a) * r; cz = H.p.z + Math.sin(a) * r; cd = Math.hypot(cx - h.p.x, cz - h.p.z); }
      else if (d > 7) { const s = sv.sNa(h.p, h.i0), e = H.s - s; if (Math.abs(e) > 8) { sv.bod(s + Math.sign(e) * 7, (h.d.i % 5 - 2) * .7).toArray().forEach((q, i) => { if (i === 0) cx = q; if (i === 2) cz = q; }); cd = 5; } }
      if (plocho) { h.fl = .3; rez = 'spi'; if (d < 1.85 && Math.hypot(H.v.x, H.v.z) > 1.2 && h.c > .6) { h.v.set(-dx / d * 9, 7, -dz / d * 9); porazeny(h); zv.hraj('au', .6); } }
      else if (spi) rez = 'spi'; else if (klana) { rez = 'poklona'; rych = 1.3; vx = -dx / d; vz = -dz / d; }
      else { const hr = H.akt !== 7 && d < 1.35 && Math.abs(h.p.y - H.p.y) < 1.4 && h.por < NARAZ; if (cd > (h.por >= NARAZ ? .5 : 1.05)) { const e = Math.hypot(cx - h.p.x, cz - h.p.z) || 1; vx = (cx - h.p.x) / e; vz = (cz - h.p.z) / e; rych = h.t.v * (h.por >= NARAZ && d < 9 ? .75 : 1); rez = 'beh'; } if (hr) { rez = 'hryz'; if (h.cdh <= 0) hryz(h, dx / d, dz / d); } }
      if (H.akt === 6 && d < 2.3) { trafen(h, 1, -dx, -dz, 10); ef.iskry(h.p.x, h.p.y + 1, h.p.z, 14, [.6, .85, 1], 4, .05, .5); }
      if (h.st === 1 && h.bt < -7 && stav.cas > poslHl && h.dist < 14 && !plocho && !spi) { poslHl = stav.cas + 1.6; bublina(h, rnd(UTOK)); }
    } else if (h.st === 2) { rez = 'omraceny'; h.c -= dt; if (h.c <= 0) { h.st = 1; h.c = 0; } }
    else if (h.st === 3) { h.c -= dt; rez = h.odid || h.zem ? 'beh' : 'let'; if (h.zem) { rych = h.odid ? 3 : 7.5; vx = -dx / d; vz = -dz / d; } if (h.c < .5) o.scale.setScalar(h.vk * Math.max(.02, h.c / .5)); if (h.c <= 0) { h.st = 4; o.visible = false; h.bt = 0; ef.iskry(h.p.x, h.p.y + .8, h.p.z, 14, [.8, .9, 1], 2.5, .05, .6); continue; } }
    // odstup od ostatnych
    if (h.st === 1) for (const e of ak) if (e !== h) { const x = h.p.x - e.p.x, z = h.p.z - e.p.z, q = x * x + z * z; if (q < .8 && q > 1e-5) { const w = Math.sqrt(q); vx += x / w * (.9 - w) * 1.6; vz += z / w * (.9 - w) * 1.6; if (!rych) rych = 1.5; } }
    if (h.zem !== false || h.st !== 3) { const a = 1 - Math.exp(-(h.zem && h.st !== 2 ? 9 : 1.5) * dt); h.v.x += (vx * rych - h.v.x) * a; h.v.z += (vz * rych - h.v.z) * a; }
    h.v.y -= 16 * dt; h.p.x += h.v.x * dt; h.p.y += h.v.y * dt; h.p.z += h.v.z * dt; const pod = sv.podlaha(h.p, .34, .5); if (sv.naraz && rych > 1 && h.zem && h.st === 1 && Math.random() < dt * 2.2) h.v.y = 6.2; h.i0 = sv.najdi(h.p, h.i0); sv.ulica(h.p, .4, h.i0); h.zem = h.p.y <= pod + .02; if (h.p.y <= pod) { h.p.y = pod; if (h.v.y < 0) h.v.y = 0; } if (pod < -1 && h.st === 1 && h.zem && Math.random() < dt * 2) h.v.y = 9.5;
    const hv = Math.hypot(h.v.x, h.v.z); if (rez === 'beh' || rez === 'let') { if (hv > .4) h.y += uhol(Math.atan2(-h.v.z, h.v.x) - h.y) * (1 - Math.exp(-9 * dt)); } else if (h.st === 1) h.y += uhol(Math.atan2(-dz, dx) - h.y) * (1 - Math.exp(-8 * dt));
    o.position.copy(h.p); o.rotation.y = h.y + Math.PI / 2; if (h.st < 3) { const z = h.fl > 0 ? .07 : 1; o.scale.y += (h.vk * z - o.scale.y) * (1 - Math.exp(-12 * dt)); o.scale.x = o.scale.z = h.vk * (1 + .45 * (1 - o.scale.y / h.vk)); } if (h.dist < 30 || h.st) h.q.hyb(dt, rez, hv);
  }
  for (const f of fig) { const d = f.dist = f.p.distanceTo(H.p); f.q.o.visible = d < dohl; if (d > dohl) continue; f.bt = (f.bt || 0) - dt; f.t -= dt; const bl = d < f.d.Dosah / 100; if (bl && f.t <= 0) { bublina(f, f.d.Hlasky[f.k++ % f.d.Hlasky.length], 3.6); f.t = 5.2; } if (f.d.Otaca !== false) { const c = bl ? Math.atan2(H.p.x - f.p.x, H.p.z - f.p.z) : f.y0; f.q.o.rotation.y += uhol(c - f.q.o.rotation.y) * (1 - Math.exp(-4 * dt)); } if (d < 32) f.q.hyb(dt, f.bt > 0 ? 'rec' : 'stoj'); }
}
function hryz(h, x, z) { h.cdh = 1.5; if (zran(h.t.d, x, z, h.t.s)) { if (stav.cas > poslHl - .8) { bublina(h, rnd(HRYZ), 1.4); } } }

// ---------- nastrahy a zber ----------
function vZone(d, hx, hz) { const x = H.p.x - d.p[0], z = H.p.z - d.p[2], c = Math.cos(d.y), s = Math.sin(d.y); return Math.abs(x * c - z * s) < hx && Math.abs(x * s + z * c) < hz; }
function spat(d) { if (H.nez > .9 && H.pad) return; H.zas = Math.max(0, H.zas - d); H.zasah = 1; zv.hraj('zasah', .8); if (H.zas <= 0) { koniec(false); return; } const c = H.chk; if (c) skoc(c.p, c.y); else skoc(new V3(82.68, 0, -203.34), 173.08 * Math.PI / 180); sprava('Hops! Späť na oddychové miesto.'); }
function krokPasci(dt) {
  for (const p of pasce) {
    const d = p.d;
    if (p.typ === 'jazda') {
      p.t += dt; if (p.t > 0) { p.x += p.sm * p.rych * dt; if (p.x > p.dl || p.x < 0) { p.x = cl(p.x, 0, p.dl); p.sm *= -1; p.t = -d.Pauza; } } const c = Math.cos(d.y), s = Math.sin(d.y), x = d.p[0] + c * p.x, z = d.p[2] - s * p.x; p.o.position.set(x, d.p[1], z); p.cd -= dt; p.zv -= dt;
      const X = H.p.x - x, Z = H.p.z - z, u = X * c - Z * s, w = X * s + Z * c, hx = d.Rozmer[0] / 100 + .4, hz = d.Rozmer[1] / 100 + .4; if (d.Zvonec && p.zv <= 0 && p.t > 0 && Math.hypot(X, Z) < 22) { p.zv = 3; zv.hraj('zvonec', .5); }
      if (Math.abs(u) < hx && Math.abs(w) < hz && H.p.y < d.Rozmer[2] / 50) { const m = Math.sign(w) || 1; H.p.x += s * m * (hz - Math.abs(w)); H.p.z += c * m * (hz - Math.abs(w)); if (p.cd <= 0 && p.t > 0) { p.cd = 1.2; zran(d.Skoda, s * m + c * p.sm * .5, c * m - s * p.sm * .5, d.Sila / 100); } }
    } else if (p.typ === 'cencul') {
      p.t += dt; const e = Math.hypot(H.p.x - d.p[0], H.p.z - d.p[2]); if (p.st === 0) { p.k.visible = e < 25; if (e < 6.2) { p.st = 1; p.t = 0; } } else if (p.st === 1) { p.o.rotation.z = Math.sin(p.t * 60) * .06; if (p.t > .55) { p.st = 2; p.t = 0; } } else if (p.st === 2) { const y = p.h - 9 * p.t * p.t; p.o.position.y = Math.max(.1, y); if (y <= .1) { p.st = 3; p.t = 0; p.o.visible = p.k.visible = false; ef.iskry(d.p[0], .3, d.p[2], 30, [.6, .85, 1], 4.5, .06, .7); zv.hraj('zasah', cl(.7 - e / 30, 0, .6), 1.5); if (e < 1.5 && H.p.y < 2.5) zran(10, H.p.x - d.p[0], H.p.z - d.p[2], 5); } } else if (p.t > 3.5) { p.st = 0; p.o.position.y = p.h; p.o.rotation.z = 0; p.o.visible = true; }
    } else if (p.typ === 'lad') { if (H.zem && H.p.y < .3 && H.sklz <= 0 && vZone(d, 1.6, 1.2)) { H.sklz = .9; const r = Math.hypot(H.v.x, H.v.z); if (r > 1) { H.v.x *= 1.25; H.v.z *= 1.25; } zv.hraj('uhyb', .4, .7); } }
    else if (p.typ === 'kanal') { if (H.p.y < .12 && H.zem && Math.hypot(H.p.x - d.p[0], H.p.z - d.p[2]) < .5) spat(d.Skoda); }
    else if (H.p.y < -1.6 && vZone(d, 2, 9)) spat(d.Skoda);
  }
  for (const v of veci) {
    const e = Math.hypot(H.p.x - v.p.x, H.p.z - v.p.z); if (v.typ === 'oddych') { if (e < 4 && H.chk?.v !== v && (!H.chk || H.s > H.chk.s)) { H.zas = Math.min(100, H.zas + 25); H.chk = { v, p: v.p.clone().setY(0), y: sv.smer(H.s), zas: H.zas, s: H.s }; sprava('Oddych! Postup je uložený, zásoby +25.'); zv.hraj('checkpoint', .8); ef.iskry(v.p.x, 1.5, v.p.z, 50, [1, .7, .3], 6, .06, 1.1); } continue; }
    if (v.typ === 'ciel') { if (H.s > 792 || e < 3.4) koniec(true); continue; } if (!v.je) continue; if (e < 30) { v.o.rotation.y += dt * 1.6; v.o.position.y = v.p.y + v.h + Math.sin(stav.cas * 2.4) * .08; }
    if (e < 1.45 && Math.abs(H.p.y - v.p.y) < 1.8) { v.je = false; v.o.visible = false; zv.hraj('zber', .8); ef.iskry(v.p.x, v.p.y + 1, v.p.z, 26, v.typ === 'taska' ? [.3, 1, .4] : [.4, .7, 1], 4, .05, .8); if (v.typ === 'taska') { H.zas = Math.min(100, H.zas + 20); sprava('Nákup! Zásoby +20.'); } else zober(v.d.Id); }
  }
}

// ---------- schopnosti ----------
function zober(id) {
  if (!H.zas1) H.zas1 = id; else if (!H.zas2) H.zas2 = id; else H.zas2 = id; const z = $('zober'); z.querySelector('img').src = 'ikony/' + id + '.webp'; z.querySelector('strong').textContent = S[id - 1].nazov; z.querySelector('p').textContent = S[id - 1].veta; z.style.display = 'flex'; clearTimeout(zobT); zobT = setTimeout(() => { z.style.display = 'none'; }, 6000); if (novinyPrve) { novinyPrve = false; stav.spom = .15; stav.spomT = .35; } sloty();
}
function sloty() { for (const i of [1, 2]) { const id = H['zas' + i], e = $('slot' + i); e.style.display = id ? 'flex' : 'none'; if (id) { e.querySelector('img').src = 'ikony/' + id + '.webp'; if (i === 1) { e.querySelector('strong').textContent = S[id - 1].nazov; e.querySelector('p').textContent = S[id - 1].prinos; } else e.querySelector('span').textContent = 'Q: ' + S[id - 1].nazov; } } }
function pouzi() {
  if (stav.rezim !== 'hra' || !H.zas1) return; if (H.akt) { sprava('Jedna schopnosť ešte beží. Ďalšiu spusti, keď skončí.'); return; } const id = H.zas1;
  H.zas1 = H.zas2; H.zas2 = 0; H.akt = id; H.akc = S[id - 1].trvanie; H.akp = 0; H.aks = 0; $('zober').style.display = 'none'; sloty(); zv.hraj('vyhra', .5, 1.4); H.tras = .2; ef.vlna(H.p.x, H.p.y + .2, H.p.z, 7, 0xf6d03a, .7);
  const t = $('titulok'); t.children[0].textContent = S[id - 1].titulok; t.children[1].textContent = S[id - 1].prinos; t.classList.add('vidno'); $('sprava').classList.remove('vidno'); $('oprava').classList.remove('vidno'); clearTimeout(titT); titT = setTimeout(() => t.classList.remove('vidno'), 2600); $('bezi').querySelector('span').textContent = S[id - 1].prinos;
  if (id === 1) blesky(); if (id === 3) { H.v.y = 9; H.zem = false; H.vzd = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; oblak(H.p.x + Math.cos(a) * 3, H.p.y + 1, H.p.z + Math.sin(a) * 3, 1.6); } } if (id === 4) for (const h of H.holuby) { h.o.visible = true; h.t = .3; h.ciel = null; } if (id === 7) H.kopie.forEach((k) => { k.o.visible = true; k.p.copy(H.p); });
}
function oblak(x, y, z, r) { const o = H.obl.reduce((a, b) => a.t < b.t ? a : b); o.t = 4.6; o.p.set(x, y, z); o.r = r; o.o.visible = true; }
function blesky() { const a = new V3(H.p.x, H.p.y + 2.5, H.p.z), k = hl.filter((h) => h.st < 3 && h.dist < 19).sort((p, q) => p.dist - q.dist).slice(0, 3); for (const h of k) { ef.blesk(a, new V3(h.p.x, h.p.y + 1.2, h.p.z)); if (h.st === 0) h.st = 1; trafen(h, 1, h.p.x - H.p.x, h.p.z - H.p.z, 9); } if (!k.length) for (let i = 0; i < 3; i++) { const u = Math.random() * 6.28; ef.blesk(a, new V3(H.p.x + Math.cos(u) * 5, .2, H.p.z + Math.sin(u) * 5)); } if (k.length) { zv.hraj('vybuchhore', .5, 1.8); g.blik[0].position.copy(a); g.blik[0].intensity = 70; } }
function konSch(ticho) {
  const id = H.akt; H.akt = 0; H.akc = 0; if (id === 7) for (const k of H.kopie) { k.o.visible = false; if (!ticho) { ef.vlna(k.p.x, k.p.y + .3, k.p.z, 3.3, 0xffb45a, .5); ef.iskry(k.p.x, k.p.y + 1, k.p.z, 34, [1, .55, .2], 7, .06, .8); for (const h of hl) if (h.st && h.st < 3 && Math.hypot(h.p.x - k.p.x, h.p.z - k.p.z) < 3.3) trafen(h, 2, h.p.x - k.p.x, h.p.z - k.p.z, 12); } } if (id === 7 && !ticho) zv.hraj('vybuchdole', .9); for (const h of H.holuby) h.o.visible = false; if (ticho) for (const o of H.obl) { o.t = 0; o.o.visible = false; }
  if (id && !ticho) { const e = $('oprava'); e.textContent = S[id - 1].oprava; e.classList.add('vidno'); clearTimeout(oprT); oprT = setTimeout(() => e.classList.remove('vidno'), 3500); }
}
function krokSch(dt) {
  if (H.akt) {
    H.akc -= dt; H.akp += dt; H.aks += dt; const T = S[H.akt - 1].trvanie;
    if (H.akt === 1 && H.akp >= 2) { H.akp = 0; blesky(); } if (H.akt === 3 && H.akp > .16) { H.akp = 0; if (Math.hypot(H.v.x, H.v.z) > 1 || !H.zem) oblak(H.p.x + Math.random() - .5, H.p.y + .5, H.p.z + Math.random() - .5, .8); }
    if (H.akt === 4) H.holuby.forEach((q, i) => { q.t -= dt; const o = q.o.position; if (!q.ciel) { const a = stav.cas * 2.4 + i * 2.1; tmp.set(H.p.x + Math.cos(a) * 1.7, H.p.y + 2.7 + Math.sin(a * 2) * .2, H.p.z + Math.sin(a) * 1.7); if (q.t <= 0 && H.akp > .8) { const h = hl.filter((h) => h.st && h.st < 3 && h.dist < 15 && !H.holuby.some((z) => z.ciel === h)).sort((a, b) => a.dist - b.dist)[0]; if (h) { q.ciel = h; H.akp = 0; } } } else { tmp.set(q.ciel.p.x, q.ciel.p.y + 1.7, q.ciel.p.z); if (o.distanceTo(tmp) < .8) { if (q.ciel.st < 3) { vidlicka(q.ciel, false); bublina(q.ciel, 'Moja vidlička!', 2); porazeny(q.ciel, true); zv.hraj('zber', .6, 1.5); ef.iskry(tmp.x, tmp.y, tmp.z, 14, [.9, .9, 1], 3, .05, .5); } q.ciel = null; q.t = .5; } } const w = tmp.clone().sub(o), l = w.length(); if (l > 14) o.copy(tmp); else if (l > .01) o.addScaledVector(w, Math.min(1, dt * (q.ciel ? 12 : 9) / Math.max(1, l))); q.o.rotation.y = Math.atan2(-w.z, w.x); q.o.position.y += Math.sin(stav.cas * 16 + i) * .015; });
    if (H.akt === 7) H.kopie.forEach((k, i) => { const a = stav.cas * 1.08 + i * 1.2566, r = Math.min(4.3, H.aks * 5); k.p.set(H.p.x + Math.cos(a) * r, H.p.y, H.p.z + Math.sin(a) * r); sv.ulica(k.p, .5, H.i); k.o.position.set(k.p.x, k.p.y + Math.abs(Math.sin(stav.cas * 9 + i)) * .12, k.p.z); k.o.rotation.y = -a - 1.57; });
    if (H.akc <= 0) konSch(false); else { $('bezi').querySelector('.pruh i').style.transform = `scaleX(${H.akc / T})`; $('bezi').querySelector('small').textContent = Math.ceil(H.akc) + ' s'; }
  }
  for (const o of H.obl) if (o.t > 0) { o.t -= dt; const k = Math.min(1, (4.6 - o.t) * 4, o.t * 1.5); o.o.position.copy(o.p); o.o.position.y += (4.6 - o.t) * .06; o.o.scale.setScalar(Math.max(.01, o.r * k)); if (o.t <= 0) o.o.visible = false; else for (const h of hl) if (h.st === 1 && Math.hypot(h.p.x - o.p.x, h.p.z - o.p.z) < 3.4) { if (h.spi <= 0) bublina(h, 'Chrrr...', 2); h.spi = 4; } }
  $('bezi').style.display = H.akt ? 'flex' : 'none'; const c = $('vyzva'), u = H.zas1 && !H.akt && $('zober').style.display !== 'flex'; c.style.display = u ? 'flex' : 'none'; if (u) c.querySelector('em').textContent = S[H.zas1 - 1].prinos;
  for (const k in H.cap) H.cap[k].visible = +k === H.akt || (+k === 0 && !H.cap[H.akt]); H.cap[0].visible = !H.akt || !H.cap[H.akt]; H.stit.visible = H.akt === 6; if (H.akt === 6) H.stit.scale.setScalar(1 + Math.sin(stav.cas * 5) * .03);
  const f = [0, 0x5aa8ff, 0xffa040, 0xff80d0, 0xc0d0ff, 0x50ff80, 0xa0e0ff, 0xffc040][H.akt]; g.aura.intensity = f ? 9 : 0; if (f) { g.aura.color.set(f); g.aura.position.set(H.p.x, H.p.y + 2.3, H.p.z); }
}

// ---------- kamera ----------
const oko = new V3(), cielK = new V3(), kb = new V3();
function kamera(dt) {
  cielK.set(H.p.x, H.p.y + 1.55, H.p.z); const cp = Math.cos(H.pitch), dx = -Math.cos(H.yaw) * cp, dz = Math.sin(H.yaw) * cp, dy = -Math.sin(H.pitch); let a = 5.4; for (let r = .8; r <= 5.4; r += .3) { kb.set(cielK.x + dx * r, 0, cielK.z + dz * r); if (sv.ulica(kb, .35, H.i, false) > .02) { a = Math.max(.9, r - .3); break; } }
  H.arm += (a - H.arm) * (1 - Math.exp(-(a < H.arm ? 22 : 4) * dt)); const zd = cl(3.6 - H.arm, 0, 2.3); oko.set(cielK.x + dx * H.arm, Math.max(.35 + Math.min(0, H.p.y), cielK.y + .5 + dy * H.arm + zd), cielK.z + dz * H.arm); H.tras = Math.max(0, H.tras - dt); const t = H.tras * .22; g.k.position.set(oko.x + (Math.random() - .5) * t, oko.y + (Math.random() - .5) * t, oko.z + (Math.random() - .5) * t);
  cielK.y += .35; g.k.lookAt(cielK.x - dx * 2.2, cielK.y - dy * 2.2 - zd * .15, cielK.z - dz * 2.2); H.o.visible = H.o.visible && H.arm + zd > 1.3;
}
function kameraMenu() { const t = performance.now() / 1000; g.k.position.set(76.4, 1.6 + Math.sin(t * .3) * .08, -201.5); const a = .3 + Math.sin(t * .12) * .05; g.k.lookAt(76.4 + Math.cos(a) * 10, 1.35, -201.5 - Math.sin(a) * 10); }

// ---------- obrazovky ----------
const KLAVESY = [['W A S D alebo šípky', 'pohyb'], ['Myš', 'pohľad'], ['Medzerník', 'skok'], ['Shift', 'úhyb v smere pohybu'], ['Ľavé tlačidlo', 'horné dvere, výbuch do diaľky'], ['Pravé tlačidlo', 'dolné dvere, silný výbuch dookola'], ['E', 'použiť schopnosť z novín'], ['Q', 'vymeniť poradie schopností'], ['Esc alebo P', 'pauza']];
const fmt = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function okno(html, stred, siroka) { const o = $('okno'); o.innerHTML = `<div class="karta${siroka ? ' siroka' : ''}">${html}</div>`; o.className = stred ? 'stred' : ''; o.style.display = 'flex'; o.scrollTop = 0; o.querySelector('button')?.focus({ preventScroll: true }); }
const na = (o) => { for (const k in o) { const e = document.querySelector(`[data-a="${k}"]`); if (e) e.onclick = o[k]; } }, tl = (a, t, c = '') => `<button data-a="${a}" class="${c}">${t}</button>`;
function menu() {
  stav.rezim = 'menu'; $('hud').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); okno(`<h1>Chladnička na úteku</h1><p>Je Štedrý deň a celé Staré Mesto by ťa rado zjedlo. Dobehni k zásuvke na trhoch!</p>${tl('hraj', 'Hrať', 'h')}${tl('sch', 'Schopnosti', 'o')}${tl('ovl', 'Ovládanie')}${tl('nas', 'Nastavenia')}${tl('zdr', 'O hre a zdroje', 'z')}`);
  na({ hraj: start, sch: () => strSchop(menu), ovl: () => strOvl(menu), nas: () => strNast(menu), zdr: () => strZdroje(menu) }); H.akt = 0; for (const k in H.cap) H.cap[k].visible = +k === 0; H.stit.visible = false; for (const q of [...H.holuby, ...H.kopie, ...H.obl]) q.o.visible = false; $('zasah').style.opacity = 0; H.telo.rotation.set(0, 0, 0); H.d1.rotation.y = H.d2.rotation.y = 0; H.o.visible = true; skoc(new V3(82.4, 0, -203.4), 2.75); H.o.position.copy(H.p); H.o.rotation.y = Math.PI + .55; g.blik.forEach((b) => { b.intensity = 0; });
}
async function start() { zv.start(); novaHra(); zamkni(); }
function zamkni() { try { const p = $('platno').requestPointerLock?.(); p?.catch?.(() => { }); } catch { } }
function hraj() { stav.rezim = 'hra'; $('okno').style.display = 'none'; $('hud').hidden = false; sloty(); vstup.k.clear(); document.activeElement?.blur?.(); }
function pauza() { if (stav.rezim !== 'hra') return; stav.rezim = 'pauza'; vstup.k.clear(); if (document.pointerLockElement) document.exitPointerLock(); okno(`<h1>Pauza</h1><p>Kapor počká. Hladoši tiež, výnimočne.</p>${tl('dalej', 'Pokračovať', 'h')}${tl('chk', 'Od oddychového miesta')}${tl('sch', 'Schopnosti', 'o')}${tl('nas', 'Nastavenia')}${tl('menu', 'Hlavné menu', 'z')}`, true); na({ dalej: () => { hraj(); zamkni(); }, chk: () => { odCheckpointu(); zamkni(); }, sch: () => strSchop(() => { stav.rezim = 'hra'; pauza(); }), nas: () => strNast(() => { stav.rezim = 'hra'; pauza(); }), menu }); }
function koniec(vyhra) {
  if (stav.rezim !== 'hra') return; stav.rezim = vyhra ? 'vyhra' : 'prehra'; vstup.k.clear(); zv.hraj(vyhra ? 'vyhra' : 'prehra', .9); if (document.pointerLockElement) document.exitPointerLock(); $('zober').style.display = 'none'; const c = `<div class="cisla"><div><b>${fmt(stav.cas)}</b>čas</div><div><b>${Math.round(H.zas)}</b>zásoby</div><div><b>${H.odohnani}</b>odohnaných</div></div>`; let r = '';
  if (vyhra) { const n = +pam.daj('rekord', 1e9); if (stav.cas < n) { pam.uloz('rekord', stav.cas); r = '<p>Nový osobný rekord!</p>'; } else r = `<p>Tvoj rekord je ${fmt(n)}.</p>`; for (let i = 0; i < 6; i++) setTimeout(() => ef.iskry(H.p.x + Math.random() * 6 - 3, 3 + Math.random() * 2, H.p.z + Math.random() * 6 - 3, 60, rnd([[1, .6, .2], [1, .15, .1], [.2, 1, .3]]), 6, .07, 1.5), i * 350); okno(`<h1>Zapojená! Večera je zachránená</h1><p>Šalát ostal studený, kapor celý a hladoši hladní.</p>${c}${r}${tl('znova', 'Hrať znova', 'h')}${tl('menu', 'Hlavné menu')}`, true); }
  else { H.smrti++; okno(`<h1>Vyjedli ťa do poslednej oblátky</h1><p>Hladoši poďakovali a pýtajú si recept.</p>${c}${tl('chk', H.chk ? 'Od oddychového miesta' : 'Skúsiť znova', 'h')}${tl('znova', 'Od začiatku')}${tl('menu', 'Hlavné menu', 'z')}`, true); }
  na({ znova: start, menu, chk: () => { odCheckpointu(); zamkni(); } });
}
function strSchop(sp) { okno(`<h1>Schopnosti</h1><p>Zbieraj noviny. Každá schopnosť je paródia na hoax, preto na konci príde oprava.</p><div class="schop">${S.map((s, i) => `<img src="ikony/${i + 1}.webp" alt=""><div><b>${s.nazov} (${s.trvanie} s)</b><span>${s.veta}</span></div>`).join('')}</div>${tl('sp', 'Späť', 'h')}`, true, true); na({ sp }); }
function strOvl(sp) { okno(`<h1>Ovládanie</h1><dl>${KLAVESY.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${tl('sp', 'Späť', 'h')}`, true); na({ sp }); }
function strNast(sp) {
  okno(`<h1>Nastavenia</h1><p>Kvalita grafiky</p><div class="vyber">${KVALITY.map((k, i) => `<button data-a="k${i}" aria-pressed="${g.kv === i}">${k.n}</button>`).join('')}</div><label>Hudba <input type="range" id="rH" min="0" max="1" step=".05" value="${zv.hl.hudba}"></label><label>Zvuky <input type="range" id="rZ" min="0" max="1" step=".05" value="${zv.hl.zvuk}"></label><label>Citlivosť myši <input type="range" id="rM" min=".3" max="2.5" step=".1" value="${vstup.cit}"></label><label><input type="checkbox" id="rF" ${$('fps').hidden ? '' : 'checked'}> Ukázať snímky za sekundu</label>${tl('sp', 'Späť', 'h')}`, true);
  na({ sp, ...Object.fromEntries(KVALITY.map((k, i) => ['k' + i, () => { g.kvalita(i); pam.uloz('kvalita', i); strNast(sp); }])) }); $('rH').oninput = (e) => { zv.hl.hudba = +e.target.value; zv.hlas(); pam.uloz('hudba', e.target.value); }; $('rZ').oninput = (e) => { zv.hl.zvuk = +e.target.value; zv.hlas(); pam.uloz('zvuk', e.target.value); }; $('rM').oninput = (e) => { vstup.cit = +e.target.value; pam.uloz('mys', e.target.value); }; $('rF').onchange = (e) => { $('fps').hidden = !e.target.checked; };
}
function strZdroje(sp) { okno(`<h1>O hre a zdroje</h1><p>Pôdorys ulíc a domov: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">prispievatelia OpenStreetMap</a>, licencia ODbL 1.0.</p><p>Textúry a obloha: Poly Haven, licencia CC0.</p><p>Vykresľovanie: three.js, licencia MIT.</p><p>Mesto, chladnička, postavičky a ich pohyby vznikli pre túto hru v Blenderi a v kóde.</p><p>Podniky, postavičky a ich hlášky sú vymyslené. Správy v novinách sú paródia, neverte im ani slovo.</p>${tl('sp', 'Späť', 'h')}`, true); na({ sp }); }

// ---------- vstup ----------
function napojVstup() {
  vstup.cit = +pam.daj('mys', 1); addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (stav.rezim === 'hra') { if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; vstup.k.add(e.code); if (e.code === 'Space') skok(); else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') uhyb(); else if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') pouzi(); else if (e.code === 'KeyQ') { if (H.zas2) { [H.zas1, H.zas2] = [H.zas2, H.zas1]; sloty(); } } else if (e.code === 'KeyP' || e.code === 'Escape') pauza(); } else if (stav.rezim === 'pauza' && e.code === 'KeyP' && !e.repeat) { hraj(); zamkni(); } });
  addEventListener('keyup', (e) => vstup.k.delete(e.code)); addEventListener('blur', () => { vstup.k.clear(); pauza(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pauza(); }); addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('pointerlockchange', () => { const z = !!document.pointerLockElement; if (!z && vstup.zamok) pauza(); vstup.zamok = z; });
  addEventListener('mousemove', (e) => { if (stav.rezim !== 'hra') return; const k = .0023 * vstup.cit, mx = cl(e.movementX, -300, 300), my = cl(e.movementY, -300, 300); H.yaw = uhol(H.yaw - mx * k); H.pitch = cl(H.pitch - my * k, -1.15, .5); });
  addEventListener('mousedown', (e) => { if (stav.rezim !== 'hra') return; if (!vstup.zamok) zamkni(); utok(e.button === 2); });
}

// ---------- slucka ----------
let pos = 0, vidT = 0, fpsN = 0, fpsT = 0, hudT = 0;
function hud(dt) {
  if ((hudT -= dt) <= 0) { hudT = .1; $('zasN').textContent = Math.round(H.zas); $('zasP').style.transform = `scaleX(${H.zas / 100})`; $('zasP').style.background = H.zas < 30 ? '#ff6b5a' : ''; $('cesP').style.transform = `scaleX(${cl(H.s / 792, 0, 1)})`; $('cas').textContent = fmt(stav.cas); const u = ULICE.find((q) => H.s < q[0])[1]; if ($('ulica').textContent !== u) $('ulica').textContent = u; $('cd1').style.transform = `scaleX(${1 - H.cd1 / .65})`; $('cd2').style.transform = `scaleX(${1 - H.cd2 / 2.4})`; $('cd3').style.transform = `scaleX(${1 - H.cd3 / 1.1})`; }
}
function snimka(t) {
  requestAnimationFrame(snimka); const rdt = Math.min(.25, (t - pos) / 1000 || .016); pos = t; let dt = Math.min(.05, rdt); if (stav.spomT > 0) { stav.spomT -= rdt; dt *= stav.spom; } U.cas.value += dt; fpsN++; if (t - fpsT > 500) { stav.fps = Math.round(fpsN * 1000 / (t - fpsT)); $('fps').textContent = `${stav.fps} fps, rozlíšenie ${Math.round(g.mierka * 100)} %`; fpsN = 0; fpsT = t; }
  if (stav.rezim === 'hra') { stav.cas += dt; krokHraca(dt); krokLudi(dt); krokPasci(dt); krokSch(dt); hud(dt); }
  if (stav.rezim === 'hra' || stav.rezim === 'vyhra' || stav.rezim === 'prehra') { ef.krok(dt); kamera(dt); for (const b of g.blik) b.intensity *= Math.exp(-9 * dt); } else if (stav.rezim === 'menu') kameraMenu();
  if (stav.rezim !== 'pauza') kresliBubliny(); for (const t of sv.tab ||= sv.vid.filter((v) => v.tab)) t.o.layers.set(t.tab.some((q) => Math.hypot(q[0] - g.k.position.x, q[1] - g.k.position.y, q[2] - g.k.position.z) < 2.2) ? 1 : 0); if ((vidT -= rdt) <= 0) { vidT = .3; sv.viditelnost(g.k.position, KVALITY[g.kv].dohlad); }
  g.kresli(stav.rezim === 'menu' ? tmp.set(82, 0, -203) : H.p); if (stav.rezim === 'hra') g.prisposob(rdt);
}

// ---------- nacitanie ----------
async function hlavne() {
  const nt = $('nacText'), VELK = 24.5e6; let n = 0; const pr = (k) => { n += k; $('nacP').style.transform = `scaleX(${Math.min(.96, n / VELK)})`; }; $('nacP').style.transform = 'scaleX(0)';
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) { nt.textContent = 'Hra potrebuje klávesnicu a myš. Otvor tento odkaz na počítači v prehliadači Chrome, Edge alebo Firefox.'; $('nacP').parentNode.hidden = true; return; }
  if (!window.DecompressionStream) { nt.textContent = 'Tento prehliadač je na hru príliš starý. Aktualizuj ho alebo skús Chrome, Edge či Firefox.'; return; }
  try { g = new Grafika($('platno')); } catch { nt.textContent = 'Prehliadač nevie spustiť 3D grafiku (WebGL 2). Zapni v nastaveniach hardvérovú akceleráciu a skús to znova.'; return; }
  try {
    L = await (await stiahni('data/level.json', pr)).text().then(JSON.parse); sv = new Svet(g); zv.hl.hudba = +pam.daj('hudba', .5); zv.hl.zvuk = +pam.daj('zvuk', .8); await Promise.all([sv.nacitaj(L, pr), zv.nacitaj((u) => stiahni(u, pr))]);
    nt.textContent = 'Zapaľujem svetielka'; await new Promise((r) => setTimeout(r, 30)); ef = new Efekty(sv); postavHraca(); postavLudi(); postavVeci(); for (const h of hl) obnov(h); g.sneh();
    const e = g.r.getContext().getExtension('WEBGL_debug_renderer_info'), gpu = e ? g.r.getContext().getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; stav.gpu = gpu; const o = +pam.daj('kvalita', -1); g.kvalita(o >= 0 ? o : /SwiftShader|Basic Render|llvmpipe/i.test(gpu) ? 0 : /Intel|Radeon\(TM\) Graphics|Mali|Adreno/i.test(gpu) ? 0 : 2);
    napojVstup(); menu(); kameraMenu(); sv.viditelnost(g.k.position, 1e4); await g.r.compileAsync(g.s, g.k); $('nacP').style.transform = 'scaleX(1)'; $('nacitanie').remove(); requestAnimationFrame(snimka);
  } catch (e) { console.error(e); nt.textContent = 'Hru sa nepodarilo načítať. Skontroluj pripojenie a obnov stránku.'; }
}
window.CHL = { H, stav, hl, fig, pasce, veci, get sv() { return sv; }, get g() { return g; } }; // na skusanie
hlavne();
