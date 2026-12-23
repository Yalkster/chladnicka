// Zvuky: Web Audio, spusti sa az po prvom kliknuti
const MENA = ['au', 'checkpoint', 'hudba', 'prehra', 'skok', 'uhyb', 'vybuchdole', 'vybuchhore', 'vyhra', 'zasah', 'zber', 'zvonec'];
export class Zvuk {
  constructor() { this.b = {}; this.hl = { zvuk: .8, hudba: .5 }; }
  async nacitaj(stiahni) { this.sur = {}; await Promise.all(MENA.map(async (m) => { this.sur[m] = await (await stiahni('zvuky/' + m + '.mp3')).arrayBuffer(); })); }
  async start() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.gz = c.createGain(); this.gh = c.createGain(); this.gz.connect(c.destination); this.gh.connect(c.destination); this.hlas();
    await Promise.all(MENA.map(async (m) => { this.b[m] = await c.decodeAudioData(this.sur[m]); })); this.sur = null;
    const h = c.createBufferSource(); h.buffer = this.b.hudba; h.loop = true; h.connect(this.gh); h.start();
  }
  hlas() { if (this.c) { this.gz.gain.value = this.hl.zvuk; this.gh.gain.value = this.hl.hudba * .55; } }
  hraj(m, v = 1, r = 1) { if (!this.c || !this.b[m] || v < .02) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = this.b[m]; s.playbackRate.value = r * (.95 + Math.random() * .1); g.gain.value = v; s.connect(g); g.connect(this.gz); s.start(); }
}
