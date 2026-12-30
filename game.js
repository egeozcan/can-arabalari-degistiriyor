/* Çılgın Araba Atölyesi — 4 yaş için araba oyunu
 * Arabanın her şeyini değiştir, yola çık, komik şeyler yaşa, bitiş çizgisine ulaş, tekrar oyna!
 */
'use strict';

// ============================================================ temel
const W = 1280, H = 720, TAU = Math.PI * 2;
const cv = document.getElementById('game');
let ctx = cv.getContext('2d'); // let: drawThing küçük resimlerini başka bir tuvale çizerken değişir
let DPR = 1, SC = 1, OX = 0, OY = 0;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(innerWidth * DPR);
  cv.height = Math.round(innerHeight * DPR);
  cv.style.width = innerWidth + 'px';
  cv.style.height = innerHeight + 'px';
  SC = Math.min(innerWidth / W, innerHeight / H);
  OX = (innerWidth - W * SC) / 2;
  OY = (innerHeight - H * SC) / 2;
}
addEventListener('resize', resize);
resize();

const FONT = '"Baloo 2","Comic Sans MS","Chalkboard SE","Trebuchet MS",sans-serif';
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif';
const OUT = '#292440';
const GLASS = '#bfe8ff';

const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = randi(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - (1 - t) * (1 - t);
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function hexToRgb(h) {
  h = h.replace('#', '');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(h, amt) {
  const [r, g, b] = hexToRgb(h);
  const f = v => Math.round(clamp(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt, 0, 255));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function lum(h) { const [r, g, b] = hexToRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }

function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}
function circ(x, y, r, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) ctx.stroke();
}
function ell(x, y, rx, ry, rot, fill, stroke) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) ctx.stroke();
}
// Resimli kitap boyunca aynı ışık yönü, yuvarlak kenarlar ve parıltılar.
function fade(y0, y1, ...cols) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  return g;
}
function glow(x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00');
  circ(x, y, r, g);
}
function box(x, y, w, h, r, fill, stroke, lw = 3) {
  ctx.beginPath(); rr(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
// Yalnızca sabit SVG yolları. Aynı küçük resim her karede yeniden ayrıştırılmasın.
const paths = new Map();
function ink(d, fill, stroke = OUT, lw = 4) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  const path = paths.get(d);
  if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(path); }
}
function glint(x, y, size, color = '#fff') {
  ctx.save(); ctx.translate(x, y); ctx.scale(size, size);
  ink('M0 -1.2 Q.12 -.1 1 0 Q.12 .1 0 1.2 Q-.12 -.1 -1 0 Q-.12 -.1 0 -1.2', color, null);
  ctx.restore();
}
function starPath(x, y, r, ri, n = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? ri : r, a = rot + (i * Math.PI) / n;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
}
function heartPath(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.5, y + s * 0.0, x - s * 0.9, y - s * 1.2, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.9, y - s * 1.2, x + s * 1.5, y + s * 0.0, x, y + s * 0.9);
  ctx.closePath();
}
function text(str, x, y, size, fill, opts = {}) {
  ctx.font = `${opts.weight || 800} ${size}px ${opts.font || FONT}`;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = 'middle';
  if (opts.stroke) {
    ctx.lineWidth = opts.lw || size * 0.16; ctx.strokeStyle = opts.stroke; ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}
function emoji(str, x, y, size) {
  ctx.font = `${size}px ${EMOJI}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000';
  ctx.fillText(str, x, y + size * 0.06);
}

// ============================================================ ses
const Snd = {
  ac: null, master: null, music: null, nbuf: null, muted: false, buses: [],
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ac = new AC();
      this.master = this.ac.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(this.ac.destination);
      this.music = this.ac.createGain();
      this.music.gain.value = 0.55;
      this.music.connect(this.master);
      // müziğe ve şarkıya hafif oda yankısı (sentez sesler daha sıcak duyulsun)
      try {
        const sr = this.ac.sampleRate, n = Math.floor(sr * 1.6), ir = this.ac.createBuffer(2, n, sr);
        for (let ch = 0; ch < 2; ch++) { const d2 = ir.getChannelData(ch); for (let i = 0; i < n; i++) d2[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
        const cv2 = this.ac.createConvolver(); cv2.buffer = ir;
        this.verb = this.ac.createGain(); this.verb.gain.value = 0.2;
        this.verb.connect(cv2); cv2.connect(this.master); this.music.connect(this.verb);
      } catch (e) { this.verb = null; }
      const len = this.ac.sampleRate * 2;
      this.nbuf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const d = this.nbuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ac = null; }
  },
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.8;
    if (m) Voice.stop();
  },
  tone(f, dur, o = {}) {
    const ac = this.ac; if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const osc = ac.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    const g = ac.createGain();
    const v = o.vol == null ? 0.2 : o.vol;
    const att = o.attack || 0.01;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + att);
    if (o.hold) g.gain.setValueAtTime(v, t0 + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (o.filter) {
      const fl = ac.createBiquadFilter();
      fl.type = o.ftype || 'lowpass'; fl.frequency.value = o.filter; fl.Q.value = o.q || 1;
      osc.connect(fl); node = fl;
    }
    node.connect(g); g.connect(o.dest || this.master);
    if (o.vib) {
      const l = ac.createOscillator(); l.frequency.value = o.vib[0];
      const lg = ac.createGain(); lg.gain.value = o.vib[1];
      l.connect(lg); lg.connect(osc.frequency); l.start(t0); l.stop(t0 + dur + 0.05);
    }
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  },
  noise(dur, o = {}) {
    const ac = this.ac; if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const src = ac.createBufferSource(); src.buffer = this.nbuf;
    const fl = ac.createBiquadFilter(); fl.type = o.ftype || 'lowpass';
    fl.frequency.setValueAtTime(o.freq || 1000, t0); fl.Q.value = o.q || 1;
    if (o.slide) fl.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    const g = ac.createGain(); const v = o.vol || 0.3;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(fl); fl.connect(g); g.connect(o.dest || this.master);
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
  },
  // ---- korna sesleri
  horn(i) {
    switch (i) {
      case 0: // düt düt
        this.tone(523, 0.16, { type: 'square', vol: 0.11, filter: 2500 });
        this.tone(659, 0.16, { type: 'square', vol: 0.07, filter: 2500 });
        this.tone(440, 0.24, { type: 'square', vol: 0.11, filter: 2500, delay: 0.2 });
        this.tone(554, 0.24, { type: 'square', vol: 0.07, filter: 2500, delay: 0.2 });
        break;
      case 1: this.quack(0); this.quack(0.2); break;
      case 2: this.moo(); break;
      case 3: this.fart(); break;
      case 4: this.tone(160, 0.6, { type: 'sine', vol: 0.3, slide: 620, vib: [16, 50] }); break;
      case 5:
        for (let k = 0; k < 2; k++) {
          this.tone(700, 0.3, { type: 'triangle', vol: 0.16, slide: 1000, delay: k * 0.6 });
          this.tone(1000, 0.3, { type: 'triangle', vol: 0.16, slide: 700, delay: k * 0.6 + 0.3 });
        }
        break;
      case 6:
        for (let k = 0; k < 4; k++) this.tone(2400, 0.08, { type: 'sine', vol: 0.14, slide: 3400, delay: k * 0.11 });
        break;
      case 7: // miyav
        this.tone(520, 0.22, { type: 'sawtooth', vol: 0.12, slide: 820, filter: 1800, ftype: 'bandpass', q: 2 });
        this.tone(820, 0.4, { type: 'sawtooth', vol: 0.12, slide: 430, filter: 1800, ftype: 'bandpass', q: 2, delay: 0.2 });
        break;
      case 8: // hav hav
        for (let k = 0; k < 2; k++) {
          this.tone(340, 0.13, { type: 'square', vol: 0.12, slide: 170, filter: 1200, delay: k * 0.22 });
          this.noise(0.1, { freq: 900, ftype: 'bandpass', vol: 0.2, delay: k * 0.22 });
        }
        break;
      case 9: // tren düdüğü
        [392, 494, 587].forEach(f => this.tone(f, 1.0, { type: 'triangle', vol: 0.09, hold: true, attack: 0.05, vib: [5, 4] }));
        this.noise(1.0, { freq: 2500, ftype: 'bandpass', vol: 0.06 });
        break;
      case 10: // kükreme
        this.noise(1.0, { freq: 500, slide: 150, vol: 0.55, attack: 0.08 });
        this.tone(110, 1.0, { type: 'sawtooth', vol: 0.15, slide: 70, filter: 500, vib: [22, 18], hold: true, attack: 0.08 });
        break;
      case 11: // ding dong
        this.tone(880, 0.7, { type: 'sine', vol: 0.22 }); this.tone(1760, 0.4, { type: 'sine', vol: 0.05 });
        this.tone(698, 0.9, { type: 'sine', vol: 0.22, delay: 0.38 }); this.tone(1396, 0.5, { type: 'sine', vol: 0.05, delay: 0.38 });
        break;
      case 12: // melodi
        [523, 659, 784, 659, 1046].forEach((f, k) => this.tone(f, k === 4 ? 0.35 : 0.12, { type: 'square', vol: 0.08, filter: 3000, delay: k * 0.11 }));
        break;
    }
  },
  // hayvan sesi: testere dalga (ses telleri) → paralel bant geçiren filtreler (ağız/burun) → zarf.
  // f: [[an (0..1), Hz]] perde eğrisi · fo: [[Hz, Q, kazanç]] formantlar · fm: [[an, kat]] formantların açılıp kapanması
  // vib: [Hz, sapma] · trem: [Hz, derinlik] (meleme titreşimi) · rasp: hırıltı gürültüsü
  animal(o) {
    const ac = this.ac; if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0), dur = o.dur, end = t0 + dur;
    const src = ac.createOscillator(); src.type = o.type || 'sawtooth';
    src.frequency.setValueAtTime(o.f[0][1], t0);
    for (const [u, hz] of o.f.slice(1)) src.frequency.linearRampToValueAtTime(hz, t0 + u * dur);
    const lfos = [];
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(src.frequency); lfos.push(l); }
    const env = ac.createGain(), v = o.vol || 0.2, att = o.att || 0.03;
    env.gain.setValueAtTime(0.0001, t0); env.gain.exponentialRampToValueAtTime(v, t0 + att);
    env.gain.setValueAtTime(v, Math.max(t0 + att, end - (o.rel || 0.12))); env.gain.exponentialRampToValueAtTime(0.0001, end);
    let tail = env;
    if (o.trem) {
      const tg = ac.createGain(); tg.gain.value = 1 - o.trem[1] / 2;
      const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.trem[0]; lg.gain.value = o.trem[1] / 2; l.connect(lg); lg.connect(tg.gain); lfos.push(l);
      env.connect(tg); tail = tg;
    }
    tail.connect(o.dest || this.master);
    for (const [hz, q, amp] of o.fo) {
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
      bp.frequency.setValueAtTime(hz * (o.fm ? o.fm[0][1] : 1), t0);
      if (o.fm) for (const [u, k] of o.fm.slice(1)) bp.frequency.linearRampToValueAtTime(hz * k, t0 + u * dur);
      const g = ac.createGain(); g.gain.value = amp * Math.sqrt(q);
      src.connect(bp); bp.connect(g); g.connect(env);
    }
    if (o.rasp) this.noise(dur, { freq: o.rasp, ftype: 'bandpass', q: 2, vol: o.vol * 0.6, delay: o.delay || 0, attack: att, dest: o.dest });
    src.start(t0); src.stop(end + 0.05);
    for (const l of lfos) { l.start(t0); l.stop(end + 0.05); }
  },
  quack(d = 0) {
    this.animal({ delay: d, dur: 0.2, vol: 0.22, att: 0.01, rel: 0.08, f: [[0, 440], [0.25, 400], [1, 250]], vib: [55, 30],
      fo: [[1050, 5, 1], [1900, 7, 0.8], [3100, 9, 0.35]], fm: [[0, 1.15], [1, 0.8]], rasp: 1800 });
  },
  moo() {
    this.animal({ dur: 1.15, vol: 0.26, att: 0.09, rel: 0.3, f: [[0, 118], [0.2, 140], [0.7, 128], [1, 96]], vib: [5, 3],
      fo: [[330, 5, 1], [760, 7, 0.55], [2300, 10, 0.12]], fm: [[0, 0.55], [0.3, 1.1], [1, 0.75]] });
  },
  fart(d = 0, v = 1) {
    this.tone(95, 0.55, { type: 'sawtooth', vol: 0.22 * v, slide: 55, filter: 500, vib: [30, 35], hold: true, delay: d });
    this.noise(0.5, { freq: 350, vol: 0.25 * v, delay: d });
  },
  cluck() { // gıt gıt gıt, gıdaaak!
    for (let k = 0; k < 3; k++) this.animal({ delay: k * 0.13, dur: 0.08, vol: 0.18, att: 0.005, rel: 0.04, f: [[0, 620 + k * 30], [1, 520]], fo: [[950, 5, 1], [1800, 7, 0.6]] });
    this.animal({ delay: 0.42, dur: 0.38, vol: 0.2, att: 0.01, rel: 0.12, f: [[0, 560], [0.25, 1050], [1, 820]], vib: [9, 20], fo: [[900, 5, 1], [1700, 7, 0.7], [2900, 9, 0.25]], fm: [[0, 0.8], [0.3, 1.2], [1, 1]] });
  },
  oink() {
    for (let k = 0; k < 2; k++) this.animal({ delay: k * 0.24, dur: 0.22, vol: 0.24, att: 0.02, rel: 0.08, f: [[0, 150], [0.35, 210], [1, 130]], vib: [38, 30],
      fo: [[520, 6, 1], [1150, 7, 0.6], [2400, 9, 0.15]], fm: [[0, 0.7], [0.4, 1.15], [1, 0.8]], rasp: 600 });
  },
  baa() {
    this.animal({ dur: 0.85, vol: 0.22, att: 0.04, rel: 0.2, f: [[0, 380], [0.12, 450], [1, 390]], trem: [7.5, 0.85], vib: [7.5, 12],
      fo: [[650, 5, 1], [1450, 7, 0.7], [2700, 9, 0.25]], fm: [[0, 0.6], [0.15, 1], [1, 0.95]] });
  },
  pop() { this.tone(500, 0.09, { type: 'sine', vol: 0.25, slide: 1300 }); },
  click() { this.tone(900, 0.05, { type: 'triangle', vol: 0.15, slide: 1400 }); },
  ding() {
    this.tone(1318, 0.18, { type: 'triangle', vol: 0.13 });
    this.tone(1976, 0.28, { type: 'triangle', vol: 0.1, delay: 0.07 });
  },
  poof() {
    this.noise(0.45, { freq: 2500, slide: 300, ftype: 'bandpass', vol: 0.35 });
    [880, 1109, 1318, 1760].forEach((f, i) => this.tone(f, 0.18, { type: 'triangle', vol: 0.08, delay: 0.05 + i * 0.06 }));
  },
  magic() {
    [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.09, delay: i * 0.06 }));
    this.noise(0.8, { freq: 4000, slide: 800, ftype: 'bandpass', vol: 0.2 });
  },
  splash() { this.noise(0.4, { freq: 1200, slide: 300, vol: 0.45 }); this.tone(300, 0.2, { vol: 0.1, slide: 900 }); },
  squelch() { this.noise(0.35, { freq: 500, slide: 150, vol: 0.5 }); this.tone(140, 0.3, { type: 'sawtooth', vol: 0.12, slide: 60, filter: 400 }); },
  whee() { this.tone(300, 0.8, { type: 'sine', vol: 0.18, slide: 1400, vib: [7, 30] }); },
  wiu() { this.tone(1100, 0.8, { type: 'triangle', vol: 0.15, slide: 220, vib: [9, 80] }); },
  boing() { this.tone(150, 0.45, { type: 'sine', vol: 0.3, slide: 520, vib: [14, 40] }); },
  thud() { this.tone(120, 0.18, { type: 'sine', vol: 0.3, slide: 50 }); this.noise(0.15, { freq: 400, vol: 0.2 }); },
  whoosh() { this.noise(0.5, { freq: 600, slide: 3000, ftype: 'bandpass', vol: 0.3 }); },
  swish() { this.noise(0.18, { freq: 1500, slide: 3500, ftype: 'bandpass', vol: 0.18 }); },
  bubble() { this.tone(rand(500, 900), 0.08, { vol: 0.1, slide: rand(1200, 1800) }); },
  beep(hi) { this.tone(hi ? 880 : 440, hi ? 0.5 : 0.22, { type: 'square', vol: 0.1, filter: 3000 }); },
  fanfare(dest) {
    const n = [523, 659, 784, 1046];
    n.forEach((f, i) => this.tone(f, 0.2, { type: 'square', vol: 0.08, filter: 3000, delay: i * 0.13, dest }));
    [1046, 1318, 1568].forEach(f => this.tone(f, 0.9, { type: 'triangle', vol: 0.09, delay: 0.55, hold: true, dest }));
    [523, 659, 784].forEach(f => this.tone(f, 0.9, { type: 'square', vol: 0.04, filter: 2000, delay: 0.55, hold: true, dest }));
  },
  // sahneye ait uzun sesler (doğum günü şarkısı gibi) için ayrı kanal; sahneden çıkınca cutBuses() hepsini susturur
  bus() {
    if (!this.ac) return undefined;
    const g = this.ac.createGain(); g.connect(this.master); if (this.verb) g.connect(this.verb);
    this.buses.push(g);
    return g;
  },
  cutBuses() {
    for (const g of this.buses) {
      try { g.gain.setTargetAtTime(0, this.ac.currentTime, 0.03); } catch (e) { /* */ }
      setTimeout(() => g.disconnect(), 250);
    }
    this.buses = [];
  },
  // fn'in çaldığı her şey (ör. çocuğun kendi kornası) mağarada üç kez yankılanır
  echo(fn) {
    const ac = this.ac, out = this.master;
    if (!ac) { fn(); return; }
    const g = ac.createGain(), all = [g];
    g.connect(out);
    for (const [d, v] of [[0.38, 0.45], [0.76, 0.25], [1.14, 0.12]]) {
      const dl = ac.createDelay(2), dg = ac.createGain();
      dl.delayTime.value = d; dg.gain.value = v;
      g.connect(dl); dl.connect(dg); dg.connect(out); all.push(dl, dg);
    }
    this.master = g;
    try { fn(); } finally { this.master = out; setTimeout(() => { for (const n of all) n.disconnect(); }, 4000); }
  },
  // ---- macera sesleri
  chitter() { // hırsızın kıkırdaması
    for (let k = 0; k < 6; k++) this.animal({ delay: k * 0.075, dur: 0.06, vol: 0.16, att: 0.005, rel: 0.03, f: [[0, 900 + (k % 3) * 170], [1, 640 + (k % 2) * 120]], fo: [[1500, 5, 1], [2800, 7, 0.6]] });
  },
  raspberry() { // "pırrrt" diye dil çıkarma
    this.tone(150, 0.6, { type: 'sawtooth', vol: 0.16, slide: 95, filter: 900, vib: [26, 45], hold: true });
    this.noise(0.6, { freq: 700, slide: 420, ftype: 'bandpass', q: 1.5, vol: 0.22 });
  },
  snore() {
    this.noise(0.9, { freq: 260, slide: 420, ftype: 'bandpass', q: 3, vol: 0.4, attack: 0.5 });
    this.tone(62, 0.85, { type: 'sawtooth', vol: 0.13, slide: 78, filter: 260, vib: [24, 9], attack: 0.4 });
    this.tone(520, 0.8, { vol: 0.05, slide: 300, delay: 1.05, attack: 0.1, vib: [6, 8] });
  },
  yawn() {
    this.animal({ dur: 1.8, vol: 0.24, att: 0.35, rel: 0.7, f: [[0, 150], [0.3, 235], [0.65, 190], [1, 90]], vib: [4, 4], fo: [[420, 4, 1], [820, 6, 0.6], [2200, 9, 0.12]], fm: [[0, 0.5], [0.4, 1.4], [1, 0.6]] });
    this.noise(1.7, { freq: 500, slide: 1100, ftype: 'bandpass', vol: 0.12, attack: 0.6 });
  },
  sneeze() { // HAPŞUUU!
    this.noise(0.5, { freq: 3500, slide: 500, vol: 0.6, attack: 0.02 });
    this.noise(1.1, { freq: 900, slide: 200, ftype: 'bandpass', vol: 0.4, delay: 0.08, attack: 0.05 });
    this.animal({ dur: 0.7, vol: 0.28, att: 0.01, rel: 0.4, f: [[0, 330], [0.15, 240], [1, 110]], fo: [[600, 4, 1], [1300, 6, 0.6]], fm: [[0, 1.3], [1, 0.6]], rasp: 1200 });
  },
  squeak() { this.tone(1500, 0.09, { type: 'triangle', vol: 0.14, slide: 2300 }); this.tone(2100, 0.12, { type: 'triangle', vol: 0.12, slide: 1300, delay: 0.09 }); },
  tada() {
    [523, 659, 784].forEach(f => this.tone(f, 0.13, { type: 'square', vol: 0.05, filter: 3000 }));
    [659, 784, 1046, 1318].forEach(f => this.tone(f, 0.7, { type: 'triangle', vol: 0.08, delay: 0.16, hold: true }));
    this.noise(0.6, { freq: 7000, ftype: 'highpass', vol: 0.08, delay: 0.16 });
  },
  crunch() { for (let k = 0; k < 4; k++) this.noise(0.07, { freq: 1700 - k * 200, ftype: 'bandpass', q: 1.2, vol: 0.4, delay: k * 0.11 }); },
  yum() { this.animal({ dur: 0.5, vol: 0.2, att: 0.06, rel: 0.2, f: [[0, 260], [0.45, 340], [1, 230]], vib: [6, 5], fo: [[340, 5, 1], [900, 8, 0.2]] }); }, // "hımm"
  pour() { // koyu krema dökülür
    this.noise(0.8, { freq: 420, slide: 900, vol: 0.28, attack: 0.08 });
    for (let k = 0; k < 6; k++) this.tone(rand(190, 300), 0.11, { vol: 0.14, slide: rand(420, 640), delay: 0.04 + k * 0.12 });
  },
  // ---- parti sesleri
  hop() { this.tone(420, 0.12, { type: 'sine', vol: 0.2, slide: 980 }); this.pop(); },
  clap() {
    this.noise(0.06, { freq: 2500, ftype: 'highpass', vol: 0.45 });
    this.noise(0.05, { freq: 2500, ftype: 'highpass', vol: 0.35, delay: 0.03 });
  },
  skid() {
    this.noise(0.5, { freq: 1800, slide: 600, ftype: 'bandpass', q: 3, vol: 0.35 });
    this.tone(300, 0.5, { type: 'triangle', vol: 0.1, slide: 150 });
  },
  blow() { this.noise(0.7, { freq: 1200, slide: 300, vol: 0.4, attack: 0.15 }); },
  // "İyi ki doğdun" melodisi; süreyi (sn) nota tablosundan hesaplayıp döndürür (ses kapalıyken de doğru)
  birthday(dest) {
    const B = 0.24; // vuruş
    let at = 0;
    for (const [n, d] of BDAY) {
      const f = 523.25 * 2 ** (n / 12);
      this.tone(f, d * B * 0.95, { type: 'triangle', vol: 0.1, delay: at, hold: true, dest, vib: d >= 2 ? [5.5, 6] : undefined });
      this.tone(f * 2, Math.min(0.5, d * B * 1.4), { type: 'sine', vol: 0.045, delay: at, dest }); // çan (zil) katmanı
      at += d * B;
    }
    // bas ve akorlar: ilk "do"dan sonra her 3 vuruşta bir (vals: bas — akor — akor)
    const CH = { 0: [0, 4, 7], 7: [7, 11, 14], 5: [5, 9, 12] };
    [0, 7, 7, 0, 0, 5, 0, 7, 0].forEach((r, i) => {
      const t0 = B + i * 3 * B;
      this.tone(130.81 * 2 ** (r / 12), B * 1.6, { type: 'triangle', vol: 0.12, delay: t0, dest });
      for (const k of [1, 2]) for (const c of CH[r]) this.tone(261.63 * 2 ** (c / 12), B * 0.7, { type: 'triangle', vol: 0.022, filter: 2500, delay: t0 + k * B, dest });
    });
    return at + 0.25;
  },
  // melodinin t. saniyesinde çalan nota (çocuk şarkıya aynı perdeden katılsın)
  birthdayAt(t) { let at = 0; for (const [n, d] of BDAY) if ((at += d * 0.24) > t) return n; return 0; },
};
// "İyi ki doğdun": [do'ya göre yarım ses, vuruş]
const BDAY = [[-5, 0.75], [-5, 0.25], [-3, 1], [-5, 1], [0, 1], [-1, 2],
  [-5, 0.75], [-5, 0.25], [-3, 1], [-5, 1], [2, 1], [0, 2],
  [-5, 0.75], [-5, 0.25], [7, 1], [4, 1], [0, 1], [-1, 1], [-3, 2],
  [5, 0.75], [5, 0.25], [4, 1], [0, 1], [2, 1], [0, 3]];

const HORN_TXT = ['DÜT DÜT!', 'VAK VAK!', 'MÖÖÖ!', 'PIRT!', 'BOİİNG!', 'DİYU DİYU!', 'CİK CİK!', 'MİYAV!', 'HAV HAV!', 'TUUUT!', 'GRAAAV!', 'DİNG DONG!', 'DÜRÜDÜ!'];

// ---- müzik: her parça A + B bölümü (64 adım = 8 ölçü), bas, yumuşak davul, zil katmanı; yarışta manzaraya göre değişir
// mel: C5'e göre yarım ses (null = sus) · roots: her ölçünün akor kökü · drums: 'k' kick, 'h' hi-hat, 's' trampet (adım deseni, 8'lik)
// bell: melodiyi bir oktav üstte çan sesiyle katla · jingle: kızak zilleri (karlı yol) · live: her adımda Orkestra'ya da sorulur
const MEL_DRIVE = [0, 4, 7, 12, 7, 4, 0, 4, 5, 9, 12, 9, 5, 9, 12, null,
  7, 11, 14, 11, 7, null, 2, null, 4, 7, 12, 7, 4, null, 0, null,
  12, null, 11, 12, 14, 12, 11, 9, 7, null, 9, 11, 12, null, 7, null,
  5, 7, 9, 12, 9, 7, 5, 4, 2, 4, 5, 7, null, 7, 12, null];
const TRACKS = {
  garage: { bpm: 104, wave: 'triangle', vol: 0.06, bell: 0.025, roots: [0, 5, 7, 0, 5, 0, 7, 0], drums: 'k.h.s.h.',
    mel: [0, null, 4, null, 7, null, 4, null, 9, null, 7, null, 4, null, null, null,
      5, null, 9, null, 12, null, 9, null, 7, null, 4, null, 2, null, null, null,
      9, null, 7, null, 5, null, 4, null, 2, null, 4, null, 5, null, 7, null,
      9, null, 12, null, 11, null, 9, null, 7, null, null, null, 4, null, null, null] },
  drive: { bpm: 148, wave: 'triangle', vol: 0.06, bell: 0.03, roots: [0, 5, 7, 0, 5, 0, 7, 0], drums: 'k.h.s.hk',
    mel: MEL_DRIVE },
  drive_aksam: { bpm: 136, wave: 'triangle', vol: 0.06, bell: 0.035, roots: [9, 5, 7, 0, 5, 0, 7, 0], drums: 'k.h.s.h.',
    mel: MEL_DRIVE },
  drive_gece: { bpm: 118, wave: 'sine', vol: 0.07, bell: 0.04, roots: [0, 9, 5, 7, 5, 0, 7, 0], drums: '..h...h.',
    mel: MEL_DRIVE.map((n, i) => (i % 2 ? null : n)) },
  drive_kar: { bpm: 140, wave: 'triangle', vol: 0.06, bell: 0.04, jingle: true, roots: [0, 5, 7, 0, 5, 0, 7, 0], drums: 'k.h.s.h.',
    mel: MEL_DRIVE },
  party: { bpm: 128, wave: 'triangle', vol: 0.05, bell: 0.03, roots: [0, 7, 5, 7, 0, 5, 7, 0], drums: 'k.hsk.hs',
    mel: [0, null, 4, 7, 12, null, 7, null, 11, null, 7, 4, 7, null, null, null,
      9, null, 5, 9, 12, null, 9, null, 7, 11, 14, null, 12, null, null, null,
      12, null, 9, null, 7, 9, 12, null, 14, null, 12, null, 9, null, 7, null,
      5, null, 9, 12, 11, null, 7, null, 12, null, null, null, null, null, null, null] },
  // partide bando: yalnız davul ve bas; ezgiyi çocuk söyler, çalgıları ve akoru Orkestra verir (live)
  bando: { bpm: 128, live: true, roots: [0, 5, 7, 0], drums: 'k.h.k.h.', mel: Array(16).fill(null) },
  // hırsız: parmak ucunda, la minör
  sinsi: { bpm: 92, wave: 'triangle', vol: 0.07, bell: 0.015, roots: [9, 5, 2, 4, 9, 5, 4, 9], drums: 'k..h..h.',
    mel: [9, null, null, 8, 9, null, 4, null, 5, null, null, 4, 5, null, 0, null,
      2, null, 4, null, 5, null, 4, 2, 4, null, 8, null, 4, null, null, null,
      9, null, null, 8, 9, null, 12, null, 9, null, null, 8, 9, null, 5, null,
      4, null, 2, null, -1, null, 2, null, -3, null, null, null, 9, null, null, null] },
  // devin karnında dans: her vuruşta davul
  disko: { bpm: 124, wave: 'square', vol: 0.03, bell: 0.035, roots: [0, 5, 7, 7, 0, 5, 7, 0], drums: 'khshkhsh',
    mel: [12, null, 12, 7, null, 9, null, 7, 5, null, 9, null, 12, null, 9, null,
      14, null, 14, 11, null, 12, null, 11, 7, null, 11, null, 14, null, null, null,
      12, null, 12, 7, null, 9, null, 7, 5, 9, 12, null, 9, 12, 17, null,
      14, null, 11, 14, null, 11, null, 7, 12, null, 7, null, 12, null, null, null] },
};
const Music = {
  cur: null, step: 0, next: 0,
  play(n) { if (!TRACKS[n]) n = 'drive'; if (this.cur === n) return; this.cur = n; this.step = 0; this.next = 0; },
  stop() { this.cur = null; },
  update() {
    const ac = Snd.ac; if (!ac || !this.cur || Snd.muted) return;
    // biri konuşurken müzik kısılır (konuşma anlaşılsın), bitince yavaşça geri gelir
    const duck = Voice.left() > 0 ? 0.22 : 0.55;
    if (duck !== this.duck) { this.duck = duck; Snd.music.gain.setTargetAtTime(duck, ac.currentTime, duck < 0.5 ? 0.08 : 0.4); }
    const tr = TRACKS[this.cur]; const sp = 60 / tr.bpm / 2, dest = Snd.music;
    if (this.next < ac.currentTime) this.next = ac.currentTime + 0.05;
    while (this.next < ac.currentTime + 0.25) {
      const i = this.step % tr.mel.length, n = tr.mel[i], d = this.next - ac.currentTime;
      if (n != null) {
        const f = 523.25 * 2 ** (n / 12);
        Snd.tone(f, sp * 1.7, { type: tr.wave, vol: tr.vol, delay: d, dest, filter: 3000 });
        if (tr.bell) Snd.tone(f * 2, 0.35, { type: 'sine', vol: tr.bell, delay: d, dest });
      }
      if (i % 4 === 0) {
        const bar = Math.floor(i / 8) % tr.roots.length;
        const r = (tr.live ? Orkestra.root : tr.roots[bar]) + (i % 8 === 4 ? 7 : 0);
        Snd.tone(130.81 * 2 ** (r / 12), sp * 3, { type: 'triangle', vol: 0.09, delay: d, dest });
      }
      const dr = tr.drums ? tr.drums[i % tr.drums.length] : '.';
      if (dr === 'k') { Snd.tone(150, 0.12, { type: 'sine', vol: 0.16, slide: 50, delay: d, dest }); }
      else if (dr === 'h') Snd.noise(0.04, { freq: 7000, ftype: 'highpass', vol: 0.035, delay: d, dest });
      else if (dr === 's') Snd.noise(0.09, { freq: 1800, ftype: 'bandpass', q: 0.8, vol: 0.06, delay: d, dest });
      if (tr.jingle) Snd.noise(0.07, { freq: 9000, ftype: 'bandpass', q: 4, vol: i % 2 ? 0.03 : 0.05, delay: d, dest });
      if (tr.live) Story.call(Orkestra, 'step', this.step, d, dest);
      this.next += sp; this.step++;
    }
  },
};

// ---- konuşma: önce tarayıcının Türkçe sesi, gerekirse voice/ kayıtları
const Voice = {
  last: 0, tok: 0, cache: {}, src: null, el: null, endAt: 0,
  synth: window.speechSynthesis, utterance: null, startTimer: null,
  // tools/gen-voice.mjs içindeki slug ile birebir aynı olmalı
  slug(t) {
    return t.toLocaleLowerCase('tr')
      .replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c])
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  },
  url(t) { return 'voice/' + this.slug(t) + '.mp3'; },
  // Web Audio için çözülmüş ses
  load(t) {
    const k = this.slug(t);
    if (!(k in this.cache)) {
      this.cache[k] = fetch(this.url(t))
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(b => new Promise((ok, no) => Snd.ac.decodeAudioData(b, ok, no)))
        .catch(e => { console.warn('ses yok:', t, e); return null; });
    }
    return this.cache[k];
  },
  stopSpeech() {
    if (!this.utterance) return;
    clearTimeout(this.startTimer);
    this.utterance = null;
    this.synth.cancel();
  },
  // kayıt/ses başlayana kadar tahmini süre (sn): kayıtlar ~1 sn + harf başına ~0.055 sn
  est(t) { return 1.0 + t.length * 0.055; },
  // şu anki cümlenin bitmesine kalan süre (sn); konuşma yoksa 0
  left() {
    const now = performance.now();
    if (this.utterance && now < this.endAt + 3000) return Math.max(0.1, (this.endAt - now) / 1000); // onend gelene kadar
    return Math.max(0, (this.endAt - now) / 1000);
  },
  stop() {
    this.tok++;
    this.endAt = 0;
    this.stopSpeech();
    if (this.src) { try { this.src.stop(); } catch (e) { /* */ } this.src = null; }
    if (this.el) { this.el.pause(); this.el = null; }
  },
  // who: konuşan arkadaş (yoksa cümleden bulunur; anlatıcıysa yok). Her arkadaşın kendi ses perdesi ve hızı var.
  say(t, force, who) {
    if (Snd.muted) return;
    const now = performance.now();
    if (!force && now - this.last < 900) return;
    this.last = now;
    this.stop();
    this.endAt = now + this.est(t) * 1000;
    const tok = this.tok;
    const k = who || (typeof SPEAKER_OF !== 'undefined' && SPEAKER_OF[t]);
    this.vt = (k && VOICE_OF[k]) || VOICE_OF.anlatici;
    if (!this.speak(t, tok)) this.playRecording(t, tok);
  },
  speak(t, tok) {
    if (!this.synth || !window.SpeechSynthesisUtterance) return false;
    const voices = this.synth.getVoices().filter(v => /^tr(?:-|_|$)/i.test(v.lang));
    const voice = voices.find(v => /female|kadın|yelda|seda|emel|filiz/i.test(v.name)) || voices[0];
    if (!voice) return false;

    const u = new SpeechSynthesisUtterance(t);
    const vt = this.vt || VOICE_OF.anlatici;
    u.voice = voice; u.lang = voice.lang; u.rate = vt.rate; u.pitch = vt.pitch;
    this.utterance = u;
    const fallback = () => {
      if (this.utterance !== u) return;
      this.stopSpeech();
      this.playRecording(t, tok);
    };
    u.onstart = () => { if (this.utterance === u) clearTimeout(this.startTimer); };
    u.onend = () => {
      if (this.utterance !== u) return;
      clearTimeout(this.startTimer);
      this.utterance = null;
      this.endAt = performance.now();
    };
    u.onerror = fallback;
    this.startTimer = setTimeout(fallback, 1500);
    try { this.synth.speak(u); } catch (e) { fallback(); }
    return true;
  },
  playRecording(t, tok) {
    if (tok !== this.tok || Snd.muted) return;
    if (!Snd.ac || location.protocol === 'file:') {
      // Dosyadan açınca fetch çalışmayabilir.
      const a = new Audio(this.url(t));
      a.preservesPitch = false; a.playbackRate = (this.vt || VOICE_OF.anlatici).play;
      this.el = a;
      this.endAt = performance.now() + this.est(t) * 1000;
      a.onloadedmetadata = () => { if (this.el === a && isFinite(a.duration)) this.endAt = performance.now() + a.duration * 1000; };
      a.onended = a.onerror = () => { if (this.el === a) this.endAt = performance.now(); };
      a.play().catch(() => {});
      return;
    }
    const now = performance.now();
    this.endAt = now + this.est(t) * 1000;
    this.load(t).then(buf => {
      if (tok !== this.tok) return;
      if (!buf || Snd.muted || performance.now() - now > 1500) { this.endAt = 0; return; }
      const s = Snd.ac.createBufferSource();
      s.buffer = buf; s.playbackRate.value = (this.vt || VOICE_OF.anlatici).play; s.connect(Snd.master); s.start();
      this.src = s;
      this.endAt = performance.now() + buf.duration / s.playbackRate.value * 1000;
      s.onended = () => { if (this.src === s) { this.src = null; this.endAt = 0; } };
    });
  },
};
// Ses listesi bazı tarayıcılarda ilk sorgudan sonra yüklenir.
Voice.synth?.getVoices();
const say = (t, f, who) => Voice.say(t, f, who);
// konuşanların sesi: pitch/rate tarayıcı sesi için, play kayıtların çalma hızı (perdeyi de değiştirir)
const VOICE_OF = {
  anlatici: { pitch: 1.35, rate: 1.05, play: 1 },
  inek: { pitch: 0.75, rate: 0.92, play: 0.86 }, // Benek: kalın, ağır
  ordek: { pitch: 1.85, rate: 1.15, play: 1.18 }, // Paytak: ince, hızlı
  tavuk: { pitch: 2, rate: 1.22, play: 1.24 }, // Gıdık: en ince, telaşlı
  domuz: { pitch: 1.55, rate: 1.0, play: 1.08 }, // Pembiş
  koyun: { pitch: 1.1, rate: 0.95, play: 0.95 }, // Pamuk: yumuşak
  findik: { pitch: 1.95, rate: 1.3, play: 1.32 }, // Fındık: ince, çok hızlı
  dev: { pitch: 0.3, rate: 0.75, play: 0.7 }, // uyuyan dev: kalın, ağır
  cizgis: { pitch: 1.75, rate: 1.1, play: 1.2 }, // çocuğun çizdiği Çizgiş: ince, neşeli
  yapis: { pitch: 1.6, rate: 1.05, play: 1.12 }, // yapışkan top: obur
};

// ---- sahne anlatıcısı: cümleler sıraya girer, hiçbiri yarıda kesilmez (yalnızca "laf"lar kesilebilir).
// Önem: 3 tanışma (yeni binenin "Ben …!"i, ilk boşlukta) · 2.5 yolda bekleyenin çağrısı ("Beni de al!") ·
// 2 hikâye (arkadaşlar, başla, bitiş) · 1 olay (kapı, hediye, renk…) ·
// 0 laf ("Hoop!", "Zıpla!"…).
// Her cümle en çok bekleme süresi (ttl) kadar sırada bekler, dolarsa düşer. Sıra önce öneme göredir; daha az önemli
// ama kısa ömürlü bir tepki ("Kırmızı!") ancak arkasındaki önemli cümlelerin hepsi yine vaktinde söylenebilecekse öne geçer.
// Laf kimseyi bekletmez: sırada önemli bir cümle varken söylenmez. Sırada en çok bir laf bekler (yenisi eskisinin yerini alır).
const NARR_GAP = 0.25; // iki cümle arası nefes (sn)
const LAF_YOUNG = 0.35; // yeni başlamış laf kesilmez (yoksa "Hı-" diye bir kırpıntı duyulur); bitmesi beklenir
class Narrator {
  constructor() { this.q = []; this.cur = 2; this.t = 0; this.idle = 0; this.started = -9; }
  busy() { return Voice.left() > 0; }
  // o: { ttl: en çok kaç sn beklesin, ok: () => hâlâ söylensin mi, f: söylenince yapılacak iş, now: kes ve hemen söyle }
  say(line, pri = 0, o = {}) {
    if (o.ok && !o.ok()) return false;
    const it = { line, pri, until: this.t + (o.ttl != null ? o.ttl : pri === 2 ? 8 : 1.2), ok: o.ok, f: o.f, who: o.who };
    const busy = this.busy(), lafOld = busy && this.cur === 0 && this.t - this.started > LAF_YOUNG;
    if (o.now || (!busy && !this.q.length) || (lafOld && pri > 0 && !this.q.some(q => q.pri > pri))) { this.play(it, true); return true; }
    if (pri === 0) {
      // laf, başka bir lafın üstüne hemen gelebilir (Voice'un kendi 0.9 sn sınırıyla); yoksa kısa süre bekler
      if (busy && this.cur === 0 && !this.q.length) { this.play(it, false); return true; }
      this.q = this.q.filter(q => q.pri > 0);
    }
    let i = this.q.length;
    while (i > 0 && this.q[i - 1].until > it.until) i--;
    this.q.splice(i, 0, it);
    return false;
  }
  play(it, force) {
    this.cur = it.pri; this.it = it; this.idle = 0; this.started = this.t;
    say(it.line, force, it.who);
    if (it.f) it.f();
  }
  live(it) { return this.t <= it.until && (!it.ok || it.ok()); }
  has(line) { return this.q.some(it => it.line === line); }
  // söylenmeyi bekleyen (süresi dolmamış) cümle var mı
  pending() { return this.q.some(it => this.live(it)); }
  // sıradakileri at (yalnızca önemi pri'den düşük olanları); keep verilirse kalanların bekleme süresini kısalt
  drop(pri = 9, keep) {
    this.q = this.q.filter(it => it.pri >= pri);
    if (keep != null) for (const it of this.q) it.until = Math.min(it.until, this.t + keep);
  }
  // sırada yalnızca keep(it) true dönenler kalsın (keep, kalanın bekleme süresini de değiştirebilir)
  only(keep) { this.q = this.q.filter(keep); }
  // sıradaki: süresi en erken dolan; ama onu söylemek daha önemli bir cümleyi geciktirip düşürecekse o geçemez
  next() {
    const q = this.q; // bekleme süresine göre sıralı
    const top = q.reduce((m, it) => Math.max(m, it.pri), 0);
    for (const it of q) {
      if (it.pri === top) return it;
      if (it.pri === 0 || top > 2) continue; // laf önemli cümleyi, hiçbir şey tanışmayı ve çağrıyı bekletmez
      let t = this.t + Voice.est(it.line) + NARR_GAP, fits = true;
      for (const h of q) if (h.pri > it.pri) { if (t > h.until) { fits = false; break; } t += Voice.est(h.line) + NARR_GAP; }
      if (fits) return it;
    }
    return null;
  }
  update(dt) {
    this.t += dt;
    if (!this.q.length) return;
    const cut = this.cur === 0 && this.t - this.started > LAF_YOUNG && this.q.some(it => it.pri === 2.5); // çağrı lafı bekletmez, keser
    if (this.busy() && !cut) { this.idle = 0; return; }
    this.idle += dt;
    if (this.idle < NARR_GAP) return;
    this.q = this.q.filter(it => this.live(it));
    const it = this.next();
    if (!it) return;
    this.q.splice(this.q.indexOf(it), 1);
    this.play(it, true);
  }
}

// ============================================================ parçacıklar
let P = [], RIB = [];
function addP(o) {
  const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, size: 10, grow: 0, rot: 0, vr: 0,
    kind: 'circle', col: '#fff', alpha: 1, drag: 0 }, o);
  p.max = p.life;
  if (P.length > 900) P.shift();
  P.push(p);
  return p;
}
function updateRib(dt) {
  for (const r of RIB) { r.x += r.vx * dt; r.life -= dt; }
  while (RIB.length && RIB[0].life <= 0) RIB.shift();
  if (RIB.length > 400) RIB.splice(0, RIB.length - 400);
}
function drawRib() {
  if (RIB.length < 2) return;
  const colors = ['#ff4c74', '#ff9737', '#ffe148', '#53df83', '#33c4ff', '#a885ff'];
  // Şeritler kuyrukta incelip dalgalanır. Ani sıçramalarda arayı boyama.
  const life = Math.max(0.001, 0.7 - RIB[0].life);
  for (const p of RIB) {
    const age = (0.7 - p.life) / life;
    p.cx = p === RIB[RIB.length - 1] && p.life > 0.63 ? p.source : p.x;
    p.width = p.s * 9 * (1 - age * age);
    p.cy = p.y + Math.sin(age * 8 - scene.t * 3) * age * p.s * 22;
  }
  ctx.save(); ctx.globalAlpha = 0.94;
  for (let start = 0, end; start < RIB.length; start = end) {
    end = start + 1;
    while (end < RIB.length && Math.abs(RIB[end].x - RIB[end - 1].x) < 90 && Math.abs(RIB[end].y - RIB[end - 1].y) < 90) end++;
    for (let k = 0; k < colors.length; k++) {
      ctx.beginPath();
      for (let i = start; i < end; i++) { const p = RIB[i]; ctx.lineTo(p.cx, p.cy + (k - 3) * p.width); }
      for (let i = end - 1; i >= start; i--) { const p = RIB[i]; ctx.lineTo(p.cx, p.cy + (k - 1.9) * p.width); }
      ctx.fillStyle = colors[k]; ctx.fill();
    }
  }
  ctx.restore();
}
function updateP(dt) {
  updateRib(dt);
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    p.life -= dt;
    if (p.life <= 0) { if (p.onDone) p.onDone(); P.splice(i, 1); continue; }
    if (p.kind === 'flystar' || p.kind === 'flyemo') {
      p.t += dt; const k = easeOut(clamp(p.t / p.dur, 0, 1));
      p.x = lerp(p.sx, p.tx, k); p.y = lerp(p.sy, p.ty, k) - Math.sin(k * Math.PI) * 120;
      if (p.t >= p.dur) { p.life = 0; }
      continue;
    }
    p.vy += p.g * dt;
    if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.size = Math.max(0, p.size + p.grow * dt);
    p.rot += p.vr * dt;
  }
}
function drawP() {
  for (const p of P) {
    const a = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = p.alpha * (p.kind === 'confetti' || p.kind === 'flystar' ? 1 : Math.min(1, a * 1.6));
    switch (p.kind) {
      case 'circle': circ(p.x, p.y, p.size, p.col); break;
      case 'puff':
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.size / 20, p.size / 20);
        ctx.lineCap = 'round';
        ink('M0 5 C-9 0 11 -7 0 -13 S-5 -23 -1 -26', null, '#fff8efcf', 5);
        ctx.restore(); break;
      case 'bubble':
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(80,160,230,0.9)';
        circ(p.x, p.y, p.size, 'rgba(200,235,255,0.35)', true);
        circ(p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.25, 'rgba(255,255,255,0.9)');
        break;
      case 'heart': heartPath(p.x, p.y, p.size); ctx.fillStyle = p.col; ctx.fill(); break;
      case 'star':
        starPath(p.x, p.y, p.size, p.size * 0.45, 5, p.rot - Math.PI / 2);
        ctx.fillStyle = p.col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(180,110,0,0.8)'; ctx.stroke();
        break;
      case 'rect':
        ctx.fillStyle = p.col; ctx.fillRect(p.x - p.size / 2, p.y - p.h / 2, p.size, p.h); break;
      case 'confetti':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 3));
        ctx.fillStyle = p.col; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
        p.vx += Math.sin(p.life * 6 + p.size) * 4;
        break;
      case 'text': {
        const age = p.max - p.life;
        const sc = age < 0.15 ? easeOut(age / 0.15) * 1.25 : 1.25 - Math.min(0.25, (age - 0.15));
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(sc, sc);
        text(p.str, 0, 0, p.size, p.col, { stroke: OUT, lw: p.size * 0.22 });
        ctx.restore();
        break;
      }
      case 'burst': { // çizgi roman patlaması: solmaz, sonunda hızla küçülür
        ctx.globalAlpha = 1;
        const age = p.max - p.life;
        const sc = Math.min(1, age / 0.12) * Math.min(1, p.life / 0.15);
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc); ctx.rotate(p.rot);
        starPath(0, 0, p.size, p.size * 0.72, 12, 0);
        ctx.fillStyle = p.col; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke();
        ctx.rotate(-p.rot);
        text(p.str, 0, 2, p.fs || p.size * 0.42, '#fff', { stroke: OUT, lw: 7 });
        ctx.restore();
        break;
      }
      case 'ring':
        ctx.lineWidth = 6 * a; ctx.strokeStyle = p.col; circ(p.x, p.y, p.size, null, true); break;
      case 'flyemo': {
        const k = clamp(p.t / p.dur, 0, 1), sz = lerp(p.size, p.size2 || p.size, k);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(k * TAU);
        circ(0, 0, sz * 0.7, '#fff'); emoji(p.str, 0, 2, sz); ctx.restore();
        break;
      }
      case 'flystar':
        starPath(p.x, p.y, 20, 9, 5, p.t * 8);
        ctx.fillStyle = '#ffd93b'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#b8860b'; ctx.stroke();
        break;
      case 'z': text('z', p.x, p.y, p.size, '#fff', { stroke: OUT, lw: 5 }); break;
      case 'flake':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, p.size * 0.22); ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-p.size, 0); ctx.lineTo(p.size, 0); ctx.stroke(); }
        ctx.restore(); break;
      case 'drop':
        ctx.beginPath(); ctx.moveTo(p.x, p.y - p.size * 1.6); ctx.quadraticCurveTo(p.x + p.size, p.y, p.x, p.y + p.size); ctx.quadraticCurveTo(p.x - p.size, p.y, p.x, p.y - p.size * 1.6);
        ctx.fillStyle = '#5ab8ff'; ctx.fill(); break;
      case 'flower':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); circ(p.size * 0.7, 0, p.size * 0.55, p.col); }
        circ(0, 0, p.size * 0.45, '#ffd23f'); ctx.restore(); break;
      case 'corn': ctx.globalAlpha = 1; drawCorn(p.x, p.y, p.size / 9 * Math.min(1, p.life * 4)); break;
      case 'note': text('♪', p.x, p.y, p.size, p.col, { stroke: OUT, lw: 4, font: 'sans-serif' }); break;
    }
  }
  ctx.globalAlpha = 1;
}
function poof(x, y, s = 1) {
  for (let i = 0; i < 16; i++) {
    const a = rand(0, TAU), sp = rand(80, 260) * s;
    addP({ x: x + Math.cos(a) * 20 * s, y: y + Math.sin(a) * 20 * s, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      drag: 4, size: rand(18, 34) * s, grow: 30 * s, life: rand(0.35, 0.6), col: '#ffffff' });
  }
  sparkle(x, y, s, 10);
}
function sparkle(x, y, s = 1, n = 8) {
  const cols = ['#ffd93b', '#ff6fb5', '#6fe3ff', '#9dff6f', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(150, 380) * s;
    addP({ kind: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 300, drag: 1.5,
      size: rand(7, 13) * s, life: rand(0.6, 1.0), col: pick(cols), vr: rand(-8, 8) });
  }
}
function confetti(n, x0 = 0, x1 = W, y = -20) {
  const cols = ['#ff4747', '#ffd23f', '#4cc95a', '#3d8bff', '#ff6fb5', '#9b5de5', '#ff9f1c'];
  for (let i = 0; i < n; i++) {
    addP({ kind: 'confetti', x: rand(x0, x1), y: y + rand(-60, 0), vx: rand(-60, 60), vy: rand(60, 220), g: 120,
      drag: 0.6, size: rand(10, 18), life: rand(2.5, 4.5), col: pick(cols), rot: rand(0, TAU), vr: rand(-6, 6) });
  }
}
function comic(str, x, y, col = '#ffd93b', size = 70) {
  // yazı yıldızın içine sığsın: uzun yazıda yıldız biraz büyür, yazı küçülür
  ctx.font = `800 100px ${FONT}`;
  const w100 = ctx.measureText(str).width;
  size = clamp(w100 * size * 0.42 / 100 * 0.62 + 10, size, size * 1.35);
  const fs = Math.min(size * 0.42, (size * 1.45) / (w100 / 100));
  const half = Math.max(size, w100 * fs / 200 + 12);
  x = clamp(x, half + 10, W - half - 10); y = clamp(y, size + 10, H - size);
  P = P.filter(q => q.kind !== 'burst');
  addP({ kind: 'burst', str, x, y, size, fs, col, life: 0.9, rot: rand(-0.2, 0.2), vy: -30 });
}

// ============================================================ araba seçenekleri
const COLORS = [
  ['#ff4747', 'Kırmızı'], ['#ff9f1c', 'Turuncu'], ['#ffd23f', 'Sarı'], ['#4cc95a', 'Yeşil'],
  ['#3d8bff', 'Mavi'], ['#9b5de5', 'Mor'], ['#ff6fb5', 'Pembe'], ['#25c4c4', 'Turkuaz'],
  ['#f4f4f4', 'Beyaz'], ['#4b4b6e', 'Siyah'], ['#a3e635', 'Fıstık yeşili'], ['#8b5a2b', 'Kahverengi'],
  ['#c3cad6', 'Gümüş'], ['#7cc8ff', 'Açık mavi'], ['#2b4c9b', 'Lacivert'], ['#d0a8ff', 'Lila'],
];
// yolda boya birikintileri yalnızca canlı renklerden: arkadaşlar partiye rengârenk varsın (beyaz/gri/lacivert değil)
const BRIGHT = [0, 1, 2, 3, 4, 5, 6, 7, 10, 13, 15];
const CATS = [
  { key: 'color', icon: '🎨', bg: '#ff6b6b', names: COLORS.map(c => c[1]) },
  { key: 'pattern', icon: '🐞', bg: '#ffa94d', names: ['Düz', 'Benekli', 'Çizgili', 'Alevli', 'Kalpli', 'Yıldızlı', 'Zebra', 'Damalı', 'Şimşekli', 'İnek desenli'] },
  { key: 'body', icon: '🚙', bg: '#ffd43b', names: ['Araba', 'Kamyon', 'Otobüs', 'Yarış arabası', 'Dondurma arabası', 'Ördek araba', 'Pasta araba', 'İtfaiye', 'Traktör', 'Küvet araba', 'Roket araba', 'Ayakkabı araba'] },
  { key: 'wheels', icon: '', bg: '#69db7c', names: ['Normal tekerlek', 'Kocaman tekerlek', 'Donut tekerlek', 'Kare tekerlek', 'Çiçek tekerlek', 'Karpuz tekerlek', 'Pizza tekerlek', 'Kurabiye tekerlek', 'Portakal tekerlek', 'Top tekerlek', 'Kendi tekerleğim'] },
  { key: 'face', icon: '😜', bg: '#4dabf7', names: ['Mutlu', 'Güneş gözlüğü', 'Yıldız gözler', 'Kalp gözler', 'Uykucu', 'Dil çıkaran', 'Tek göz', 'Şaşkın', 'Kızgın', 'Robot', 'Bıyıklı', 'Kahkaha'] },
  { key: 'hat', icon: '🎩', bg: '#9775fa', names: ['Şapkasız', 'Taç', 'Parti şapkası', 'Kovboy şapkası', 'Aşçı şapkası', 'Pervane', 'Tavşan kulakları', 'Viking', 'Korsan şapkası', 'Cadı şapkası', 'Baret', 'Saksı çiçek', 'Lastik ördek', 'Noel Baba şapkası', 'Tek boynuz', 'Palyaço peruğu'] },
  { key: 'trail', icon: '🌈', bg: '#f783ac', names: ['Duman', 'Gökkuşağı', 'Baloncuk', 'Kalpler', 'Yıldızlar', 'Pırt bulutu', 'Notalar', 'Konfeti', 'Ateş', 'Kar taneleri', 'Su damlaları', 'Çiçekler'],
    icons: ['💨', '🌈', '🫧', '💖', '⭐', '🤭', '🎵', '🎉', '🔥', '❄️', '💧', '🌸'] },
  { key: 'horn', icon: '📯', bg: '#3bc9db', names: ['Düt düt', 'Vak vak', 'Möö', 'Pırt', 'Boing', 'Siren', 'Cik cik', 'Miyav', 'Hav hav', 'Tren düdüğü', 'Aslan', 'Ding dong', 'Şarkı'],
    icons: ['📯', '🦆', '🐄', '💨', '🌀', '🚨', '🐦', '🐱', '🐶', '🚂', '🦁', '🔔', '🎵'] },
];
const CAT = {}; CATS.forEach((c, i) => { CAT[c.key] = c; c.idx = i; });

function newCar() {
  return { color: 0, pattern: 0, body: 0, wheels: 0, face: 0, hat: 2, trail: 1, horn: 0,
    look: null, // gözlerinin baktığı yer { x, y } (-1..1 dolayı); null: kendi kendine bakınır
    mud: [], stickers: [], seed: Math.random() * 10000, wheelA: 0, hatLift: 0, hatV: 0, honkT: 0, squash: 0, changeT: 0 };
}
function setCat(c, key, v) {
  const n = CAT[key].names.length;
  c[key] = ((v % n) + n) % n;
}
function randomOther(c, key) {
  const n = CAT[key].names.length;
  let v = c[key];
  while (v === c[key]) v = randi(0, n - 1);
  c[key] = v;
}

// ============================================================ arabayı çizmek
function glass() {
  ctx.fillStyle = fade(-163, -96, '#67bcf6', '#afeaff', '#ecfbff'); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.transform(1, 0, -0.5, 1, 0, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let x = -246; x < 128; x += 66) { ctx.fillRect(x, -200, 11, 140); ctx.fillRect(x + 16, -200, 4, 140); }
  ctx.restore();
  ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.stroke();
}
function light(x, y, r, col) {
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  circ(x, y, r, fade(y - r, y + r, '#fff', col, '#ffb536'), true);
  circ(x - r * 0.28, y - r * 0.32, r * 0.32, '#fff');
}

const BODIES = [
  { // 0 araba
    wheels: [-78, 80], eye: { x: 44, y: -122, s: 0.85 }, mouth: { x: 112, y: -56, s: 0.9 },
    hat: { x: 4, y: -152 }, trail: { x: -134, y: -48 },
    path() {
      rr(-132, -102, 264, 78, 32);
      ctx.moveTo(-90, -100); ctx.bezierCurveTo(-82, -172, 72, -177, 102, -100); ctx.closePath();
    },
    details() {
      ctx.beginPath(); ctx.moveTo(-76, -103); ctx.bezierCurveTo(-70, -136, -40, -146, -10, -146); ctx.lineTo(-10, -103); ctx.closePath(); glass();
      ctx.beginPath(); ctx.moveTo(2, -146); ctx.bezierCurveTo(40, -146, 78, -134, 88, -103); ctx.lineTo(2, -103); ctx.closePath(); glass();
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(-10, -100); ctx.lineTo(-10, -40); ctx.stroke();
      ctx.beginPath(); rr(-34, -88, 16, 7, 3); ctx.fillStyle = OUT; ctx.fill();
      light(126, -80, 10, '#fff7a8'); ctx.beginPath(); rr(-138, -88, 12, 18, 4); ctx.fillStyle = '#ff5a5a'; ctx.fill(); ctx.stroke();
    },
  },
  { // 1 kamyon
    wheels: [-112, -48, 92], eye: { x: 93, y: -120, s: 0.85 }, mouth: { x: 118, y: -55, s: 0.85 },
    hat: { x: 82, y: -160 }, trail: { x: -152, y: -42 },
    path() { rr(-152, -152, 190, 127, 12); rr(30, -160, 106, 135, 24); },
    details(c, t, col) {
      ctx.beginPath(); rr(-140, -140, 166, 102, 8); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
      // kasada kocaman bir yıldız
      starPath(-57, -90, 34, 16); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
      ctx.beginPath(); rr(60, -148, 64, 54, 14); glass();
      light(134, -78, 9, '#fff7a8');
      ctx.beginPath(); rr(128, -48, 16, 20, 5); ctx.fillStyle = '#aab'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    },
  },
  { // 2 otobüs
    wheels: [-102, 102], eye: { x: 126, y: -128, s: 0.66 }, mouth: { x: 132, y: -52, s: 0.8 },
    hat: { x: -20, y: -176 }, trail: { x: -158, y: -42 },
    path() { rr(-158, -178, 316, 153, 28); },
    details(c, t) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-150, -98, 300, 12);
      for (let i = 0; i < 4; i++) {
        const x = -142 + i * 58;
        ctx.beginPath(); rr(x, -160, 46, 50, 10); glass();
        // yolcular: küçük hayvancıklar zıplıyor
        const bob = Math.sin(t * 6 + i * 1.7) * 3;
        ctx.save(); ctx.beginPath(); rr(x, -160, 46, 50, 10); ctx.clip();
        const pc = ['#ffb347', '#a5d8ff', '#ffc9e3', '#d0f4a8'][i];
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        circ(x + 23, -122 + bob, 15, pc, true);
        circ(x + 13, -136 + bob, 6, pc, true); circ(x + 33, -136 + bob, 6, pc, true);
        circ(x + 18, -124 + bob, 2.5, OUT); circ(x + 28, -124 + bob, 2.5, OUT);
        ctx.beginPath(); ctx.arc(x + 23, -118 + bob, 5, 0.2, Math.PI - 0.2); ctx.stroke();
        ctx.restore();
        ctx.beginPath(); rr(x, -160, 46, 50, 10); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.stroke();
      }
      ctx.beginPath(); rr(100, -162, 48, 72, 12); glass();
      light(150, -66, 9, '#fff7a8');
      ctx.beginPath(); rr(-162, -78, 10, 20, 4); ctx.fillStyle = '#ff5a5a'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    },
  },
  { // 3 yarış
    wheels: [-92, 90], eye: { x: -6, y: -102, s: 0.62 }, mouth: { x: 132, y: -46, s: 0.7 },
    hat: { x: -8, y: -124 }, trail: { x: -150, y: -50 },
    back(c, t, col) {
      ctx.lineWidth = 5; ctx.strokeStyle = OUT;
      ctx.beginPath(); rr(-138, -122, 9, 36, 3); ctx.fillStyle = '#444'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); rr(-164, -132, 66, 14, 6); ctx.fillStyle = shade(col, -0.3); ctx.fill(); ctx.stroke();
    },
    path() {
      ctx.moveTo(-146, -28); ctx.lineTo(-150, -78); ctx.quadraticCurveTo(-142, -94, -110, -94);
      ctx.lineTo(-46, -94); ctx.quadraticCurveTo(-12, -142, 32, -98); ctx.lineTo(122, -72);
      ctx.quadraticCurveTo(160, -62, 152, -30); ctx.closePath();
    },
    details() {
      ctx.beginPath(); ctx.moveTo(-40, -95); ctx.quadraticCurveTo(-10, -134, 26, -97); ctx.closePath(); glass();
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(-82, -60, 20, '#fff', true);
      text('1', -82, -58, 28, OUT);
      light(146, -52, 7, '#fff7a8');
    },
  },
  { // 4 dondurma
    wheels: [-86, 82], eye: { x: 100, y: -126, s: 0.75 }, mouth: { x: 120, y: -55, s: 0.85 },
    hat: { x: -30, y: -306 }, trail: { x: -142, y: -45 }, ride: { x: 70, y: -166 },
    back() {
      // kocaman dondurma külahı
      ctx.lineWidth = 5; ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(-30, -158); ctx.lineTo(-64, -232); ctx.lineTo(4, -232); ctx.closePath();
      ctx.fillStyle = '#e8b062'; ctx.fill(); ctx.stroke();
      ctx.save(); ctx.clip(); ctx.lineWidth = 3; ctx.strokeStyle = '#b97a30';
      for (let i = -4; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-80 + i * 16, -240); ctx.lineTo(-40 + i * 16, -150); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(20 - i * 16, -240); ctx.lineTo(-20 - i * 16, -150); ctx.stroke(); }
      ctx.restore();
      ctx.lineWidth = 5; ctx.strokeStyle = OUT;
      circ(-30, -250, 34, '#ff9ccf', true);
      circ(-30, -288, 27, '#9ff0c8', true);
      circ(-30, -312, 9, '#ff3b3b', true);
      ctx.fillStyle = '#fff'; circ(-40, -262, 5, '#fff'); circ(-18, -296, 4, '#fff');
    },
    path() { rr(-142, -166, 274, 141, 30); },
    details() {
      ctx.beginPath(); ctx.moveTo(70, -154); ctx.lineTo(112, -154); ctx.quadraticCurveTo(128, -150, 130, -100); ctx.lineTo(70, -100); ctx.closePath(); glass();
      ctx.beginPath(); rr(-118, -142, 150, 66, 10); ctx.fillStyle = '#5a3d2b'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.stroke();
      // tente
      for (let i = 0; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo(-122 + i * 26, -146); ctx.lineTo(-96 + i * 26, -146);
        ctx.arc(-109 + i * 26, -146, 13, 0, Math.PI); ctx.closePath();
        ctx.fillStyle = i % 2 ? '#fff' : '#ff4f6d'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      }
      // vitrindeki minik dondurmalar
      for (let i = 0; i < 3; i++) {
        const x = -88 + i * 45;
        ctx.beginPath(); ctx.moveTo(x, -82); ctx.lineTo(x - 10, -106); ctx.lineTo(x + 10, -106); ctx.closePath(); ctx.fillStyle = '#e8b062'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
        ctx.lineWidth = 2; circ(x, -112, 11, ['#ffe066', '#ff9ccf', '#8b5a2b'][i], true);
      }
      light(128, -76, 9, '#fff7a8');
    },
  },
  { // 5 ördek
    wheels: [-72, 66], eye: { x: 92, y: -160, s: 0.78 }, mouth: null,
    hat: { x: 84, y: -192 }, trail: { x: -150, y: -80 }, ride: { x: -40, y: -108 },
    path() {
      // gövde (saat yönünün tersi), kafa da aynı yönde
      ctx.moveTo(-156, -124);
      ctx.quadraticCurveTo(-140, -50, -90, -28);
      ctx.bezierCurveTo(-10, -18, 122, -20, 126, -82);
      ctx.bezierCurveTo(128, -110, 92, -118, 62, -110);
      ctx.lineTo(-58, -106);
      ctx.bezierCurveTo(-100, -100, -124, -110, -156, -124);
      ctx.closePath();
      ctx.moveTo(130, -148); ctx.arc(82, -148, 48, 0, TAU, true); ctx.closePath();
    },
    details(c, t, col, honk) {
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      // kanat
      ctx.beginPath(); ctx.ellipse(-24, -76, 58, 30, -0.15, 0, TAU); ctx.fillStyle = shade(col, -0.18); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-70, -70); ctx.quadraticCurveTo(-40, -56, -10, -66); ctx.stroke();
      // gaga (korna çalınca açılır)
      const open = honk > 0 ? 10 : 0;
      ctx.fillStyle = '#ff9a1f';
      ctx.beginPath(); ctx.moveTo(122, -150); ctx.quadraticCurveTo(170, -156, 176, -140 - open * 0.3); ctx.quadraticCurveTo(150, -136, 122, -136); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(122, -134); ctx.quadraticCurveTo(150, -134 + open * 0.2, 168, -132 + open); ctx.quadraticCurveTo(150, -118 + open, 122, -124); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,150,0.5)'; circ(104, -130, 9, 'rgba(255,120,150,0.5)');
    },
  },
  { // 6 pasta
    wheels: [-82, 82], eye: { x: 8, y: -142, s: 0.9 }, mouth: { x: 8, y: -64, s: 1.2 },
    hat: { x: 0, y: -178 }, trail: { x: -134, y: -45 },
    path() { rr(-132, -112, 264, 87, 16); rr(-92, -178, 184, 72, 16); },
    details(c, t) {
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      // krema damlaları
      const drip = (x0, x1, y) => {
        ctx.beginPath(); ctx.moveTo(x0, y - 4);
        for (let x = x0; x < x1; x += 24) {
          const d = 10 + hash(x * 0.37 + y) * 16;
          ctx.lineTo(x + 2, y + 6); ctx.quadraticCurveTo(x + 6, y + d, x + 12, y + d);
          ctx.quadraticCurveTo(x + 18, y + d, x + 20, y + 6);
        }
        ctx.lineTo(x1, y + 6); ctx.lineTo(x1, y - 4); ctx.closePath();
        ctx.fillStyle = '#fff6e9'; ctx.fill(); ctx.stroke();
      };
      drip(-128, 128, -108);
      drip(-88, 88, -174);
      // mumlar
      for (const x of [-62, 62]) {
        ctx.beginPath(); rr(x - 7, -214, 14, 38, 4); ctx.fillStyle = '#9ad7ff'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, -204, 12, 5); ctx.fillRect(x - 6, -190, 12, 5);
        const fl = 1 + Math.sin(t * 20 + x) * 0.15;
        ctx.save(); ctx.translate(x, -218); ctx.scale(fl, 1 / fl);
        ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(10, -6, 0, 2); ctx.quadraticCurveTo(-10, -6, 0, -22);
        ctx.fillStyle = '#ffb020'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      }
      // çilekler
      for (const x of [-100, -40, 40, 100]) {
        ctx.lineWidth = 3; circ(x, -38, 8, '#ff3b5c', true);
      }
    },
  },
  { // 7 itfaiye
    wheels: [-118, -52, 100], eye: { x: 102, y: -127, s: 0.8 }, mouth: { x: 128, y: -55, s: 0.8 },
    hat: { x: 70, y: -165 }, trail: { x: -164, y: -42 },
    path() { rr(-164, -132, 222, 107, 14); rr(40, -165, 112, 140, 22); },
    details(c, t) {
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-160, -72, 316, 10);
      // merdiven
      ctx.beginPath(); rr(-156, -152, 186, 16, 4); ctx.fillStyle = '#dfe4ea'; ctx.fill(); ctx.stroke();
      for (let x = -144; x < 24; x += 22) { ctx.beginPath(); ctx.moveTo(x, -152); ctx.lineTo(x, -136); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-150, -134); ctx.lineTo(-150, -150); ctx.stroke();
      // hortum makarası
      circ(-62, -98, 26, '#c3cad6', true); ctx.beginPath();
      for (let a = 0; a < 16; a += 0.4) ctx.lineTo(-62 + Math.cos(a) * a * 1.4, -98 + Math.sin(a) * a * 1.4); ctx.stroke();
      ctx.beginPath(); rr(64, -153, 70, 52, 14); glass();
      // tepe lambası
      const on = Math.floor(t * 6) % 2;
      ctx.beginPath(); ctx.arc(126, -165, 12, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = on ? '#ff3b3b' : '#3d8bff'; ctx.fill(); ctx.stroke();
      if (on) { ctx.fillStyle = 'rgba(255,80,80,0.3)'; circ(126, -172, 26, 'rgba(255,80,80,0.3)'); }
      light(148, -78, 9, '#fff7a8');
    },
  },
  { // 8 traktör
    wheels: [-62, 100], wscale: [1.6, 1], eye: { x: -64, y: -162, s: 0.85 }, mouth: { x: 132, y: -66, s: 0.8 },
    hat: { x: -64, y: -206 }, trail: { x: 104, y: -168 },
    back() {
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      ctx.beginPath(); rr(98, -166, 12, 52, 3); ctx.fillStyle = '#555'; ctx.fill(); ctx.stroke();
    },
    path() { rr(-122, -206, 116, 140, 16); rr(-20, -124, 162, 84, 16); },
    details() {
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      ctx.beginPath(); rr(-108, -192, 88, 64, 10); glass();
      for (let y = -112; y < -50; y += 12) { ctx.beginPath(); ctx.moveTo(122, y); ctx.lineTo(140, y); ctx.stroke(); }
      light(140, -100, 8, '#fff7a8');
    },
  },
  { // 9 küvet
    wheels: [-92, 92], eye: { x: 30, y: -90, s: 0.9 }, mouth: { x: 30, y: -52, s: 0.9 },
    hat: { x: 30, y: -150 }, trail: { x: -146, y: -70 }, ride: { x: 10, y: -122 }, foam: true,
    back(c, t) {
      ctx.lineWidth = 5; ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(-128, -128); ctx.lineTo(-128, -190); ctx.quadraticCurveTo(-128, -210, -104, -210); ctx.lineTo(-86, -210);
      ctx.lineWidth = 12; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = '#c3cad6'; ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; ell(-82, -204, 14, 6, 0, '#c3cad6', true);
      for (let i = 0; i < 3; i++) { const k = (t * 1.5 + i / 3) % 1; ctx.fillStyle = '#6fc3ff'; circ(-86 + (i - 1) * 6, -196 + k * 60, 3, '#6fc3ff'); }
    },
    path() {
      rr(-152, -134, 304, 18, 9);
      ctx.moveTo(-140, -122); ctx.lineTo(140, -122); ctx.lineTo(132, -62); ctx.quadraticCurveTo(124, -28, 84, -28);
      ctx.lineTo(-84, -28); ctx.quadraticCurveTo(-124, -28, -132, -62); ctx.closePath();
    },
    details(c, t) {
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      // köpükler
      for (let i = 0; i < 9; i++) { const x = -120 + i * 30, y = -140 - hash(i) * 14 + Math.sin(t * 3 + i) * 2; circ(x, y, 17 + hash(i + 3) * 6, '#fff', true); }
      ctx.fillStyle = '#fff'; ctx.fillRect(-130, -146, 260, 12);
      // minik lastik ördek
      ctx.save(); ctx.translate(-70, -150 + Math.sin(t * 4) * 2);
      ell(0, 0, 18, 12, 0, '#ffe14d', true); circ(10, -14, 10, '#ffe14d', true);
      ctx.beginPath(); ctx.moveTo(18, -15); ctx.lineTo(28, -12); ctx.lineTo(18, -9); ctx.closePath(); ctx.fillStyle = '#ff9a1f'; ctx.fill(); ctx.stroke();
      circ(12, -17, 2, OUT); ctx.restore();
      for (const x of [-60, 60]) { ctx.beginPath(); ctx.moveTo(x - 10, -30); ctx.lineTo(x - 14, -18); ctx.lineTo(x + 14, -18); ctx.lineTo(x + 10, -30); ctx.closePath(); ctx.fillStyle = '#ffcc33'; ctx.fill(); ctx.stroke(); }
    },
  },
  { // 10 roket
    wheels: [-72, 80], eye: { x: 52, y: -88, s: 0.66 }, mouth: null,
    hat: { x: 30, y: -132 }, trail: { x: -160, y: -86 },
    back(c, t, col) {
      ctx.lineWidth = 5; ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(-90, -130); ctx.lineTo(-150, -180); ctx.lineTo(-150, -128); ctx.closePath(); ctx.fillStyle = '#ff4747'; ctx.fill(); ctx.stroke();
      // ateş
      const f = 1 + Math.sin(t * 30) * 0.2;
      ctx.beginPath(); ctx.moveTo(-126, -120); ctx.quadraticCurveTo(-170 - 40 * f, -86, -126, -50); ctx.closePath(); ctx.fillStyle = '#ff6a00'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-126, -108); ctx.quadraticCurveTo(-150 - 24 * f, -86, -126, -62); ctx.closePath(); ctx.fillStyle = '#ffd000'; ctx.fill();
    },
    path() {
      ctx.moveTo(-128, -40); ctx.lineTo(-128, -132); ctx.lineTo(60, -132);
      ctx.quadraticCurveTo(150, -124, 168, -86); ctx.quadraticCurveTo(150, -48, 60, -40); ctx.closePath();
    },
    details() {
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(116, -126); ctx.quadraticCurveTo(150, -118, 168, -86); ctx.quadraticCurveTo(150, -54, 116, -46);
      ctx.quadraticCurveTo(128, -86, 116, -126); ctx.closePath(); ctx.fillStyle = '#ff4747'; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 6; circ(52, -88, 30, '#c3cad6', true); ctx.lineWidth = 4; circ(52, -88, 22, GLASS, true);
      for (const x of [-100, -40]) circ(x, -86, 6, '#c3cad6', true);
      ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(-100, -14); ctx.lineTo(-30, -40); ctx.closePath(); ctx.fillStyle = '#ff4747'; ctx.fill(); ctx.stroke();
    },
  },
  { // 11 ayakkabı
    wheels: [-92, 96], eye: { x: 84, y: -86, s: 0.72 }, mouth: { x: 132, y: -54, s: 0.7 },
    hat: { x: -82, y: -170 }, trail: { x: -146, y: -70 },
    path() {
      ctx.moveTo(-142, -30); ctx.lineTo(-142, -150); ctx.quadraticCurveTo(-142, -172, -116, -172); ctx.lineTo(-44, -172);
      ctx.quadraticCurveTo(-24, -172, -20, -150); ctx.lineTo(-12, -112); ctx.quadraticCurveTo(64, -106, 122, -86);
      ctx.quadraticCurveTo(162, -70, 156, -30); ctx.closePath();
    },
    details() {
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      ell(-80, -170, 52, 9, 0, '#5a3d2b', true);
      ctx.beginPath(); rr(-150, -44, 314, 18, 9); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = '#fff';
      for (let i = 0; i < 4; i++) { const x = -16 + i * 18; ctx.beginPath(); ctx.moveTo(x - 8, -140 + i * 8); ctx.lineTo(x + 10, -112 + i * 4); ctx.stroke(); }
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      starPath(-80, -96, 26, 12); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    },
  },
];

const WHEEL_R = [30, 50, 33, 30, 34, 34, 34, 32, 33, 34, 34];

/* ---- 10: çocuğun kendi tekerleği
 * Boyama katmanı ayrı bir kanvasta tutulur (saydam zemin).
 * Çizim uzayı: tekerlek yarıçapı = ART_RES piksel, merkez (ART_RES, ART_RES).
 */
const ART_RES = 256;
const artCv = document.createElement('canvas');
artCv.width = artCv.height = ART_RES * 2;
const artCtx = artCv.getContext('2d', { willReadFrequently: true });
let artMarks = 0;
function artClear() { artCtx.setTransform(1, 0, 0, 1, 0, 0); artCtx.clearRect(0, 0, artCv.width, artCv.height); }
function artSave() {
  try {
    if (artMarks > 0) localStorage.setItem('cade-wheel-art', artCv.toDataURL('image/png'));
    else localStorage.removeItem('cade-wheel-art');
  } catch (e) { /* yer yok / kapalı: yok say */ }
}
function artLoad() {
  try {
    const s = localStorage.getItem('cade-wheel-art');
    if (!s) return;
    const im = new Image();
    im.onload = () => {
      if (artMarks) return;
      artCtx.drawImage(im, 0, 0, artCv.width, artCv.height); artMarks = 1;
    };
    im.src = s;
  } catch (e) { /* yok say */ }
}
artLoad();

/* ---- 10: çocuğun kendi tekerleği — ŞEKİL
 * Şekil, eşit açılı köşelerin merkeze uzaklıklarıdır (0.3 … 1). Köşeler
 * "keskin" (düz kenarlar) ya da "yumuşak" (eğri) bağlanır. Şekilden tekerleğin
 * yerdeki yüksekliği (destek fonksiyonu) hesaplanır: tekerlek yuvarlandıkça
 * araba şeklin kenarlarına göre inip kalkar, öne arkaya sallanır.
 */
const CW_MIN = 0.3, CW_PHASE = 1.1;
const cwAng = (i, n) => -Math.PI / 2 + i * TAU / n;
function shapeOutline(sh) {
  const n = sh.r.length, out = [];
  if (!sh.smooth) {
    for (let i = 0; i < n; i++) out.push([Math.cos(cwAng(i, n)) * sh.r[i], Math.sin(cwAng(i, n)) * sh.r[i]]);
    return out;
  }
  const S = Math.ceil(120 / n);
  for (let i = 0; i < n; i++) {
    const p0 = sh.r[(i + n - 1) % n], p1 = sh.r[i], p2 = sh.r[(i + 1) % n], p3 = sh.r[(i + 2) % n];
    for (let s = 0; s < S; s++) {
      const t = s / S;
      const r = 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
      const a = cwAng(i, n) + t * TAU / n, rr2 = clamp(r, CW_MIN * 0.8, 1.05);
      out.push([Math.cos(a) * rr2, Math.sin(a) * rr2]);
    }
  }
  return out;
}
const CW_PRESETS = [
  { name: 'Daire', make: () => ({ smooth: true, r: Array(12).fill(1) }) },
  { name: 'Oval', make: () => ({ smooth: true, r: Array.from({ length: 12 }, (_, i) => { const a = cwAng(i, 12); return 1 / Math.sqrt(Math.cos(a) ** 2 + Math.sin(a) ** 2 / 0.36); }) }) },
  { name: 'Yumurta', make: () => ({ smooth: true, r: Array.from({ length: 12 }, (_, i) => { const a = cwAng(i, 12); return clamp((1 / Math.sqrt(Math.cos(a) ** 2 + Math.sin(a) ** 2 / 0.56)) * (1 + 0.13 * Math.cos(a)) / 1.13, CW_MIN, 1); }) }) },
  { name: 'Çubuk', make: () => ({ smooth: true, r: Array.from({ length: 12 }, (_, i) => { const a = cwAng(i, 12); return clamp(1 / Math.sqrt(Math.cos(a) ** 2 + Math.sin(a) ** 2 / 0.1), CW_MIN, 1); }) }) },
  { name: 'Üçgen', make: () => ({ smooth: false, r: [1, 1, 1] }) },
  { name: 'Kare', make: () => ({ smooth: false, r: [0.71, 1, 0.71, 1, 0.71, 1, 0.71, 1] }) },
  { name: 'Yıldız', make: () => ({ smooth: false, r: [1, 0.45, 1, 0.45, 1, 0.45, 1, 0.45, 1, 0.45] }) },
  { name: 'Dişli', make: () => ({ smooth: false, r: [1, 1, 0.72, 0.72, 1, 1, 0.72, 0.72, 1, 1, 0.72, 0.72, 1, 1, 0.72, 0.72] }) },
  { name: 'Çiçek', make: () => ({ smooth: true, r: [1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5] }) },
  { name: 'Testere', make: () => ({ smooth: false, r: [1, 0.83, 0.67, 0.5, 1, 0.83, 0.67, 0.5, 1, 0.83, 0.67, 0.5] }) },
  { name: 'Zikzak', make: () => ({ smooth: false, r: [1, 0.55, 1, 0.55, 1, 0.55, 1, 0.55, 1, 0.55, 1, 0.55, 1, 0.55, 1, 0.55] }) },
  { name: 'Taş', make: () => ({ smooth: false, r: [0.9, 0.6, 1, 0.55, 0.85, 0.5, 1, 0.65, 0.8] }) },
];
function cwRandomShape() {
  const n = randi(5, 12);
  return { smooth: Math.random() < 0.25, r: Array.from({ length: n }, () => Math.round(rand(0.38, 1) * 20) / 20) };
}
function cwResample(r, m) {
  const n = r.length;
  return Array.from({ length: m }, (_, j) => { const f = j * n / m, i = Math.floor(f), t = f - i; return r[i % n] * (1 - t) + r[(i + 1) % n] * t; });
}
const CW = { sh: CW_PRESETS[0].make(), pts: [], H: new Float32Array(360), maxR: 1, minR: 1, h0: 1, R: 34, bump: 0 };
function cwBuild() {
  const sh = CW.sh, pts = CW.pts = shapeOutline(sh);
  let mx = 0, mn = 9;
  for (const [x, y] of pts) { const d = Math.hypot(x, y); mx = Math.max(mx, d); mn = Math.min(mn, d); }
  CW.maxR = mx; CW.minR = mn;
  let sum = 0, hi = -9, lo = 9;
  for (let k = 0; k < 360; k++) {
    const a = k * TAU / 360, s = Math.sin(a), c = Math.cos(a);
    let h = -9;
    for (const p of pts) { const v = p[0] * s + p[1] * c; if (v > h) h = v; }
    CW.H[k] = h; sum += h; hi = Math.max(hi, h); lo = Math.min(lo, h);
  }
  CW.h0 = sum / 360;
  CW.R = clamp(34 / CW.h0, 20, 62);
  CW.bump = (hi - lo) * CW.R;
}
// tekerleğin a açısındaki yerden yüksekliği (şekil birimiyle)
function cwH(a) {
  const f = (((a % TAU) + TAU) % TAU) / TAU * 360, i = Math.floor(f), t = f - i;
  return CW.H[i % 360] * (1 - t) + CW.H[(i + 1) % 360] * t;
}
function cwSave() { try { localStorage.setItem('cade-wheel-shape', JSON.stringify(CW.sh)); } catch (e) { /* yok say */ } }
(function cwLoad() {
  try {
    const s = JSON.parse(localStorage.getItem('cade-wheel-shape') || 'null');
    if (s && Array.isArray(s.r) && s.r.length >= 3 && s.r.length <= 16 && s.r.every(v => typeof v === 'number'))
      CW.sh = { smooth: !!s.smooth, r: s.r.map(v => clamp(v, CW_MIN, 1)) };
  } catch (e) { /* yok say */ }
  cwBuild();
})();
// Varılan etkinlikler. Eski kayıt da hem ev sahibini hem etkinliği belirler.
function partyLoad() {
  try {
    const s = JSON.parse(localStorage.getItem('cade-party') || 'null');
    if (s && Number.isInteger(s.n) && s.n >= 0 && s.n < 1e6) return s.n;
  } catch (e) { /* yok say */ }
  return 0;
}
function partySave(n) {
  if (n >= 1e6) n %= ANIMALS.length * EVENTS.length; // sayaç sınırında iki sıra da bozulmasın
  partyN = n;
  try { localStorage.setItem('cade-party', JSON.stringify({ n, v: 1 })); } catch (e) { /* yok say */ }
}
let partyN = partyLoad();

// ---- yıldız kavanozu ve çıkartma panosu: her yarışın yıldızları kavanoza dökülür, kavanoz dolunca yeni bir çıkartma çıkar
// ve garajdaki panoya yapışır (oyun kapanıp açılsa da kalır). Bir yarış yaklaşık bir kavanoz doldurur.
const JAR_CAP = 30;
// her araç tipinde çıkartma yerleri (araba birimi): tekerleklerin üstünde, yüzden uzakta
const STK_SPOTS = [
  [[-90, -80], [-25, -82], [40, -78]], [[-110, -90], [-45, -92], [15, -90]], [[-95, -84], [-25, -84], [45, -84]],
  [[-55, -64], [15, -64], [-112, -60]], [[30, -84], [-75, -132]], [[-110, -78], [-35, -86], [45, -74]],
  [[-90, -82], [10, -76], [-55, -138]], [[-105, -86], [-25, -84], [45, -82]], [[30, -80], [88, -78]],
  [[-95, -72], [-30, -68]], [[-75, -88], [-10, -88], [110, -82]], [[-110, -82], [-35, -78], [40, -64]],
];
const stkSpots = c => STK_SPOTS[c.body] || STK_SPOTS[0];
const STICKERS = ['🦖', '🚀', '🦄', '🐙', '🍦', '🚒', '🦋', '🐢', '🍓', '⚽', '🐳', '🦁', '🍩', '🚁', '🐸', '🌻', '🧁', '🐧', '🚂', '🦊', '🍉', '👑', '🦒', '🎠'];
const STICKER_NAMES = ['Dinozor', 'Roket', 'Tek boynuzlu at', 'Ahtapot', 'Dondurma', 'İtfaiye', 'Kelebek', 'Kaplumbağa', 'Çilek', 'Top', 'Balina', 'Aslan',
  'Donut', 'Helikopter', 'Kurbağa', 'Ayçiçeği', 'Kek', 'Penguen', 'Tren', 'Tilki', 'Karpuz', 'Taç', 'Zürafa', 'Atlıkarınca'];
const Bank = {
  stars: 0, got: [], fresh: -1,
  load() {
    try {
      const s = JSON.parse(localStorage.getItem('cade-bank') || 'null');
      if (s && Number.isInteger(s.stars) && Array.isArray(s.got)) { this.stars = clamp(s.stars, 0, JAR_CAP - 1); this.got = s.got.filter(i => Number.isInteger(i) && i >= 0 && i < STICKERS.length); this.fresh = Number.isInteger(s.fresh) ? s.fresh : -1; }
    } catch (e) { /* yok say */ }
  },
  save() { try { localStorage.setItem('cade-bank', JSON.stringify({ stars: this.stars, got: this.got, fresh: this.fresh, v: 1 })); } catch (e) { /* yok say */ } },
  // bir yıldız ekle; kavanoz dolduysa yeni çıkartmanın numarasını döndürür
  add() {
    this.stars++;
    let won = -1;
    if (this.stars >= JAR_CAP) {
      this.stars = 0;
      const left = STICKERS.map((_, i) => i).filter(i => !this.got.includes(i));
      won = left.length ? left[0] : randi(0, STICKERS.length - 1); // hepsi toplandıysa yine bir tane (panoya tekrar eklenir)
      this.got.push(won); this.fresh = won;
    }
    this.save();
    return won;
  },
};
Bank.load();
// cam kavanoz: (x, y) taban ortası; fill 0..1
// çıkartmanın düz renkli gölgesi (filtre yok: eski iPad Safari'de de çalışsın)
const SIL = {};
function silhouette(i) {
  if (SIL[i]) return SIL[i];
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d');
  g.font = `72px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(STICKERS[i], 48, 52);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#6b5a8e'; g.fillRect(0, 0, 96, 96);
  return (SIL[i] = c);
}
function drawJar(x, y, fill, t, s = 1, shake = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 40) * 0.12 * shake);
  const w = 64, h = 84;
  ctx.lineJoin = 'round';
  const body = () => { ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h + 14); ctx.quadraticCurveTo(-w / 2, -h + 18, -w / 2, -h + 30); ctx.lineTo(-w / 2, -10); ctx.quadraticCurveTo(-w / 2, 0, -w / 2 + 10, 0);
    ctx.lineTo(w / 2 - 10, 0); ctx.quadraticCurveTo(w / 2, 0, w / 2, -10); ctx.lineTo(w / 2, -h + 30); ctx.quadraticCurveTo(w / 2, -h + 18, w / 2 - 6, -h + 14); ctx.closePath(); };
  body(); ctx.fillStyle = 'rgba(225,245,255,0.75)'; ctx.fill();
  // içindeki yıldızlar
  ctx.save(); body(); ctx.clip();
  const fh = (h - 16) * clamp(fill, 0, 1);
  ctx.fillStyle = '#ffe066'; ctx.fillRect(-w / 2, -fh, w, fh);
  for (let i = 0; i < 14; i++) {
    const sy = -4 - (i >> 2) * 15 - (i % 2) * 5, sx = -w / 2 + 10 + (i % 4) * 15 + ((i >> 2) % 2) * 6;
    if (-sy > fh + 6) continue;
    starPath(sx, sy, 8, 3.8, 5, -Math.PI / 2 + i); ctx.fillStyle = i % 3 ? '#ffd23f' : '#ffb000'; ctx.fill();
  }
  ctx.restore();
  body(); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke();
  ell(-w / 2 + 14, -h + 44, 5, 16, 0, 'rgba(255,255,255,0.8)');
  // kapak
  ctx.beginPath(); rr(-w / 2 + 2, -h + 2, w - 4, 16, 6); ctx.fillStyle = '#ff6b6b'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
function cwPath(sc, k = 1, pen = ctx, points = CW.pts) {
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x * sc * k, y * sc * k);
  pen.closePath();
}
// rm: şekil biriminin (1.0) piksel karşılığı
function drawCustomWheel(rm) {
  const big = rm > 100, hub = rm * Math.min(0.2, CW.minR * 0.28);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = OUT;
  cwPath(rm); ctx.fillStyle = fade(-rm, rm, '#646787', '#393958', '#242138'); ctx.fill();
  if (big) {
    cwPath(rm, 0.925); ctx.strokeStyle = '#ffffff35'; ctx.lineWidth = 6; ctx.stroke();
    cwPath(rm, 0.76); ctx.strokeStyle = '#1c183552'; ctx.lineWidth = 8; ctx.stroke();
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = big ? 9 : 3;
  cwPath(rm, 0.64); ctx.fillStyle = fade(-rm * 0.6, rm * 0.6, '#fff', '#c4e3fb', '#7293c5'); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip();
  for (let i = 0; i < 5; i++) {
    const a = cwAng(i, 5);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * rm, Math.sin(a) * rm); ctx.stroke();
  }
  ctx.restore();
  circ(0, 0, hub, fade(-hub, hub, '#ff929b', '#ff416a', '#c12658'), true);
  ell(-hub * 0.28, -hub * 0.4, hub * 0.32, hub * 0.17, -0.5, '#fff');
  ctx.save(); cwPath(rm, 0.995); ctx.clip();
  ctx.drawImage(artCv, -rm, -rm, rm * 2, rm * 2);
  ctx.restore();
  ctx.lineWidth = big ? 7 : 5; ctx.strokeStyle = OUT;
  cwPath(rm); ctx.stroke();
}

// fit: r = en uzak köşe (simge); değilse r = tekerleğin ortalama yüksekliği
function drawWheel(type, x, y, r, a, fit) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.lineWidth = 5; ctx.strokeStyle = OUT;
  switch (type) {
    case 0:
      ctx.rotate(-a);
      circ(0, 0, r, fade(-r, r, '#595873', '#38374e', '#211e35'), true);
      ctx.lineWidth = 2.5;
      circ(0, 0, r * 0.7, OUT);
      circ(0, 0, r * 0.59, fade(-r * 0.55, r * 0.55, '#fff', '#bddaf1', '#7984ad'), true);
      ctx.strokeStyle = '#8385a3'; ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 3.65, 4.65); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 3.5;
      ctx.rotate(a);
      for (let i = 0; i < 5; i++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, r * 0.54); ctx.stroke(); }
      circ(0, 0, r * 0.24, '#ff5369', true);
      circ(-2, -2, r * 0.08, '#fff');
      break;
    case 1:
      for (let i = 0; i < 14; i++) {
        ctx.save(); ctx.rotate(i * TAU / 14); ctx.beginPath(); rr(-r * 0.13, -r - 7, r * 0.26, 14, 3);
        ctx.fillStyle = '#33323d'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      }
      circ(0, 0, r, '#33323d', true);
      ctx.lineWidth = 3; ctx.strokeStyle = '#55545f'; circ(0, 0, r * 0.8, null, true);
      ctx.lineWidth = 5; ctx.strokeStyle = OUT;
      circ(0, 0, r * 0.5, '#ffcc00', true);
      for (let i = 0; i < 5; i++) circ(Math.cos(i * TAU / 5) * r * 0.3, Math.sin(i * TAU / 5) * r * 0.3, r * 0.07, '#8a6d00');
      break;
    case 2: { // donut
      circ(0, 0, r, '#e0a15a', true);
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const an = i / 40 * TAU; const rad = r * 0.8 + Math.sin(an * 9) * r * 0.07; ctx.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); }
      ctx.closePath(); ctx.fillStyle = '#ff8fc8'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      const sc = ['#fff', '#ffe066', '#6fe3ff', '#7cff8a', '#b388ff'];
      for (let i = 0; i < 12; i++) {
        const an = i * 2.4, rad = r * (0.45 + (i % 3) * 0.12);
        ctx.save(); ctx.translate(Math.cos(an) * rad, Math.sin(an) * rad); ctx.rotate(an * 3);
        ctx.fillStyle = sc[i % 5]; ctx.fillRect(-4, -1.5, 8, 3); ctx.restore();
      }
      ctx.lineWidth = 4; circ(0, 0, r * 0.28, '#6b4a2b', true);
      break;
    }
    case 3: // kare
      ctx.beginPath(); rr(-r, -r, r * 2, r * 2, 7); ctx.fillStyle = '#33323d'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); rr(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1, 4); ctx.fillStyle = '#dfe4ea'; ctx.fill(); ctx.stroke();
      circ(0, 0, r * 0.18, '#ff5a5a', true);
      break;
    case 4: { // çiçek
      const pc = ['#ff6fb5', '#ffd23f', '#6fb7ff', '#ff8a5b', '#b07cff', '#7cdd6b', '#ff6fb5'];
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const an = i * TAU / 7;
        ell(Math.cos(an) * r * 0.58, Math.sin(an) * r * 0.58, r * 0.45, r * 0.3, an, pc[i], true);
      }
      ctx.lineWidth = 4; circ(0, 0, r * 0.42, '#ffd23f', true);
      circ(-r * 0.14, -r * 0.08, 2.5, OUT); circ(r * 0.14, -r * 0.08, 2.5, OUT);
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, r * 0.04, r * 0.16, 0.3, Math.PI - 0.3); ctx.stroke();
      break;
    }
    case 5: // karpuz
      circ(0, 0, r, '#2f8f3a', true);
      circ(0, 0, r * 0.86, '#bff0a0');
      circ(0, 0, r * 0.76, '#ff4d5e');
      for (let i = 0; i < 8; i++) {
        const an = i * TAU / 8;
        ell(Math.cos(an) * r * 0.45, Math.sin(an) * r * 0.45, 3, 5.5, an, '#222');
      }
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(0, 0, r, null, true);
      break;
    case 6: // pizza
      circ(0, 0, r, '#d98c3f', true);
      circ(0, 0, r * 0.8, '#ffd65c');
      ctx.lineWidth = 2; ctx.strokeStyle = '#c47f3a';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * TAU / 6) * r * 0.8, Math.sin(i * TAU / 6) * r * 0.8); ctx.stroke(); }
      for (let i = 0; i < 6; i++) { const an = i * TAU / 6 + 0.5; circ(Math.cos(an) * r * 0.5, Math.sin(an) * r * 0.5, r * 0.13, '#d63a3a'); }
      circ(0, 0, r * 0.12, '#4cc95a');
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(0, 0, r, null, true);
      break;
    case 7: // kurabiye
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) { const an = i / 30 * TAU; const rad = r * (0.95 + Math.sin(an * 7) * 0.05); ctx.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); }
      ctx.closePath(); ctx.fillStyle = '#d9a066'; ctx.fill(); ctx.stroke();
      for (let i = 0; i < 7; i++) { const an = i * 2.1, rad = r * (0.25 + (i % 3) * 0.2); ell(Math.cos(an) * rad, Math.sin(an) * rad, r * 0.12, r * 0.09, an, '#5a3418'); }
      break;
    case 8: // portakal
      circ(0, 0, r, '#ff9a1f', true);
      circ(0, 0, r * 0.84, '#ffe2a8');
      for (let i = 0; i < 8; i++) {
        const a0 = i * TAU / 8 + 0.06, a1 = (i + 1) * TAU / 8 - 0.06;
        ctx.beginPath(); ctx.moveTo(Math.cos((a0 + a1) / 2) * r * 0.12, Math.sin((a0 + a1) / 2) * r * 0.12); ctx.arc(0, 0, r * 0.76, a0, a1); ctx.closePath();
        ctx.fillStyle = '#ffb33a'; ctx.fill();
      }
      ctx.lineWidth = 4; circ(0, 0, r, null, true);
      break;
    case 9: { // plaj topu
      const bc = ['#ff4747', '#fff', '#3d8bff', '#ffd23f', '#fff', '#4cc95a'];
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * TAU / 6, (i + 1) * TAU / 6); ctx.closePath(); ctx.fillStyle = bc[i]; ctx.fill(); }
      ctx.lineWidth = 4; circ(0, 0, r, null, true); circ(0, 0, r * 0.18, '#fff', true);
      break;
    }
    case 10: drawCustomWheel(fit ? r / CW.maxR : r * CW.R / 34); break;
  }
  ctx.restore();
}

function drawPattern(i, col, t) {
  if (!i) return;
  const pc = lum(col) > 0.72 ? 'rgba(60,40,90,0.25)' : 'rgba(255,255,255,0.6)';
  ctx.fillStyle = pc;
  if (i === 1) {
    for (let gy = -330, r = 0; gy <= 0; gy += 40, r++) {
      for (let gx = -190; gx <= 190; gx += 48) {
        const ox = (r % 2) * 24 + hash(gx + gy) * 10;
        circ(gx + ox, gy + hash(gx * 3 + gy) * 10, 9 + hash(gx - gy) * 6, pc);
      }
    }
  } else if (i === 2) {
    for (const y of [-84, -66, -150, -132]) ctx.fillRect(-220, y, 440, y === -84 || y === -150 ? 11 : 6);
  } else if (i === 3) {
    const flame = k => {
      ctx.save(); ctx.translate(170, -72); ctx.scale(k, k); ctx.translate(-170, 72);
      ctx.beginPath(); ctx.moveTo(170, -36); ctx.lineTo(60, -36);
      ctx.quadraticCurveTo(10, -40, -50, -52); ctx.quadraticCurveTo(0, -60, 24, -64);
      ctx.quadraticCurveTo(-20, -76, -76, -82); ctx.quadraticCurveTo(-6, -90, 36, -92);
      ctx.quadraticCurveTo(0, -104, -34, -118); ctx.quadraticCurveTo(46, -116, 80, -106);
      ctx.lineTo(170, -108); ctx.closePath(); ctx.fill(); ctx.restore();
    };
    ctx.fillStyle = '#ff6a00'; flame(1); ctx.fillStyle = '#ffd000'; flame(0.62);
  } else if (i === 4) {
    for (let gy = -320, r = 0; gy <= 0; gy += 38, r++) {
      for (let gx = -190; gx <= 190; gx += 44) { heartPath(gx + (r % 2) * 22, gy, 9); ctx.fillStyle = lum(col) > 0.72 ? '#ff6fb5' : 'rgba(255,255,255,0.65)'; ctx.fill(); }
    }
  } else if (i === 5) {
    for (let gy = -320, r = 0; gy <= 0; gy += 42, r++) {
      for (let gx = -190; gx <= 190; gx += 50) { starPath(gx + (r % 2) * 25, gy, 12, 5.5, 5, -Math.PI / 2 + gx); ctx.fillStyle = lum(col) > 0.72 ? '#ffb000' : '#fff27a'; ctx.fill(); }
    }
  } else if (i === 6) { // zebra
    ctx.fillStyle = lum(col) > 0.35 ? 'rgba(30,28,40,0.75)' : 'rgba(255,255,255,0.8)';
    for (let x = -200; x < 200; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, -340);
      for (let y = -340; y <= 10; y += 20) ctx.lineTo(x + Math.sin(y * 0.05 + x) * 10, y);
      for (let y = 10; y >= -340; y -= 20) ctx.lineTo(x + 16 + Math.sin(y * 0.05 + x + 1) * 8, y);
      ctx.closePath(); ctx.fill();
    }
  } else if (i === 7) { // dama
    for (let y = -340, r = 0; y < 10; y += 26, r++) for (let x = -208, c = 0; x < 210; x += 26, c++) if ((r + c) % 2) ctx.fillRect(x, y, 26, 26);
  } else if (i === 8) { // şimşek
    for (const [x, y] of [[-110, -70], [-30, -110], [50, -70], [-70, -150], [110, -120]]) {
      ctx.beginPath(); ctx.moveTo(x + 6, y - 30); ctx.lineTo(x - 12, y + 4); ctx.lineTo(x, y + 4); ctx.lineTo(x - 6, y + 30); ctx.lineTo(x + 14, y - 6); ctx.lineTo(x + 2, y - 6); ctx.lineTo(x + 10, y - 30); ctx.closePath();
      ctx.fillStyle = '#ffe14d'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    }
  } else if (i === 9) { // inek
    const cc = lum(col) > 0.3 ? '#2d2a3a' : '#fff';
    for (const [x, y, r0] of [[-100, -80, 22], [-20, -140, 18], [40, -70, 26], [110, -110, 16], [-60, -170, 14], [90, -50, 12], [-140, -130, 15]]) {
      ctx.fillStyle = cc; ctx.beginPath();
      for (let k = 0; k <= 12; k++) { const a = k / 12 * TAU; const rad = r0 * (0.8 + hash(x + k) * 0.5); ctx.lineTo(x + Math.cos(a) * rad * 1.2, y + Math.sin(a) * rad); }
      ctx.fill();
    }
  }
}

function eyeBall(x, y, r, px, py, blink, iris) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, blink);
  ctx.lineWidth = 3.5; ctx.strokeStyle = OUT;
  circ(0, 0, r, '#fff', true);
  if (iris) circ(px * r * 0.35, py * r * 0.35, r * 0.55, iris);
  circ(px * r * 0.4, py * r * 0.4, r * 0.42, OUT);
  circ(px * r * 0.4 - r * 0.15, py * r * 0.4 - r * 0.18, r * 0.14, '#fff');
  ctx.restore();
}

function drawFace(c, B, t, honk) {
  const e = B.eye;
  const look = c.look || { x: 0.6 + Math.sin(t * 0.9 + c.seed) * 0.35, y: Math.sin(t * 1.3 + c.seed) * 0.3 };
  const ph = ((t * 1000 + c.seed) % 3400);
  const blink = ph < 130 ? 0.12 : 1;
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
  ctx.lineWidth = 3.5; ctx.strokeStyle = OUT;
  switch (c.face) {
    case 0: eyeBall(-15, 0, 13, look.x, look.y, blink); eyeBall(15, 0, 13, look.x, look.y, blink); break;
    case 1:
      ctx.fillStyle = '#1f1d2b';
      ctx.beginPath(); rr(-33, -12, 29, 22, 9); ctx.fill(); ctx.beginPath(); rr(4, -12, 29, 22, 9); ctx.fill();
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(-18, 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(11, -6); ctx.lineTo(19, 2); ctx.stroke();
      break;
    case 2: {
      const s = 1 + Math.sin(t * 8) * 0.12;
      for (const x of [-16, 16]) { starPath(x, 0, 16 * s, 7 * s); ctx.fillStyle = '#ffd93b'; ctx.fill(); ctx.stroke(); }
      break;
    }
    case 3: {
      const s = 1 + Math.sin(t * 9) * 0.14;
      for (const x of [-16, 16]) { heartPath(x, -1, 12 * s); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.stroke(); }
      break;
    }
    case 4:
      for (const x of [-15, 15]) {
        circ(x, 0, 13, '#fff', true);
        circ(x + 3, 5, 5.5, OUT);
        ctx.beginPath(); ctx.arc(x, 0, 13, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = shade(BODY_COL, -0.2); ctx.fill(); ctx.stroke();
      }
      break;
    case 5: {
      const j1x = Math.sin(t * 13) * 0.7, j1y = Math.cos(t * 11) * 0.7, j2x = Math.sin(t * 9 + 2) * 0.7, j2y = Math.cos(t * 15) * 0.7;
      eyeBall(-17, 2, 11, j1x, j1y, 1); eyeBall(13, -3, 17, j2x, j2y, 1);
      break;
    }
    case 6:
      eyeBall(0, 0, 22, look.x, look.y, blink, '#4cc95a');
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 10, -21); ctx.lineTo(i * 15, -31); ctx.stroke(); }
      break;
    case 7: // şaşkın
      for (const x of [-16, 16]) { circ(x, 0, 16, '#fff', true); circ(x + 2, 0, 4, OUT); }
      ctx.lineWidth = 3; for (const x of [-16, 16]) { ctx.beginPath(); ctx.arc(x, -10, 14, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
      break;
    case 8: // kızgın (komik)
      eyeBall(-15, 2, 12, look.x * 0.5, 0.3, 1); eyeBall(15, 2, 12, look.x * 0.5, 0.3, 1);
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-28, -16); ctx.lineTo(-4, -8); ctx.moveTo(28, -16); ctx.lineTo(4, -8); ctx.stroke();
      break;
    case 9: { // robot
      const g = 0.6 + Math.sin(t * 6) * 0.4;
      for (const x of [-16, 16]) { ctx.beginPath(); rr(x - 12, -10, 24, 20, 4); ctx.fillStyle = '#2d2a3a'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgba(80,255,240,${g})`; ctx.fillRect(x - 8, -5, 16, 10); }
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -26); ctx.stroke(); circ(0, -28, 4, Math.floor(t * 3) % 2 ? '#ff4747' : '#ffd23f', true);
      break;
    }
    case 10: // bıyıklı
      eyeBall(-15, 0, 12, look.x, look.y, blink); eyeBall(15, 0, 12, look.x, look.y, blink);
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-28, -16); ctx.lineTo(-6, -18); ctx.moveTo(28, -16); ctx.lineTo(6, -18); ctx.stroke();
      break;
    case 11: // kahkaha
      ctx.lineWidth = 4.5;
      for (const x of [-15, 15]) { ctx.beginPath(); ctx.moveTo(x - 10, 4); ctx.lineTo(x, -6); ctx.lineTo(x + 10, 4); ctx.stroke(); }
      for (const x of [-22, 22]) { const k = (t * 1.5) % 1; ctx.fillStyle = '#6fc3ff'; circ(x * 1.2, 8 + k * 20, 4 * (1 - k), '#6fc3ff'); }
      break;
  }
  ctx.restore();

  if (c.face === 4) { // uykucu: z z z
    for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ctx.globalAlpha = 1 - k;
      text('z', e.x + 20 + k * 40, e.y - 25 - k * 50, 16 + k * 14, '#fff', { stroke: OUT, lw: 5 }); }
    ctx.globalAlpha = 1;
  }

  if (!B.mouth) return;
  const m = B.mouth;
  ctx.save(); ctx.translate(m.x, m.y); ctx.scale(m.s, m.s);
  ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.lineCap = 'round';
  if (honk > 0) {
    const o = 0.7 + Math.sin(t * 30) * 0.3;
    ell(0, 0, 11, 13 * o, 0, '#7a1f2b', true);
    ell(0, 6 * o, 6, 4 * o, 0, '#ff7a8a');
  } else switch (c.face) {
    case 2: ctx.beginPath(); ctx.arc(0, -4, 13, 0.1, Math.PI - 0.1); ctx.closePath(); ctx.fillStyle = '#7a1f2b'; ctx.fill(); ctx.stroke();
      ell(0, 4, 6, 3.5, 0, '#ff7a8a'); break;
    case 4: ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.stroke(); break;
    case 5: {
      ctx.beginPath(); ctx.arc(0, -6, 14, 0.2, Math.PI - 0.2); ctx.stroke();
      const w = Math.sin(t * 10) * 0.25;
      ctx.save(); ctx.translate(2, 6); ctx.rotate(w);
      ctx.beginPath(); rr(-7, -2, 14, 20, 7); ctx.fillStyle = '#ff6f8a'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 12); ctx.lineWidth = 2; ctx.stroke();
      ctx.restore(); break;
    }
    case 6: case 8:
      ctx.beginPath(); ctx.moveTo(-15, -4); ctx.quadraticCurveTo(0, 16, 15, -4); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2; for (const x of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(x, -3); ctx.lineTo(x, 5); ctx.stroke(); }
      break;
    case 7: ell(0, 0, 7, 9, 0, '#7a1f2b', true); break;
    case 9: ctx.beginPath(); rr(-14, -6, 28, 12, 3); ctx.fillStyle = '#c3cad6'; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2; for (const x of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x, 6); ctx.stroke(); } break;
    case 10:
      ctx.beginPath(); ctx.arc(0, -2, 10, 0.3, Math.PI - 0.3); ctx.stroke();
      ctx.save(); ctx.translate(0, -12); ctx.rotate(Math.sin(t * 6) * 0.08);
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(-10, -10, -26, -6, -30, 4); ctx.bezierCurveTo(-22, 0, -12, 6, 0, 2);
      ctx.bezierCurveTo(12, 6, 22, 0, 30, 4); ctx.bezierCurveTo(26, -6, 10, -10, 0, -2); ctx.closePath();
      ctx.fillStyle = '#5a3418'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      break;
    case 11: {
      const o = 0.8 + Math.sin(t * 18) * 0.2;
      ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(16, -6); ctx.quadraticCurveTo(14, 16 * o, 0, 16 * o); ctx.quadraticCurveTo(-14, 16 * o, -16, -6); ctx.closePath();
      ctx.fillStyle = '#7a1f2b'; ctx.fill(); ctx.stroke(); ell(0, 9 * o, 7, 4, 0, '#ff7a8a'); ctx.fillStyle = '#fff'; ctx.fillRect(-12, -5, 24, 4);
      break;
    }
    default: ctx.beginPath(); ctx.arc(0, -6, 13, 0.25, Math.PI - 0.25); ctx.stroke();
      ctx.fillStyle = 'rgba(255,110,140,0.45)'; circ(-18, -6, 6, 'rgba(255,110,140,0.45)'); circ(18, -6, 6, 'rgba(255,110,140,0.45)');
  }
  ctx.restore();
}
let BODY_COL = '#ff4747';

function drawHat(i, t) {
  ctx.lineWidth = 4.5; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
  switch (i) {
    case 1:
      ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-36, -42); ctx.lineTo(-18, -22); ctx.lineTo(0, -50); ctx.lineTo(18, -22); ctx.lineTo(36, -42); ctx.lineTo(32, 0); ctx.closePath();
      ctx.fillStyle = fade(-50, 0, '#fffac2', '#ffdd40', '#ff951f'); ctx.fill(); ctx.stroke();
      box(-30, -7, 60, 6, 3, '#ffe981');
      ctx.lineWidth = 3; circ(-36, -44, 5, '#ff4d6d', true); circ(0, -52, 6, '#4dabf7', true); circ(36, -44, 5, '#4cc95a', true);
      circ(0, -12, 6, '#ff4d6d', true);
      break;
    case 2:
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(0, -74); ctx.lineTo(26, 0); ctx.closePath();
      ctx.fillStyle = fade(-74, 0, '#6fe9ff', '#3673ef'); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#ffdf48';
      for (let k = 0; k < 4; k++) { ctx.save(); ctx.translate(0, -12 - k * 18); ctx.rotate(-0.4); ctx.fillRect(-40, -4, 80, 8); ctx.restore(); }
      ctx.restore(); ctx.stroke();
      circ(0, -76, 10, '#ff6fb5', true); circ(-3, -79, 3, '#ffdbec');
      break;
    case 3:
      ctx.beginPath(); rr(-26, -46, 52, 44, 14); ctx.fillStyle = '#a0612b'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5b3414'; ctx.fillRect(-25, -16, 50, 9);
      ctx.beginPath(); ctx.moveTo(-58, -6); ctx.quadraticCurveTo(-60, -18, -48, -14); ctx.quadraticCurveTo(0, -2, 48, -14);
      ctx.quadraticCurveTo(60, -18, 58, -6); ctx.quadraticCurveTo(0, 8, -58, -6); ctx.closePath(); ctx.fillStyle = '#b8742f'; ctx.fill(); ctx.stroke();
      starPath(0, -30, 9, 4); ctx.fillStyle = '#ffd23f'; ctx.fill();
      break;
    case 4:
      ctx.fillStyle = '#fff';
      ctx.beginPath(); rr(-24, -20, 48, 20, 4); ctx.fill(); ctx.stroke();
      circ(-18, -34, 18, '#fff', true); circ(18, -34, 18, '#fff', true); circ(0, -46, 23, '#fff', true);
      ctx.fillRect(-20, -30, 40, 14);
      break;
    case 5: {
      ctx.beginPath(); ctx.arc(0, 0, 28, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = '#ff4747'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-10, -30, 10, 30); ctx.fillStyle = '#3d8bff'; ctx.fillRect(10, -30, 20, 30); ctx.restore();
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, -40); ctx.stroke();
      const w = Math.cos(t * 25) * 34;
      ell(w / 2, -42, Math.abs(w / 2) + 2, 6, 0, '#4cc95a', true);
      ell(-w / 2, -42, Math.abs(w / 2) + 2, 6, 0, '#ff9f1c', true);
      circ(0, -42, 4, OUT);
      break;
    }
    case 6:
      for (const s of [-1, 1]) {
        ctx.save(); ctx.translate(s * 14, -4); ctx.rotate(s * 0.25 + Math.sin(t * 5 + s) * 0.12);
        ell(0, -32, 12, 34, 0, '#fff', true); ell(0, -30, 6, 24, 0, '#ffb3cf');
        ctx.restore();
      }
      ctx.beginPath(); rr(-28, -8, 56, 10, 5); ctx.fillStyle = '#ff6fb5'; ctx.fill(); ctx.stroke();
      break;
    case 7:
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 22, -14); ctx.quadraticCurveTo(s * 52, -18, s * 50, -58); ctx.quadraticCurveTo(s * 40, -30, s * 18, -28); ctx.closePath();
        ctx.fillStyle = '#fff3d6'; ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, 30, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = '#aab2bf'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); rr(-32, -8, 64, 10, 4); ctx.fillStyle = '#ffcc33'; ctx.fill(); ctx.stroke();
      for (const x of [-18, 0, 18]) circ(x, -3, 2.5, OUT);
      break;
    case 8: // korsan
      ctx.beginPath(); ctx.moveTo(-54, -4); ctx.quadraticCurveTo(-40, -60, 0, -56); ctx.quadraticCurveTo(40, -60, 54, -4); ctx.quadraticCurveTo(0, -18, -54, -4); ctx.closePath();
      ctx.fillStyle = '#2d2a3a'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-46, -10); ctx.quadraticCurveTo(0, -24, 46, -10); ctx.stroke();
      circ(0, -36, 9, '#fff'); ctx.fillStyle = '#fff'; ctx.fillRect(-5, -30, 10, 7);
      circ(-3, -37, 2.5, OUT); circ(3, -37, 2.5, OUT);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -22); ctx.lineTo(12, -14); ctx.moveTo(12, -22); ctx.lineTo(-12, -14); ctx.stroke();
      break;
    case 9: // cadı
      ctx.beginPath(); ctx.moveTo(-24, -10); ctx.lineTo(4, -74); ctx.quadraticCurveTo(22, -86, 30, -70); ctx.quadraticCurveTo(18, -74, 14, -64); ctx.lineTo(24, -10); ctx.closePath();
      ctx.fillStyle = '#7b4bc4'; ctx.fill(); ctx.stroke();
      ell(0, -6, 52, 9, 0, '#7b4bc4', true);
      ctx.fillStyle = '#4cc95a'; ctx.fillRect(-23, -22, 46, 9);
      starPath(2, -44, 9, 4); ctx.fillStyle = '#ffd23f'; ctx.fill();
      break;
    case 10: // baret
      ctx.beginPath(); ctx.arc(0, -4, 30, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = '#ffcc00'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); rr(-40, -8, 80, 10, 5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); rr(-6, -34, 12, 28, 4); ctx.fillStyle = '#ffe066'; ctx.fill(); ctx.stroke();
      circ(18, -20, 6, '#fff7a8', true);
      break;
    case 11: { // saksı çiçek
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-28, -34); ctx.lineTo(28, -34); ctx.lineTo(22, 0); ctx.closePath(); ctx.fillStyle = '#d9773a'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); rr(-32, -42, 64, 12, 4); ctx.fill(); ctx.stroke();
      const sw = Math.sin(t * 3) * 0.15;
      ctx.save(); ctx.translate(0, -42); ctx.rotate(sw);
      ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke();
      ell(10, -22, 12, 6, -0.5, '#4cc95a');
      ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t; ell(Math.cos(a) * 14, -50 + Math.sin(a) * 14, 11, 7, a, '#ff6fb5', true); }
      circ(0, -50, 9, '#ffd23f', true);
      ctx.restore();
      break;
    }
    case 12: { // lastik ördek
      const b = Math.sin(t * 5) * 3;
      ctx.save(); ctx.translate(0, b);
      ell(0, -18, 30, 18, 0, '#ffe14d', true);
      ctx.beginPath(); ctx.moveTo(-26, -24); ctx.lineTo(-40, -36); ctx.lineTo(-24, -32); ctx.closePath(); ctx.fillStyle = '#ffe14d'; ctx.fill(); ctx.stroke();
      circ(12, -42, 16, '#ffe14d', true);
      ctx.beginPath(); ctx.moveTo(26, -44); ctx.quadraticCurveTo(42, -42, 40, -36); ctx.quadraticCurveTo(32, -32, 26, -36); ctx.closePath(); ctx.fillStyle = '#ff9a1f'; ctx.fill(); ctx.stroke();
      circ(16, -46, 3, OUT);
      ctx.restore();
      break;
    }
    case 13: // noel baba
      ctx.beginPath(); ctx.moveTo(-26, -8); ctx.quadraticCurveTo(-10, -70, 30, -60); ctx.quadraticCurveTo(40, -54, 44, -36); ctx.quadraticCurveTo(20, -46, 26, -8); ctx.closePath();
      ctx.fillStyle = '#ff3b3b'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); rr(-32, -14, 64, 16, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
      circ(44, -34, 10, '#fff', true);
      break;
    case 14: { // tek boynuz
      ctx.fillStyle = '#ff6fb5';
      for (let i = 0; i < 4; i++) { ell(-22 - i * 6, -6 + i * 8, 10, 14, 0.5, ['#ff6fb5', '#ffd23f', '#6fe3ff', '#b388ff'][i], true); }
      ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(4, -78); ctx.lineTo(16, -4); ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 3; for (let k = 1; k < 4; k++) { const y = -4 - k * 18; ctx.beginPath(); ctx.moveTo(-12 + k * 4, y + 6); ctx.lineTo(14 - k * 3, y - 2); ctx.stroke(); }
      circ(4, -80, 4, '#fff');
      break;
    }
    case 15: { // palyaço peruğu
      const pc = ['#ff4747', '#ffd23f', '#4cc95a', '#3d8bff', '#ff6fb5', '#ff9f1c', '#9b5de5'];
      ctx.lineWidth = 3;
      for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; circ(Math.cos(a) * 38, -6 + Math.sin(a) * 30, 17 + Math.sin(t * 6 + i) * 1.5, pc[i % 7], true); }
      circ(0, -30, 22, pc[3], true);
      break;
    }
  }
}

function wheelXs(c) {
  const ws = BODIES[c.body].wheels;
  return c.wheels === 1 && ws.length > 2 ? [ws[0], ws[ws.length - 1]] : ws;
}
// kendi tekerleğinde yolun tümseklerinden gelen iniş-çıkış ve sallanma
function customRide(c) {
  const B = BODIES[c.body], ws = wheelXs(c), n = ws.length;
  const wsc = B.wscale && n === B.wheels.length ? B.wscale : null;
  const dyAt = i => { const k = wsc ? wsc[i] : 1; return CW.R * k * cwH(c.wheelA / k + i * CW_PHASE) - 34 * k; };
  const rear = dyAt(0), front = dyAt(n - 1);
  return { dy: (rear + front) / 2, pitch: -Math.atan2(front - rear, ws[n - 1] - ws[0]), xm: (ws[0] + ws[n - 1]) / 2 };
}
// tekerleğe göre gövdenin yüksekliği: büyük tekerlek kaldırır, kare/kendi tekerlek zıplatır
function carRide(c) {
  const wr = WHEEL_R[c.wheels];
  const lift = (wr - 30) * 1.6;
  let sqb = 0, pitch = 0, pivX = 0;
  if (c.wheels === 3) { const a = c.wheelA % (Math.PI / 2); sqb = wr * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) - 1); }
  else if (c.wheels === 10) { const rd = customRide(c); sqb = rd.dy; pitch = rd.pitch; pivX = rd.xm; }
  return { wr, lift, sqb, pitch, pivX };
}
/* Arabayı çiz. (x,y) yer teması, s ölçek. o.noHat: şapkayı çizme (kuledeki en üstteki arkadaş takıyor) */
function drawCar(c, x, y, s, o = {}) {
  const t = o.t || 0;
  const B = BODIES[c.body];
  const col = COLORS[c.color][0];
  BODY_COL = col;
  const { wr, lift, sqb, pitch, pivX } = carRide(c);
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  const sq = c.squash || 0;
  ctx.scale(1 + sq * 0.22, 1 - sq * 0.22);
  if (o.rot) { ctx.translate(0, -90); ctx.rotate(o.rot); ctx.translate(0, 90); }
  ctx.translate(0, -lift - sqb + (o.bob || 0));
  if (pitch) { ctx.translate(pivX, lift - wr); ctx.rotate(pitch); ctx.translate(-pivX, wr - lift); }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // canavar tekerlek amortisörleri
  if (c.wheels === 1) {
    ctx.lineWidth = 6; ctx.strokeStyle = '#555';
    for (const wx of wheelXs(c)) { ctx.beginPath(); ctx.moveTo(wx, -40); ctx.lineTo(wx, -30 + lift); ctx.stroke(); }
  }
  if (B.back) B.back(c, t, col);
  ctx.beginPath(); B.path();
  ctx.lineWidth = 10; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.clip();
  drawPattern(c.pattern, col, t);
  // Boyanın alt kıvrımı, üst kenar ışığı ve garajdaki kısa cila parlaması.
  ctx.fillStyle = fade(-170, -22, '#ffffff63', '#ffffff00', '#48194d08', '#410e4b58');
  ctx.fillRect(-220, -220, 440, 240);
  ctx.beginPath(); B.path(); ctx.strokeStyle = '#ffffff52'; ctx.lineWidth = 7; ctx.stroke();
  ink('M-174 -106 Q-100 -75 48 -96 T184 -92 L184 -83 Q-52 -62 -174 -93 Z', '#ffffff3b', null);
  if (o.shine > 0) {
    ctx.save(); ctx.translate(240 - o.shine * 540, 0); ctx.rotate(0.42);
    ctx.fillStyle = '#ffffff85'; ctx.fillRect(0, -320, 24, 450); ctx.fillRect(34, -320, 8, 450); ctx.restore();
  }
  for (const m of c.mud) { circ(m.x, m.y, m.r, '#7a4a1e'); circ(m.x + m.r * 0.3, m.y - m.r * 0.3, m.r * 0.3, '#9a6a3a'); }
  ctx.restore();
  B.details(c, t, col, c.honkT);
  // garajda yapıştırılan çıkartmalar: ayrıntıların üstünde, gövdenin içinde, yüzün ve tekerleklerin altında
  if (c.stickers && c.stickers.length) {
    const sp = stkSpots(c);
    ctx.save(); ctx.beginPath(); B.path(); ctx.clip();
    c.stickers.forEach((i, k) => {
      if (!sp[k]) return;
      ctx.save(); ctx.translate(sp[k][0], sp[k][1]); ctx.rotate((k - 1) * 0.25);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; circ(0, 0, 26, '#fff', true); emoji(STICKERS[i], 0, 2, 37); ctx.restore();
    });
    ctx.restore();
  }
  drawFace(c, B, t, c.honkT);

  // şapka
  if (c.hat && !o.noHat) {
    ctx.save(); ctx.translate(B.hat.x, B.hat.y - c.hatLift); ctx.rotate(Math.sin(t * 3) * 0.05 - c.hatLift * 0.004);
    drawHat(c.hat, t); ctx.restore();
  }
  // tekerlekler
  const ws = wheelXs(c), wsc = B.wscale && ws.length === B.wheels.length ? B.wscale : null;
  ws.forEach((wx, i) => { const k = wsc ? wsc[i] : 1; drawWheel(c.wheels, wx, -wr * k + lift, wr * k, c.wheelA / k + (c.wheels === 10 ? i * CW_PHASE : 0)); });
  ctx.restore();
}

function carAnchor(c, x, y, s, which) {
  const B = BODIES[c.body]; const wr = WHEEL_R[c.wheels]; const lift = (wr - 30) * 1.6;
  const a = B[which];
  return { x: x + a.x * s, y: y + (a.y - lift) * s };
}
function carTop(c, x, y, s) {
  const B = BODIES[c.body]; const wr = WHEEL_R[c.wheels]; const lift = (wr - 30) * 1.6;
  return { x: x + B.hat.x * s, y: y + (B.hat.y - lift - (c.hat ? 50 : 0)) * s };
}

// ---- egzoz izi
function emitTrail(c, x, y, s, dt, worldVX, acc) {
  const a = carAnchor(c, x, y, s, 'trail');
  c.trailAcc = (c.trailAcc || 0) + dt;
  const every = [0.07, 0.016, 0.07, 0.11, 0.09, 0.09, 0.14, 0.05, 0.02, 0.08, 0.05, 0.1][c.trail];
  while (c.trailAcc > every) {
    c.trailAcc -= every;
    switch (c.trail) {
      case 0: addP({ x: a.x, y: a.y, vx: worldVX - 40, vy: rand(-30, -10), size: rand(6, 10) * s * 1.6, grow: 30 * s, life: 0.8, col: 'rgba(200,200,210,0.8)' }); break;
      case 1: RIB.push({ x: a.x, source: a.x, y: a.y, vx: worldVX - 30, life: 0.7, s }); break;
      case 2: addP({ kind: 'bubble', x: a.x, y: a.y, vx: worldVX * 0.6 - 30 + rand(-20, 20), vy: rand(-90, -40), size: rand(6, 14) * s * 1.5, life: 1.2 }); break;
      case 3: addP({ kind: 'heart', x: a.x, y: a.y, vx: worldVX * 0.6 - 30, vy: rand(-90, -50), size: rand(7, 11) * s * 1.5, life: 1.1, col: pick(['#ff4d79', '#ff8fb8', '#ff2f5f']) }); break;
      case 4: addP({ kind: 'star', x: a.x, y: a.y, vx: worldVX * 0.6 - 40, vy: rand(-80, -20), size: rand(7, 12) * s * 1.5, life: 1.0, col: pick(['#ffd93b', '#fff27a', '#ffb000']), vr: rand(-6, 6) }); break;
      case 5: addP({ x: a.x, y: a.y, vx: worldVX * 0.5 - 50, vy: rand(-30, 0), size: rand(10, 16) * s * 1.6, grow: 40 * s, life: 0.9, col: pick(['rgba(140,200,60,0.75)', 'rgba(170,220,80,0.7)', 'rgba(110,170,40,0.7)']) }); break;
      case 6: addP({ kind: 'note', x: a.x, y: a.y, vx: worldVX * 0.6 - 30, vy: rand(-90, -50), size: rand(22, 32) * s * 1.4, life: 1.2, col: pick(['#ff6fb5', '#3d8bff', '#9b5de5', '#ff9f1c']) }); break;
      case 7: addP({ kind: 'confetti', x: a.x, y: a.y, vx: worldVX * 0.6 + rand(-80, 20), vy: rand(-200, -60), g: 300, size: rand(8, 13) * s * 1.4, life: 1.1, col: pick(['#ff4747', '#ffd23f', '#4cc95a', '#3d8bff', '#ff6fb5']), rot: rand(0, TAU), vr: rand(-8, 8) }); break;
      case 8: addP({ x: a.x, y: a.y + rand(-6, 6) * s, vx: worldVX - 120, vy: rand(-40, 10), size: rand(10, 16) * s * 1.4, grow: -18 * s, life: 0.45, col: pick(['#ff6a00', '#ffd000', '#ff3b00', '#ffae00']) }); break;
      case 9: addP({ kind: 'flake', x: a.x, y: a.y, vx: worldVX * 0.6 - 30, vy: rand(-60, 20), size: rand(7, 11) * s * 1.5, life: 1.2, vr: rand(-3, 3) }); break;
      case 10: addP({ kind: 'drop', x: a.x, y: a.y, vx: worldVX * 0.7 - 60 + rand(-30, 30), vy: rand(-220, -100), g: 900, size: rand(5, 8) * s * 1.5, life: 0.9 }); break;
      case 11: addP({ kind: 'flower', x: a.x, y: a.y, vx: worldVX * 0.6 - 30, vy: rand(-70, -20), size: rand(7, 10) * s * 1.5, life: 1.2, vr: rand(-4, 4), col: pick(['#ff6fb5', '#ffffff', '#b388ff', '#ffd23f']) }); break;
    }
  }
}

// ---- araba fiziği (şapka, sıkışma, korna zamanlayıcısı)
function updateCarAnim(c, dt) {
  c.honkT = Math.max(0, c.honkT - dt);
  c.squash *= Math.pow(0.002, dt);
  if (Math.abs(c.squash) < 0.01) c.squash = 0;
  c.hatV += (-c.hatLift * 160 - c.hatV * 9) * dt;
  c.hatLift += c.hatV * dt;
}
function honk(c, x, y, s) {
  Snd.horn(c.horn);
  c.honkT = 0.55; c.squash = -0.35; c.hatV += 260;
  const top = carTop(c, x, y, s);
  comic(HORN_TXT[c.horn], top.x + 40, top.y - 30, pick(['#ffd93b', '#ff6fb5', '#6fe3ff', '#9dff6f']), 62 * Math.max(0.8, s));
  if (c.horn === 3) for (let i = 0; i < 6; i++) {
    const a = carAnchor(c, x, y, s, 'trail');
    addP({ x: a.x, y: a.y, vx: rand(-200, -60), vy: rand(-60, 20), size: rand(14, 22), grow: 50, life: 1, col: 'rgba(140,200,60,0.75)' });
  }
}

// ============================================================ düğmeler
// Simgeler 100 birimlik düğmeye göre çizilir. İpuçları da aynı resimleri kullanır.
function drawSymbol(icon, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 50, r / 50);
  ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (icon) {
    case '▶️':
      ink('M-17 -23 Q-17 -32 -8 -27 L29 -5 Q37 0 29 6 L-8 28 Q-17 33 -17 23 Z', '#fffef3', '#165a54', 4.5);
      break;
    case '✅': case '✖️': case '↩️': {
      const d = icon === '✅' ? 'M-24 0 L-8 17 L25 -21' :
        icon === '✖️' ? 'M-19 -19 L19 19 M19 -19 L-19 19' : 'M-6 -27 L-24 -10 L-6 7 M-20 -10 H9 C34 -10 32 22 10 22 H-8';
      ink(d, null, OUT, 18); ink(d, null, '#fff', 11); break;
    }
    case '🏁': ctx.rotate(0.17); drawFlag(t); break;
    case '🎲':
      ctx.rotate(-0.25);
      box(-27, -22, 54, 53, 11, '#9ca7ce', OUT, 4);
      box(-27, -30, 54, 53, 11, '#fffdf1', OUT, 4);
      for (const a of [-13, 13]) for (const b of [-16, 10]) circ(a, b, 5, OUT);
      circ(0, -3, 5, '#ff496c');
      break;
    case '📯':
      ctx.rotate(-0.45);
      ink('M-16 -7 Q7 -7 20 -25 V24 Q8 7 -16 7Z', fade(-21, 21, '#fffce1', '#ffde31', '#fb843e'));
      box(14, -27, 11, 54, 5, '#ffde36', OUT, 4);
      circ(-21, 0, 14, '#f83f66', true); circ(-25, -5, 4, '#ffb8be');
      ink('M33 -11 L39 -15 M33 0 H42 M33 11 L39 15', null, OUT, 3.5);
      break;
    case '🚀':
      ctx.rotate(0.73);
      ink('M-10 15 Q-13 30 0 42 Q14 29 9 15Z', '#ffb42c');
      ink('M-15 -1 Q-30 6 -26 26 L-8 16 H8 L26 26 Q30 6 15 -1', '#ff4259');
      ink('M0 -39 Q-26 -21 -12 18 H12 Q26 -21 0 -39Z', fade(-36, 20, '#fff', '#fff', '#adcaed'));
      ink('M-12 -24 Q-7 -35 0 -39 Q8 -33 12 -24Z', '#fa4866', OUT, 3);
      circ(0, -6, 9, '#45c9ff', true); circ(-3, -9, 3, '#fff');
      break;
    case '🏠':
      box(-25, -11, 50, 42, 4, '#fff3ce', OUT, 5);
      ink('M-35 -7 L0 -36 L35 -7 L28 1 L0 -21 L-28 1 Z', '#ff6663', OUT, 5);
      box(-8, 6, 16, 25, 4, '#65ccff', OUT, 4); break;
    case '🔊': case '🔇':
      ink('M-32 -11 H-21 L-4 -26 V26 L-21 11 H-32 Z', '#fff', '#fff', 5);
      ink(icon === '🔊' ? 'M9 -14 Q22 0 9 14 M20 -24 Q43 0 20 24' : 'M11 -12 L33 12 M33 -12 L11 12', null, '#fff', 7);
      break;
    case '🎨':
      [0, 2, 3, 4, 6].forEach((ci, i) => {
        const a = i / 5 * TAU - Math.PI / 2 + t * 0.5;
        ctx.lineWidth = 3; circ(Math.cos(a) * 24, Math.sin(a) * 24, 10, COLORS[ci][0], true);
      });
      circ(0, 0, 13, COLORS[car.color][0], true); circ(-4, -4, 4, '#ffffffb0'); break;
    case '🎩': {
      const k = car.hat === 11 ? 0.5 : 0.64;
      ctx.translate(0, 21); ctx.scale(k, k); drawHat(car.hat || 1, t); break;
    }
    case '🚙': {
      const mini = { ...car, hat: 0, squash: 0 };
      drawCar(mini, 0, 19, fitCar(mini, 0.225, 54), { t }); break;
    }
    case '🐞':
      ctx.rotate(0.35);
      ink('M-5 -23 L-14 -36 M5 -23 L14 -36', null);
      circ(0, -17, 15, OUT);
      ell(0, 5, 23, 26, 0, '#ff4554', true);
      ink('M0 -20 V29', null);
      for (const a of [-10, 10]) { circ(a, 0, 5, OUT); circ(a, 15, 4, OUT); }
      circ(-6, -25, 2.8, '#fff'); circ(6, -25, 2.8, '#fff');
      break;
    case '😜':
      circ(0, 0, 30, fade(-30, 30, '#fff68b', '#ffbf23'), true);
      if (Math.sin(t * 3) > 0.8) ink('M-18 -6 Q-12 -14 -6 -6', null);
      else ell(-12, -7, 4, 6, 0, OUT);
      circ(12, -8, 10, '#fff', true); circ(11, -7, 5, OUT);
      ink('M-15 7 Q0 12 15 7 Q1 33 -15 7Z', OUT);
      ink('M-1 13 Q13 9 14 15 C15 30 -1 28 -1 13Z', '#ff6a8e', OUT, 2.5);
      break;
    case '🌈':
      for (const [i, c] of ['#ff436c', '#ff9e26', '#ffe955', '#49d990', '#4685ff', '#9165d9'].entries()) {
        ctx.beginPath(); ctx.arc(0, 12, 34 - 5 * i, Math.PI, TAU);
        ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.stroke();
      }
      for (const a of [-24, 24]) { circ(a, 12, 10, '#fff'); circ(a - 8, 16, 7, '#fff'); circ(a + 8, 16, 7, '#fff'); }
      break;
    default: emoji(icon, 0, 0, 52);
  }
  ctx.restore();
}
class Button {
  constructor(o) { Object.assign(this, { r: 50, bg: '#4dabf7', press: 0, wiggle: 0, visible: true, grow: 1, rest: 0 }, o); }
  hit(p) { return this.visible && this.grow > 0.5 && Math.hypot(p.x - this.x, p.y - this.y) < this.r * 1.08; }
  // görünürken "pıt" diye büyüyerek çıkar
  popIn() { this.visible = true; this.grow = 0; }
  draw(t) {
    if (!this.visible) return;
    this.press = Math.max(0, this.press - 1 / 60 * 5);
    this.grow = Math.min(1, this.grow + 1 / 60 * 3);
    // calm: başka bir oyun sürerken küçük ve kıpırtısız bekler (yine basılır)
    this.rest = clamp(this.rest + (this.calm ? 1 : -1) / 60 * 4, 0, 1);
    const g = this.grow, el = g >= 1 ? 1 : this.calm ? g : 1 - Math.cos(g * Math.PI * 2.5) * Math.pow(1 - g, 2.2);
    const hov = this.hover ? 1.06 : 1;
    const pulse = this.pulse && !this.calm ? 1 + Math.sin(t * 5) * 0.06 : 1;
    const sc = (1 - this.press * 0.18) * hov * pulse * el * (1 - this.rest * 0.28);
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(sc, sc);
    ctx.rotate(Math.sin(t * 2 + this.x) * 0.03 * (1 - this.rest) + (this.press ? Math.sin(this.press * 20) * 0.15 : 0));
    const r = this.r, rim = r > 42 ? 5 : 3.5;
    circ(0, r * 0.12, r + rim, '#2924404d');
    ctx.lineWidth = rim; ctx.strokeStyle = '#fffdf4';
    circ(0, 0, r, this.bg, true);
    circ(0, 0, r - rim / 2, fade(-r, r, '#ffffff69', '#ffffff00', '#2e155338'));
    ctx.lineWidth = 0.08 * r; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffffffab';
    ctx.beginPath(); ctx.arc(0, 0, 0.82 * r, 3.84, 4.58); ctx.stroke();
    circ(-0.73 * r, -0.37 * r, 0.045 * r, '#ffffffab');
    ctx.lineWidth = 0.07 * r; ctx.strokeStyle = '#36175325';
    ctx.beginPath(); ctx.arc(0, 0, 0.89 * r, 0.65, 2.49); ctx.stroke();
    if (this.drawIcon) this.drawIcon(t, r);
    else if (this.icon) drawSymbol(this.icon, 0, 0, r, t);
    ctx.restore();
  }
}
function drawRoundIconWheel(type, r, t) {
  drawWheel(type, 0, 0, r * 0.62 / (type === 1 ? 1.15 : 1), t * 2, true);
}

// ============================================================ arka planlar
function drawSky(th = THEMES.gunduz) {
  ctx.fillStyle = fade(0, 400, ...th.sky);
  ctx.fillRect(0, 0, W, 440);
}
function drawSun(x, y, t) {
  ctx.save(); ctx.translate(x, y);
  glow(0, 0, 152, '#fff998ce');
  ctx.save(); ctx.rotate(t * 0.23);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    box(-6, -83 - 4 * Math.sin(t * 2 + i), 12, 21, 6, '#ffdc47', '#fffab7', 3);
  }
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = '#fff8bd';
  circ(0, 0, 55, fade(-54, 54, '#fff684', '#ffdd37', '#ffac28'), true);
  ell(-20, -35, 13, 5, -0.5, '#fffbc4');
  circ(-36, -22, 4, '#fffbd2');
  ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-18, -6, 8, Math.PI + 0.3, TAU - 0.3); ctx.stroke();
  ctx.beginPath(); ctx.arc(18, -6, 8, Math.PI + 0.3, TAU - 0.3); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 8, 20, 0.3, Math.PI - 0.3); ctx.stroke();
  circ(-32, 10, 8, 'rgba(255,120,120,0.5)'); circ(32, 10, 8, 'rgba(255,120,120,0.5)');
  ctx.restore();
}
function drawButterfly(x, y, t, col) {
  const f = Math.abs(Math.sin(t * 14)) * 0.8 + 0.2;
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
  for (const sx of [-1, 1]) { ctx.save(); ctx.scale(sx * f, 1); ell(9, -5, 10, 8, 0.4, col, true); ell(7, 6, 7, 5, -0.4, col, true); ctx.restore(); }
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 9); ctx.stroke();
  ctx.restore();
}
function drawCloud(x, y, s, th = THEMES.gunduz) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ink('M-16 20 C-59 13 -41 -36 -8 -29 C5 -82 76 -76 80 -28 C119 -43 144 15 100 21 Q48 26 -16 20Z',
    fade(-34, 24, th.cloud, th.cloud, th.mist), null);
  ink('M-20 9 Q-5 16 22 11 T67 9', null, '#ffffff47', 4);
  ctx.restore();
}
function drawClouds(off, th) {
  const cl = [[100, 92, 1], [430, 180, 0.75], [760, 92, 1.15], [1060, 175, 0.85], [1420, 120, 1]];
  const span = W + 500;
  for (const c of cl) {
    const x = ((c[0] - off) % span + span) % span - 250;
    drawCloud(x, c[1], c[2], th);
  }
}
function drawHills(off, baseY, amp, col, f) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 440);
  for (let x = 0; x <= W + 16; x += 16) {
    const u = x + off;
    ctx.lineTo(x, baseY - amp * (0.6 * Math.sin(u * f) + 0.4 * Math.sin(u * f * 2.3 + 1)));
  }
  ctx.lineTo(W, 440); ctx.closePath(); ctx.fill();
}
function drawValley(dist, th) {
  const off = dist * 0.095;
  for (let i = Math.floor(off / 264) - 1; i * 264 - off < W + 240; i++) {
    ctx.save(); ctx.translate(i * 264 - off, 380);
    ctx.scale(1, (0.55 + hash(i + 8) * 0.5) * (th === THEMES.kar ? 1.2 : 1));
    ink('M-215 0 L-48 -144 Q0 -211 45 -151 L211 0Z', fade(-175, 0, th.peak, th.sky[th.sky.length - 1]), null);
    ink('M-5 -177 Q19 -183 45 -151 L211 0 L42 0Z', '#534fb41a', null);
    ink('M-76 -120 L-48 -144 Q0 -211 45 -151 L87 -113 L37 -130 Q29 -135 21 -125 L8 -113 Q0 -105 -11 -118 L-29 -136Z', th.cap, null);
    ctx.restore();
  }
  drawHills(dist * 0.15, 322, 44, fade(286, 400, th.hills[0], th.hills[1]), 0.006);
  drawHills(dist * 0.28, 372, 31, fade(340, 420, th.hills[1], th.grass), 0.008);
}
function drawTree(x, y, s, k, th) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const snow = th === THEMES.kar, edge = th.edge;
  box(-7, -56, 14, 56, 6, '#ae7656', edge);
  if (k % 2) {
    ink('M-18 -35 C-50 -35 -57 -74 -33 -86 C-35 -132 29 -136 34 -87 C63 -65 41 -25 12 -35 Q-3 -26 -18 -35Z',
      fade(-117, -31, th.leaf[0], th.leaf[1]), edge, 3.5);
    ink('M-35 -65 Q-32 -74 -21 -75 Q-23 -105 3 -106', null, '#ffffff54', 8);
    if (snow) ink('M-38 -82 Q-32 -126 1 -122 Q34 -120 39 -80 Q22 -67 14 -87 Q-3 -69 -14 -86 Q-32 -68 -38 -82Z', '#fff', edge, 3);
    else for (const [ax, ay] of [[-21, -59], [12, -89], [22, -55]]) {
      circ(ax, ay, 6.5, '#ff5858'); circ(ax - 2, ay - 2, 2, '#fff9bd');
    }
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(0, -30 - i * 27); ctx.scale(1 - i * 0.17, 1 - i * 0.13);
      ink('M-40 -9 L-6 -62 Q0 -73 6 -62 L40 -9 Q46 2 28 1 Q0 5 -28 1 Q-46 2 -40 -9Z',
        fade(-60, 2, th.leaf[0], th.leaf[1]), edge, 3.5);
      if (snow) ink('M-31 -26 L-6 -62 Q0 -73 6 -62 L31 -26 Q19 -21 9 -34 Q0 -20 -10 -34 Q-25 -20 -31 -26Z', '#fff', null);
      else ink('M-27 -12 L-12 -35', null, '#ffffff46', 5);
      ctx.restore();
    }
  }
  ctx.restore();
}
function drawHouse(x, y, k, th) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
  const night = th === THEMES.gece, edge = th.edge;
  const wall = night ? '#6772a4' : ['#ffe2ac', '#ffede1', '#b2ecf6', '#fff8cd'][k & 3];
  const roof = night ? '#594989' : ['#ff875a', '#a881e2', '#ff747a'][Math.abs(k) % 3];
  box(-48, -85, 96, 88, 6, wall, edge);
  box(23, -118, 14, 39, 3, wall, edge);
  box(19, -121, 22, 9, 3, roof, edge);
  ink('M-58 -80 L-6 -126 Q0 -131 6 -126 L58 -80 Q65 -72 55 -72 H-55 Q-65 -72 -58 -80Z', roof, edge, 3.5);
  ink('M-50 -84 L0 -126 L50 -84', null, th === THEMES.kar ? '#fff' : '#ffffff66', th === THEMES.kar ? 11 : 4);
  ctx.lineWidth = 3; ctx.strokeStyle = edge;
  circ(0, -96, 10, night ? '#ffe678' : '#fff3cb', true);
  box(-47, -70, 94, 7, 0, '#54245822');
  box(-37, -55, 30, 28, 5, night ? '#ffe377' : '#89ddfc', edge);
  if (night) glow(-21, -42, 48, '#ffcf5599');
  ink('M-22 -54 V-28 M-36 -41 H-8', null, '#fff6db', 3);
  box(-40, -26, 36, 5, 2, '#fffbde', edge, 2);
  box(9, -52, 26, 53, 12, roof, edge);
  circ(28, -29, 3, '#ffefac');
  ctx.restore();
}
const ROAD_TOP = 425, ROAD_BOT = 700;
const THEMES = {
  gunduz: { sky: ['#38baff', '#fffed4'], cloud: '#fffefa', mist: '#c4edff', peak: '#7ecae7', cap: '#e5faff',
    hills: ['#76d8bb', '#a0e468'], leaf: ['#c5ec59', '#2ab574'], edge: '#347677', grass: '#8ada58', grass2: '#41ba74', road: ['#525676', '#777e99', '#565977'], say: 'Hadi gidelim!' },
  aksam: { sky: ['#a575e4', '#ff98a0', '#ffe184'], cloud: '#ffe9bb', mist: '#ffac9a', peak: '#c78cba', cap: '#ffd7be',
    hills: ['#b988b9', '#ec9c68'], leaf: ['#ffd157', '#ef7356'], edge: '#8c4f6c', grass: '#ecaf67', grass2: '#c57364', road: ['#594460', '#91758a', '#624d6a'], say: 'Gün batımı yarışı!' },
  gece: { sky: ['#19174e', '#41419c', '#9d77c5'], cloud: '#575aa7', mist: '#454490', peak: '#514d93', cap: '#8879bb',
    hills: ['#334886', '#286783'], leaf: ['#4ba9ac', '#2b5b81'], edge: '#273663', grass: '#368387', grass2: '#245372', road: ['#242848', '#495279', '#303557'], say: 'Gece yarışı!' },
  kar: { sky: ['#739cf2', '#fdffff'], cloud: '#fff', mist: '#daecff', peak: '#86b4e1', cap: '#fff',
    hills: ['#c2e9ff', '#fafcff'], leaf: ['#8cdddf', '#5185bc'], edge: '#43699b', grass: '#f5ffff', grass2: '#b3d9fa', road: ['#526684', '#829dbb', '#60799a'], say: 'Karlı yol!' },
};
function drawMoon(x, y, t) {
  ctx.save(); ctx.translate(x, y);
  circ(0, 0, 80, 'rgba(255,250,200,0.15)');
  ctx.lineWidth = 4; ctx.strokeStyle = '#d9cf8f'; circ(0, 0, 50, '#fff6c8', true);
  circ(18, -18, 8, '#efe3a8'); circ(-20, 20, 6, '#efe3a8');
  ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-16, -4, 7, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.beginPath(); ctx.arc(16, -4, 7, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 14, 10, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.restore();
}
// ---- yol kenarında ara sıra çıkan simge yerler (manzara tekrar etmesin)
function drawWindmill(x, y, t, th, pk = 0) {
  const night = th === THEMES.gece, snow = th === THEMES.kar;
  ctx.lineWidth = 3; ctx.strokeStyle = th.edge;
  ctx.beginPath(); ctx.moveTo(x - 34, y); ctx.lineTo(x - 22, y - 120); ctx.lineTo(x + 22, y - 120); ctx.lineTo(x + 34, y); ctx.closePath();
  ctx.fillStyle = night ? '#8084b8' : fade(y - 120, y, '#fff3e0', '#ffd39a'); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 30, y - 118); ctx.lineTo(x, y - 150); ctx.lineTo(x + 30, y - 118); ctx.closePath();
  ctx.fillStyle = snow ? '#fff' : night ? '#ac668e' : '#f77853'; ctx.fill(); ctx.stroke();
  box(x - 10, y - 34, 20, 34, 8, '#9a6a3a', th.edge);
  circ(x, y - 61, 9, night ? '#ffe974' : GLASS, true);
  ctx.save(); ctx.translate(x, y - 118); ctx.rotate(t * 1.5 + (1 - pk * pk) * (pk > 0 ? TAU * 2 : 0));
  for (let i = 0; i < 4; i++) {
    ctx.rotate(TAU / 4);
    box(-8, -84, 16, 79, 5, night ? '#bcbde4' : th.cloud, th.edge);
    box(-7, -74, 14, 8, 0, night ? '#887bd3' : '#ff9877');
  }
  circ(0, 0, 8, '#ffd23f', true); ctx.restore();
  // ahır
  box(x + 44, y - 60, 76, 60, 3, night ? '#995887' : '#ff736a', th.edge);
  ctx.beginPath(); ctx.moveTo(x + 38, y - 58); ctx.lineTo(x + 82, y - 92); ctx.lineTo(x + 126, y - 58); ctx.closePath(); ctx.fillStyle = snow ? '#fff' : night ? '#654983' : '#c8485a'; ctx.fill(); ctx.stroke();
  box(x + 66, y - 36, 32, 36, 2, night ? '#baabd7' : '#fff', th.edge);
  ctx.beginPath(); ctx.moveTo(x + 66, y - 36); ctx.lineTo(x + 98, y); ctx.moveTo(x + 98, y - 36); ctx.lineTo(x + 66, y); ctx.stroke();
}
function drawPond(x, y, t, th, pk = 0) {
  const snow = th === THEMES.kar;
  ctx.lineWidth = 3; ctx.strokeStyle = th.edge;
  ell(x, y - 14, 90, 18, 0, snow ? '#d0ebff' : '#4dabf7', true);
  ell(x - 30, y - 18, 30, 5, 0, 'rgba(255,255,255,0.5)');
  if (!snow) for (let i = 0; i < 2; i++) { // yüzen ördekler
    const dx = x - 30 + i * 52 + Math.sin(t * 0.8 + i * 2) * 14, dy = y - 18 + Math.sin(t * 3 + i) * 1.5 - pk * Math.abs(Math.sin(t * 9 + i)) * 26;
    ell(dx, dy, 13, 8, 0, '#ffe14d', true); circ(dx - 10, dy - 10, 7, '#ffe14d', true); circ(dx - 12, dy - 12, 1.6, OUT);
    ctx.beginPath(); ctx.moveTo(dx - 16, dy - 10); ctx.lineTo(dx - 23, dy - 8); ctx.lineTo(dx - 16, dy - 6); ctx.closePath(); ctx.fillStyle = '#ff9f1c'; ctx.fill(); ctx.stroke();
  }
  for (let i = 0; i < 4; i++) { const rx = x + 70 + i * 6; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(rx, y - 8); ctx.lineTo(rx + (i - 1.5) * 3, y - 50 - (i % 2) * 10); ctx.strokeStyle = '#2f9e44'; ctx.stroke(); }
  ctx.lineWidth = 3; ctx.strokeStyle = OUT; ell(x + 74, y - 54, 4, 10, 0, '#8b5a2b', true);
}
function drawIceStand(x, y, t, th, pk = 0) {
  ctx.lineWidth = 3; ctx.strokeStyle = th.edge;
  box(x - 46, y - 56, 92, 56, 8, th === THEMES.gece ? '#9894c8' : '#fff', th.edge);
  for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#ff9ccf', '#9ff0c8', '#ffe066'][i]; ctx.fillRect(x - 40 + i * 28, y - 50, 22, 12); }
  ctx.beginPath(); ctx.moveTo(x, y - 56); ctx.lineTo(x, y - 110); ctx.stroke();
  for (let i = 0; i < 6; i++) { // şemsiye
    ctx.beginPath(); ctx.moveTo(x, y - 140); ctx.arc(x, y - 110, 60, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); ctx.closePath();
    ctx.fillStyle = i % 2 ? th.cloud : '#ff6b6b'; ctx.fill(); ctx.stroke();
  }
  const b = Math.abs(Math.sin(t * 3)) * 4 + pk * Math.abs(Math.sin(t * 10)) * 30; // kocaman külah
  ctx.beginPath(); ctx.moveTo(x + 58, y - 30 - b); ctx.lineTo(x + 70, y - b); ctx.lineTo(x + 82, y - 30 - b); ctx.closePath(); ctx.fillStyle = '#e0a15a'; ctx.fill(); ctx.stroke();
  circ(x + 70, y - 40 - b, 14, '#ff9ccf', true);
}
function drawSwing(x, y, t, th, pk = 0) {
  ctx.lineWidth = 4; ctx.strokeStyle = th.edge; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 50, y); ctx.lineTo(x - 36, y - 100); ctx.lineTo(x + 36, y - 100); ctx.lineTo(x + 50, y); ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = '#4dabf7'; ctx.beginPath(); ctx.moveTo(x - 36, y - 100); ctx.lineTo(x + 36, y - 100); ctx.stroke();
  const a = Math.sin(t * 2.4) * (0.5 + pk * 0.7);
  ctx.save(); ctx.translate(x, y - 100); ctx.rotate(a);
  ctx.lineWidth = 3; ctx.strokeStyle = th.edge; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12, 70); ctx.moveTo(12, 0); ctx.lineTo(12, 70); ctx.stroke();
  ctx.beginPath(); rr(-18, 68, 36, 8, 3); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.stroke(); ctx.restore();
  // kaydırak
  ctx.lineWidth = 4; ctx.strokeStyle = th.edge; ctx.beginPath(); ctx.moveTo(x + 80, y); ctx.lineTo(x + 80, y - 80); ctx.stroke();
  ctx.lineWidth = 10; ctx.strokeStyle = '#ff6fb5'; ctx.beginPath(); ctx.moveTo(x + 80, y - 80); ctx.quadraticCurveTo(x + 120, y - 60, x + 150, y - 4); ctx.stroke();
}
// partiyi veren arkadaşın evi: balonlar, bayrak ve pencerede o (yarışın sonunda görünür, partide arkada durur)
// calm: çatıdaki balonlar soluk ve kıpırtısız (partide önlerinden geçen notalar seçilsin)
function drawHostHouse(x, y, t, host, event, calm) {
  const F = FRIENDS[host];
  ctx.lineWidth = 5; ctx.strokeStyle = OUT;
  box(x - 80, y - 120, 160, 120, 6, fade(y - 120, y, '#ffc98e', '#fff9e4', '#fff0be'), OUT, 5);
  ctx.save(); ctx.translate(x, y);
  ink('M-96 -116 L-8 -185 Q0 -192 8 -185 L96 -116 Q102 -109 91 -109 H-91 Q-102 -109 -96 -116Z',
    fade(-190, -108, shade(F.party, 0.47), F.party), OUT, 5);
  ink('M-87 -121 L0 -188 L87 -121', null, '#fff3cb', 7);
  eventBadge(event, 0, -141, 26, t, host);
  box(18, -70, 40, 70, 15, '#ba6a4e', OUT, 4);
  circ(29, -36, 4, '#ffd23f');
  box(-69, -40, 70, 8, 4, F.party, OUT);
  ctx.restore();
  drawFriendHead(host, x - 34, y - 70, 30, t, 'wave', GLASS);
  const sway = calm ? 0 : 1;
  ctx.save(); if (calm) ctx.globalAlpha *= 0.45;
  for (let i = 0; i < 3; i++) { // çatıdaki balonlar
    const bx = x - 50 + i * 50 + Math.sin(t * 2 + i) * 6 * sway, by = y - 250 - (i % 2) * 24 + Math.sin(t * 3 + i) * 5 * sway;
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + (i - 1) * 20, y - 180 + Math.abs(i - 1) * 10); ctx.lineTo(bx, by + 34); ctx.stroke();
    drawBalloon(bx, by, [F.party, '#ffd23f', '#4cc95a'][i]);
  }
  ctx.restore();
}
// ekrandaki simge yerler (dokununca tepki verirler) ve son dokunuş zamanları
const LM = { seen: [], poke: {} };
function pokeLandmark(p, t) {
  for (const m of LM.seen) if (Math.abs(p.x - m.x) < 110 && p.y > 250 && p.y < 425) {
    LM.poke[m.k] = t;
    if (m.kind === 0) { Snd.whee(); } else if (m.kind === 1) { Snd.quack(); Snd.quack(0.2); } else if (m.kind === 2) { Snd.pop(); Snd.ding(); } else Snd.whee();
    sparkle(m.x, 340, 0.6, 6);
    return true;
  }
  return false;
}
// extra: çitin hemen arkası (ev) · behind: tepelerin önü, ağaçların arkası (uzaktaki dev)
function drawWorld(dist, t, theme, { extra, garden, cover, behind, gap } = {}) {
  LM.seen = [];
  const th = THEMES[theme] || THEMES.gunduz, night = theme === 'gece', snow = theme === 'kar';
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  drawSky(th);
  if (night) {
    for (let i = 0; i < 64; i++) {
      const x = hash(i) * W, y = hash(i + 50) * 295, tw = 0.6 + Math.sin(t * 2 + i) * 0.4;
      ctx.globalAlpha = 0.42 + tw * 0.58;
      if (i % 5) circ(x, y, 1 + hash(i + 9) * 1.8, '#fff');
      else glint(x, y, 3 + tw * 4, '#fff6bb');
    }
    ctx.globalAlpha = 1;
  }
  drawClouds(dist * 0.06 + t * 12, th);
  const sx = garden ? 389 : cover ? 1195 : 1102;
  const sy = garden ? 216 : cover ? 243 : theme === 'aksam' ? 214 : 165;
  drawValley(dist, th);
  if (night) { glow(sx, sy, 170, '#ffefac87'); drawMoon(sx, sy, t); }
  else {
    ctx.save(); ctx.translate(sx, sy);
    if (cover) ctx.scale(0.74, 0.74);
    drawSun(0, 0, t); ctx.restore();
  }
  if (behind) behind();
  // gökyüzünde kanat çırpan kuşlar (gece: ateş böcekleri)
  if (!night) for (let i = 0; i < 3; i++) {
    const per = 14 + i * 5, ph = ((t + i * 6.3) % per) / per;
    const x = W + 60 - ph * (W + 160), y = 150 + i * 48 + Math.sin(t * 1.4 + i) * 14, f = Math.sin(t * 11 + i * 2);
    ctx.globalAlpha = clamp((Math.abs(x - sx) - 65) / 55, 0, 1);
    ctx.lineWidth = 3; ctx.strokeStyle = '#534b74a6'; ctx.beginPath();
    ctx.moveTo(x - 15, y - 8 * f); ctx.quadraticCurveTo(x - 7, y - 5, x, y); ctx.quadraticCurveTo(x + 7, y - 5, x + 15, y - 8 * f); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  else for (let i = 0; i < 14; i++) {
    const x = ((hash(i + 40) * W + Math.sin(t * 0.5 + i) * 60 - dist * 0.2) % W + W) % W, y = 300 + hash(i + 41) * 110 + Math.sin(t * 0.9 + i * 2) * 14;
    const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 + i * 1.7));
    circ(x, y, 9, `rgba(255,240,120,${0.25 * a})`); circ(x, y, 3.2, `rgba(255,250,170,${a})`);
  }
  // ağaçlar ve evler
  const off = dist * 0.55, sp = 170;
  const lm = k => k > 2 && hash(k * 13.7 + 3) < 0.09; // ara sıra bir simge yer (yanındaki boş kalır)
  for (let k = Math.floor(off / sp) - 2; k * sp - off < W + 100; k++) {
    const x = k * sp - off, h = hash(k);
    if (garden && x > 680 && x < 1140) continue;
    // gap: dev doğrulurken yüzünün önündekiler yere çekilir, sonradan gelecek olanlar hiç çıkmaz
    const low = gap && k * sp > gap.from && k * sp < gap.to ? gap.k : 0;
    if (low >= 1) continue;
    if (low) { ctx.save(); ctx.translate(0, 415 * low); ctx.scale(1, 1 - low); }
    if (lm(k)) {
      const pk = LM.poke[k] !== undefined ? clamp(1 - (t - LM.poke[k]) / 1.6, 0, 1) : 0;
      [drawWindmill, drawPond, drawIceStand, drawSwing][k % 4](x, 420, t, th, pk);
      LM.seen.push({ k, x, kind: k % 4 });
    } else if (lm(k - 1)) { /* simgenin yanı boş */ }
    else if (h < 0.18) drawHouse(x, 411, k, th);
    else if (h < 0.75) drawTree(x + h * 40, 412, 0.84 + h * 0.43, k, th);
    if (low) ctx.restore();
  }
  // Ön plandaki araba ve yolcular, hareketli kır manzarasından ayrı dursun.
  if (!garden) glow(cover ? 640 : CARX, 340, cover ? 345 : 232, night ? '#858ed2a8' : '#fff9dc96');
  if (extra) extra();
  ctx.fillStyle = fade(401, 426, th.grass, th.grass2); ctx.fillRect(0, 405, W, 26);
  for (let k = Math.floor(dist / 55) - 1; k * 55 - dist < W + 40; k++) {
    const x = k * 55 - dist + hash(k * 7) * 33;
    ell(x, 405, 20, 3 + hash(k) * 4, 0, th.grass);
    if (!snow && hash(k * 3) < 0.5) {
      ell(x, 411, 7, 3, 0.5, th.grass2); ell(x + 11, 410, 7, 3, -0.5, th.grass2);
      circ(x + 4, 407, 5, ['#ff89bd', '#ffed75', '#fff', '#ff737a'][k & 3]); circ(x + 4, 407, 2, '#ffac28');
    }
  }
  if (!garden) drawRoad(dist, th);
  ctx.restore();
  if (snow) {
    for (let i = 0; i < 70; i++) {
      const sp2 = 30 + hash(i) * 50;
      const x = ((hash(i + 3) * W - t * 25 - dist * 0.3 * hash(i + 1)) % W + W) % W;
      const y = ((hash(i + 7) * H + t * sp2) % H);
      circ(x + Math.sin(t * 2 + i) * 8, y, 2 + hash(i + 11) * 3, 'rgba(255,255,255,0.9)');
    }
  }
}

function drawRoad(dist, th) {
  ctx.fillStyle = fade(ROAD_TOP, ROAD_BOT, ...th.road);
  ctx.fillRect(0, ROAD_TOP, W, ROAD_BOT - ROAD_TOP);
  ctx.fillStyle = th.grass2; ctx.fillRect(0, ROAD_BOT, W, H - ROAD_BOT);
  for (const y of [ROAD_TOP - 7, ROAD_BOT - 5]) {
    ctx.fillStyle = '#28244766'; ctx.fillRect(0, y + 6, W, 14);
    ctx.fillStyle = '#fff6db'; ctx.fillRect(0, y, W, 14);
    for (let x = -(dist % 88); x < W; x += 88) {
      ctx.fillStyle = '#ff5762'; ctx.fillRect(x, y, 44, 14);
    }
    ctx.fillStyle = '#41133c40'; ctx.fillRect(0, y + 9, W, 5);
    ctx.fillStyle = '#ffffff52'; ctx.fillRect(0, y, W, 3);
  }
  for (const y of [515, 609]) {
    ctx.beginPath();
    for (let x = -(dist % 106); x < W; x += 106) { ctx.moveTo(x, y); ctx.lineTo(x + 50, y); }
    ctx.lineWidth = 7; ctx.strokeStyle = '#fffaf1cf'; ctx.stroke();
  }
  // Uzakta kalan hafif lastik izleri.
  ctx.fillStyle = '#2c27520e';
  for (const y of [461, 554, 647]) ctx.fillRect(0, y, W, 18);
  for (let k = Math.floor(dist / 48) - 1; k * 48 - dist < W; k++) {
    box(k * 48 - dist, 444 + hash(k) * 236, 12 + hash(k + 3) * 26, 4, 2, '#ffffff13');
  }
}

// ============================================================ hayvanlar ve yol nesneleri
function drawAnimal(kind, t, state, st, lw = 4) {
  ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const dizzy = state === 'duck' && st < 2.5;
  const eye = (x, y, r) => {
    if (dizzy) { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 10); ctx.lineWidth = 2.5 * lw / 4; ctx.beginPath(); for (let a = 0; a < 10; a += 0.3) ctx.lineTo(Math.cos(a) * a * r / 10, Math.sin(a) * a * r / 10); ctx.stroke(); ctx.restore(); }
    else { circ(x, y, r, '#fff', true); circ(x - r * 0.3, y, r * 0.5, OUT); }
  };
  const legs = (xs, top, col) => {
    const run = state === 'flee' ? Math.sin(t * 25) * 8 : 0;
    xs.forEach((x, i) => { ctx.beginPath(); rr(x - 6 + (i % 2 ? run : -run), top, 12, -top, 4); ctx.fillStyle = col; ctx.fill(); ctx.stroke(); });
  };
  switch (kind) {
    case 'inek':
      legs([-45, -20, 25, 50], -55, '#fff');
      ctx.beginPath(); ctx.moveTo(70, -95); ctx.quadraticCurveTo(95, -80, 88, -50); ctx.stroke();
      ell(0, -90, 75, 42, 0, '#fff', true);
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, -90, 75, 42, 0, 0, TAU); ctx.clip();
      circ(-20, -105, 18, OUT); circ(30, -80, 14, OUT); circ(55, -110, 12, OUT); ctx.restore();
      ell(-10, -50, 16, 9, 0, '#ffb3c7', true);
      ell(-82, -118, 32, 28, 0, '#fff', true);
      ell(-100, -104, 22, 16, 0, '#ffb3c7', true); circ(-106, -104, 3, OUT); circ(-94, -104, 3, OUT);
      eye(-88, -126, 7); eye(-70, -126, 7);
      ctx.beginPath(); ctx.moveTo(-76, -144); ctx.quadraticCurveTo(-76, -160, -66, -160); ctx.stroke();
      ell(-56, -134, 12, 6, 0.4, '#fff', true);
      break;
    case 'ordek':
      legs([-10, 12], -22, '#ff9a1f');
      ell(0, -50, 44, 32, 0, '#ffe14d', true);
      circ(-34, -86, 24, '#ffe14d', true);
      ctx.beginPath(); ctx.moveTo(-54, -88); ctx.quadraticCurveTo(-78, -86, -76, -76); ctx.quadraticCurveTo(-62, -72, -50, -78); ctx.closePath(); ctx.fillStyle = '#ff9a1f'; ctx.fill(); ctx.stroke();
      eye(-38, -94, 6);
      ell(10, -52, 22, 12, -0.2, '#ffd21a', true);
      break;
    case 'tavuk':
      legs([-10, 12], -22, '#ff9a1f');
      ell(0, -56, 40, 36, 0, '#fff', true);
      circ(-30, -94, 22, '#fff', true);
      ctx.fillStyle = '#ff3b3b'; for (const x of [-38, -28, -18]) circ(x, -118, 8, '#ff3b3b', true);
      ctx.beginPath(); ctx.moveTo(-50, -94); ctx.lineTo(-66, -88); ctx.lineTo(-50, -84); ctx.closePath(); ctx.fillStyle = '#ffb000'; ctx.fill(); ctx.stroke();
      ell(-46, -78, 5, 8, 0, '#ff3b3b');
      eye(-34, -98, 6);
      ctx.beginPath(); ctx.moveTo(36, -70); ctx.quadraticCurveTo(56, -96, 46, -60); ctx.stroke();
      break;
    case 'domuz':
      legs([-36, -14, 16, 38], -40, '#ffb3c7');
      ctx.beginPath(); ctx.moveTo(58, -80); ctx.bezierCurveTo(80, -90, 70, -70, 80, -64); ctx.stroke();
      ell(0, -74, 62, 40, 0, '#ffb3c7', true);
      circ(-60, -92, 30, '#ffb3c7', true);
      ell(-86, -88, 12, 15, 0, '#ff8fb1', true); circ(-88, -93, 2.5, OUT); circ(-88, -83, 2.5, OUT);
      eye(-64, -104, 6); eye(-48, -106, 6);
      ctx.beginPath(); ctx.moveTo(-60, -118); ctx.lineTo(-52, -132); ctx.lineTo(-42, -116); ctx.closePath(); ctx.fillStyle = '#ff8fb1'; ctx.fill(); ctx.stroke();
      break;
    case 'koyun':
      legs([-30, -10, 14, 34], -40, '#3a3a4a');
      ctx.fillStyle = '#fff';
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ctx.moveTo(Math.cos(a) * 46 + 18, -80 + Math.sin(a) * 26); ctx.arc(Math.cos(a) * 46, -80 + Math.sin(a) * 26, 18, 0, TAU); } ctx.fill(); ctx.stroke();
      ell(0, -80, 52, 32, 0, '#fff');
      ell(-58, -96, 20, 26, 0.2, '#3a3a4a', true);
      eye(-64, -102, 6); eye(-50, -104, 6);
      ell(-46, -116, 12, 6, 0.5, '#3a3a4a', true);
      break;
  }
  if (state === 'duck' && st < 2.5) {
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * TAU / 3;
      starPath(-50 + Math.cos(a) * 40, -170 + Math.sin(a) * 10, 9, 4); ctx.fillStyle = '#ffd93b'; ctx.fill(); ctx.lineWidth = 2 * lw / 4; ctx.stroke();
    }
  }
}

function drawStar3d(x, y, r, t, spin = true) {
  const sx = spin ? Math.cos(t * 3) : 1;
  if (spin) glow(x, y, r * 1.65, '#fff493db');
  ctx.save(); ctx.translate(x, y); ctx.scale(Math.abs(sx) * 0.65 + 0.35, 1);
  ctx.lineJoin = 'round';
  starPath(0, 3, r, r * 0.55); ctx.fillStyle = '#e98912'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = spin ? '#a85617' : OUT; ctx.stroke();
  starPath(0, 0, r, r * 0.55); ctx.fillStyle = fade(-r, r, '#fff7b2', '#ffe448', '#ffae13'); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff6a2'; ctx.stroke();
  circ(-r * 0.2, -r * 0.1, r * 0.1, OUT); circ(r * 0.2, -r * 0.1, r * 0.1, OUT);
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(0, r * 0.08, r * 0.18, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.restore();
}

function drawStarCount(n, pulse, t) {
  const sp = 1 + pulse * 0.28;
  box(26, 22, n >= 100 ? 175 : 148, 57, 28, '#302747bf', '#fffcef', 4);
  drawStar3d(58, 49, 32 * sp, t, false);
  text(String(n), 99, 55, 46, '#fff', { align: 'left', stroke: OUT, lw: 7 });
}
function drawPeel() { // muz kabuğu, tepesi (0, -45)'te
  ctx.save(); ctx.scale(1.25, 1.25); ctx.lineJoin = 'round';
  for (const d of [-1, 1]) ink(`M${d * 2} -30 C${d * 26} -32 ${d * 46} -14 ${d * 50} 6 C${d * 36} -2 ${d * 18} -2 ${d * 4} -10Z`, fade(-30, 6, '#ffe95e', '#f7c51e'), OUT, 4);
  ink('M-10 -30 C-18 -10 -10 4 2 9 C12 2 16 -12 10 -30Z', '#fff0a0', OUT, 4); box(-6, -40, 12, 14, 4, '#7a5a1e', OUT, 3.5); ctx.restore();
}
function drawGift(t, col) {
  const b = -Math.abs(Math.sin(t * 4)) * 14;
  ctx.save(); ctx.translate(0, b);
  ctx.lineWidth = 5; ctx.strokeStyle = OUT;
  ctx.beginPath(); rr(-38, -76, 76, 66, 8); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-8, -76, 16, 66);
  ctx.beginPath(); rr(-44, -92, 88, 20, 5); ctx.fillStyle = shade(col, 0.15); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-8, -92, 16, 20);
  ell(-16, -102, 16, 10, -0.4, '#ffd23f', true); ell(16, -102, 16, 10, 0.4, '#ffd23f', true);
  text('?', 0, -42, 44, '#fff', { stroke: OUT, lw: 8 });
  ctx.restore();
}

const ANIMALS = ['inek', 'ordek', 'tavuk', 'domuz', 'koyun'];
function animalSound(k) {
  ({ inek: () => Snd.moo(), ordek: () => { Snd.quack(); Snd.quack(0.2); }, tavuk: () => Snd.cluck(), domuz: () => Snd.oink(), koyun: () => Snd.baa() })[k]();
}
const ANIMAL_TXT = { inek: 'MÖÖ!', ordek: 'VAK!', tavuk: 'GIDAK!', domuz: 'OİNK!', koyun: 'MEE!' };

// ============================================================ yolcu arkadaşlar
/* Beş hayvan arkadaş. Ölçüler drawAnimal birimlerinde (ayaklar 0, yukarısı eksi, yüz sola bakar):
   stand: üstündekinin ayağı nereye basar · top: şapkanın oturduğu baş tepesi · head/arm/mouth: baş, omuz, ağız
   belly: [cx, cy, rx, ry] çamur ve boya lekelerinin yeri · eyes: [x, y, r] kıkırdama gözleri için */
const FRIENDS = {
  inek: { name: 'Benek', emo: '🐮', fun: 'ramp', col: '#fff', skin: '#fff', party: '#4dabf7',
    stand: -120, top: -146, head: [-82, -118], arm: [-40, -100], armLen: 44, belly: [0, -90, 75, 42], mouth: [-100, -95], eyes: [[-88, -126, 7], [-70, -126, 7]],
    sayBday: 'Benek doğum günü partisi veriyor!', sayCall: 'Mööö! Beni de al!',
    sayHi: 'Ben Benek! Merhaba!', sayFun: 'Ben uçan ineğim!',
    sayThx: 'Teşekkürler kaptan! Mööö!', sayIyi: 'İyi ki doğdun Benek!' },
  ordek: { name: 'Paytak', emo: '🦆', fun: 'wash', col: '#ffe14d', skin: '#ffe14d', party: '#ffd23f',
    stand: -74, top: -110, head: [-34, -86], arm: [-14, -62], armLen: 32, belly: [0, -50, 44, 32], mouth: [-64, -80], eyes: [[-38, -94, 6]],
    sayBday: 'Paytak doğum günü partisi veriyor!', sayCall: 'Vak vak! Bekle beni!',
    sayHi: 'Ben Paytak! Yaşasın!', sayFun: 'Su! Bayıldım!',
    sayThx: 'Sağ ol kaptan! Vak vak!', sayIyi: 'İyi ki doğdun Paytak!' },
  tavuk: { name: 'Gıdık', emo: '🐔', fun: 'banana', col: '#fff', skin: '#fff', party: '#ff6b6b',
    stand: -84, top: -124, head: [-30, -94], arm: [-14, -66], armLen: 32, belly: [0, -56, 40, 36], mouth: [-50, -82], eyes: [[-34, -98, 6]],
    sayBday: 'Gıdık doğum günü partisi veriyor!', sayCall: 'Gıdak! Ben de geleyim!',
    sayHi: 'Ben Gıdık! Gıdak gıdak!', sayFun: 'Gıdaak! Düştüm!',
    sayThx: 'Çok teşekkürler kaptan!', sayIyi: 'İyi ki doğdun Gıdık!' },
  domuz: { name: 'Pembiş', emo: '🐷', fun: 'mud', col: '#ffb3c7', skin: '#ffb3c7', party: '#ff6fb5',
    stand: -104, top: -122, head: [-60, -92], arm: [-30, -84], armLen: 38, belly: [0, -74, 62, 40], mouth: [-72, -72], eyes: [[-64, -104, 6], [-48, -106, 6]],
    sayBday: 'Pembiş doğum günü partisi veriyor!', sayCall: 'Oink! Beni de al!',
    sayHi: 'Ben Pembiş! Hadi gidelim!', sayFun: 'Çamura bayılırım!',
    sayThx: 'Sen bir tanesin kaptan!', sayIyi: 'İyi ki doğdun Pembiş!' },
  koyun: { name: 'Pamuk', emo: '🐑', fun: 'boost', col: '#3a3a4a', skin: '#3a3a4a', party: '#9775fa',
    stand: -100, top: -120, head: [-58, -96], arm: [-26, -88], armLen: 36, belly: [0, -80, 52, 32], mouth: [-62, -80], eyes: [[-64, -102, 6], [-50, -104, 6]],
    sayBday: 'Pamuk doğum günü partisi veriyor!', sayCall: 'Meee! Ben de geliyorum!',
    sayHi: 'Ben Pamuk! Merhaba!', sayFun: 'Yünlerim uçuyor!',
    sayThx: 'Teşekkürler, çok eğlendim!', sayIyi: 'İyi ki doğdun Pamuk!' },
};
// partide anlatılan anılar (öncelik sırasıyla); bayrak, olay arkadaş araçtayken olunca konur. ico: emoji ya da çizen fonksiyon (t)
const MEMORY = [
  // adv: macera anısı, bir partide en çok ikisi anlatılır (muz ve sihirli şapka da sıra bulsun)
  { k: 'dev', adv: true, say: 'Dev hapşırdı, uçtuk!', ico: () => drawMemoDev('sneeze') },
  { k: 'devgul', adv: true, say: 'Dev güldü, uçtuk!', ico: () => drawMemoDev('laugh') },
  { k: 'rakun', adv: true, say: 'Fındık pastamızı kaptı!', ico: t => drawRaccoon(5, 46, 0.66, t, { mouth: 'tongue' }) },
  { k: 'cilek', adv: true, say: 'Çilekler çok tatlıydı!', ico: 'cilek' },
  { k: 'biber', adv: true, say: 'Biber çok acıydı!', ico: 'biber' },
  { k: 'misir', adv: true, say: 'Mısırlar pat pat patladı!', ico: 'misir' },
  { k: 'sakiz', adv: true, say: 'Sakızla uçtum!', ico: 'sakiz' },
  { k: 'corap', adv: true, say: 'Pastadan çorap çıktı!', ico: 'corap' },
  { k: 'limon', adv: true, say: 'Limon çok ekşiydi!', ico: 'limon' },
  { k: 'magara', adv: true, say: 'Mağarada dans ettik!', ico: t => drawMirrorBall(0, 0, 34, t) },
  { k: 'fell', say: 'Muzdan düştüm, çok güldüm!', ico: '🍌' },
  { k: 'hat', say: 'Sihirli şapkama bak!', ico: '🎩' },
  { k: 'balloon', say: 'Balonuma bak!', ico: '🎈' },
  { k: 'mud', say: 'Çamur çok eğlenceliydi!', ico: 'mud' },
  { k: 'paint', say: 'Boyandım, bak!', ico: '🎨' },
  { k: 'ramp', say: 'Uçmak çok güzeldi!', ico: '🚀' },
  { k: 'wash', say: 'Köpükler gıdıkladı!', ico: '🫧' },
];
// hangi cümleyi hangi arkadaş söyler (doğum günü duyurusu ve "İyi ki doğdun" anlatıcının)
const SPEAKER_OF = {};
for (const k in FRIENDS) for (const p of ['sayCall', 'sayHi', 'sayFun', 'sayThx']) SPEAKER_OF[FRIENDS[k][p]] = k;
const MAGIC_HATS = [1, 3, 4, 6, 7, 9, 14, 15]; // taç, kovboy, aşçı, tavşan, viking, cadı, tek boynuz, palyaço
// sihirli şapkaların tepe yüksekliği (şapka birimi): arabanın şapkası bunun üstüne konar
const HAT_TOP = { 1: 44, 3: 42, 4: 62, 6: 56, 7: 30, 9: 66, 14: 70, 15: 46 };
const RS = 0.62; // yolcunun araba birimindeki ölçeği
function newLook() { return { hat: 2, mud: [], paint: [], balloon: null }; }
function newRider(kind) {
  return { kind, state: 'seat', st: 0, how: '', fx: 0, fy: 0, ly: 0, lv: 0, jy: 0, jv: 0, k: rand(90, 170),
    giggleT: 0, waveT: 0, mood: 'idle', look: newLook(), mem: {} };
}

function drawArm(x, y, ang, len, col, lw) {
  const hx = x + Math.cos(ang) * len, hy = y + Math.sin(ang) * len;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(hx, hy);
  ctx.lineWidth = lw * 3.6; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.lineWidth = lw * 2.2; ctx.strokeStyle = col; ctx.stroke();
  ctx.lineWidth = lw; ctx.strokeStyle = OUT; circ(hx, hy, lw * 1.9, col, true);
  return { x: hx, y: hy };
}
function drawBalloon(x, y, col, lw = 4) {
  ctx.lineWidth = lw; ctx.strokeStyle = OUT;
  ell(x, y, 26, 32, 0, fade(y - 32, y + 32, shade(col, 0.4), col, shade(col, -0.19)), true);
  circ(x - 15, y + 3, 3, '#ffffffae');
  ell(x - 8, y - 11, 7, 11, -0.4, 'rgba(255,255,255,0.6)');
  ctx.beginPath(); ctx.moveTo(x - 5, y + 36); ctx.lineTo(x, y + 30); ctx.lineTo(x + 5, y + 36); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
}
/* Arkadaşı çiz. ctx ayaklarda, ölçeklenmiş (ve gerekiyorsa aynalanmış) olmalı.
   mood: idle | yay | wave | wind | scared | giggle · state: idle | dizzy | run
   o: { hat (look.hat yerine), hatScale, hatLift, hatRot, cake, perch (kendi şapkasının üstüne konan ikinci şapka; hatScale/Lift/Rot ona uygulanır)
     arms: [ön, arka] kolların açısı (çalgı tutarken; null: olduğu gibi) } */
function drawFriend(kind, t, look, mood, state, lw = 4, detail = false, o = {}) {
  const F = FRIENDS[kind];
  ctx.save();
  if (mood === 'giggle') ctx.translate(Math.sin(t * TAU * 30) * 2.5, Math.cos(t * TAU * 26) * 1.5);
  else if (mood === 'wind') ctx.rotate(0.3);
  else if (mood === 'scared') { const k = Math.sin(t * 22) * 0.1; ctx.scale(1 + k, 1 - k); }
  // kollar: önce arkadaki, hayvan, sonra öndeki
  const ax = F.arm[0], ay = F.arm[1], L = F.armLen, ac = F.col, wig = Math.sin(t * 10) * 0.25;
  let back = null, front = null;
  if (mood === 'yay') { back = -Math.PI / 2 + 0.6 + wig; front = -Math.PI / 2 + 0.05 - wig; }
  else if (mood === 'wind') { back = 0.3; front = 0.1; }
  else if (mood === 'wave') front = -Math.PI / 2 + 0.05 + Math.sin(t * 12) * 0.45;
  if (look.balloon && back === null) back = -Math.PI / 2 + 0.7;
  if (o.arms) { front = o.arms[0]; if (o.arms[1] !== null) back = o.arms[1]; }
  if (o.cake && front === null) front = Math.PI + 0.45;
  // o.balloon: 'only' → yalnızca elindeki balon, 'skip' → balonsuz (partide balonlar herkesin arkasında kalsın diye)
  if (o.balloon === 'only') {
    if (look.balloon && back !== null) drawHeldBalloon(look.balloon, ax + 12 + Math.cos(back) * L, ay - 4 + Math.sin(back) * L, t, lw);
    ctx.restore(); return;
  }
  let backHand = null;
  if (back !== null) backHand = drawArm(ax + 12, ay - 4, back, L, ac, lw);
  drawAnimal(kind, t, state === 'dizzy' ? 'duck' : state === 'run' ? 'flee' : 'idle', 0, lw);
  // çamur ve boya lekeleri
  const [bx, by, brx, bry] = F.belly;
  for (const m of look.mud) { circ(bx + m.u * brx, by + m.v * bry, m.r, '#7a4a1e'); circ(bx + m.u * brx + m.r * 0.3, by + m.v * bry - m.r * 0.3, m.r * 0.3, '#9a6a3a'); }
  for (const m of look.paint) { const x = bx + m.u * brx, y = by + m.v * bry; circ(x, y, m.r, m.col); circ(x + m.r * 0.8, y + m.r * 0.5, m.r * 0.35, m.col); circ(x - m.r * 0.7, y + m.r * 0.6, m.r * 0.25, m.col); }
  // ağız ve kıkırdayan gözler (yalnızca büyük çizimlerde)
  if (detail) {
    const [mx, my] = F.mouth;
    ctx.lineWidth = lw * 0.8; ctx.strokeStyle = kind === 'koyun' ? '#fff' : OUT;
    if (mood === 'yay' || state === 'dizzy') { ell(mx, my, 7, 9, 0, '#c2255c', true); }
    else if (mood === 'giggle') { ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(mx - 9 + i * 3, my + (i % 2 ? 3 : -1)); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(mx, my - 4, 8, 0.35, Math.PI - 0.35); ctx.stroke(); }
    if (mood === 'giggle' && state !== 'dizzy') for (const [ex, ey, er] of F.eyes) {
      circ(ex, ey, er + 1.5, F.skin);
      ctx.lineWidth = lw * 0.7; ctx.strokeStyle = kind === 'koyun' ? '#fff' : OUT;
      ctx.beginPath(); ctx.moveTo(ex - er, ey + 2); ctx.lineTo(ex, ey - er * 0.7); ctx.lineTo(ex + er, ey + 2); ctx.stroke();
    }
  }
  if (front !== null) {
    const h = drawArm(ax, ay, front, L, ac, lw);
    if (o.cake) { // pasta dilimi
      ctx.lineWidth = lw * 0.8; ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(h.x - 4, h.y - 6); ctx.lineTo(h.x - 30, h.y - 18); ctx.lineTo(h.x - 30, h.y + 2); ctx.lineTo(h.x - 4, h.y + 8); ctx.closePath();
      ctx.fillStyle = '#ffe8a3'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(h.x - 4, h.y - 6); ctx.lineTo(h.x - 30, h.y - 18); ctx.lineWidth = lw * 1.6; ctx.strokeStyle = '#ff8fb8'; ctx.stroke();
      circ(h.x - 26, h.y - 22, 5, '#ff3b5c');
    }
  }
  // şapka
  const hat = o.hat == null ? look.hat : o.hat, ho = o.perch ? { hatScale: 0.8 } : o;
  if (hat) {
    ctx.save(); ctx.translate(F.head[0], F.top - (ho.hatLift || 0)); ctx.rotate(ho.hatRot || 0); const hs = ho.hatScale || 0.55; ctx.scale(hs, hs);
    drawHat(hat, t); ctx.restore();
  }
  if (o.perch) { // şapka üstüne şapka
    ctx.save(); ctx.translate(F.head[0], F.top - (hat ? (HAT_TOP[hat] || 40) * 0.8 : 0) - (o.hatLift || 0)); ctx.rotate(o.hatRot || 0); const hs = o.hatScale || 0.55; ctx.scale(hs, hs);
    drawHat(o.perch, t); ctx.restore();
  }
  // balon
  if (look.balloon && backHand && o.balloon !== 'skip') drawHeldBalloon(look.balloon, backHand.x, backHand.y, t, lw);
  ctx.restore();
}
// yuvarlak çerçevede arkadaşın başı (göstergeler ve davetiye için); emoji yerine oyundaki çizimin aynısı
function drawFriendHead(kind, x, y, r, t, mood = 'idle', bg = '#fff') {
  const F = FRIENDS[kind], sc = r / 60, cx = (F.head[0] * 2 + F.mouth[0]) / 3, cy = (F.head[1] * 2 + F.mouth[1]) / 3;
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = bg; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.scale(sc, sc); ctx.translate(-cx, -cy + 4);
  drawFriend(kind, t, newLook(), mood, 'idle', 5, true, { hat: 0 });
  ctx.restore();
  ctx.lineWidth = Math.max(3, r * 0.14); ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.restore();
}
// elde tutulan balonun ortası (arkadaşın kendi biriminde, ayaklardan; sallanma hariç): dokunma alanı için
function heldBalloonPt(kind, mood) {
  const F = FRIENDS[kind], back = mood === 'yay' ? -Math.PI / 2 + 0.6 : mood === 'wind' ? 0.3 : -Math.PI / 2 + 0.7;
  return { x: F.arm[0] + 12 + Math.cos(back) * F.armLen + 62, y: F.arm[1] - 4 + Math.sin(back) * F.armLen - 64 };
}
function drawHeldBalloon(col, hx, hy, t, lw) {
  // kulede üsttekilerin arkasında kalmasın diye geriye doğru
  const bxx = hx + 62 + Math.sin(t * 2) * 5, byy = hy - 64 + Math.sin(t * 3) * 4;
  ctx.lineWidth = lw * 0.5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(bxx - 10, (hy + byy) / 2, bxx, byy + 34); ctx.stroke();
  drawBalloon(bxx, byy, col, lw);
}
// kulenin araba üstündeki tabanı (ekran koordinatı). Takla dönüşünü bilerek yok sayar.
function towerBase(c, x, y, s) {
  const B = BODIES[c.body], a = B.ride || B.hat, rd = carRide(c), sq = c.squash || 0;
  return { x: x + a.x * s * (1 + sq * 0.22), y: y + (a.y - rd.lift - rd.sqb) * s * (1 - sq * 0.22) };
}
// i. katın hedef yüksekliği (araba birimi, yukarı artı)
function towerH(list, i) { let h = 0; for (let j = 0; j < i; j++) h -= FRIENDS[list[j].kind].stand * RS; return h; }
/* Kuledeki herkesin ekran yeri: { x, y, a (dönüş), r }. o: { sway, air, t } */
function towerLayout(c, x, y, s, list, o = {}) {
  const base = towerBase(c, x, y, s), n = list.length, sway = o.sway || 0, air = o.air || 0, t = o.t || 0;
  const out = [];
  let lean = 0;
  // havadaki sıra soldaki arkadaş yuvalarından (x<250) sağda başlar: elde tutulan balonlar da yuvaları örtmesin
  const rx0 = Math.max(base.x - (n - 1) / 2 * 92 * s, 330);
  list.forEach((r, i) => {
    const a = sway * (0.5 + 0.35 * i);
    const px = base.x + lean, py = base.y - (r.ly + r.jy) * s;
    lean += Math.sin(a) * -FRIENDS[r.kind].stand * RS * s;
    // havadaki sıra: üstteki ilerleme çubuğuna değmesin
    const rx = rx0 + i * 92 * s, ry = Math.max(200, base.y - 110 * s - r.jy * s);
    out.push({ r, x: lerp(px, rx, air), y: lerp(py, ry, air), a: lerp(a, Math.sin(t * 8 + i) * 0.3, air) });
  });
  out.base = base;
  out.top = { x: base.x + lean, y: base.y - (n ? list[n - 1].ly - FRIENDS[list[n - 1].kind].stand * RS : 0) * s };
  return out;
}
// İlk binişte aynı renkteki parıltılar arkadaşla yuvasını eşleştirir.
function welcomeGlints(x, y, radius, col, pop) {
  const size = 10 * Math.sin(pop * Math.PI);
  const d = radius * (1.55 - 0.45 * pop);
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6 + pop * 0.4;
    const gx = x + d * Math.cos(a), gy = y + d * Math.sin(a);
    glint(gx, gy, size * 1.55); glint(gx, gy, size, col);
  }
}
/* Arabanın üstündeki hayvan kulesi. Arabanın şapkasını en üstteki takar. */
function drawTower(c, x, y, s, list, o = {}) {
  if (!list.length) return;
  const t = o.t || 0, B = BODIES[c.body], lay = towerLayout(c, x, y, s, list, o);
  const sc = s * RS, lw = clamp(2.6 / sc, 4, 8);
  if (o.welcome) {
    const p = lay.find(q => q.r.kind === o.welcome.kind);
    if (p) welcomeGlints(p.x, p.y - 60 * sc, 110 * sc, FRIENDS[p.r.kind].party, o.welcome.pop);
  }
  lay.forEach((p, i) => {
    const r = p.r, top = i === lay.length - 1;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(-sc, sc);
    // en üstteki arabanın şapkasını takar; sihirli kapıdan şapka aldıysa arabanınki onun üstüne konar
    const fo = top && c.hat ? { [r.mem.hat ? 'perch' : 'hat']: c.hat, hatScale: (r.mem.hat ? 0.45 : 0.6) / RS, hatLift: c.hatLift / RS, hatRot: Math.sin(t * 3) * 0.05 - c.hatLift * 0.004 } : {};
    drawFriend(r.kind, t + i * 0.7, r.look, r.mood || 'idle', 'idle', lw, !!o.detail, fo);
    ctx.restore();
    if (i === 0 && B.foam) { // küvette köpüğün içinde oturur
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      [-48, -24, 0, 24, 48].forEach((dx, k) => circ(lay.base.x + dx * s, lay.base.y - (6 + hash(k + 2) * 12) * s + Math.sin(t * 3 + k) * 1.5, (16 + hash(k + 7) * 4) * s, '#fff', true));
    }
  });
}

// ============================================================ sahneler
let scene = null;
function go(s) { if (scene && scene.exit) scene.exit(); scene = s; P = []; RIB = []; LM.poke = {}; if (s.enter) s.enter(); }
const car = newCar();

// ---------------- Başlık
function drawFlag(t) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ink('M-25 34 V-32', null, OUT, 8);
  ink('M-25 31 V-32', null, '#d6e5f1', 3);
  circ(-25, -34, 4.5, '#ffc545');
  // Birbirine bitişik karelerin kenarları aynı dalgayı izler.
  const y = x => Math.sin(x / 10 - t * 3) * 4 - 28;
  for (let i = 0; i < 5; i++) {
    const x = i * 11 - 23;
    for (let j = 0; j < 3; j++) {
      const a = y(x) + j * 12, b = y(x + 11) + j * 12;
      ctx.beginPath(); ctx.moveTo(x, a); ctx.lineTo(x + 11, b); ctx.lineTo(x + 11, b + 12); ctx.lineTo(x, a + 12); ctx.closePath();
      ctx.fillStyle = (i + j) % 2 ? OUT : '#fff'; ctx.fill();
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.9; ctx.stroke();
    }
  }
  ctx.beginPath();
  for (let i = -23; i <= 32; i += 11) ctx.lineTo(i, y(i));
  for (let i = 32; i >= -23; i -= 11) ctx.lineTo(i, y(i) + 36);
  ctx.closePath(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.8; ctx.stroke();
  ctx.restore();
}
function drawLogo(t) {
  const title = 'ÇILGIN ARABALAR', colors = ['#ff4f67', '#ff9236', '#ffd634', '#52d56d', '#4294ff', '#a775ff', '#ff6fb5'];
  const size = 108;
  ctx.font = `800 ${size}px ${FONT}`;
  const widths = Array.from(title, ch => ctx.measureText(ch).width + 1);
  const half = widths.reduce((a, b) => a + b) / 2;
  for (const dir of [-1, 1]) {
    ctx.save(); ctx.translate(640 + (half + 45) * dir, 135); ctx.scale(1.48 * dir, 1.48);
    ctx.rotate(0.35 + Math.sin(t * 3) * 0.04); drawFlag(t); ctx.restore();
  }
  // Konturları önce hep birlikte çiz: beyaz kenar komşu harfi kesmesin.
  for (let layer = 0; layer < 4; layer++) {
    let x = -half;
    for (let i = 0; i < title.length; i++) {
      const w = widths[i], u = (x + w / 2) / half, c = colors[i % 7];
      ctx.save(); ctx.translate(640 + x + w / 2, 87 + u * u * 38 + Math.sin(t * 3 + i * 0.65) * 5);
      ctx.rotate(u * 0.16 + Math.sin(t * 2.5 + i) * 0.045);
      if (layer === 3) text(title[i], 0, 0, size, fade(-44, 29, shade(c, 0.42), c, c), { stroke: OUT, lw: 6 });
      else {
        const col = ['#33568770', '#fffdf1', OUT][layer];
        text(title[i], 0, [14, 4, 7][layer], size, col, { stroke: col, lw: [24, 23, 8][layer] });
      }
      ctx.restore(); x += w;
    }
  }
  for (const [x, y] of [[266, 187], [392, 34], [880, 165], [987, 44], [326, 202]]) {
    glint(x, y, 10 + Math.sin(t * 4 + x) * 5);
  }
}
function fitCar(c, scale, height) {
  // Dondurma külahı, büyük lastikler ve şapka da başlığın altında kalsın.
  const hat = c.hat === 11 ? 122 : c.hat ? 92 : 20;
  return Math.min(scale, height / (hat - BODIES[c.body].hat.y + (WHEEL_R[c.wheels] - 30) * 1.6));
}
const Title = {
  enter() { this.t = 0; this.changeT = 1; this.car = newCar(); this.car.color = 4; this.car.hat = 1; this.car.face = 2; this.car.trail = 1;
    this.play = new Button({ x: 640, y: 640, r: 62, bg: '#40c057', icon: '▶️', pulse: true });
    Music.play('garage'); },
  update(dt) {
    this.t += dt; this.changeT -= dt;
    const c = this.car; updateCarAnim(c, dt);
    c.wheelA += dt * 8;
    if (this.changeT < 0) {
      this.changeT = 1.3;
      randomOther(c, pick(['color', 'body', 'wheels', 'face', 'hat', 'trail', 'pattern']));
      c.squash = 0.5; poof(640, 400, 1.2);
    }
    emitTrail(c, 640, 540, fitCar(c, 1.58, 366), dt, -510);
  },
  draw() {
    const t = this.t;
    drawWorld(t * 300, t, 'gunduz', { cover: true });
    const s = fitCar(this.car, 1.58, 366);
    ell(640, 544, 152 * s, 17 * s, 0, '#241a464a');
    drawRib(); drawP();
    drawCar(this.car, 640, 540, s, { t, bob: Math.sin(t * 10) * 3 });
    drawLogo(t);
    this.play.draw(t);
  },
  click(p) { this.play.press = 1; Snd.pop(); go(Garage); },
  key(e) { if (e.key.length === 1 || e.key === 'Enter' || e.key.startsWith('Arrow')) { Snd.pop(); go(Garage); } },
  buttons() { return [this.play]; },
};

// ---------------- Garaj (arabanı değiştir!)
function workshopHeading(label, x, y, size) {
  text(label, x, y + 5, size, '#fff', { stroke: '#58335040', lw: 16 });
  text(label, x, y, size, '#fff', { stroke: '#fffbed', lw: 15 });
  text(label, x, y + 3, size, OUT, { stroke: OUT, lw: 5 });
  text(label, x, y, size, fade(y - 27, y + 13, '#ffb2b9', '#ff4b80', '#f63769'), { stroke: OUT, lw: 4 });
}
function workshopPanel(x, y, w, h, color) {
  box(x, y + 6, w, h, 34, '#37264a46', '#37264a46', 10);
  box(x, y, w, h, 34, fade(y, y + h, '#fffff4', '#ffefcd'), color, 9);
  box(x + 6, y + 6, w - 12, h - 12, 27, null, '#fff', 3);
}
function drawWorkshopWall(t, wig) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = fade(0, 422, '#f2a25f', '#ffdb91', '#ffefc0'); ctx.fillRect(0, 0, W, 422);
  ctx.strokeStyle = '#b8553726'; ctx.lineWidth = 3; ctx.beginPath();
  for (let y = 16, row = 0; y < 398; y += 52, row++) {
    ctx.moveTo(0, y); ctx.lineTo(W, y);
    for (let x = (row % 2) * 70; x < W; x += 140) { ctx.moveTo(x, y); ctx.lineTo(x, y + 52); }
  }
  ctx.stroke();
  ctx.fillStyle = fade(398, 520, '#55c9cb', '#28789d'); ctx.fillRect(0, 398, W, 122);
  ctx.fillStyle = '#19577e40';
  for (let x = 0; x < W; x += 60) ctx.fillRect(x, 398, 5, 120);
  box(-4, 377, W + 8, 24, 0, '#fff8d4', '#407796', 4);
  ctx.fillStyle = '#4789a5';
  for (let x = 0; x < W; x += 24) { ctx.fillRect(x, 379, 12, 10); ctx.fillRect(x + 12, 389, 12, 10); }
  box(-5, 505, W + 10, 17, 0, '#275473');
  // Tavandan sarkan lambalar
  for (const x of [293, 987]) {
    ctx.save(); ctx.translate(x, 60);
    ink('M0 -60 V-9', null, '#58405a', 6);
    ink('M-34 20 H34 L162 316 H-162 Z', fade(20, 316, '#fffacf90', '#fffacf00'), null);
    glow(0, 26, 79, '#ffffbcdb');
    circ(0, 22, 16, '#fffbd0');
    box(-14, -20, 28, 26, 6, '#2b7299', OUT, 4);
    ink('M-41 19 Q-32 -9 0 -9 Q32 -9 41 19 Z', fade(-9, 20, '#67eeeb', '#179fba'));
    box(-46, 16, 92, 10, 5, '#a4f8e9', OUT, 4); ctx.restore();
  }
  if (wig) drawWorkshopWindow(t, wig);
  // Zemin karoları
  ctx.fillStyle = fade(520, H, '#a76961', '#f7ac77'); ctx.fillRect(0, 520, W, H - 520);
  ctx.strokeStyle = '#7833494d'; ctx.lineWidth = 4; ctx.beginPath();
  for (let i = -7; i <= 7; i++) { ctx.moveTo(640 + i * 95, 520); ctx.lineTo(640 + i * 195, H); }
  for (const y of [546, 588, 646, 718]) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke(); ctx.restore();
}
function drawWorkshopWindow(t, wig) {
  // Manzaralı pencere: güneşin ortasından çıta geçmesin.
  box(458, 141, 364, 192, 27, '#b87247', '#87504a', 5);
  box(463, 140, 354, 185, 23, '#fff3cb');
  ctx.save();
  box(473, 150, 334, 165, 16, fade(150, 315, '#3bb9fb', '#c4f6ff'), '#734848', 4);
  ctx.clip();
  drawCloud(385 + t * 15 % 500, 217, 0.63);
  drawCloud(385 + (t * 15 + 235) % 500, 254, 0.43);
  ctx.save(); ctx.translate(740, 214); ctx.rotate(Math.sin(wig.sun * 14) * wig.sun * 0.6);
  const s = 0.7 + wig.sun * 0.12; ctx.scale(s, s); drawSun(0, 0, t); ctx.restore();
  drawHills(25, 295, 31, '#61cda5', 0.016);
  drawHills(70, 309, 22, '#a4e665', 0.023);
  ink('M534 150 L466 276 V315 H478 L568 150Z M580 150 L491 315 H503 L592 150Z', '#ffffff40', null);
  ctx.restore();
  box(633, 148, 14, 171, 4, '#fff5ce', '#98584c');
  box(446, 315, 388, 18, 8, '#ffd28c', '#975349', 4);
}
function drawBoard(x, fill) {
  box(x, 148, 224, 201, 16, '#993f354a');
  box(x, 140, 220, 200, 15, fade(140, 340, '#ffdc9b', '#d48549'), '#814744', 5);
  box(x + 10, 150, 200, 180, 8, fill, '#b16448');
  for (const dx of [7, 213]) for (const y of [148, 332]) circ(x + dx, y, 2.5, '#804749');
}
function drawTools(wiggle) {
  drawBoard(190, '#c77951');
  for (let x = 210; x < 400; x += 20) for (let y = 160; y < 330; y += 20) circ(x, y, 2.7, '#934b3e8c');
  for (let k = 0; k < 4; k++) {
    const a = Math.sin(wiggle * 18 + k) * wiggle * 0.5;
    ctx.save(); ctx.translate(250 + k % 2 * 96, 201 + Math.floor(k / 2) * 83 - Math.abs(a) * 30);
    ctx.rotate(a + [-0.71, 0.64, -0.61, 0.13][k]);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const steel = fade(-28, 25, '#fff', '#a0bad4');
    if (k === 0) {
      ink('M-7 -32 L-7 -17 Q0 -11 7 -17 V-32 C23 -25 23 -6 7 -1 V27 Q0 37 -7 27 V-1 C-23 -7 -23 -25 -7 -32Z', steel);
      circ(0, 22, 3.5, OUT);
    } else if (k === 1) {
      box(-7, -21, 14, 55, 6, '#ffd152', OUT, 4);
      ink('M-27 -30 H9 Q23 -29 30 -9 L10 -15 H-8 V-8 H-27Z', steel);
    } else if (k === 2) {
      ink('M-4 5 V-17 L-7 -22 V-31 H7 V-22 L4 -17 V5Z', steel);
      box(-10, -6, 20, 40, 9, '#45c9ff', OUT, 4);
      box(-14, -9, 28, 9, 4, '#9df2ff', OUT, 4); box(-4, 6, 4, 17, 2, '#fff');
    } else {
      ink('M-21 -10 C-23 -39 23 -39 21 -10', null);
      ink('M-26 -11 L-20 23 Q0 32 20 23 L26 -11Z', fade(-10, 32, '#6bf2ec', '#0086ba'));
      box(-29, -16, 58, 11, 5, '#a8feff', OUT, 4); box(-16, 0, 6, 17, 3, '#aff');
    }
    ctx.restore();
  }
}
function drawSupplies(wig) {
  ell(1040, 570, 59, 12, 0, '#47214252');
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.translate(1040 + Math.sin(wig.tyres * 16 + i) * wig.tyres * 14 * i, 554 - i * (25 + wig.tyres * 10));
    box(-45, -1, 90, 22, 9, fade(0, 22, '#545575', '#302e48'), OUT, 4);
    for (let x = -34; x < 44; x += 14) box(x, 6, 4, 12, 2, '#262337');
    ell(0, 0, 45, 12, 0, '#585b7b', true); ell(0, 0, 23, 6, 0, OUT);
    ctx.restore();
  }
  for (let i = 0; i < 3; i++) {
    const w = wig.cans[i], col = COLORS[[0, 4, 2][i]][0], x = 230 + i * 62;
    ell(x, 567, 30, 8, 0, '#47214252');
    ctx.save(); ctx.translate(x, 566); ctx.rotate(Math.sin(w * 15) * w * 0.4); ctx.scale(1 + w * 0.15, 1 - w * 0.15);
    box(-24, -54, 48, 54, 6, fade(-54, 0, shade(col, 0.28), col, shade(col, -0.2)), OUT, 4);
    box(-25, -6, 50, 8, 4, '#c4d5e6', OUT);
    ell(0, -55, 25, 9, 0, '#fff5da', true); ell(0, -54, 20, 6, 0, col);
    box(-15, -42, 6, 23, 3, '#ffffff9c'); box(5, -53, 8, 22, 4, col);
    ctx.restore();
  }
}
function drawTurntable(t, shine) {
  const color = COLORS[car.color][0];
  ell(640, 587, 255, 40, 0, '#4721424d');
  ctx.lineWidth = 5; ctx.strokeStyle = OUT;
  ell(640, 578, 252, 42, 0, fade(560, 619, '#5e74a2', '#334267'), true);
  ell(640, 565, 252, 41, 0, fade(528, 605, '#faffff', '#81adcf'), true);
  ctx.lineWidth = 4; ctx.strokeStyle = '#5882aa';
  ell(640, 565, 224, 31, 0, '#dff7ff', true);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + t * 0.8;
    const x = 640 + Math.cos(a) * 239, y = 566 + Math.sin(a) * 35;
    circ(x, y, 6, '#364b73'); circ(x, y, 4.5, i % 2 ? '#fff596' : color);
    if (shine > 0) glint(x, y, 16 * Math.max(0, Math.cos(a - (1 - shine) * TAU)) * Math.sin(shine * Math.PI), '#fff');
  }
  if (shine > 0) {
    ctx.lineWidth = 6 * shine; ctx.strokeStyle = color;
    ell(640, 565, 219 - shine * 88, 30 - shine * 14, 0, null, true);
  }
}
const JARG = { x: 945, y: 572 };
const Garage = {
  enter() {
    this.t = 0; this.z = 0; this.vz = 0; this.idle = 0; this.changes = 0;
    this.shine = 0;
    this.wig = { tools: 0, cans: [0, 0, 0], tyres: 0, sun: 0, jar: 0, stk: {} };
    this.fresh = Bank.fresh; this.freshT = this.fresh >= 0 ? 3 : 0; this.stkHint = this.fresh >= 0;
    car.mud = []; car.hatLift = 0; car.hatV = 0;
    const L = [0, 1, 2, 3], R = [4, 5, 6, 7], ys = [150, 290, 430, 570];
    this.btns = [];
    L.forEach((ci, k) => this.btns.push(this.catButton(ci, 100, ys[k])));
    R.forEach((ci, k) => this.btns.push(this.catButton(ci, 1180, ys[k])));
    this.dice = new Button({ x: 520, y: 652, r: 50, bg: '#ff922b', icon: '🎲', onClick: () => this.randomAll() });
    this.goBtn = new Button({ x: 770, y: 650, r: 62, bg: '#40c057', icon: '🏁', onClick: () => this.start() });
    this.btns.push(this.dice, this.goBtn);
    this.picker = null;
    this.pickClose = new Button({ x: 1090, y: 120, r: 34, bg: '#ff6b6b', icon: '✖️' });
    Music.play('garage');
    say((this.stkHint ? 'Yeni çıkartman var! Arabana yapıştır!' : 'Arabanı değiştir!'), true);
    Doodle.dead = false; Story.call(Doodle, 'enterGarage');
  },
  /* Garajda aynı anda tek davet olur: el gösteren, kendiliğinden kıpırdayıp ses çıkaran ne varsa önce burada sorar: benden önce ilgi isteyen
     var mı (me yoksa: herhangi biri)? Yeni bir davet için sıraya `wants`'ı olan bir nesne eklemek yeter; öndeki isterken arkadaki bekler */
  busy(me) {
    const line = [this, Doodle];
    return !!this.picker || line.slice(0, me ? line.indexOf(me) : line.length).some(q => q.wants);
  },
  get wants() { return this.stkHint; }, // yeni çıkartma kendine çağırır
  catButton(ci, x, y) {
    const cat = CATS[ci];
    const b = new Button({ x, y, r: 58, bg: cat.bg, icon: cat.icon, onClick: () => this.openPicker(cat.key) });
    if (cat.key === 'wheels') b.drawIcon = (t, r) => drawRoundIconWheel(car.wheels, r, t);
    return b;
  },
  openPicker(key) {
    this.picker = { key, t: 0 }; this.idle = 0; Snd.pop();
  },
  pickerLayout() {
    const n = CAT[this.picker.key].names.length;
    const cols = Math.ceil(Math.sqrt(n * 1.7)), rows = Math.ceil(n / cols);
    const cw = 940 / cols, ch = Math.min(540 / rows, cw * 0.95);
    const gy0 = 400 - (rows * ch) / 2 + 10;
    const cells = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols);
      const x0 = 640 - (inRow * cw) / 2;
      cells.push({ i, x: x0 + c * cw + 6, y: gy0 + r * ch + 6, w: cw - 12, h: ch - 12 });
    }
    return { cells, top: gy0 - 30, bot: gy0 + rows * ch + 20 };
  },
  drawPicker(t) {
    const pk = this.picker, key = pk.key, cat = CAT[key];
    const k = easeOut(clamp(pk.t / 0.18, 0, 1));
    ctx.fillStyle = `rgba(30,20,50,${0.45 * k})`; ctx.fillRect(0, 0, W, H);
    const L = this.pickerLayout();
    ctx.save(); ctx.translate(640, 400); ctx.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); ctx.translate(-640, -400);
    workshopPanel(150, L.top - 20, 980, L.bot - L.top + 26, cat.bg);
    // kategori simgesi + kapat
    ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; circ(190, L.top - 20, 44, cat.bg, true);
    if (key === 'wheels') drawWheel(car.wheels, 190, L.top - 20, 26, t * 2, true); else drawSymbol(cat.icon, 190, L.top - 20, 44, t);
    this.pickClose.y = L.top - 20; this.pickClose.draw(t);
    for (const c of L.cells) {
      const sel = car[key] === c.i;
      ctx.save();
      box(c.x, c.y + 4, c.w, c.h, 22, '#d7b493');
      box(c.x, c.y, c.w, c.h, 22, sel ? '#fff3bf' : '#fff', sel ? '#ffad15' : '#ead7bf', sel ? 7 : 3);
      ctx.clip();
      const cx = c.x + c.w / 2, cy = c.y + c.h / 2, m = Math.min(c.w, c.h);
      if (key === 'color') { ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(cx, cy, m * 0.32, COLORS[c.i][0], true); ell(cx - m * 0.1, cy - m * 0.12, m * 0.08, m * 0.05, -0.6, 'rgba(255,255,255,0.6)'); }
      else if (cat.icons) emoji(cat.icons[c.i], cx, cy, m * 0.5);
      else if (key === 'wheels') {
        drawWheel(c.i, cx, cy, m * 0.3, t * 1.5, true);
        if (c.i === 10) {
          drawPaintbrush(cx + 50, cy + 40, 0.9, '#ff4081');
          glint(cx + 51, cy - 44, 13 + 4 * Math.sin(t * 5), '#ffb800');
          glint(cx - 54, cy - 25, 10, '#33bcff');
        }
      }
      else {
        const tmp = Object.assign({}, car, { [key]: c.i, mud: [], honkT: 0, squash: 0, hatLift: 0, hatV: 0 });
        if (key === 'hat' && c.i === 0) { emoji('🚫', cx, cy, m * 0.45); }
        else if (key === 'face' || key === 'hat') {
          const B = BODIES[tmp.body], lift = (WHEEL_R[tmp.wheels] - 30) * 1.6;
          const mo = B.mouth || B.eye;
          const ax = key === 'face' ? (B.eye.x + mo.x) / 2 : B.hat.x, ay = (key === 'face' ? (B.eye.y + mo.y) / 2 : B.hat.y - 34) - lift;
          const sc = m / (key === 'face' ? 165 : tmp.hat === 11 ? 194 : 150);
          drawCar(tmp, cx - ax * sc, cy - ay * sc, sc, { t });
        } else {
          const sc = fitCar(tmp, c.w / 365, c.h - 22);
          drawCar(tmp, cx, c.y + c.h - 14, sc, { t });
        }
      }
      ctx.restore();
      if (sel) {
        ctx.lineWidth = 3; ctx.strokeStyle = '#fff';
        circ(c.x + 19, c.y + 19, 16, '#31bf78', true);
        drawSymbol('✅', c.x + 19, c.y + 19, 16, t);
      }
    }
    ctx.restore();
  },
  pickerClick(p) {
    if (this.pickClose.hit(p)) { this.picker = null; Snd.click(); return; }
    const L = this.pickerLayout();
    for (const c of L.cells) {
      if (p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h) {
        const key = this.picker.key;
        this.picker = null;
        car[key] = c.i;
        this.afterChange(key);
        if (key !== 'horn') say(CAT[key].names[c.i]);
        // kendi tekerleğini seçtiyse atölyeyi aç
        if (key === 'wheels' && c.i === 10) go(WheelStudio);
        return;
      }
    }
    if (p.x < 150 || p.x > 1130 || p.y < L.top - 20 || p.y > L.bot + 20) { this.picker = null; Snd.click(); }
  },
  carScale() { return fitCar(car, 1.2, 376); },
  partPos(key) {
    const s = this.carScale(), x = 640, y = 560 - this.z;
    const B = BODIES[car.body];
    switch (key) {
      case 'wheels': return { x: x + B.wheels[0] * s, y: y - 30 * s };
      case 'hat': return carTop(car, x, y, s);
      case 'face': return carAnchor(car, x, y, s, 'eye');
      case 'trail': case 'horn': return carAnchor(car, x, y, s, 'trail');
      default: return { x, y: y - 100 * s };
    }
  },
  change(key, d) {
    setCat(car, key, car[key] + d);
    this.afterChange(key);
    const name = CAT[key].names[car[key]];
    if (key !== 'horn') say(name);
  },
  afterChange(key) {
    this.shine = 1;
    this.changes++;
    this.idle = 0;
    const p = this.partPos(key);
    if (key === 'body' || key === 'color' || key === 'pattern') { Snd.poof(); poof(640, 460 - this.z, 1.5); }
    else { Snd.pop(); poof(p.x, p.y, 0.8); }
    if (key === 'horn') { honk(car, 640, 560 - this.z, this.carScale()); }
    if (key === 'trail') { for (let i = 0; i < 30; i++) emitTrail(car, 640 + rand(-10, 10), 560 - this.z, this.carScale(), 0.1, -250); }
    if (this.z <= 0) this.vz = 520;
    car.squash = 0.45; car.hatV += 300;
  },
  randomAll() {
    this.shine = 1;
    for (const c of CATS) if (Math.random() < 0.85) randomOther(car, c.key);
    Snd.magic(); poof(640, 440, 2.2); confetti(30, 300, 980, 200);
    if (this.z <= 0) this.vz = 700;
    car.squash = 0.6; car.hatV += 500;
    this.idle = 0; this.changes++;
    say(pick(['Sihirli zar!', 'Abrakadabra!', 'Vay canına!']), true);
  },
  start() { Snd.whoosh(); go(Drive); },
  exit() { car.look = null; if (Bank.fresh >= 0) { Bank.fresh = -1; Bank.save(); } },
  // çıkartma panosundaki yerler (en son toplanan 12 tanesi)
  stickerSlots() {
    const got = Bank.got.slice(-12), out = [];
    for (let i = 0; i < 12; i++) out.push({ x: 902 + (i % 4) * 52, y: 178 + Math.floor(i / 4) * 58, i: got[i] === undefined ? -1 : got[i], k: i });
    return out;
  },
  drawStickerBoard(t) {
    drawBoard(870, '#fff8e6');
    for (const sl of this.stickerSlots()) {
      if (sl.i < 0) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(160,110,60,0.35)'; ctx.setLineDash([6, 6]); circ(sl.x, sl.y, 20, null, true); ctx.setLineDash([]); continue; }
      const w = this.wig.stk[sl.k] || 0, fresh = sl.i === this.fresh && this.freshT > 0;
      const big = this.stkHint && sl.i === this.fresh; // yeni çıkartma kullanılana kadar büyük
      const k = 1 + w * 0.5 + (fresh ? Math.abs(Math.sin(t * 6)) * 0.35 : 0) + (big ? 0.4 + Math.sin(t * 4) * 0.06 : 0);
      ctx.save(); ctx.translate(sl.x, sl.y - w * 16); ctx.scale(k, k); ctx.rotate(Math.sin(sl.k * 1.7) * 0.15 + Math.sin(w * 20) * 0.3);
      circ(0, 2, 23, 'rgba(0,0,0,0.12)'); circ(0, 0, 23, '#fff');
      emoji(STICKERS[sl.i], 0, 2, 34); ctx.restore();
      if (fresh && Math.random() < 0.15) sparkle(sl.x, sl.y, 0.4, 2);
      if (this.stkHint && sl.i === this.fresh && !this.picker) { ctx.save(); ctx.translate(sl.x + 4, sl.y + 52 + Math.abs(Math.sin(t * 5)) * 12); ctx.rotate(Math.PI); emoji('👇', 0, 0, 44); ctx.restore(); }
    }
  },
  // garajda dokunulabilen süsler
  decoAt(p) {
    if (Math.hypot(p.x - 740, p.y - 210) < 60) return 'sun';
    if (p.x > 190 && p.x < 410 && p.y > 140 && p.y < 340) return 'tools';
    for (let i = 0; i < 3; i++) if (Math.abs(p.x - (230 + i * 62)) < 32 && p.y > 495 && p.y < 575) return 'can' + i;
    if (Math.abs(p.x - 1040) < 55 && p.y > 490 && p.y < 585) return 'tyres';
    if (Math.abs(p.x - JARG.x) < 40 && p.y > JARG.y - 152 && p.y < JARG.y + 5) return 'jar';
    // panonun herhangi bir yerine dokunmak en yakın çıkartmayı seçer (küçük hedefler parmakla zor)
    if (p.x > 870 && p.x < 1090 && p.y > 140 && p.y < 340) {
      let best = null, bd = 1e9;
      for (const sl of this.stickerSlots()) { if (sl.i < 0) continue; const d = Math.hypot(p.x - sl.x, p.y - sl.y); if (d < bd) { bd = d; best = sl; } }
      if (this.stkHint) best = this.stickerSlots().find(sl => sl.i === this.fresh) || best; // yeni çıkartma önce
      if (best) return 'stk' + best.k;
    }
    return null;
  },
  pokeDeco(d) {
    this.idle = 0;
    if (d === 'sun') { this.wig.sun = 1; Snd.whee(); sparkle(740, 210, 0.7, 8); return; }
    if (d === 'tools') { // alet panosu: tak tuk, arabada rastgele bir şey değişir
      this.wig.tools = 1; Snd.tone(1500, 0.06, { type: 'square', vol: 0.06 }); Snd.tone(1100, 0.08, { type: 'square', vol: 0.06, delay: 0.1 });
      const key = pick(['body', 'face', 'hat', 'trail', 'pattern']);
      randomOther(car, key); this.afterChange(key); say(CAT[key].names[car[key]]);
      return;
    }
    if (d.startsWith('can')) { // boya kutusu: o renk arabaya sıçrar
      const i = +d[3], ci = [0, 4, 2][i], col = COLORS[ci][0];
      this.wig.cans[i] = 1;
      for (let k = 0; k < 18; k++) addP({ x: 230 + i * 62, y: 505, vx: rand(150, 420), vy: rand(-620, -380), g: 1400, size: rand(6, 11), life: 0.8, col });
      Snd.splash();
      setTimeout(() => { if (scene !== this) return; car.color = ci; this.afterChange('color'); say(COLORS[ci][1]); }, 350);
      return;
    }
    if (d === 'tyres') { this.wig.tyres = 1; Snd.boing(); this.change('wheels', car.wheels === 9 ? 2 : 1); return; }
    if (d === 'jar') { this.wig.jar = 1; say('Sıradaki çıkartma! Yıldız topla!', true); [0, 1, 2].forEach(k => Snd.tone(1318 + k * 260, 0.12, { type: 'triangle', vol: 0.08, delay: k * 0.07 })); sparkle(JARG.x, JARG.y - 50, 0.6, 6); return; }
    if (d.startsWith('stk')) { // çıkartma arabaya uçar ve yapışır (en çok 3; en eskisi kalkar)
      const k = +d.slice(3), sl = this.stickerSlots()[k], i = sl.i;
      this.wig.stk[k] = 1; this.stkHint = false; Snd.whee(); say(STICKER_NAMES[i], true);
      const st = car.stickers || (car.stickers = []);
      const n = stkSpots(car).length, tgtK = st.includes(i) ? st.indexOf(i) : Math.min(st.length, n - 1);
      const sc = this.carScale(), sp = stkSpots(car)[tgtK] || stkSpots(car)[0], tx = 640 + sp[0] * sc, ty = 560 - this.z + (sp[1] - carRide(car).lift) * sc;
      addP({ kind: 'flyemo', str: STICKERS[i], sx: sl.x, sy: sl.y, tx, ty, t: 0, dur: 0.6, life: 2, size: 34, size2: 46, onDone: () => {
        if (scene !== this) return;
        if (!st.includes(i)) { if (st.length >= 3) st.shift(); st.push(i); }
        Snd.pop(); Snd.clap(); sparkle(tx, ty, 0.7, 8); car.squash = 0.4; if (this.z <= 0) this.vz = 300;
      } });
    }
  },
  update(dt) {
    this.t += dt; this.idle += dt; car.look = null; // bir şeye baktıran, her karede yeniden söyler
    this.shine = Math.max(0, this.shine - dt * 1.65);
    updateCarAnim(car, dt);
    if (this.z > 0 || this.vz > 0) {
      this.vz -= 2200 * dt; this.z += this.vz * dt;
      if (this.z <= 0) { this.z = 0; this.vz = 0; car.squash = 0.5; }
    }
    car.wheelA += dt * 1.5;
    emitTrail(car, 640, 560 - this.z, this.carScale(), dt * 0.5, -160);
    const w = this.wig, dk = v => Math.max(0, v - dt * 2.5);
    w.tools = dk(w.tools); w.tyres = dk(w.tyres); w.sun = dk(w.sun); w.jar = dk(w.jar); w.cans = w.cans.map(dk);
    for (const k in w.stk) w.stk[k] = dk(w.stk[k]);
    this.freshT = Math.max(0, this.freshT - dt);
    Story.call(Doodle, 'updateGarage', dt);
    this.goBtn.pulse = !this.stkHint && (this.changes >= 3 || this.t > 10);
    if (this.picker) { this.picker.t += dt; this.idle = 0; }
    if (this.idle > 12) { this.idle = 0; say(pick(['Bir düğmeye bas!', 'Hadi yarışalım!', 'Bayrağa bas!'])); }
  },
  draw() {
    const t = this.t;
    drawWorkshopWall(t, this.wig);
    drawTools(this.wig.tools);
    this.drawStickerBoard(t);
    drawSupplies(this.wig);
    drawJar(JARG.x, JARG.y, Bank.stars / JAR_CAP, t, 0.9 + this.wig.jar * 0.15, this.wig.jar);
    { // kavanoz dolunca çıkacak çıkartmanın gölgesi
      const nx = STICKERS.findIndex((_, i) => !Bank.got.includes(i));
      if (nx >= 0) { ctx.save(); ctx.translate(JARG.x, JARG.y - 118 + Math.sin(t * 2.5) * 4); ctx.rotate(Math.sin(this.wig.jar * 18) * this.wig.jar * 0.4);
        ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(0, 0, 30, '#fff', true); ctx.drawImage(silhouette(nx), -24, -24, 48, 48);
        text('?', 20, -20, 24, '#ffd93b', { stroke: OUT, lw: 6 }); ctx.restore(); }
    }
    drawTurntable(t, this.shine);
    // başlık
    const ts = 1 + Math.sin(t * 3) * 0.03;
    ctx.save(); ctx.translate(640, 67); ctx.scale(ts, ts);
    workshopHeading('ARABANI DEĞİŞTİR!', 0, 0, 56);
    ctx.restore();
    // araba
    ell(640, 566, 152 * this.carScale() * (1 - this.z / 600), 18, 0, '#36345745');
    drawRib(); drawP();
    drawCar(car, 640, 560 - this.z, this.carScale(), { t, shine: this.shine });
    Story.call(Doodle, 'drawGarage', t);
    for (const b of this.btns) b.draw(t);
    if (!this.busy() && (this.changes >= 3 || this.t > 9)) emoji('👈', 880 + Math.abs(Math.sin(t * 5)) * 18, 652, 54);
    if (this.picker) this.drawPicker(t);
  },
  click(p) {
    if (this.picker) { this.pickerClick(p); return; }
    for (const b of this.btns) if (b.hit(p)) { b.press = 1; b.onClick(); return; }
    if (Story.call(Doodle, 'clickGarage', p)) return;
    const d = this.decoAt(p); if (d) { this.pokeDeco(d); return; }
    // arabaya tıkla = korna
    if (p.x > 420 && p.x < 860 && p.y > 160 && p.y < 600) { honk(car, 640, 560 - this.z, this.carScale()); if (this.z <= 0) this.vz = 380; this.idle = 0; }
  },
  key(e) {
    const k = e.key;
    if (e.repeat) return;
    if (this.picker) { this.picker = null; Snd.click(); return; }
    if (k === 'Enter') { this.goBtn.press = 1; this.start(); return; }
    if (k === ' ') { honk(car, 640, 560 - this.z, this.carScale()); if (this.z <= 0) this.vz = 380; this.idle = 0; return; }
    if (k === '9') { Snd.pop(); go(Paper); return; }
    if (k >= '1' && k <= '8') { const b = this.btns[+k - 1]; b.press = 1; this.change(CATS[[0, 1, 2, 3, 4, 5, 6, 7][+k - 1]].key, +1); return; }
    if (k.length === 1 || k.startsWith('Arrow')) {
      // rastgele tuşa basmak = rastgele bir şey değişir
      const cat = pick(CATS);
      const b = this.btns.find(bb => bb.icon === cat.icon); if (b) b.press = 1;
      randomOther(car, cat.key); this.afterChange(cat.key);
      if (cat.key !== 'horn') say(cat.names[car[cat.key]]);
    }
  },
  buttons() { return this.picker ? [this.pickClose] : this.btns; },
};

// ---------------- Tekerlek atölyesi (kendi tekerleğinin şeklini ve boyasını yap)
const WCOLORS = ['#ff4747', '#ff9f1c', '#ffd23f', '#4cc95a', '#3d8bff', '#9b5de5', '#ff6fb5', '#25c4c4', '#ffffff', '#4b4b6e', '#8b5a2b', '#ffe066'];
const WSTAMPS = ['⭐', '❤️', '🌸', '🌈', '⚡', '🐞', '👑', '🍭'];
const WS_CX = 390, WS_CY = 380, WS_R = 224;
const WS_BTN_ON = '#ffd43b', WS_BTN_OFF = '#c6eaff';
const BUMP_TXT = ['Düz yol', 'Hafif sallanıyor', 'Tümsekli!', 'Çok tümsekli!!', 'ÇILGIN TÜMSEK!!!'];
const WS_ROAD = { x: 704, y: 488, w: 388, h: 178 };
const WS_COUNT = { x: 841, y: 355, r: 40 };
const WS_METER = { x: 717, y: 416, w: 496, h: 53 };

function drawPaintbrush(x, y, scale, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(0.7);
  ctx.lineJoin = 'round';
  ink('M-7 6 Q-9 -34 0 -36 Q9 -34 7 6Z', '#ffb52e');
  ink('M-10 10 Q-20 27 1 36 Q-1 32 9 25 Q16 18 10 10Z', color);
  box(-11, 0, 22, 12, 3, fade(0, 12, '#fff', '#a7c7e9'), OUT);
  ell(-6, 20, 2, 4, -0.5, '#ffffffb0');
  ctx.restore();
}

function drawPinwheel(t, r) {
  for (let i = 0; i < 6; i++) {
    const k = clamp((t % 2.8 - i * 0.1) * 4, 0, 1);
    ctx.save(); ctx.rotate(i * TAU / 6 + t * 0.6);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ell(0, -r * (0.25 + 0.25 * k), r * 0.21, r * (0.12 + 0.24 * k), 0.35, WCOLORS[i], true);
    ctx.restore();
  }
  circ(0, 0, r * 0.19, '#fff', true);
}

// Şeklin örnekleri eşit açılı. Işın ile o açıdaki kenarın kesişimi,
// yıldızın girintisinde de çubuğun ucunda da gerçek boyama sınırını verir.
function wheelEdge(a) {
  const pts = CW.pts, n = pts.length;
  const i = Math.floor(((a + Math.PI / 2) / TAU + 2) * n) % n;
  const [x, y] = pts[i], [u, v] = pts[(i + 1) % n];
  return WS_R * (x * v - y * u) / (Math.cos(a) * (v - y) - Math.sin(a) * (u - x));
}

// Sivri uçlarda da boyanın dış çizginin altında kaybolmaması için
// en yakın kenara olan uzaklığı bul.
function wheelClearance(x, y) {
  let minSq = Infinity;
  for (let i = 0; i < CW.pts.length; i++) {
    const [ax, ay] = CW.pts[i], [bx, by] = CW.pts[(i + 1) % CW.pts.length];
    const dx = bx - ax, dy = by - ay, u = x / WS_R - ax, v = y / WS_R - ay;
    const k = clamp((u * dx + v * dy) / (dx * dx + dy * dy), 0, 1);
    minSq = Math.min(minSq, (u - k * dx) ** 2 + (v - k * dy) ** 2);
  }
  return WS_R * Math.sqrt(minSq);
}

const WheelStudio = {
  color: 'rainbow', brushW: 52, kind: 'brush', stamp: 0, mode: 'shape', magic: true,
  enter() {
    this.t = this.travel = this.spin = this.boost = this.roadDist = this.carHop = 0;
    this.polyWig = this.meterWig = 0;
    this.pointer = null; this.drag = -1;
    this.hist = []; this.lastLv = this.bumpLv(); this.touched = false;
    car.wheels = 10;
    this.preview = { ...car, mud: [], honkT: 0, squash: 0, hatLift: 0, hatV: 0, wheelA: 0 };
    this.btns = [];
    const add = (o, mode) => {
      const b = new Button({ bg: WS_BTN_OFF, ...o, mode });
      this.btns.push(b); return b;
    };

    for (const [mode, y] of [['shape', 208], ['paint', 345]]) add({
      x: 74, y, r: 51, sel: () => this.mode === mode,
      drawIcon: (t, r) => {
        if (mode === 'paint') { drawSymbol('🎨', 0, 0, r, t); return; }
        ctx.lineWidth = 4; ctx.strokeStyle = OUT;
        starPath(0, 0, 32, 18); ctx.fillStyle = '#4dabf7'; ctx.fill(); ctx.stroke();
        for (let i = 0; i < 5; i++) circ(32 * Math.cos(cwAng(i, 5)), 32 * Math.sin(cwAng(i, 5)), 5, '#fff', true);
      },
      onClick: () => {
        if (this.mode !== mode) {
          this.mode = mode; this.touched = false; this.spin = 0;
          say(mode === 'shape' ? 'Köşeleri çek!' : 'Boya ve süsle!', true);
          this.syncButtons();
        }
        Snd.pop();
      },
    });

    // Hazır şekillerin küçük resimleri her karede yeniden hesaplanmaz.
    CW_PRESETS.forEach((pr, i) => {
      const shape = pr.make(), pts = shapeOutline(shape);
      add({
        x: 743 + (i % 6) * 89, y: 167 + Math.floor(i / 6) * 91, r: 38,
        sel: () => shape.smooth === CW.sh.smooth && shape.r.length === CW.sh.r.length && shape.r.every((v, j) => v === CW.sh.r[j]),
        onClick: () => { this.reshape(pr.make()); Snd.pop(); sparkle(WS_CX, WS_CY, 0.8, 8); },
        drawIcon: (t, r) => {
          ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = OUT;
          cwPath(r * 0.78, 1, ctx, pts); ctx.fillStyle = fade(-r, r, '#74799b', '#25223a'); ctx.fill(); ctx.stroke();
          cwPath(r * 0.78, 0.52, ctx, pts); ctx.fillStyle = '#d6f1ff'; ctx.fill();
        },
      }, 'shape');
    });
    for (const delta of [-1, 1]) add({
      x: WS_COUNT.x + delta * 87, y: WS_COUNT.y, r: 37,
      onClick: () => {
        const n = clamp(CW.sh.r.length + delta, 3, 16);
        Snd.click(); this.polyWig = 1;
        if (n === CW.sh.r.length) return;
        this.reshape({ smooth: CW.sh.smooth, r: cwResample(CW.sh.r, n) });
        say(delta < 0 ? 'Daha az köşe!' : 'Daha çok köşe!', true);
      },
      drawIcon: () => {
        box(-16, -4, 32, 8, 4, OUT);
        if (delta > 0) box(-4, -16, 8, 32, 4, OUT);
      },
    }, 'shape');
    add({ x: 1050, y: 355, r: 38,
      onClick: () => {
        this.reshape({ smooth: !CW.sh.smooth, r: CW.sh.r });
        Snd.click(); say(CW.sh.smooth ? 'Yumuşak!' : 'Sivri!', true);
      },
      drawIcon: () => {
        ctx.beginPath();
        if (CW.sh.smooth) for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 19 + Math.sin(a * 5) * 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        else starPath(0, 0, 26, 12, 7);
        ctx.closePath(); ctx.fillStyle = CW.sh.smooth ? '#4dabf7' : '#ff6b6b'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke();
      },
    }, 'shape');
    add({ x: 1173, y: 355, r: 42, bg: '#ff922b', icon: '🎲',
      onClick: () => { this.reshape(cwRandomShape()); Snd.boing(); sparkle(WS_CX, WS_CY, 0.8, 8); } }, 'shape');

    // Sağdaki büyük ikili: tek fırça veya altılı çiçek. Silgi hep tek çalışır.
    for (const magic of [true, false]) add({
      x: 1189, y: magic ? 162 : 253, r: 39,
      sel: () => this.kind !== 'erase' && this.magic === magic,
      drawIcon: (t, r) => magic ? drawPinwheel(t, r) : drawPaintbrush(0, 0, 0.88, this.inkColor(0)),
      onClick: () => {
        this.magic = magic;
        if (this.kind === 'erase') this.kind = 'brush';
        this.touched = false; Snd.pop();
      },
    }, 'paint');

    const colorButton = (c, x, y) => add({
      x, y, r: 33, sel: () => this.kind === 'brush' && this.color === c,
      onClick: () => { this.color = c; this.kind = 'brush'; Snd.click(); },
      drawIcon: (t, r) => {
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        if (c === 'rainbow') {
          for (let i = 0; i < 6; i++) {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 24, cwAng(i, 6), cwAng(i + 1, 6) + 0.02);
            ctx.fillStyle = WCOLORS[i]; ctx.fill();
          }
        }
        circ(0, 0, 24, c === 'rainbow' ? null : c, true); ell(-7, -13, 9, 4, -0.5, '#ffffffaa');
      },
    }, 'paint');
    WCOLORS.forEach((c, i) => colorButton(c, 740 + (i % 6) * 74, 164 + Math.floor(i / 6) * 83));
    WSTAMPS.forEach((em, i) => add({
      x: 740 + (i % 4) * 75, y: 337 + Math.floor(i / 4) * 84, r: 34,
      sel: () => this.kind === 'stamp' && this.stamp === i,
      onClick: () => { this.stamp = i; this.kind = 'stamp'; Snd.pop(); },
      drawIcon: () => emoji(em, 0, 0, 44),
    }, 'paint'));
    [12, 28, 52].forEach((w, i) => add({
      x: 1046 + i * 75, y: 337, r: 33,
      sel: () => this.kind === 'brush' && this.brushW === w,
      onClick: () => { this.brushW = w; this.kind = 'brush'; Snd.click(); },
      drawIcon: () => { ctx.lineWidth = 3; ctx.strokeStyle = OUT; circ(0, 0, w * 0.42, this.inkColor(0), true); },
    }, 'paint'));
    colorButton('rainbow', 1046, 421);
    add({ x: 1121, y: 421, r: 33, icon: '🧽', sel: () => this.kind === 'erase',
      onClick: () => { this.kind = 'erase'; this.touched = true; Snd.click(); } }, 'paint');
    add({ x: 1196, y: 421, r: 33, icon: '🗑️',
      onClick: () => {
        if (!artMarks) { Snd.click(); return; }
        this.snap(true); artClear(); artMarks = 0; artSave(); Snd.poof();
      } }, 'paint');

    this.undoBtn = add({ x: 74, y: 598, r: 48, icon: '↩️', onClick: () => this.undo() });
    add({ x: 1040, y: 567, r: 34, bg: '#ff922b', icon: '📯', pulse: true, onClick: () => this.testRide() });
    add({ x: 1172, y: 578, r: 60, bg: '#40c057', icon: '✅', onClick: () => this.finish() });
    this.syncButtons();
    Music.play('garage');
    say('Tekerleğini yap!', true);
  },

  syncButtons() {
    this.undoBtn.bg = this.hist.length ? '#ff922b' : '#adb5bd';
    for (const b of this.btns) {
      if (b.mode) b.visible = b.mode === this.mode;
      if (b.visible && b.sel) b.bg = b.sel() ? WS_BTN_ON : WS_BTN_OFF;
    }
  },
  // Her harekete bir geri alma adımı. Şekil değişirken boyayı kopyalama.
  snap(paint = false) {
    this.hist.push(paint
      ? { art: artCtx.getImageData(0, 0, artCv.width, artCv.height), marks: artMarks }
      : { sh: { smooth: CW.sh.smooth, r: CW.sh.r.slice() } });
    if (this.hist.length > 15) this.hist.shift();
  },
  undo() {
    const h = this.hist.pop();
    if (!h) { Snd.click(); return; }
    if (h.sh) { CW.sh = h.sh; cwBuild(); cwSave(); }
    else { artCtx.putImageData(h.art, 0, 0); artMarks = h.marks; artSave(); }
    this.spin = 0; this.touched = true;
    Snd.wiu(); poof(WS_CX, WS_CY, 0.8);
  },
  reshape(sh) {
    this.snap(); this.spin = 0;
    CW.sh = sh; cwBuild(); cwSave();
    this.boost = 0.6;
  },
  bumpLv() { return CW.bump < 1.5 ? 0 : CW.bump < 5 ? 1 : CW.bump < 10 ? 2 : CW.bump < 17 ? 3 : 4; },
  inkColor(i) {
    return this.color === 'rainbow' ? WCOLORS[(i + Math.floor(this.travel / 32)) % 6] : this.color;
  },
  // Tekerleğin merkezine göre, dönüşü geri alınmış ekran noktaları.
  angle() { return -TAU * this.spin * this.spin; },
  local(p) {
    const a = -this.angle(), x = p.x - WS_CX, y = p.y - WS_CY;
    return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
  },
  marks(p, bloom = false) {
    if (this.kind === 'erase') return [{ x: p.x, y: p.y, size: 60 }];
    const stamp = this.kind === 'stamp', d = Math.hypot(p.x, p.y);
    const marks = [];
    for (let i = 0; i < (this.magic ? 6 : 1); i++) {
      const a = Math.atan2(p.y, p.x) + i * TAU / 6, edge = wheelEdge(a);
      const dx = Math.cos(a), dy = Math.sin(a);
      let r = bloom ? edge * 0.56 : Math.min(d, edge - (stamp ? Math.min(46, edge * 0.4) : 9));
      const margin = stamp ? Math.min(18, edge * 0.2) : 9;
      let room = wheelClearance(r * dx, r * dy);
      while (room < margin && r > 8) {
        r -= 6;
        room = wheelClearance(r * dx, r * dy);
      }
      const size = stamp ? Math.min(84, room * 1.65, this.magic ? r * 0.96 : Infinity)
        : Math.min(this.brushW * WS_R / ART_RES, bloom ? r * 0.84 : Infinity);
      marks.push({ x: r * dx, y: r * dy, size });
    }
    return marks;
  },
  paint(p) {
    const next = this.marks(p, this.bloom), erase = this.kind === 'erase';
    const k = ART_RES / WS_R;
    artCtx.save();
    artCtx.setTransform(k, 0, 0, k, ART_RES, ART_RES);
    cwPath(WS_R, 1, artCtx); artCtx.clip();
    artCtx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    artCtx.lineCap = 'round';
    next.forEach(({ x, y, size }, i) => {
      if (this.kind === 'stamp') {
        artCtx.font = `${size}px ${EMOJI}`;
        artCtx.textAlign = 'center'; artCtx.textBaseline = 'middle';
        artCtx.fillText(WSTAMPS[this.stamp], x, y + size * 0.06);
      } else {
        artCtx.lineWidth = size;
        if (this.last) {
          const prev = this.last[i];
          artCtx.strokeStyle = this.inkColor(i);
          artCtx.beginPath(); artCtx.moveTo(prev.x, prev.y); artCtx.lineTo(x, y); artCtx.stroke();
        } else {
          // Tek dokunuşta sıfır uzunluklu çizgi bazı tarayıcılarda görünmez.
          artCtx.fillStyle = this.inkColor(i);
          artCtx.beginPath(); artCtx.arc(x, y, artCtx.lineWidth / 2, 0, TAU); artCtx.fill();
        }
      }
    });
    artCtx.restore();
    this.last = next; this.previous = p; artMarks++;
  },

  handleP(i) {
    const a = cwAng(i, CW.sh.r.length), r = CW.sh.r[i] * WS_R;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  },
  grab(p) {
    let best = Infinity;
    for (let i = 0; i < CW.sh.r.length; i++) {
      const h = this.handleP(i), d = Math.hypot(h.x - p.x, h.y - p.y);
      if (d < best) { this.drag = i; best = d; }
    }
    this.pulled = false;
    this.offset = best < 34 ? CW.sh.r[this.drag] * WS_R - Math.hypot(p.x, p.y) : 0;
    if (best >= 34) this.pull(p);
    Snd.click();
  },
  pull(p) {
    const r = clamp((Math.hypot(p.x, p.y) + this.offset) / WS_R, CW_MIN, 1);
    if (Math.abs(CW.sh.r[this.drag] - r) < 0.01) return;
    if (!this.pulled) { this.snap(); this.pulled = true; }
    CW.sh.r[this.drag] = Math.round(r * 50) / 50;
    cwBuild();
  },
  testRide() {
    if (this.carHop > 0 && this.spin > 0) return;
    this.touched = true;
    this.spin = this.boost = this.carHop = 1;
    Snd.boing(); Snd.horn(car.horn);
  },
  update(dt) {
    this.t += dt;
    const lv = this.bumpLv();
    if (lv !== this.lastLv && this.drag < 0) {
      this.lastLv = lv; this.meterWig = 1;
      say(BUMP_TXT[lv], true);
    }
    this.polyWig = Math.max(0, this.polyWig - dt * 2.5);
    this.meterWig = Math.max(0, this.meterWig - dt * 1.5);
    if (this.pointer === null) this.spin = Math.max(0, this.spin - dt * 0.95);
    this.boost = Math.max(0, this.boost - dt);
    this.roadDist += dt * (106 + this.boost * 330);
    const c = this.preview;
    c.wheelA += dt * (5 + this.boost * 16);
    c.squash = Math.max(0, c.squash - dt * 3);
    if (this.carHop > 0) {
      this.carHop = Math.max(0, this.carHop - dt * 1.4);
      if (!this.carHop) {
        c.squash = 0.25 + lv * 0.09; Snd.thud();
        for (let i = 0; i < 5 + lv * 2; i++) {
          const side = i % 2 ? -1 : 1;
          addP({ x: WS_ROAD.x + 168 + side * 48, y: WS_ROAD.y + 150, vx: side * rand(40, 140),
            vy: rand(-120, -40), size: rand(4, 9), grow: 13, life: 0.35, col: '#fff3cb' });
        }
      }
    }
    this.syncButtons();
  },

  draw() {
    const t = this.t, shape = this.mode === 'shape';
    drawWorkshopWall(t);
    workshopHeading('TEKERLEK ATÖLYESİ', 640, 56, 52);
    workshopPanel(681, 102, 573, 586, '#278fc4');
    if (shape) this.drawShapePanel();
    else {
      box(1149, 119, 80, 177, 40, '#82c6dc');
      box(701, 295, 300, 168, 32, '#ffdda3');
      box(1011, 295, 222, 168, 32, '#bce6ed');
    }
    this.drawRoad(t);
    this.drawStand(t);
    ctx.save(); ctx.translate(WS_CX, WS_CY); ctx.rotate(this.angle());
    drawCustomWheel(WS_R);
    if (shape) this.drawHandles(t);
    if (!this.touched && this.pointer === null) this.drawHint(t, shape);
    ctx.restore();
    drawP();
    for (const b of this.btns) {
      b.draw(t);
      if (!b.visible || !b.sel || !b.sel()) continue;
      const x = b.x + b.r * 0.65, y = b.y + b.r * 0.62;
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff';
      circ(x, y, 11, '#31bf78', true);
      drawSymbol('✅', x, y, 13, t);
    }
  },

  drawStand(t) {
    ctx.save(); ctx.translate(WS_CX, WS_CY);
    ell(0, 291, 230, 23, 0, '#4e26424f');
    box(-177, 219, 354, 72, 26, fade(219, 291, '#6ee6ff', '#328db9', '#245789'), OUT, 6);
    ctx.strokeStyle = OUT; ctx.lineWidth = 6;
    circ(0, 0, 271, fade(-271, 271, '#85dafa', '#3289ba', '#235384'), true);
    circ(0, -6, 266, fade(-272, 260, '#ffffff', '#b6e4ff'), true);
    ctx.lineWidth = 4; ctx.strokeStyle = '#6794bd';
    circ(0, -2, 247, fade(-248, 245, '#bfe8ff', '#f0fcff'), true);
    for (let i = 0; i < 24; i++) {
      const a = i * TAU / 24, x = Math.cos(a) * 256, y = Math.sin(a) * 256 - 5;
      const light = (i + Math.floor(t * 4 + this.spin * 24)) % 3 === 0;
      circ(x, y, 6, '#436c98'); circ(x, y, 4.5, light ? '#ffe952' : '#89ddfe');
      if (light && this.boost) glint(x, y, 14 * this.boost);
    }
    ctx.restore();
  },

  drawHint(t, shape) {
    const k = Math.abs(Math.sin(t * 1.55));
    let x = 0, y;
    if (shape) {
      const h = this.handleP(0);
      y = h.y + (h.y < -WS_R * 0.65 ? 78 : -78) * k;
    } else {
      if (this.kind === 'erase') return;
      const a = -Math.PI / 2 + 0.45 * k;
      const marks = this.marks({ x: Math.cos(a) * 151, y: Math.sin(a) * 151 });
      x = marks[0].x; y = marks[0].y;
      ctx.save(); cwPath(WS_R); ctx.clip(); ctx.globalAlpha = 0.3 + k * 0.32;
      marks.forEach((m, i) => {
        if (this.kind === 'stamp') emoji(WSTAMPS[this.stamp], m.x, m.y, m.size);
        else circ(m.x, m.y, m.size / 2, this.inkColor(i));
      });
      ctx.restore();
    }
    emoji('👆', x + 7, y + 31, 57);
  },

  drawHandles(t) {
    ctx.save();
    ctx.strokeStyle = '#4591c4a8'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
    circ(0, 0, WS_R, null, true);
    if (this.drag >= 0) {
      const a = cwAng(this.drag, CW.sh.r.length);
      ctx.strokeStyle = '#ffbf38'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(WS_R * Math.cos(a), WS_R * Math.sin(a)); ctx.stroke();
    }
    ctx.setLineDash([]);
    for (let i = 0; i < CW.sh.r.length; i++) {
      const h = this.handleP(i), on = i === this.drag;
      const r = on ? 25 : 19 + Math.sin(t * 5 + i);
      ctx.lineWidth = 4; ctx.strokeStyle = OUT;
      circ(h.x, h.y + 3, r, '#4d284879');
      circ(h.x, h.y, r, on ? '#ffd43b' : '#fff', true);
      circ(h.x, h.y, 7, on ? OUT : '#ff477a');
    }
    ctx.restore();
  },

  drawShapePanel() {
    box(702, 308, 269, 94, 47, '#c6e7eb');
    const n = CW.sh.r.length, pw = this.polyWig;
    ctx.save(); ctx.translate(WS_COUNT.x, WS_COUNT.y); ctx.rotate(Math.sin(pw * 12) * pw * 0.5);
    ctx.scale(1 + pw * 0.2, 1 + pw * 0.2);
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = cwAng(i, n); ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); }
    ctx.closePath(); ctx.fillStyle = '#ffd43b'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke();
    for (let i = 0; i < n; i++) { const a = cwAng(i, n); circ(Math.cos(a) * 30, Math.sin(a) * 30, 4.5, '#ff5a8a'); }
    ctx.restore();

    const lv = this.bumpLv();
    const { x, y, w, h } = WS_METER;
    box(x, y, w, h, h / 2, '#ffdfa8');
    for (let i = 0; i < 5; i++) {
      const bar = 12 + i * 5, wig = this.meterWig * Math.abs(Math.sin(this.meterWig * 10 + i)) * 11;
      box(x + 22 + i * 78, y + (h - bar) / 2 - wig, 70, bar, bar / 2, i <= lv ? ['#69db7c', '#c0eb75', '#ffd43b', '#ff922b', '#ff5a5a'][i] : '#fff7de', OUT, 3);
    }
    emoji(['🙂', '😊', '😄', '😆', '🤪'][lv], x + w - 43, y + h / 2, 42);
  },

  drawRoad(t) {
    const { x, y, w, h } = WS_ROAD, dist = this.roadDist, gy = h - 28;
    ctx.save(); ctx.translate(x, y);
    box(0, 0, w, h, 23, fade(0, gy, '#4acbff', '#dcf9ff'), '#3977a1', 6);
    ctx.clip();
    ctx.save(); ctx.translate(49, 45); ctx.scale(0.45, 0.45); drawSun(0, 0, t); ctx.restore();
    drawCloud(w + 20 - dist * 0.13 % (w + 96), 49, 0.55);
    drawHills(dist * 0.22, 111, 28, '#48cda7', 0.019);
    drawHills(dist * 0.38, 127, 21, '#a7e363', 0.029);
    const off = dist * 0.7;
    for (let i = Math.floor(off / 193); 193 * i < off + w + 24; i++) drawTree(193 * i - off, gy - 5, 0.37, i, THEMES.gunduz);
    ctx.fillStyle = '#596183'; ctx.fillRect(0, gy - 4, w, 36);
    ctx.fillStyle = '#fff6db';
    for (let i = 0; i < w + 62; i += 62) ctx.fillRect(i - dist % 62, gy + 12, 35, 5);
    const jump = Math.sin(this.carHop * Math.PI), c = this.preview;
    ell(168, gy, 80 - jump * 22, 7, 0, '#21204055');
    c.honkT = this.carHop;
    drawCar(c, 168, gy - jump * (16 + this.bumpLv() * 4), fitCar(c, 0.55, 121), { t, rot: -jump * 0.28 });
    ctx.restore();
  },

  click(p) {
    if (this.pointer !== null) return;
    for (const b of this.btns) if (b.hit(p)) { b.press = 1; b.onClick(); return; }
    const { x, y, w, h } = WS_ROAD;
    if (p.x > x && p.x < x + w && p.y > y && p.y < y + h) { this.testRide(); return; }
    if (this.mode === 'shape') {
      if (Math.hypot(p.x - WS_COUNT.x, p.y - WS_COUNT.y) < WS_COUNT.r) { say(CW.sh.r.length + ' köşe!', true); this.polyWig = 1; Snd.pop(); return; }
      const m = WS_METER;
      if (p.x > m.x && p.x < m.x + m.w && p.y > m.y - 7 && p.y < m.y + m.h + 7) { say(BUMP_TXT[this.bumpLv()], true); this.meterWig = 1; Snd.boing(); return; }
    }
    const q = this.local(p);
    if (Math.hypot(q.x, q.y) > WS_R + 24) return;
    this.touched = true;
    // Bazı tarayıcılarda fare ve dokunma aynı sayısal kimliği kullanabilir.
    this.pointer = p;
    if (p.id != null) cv.setPointerCapture(p.id);
    if (this.mode === 'shape') { this.grab(q); return; }
    this.snap(true);
    this.bloom = this.magic && this.kind !== 'erase' && Math.hypot(q.x, q.y) < 48;
    this.last = null; this.travel = 0;
    this.paint(q);
    // Çıkartmayı hemen kaydet, ama parmak kalkıncaya kadar dönüş durur.
    if (this.kind === 'stamp') this.commitPaint();
  },
  move(p) {
    if (!this.pointer || p.id !== this.pointer.id || p.pointerType !== this.pointer.pointerType) return;
    const q = this.local(p);
    if (this.drag >= 0) { this.pull(q); return; }
    if (this.kind === 'stamp') return;
    const distance = Math.hypot(q.x - this.previous.x, q.y - this.previous.y);
    if (this.bloom) {
      // Titreyen parmak tek dokunuş sayılsın. Gerçek çizgi göbekten başlar.
      if (distance < 10) return;
      artCtx.putImageData(this.hist[this.hist.length - 1].art, 0, 0);
      this.last = null; this.bloom = false;
      this.paint(this.previous);
    }
    this.travel += distance;
    this.paint(q);
  },
  up(e) {
    if (!this.pointer || (e && (e.pointerId !== this.pointer.id || e.pointerType !== this.pointer.pointerType))) return;
    this.pointer = null;
    if (this.drag >= 0) {
      this.drag = -1;
      if (this.pulled) { cwSave(); this.boost = 0.6; }
      Snd.pop(); return;
    }
    if (this.kind !== 'stamp') this.commitPaint();
  },
  commitPaint() {
    artSave();
    if (this.kind !== 'erase') {
      this.boost = 0.75;
      if (this.magic) Snd.ding(); else Snd.pop();
      const a = this.angle();
      for (const m of this.last) sparkle(WS_CX + m.x * Math.cos(a) - m.y * Math.sin(a), WS_CY + m.x * Math.sin(a) + m.y * Math.cos(a), 0.55, this.magic ? 3 : 7);
    }
    this.last = null;
  },

  finish() {
    this.up(); Snd.whoosh(); go(Garage);
    const s = Garage.carScale();
    Garage.shine = 1;
    for (const wx of wheelXs(car)) sparkle(640 + wx * s, 560 - 34 * s, 1, 14);
    say('Tekerleğin hazır!', true);
  },
  key(e) {
    if (e.key === 'Backspace') { this.up(); this.undo(); }
    else if (e.key === 'Escape' || e.key === 'Enter') this.finish();
    else if (e.key === ' ' && !e.repeat && this.pointer === null) this.testRide();
  },
  buttons() { return this.btns; },
};

// ---------------- Yarış
const LANES = [470, 563, 656];
const CARX = 300;
const GRAV = 2300;
const laneScale = y => 0.56 + (y - LANES[0]) / (LANES[2] - LANES[0]) * 0.12;
const GARDEN = 17200; // partinin manzarası: yolun boyu değişse de ağaçlar, evler yerinden oynamasın

/* Yol bir seferde tek etkinlik taşır. Yarış, sırayla gelen etkinliklerden oluşur (Story.acts); sıradakinin eşyaları yola ancak öncekisi
   bütünüyle bitince (son sözü de) döşenir, sağ kenarın hemen ötesine. Hangi hızla gidilirse gidilsin iki etkinlik üst üste gelmez.
   f arkadaş · A krema · B ev sahibinin dileği (dördüncü yarışta yalnız süs) · g odak oyunu (Odak) · s tek bir sürpriz · z boş yol: 🚀 tanıtılır ·
   ep macera · top yapışkan top ve bitiş
   w: ilerleme çubuğundaki payı · use: o sırada işe yarayan düğmeler (L ▲▼, H 📯, G 🚀), ötekiler küçülüp bekler ·
   max: en çok kaç sn; yalnızca güvenlik ağı, olağan yarışta hiç dolmaz */
const ACTS = {
  f: { w: 5, use: 'LH', max: 16 }, A: { w: 6, use: 'L', max: 16 }, B: { w: 6, use: 'L', max: 16 }, g: { w: 11, use: 'L', max: 45 },
  s: { w: 5, use: 'LH', max: 16 }, z: { w: 3, use: 'G', max: 8 }, ep: { w: 16, use: 'L', max: 60 }, top: { w: 13, use: 'L', max: Infinity },
};
const ACT = {
  first: 1040, // etkinliğin ilk eşyası arabadan bu kadar ileride (px): ekranın hemen dışı
  start: 500, // yarışın ilki daha da ileride: "Haydi, arkadaşları topla!" bitsin, ilk arkadaşın çağrısı da duyulsun
  talk: 1, wait: 3.2, // önceki sözün en çok bu kadarı (sn) sıradakinin üstüne taşar · susması en çok bu kadar beklenir
  all: 350, // son sürpriz de: "Herkes bindi!" söylenirken yaklaşır, ardından yol boş kalmaz
  late: 42, // yarış bu kadar sürdüyse maceradan önceki sürpriz atlanır
};
/* Yıldız yolu: etkinliklerin arasındaki boş yola bir ya da iki dizi yıldız serilir. Etkinlik sayılmaz ve hiçbirinin içine girmez: oyun, dilek, hırsız
   ve top yine boş yolda gelir. Yol arabanın yanındaki şeritte başlar, bazen kıvrılır; ileride bekleyen varsa onun şeridine, sürpriz varsa ona götürür.
   edge: ekranın hemen dışı (arabadan) · n, gap: bir dizide kaç yıldız, araları · bend: iki dizinin arası: kıvrılmaya vakit kalsın ·
   clear: sıradaki etkinlik son yıldızdan en az bu kadar sonra */
const TRAIL = { edge: 1010, n: 3, gap: 80, bend: 200, clear: 170, start: [400, 5] };
/* Etkinliklerin sırası. nth: bu tür maceradan kaçıncısı; oyunun yeri onunla değişir. Dev uzun sürer: o yarışlarda ya oyun olur ya dilek.
   early: macera en başta · mid: pasta dilekten sonra havada kapılır */
function dealActs({ race, ep, early, mid, wish, nth, rocket }) {
  const thief = ep === 'A';
  let s = race === 1 ? 'f g A f g f ep f s top'
    : early ? (thief ? 'f ep f g A f B f s top' : wish ? 'f ep f A f B f s top' : 'f ep f g f A f s top')
    : mid ? 'f g f A f B ep f s top'
    : thief ? ['f g A f B f s ep f s top', 'f A f g f B s ep f s top', 'f A f B f g ep f s top'][nth % 3]
    : wish ? 'f A f B f ep f s top' : ['f g f A f ep f s top', 'f A f g f ep f s top'][nth % 2];
  if (rocket) s = s.replace('ep', 'ep z');
  return s.split(' ');
}
// sürprizler: yolda tek başına duran bir oyuncak
const TOYS = ['banana', 'ramp', 'boost', 'gift', 'mud', 'paint', 'balloons', 'animal', 'wash'];

// ---------------- Büyük Pasta Macerası: pastayı süsle, hırsızı yakala, uyuyan devin mağarasından geç
/* Bütün süreler (sn), yerler (px) ve sınırlar tek tabloda: oyun da tools/test-cake.js de buradan okur. */
const ADV_T = {
  // yol
  holdV: 440, tipV: 60, holdEase: 8, slowV: 320, slowEase: 8, // hızlar (px/sn) ve oturma katsayısı (8: 0.4-0.5 sn'de)
  watchdog: 30, rise: 1540, riseEarly: 1320, // uzaktaki dev maceradan bu kadar px önce doğrulur (3.5 / 3 sn)
  // süs sıraları
  trayGap: 90, build: 2.2, buildDone: 1.04, buildFly: 1.8, glow: 1.5, // yapım anı: 1.04'te biter, 1.8'e kadar bakılır, 0.4 dönüş
  wishClose: 2.0, wishPeek: 1, wishOpen: 3.5, wishLeft: 2.0, wishReact: 1.1, hop: 0.5, // hop: pastanın göstergeden ortaya zıplaması
  // hırsızlık ve kovalamaca
  theft: 2.4, theftAt: { tail: 0, climb: 0.5, grab: 1.3, jump: 1.6, tongue: 2.1 }, theftSpoons: 3,
  theftMid: { grab: 0.5, up: 1, jump: 1.6, tongue: 2.1 }, theftBox: { leap: 0.7, grab: 1.3, fall: 1.4, burst: 2 }, theftVac: { hose: 0.6, suck: 1, grab: 1.3, flup: 1.6 }, // öbür açılışlar
  chase: { x: 720, hit: 455, slide: 0.55, slideGas: 0.35, spring: 0.6, bumps: 3, bumpsFirst: 2, dwell: [3, 2.6, 2.2], dwellFirst: 3.6, signal: 0.6, teach: 2,
    ears: 1.2, rasp: 3, help: 6, helpNext: 5, helpFirst: 1, idleHelp: [3.5, 3, 3], force: 9, own: 2.5, forceFirst: 6, hop: 0.45, duck: 0.9, trip: 0.85 },
  caught: 2.6, caughtAt: { burst: 0.28, gift: 0.55, give: 0.9, plop: 1.3, talk: 1.35, tie: 2.15 }, confess: 3.4, // patlar · pasta eve uçar · nedenini söyler · balona tutunur
  // mağara
  cave: { sink: 0.45, enter: 3.6, eyes1Max: 5, reveal1: 1.2, reveal1Solo: 1.6, eyes2Max: 5, eyes2MaxC: 4.5, eyes2Try: 7, tryLane: 2, tryRight: 2.5, late: 1,
    reveal2: 1, reveal2C: 1.4, disco: 4, heykel: 1.8, sneeze: 1.6, puff: 0.18, land: 0.9, wave: 2, cakeBack: 0.5,
    riseT: 0.6, awakeV: 560, stareAt: 800, stareV: 110, stare: 1.05, // doğrulma · uyanık devin bakışı: hızlar (px/sn), başladığı yer, süresi
    eyesWallX: 900, eyesLaneX: 980, answer: 0.35, // gözlerin yeri, korna halkasının gözlere varması
    tileAt: [0.4, 2.1], heykelAt: 1.1, crystalAt: 0.5, change: 0.42 }, // disko: yıldız kareler, heykel, kristal mumlar · hapşırıkta arabanın değiştiği an
  // parti
  tat: 4.1, tatAt: { push: 0.4, chew: 1.0, guests: 2.1, pan: 2.4, host: 3.7, back: 4.1 },
  taste: { chew: 0.6, len: 2.8, host: 2.1, later: 2.52 }, // çiğneme, sonra süsün tadı: misafirler, ev sahibi, sonradan uçan dilimler
  cam: { guests: { x: 545, y: 466, k: 1.42 }, host: { x: 780, y: 439, k: 1.28 }, guestsGum: { x: 545, y: 432, k: 1.25 }, hostGum: { x: 768, y: 432, k: 1.25 } }, // tadımın kamerası
  seekQuiet: 6, seekFinds: 2,
  hold: { A1: 13.8, A: 18.4, B1: 17.4, B: 24.3, C: 20.9 }, // yol en çok bu kadar tutulur (A1, B1: ilk yarışlar)
  race: { first: 74, active: 80, passive: 86 }, // başlangıçtan bitişe
};
// krema ve süsler: [renk, açık renk, çizgi roman sözü]; süslerde ev sahibinin sevdiği
const CREAMS = { ciko: ['#7b4a2d', '#a9704a', 'ÇİKOLATA!'], pembe: ['#ff8fc0', '#ffc4de', 'PEMBE!'], mavi: ['#58b8ff', '#b4e0ff', 'MAVİ!'],
  muz: ['#ffd84d', '#fff0a6', 'MUZ!'], gok: ['#ff6b81', '#ffffff', 'GÖKKUŞAĞI!'], camur: ['#8a5f3a', '#b58a5c', 'ÇAMUR MU?!'] };
const TOPS = { cilek: ['#ff3b52', '#ff7a86', 'ÇİLEK!'], biber: ['#e02b2b', '#ff6b4a', 'BİBER!'], misir: ['#ffd84d', '#fff6cf', 'MISIR!'],
  sakiz: ['#ff8fd0', '#58b8ff', 'SAKIZ!'], corap: ['#8fd16a', '#ff9f1c', 'ÇORAP!'], limon: ['#ffcf1f', '#fff27a', 'LİMON!'] };
const FAV_TOP = { tavuk: 'misir', inek: 'sakiz', domuz: 'corap', ordek: 'biber', koyun: 'cilek' };
const CAKE_HUD = { x: 985, y: 94 }; // göstergedeki küçük pastanın tabanı
const BAR = { x: 400, y: 40, w: 480 }; // ilerleme çubuğu
const CAVE_TH = { road: ['#2b2a5c', '#40408a', '#2a2856'], grass: '#4b3f8f', grass2: '#352c70' };
// arabanın her şeyi değişir (sihirli kapı, devin hapşırığı, hırsızın çuvalı); sessiz: sözü ve sesi çağıran bilir
function transformCar() {
  for (const c of CATS) if (c.key !== 'horn' || Math.random() < 0.5) randomOther(car, c.key);
  car.squash = 0.7; car.hatV += 600;
}

/* Kayıt: kaç yarış bitti, görünmeyen zorluk sayaçları, sırası gelen maceralar ve torbalar.
   Torba: aynı şey, ötekilerin hepsi görülmeden ve hiçbir zaman art arda gelmez. */
const EPISODES = ['A', 'B', 'C']; // oyunda olan maceralar: A hırsız · B uyuyan dev · C hırsız mağarada
const LEVEL_MAX = { match: 3, chase: 2, cave: 2, aim: 3, gap: 3, look: 3, wait: 3 }; // son dördü odak oyunlarının: nişan, aralık, bakma, bekleme
const Macera = {
  reset() { Object.assign(this, { n: 0, bag: [], last: '', seen: {}, reasons: [] }); for (const k in LEVEL_MAX) this[k] = 0; },
  load() {
    this.reset();
    try {
      const s = JSON.parse(localStorage.getItem('cade-macera') || 'null');
      if (!s || typeof s !== 'object') return;
      const int = (v, max) => Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0;
      const list = v => Array.isArray(v) ? v.filter(q => typeof q === 'string' || Number.isInteger(q)).slice(0, 50) : null;
      this.n = int(s.n, 1e6);
      for (const k in LEVEL_MAX) this[k] = int(s[k], LEVEL_MAX[k]);
      this.bag = [...new Set(list(s.bag))].filter(e => EPISODES.includes(e));
      this.last = EPISODES.includes(s.last) ? s.last : '';
      this.reasons = list(s.reasons) || [];
      if (s.seen && typeof s.seen === 'object') for (const k of Object.keys(s.seen).slice(0, 100)) this.seen[k] = list(s.seen[k]) || int(s.seen[k], 1e6);
    } catch (e) { /* yok say */ }
  },
  save() {
    const { n, bag, last, seen, reasons } = this, s = { n, bag, last, seen, reasons, v: 1 };
    for (const k in LEVEL_MAX) s[k] = this[k];
    try { localStorage.setItem('cade-macera', JSON.stringify(s)); } catch (e) { /* yok say */ }
  },
  // her yarışta tek yenilik: bu yarışta neler açık
  unlocks(race) {
    return { wish: race >= 5, laneEyes: race >= 6, heykel: race >= 7, hide: race >= 7,
      early: race >= 8, dome: race >= 8 && race % 2 === 0, mystery: race >= 9 };
  },
  // sıradaki macera (harcanmaz: yarış yarıda bırakılırsa yine o gelir)
  episode() {
    if (this.n < 3) return EPISODES[this.n % EPISODES.length];
    if (!this.bag.length) {
      this.bag = shuffle(EPISODES);
      if (this.bag.length > 1 && this.bag[0] === this.last) this.bag.push(this.bag.shift());
      this.save();
    }
    return this.bag[0];
  },
  // macera başladı: torbadan düşer
  spent(ep) { this.last = ep; const i = this.bag.indexOf(ep); if (i >= 0) this.bag.splice(i, 1); this.save(); },
  dealt(key) { return key === 'reasons' ? this.reasons : Array.isArray(this.seen[key]) ? this.seen[key] : (this.seen[key] = []); },
  // torbadan bak (harcanmaz) · harca · ikisi birden. key: 'open' açılış, 'owner' göz sahibi, 'reasons' sebep, … ; items: bu kez uygun olanlar
  peek(key, items) {
    const d = this.dealt(key), left = items.filter(q => !d.includes(q));
    return pick(left.length ? left : items.length > 1 ? items.filter(q => q !== d[d.length - 1]) : items);
  },
  mark(key, item, items = [item]) {
    const d = this.dealt(key);
    if (items.every(q => d.includes(q))) d.splice(0, d.length, ...d.filter(q => !items.includes(q)));
    if (!d.includes(item)) d.push(item);
    this.save();
  },
  deal(key, items) { const x = this.peek(key, items); this.mark(key, x, items); return x; },
  // bir şeyin kaç kez olduğu ("ilk iki sefer", "ikinci ziyaretten sonra"…)
  times(key) { return Number.isInteger(this.seen[key]) ? this.seen[key] : 0; },
  tick(key) { this.seen[key] = this.times(key) + 1; this.save(); return this.seen[key]; },
  level(key, d) { this[key] = clamp(this[key] + d, 0, LEVEL_MAX[key]); this.save(); },
};
Macera.load();

// save/restore sayılır: Story.safe, hata veren bir çizimin açık bıraktıklarını kapatır, fazladan restore'u da geçirmez
let ctxDepth = 0, ctxFloor = 0;
ctx.save = () => { ctxDepth++; CanvasRenderingContext2D.prototype.save.call(ctx); };
ctx.restore = () => { if (ctxDepth > ctxFloor) { ctxDepth--; CanvasRenderingContext2D.prototype.restore.call(ctx); } };

/* Yarışın yönetmeni. Etkinlikleri sırayla açar (act): yola yalnızca onunkiler döşenir. Yolu tutar (hold): dist durur, scroll = dist + held
   akmaya devam eder; manzara, yol ve tekerlekler scroll'u, yoldaki şeyler ve çarpışma dist'i izler.
   Cake, Raccoon, Cave, Doodle, Yapis, Orkestra ve Odak yalnızca buradan (safe ile) çağrılır.
   Modül kancaları (hepsi isteğe bağlı, yalnızca `on` iken çağrılır):
     start(ctx0) update(dt) stop() · drawBehind(t) drawNear(t) (çitin arkası, ağaçların önü) drawRoom(t) drawBack(t) drawFront(t) drawHud(t) drawBar(t, p)
       drawRide(t) (arabanın hemen arkası, aynı derinlikte)
     honk() click(p) boost() → true: hallettim · input(kind) 'lane'|'honk'|'gas'|'tap' · mood(i, r) → yolcunun hâli ya da null
     react(ev, col) arabanın başına gelen: 'ramp'|'banana'|'mud'|'paint'|'wash'|'gate'… 'dev': yapışkan top kocaman oldu
     released() yol yeniden açıldı · (yalnızca Cave) rise() uzaktaki dev doğrulsun · (yalnızca Cake) open/pick/duck/drawTray/drawMini ·
     (Odak, Yapis) lay(a, x) etkinliğini x'ten başlayarak yola döşer · (yalnızca Doodle) fan(o) durağın yanına eski bir Çizgiş
     partyStart() partyUpdate(dt) partyDraw(layer, t) partyClick(p) partyHonk() · partyBusy() true: 🏁'nın daveti beklesin · partyEnd() partiden çıkılıyor */
const Story = {
  race: 0, ep: '', cake: null, cakeAt: 'hud', hold: false, held: 0, still: 0, scrollV: ADV_T.holdV, targets: [], jobs: [], rows: {}, slow: null, capV: 0,
  acts: [], ai: -1, act: null, len: Infinity, // len: bitiş çizgisinin yeri (son etkinlik açılınca belli olur)
  mods() { return [Cake, Raccoon, Cave, Doodle, Yapis, Orkestra, Odak]; },

  /* fn'i korumalı çalıştırır: çizim durumu (saydamlık, kırpma, save/restore) dışarı sızmaz; hata olursa fallback döner ve sahne hemen biter */
  safe(fn, fallback, mod) {
    const d = ctxDepth, floor = ctxFloor;
    ctx.save(); ctxFloor = ctxDepth;
    try { return fn(); } catch (e) { this.fail(e, mod); return fallback; }
    finally { ctxFloor = d; while (ctxDepth > d) ctx.restore(); ctxFloor = floor; }
  },
  call(mod, name, ...args) { return mod.dead || !mod[name] ? undefined : this.safe(() => mod[name](...args), undefined, mod); },
  // bir değerini (get) oku: hata olursa, modül kapalıysa da yedeği kullanılır. Kancaların dışından okunanlar bununla: çizimi ya da sahneyi yarıda kesmesin
  read(mod, key, fallback) { return mod.dead ? fallback : this.safe(() => mod[key], fallback, mod); },
  // açık modüllere sırayla sor; biri true derse orada biter
  ask(name, ...args) { for (const m of this.mods()) if (m.on && this.call(m, name, ...args) === true) return true; return false; },
  tell(name, ...args) { for (const m of this.mods()) if (m.on) this.call(m, name, ...args); },
  // hata: o modül bu yarışta bir daha çağrılmaz; yol tutuluyorsa hemen açılır, pasta göstergeye, müzik yarışa döner
  fail(e, mod) {
    console.error('macera:', e);
    if (mod) this.kill(mod);
    if (mod === Odak && this.act && this.act.k === 'g') this.act.x1 = Math.max(...Drive.objs.map(o => o.x)) + 60; // eşyaları yolda kalır: geçilince sıradaki gelir
    if (mod === Doodle || mod === Yapis || mod === Orkestra || mod === Odak) return; // maceranın dışında: hırsız, dev, pasta ve tutulan yol sürer
    if (this.hold) { this.kill(Raccoon); this.kill(Cave); this.release(); }
    if (mod === Cake) End.cam = null; // tadımın ortasında partinin kamerası yakında kalmasın
    if (this.race && this.cakeAt !== 'hud' && (Cake.dead || mod !== Cake)) this.cakeAt = 'hud';
    if (scene === Drive && Drive.track) Music.play(Drive.track);
    this.capV = 0;
  },
  kill(mod) { mod.dead = true; try { mod.stop(); } catch (e) { /* yok say */ } mod.on = false; },

  // yarış başlarken: macerayı, açılışı ve etkinliklerin sırasını seçer. force: __game.race(n, {...})'in dayattıkları
  begin({ guests, host, event }) {
    this.end();
    const f = this.force || {}, race = Macera.n + 1, un = Macera.unlocks(race), ep = f.ep || Macera.episode();
    this.force = null;
    // sekizinci yarıştan sonra hırsız ve dev, iki seferde bir yolun başında çıkar
    const early = f.layout ? f.layout === 5 : ep !== 'C' && un.early && Macera.times('gec') % 2 === 0;
    // hırsızın dördüncü yarıştan sonraki bir şakası: hiçbir şey çalınmaz, hediye getirmiştir
    const chases = Macera.times('kovala');
    const twist = f.twist !== undefined ? !!f.twist : ep === 'A' && !early && !f.layout && !f.opening && chases >= 2 && (!Macera.times('hediye') || Math.random() < 0.2);
    // açılışlar: 1 yukarıdan kuyruk · 2 havada kapma (yalnız A, süs sırası olan yolda) · 3 yanlış hediye · 4 elektrikli süpürge
    this.openings = race === 1 || race === 3 || twist ? [1] : ep === 'C' ? [1, 3, 4] : early ? [1, 3] : race < 4 || (f.layout && f.layout !== 3) ? [1, 3, 4] : [1, 2, 3, 4];
    const opening = f.opening || (f.layout === 3 ? 2 : ep === 'B' ? 0 : Macera.peek('open', this.openings));
    const mid = opening === 2 && ep === 'A' && !early, nth = Macera.times(ep === 'A' ? 'kovala' : 'devli');
    const wish = un.wish && (nth % 3 === 2 || race === 5), rocket = (race === 1 || race === 4) && !Macera.times('roket'); // 🚀'ya hiç basmadıysa
    Object.assign(this, { race, un, ep, early, twist, opening, mid, host, guests,
      cake: { cream: null, tops: [], crystal: false, toy: null, bite: false, crown: false, birthday: event === BIRTHDAY }, cakeAt: 'hud',
      hold: false, held: 0, holdT: 0, holdX: Infinity, scrollV: ADV_T.holdV, capV: 0, slow: null, prog: 0, steps: [], step: -1,
      started: false, epDone: false, fly: false, risen: false, targets: [], jobs: [], idle: { lane: 0, any: 0 }, touched: false, counted: false,
      ai: -1, act: null, past: 0, t: 0, len: Infinity, epX: Infinity, rows: {}, friends: 0, flip: Math.random() < 0.5, toys: [], stuck: 0, trail: { x: 0, end: 0, lane: 1, i: 0 } });
    const ball = this.safe(() => Yapis.deal(race, f), null, Yapis) || { turn: false, end: 'pat', guest: null, want: '' };
    const order = f.acts ? f.acts.split(' ') : dealActs({ race, ep, early, mid, wish, nth, rocket });
    const games = this.safe(() => Odak.deal(order.filter(k => k === 'g').length, f), null, Odak) || [];
    if (games.includes('ceee') && !f.acts) { const i = order.indexOf('s'); if (order[i + 1] === 'ep') order.splice(i, 1); } // ce-ee uzun sürer
    this.acts = order.map(k => (k === 'g' ? { k, game: games.shift() } : { k }));
    this.total = this.acts.reduce((n, a) => n + ACTS[a.k].w, 0);
    this.toyList = [].concat(f.surpriz || []); // denetimin dayattıkları
    // çubuktaki "?" paketi: doğru yeri göstermez, hep ileride
    this.parcel = rand(Math.max(0.36, this.acts.slice(0, order.indexOf('ep')).reduce((n, a) => n + ACTS[a.k].w, 0) / this.total + 0.1), 0.92);
    for (const m of this.mods()) m.dead = false;
    Object.assign(Cave, { met: [], old: [], gap: null }); // yarıda bırakılan yarışta tanışılanlar bu yarışın partisine gelmesin
    this.start(Cake, {});
    this.start(Doodle, {});
    this.start(Yapis, ball);
    this.start(Odak, {});
    for (let i = 0; i < TRAIL.start[1]; i++) this.add('star', CARX + TRAIL.start[0] + i * TRAIL.gap, Drive.lane, { h: 45 }); // ilk birkaçı kolay: arabanın önünde
  },
  // yarıştan çıkarken (parti, garaj): her şey temiz kapanır; pasta, macera ve seçimler parti için kalır
  end() {
    for (const m of this.mods()) if (m.on) { this.call(m, 'stop'); m.on = false; }
    Object.assign(this, { hold: false, held: 0, holdX: Infinity, scrollV: ADV_T.holdV, capV: 0, slow: null, targets: [], jobs: [], cakeAt: 'hud', act: null });
  },
  start(mod, extra) {
    if (mod.dead) return;
    mod.on = true;
    this.call(mod, 'start', Object.assign({ ep: this.ep, race: this.race, un: this.un, opening: this.opening, twist: this.twist, mid: this.mid, early: this.early }, extra));
  },

  update(dt) {
    const cx = Drive.dist + CARX;
    this.targets.length = 0;
    this.idle.lane += dt; this.idle.any += dt;
    // yavaş yol: ilk arabaya win px kala başlar, sonuncusu geçince biter
    this.slow = null;
    for (const id in this.rows) {
      const r = this.rows[id];
      if (!r.open && cx >= r.x0 - r.win) { r.open = true; this.call(Cake, 'open', r); }
      if (r.open && cx < r.x1 + 60) this.slow = r;
      if (cx > r.x1 + 80) r.over = true;
    }
    if (!this.started && this.act && this.act.k === 'ep' && cx >= this.epX) this.startEpisode(cx);
    if (this.hold) {
      this.holdT += dt;
      if (this.holdT > ADV_T.watchdog) this.fail(new Error('yol çok uzun tutuldu'), this.steps[this.step]);
    }
    for (const j of this.jobs.slice()) if ((j.t -= dt) <= 0) { this.jobs.splice(this.jobs.indexOf(j), 1); this.safe(j.f, undefined, j.mod); }
    this.tell('update', dt);
    this.t += dt;
    if (!Drive.finished && (!this.act || this.isOver(this.act, cx, dt))) this.openAct(cx);
    this.layTrail(cx);
    for (const o of Drive.objs) if (o.type === 'star' && !o.done) { const x = Drive.sx(o); if (x > CARX + 60 && x < 1120) this.target({ x, y: LANES[o.lane] - o.h, r: 50, lane: o.lane }); } // yıldıza dokun: o şeride geç
  },

  // ---- etkinlikler
  // a bitti mi: yolu geçildi, herkes yerinde, pasta köşesinde ve sözü bitmek üzere
  isOver(a, cx, dt) {
    a.t += dt;
    if (a.t > ACTS[a.k].max) { this.stuck++; return true; }
    if (!this.isDone(a, cx)) return false;
    a.wait += dt;
    return a.wait > ACT.wait || !this.talking(a);
  },
  isDone(a, cx) {
    const D = Drive, still = D.riders.every(r => r.state === 'seat') && D.z <= 0 && D.vz <= 0 && D.wobT <= 0;
    switch (a.k) {
      case 'f': return a.o.state !== 'wait' && still;
      case 'A': case 'B': return this.rows[a.k].over && (this.cakeAt === 'hud' || this.fly);
      case 'g': return (a.done || Odak.dead) && cx > a.x1 && still;
      case 's': return cx > a.x1 && still && D.boostT <= 0 && !(Doodle.on && (Doodle.act || Doodle.waveT > 0));
      case 'z': return a.t > (a.go ? a.go + 0.9 : 2.6);
      case 'ep': return this.epDone && !this.quiet && this.cakeAt === 'hud' && !(Raccoon.on && Raccoon.phase === 'back');
    }
    return false; // top: bitişe kadar
  },
  // konuşanın susmasına 1 sn'den çok var ya da sırada bekleyen söz var ("Herkes bindi!" son sürpriz yaklaşırken söylenir)
  talking(a) {
    const v = Drive.voice;
    return Voice.left() > ACT.talk || v.q.some(it => it.pri > 0 && v.live(it) && !(a.k === 'f' && it.line === Drive.party.event.sayAll));
  },
  // sıradaki etkinlik: ekranın hemen dışına döşenir; önceki sözün son kelimesi biterken görünür
  openAct(cx) {
    if (this.act) this.past += ACTS[this.act.k].w;
    let a = this.acts[++this.ai];
    if (a && a.k === 's' && this.t > ACT.late && this.acts[this.ai + 1].k === 'ep') { this.past += ACTS.s.w; a = this.acts[++this.ai]; }
    if (!a) return;
    const x = Math.max(cx + ACT.first + (this.ai ? 0 : ACT.start), this.trail.end + TRAIL.clear);
    Object.assign(a, { t: 0, wait: 0, x0: cx, x1: x });
    this.act = a; this.capV = 0; Drive.boostT = 0; Drive.voice.drop(1); // eskisinden laf kalmasın
    this.lay(a, cx, x);
  },
  // yola bir şey koyar (Drive.objs hep yakından uzağa sıralıdır)
  add(type, x, lane, extra) {
    const o = Object.assign({ type, x, lane, t: rand(0, 10), act: this.act }, extra), list = Drive.objs;
    let i = list.length; while (i && list[i - 1].x > x) i--;
    list.splice(i, 0, o);
    return o;
  },
  lay(a, cx, x) {
    const { voice } = Drive;
    if (a.k === 'f') { // arkadaşlar sırayla üst ve alt kenarda bekler
      const i = this.friends++, lane = this.stopLane(i), top = !lane;
      a.o = this.add('stop', x, lane, { dy: top ? -54 : 52, who: this.guests[i], state: 'wait', called: false }); a.x1 = x;
      this.call(Doodle, 'fan', a.o);
    } else if (a.k === 'A' || a.k === 'B') {
      const id = a.k, win = id === 'B' && this.un.wish && Macera.match === 3 ? 1460 : 1210, x0 = cx + win, x1 = x0 + 2 * ADV_T.trayGap;
      const trays = [2, 1, 0].map((lane, i) => this.add('tray', x0 + i * ADV_T.trayGap, lane, { rowId: id, item: null })); // alttaki önde
      this.rows[id] = { id, win, x0, x1, trays, open: false, over: false }; a.x1 = x1 + 80;
    } else if (a.k === 'g') this.call(Odak, 'lay', a, x);
    else if (a.k === 's') this.layToy(a, x + (this.friends > 3 ? ACT.all : 0));
    else if (a.k === 'z') { a.x1 = cx + 440 * 2.6; voice.say('Rokete bas, hızlan!', 2, { ttl: 2 }); this.later(1.5, () => this.cheerGas(a)); }
    else if (a.k === 'ep') {
      this.epX = cx + (this.ep === 'B' ? (this.early ? ADV_T.riseEarly : ADV_T.rise) : this.mid ? 0 : 60);
      for (const o of Drive.objs) if (o.type === 'star' && !o.done && o.x > cx) this.epX = Math.max(this.epX, o.x + 60); // yol tutulurken yıldızlar (rampanın havadakileri de) ekranda asılı kalmasın
      if (this.ep === 'B') this.riseGiant();
    } else if (a.k === 'top') {
      this.call(Yapis, 'lay', a, x);
      this.len = a.x1 = Math.max(x, ...Drive.objs.map(o => o.x)) + (Yapis.turn ? YAP.turn.home : YAP.home);
      this.add('finish', this.len, 0, { span: true });
    }
  },
  stopLane(i) { return (i % 2 === 0) !== this.flip ? 0 : 2; },
  // ---- yıldız yolu
  // a'nın eşyalarının ardında yol nereden sonra boş. Oyunda son adım ekrandan çıkmadan belli olmaz (ce-ee'nin kapısı da yürür)
  freeFrom(a, cx) {
    switch (a.k) {
      case 'f': return a.x1 + 260;
      case 'A': case 'B': return a.x1 + 980; // pasta yapılırken göz onda
      case 'g': return !Odak.dead && Odak.gate && !Odak.cur && Odak.gate.x - cx < 160 ? Odak.gate.x + 300 : Infinity;
      case 's': return a.x1 + (a.toy === 'ramp' ? 540 : a.toy === 'wash' ? 230 : 130);
      case 'z': return cx;
    }
    return Infinity;
  },
  layTrail(cx) {
    const a = this.act, q = this.trail; if (!a || this.hold || Drive.finished) return;
    let next = this.acts[this.ai + 1]; if (next && next.k === 's' && this.acts[this.ai + 2].k === 'ep') next = this.acts[this.ai + 2]; // o sürpriz atlanabilir
    if (!next || (next.k === 'ep' && this.ep !== 'B')) return; // hırsızın önünde yol boş
    if (q.a !== a) Object.assign(q, { a, i: 0, x: -Infinity });
    // kaç dizi: karta, dilek balonuna bakılacaksa yalnız arkadaşın hemen ardında bir; sürprizin önünde, oyunun ardında da bir
    const most = 'gAB'.includes(next.k) ? +(a.k === 'f') : next.k === 's' || a.k === 'g' ? 1 : 2, x = Math.max(q.x, this.freeFrom(a, cx));
    if (q.i >= most || x > cx + TRAIL.edge) return;
    const aim = next.k === 'f' ? this.stopLane(this.friends) : -1, from = q.i ? q.lane : Drive.lane, side = pick([0, 1, 2].filter(l => Math.abs(l - from) === 1));
    q.lane = next.k === 's' ? Drive.lane // sürprize dümdüz: izleyen de izlemeyen de ona rastlasın
      : !q.i && a.k === 'f' ? a.o.lane : !q.i && a.k === 's' ? a.lane // arkadaşa giden, sürprize çarpan ardındakileri de alır
      : aim >= 0 ? from + Math.sign(aim - from) : q.i && Math.random() < 0.5 ? from : side;
    const x0 = Math.max(x, cx + TRAIL.edge);
    for (let i = 0; i < TRAIL.n; i++) this.add('star', q.end = x0 + i * TRAIL.gap, q.lane, { h: 45 });
    q.x = q.end + TRAIL.bend; q.i++;
  },
  // 🚀'ya hâlâ basılmadıysa arkadaşlar da ister
  cheerGas(a) {
    if (this.act !== a || a.go || !Drive.tower.length) return;
    const p = Drive.riderPts()[Drive.tower.length - 1];
    comic('HADİ!', p.x + 130, Math.max(150, p.y - 60), '#ff922b', 58); Snd.hop(); for (const r of Drive.tower) { r.jv += 320; r.waveT = 1; }
  },
  /* Sürpriz oyuncak: torbadan; bu yarışın oyunlarında geçen olmaz. Binenlerden birinin sevdiği varsa o öne geçer ("Çamura bayılırım!"),
     muz da en geç üç yarışta bir gelir */
  dealToy() {
    const no = this.acts.map(a => Odak.toyOf(a.game)).concat(this.toys), items = TOYS.filter(k => !no.includes(k)), seen = Macera.dealt('surpriz');
    const fun = items.filter(k => !seen.includes(k) && Drive.tower.some(r => FRIENDS[r.kind].fun === k && !Drive.funUsed[r.kind]));
    const k = items.includes('banana') && Macera.times('muzsuz') > 2 ? 'banana' : fun.length ? pick(fun) : Macera.peek('surpriz', items);
    Macera.mark('surpriz', k, items);
    if (k === 'banana') Macera.seen.muzsuz = 0; else Macera.tick('muzsuz');
    return k;
  },
  layToy(a, x) {
    const type = a.toy = this.toyList.shift() || this.dealToy();
    this.toys.push(type);
    const extra = { gift: () => ({ col: pick(['#ff4d6d', '#4dabf7', '#9775fa', '#40c057']) }), paint: () => ({ ci: pick(BRIGHT) }), wash: () => ({ span: true }),
      animal: () => ({ kind: pick(ANIMALS), state: 'idle', st: 0, dy: 0, hop: 0 }),
      balloons: () => ({ cols: [pick(['#ff4747', '#ff6fb5']), pick(['#3d8bff', '#25c4c4']), pick(['#ffd23f', '#4cc95a'])], popped: 0 }) }[type];
    const lane = a.lane = this.trail.end > Drive.dist + CARX ? this.trail.lane : Drive.lane;
    this.add(type, x, lane, extra && extra()); a.x1 = x + (type === 'ramp' ? 160 : 70);
    if (type === 'ramp') for (let i = 0; i < 4; i++) this.add('star', x + 230 + i * 85, lane, { h: 120 + Math.sin((i + 0.5) / 4 * Math.PI) * 90 }); // uçarken toplanır
  },
  // şu an hangi düğmeler işe yarıyor (ACTS.use)
  get use() {
    const a = this.act; if (!a) return 'LHG';
    if (a.k === 'g') return this.read(Odak, 'use', 'L');
    if (a.k === 'ep' && Cave.on && Cave.inside) return { eyes1: 'H', eyes2: 'LH', disco: 'L' }[Cave.phase] || '';
    return ACTS[a.k].use;
  },

  riseGiant() { if (this.risen || Cave.dead) return; this.risen = true; Cave.on = true; this.call(Cave, 'rise'); },
  startEpisode(cx) {
    Object.assign(this, { started: true, hold: true, held: 0, holdT: 0, holdX: cx, scrollV: ADV_T.holdV, prog: 0, touched: false, idle: { lane: 0, any: 0 },
      steps: { A: [Raccoon], B: [Cave], C: [Raccoon, Cave] }[this.ep], step: -1 });
    Drive.boostT = 0; Drive.voice.drop(2, 1);
    const x = BAR.x + BAR.w * this.parcel; // paket patlar
    Snd.pop(); sparkle(x, 40, 0.6, 8); confetti(12, x - 20, x + 20, 50);
    Macera.spent(this.ep);
    if (this.opening) Macera.mark('open', this.opening, this.openings);
    if (this.ep !== 'C' && this.un.early) Macera.tick('gec');
    Macera.tick(this.ep === 'A' ? 'kovala' : 'devli');
    if (this.twist) Macera.tick('hediye');
    if (this.ep === 'C') this.riseGiant(); // hırsızlık sürerken arkada dev doğrulur
    this.next();
  },
  next() {
    const m = this.steps[++this.step];
    if (!this.hold) return;
    if (!m) this.release(); else if (m.dead) this.next(); else this.start(m, { step: this.step });
  },
  // modül kendi bölümünü bitirdi: sıradaki bölüm başlar ya da yol açılır (modül `on` kalabilir: ör. balonla arkadan uçan hırsız)
  done(mod) { if (this.hold && mod === this.steps[this.step]) this.next(); },
  release() {
    if (!this.hold) return;
    this.hold = false; this.epDone = true; this.prog = 1; this.scrollV = ADV_T.holdV;
    Music.play(Drive.track);
    this.tell('released');
  },
  // t sn sonra (oyun saatiyle; sahneden çıkınca iptal olur)
  later(t, f, mod) { this.jobs.push({ t, f, mod }); },
  // çubuk için: bölümün kaçta kaçı bitti
  beat(i, n) { this.prog = Math.max(this.prog, clamp(i / n, 0, 1)); },
  // ilerleme çubuğu: her etkinliğin sabit bir payı var, içi yoluna (macerada bölümlerine) göre dolar
  bar(cx) {
    const a = this.act; if (!a) return 0;
    const u = a.k !== 'ep' ? (cx - a.x0) / (a.x1 - a.x0) : this.epDone ? 1 : this.hold ? 0.1 + 0.9 * this.prog : 0.1 * (cx - a.x0) / (this.epX - a.x0 + 1);
    return clamp((this.past + ACTS[a.k].w * clamp(u, 0, 1)) / this.total, 0, 1);
  },
  // 🚀 hızlandırmaz, araba şaha kalkar: yavaş yolda, sahnelerde ve modül capV koyduysa
  get noGas() { return this.hold || !!this.slow || this.capV > 0; },
  // her karede her yolcu için sorulur ve hiçbir şey çizmez: safe'in çizim korumasına gerek yok
  mood(i, r) {
    for (const m of this.mods()) if (m.on && m.mood) try { const v = m.mood(i, r); if (v) return v; } catch (e) { this.fail(e, m); }
    return null;
  },
  // dev el sallarken macera sürüyor
  get quiet() { return Cave.phase === 'out' && Cave.sinkT < 0; },

  // ---- sıralar
  // tepsi alındı (Drive.collide): seçim yalnızca buradan pastaya geçer
  pick(o) {
    o.picked = true;
    this.call(Cake, 'pick', o, this.rows[o.rowId]);
    if (o.rowId === 'A' && !this.cake.cream) this.cake.cream = o.item in CREAMS ? o.item : 'pembe';
  },
  // pasta yapım anından göstergeye dönüyor. true: yolda hırsız kapacak, Cake pastayı göstergeye koymaz (Raccoon alır)
  flyBack(rowId) { if (!this.mid || rowId !== 'B' || this.started) return false; this.fly = true; return true; },

  // ---- dokunma hedefleri: her karede update içinde yeniden yazılır. { x, y, r, lane?: o şeride geç, f?(p) }
  target(o) { this.targets.push(o); },
  // en yakın hedef dokunuşu alır (▲▼🚀'dan sonra, 📯'dan önce)
  tapTarget(p) {
    let best = null, bd = Infinity;
    for (const o of this.targets) { const d = Math.hypot(p.x - o.x, p.y - o.y); if (d < o.r && d < bd) { bd = d; best = o; } }
    if (!best) return false;
    if (!best.still) this.input('tap'); // still: göstergeye dokunmak yolda bir şey yapmak sayılmaz
    if (best.lane !== undefined) { if (best.lane !== Drive.lane) Drive.goLane(best.lane); else { Snd.click(); sparkle(p.x, p.y, 0.4, 4); } }
    if (best.f) this.safe(() => best.f(p), undefined, best.mod);
    return true;
  },
  // çocuğun kendi hareketleri (yardım süreleri buna bakar)
  input(kind) { this.touched = true; this.idle.any = 0; if (kind === 'lane') { this.idle.lane = 0; if (this.act) this.act.moved = true; } this.tell('input', kind); },
  honk() { this.input('honk'); return this.ask('honk'); },
  click(p) { return this.ask('click', p); },
  boost() { this.input('gas'); return this.ask('boost'); },

  // ---- çizim
  drawTray(o, sx, t) { if (!o.picked && !Cake.dead) this.call(Cake, 'drawTray', o, sx, t); },
  drawMini(t) {
    if (!Cake.dead) { this.call(Cake, 'drawMini', t); return; }
    ctx.save(); ctx.translate(CAKE_HUD.x, CAKE_HUD.y); ctx.scale(0.42, 0.42); drawTieredCake('', true, t, true, this.cake); ctx.restore();
  },

  // ---- parti: End aynı modülleri çağırır (yarıştan gelen seçimler cake, ep, race'te durur)
  partyStart() {
    if (this.race && !this.counted) { this.counted = true; Macera.n++; Macera.save(); } // yarış bitti sayılır
    for (const m of this.mods()) m.dead = false;
    this.party('partyStart');
  },
  party(name, ...args) { for (const m of this.mods()) if (this.call(m, name, ...args) === true) return true; return false; },
};

// ---- 1: "Pastayı sen yap!"
// ---- pastanın resimleri: krema, süs, tepsi, kapak, oyuncak, taç, küçük pasta. (x, y) resmin ortası, r yarıçapı
const RAINBOW = ['#ff6b81', '#ffb13d', '#ffe14d', '#6fdc7a', '#58b8ff'];
const PLAIN_CAKE = '#ffe9c4';
const creamCol = c => (c ? CREAMS[c][0] : PLAIN_CAKE);
// krema boyası: gökkuşağı yana doğru, ötekiler yukarıdan aşağı
function creamFill(c, x0, x1, y0, y1) {
  if (c !== 'gok') { const col = creamCol(c); return fade(y0, y1, shade(col, 0.45), col, shade(col, -0.12)); }
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  RAINBOW.forEach((k, i) => g.addColorStop(0.06 + i * 0.22, k));
  return g;
}
// tekrar eden kısa eğri (sallanan solucan, koku, dil): kalın dış çizgi, içi renkli
function squiggle(x, y, dx, col, lw, out = 6) {
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 9, y - 8, x + 4, y - 18); ctx.quadraticCurveTo(x, y - 28, x + 10 + dx, y - 31);
  if (out) { ctx.lineWidth = lw + out; ctx.strokeStyle = OUT; ctx.stroke(); }
  ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke();
}
function drawWorm(x, y, t) {
  const w = Math.sin(t * 6) * 5;
  squiggle(x, y, w, '#ff9dbb', 9);
  circ(x + 8 + w, y - 33, 2.6, OUT); circ(x + 15 + w, y - 31, 2.6, OUT);
}
const CUP_ART = 'M-30 12 H30 L21 40 H-21Z';
// krema: külahta sarmal krema (çamur: kovada, içinden solucan el sallar)
function drawCream(k, x, y, r, t) {
  const c = CREAMS[k];
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 40, r / 40); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (k === 'camur') {
    ink('M-26 6 L-18 40 H18 L26 6Z', '#8fb4d9', OUT, 5); ink('M-24 16 H24', null, '#ffffff88', 4);
    ink('M-36 2 C-44 -14 -22 -18 -20 -26 C-12 -44 12 -42 16 -26 C30 -24 44 -10 34 4 C32 20 24 20 24 10 C18 6 14 22 6 26 C-2 24 0 10 -8 8 C-16 8 -14 18 -22 16 C-28 14 -28 8 -36 2Z', '#7a5230', OUT, 5);
    ink('M-20 -10 Q-10 -26 2 -28', null, '#b08050', 6); circ(20, -10, 3.5, '#5c3b20'); circ(-6, -4, 3, '#5c3b20');
    drawWorm(2, -26, t);
  } else {
    ink(CUP_ART, '#ffc98a', OUT, 5); ink('M-18 14 L-12 38 M0 14 V38 M18 14 L12 38', null, '#d9964f', 4);
    ctx.lineWidth = 5; ctx.strokeStyle = OUT;
    [[34, 8], [27, -7], [19, -21], [11, -33]].forEach(([w, ty], i) => {
      ell(0, ty, w, 11, -0.06, k === 'gok' ? RAINBOW[i] : fade(ty - 10, ty + 10, c[1], c[0]), true);
      ell(-w * 0.2, ty - 6, w * 0.36, 2.2, -0.08, '#ffffff99');
    });
    ink('M-7 -38 Q-2 -52 10 -50 Q4 -44 8 -36Z', k === 'gok' ? RAINBOW[4] : c[1], OUT, 4);
    if (k === 'muz') for (const [a, b] of [[-15, -4], [12, -16]]) { ctx.lineWidth = 3; ctx.strokeStyle = OUT; circ(a, b, 7, '#fffbe0', true); circ(a, b, 2, '#c79b3a'); }
    if (k === 'ciko') [[-14, 2, 0.4], [10, -12, -0.5], [-6, -24, 0.8], [16, 6, 0.2]].forEach(([a, b, q], i) => { ctx.save(); ctx.translate(a, b); ctx.rotate(q); box(-5, -2, 10, 4, 2, ['#ffd23f', '#ff6fb5', '#6fe9ff'][i % 3]); ctx.restore(); });
  }
  ctx.restore();
}
const SOCK_ART = 'M-16 -34 L14 -34 C14 -14 10 -4 16 4 C24 14 40 14 38 28 C36 42 12 42 -4 34 C-20 26 -18 6 -16 -34Z';
const TOP_ART = {
  cilek() {
    ink('M0 38 C-52 4 -40 -30 -8 -24 Q0 -20 8 -24 C40 -30 52 4 0 38Z', fade(-28, 38, '#ff7a86', '#ff3b52'), OUT, 5);
    for (const [a, b] of [[-18, -4], [0, -8], [18, -4], [-9, 9], [9, 9], [0, 22]]) ell(a, b, 2.6, 4.2, 0, '#ffe38a');
    ink('M-24 -26 L-8 -20 L0 -36 L8 -20 L24 -26 L14 -10 L0 -14 L-14 -10Z', '#4cc95a', OUT, 4);
  },
  biber() {
    ink('M-26 -20 C-34 12 -6 34 36 32 C16 22 8 6 10 -20 C6 -32 -22 -32 -26 -20Z', fade(-30, 34, '#ff6b4a', '#e02b2b'), OUT, 5);
    ink('M-16 -14 C-20 6 -8 18 4 22', null, '#ffffff99', 5);
    ink('M-26 -20 Q-8 -36 10 -20 Q-8 -14 -26 -20Z', '#4cc95a', OUT, 4);
    ink('M-8 -30 Q-10 -42 2 -44', null, OUT, 9); ink('M-8 -30 Q-10 -42 2 -44', null, '#4cc95a', 4);
  },
  misir() {
    ctx.lineWidth = 5; ctx.strokeStyle = OUT;
    for (const [a, b] of [[-20, -14], [20, -14], [0, -26], [-10, -12], [11, -12]]) circ(a, b, 14, '#fff6cf', true);
    for (const [a, b] of [[-20, -16], [1, -27], [19, -16]]) circ(a, b, 5, '#ffd84d');
    ink('M-28 -6 L28 -6 L20 38 L-20 38Z', '#fff', OUT, 5); ink('M-18 -3 L-13 35 L-4 35 L-6 -3Z M6 -3 L4 35 L13 35 L18 -3Z', '#ff4d5e', null);
  },
  sakiz() { // sakız makinesi
    ink('M-17 14 H17 L23 38 H-23Z', '#ff4d5e', OUT, 5); box(-7, 21, 14, 9, 3, '#fff', OUT, 3);
    circ(0, -9, 27, '#e9f7ff');
    [[-14, 4], [0, 8], [14, 4], [-18, -9], [-6, -6], [7, -5], [19, -9], [-10, -19], [3, -18]].forEach(([a, b], i) => circ(a, b, 6.6, ['#ff5fa8', '#ffd23f', '#58b8ff', '#6fdc7a', '#ff8f3c'][i % 5]));
    ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(0, -9, 27, null, true);
    box(-13, -41, 26, 9, 4, '#ff4d5e', OUT, 4); ink('M-17 -20 Q-14 -27 -8 -30', null, '#fff', 5);
  },
  corap() {
    ctx.rotate(-0.12);
    ink(SOCK_ART, '#ff6fb5', null);
    ctx.save(); ctx.clip(paths.get(SOCK_ART));
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#ffe14d' : '#fff'; ctx.fillRect(-30, -22 + i * 13, 70, 7); }
    ell(36, 30, 15, 15, 0, '#58b8ff'); ell(-12, 26, 13, 14, 0.4, '#58b8ff'); ctx.restore();
    ink(SOCK_ART, null, OUT, 5);
    box(-20, -42, 38, 13, 6, '#fff', OUT, 4); ink('M-11 -39 v7 M-2 -39 v7 M7 -39 v7', null, '#c9d2e6', 3);
    ink('M-32 -14 q-7 -8 0 -16 t0 -16 M28 -14 q-7 -8 0 -16 t0 -16', null, '#8dc63f', 4.5);
  },
  limon() { // gözlerini sımsıkı yummuş
    ink('M-40 0 Q-32 -4 -28 -12 Q0 -40 28 -12 Q32 -4 40 0 Q32 4 28 12 Q0 40 -28 12 Q-32 4 -40 0Z', fade(-28, 28, '#fff27a', '#ffcf1f'), OUT, 5);
    ink('M-17 -8 l6 5 l6 -5 M5 -8 l6 5 l6 -5 M-8 10 q4 -6 8 0 t8 0', null, OUT, 4);
  },
};
function drawTopping(k, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 40, r / 40); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (TOP_ART[k]) TOP_ART[k](t);
  ctx.restore();
}
// "?" kutusu: içinde iki süs birden var, kapağı zıplayıp duruyor
function drawMystery(x, y, r, t) {
  const hop = Math.max(0, Math.sin(t * 7)) * 7;
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 40, r / 40); ctx.rotate(Math.sin(t * 9) * 0.09); ctx.lineJoin = 'round';
  if (hop > 1) glow(0, -24, 34, '#fff3a0ee');
  box(-28, -18, 56, 50, 7, fade(-18, 32, '#b99bff', '#8a63e8'), OUT, 5);
  box(-34, -30 - hop, 68, 15, 6, '#d5c2ff', OUT, 5);
  text('?', 0, 9, 40, '#ffe14d', { stroke: OUT, lw: 8 });
  ctx.restore();
}
// gümüş kapak; up 0: kapalı ve tıkırdıyor, 1: havalanıp gitti
function drawDome(x, y, r, t, up = 0) {
  if (up >= 1) return;
  ctx.save(); ctx.translate(x + up * 30, y + r * 0.7 - easeOut(up) * r * 2.4); ctx.rotate(up ? up * 0.9 : Math.sin(t * 22) * 0.06 * Math.max(0, Math.sin(t * 2.6)));
  ctx.scale(r / 40, r / 40); ctx.globalAlpha = clamp((1 - up) * 2.5, 0, 1); ctx.lineJoin = 'round';
  ink('M-38 0 C-38 -60 38 -60 38 0Z', fade(-50, 0, '#ffffff', '#c5cfe4', '#8f9cbd'), OUT, 5); ctx.lineWidth = 5; circ(0, -50, 6, '#ffd23f', true);
  box(-44, -4, 88, 9, 4, '#e4e9f5', OUT, 4); text('?', 0, -20, 34, '#ff5fa8', { stroke: '#fff', lw: 7 }); ink('M-26 -12 Q-24 -36 -8 -40', null, '#ffffffcc', 5);
  ctx.restore();
}
const drawTrayItem = (k, x, y, r, t) => (CREAMS[k] ? drawCream(k, x, y + 4, r * 0.88, t) : k === 'kutu' ? drawMystery(x, y, r, t) : drawTopping(k, x, y, r, t));
/* Çizgili tepsi arabası (ctx: yerdeki yeri, ölçeklenmiş). hop: zıplama yüksekliği, lit: istenen süs, ışıl ışıl (0..1) */
function drawTrayCart(o, t, hop, lit) {
  const r = 40, y = -36 - r - Math.abs(Math.sin(t * 4 + o.x)) * hop;
  ell(0, 4, 62, 12, 0, 'rgba(0,0,0,0.25)'); glow(0, -6, 80, '#fff0a099');
  if (lit) { // yerde ışık, arkada dönen ışınlar
    ctx.save(); ctx.globalAlpha = lit * (0.8 + Math.sin(t * 6) * 0.2);
    glow(0, -20, 130, '#ffe45ecc');
    ctx.translate(0, y); ctx.rotate(t * 0.9); ctx.fillStyle = '#fff3a0cc'; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); ctx.lineTo(Math.cos(a - 0.14) * 86, Math.sin(a - 0.14) * 86); ctx.lineTo(Math.cos(a + 0.14) * 86, Math.sin(a + 0.14) * 86); }
    ctx.fill(); ctx.restore();
  }
  box(-50, -22, 100, 22, 8, '#fff', OUT, 4);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#ff6fb5' : '#ffd23f'; ctx.fillRect(-42 + i * 17, -18, 17, 14); }
  ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(-30, 0, 8, '#5a5a78', true); circ(30, 0, 8, '#5a5a78', true);
  ell(0, -26, 48, 8, 0, '#dfe6f2', true);
  if (lit) { ctx.lineWidth = 14; ctx.strokeStyle = '#ffc21f'; circ(0, y, r + 11, null, true); }
  ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(0, y, r + 8, '#fffdf5', true);
  const up = !o.dome ? 1 : o.liftT === undefined ? 0 : clamp(o.liftT / 0.45, 0, 1);
  if (up > 0) { const k = up < 1 ? 0.6 + 0.4 * up + Math.sin(up * Math.PI) * 0.25 : 1; drawTrayItem(o.item, 0, y, r * 0.9 * k, t); }
  drawDome(0, y, r, t + o.x, up);
}
// pastanın tepesindeki dev oyuncak: 'dino' ya da 'train' (~100 birim boyunda, ayakları 0'da); wob: dokunulunca sallanır
function drawToy(k, x, y, s, t, wob = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (1 + Math.sin(wob * 26) * wob * 0.14), s * (1 - Math.sin(wob * 26) * wob * 0.14)); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.rotate(Math.sin(t * 2.6) * 0.03);
  if (k === 'train') {
    box(-46, -46, 60, 34, 8, '#58b8ff', OUT, 5); box(6, -76, 42, 64, 7, '#ff6b81', OUT, 5); box(15, -66, 24, 20, 4, '#dff4ff', OUT, 4);
    box(0, -86, 54, 13, 5, '#ffd23f', OUT, 4); ink('M-36 -46 L-40 -70 H-16 L-20 -46Z', '#ffd23f', OUT, 5);
    ctx.lineWidth = 5; ctx.strokeStyle = OUT; for (const a of [-30, -4, 28]) { circ(a, -10, 13, '#5a5a78', true); circ(a, -10, 4, '#fff'); }
    for (const a of [-28, -12]) { circ(a, -31, 4, '#fff'); circ(a - 1, -31, 2.4, OUT); }
    ink('M-28 -22 q7 6 14 0', null, OUT, 3.5);
    for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; ctx.globalAlpha = 1 - u; circ(-28 + u * 26, -80 - u * 24, 6 + u * 7, '#fff'); }
  } else {
    ctx.scale(0.8, 0.8); const arm = Math.sin(t * 7) * 6;
    ink('M22 -118 l12 -12 l2 16 l14 -4 l-6 16 l14 4 l-14 10', '#ffb13d', OUT, 4);
    ink('M30 -14 Q62 -10 70 -40 Q48 -34 34 -46Z', '#7ddb7a', OUT, 5);
    ink('M-34 0 C-44 -50 -34 -78 -30 -96 C-34 -128 34 -132 34 -98 C34 -84 24 -80 20 -76 C40 -50 44 -20 38 0Z', '#7ddb7a', OUT, 5);
    circ(-14, -104, 7, '#fff'); circ(-16, -104, 3.6, OUT); ink('M-30 -88 q12 9 24 2', null, OUT, 4); circ(4, -92, 5, '#ff9ccf99');
    ell(-4, -34, 17, 26, 0, '#d6f7b0');
    for (const [lw, c] of [[12, OUT], [6, '#7ddb7a']]) { ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(-28, -60); ctx.lineTo(-50, -70 - arm); ctx.moveTo(30, -60); ctx.lineTo(52, -74 + arm); ctx.stroke(); }
  }
  ctx.restore();
}
function drawCrown(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round';
  ink('M-60 10 L-68 -42 L-34 -18 L0 -56 L34 -18 L68 -42 L60 10Z', fade(-56, 10, '#fff0a0', '#ffd23f', '#ffb01f'), OUT, 6);
  ctx.lineWidth = 4; ctx.strokeStyle = OUT; ['#ff5fa8', '#58b8ff', '#6fdc7a'].forEach((c, i) => circ(-30 + i * 30, -5, 8, c, true));
  for (const [a, b] of [[-68, -44], [0, -58], [68, -44]]) circ(a, b, 7, '#fff6c8', true);
  const u = (t * 0.7) % 1; glint(lerp(-50, 50, u), -8, Math.sin(u * Math.PI) * 13);
  ctx.restore();
}
const CRYSTAL = ['#ff6fd0', '#6fe9ff', '#ffe27a', '#8dff9a', '#c79bff'];
// kristal mum: alev yerine renkten renge geçen yıldız
function drawCrystalCandle(x, y, s, i, t, lit = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  box(-5, -32, 10, 30, 3, CRYSTAL[(i + 1) % 5], OUT); box(-2.5, -28, 3, 20, 1.5, '#ffffffaa');
  if (lit) {
    const c = CRYSTAL[(i + Math.floor(t * 2.5)) % 5], k = 1 + Math.sin(t * 8 + i * 2) * 0.12;
    glow(0, -45, 22, c + 'ee'); starPath(0, -45, 13 * k, 5.5 * k, 4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = c; ctx.stroke();
  }
  ctx.restore();
}
// süslerin büyük pastadaki yerleri [x, y, r]: önce ön yüzler (alttan üste), sonra katların kenarları
const TOP_SPOTS = [[-60, -23, 16], [0, -23, 16], [60, -23, 16], [-44, -78, 16], [0, -78, 16], [44, -78, 16], [-30, -125, 13], [0, -125, 13], [30, -125, 13], [-79, -70, 14], [79, -70, 14], [-57, -120, 14], [57, -120, 14]];
const TOP_FALL = 0.18; // bir süsün yukarıdan düşme süresi
// at(n): n. süsün düşmeye başlamasından beri geçen süre (verilmezse hepsi yerinde)
function drawCakeTops(cake, t, at) {
  const k = cake.tops.length;
  if (k) TOP_SPOTS.forEach(([x, y, r], n) => {
    if (cake.bite && (n === 2 || n === 10)) return; // ısırılan yer
    let u = 9; if (at) { u = at(n); if (u < 0) return; }
    const f = clamp(u / TOP_FALL, 0, 1), sq = clamp(1 - (u - TOP_FALL) / 0.14, 0, 1) * (u >= TOP_FALL ? 0.35 : 0);
    ctx.save(); ctx.translate(x, y - (1 - f) * 300 * (1 - f * 0.4) + sq * r * 0.6); ctx.scale(1 + sq, 1 - sq);
    drawTopping(cake.tops[n % k], 0, 0, r, t); ctx.restore();
    if (f > 0 && f < 1) { ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 6, y - (1 - f) * 300 - 26); ctx.lineTo(x - 6, y - (1 - f) * 300 - 48); ctx.moveTo(x + 6, y - (1 - f) * 300 - 22); ctx.lineTo(x + 6, y - (1 - f) * 300 - 40); ctx.stroke(); }
  });
}
// ısırık: kırpma yolu (dışı) ve diş izlerinin kenarı. Büyük ve küçük pasta için
function bitePath(d) { const q = new Path2D(); q.rect(-400, -600, 800, 640); q.addPath(new Path2D(d)); return [q, new Path2D(d)]; }
const BITE_BIG = bitePath('M104 -70 A22 22 0 0 0 68 -50 A15 15 0 0 0 53 -26 A16 16 0 0 0 66 0 L66 12 L104 12Z');
const BITE_MINI = bitePath('M52 -36 A12 12 0 0 0 31 -26 A8 8 0 0 0 22 -12 A9 9 0 0 0 29 2 L29 8 L52 8Z');
// ısırılmış pastayı çiz: f pastanın kendisi, w alt katın eni, h boyu
function bitten([clip, edge], w, h, lw, f) {
  ctx.save(); ctx.clip(clip, 'evenodd'); f();
  ctx.beginPath(); ctx.rect(-w / 2, -h, w, h + lw / 2); ctx.clip(); ctx.lineWidth = lw * 2; ctx.strokeStyle = OUT; ctx.stroke(edge);
  ctx.restore();
}
/* Küçük pasta: göstergede, hırsızın elinde, havada. İki kat, ayağı (x, y)'de, s 1 iken 84 px en.
   Oyuncak varsa hepsi %72'ye küçülür, süs öne geçer. "?" kreması olmayan pastada (yüzü varsa yüzü yeter) */
function drawCakeMini(x, y, s, t, cake, face = false) {
  const k = s * (cake.toy ? 0.72 : 1), c = cake.cream;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (cake.crystal) {
    const u = t * 1.6, i = Math.floor(u) % 5;
    glow(0, -42, 74 + Math.sin(t * 5) * 6, CRYSTAL[i] + 'dd');
    ctx.fillStyle = '#ffffffd0'; for (let n = 0; n < 5; n++) { const a = n / 5 * TAU + t * 0.8; starPath(Math.cos(a) * 58, -40 + Math.sin(a) * 40, 8, 3, 4); ctx.fill(); }
  }
  if (cake.toy) drawToy(cake.toy, 0, -52, 0.92, t, cake.wob);
  const tiers = () => {
    for (const [w, h, ty] of [[84, 30, 0], [56, 24, -30]]) {
      const top = ty - h, n = Math.round(w / 14), sw = w / n;
      box(-w / 2, top, w, h, 8, fade(top, ty, '#ffb478', '#ffe9b8'), OUT, 4);
      ctx.beginPath(); ctx.moveTo(-w / 2, top + 8);
      for (let q = 0; q < n; q++) { const a = -w / 2 + q * sw; ctx.quadraticCurveTo(a + sw / 2, top + 21 + hash(q) * 8, a + sw, top + 8); }
      ctx.quadraticCurveTo(w / 2, top - 4, w / 2 - 8, top - 4); ctx.lineTo(-w / 2 + 8, top - 4); ctx.quadraticCurveTo(-w / 2, top - 4, -w / 2, top + 8);
      ctx.fillStyle = creamFill(c, -w / 2, w / 2, top - 4, top + 16); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    }
    if (c === 'camur') { circ(-28, -21, 2.6, '#5c3b20'); circ(16, -47, 2.4, '#5c3b20'); circ(24, -23, 2.2, '#5c3b20'); }
  };
  if (cake.bite) bitten(BITE_MINI, 84, 34, 4, tiers); else tiers();
  if (cake.crystal && cake.birthday !== false) [[-22, -53], [22, -53], [-36, -29], [36, -29]].forEach(([a, b], i) => { if (!cake.bite || i !== 3) drawCrystalCandle(a, b, 0.5, i, t); });
  if (cake.crown) drawCrown(0, -56, 0.5, t);
  const T = cake.tops, front = cake.toy || cake.crown;
  if (T.length === 1) drawTopping(T[0], 0, front ? -18 : -72, front ? 16 : 17, t);
  else if (T.length) T.forEach((q, i) => drawTopping(q, (i ? 1 : -1) * 15, front ? -18 : -68, 14, t));
  if (!c && !face) text('?', 0, -27, 34, '#fff', { stroke: OUT, lw: 9 });
  ctx.restore();
}
// acıkmış pastanın yüzü (küçük pastanın birimlerinde): (lx, ly) baktığı yön, lick: yalanma 0..1, open: ağzı ne kadar açık
function drawCakeFace(t, lx, ly, lick, open) {
  const bl = (t % 2.7) < 0.12 ? 0.12 : 1;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const d of [-13, 13]) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; ell(d, -46, 11.5, 12.5 * bl, 0, '#fff', true);
    if (bl === 1) { circ(d + lx * 4.6, -46 + ly * 4.6, 6.6, OUT); circ(d + lx * 4.6 - 2.2, -48.5 + ly * 4.6, 2.2, '#fff'); }
  }
  circ(-32, -17, 5, '#ff8fb5aa'); circ(32, -17, 5, '#ff8fb5aa');
  ctx.save(); ctx.translate(0, -16); ctx.scale(1, 0.6 + open * 0.5);
  ink('M-15 -4 Q0 2 15 -4 Q12 15 0 15 Q-12 15 -15 -4Z', '#a3264e', OUT, 3); ell(0, 10, 7, 4.5, 0, '#ff8fb5'); ctx.restore();
  if (lick > 0 && lick < 1) { const x = lerp(-14, 14, lick); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ell(x, -19 - Math.sin(lick * Math.PI) * 4, 7, 5, (lick - 0.5) * -0.9, '#ff8fb5', true); }
}
// kalan yer: kesik çizgili boş pasta
function drawCakeGhost(x, y, t) {
  ctx.save(); ctx.setLineDash([9, 8]); ctx.lineDashOffset = -t * 20; ctx.lineJoin = 'round';
  ctx.beginPath(); rr(x - 42, y - 30, 84, 30, 8); rr(x - 28, y - 54, 56, 24, 7);
  ctx.fillStyle = '#ffffff40'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.restore();
}
function drawThought(x, y, r) { // düşünce balonu; kuyruğu solda, düşünenin başına doğru
  ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(x, y, r, '#fff', true); circ(x - r * 1.1, y + r * 0.22, r * 0.23, '#fff', true);
}
// krema bıyığı: ağzın üstünde, iki ucu kıvrık
const STACHE_ART = 'M0 -4 C-8 -16 -26 -12 -30 0 C-32 8 -42 8 -42 -3 C-50 14 -30 22 -16 11 C-10 16 -4 13 0 7 C4 13 10 16 16 11 C30 22 50 14 42 -3 C42 8 32 8 30 0 C26 -12 8 -16 0 -4Z';
function drawStache(x, y, c) {
  ctx.save(); ctx.translate(x, y - 8); ctx.scale(0.62, 0.62); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const col = creamCol(c); ink(STACHE_ART, c === 'gok' ? creamFill(c, -46, 46) : fade(-14, 18, '#ffffff', shade(col, 0.55), col), OUT, 5);
  ink('M-26 -2 Q-20 -8 -12 -5 M12 -5 Q20 -8 26 -2', null, '#fff', 4); ctx.restore();
}
function drawCorn(x, y, s) { // patlamış mısır tanesi
  ctx.lineWidth = 3 * s; ctx.strokeStyle = OUT;
  circ(x - 6 * s, y, 8 * s, '#fff6cf', true); circ(x + 6 * s, y - 2 * s, 9 * s, '#fff6cf', true); circ(x, y + 6 * s, 7 * s, '#ffe69a', true);
}

/* Süslerin tadı. pose(p, T, L, k, n): yiyenin duruşu (kendi biriminde; k 0..1 etkinin gücü, T geçen, L toplam süre, n kime ait),
   face(F, T, L, k): yüzünde ve başının üstünde çizilenler, car(p, …): arabanın duruşu */
const TASTE = {
  cilek: { txt: 'OOOH!', // kalp gözler, tatlı tatlı sallanma
    pose(p, T, L, k) { p.rot += Math.sin(T * 6) * 0.14 * k; p.dy -= Math.abs(Math.sin(T * 6)) * 12 * k; },
    face(F, T, L, k) { for (const [x, y, r] of F.eyes) { heartPath(x, y - 1, r * 2 * k * (1 + Math.sin(T * 12) * 0.12)); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke(); } },
    car(p, T, L, k) { p.rot = Math.sin(T * 6) * 0.05 * k; },
    sound() { [784, 988, 1175, 1568].forEach((f, i) => Snd.tone(f, 0.4, { type: 'triangle', vol: 0.09, delay: i * 0.09 })); } },
  biber: { txt: 'YANDIM!', // titreme, kulaklardan buhar, ağızdan alev
    pose(p, T, L, k) { p.dx += Math.sin(T * 95) * 3 * k; p.dy -= Math.abs(Math.sin(T * 13)) * 24 * k; p.mood = 'scared'; },
    face(F, T, L, k) {
      ctx.save(); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (T * 1.7 + i / 3) % 1; ctx.globalAlpha = (1 - u) * k; circ(F.head[0] + d * (22 + u * 36), F.top + 16 - u * 46, 6 + u * 10, '#ffffff'); } ctx.restore();
      const f = k * (1 + Math.sin(T * 34) * 0.1); ctx.save(); ctx.translate(F.mouth[0] - 10, F.mouth[1] + 4); ctx.rotate(0.62 + Math.sin(T * 5) * 0.12); ctx.scale(f * 0.86, k * 0.86);
      ink('M0 0 C-34 -30 -84 -34 -128 -14 Q-104 -6 -118 8 Q-92 10 -96 26 C-54 28 -24 18 0 0Z', '#ff6a1f', OUT, 4); ink('M-6 1 C-34 -14 -62 -16 -88 -6 Q-72 2 -78 10 C-48 14 -26 10 -6 1Z', '#ffe14d', null); ctx.restore();
    },
    car(p, T, L, k) { p.dy = -Math.abs(Math.sin(T * 7)) * 46 * k; p.rot = Math.sin(T * 14) * 0.05 * k; },
    sound() { Snd.noise(0.9, { freq: 500, slide: 2200, ftype: 'bandpass', vol: 0.35, attack: 0.05 }); Snd.wiu(); } },
  misir: { txt: 'PAT PAT!', // her hoplayışta yarım dönüş, mısırlar saçılır
    pose(p, T, L, k, n) { const d = 0.42, N = 2 * Math.floor(L / d / 2), q = Math.min(T / d, N), i = Math.floor(q), u = q - i, h = clamp((u - 0.25) / 0.5, 0, 1); p.dy -= Math.sin(u * Math.PI) * (62 + hash(n + i) * 66); p.sx *= Math.cos(Math.PI * (i + h * h * (3 - 2 * h))); p.mood = 'yay'; },
    face() {},
    car(p, T, L, k) { p.dy = -Math.abs(Math.sin(T * Math.PI / 0.42)) * 40 * k; },
    sound() { for (let i = 0; i < 9; i++) Snd.tone(rand(500, 1100), 0.06, { vol: 0.17, slide: 1500, delay: i * 0.16 + rand(0, 0.07) }); } },
  sakiz: { txt: 'PUFFF!', // balon gibi şişer, yükselir, sonunda "fııırt" diye iner
    pose(p, T, L, k, n) { const v = clamp((T - L + 0.8) / 0.8, 0, 1), up = easeOut(clamp(T / 0.7, 0, 1)); p.sx *= 1 + 0.18 * k * (1 - v); p.sy *= 1 + 0.12 * k * (1 - v); p.dy -= up * (145 + Math.sin(T * 4 + n) * 12) * (1 - v * v); p.dx += Math.sin(v * 20) * 26 * (v > 0 ? 1 - v : 0); p.rot += Math.sin(T * 3 + n) * 0.13 * (1 - v) + Math.sin(v * 17) * 0.3 * (1 - v); p.mood = 'yay'; },
    face(F, T, L, k) { for (const [x, y] of F.eyes) circ(x - 2, y + 16, 7 * k, '#ff8fb5aa'); },
    car(p, T, L, k) { const v = clamp((T - L + 0.8) / 0.8, 0, 1); p.sx = p.sy = 1 + 0.16 * k * (1 - v); p.dy = -easeOut(clamp(T / 0.7, 0, 1)) * (60 + Math.sin(T * 4) * 8) * (1 - v * v); p.rot = Math.sin(T * 3) * 0.05 * k; },
    sound() { Snd.tone(180, 0.8, { type: 'sine', vol: 0.25, slide: 620, vib: [11, 18] }); } },
  corap: { txt: 'IYYY!', // geri kaçar, yeşil kokular; sonra kıkırdar
    pose(p, T, L, k) { const g = T > L * 0.55; p.rot += (g ? 0.08 : 0.3) * k; p.dx += (g ? 4 : 16) * k; if (g) p.mood = 'giggle'; },
    face(F, T, L, k) { ctx.save(); ctx.globalAlpha = k; for (let i = 0; i < 3; i++) squiggle(F.head[0] - 34 + i * 26, F.top - 14 - ((T * 26 + i * 9) % 22), Math.sin(T * 6 + i) * 6, '#7ec13c', 6, 0); ctx.restore(); },
    car(p, T, L, k) { p.rot = -0.05 * k; },
    sound() { Snd.raspberry(); } },
  limon: { txt: 'EKŞİİ!', // büzülür, gözler sımsıkı, tir tir titrer
    pose(p, T, L, k) { p.sx *= 1 + 0.04 * k; p.sy *= 1 - 0.34 * k; p.dx += Math.sin(T * 160) * 3 * k; p.mood = 'giggle'; },
    face(F, T, L, k) { const [x, y] = F.head, w = 1 + Math.sin(T * 20) * 0.12; ctx.strokeStyle = '#ffcf1f'; ctx.lineWidth = 7 * k; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.5; ctx.moveTo(x + Math.cos(a) * 58 * w, y + Math.sin(a) * 58 * w); ctx.lineTo(x + Math.cos(a) * 82 * w, y + Math.sin(a) * 82 * w); } ctx.stroke(); },
    car(p, T, L, k) { p.sx = 1 + 0.12 * k; p.sy = 1 - 0.2 * k; p.dx = Math.sin(T * 150) * 3 * k; },
    sound() { Snd.tone(900, 0.5, { type: 'triangle', vol: 0.16, slide: 2100, vib: [30, 90] }); Snd.squeak(); } },
};
// söylenenler (say alanlarını tools/gen-voice.mjs de bulur); dileği ev sahibi söyler
const CREAM_SAY = { ciko: { say: 'Çikolata!' }, pembe: { say: 'Pembe krema!' }, mavi: { say: 'Mavi krema!' }, muz: { say: 'Muz!' }, gok: { say: 'Gökkuşağı!' }, camur: { say: 'Çamur mu?!' } };
const WISH_SAY = { cilek: { say: 'Çilekli olsun!' }, biber: { say: 'Biberli olsun!' }, misir: { say: 'Mısırlı olsun!' }, sakiz: { say: 'Sakızlı olsun!' }, corap: { say: 'Çoraplı olsun!' }, limon: { say: 'Limonlu olsun!' } };
const HUNGRY = { say: 'Pastamızı süsleyelim!' };
const WISH_AT = { hx: 560, hy: 210, x: 690, y: 190 }; // dileyen baş ve düşünce balonu

const Cake = {
  on: false, dead: false, at: { x: 640, y: 400, s: 1, turn: 1 }, // at: havadaki pastanın yeri (hırsız buradan kapar)
  tatLen: 0, // partideki tadım bölümünün süresi; 0: bölüm yok, atlanır
  P: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, mood: '' },
  start() { this.stop(); this.on = true; },
  stop() { Object.assign(this, { on: false, buildT: 0, hopT: 0, row: null, wish: null, flown: false, wait: false, spin: 0, notes: 0, b: 0, fly: null, under: null, over: null, hudT: 0, wasAt: 'hud', wobT: 0 }); },

  // ---- sıralar
  // yavaş yol başladı: tepsiler (daha ekrana girmeden) dağıtılır, pasta acıkır ya da ev sahibi diler
  open(row) {
    if (row.id === 'A') this.openCream(row); else this.openTops(row);
  },
  openCream(row) {
    const items = shuffle(Object.keys(CREAMS)), un = Story.un;
    row.trays.forEach((o, i) => { o.item = items[i]; });
    if (un.dome) pick(row.trays).dome = true;
    if (Story.cakeAt === 'hud') { Story.cakeAt = 'hop'; this.hopT = 0; Snd.hop(); }
    if (Story.race <= 3) this.urge(HUNGRY.say); // söz ilk üç yarışta, sonra yalnızca bakışı
  },
  openTops(row) {
    const un = Story.un, trays = row.trays, keys = Object.keys(TOPS);
    if (!un.wish) { const items = shuffle(keys); trays.forEach((o, i) => { o.item = items[i]; }); return; }
    // dilek: ilk seferinde ev sahibinin sevdiği, sonra çoğu kez torbadan; hiçbir zaman arabanın şeridinde değil
    const key = 'dilek-' + Story.host, top = !Macera.times(key) || Math.random() < 0.4 ? FAV_TOP[Story.host] : Macera.deal('dilek', keys);
    Macera.tick(key);
    const others = shuffle(keys.filter(k => k !== top)), lane = pick([0, 1, 2].filter(l => l !== Drive.lane));
    for (const o of trays) o.item = o.lane === lane ? top : others.pop();
    if (un.mystery && Math.random() < 1 / 3) { const o = pick(trays.filter(q => q.lane !== lane)); o.item = 'kutu'; o.tops = shuffle(keys).slice(0, 2); }
    const lvl = Macera.match;
    if (lvl === 3) for (const o of trays) o.dome = true;
    this.wish = { top, lvl, miss: Macera.times('kacan') > 0, t: 0, open: 0, peek: 0, shut: false, done: '', doneT: 0, hop: 0 };
    animalSound(Story.host); comic(ANIMAL_TXT[Story.host], WISH_AT.hx - 130, WISH_AT.hy + 10, '#fff', 44);
    this.urge(WISH_SAY[top].say, Story.host);
  },
  // sıranın sözü: konuşan bitince ilk boşlukta (resmi zaten ekranda)
  urge(line, who) { Drive.voice.say(line, 2.5, { ttl: 3, who }); },
  pick(o, row) {
    const c = Story.cake, A = row.id === 'A', w = A ? null : this.wish, x = CARX + 90, y = Drive.carY() - 90;
    this.under = Object.assign({}, c, { tops: [] });
    if (A) { c.cream = o.item; if (!Story.acts.some(a => a.k === 'B')) c.tops = [FAV_TOP[Story.host]]; } else c.tops = o.tops || [o.item]; // süs sırası olmayan yarışta süs kendiliğinden konur
    this.over = Object.assign({}, c, { tops: [] });
    for (const k of c.tops) for (const r of Drive.tower) r.mem[k] = true; // partide anlatacak
    this.from = Story.cakeAt === 'hop' ? { x: this.at.x, y: this.at.y, s: this.at.s * 84 / 180 } : { x: CAKE_HUD.x, y: CAKE_HUD.y, s: 84 / 180 };
    Object.assign(this, { buildT: 0, row, pour: A, flown: false, wait: false, spin: 0, notes: 0, fly: { item: o.item, x: CARX + 40, y: LANES[o.lane] - 80 } });
    Story.cakeAt = 'build';
    if (o.dome) Snd.tada();
    Snd.magic(); sparkle(x, y, 0.8, 10); car.hatV += 300; car.squash = Math.max(car.squash, 0.3);
    const good = w && c.tops.includes(w.top);
    Drive.addStar(x, y, !w ? 3 : good ? 5 : 2);
    if (!w) { comic(A ? CREAMS[o.item][2] : TOPS[o.item][2], 900, 290, (CREAMS[o.item] || TOPS[o.item])[0], 62); if (A) Drive.voice.say(CREAM_SAY[o.item].say, 1, { ttl: 1.5 }); return; }
    Object.assign(w, { done: good ? 'yes' : 'no', doneT: 0, shut: true, peek: 0 });
    if (good) {
      comic('TAM İSTEDİĞİM!', 900, 215, '#ff6fb5', 66); animalSound(Story.host); Snd.tada();
      Drive.voice.say('Tam istediğim!', 2, { ttl: 2, who: Story.host });
      Macera.seen.kacan = 0; Macera.level('match', 1);
    } else { // yanlış değil, şaka
      comic('SÜRPRİZ!', 900, 215, '#ffd23f', 66); Snd.boing();
      Drive.voice.say('Sürpriz!', 2, { ttl: 2, who: Story.host });
      for (const r of Drive.tower) r.giggleT = 1;
      Macera.level('match', Macera.tick('kacan') % 2 ? 0 : -1);
    }
  },
  duck(o) { o.duck = 1; o.duckT = 0.5; Snd.swish(); comic('VIN!', Drive.sx(o), LANES[o.lane] - 130, '#ffffff', 44); }, // hedef şerit değil: araba üstünden geçerken eğilir

  update(dt) {
    const at = Story.cakeAt;
    this.wobT = Math.max(0, this.wobT - dt * 1.6);
    if (at !== this.wasAt) { if (at === 'hud') { this.hudT = 1; sparkle(CAKE_HUD.x, CAKE_HUD.y - 40, 0.6, 7); } this.wasAt = at; }
    this.hudT = Math.max(0, this.hudT - dt * 2.5);
    for (const id in Story.rows) for (const o of Story.rows[id].trays) {
      if (o.duckT > 0) o.duckT -= dt;
      if (o.liftT !== undefined) o.liftT += dt;
      const x = Drive.sx(o), ls = laneScale(LANES[o.lane]) / 0.62;
      if (!o.hi && o.item && x < W - 70) { o.hi = true; o.duckT = 0.5; Snd.tone(523 * 2 ** (PENTA[2 - o.lane] / 12), 0.25, { type: 'triangle', vol: 0.12 }); } // görününce yaylanıp selam verir
      if (Story.slow && !o.picked && x > -60 && x < W + 60) Story.target({ x, y: LANES[o.lane] - 66 * ls, r: 75, lane: o.lane }); // tepsiye dokun: o şeride geç
    }
    if (at === 'hud') Story.target({ x: CAKE_HUD.x, y: CAKE_HUD.y - 36, r: 48, f: () => { this.wobT = 1; Snd.yum(); } });
    else if (at === 'hop') this.updateHop(dt);
    else if (at === 'build') this.updateBuild(dt);
    if (this.wish) this.updateWish(dt);
  },
  // sade pasta göstergeden zıplayıp ortaya gelir, tepsilere aç aç bakar
  updateHop(dt) {
    const T0 = 0.12, D = ADV_T.hop, was = this.hopT, a = this.at; this.hopT += dt;
    const u = clamp((this.hopT - T0) / (D - T0), 0, 1), e = u * u * (3 - 2 * u);
    a.x = lerp(CAKE_HUD.x, 640, e); a.y = lerp(CAKE_HUD.y, 250, e) + Math.sin(u * Math.PI) * 30; a.s = lerp(1, 1.75, e);
    if (was < D && this.hopT >= D) { Snd.boing(); for (const d of [-1, 1]) for (let i = 0; i < 4; i++) addP({ x: 640 + d * 90, y: 254, vx: d * rand(60, 200), vy: rand(-50, 10), drag: 3, size: rand(7, 13), grow: 16, life: 0.4 }); }
    if (Math.floor(was / 1.7) !== Math.floor(this.hopT / 1.7)) Snd.yum();
    if (this.hopT > 1 && Math.random() < dt * 2.5) addP({ kind: 'drop', x: 640 + rand(-14, 14), y: 236, g: 500, size: 4, life: 0.5 });
    Story.target({ x: 640, y: 205, r: 95, f: p => { this.wobT = 1; this.hopT = Math.ceil(this.hopT / 1.7) * 1.7 + 0.1; Snd.yum(); for (let i = 0; i < 4; i++) addP({ kind: 'heart', x: p.x, y: p.y, vx: rand(-90, 90), vy: rand(-180, -80), size: rand(8, 12), life: 0.8, col: '#ff8fb8' }); } }); // parmağını yalar
  },
  updateBuild(dt) {
    const F = ADV_T.buildFly, N = ADV_T.buildDone, was = this.buildT, a = this.at;
    this.buildT = this.wait ? F : was + dt;
    const T = this.buildT;
    if (was < 0.26 && T >= 0.26) { if (this.pour) Snd.pour(); this.fly = null; }
    // her süs konunca bir nota daha tiz
    if (this.over.tops !== Story.cake.tops && Story.cake.tops.length) while (this.notes < TOP_SPOTS.length && this.topAt(this.notes) >= TOP_FALL) { const n = this.notes++; Snd.tone(523.25 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 24][n] / 12), 0.22, { type: 'triangle', vol: 0.1 }); }
    if (was < N && T >= N) { // bitti: yaylanır, en üstteki arkadaş alkışlar; gitmeden önce bir süre durup bakılır
      Snd.ding(); Snd.clap(); sparkle(640, 230, 1, 12); this.wobT = 1;
      const r = Drive.tower[Drive.tower.length - 1]; if (r) { animalSound(r.kind); r.jv += 300; }
    }
    if (T > N && T < F && Math.random() < dt * 12) sparkle(640 + rand(-130, 130), rand(150, 390), 0.35, 3);
    if (!this.flown && T >= F) { this.flown = true; this.wait = Story.flyBack(this.row.id); if (!this.wait) Snd.whoosh(); }
    if (this.wait) { // hırsız kapana kadar olduğu yerde döner; kapan olmazsa göstergeye gider
      this.spin += dt; a.turn = Math.cos(this.spin * 7); a.y = 400 - Math.abs(Math.sin(this.spin * 5)) * 16;
      if (Story.epDone || Raccoon.dead) { this.wait = false; this.buildT = F + 0.01; }
    } else {
      const f = this.from, u = clamp(T / 0.2, 0, 1), k = 1 - (1 - u) ** 3 * (1 - 2.2 * u), b = clamp((T - F) / (ADV_T.build - F), 0, 1), e = b * b * (3 - 2 * b);
      a.x = lerp(lerp(f.x, 640, k), CAKE_HUD.x, e); a.y = lerp(lerp(f.y, 400, k), CAKE_HUD.y, e) + Math.sin(b * Math.PI) * 40;
      a.s = lerp(lerp(f.s, 1.35, k), 84 / 180, e); a.turn = Math.cos(b * Math.PI * 2);
      this.b = b;
    }
    if (this.wait) this.b = 0;
    // pastaya dokun: tepesinden krema fışkırır
    const f = () => { this.wobT = 1; Snd.bubble(); Snd.squelch(); const col = creamCol(Story.cake.cream); for (let i = 0; i < 12; i++) addP({ x: a.x + rand(-20, 20), y: a.y - 205 * a.s, vx: rand(-220, 220), vy: rand(-520, -260), g: 1300, size: rand(6, 12), life: 0.8, col: i % 3 ? col : '#ffffff' }); };
    Story.target({ x: a.x, y: a.y - 40 * a.s, r: 105 * a.s, f }); Story.target({ x: a.x, y: a.y - 130 * a.s, r: 85 * a.s, f });
    if (T >= ADV_T.build && !this.wait) { Story.cakeAt = 'hud'; Snd.pop(); this.under = this.over = null; }
  },
  // n. süs düşmeye başlayalı ne kadar oldu (krema da dökülüyorsa süsler onun ardından)
  topAt(n) { return this.buildT - (this.pour ? 0.52 + n * 0.028 : 0.26 + n * 0.048); },
  updateWish(dt) {
    const w = this.wish, A = WISH_AT; w.t += dt; w.peek = Math.max(0, w.peek - dt);
    if (w.lvl === 3 && !w.shut && w.t >= ADV_T.wishClose - 0.1) { w.shut = true; Snd.pop(); }
    w.open = clamp(w.open + dt * (w.shut && !w.peek ? -12 : 8), 0, 1);
    if (w.shut && !w.up && w.lvl === 3 && w.t >= ADV_T.wishClose) { w.up = true; Snd.tada(); for (const o of Story.rows.B.trays) if (!o.picked) o.liftT = 0; } // balon kapanır kapanmaz kapaklar açılır: ikisi birlikte görünmez
    w.hop = Math.max(0, w.hop - dt * 2);
    if (w.done) {
      w.doneT += dt; if (w.doneT > ADV_T.wishReact) { this.wish = null; return; }
      const q = this.wishHead(w); Story.target({ x: q.x, y: q.y, r: 55, f: () => { animalSound(Story.host); w.hop = 1; } });
      if (w.done === 'yes' && Math.random() < dt * 14) addP({ kind: 'heart', x: q.x + rand(-40, 40), y: q.y - 30, vx: rand(-50, 50), vy: rand(-170, -90), size: rand(9, 14), life: 0.9, col: pick(['#ff4d79', '#ff8fb8']) });
      return;
    }
    const f = () => { w.hop = 1; if (w.shut) w.peek = ADV_T.wishPeek; if (!Drive.voice.busy()) Drive.voice.say(WISH_SAY[w.top].say, 2, { ttl: 1, who: Story.host }); else Snd.bubble(); };
    Story.target({ x: A.hx, y: A.hy, r: 62, f }); if (w.open > 0.5) Story.target({ x: A.x, y: A.y, r: 76, f });
  },
  // dileyenin başı: seçimden sonra pastanın yanına kayar, sevinir ya da şaşırıp güler
  wishHead(w) { const u = w.done ? easeOut(clamp(w.doneT / 0.25, 0, 1)) : 0; return { x: lerp(WISH_AT.hx, 900, u), y: lerp(WISH_AT.hy, 345, u) - (w.done === 'yes' ? Math.abs(Math.sin(w.doneT * 11)) * 26 : 0) - Math.sin(w.hop * Math.PI) * 18 }; },
  mood(i, r) { return Story.cakeAt === 'build' && this.buildT < ADV_T.buildFly && r.giggleT <= 0 ? 'yay' : null; },
  // bu tepsi parlasın mı: istenen süs, seviyeye göre hep / son 1.5 sn / yalnızca geçen sefer kaçtıysa / hiç
  lit(o, sx) {
    const w = this.wish; if (!w || w.done || o.item !== w.top || o.dome) return 0;
    if (w.lvl === 0 || (w.lvl === 2 && w.miss)) return 1;
    return w.lvl === 1 ? clamp((ADV_T.glow - (sx - CARX) / Math.max(200, Drive.speed)) / 0.25, 0, 1) : 0;
  },

  // ---- çizim
  drawTray(o, sx, t) {
    const y = LANES[o.lane], ls = laneScale(y) / 0.62, d = o.duckT > 0 ? Math.sin(clamp(o.duckT / 0.5, 0, 1) * Math.PI) : 0;
    if (!o.item) return;
    ctx.translate(sx, y); ctx.scale(ls * (1 + d * 0.25), ls * (1 - d * 0.55));
    drawTrayCart(o, t, o.lane === Drive.lane ? 14 : 4, this.lit(o, sx));
  },
  drawFront(t) {
    if (Story.cakeAt === 'hop') this.drawHop(t);
    else if (Story.cakeAt === 'build') this.drawBuild(t);
    if (this.wish) this.drawWish(this.wish, t);
  },
  drawHop(t) {
    const a = this.at, T = this.hopT, D = ADV_T.hop, land = clamp((T - D) / 0.3, 0, 1);
    // zıplamadan önce çömelir, inince yaylanır
    const sq = T < 0.12 ? T / 0.12 * 0.25 : T < D ? -0.16 : Math.sin((T - D) * 22) * 0.2 * Math.exp((D - T) * 6), w = Math.sin(this.wobT * 20) * this.wobT * 0.1;
    const o = Story.rows.A.trays.map(q => [Drive.sx(q), LANES[q.lane] - 70]).filter(q => q[0] < W + 60 && q[0] > CARX);
    const q = o.length ? o[Math.floor(t / 0.8) % o.length] : [1250, 520], dx = q[0] - a.x, dy = q[1] - a.y + 80, L = Math.hypot(dx, dy) || 1; // gözü sırayla her tepside
    glow(a.x, a.y - 40, 130 * land, '#fff6b8cc');
    ctx.translate(a.x, a.y - Math.abs(Math.sin(t * 4)) * 6 * land);
    if (land) { ctx.lineWidth = 4; ctx.strokeStyle = OUT; ell(0, 5, 98 * easeOut(land), 14, 0, '#fff', true); ell(0, 3, 84 * easeOut(land), 9, 0, '#dfe9ff'); }
    ctx.scale(a.s * (1 + sq + w), a.s * (1 - sq - w));
    drawCakeMini(0, 0, 1, t, Story.cake, true);
    ctx.scale(Story.cake.toy ? 0.72 : 1, Story.cake.toy ? 0.72 : 1);
    drawCakeFace(t, dx / L, dy / L, (T % 1.7) / 0.55, clamp((T - 1) / 0.5, 0, 1) * (0.6 + Math.sin(t * 5) * 0.4));
  },
  drawBuild(t) {
    const T = this.buildT, a = this.at, b = this.b, full = Story.cake, g = clamp(T / 0.2, 0, 1) * clamp(1 - b * 2, 0, 1);
    if (g > 0) { // arkada dönen ışınlar
      ctx.save(); ctx.globalAlpha = g; glow(640, 280, 260, '#fff6b8dd'); ctx.translate(640, 290); ctx.rotate(t * 0.4); ctx.fillStyle = '#ffffff30'; ctx.beginPath();
      for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(q - 0.08) * 420, Math.sin(q - 0.08) * 420); ctx.lineTo(Math.cos(q + 0.08) * 420, Math.sin(q + 0.08) * 420); }
      ctx.fill(); ctx.restore();
    }
    // tepsiden kalkan krema/süs kavis çizip pastanın tepesine
    ctx.save(); ctx.translate(a.x, a.y);
    const w = Math.sin(this.wobT * 20) * this.wobT * 0.07, hit = Math.sin(clamp((T - 0.98) / 0.12, 0, 1) * Math.PI) * 0.1;
    ctx.scale(a.s * a.turn * (1 + w + hit), a.s * (1 - w - hit));
    if (b < 1) { const k = 1 - clamp(b * 2.5, 0, 1); if (k) { ctx.lineWidth = 5; ctx.strokeStyle = OUT; ell(0, 8, 130 * k, 18 * k, 0, '#ffffff', true); ell(0, 6, 118 * k, 12 * k, 0, '#dfe9ff'); } }
    if (b > 0.25) { drawCakeMini(0, 0, 180 / 84, t, full); ctx.restore(); return; } // dönerken ince göründüğü an küçük pastaya geçer
    const p = this.pour ? clamp((T - 0.24) / (full.tops.length ? 0.42 : 0.74), 0, 1) : 1;
    if (p < 1) {
      drawTieredCake('', false, t, true, this.under);
      const cy = lerp(-175, 2, p);
      ctx.save(); ctx.beginPath(); ctx.moveTo(-200, -300); ctx.lineTo(200, -300); ctx.lineTo(200, cy); // akan kremanın dalgalı kenarı
      for (let i = 15; i >= 0; i--) ctx.quadraticCurveTo(-200 + i * 25 + 12, cy + (i % 2 ? 28 : 10), -200 + i * 25, cy);
      ctx.closePath(); ctx.clip(); drawTieredCake('', false, t, true, this.over); ctx.restore();
      if (p > 0) this.drawPour(t, p);
    } else drawTieredCake('', false, t, true, this.over);
    drawCakeTops(full, t, n => this.topAt(n));
    ctx.restore();
    if (this.fly) {
      const f = this.fly, u = clamp(T / 0.26, 0, 1), x = lerp(f.x, 640, u), y = lerp(f.y, 190, easeOut(u)) - Math.sin(u * Math.PI) * 60;
      ctx.save(); ctx.translate(x, y); ctx.rotate(u * TAU); drawTrayItem(f.item, 0, 0, 40 + u * 14, t); ctx.restore();
    }
  },
  drawPour(t, p) {
    const c = Story.cake.cream, col = creamCol(c), n = c === 'gok' ? 5 : 1, w = 34 * clamp((1 - p) * 6, 0, 1), top = -330;
    ctx.lineCap = 'butt';
    const line = (dx, lw, s) => { ctx.beginPath(); ctx.moveTo(dx, top); ctx.bezierCurveTo(dx - 10, -260, dx + 10 + Math.sin(t * 9) * 5, -240, dx, -170); ctx.lineWidth = lw; ctx.strokeStyle = s; ctx.stroke(); };
    line(0, w + 10, OUT); for (let i = 0; i < n; i++) line((i - (n - 1) / 2) * w / n, w / n + 0.6, n > 1 ? RAINBOW[i] : col);
    line(-w * 0.25, w * 0.2, '#ffffff66');
    ctx.lineWidth = 5; ctx.strokeStyle = OUT; ell(0, -165, 44, 15, 0, creamFill(c, -44, 44, -180, -150), true); ell(-10, -169, 22, 5, 0, '#ffffff88');
    for (let i = 0; i < 6; i++) { const q = i * 1.05 + t * 3; ctx.lineWidth = 4; circ(Math.cos(q) * 66, -176 - Math.abs(Math.sin(q * 2)) * 26, 6 + i % 3 * 2, n > 1 ? RAINBOW[i % 5] : col, true); }
    ctx.lineCap = 'round';
  },
  drawWish(w, t) {
    const pop = a => { const u = clamp(a, 0, 1); return u < 1 ? easeOut(u) * (1 + Math.sin(u * Math.PI) * 0.25) : 1; }, q = this.wishHead(w), A = WISH_AT;
    const h = pop(w.t / 0.25) * (w.done ? 1 - clamp((w.doneT - ADV_T.wishReact + 0.2) / 0.2, 0, 1) : 1);
    if (w.open > 0.03) {
      const k = pop((w.t - 0.18) / 0.3) * w.open, y = A.y + Math.sin(t * 3) * 4 - Math.sin(w.hop * Math.PI) * 10;
      ctx.save(); ctx.translate(A.x, y); ctx.scale(k, k); ctx.translate(-A.x, -y); drawThought(A.x, y, 62); drawTopping(w.top, A.x, y, 40 + Math.sin(t * 5) * 2, t); ctx.restore();
      ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(A.hx + 52, A.hy - 6, 8 * k, '#fff', true);
    }
    if (h <= 0) return;
    ctx.save(); ctx.translate(q.x, q.y); ctx.scale(h, h);
    if (w.done === 'no') ctx.rotate(Math.sin(w.doneT * 30) * 0.08);
    drawFriendHead(Story.host, 0, 0, 46, t, w.done === 'yes' ? 'yay' : w.done === 'no' ? (w.doneT < 0.45 ? 'scared' : 'giggle') : 'wave', '#fff3bf');
    if (w.done === 'no' && w.doneT < 0.45) { ctx.lineWidth = 5; ctx.strokeStyle = '#ffd23f'; for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 56, Math.sin(a) * 56); ctx.lineTo(Math.cos(a) * 72, Math.sin(a) * 72); ctx.stroke(); } }
    ctx.restore();
  },
  drawMini(t) {
    const { x, y } = CAKE_HUD;
    if (Story.cakeAt === 'gone') { drawCakeGhost(x, y, t); return; } // çalındı
    if (Story.cakeAt !== 'hud') return;
    const k = 1 + Math.sin(t * 3) * 0.03 + Math.sin(this.hudT * Math.PI) * 0.22, w = Math.sin(this.wobT * 20) * this.wobT * 0.14;
    ctx.translate(x, y); ctx.scale(k * (1 + w), k * (1 - w)); drawCakeMini(0, 0, 1, t, Story.cake);
  },

  // ---- parti: tadım. Yiyen herkes { x, y, … } bir nesne: feed(o) ile yer, pose(o) ile durur, face(F, o) ile yüzü çizilir
  partyStart() {
    const c = Story.cake;
    this.tatLen = c && c.cream ? ADV_T.tat : 0;
    Object.assign(this, { eaters: [], fed: false, fast: false, lit0: End.candles, mate: { x: HOST.x, y: HOST.y }, wheels: { x: PARTY_CAR.x, y: PARTY_CAR.y } });
    if (c) c.wob = 0;
  },
  // o bir dilim yer: chew sn çiğner, sonra süsün tadı len sn sürer; loud: sesi ve yazısı da olsun
  feed(o, chew = ADV_T.taste.chew, len = ADV_T.taste.later, loud = false) {
    o.eat = { t: 0, chew, len, loud, fx: Story.cake.tops.filter(k => TASTE[k]), n: this.eaters.length };
    if (!this.eaters.includes(o)) this.eaters.push(o);
  },
  tasting(o) { return !!o.eat && o.eat.t < o.eat.chew + o.eat.len; },
  partyUpdate(dt) {
    const c = Story.cake; if (!this.tatLen || !c) return;
    c.wob = Math.max(0, (c.wob || 0) - dt * 1.6);
    if (this.lit0 && !End.candles && c.crystal) this.fireworks();
    this.lit0 = End.candles;
    if (End.phase === 'tat') {
      if (this.fast) { End.pt += dt * 2; dt *= 3; }
      const A = ADV_T.tatAt;
      if (!this.fed && End.pt >= A.push) {
        this.fed = true; Snd.yum();
        End.guests.forEach((g, i) => this.feed(g, A.chew - A.push + i * 0.07, ADV_T.taste.len, !i));
        this.feed(this.wheels, A.chew - A.push, ADV_T.taste.len); this.feed(this.mate, A.pan - A.push - 0.05, ADV_T.taste.host, true);
      }
      this.moveCam(End.pt);
    } else {
      End.cam = null;
      if (this.fed && (End.phase === 'thanks' || End.phase === 'free')) for (const g of End.guests) if (g.cake && !this.tasting(g)) this.feed(g, undefined, undefined, true); // sonradan uçan dilimler de
    }
    for (const o of this.eaters) if (this.tasting(o)) this.eatUpdate(o, dt);
  },
  // tadım kamerası: araba ve misafirler → pasta ile ev sahibi → geri
  moveCam(pt) {
    const A = ADV_T.tatAt, C = ADV_T.cam, gum = Story.cake.tops.includes('sakiz'), ez = (a, b) => { const u = clamp((pt - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
    const i = ez(0, A.push) * (1 - ez(A.host, A.back)), j = ez(A.guests, A.pan), g = gum ? C.guestsGum : C.guests, h = gum ? C.hostGum : C.host;
    const cam = End.cam || (End.cam = { x: 640, y: 360, k: 1 });
    cam.x = lerp(640, lerp(g.x, h.x, j), i); cam.y = lerp(360, lerp(g.y, h.y, j), i); cam.k = lerp(1, lerp(g.k, h.k, j), i);
  },
  eatUpdate(o, dt) {
    const e = o.eat, was = e.t, isCar = o === this.wheels; e.t += dt;
    if (was < 0.16 && e.t >= 0.16) { // ham!
      if (o === this.mate) End.hostSliceT = undefined; else if (!isCar) o.cake = false;
      if (e.loud) Snd.crunch();
      if (!isCar) { o.stache = Story.cake.cream; for (let i = 0; i < 4; i++) addP({ x: o.x + rand(-10, 30), y: o.y - 60, vx: rand(-90, 90), vy: rand(-160, -40), g: 700, size: rand(3, 6), life: 0.6, col: '#ffe8a3' }); }
    }
    const T = e.t - e.chew, T0 = was - e.chew; if (T < 0) return;
    const every = s => Math.floor(T / s) !== Math.floor(Math.max(T0, -s) / s);
    if (T0 < 0 && e.loud) {
      for (const k of e.fx) TASTE[k].sound();
      if (e.fx.length) comic(TASTE[e.fx[0]].txt, o === this.mate ? 1175 : End.phase === 'tat' ? 640 : o.x, o === this.mate ? 370 : 400, TOPS[e.fx[0]][0], 58);
    }
    const a = isCar ? carAnchor(car, o.x, o.y, PARTY_CAR.s, 'trail') : null, live = T < e.len - 0.3;
    if (live) for (const k of e.fx) {
      if (k === 'cilek' && every(isCar ? 0.13 : 0.3)) addP({ kind: 'heart', x: a ? a.x + 6 : o.x + rand(-20, 40), y: a ? a.y : o.y - 100, vx: a ? rand(-70, 10) : rand(-25, 25), vy: rand(-130, -70), size: rand(9, 15), life: 1.2, col: pick(['#ff4d79', '#ff8fb8', '#ffffff']) });
      if (k === 'biber' && a && every(0.03)) addP({ x: a.x, y: a.y + rand(-6, 6), vx: rand(-330, -180), vy: rand(-40, 40), size: rand(10, 18), grow: -20, life: 0.4, col: pick(['#ff6a00', '#ffd000', '#ff3b00']) });
      if (k === 'misir' && every(0.42)) for (let i = 0; i < 2; i++) addP({ kind: 'corn', x: o.x + rand(-20, 20), y: o.y - 80, vx: rand(-150, 150), vy: rand(-460, -260), g: 900, size: rand(8, 12), life: 1.1, vr: 5 });
      if (k === 'corap' && every(isCar ? 0.12 : 0.35)) addP({ x: a ? a.x : o.x + rand(10, 50), y: a ? a.y : o.y - rand(20, 90), vx: rand(-60, 20), vy: rand(-70, -30), size: rand(8, 13), grow: 14, life: 0.9, alpha: 0.6, col: '#9ad24a' });
      if (k === 'limon' && !a && every(0.4)) addP({ kind: 'drop', x: o.x + 30, y: o.y - 60, vx: rand(30, 120), vy: rand(-220, -140), g: 800, size: 5, life: 0.6 });
    }
    if (e.fx.includes('sakiz') && T0 < e.len - 0.8 && T >= e.len - 0.8 && e.loud) Snd.fart(0, 0.8); // fııırt
    if (e.fx.includes('sakiz') && T > e.len - 0.8 && every(0.09)) addP({ x: o.x, y: o.y - 60, vx: rand(-90, 90), vy: rand(20, 90), size: rand(6, 11), grow: 12, life: 0.35, col: '#ffffff', alpha: 0.7 });
    if (e.fx.includes('corap') && e.loud && T0 < e.len * 0.55 && T >= e.len * 0.55) Snd.chitter();
  },
  // yiyenin duruşu, kendi biriminde (hep aynı nesne, hemen kullanılır); yemiyorsa null
  pose(o, isCar) {
    if (!this.tasting(o)) return null;
    const e = o.eat, p = this.P, T = e.t - e.chew; p.dx = p.dy = p.rot = 0; p.sx = p.sy = 1; p.mood = '';
    if (T < 0) { const c = Math.sin(e.t * 24) * 0.045 * clamp(e.t / 0.15, 0, 1); p.sy += c; p.sx -= c * 0.6; return p; } // hımm…
    const u = clamp(T / 0.2, 0, 1), k = this.power(e, T) * (u < 1 ? 1 + Math.sin(u * Math.PI) * 0.4 : 1);
    if (isCar) { for (const q of e.fx) TASTE[q].car(p, T, e.len, k); return p; }
    p.sx = p.sy = 1 + 0.2 * k; // önce herkes şişer
    for (const q of e.fx) TASTE[q].pose(p, T, e.len, k, e.n);
    return p;
  },
  power: (e, T) => clamp(T / 0.2, 0, 1) * clamp((e.len - T) / 0.3, 0, 1),
  // duruşu uygula (ctx yiyenin ayağında ve ölçeğinde)
  stand(p) { ctx.translate(p.dx, p.dy); ctx.rotate(p.rot); ctx.scale(p.sx, p.sy); },
  // yüzü: dolu yanaklar, krema bıyığı (partinin sonuna kadar), süsün tadı. F: { head, mouth, eyes, top, skin }
  face(F, o) {
    const [mx, my] = F.mouth, e = o.eat; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (e && e.t < e.chew) { ctx.lineWidth = 3; ctx.strokeStyle = OUT; circ(mx + 12 + Math.sin(e.t * 12) * 6, my + 2, 10 + Math.sin(e.t * 24) * 2, shade(F.skin, 0.12), true); }
    if (o.stache) drawStache(mx, my, o.stache);
    if (!e || e.t < e.chew || !this.tasting(o)) return;
    const T = e.t - e.chew, k = this.power(e, T); if (k > 0.02) for (const q of e.fx) TASTE[q].face(F, T, e.len, k);
  },
  // kristal mumlar üflenince beş küçük havai fişek
  fireworks() {
    for (let i = 0; i < 5; i++) {
      const x = CAKE.x - 36 + i * 18, x1 = CAKE.x + (i - 2) * 62, y1 = 150 + Math.abs(i - 2) * 26, d = 0.08 + i * 0.13;
      End.later.push({ t: d, f: () => { addP({ kind: 'star', x, y: 278, vx: (x1 - x) / 0.35, vy: (y1 - 278) / 0.35, size: 11, life: 0.35, col: CRYSTAL[i], vr: 12 }); Snd.tone(700 + i * 90, 0.3, { vol: 0.07, slide: 2200 }); } });
      End.later.push({ t: d + 0.35, f: () => { Snd.pop(); Snd.tone(1568 + i * 196, 0.5, { type: 'triangle', vol: 0.06 }); addP({ kind: 'ring', x: x1, y: y1, size: 10, grow: 160, life: 0.4, col: CRYSTAL[i] }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i; addP({ kind: 'star', x: x1, y: y1, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, g: 160, drag: 1.5, size: 15, life: 0.9, col: k % 2 ? CRYSTAL[i] : '#ffffff', vr: 6 }); } } });
    }
  },
  partyClick(p) {
    const c = Story.cake, ph = End.phase; if (!this.tatLen || !c) return false;
    if (ph === 'tat') { // ikinci partiden sonra dokunmak tadımı hızlandırır; ilkinde dokunulan zıplar
      if (Macera.n >= 2 && End.pt > ADV_T.tatAt.push) this.fast = true;
      const g = End.guestAt(p); if (g) { End.hop(g); animalSound(g.kind); } else { Snd.bubble(); sparkle(p.x, p.y, 0.5, 5); }
      return true;
    }
    // İkram başlamadan masada oyuncak da yok.
    if (End.playingEvent) return false;
    // tepedeki oyuncak ciyaklar; altındaki pasta gibi mumları da yakar, söndürür
    if (!c.toy && !c.crown || Math.abs(p.x - CAKE.x) > 85 || p.y < (c.toy ? 150 : 215) || p.y > 320) return false;
    c.wob = 1; if (c.toy) Snd.squeak(); else Snd.ding();
    if (ph === 'thanks' || ph === 'free') End.cakeTap();
    return true;
  },
};

// ---- 2: "Pasta Hırsızı Fındık"
const RAC = { fur: '#9aa6bd', dark: '#3a3a4f', light: '#f1f3f8', tail: 'M0 0 C38 6 62 -18 58 -56 C56 -74 34 -76 32 -56 C32 -38 20 -26 -4 -26Z' };
function drawRacTail(t, k = 1) {
  ctx.rotate(Math.sin(t * 5) * 0.2 * k);
  ink(RAC.tail, RAC.fur, null);
  ctx.save(); ctx.clip(paths.get(RAC.tail));
  ink('M14 -34 L22 10 M28 -44 L52 -4 M26 -54 L70 -34 M30 -68 L64 -60', null, RAC.dark, 9); ctx.restore();
  ink(RAC.tail, null, OUT, 5);
}
// bineği: kaykay, lastik ördek ya da freni tutmayan süpürge; ayağının bastığı yüksekliği döndürür
function drawRacRide(kind, t, puff = 0) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = OUT;
  if (kind === 'board') {
    ink('M-58 -20 Q-50 -12 -40 -12 H40 Q50 -12 58 -22', null, OUT, 16); ink('M-58 -20 Q-50 -12 -40 -12 H40 Q50 -12 58 -22', null, '#ff8f3c', 8);
    ctx.lineWidth = 5; circOut(-30, -2, 9, '#ffd23f'); circOut(30, -2, 9, '#ffd23f');
    return -16;
  }
  if (kind === 'duck') {
    ink('M-64 -40 C-70 0 60 8 66 -30 Q74 -52 60 -56 Q46 -40 20 -42 Q-30 -44 -34 -46Z', '#ffd83d', OUT, 5);
    circOut(-56, -62, 24, '#ffd83d'); ink('M-78 -62 Q-98 -62 -96 -52 Q-84 -48 -76 -52Z', '#ff8f3c', OUT, 4); circ(-62, -67, 4.5, OUT);
    ink('M-6 -28 Q18 -14 40 -28', null, '#e0a81c', 5); ctx.lineWidth = 5; circOut(-34, 0, 9, '#5a5a78'); circOut(36, 0, 9, '#5a5a78');
    return -38;
  }
  // süpürge: toz torbası her çarpışta biraz daha şişer
  ctx.save(); ctx.translate(50, -26); ctx.scale(1 + puff, 1 + puff); ctx.lineWidth = 5; ell(16, -10, 24, 21, 0.3, '#ffb84d', true);
  ink('M6 -22 L20 -10 M4 -4 L18 2', null, '#e0902a', 4); ctx.restore();
  ink('M-60 -8 C-60 -48 40 -56 56 -12 Q56 0 40 0 H-46 Q-60 0 -60 -8Z', '#58c8a8', OUT, 5);
  ink('M-58 -20 Q-96 -40 -92 -6', null, OUT, 15); ink('M-58 -20 Q-96 -40 -92 -6', null, '#c9d2e6', 8); box(-112, -9, 34, 10, 4, '#5a5a78', OUT, 4);
  ctx.lineWidth = 4; circOut(20, -22, 11, '#fff');
  ctx.save(); ctx.translate(20, -22); ctx.rotate(Math.sin(t * 30) * 0.5); ink('M0 0 L7 -7', null, '#ff4d5e', 4); ctx.restore();
  return -40;
}
function circOut(x, y, r, fill) { ctx.strokeStyle = OUT; circ(x, y, r, fill, true); }
/* Fındık. (x, y) ayaklarının altı, s ölçek (1: ~110 px), yüzü sola (arabaya) bakar. o:
   ride: 'board'|'duck'|'vac' · arms: 'side'|'up'|'hang'|'grab'|'ears'|'plead'|'cheer'|'wave'|'nose'|'slice'
   eyes: 'normal'|'plead'|'wide'|'shut'|'glasses'|'heart' · mouth: 'grin'|'o'|'sad'|'tongue'|'happy' · legs: 'stand'|'hang'|'tuck'|'walk'
   rot (ayaktan) · roll (göbekten) · flip (-1: sağa bakar) · squash · wear: 'cape'|'stache' · look: gözbebeği kayması
   cake: ellerinin üstünde taşıdığı pasta, cakeRot, cakeOff: [x, y] · bag: ['sack'|'gift', boy] kuyruğunun ucunda · puff: süpürge torbası
   cream: krema bıyığının (ve dilimin) rengi · hat: drawHat numarası */
function drawRaccoon(x, y, s, t, o = {}) {
  const { ride, arms = 'side', eyes = 'normal', mouth = 'grin', legs = 'stand', rot = 0, roll = 0, flip = 1, squash = 0, wear, look = 0, cake, bag, cream, hat } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * flip * (1 + squash * 0.3), s * (1 - squash * 0.3)); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (ride) ctx.translate(0, drawRacRide(ride, t, o.puff));
  if (roll) { ctx.translate(0, -52); ctx.rotate(roll); ctx.translate(0, 52); }
  if (ride === 'vac' && cake) { // pasta hortumun ağzına yapışmış
    const h = () => { ctx.beginPath(); ctx.moveTo(44, 4); ctx.bezierCurveTo(118, -20, 96 + Math.sin(t * 7) * 6, -190, -6, -128); ctx.stroke(); };
    ctx.lineWidth = 21; ctx.strokeStyle = OUT; h(); ctx.lineWidth = 13; ctx.strokeStyle = '#c9d2e6'; h();
    ctx.setLineDash([3, 10]); ctx.lineCap = 'butt'; ctx.strokeStyle = '#8f9cbd'; h(); ctx.setLineDash([]); ctx.lineCap = 'round';
    ink('M-24 -134 L-16 -118 H4 L12 -134Z', '#5a5a78', OUT, 5);
  }
  if (wear === 'cape') { // rüzgârda dalgalanan pelerin
    ctx.beginPath(); ctx.moveTo(-14, -50); ctx.quadraticCurveTo(34, -44, 82, -20 + Math.sin(t * 11) * 9); ctx.quadraticCurveTo(66, -54, 24, -62); ctx.closePath();
    ctx.fillStyle = '#e0355a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke();
  }
  ctx.save(); ctx.translate(28, -24); drawRacTail(t, o.tail);
  if (bag) { ctx.translate(48, -58); ctx.rotate(-Math.sin(t * 5 - 0.6) * 0.45); drawLoot(bag[0], bag[1], t); }
  ctx.restore();
  if (legs === 'hang' || legs === 'tuck' || legs === 'walk') for (const d of [-12, 14]) {
    const k = legs === 'walk' ? Math.sin(t * 13 + d) * 11 : Math.sin(t * 6 + d) * 6, fy = legs === 'tuck' ? 3 : legs === 'walk' ? 2 - Math.max(0, Math.cos(t * 13 + d)) * 9 : 20;
    const fx = legs === 'tuck' ? d * 1.5 - 12 : d + k;
    for (const [w, c] of [[15, OUT], [8, RAC.fur]]) { ctx.beginPath(); ctx.moveTo(d, -6); ctx.lineTo(fx, fy); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); }
    circ(fx - 2, fy + 1, 7, RAC.dark);
  }
  ink('M-26 0 Q-36 -46 -4 -52 Q34 -50 32 0Z', RAC.fur, OUT, 5); ell(-6, -20, 17, 19, 0, RAC.light);
  if (legs === 'stand') ink('M-24 0 h18 M8 0 h18', null, RAC.dark, 10);
  const arm = (d, hx, hy) => { ink(d, null, OUT, 15); ink(d, null, RAC.fur, 8); circ(hx, hy, 6.5, RAC.dark); };
  if (arms === 'side' || arms === 'wave' || arms === 'slice') arm('M-22 -36 L-48 -28', -49, -28);
  // baş
  const sad = eyes === 'plead';
  ctx.save(); ctx.translate(-8, -72); ctx.rotate(Math.sin(t * 4) * 0.05 + (sad ? 0.09 : 0)); ctx.lineWidth = 5; ctx.strokeStyle = OUT;
  for (const d of [-28, 28]) { const ex = sad ? d * 1.2 : d, ey = sad ? -16 : -26; circ(ex, ey, 14, RAC.fur, true); circ(ex, ey, 6, '#ff9ccf'); }
  ink('M-44 4 Q-46 -36 0 -38 Q46 -36 44 4 Q30 28 0 30 Q-30 28 -44 4Z', RAC.fur, OUT, 5);
  ink('M-42 2 Q-34 -18 -10 -12 L0 -6 L10 -12 Q34 -18 42 2 Q26 16 8 6 L0 2 L-8 6 Q-26 16 -42 2Z', RAC.dark, null);
  ell(-6, 14, 18, 12, 0, RAC.light);
  if (eyes === 'shut') ink('M-30 -10 l14 7 l-14 7 M28 -10 l-14 7 l14 7', null, '#fff', 5);
  else if (eyes === 'glasses') { ink('M-38 -12 H-6 Q-6 8 -22 8 Q-38 8 -38 -12Z M4 -12 H36 Q36 8 20 8 Q4 8 4 -12Z M-8 -10 H6', '#ff5fa8', OUT, 4); ink('M-32 -7 l8 0 M10 -7 l8 0', null, '#fff', 4); }
  else if (eyes === 'heart') for (const d of [-21, 17]) { heartPath(d, -3, 11 + Math.sin(t * 9) * 1.5); ctx.fillStyle = '#ff4d79'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  else if (eyes === 'normal' && (t * 0.41) % 1 < 0.045) ink('M-29 -2 Q-21 4 -13 -2 M9 -2 Q17 4 25 -2', null, '#fff', 4); // göz kırpar
  else for (const d of [-21, 17]) {
    const wide = eyes === 'wide', px = d - (wide ? 0 : 3) + look * (wide ? 6 : 3);
    circ(d, -3, sad ? 14 : wide ? 12.5 : 9.5, '#fff'); circ(px, -2, sad ? 10.5 : wide ? 4.5 : 5, OUT); circ(px - 2, sad ? -6 : -4, sad ? 4.2 : 1.8, '#fff');
    if (sad) { circ(px + 4, 3, 2.2, '#fff'); ctx.lineWidth = 4; ctx.strokeStyle = '#8fdcff'; ctx.beginPath(); ctx.moveTo(d - 9, 10); ctx.quadraticCurveTo(d, 16 + Math.sin(t * 5), d + 9, 10); ctx.stroke(); }
  }
  ell(-10, 9, 7, 5, 0, OUT); circ(-32, 12, 6, '#ff9ccfaa'); circ(28, 12, 6, '#ff9ccfaa');
  if (mouth === 'grin') { ink('M-20 17 Q-8 27 6 17', null, OUT, 4); box(-10, 20, 7, 7, 2, '#fff', OUT, 2); }
  else if (mouth === 'o') { ctx.lineWidth = 4; ctx.strokeStyle = OUT; ell(-7, 20, 6, 8, 0, '#7a2540', true); }
  else if (mouth === 'sad') ink('M-15 22 q4 -5 8 0 t8 0', null, OUT, 4);
  else if (mouth === 'tongue') { ink('M-20 16 Q-8 30 6 16Z', '#7a2540', OUT, 4); ctx.save(); ctx.translate(-7, 20); ctx.rotate(Math.sin(t * 17) * 0.2); ink('M-7 0 Q-9 18 0 18 Q8 18 6 0Z', '#ff8fb5', OUT, 3.5); ctx.restore(); }
  else ink('M-21 15 Q-8 34 8 15Z', '#7a2540', OUT, 4);
  if (wear === 'stache') ink('M-7 14 q-12 -7 -22 4 q-9 6 -14 -3 q2 18 20 13 q10 -3 16 -9 q8 8 18 8 q16 0 17 -15 q-6 8 -13 3 q-12 -9 -22 -1Z', '#6b4026', OUT, 3.5);
  if (cream && arms !== 'slice') ink('M-8 13 C-12 7 -21 8 -23 14 C-25 18 -30 18 -30 12 C-34 21 -23 25 -16 20 C-13 22 -10 21 -8 18 C-6 21 -3 22 0 20 C7 25 18 21 14 12 C14 18 9 18 7 14 C5 8 -4 7 -8 13Z', cream, OUT, 3);
  if (hat) { ctx.translate(0, -34); ctx.scale(0.6, 0.6); ctx.rotate(0.08); drawHat(hat, t); }
  ctx.restore();
  if (cake) { const f = o.cakeOff || [0, 0]; ctx.save(); ctx.translate(-7 + f[0], -(ride === 'vac' ? 132 : 112) + f[1]); ctx.rotate(o.cakeRot || 0); drawCakeMini(0, 0, 1.08, t, cake); ctx.restore(); ctx.lineJoin = ctx.lineCap = 'round'; }
  if (arms === 'up') { arm('M-24 -40 Q-66 -62 -48 -110', -48, -112); arm('M26 -40 Q56 -62 34 -110', 34, -112); }
  else if (arms === 'hang') { arm('M-24 -40 Q-68 -62 -30 -118', -30, -121); arm('M26 -40 Q58 -62 18 -118', 18, -121); }
  else if (arms === 'grab') { arm('M-20 -40 L-34 -118', -34, -121); arm('M20 -40 L74 -62', 75, -62); }
  else if (arms === 'ears') { arm('M-22 -34 Q-62 -44 -46 -90', -46, -93); arm('M22 -34 Q58 -44 30 -92', 29, -95); }
  else if (arms === 'plead') { arm('M-24 -34 L-12 -24', -12, -24); arm('M22 -34 L2 -24', 0, -24); }
  else if (arms === 'cheer') { arm('M-22 -38 L-56 -66', -57, -67); arm('M22 -38 L52 -70', 53, -71); }
  else if (arms === 'nose') { arm('M-22 -36 Q-50 -40 -22 -60', -20, -62); arm('M20 -38 L48 -58', 49, -59); }
  else if (arms === 'wave') { ctx.save(); ctx.translate(20, -40); ctx.rotate(Math.sin(t * 14) * 0.4); arm('M0 0 L26 -44', 27, -46); ctx.restore(); }
  else if (arms === 'slice') { // elinde pasta dilimi, ağzına götürür
    ctx.save(); ctx.translate(-50, -34 - Math.max(0, Math.sin(t * 7)) * 5); ink('M18 -20 L-16 -11 V8 L18 2Z', '#ffe8a3', OUT, 4); ink('M18 -20 L-16 -11', null, cream || '#ff8fc0', 7); circ(0, -20, 5, '#ff3b5c'); ctx.restore();
  }
  ctx.restore();
}
/* Çuvalından, kürkünden dökülenler. (0, 0) ortası (çuvalda ve pakette ağzı, asılı dursun) · sack çuval · gift paket · spoon kaşık · sock çorap · pants puanlı don · fish kılçık */
function drawLoot(kind, s, t) {
  ctx.save(); ctx.scale(s, s); ctx.lineJoin = ctx.lineCap = 'round';
  if (kind === 'sack') { ctx.translate(0, 58); ink('M-34 0 Q-46 -50 -16 -58 L-30 -78 L-6 -70 L4 -84 L14 -68 L34 -74 L18 -56 Q48 -46 36 0Z', '#c98f55', OUT, 6); ink('M-18 -57 Q0 -50 20 -57', null, '#8a5a2c', 7); ctx.save(); ctx.rotate(-0.1); box(-16, -40, 20, 18, 3, '#ff6b81', OUT, 3); ctx.restore(); }
  else if (kind === 'gift') drawParcel(0, 62, 1, 0, '#b46bff');
  else if (kind === 'spoon') { ink('M0 -2 V34', null, OUT, 13); ink('M0 -2 V34', null, '#dfe6f2', 6); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ell(0, -20, 13, 18, 0, '#dfe6f2', true); ell(-3, -23, 5, 9, 0.2, '#fff'); }
  else if (kind === 'sock') { ink('M-12 -30 H12 V4 L26 16 Q32 32 14 32 L-4 24 Q-12 18 -12 6Z', '#8fe0ff', OUT, 5); ink('M-9 -12 H9 M-9 2 H9 M4 16 L12 28', null, '#ff5fa8', 6); box(-15, -36, 30, 11, 4, '#fff', OUT, 4); }
  else if (kind === 'pants') { ink('M-32 -22 H32 L36 24 H8 L0 4 L-8 24 H-36Z', '#fff', OUT, 5); for (const [a, b] of [[-20, -4], [-2, -12], [18, -4], [-24, 14], [24, 14]]) circ(a, b, 5, '#ff4d79'); }
  else if (kind === 'fish') { ink('M-20 0 H26 M-6 -12 V12 M6 -12 V12 M17 -9 V9 M26 0 L38 -12 M26 0 L38 12', null, OUT, 11); ink('M-20 0 H26 M-6 -12 V12 M6 -12 V12 M17 -9 V9 M26 0 L38 -12 M26 0 L38 12', null, '#fff', 5); ink('M-16 -15 Q-44 -14 -46 2 Q-40 16 -16 14Z', '#fff', OUT, 4); circ(-30, -2, 4, OUT); }
  ctx.restore();
}
// kurdeleli paket: tabanı (x, y); lid 0…1 kapağı kalkar, null: kapaksız
function drawParcel(x, y, s, lid = 0, col = '#3a9be8') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round';
  box(-34, -52, 68, 52, 7, fade(-52, 0, shade(col, 0.35), col), OUT, 5); box(-7, -52, 14, 52, 2, '#ffe14d', OUT, 3);
  if (lid !== null) { ctx.translate(0, -48 - lid * 26); ctx.rotate(lid * 0.35); drawLid(col); }
  ctx.restore();
}
function drawLid(col) { box(-40, -16, 80, 18, 6, shade(col, 0.5), OUT, 5); ink('M0 -16 C-40 -52 -44 -12 0 -16 C40 -52 44 -12 0 -16Z', '#ffe14d', OUT, 5); }
// yukarıdan sarkan uzun kuyruk: ucu kıvrık (0, 0 üst kenar)
function drawLongTail(t) {
  const d = 'M0 -190 V-10 C40 60 -50 90 -6 150 C20 180 50 150 24 130';
  ctx.lineCap = 'round'; ink(d, null, OUT, 34); ink(d, null, RAC.fur, 24); ctx.setLineDash([16, 20]); ctx.lineCap = 'butt'; ink(d, null, RAC.dark, 24); ctx.setLineDash([]);
}
// süpürgenin hortumu: (x0, y0) süpürge, (x1, y1) ağzı; gulp 0…1 içinden geçen lokma
function drawHose(x0, y0, x1, y1, t, gulp) {
  const cx = x0 - 60, cy = y0 - 160, dx = x1 + 90 + Math.sin(t * 9) * 14, dy = y1 + 190, ey = y1 + 44;
  const h = () => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(cx, cy, dx, dy, x1, ey); ctx.stroke(); };
  ctx.lineCap = 'round'; ctx.lineWidth = 26; ctx.strokeStyle = OUT; h(); ctx.lineWidth = 17; ctx.strokeStyle = '#c9d2e6'; h();
  ctx.setLineDash([4, 12]); ctx.lineCap = 'butt'; ctx.strokeStyle = '#8f9cbd'; h(); ctx.setLineDash([]);
  if (gulp > 0 && gulp < 1) {
    const u = 1 - gulp, v = gulp, at = (a, b, c, d) => v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
    ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(at(x0, cx, dx, x1), at(y0, cy, dy, ey), 25, '#c9d2e6', true);
  }
  ctx.save(); ctx.translate(x1, y1); ctx.lineJoin = 'round'; ink('M-24 50 L-40 18 H40 L24 50Z', '#5a5a78', OUT, 5);
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const u = (t * 1.6 + i / 5) % 1; ctx.strokeStyle = `rgba(255,255,255,${1 - u})`; ctx.beginPath(); ctx.moveTo(-60 + i * 30, -34 + u * 30); ctx.lineTo(-60 + i * 30 + (2 - i) * 5, -18 + u * 30); ctx.stroke(); }
  ctx.restore();
}
// pati izi: 0 boş, 1 dolu, 2 yolda
function drawPaw(x, y, s, on) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round';
  if (!on) circ(0, -2, 24, '#ffffffb0');
  const c = on === 2 ? '#ff9a1f' : on ? '#ffd23f' : '#ffffff88', st = on === 2 ? '#fff' : OUT, lw = on === 2 ? 5 : 4;
  ctx.lineWidth = lw; ctx.strokeStyle = st;
  for (const [a, b] of [[-15, -10], [-5, -18], [6, -18], [16, -10]]) ell(a, b, 5.5, 7, a * 0.02, c, true);
  ink('M-13 6 C-14 -8 14 -8 13 6 C12 16 -12 16 -13 6Z', c, st, lw); ctx.restore();
}
// Fındık'ın ağırlığıyla `at` hizasında sarkan ilerleme çubuğu
function drawSagBar(p, sag, at) {
  const line = (lw, c, a, b, dy = 0) => {
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) { const x = BAR.x + BAR.w * (a + (b - a) * i / 32); ctx.lineTo(x, BAR.y + 11 + dy + sag * Math.max(0, 1 - ((x - at) / 260) ** 2)); }
    ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke();
  };
  ctx.lineCap = ctx.lineJoin = 'round';
  line(32, OUT, 0.02, 0.98); line(24, '#fffcef', 0.02, 0.98); line(18, '#c3d6e8', 0.02, 0.98);
  line(18, '#58d66f', 0.02, Math.max(0.025, p - 0.02)); line(4, '#d7ff72', 0.02, Math.max(0.025, p - 0.02), -4);
}
function drawBush(x, y, t) {
  const B = [[-44, -22, 30], [44, -22, 30], [-16, -40, 36], [22, -42, 34], [0, -18, 40]];
  ell(x, y + 2, 70, 10, 0, 'rgba(0,0,0,0.18)'); ctx.lineWidth = 9; ctx.strokeStyle = OUT;
  for (const [a, b, c] of B) circ(x + a, y + b, c, null, true);
  const th = THEMES[Drive.theme] || THEMES.gunduz, g = fade(y - 80, y, ...th.leaf); for (const [a, b, c] of B) circ(x + a, y + b, c, g); // o günün ağaçlarının rengi
  if (th === THEMES.kar) for (const [a, b, c] of B.slice(0, 4)) ell(x + a, y + b - c * 0.62, c * 0.72, c * 0.36, 0, '#fff');
  else for (const [a, b] of [[-40, -30], [-8, -52], [30, -40], [8, -16], [48, -14]]) { circ(x + a, y + b, 6, '#ff6b81'); circ(x + a - 2, y + b - 2, 2, '#fff'); }
}
// neden aldı? ilk seferinde adını da söyler (0), sonra sırayla
const REASONS = {
  0: { say: 'Ben Fındık! Partiye geleyim mi?', sayEvent: 'Ben Fındık! Ben de geleyim mi?' },
  1: { say: 'Ben de partiye gelmek istiyorum!', sayEvent: 'Ben de gelmek istiyorum!' },
  2: { say: 'Süs ekledim!' }, // pastada kocaman bir oyuncak
  3: { say: 'Bir lokma yedim!' }, // pastadan bir ısırık eksik
};
const RAC_X = 955, RAC_Y = 575; // partide masanın yanındaki yeri
const HIDES = { jar: { x: 130, y: 170 }, box: { x: RAC_X, y: 540 }, bush: { x: 395, y: 430 } }; // saklambaçta dokunma yerleri
/* Bölümler (phase): theft → chase → caught → float (A) · theft → flee → cave → back → float (C; mağarada Cave çizer).
   Kovalamacada (mode): cruise önde sürer · slide arabaya doğru kayar · hop şerit değiştirir · spring çarpınca öne fırlar ·
   duck arabanın üstünden atlar · trip kuyruğuna basıp yuvarlanır (yardım).
   x, y: yerdeki izdüşümü · z: yerden yükseklik · lane: gittiği şerit. Çizim için her karede `o` (drawRaccoon seçenekleri) yazılır. */
const Raccoon = {
  on: false, dead: false, phase: '', items: [], pty: null,
  start(c) {
    const opening = c.mid && Story.cakeAt !== 'build' ? 1 : c.opening || 1;
    Object.assign(this, { c, opening, t: 0, pt: 0, phase: 'theft', did: {}, items: [], o: {}, x: 0, y: LANES[1], z: 0, layer: '', rot: 0, sq: 0,
      steered: false, vac: opening === 4 && !c.twist, ride: opening === 4 && !c.twist ? 'vac' : Math.random() < 0.5 ? 'board' : 'duck', wear: pick([null, null, 'stache', 'cape']),
      need: c.race === 1 ? ADV_T.chase.bumpsFirst : ADV_T.chase.bumps, bumps: 0, own: 0, ownT: 99, spoons: 0,
      wob: 0, waveT: 0, giggleT: 0, earsT: 0, raspT: 0, tongueT: 0, pawPop: 0, fearT: 0, loopT: 0, sag: 0, sagV: 0, sagX: 700, hang: false, cloudT: 9, fx: null, box: null,
      why: 0, balloon: 0, rideIn: null, mode: '', next: -1, ring: null, stray: 0, was: Drive.lane }); // stray: son hoplamasından beri ondan uzağa kaç basış
    this.lane = this.freeLane(true); this.y = LANES[this.lane]; this.dep = this.y;
    this.barX = clamp(BAR.x + BAR.w * Drive.barP + 110, 600, 740);
    Music.play('sinsi'); Snd.chitter();
    if (c.mid && opening === 2) Story.cakeAt = 'gone'; // pasta artık yönetmenin değil, havada kapılacak
    if (this.vac) this.wear = 'cape';
  },
  stop() { this.on = false; this.phase = ''; this.items = []; if (Story.capV) Story.capV = 0; },
  once(k, t) { if (this.did[k] || this.t < t) return false; this.did[k] = true; return true; },
  say(k) {
    const v = Drive.voice, top = Drive.tower[Drive.tower.length - 1], who = top ? top.kind : undefined;
    // “Geri geldim!” de tanışmayla aynı öncelikte. Yalnız hâlâ söylenen “Ben …!” kesilmez.
    const now = v.cur < 3 || !v.busy() || !ANIMALS.some(kind => FRIENDS[kind].sayHi === v.it?.line);
    if (k === 'yakala') v.say('Pastamız! Yakala onu!', 2, { ttl: 3, who, now, ok: () => this.on });
    else if (k === 'hirsiz') v.say('Hırsız! Yakala onu!', 2, { ttl: 3, who, now, ok: () => this.on });
    else if (k === 'eyvah') v.say('Eyvah!', 1, { ttl: 1, who: 'findik', ok: () => this.phase === 'chase' });
    else if (k === 'hihi') v.say('Hi hi!', 1, { ttl: 1, who: 'findik', ok: () => this.on });
    else if (k === 'kurtar') v.say('Kurtardın beni!', 2, { ttl: 4, who: 'findik' });
    else if (k === 'getirdim') v.say('Sana getirdim!', 2, { ttl: 4, who: 'findik' });
    else if (k === 'sussuz') v.say('Bunun süsü yok ki!', 2, { ttl: 4, who: 'findik' });
    else {
      const r = REASONS[k];
      v.say(Drive.party.event === BIRTHDAY ? r.say : r.sayEvent || r.say, 2, { ttl: 4, who: 'findik' });
    }
  },
  // arabanın gitmediği şeritlerden biri (near: önce arabaya komşu olan, küçükler için)
  freeLane(near, not = -1) {
    const l = [0, 1, 2].filter(k => k !== Drive.lane && k !== not), n = near ? l.filter(k => Math.abs(k - Drive.lane) === 1) : [];
    return pick(n.length ? n : l);
  },
  k() { return laneScale(this.y) * 1.35; },
  get gas() { return Drive.wheeOn || Drive.pedalT > 0; },
  // çocuğa yol gösterilsin mi: 0 hep · 1 iki saniye çarpamayınca · 2 yalnızca patiler
  get teach() { return this.phase === 'chase' && (Macera.chase === 0 || (Macera.chase === 1 && this.since > ADV_T.chase.teach)); },

  update(dt) {
    this.t += dt; this.pt += dt; this.ownT += dt;
    for (const k of ['wob', 'waveT', 'giggleT', 'earsT', 'raspT', 'tongueT', 'pawPop', 'fearT', 'loopT']) this[k] = Math.max(0, this[k] - dt);
    this.cloudT += dt; this.sq *= Math.pow(0.004, dt);
    this.sagV += (((this.hang ? 34 : 0) - this.sag) * 260 - this.sagV * 9) * dt; this.sag += this.sagV * dt;
    this.moveItems(dt);
    if (this.phase) this[this.phase](dt);
    if (Story.cakeAt === 'gone') Story.target({ x: CAKE_HUD.x, y: 90, r: 55, f: () => { this.pawPop = 0.4; Snd.squeak(); } }); // boş yerine dokununca patiler zıplar
  },
  // ürkütülünce (📯, dokunma) sallanır; kürkünden kaşık düşer
  startle() {
    this.wob = 0.5; Snd.squeak();
    if (this.spoons >= ADV_T.theftSpoons || !this.layer) return;
    this.spoons++; this.drop('spoon', this.x, this.sy() - 60, 40); Drive.addStar(this.x, this.sy() - 60, 1);
  },
  sy() { return this.y - this.z; },

  // ---- hırsızlık (2.4 sn): dört açılış ve hediye şakası; ortak son: yola atlar, bineği altına yuvarlanır, dil çıkarır
  theft(dt) {
    const T = ADV_T.theft;
    this.y += (LANES[this.lane] - this.y) * Math.min(1, dt * 10);
    if (this.t < 2 && this.lane === Drive.lane) this.lane = this.freeLane(true); // konana kadar arabanın şeridinden kaçar
    this.o = { arms: 'side', mouth: 'grin' }; this.rot = 0; this.hang = false; this.fx = null; this.dep = this.y;
    if (this.c.twist) this.creep(); else this['open' + this.opening](dt);
    if (this.layer) {
      Story.target({ x: this.x, y: this.sy() - 45, r: 85, f: () => this.startle() });
      if (this.waveT > 0) this.o.arms = this.o.cake || this.o.legs === 'hang' ? this.o.arms : 'wave';
    }
    if (this.wob > 0) { this.rot += Math.sin(this.wob * 40) * 0.25 * this.wob; this.o.eyes = 'wide'; }
    Story.beat(0.2 * this.t / T, 1);
    if (this.t < T) return;
    this.layer = 'road'; this.pt = 0; this.z = 0; this.box = null;
    if (this.c.ep === 'C') { this.phase = 'flee'; this.v = 0; Story.done(this); return; }
    Object.assign(this, { phase: 'chase', mode: 'cruise', mt: 0, dw: 0, since: 0, ct: 0, laneT: 0, ducked: false, stray: 0 });
  },
  steal(txt, x, y) {
    if (Story.cakeAt !== 'gone') Story.cakeAt = 'gone';
    Snd.hop(); comic(txt, x, y, '#ffd93b', 60);
    for (const r of Drive.tower) r.mem.rakun = true; // o an kulede olanlar partide anlatır
    this.say('yakala');
  },
  // yola atlayış: [t0, t1] arasında (x0, y0)'dan 760'a; sonra 720'ye kayar
  leapDown(t0, t1, x0, y0, up) {
    const u = clamp((this.t - t0) / (t1 - t0), 0, 1), gy = this.y;
    this.x = u < 1 ? lerp(x0, 760, u) : lerp(760, ADV_T.chase.x, easeOut(clamp((this.t - t1) / 0.3, 0, 1)));
    this.z = u < 1 ? gy - (lerp(y0, gy, u * u) - Math.sin(u * Math.PI) * up) : 0;
    this.layer = u < 1 ? 'hud' : 'road'; this.o.arms = 'up'; this.o.cake = Story.cake;
    if (u < 1) { this.o.legs = 'hang'; this.rot = Math.sin(u * Math.PI) * -0.25; this.o.eyes = 'wide'; this.o.mouth = 'happy'; } else { this.o.ride = this.ride; this.o.wear = this.wear; this.o.mouth = 'tongue'; this.o.bag = ['sack', 0.42 * clamp((this.t - t1) / 0.2, 0, 1)]; }
    this.rideIn = u < 1 ? clamp((this.t - t0) / (t1 - t0), 0, 1) : null;
    if (u >= 1 && !this.did.land) { this.did.land = true; this.sq = 0.9; Snd.thud(); this.dust(8); Snd.raspberry(); }
  },
  dust(n) { for (let i = 0; i < n; i++) addP({ x: this.x + rand(-45, 45), y: this.y, vx: rand(-200, 60), vy: rand(-110, -20), size: rand(6, 11), grow: 20, life: 0.45, col: 'rgba(230,220,200,0.9)' }); },
  // 1: yukarıdan kuyruk sarkar, çubuğa tutunup tırmanır, pastayı kapar
  open1() {
    const A = ADV_T.theftAt, t = this.t, bar = x => 150 + this.sag * Math.max(0, 1 - ((x - this.sagX) / 260) ** 2);
    if (t < A.climb + 0.15) this.fx = { tail: this.barX, k: t < A.climb ? easeOut(clamp(t / 0.35, 0, 1)) : 1 - (t - A.climb) / 0.15 };
    if (t < A.climb) { this.layer = ''; return; }
    if (t >= A.jump) { this.leapDown(A.jump, A.tongue, 900, 205, 40); return; }
    this.layer = 'hud'; this.o.legs = 'hang';
    const v = clamp((t - A.climb - 0.18) / (A.grab - 0.18 - A.climb - 0.12), 0, 1) * 4, u = (Math.floor(v) + easeOut(v % 1)) / 4; // dört kulaçta
    this.x = this.sagX = lerp(this.barX, 896, Math.min(1, u)); this.hang = t > A.climb + 0.14 && t < A.grab;
    if (this.hang && this.once('hold', 0)) { Snd.boing(); this.sagV = 420; }
    for (let i = 1; i < 4; i++) if (v >= i && this.once('kulac' + i, 0)) { Snd.squeak(); this.sagV += 120; }
    const fall = clamp((t - A.climb) / 0.14, 0, 1);
    this.z = this.y - lerp(-20, bar(this.x), fall * fall);
    this.rot = Math.sin((v % 1) * Math.PI) * (Math.floor(v) % 2 ? 0.16 : -0.1); this.o.arms = 'hang'; this.o.look = 1;
    if (t > A.grab - 0.15) { this.o.arms = 'grab'; this.o.eyes = 'wide'; this.o.look = 2; this.rot = 0.12; }
    if (this.once('grab', A.grab)) this.steal('HOP!', 1070, 230);
    if (t >= A.grab) { // havada bir an asılı kalır, sonra düşer
      const g = (t - A.grab) / (A.jump - A.grab);
      Object.assign(this.o, { arms: 'up', cake: Story.cake, mouth: 'happy', eyes: g > 0.55 ? 'wide' : 'normal', cakeOff: [(1 - clamp(g * 4, 0, 1)) * 100, (1 - clamp(g * 4, 0, 1)) * -10] });
      this.x = 900; this.z = this.y - 205 + Math.sin(g * Math.PI) * 14; this.rot = Math.sin(t * 30) * 0.03;
    }
  },
  // 2: süslenen pasta göstergeye uçarken kuyruk onu havada kapar
  open2() {
    const A = ADV_T.theftMid, t = this.t;
    if (t < A.up) {
      const u = easeOut(clamp(t / A.grab, 0, 1)), v = clamp((t - A.grab) / (A.up - A.grab), 0, 1), up = v * v;
      this.layer = '';
      const x = lerp(640, 845, u), y = lerp(400, 250, u) - Math.sin(u * Math.PI) * 60 - up * 420, k = lerp(1.35, 0.42, u);
      this.fx = { tail: 818, k: easeOut(clamp((t - 0.05) / (A.grab - 0.05), 0, 1)) * (1 - up * 1.3), cake: [x, y, k, Math.sin(t * 9) * 0.12 * u] };
      if (this.once('grab', A.grab)) this.steal('HOP!', 980, 280);
      return;
    }
    if (t < A.jump) { // baş aşağı bakar: "Hi hi!"
      const u = (t - A.up) / (A.jump - A.up), k = Math.sin(clamp(u, 0, 1) * Math.PI);
      if (this.once('peek', A.up)) { Snd.chitter(); Snd.squeak(); }
      this.layer = 'hud'; this.x = 830; this.z = this.y + 118 - Math.min(1, k * 1.6) * 118; this.rot = Math.PI + Math.sin(t * 8) * 0.08; this.o.legs = 'hang'; this.o.arms = 'cheer'; this.o.mouth = 'happy';
      return;
    }
    this.leapDown(A.jump, A.tongue, 830, -40, 0);
  },
  // 3: yanlış hediye: kutu göstergeye zıplar, pastayı yutar; içinden Fındık fırlar
  open3() {
    const A = ADV_T.theftBox, t = this.t, b = this.box || (this.box = { x: 1340, y: 0, lid: 0, rot: 0, s: 1 });
    this.layer = 'box'; b.s = this.k() * 1.15; b.lid = 0; b.rot = Math.sin(t * 16) * 0.08;
    if (t < A.leap) {
      const u = t / A.leap; b.x = lerp(1340, 780, easeOut(u)); b.y = this.y - Math.abs(Math.sin(u * TAU * 1.5)) * 50;
      for (let i = 1; i < 3; i++) if (u > i / 3 && this.once('zip' + i, 0)) Snd.boing();
    } else if (t < A.fall) {
      const u = clamp((t - A.leap) / (A.grab - 0.15 - A.leap), 0, 1), e = easeOut(u); b.hud = true;
      if (this.once('up', A.leap)) Snd.whee();
      b.x = lerp(780, CAKE_HUD.x, e); b.y = lerp(this.y, CAKE_HUD.y + 44, e); b.s = lerp(b.s, 1.25, e); b.rot = (1 - u) * -0.5;
      b.lid = u >= 0.8 && t < A.grab ? 1 : 0; b.sw = 1 - clamp((t - A.grab) / 0.1, 0, 1);
      if (this.once('grab', A.grab)) { this.steal('HAP!', 1070, 250); Snd.crunch(); b.gulp = 1; }
    } else if (t < A.burst) {
      const u = clamp((t - A.fall) / 0.4, 0, 1), sh = t > A.fall + 0.4 ? 1 : 0;
      b.hud = u < 1; b.x = lerp(CAKE_HUD.x, 760, u); b.y = lerp(CAKE_HUD.y + 44, this.y, u * u) - Math.sin(u * Math.PI) * 30; b.rot = sh ? Math.sin(t * 60) * 0.14 : -u * TAU;
      if (sh && this.once('boxland', 0)) { Snd.thud(); this.x = b.x; this.dust(8); }
    } else {
      this.box = null; this.leapDown(-1, 0, 0, 0, 0);
      const u = clamp((t - A.burst) / 0.3, 0, 1); this.x = 760 - u * 40; this.z = Math.sin(u * Math.PI) * 70;
      if (this.once('burst', 0)) { Snd.poof(); poof(this.x, this.y - 40, 1.2); confetti(14, 700, 820, this.y - 150); this.sq = -0.8; this.drop('lid', this.x, this.y - 90, 120); }
      return;
    }
    this.x = b.x; this.z = this.y - b.y;
  },
  // 4: freni tutmayan elektrikli süpürge pastayı hortumuyla çeker
  open4() {
    const A = ADV_T.theftVac, t = this.t;
    this.layer = 'road'; this.o = { ride: 'vac', arms: 'cheer', eyes: 'wide', mouth: 'o', wear: 'cape' };
    this.x = t < A.hose ? lerp(-140, 560, easeOut(t / A.hose)) : 560 + (720 - 560) * easeOut(clamp((t - A.flup) / 0.6, 0, 1)) + Math.sin(t * 9) * 10;
    this.rot = Math.sin(t * 23) * 0.09; this.z = Math.abs(Math.sin(t * 19)) * 5;
    if (t < A.hose && Math.random() < 0.7) this.dust(1);
    if (this.once('viz', 0)) { Snd.skid(); Snd.whoosh(); comic('FRENİM YOK!', 620, 250, '#ff8f3c', 66); }
    const hx = this.x + 50 * this.k(), hy = this.y - this.z - 30;
    if (t >= A.hose && t < A.flup + 0.2) {
      const u = easeOut(clamp((t - A.hose) / (A.suck - A.hose), 0, 1)), back = clamp((t - A.flup) / 0.2, 0, 1);
      this.fx = { hose: [hx, hy, lerp(lerp(hx + 80, CAKE_HUD.x, u), this.x, back), lerp(lerp(hy - 160, CAKE_HUD.y + 4, u), this.y - 190, back)], gulp: (t - A.grab) / (A.flup - A.grab) };
      if (this.once('blow', A.hose)) Snd.noise(1, { freq: 700, slide: 2200, ftype: 'bandpass', vol: 0.3, attack: 0.3 });
    }
    if (t >= A.suck && t < A.grab) { // pasta titrer, uzar, ağza yapışır
      const u = (t - A.suck) / (A.grab - A.suck); Story.cakeAt = 'gone';
      this.fx.pull = [CAKE_HUD.x + Math.sin(t * 70) * 4, CAKE_HUD.y + u * u * 40, 1 - u * u * 0.75, 1 + Math.sin(u * Math.PI) * 0.5 - u * 0.5];
    }
    if (this.once('grab', A.grab)) this.steal('FLUP!', 1060, 240);
    if (t >= A.flup) { this.o.cake = Story.cake; if (this.once('flup', 0)) { Snd.pop(); Snd.boing(); this.sq = -0.8; sparkle(this.x, this.y - 170, 0.7, 8); } }
  },
  // hediye şakası: arkasına sakladığı paketle parmak ucunda geçer; hiçbir şey çalınmaz ama herkes "Hırsız!" der
  creep() {
    const t = this.t, A = ADV_T.theftAt; this.o.bag = ['gift', 0.62]; this.layer = 'road';
    if (t < A.grab) {
      const n = Math.floor(t * 3.6), f = t * 3.6 - n, w = (n + f * f * (3 - 2 * f)) / (A.grab * 3.6);
      this.x = lerp(1330, 850, Math.min(1, w)); this.z = Math.sin(f * Math.PI) * 12; this.o.legs = 'walk'; this.o.look = Math.sin(t * 6); this.rot = 0.06;
      for (let i = 1; i < 5; i++) if (n >= i && this.once('adim' + i, 0)) Snd.tone(i % 2 ? 330 : 392, 0.09, { type: 'triangle', vol: 0.14 });
      return;
    }
    if (this.once('grab', A.grab)) {
      this.say('hirsiz'); Snd.squeak();
      comic('HIRSIZ!', 480, 200, '#ff6b81', 66);
    }
    const u = clamp((t - A.grab) / (A.tongue - 0.25 - A.grab), 0, 1);
    this.x = lerp(850, ADV_T.chase.x, clamp((t - A.jump) / 0.8, 0, 1)); this.z = Math.sin(u * Math.PI) * 95; this.o.eyes = 'wide'; this.o.mouth = 'o'; this.o.arms = 'cheer';
    this.rideIn = u < 1 ? u : null; if (u < 1) this.o.legs = 'hang';
    else { this.o.ride = this.ride; this.o.wear = this.wear; if (this.once('land', 0)) { this.sq = 0.9; Snd.thud(); this.dust(8); } }
  },

  // ---- kovalamaca
  chase(dt) {
    const C = ADV_T.chase, car = Drive.lane, first = this.c.race === 1, lv = Macera.chase;
    this.ct += dt; this.since += dt; this.mt += dt; this.laneT += dt; this.z = 0; this.rot = 0; this.dep = this.y;
    this.o = { ride: this.ride, wear: this.wear, arms: this.vac ? 'cheer' : this.c.twist ? 'side' : 'up', cake: this.c.twist ? null : Story.cake, puff: this.vac ? this.bumps * 0.28 : 0, cakeRot: Math.sin(this.t * 4) * 0.07, eyes: this.vac ? 'wide' : 'normal', mouth: this.vac ? 'o' : lv < 2 && (this.t * 0.5) % 2 < 1 ? 'tongue' : 'grin' };
    if (!this.vac) this.o.bag = this.c.twist ? ['gift', 0.62 + this.bumps * 0.06] : ['sack', 0.42 + this.bumps * 0.09];
    if (this.vac) { this.rot = Math.sin(this.t * 13) * 0.05; if (Math.random() < 0.25) this.dust(1); }
    this[this.mode](dt, C, car, first, lv);
    if (this.phase !== 'chase') return;
    if (this.fearT > 0) { this.o.eyes = 'wide'; this.o.mouth = 'o'; }
    if (this.tongueT > 0) { this.o.mouth = 'tongue'; if (Math.random() < 0.5) addP({ kind: 'drop', x: this.x - 20, y: this.y - 80 * this.k(), vx: rand(-260, -80), vy: rand(-60, 60), g: 500, size: rand(3, 5), life: 0.5 }); }
    if (this.earsT > 0 && this.mode === 'cruise') { this.o.eyes = 'shut'; this.o.mouth = 'o'; if (this.o.cake) this.o.cakeOff = [0, -8]; if (!this.vac || this.o.cake) this.o.arms = 'ears'; }
    if (this.wob > 0) this.rot += Math.sin(this.wob * 40) * 0.3 * this.wob;
    Story.beat(0.2 + 0.6 * (this.bumps + Math.min(0.7, this.since / 9)) / this.need, 1);
    Story.target({ x: this.x, y: this.y - this.z - 60, r: 85, lane: this.lane, f: () => { this.wob = 0.35; Snd.squeak(); } });
    // hangi düğme ona götürür?
    const up = this.lane < car, dn = this.lane > car;
    this.ring = this.teach && this.mode !== 'trip' && (up || dn) ? (up ? 'upBtn' : 'dnBtn') : null;
    if (this.ring) Drive[this.ring].pulse = true;
  },
  // yardım vakti geldi mi: ▲▼ hiç kullanılmadıysa erken, uğraşılıyorsa geç; force'tan sonra hep
  helpNow(C, first) {
    if (this.ct >= (first ? C.forceFirst : C.force)) return true;
    const e = first ? C.helpFirst : 0;
    if (!this.steered) return this.since >= C.idleHelp[Math.min(this.bumps, 2)] - e;
    return Math.min(this.since, Story.idle.lane) >= (this.bumps ? C.helpNext : C.help) - e;
  },
  setMode(m) { this.mode = m; this.mt = 0; this.sx = this.x; this.sy0 = this.y; },
  glide(dt, C) { this.x += (C.x + Math.sin(this.t * 1.7) * 8 - this.x) * Math.min(1, dt * 6); this.y += (LANES[this.lane] - this.y) * Math.min(1, dt * 12); },
  cruise(dt, C, car, first, lv) {
    this.glide(dt, C); this.o.look = 0;
    const D = first ? C.dwellFirst : C.dwell[lv];
    if (this.helpNow(C, first)) { this.setMode('trip'); this.fearT = 0.4; this.say('eyvah'); Snd.wiu(); return; }
    if (this.lane === car) { if (Math.abs(Drive.ly - this.y) < 60) { this.setMode('slide'); this.fearT = 0.6; Snd.squeak(); } return; }
    if (this.earsT > 0) return;
    this.dw += dt;
    if (this.dw < D - C.signal) { this.next = -1; return; }
    if (this.next < 0 || this.next === car) { const n = this.next; this.next = this.freeLane(false, this.lane); if (n !== this.next) Snd.click(); }
    this.rot += (this.next > this.lane ? -0.12 : 0.12); this.o.look = 1;
    if (Math.floor(this.dw * 6) !== Math.floor((this.dw - dt) * 6)) Snd.tone(this.dw * 6 % 2 < 1 ? 900 : 700, 0.04, { type: 'square', vol: 0.04 });
    if (this.dw >= D) { this.goTo(this.next); this.setMode('hop'); Snd.hop(); }
  },
  goTo(l) { this.lane = l; this.next = -1; this.dw = 0; this.laneT = 0; this.stray = 0; },
  // yayla başka şeride: süre s, yükseklik h
  arc(s, h, x1) {
    const u = clamp(this.mt / s, 0, 1), e = u * u * (3 - 2 * u);
    this.x = lerp(this.sx, x1, e); this.y = lerp(this.sy0, LANES[this.lane], e); this.z = Math.sin(u * Math.PI) * h;
    this.dep = Math.max(this.sy0, LANES[this.lane]);
    if (u >= 1) { this.sq = 0.6; this.dust(4); this.setMode('cruise'); this.laneT = 0; }
    return u;
  },
  hop(dt, C) { const u = this.arc(C.hop, 70, C.x); this.rot = Math.sin(u * TAU) * 0.15; },
  spring(dt, C) { const u = this.arc(C.spring, 120, C.x); this.rot = -Math.sin(u * Math.PI) * 0.3; this.o.eyes = this.mt < 0.2 ? 'shut' : 'wide'; this.o.mouth = this.mt < 0.3 ? 'o' : 'happy'; },
  slide(dt, C, car, first, lv) {
    if (this.lane !== car) { this.setMode('cruise'); this.dw = Math.min(this.dw, 1); return; }
    const gas = this.gas, d = gas ? C.slideGas : C.slide;
    this.x -= (C.x - C.hit) / d * dt; this.y += (LANES[this.lane] - this.y) * Math.min(1, dt * 12);
    this.o.eyes = 'wide'; this.o.mouth = 'o'; this.o.look = -1; this.rot += 0.12 + Math.sin(this.t * 40) * 0.05;
    if (Math.random() < 0.6) this.dust(1);
    if (lv === 2 && !this.ducked && this.ct < C.force - 1 && this.x < C.hit + 70) {
      this.ducked = true; this.goTo(this.freeLane()); this.setMode('duck'); Snd.boing(); this.say('hihi');
      comic('HOPPA!', 640, 280, '#9dff6f', 62); return;
    }
    if (this.x <= C.hit && Math.abs(Drive.ly - this.y) < 46) this.bump();
  },
  // arabanın üstünden atlar (bir kez): tavanda seker, öne konar
  duck(dt, C) {
    const u = clamp(this.mt / C.duck, 0, 1), roof = CARX + 70, h = Drive.carY() - towerBase(car, CARX, Drive.carY(), Drive.carS()).y + 6, y1 = LANES[this.lane];
    if (u < 0.4) { const v = u / 0.4; this.x = lerp(this.sx, roof, v); this.y = lerp(this.sy0, Drive.ly, v); this.z = lerp(0, h, v) + Math.sin(v * Math.PI) * 90; }
    else { const v = (u - 0.4) / 0.6; if (this.once('sek', 0)) { this.sq = 0.8; car.squash = 0.5; Snd.boing(); this.giggleT = 1; sparkle(roof, Drive.carY() - h, 0.6, 6); } this.x = lerp(roof, C.x, v); this.y = lerp(Drive.ly, y1, v); this.z = lerp(h, 0, v) + Math.sin(v * Math.PI) * 130; }
    this.dep = 999; this.rot = u < 0.4 ? 0.2 : -0.2; this.o.mouth = 'happy';
    if (u >= 1) { this.sq = 0.6; this.dust(5); this.setMode('cruise'); this.laneT = 0; }
  },
  // arkasına bakar, kuyruğuna basar, arabanın şeridine yuvarlanır
  trip(dt, C) {
    const u = clamp(this.mt / C.trip, 0, 1), v = clamp((u - 0.35) / 0.65, 0, 1);
    this.lane = Drive.lane; this.o.eyes = v > 0 ? 'shut' : 'wide'; this.o.mouth = 'o'; this.o.look = 2;
    if (v <= 0) { this.rot = Math.sin(u * 60) * 0.1; this.glide(dt, C); this.sx = this.x; this.sy0 = this.y; return; }
    if (this.once('trip' + this.bumps, 0)) { Snd.whee(); comic('HOOP!', this.x + 60, this.y - 190, '#6fe3ff', 56); }
    this.x = lerp(this.sx, C.hit, v * v * 0.4 + v * 0.6); this.y = lerp(this.sy0, Drive.ly, v); this.z = Math.abs(Math.sin(v * Math.PI * 2)) * 34; this.dep = 999;
    this.o.roll = -v * TAU * 2; this.o.legs = 'tuck'; this.o.ride = null; this.o.arms = 'cheer';
    if (u >= 1) this.bump();
  },
  bump() {
    const C = ADV_T.chase, k = this.k(), y = this.y, n = this.mode === 'trip' ? 2 : this.stray ? 3 : 5; // yardımla · dolaşarak · dosdoğru
    this.bumps++; this.since = 0; this.pawPop = 0.6; this.giggleT = 1; this.sq = 1.1; this.x = C.hit;
    if (this.ownT <= C.own) this.own++;
    Snd.boing(); Snd.squeak(); Snd.thud(); car.squash = 0.55; car.hatV += 350; Drive.shake = 0.5; Story.scrollV = 300; Story.later(0.2, () => { Story.scrollV = ADV_T.holdV; }, this);
    comic('TOS!', 880, y - 130, '#ff6b81', 80); sparkle(this.x - 30, y - 50, 0.9, 10); Drive.addStar(this.x, y - 90, n);
    if (this.bumps >= this.need) { this.phase = 'caught'; this.pt = 0; this.lane = Drive.lane; this.ring = null; return; }
    this.drop(['sock', 'pants', 'fish'][(this.bumps + this.c.race) % 3], this.x + 20, y - 90 * k, 90);
    this.goTo(this.freeLane(this.c.race < 4)); this.setMode('spring'); this.say('hihi');
  },

  // ---- yakalandı (2.6 sn): çuval arabanın üstünde patlar, pasta eve uçar, sonra Fındık nedenini söyler ve balonuna tutunur
  caught(dt) {
    const A = ADV_T.caughtAt, u = this.pt, C = ADV_T.chase, tw = this.c.twist, vac = this.vac, c = Story.cake;
    this.x += (C.hit + 34 - this.x) * Math.min(1, dt * 9); this.y += (Drive.ly - this.y) * Math.min(1, dt * 12); this.z = 0; this.rot = 0; this.dep = 999;
    Story.beat(0.8 + 0.2 * u / ADV_T.caught, 1);
    if (this.once('level', 0)) Macera.level('chase', this.own >= 2 ? 1 : this.own ? 0 : -1);
    if (u < A.burst) this.fx = { bag: [vac ? 'dust' : tw ? 'gift' : 'sack', lerp(this.x + 50, CARX + 30, u / A.burst), this.y - 90 - Math.sin(u / A.burst * Math.PI * 0.6) * 150, u * 9] }; else this.fx = null;
    if (u >= A.burst && this.once('puf', 0)) { this.cloudT = 0; Snd.poof(); Snd.magic(); comic('PUF!', 760, this.y - 170, '#ffd23f', 86); this.rain(); }
    if (this.cloudT > 0.09 && this.did.puf && this.once('yeni', 0)) { transformCar(); Drive.addStar(CARX, Drive.carY() - 90, 3); }
    const has = u < A.give;
    this.o = { ride: this.ride, wear: this.wear, puff: 0, eyes: 'plead', mouth: 'sad', arms: 'plead' };
    if (has && !tw) Object.assign(this.o, { arms: vac ? 'cheer' : 'up', cake: c, cakeRot: Math.sin(this.t * 6) * 0.05 });
    const early = !tw && !vac && this.c.early, l = u - A.burst; // süssüz pasta: önce bir yalar
    if (u < (early ? A.burst : A.gift)) { this.o.eyes = 'wide'; this.o.mouth = 'o'; this.rot = Math.sin(u * 50) * 0.12 * (1 - u / A.gift); }
    else if (tw) { this.o.arms = 'cheer'; this.o.mouth = 'happy'; if (has) this.o.crown = true; }
    else if (vac) { this.o.eyes = 'heart'; this.o.mouth = 'happy'; if (Math.random() < 0.12) addP({ kind: 'heart', x: this.x - 20, y: this.y - 90, vx: rand(-60, 60), vy: rand(-130, -70), size: rand(8, 13), life: 1, col: '#ff4d79' }); }
    else if (early && has) { this.o.arms = 'plead'; this.o.cakeOff = [-52, 62]; this.o.mouth = l < 0.32 ? 'tongue' : 'sad'; this.o.eyes = l < 0.32 ? 'normal' : 'shut'; this.rot = l < 0.32 ? -0.06 : Math.sin(l * 40) * 0.06; if (this.once('lick', 0)) Snd.squelch(); }
    else if (this.why === 2) { this.o.eyes = 'normal'; this.o.mouth = 'happy'; }
    if (u >= A.gift && !tw && !vac && !early && this.once('ek', 0)) { this.why = this.reason(); this.changeCake(this.x, this.y - 190); }
    if (u >= (tw ? A.gift : A.talk) && this.once('soz', 0)) this.say(tw ? 'getirdim' : vac ? 'kurtar' : early ? 'sussuz' : this.why);
    if (u >= A.give) {
      const g = (u - A.give) / (A.plop - A.give);
      if (g < 1) this.fx = { mini: [lerp(this.x, CAKE_HUD.x, g), lerp(this.y - 130, CAKE_HUD.y, g) - Math.sin(g * Math.PI) * 90, lerp(this.k(), 1, g), Math.sin(g * Math.PI) * 0.4], crown: tw };
      else if (this.once('plop', 0)) { if (tw) c.crown = true; Story.cakeAt = 'hud'; Snd.pop(); Snd.ding(); sparkle(CAKE_HUD.x, CAKE_HUD.y - 30, 0.8, 10); }
      if (this.once('giv', 0)) Snd.whoosh();
    }
    if (u >= A.tie) {
      const g = clamp((u - A.tie) / (ADV_T.caught - A.tie), 0, 1);
      if (this.once('balon', 0)) { Snd.squeak(); Snd.pop(); this.drop('ride', this.x, this.y, 0); }
      Object.assign(this.o, { ride: null, arms: 'hang', legs: 'hang', eyes: 'normal', mouth: 'happy' }); this.balloon = easeOut(g); this.z = 16 + g * g * 60;
    }
    if (u < ADV_T.caught) return;
    Object.assign(this, { phase: 'float', pt: 0, x: this.x, y: this.y - this.z, z: 0, layer: 'air', vx: 0 }); Story.done(this);
  },
  // sebep sırası gelir; pastadaki izi (oyuncak, ısırık) tadım ve parti de okur
  reason() { return Macera.reasons.length ? Macera.deal('reasons', [1, 2, 3]) : (Macera.mark('reasons', 1, [1, 2, 3]), 0); },
  changeCake(x, y) {
    if (this.why === 2) { Story.cake.toy = pick(['dino', 'train']); Snd.magic(); poof(x, y - 40, 0.6); }
    else if (this.why === 3) { Story.cake.bite = true; Snd.crunch(); Snd.tone(95, 0.55, { type: 'sawtooth', vol: 0.22, slide: 58, filter: 480, vib: [18, 14], delay: 0.45, hold: true }); for (let i = 0; i < 8; i++) addP({ x, y, vx: rand(-160, 160), vy: rand(-160, 20), g: 900, size: rand(3, 6), life: 0.7, col: '#ffc98a' }); }
  },
  // çuvaldan (süpürgede torbadan, şakada paketten) şapka, çorap, tekerlek, balon yağar
  rain() { ['hat', 'sock', 'wheel', 'balloon', 'spoon', 'pants'].forEach((k, i) => this.drop(k, CARX - 30 + i * 26, this.y - 190, (i - 1.8) * 95, -rand(420, 640))); confetti(16, CARX - 160, CARX + 160, this.y - 260); },
  drop(kind, x, y, vx, vy = -330) { if (this.items.length > 9) this.items.shift(); this.items.push({ kind, x, y, vx, vy, rot: 0, vr: rand(-7, 7), gy: this.y + rand(-6, 22), n: 0, hat: pick(MAGIC_HATS), w: randi(0, 9) }); },
  moveItems(dt) {
    for (const q of this.items.slice()) {
      if (q.kind === 'balloon') { q.vy += (-130 - q.vy) * dt * 3; q.x += Math.sin(this.t * 3) * 20 * dt; }
      else if (q.kind === 'ride') q.vy = 0;
      else q.vy += 1500 * dt;
      q.x += (q.vx - (q.n || q.kind === 'ride' ? Drive.speed : 0)) * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
      if (q.kind !== 'balloon' && q.kind !== 'ride' && q.y > q.gy) { q.y = q.gy; q.n++; q.vy = q.n < 3 ? q.vy * -0.4 : 0; q.vr *= 0.3; if (q.n === 1) Snd.tone(rand(500, 800), 0.05, { type: 'triangle', vol: 0.06 }); if (q.n > 2) q.vx = q.vr = 0; }
      if (q.x < -90 || q.y < -120) this.items.splice(this.items.indexOf(q), 1);
    }
  },

  // ---- C: çaldığı pastayla devin ağzına kaçar; içeride gözleri ve kuyruğuyla Cave çizer
  flee(dt) {
    const u = this.pt; this.v += 1500 * dt; this.dep = 0; // devin yüzü önünden geçsin
    if (u > 0.25) this.x += this.v * dt * 0.6;
    this.y += (LANES[1] - this.y) * Math.min(1, dt * 3); this.z = Math.abs(Math.sin(u * 14)) * 6;
    this.o = { ride: this.ride, wear: this.wear, puff: 0, arms: this.vac ? 'cheer' : 'up', cake: Story.cake, bag: this.vac ? null : ['sack', 0.42], eyes: u < 0.25 ? 'wide' : 'normal', mouth: u < 0.25 ? 'o' : 'happy', look: 1 };
    this.rot = u > 0.25 ? 0.18 : 0; if (this.once('kac', 0)) { Snd.whoosh(); this.say('hihi'); }
    if (Math.random() < 0.6) this.dust(1);
    if (this.x > W + 140) { this.phase = 'cave'; this.layer = ''; }
  },
  cave() {},
  released() {
    if (this.phase !== 'cave' && this.phase !== 'flee') return;
    this.phase = 'back'; this.pt = 0; this.layer = ''; this.fx = null; this.did = {}; Story.capV = ADV_T.holdV;
    this.why = this.reason(); this.changeCake(CAKE_HUD.x, -60);
  },
  // mağaradan sonra: pasta göstergeye düşer, Fındık balonuyla süzülür ve nedenini söyler
  back(dt) {
    const A = ADV_T.cave.cakeBack, u = this.pt / A;
    if (u < 1) { this.fx = { mini: [CAKE_HUD.x, lerp(-60, CAKE_HUD.y, u * u), 1, Math.sin(u * 9) * 0.2 * (1 - u)] }; return; }
    if (this.once('plop', 0)) { this.fx = null; Story.cakeAt = 'hud'; Snd.pop(); Snd.ding(); sparkle(CAKE_HUD.x, CAKE_HUD.y - 30, 0.8, 10); Object.assign(this, { layer: 'air', x: W + 90, y: 250, z: 0, vx: 0, balloon: 1 }); this.say(this.why); }
    this.fly(dt, 1.5);
    if (this.pt < ADV_T.confess) return;
    Story.capV = 0; this.phase = 'float';
  },

  // ---- balonla arabanın arkasında: egzozdan ne çıkıyorsa ona göre
  float(dt) { this.balloon = 1; this.fly(dt, 3); Story.target({ x: this.x, y: this.y - 50, r: 55, f: () => { if (this.loopT <= 0) { this.loopT = 0.9; Snd.whee(); sparkle(this.x, this.y - 50, 0.5, 6); } } }); },
  fly(dt, k) {
    const s = Drive.carS(), tx = clamp(towerBase(car, CARX, 0, s).x - 100, 162, 208), ty = Math.max(Drive.carY() - 150, 252) + Math.sin(this.t * 2.2) * 7, px = this.x;
    this.x += (tx - this.x) * Math.min(1, dt * k); this.y += (ty - this.y) * Math.min(1, dt * k);
    this.vx = lerp(this.vx || 0, (this.x - px) / Math.max(dt, 1e-3), 0.1); this.dep = this.x > CARX + 150 ? 999 : 0;
    const tr = car.trail, o = this.o = { arms: 'hang', legs: 'hang', mouth: 'happy', flip: this.x < CARX - 30 ? -1 : 1 };
    this.rot = clamp(this.vx * 0.0006, -0.35, 0.35) + Math.sin(this.t * 1.8) * 0.07;
    if (this.phase !== 'float') return;
    if (Drive.boostT > 0 || this.fearT > 0) { o.eyes = 'wide'; o.mouth = 'o'; this.rot += 0.35; }
    else if (tr === 1) o.eyes = 'glasses';
    else if (tr === 3) o.eyes = 'heart';
    else if (tr === 5) { o.arms = 'nose'; o.eyes = 'shut'; o.mouth = 'sad'; }
    else if (tr === 8) { o.legs = 'tuck'; o.eyes = 'wide'; o.mouth = 'o'; }
  },

  // ---- kancalar
  honk() {
    if (this.phase === 'theft') { this.startle(); return false; }
    if (this.phase === 'float') { this.fearT = 0.5; return false; }
    if (this.phase !== 'chase') return false;
    const C = ADV_T.chase;
    if (this.raspT > 0) { if (this.earsT <= 0 && this.tongueT <= 0) { this.tongueT = 0.6; Snd.raspberry(); } }
    else { this.earsT = C.ears; this.raspT = C.ears + C.rasp; Snd.squeak(); }
    return false; // arabanın kornası da çalsın
  },
  input(kind) {
    if (kind === 'lane' || kind === 'tap') this.ownT = 0;
    if (kind !== 'lane') return;
    this.steered = true;
    if (!Drive.repeat && Math.abs(Drive.lane - this.lane) >= Math.abs(this.was - this.lane)) this.stray++;
    this.was = Drive.lane;
    if (this.phase === 'theft') { this.waveT = 0.8; Snd.squeak(); }
    // çocuk ona doğru gelirken hemen kaçmasın
    else if (this.phase === 'chase' && Macera.chase < 2 && this.mode === 'cruise' && Drive.lane !== this.lane) this.dw = Math.min(this.dw, ADV_T.chase.dwell[Macera.chase] - ADV_T.chase.signal - 0.4);
  },
  boost() { if (this.phase === 'chase') { this.fearT = 0.7; this.say('eyvah'); } return false; },
  mood(i) {
    const n = Drive.tower.length;
    if (this.phase === 'theft') return this.c.twist && !this.did.grab ? null : i === n - 1 && this.t > 0.8 ? 'wave' : 'scared';
    if (this.giggleT > 0 || (this.phase === 'caught' && this.pt < 1)) return 'giggle';
    return this.teach ? 'wave' : null;
  },

  // ---- çizim: dep, arabanın önünde mi arkasında mı olduğunu söyler
  front() { return this.dep > Drive.ly - 3; },
  drawBack(t) { this.drawRoad(t, false); },
  drawFront(t) {
    this.drawRoad(t, true);
    const u = this.cloudT; // yeni araba bulutun içinden çıkar
    if (u < 0.6) {
      const g = clamp(u / 0.08, 0, 1), f = clamp((u - 0.2) / 0.4, 0, 1); // sonra geride kalıp dağılır
      drawPuffs(CARX - f * f * 330, Drive.carY() - 80 - f * 30, 150 * g, 104 * g, 66 * g * Math.sqrt(1 - f), 22, 5, t);
    }
    for (const q of this.items) this.drawItem(q, t);
  },
  drawItem(q, t) {
    ctx.save(); ctx.translate(q.x, q.y); ctx.lineJoin = ctx.lineCap = 'round';
    if (q.kind === 'ride') { ctx.scale(this.k(), this.k()); drawRacRide(this.ride, t); }
    else if (q.kind === 'balloon') { ctx.scale(0.8, 0.8); drawBalloon(0, 0, '#ff5a5f'); }
    else {
      ctx.translate(0, -16); ctx.rotate(q.rot);
      if (q.kind === 'hat') { ctx.scale(0.8, 0.8); drawHat(q.hat, t); }
      else if (q.kind === 'wheel') drawWheel(q.w, 0, 0, 22, q.rot);
      else if (q.kind === 'lid') { ctx.scale(0.9, 0.9); drawLid('#3a9be8'); }
      else drawLoot(q.kind, 0.85, t);
    }
    ctx.restore();
  },
  drawRoad(t, front) {
    if (!this.o || (this.layer !== 'road' && this.layer !== 'air' && this.layer !== 'box')) {
      if (this.rideIn > 0 && this.layer === 'hud' && front === this.y > Drive.ly - 3) this.drawRideIn(t);
      return;
    }
    if (!front) this.drawPrints(t);
    if (front !== this.front()) return;
    if (this.layer === 'box') { if (!this.box.hud) this.drawBox(t); return; }
    const k = this.k();
    if (this.layer === 'road') {
      if (Drive.theme === 'gece') glow(this.x, this.y - 55, 125, '#fff6b04a');
      ell(this.x, this.y + 1, 58 * k * Math.max(0.4, 1 - this.z / 260), 10 * k, 0, 'rgba(0,0,0,0.25)');
      if (this.rideIn > 0) this.drawRideIn(t);
    }
    this.drawThief(t);
  },
  // boş binek sağdan altına yuvarlanır
  drawRideIn(t) { const u = this.rideIn; ctx.save(); ctx.translate(lerp(1360, 760, easeOut(u)), this.y); ctx.scale(this.k(), this.k()); drawRacRide(this.ride, t); ctx.restore(); },
  drawThief(t) {
    const hud = this.layer === 'hud', o = this.o; let k = hud ? 0.8 : this.layer === 'air' ? 0.62 : this.k(), x = this.x, y = this.y - this.z + (o.ride ? Math.sin(t * 16) * 1.3 : 0), rot = this.rot;
    if (this.loopT > 0) { const a = (1 - this.loopT / 0.9) * TAU; x += Math.sin(a) * 46; y -= (1 - Math.cos(a)) * 34; rot += a; }
    if (this.balloon && o.legs) { // balonu: ip ellerinden
      const g = this.balloon, sx = Math.sin(rot) , bx = x + sx * 112 * k - 6 * k * (o.flip || 1), by = y - 178 * k;
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(x + sx * 112 * k, y - 108 * k); ctx.quadraticCurveTo(bx + 8, y - 124 * k, bx, by + 30 * g); ctx.stroke();
      ctx.save(); ctx.translate(bx, by); ctx.scale(g, g); ctx.rotate(Math.sin(t * 2.3) * 0.08); drawBalloon(0, 0, '#ff6fb5'); ctx.restore();
    }
    if (o.roll && Story.cakeAt === 'gone') { drawCakeMini(x + 6, y - 125 * k - Math.abs(Math.sin(this.mt * 9)) * 30, 0.9 * k, t, Story.cake); o.cake = null; } // yuvarlanırken pasta üstünde hoplar
    drawRaccoon(x, y, k, t, Object.assign(o, { rot, squash: this.sq }));
    if (o.crown) { ctx.save(); ctx.translate(x - 52 * k, y - 118 * k + Math.sin(t * 8) * 3); glow(0, -20, 70, '#fff2a0dd'); ctx.scale(0.95, 0.95); drawHat(1, t); ctx.restore(); }
    if (this.phase === 'chase' && this.next >= 0) this.drawSignal(x + 78 * k, y - 60 * k);
  },
  // şerit değiştirmeden önce yanıp sönen kocaman turuncu ok
  drawSignal(x, y) {
    const on = Math.floor(this.dw * 6) % 2 === 0;
    ctx.save(); ctx.translate(x + 12, y); if (this.next < this.lane) ctx.scale(1, -1);
    if (on) glow(0, 0, 62, '#ffb13dcc');
    ctx.lineJoin = 'round'; ink('M-11 -28 H11 V0 H27 L0 30 L-27 0 H-11Z', on ? '#ff9a1f' : '#a9713a', OUT, 5); ctx.restore();
  },
  // arabadan ona doğru, onun şeridinde tek tek beliren pati izleri
  drawPrints(t) {
    if (this.phase !== 'chase' || this.mode !== 'cruise' || this.lane === Drive.lane || !(this.teach || Macera.chase === 2)) return;
    for (let i = 0; i < 3; i++) {
      const u = clamp((this.laneT - 0.1 - i * 0.16) / 0.18, 0, 1); if (!u) continue;
      const run = Math.max(0, Math.sin(t * 5 - i * 1.1)), k = (u < 1 ? Math.sin(u * 2.2) * 1.23 : 1) * (laneScale(this.y) / 0.62) * (1.05 + run * 0.22);
      drawPaw(438 + i * 78, this.y + 2 - run * 5, k, 2);
    }
  },
  drawBox(t) {
    const b = this.box; if (!b.hud) ell(b.x, this.y, 40 * b.s, 9, 0, 'rgba(0,0,0,0.25)');
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.s, b.s); ctx.translate(0, -26); ctx.rotate(b.rot); ctx.translate(0, 26);
    ctx.save(); ctx.translate(26, -10); ctx.scale(0.8, 0.8); drawRacTail(t * 2); ctx.restore(); // ele veren kuyruk
    if (b.lid) { circ(0, -44, 26, '#4a2a55'); circ(-9, -56, 7, '#fff'); circ(9, -56, 7, '#fff'); circ(-9, -58, 3.5, OUT); circ(9, -58, 3.5, OUT); }
    drawParcel(0, 0, 1, b.lid); ctx.restore();
  },
  drawBar(t, p) { if (Math.abs(this.sag) < 0.4 || this.phase === 'cave') return false; drawSagBar(p, this.sag, this.sagX); return true; },
  drawHud(t) {
    const f = this.fx;
    if (f && f.cake) { ctx.save(); ctx.translate(f.cake[0], f.cake[1]); ctx.rotate(f.cake[3]); ctx.scale(f.cake[2], f.cake[2]); drawTieredCake('', false, t, false, Story.cake); ctx.restore(); }
    if (f && f.tail) { ctx.save(); ctx.translate(f.tail, -20 + lerp(-290, 0, clamp(f.k, 0, 1.2))); ctx.scale(1.35, 1.35); ctx.rotate(Math.sin(this.t * 7) * 0.13); drawLongTail(t); ctx.restore(); }
    if (f && f.pull) { ctx.save(); ctx.translate(f.pull[0], f.pull[1]); ctx.scale(f.pull[2], f.pull[3]); drawCakeMini(0, 0, 1, t, Story.cake); ctx.restore(); }
    if (f && f.hose) drawHose(...f.hose, t, f.gulp);
    if (f && f.bag) { ctx.save(); ctx.translate(f.bag[1], f.bag[2]); ctx.rotate(f.bag[3]); ctx.translate(0, -30); if (f.bag[0] === 'dust') { ctx.lineWidth = 5; ctx.strokeStyle = OUT; ell(0, 30, 44, 38, 0.3, '#ffb84d', true); } else drawLoot(f.bag[0], 0.85, t); ctx.restore(); }
    if (f && f.mini) {
      ctx.save(); ctx.translate(f.mini[0], f.mini[1]); ctx.rotate(f.mini[3]);
      if (f.crown) { glow(0, -20, 70, '#fff2a0dd'); ctx.scale(0.9, 0.9); drawHat(1, t); } else drawCakeMini(0, 0, f.mini[2], t, Story.cake); ctx.restore();
    }
    if (this.layer === 'hud') this.drawThief(t);
    if (this.box && this.box.hud) this.drawBox(t);
    if (this.phase === 'chase' || (this.phase === 'caught' && this.pt < 1)) for (let i = 0; i < this.need; i++) { // kaç kez yakalandı
      const last = i === this.bumps - 1, k = 0.8 * (1 + (last || !this.bumps ? Math.sin(this.pawPop * 10) * this.pawPop : 0));
      drawPaw(CAKE_HUD.x + (i - (this.need - 1) / 2) * 40, 124, k, i < this.bumps ? 1 : 0);
    }
    if (this.ring && this.phase === 'chase') { const b = Drive[this.ring], k = 1 + Math.sin(t * 9) * 0.07; ctx.lineWidth = 10; ctx.strokeStyle = '#ffd23f'; circ(b.x, b.y, b.r * 1.17 * k, null, true); }
  },

  /* ---- parti: balonuyla gelir, masanın yanına konar, dilimini yer. Saklambaç (7. yarıştan sonra, iki partide bir): kavanoz dolunca
     saklanır; kavanozun arkası, hediye kutusu, çalı. Yıldızları ancak oyun bitince sayaca geçer: çıkartma gösterisi araya girmesin.
     st: in (uçar) · table (masada) · off (yok) · go (kaçar) · hide (saklı) · up (ce-ee!) */
  partyStart() {
    const thief = Story.ep === 'A' || Story.ep === 'C', seek = Story.race > 0 && Story.un.hide && Story.race % 2 === 1 && (thief || Macera.times('findik') > 0);
    if (thief && Story.race) Macera.tick('findik');
    this.items = []; this.phase = '';
    this.pty = !Story.race || (!thief && !seek) ? null : this.newGuest(thief ? 'in' : 'off', seek);
  },
  newGuest: (st, seek) => ({ st, t: 0, t0: 0, x: -345, y: 470, hop: 0, hv: 0, sq: 0, slice: -9, fxT: 0, seek, spots: shuffle(Object.keys(HIDES)),
    at: -1, finds: 0, shown: 0, quiet: 0, grow: 0, free: !seek, over: false, turn: 1, rustT: 0 }),
  // Orkestra: çalgı kapmaya gider (masadan kalkar; partide yoksa çıkagelir), sonra gelip masaya oturur
  leave() { if (!this.pty) this.pty = this.newGuest('off', false); this.pty.st = 'off'; },
  sit() { Object.assign(this.pty, { st: 'table', x: RAC_X, y: RAC_Y, hop: 0, sq: 0.6 }); },
  serve(order) {
    const q = this.pty;
    if (q && (q.st === 'in' || q.st === 'table')) q.slice = -order * 0.15;
  },
  // saklambaç sürerken 🏁'nın sözlü daveti ve yanıp sönmesi bekler (iki bulma ya da 6 sn)
  partyBusy() { const q = this.pty; return !!q && !q.free; },
  partyEnd() { const q = this.pty; if (q && !q.over) { q.over = true; End.stars += q.finds; } },
  jump(v = 480) { const q = this.pty; if (q.hop < 5) q.hv = v; },
  partyUpdate(dt) {
    const q = this.pty; if (!q) return;
    q.t += dt; q.sq *= Math.pow(0.004, dt); q.fxT = Math.max(0, q.fxT - dt); q.rustT = Math.max(0, q.rustT - dt);
    q.hv -= 1800 * dt; q.hop += q.hv * dt; if (q.hop <= 0) { if (q.hv < -250) q.sq = 0.5; q.hop = 0; q.hv = Math.max(0, q.hv); }
    const ph = End.phase;
    if (q.st === 'in') { // arabayla gelir, sonra masanın yanına süzülür
      if (ph === 'arrive') { q.x = End.carX - 95; q.y = 440 + Math.sin(q.t * 2.4) * 8; q.t0 = q.t; }
      else {
        const u = clamp((q.t - q.t0) / 1.7, 0, 1), e = u * u * (3 - 2 * u);
        q.x = lerp(PARTY_CAR.x - 95, RAC_X, e); q.y = lerp(440, RAC_Y, u * u * u) - Math.sin(u * Math.PI) * 170;
        if (u >= 1) { q.st = 'table'; q.sq = 0.9; Snd.thud(); Snd.chitter(); poof(q.x, q.y - 10, 0.5); End.balloons.push({ x: q.x, y: q.y - 150, vy: 95, ph: 0, col: '#ff6fb5' }); }
      }
    } else if (q.st === 'table') {
      if (q.slice > -5 && q.slice < 0.5) { q.slice += dt; if (q.slice >= 0.5) { Snd.pop(); this.jump(420); } }
      const b = Math.floor(End.pt / 0.72); if (ph === 'song' && b !== q.beat) { q.beat = b; if (b % 2) this.jump(300); }
      if (ph === 'tat') q.fxT = End.pt > ADV_T.tatAt.chew && End.pt < ADV_T.tatAt.host ? 0.1 : 0;
    }
    if (q.over) q.grow = Math.max(0, q.grow - dt * 3); // oyun bitti: kutu ile çalı toplanır, masanın yanı onun
    if (!q.seek || q.over) return;
    if (q.at < 0) { // kavanoz doldu, 🏁 çıktı: oyun başlasın
      if (ph !== 'free' || !End.again.visible || End.reveal || End.voice.busy()) return;
      q.at = 0; q.t = 0; if (q.st === 'table') { q.st = 'go'; Snd.chitter(); this.jump(620); } else { q.st = 'hide'; this.rustle(); }
      return;
    }
    q.grow = Math.min(1, q.grow + dt * 2.5); q.quiet += dt;
    if (!q.free && (q.finds >= ADV_T.seekFinds || q.quiet >= ADV_T.seekQuiet)) { // davet, Çizgiş'in o anda kaldırdığı resimden sonra
      q.free = true; End.later.push({ t: 2.6, f: () => End.voice.say('Bayrağa bas, yine yarışalım!', 1, { ttl: 6 }) });
    }
    const left = q.spots[q.at] !== 'box' && q.st !== 'go';
    q.turn += ((left ? -1 : 1) - q.turn) * Math.min(1, dt * 9); if (!Story.call(Doodle, 'posing')) for (const g of End.guests) g.turn = q.turn; // arkadaşlar sesin geldiği yana döner (Çizgiş resmini göstermiyorsa)
    if (q.st === 'go') { if (q.t > 0.55) { poof(RAC_X, RAC_Y - 50, 1); Snd.poof(); q.st = 'hide'; q.t = 0; q.said = false; } }
    else if (q.st === 'hide') {
      if (q.t > 0.5 && !q.said) { q.said = true; this.rustle(); End.guests.forEach(g => { if (g.hop < 4) g.hv = 300; }); if (!q.at) End.voice.say('Fındık nerede?', 1, { ttl: 3 }); }
      if (q.said && q.t > 2.6) { q.t = 0.6; this.rustle(); }
    } else if (q.st === 'up' && q.t > 1.3) {
      q.t = 0; q.said = false;
      if (++q.at < q.spots.length) { q.st = 'hide'; return; }
      this.partyEnd(); q.st = 'table'; q.x = RAC_X; q.y = RAC_Y; q.slice = 1; q.t = 0; q.fxT = 0; poof(q.x, q.y - 50, 1); Snd.tada(); confetti(24, q.x - 90, q.x + 90, q.y - 220); this.jump(620);
      for (const g of End.guests) g.turn = 1;
    }
  },
  rustle() {
    const q = this.pty, h = HIDES[q.spots[q.at]]; q.rustT = 0.7;
    for (let i = 0; i < 3; i++) Snd.noise(0.12, { freq: 3200, ftype: 'bandpass', vol: 0.16, delay: i * 0.13 });
    for (let i = 0; i < 6; i++) addP(q.spots[q.at] === 'bush' ? { kind: 'flower', x: h.x + rand(-50, 50), y: h.y - 10, vx: rand(-90, 90), vy: rand(-170, -60), g: 260, size: rand(5, 8), life: 0.9, col: (THEMES[Drive.theme] || THEMES.gunduz).leaf[0], vr: 5 } : { kind: 'star', x: h.x + rand(-40, 40), y: h.y, vx: rand(-90, 90), vy: rand(-170, -60), g: 260, size: rand(5, 9), life: 0.8, col: '#ffd93b', vr: 5 });
  },
  found() {
    const q = this.pty, h = HIDES[q.spots[q.at]]; q.st = 'up'; q.t = 0; q.finds++; q.quiet = 0; End.idleT = 0;
    Snd.squeak(); Snd.tada(); comic('CE-EE!', h.x + 150, Math.max(130, h.y - 90), '#ffd23f', 62); sparkle(h.x, h.y, 0.8, 10);
    End.voice.say('Ce-ee!', 0, { ttl: 1, who: 'findik' });
    addP({ kind: 'flystar', sx: h.x, sy: h.y, tx: 230 + (q.finds - 1) * 48, ty: 48, t: 0, dur: 0.8, life: 2, onDone: () => { q.shown++; Snd.ding(); } });
    End.guests.forEach((g, i) => { if (g.hop < 4) g.hv = 380 + i * 50; });
  },
  partyClick(p) {
    const q = this.pty; if (!q) return false;
    if (q.st === 'hide' && q.said) { const h = HIDES[q.spots[q.at]]; if (Math.hypot(p.x - h.x, p.y - h.y) < 68) { this.found(); return true; } }
    if (q.st === 'up') { const h = HIDES[q.spots[q.at]]; if (Math.hypot(p.x - h.x, p.y - h.y) < 70) { Snd.squeak(); return true; } }
    if ((q.st === 'table' || q.st === 'in') && Math.hypot(p.x - q.x, p.y - (q.y - 50)) < 62) {
      this.jump(520); sparkle(q.x, q.y - 60, 0.5, 5); End.idleT = 0; if (q.slice >= 0.5) q.fxT = 1.4;
      if (!Story.call(Orkestra, 'touch', 'findik')) Snd.chitter();
      return true;
    }
    return false;
  },
  partyHonk() { const q = this.pty; if (q && q.st === 'hide' && q.said) this.found(); else if (q && q.st === 'table') this.jump(560); return false; }, // korna saklananı da zıplatır
  partyDraw(layer, t) {
    const q = this.pty; if (!q) return;
    if (layer === 'back') {
      if (q.st === 'table' || q.st === 'go') this.drawGuest(t);
      if (q.grow > 0) { this.drawSpot('box', t); this.drawSpot('bush', t); }
    } else if (layer === 'front') {
      if (q.st === 'in') {
        const x = q.x, y = q.y, r = Math.sin(t * 1.8) * 0.08; ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(x, y - 86); ctx.lineTo(x - 4, y - 112); ctx.stroke();
        drawBalloon(x - 4, y - 142, '#ff6fb5'); drawRaccoon(x, y, 0.8, t, { arms: 'hang', legs: 'hang', mouth: 'happy', flip: -1, rot: r });
      }
      if (q.slice >= 0 && q.slice < 0.5 && q.st === 'table') { // dilimi eline uçar
        const u = q.slice / 0.5; ctx.save(); ctx.translate(lerp(CAKE.x, q.x - 35, u), lerp(CAKE.y - 30, q.y - 30, u) - Math.sin(u * Math.PI) * 120); ctx.rotate(u * TAU); ink('M-14 -8 L14 -2 L-14 10Z', '#ffe8a3', OUT, 3); ctx.restore();
      }
    } else if (layer === 'jar') {
      if (q.at >= 0) this.drawSpot('jar', t);
      if (!q.over) for (let i = 0; i < q.shown; i++) drawStar3d(230 + i * 48, 48, 22, t + i);
    }
  },
  // saklanma yeri: içinde o varsa kuyruğu sallanır, bulununca fırlar
  drawSpot(id, t) {
    const q = this.pty, here = q.at >= 0 && q.spots[q.at] === id, up = here && q.st === 'up' ? Math.sin(Math.min(1, q.t / 0.22) * 1.9) * 1.057 * clamp((1.3 - q.t) / 0.16, 0, 1) : 0;
    const hid = here && q.st === 'hide' && q.said, g = easeOut(q.grow), w = q.rustT > 0 ? 2.6 : 1, sh = q.rustT > 0 && here ? Math.sin(t * 50) * 0.06 : 0;
    const tail = (x, y, r, s = 0.85) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); drawRacTail(t * (q.rustT > 0 ? 3 : 1), w); ctx.restore(); };
    const pop = { arms: 'cheer', mouth: 'happy' };
    if (id === 'jar') { if (hid) tail(98, 214, 0.35); if (up > 0) drawRaccoon(lerp(60, 138, up), 224, 0.62, t, Object.assign(pop, { legs: 'hang', rot: up * 0.2 })); return; }
    ctx.save();
    if (id === 'bush') {
      ctx.translate(395, 478); ctx.scale(g, g); ctx.translate(-395, -478);
      if (hid) tail(436, 450, 0.3); if (up > 0) drawRaccoon(395, lerp(500, 418, up), 0.7, t, pop);
      ctx.translate(395, 478); ctx.rotate(sh); drawBush(0, 0, t);
    } else {
      ctx.translate(RAC_X, RAC_Y + 6); ctx.scale(g, g); ell(0, 2, 50, 9, 0, 'rgba(0,0,0,0.2)'); ctx.rotate(sh);
      if (hid) tail(20, -46, -0.1); if (up > 0) drawRaccoon(0, lerp(20, -38, up), 0.72, t, pop);
      drawParcel(0, 0, 1.25, up > 0 ? null : hid ? 0.3 : 0, '#ff8fc0');
      if (up > 0) { ctx.translate(0, lerp(-60, -152, up)); ctx.rotate(0.15 + Math.sin(t * 9) * 0.05); drawLid('#ff8fc0'); }
    }
    ctx.restore();
  },
  // masanın yanında: şarkıda zıplar, dilimini yer, pastanın tadı ona da vurur
  drawGuest(t) {
    const q = this.pty, ph = End.phase, c = Story.cake, cream = c && c.cream ? CREAMS[c.cream][0] : '#fff6e0', eat = q.slice >= 0.5, fx = q.fxT > 0 && c ? c.tops[0] : '';
    const o = { arms: ph === 'cheer' || ph === 'song' || q.hop > 8 || Orkestra.loaned ? 'cheer' : eat && ph !== 'tat' ? 'slice' : 'side',
      mouth: ph === 'blow' ? 'o' : 'happy', squash: q.sq, cream: eat ? cream : null, hat: 2 };
    let s = 0.8 * (ph === 'tat' && fx ? 1.12 : 1), x = q.x, y = q.y - q.hop;
    if (q.st === 'go') { o.arms = 'nose'; o.eyes = 'wide'; }
    if (fx === 'cilek') { o.eyes = 'heart'; x += Math.sin(t * 6) * 6; }
    else if (fx === 'biber') { o.eyes = 'wide'; o.mouth = 'o'; x += Math.sin(t * 60) * 3; }
    else if (fx === 'misir') { y -= Math.abs(Math.sin(t * 11)) * 34; o.roll = Math.sin(t * 5.5) * 0.5; o.arms = 'cheer'; }
    else if (fx === 'sakiz') { s *= 1.22; y -= 26 + Math.sin(t * 4) * 8; o.legs = 'hang'; o.eyes = 'wide'; o.mouth = 'o'; }
    else if (fx === 'corap') { o.arms = 'nose'; o.eyes = 'shut'; o.mouth = 'sad'; o.rot = 0.16; }
    else if (fx === 'limon') { o.squash = 0.9 + Math.sin(t * 50) * 0.12; o.eyes = 'shut'; o.mouth = 'sad'; }
    ell(q.x, q.y + 2, 44, 8, 0, 'rgba(0,0,0,0.2)');
    ctx.save(); Orkestra.stand('findik', x, y); drawRaccoon(x, y, s, t, o); ctx.restore();
    if (fx === 'biber') { ctx.save(); ctx.translate(x - 16 * s, y - 50 * s); ctx.scale(1 + Math.sin(t * 40) * 0.12, 1); ink('M0 0 C-30 -26 -60 -12 -92 -20 C-70 -4 -86 8 -64 10 C-40 22 -18 14 0 0Z', '#ff6a1f', OUT, 4); ink('M-6 0 C-26 -12 -40 -6 -58 -8 C-44 2 -26 8 -6 0Z', '#ffe14d', null); ctx.restore(); }
    else if (fx === 'corap') { ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.lineWidth = 5; ctx.strokeStyle = '#7dbb4a'; ctx.beginPath(); for (let k = 0; k < 7; k++) ctx.lineTo(x - 34 + i * 30 + Math.sin(t * 7 + k * 1.1 + i) * 6, y - 108 - k * 6); ctx.stroke(); } }
    else if (fx === 'limon' || fx === 'cilek') for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; if (fx === 'cilek') { ctx.globalAlpha = 1 - u; heartPath(x - 30 + i * 30, y - 100 - u * 60, 9); ctx.fillStyle = '#ff4d79'; ctx.fill(); ctx.globalAlpha = 1; } else { ctx.save(); ctx.translate(x - 6, y - 76); ctx.rotate(-0.9 + i * 0.9); ink('M0 -58 L7 -72 L-5 -78 L3 -94', null, '#ffe14d', 6); ctx.restore(); } }
  },
};

// ---- 3: "Uyuyan Dev" resimleri
const devSkin = (y0, y1) => fade(y0, y1, '#b9a8f0', '#8f7fd6', '#6a58b8');
const devStripe = i => (i % 2 ? '#fff3e0' : '#ff6b81');
/* Tepelerin ardındaki dev; (x, y): çenesinin altı, yüzü sola (yola) bakar. face: sleep | sneeze | laugh | wow | smile
   o: { look: göz bebeği -1..1, cap: 0..1 takke ne kadar havada, wave: 0..1 el sallama, mouth: 0..1 ağzın açıklığı } */
function drawFarGiant(x, y, s, t, face = 'sleep', o = {}) {
  const { cap = 0, wave = 0, mouth = 1 } = o, open = face === 'sneeze' || face === 'laugh';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (wave > 0) { // tepenin ardından çıkan kocaman el
    ctx.save(); ctx.translate(640, lerp(260, 0, easeOut(wave))); ctx.rotate(0.12 + Math.sin(t * 9) * 0.22);
    ink('M0 40 L10 -330', null, OUT, 118); ink('M0 40 L10 -330', null, '#8f7fd6', 100);
    for (const [a, b, c, d] of [[-34, -360, -62, -430], [-4, -380, -10, -462], [34, -370, 48, -446], [48, -320, 104, -352]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineWidth = 50; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 34; ctx.strokeStyle = '#a897ea'; ctx.stroke(); }
    ctx.lineWidth = 9; ctx.strokeStyle = OUT; circ(10, -350, 64, '#a897ea', true); circ(10, -346, 26, '#ffb3d0');
    ctx.restore();
  }
  ink('M700 0 C690 -240 560 -400 330 -420 C230 -430 140 -390 110 -310 C-20 -350 -110 -230 -20 -150 C-70 -120 -60 -80 -10 -78 C-60 -50 -50 0 0 0Z', devSkin(-420, 0), OUT, 9);
  for (const [a, b, w] of [[500, -250, 70], [420, -120, 90], [590, -90, 60]]) ell(a, b, w, 10, 0, '#ffffff30');
  glow(190, -150, 62, '#ff8fb5dd');
  ell(-42, -196, 17, 11, 0.4, '#4b3a8c'); ell(-34, -262, 34, 14, -0.4, '#ffffff66');
  // ağız
  if (open) {
    ctx.save(); ctx.translate(18, -88); ctx.scale(lerp(0.4, 1, mouth), lerp(0.25, 1, mouth));
    const d = face === 'laugh' ? 'M-78 -34 Q20 -22 112 -56 C126 40 60 84 6 78 C-50 72 -84 20 -78 -34Z' : 'M-82 -10 C-84 -70 -20 -84 34 -72 C100 -60 122 -10 104 34 C84 84 0 92 -44 72 C-76 56 -82 24 -82 -10Z';
    ink(d, '#54206b', OUT, 32); ink(d, '#54206b', '#ff9dbd', 17);
    ctx.save(); ctx.clip(paths.get(d)); ell(14, 74, 74, 42, 0, '#ff86aa'); ell(14, 60, 46, 9, 0, '#ffb0c8'); ctx.restore();
    if (face === 'sneeze') box(4, -72, 26, 32, 8, '#fffdf2', OUT, 5); else box(-6, -34, 26, 30, 8, '#fffdf2', OUT, 5);
    ctx.restore();
  } else if (face === 'wow') { ctx.lineWidth = 8; ctx.strokeStyle = OUT; ell(24, -100, 24, 30, 0, '#54206b', true); }
  else if (face === 'smile') { ink('M-26 -124 Q30 -56 122 -128', null, OUT, 9); ink('M112 -140 Q126 -132 124 -118', null, OUT, 8); }
  else ink('M-22 -110 Q30 -90 90 -104', null, OUT, 8);
  // gözler: uyurken yandan tek göz, açılınca ikisi
  if (face === 'sneeze') { ink('M82 -296 L134 -262 L80 -236 M268 -296 L214 -262 L270 -232', null, OUT, 13); ink('M74 -330 Q104 -334 134 -308 M280 -330 Q246 -334 218 -308', null, '#5a47a5', 12); }
  else if (face === 'laugh') { ink('M78 -244 Q108 -296 138 -244 M204 -244 Q236 -300 270 -244', null, OUT, 12); for (const [a, k] of [[62, -1], [288, 1]]) { const u = (t * 1.7 + (k > 0 ? 0.5 : 0)) % 1; ell(a + k * u * 40, -250 + u * u * 90, 10, 14, k * 0.4, '#8fdcff', true); } }
  else if (face === 'wow' || face === 'smile') {
    const b = face === 'smile' && t % 1.7 < 0.13, lk = o.look || 0;
    ctx.lineWidth = 8; ctx.strokeStyle = OUT;
    for (const [a, r] of [[110, 32], [230, 38]]) {
      if (b) { ctx.beginPath(); ctx.arc(a, -266, r * 0.8, 0.2, Math.PI - 0.2); ctx.stroke(); continue; }
      ell(a, -262, r, r * 1.08, 0, '#fff', true); circ(a - 9 + lk * 10, -258, r * (face === 'wow' ? 0.42 : 0.6), '#ffb13d'); circ(a - 11 + lk * 10, -258, r * (face === 'wow' ? 0.24 : 0.36), OUT); circ(a - 16 + lk * 10, -268, r * 0.16, '#fff');
    }
    ink('M74 -326 Q104 -346 136 -326 M196 -326 Q232 -350 270 -326', null, '#5a47a5', 12);
  } else {
    ctx.lineWidth = 9; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(190, -255, 36, 0.2, Math.PI - 0.2); ctx.stroke();
    ink('M217 -231 L230 -218 M191 -217 L192 -199 M164 -230 L151 -217', null, OUT, 9);
    ink('M142 -300 Q190 -326 236 -300', null, '#5a47a5', 12);
  }
  // takke; hapşırınca fırlar, altından yosun saçlar görünür
  ctx.lineWidth = 8; ctx.strokeStyle = OUT;
  if (cap > 0.02) for (const [a, b, r] of [[250, -424, -0.4], [300, -436, -0.1], [350, -434, 0.2], [398, -420, 0.5]]) ell(a, b, 16, 34, r, '#7fd67a', true);
  ctx.save(); ctx.translate(330 - cap * 30, -408 - Math.sin(clamp(cap, 0, 1) * Math.PI * 0.5) * 210); ctx.rotate(0.12 - cap * 0.5);
  const C = 'M-150 30 C-120 -90 -20 -160 90 -130 C190 -110 240 -30 250 60 C190 -10 160 -20 150 20Z';
  ink(C, '#ff6b81', OUT, 9);
  ctx.save(); ctx.clip(paths.get(C)); ctx.rotate(0.35); for (let i = 0; i < 6; i++) { ctx.fillStyle = devStripe(i); ctx.fillRect(-190 + i * 70, -260, 36, 420); } ctx.restore();
  ink(C, null, OUT, 9); ink('M-168 34 Q-10 -30 160 24', null, OUT, 44); ink('M-168 34 Q-10 -30 160 24', null, '#fffaf0', 30);
  ctx.lineWidth = 8; ctx.strokeStyle = OUT; circ(252 + Math.sin(t * 1.4) * 8, 72, 30, '#fffaf0', true); ctx.restore();
  ctx.restore();
  if (face === 'sleep' && !o.quiet) for (let i = 0; i < 3; i++) {
    const u = (t * 0.35 + i / 3) % 1;
    ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); text('Z', x - 40 - u * 70 + Math.sin(u * 9) * 8, y - 280 * s - u * 110, 24 + u * 30, '#fff', { stroke: OUT, lw: 8 }); ctx.restore();
  }
}

/* Yakından ağız. Her şey ağzın sol kenarı m'ye göre çizilir (translate); open 0..1. Boğaz eğrisi dudağın, duvardaki
   deliğin ve mağaranın ortak kenarıdır. Hiçbir şey yarı saydam değildir: mağara, boğaz ile sağa kayan pembe halka arasında açılır. */
const devLip = open => lerp(560, 165, open);
const devRing = m => { const u = clamp((330 - m) / 330, 0, 1); return m > 330 ? 0 : 648 + 792 * u * u * (3 - 2 * u); };
function throatTo(top, d = 0) { ctx.quadraticCurveTo(310 - d, top + 40, 318 - d, top + 150); ctx.quadraticCurveTo(330 - d, 600, 250 - d, 712); }
// ağzın içi ve esnerken halı gibi açılan dil; rip: 0..1 dalgalanma
function drawDevMouth(open, t, rip) {
  const top = devLip(open);
  ctx.save(); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 712); ctx.quadraticCurveTo(60, 430, 4, top + 40); ctx.quadraticCurveTo(90, top, 200, top + 10); throatTo(top, 8); ctx.closePath();
  ctx.fillStyle = fade(top, 712, '#54206b', '#8e3b88', '#c9587f'); ctx.fill();
  ctx.save(); ctx.clip(); glow(330, 440, 230, '#ffb8f0cc'); ctx.restore();
  const L = lerp(250, -120, easeOut(clamp((open - 0.25) / 0.75, 0, 1))), tip = clamp((1 - open) / 0.75, 0, 1) * 34; // ucu açılırken yukarı kıvrık
  const wv = x => (rip > 0 ? Math.sin(x * 0.05 + t * 20) * rip * 13 : 0);
  ctx.beginPath(); ctx.moveTo(-260, 0); ctx.lineTo(308, 0); ctx.lineTo(308, top + 150); ctx.quadraticCurveTo(320, 600, 242, 712); ctx.lineTo(-260, 712); ctx.closePath(); ctx.clip();
  ctx.beginPath(); ctx.moveTo(340, 452);
  for (let x = 320; x > L + 110; x -= 24) ctx.lineTo(x, 451 + wv(x));
  ctx.lineTo(L + 110, 450 + wv(L + 110)); ctx.bezierCurveTo(L + 30, 446, L - 34, 500 - tip, L - 30, 572 - tip); ctx.bezierCurveTo(L - 28, 650 - tip * 0.4, L + 30, 692, L + 110, 692); ctx.lineTo(300, 694); ctx.closePath();
  ctx.fillStyle = fade(450, 700, '#ffb0c8', '#ff86aa', '#f0668f'); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.clip(); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(L + 70, 572 - tip * 0.4); ctx.quadraticCurveTo(L + 170, 584 + wv(60), 340, 572); ctx.lineWidth = 9; ctx.strokeStyle = '#d94f7c'; ctx.stroke();
  for (let i = 0; i < 16; i++) { const x = L + 60 + i * 34 + hash(i) * 12; ell(x, 490 + (i * 53) % 170 + wv(x), 8, 5, 0, '#ffd0de'); }
  ctx.beginPath(); ctx.moveTo(L + 110, 466); ctx.bezierCurveTo(L + 40, 464, L - 14, 510 - tip, L - 14, 560 - tip); ctx.lineWidth = 12; ctx.strokeStyle = '#ffffff66'; ctx.stroke();
  ctx.restore();
}
// yüz: sol kenarında ağız biçimli delik olan, dümdüz durmayan mor duvar. eye: { open 0..1, look } ya da null (uyuyor); joy: gıdıklanınca
function drawDevFace(open, t, eye, joy) {
  const top = devLip(open), sway = Math.sin(t * 2), br = Math.sin(open * Math.PI * 0.5) * 12;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(90, -20); ctx.bezierCurveTo(40, 20, 30, 40, 10, top - 120); ctx.lineTo(60, top + 30); ctx.quadraticCurveTo(120, top + 10, 200, top + 22); throatTo(top);
  ctx.lineTo(250, H + 20); ctx.lineTo(1500, H + 20); ctx.lineTo(1500, -20); ctx.closePath();
  ctx.fillStyle = devSkin(-20, H); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke();
  for (const [a, b, r, c] of [[470, 430, 250, '#ffffff30'], [700, 120, 230, '#4a3a9440'], [980, 560, 300, '#4a3a9440']]) glow(a, b, r, c);
  for (const [x, y, w] of [[520, 150, 75], [700, 330, 90], [480, 560, 85], [760, 560, 65], [860, 120, 65], [1100, 260, 75], [1200, 520, 80]]) ell(x, y, w, 16, 0, '#ffffff26');
  // kulak, çiller, gamze, yosun benekleri
  ink('M760 150 C700 40 900 10 930 140 C950 250 860 330 800 290 C760 260 800 210 770 190Z', '#a897ea', '#5a47a5', 10); ink('M800 150 C790 80 890 80 885 160 C880 210 840 220 842 250', null, '#5a47a5', 11);
  glow(470, 390, 95 + joy * 26, joy > 0 ? '#ff7fabee' : '#ff8fb5cc');
  for (const [a, b, c] of [[418, 330, 7], [452, 316, 8], [490, 326, 7], [436, 352, 6], [474, 350, 6]]) circ(a, b, c, '#5a47a566');
  ink('M372 300 q-22 60 6 118', null, '#5a47a5aa', 9);
  for (let i = 0; i < 5; i++) { const x = 610 + i * 32 + hash(i + 4) * 90, y = 440 + hash(i) * 150; ell(x, y, 26 + hash(i) * 16, 14, 0, '#7c69c8'); ell(x - 4, y - 3, 20 + hash(i) * 12, 9, 0, '#a896e6'); }
  // göz: kapalıyken kirpikli yay, gıdıklanınca gülen yay
  const k = eye ? eye.open : 0;
  if (k > 0.25) {
    ctx.save(); ctx.translate(440, 205);
    ell(0, 0, 78, 74, 0, '#9a8add'); ell(0, 4, 58, 54, 0, '#fff');
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 4, 58, 54, 0, 0, TAU); ctx.clip();
    circ(eye.look, 12, 33, '#ffb13d'); circ(eye.look - 3, 12, 20, OUT); circ(eye.look - 12, 0, 9, '#fff'); circ(eye.look + 8, 22, 4, '#fff');
    ctx.fillStyle = '#7a69c8'; ctx.beginPath(); ctx.moveTo(-70, -70); ctx.lineTo(70, -70); ctx.lineTo(70, lerp(62, -34, k)); ctx.quadraticCurveTo(0, lerp(78, -62, k), -70, lerp(62, -34, k)); ctx.closePath(); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 8; ctx.strokeStyle = OUT; ell(0, 4, 58, 54, 0, null, true); ctx.restore();
  } else if (joy > 0) { ctx.lineWidth = 11; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(440, 238, 48, Math.PI + 0.25, TAU - 0.25); ctx.stroke(); }
  else { ctx.lineWidth = 11; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(440, 205, 52, 0.2, Math.PI - 0.2); ctx.stroke(); ink('M487 231 L510 242 M463 254 L475 279 M429 258 L424 283 M395 235 L374 250', null, OUT, 11); }
  for (let i = 0; i < 7; i++) { const q = i / 6; ell(370 + q * 140, 140 - br - (k + joy) * 12 - Math.sin(q * Math.PI) * 30, 20, 13, (q - 0.5) * 0.8, i % 2 ? '#7fd67a' : '#5fc070'); }
  // yara bandı, çiçekli sarmaşık, uğur böceği, mantarlar, yosun
  ctx.save(); ctx.translate(640, 360); ctx.rotate(-0.5); box(-58, -17, 116, 34, 16, '#ffd3a6', OUT, 5); box(-19, -15, 38, 30, 4, '#fff1de'); for (const [a, b] of [[-8, -5], [8, -5], [-8, 6], [8, 6]]) circ(a, b, 2.4, '#d99a66'); ctx.restore();
  ink('M590 -10 C560 60 640 110 600 190 S640 250 612 280', null, '#3f9c55', 8);
  for (const [a, b, c] of [[586, 40, 0], [618, 96, 1], [606, 170, 0], [622, 236, 1]]) { ell(a + (c ? 16 : -16), b + 10, 15, 8, c ? 0.5 : -0.5, '#7fd67a'); for (let i = 0; i < 5; i++) { const an = i * TAU / 5 + t * 0.3; circ(a + Math.cos(an) * 9, b + Math.sin(an) * 9, 7, c ? '#ffe14d' : '#ff8fc0'); } circ(a, b, 5, c ? '#ff8f3c' : '#ffe14d'); }
  ctx.save(); ctx.translate(520 + Math.sin(t) * 20, 520); ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(-15, -3, 8, OUT); circ(0, -5, 15, '#ff4d5e', true); ink('M0 -20 V10', null, OUT, 3); for (const [a, b] of [[-7, -9], [7, -9], [-6, 2], [7, 2]]) circ(a, b, 2.8, OUT); ctx.restore();
  for (const [a, b, s] of [[610, H - 52, 1], [656, H - 44, 0.7]]) { ctx.save(); ctx.translate(a, b); ctx.scale(s, s); drawShroom('#fff3dc', '#ff5f7a'); ctx.restore(); }
  for (let i = 0; i < 14; i++) ell(430 + i * 80, H - 6 - hash(i) * 20, 66, 34, 0, i % 2 ? '#7fd67a' : '#5fc070');
  // uzaktaki devin aynı takkesi: kenarı ve ponponu
  const C = 'M150 -60 L150 6 Q440 62 760 18 L760 -60Z', E = 'M140 14 Q440 74 772 26';
  ink(C, '#ff6b81', OUT, 7); ctx.save(); ctx.clip(paths.get(C)); ctx.fillStyle = '#fff3e0'; for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(170 + i * 76, 0); ctx.rotate(0.4); ctx.fillRect(-16, -90, 32, 190); ctx.restore(); } ctx.restore();
  ink(E, null, OUT, 42); ink(E, null, '#fffaf0', 30);
  ctx.save(); ctx.translate(752, 20); ctx.rotate(-sway * 0.07); ink('M0 0 Q8 50 -32 76', null, OUT, 40); ink('M0 0 Q8 50 -32 76', null, '#ff6b81', 28); ctx.lineWidth = 7; ctx.strokeStyle = OUT; circ(-38, 92, 34, '#fffaf0', true); circ(-48, 82, 10, '#ffffff'); ctx.restore();
  ctx.restore();
}
function drawShroom(stem, cap) { ink('M-8 0 L-6 -30 H6 L8 0Z', stem, OUT, 4); ink('M-28 -26 Q0 -74 28 -26Z', cap, OUT, 4); circ(-9, -38, 4, '#ffffffdd'); circ(9, -42, 5, '#ffffffdd'); }
// burun, üst dudak, süt dişi: her zaman en önde. rim: gece/akşam kenar ışığı · nose, tooth: dokununca 1 → 0
function drawDevLips(open, t, rim, nose, tooth) {
  const top = devLip(open), n = Math.sin(nose * 22) * nose * 16;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const line = () => { ctx.beginPath(); ctx.moveTo(10, top - 120); ctx.bezierCurveTo(-190 + n, top - 170 - n, -210 + n, top - 10 - n, -60, top - 6); ctx.bezierCurveTo(-70, top + 40, -20, top + 58, 30, top + 40); ctx.quadraticCurveTo(120, top + 4, 200, top + 22); };
  line(); ctx.quadraticCurveTo(180, top - 90, 10, top - 120); ctx.closePath(); ctx.fillStyle = devSkin(-20, H); ctx.fill(); line(); ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke();
  const fl = 1 + Math.sin(open * Math.PI) * 0.25 + nose * 0.4; ell(-92 + n * 0.6, top - 44 - n * 0.6, 17 * fl, 12 * fl, 0.4, '#4b3a8c'); ell(-90 + n * 0.6, top - 118 - n * 0.6, 40, 18, -0.3, '#ffffff55');
  if (rim) {
    ctx.lineWidth = 9; ctx.strokeStyle = rim;
    ctx.beginPath(); ctx.moveTo(103, -20); ctx.bezierCurveTo(54, 20, 46, 38, 27, top - 114); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, top - 131); ctx.bezierCurveTo(-90 + n, top - 142 - n, -138 + n, top - 100 - n, -128 + n, top - 60 - n); ctx.stroke();
  }
  for (const [lw, c, d] of [[36, OUT, 0], [26, '#ff9dbd', 0], [6, '#ffd3e2', 5]]) {
    ctx.beginPath(); ctx.moveTo(-52 - d, top + 14 - d); ctx.bezierCurveTo(-50 - d, top + 52 - d, -10 - d, top + 62 - d, 36 - d, top + 46 - d); ctx.quadraticCurveTo(95 - d, top + 16 - d, 196 - d, top + 32 - d); ctx.quadraticCurveTo(300 - d, top + 52 - d, 306 - d, top + 154 - d); ctx.quadraticCurveTo(318 - d, 600, 240 - d, 726);
    ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke();
  }
  if (open > 0.35) { const z = clamp((open - 0.35) / 0.25, 0, 1); ctx.save(); ctx.translate(120, top + 36); ctx.rotate(Math.sin(t * 5) * 0.08 + Math.sin(tooth * 26) * tooth * 0.5); ctx.scale(1, z); box(-20, -6, 40, 50, 13, '#fffdf2', OUT, 5); box(-11, 2, 7, 26, 3, '#ffffff'); ctx.restore(); }
  ctx.restore();
}
function devRingPath(r) { ctx.beginPath(); ctx.moveTo(r - 60, -30); ctx.quadraticCurveTo(r + 10, 120, r + 18, 330); ctx.quadraticCurveTo(r + 26, 560, r - 50, 750); }
// alnın boğaza inen kenarı: mağara bunun sağında görünür
function devBrow(top) { ctx.moveTo(470, -30); ctx.bezierCurveTo(380, 20, 270, 60, 225, top + 30); }
/* Girişin tamamı. m: ağzın sol kenarı, r: sağa kayan halkanın yeri (0: daha kapalı), cave(): içerisi */
function drawDevEntry(m, open, r, t, o, cave) {
  const top = devLip(open);
  ctx.save(); ctx.translate(m, 0); drawDevMouth(open, t, o.rip); if (r < W + 40) drawDevFace(open, t, o.eye, o.joy); ctx.restore();
  if (r > m + 318) {
    ctx.save(); ctx.translate(m, 0); ctx.beginPath(); devBrow(top); throatTo(top); ctx.lineTo(250, H + 30); ctx.lineTo(W + 500, H + 30); ctx.lineTo(W + 500, -30); ctx.closePath(); ctx.translate(-m, 0); ctx.clip();
    devRingPath(r); ctx.lineTo(-50, 750); ctx.lineTo(-50, -30); ctx.closePath(); ctx.clip();
    cave();
    devRingPath(r - 26); ctx.lineWidth = 60; ctx.strokeStyle = '#1a144055'; ctx.stroke(); // halkanın yumuşak gölgesi
    ctx.translate(m, 0); ctx.beginPath(); devBrow(top); ctx.lineWidth = 16; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.lineCap = 'round';
    for (const [lw, c] of [[40, OUT], [29, '#ff9dbd'], [7, '#ffd3e2']]) { devRingPath(r); ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke(); }
    ctx.restore();
  }
  ctx.save(); ctx.translate(m, 0); drawDevLips(open, t, o.rim, o.nose, o.tooth); ctx.restore();
}

/* Mağaranın içi, beş derinlik: ışıklı odalar, devin kaburgaları, ateş böcekli sarkıtlar, kristaller ve mantarlar, yol.
   edge: giriş halkasının yeri (kristaller içeri girildikçe birer birer yanar) · hop: diskoda 0..1 zıplama */
function drawCaveRoom(sc, t, edge = 1e4, hop = 0) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = fade(0, 440, '#2c2466', '#54399e', '#a06bd0'); ctx.fillRect(0, 0, W, ROAD_TOP + 5);
  const row = (par, gap, over, f) => { for (let k = Math.floor(sc * par / gap) - 1; k * gap - sc * par < Math.min(W + over, edge + 170); k++) { const x = k * gap - sc * par; ctx.save(); ctx.translate(x, 0); f(k, x); ctx.restore(); } };
  row(0.12, 520, 400, () => { ell(200, 330, 170, 150, 0, '#7a52b8'); ell(200, 340, 140, 125, 0, '#9d6fd6'); glow(200, 350, 150, '#ffb8f066'); ell(140, 420, 60, 50, 0, '#6a4bb0'); ell(270, 425, 70, 46, 0, '#6a4bb0'); });
  row(0.28, 330, 300, () => { ink('M-60 -30 Q70 170 20 450', null, '#33296f', 62); ink('M-60 -30 Q70 170 20 450', null, '#6a49ad', 50); ink('M-70 -30 Q58 170 8 450', null, '#8a63cc', 12); });
  row(0.4, 210, 200, k => {
    const h = 60 + hash(k + 2) * 110; ctx.translate(hash(k) * 80, 0);
    ctx.beginPath(); ctx.moveTo(-46, -5); ctx.quadraticCurveTo(-10, h * 0.5, 0, h); ctx.quadraticCurveTo(12, h * 0.5, 50, -5); ctx.closePath(); ctx.fillStyle = '#40327f'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#2a205c'; ctx.stroke();
    const gy = 80 + hash(k + 6) * 120 + Math.sin(t * 2 + k) * 5;
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#8fe9ff66'; ctx.beginPath(); ctx.moveTo(90, -5); ctx.lineTo(90, gy); ctx.stroke(); glow(90, gy, 34, '#9ff5ffcc'); circ(90, gy, 6, '#e8ffff');
  });
  row(0.55, 150, 100, (k, x) => {
    const x1 = hash(k + 5) * 60, on = clamp((edge - x - x1 - 90) / 170, 0, 1), s = (0.7 + hash(k) * 0.9) * (0.75 + 0.25 * on + Math.sin(on * Math.PI) * 0.22);
    ctx.translate(x1, 424 - Math.abs(Math.sin(t * 6.5 + k)) * hop * 12);
    if (((k % 4) + 4) % 4 === 3) { if (on > 0) glow(0, -32, 80 * on, '#8dffb888'); for (const [a, q] of [[-22, 0.8], [8, 1.2], [36, 0.65]]) { ctx.save(); ctx.translate(a, 0); ctx.scale(q * (0.8 + on * 0.2), q * (0.8 + on * 0.2)); drawShroom('#e9fff2', fade(-74, -26, '#c9ffd9', '#4fd98f')); ctx.restore(); } return; }
    const c = ['#ff8fd0', '#6fe9ff', '#ffe27a'][((k % 3) + 3) % 3];
    if (on > 0) glow(0, -29, 90 * s * on, c + '88');
    ctx.scale(s, s); drawCrystal(c);
  });
  ctx.restore();
}
function drawCrystal(c) {
  for (const [dx, a, d, e, h] of [[-16, -0.35, 'M-13 4 L-13 -38 L0 -52 L13 -38 L13 4Z', 'M-5 -2 L-5 -34', 52], [16, 0.35, 'M-13 4 L-13 -32 L0 -46 L13 -32 L13 4Z', 'M-5 -2 L-5 -28', 46], [0, 0, 'M-13 4 L-13 -66 L0 -80 L13 -66 L13 4Z', 'M-5 -2 L-5 -62', 80]]) {
    ctx.save(); ctx.translate(dx, 0); ctx.rotate(a); ink(d, fade(-h, 0, '#ffffff', c, shade(c, -0.25)), OUT, 4); ink(e, null, '#ffffffaa', 4); ctx.restore();
  }
}
// far: tam bir şeridi aydınlatır (900 px'te yarı yüksekliği 44); (x, y) lambanın yeri, y1 ışığın ucu
function drawHeadlight(x, y, y1, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  for (const [k, c] of [[1, '#ffb84366'], [0.62, '#ffd96a77']]) {
    const g = ctx.createLinearGradient(x, 0, 940, 0); g.addColorStop(0, c); g.addColorStop(0.78, c); g.addColorStop(1, c.slice(0, 7) + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(940, y1 - 44 * k); ctx.lineTo(940, y1 + 44 * k); ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// karanlıkta tek göz çifti. o: { col, ry: basıklık, lid: 0..1 kapak, slit: kedi gözü, wide: göz bebeği küçülür (şaşkın) }
function eyePair(r, gap, t, o = {}) {
  const { col = '#ffe98a', ry = 1, slit = false, wide = false } = o, lid = o.blink ? 1 : o.lid || 0;
  for (const d of [-1, 1]) {
    ctx.save(); ctx.translate(d * gap, 0); ctx.lineWidth = Math.max(3.5, r * 0.14); ctx.strokeStyle = OUT;
    if (lid > 0.9) { ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.8, 0.25, Math.PI - 0.25); ctx.lineWidth += 5; ctx.stroke(); ctx.lineWidth -= 5; ctx.strokeStyle = col; ctx.stroke(); ctx.restore(); continue; }
    ell(0, 0, r, r * ry, 0, col, true);
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, r, r * ry, 0, 0, TAU); ctx.clip();
    if (slit) ell(-r * 0.12, 0, r * (wide ? 0.42 : 0.2), r * 0.78, 0, OUT); else circ(-r * (wide ? 0.1 : 0.22), 0, r * (wide ? 0.28 : 0.46), OUT);
    circ(-r * 0.36, -r * 0.24, r * 0.15, '#fff');
    if (lid > 0) { ctx.fillStyle = '#4a3a94'; ctx.fillRect(-r, -r * ry - 2, r * 2, r * ry * 2 * lid); ctx.fillStyle = OUT; ctx.fillRect(-r, -r * ry - 4 + r * ry * 2 * lid, r * 2, 5); }
    ctx.restore(); ell(0, 0, r, r * ry, 0, null, true); ctx.restore();
  }
}
/* Mağaranın altı sakini. eyes(t, wide): karanlıkta görünen, beklenenin tersini düşündüren gözleri · draw(t): kendisi (ctx ayaklarında)
   h: boyu, s: mağaradaki ölçeği · say: anlatıcı · snd: sesi */
const blinkAt = (t, i = 0) => (t * 0.42 + i * 0.37) % 1 < 0.05;
const CAVE_PALS = {
  salyangoz: { h: 86, s: 1.5, say: 'Aa, salyangozmuş!', snd: () => Snd.squeak(), // kocaman korkunç gözler → minik salyangoz
    eyes(t, wide) { eyePair(44, 50, t, { col: '#ffb13d', wide, blink: blinkAt(t) }); if (!wide) { ink('M-104 -44 L-14 -14 M104 -44 L14 -14', null, OUT, 20); ink('M-104 -44 L-14 -14 M104 -44 L14 -14', null, '#5a47a5', 11); } },
    draw: drawSnail },
  yarasa: { h: 132, s: 1, say: 'Aa, yarasalarmış!', snd: () => { Snd.squeak(); Snd.tone(1900, 0.12, { type: 'triangle', vol: 0.12, slide: 2700, delay: 0.2 }); }, // üst üste üç çift göz → tek atkıya sarılı yarasalar
    eyes(t, wide) { for (const i of [0, 1, 2]) { ctx.save(); ctx.translate(Math.sin(t * 2 + i) * 6, (i - 1) * 52); eyePair(20, 25, t, { col: ['#ffe98a', '#ffc4de', '#b4e0ff'][i], wide, blink: blinkAt(t, i) }); ctx.restore(); } },
    draw: drawBats },
  kostebek: { h: 124, s: 1.15, say: 'Aa, uykucu köstebekmiş!', snd: () => Snd.tone(420, 0.7, { type: 'triangle', vol: 0.14, slide: 210, vib: [5, 14] }), // uykulu gözler → pijamalı köstebek
    eyes(t, wide) { eyePair(34, 42, t, { lid: wide ? 0 : 0.55 + Math.sin(t * 1.6) * 0.16, wide }); if (!wide) for (const i of [0, 1]) { const u = (t * 0.5 + i / 2) % 1; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); text('z', 70 + u * 34, -44 - u * 56, 26 + u * 14, '#fff', { stroke: OUT, lw: 7 }); ctx.restore(); } },
    draw: drawMole },
  hayalet: { h: 122, s: 1.05, say: 'Aa, civcivmiş!', snd: () => { for (let k = 0; k < 3; k++) Snd.tone(2300, 0.08, { vol: 0.14, slide: 3300, delay: k * 0.12 }); }, // baş aşağı gözler → çarşafın altında civciv
    eyes(t, wide) { ctx.save(); ctx.rotate(Math.PI + Math.sin(t * 2) * 0.12); eyePair(32, 38, t, { lid: wide ? 0 : 0.3, wide, blink: blinkAt(t) }); ink('M-66 -30 L-78 -44 M-46 -40 L-50 -58 M66 -30 L78 -44 M46 -40 L50 -58', null, OUT, 6); ctx.restore(); },
    draw: drawGhostChick },
  tirtil: { h: 92, s: 1.25, say: 'Aa, tırtılmış!', snd: () => { for (let k = 0; k < 5; k++) Snd.tone(500 + k * 110, 0.09, { type: 'triangle', vol: 0.13, delay: k * 0.07 }); }, // dalgalanan bir sürü göz → tek çorapları takmış tırtıl
    eyes(t, wide) { for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate((i - 2) * 64, Math.sin(t * 3 - i * 0.9) * 30); eyePair(16, 18, t, { col: ['#c9ffb0', '#b4e0ff', '#fff0a6', '#ffc4de', '#dccbff'][i], wide, blink: blinkAt(t, i) }); ctx.restore(); } },
    draw: drawCaterpillar },
  yavrukedi: { h: 106, s: 1.25, say: 'Aa, yavru kediymiş!', snd: () => Snd.animal({ dur: 0.55, vol: 0.2, att: 0.05, rel: 0.2, f: [[0, 640], [0.35, 980], [1, 620]], fo: [[1100, 5, 1], [2200, 7, 0.6]], fm: [[0, 0.7], [0.4, 1.2], [1, 0.8]] }), // yeşil gözler, HRRR → mırlayan yavru kedi
    eyes(t, wide) { eyePair(36, 44, t, { col: '#9dff8a', slit: true, wide, blink: blinkAt(t) }); if (!wide) { ctx.save(); ctx.translate(Math.sin(t * 40) * 2, 74); text('HRRR…', 0, 0, 34, '#9dff8a', { stroke: OUT, lw: 9 }); ctx.restore(); } },
    draw: drawKitten },
};
function drawSnail(t, lamp) {
  if (lamp) for (const d of [-1, 1]) { ctx.save(); ctx.globalAlpha *= 0.5; ctx.translate(-40 + d * 12, -74); ctx.rotate(Math.sin(t * 2 + d) * 0.12); ink('M0 0 L-110 -36 L-110 14Z', '#fff6b0', null); ctx.restore(); } // antenlerinde farlar
  ink('M-58 0 C-70 -26 -54 -46 -38 -40 C-20 -34 -20 -10 0 -8 H46 Q62 -6 60 0Z', '#ffd08a', OUT, 5); ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(14, -34, 33, '#ff8fc0', true);
  ctx.beginPath(); for (let a = 0; a < 11; a += 0.4) ctx.lineTo(14 + Math.cos(a) * a * 2.5, -34 + Math.sin(a) * a * 2.5); ctx.stroke();
  ink('M-50 -38 L-56 -66 M-38 -38 L-28 -66', null, OUT, 6); ctx.lineWidth = 4; for (const x of [-56, -28]) { circ(x, -72, 12, '#fff6b0', true); circ(x - 3, -72, 4, OUT); }
  ink('M-58 -18 Q-50 -8 -40 -16', null, OUT, 4); circ(-38, -25, 5, '#ff8fb5aa');
}
function drawBats(t) {
  for (let i = 0; i < 3; i++) {
    const c = ['#8b7be0', '#e07bb8', '#6fb8e8'][i], f = Math.sin(t * 9 + i) * 0.24;
    ctx.save(); ctx.translate(Math.sin(t * 3 + i) * 4, -24 - i * 38);
    for (const d of [-1, 1]) { ctx.save(); ctx.scale(d, 1); ctx.translate(18, 0); ctx.rotate(f); ink('M0 0 Q22 -26 48 -8 Q38 4 28 0 Q22 12 0 10Z', c, OUT, 4); ctx.restore(); }
    ink('M-16 -14 L-14 -30 L-4 -20Z M16 -14 L14 -30 L4 -20Z', c, OUT, 4); ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(0, 0, 21, c, true);
    for (const d of [-8, 8]) { circ(d, -3, 6, '#fff'); circ(d - 1, -3, 3, OUT); } ink('M-5 8 h10 l-2 5 l-2 -5', '#fff', OUT, 2.5); ctx.restore();
  }
  ctx.save(); ctx.translate(0, -4); // hepsine birden sarılı atkı
  for (const d of ['M-24 -44 Q0 -32 24 -46', 'M-24 -6 Q0 6 24 -8', 'M22 -8 L36 24']) { ink(d, null, OUT, 18); ink(d, null, '#ff4d5e', 11); ctx.setLineDash([7, 9]); ctx.lineCap = 'butt'; ink(d, null, '#fff', 11); ctx.setLineDash([]); ctx.lineCap = 'round'; }
  ink('M30 26 l-2 9 M36 26 v9 M42 26 l2 9', null, '#ff4d5e', 4); ctx.restore();
}
function drawMole(t) {
  ink('M-34 0 C-46 -70 -26 -96 0 -96 C28 -96 46 -70 34 0Z', '#8a6a5a', OUT, 5); ink('M-38 0 C-40 -24 -40 -40 -34 -50 Q0 -36 34 -50 C40 -40 40 -20 36 0Z', '#7ec8ff', OUT, 5);
  ink('M-18 -42 V-2 M0 -42 V-2 M18 -42 V-2', null, '#ffffffcc', 5);
  for (const d of [-1, 1]) { ctx.save(); ctx.scale(d, 1); ink('M32 -38 Q56 -30 50 -12', null, OUT, 16); ink('M32 -38 Q56 -30 50 -12', null, '#7ec8ff', 9); circ(50, -10, 8, '#ffc7b0'); ctx.restore(); }
  ink('M-13 -74 q6 6 12 0 M4 -74 q6 6 12 0', null, OUT, 4); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ell(-2, -62, 12, 8, 0, '#ff8fb5', true); ink('M-9 -50 q7 6 14 0', null, OUT, 3.5);
  ctx.save(); ctx.translate(0, -82); ctx.rotate(Math.sin(t * 2.4) * 0.03); ink('M-32 -2 Q-10 -46 40 -30 Q56 -18 60 4 Q36 -18 30 2Z', '#ff6b81', OUT, 5); ink('M-36 0 Q0 -16 34 2', null, OUT, 13); ink('M-36 0 Q0 -16 34 2', null, '#fff', 7); ctx.lineWidth = 3; circ(60, 8, 9, '#fff', true); ctx.restore();
}
function drawGhostChick(t) {
  ink('M-9 -8 V0 l-7 3 M-9 0 l5 3 M9 -8 V0 l-7 3 M9 0 l5 3', null, '#ff8f3c', 5); ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(0, -34, 28, '#ffe14d', true); ink('M-26 -38 l-15 6 l14 6Z', '#ff8f3c', OUT, 4);
  circ(-13, -44, 5, OUT); circ(-14.5, -46, 1.8, '#fff'); circ(-4, -32, 5, '#ff8fb5aa');
  ctx.save(); ctx.translate(8, -34); ctx.rotate(Math.sin(t * 12) * 0.18); ink('M0 0 q16 2 18 -12 q2 20 -14 22Z', '#ffc93a', OUT, 4); ctx.restore();
  ctx.save(); ctx.translate(15, -34 + Math.sin(t * 5) * 2); ctx.rotate(0.3 + Math.sin(t * 2.5) * 0.05); ink('M-42 -16 C-48 -86 44 -88 42 -16 l-10 9 l-11 -10 l-11 11 l-10 -11 l-11 11 l-11 -10 l-10 8Z', '#ffffff', OUT, 5); for (const d of [-15, 12]) ell(d, -46, 7, 10, 0, OUT); ell(-2, -26, 6, 8, 0, OUT); ctx.restore(); // hayalet sandığımız çarşaf
}
function drawCaterpillar(t) {
  const C = ['#8de06a', '#6fd0f0', '#ffd84d', '#ff9ccf', '#b99bff'], S = ['#ff4d5e', '#ffd23f', '#58b8ff', '#ff8f3c', '#6fdc7a'];
  for (let i = 4; i >= 0; i--) {
    const cx = -50 + i * 32, cy = -34 - Math.abs(Math.sin(t * 4 + i * 0.9)) * 16;
    for (const d of [-8, 8]) { const c = S[(i * 2 + (d > 0 ? 1 : 0)) % 5]; ctx.lineCap = 'round'; for (const [lw, col] of [[13, OUT], [6, C[i]]]) { ctx.beginPath(); ctx.moveTo(cx + d, cy + 14); ctx.lineTo(cx + d, -8); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke(); } box(cx + d - 7, -17, 13, 15, 4, c, OUT, 3.5); ell(cx + d - 3, -3, 9, 5, 0, c); }
    ctx.lineWidth = 5; ctx.strokeStyle = OUT; circ(cx, cy, i ? 21 : 27, C[i], true);
    if (i) continue;
    ctx.save(); ctx.translate(cx, cy); ink('M-9 -24 q-3 -14 -10 -20 M9 -24 q3 -14 10 -20', null, OUT, 5); ctx.lineWidth = 4; for (const d of [-1, 1]) { circ(d * 20, -46, 6, '#ff6b81', true); circ(d * 9 - 2, -4, 7, '#fff'); circ(d * 9 - 4, -4, 3.4, OUT); }
    ink('M-9 9 q7 9 15 0', null, OUT, 4); circ(-18, 7, 4, '#ff8fb5aa'); ctx.restore();
  }
}
function drawKitten(t) {
  const C = '#ffb35c';
  ctx.save(); ctx.translate(30, -14); ctx.rotate(Math.sin(t * 4) * 0.16); ink('M0 0 C40 4 36 -42 20 -52', null, OUT, 18); ink('M0 0 C40 4 36 -42 20 -52', null, C, 10); ctx.restore();
  ink('M-32 0 C-40 -44 34 -48 38 0Z', C, OUT, 5); ell(-4, -12, 18, 14, 0, '#fff3dc'); for (const d of [-18, 12]) ell(d, -3, 12, 7, 0, '#fff3dc', true);
  ctx.save(); ctx.translate(-2, -58); ctx.rotate(Math.sin(t * 2.2) * 0.07);
  ink('M-38 -12 L-36 -46 L-12 -30 M38 -12 L36 -46 L12 -30', C, OUT, 5); ink('M-31 -20 L-31 -36 L-19 -28Z M31 -20 L31 -36 L19 -28Z', '#ff9ccf', null); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ell(0, 0, 42, 34, 0, C, true);
  ink('M-6 -30 v12 M6 -30 v12 M-38 -4 h11 M38 -4 h-11', null, '#e0812a', 5);
  for (const d of [-16, 16]) { ctx.lineWidth = 4; ctx.strokeStyle = OUT; ell(d, -3, 9.5, 11, 0, '#9dff8a', true); ell(d, -3, 4.6, 8.5, 0, OUT); circ(d - 3, -7, 2.6, '#fff'); }
  ink('M-5 9 h10 l-5 6Z', '#ff7fa8', OUT, 3); ink('M0 15 q-6 8 -12 2 M0 15 q6 8 12 2', null, OUT, 3.5); ink('M-22 10 l-24 -3 M-22 15 l-23 4 M22 10 l24 -3 M22 15 l23 4', null, OUT, 2.5); circ(-28, 12, 6, '#ff8fb588'); circ(28, 12, 6, '#ff8fb588');
  ctx.restore();
}
// (x, y) ayakları; k: boy katı; lamp: salyangozun farları yansın mı
function drawPal(who, x, y, k, t, rot = 0, sq = 0, flip = 1, lamp = true) {
  const p = CAVE_PALS[who], s = p.s * k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * flip * (1 + sq * 0.5), s * (1 - sq * 0.5)); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; p.draw(t, lamp); ctx.restore();
}

// ---- disko: küçük dilden sarkan ayna top, dans pisti
const DISCO = ['#ff6fb5', '#ffd23f', '#58d7ff', '#8dff8a', '#b98cff'], BALL = { x: 640, y: 205, r: 62 };
function drawDanceFloor(sc, beat, a) {
  const b = Math.floor(beat), u = 1 - Math.pow(beat - b, 2) * 0.6;
  ctx.save();
  for (let l = 0; l < 3; l++) for (let k = Math.floor(sc / 150) - 1; k * 150 - sc < W; k++) {
    ctx.globalAlpha = a * (0.36 + 0.34 * ((k + l + b) & 1 ? u : 1 - u)); box(k * 150 - sc + 5, [438, 522, 616][l], 140, [72, 82, 76][l], 14, DISCO[((k * 2 + l * 3) % 5 + 5) % 5]);
  }
  ctx.restore();
}
function drawMirrorBall(x, y, r, t) {
  const spin = (t * 0.8) % 0.3, b = Math.floor(t * 2), n = 4;
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 62, r / 62);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU); ctx.clip(); ctx.fillStyle = fade(-62, 62, '#ffffff', '#b9c6ee', '#7a83c9'); ctx.fillRect(-62, -62, 124, 124);
  for (let j = -n; j <= n; j++) for (let i = -5; i <= 5; i++) { const w = Math.sqrt(Math.max(0, 3844 - j * j * 196)); if (hash(i * 7 + j * 13 + b) < 0.4) { ctx.fillStyle = DISCO[((i + j + b) % 5 + 5) % 5]; ctx.fillRect(Math.sin(i * 0.3 + spin) * w - 6, j * 14 - 6, 12, 12); } }
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#4c4f8a88'; ctx.beginPath();
  for (let j = -n; j <= n; j++) { ctx.moveTo(-62, j * 14 - 7); ctx.lineTo(62, j * 14 - 7); }
  for (let i = -5; i <= 5; i++) { const w = Math.abs(Math.sin(i * 0.3 + spin)) * 62; ctx.moveTo(w, 0); ctx.ellipse(0, 0, w, 62, 0, 0, TAU); }
  ctx.stroke(); ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = OUT; circ(0, 0, 62, null, true); glint(-26, -28, 20 + Math.sin(t * 5) * 4); ctx.restore();
}
// yumuşak ışınlar ve gezinen benekler (yanıp sönen ışık yok); drop 0..1: top iniyor
function drawDiscoLights(t, a, y) {
  ctx.save(); ctx.globalAlpha = 0.24 * a;
  for (let i = 0; i < 10; i++) { ctx.save(); ctx.translate(BALL.x, y); ctx.rotate(t * 0.5 + i * TAU / 10); ctx.fillStyle = DISCO[i % 5]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(820, -46); ctx.lineTo(820, 46); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.globalAlpha = 0.6 * a;
  for (let i = 0; i < 16; i++) { const an = i * 2.4 + t * 0.7; ell(BALL.x + Math.cos(an) * (200 + i * 30), 250 + Math.sin(an * 1.3) * 150, 20, 12, an, DISCO[i % 5]); }
  ctx.restore();
}
// küçük dil: diskoda ucunda ayna top, yoksa yumuşacık bir damla
function drawUvula(y, sway, t, ball) {
  ctx.save(); ctx.translate(BALL.x, -10); ctx.rotate(sway); ctx.lineCap = 'round';
  for (const [lw, c] of [[ball ? 14 : 44, OUT], [ball ? 7 : 32, '#ff9dbd']]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, ball ? y - 45 : y); ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke(); }
  if (ball) drawMirrorBall(0, y + 10, BALL.r, t); else { ctx.lineWidth = 6; ctx.strokeStyle = OUT; circ(0, y + 14, 36, '#ff9dbd', true); circ(0, y - 14, 15, '#ff9dbd'); ell(-13, y + 4, 8, 13, 0.4, '#ffffff99'); }
  ctx.restore();
}
// hapşırık bulutunun topakları (hiç saydam değil)
const puffCol = i => ['#ffd1e8', '#d9f2ff', '#ffffff', '#ffffff'][i % 4];
function drawPuffs(x, y, rx, ry, r, n, seed, t) {
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, d = Math.sqrt((i + 0.5) / n); circ(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, r * (0.75 + hash(i + seed) * 0.5) * (1 + Math.sin(t * 9 + i) * 0.04), puffCol(i)); }
}
// parti anılarının resimleri (konuşma balonunun içinde, ortası 0,0)
function drawMemoDev(face) { ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU); ctx.clip(); ctx.fillStyle = '#9fe0ff'; ctx.fillRect(-46, -46, 92, 92); drawFarGiant(-22, 34, 0.14, 0, face, { cap: 0.35 }); circ(-33, 20, 8, '#fff'); circ(-24, 28, 7, '#ffd1e8'); }

/* ---- 3: "Uyuyan Dev". Bölümler (sırası plan'da): in ağza giriş · eyes1 duvardaki gözler (korna) · show1 kim olduğu ·
   eyes2 şeritteki gözler (ışık, sonra korna; C'de hırsız) · show2 · disco · tickle gıdıklanma · out hapşırık ya da kahkaha.
   Bölümler arası ortak: bt bölümün süresi, sc0 bölüm başındaki scroll, late girişte uzayan süre (gözlerden düşülür). */
const Cave = {
  on: false, dead: false, phase: '', met: [], old: [], gap: null,
  force: null, // denemeler için: { awake, first, laugh, heykel, owners: [...] }

  // uzaktaki dev tepelerin ardından doğrulur; maceraya kadar uyur
  rise() {
    Object.assign(this, { phase: 'far', riseT: 0, sinkT: -1, fs0: Drive.scroll, snortT: 0, out: 0 });
    this.gap = { from: Drive.scroll * 0.55 + 780, to: Drive.scroll * 0.55 + 1900, k: 0 }; // yüzünün önünden geçecek ağaçlar
    Snd.tone(48, 0.9, { type: 'sawtooth', vol: 0.3, slide: 80, filter: 240, attack: 0.1 }); Snd.noise(0.8, { freq: 220, vol: 0.35, attack: 0.1 });
    Drive.shake = Math.max(Drive.shake, 0.8);
    Story.later(0.8, () => Snd.snore(), this);
    if (Story.ep === 'C') return; // hırsızlık sürüyor: söz hırsızın
    Drive.voice.say('Uyuyan dev!', 1, { ttl: 2, ok: () => this.phase === 'far' });
    Story.later(2.5, () => { if (this.phase === 'far') { Snd.snore(); comic('HORRR!', this.farX() - 60, 250, '#b9a8f0', 74); } }, this);
  },
  start(c) {
    const f = this.force || {}, C = c.ep === 'C', visit = Macera.tick('dev'), opt = (k, v) => (f[k] === undefined ? v : f[k]);
    this.force = null;
    if (this.phase !== 'far') Object.assign(this, { riseT: 9, fs0: Drive.scroll, snortT: 0, noFar: true }); else this.noFar = false;
    Object.assign(this, { c, C, sinkT: 0, late: 0, pals: [], shards: null, tile: null, eye: null, still: false, dim: 0, cone: 0, aim: 0, lit: 0, uvY: -90, uvSway: 0, discoA: 0,
      rip: 0, nose: 0, tooth: 0, joy: 0, stare: 0, yawnX: -1e4, said: false, spoke: false, lid: 0, echoT: 0, wave: null, puffK: 0, ballT: 0, was: -1, moved: -1, streak: 0, steer: 0, found: [], met: [], stepT: 0, stepN: 0, blast: null,
      awake: opt('awake', visit > 1 && visit % 2 === 0), laugh: opt('laugh', visit > 1 && (visit + 1 >> 1) % 2 === 0) });
    const two = C || c.un.laneEyes, first = !C && opt('first', visit > 1 && (visit >> 1) % 2 === 1);
    this.first = first;
    this.plan = ['in', ...(first ? ['disco'] : []), ...(C ? [] : ['eyes1', 'show1']), ...(two ? ['eyes2', 'show2'] : []), ...(first ? [] : ['disco']), 'tickle', 'out'];
    // göz sahipleri: hepsi görülene kadar yinelenmez. Daha önce tanışılanlar dansa kendiliğinden katılır
    const all = Object.keys(CAVE_PALS), known = Macera.dealt('sahip').filter(k => all.includes(k)); // kayıt bozulmuş olabilir
    this.owners = C ? ['findik'] : [f.owners ? f.owners[0] : Macera.deal('sahip', all), ...(two ? [f.owners ? f.owners[1] : Macera.deal('sahip', all)] : [])];
    this.old = known.filter(k => !this.owners.includes(k)).slice(-2);
    this.game = opt('heykel', c.un.heykel && Macera.tick('heykel') % 2 === 1) ? 'heykel' : 'yildiz';
    this.base = c.step ? 0.15 : 0; // C'de çubuğun ilk parçası hırsızlığın
    this.step = -1; Music.play('sinsi'); this.next();
    Snd.tone(82, 0.7, { type: 'sawtooth', vol: 0.2, slide: 58, filter: 300, vib: [18, 10], attack: 0.1 }); // Hrmm…
  },
  stop() { this.on = false; this.phase = ''; Story.still = 0; },

  next() {
    this.phase = this.plan[++this.step]; this.bt = 0; this.sc0 = Drive.scroll; this.sub = 0;
    const p = this.phase, C = ADV_T.cave;
    if (p === 'eyes1' || p === 'eyes2') this.openEyes(p === 'eyes2');
    else if (p === 'show1' || p === 'show2') this.reveal();
    else if (p === 'disco') this.party();
    else if (p === 'tickle') { Story.scrollV = ADV_T.holdV; Music.stop(); this.word = 0; }
    this.nominal = { in: C.enter, eyes1: C.eyes1Max, show1: C.reveal1, eyes2: C.eyes2Max, show2: C.reveal2, disco: C.disco, tickle: C.sneeze, out: C.land }[p];
  },
  get inside() { return this.step > 0 && this.phase !== 'out'; }, // mağaranın içinde (giriş ve çıkış değil)
  get mouthX() { const m = 1490 - (Drive.scroll - this.sc0); return m > 0 ? m : m - m * m * 0.028; }, // araba geçince boğaz hızla arkada kalır
  get wall() { return this.phase === 'in' ? clamp(this.mouthX + 110, 0, W + 20) : W + 20; }, // yüzünün başladığı yer
  get open() { // esneme
    const m = this.mouthX, e = u => u * u * (3 - 2 * u);
    return this.awake ? 0.03 + 0.97 * e(clamp((this.yawnX - m) / 230, 0, 1)) : clamp(m > 960 ? 0.32 * e(clamp((1470 - m) / 510, 0, 1)) : lerp(0.32, 1, easeOut(clamp((960 - m) / 530, 0, 1))), 0.02, 1);
  },
  carBusy() { return Drive.z > 0 || Drive.vz > 0; },

  update(dt) {
    if (!this.phase) return;
    for (const k of ['rip', 'nose', 'tooth', 'joy', 'streak', 'snortT']) this[k] = Math.max(0, (this[k] || 0) - dt * (k === 'streak' ? 0.9 : k === 'joy' ? 0.8 : 1.4));
    this.riseT += dt; if (this.gap) this.gap.k = clamp(this.riseT / ADV_T.cave.riseT, 0, 1);
    if (this.sinkT >= 0) this.sinkT += dt;
    if (this.phase === 'far') { const x = this.farX() + 130; Story.target({ x, y: 340, r: 100, mod: this, f: () => { this.snortT = 1; Snd.snore(); addP({ kind: 'text', str: 'HORRR!', x: x - 150, y: 280, vy: -50, size: 40, life: 1, col: '#cbbcff', rot: -0.1 }); } }); return; }
    this.bt += dt; this.echoT -= dt;
    this['on_' + this.phase](dt, this.bt);
    if (!this.phase || this.phase === 'out') return;
    const C = ADV_T.cave;
    if (this.inside) this.roomLife(dt);
    // çubuk: biten bölümler + bu bölümün dolan kısmı
    Story.beat(this.base + (1 - this.base) * (this.step + clamp(this.bt / this.nominal, 0, 0.98)) / (this.plan.length - 1), 1);
  },

  // ---- giriş
  on_in(dt) {
    const m = this.mouthX, C = ADV_T.cave;
    if (this.awake) { // gözünü açar, arabaya bakar, göz kırpar, ancak sonra "Aaaa"
      const st = m > C.stareAt ? 0 : this.stare += dt;
      Story.scrollV = m > C.stareAt ? C.awakeV : st < C.stare ? C.stareV : ADV_T.holdV;
      this.lid = clamp(st / 0.22, 0, 1) * (st > C.stare - 0.5 && st < C.stare - 0.1 ? Math.abs(Math.cos((st - C.stare + 0.5) / 0.4 * Math.PI)) : 1);
      if (st > 0 && !this.sub) { this.sub = 1; Snd.tone(300, 0.35, { type: 'sine', vol: 0.18, slide: 620, vib: [10, 20] }); }
      if (st > C.stare - 0.35 && this.sub === 1) { this.sub = 2; Snd.ding(); }
      if (st >= C.stare && this.sub === 2) { this.sub = 3; this.yawnX = m; Snd.animal({ dur: 1.1, vol: 0.26, att: 0.15, rel: 0.35, f: [[0, 120], [0.3, 170], [1, 140]], vib: [5, 5], fo: [[720, 4, 1], [1150, 6, 0.7], [2400, 9, 0.12]] }); }
      this.late = Math.max(0, this.bt - C.enter);
    } else if (m < 1000 && !this.sub) { this.sub = 3; Snd.yawn(); }
    if (this.sub === 3 && !this.said) { this.said = true; comic('UAAAH!', m - 150, 230, '#b9a8f0', 66); }
    // esnerken yapraklar ve ışıltılar içeri çekilir
    if (this.sub === 3 && m > 330 && Math.random() < dt * 26) {
      const x = rand(Math.max(40, m - 460), m - 150), y = rand(170, 520), l = 0.75;
      addP({ kind: pick(['flower', 'star', 'circle']), x, y, vx: (m + 60 - x) / l - 200, vy: (400 - y) / l, size: rand(5, 9), life: l, vr: 8, col: pick(['#7fd67a', '#5fc070', '#ffd23f', '#ff8fc0']) });
    }
    if (m < 430 && this.sub < 4) { this.sub = 4; Snd.squelch(); Drive.shake = Math.max(Drive.shake, 0.3); car.squash = Math.max(car.squash, 0.25); } // tekerlekler dilde
    if (m < 330 && this.sub < 5) { this.sub = 5; Snd.magic(); }
    const top = devLip(this.open), T = (x, y, r, f) => Story.target({ x, y, r, f, mod: this });
    if (m > -330) {
      T(m - 90, top - 62, 85, () => { this.nose = 1; Snd.noise(0.16, { freq: 700, slide: 1500, ftype: 'bandpass', q: 3, vol: 0.4 }); Snd.noise(0.16, { freq: 700, slide: 1500, ftype: 'bandpass', q: 3, vol: 0.4, delay: 0.2 }); });
      T(m + 120, top + 56, 48, () => { this.tooth = 1; Snd.tone(2093, 0.7, { vol: 0.22 }); Snd.tone(4186, 0.4, { vol: 0.06 }); sparkle(m + 120, top + 60, 0.4, 5); });
      if (this.open > 0.5) T(m + 80, 570, 125, () => { this.rip = 1; Snd.boing(); });
      T(m + 450, 300, 150, () => this.chuckle());
    }
    if (m < -330) this.next();
  },
  chuckle() { this.joy = 1; for (let k = 0; k < 3; k++) Snd.animal({ delay: k * 0.16, dur: 0.13, vol: 0.26, att: 0.01, rel: 0.05, f: [[0, 190 - k * 14], [1, 130]], fo: [[600, 4, 1], [1000, 6, 0.6]] }); },

  // ---- gözler
  openEyes(lane) {
    const C = ADV_T.cave, L = Macera.cave, sound = this.C ? 'findik' : this.owners[lane ? 1 : 0];
    let l = -1;
    if (lane) { const o = [0, 1, 2].filter(q => q !== Drive.lane); l = this.C && this.c.race === 3 ? (Drive.lane === 1 ? 0 : 1) : pick(o); }
    this.eye = { who: sound, lane: l, ly: l < 0 ? 0 : LANES[l], x0: lane ? C.eyesLaneX : C.eyesWallX, until: Math.max(0, (lane ? (this.C ? C.eyes2MaxC : C.eyes2Max) : C.eyes1Max) - this.late), max: C.eyes2Try - this.late, found: false, by: false, duck: 0, hop: L >= 2 && lane && !this.C, honks: 0, in: 0, right: false,
      n: 0, need: 1 + (l < 0 ? 0 : Math.abs(l - Drive.lane)) }; // n: gözler açılalı kaç basış, need: kaçı yeterdi
    this.steer = 0; this.sweep = lane && Macera.times('isik') < 2 ? 0 : 9; this.swing = 0;
    Snd.tone(196, 0.5, { type: 'triangle', vol: 0.16, slide: 147, vib: [6, 6] }); Snd.tone(233, 0.6, { type: 'triangle', vol: 0.12, slide: 175, delay: 0.18 });
    if (this.first && !lane) { // parti birden durur
      Music.play('sinsi'); Snd.pop(); Snd.tone(400, 0.5, { type: 'sawtooth', vol: 0.14, slide: 60, filter: 900 }); comic('POF!', BALL.x, 300, '#b98cff', 64);
      for (const p of this.pals) poof(p.x, p.y - 50, 0.5); this.pals = [];
    }
    if (!lane) Drive.voice.say('Kim var orada? Kornaya bas!', 2, { ttl: 3, ok: () => this.phase === 'eyes1' });
    else if (Macera.times('isik') < 2) { Macera.tick('isik'); Drive.voice.say('Işığınla bul!', 2, { ttl: 3, ok: () => this.phase === 'eyes2' }); }
  },
  eyeX() { const e = this.eye, d = Drive.scroll - this.sc0; return e.lane < 0 ? e.x0 - d * 0.55 : Math.max(620, e.x0 - d); },
  on_eyes1(dt, t) {
    const e = this.eye, x = this.eyeX();
    Story.scrollV = ADV_T.tipV; this.tiptoe(dt); e.in = Math.min(1, e.in + dt * 3.5);
    Drive.hornBtn.pulse = true;
    Story.target({ x, y: 290, r: 100, mod: this, f: () => this.answer() });
    if (e.at !== undefined) { if (t > e.at + ADV_T.cave.answer) this.next(); return; }
    if (e.by && t > 0.35) this.ring(x, 290); else if (t > e.until) { e.at = t; Snd.hop(); }
    this.snigger(e, t, x, 290);
  },
  // beklenince karanlıktan kıkırdarlar
  snigger(e, t, x, y) { if (e.sang || t < 2.5 || e.at !== undefined) return; e.sang = true; e.duck = 0.3; Snd.chitter(); comic('Hİ Hİ!', x - 40, y - 130, '#8d7bff', 58); },
  // çocuk korna çaldı ya da gözlere dokundu: ışık halkası gözlere varır
  answer() { const e = this.eye; if (!e || e.at !== undefined || e.by) return; e.by = true; if (this.bt > 0.35) this.ring(this.eyeX(), e.lane < 0 ? 290 : e.ly - 40); },
  ring(x, y) { this.eye.at = this.bt; this.eye.by = this.eye.found = true; this.wave = { t: 0, x, y }; },
  on_eyes2(dt, t) {
    const e = this.eye, x = this.eyeX(), C = ADV_T.cave, L = Macera.cave, mine = Drive.lane === e.lane;
    Story.scrollV = x > 660 ? ADV_T.tipV : 14; this.tiptoe(dt); e.in = Math.min(1, e.in + dt * 3.5); e.duck = Math.max(0, e.duck - dt); this.sweep += dt; this.swing = Math.max(0, this.swing - dt);
    e.ly += (LANES[e.lane] - e.ly) * Math.min(1, dt * 9);
    Story.target({ x, y: e.ly - 40, r: 100, lane: e.lane, mod: this, f: () => { if (this.was === e.lane) this.answer(); } });
    this.was = Drive.lane;
    if (e.at !== undefined) { if (t > e.at + C.answer) this.next(); return; }
    if (e.by && t > 0.35) { this.ring(x, e.ly - 40); return; } // gözler açılırken çalınan korna da sayılır
    // en zor seviyede bir kez yer değiştirir, ama yalnızca çocuk daha kıpırdamadıysa
    if (e.hop && !this.steer && t > 1.3) { e.hop = false; e.lane = [0, 1, 2].find(q => q !== Drive.lane && q !== e.lane); e.n = 0; e.need = 1 + Math.abs(e.lane - Drive.lane); e.duck = 0.35; Snd.chitter(); }
    if (mine && !e.right) { e.right = true; e.until = Math.max(e.until, Math.min(e.max, t + C.tryRight)); Snd.ding(); }
    if (mine) Drive.hornBtn.pulse = true; // sıra kornada
    else if (!this.steer && !e.hint && t > 2.6) { e.hint = true; this.swing = 0.9; } // çocuk kıpırdamadıysa ışık bir kez kendi gösterir
    if (!mine && t > (L ? 2.6 : 1.2)) (e.lane < Drive.lane ? Drive.upBtn : Drive.dnBtn).pulse = true; // o şeride götüren ok
    if (t > e.until) { e.at = t; e.found = mine; Snd.hop(); }
    this.snigger(e, t, x, e.ly - 40);
  },
  tiptoe(dt) { if ((this.stepT -= dt) > 0) return; this.stepT = 0.34; const n = [0, 7, 3, 10][this.stepN++ % 4]; Snd.tone(262 * 2 ** (n / 12), 0.13, { type: 'triangle', vol: 0.12 }); Snd.tone(524 * 2 ** (n / 12), 0.06, { vol: 0.05 }); },
  reveal() {
    const e = this.eye, two = e.lane >= 0, C = this.C, x = this.eyeX(), y = two ? LANES[e.lane] + 8 : 424, p = { who: e.who, x, y, lane: e.lane, t: 0, hop: 0, run: -1, fresh: true };
    this.pals.push(p); this.met.push(e.who); this.found.push(e.found); this.paid = e.found; Story.scrollV = ADV_T.tipV * 1.5;
    Snd.tada(); poof(x, y - 60, 1); confetti(14, x - 90, x + 90, y - 120);
    comic(C ? 'YAKALANDIM!' : 'TA-DAA!', C ? x - 210 : x - 20, y - (C ? 170 : two ? 215 : 210), C ? '#ff9f43' : '#ffd93b', C ? 74 : 62);
    Drive.addStar(x, y - 70, !e.found ? 1 : e.n - e.need > 1 ? 2 : 3); // bakıp da çalan, rastgele basandan çok alır
    if (C) { Snd.chitter(); Drive.voice.say('Yakalandım!', 2, { ttl: 1.5, who: 'findik' }); }
    else { Story.later(0.3, () => CAVE_PALS[e.who].snd(), this); Drive.voice.say(CAVE_PALS[e.who].say, 1, { ttl: 2 }); }
    for (const r of Drive.tower) { r.giggleT = 1.4; r.jv += 220; }
  },
  show(t, len) {
    const p = this.pals[this.pals.length - 1];
    if (!this.paid && this.eye.late) { this.paid = true; this.found[this.found.length - 1] = true; Drive.addStar(p.x, p.y - 70, 2); p.hop = 1; } // az geç kalan korna da çocuğundur
    if (t > len - 0.35) Story.scrollV = ADV_T.holdV;
    if (t > len) { this.eye = null; this.next(); }
  },
  on_show1(dt, t) { this.show(t, this.plan.includes('eyes2') ? ADV_T.cave.reveal1 : ADV_T.cave.reveal1Solo); },
  on_show2(dt, t) {
    this.show(t, this.C ? ADV_T.cave.reveal2C : ADV_T.cave.reveal2);
    if (this.phase === 'show2') return;
    // zorluk: hepsini bulduysa artar, hiçbirini bulamadıysa azalır
    Macera.level('cave', this.found.every(Boolean) ? 1 : this.found.some(Boolean) ? 0 : -1);
  },

  // ---- dans
  party() {
    Story.scrollV = ADV_T.holdV; Music.play('disko'); Snd.tada(); this.beatN = -1; this.tiles = 0; this.tile = null; this.moved = -1; this.crystalT = this.game === 'heykel' ? 3 : ADV_T.cave.crystalAt;
    Drive.voice.say('Dans!', 2, { ttl: 1.5 });
    for (const who of this.old) if (this.pals.length < 2) this.pals.push({ who, x: W + 140 + this.pals.length * 120, y: 424, t: 1, hop: 0, run: 0, lane: -1 });
    this.pals.forEach((p, i) => { p.run = 0; p.fx = p.x; p.fy = p.y; p.tx = [495, 805][i]; });
    for (const r of Drive.tower) r.mem.magara = true;
  },
  on_disco(dt, t) {
    const C = ADV_T.cave, b = Math.floor(t * 124 / 60), H = this.game === 'heykel', froze = H && t >= C.heykelAt && t < C.heykelAt + C.heykel;
    if (b !== this.beatN && !froze) { // her vuruşta herkes zıplar
      this.beatN = b; car.squash = Math.max(car.squash, 0.22); for (const r of Drive.tower) r.jv += 130;
    }
    Story.target({ x: BALL.x, y: BALL.y, r: 78, mod: this, f: () => { this.ballT = 0.5; Snd.ding(); Snd.tone(2637, 0.5, { type: 'triangle', vol: 0.1, delay: 0.1 }); sparkle(BALL.x, BALL.y, 0.9, 10); } });
    // kristal mumlar: beş kıvılcım pastaya uçar
    if (!this.shards && t > this.crystalT) { this.shards = { t: 0, n: 0 }; Snd.whoosh(); }
    if (H) this.statue(t, C); else this.starTiles(dt, t, C);
    if (t >= C.disco) { this.tile = null; this.next(); }
  },
  starTiles(dt, t, C) {
    let q = this.tile;
    if (!q && this.tiles < 2 && t > C.tileAt[this.tiles]) { this.tiles++; const l = Drive.lane === 1 ? pick([0, 2]) : 1; q = this.tile = { x: 1000, lane: l, y: LANES[l], hit: 0 }; Snd.tone(988, 0.2, { type: 'triangle', vol: 0.12, slide: 1318 }); }
    if (!q) return;
    q.x -= Drive.speed * dt; q.y += (LANES[q.lane] - q.y) * Math.min(1, dt * 10);
    if (q.hit) { if ((q.hit += dt) > 0.4) this.tile = null; return; }
    if (q.x > CARX + ADV_T.holdV && Math.abs(q.lane - Drive.lane) === 2) { q.lane = 1; Snd.swish(); } // çocuk uzaklaşırsa yine yanına kayar
    Story.target({ x: q.x, y: q.y - 20, r: 85, lane: q.lane, mod: this });
    if (q.x < CARX + 45 && q.x > CARX - 70 && Math.abs(Drive.ly - q.y) < 46) {
      q.hit = 0.001; Snd.noise(0.7, { freq: 7500, ftype: 'highpass', vol: 0.2 }); Snd.ding(); Drive.addStar(q.x, q.y - 60); sparkle(q.x, q.y - 30, 1, 12); comic('HOP!', CARX + 90, Drive.carY() - 190 * Drive.carS(), '#ffd93b', 56);
      if (!this.carBusy()) { Drive.vz = 700; car.hatV += 400; } for (const p of this.pals) p.hop = 1;
    } else if (q.x < CARX - 90) this.tile = null;
  },
  // HEYKEL!: müzik susar, herkes donar; kıpırdayan olursa biri devrilir
  statue(t, C) {
    const u = t - C.heykelAt;
    if (!this.sub && u >= 0) { this.sub = 1; this.moved = -1; Music.stop(); Snd.beep(true); comic('HEYKEL!', 860, 190, '#6fe3ff', 70);
      Drive.voice.say('Heykel!', 2, { now: true }); }
    if (this.sub === 1) {
      if (this.moved < 0 && !this.carBusy()) Story.still = Story.still || Drive.t; // resim donar
      Story.scrollV = 0;
      if (u < C.heykel) return;
      this.sub = 2; Story.still = 0; Story.scrollV = ADV_T.holdV; Music.play('disko');
      if (this.moved < 0) { Snd.fanfare(); confetti(30); comic('AFERİN!', 860, 200, '#ffd93b', 76);
        Drive.voice.say('Aferin!', 2, { now: true }); Drive.addStar(CARX + 40, Drive.carY() - 110, 2); }
    }
  },
  topple() { // kıpırdadın: yandaki arkadaş devrilir, herkes kıkırdar
    if (this.moved >= 0) return;
    this.moved = this.bt; Story.still = 0; Drive.swayV += 5; Snd.wiu(); Story.later(0.45, () => { Snd.thud(); Snd.chitter(); }, this);
    const p = this.pals[0]; if (p) comic('PAT!', p.x, p.y - 170, '#ff9dc4', 54); Drive.addStar(CARX + 60, Drive.carY() - 100, 1);
    for (const r of Drive.tower) r.giggleT = 1.4;
  },
  get frozen() { return this.phase === 'disco' && this.sub === 1; },
  // hırsızın ellerindeki ya da göstergedeki pasta
  cakePos() { const p = this.C && this.pals.find(q => q.who === 'findik'); return p ? { x: p.x, y: p.y - 118 * 0.95 - (p.hy || 0) } : { x: CAKE_HUD.x, y: CAKE_HUD.y }; },

  // ---- çıkış
  on_tickle(dt, t) {
    const L = ADV_T.cave.sneeze, k = clamp(t / L, 0, 1);
    this.uvSway = Math.sin(t * (this.laugh ? 16 : 11)) * (0.05 + k * 0.16);
    if (this.laugh) { // kahkaha: araba üç kez, her seferinde daha yükseğe
      const at = [0.05, 0.45, 0.98][this.word];
      if (at !== undefined && t > at && !this.carBusy()) { const n = this.word++; Drive.vz = [400, 580, 760][n]; Drive.flipV = 0; car.hatV += 300; Drive.shake = 0.7; for (const r of Drive.tower) r.jv += 260; this.chuckle(); Snd.boing(); comic('HA!', 930 + n * 30, 270 - n * 34, '#ffd93b', 60 + n * 16); }
      if (this.word === 1 && !this.spoke) { this.spoke = true; Drive.voice.say('Ha ha ha!', 2, { ttl: 1, who: 'dev' }); }
    } else {
      const at = [0.05, 0.75][this.word];
      if (at !== undefined && t > at) { const n = this.word++; Snd.animal({ dur: 0.55, vol: 0.22, att: 0.25, rel: 0.12, f: [[0, 150 + n * 40], [1, 250 + n * 70]], fo: [[700, 4, 1], [1200, 6, 0.6]] }); Snd.noise(0.6, { freq: 500, slide: 2600, ftype: 'bandpass', vol: 0.16 + n * 0.1, attack: 0.4 }); comic(n ? 'HAAAA…' : 'HAA…', 970, 240 - n * 20, '#ffc4de', 66 + n * 24); }
      Drive.shake = Math.max(Drive.shake, k * 0.55); Drive.swayV += dt * (t % 0.7 < 0.5 ? 7 : -9); // herkes geriye, sonra öne yatar
      if (Math.random() < dt * 34) addP({ x: rand(200, 560), y: rand(120, 640), vx: rand(500, 900), vy: rand(-60, 60), size: rand(4, 9), life: 0.8, col: pick(['#ffffffaa', '#d9c8ffaa', '#ffd1e8aa']) }); // toz boğaza çekilir
    }
    if (t >= L) { this.next(); this.burst(); }
  },
  // hapşırık bulutunun altında dışarı çıkılır
  burst() {
    this.fs0 = Drive.scroll; this.sinkT = -1; this.pop = 0;
    if (this.laugh) { Snd.tada(); this.chuckle(); } else Snd.sneeze();
    comic(this.laugh ? 'HA HA HA!' : 'HAPŞUUU!', 1075, 190, this.laugh ? '#ffd93b' : '#ff9dc4', 92);
    if (!this.laugh) Drive.voice.say('HAPŞUU!', 2, { now: true, who: 'dev' });
    Drive.z = Math.max(Drive.z, 20); Drive.leap(); Drive.shake = 1; Drive.whee = 0;
    for (const r of Drive.tower) r.mem[this.laugh ? 'devgul' : 'dev'] = true;
    Music.play(Drive.track);
    if (this.C) { this.pals = this.pals.filter(p => p.who === 'findik'); this.blast = this.pals.length ? 0 : null; } else { this.pals = []; Story.done(this); }
  },
  on_out(dt, t) {
    const C = ADV_T.cave;
    if (this.pop === 0 && t > C.change) { // bulut arabayı 0.15 sn tamamen örter: tam o an her şeyi değişir
      this.pop = 1; transformCar(); Snd.poof();
      for (const [i, c] of ['#ffd23f', '#ff8fd0', '#6fe9ff'].entries()) addP({ kind: 'ring', x: CARX, y: Drive.carY() - 60, size: 60 + i * 22, grow: 420, life: 0.6, col: c });
      sparkle(CARX, Drive.carY() - 60, 1.4, 14);
    }
    for (; this.pop > 0 && this.pop <= 5 && t > C.change + this.pop * 0.09; this.pop++) Drive.addStar(CARX + 60, Drive.carY() - 90); // yay boyunca yıldızlar
    if (this.blast !== null) this.blast += dt;
    if (t < C.wave) { const x = this.farX() + 120; Story.target({ x, y: 340, r: 100, mod: this, f: () => { this.snortT = 1; this.chuckle(); } }); }
    if (this.C && this.sub === 0 && t >= C.land) { this.sub = 1; Story.done(this); }
    if (this.sinkT < 0 && t > (this.C ? C.land + 0.5 : C.wave)) this.sinkT = 0;
    if (this.sinkT > C.sink + 0.1) this.stop();
  },

  // ---- içerideyken ortak: ışık, uyuyan sular, arkadaşların koşusu
  roomLife(dt) {
    const p = this.phase, eyes = p === 'eyes1' || p === 'eyes2', e = this.eye, disco = p === 'disco', to = (k, v, s) => { this[k] += (v - this[k]) * Math.min(1, dt * s); };
    to('dim', eyes ? 0.42 : this.frozen ? 0.6 : 0, 7); to('cone', disco ? 0 : 1, 6); to('discoA', disco && !this.frozen ? 1 : 0, 8);
    to('uvY', disco ? BALL.y : p === 'tickle' ? 150 : -90, disco ? 9 : 7); this.ballT = Math.max(0, (this.ballT || 0) - dt);
    if (p !== 'tickle') this.uvSway = Math.sin(this.bt * 2.1) * 0.03 + this.ballT * Math.sin(this.bt * 18) * 0.2;
    if (this.wave && (this.wave.t += dt) > 0.6) this.wave = null;
    // ışığın ucu: ilk iki seferde bütün şeritleri kendi tarar; yanlış şeritten korna çalınınca gözlere döner
    let aim = 0;
    if (p === 'eyes2') { if (this.sweep < 1.1) aim = lerp(LANES[0], LANES[2], 0.5 - 0.5 * Math.cos(this.sweep / 1.1 * TAU)) - Drive.ly; else if (this.swing > 0) aim = LANES[e.lane] - Drive.ly; }
    to('aim', aim, 12);
    if (p === 'eyes2') to('lit', Math.abs(Drive.ly + this.aim - e.ly) < 42 ? 1 : 0, 14);
    // arkadaşlar: önce olduğu yerde şaşırtır, sonra dans yerine zıplar
    for (const q of this.pals) {
      q.t += dt; q.hop = Math.max(0, q.hop - dt * 2);
      if (q.run < 0) q.x -= Drive.speed * dt * (q.lane < 0 ? 0.55 : 1); else if (q.run < 1) { q.run = Math.min(1, q.run + dt / 0.6); const u = q.run * q.run * (3 - 2 * q.run); q.x = lerp(q.fx, q.tx, u); q.y = lerp(q.fy, 424, u); }
      if (q.x > -80 && q.x < W + 60) Story.target({ x: q.x, y: q.y - 60, r: 72, mod: this, f: () => { q.hop = 1; if (q.who === 'findik') Snd.chitter(); else CAVE_PALS[q.who].snd(); if (this.frozen) this.topple(); } });
      if (p !== 'disco' && q.run < 0 && q.t > 1.1 && !(p.startsWith('show') && q === this.pals[this.pals.length - 1])) { q.run = 0; q.fx = q.x; q.fy = q.y; q.tx = 118; } // diskoya kadar arabanın arkasında, ışığın dışında bekler
    }
    if (this.shards) {
      const s = this.shards; s.t += dt;
      while (s.n < 5 && s.t > 0.55 + s.n * 0.12) { const c = this.cakePos(); if (!s.n) Story.cake.crystal = true; Snd.tone([1047, 1319, 1568, 2093, 2637][s.n], 0.6, { type: 'triangle', vol: 0.14 }); sparkle(c.x - 24 + s.n * 12, c.y - 70, 0.5, 4); s.n++; if (s.n === 5) { Drive.addStar(c.x, c.y - 40, 3); Snd.magic(); } }
      if (s.t > 1.4) s.done = true;
    }
  },

  // ---- çocuğun hareketleri
  input(kind) {
    const q = this.eye;
    if (q && q.at === undefined && !q.by && kind !== 'tap' && !Drive.repeat) q.n++;
    if (this.frozen && kind !== 'tap') this.topple();
    if (this.phase === 'eyes2' && kind === 'lane') { this.steer++; const e = this.eye; e.until = Math.max(e.until, Math.min(e.max, this.bt + ADV_T.cave.tryLane)); }
  },
  honk() {
    const p = this.phase;
    if (p === 'in') { this.rip = 1; return false; }
    if (!this.inside || p === 'disco') return false;
    if (p === 'eyes1') this.answer();
    else if (p === 'eyes2') { const e = this.eye; if (Drive.lane === e.lane) this.answer(); else if (e.at === undefined) { e.duck = 0.45; this.swing = 0.9; Snd.chitter(); if (++e.honks === 3 && !this.steer) e.until = Math.min(e.until, Math.max(this.bt + 0.6, 2.2)); } } // üçüncü kornada gülmekten saklanamaz
    else if (p.startsWith('show') && this.bt < ADV_T.cave.late && this.eye) this.eye.late = true;
    // mağarada kendi kornanın yankısı (sık basınca yankılar üst üste binmesin)
    const f = () => honk(car, CARX, Drive.carY(), Drive.carS());
    if (this.echoT > 0) f(); else { this.echoT = 0.5; Snd.echo(f); }
    addP({ kind: 'ring', x: CARX + 90, y: Drive.carY() - 60, size: 30, grow: 700, life: 0.5, col: '#fff2a0' });
    return true;
  },
  boost() {
    const p = this.phase;
    if (p === 'in') { this.rip = 1; return false; }
    if (this.inside && p !== 'disco') this.streak = 1; // duvarlarda gökkuşağı
    if (p !== 'disco') return false;
    if (!this.carBusy() && !this.frozen) { Drive.vz = 720; Drive.flipV = -TAU / (2 * 720 / GRAV); Snd.whee(); car.hatV += 500; } // pistte takla
    return true;
  },
  // dev ve mağaranın duvarları dokunuşu kendisi alır: şerit değiştirmez
  click(p) {
    if (this.phase === 'in') { if (p.x < this.mouthX + (p.y > devLip(this.open) ? 60 : -130)) return false; if (Drive.riderAt(p) || Math.abs(p.x - CARX) < 110) return false; this.chuckle(); return true; }
    if (!this.inside || p.y > ROAD_TOP || Drive.riderAt(p)) return false;
    const cy = Drive.carY(), s = Drive.carS(); if (Math.abs(p.x - CARX) < 180 * s && p.y > cy - 200 * s) return false;
    const n = [0, 2, 4, 7, 9, 12, 14, 16][Math.floor(clamp(p.x / W, 0, 0.99) * 8)]; Snd.tone(523 * 2 ** (n / 12), 0.7, { type: 'triangle', vol: 0.18 }); Snd.tone(1046 * 2 ** (n / 12), 0.4, { vol: 0.08 }); sparkle(p.x, p.y, 0.5, 6);
    return true;
  },
  mood(i, r) {
    const p = this.phase;
    if (i < 0 || r.state !== 'seat') return null;
    if (p === 'in') return this.mouthX < (this.awake ? 900 : 760) ? 'scared' : null;
    if (p === 'eyes1' || p === 'eyes2') return this.found.length ? 'giggle' : 'scared'; // ilk sürprizden sonra artık korkmazlar
    if (p === 'show1' || p === 'show2') return 'giggle';
    if (p === 'disco') return this.moved >= 0 && this.sub === 1 ? 'giggle' : (i + this.beatN) % 2 || this.frozen ? 'yay' : 'wave';
    if (p === 'tickle') return this.laugh ? 'giggle' : 'scared';
    return null;
  },

  // ---- çizim
  farX() { return (this.phase === 'out' ? 700 : 940) - (Drive.scroll - this.fs0) * 0.15; },
  farY() { return 425 + (1 - easeOut(clamp(this.riseT / ADV_T.cave.riseT, 0, 1))) * 260 + (this.sinkT < 0 ? 0 : Math.pow(clamp(this.sinkT / ADV_T.cave.sink, 0, 1), 2) * 270); },
  drawBehind(t) {
    if (this.noFar || (this.phase !== 'far' && !(this.phase === 'in' && this.sinkT < ADV_T.cave.sink))) return;
    const k = 1 + this.snortT * Math.sin(this.snortT * 20) * 0.03;
    drawFarGiant(this.farX(), this.farY(), 0.45 * k, t, 'sleep', { quiet: this.sinkT >= 0 || this.riseT < 0.6 });
  },
  // çıkışta ağaçların önünde: hapşıran ağzı hiçbir şey örtmez
  drawNear(t) {
    if (this.phase !== 'out') return;
    const u = this.bt, sn = u < 0.75, face = sn ? (this.laugh ? 'laugh' : 'sneeze') : this.laugh ? (u < 1.5 ? 'laugh' : 'smile') : u < 0.9 ? 'wow' : 'smile';
    const k = sn && !this.laugh ? Math.sin(clamp(u / 0.3, 0, 1) * Math.PI) * 0.06 : this.laugh && face === 'laugh' ? Math.sin(t * 22) * 0.02 : 0;
    ctx.save(); ctx.translate(this.farX(), this.farY() - (this.laugh && face === 'laugh' ? Math.abs(Math.sin(t * 11)) * 8 : 0)); ctx.scale(1 - k, 1 + k);
    drawFarGiant(0, 0, 0.5, t, face, { mouth: sn ? 1 - clamp((u - 0.55) / 0.2, 0, 1) * 0.6 : 0.8, cap: this.laugh ? 0.12 * Math.abs(Math.sin(t * 11)) * (face === 'laugh') : clamp(u / 0.18, 0, 1) * (1 - clamp((u - 0.8) / 0.35, 0, 1)), wave: this.C ? 0 : clamp((u - 0.9) / 0.25, 0, 1), look: -0.8 });
    ctx.restore();
  },
  room(t, edge) {
    const sc = Drive.scroll, d = this.discoA || (this.first && this.phase === 'in' ? 1 : 0);
    drawCaveRoom(sc, t, edge, d); drawRoad(sc, CAVE_TH);
    if (d > 0.02) drawDanceFloor(sc, t * 124 / 60, d);
    if (this.phase === 'in' && this.first) { drawUvula(BALL.y, 0, t, true); drawDiscoLights(t, 1, BALL.y); }
  },
  drawRoom(t) {
    if (!this.inside && !(this.phase === 'in' && this.mouthX < -90)) return false;
    this.room(t);
    if (this.streak > 0) { ctx.save(); ctx.globalAlpha = Math.sin(this.streak * Math.PI) * 0.75; ctx.lineCap = 'round'; for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 250 + i * 17 + Math.sin(x * 0.008 + t * 5) * 34); ctx.lineWidth = 17; ctx.strokeStyle = RAINBOW[i]; ctx.stroke(); } ctx.restore(); }
    if (this.dim > 0.01) { ctx.fillStyle = 'rgba(20,14,56,' + this.dim + ')'; ctx.fillRect(0, 0, W, H); }
    return true;
  },
  drawBack(t) {
    const p = this.phase;
    if (p === 'in') {
      const m = this.mouthX, th = Drive.theme;
      drawDevEntry(m, this.open, devRing(m), t, { rip: this.rip, nose: this.nose, tooth: this.tooth, joy: this.joy, rim: th === 'gece' ? '#e6dcff' : th === 'aksam' ? '#ffd9b0' : null,
        eye: this.awake && this.lid > 0 ? { open: this.lid, look: lerp(-24, -8, clamp((m - 100) / 700, 0, 1)) } : null }, () => { if (m >= -90) this.room(t, devRing(m)); }); // sonrasında mağarayı drawRoom çizmiştir
      return;
    }
    if (!this.inside) return;
    if (this.uvY > -80) drawUvula(this.uvY, this.uvSway, t, p === 'disco' || this.discoA > 0.05);
    if (this.discoA > 0.02) drawDiscoLights(t, this.discoA + (this.ballT || 0), this.uvY);
    // far, araba boyuna göre lambanın yerinden
    const s = Drive.carS(), lift = (WHEEL_R[car.wheels] - 30) * 1.6; drawHeadlight(CARX + 138 * s, Drive.carY() - (74 + lift) * s, Drive.ly + this.aim - 26, this.cone * (this.eye ? 1 : 0.6));
    if (this.frozen) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff2b03a'; ctx.beginPath(); ctx.moveTo(BALL.x - 14, BALL.y + 30); ctx.lineTo(CARX - 130, Drive.ly); ctx.ellipse(CARX, Drive.ly, 130, 26, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill(); ctx.restore(); }
    for (const q of this.pals) if (q.y < 440) this.drawFriend(q, t);
    if (this.eye && p.startsWith('eyes')) this.drawEyes(t);
    const q = this.tile; if (q) this.drawTile(q, t);
    for (const q2 of this.pals) if (q2.y >= 440) this.drawFriend(q2, t);
    if (this.wave) { ctx.save(); const w = this.wave, u = easeOut(clamp(w.t / 0.45, 0, 1)); ctx.globalAlpha = 1 - clamp((w.t - 0.3) / 0.3, 0, 1); ctx.lineWidth = 12; for (const [k, c] of [[0, '#fff2a0'], [26, '#ffffff']]) { ctx.strokeStyle = c; circ(w.x, w.y, 30 + k + u * 130, null, true); } ctx.restore(); }
  },
  drawTile(q, t) {
    const a = q.hit ? 1 - q.hit / 0.4 : 1, k = 1 + Math.sin(t * 9) * 0.04 + (q.hit ? q.hit * 1.5 : 0);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x, q.y - 4); ctx.scale(k, k); glow(0, 0, 120, '#fff2a0dd'); box(-72, -36, 144, 74, 16, '#ffd93b', '#ffffff', 7); box(-58, -24, 116, 50, 11, '#ffe98a'); ctx.restore();
    if (!q.hit) drawStar3d(q.x, q.y - 34 - Math.abs(Math.sin(t * 6.5)) * 14, 30, t);
  },
  drawEyes(t) {
    const e = this.eye, x = this.eyeX(), wide = e.at !== undefined, k = easeOut(e.in) * (wide ? 1.12 : 1);
    ctx.save();
    if (e.lane < 0) { // duvarda; yanında 📯, parmağı olmayana boşluk tuşu
      ctx.translate(x, 290); glow(0, 0, 175, '#120c36ee'); glow(0, 0, 120, '#120c36cc'); ctx.save(); ctx.scale(k, k); CAVE_PALS[e.who].eyes(t, wide); ctx.restore();
      if (!wide) { ctx.translate(138, -74 + Math.sin(t * 5) * 6); const h = 1 + Math.max(0, Math.sin(t * 9)) * 0.14; circ(0, 0, 38 * h, '#fffdf5', false); ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(0, 0, 38 * h, null, true); drawSymbol('📯', 0, 0, 28 * h, t); if (!touchUsed) { ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.translate(0, 58); box(-42, -15, 84, 32, 8, '#fff', OUT, 4); ctx.beginPath(); ctx.moveTo(-24, -3); ctx.lineTo(-24, 7); ctx.lineTo(24, 7); ctx.lineTo(24, -3); ctx.stroke(); } }
      ctx.restore(); return;
    }
    const lit = this.lit, dy = e.duck > 0 ? Math.sin(e.duck / 0.45 * Math.PI) * 22 : 0, y = e.ly - 36;
    if (this.C) { // hırsız kuyruğunu saklayamaz (altıncı yarıştan sonra kuyruk da yalnızca ışıkta görünür)
      const a = this.c.race < 6 ? 1 : lit;
      if (a > 0.02) { ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.rect(x + 34, e.ly - 140, 130, 150); ctx.clip(); drawRaccoon(x, e.ly + 6, 0.95, t * 1.5); ctx.restore(); }
    }
    ctx.translate(x, y + dy);
    if (lit < 0.99) { ctx.globalAlpha = 1 - lit * 0.8; glow(0, 0, 112, '#120c36f0'); glow(0, 4, 78, '#120c36f0'); ctx.globalAlpha = 1; }
    if (lit > 0.01) { ctx.globalAlpha = lit; glow(0, 0, 105, '#fff2a0dd'); ctx.globalAlpha = 1; }
    const z = lerp(0.82, 1.05, lit) * k; ctx.scale(z, z * (dy ? 0.7 : 1));
    if (this.C) { ctx.lineJoin = 'round'; ink('M-74 2 Q-60 -36 -18 -28 L0 -16 L18 -28 Q60 -36 74 2 Q46 38 16 20 L0 10 L-16 20 Q-46 38 -74 2Z', '#3a3a4f', OUT, 5); }
    eyePair(29, 34, t, { col: lit > 0.5 ? '#ffffff' : '#ffe98a', lid: 0.42 * (1 - lit), wide, blink: lit < 0.5 && blinkAt(t) });
    if (lit > 0.5 && !this.C) ink('M-16 44 q16 18 32 0', null, '#ffffff', 6);
    ctx.restore();
    if (lit > 0.6 && Drive.lane === e.lane && !wide) { const h = 1 + Math.max(0, Math.sin(t * 9)) * 0.14, by = y - 92 + Math.sin(t * 5) * 5; ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(x + 84, by, 34 * h, '#fffdf5', true); drawSymbol('📯', x + 84, by, 25 * h, t); }
  },
  drawFriend(q, t) {
    const b = t * 124 / 60, u = b % 1, dance = this.phase === 'disco' || this.phase === 'tickle', pop = clamp(q.t / 0.28, 0, 1), in1 = q.fresh ? easeOut(pop) * (1 + Math.sin(pop * Math.PI) * 0.35) : 1;
    const run = q.run >= 0 && q.run < 1, hop = (dance && !run ? Math.sin(u * Math.PI) * 20 : run ? Math.abs(Math.sin(q.run * Math.PI * 2)) * 60 : q.fresh && q.t < 1 ? Math.abs(Math.sin(q.t * 9)) * 26 * (1 - q.t) : 0) + Math.sin(q.hop * Math.PI) * 60;
    const sq = dance && !run ? (u < 0.18 ? 0.22 * (1 - u / 0.18) : 0) : 0, i = this.pals.indexOf(q);
    let rot = dance ? Math.sin(b * Math.PI) * 0.13 : 0, dy = 0;
    if (this.frozen && i === 0) { const w = this.moved < 0 ? 0 : clamp((this.bt - this.moved) / 0.45, 0, 1); rot = w > 0 ? w * w * 1.5 : 0.2 + Math.sin(this.bt * 15) * 0.09; dy = w * 8; } // tek ayak üstünde sallanan heykel
    q.hy = hop;
    ell(q.x, q.y + 3, 46 * in1, 8, 0, 'rgba(0,0,0,0.28)');
    if (q.who === 'findik') {
      const s = 0.95 * in1, cry = Story.cake.crystal;
      drawRaccoon(q.x, q.y - hop, s, t, { arms: 'up', eyes: q.t < 0.9 && !dance ? 'wide' : cry && u < 0.3 ? 'shut' : 'normal', mouth: q.t < 0.9 && !dance ? 'o' : 'happy', rot, squash: sq, flip: dance && Math.floor(b / 2) % 2 ? -1 : 1 });
      ctx.save(); ctx.translate(q.x, q.y - hop); ctx.rotate(rot); drawCakeMini(0, -112 * s, s, t, Story.cake); ctx.restore();
    } else drawPal(q.who, q.x, q.y - hop + dy, in1, t, rot, sq, dance ? (Math.floor(b / 2 + i) % 2 ? -1 : 1) : q.run >= 0 ? -1 : 1, dance);
  },
  drawFront(t) {
    if (this.phase === 'tickle') { // boğazdan gelen bulut ekranı kaplar
      const u = clamp((this.bt - ADV_T.cave.sneeze + 0.13) / 0.13, 0, 1); if (u > 0) drawPuffs(lerp(W + 500, 640, easeOut(u)), 360, 720, 470, 250, 28, 3, t); return;
    }
    if (this.phase !== 'out') return;
    const u = this.bt, C = ADV_T.cave, x0 = this.farX() - 62, y0 = 378, cx = CARX, cy = Drive.carY() - 62;
    // devin ağzından arabaya uzanan bulut
    const tail = 1 - clamp((u - 0.45) / 0.55, 0, 1);
    if (tail > 0 && !this.laugh) for (let i = 0; i < 20; i++) { const v = i / 20, q = clamp(u / 0.2 - v * 0.6, 0, 1); if (q <= 0) continue; circ(lerp(x0, cx + 70, v) + hash(i) * 40, lerp(y0, Math.min(cy + 40, 520), v) + (hash(i + 9) - 0.5) * 90 * (0.3 + v), (26 + v * 34) * q * tail * (0.8 + hash(i + 4) * 0.5), puffCol(i)); }
    if (this.blast !== null && this.blast < 1) { const b = this.blast, x = lerp(620, 470, b), y = 380 - b * 620; drawRaccoon(x, y, 0.95, t, { arms: 'up', eyes: 'shut', mouth: 'o', rot: -b * 5 }); ctx.save(); ctx.translate(x, y); ctx.rotate(-b * 5); drawCakeMini(0, -108, 0.95, t, Story.cake); ctx.restore(); }
    // arabayı tam örten bulut
    const w = C.change, g = u < w - 0.16 ? 0 : u < w - 0.075 ? (u - w + 0.16) / 0.085 : u < w + 0.075 ? 1 : 1 - (u - w - 0.075) / 0.16;
    this.puffK = g; if (g > 0) { const k = easeOut(g); drawPuffs(cx, cy, 150 * k, 130 * k, 62 * k, 24, 1, t); }
    // ekranı kaplayan bulut dağılır
    const f = clamp(u / C.puff, 0, 1); if (f < 1) drawPuffs(640 - f * f * 1500, 360, 720 + f * 130, 470, 250 * (1 - f * 0.4), 28, 3, t); // hapşırığın yönüne, sola savrulur
  },
  drawHud(t) {
    const s = this.shards;
    const pk = this.phase === 'out' ? (this.bt < 0.13 ? 1 : this.puffK) : 0;
    if (pk > 0 && BODIES[car.body].foam) drawPuffs(CARX + 8, Math.max(190, Drive.carY() - 100), 60 * pk, 26, 34 * pk, 8, 2, t); // küvetin köpüğü havadaki sırayla en üstte çizilir: o da örtülsün
    if (!s || s.done || !this.inside) return;
    const c = this.cakePos();
    for (let i = 0; i < 5; i++) { // kristal parçaları pastaya uçar
      const u = clamp((s.t - i * 0.12) / 0.55, 0, 1); if (u <= 0 || u >= 1) continue;
      const e = u * u * (3 - 2 * u), x = lerp(440 + i * 120, c.x - 24 + i * 12, e), y = lerp(400, c.y - 70, e) - Math.sin(u * Math.PI) * 60;
      glow(x, y, 34, DISCO[i] + 'cc'); ctx.save(); ctx.translate(x, y + 14); ctx.rotate(u * TAU); ctx.scale(0.4, 0.4); ctx.lineJoin = 'round'; ink('M-13 24 L-13 -26 L0 -40 L13 -26 L13 24Z', DISCO[i], OUT, 7); ink('M-5 16 L-5 -20', null, '#ffffffcc', 6); ctx.restore();
    }
  },

  // ---- parti: yarıştaki mağara arkadaşları çitin üstünde dans eder
  partyStart() {
    const mine = [...this.met, ...this.old].filter(k => k !== 'findik');
    // Gösteriyi iki yandan izlerler. İkramda ortaya dönüp kâğıda ve masaya yer açarlar.
    this.guests = [...new Set(mine)].slice(0, 2).map((who, i) => {
      const home = [500, 630][i];
      return { who, home, x: End.birthday ? home : [112, 1070][i], y: [424, 432][i], hop: 0 };
    });
  },
  partyUpdate(dt) {
    for (const g of this.guests) {
      if (End.served) g.x += clamp(g.home - g.x, -320 * dt, 320 * dt);
      g.hop = Math.max(0, g.hop - dt * 2);
    }
  },
  partyDraw(layer, t) {
    if (layer !== 'far') return;
    const wild = ['song', 'cheer', 'free'].includes(End.phase);
    this.guests.forEach((g, i) => { const b = t * 128 / 60 + i * 0.5, p = CAVE_PALS[g.who]; ell(g.x, g.y + 2, 26, 5, 0, 'rgba(0,0,0,0.18)'); drawPal(g.who, g.x, g.y - Math.abs(Math.sin(b * Math.PI)) * (wild ? 14 : 5) - Math.sin(g.hop * Math.PI) * 40, 62 / (p.h * p.s), t, Math.sin(b * Math.PI) * (wild ? 0.14 : 0.05), 0, Math.floor(b / 2) % 2 ? -1 : 1); });
  },
  partyClick(p) {
    const g = this.guests.find(g => Math.hypot(p.x - g.x, p.y - g.y + 30) < 48);
    if (!g || End.balloons.some(b => Math.hypot(p.x - b.x, p.y - b.y) < 50)) return false;
    g.hop = 1; CAVE_PALS[g.who].snd(); sparkle(g.x, g.y - 40, 0.4, 5); return true;
  },
};

// ---------------- Çizgiş: çocuğun çizdiği karalama canlanır
/* Kâğıtta (Paper) iki göz bekler, ne çizilirse onların gövdesi olur. Çizgiş garajda gezer, yolda arabanın arkasında uçurtma gibi uçar,
   partide senin arabanı çizer (Doodle: Story'nin bir modülü).
   Kayıt: cade-cizgis = { v: 1, eye, cur, waved, list: [{ e: göz türü, r: 1 (yarışa çıktı), s: [[renk, x, y, x, y, …], …] }] };
   noktalar kâğıdın pikseli (tam sayı). Geri kalan her şey (resim, bacak, kol, göz yeri, ses, yürüyüş) çizgilerden hesaplanır, kaydedilmez. */
const CZ_COL = ['#ff4d5e', '#ff9f1c', '#ffd23f', '#45c95a', '#3d9bff', '#a066ea', '#ff7ac0'];
const CZ_PEN = 34; // kalemin kâğıttaki kalınlığı
const CZ_EYES = 8; // kaç tür göz var
const CZ_MAX = 40; // en çok bu kadar Çizgiş saklanır
const PAGE = { x: 190, y: 34, w: 900, h: 520, ear: 96 }; // kâğıdın yeri; ear: kıvrık köşenin dokunma karesi
// kalemin kendi çizdiği patates (gövde ve saç): hiç çizmemiş çocuğun da bir Çizgiş'i olsun
const CZ_DEMO = { e: 0, s: [[4], [2, 380, 150, 360, 70, 400, 110, 440, 50, 470, 110, 520, 60, 520, 150]] };
for (let i = 0; i < 27; i++) {
  const a = -2 + i / 25 * TAU, rx = 150 + Math.sin(a * 3) * 12, ry = 118 + Math.cos(a * 2) * 14;
  CZ_DEMO.s[0].push(Math.round(450 + Math.cos(a) * rx), Math.round(262 + Math.sin(a) * ry));
}
function czCanvas(w, h, o) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return [c, c.getContext('2d', o)];
}
// resimlerin tek renk gölgesi (dolgunun konturu, canlanan Çizgiş'in kâğıtta bıraktığı delik)
function czShadow(col, ...cvs) {
  const [c, g] = czCanvas(cvs[0].width, cvs[0].height);
  for (const q of cvs) g.drawImage(q, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---- çizgi: iki katmana işlenir, g0 kontur, g1 renk. from: yalnız bu noktadan sonrası (parmak hareket ederken), jit: titrek ikinci kare
function czPath(g, s, from = 1, jit = 0) {
  const j = i => (jit ? (hash(i * 7 + jit) - 0.5) * jit : 0);
  g.lineCap = g.lineJoin = 'round'; g.beginPath();
  for (let i = Math.max(1, from); i < s.length; i += 2) g.lineTo(s[i] + j(i), s[i + 1] + j(i + 1));
  if (s.length === 3 || from >= s.length - 2) g.lineTo(s[s.length - 2] + 0.1, s[s.length - 1]); // tek nokta da görünsün
}
function czStroke(g0, g1, s, w, edge, from = 1, done = true, jit = 0) {
  const col = CZ_COL[s[0]];
  czPath(g0, s, from, jit); g0.lineWidth = w + edge * 2; g0.strokeStyle = OUT; g0.stroke();
  czPath(g1, s, from, jit); g1.lineWidth = w; g1.strokeStyle = col; g1.stroke();
  if (done) { g1.lineWidth = w * 0.2; g1.strokeStyle = shade(col, -0.16); g1.stroke(); } // ortasındaki iz: dolu karalamada da çizgi seçilir
}
function czBounds(strokes) {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const s of strokes) for (let i = 1; i < s.length; i += 2) {
    b.x0 = Math.min(b.x0, s[i]); b.x1 = Math.max(b.x1, s[i]);
    b.y0 = Math.min(b.y0, s[i + 1]); b.y1 = Math.max(b.y1, s[i + 1]);
  }
  return b;
}
// uçları neredeyse kavuşan çizgi kapalı sayılır: çocuk çemberi tam kapatamaz
function czClosed(s, pen) {
  const b = czBounds([s]), n = s.length;
  return n > 11 && Math.hypot(s[1] - s[n - 2], s[2] - s[n - 1]) < Math.max(b.x1 - b.x0, b.y1 - b.y0) * 0.25 + pen;
}

// ---- çizgilerin şekli: uzun kenarı 96 hücre olan küçük bir maskeden okunur
function czGrid(d, x0, y0, w, h, pen) {
  const q = 96 / Math.max(w, h), N = Math.ceil(w * q), M = Math.ceil(h * q), n = N * M;
  const [, g] = czCanvas(N, M, { willReadFrequently: true });
  g.scale(q, q); g.translate(-x0, -y0);
  for (const s of d.s) { czPath(g, s); g.lineWidth = pen; g.strokeStyle = CZ_COL[s[0]]; g.stroke(); }
  const px = g.getImageData(0, 0, N, M).data;
  for (const s of d.s) if (czClosed(s, pen)) {
    g.beginPath(); g.moveTo(s[1], s[2]); g.lineTo(s[s.length - 2], s[s.length - 1]); g.lineWidth = 3 / q; g.stroke();
  }
  const wall = g.getImageData(0, 0, N, M).data;
  const near = (i, f) => { const c = i % N; if (c) f(i - 1); if (c < N - 1) f(i + 1); if (i >= N) f(i - N); if (i < n - N) f(i + N); };
  return {
    q, N, M, n, row: i => Math.floor(i / N), X: i => (i % N + 0.5) / q + x0, Y: i => (Math.floor(i / N) + 0.5) / q + y0,
    ink: i => px[i * 4 + 3] > 90, solid: i => px[i * 4 + 3] > 250, wall: i => wall[i * 4 + 3] > 90,
    // hücrenin rengi: CZ_COL'daki en yakını
    col(i) {
      const far = v => hexToRgb(v).reduce((a, c, k) => a + Math.abs(c - px[i * 4 + k]), 0);
      return CZ_COL.reduce((b, v, j) => (far(v) < far(CZ_COL[b]) ? j : b), 0);
    },
    // komşudan komşuya yayılır: enter(b, a) true derse a'dan b'ye geçer. Gezilen hücreleri döner
    spread(cells, enter) {
      for (let i = 0; i < cells.length; i++) near(cells[i], b => { if (enter(b, cells[i])) cells.push(b); });
      return cells;
    },
  };
}
// kapalı yerler, çevresindeki çizginin açık rengiyle (açık çizginin içi boş kalır). Hiç yoksa null
function czInside(d, G, out) {
  const [c, g] = czCanvas(G.N, G.M), seen = new Uint8Array(G.n);
  let any = false;
  for (let i = 0; i < G.n; i++) {
    if (out[i] || seen[i] || G.ink(i)) continue;
    const edge = [];
    seen[i] = 1;
    const cells = G.spread([i], b => {
      if (G.ink(b)) { edge.push(b); return false; }
      if (out[b] || seen[b]) return false;
      seen[b] = 1; return true;
    });
    if (cells.length < 3) continue;
    const e = edge.find(G.solid);
    any = true; g.fillStyle = shade(CZ_COL[e === undefined ? d.s[0][0] : G.col(e)], 0.45);
    for (const a of cells.concat(edge)) g.fillRect(a % G.N - 0.5, G.row(a) - 0.5, 2, 2);
  }
  return any ? c : null;
}
// ayrı parçalar: { cells, rim: kenarından en çok 36 hücre }. İlki gövde: en büyüğü, eşitlerde yukarıdaki
function czParts(G, out) {
  const seen = new Uint8Array(G.n), parts = [];
  for (let i = 0; i < G.n; i++) {
    if (out[i] || seen[i]) continue;
    const rim = [];
    seen[i] = 1;
    const cells = G.spread([i], (b, a) => {
      if (out[b]) { if (rim[rim.length - 1] !== a) rim.push(a); return false; }
      if (seen[b]) return false;
      seen[b] = 1; return true;
    });
    const y = cells.reduce((s, a) => s + G.row(a), 0) / cells.length / G.M, step = Math.ceil(rim.length / 36);
    parts.push({ cells, rim: rim.filter((_, j) => j % step === 0), rank: cells.length * (1.2 - y * 0.4) });
  }
  return parts.sort((a, b) => b.rank - a.rank);
}
// ayrı parçalar en yakınına iple bağlanır: hiçbir şey havada kalmaz. [x, y, x, y]: parçadan gövdeye
function czRopes(G, parts) {
  const ropes = [], rest = parts.slice(1, 40).map(p => ({ p, d: Infinity }));
  for (let on = parts[0]; rest.length;) {
    for (const v of rest) for (const a of v.p.rim) for (const b of on.rim) {
      const z = Math.hypot(a % G.N - b % G.N, G.row(a) - G.row(b));
      if (z < v.d) Object.assign(v, { d: z, a, b });
    }
    const v = rest.reduce((m, q) => (q.d < m.d ? q : m));
    rest.splice(rest.indexOf(v), 1);
    ropes.push([G.X(v.a), G.Y(v.a), G.X(v.b), G.Y(v.b)]);
    on = v.p;
  }
  return ropes;
}
// her hücrenin dışarıya uzaklığı (iki geçiş)
function czDepth(G, out) {
  const { N, n } = G, m = new Float32Array(n);
  for (let i = 0; i < n; i++) m[i] = out[i] ? 0 : 99;
  for (let i = N + 1; i < n; i++) if (m[i]) m[i] = Math.min(m[i], m[i - 1] + 1, m[i - N] + 1, m[i - N - 1] + 1.4, m[i - N + 1] + 1.4);
  for (let i = n - N - 2; i >= 0; i--) if (m[i]) m[i] = Math.min(m[i], m[i + 1] + 1, m[i + N] + 1, m[i + N + 1] + 1.4, m[i + N - 1] + 1.4);
  return m;
}
/* Bacakların çıktığı hücreler: yalnız alttaki üçte birden, hep mürekkebin altından. Altta 2-4 ayrı uç varsa çocuk bacak çizmiştir, her ucuna
   bir ayak; yoksa yürüyüşüne göre dizilir. Ayaklar üst üste binmesin: her birine altta 14 birim yer (k: kâğıt pikselinden 100 birimlik gövdeye) */
function czFeet(G, out, gait, want, k) {
  const low = [], ends = [];
  for (let c = 0; c < G.N; c++) for (let r = G.M - 1; r >= G.M * 0.67; r--) if (!out[r * G.N + c]) { low.push(r * G.N + c); break; }
  for (const i of low) {
    const g = ends[ends.length - 1];
    if (g && i % G.N - g[g.length - 1] % G.N < 3) g.push(i); else ends.push([i]);
  }
  if (ends.length > 1 && ends.length < 5 && gait !== 'tirtil') return ends.map(g => g[g.length >> 1]);
  const legs = clamp(Math.round(low.length / G.q * k / 14), 2, want);
  return Array.from({ length: legs }, (_, i) => low[Math.round((0.1 + 0.8 * i / (legs - 1)) * (low.length - 1))]);
}
// kolların çıktığı hücreler: gövdede, gözün hemen altındaki sıralarda, gözden en çok 30 birim ötede
function czHands(G, cells, eye, depth, k) {
  const y = G.row(eye) + Math.min(depth, 14) * 0.5, far = 30 / k * G.q;
  return [-1, 1].map(side => {
    const fit = i => {
      const c = (i % G.N - eye % G.N) * side;
      return Math.min(c, far) - Math.max(0, c - far) * 2 - Math.abs(G.row(i) - y) * 1.4;
    };
    return cells.reduce((b, i) => (fit(i) > fit(b) ? i : b), eye);
  });
}
/* Sesi, en uzun çizginin kendisi: yukarı giden çizgi tiz, aşağı giden pes. Minik olan kalın, kocaman olan ince sesli */
function czTune(s, big, mid, h) {
  const base = lerp(130, 560, clamp(big / 520, 0, 1)), last = (s.length - 1) / 2 - 1;
  return [0, 1, 2, 3, 4].map(i => {
    const y = s[2 + 2 * Math.round(i / 4 * last)];
    return clamp(base * Math.pow(2, (mid - y) / Math.max(120, h)), 80, 1400);
  });
}
const CZ_LEG = { minik: 40, tirtil: 15, uzun: 36, top: 24 }; // yürüyüşe göre bacak boyu
// eksik bir çizim oyunu durdurmasın: noktasız çizgi sayılmaz, hiç çizgisi yoksa ortada bir nokta olur
function czWhole(d) {
  const s = d.s.filter(q => q.length > 2);
  return { e: d.e, s: s.length ? s : [[4, 450, 260]] };
}
/* Çizimin bütün ölçüleri, kâğıt pikselinde (k: 100 birimlik gövdeye çevirir). pen verilmezse çok büyük resimde kalem de kalınlaşır */
function czShape(d, pen) {
  d = czWhole(d);
  const box0 = czBounds(d.s), big = Math.max(box0.x1 - box0.x0, box0.y1 - box0.y0) + CZ_PEN, k = Math.min(100 / big, 0.8);
  pen = pen || Math.max(CZ_PEN, big * 0.12);
  const pad = pen / 2 + 6 / k, x0 = box0.x0 - pad, y0 = box0.y0 - pad, w = box0.x1 + pad - x0, h = box0.y1 + pad - y0;
  const G = czGrid(d, x0, y0, w, h, pen), at = i => ({ x: G.X(i), y: G.Y(i) });
  // dışarısı: kenarlardan içeri akan boşluk
  const out = new Uint8Array(G.n), edge = [];
  const pour = i => { if (out[i] || G.wall(i)) return false; out[i] = 1; return true; };
  for (let i = 0; i < G.n; i++) if ((i % G.N === 0 || i % G.N === G.N - 1 || i < G.N || i >= G.n - G.N) && pour(i)) edge.push(i);
  G.spread(edge, pour);
  const parts = czParts(G, out), depth = czDepth(G, out), cells = parts[0].cells;
  // göz: gövdenin en dolgun yeri, elden geldiğince yukarıda ve ortada
  const fit = i => Math.min(depth[i] * k / G.q, 24) - G.row(i) / G.M * 9 - Math.abs(i % G.N - G.N / 2) / G.N * 6;
  const eye = cells.reduce((b, i) => (fit(i) > fit(b) ? i : b), cells[0]);
  const gait = big * k < 48 ? 'minik' : w / h > 1.75 ? 'tirtil' : h / w > 1.5 ? 'uzun' : 'top';
  const want = gait === 'tirtil' ? clamp(Math.round(w * k / 17), 4, 7) : gait === 'top' && w * k > 74 ? 3 : 2;
  const s0 = d.s.reduce((a, b) => (b.length > a.length ? b : a)), z = Math.round(hash(s0[1] + s0[2] * 3) * 97);
  return {
    x0, y0, w, h, k, pen, gait, bot: box0.y1 + pen / 2,
    fill: czInside(d, G, out), ropes: czRopes(G, parts), eye: Object.assign(at(eye), { r: depth[eye] / G.q }),
    legs: czFeet(G, out, gait, want, k).map(at), arms: czHands(G, cells, eye, depth[eye], k).map(at), leg: CZ_LEG[gait],
    tune: czTune(s0, big, y0 + h / 2, h), col: CZ_COL[s0[0]], limb: shade(CZ_COL[s0[0]], -0.25),
    shoe: ['#ff4d5e', '#ffd23f', '#3d9bff', '#fff', '#45c95a'][z % 5], mouth: z % 4,
  };
}

// ---- canlı resim
// kapalı yerleri boyar: rengin altına; ucu açık kalan yerde konturuyla
function czFill(g0, g1, b, edge) {
  if (!b.fill) return;
  const c = czShadow(OUT, b.fill);
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g0.drawImage(c, b.x0 + x * edge, b.y0 + y * edge, b.w, b.h);
  g1.globalCompositeOperation = 'destination-over'; g1.drawImage(b.fill, b.x0, b.y0, b.w, b.h); g1.globalCompositeOperation = 'source-over';
}
function czRope(g, r, sag, out, col, w) {
  g.lineCap = 'round'; g.beginPath(); g.moveTo(r[0], r[1]);
  g.quadraticCurveTo((r[0] + r[2]) / 2 + sag * 0.6, (r[1] + r[3]) / 2 + sag, r[2], r[3]);
  g.lineWidth = w; g.strokeStyle = out ? OUT : col; g.stroke();
}
// bitmiş çizimin bedeni: şekil ve titreyen iki karelik resim (cv). Ölçüler ~100 birimlik gövdede, (0, 0) altının ortası. En çok 14'ü elde tutulur
const czCache = new Map();
function czBody(d) {
  const old = czCache.get(d);
  if (old) { czCache.delete(d); czCache.set(d, old); return old; }
  const s = czShape(d), { k, pen } = s, R = 2.4 * k, edge = 4.5 / k;
  const cv = [0, pen * 0.16].map(jit => {
    const [a, g0] = czCanvas(s.w * R, s.h * R), [c, g1] = czCanvas(s.w * R, s.h * R), sag = (jit ? 9 : 3) / k;
    for (const g of [g0, g1]) { g.scale(R, R); g.translate(-s.x0, -s.y0); }
    for (const r of s.ropes) { czRope(g0, r, sag, true, '', 9 / k); czRope(g1, r, sag, false, s.limb, 4 / k); }
    for (const q of czWhole(d).s) czStroke(g0, g1, q, pen, edge, 1, true, jit);
    czFill(g0, g1, s, edge);
    g0.setTransform(1, 0, 0, 1, 0, 0); g0.drawImage(c, 0, 0);
    return a;
  });
  const unit = q => ({ x: (q.x - s.x0 - s.w / 2) * k, y: (q.y - s.y0 - s.h) * k });
  const b = Object.assign(s, { cv, er: clamp(s.eye.r * k * 0.62, 12, 17), eye: unit(s.eye), legs: s.legs.map(unit), arms: s.arms.map(unit) });
  b.w *= k; b.h *= k;
  czCache.set(d, b);
  if (czCache.size > 14) czCache.delete(czCache.keys().next().value);
  return b;
}
function czSing(b, vol = 0.14, dest) {
  b.tune.forEach((f, i) => {
    Snd.tone(f, 0.13, { type: 'triangle', vol, slide: b.tune[Math.min(4, i + 1)], delay: i * 0.1, vib: [24, f * 0.04], filter: 2400, dest });
  });
}
// göz türleri: kâğıtta her seferinde sıradaki bakar. o: { look: { x, y }, shut, wide }
function czEyes(e, r, t, o = {}) {
  const look = o.look || { x: 0.5, y: 0.1 }, blink = o.shut || (t * 1000 + e * 700) % 3100 < 130 ? 0.12 : 1, g = r * 1.04;
  const eye = (x, y, q, iris) => eyeBall(x, y, q, look.x, look.y, blink, iris), both = f => { f(-1); f(1); };
  switch (e % CZ_EYES) {
    case 0: eye(-g, 0, r); eye(g, 0, r * 1.12); break;
    case 1: eye(0, 0, r * 1.5, '#45c95a'); break; // tek göz
    case 2: eye(-g * 1.5, 2, r * 0.8); eye(0, -r * 0.5, r * 0.95); eye(g * 1.5, 2, r * 0.8); break; // üç göz
    case 3: // salyangoz: sapların ucunda
      both(q => {
        ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(q * g * 0.6, r * 0.8);
        ctx.quadraticCurveTo(q * g * 1.4, -r, q * g + Math.sin(t * 7 + q) * 3, -r * 1.9); ctx.stroke();
      });
      both(q => eye(q * g + Math.sin(t * 7 + q) * 3, -r * 2, r * 0.95)); break;
    case 4: // uykulu
      both(q => {
        eye(q * g, 0, r);
        if (o.wide) return;
        ctx.lineWidth = 3.5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(q * g, 0, r, Math.PI, TAU); ctx.closePath();
        ctx.fillStyle = '#c79bff'; ctx.fill(); ctx.stroke();
      }); break;
    case 5: eye(-g, 0, r * 0.7); eye(g, 0, r * 1.45); break; // biri küçük biri kocaman
    case 6: // gözlüklü
      both(q => { eye(q * g, 0, r * 0.8); ctx.lineWidth = 4; ctx.strokeStyle = '#ff4d5e'; circ(q * g * 1.05, 0, r * 1.12, null, true); }); break;
    case 7: // kirpikli
      both(q => {
        eye(q * g, 0, r, '#ff9f1c');
        ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath();
        for (const a of [-0.5, 0, 0.5]) {
          ctx.moveTo(q * g + Math.sin(a) * r, -Math.cos(a) * r); ctx.lineTo(q * g + Math.sin(a) * r * 1.5, -Math.cos(a) * r * 1.55);
        }
        ctx.stroke();
      }); break;
  }
}
// kol, bacak: kalın konturlu eğri
function czLimb(col, w, x0, y0, cx, cy, x1, y1) {
  ctx.lineCap = 'round';
  for (const [c, q] of [[OUT, w * 1.9], [col, w]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.strokeStyle = c; ctx.lineWidth = q; ctx.stroke();
  }
}
// bütün ayaklar aynı yerden mi çıkıyor (o zaman yana açılırlar)
const czTight = (b, d) => Math.abs(b.legs[0].x - b.legs[b.legs.length - 1].x) < d;
/* Çizgiş. (x, y): ayakların bastığı yer, s ölçek (gövde ~100 birim). o (hepsi isteğe bağlı):
   ph adım açısı · run 0..1 koşma · leg bacak boyu · pop 0..1 bacaklar çıkarken · hop, rot, sq zıplama, dönme, ezilme · hat · spots çamur, boya
   yüz: eyes, look, shut, wide, sing · kollar: rope iki eliyle ipi tutar, up yukarıda, wave sallar, nose burnunu tutar */
function drawCizgis(d, x, y, s, t, o = {}) {
  const b = czBody(d), pop = o.pop == null ? 1 : o.pop, run = o.run || 0, ph = o.ph || t * 5, leg = (o.leg || b.leg) * pop, sq = o.sq || 0;
  const lift = leg - 3 + (run ? Math.abs(Math.sin(ph)) * 5 * run : Math.sin(t * 4) * 1.5); // gövdenin yerden yüksekliği
  ctx.save(); ctx.translate(x, y - (o.hop || 0)); ctx.scale(s * (1 + sq * 0.35), s * (1 - sq * 0.35));
  if (o.rot) { ctx.translate(0, -leg - b.h / 2); ctx.rotate(o.rot); ctx.translate(0, leg + b.h / 2); }
  if (pop > 0.05) czDrawLegs(b, ph, run, lift);
  ctx.save(); ctx.translate(0, -lift); ctx.rotate(run ? Math.sin(ph) * 0.05 : Math.sin(t * 2) * 0.02);
  if (o.rope) czDrawArm(b, 0, t, ph, run, pop, o); // ipe uzanan arka kol yüzün önünden geçmesin
  ctx.drawImage(b.cv[Math.floor(t * 5) % 2], -b.w / 2, -b.h, b.w, b.h);
  for (const q of o.spots || []) circ(b.eye.x + q.u * b.w * 0.3, b.eye.y + q.v * b.h * 0.25, q.r, q.col);
  if (pop > 0.05) { if (!o.rope) czDrawArm(b, 0, t, ph, run, pop, o); czDrawArm(b, 1, t, ph, run, pop, o); }
  ctx.translate(b.eye.x, b.eye.y);
  czMouth(b, t, o);
  czEyes(o.eyes == null ? d.e : o.eyes, b.er, t, o);
  if (o.hat) { ctx.translate(0, -b.er * 1.5 - 8); ctx.scale(0.4, 0.4); drawHat(o.hat, t); }
  ctx.restore(); ctx.restore();
}
function czDrawLegs(b, ph, run, lift) {
  const spread = czTight(b, 16) ? 11 : 0, [rx, ry] = b.gait === 'minik' ? [14, 8] : [9, 6];
  b.legs.forEach((f, i) => {
    const a = ph + i * (b.gait === 'tirtil' ? 1.3 : Math.PI);
    const fx = f.x + (i - (b.legs.length - 1) / 2) * spread + Math.cos(a) * 13 * run, fy = -Math.max(0, Math.sin(a)) * 13 * run - 5;
    czLimb(b.limb, 6, f.x, f.y - lift - 5, (f.x + fx) / 2 + 7 * run, (f.y - lift + fy) / 2, fx, fy);
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; ell(fx + 4, fy, rx, ry, 0, b.shoe, true);
  });
}
// i: 0 sol, 1 sağ
function czDrawArm(b, i, t, ph, run, pop, o) {
  const a = b.arms[i], E = b.eye, side = i ? 1 : -1;
  if (o.nose && i) { czLimb(b.limb, 5, a.x, a.y, a.x + 6, E.y + 30, E.x + 6, E.y + b.er * 1.5); return; }
  if (o.wave && !i) { czLimb(b.limb, 6, a.x, a.y, a.x - 20, a.y - 2, a.x - 22 + Math.sin(t * 13) * 11, a.y - 34); return; }
  if (o.rope) { czLimb(b.limb, 5, a.x, a.y, a.x + 6, a.y + 9, Math.max(a.x + 14, b.w * 0.42), a.y + 1); return; }
  const y = o.sing || o.up ? -26 : 8 + Math.sin(ph + i * 3) * 8 * (run || 0.4);
  czLimb(b.limb, 5, a.x, a.y, a.x + side * 12 * pop, a.y + 8, a.x + side * 18 * pop, a.y + y * pop);
}
function czMouth(b, t, o) {
  const r = b.er;
  ctx.save(); ctx.translate(0, r * 1.75); ctx.lineWidth = 3.5; ctx.strokeStyle = OUT; ctx.fillStyle = '#8c2340';
  if (o.sing || o.wide) ell(0, 2, r * 0.5, r * 0.55 * (o.sing ? 0.6 + Math.abs(Math.sin(t * 16)) * 0.7 : 1), 0, '#8c2340', true);
  else if (o.nose) { ctx.beginPath(); ctx.moveTo(-7, 3); ctx.quadraticCurveTo(0, -4, 7, 3); ctx.stroke(); }
  else {
    ctx.beginPath(); ctx.moveTo(-r * 0.8, -2); ctx.quadraticCurveTo(0, r * 1.1, r * 0.8, -2);
    if (b.mouth) { ctx.closePath(); ctx.fill(); }
    ctx.stroke();
    if (b.mouth > 1) box(-3 + (b.mouth - 2) * 5, -1, 6, 6, 1, '#fff', OUT, 2); // tek diş
  }
  ctx.restore();
}
// madalyadaki yüzü: r yarıçaplı dairede, çiziminin gözlerinin çevresi
function czFace(r, t) {
  const b = czBody(Doodle.me);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.scale(r / 38, r / 38); ctx.translate(-b.eye.x, -b.eye.y - 8);
  ctx.drawImage(b.cv[0], -b.w / 2, -b.h, b.w, b.h);
  ctx.translate(b.eye.x, b.eye.y); czMouth(b, t, { sing: true }); czEyes(Doodle.me.e, b.er, t);
}
// boya kalemi: (x, y) kutusunun üstü, ucu yukarıda
function drawCrayon(x, y, s, col, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.lineJoin = 'round';
  box(-19, 0, 38, 96, 6, fade(0, 96, shade(col, 0.2), col, shade(col, -0.2)), OUT, 5);
  ink('M-15 0 L-8 -26 Q0 -34 8 -26 L15 0Z', col, OUT, 5);
  box(-19, 16, 38, 8, 0, '#ffffff8c'); box(-19, 72, 38, 8, 0, '#ffffff8c'); box(-11, 6, 6, 80, 3, '#ffffff66');
  ctx.restore();
}

/* Çizgişlerin listesi ve yaşadıkları yerler: garajdaki sehpa, yoldaki uçurtma, partideki ressam. Yolda ve partide Story'nin bir modülüdür.
   list[0] hep patatestir (kaydedilmez); cur: binici, yani arabayla yarışa çıkan */
const CZ_SPOT = [[640, 706], [150, 706], [58, 706]]; // garajda durdukları yer: binici arabanın altında, ötekiler sehpanın solunda
const CZ_INTRO = 4.8; // garajda kalemin patatesi çizmesi bu kadar sürer (sn)
const Doodle = {
  list: [CZ_DEMO], cur: 0, eye: 1, waved: false, on: false, dead: false, pets: [], away: [], turn: 0, introT: 0, hintT: 0, back: null, land: null,
  before: null, // son çizim girmeden önceki binici
  load() {
    Object.assign(this, { list: [CZ_DEMO], eye: 1, waved: false });
    let cur = -1;
    try {
      const s = JSON.parse(localStorage.getItem('cade-cizgis') || 'null') || {}, num = v => Number.isInteger(v) && v >= 0 && v <= 1000;
      const stroke = q => Array.isArray(q) && q.length >= 3 && q.length < 4000 && q.length % 2 === 1 && q.every(num) && q[0] < CZ_COL.length;
      const ok = d => d && num(d.e) && Array.isArray(d.s) && d.s.length && d.s.length < 300 && d.s.every(stroke);
      if (Array.isArray(s.list)) s.list.slice(-CZ_MAX).forEach((d, i) => {
        if (!ok(d)) return;
        if (i + 1 === s.cur) cur = this.list.length;
        this.list.push({ e: d.e, r: d.r ? 1 : 0, s: d.s });
      });
      if (num(s.eye)) this.eye = s.eye;
      this.waved = !!s.waved;
    } catch (e) { /* yok say */ }
    this.cur = cur > 0 ? cur : this.own;
  },
  save() {
    const { eye, cur, waved } = this, list = this.list.slice(1);
    try { localStorage.setItem('cade-cizgis', JSON.stringify({ v: 1, eye, cur, waved, list })); } catch (e) { /* yer yok: bu oyunda yine yaşar */ }
  },
  get me() { return this.list[this.cur] || CZ_DEMO; },
  get own() { return this.list.length - 1; }, // çocuk kaç tane çizdi
  /* çizim listeye girer (ya da güncellenir) ve binici olur; boşu girmez, boşalan çıkar.
     Liste dolunca hiç yarışa çıkmamış en eski çizim gider; binici hiç gitmez */
  keep(d) {
    czCache.delete(d);
    d.s = d.s.filter(s => s.length > 2);
    if (!d.s.length) { this.lose(d); return; }
    for (let n = 0; n < 6 && d.s.reduce((a, s) => a + s.length, 0) > 5000; n++) { // çok uzun karalama seyreltilir: noktaların yarısı kalır
      // çizgi yerinde kısalır: o sırada başka bir parmak onu sürdürüyor olabilir
      for (const s of d.s) if (s.length > 8) s.splice(0, s.length, ...s.filter((_, i) => !i || (i - 1 >> 1) % 2 === 0 || i > s.length - 3));
    }
    if (!this.list.includes(d)) { this.before = this.me; this.list.push(d); }
    if (this.own > CZ_MAX) {
      const i = this.list.findIndex((q, j) => j && !q.r && q !== d && j !== this.cur);
      this.list.splice(i > 0 ? i : this.cur === 1 ? 2 : 1, 1);
    }
    this.cur = this.list.indexOf(d); this.save();
  },
  // bütün izi silinen çizim (avuçmuş) hiç olmamış gibi: listeden çıkar, eski binici geri gelir
  lose(d) {
    const i = this.list.indexOf(d), me = this.me === d ? this.before : this.me;
    if (i < 1) return;
    this.list.splice(i, 1); this.cur = Math.max(0, this.list.indexOf(me)) || this.own; this.save();
  },

  // ---- yol: arabanın arkasında, egzoz izinin üstünde ipe tutunmuş uçurtma
  start() {
    const b = czBody(this.me);
    this.back = null;
    if (this.cur && !this.me.r) { this.me.r = 1; this.save(); }
    this.k = this.size(b);
    this.home = Math.max(188, 142 + b.w * this.k / 2); // ▲ 136'da biter, kule 300'de durur
    Object.assign(this, { t: 0, hist: [], x: this.home, y: Drive.ly, z: 0, low: 98, hover: 98, ph: 0, wind: 0, grow: 0, rot: 0, spin: 0, sq: 0,
      stilt: 0, spots: [], eyes: null, act: null, bonk: false, singT: 0, singAt: 0, waveT: 0 });
    this.makeFans();
  },
  stop() {},
  // yoldaki ölçeği: kapladığı alan hep aynı kalır (yuvarlak ~70 px, geniş yılan ~100 px)
  size(b) { const h = b.h + b.leg; return Math.min(1, 70 / Math.sqrt(b.w * h), 100 / b.w, 92 / h); },
  // eski Çizgişler (en çok üçü) bekleyen arkadaşların yanında durur, onunla birlikte sevinir
  makeFans() {
    this.fans = []; this.queue = shuffle(this.list.filter(q => q !== this.me)).slice(0, 3); this.todo = this.queue.slice();
  },
  fan(o) { const d = this.queue.shift(); if (d) this.fans.push({ d, o, x: o.x + 210, sx: W * 2, hop: 0, hv: 0, singT: 0, paid: false }); },
  cheer(q) {
    q.hv = 520; q.singT = 0.6; czSing(czBody(q.d), 0.1);
    if (!q.paid) { q.paid = true; Drive.addStar(q.sx, 340); }
  },
  moveFans(dt) {
    if (this.todo.length) czBody(this.todo.pop()); // resimleri geri sayımda, karede bir tane hazırlanır
    for (const q of this.fans) {
      q.sx = Drive.sx(q); q.singT -= dt;
      q.hv -= 1800 * dt; q.hop = Math.max(0, q.hop + q.hv * dt);
      if (!q.hop) q.hv = q.sx > 0 && q.sx < 900 ? 260 : 0;
      if (q.o.state !== 'wait' && !q.paid) this.cheer(q);
      if (q.sx > 150 && q.sx < 1100) Story.target({ x: q.sx, y: 366, r: 50, f: () => { this.cheer(q); Drive.pickup(q.o, 'tap'); }, mod: this }); // arkadaşına dokunmuş sayılır
    }
  },
  drawNear(t) {
    for (const q of this.fans) if (q.sx > -80 && q.sx < W + 80) {
      drawCizgis(q.d, q.sx, 414, Math.min(0.8, 92 / czBody(q.d).w), t + q.x, { hop: q.hop, sing: q.singT > 0, up: true, wide: q.sx > 240 && q.sx < 620,
        look: { x: clamp((CARX - q.sx) / 200, -1, 1), y: 0.6 } });
    }
  },
  input(kind) {
    if (kind !== 'honk') return;
    this.singAt = 0.35; // kornadan sonra o da öter
    for (const q of this.fans) if (q.sx > 0 && q.sx < W) this.cheer(q);
  },
  react(ev, col) {
    if (ev === 'banana') this.spin = 1.1;
    if (ev === 'ramp') this.trick(true);
    if (ev === 'dev') this.trick();
    if (ev === 'gate') this.eyes = (this.me.e + randi(1, CZ_EYES - 1)) % CZ_EYES; // sihirli kapı: yeni gözler
    if (ev === 'mud' || ev === 'paint') {
      for (let i = 0; i < 3; i++) this.spots.push({ u: rand(-1, 1), v: rand(-0.6, 1.2), r: rand(5, 9), col: col || '#7a4a1e' });
      if (this.spots.length > 9) this.spots.splice(0, 3);
    }
    if (ev === 'wash') this.spots = [];
  },
  // muzdan düşen arkadaş yola değil onun üstüne düşer: Drive.freePos'taki zemin bu kadar yükselir
  cushion(st) { return this.on && st < 1.2 ? 40 * Math.min(1, (1.2 - st) * 6) : 0; },
  /* Numarası çizimin şeklinden gelir; rampada kendiliğinden, dokununca her zaman yapar, o sırada büyür:
     geniş (tirtil) kâğıt uçak gibi süzülür · uzun olanın bacakları yola kadar uzar, sırık gibi yürür
     minik yola düşüp üç kez seker · ötekiler çift takla atıp GÜM diye iner */
  trick(ramp = false) { if (!this.act) this.act = { gait: czBody(this.me).gait, t: ramp ? -0.2 : 0, n: 0, ramp }; },
  doTrick(dt) {
    const a = this.act, o = { z: 0, rot: 0, low: 1, stilt: 0 };
    if (!a) return o;
    const was = a.t;
    a.t += dt;
    if (a.t < 0) return o;
    if (was <= 0) { if (a.gait === 'tirtil') Snd.whee(); else Snd.hop(); }
    const u = Math.min(1, a.t / { minik: 1.7, uzun: 1.5, tirtil: 2, top: 0.95 }[a.gait]), e = Math.sin(u * Math.PI);
    if (a.gait === 'minik') this.bounce(a, o);
    else if (a.gait === 'uzun') { o.stilt = clamp(Math.min(u * 5, (1 - u) * 5), 0, 1); o.z = o.stilt * 46; o.rot = Math.sin(a.t * 8) * 0.14 * o.stilt; }
    else if (a.gait === 'tirtil') { o.z = e * 90 + Math.sin(a.t * 5) * 14 * e; o.rot = (u - 0.5) * 0.6 * e; this.sq = 0.7 * e; }
    else { o.z = e * 120; o.rot = -u * TAU * 2; }
    if (u < 1) return o;
    this.act = null;
    if (a.gait === 'top') {
      this.sq = 1.3; car.squash = Math.max(car.squash, 0.5);
      Snd.thud(); comic('GÜM!', this.x, this.y - 190, '#ffd93b', 40);
    }
    // çocuğun ilk Çizgiş'i ilk numarasından sonra ona el sallar: "bana dokun, yine yaparım" (bir kez)
    if (a.ramp && this.cur && !this.waved && Story.act && Story.act.k === 's') { this.waveT = 3; this.singAt = 0.01; this.knows(); }
    return o;
  },
  knows() { if (!this.waved) { this.waved = true; this.save(); } },
  // minik: önce düşer, sonra üç kez seker ve yerine çıkar
  bounce(a, o) {
    const hops = [[-0.25, 0.25, 100], [0.25, 0.8, 190], [0.8, 1.25, 130], [1.25, 1.7, 100]], n = hops.findIndex(q => a.t < q[1]);
    if (n < 0) return;
    if (n !== a.n) { a.n = n; this.sq = 0.9; Snd.tone(260 - n * 50, 0.3, { type: 'sine', vol: 0.25, slide: 620 - n * 90 }); poof(this.x, this.y, 0.35); }
    const [t0, t1, h] = hops[n], v = (a.t - t0) / (t1 - t0);
    if (n < 3 || v <= 0.5) { o.low = 0; o.z = Math.sin(v * Math.PI) * h; o.rot = a.t * 9; }
  },
  update(dt) {
    const ease = (k, v, r) => { this[k] += (v - this[k]) * (1 - Math.exp(-dt * r)); };
    this.t += dt;
    this.moveFans(dt);
    // araba ne yaptıysa 0.2 sn sonra yapar (geniş olan daha geç savrulur)
    this.hist.push([Drive.ly, Drive.z]);
    if (this.hist.length > (czBody(this.me).gait === 'tirtil' ? 24 : 14)) this.hist.shift();
    const [ly, z] = this.hist[0], st = Drive.offRider ? Drive.offRider.st : 9, below = st > 0.1 && st < 1; // below: bir arkadaş düşüyor
    const duck = Raccoon.on && Raccoon.phase === 'float', gas = Drive.boostT > 0 || Drive.pedal;
    this.y = ly; this.ph += Drive.speed * dt / 26;
    ease('wind', gas && !this.act && !below && !duck ? 1 : 0, 8);
    ease('grow', this.act && this.act.t > 0 ? 1 : 0, 9);
    // yeri çatı hizası, iz altından akar. Düşen arkadaşın altına koşar (arkadaş üstünde seker); Fındık orada balonla süzülürken alçalır
    ease('low', below ? 0 : duck ? 44 : Drive.finished ? 34 : 98, below ? 16 : 7);
    ease('x', below ? 150 : Drive.finished && Drive.finT > 0.5 ? 206 : this.home + this.wind * 12 + this.grow * 14, below ? 16 : 7);
    if (st > 0.5 && st < 0.62) this.sq = 1.2;
    if (Drive.finished && Drive.finT > 0.75 && !this.bonk) { this.bonk = true; this.sq = 1; Snd.boing(); sparkle(this.x + 24, this.y - 70, 0.6, 7); }
    // rampaya rastlamayan çocuk da bir kez görsün: sürpriz geçince kendiliğinden (sıradaki etkinlik onu bekler)
    if (this.cur && !this.waved && this.waveT <= 0 && Story.act && Story.act.k === 's' && Drive.dist + CARX > Story.act.x1) this.trick(true);
    const o = this.doTrick(dt);
    this.sq *= Math.pow(0.004, dt);
    this.z = z + o.z; this.hover = this.low * o.low; this.stilt = o.stilt;
    this.spin = Math.max(0, this.spin - dt);
    if (this.spin > 0) this.rot += dt * 14;
    else if (o.rot) this.rot = o.rot;
    else if (z > 5) this.rot = Math.sin(this.t * 6) * 0.2;
    else this.rot = Math.atan2(Math.sin(this.rot), Math.cos(this.rot)) * Math.pow(0.001, dt); // en kısa yoldan doğrulur
    if (this.singAt > 0 && (this.singAt -= dt) <= 0) {
      const b = czBody(this.me);
      this.singT = 0.6; czSing(b);
      addP({ kind: 'note', x: this.x, y: this.y - this.hover - 90, vx: -60, vy: -90, size: 28, life: 0.9, col: b.col });
    }
    this.singT -= dt; this.waveT = Story.hold ? 0 : this.waveT - dt;
  },
  /* Gövdesine dokun: numarasını yapar, öter. Arabanın üstüne dokunmak "yukarı şerit" demektir ve önce gelir: yalnız görünen gövdesi onundur,
     çevresi ve ▲'nın yanı yoldur. Yukarıda şerit yokken ve 👆 onu gösterirken alan parmağa göre geniştir */
  click(p) {
    if (Yapis.turnT) return false; // arabayla birlikte topun çevresinde dönüyor
    const b = czBody(this.me), easy = !Drive.lane || this.waveT > 0, h = (b.h + b.leg) * this.k;
    const rx = Math.max(easy ? 46 : 0, b.w * this.k / 2 + 6), ry = Math.max(easy ? 46 : 0, h / 2 + 6);
    if (Math.hypot((p.x - this.x) / rx, (p.y - (this.y - this.z - this.hover - h / 2)) / ry) > 1) return false;
    Story.input('tap'); this.trick(); this.knows(); this.singAt = 0.01; this.waveT = 0;
    return true;
  },
  drawRide(t) {
    const b = czBody(this.me), a = carAnchor(car, CARX, Drive.carY(), Drive.carS(), 'trail'), w = this.wind, k = this.k * (1 + this.grow * 0.5);
    const y = this.y - this.z - this.hover - w * 26 + (this.hover > 40 ? Math.sin(t * 6) * 3 : 0), act = !!this.act;
    if (!Yapis.turnT) ell(this.x, this.y + 1, 26 * clamp(1.2 - (this.y - y) / 300, 0.4, 1), 5, 0, 'rgba(0,0,0,0.22)');
    // ip: bagajdan eline
    const hx = this.x + b.w * 0.42 * k, hy = y - (b.leg + b.h * 0.42) * k;
    ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#8b5a2b'; ctx.beginPath(); ctx.moveTo(a.x + 12, a.y - 14);
    ctx.quadraticCurveTo(lerp(a.x + 12, hx, 0.5) + 14, lerp(a.y, hy, 0.4) + 6, hx, hy); ctx.stroke();
    if (w < 0.5 && !act && this.hover > 6) drawCrayon(this.x + 26, y + 5, 0.56, b.col, Math.PI / 2 - w * 0.5); // bindiği kalem
    // sırık bacaklar: ayaklar yola iner, gövde yerinde kalır
    drawCizgis(this.me, this.x, lerp(y, this.y, this.stilt), k, t, {
      ph: this.ph, run: act || w > 0.3 ? 0.9 : 0, rot: this.rot + w * 1.15, sq: this.sq, leg: b.leg + this.stilt * (this.y - y) / k, spots: this.spots,
      eyes: this.eyes, sing: this.singT > 0, wide: w > 0.4 || this.z > 5 || this.spin > 0 || act, shut: this.x < 165 && this.hover < 20,
      rope: !act, up: act, nose: car.trail === 5 && w < 0.4, wave: this.waveT > 0, look: this.waveT > 0 ? { x: 0, y: 0 } : { x: 0.8, y: -0.2 } });
  },
  drawHud(t) { if (this.waveT > 0) emoji('👆', this.x + 6, this.y - this.z - this.hover + 36 + Math.abs(Math.sin(t * 5)) * 10, 48); },

  // ---- parti: arabanın solunda zıplar, gizli gizli bir şey çizer; ev sahibinin şakasından sonra başının üstüne kaldırır: SENİN araban
  partyStart() {
    const pic = ['araba', Story.ep === 'A' ? 'findik' : 'dev', 'pasta'][(Math.max(1, Macera.n) - 1) % 3];
    // slice: pastayı yutuşu, w: 0..1 çizmesi, show: resmi göstereli kaç sn oldu, flip: 0..1 kâğıdın arkasını çevirmesi (-1: daha değil)
    this.p = { pic, x: -200, hop: 0, hv: 0, sq: 0, beat: -1, singT: 0, slice: -1, w: 0, show: -1, flip: 0, wob: 0, hintT: 0, sang: false, knock: -1 };
  },
  // resmini gösteriyor (ötekiler beklesin); due: daha göstermediyse de
  posing(due) { return this.p.show < 2.6 && (due || this.p.show >= 0); },
  partyUpdate(dt) {
    const p = this.p, ph = End.phase, beat = Math.floor(End.pt / 0.72);
    p.x = ph === 'arrive' ? End.carX - 160 : lerp(p.x, 84, Math.min(1, dt * 4));
    p.hv -= 1800 * dt; p.hop = Math.max(0, p.hop + p.hv * dt);
    if (!p.hop) p.hv = Math.max(0, p.hv);
    p.singT -= dt; p.wob = Math.max(0, p.wob - dt * 2);
    if (ph === 'song' && beat !== p.beat) { p.beat = beat; p.hv = 420; }
    if (End.sang && !p.sang) { p.sang = true; p.singT = 0.7; czSing(czBody(this.me), 0.14, End.sfxBus()); }
    if (ph === 'cheer' && p.slice < 0) p.slice = 0;
    if (p.slice >= 0 && p.slice < 2) this.eatSlice(p, dt);
    p.sq *= Math.pow(p.slice >= 0 && p.slice < 1.3 ? 0.6 : 0.01, dt);
    if (ph === 'thanks' || ph === 'free') p.w = Math.min(1, p.w + dt / 3);
    if (p.show < 0) { // kavanoz, çıkartma gösterisi ve saklambaç bitince; kimse anısını anlatmıyor, çalgısını göstermiyorken
      if (p.w >= 1 && ph === 'free' && End.again.visible && !End.reveal && !Story.call(Raccoon, 'partyBusy') && !Story.call(Orkestra, 'telling')) this.showPic(p);
      return;
    }
    const was = p.show;
    p.show += dt;
    if (was < 2.6 && p.show >= 2.6) for (const g of End.guests) g.turn = 1;
    // ilk şarkı ve finali bitene kadar arkasını çevirmez: çocuk çalarken aklı kâğıda gitmesin
    if (p.show > 6 && End.again.visible && !End.reveal && !Story.call(Raccoon, 'partyBusy') && !(Orkestra.song && !Orkestra.finN)) {
      if (!p.flip) Snd.whoosh();
      p.flip = Math.min(1, p.flip + dt * 2.5); p.hintT += dt;
    }
  },
  // bir dilimi bütün yutar, şişer, geğirir
  eatSlice(p, dt) {
    const was = p.slice, at = v => was < v && p.slice >= v;
    p.slice += dt;
    if (at(0.5)) { Snd.pop(); p.sq = 1.6; p.hv = 200; }
    if (at(1.3)) { p.singT = 0.5; p.sq = -0.6; Snd.fart(0, 0.4); comic('GARK!', p.x + 60, 520, '#9dff6f', 46); }
  },
  // herkes dönüp bakar, ev sahibi alkışlar
  showPic(p) {
    p.show = 0; p.hv = 520; p.singT = 0.6;
    Snd.magic(); Snd.clap(); czSing(czBody(this.me), 0.12);
    End.voice.say('Seni çizdim!', 2, { ttl: 4, who: 'cizgis' });
    confetti(20, 20, 260, 420);
    End.hostJv = 560;
    for (const g of End.guests) { End.hop(g); g.turn = -1; }
  },
  // kâğıdın yeri: açılırken 2 sn büyük ve arabanın yukarısında, sonra başının üstünde. Arabayı örtmez, dokunuşunu almaz
  picAt() {
    const s = this.p.show, k = 0.84 + 0.5 * clamp(Math.min(s * 5, (2.4 - s) * 3), 0, 1);
    return { x: 84 * k + 6, y: 530 - (k - 0.84) * 280, k };
  },
  // kâğıdın kapladığı yer: [x0, y0, x1, y1]
  sheetBox() { const c = this.picAt(), w = 84 * c.k, h = 62 * c.k; return this.p.show < 0 ? null : [c.x - w, c.y - h, c.x + w, c.y + h]; },
  partyClick(q) {
    const p = this.p, c = this.picAt();
    if (End.balloons.some(b => Math.hypot(q.x - b.x, q.y - b.y) < 50)) return false;
    if (p.show >= 0 && Math.abs(q.x - c.x) < 92 * c.k && Math.abs(q.y - c.y) < 74 * c.k) {
      // şarkı çalan çocuğun kâğıda değen parmağı da nota söyletir, kâğıt sallanır; hemen bir daha kâğıda dokununca açılır
      const again = p.knock === Orkestra.sndT;
      Snd.pop();
      if (p.flip >= 1 && !Orkestra.fin && (again || !Orkestra.playing)) { go(Paper); return true; }
      p.wob = 1; Story.call(Orkestra, 'touch', 'cizgis'); p.knock = Orkestra.sndT;
      return true;
    }
    if (Math.hypot(q.x - p.x, q.y - 652) > 56) return false;
    if (!Story.call(Orkestra, 'touch', 'cizgis')) czSing(czBody(this.me));
    p.hv = 620; p.singT = 0.6; End.idleT = 0;
    return true;
  },
  partyDraw(layer, t) {
    const p = this.p, b = czBody(this.me), c = this.picAt();
    if (layer === 'hud' && p.flip >= 1 && !this.own && p.hintT < 7) emoji('👆', 106, 590 + Math.abs(Math.sin(t * 5)) * 14, 60);
    if (layer !== 'front') return;
    ell(p.x, 704, 40, 7, 0, 'rgba(0,0,0,0.2)');
    if (p.slice >= 0 && p.slice < 0.5) { // pastadan uçan dilim
      const u = p.slice / 0.5;
      ctx.save(); ctx.translate(lerp(CAKE.x, p.x, u), lerp(CAKE.y - 30, 640, u) - Math.sin(u * Math.PI) * 160); ctx.rotate(u * TAU);
      ink('M-20 -12 L20 -3 L-20 15Z', '#ffe8a3', OUT, 3); ctx.restore();
    }
    const peek = Math.floor(t * 0.9) % 2, drawing = p.w > 0 && p.w < 1; // çizerken bir arabaya bakar bir kâğıda
    ctx.save(); Orkestra.stand('cizgis', p.x, 702);
    drawCizgis(this.me, p.x, 702, Math.min(0.8, 86 / b.w, 104 / (b.h + b.leg)), t, { hop: p.hop, sq: p.sq, sing: p.singT > 0, up: p.show >= 0 || p.hop > 5,
      hat: p.show >= 0 ? 0 : 2, run: End.phase === 'arrive' ? 1 : 0, ph: t * 14,
      look: !drawing ? { x: 0.6, y: -0.6 } : peek ? { x: 1, y: -0.4 } : { x: 0.2, y: 0.9 } });
    if (p.show >= 0) this.drawPic(c.x, c.y - p.hop * 0.8, c.k, t);
    else if (p.w > 0) { // yalnız arkasını görürüz: ne çiziyor?
      ctx.save(); ctx.translate(p.x + 52, 690); ctx.rotate(0.06 + Math.sin(t * 20) * 0.02); box(-42, -30, 84, 54, 5, '#efe6d0', OUT, 4); ctx.restore();
      if (drawing) drawCrayon(p.x + 52 + Math.sin(t * 17) * 16, 652 + Math.cos(t * 23) * 6, 0.5, b.col, Math.PI + 0.4);
    }
    ctx.restore();
  },
  // başının üstündeki kâğıt: önünde resim, arkasında yeni bir çift göz (dokununca kâğıda gidilir)
  drawPic(x, y, k, t) {
    const { pic, flip, wob } = this.p;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.04 + Math.sin(t * 5) * 0.03 + Math.sin(wob * 20) * wob * 0.2);
    ctx.scale(k * Math.max(0.04, Math.abs(Math.cos(flip * Math.PI))), k);
    box(-84, -62, 168, 124, 6, '#fffdf4', OUT, 5);
    if (flip <= 0.5) czPicture(pic, t);
    else { ctx.translate(-12, 2); czEyes(this.eye, 20, t, { look: { x: Math.sin(t * 1.1), y: -0.7 } }); }
    ctx.restore();
    if (flip > 0.5) drawCrayon(x + 56 * k, y - 4, 0.6, CZ_COL[Math.floor(t / 1.5) % 7], 0.35 + Math.sin(t * 6) * 0.15);
  },

  // ---- garaj: sehpadaki kâğıt (x 300, y 596-716) ve yaşayan Çizgişler. Aynı anda en çok üçü burada: binici hep, ötekiler sırayla
  pet(d, i, x = CZ_SPOT[i][0], y = CZ_SPOT[i][1], way = []) {
    return { d, i, x, y, way, u: 0, from: null, hit: false, rot: 0, sq: 0, singT: 0, askT: 0 }; // askT: iki dokunuş arası, toPaper: kâğıda dönüyor
  },
  enterGarage() {
    const rest = this.list.slice(1).filter(d => d !== this.me).reverse();
    this.away = rest.map((_, i) => rest[(i + this.turn) % rest.length]);
    Object.assign(this, { turn: this.turn + 2, walkT: 0, swap: 2, hintT: 0, wasPick: false });
    this.pets = this.own ? [this.pet(this.me, 0)] : [];
    if (this.land && this.own) { this.pets = [this.pet(this.me, 0, 300, 690, [[640, 706, 230]])]; Snd.whee(); } // kâğıttan yeni atladı
    this.land = null;
    for (const i of [1, 2]) if (this.away.length) this.pets.push(this.pet(this.away.shift(), i));
  },
  updateGarage(dt) {
    if (Garage.picker) { this.wasPick = true; return; }
    if (this.wasPick) { this.wasPick = false; this.hintT = 5; }
    this.hintT = Math.max(0, this.hintT - dt);
    if (!this.own) this.intro(dt);
    if (this.back && (this.back.t -= dt) <= 0) { this.back = null; Snd.pop(); }
    if (this.away.length && (this.walkT += dt) > 5) this.walkBy();
    for (const q of this.pets) { q.singT -= dt; q.askT -= dt; q.sq *= Math.pow(0.01, dt); if (q.way.length) this.walk(q, dt); }
    this.pets = this.pets.filter(q => !q.gone || q.way.length);
    if (this.asks && this.introT > 1.4) car.look = { x: -1.1, y: 1 }; // arabanın gözleri de sehpaya kayar
    const q = this.pets.find(v => v.toPaper && !v.way.length);
    if (q) { this.back = this.own ? { d: q.d, t: 7 } : null; Snd.pop(); go(Paper); }
  },
  // hiç çizmemiş çocuğa: kalem patatesi çizer (1.6-3), patates canlanır (3), atlayıp selam verir (3.6), kâğıda yeni gözler gelir (4.8)
  intro(dt) {
    const w = this.introT, at = v => w < v && this.introT >= v;
    if (w >= CZ_INTRO) { if (!this.pets.length) this.pets = [this.pet(CZ_DEMO, 0)]; return; }
    if (!this.asks) return;
    this.introT += dt;
    if (at(1.4)) { Snd.squeak(); sparkle(300, 640, 0.6, 8); }
    if (w > 1.6 && w < 3 && Math.random() < dt * 9) Snd.noise(0.07, { freq: 2600, vol: 0.05 });
    if (at(3)) { Snd.boing(); czSing(czBody(CZ_DEMO)); }
    if (at(3.6)) { Snd.whee(); this.pets = [this.pet(CZ_DEMO, 0, 298, 690, [[438, 594, 200, 0.7], [640, 706, 120]])]; }
    if (at(CZ_INTRO)) { Snd.pop(); this.hintT = 4.5; }
  },
  // öteki Çizgişler sırayla uğrar: biri soldan çıkar, sıradaki girer
  walkBy() {
    this.walkT = 0; this.swap = 3 - this.swap;
    const q = this.pets.find(v => v.i === this.swap && !v.gone && !v.way.length);
    if (!q) return;
    this.away.push(q.d); q.gone = true; q.way = [[-70, 706, 40]];
    const next = this.pet(this.away.shift(), q.i, -70, 706, [[...CZ_SPOT[q.i], 40]]);
    next.u = -0.5; this.pets.push(next);
  },
  // way: [x, y, sıçrama, orada bekleme sn]. Yüksek sıçrarken takla atar, beklerken eğilip selam verir
  walk(q, dt) {
    const [x, y, h, wait = 0] = q.way[0], T = 0.65;
    if (!q.from) q.from = [q.x, q.y];
    q.u += dt;
    const u = clamp(q.u / T, 0, 1);
    q.x = lerp(q.from[0], x, u); q.y = lerp(q.from[1], y, u) - Math.sin(u * Math.PI) * h;
    q.rot = u < 1 ? (h > 100 ? u * TAU : 0) : wait ? Math.sin(clamp((q.u - T) / wait, 0, 1) * Math.PI) * 0.7 : 0;
    if (u >= 1 && !q.hit) {
      q.hit = true; q.sq = 1; Snd.hop();
      if (x === CZ_SPOT[0][0]) { car.squash = 0.3; sparkle(x, y - 40, 0.5, 6); }
    }
    if (q.u >= T + wait) { q.way.shift(); Object.assign(q, { u: 0, from: null, hit: false }); }
  },
  send(q, way) { Object.assign(q, { way, u: 0, from: null, hit: false }); },
  // hiç çizmemiş çocuğu kâğıda çağırmak ister (Garage.busy sorar); sırası gelince asks: kalem patatesi çizer, sonra 👆
  get wants() { return !this.dead && !this.own && (this.introT < CZ_INTRO || this.hintT > 0 || Garage.idle > 4); },
  get asks() { return this.wants && !Garage.busy(this); },
  /* Dokunulan Çizgiş binici olur: önce döner platforma, arabanın yanına atlar, bareti takar, sonra yerine geçer; eski binici onun yerine gider.
     Bekleyen biniciye üst üste iki kez dokununca kâğıda geri atlar: şapkası, kuyruğu, ne eksikse çizilir */
  clickGarage(p) {
    const q = this.pets.find(v => !v.gone && Math.hypot(p.x - v.x, p.y - v.y + 34) < 46);
    if (!q) {
      if (Math.abs(p.x - 300) > 100 || p.y < 596) return false;
      Snd.pop(); go(Paper);
      return true;
    }
    Garage.idle = 0; q.singT = 0.6; q.sq = 1; czSing(czBody(q.d)); Snd.hop();
    if (q.i) {
      const old = this.pets.find(v => v.i === 0);
      this.cur = this.list.indexOf(q.d); this.save();
      if (old) { old.i = q.i; this.send(old, [[...CZ_SPOT[q.i], 90]]); }
      q.i = 0; this.send(q, [[438, 594, 150, 0.9], [640, 706, 120]]); Snd.magic();
    } else if (!q.way.length) {
      if (q.askT > 0) { q.toPaper = true; this.send(q, [[300, 690, 230]]); Snd.whee(); }
      q.askT = 3;
    }
    return true;
  },
  drawGarage(t) {
    this.drawEasel(t);
    if (!this.own && this.introT >= 3 && this.introT < 3.6) { // patates canlanıyor
      const u = this.introT - 3, pop = Math.min(1, u * 5) * (1 + Math.sin(u * 20) * 0.15 * Math.max(0, 1 - u * 2));
      drawCizgis(CZ_DEMO, 298, 692, 0.6, t, { pop, sing: true, up: true });
    }
    if (this.asks && this.introT >= CZ_INTRO) emoji('👆', 354, 682 + Math.abs(Math.sin(t * 5)) * 10, 54);
    if (!touchUsed && (!this.own || Garage.t < 8)) { box(176, 672, 34, 34, 8, '#fff', OUT, 4); text('9', 193, 690, 22, OUT); }
    for (const q of this.pets) {
      const b = czBody(q.d), h = b.h + b.leg, still = !q.way.length, ask = q.askT > 0; // ask: kâğıda bakar (bir daha dokun)
      const s = q.i ? Math.min(0.56, 78 / b.w, 74 / h) : Math.min(0.7, 88 / b.w, 90 / h);
      if (still) ell(q.x, q.y + 1, 24, 5, 0, '#47214252');
      drawCizgis(q.d, q.x, q.y, s, t + q.i, { hop: still ? Math.abs(Math.sin(t * 3 + q.i)) * 5 : 0, sq: q.sq, rot: still ? 0 : q.rot,
        run: q.gone || q.x < 0 ? 1 : 0, ph: t * 12, sing: q.singT > 0, up: q.singT > 0 || !still, hat: q.i || !this.own ? 0 : 10,
        look: { x: ask ? -1.1 : q.i ? 0.8 : 0, y: ask ? -0.1 : -0.7 } });
    }
  },
  // sehpa: hiç çizmemiş çocuğunki daha büyük. bk: az önce atlayan Çizgiş'in deliği (7 sn; dokunan aynı çizime devam eder)
  drawEasel(t) {
    const w = this.own ? 76 : 95, u = this.own ? 9 : this.introT, bk = this.back;
    ell(300, 714, w + 6, 6, 0, '#47214252');
    for (const q of [-1, 1]) czLimb('#d48549', 5, 300 + q * (w - 26), 694, 300 + q * (w - 19), 703, 300 + q * (w - 12), 712);
    ctx.save(); ctx.translate(300, 652); ctx.rotate(Math.sin(t * 2.2) * 0.02);
    box(-w - 8, 46, w * 2 + 16, 11, 5, '#ffb35c', OUT, 4); box(-w, -52, w * 2, 102, 7, '#fffdf4', OUT, 5);
    ink(`M${w - 22} -52 L${w} -30 L${w - 22} -30Z`, '#e9dfc8', OUT, 4);
    const tip = u < 3 ? this.introTip() : null;
    if (bk) {
      const b = czBody(bk.d), k = Math.min(0.78, 120 / b.w);
      b.hole = b.hole || czShadow('#4b3a63', b.cv[0]);
      ctx.drawImage(b.hole, -b.w * k / 2 - 4, 44 - b.h * k, b.w * k, b.h * k);
    } else if (u < 3) czEyes(0, 14, t, { look: u < 1.4 ? { x: Math.sin(t * 5), y: -0.4 } : { x: 0, y: 0.3 } });
    else if (u > 4.4) {
      ctx.translate(-10, this.own ? 0 : this.eye % CZ_EYES === 3 ? 14 : -8);
      czEyes(this.eye, (this.own ? 15 : 20) * Math.min(1, (u - 4.4) * 4), t, { look: { x: Math.sin(t * 0.9), y: -0.6 + Math.sin(t * 1.7) * 0.3 } });
    }
    ctx.restore();
    if (tip) drawCrayon(tip.x + 4, tip.y + 16, 0.55, CZ_COL[4], -0.5);
    else drawCrayon(290 + w + Math.sin(t * 3) * 3, 640, 0.52, CZ_COL[u < 4.4 ? 4 : Math.floor(t / 1.5) % 7], 0.35 + Math.sin(t * 6) * 0.12);
  },
  // sehpada patatesin o ana kadar çizilen kısmı; kalemin ucunu döner (daha başlamadıysa null)
  introTip() {
    const s = CZ_DEMO.s[0], n = 1 + 2 * Math.floor(clamp((this.introT - 1.6) / 1.4, 0, 1) * (s.length - 1) / 2), K = 0.23;
    if (n <= 3) return null;
    ctx.save(); ctx.scale(K, K); ctx.translate(-450, -262);
    czPath(ctx, s.slice(0, n)); ctx.strokeStyle = OUT; ctx.lineWidth = 52; ctx.stroke(); ctx.strokeStyle = CZ_COL[4]; ctx.lineWidth = 32; ctx.stroke();
    ctx.restore();
    return { x: 300 + (s[n - 2] - 450) * K, y: 652 + (s[n - 1] - 262) * K };
  },
};
Doodle.load();
// partide kaldırdığı resim, titrek boya kalemiyle: araba (senin rengin), Fındık, dev ya da pasta
function czPicture(pic, t) {
  const col = COLORS[car.color][0], paint = lum(col) > 0.9 ? '#b9c1cf' : col; // beyaz kalem kâğıtta görünmez
  const both = f => { f(-1); f(1); }, dot = (x, y, r) => circ(x, y, r, OUT);
  const pen = (c, w, n, f) => { ctx.beginPath(); for (let i = 0; i < n; i++) ctx.lineTo(...f(i)); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
  const knot = (c, w, x, y, r, n = 26) => pen(c, w, n, i => [x + Math.cos(i * 0.7) * r * i / n, y + Math.sin(i * 0.7) * r * i / n]);
  const zig = (c, w, x0, x1, y0, y1, n) => pen(c, w, n, i => [lerp(x0, x1, i / (n - 1)), i % 2 ? y1 : y0]);
  ctx.lineCap = ctx.lineJoin = 'round';
  if (pic === 'findik') {
    zig('#8a8fa6', 11, -36, 36, -30, 34, 17); zig('#4b4b6e', 7, -32, 32, -14, 2, 13); knot(OUT, 4, 0, 16, 6);
    both(q => { knot('#8a8fa6', 6, q * 34, -38, 12); circ(q * 15, -6, 7, '#fff'); dot(q * 15 + 1, -6, 4); });
    zig('#8a8fa6', 8, 46, 74, 44, -10, 7); zig('#4b4b6e', 7, 50, 74, 26, 10, 3); // kuyruk
  } else if (pic === 'dev') {
    zig('#7bc96f', 12, -54, 54, -46, 48, 21); knot('#8c2340', 9, 0, 16, 26, 34); // yüz, ağız
    zig(paint, 7, -12, 12, 12, 20, 6); both(q => { dot(q * 8, 26, 5); circ(q * 24, -28, 11, '#fff'); dot(q * 24, -24, 6); }); // ağzındaki araba, gözler
  } else if (pic === 'pasta') {
    const cream = (Story.cake && Story.cake.cream && CREAMS[Story.cake.cream][0]) || '#ff9ccf';
    zig(cream, 9, -52, 52, 30, 50, 21); zig('#fff0c9', 9, -38, 38, 4, 26, 17); zig(cream, 9, -24, 24, -20, 0, 11);
    for (const q of [-14, 0, 14]) {
      if (End.birthday) { pen('#3d9bff', 4, 2, i => [q, -26 - i * 14]); knot('#ff9f1c', 3, q, -48, 5, 12); }
      else { pen('#45ac52', 4, 2, i => [q + i * 4, -35 - i * 5]); knot('#f54265', 4, q, -31, 6, 14); }
    }
  } else {
    zig(paint, 9, -58, 58, -6, 18, 49); zig('#ff9f1c', 4, 50, 72, -50, -34, 7); dot(8, -20, 4); dot(22, -20, 4);
    pen(paint, 7, 15, i => [Math.cos(Math.PI + i / 14 * Math.PI) * 34, -8 + Math.sin(Math.PI + i / 14 * Math.PI) * 32]); // çatı
    both(q => knot(OUT, 5, q * 34, 30, 14));
  }
}

/* ---------------- Kâğıt: iki göz boş kâğıtta bekler, ne çizersen gövdesi olur
   Parmaklar (pens): ilk dokunan hemen çizer. Biri çizerken gelen öteki önce bekler, geçtiği yer saklanır: kendi yolunda yürürse ikinci bir kalemdir
   (iki çocuk), sakladığı yolu da çizer. Duran, çok geniş ya da çizen elle birlikte kayan dokunuş avuçtur: iz bırakmaz, bıraktıysa silinir.
   ✅ ve kâğıdın kıvrık köşesi parmak kalkınca çalışır, biri çizerken hiç */
const PAPER_STEP = 12; // bir adım: parmak ancak bu kadar uzaklaşınca yürümüş olur (titreme sayılmaz)
const PAPER_WALK = 60; // bu kadar yol yürümeyen parmak "duruyor" sayılır; küçücük bir çember bile bundan uzundur
const PAPER_REST = 1.2; // çizip bu kadar sn duran parmağın çizgisi, kalkmasını beklemeden biter
const PAPER_PEN = 2.5; // Apple Pencil kalktıktan sonra parmağın bu kadar sn izi olmaz (kalemi tutan el)
const PAPER_FULL = 280; // kâğıda en çok bu kadar çizgi sığar
const PAPER_KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']; // klavyede harfin yeri, kâğıtta bir yer
const Paper = {
  col: 4,
  enter() {
    const back = Doodle.back;
    Doodle.back = null;
    Object.assign(this, { t: 0, idle: 0, upT: 9, pens: new Map(), d: back ? back.d : { e: Doodle.eye, s: [] }, prev: null, shape: null,
      pop: 0, popV: 0, hop: 0, hv: 0, eye: { x: 640, y: 290, r: 32 }, look: { x: 0, y: 0 }, at: null, singT: 0, tickle: 0,
      penT: 0, armed: null, tray: null, kb: null, auto: null, run: null, turnT: 0, out: null });
    const k = clamp(DPR * SC, 1, 1.5); // Retina'da çizgi bulanık olmasın
    [this.a, this.g0] = czCanvas(PAGE.w * k, PAGE.h * k); [this.b, this.g1] = czCanvas(PAGE.w * k, PAGE.h * k);
    this.g0.scale(k, k); this.g1.scale(k, k);
    this.ok = new Button({ x: 1172, y: 632, r: 60, bg: '#40c057', icon: '✅' });
    Music.play('garage');
    if (this.d.s.length) { this.redraw(); this.wake(); } else say('Bana bir gövde çiz!', true, 'cizgis');
  },

  // ---- parmaklar
  asleep: q => q.still > 0.25 && q.walk < PAPER_WALK, // duran el
  drawing() { return !!(this.kb && this.kb.s) || [...this.pens.values()].some(q => q.on && !this.asleep(q)); },
  click(p) {
    if (this.out) { if (this.out.t > 0.25) this.leave(); return; }
    if (p.pointerType === 'pen') this.penT = PAPER_PEN;
    else if (this.penT > 0 && p.pointerType === 'touch' && p.y < 566) return; // Apple Pencil çizerken el çizmez
    const id = p.id == null ? 'm' : p.id, busy = this.drawing();
    if (this.ok.hit(p)) { if (!busy && this.upT > 0.4) { this.ok.press = 1; this.armed = id; } return; }
    if (!busy && this.runHit(p)) { this.turn(); return; }
    if (p.y > 566) { if (!busy) this.pickCrayon(p, id); return; }
    if (this.pens.size >= 6 || p.x < PAGE.x - 40 || p.x > PAGE.x + PAGE.w + 40) return;
    /* x, y: şimdi · ax, ay: son adım · px, py: son kare · walk: yürüdüğü yol · still: kaç sn'dir duruyor · path: geçtiği yerler · s: çizgisi
       with, own, ref, hand: öteki parmakla birlikte mi, kaç sn'dir kayıyor (follow) · drew: çizip durdu (rest) · pen: Apple Pencil */
    const q = { x: p.x, y: p.y, ax: p.x, ay: p.y, px: p.x, py: p.y, t: 0, walk: 0, still: 0, path: [p.x, p.y], s: null, on: false,
      sure: false, along: false, drew: false, with: 0, own: 0, ref: 0, hand: 0, pen: p.pointerType === 'pen', wide: p.size > 100,
      ear: p.x > PAGE.x + PAGE.w - PAGE.ear && p.y < PAGE.y + PAGE.ear };
    this.pens.set(id, q); this.idle = 0;
    if (q.ear) Snd.click(); else if (!busy) this.begin(q);
  },
  pickCrayon(p, id) {
    const i = Math.round((p.x - 296) / 106);
    if (i < 0 || i >= CZ_COL.length || Math.abs(p.x - 296 - i * 106) > 53) return;
    this.tray = { id, was: this.col, x: p.x, y: p.y }; this.col = i; this.idle = 0; Snd.pop();
  },
  // bekleyen dokunuş artık kalem mi?
  ready(q) {
    if (!this.drawing()) return q.walk >= (q.t > 0.25 && !q.drew ? PAPER_WALK : PAPER_STEP);
    return q.t > 0.15 && !q.wide && !q.along && q.walk >= (q.t > 0.4 ? PAPER_WALK : PAPER_STEP);
  },
  begin(q) {
    this.armed = this.auto = null;
    if (this.tray && Math.hypot(this.tray.x - q.path[0], this.tray.y - q.path[1]) < 320) { this.col = this.tray.was; this.tray = null; } // kutuya dayanan avuç
    this.wipe(q, r => this.asleep(r) || r.wide);
    if (this.full()) { this.forget(q); return; }
    this.prev = null; q.on = true; q.s = [this.col]; this.d.s.push(q.s);
    for (let i = 0; i < q.path.length; i += 2) this.add(q, q.path[i] - PAGE.x, q.path[i + 1] - PAGE.y);
  },
  forget(q) { q.path = [q.x, q.y]; q.walk = 0; }, // yürüdüğü yol sayılmaz: avuç, parmak durunca ya da kalkınca çizgi olmasın
  wipe(q, f) { for (const r of this.pens.values()) if (r !== q && r.s && f(r)) this.drop(r); },
  drop(q) {
    this.d.s = this.d.s.filter(s => s !== q.s); q.s = null; q.on = false; this.forget(q); this.redraw();
    if (Doodle.list.includes(this.d) && !this.drawing()) Doodle.keep(this.d); // kaydolmuş bir izse oradan da silinir
  },
  /* Basılı duran parmağın çizgisi biter ve canlanır; ✅, köşe ve kalemler onu beklemez. Kısa iz avuç olabilir, yeni bir çizgi başlayınca silinir;
     uzun olan çizgidir, kalır. Parmak yine yürürse kaldığı yerden yeni bir çizgi sürer */
  rest(q) {
    const s = q.s;
    q.on = q.ear = false; q.path = [q.x, q.y];
    if (q.walk >= PAPER_WALK) { q.s = null; q.drew = true; q.walk = 0; }
    this.lift(s); this.upT = 9;
  },
  // yarım kalan ne varsa biter ve kaydolur: ✅, köşe, pencere değişmesi
  settle() {
    const on = [...this.pens.values()].filter(q => q.on);
    this.pens.clear();
    if (this.kb && this.kb.s) this.endKb();
    for (const q of on) this.lift(q.s);
  },
  // kâğıt doldu mu? Çizgiş zıplayıp ✅'ye bakar
  full() {
    if (this.d.s.length <= PAPER_FULL) return false;
    if (!this.hop) Snd.hop();
    this.nudge();
    return true;
  },
  // bekliyor: zıplar, ağzını oynatır, ✅'ye bakar
  nudge() {
    if (this.hop || this.hv) return;
    this.hv = 380; this.singT = 0.5; this.look = { x: 1.2, y: 1 }; this.at = null; this.ok.press = 0.6;
  },
  // q'nun çizgisine (q.s) bir nokta ekle (kâğıt pikseli) ve yalnız o parçayı çiz. Çok uzayan çizgi aynı yerden yenisiyle sürer
  add(q, x, y) {
    x = Math.round(clamp(x, 24, PAGE.w - 24)); y = Math.round(clamp(y, 24, PAGE.h - 24));
    let s = q.s;
    const n = s.length;
    if (n > 1 && Math.hypot(x - s[n - 2], y - s[n - 1]) < 7) return;
    if (n > 3000) {
      if (this.full()) return;
      czStroke(this.g0, this.g1, s, CZ_PEN, 7);
      s = q.s = [s[0], s[n - 2], s[n - 1]]; this.d.s.push(s);
    }
    s.push(x, y); czStroke(this.g0, this.g1, s, CZ_PEN, 7, Math.max(1, s.length - 4), false);
    this.idle = 0; this.at = { x: x + PAGE.x, y: y + PAGE.y };
    if (s.length % 20 === 1) Snd.noise(0.06, { freq: 2200 + s[0] * 150, ftype: 'bandpass', vol: 0.05 });
    if (this.shape && this.t > this.tickle && Math.hypot(this.at.x - this.eye.x, this.at.y - this.eye.y) < 50) { this.tickle = this.t + 4; say('Hi hi!'); }
  },
  move(p) {
    const q = this.pens.get(p.id);
    if (p.pointerType === 'pen') this.penT = PAPER_PEN;
    if (q ? q.on : !this.drawing()) this.at = p;
    if (!q) return;
    const step = Math.hypot(p.x - q.ax, p.y - q.ay);
    q.x = p.x; q.y = p.y;
    if (!q.on && q.path.length < 3000) q.path.push(p.x, p.y);
    if (step >= PAPER_STEP) { q.walk += step; q.still = 0; q.ax = p.x; q.ay = p.y; }
    if (q.on) { this.add(q, p.x - PAGE.x, p.y - PAGE.y); if (q.walk > PAPER_WALK) this.wipe(q, this.asleep); }
    else if (this.ready(q)) this.begin(q);
  },
  /* Aynı elin avucu mu? Çizen parmakla aynı anda aynı yöne, ondan az (ya da altında, onun kadar) kayan dokunuş. Son ~0.4 sn'ye bakar.
     Kendi yolunda uzun uzun çizmiş olan (sure) avuç değildir: iki çocuğun çizgisi bir an birbirine uyunca silinmesin */
  follow(dt) {
    const old = Math.exp(-dt * 2.5), all = [...this.pens.values()];
    for (const q of all) { q.vx = q.x - q.px; q.vy = q.y - q.py; q.px = q.x; q.py = q.y; }
    for (const q of all) {
      const r = all.filter(v => v !== q).sort((a, b) => b.walk - a.walk)[0];
      if (q.on && !q.along && q.t > 0.4 && q.walk > PAPER_WALK * 2) q.sure = true;
      if (!r) { q.along = false; continue; }
      q.with = q.with * old + q.vx * r.vx + q.vy * r.vy;
      q.own = q.own * old + q.vx * q.vx + q.vy * q.vy; q.ref = q.ref * old + r.vx * r.vx + r.vy * r.vy;
      const less = q.own < q.ref * 0.4 || (q.own < q.ref * 1.3 && q.y > r.y + 40);
      q.along = !q.sure && less && q.t > 0.1 && q.ref > 60 && q.with > 0.75 * Math.sqrt(q.own * q.ref);
      if (!q.along) continue;
      if (q.on) this.drop(q);
      if ((q.hand += dt) > 0.25) this.forget(q);
    }
  },
  up(e) {
    if (!e) { this.settle(); this.armed = this.tray = null; return; } // pencere değişti
    const id = e.pointerId, q = this.pens.get(id), gone = e.type === 'pointercancel';
    if (this.tray && this.tray.id === id) this.tray = null;
    if (this.armed === id) {
      const p = toLogical(e);
      this.armed = null;
      if (!gone && !this.drawing() && Math.hypot(p.x - this.ok.x, p.y - this.ok.y) < 84) this.finish();
      return;
    }
    if (!q) return;
    this.pens.delete(id);
    if (gone && q.s && this.asleep(q)) { this.drop(q); return; } // iPad "bu avuçtu" dedi
    if (q.on) {
      if (q.walk) this.wipe(q, r => !r.walk);
      for (const r of this.pens.values()) if (!r.on) this.forget(r);
      this.lift(q.s);
      return;
    }
    if (gone || q.s) return;
    if (q.ear && !q.walk) { if (!this.drawing()) this.turn(); return; }
    // kısa dokunuş bir noktadır (kimse çizmiyorsa); kareler arasında biten hızlı çizgi de kaybolmaz
    if (this.ready(q) || (!q.walk && q.t < 0.4 && !this.drawing())) { this.begin(q); if (q.s) this.lift(q.s); }
  },

  // ---- çizgiler canlanır
  redraw() {
    for (const g of [this.g0, this.g1]) g.clearRect(0, 0, PAGE.w, PAGE.h);
    for (const s of this.d.s) czStroke(this.g0, this.g1, s, CZ_PEN, 7);
    this.measure();
  },
  measure() {
    this.shape = this.d.s.length ? czShape(this.d, CZ_PEN) : null;
    if (this.shape) czFill(this.g0, this.g1, this.shape, 7);
  },
  // parmak kalktı: çizgi biter, kimse çizmiyorsa Çizgiş canlanır. mine: false ise kalemin kendi çizdiği, kaydedilmez
  lift(s, mine = true) {
    this.upT = 0; czStroke(this.g0, this.g1, s, CZ_PEN, 7); this.measure();
    if (!this.drawing()) this.wake(mine);
  },
  wake(mine = true) {
    this.popV = 9; this.hv = 420; this.singT = 0.6; Snd.boing(); czSing(this.shape);
    if (mine) Doodle.keep(this.d);
  },
  // sıradaki gözler: bu kâğıttakiler daha kullanılmadıysa bir sonraki
  nextEye() { return this.d.e === Doodle.eye ? (Doodle.eye + 1) % CZ_EYES : Doodle.eye; },
  /* Kıvrık köşe: yeni kâğıt. Hiçbir şey silinmez: eskisi kâğıttan atlar, el sallar, garaja koşar. Yeni kâğıt hâlâ boşken köşeye
     (ya da kaçana) bir daha dokununca eskisi geri gelir. Hiç çizilmemiş kâğıtta yalnız gözler değişir */
  turn() {
    this.settle();
    const s = this.shape, old = this.prev;
    this.kb = this.auto = this.run = this.prev = null; this.turnT = 1; this.idle = 0; Snd.whoosh();
    if (!this.d.s.length && old) { this.d = old; this.pop = this.popV = 0; this.redraw(); this.wake(); return; }
    if (s) {
      this.prev = this.d; czSing(s);
      this.run = { d: this.d, t: 0, x: PAGE.x + s.x0 + s.w / 2, y: PAGE.y + s.bot + 30, k: clamp(1 / s.k, 0.8, 2) };
    }
    Doodle.eye = this.nextEye(); Doodle.save();
    this.d = { e: Doodle.eye, s: [] }; this.pop = this.popV = 0; this.redraw();
  },
  // kaçan Çizgiş nerede: kâğıttan masanın boş köşesine, kalemlerin soluna takla atar (0.6 sn), bekler, koşup çıkar
  runAt() {
    const r = this.run, u = clamp(r.t / 0.6, 0, 1), v = Math.max(0, r.t - 1.8);
    return { u, v, x: lerp(r.x, 126, u) - v * v * 1500, y: lerp(r.y, 712, u) - Math.sin(u * Math.PI) * 120, k: lerp(r.k, 1.1, u) };
  },
  runHit(p) {
    if (!this.run || this.run.t < 0.6 || this.d.s.length) return false;
    const q = this.runAt();
    return Math.abs(p.x - q.x) < 75 && p.y > q.y - 140 && p.y < q.y + 10;
  },
  finish() {
    this.settle();
    if (!this.d.s.length) { Snd.whoosh(); go(Garage); return; }
    if (this.auto) this.lift(this.auto.s, false);
    this.auto = null; Doodle.keep(this.d); Doodle.eye = this.nextEye(); Doodle.save();
    this.out = { t: 0, hole: czShadow('#4b3a63', this.a, this.b) };
    Snd.whee(); say('Canlandım!', true, 'cizgis');
  },
  leave() { Doodle.land = this.d; Doodle.back = { d: this.d, t: 7 }; Snd.pop(); go(Garage); },

  // ---- klavye: harf, kâğıtta bir yer; ardı ardına basılanlar birleşir. Oklar kalemi yürütür. Geri: sayfayı çevir, Enter: ✅
  spot(x, y) {
    let k = this.kb;
    if (!k || k.t > 1.2) k = this.kb = { s: null, x, y, t: 0 };
    if (!k.s) {
      const q = { path: [k.x + PAGE.x, k.y + PAGE.y] };
      this.begin(q); k.s = q.s;
      if (!k.s) { this.kb = null; return; }
    }
    const n = Math.max(1, Math.round(Math.hypot(x - k.x, y - k.y) / 16)), a = rand(-26, 26); // düz cetvel çizgisi değil, el çizgisi
    for (let i = 1; i <= n; i++) {
      const bend = Math.sin(i / n * Math.PI) * a;
      this.add(k, lerp(k.x, x, i / n) + bend, lerp(k.y, y, i / n) + bend);
    }
    Object.assign(k, { x, y, t: 0 });
  },
  endKb() { const s = this.kb.s; this.kb.s = null; this.lift(s); },
  key(e) {
    const k = e.key;
    if (e.repeat) return;
    if (this.out) { if (this.out.t > 0.25) this.leave(); return; }
    if (k === 'Enter' || k === 'Escape') { this.finish(); return; }
    if (k === 'Backspace' || k === 'Delete') { this.turn(); return; }
    if (k === ' ') { this.hv = 420; if (this.shape) { this.singT = 0.6; czSing(this.shape); } else Snd.pop(); return; }
    if (k >= '1' && k <= '7') { this.col = +k - 1; this.idle = 0; Snd.pop(); return; }
    if (k.length !== 1) return;
    const c = (e.code || '').replace('Key', ''), row = PAPER_KEYS.findIndex(v => c.length === 1 && v.includes(c)), r = row < 0 ? 1 : row;
    this.spot(110 + (row < 0 ? 9 : PAPER_KEYS[r].indexOf(c)) * 72 + r * 28, 90 + r * 165);
  },
  buttons() { return this.out ? [] : [this.ok]; },

  update(dt) {
    this.t += dt; this.idle += dt; this.upT += dt; this.singT -= dt; this.turnT = Math.max(0, this.turnT - dt * 3);
    if (this.run && (this.run.t += dt) > 2.4) this.run = null;
    if (this.out) { this.leap(dt); return; }
    if (![...this.pens.values()].some(q => q.pen)) this.penT -= dt;
    this.follow(dt);
    for (const q of this.pens.values()) {
      q.t += dt; q.still += dt;
      if (!q.on && !q.s && this.ready(q)) this.begin(q);
      if (q.on && q.still > PAPER_REST) this.rest(q);
    }
    this.moveKb(dt);
    this.potato(dt);
    if (this.shape && this.idle > 6) { this.idle = 0; this.nudge(); }
    this.live(dt);
    this.ok.pulse = !!this.shape && !this.drawing();
  },
  leap(dt) {
    const o = this.out, was = o.t;
    o.t += dt;
    if (was < 0.18 && o.t >= 0.18) { Snd.boing(); confetti(24, 300, 980, 300); }
    if (o.t > 1.15) this.leave();
  },
  moveKb(dt) {
    const k = this.kb, dx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), dy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
    if (k && (k.t += dt) > 0.6 && k.s) this.endKb();
    if (!dx && !dy) return;
    const c = k || { x: 330, y: 260 };
    if (k) k.t = 0;
    this.spot(clamp(c.x + dx * 420 * dt, 24, PAGE.w - 24), clamp(c.y + dy * 420 * dt, 24, PAGE.h - 24));
  },
  // 12 sn boş kalırsa kalem patatesi kendisi çizer (kaydedilmez; çocuk eklerse onun olur). Çocuk araya girince auto silinir, yarım kalan çizgi durur
  potato(dt) {
    if (!this.d.s.length && this.idle > 12 && !this.pens.size) { this.auto = { n: 1, s: [this.col] }; this.d.s.push(this.auto.s); this.prev = null; }
    const a = this.auto, m = CZ_DEMO.s[0];
    if (!a) return;
    a.n += dt * 16;
    for (let i = (a.s.length - 1) / 2; i < Math.min(27, Math.floor(a.n)); i++) this.add(a, m[1 + i * 2], m[2 + i * 2]);
    if (a.n > 28) { this.auto = null; this.lift(a.s, false); }
  },
  // canlanma yayı, zıplama ve gözler: çizen parmağı izler, sonra gövdedeki yerine kayar
  live(dt) {
    const b = this.shape, E = this.eye, up = b && !this.drawing() ? 1 : 0;
    this.popV += ((up - this.pop) * 160 - this.popV * 12) * dt; this.pop = Math.max(0, this.pop + this.popV * dt);
    this.hv -= 1700 * dt; this.hop = Math.max(0, this.hop + this.hv * dt);
    if (!this.hop) this.hv = Math.max(0, this.hv);
    if (this.at) {
      const x = this.at.x - E.x, y = this.at.y - E.y, q = Math.max(60, Math.hypot(x, y));
      this.look = { x: x / q * 1.2, y: y / q * 1.2 };
    }
    const to = b && this.pop > 0.3 ? { x: PAGE.x + b.eye.x, y: PAGE.y + b.eye.y, r: clamp(b.eye.r * 0.62, 30, 46) } : { x: 640, y: 290, r: 32 };
    for (const v of ['x', 'y', 'r']) E[v] += (to[v] - E[v]) * (1 - Math.exp(-dt * 13));
  },

  // ---- çizim
  draw() {
    const t = this.t, { x, y, w, h } = PAGE, o = this.out;
    ctx.fillStyle = fade(0, H, '#ffbe72', '#c9743f'); ctx.fillRect(0, 0, W, H); // masa
    ctx.strokeStyle = '#8a43261f'; ctx.lineWidth = 5; ctx.beginPath();
    for (let i = 0; i < 6; i++) { ctx.moveTo(0, 60 + i * 124); ctx.lineTo(W, 60 + i * 124); }
    ctx.stroke();
    box(x + 6, y + 12, w, h, 12, '#5a2a1c55'); box(x, y, w, h, 12, '#fffdf4', OUT, 6);
    ctx.strokeStyle = '#bfe0f560'; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 1; i < 9; i++) { ctx.moveTo(x + 10, y + i * 58); ctx.lineTo(x + w - 10, y + i * 58); }
    ctx.stroke();
    this.drawEar(t);
    if (o) ctx.drawImage(o.hole, x, y, w, h);
    ctx.save();
    if (o) this.leapTo(o.t);
    ctx.translate(0, -this.hop);
    if (this.shape && this.pop > 0.03) this.drawLimbs(t);
    ctx.drawImage(this.a, x, y, w, h); ctx.drawImage(this.b, x, y, w, h);
    this.drawFace(t);
    ctx.restore();
    if (this.turnT) { // sayfa döner
      const u = w * this.turnT;
      box(x, y, u, h, 12, fade(y, y + h, '#fffaf0', '#efe4cb'), OUT, 6); box(x + u - 26, y, 26, h, 12, '#d8c9a4', OUT, 5);
    }
    if (!this.d.s.length && !o) this.drawInvite(t);
    if (this.at && (this.auto || (this.kb && this.kb.t < 1.2))) drawCrayon(this.at.x + 6, this.at.y + 24, 1, CZ_COL[this.col], -0.4);
    this.drawTray(t);
    if (this.run) this.drawRun(t);
    drawP(); this.ok.draw(t);
  },
  // kıvrık köşe: altından sıradaki gözler bakar; geri dönülebiliyorsa kaçan Çizgiş'in kendisi
  drawEar(t) {
    const held = [...this.pens.values()].some(q => q.ear && !q.on), s = PAGE.ear - 14 + (held ? 26 : Math.sin(t * 2) * 3), X = PAGE.x + PAGE.w, Y = PAGE.y;
    const old = !this.d.s.length && !this.run && this.prev;
    ctx.save(); ctx.beginPath(); ctx.moveTo(X - s, Y); ctx.lineTo(X, Y); ctx.lineTo(X, Y + s); ctx.closePath(); ctx.clip();
    ctx.fillStyle = old ? czBody(old).col : '#ffe9b8'; ctx.fillRect(X - s, Y - 4, s + 8, s + 8);
    ctx.translate(X - s * 0.3, Y + s * 0.32);
    czEyes(old ? old.e : this.nextEye(), 11, t, { look: { x: -0.8, y: 0.8 } });
    ctx.restore();
    ctx.save(); ctx.translate(X, Y); ctx.scale(s / 100, s / 100); ctx.lineJoin = 'round'; // köşe s ile büyür; yol sabit kalsın
    ink('M-100 0 H-8 Q0 0 0 8 V100', null, OUT, 7); ink('M-100 0 L0 100 L-100 100Z', fade(0, 100, '#fff', '#e4d8bd'), OUT, 6); ctx.restore();
  },
  // ✅: bütün çizim kâğıttan atlar
  leapTo(at) {
    const b = this.shape, u = clamp((at - 0.18) / 0.9, 0, 1), sq = at < 0.18 ? Math.sin(at / 0.18 * Math.PI) * 0.15 : 0, k = 1 + Math.sin(u * Math.PI) * 0.5;
    const cx = PAGE.x + b.x0 + b.w / 2, cy = PAGE.y + b.y0 + b.h / 2;
    ctx.translate(lerp(cx, 330, u * u), lerp(cy, 1000, u * u) - Math.sin(u * Math.PI) * 330);
    ctx.rotate(-u * 0.9); ctx.scale(k * (1 + sq), k * (1 - sq)); ctx.translate(-cx, -cy);
  },
  // canlıyken ipler, bacaklar ve kollar kâğıttaki çizgiye takılır
  drawLimbs(t) {
    const { x, y } = PAGE, b = this.shape, p = this.pop, leg = b.leg * clamp(1 / b.k, 1.3, 2.6) * 0.8 * p, floor = Math.min(y + b.bot + leg, 556);
    b.ropes.forEach((r, i) => { // ip, parçaya doğru uzar
      const u = Math.min(1, p), q = [r[2] + x, r[3] + y, lerp(r[2], r[0], u) + x, lerp(r[3], r[1], u) + y], sag = Math.sin(t * 7 + i) * 7 + (p - 1) * 40;
      czRope(ctx, q, sag, true, '', 16); czRope(ctx, q, sag, false, b.limb, 7);
    });
    b.legs.forEach((f, i) => {
      const X = x + f.x, fx = X + (i - (b.legs.length - 1) / 2) * (czTight(b, 40) ? 40 : 0) + Math.sin(t * 6 + i * 3) * 7;
      czLimb(b.limb, 13, X, y + f.y - 10, (X + fx) / 2 + 10, (y + f.y + floor) / 2, fx, floor + 8);
      ctx.lineWidth = 5; ctx.strokeStyle = OUT; ell(fx + 8, floor + 10, 21, 13, 0, b.shoe, true);
    });
    b.arms.forEach((a, i) => {
      const side = i ? 1 : -1, X = x + a.x, Y = y + a.y, up = this.singT > 0 || this.out ? 46 : 10;
      czLimb(b.limb, 12, X, Y, X + side * 28, Y + 14, X + side * 48 * p, Y - up + Math.sin(t * 9 + i * 2) * 10);
    });
  },
  drawFace(t) {
    const E = this.eye, o = !!this.out, r = E.r, shut = this.drawing() && this.at && Math.hypot(this.at.x - E.x, this.at.y - E.y) < 60;
    ctx.save(); ctx.translate(E.x, E.y);
    ctx.save(); ctx.scale(r / 16, r / 16); czEyes(this.d.e, 16, t, { look: this.look, wide: o, shut }); ctx.restore();
    if (this.shape && this.pop > 0.3) {
      ctx.translate(0, r * 1.75); ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.fillStyle = '#8c2340';
      if (this.singT > 0 || o) ell(0, 4, r * 0.5, r * (0.35 + Math.abs(Math.sin(t * 16)) * 0.35), 0, '#8c2340', true);
      else { ctx.beginPath(); ctx.moveTo(-r * 0.8, -4); ctx.quadraticCurveTo(0, r, r * 0.8, -4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
  },
  // boş kâğıt: gözlerin çevresinde dönen kesik çizgi, kalem ve 👆
  drawInvite(t) {
    const a = t * 2.1 - 1.6, x = 640 + Math.cos(a) * 170, y = 290 + Math.sin(a) * 130;
    ctx.setLineDash([4, 22]); ctx.lineDashOffset = -t * 40; ctx.lineCap = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = CZ_COL[this.col] + '70';
    ell(640, 290, 170, 130, 0, null, true); ctx.setLineDash([]);
    if (!this.turnT) { drawCrayon(x, y + 26, 0.7, CZ_COL[this.col], -0.3); emoji('👆', x + 26, y + 74, 70); }
  },
  drawTray(t) {
    box(232, 588, 768, 150, 26, fade(588, 720, '#ffd89a', '#c9743f'), OUT, 6);
    CZ_COL.forEach((c, i) => drawCrayon(296 + i * 106, i === this.col ? 588 + Math.sin(t * 5) * 3 : 626, 1.12, c));
    box(232, 676, 768, 60, 14, fade(676, 720, '#ffcf8a', '#d8874b'), OUT, 6);
  },
  drawRun(t) {
    const r = this.run, { u, v, x, y, k } = this.runAt();
    drawCizgis(r.d, x, y, k, t, { up: !v, sing: r.t < 0.9, rot: u < 1 ? -u * TAU : 0, run: v ? 1 : 0, ph: t * 18, look: { x: v ? -1 : 0, y: 0 } });
  },
};

// ---------------- Odak oyunları: ışıkları yak, sihirli kapıyı aç
/* Bir yarışta bir (ilkinde iki) kısa oyun. Hepsinin hedefi aynıdır: her doğru adım karttaki bir ışığı yakar; sondaki gökkuşağı kapısı yanan ışıklar
   kadar sihir yapar (yarıdan azı küçük bir puf, yarısı bütün araba, hepsi bir de havai fişek). Kaybetmek yok: kaçırmanın da kendi şakası var,
   ama hep daha küçük. Yol bu sırada boştur; her adım bir öncekinden sonra, hiç değilse iki şeritten birini seçtirecek kadar uzakta gelir.
   Story'nin bir modülüdür: hata olursa yalnız o gider. Süreler sn, yerler px. */
const ODAK = {
  v: 380, lead: 1060, gate: 1.4, out: 60, // yolun hızı · adım arabadan en az bu kadar ileride döşenir · kapı son adımdan ne kadar sonra
  n: [3, 3, 4, 4], step: [2.1, 1.8, 1.5, 1.3], far: 0.6, jump: 2, // seviyeye göre adım sayısı, arası; iki şerit öteyse fazladan; rampada en az
  heard: 1.7, hint: 1, fly: 0.6, reach: 42, near: 46, // söz bitince ilk adıma kadar · kıpırdamayana ok bu kadar sonra yanar · ışığa uçuş · çarpma payı
  drift: [860, 600], rain: 690, row: 80, // balonlar arabaya bu kadar kala yan şeride süzülür · yıldızlar bu kadar ileriye yağar, araları
  seen: 900, // hedef bu kadar ilerideyken pırıldar
  renk: { word: 1.5, go: [1.9, 1.4, 1.4, 1.4], shut: 0.5, peek: 0.9, swap: [960, 740], host: { x: 540, y: 266 }, ask: { x: 672, y: 246 } }, // rengin adı en çok, sonra gitme süresi; düşünce balonu sözden ne kadar sonra kapanır, dokununca ne kadar açılır
  kutu: { v: 355, x: 1060, in: [1, 0.6], hide: 0.9, swap: [[1, 0.7], [2, 0.55], [3, 0.55], [4, 0.45]], rest: 1.1 }, // kaç kez, kaçar sn yer değiştirirler · Fındık'ın sıçrayışı bitince yeni tur
  ceee: { v: 300, hop: 135, quiet: 1, hold: 1.5, win: [1.55, 1.55, 1.4, 1.2] }, // sessizlik · çalı en çok bu kadar bekler · çıkınca kornaya kalan süre
  card: { x: 640, y: 128, w: 380, h: 96, demo: 1.6 },
};
const LAMP_COL = ['#ff6b6b', '#ffd23f', '#4cc95a', '#4dabf7'];
const CLOSE_COLS = [[4, 13], [3, 10], [5, 15], [0, 1], [1, 2], [0, 6], [6, 15], [4, 7], [3, 7], [4, 5]]; // birbirine yakın renkler
const GATE_SAY = { all: { say: 'Sihirli kapı! Her şey değişti!' }, puf: { say: 'Sihir!' }, wash: { say: 'Köpük köpük!' } };
const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
// havai fişek: rastgele bir yerde bir yıldız çiçeği
function firework() {
  const x = rand(250, 1030), y = rand(130, 300), col = pick(['#ff4747', '#ffd23f', '#6fe3ff', '#ff6fb8']);
  Snd.pop();
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU;
    addP({ kind: 'star', x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, size: 9, life: 0.8, col, vr: 6 });
  }
}
// tekerlekli kutu: tabanı (0, 0); lid 0…1 kapağı kalkar, null: kapaksız. a: tekerleklerin açısı
function drawBox(lid, a) {
  drawParcel(0, -9, 1.35, lid, '#8f6bff');
  ctx.lineWidth = 5; for (const x of [-30, 30]) { circOut(x, -9, 13, '#5a5a78'); ctx.save(); ctx.translate(x, -9); ctx.rotate(a); ink('M-7 0 H7', null, '#fff', 4); ctx.restore(); }
}
// kabarık boya balonu: bağlı olduğu taş (0, 0)'da
function drawPaintBalloon(col, t) {
  const y = -84 + Math.sin(t * 3) * 5;
  ctx.lineWidth = 3; ctx.strokeStyle = OUT; ell(0, -7, 17, 10, 0, '#868e96', true);
  ctx.save(); ctx.translate(0, y); ctx.scale(1.9, 1.75); drawBalloon(0, 0, col, 3); ctx.restore();
  ell(-9, y + 26, 9, 5, 0.4, 'rgba(255,255,255,0.35)');
}
const drawBunch = (cols, t) => {
  ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath(); rr(-14, -20, 28, 20, 4); ctx.fillStyle = '#868e96'; ctx.fill(); ctx.stroke();
  cols.forEach((c, i) => {
    const x = (i - 1) * 36 + Math.sin(t * 2 + i) * 6, y = -92 - (i === 1 ? 32 : 0) + Math.sin(t * 3 + i * 2) * 5;
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(x * 0.5, y * 0.5, x, y + 34); ctx.stroke(); drawBalloon(x, y, c);
  });
};

/* Oyunlar. fam: hangi beceri (seviyesi onunla ortak) · toy: yoldaki oyuncağı (o yarış sürpriz olarak gelmez) · say: sözü ·
   when: 'open' açılınca, yoksa oyun kendisi söyler · put(O, st) st adımını yola koyar · move her karede · test(O, st, dx) sonuç: true yandı, false kaçtı ·
   win/lose şakası · pic(u, t) karttaki küçük film, u: 0…1. Kendi saatiyle yürüyenlerde put/test yerine update(O, dt, cx) */
const GAMES = {
  // balonlara çarp; ikinci seviyeden sonra yan şeride süzülürler
  balon: { fam: 'aim', toy: 'balloons', say: 'Bir balon daha!',
    put(O, st) {
      const cols = shuffle(['#ff4747', '#3d8bff', '#ffd23f', '#4cc95a', '#ff6fb5']).slice(0, 3);
      st.o = O.thing('bunch', st.x, st.lane, { cols });
      if (st.i && O.lvl > 1) st.from = st.lane === 1 ? pick([0, 2]) : 1;
    },
    move(O, st, dx, dt) {
      const o = st.o; if (st.from !== undefined) o.dy = lerp(LANES[st.from], LANES[st.lane], smooth((ODAK.drift[0] - dx) / (ODAK.drift[0] - ODAK.drift[1]))) - LANES[st.lane];
      if (st.ok === false) o.up = (o.up || 0) + dt; // kaçan demet gıcırdayarak yükselir
    },
    test: (O, st, dx) => O.reach(st, dx),
    win(O, st, x, y) {
      st.o.done = true;
      for (let i = 0; i < 3; i++) { Story.later(i * 0.11, () => Snd.pop(), O); sparkle(x + (i - 1) * 24, y - 70, 0.7, 6); confetti(8, x - 40, x + 40, y - 70); }
      comic('PAT PAT!', x + 150, y - 150, '#ff6fb5', 62); Drive.react('balloons', pick(st.o.cols));
      if (!st.i) O.cue();
    },
    lose(O, st) { Snd.squeak(); st.o.up = 0; },
    pic(u, t, y, hit) { if (!hit) { ctx.translate(lerp(110, 4, u / 0.7), y + 14); ctx.scale(0.4, 0.4); drawBunch(['#ff4747', '#ffd23f', '#3d8bff'], t); } } },

  // sıcak hava balonunun peşinden: şeritten şeride süzülür, üçer yıldız döker
  iz: { fam: 'aim', toy: '', say: 'Yıldız yağmuru!', when: 'open', lead: 790, stars: 0,
    open(O) { O.hot = Story.add('hotair', Drive.dist + W + 160, 1, { deco: true, dy: 0, step: true }); },
    put(O, st) { st.o = [-1, 0, 1].map(j => O.thing('star', st.x + j * ODAK.row, st.lane, { h: 0 })); st.n = 0; },
    move(O, st, dx, dt) {
      const cx = Drive.dist + CARX;
      for (const o of st.o) {
        const d = o.x - cx;
        if (!o.T && d < ODAK.rain) { o.T = 1e-6; Snd.tone(1200 + 200 * st.o.indexOf(o), 0.1, { type: 'triangle', vol: 0.05 }); }
        if (o.T) { o.T += dt; o.h = 250 * (1 - Math.min(1, o.T / 0.32)) ** 2; }
        if (st.ok === undefined && !o.done && !o.past && d < 40 && (Math.abs(Drive.ly - LANES[st.lane]) < ODAK.near || (d < -20 && Drive.lane === st.lane))) {
          o.done = true; const x = Drive.sx(o), y = LANES[st.lane] - 40; Drive.addStar(x, y); sparkle(x, y, 0.6, 5);
          Snd.tone(523 * 2 ** (PENTA[(st.i * 3 + st.n++) % 13] / 12), 0.3, { type: 'triangle', vol: 0.16 }); for (const r of Drive.tower) r.jv += 90;
        } else if (d < -40) o.past = true;
      }
    },
    tick(O, dt, cx) {
      const o = O.hot, st = O.steps.find(s => s.o.some(q => !q.T)) || O.steps[O.steps.length - 1], y = LANES[st.lane];
      if (!O.cur) return;
      o.x = Math.min(o.x + Drive.speed * dt, Drive.dist + W + 160); o.x += (cx + ODAK.rain - o.x) * Math.min(1, dt * 4);
      o.dy += (y - LANES[1] - o.dy) * Math.min(1, dt * 7);
    },
    test: (O, st, dx) => (dx < -ODAK.row - 42 ? st.n > 1 : undefined),
    win(O, st, x, y) { comic('ŞIKIR!', x + 240, y - 170, '#ffd93b', 72); Snd.ding(); },
    lose(O) { O.huh = 1.2; Snd.tone(420, 0.3, { type: 'triangle', vol: 0.12, slide: 640 }); }, // pilot başını kaşır
    pic(u, t, y, hit) { ctx.translate(lerp(110, 0, u / 0.7), y - 2); for (let i = 0; i < 3; i++) if (!hit || i > hit * 3) drawStar3d(i * 27 - 12, 0, 12, t, false); } },

  // rampalar: takla; üst üste iki tane çift takla. Kaçırılana oyuncak dinozor biner
  rampa: { fam: 'aim', toy: 'ramp', say: 'Zıpla!', when: 'open', least: ODAK.jump,
    put(O, st) { st.o = Story.add('ramp', st.x, st.lane, { step: st }); },
    test: (O, st, dx) => (dx < -150 * laneScale(LANES[st.lane]) - 26 && Drive.onRamp !== st.o ? false : undefined), // binince: Odak.hit
    win(O, st, x, y) {
      const twice = O.run > 1; if (twice) Drive.flipV *= 2;
      Snd.whee(); Drive.react('ramp'); comic(twice ? 'ÇİFTE TAKLA!' : 'TAKLA!', CARX + 240, y - 130, '#6fe3ff', twice ? 76 : 62);
      const fl = Drive.voice.busy() || st.i === O.n - 1 ? null : Drive.funLine('ramp'); if (fl) Drive.voice.say(fl.line, 2, fl);
    },
    lose(O, st) { O.dino = { k: 'jump', T: 0, y: LANES[st.lane] }; Snd.whee(); Drive.voice.say('Hoop!'); },
    pic(u, t, y, hit) { if (u < 0.86) { ctx.translate(lerp(110, -10, u / 0.7), y + 13); ctx.scale(0.4, 0.4); ink('M0 0 L110 -52 V0Z', '#ffd23f', OUT, 9); ink('M36 -14 V-4 M72 -32 V-4', null, '#c47f3a', 13); } } },

  // iki su birikintisinin arası: temiz şeritte yıldız durur
  camur: { fam: 'gap', toy: 'mud', say: 'Iyy, çamur!',
    put: (O, st) => O.putGap('mud', st), test: (O, st, dx) => O.testGap(st, dx),
    win(O, st, x, y) { // iki yandan fıskiye, kocaman bir baloncuk: bir arkadaş arabanın üstünden uçar
      for (const l of [0, 1, 2]) if (l !== st.lane) for (let i = 0; i < 16; i++) {
        addP({ x: x + rand(-30, 60), y: LANES[l] - 8, vx: rand(-90, 130), vy: rand(-1050, -520), g: 1500, size: rand(6, 13), life: 1.1, col: pick(['#7a4a1e', '#8f5c2a', '#5c3412']) });
      }
      Snd.splash(); Story.later(0.2, () => { Snd.bubble(); Snd.boing(); }, O); comic('GLUK!', x + 230, y - 200, '#b07a45', 84);
      O.ride = { T: 0, r: Drive.tower[Drive.tower.length - 1] };
    },
    lose(O, st, x, y) { // tampona tek bir leke
      car.mud.push({ x: 118, y: -44, r: 9 }); if (car.mud.length > 40) car.mud.shift();
      Snd.tone(300, 0.12, { type: 'sine', vol: 0.16, slide: 140 }); for (let i = 0; i < 4; i++) addP({ x: x + rand(0, 50), y, vx: rand(-60, 60), vy: rand(-200, -90), g: 900, size: rand(4, 7), life: 0.5, col: '#7a4a1e' });
    },
    pic(u, t, y, hit) { const x = lerp(110, -10, u / 0.7); for (const d of [-1, 1]) ell(x, y + d * 27 + 10, 24, 8, 0, '#7a4a1e', true); if (!hit) drawStar3d(x, y + 2, 12, t, false);
      else for (const d of [-1, 1]) ink(`M${x} ${y + d * 27 + 8} q${d * 4} ${-46 * hit} 12 ${-20 * hit}`, null, '#8f5c2a', 6); } },

  // iki muz kabuğunun arası: kabuk en üstteki arkadaşın başına şapka olur
  muz: { fam: 'gap', toy: 'banana', say: 'Muz kabuğu!',
    put: (O, st) => O.putGap('banana', st), test: (O, st, dx) => O.testGap(st, dx),
    win(O, st, x, y) {
      const o = st.peels.find(q => Math.abs(q.lane - st.lane) === 1) || st.peels[0]; o.done = true;
      O.peel = { T: 0, x: Drive.sx(o), y: LANES[o.lane] }; Snd.whee(); Snd.chitter(); comic('ŞAPKA!', x + 230, y - 180, '#ffe14d', 72);
      for (const r of Drive.tower) r.giggleT = 1.4;
    },
    lose() { Drive.wobT = 0.55; Snd.tone(700, 0.3, { type: 'triangle', vol: 0.12, slide: 380 }); Drive.voice.say('Az kalsın!'); },
    pic(u, t, y, hit) { const x = lerp(110, -10, u / 0.7); for (const d of [-1, 1]) { ctx.save(); ctx.translate(x, y + d * 27 + (d < 0 ? -60 * hit : 0) + 14); ctx.scale(0.4, 0.4); drawPeel(); ctx.restore(); } if (!hit) drawStar3d(x, y + 2, 12, t, false); } },

  // ev sahibinin aklındaki renk: üç kocaman boya balonundan onu patlat
  renk: { fam: 'look', toy: 'paint', n: 3, free: false,
    gap: O => ODAK.renk.word / Math.min(1, VOICE_OF[Story.host].play) + ODAK.renk.go[O.lvl],
    put(O, st) {
      const near = O.lvl % 2 === 1, pool = [0, 1, 2, 3, 4, 5, 6], far = (a, b) => !CLOSE_COLS.some(p => p.includes(a) && p.includes(b)), ok = c => c !== car.color && c !== O.wanted, pairs = CLOSE_COLS.slice(0, 3).filter(p => !p.includes(car.color)); // arabanın kendi rengi hiç gelmez: patlayınca bir şey değişmezdi
      const want = pick((near ? pairs.flat() : pool).filter(ok)), cols = [want]; // near: ikisi birbirine yakın
      if (near) cols.push(pairs.find(p => p.includes(want)).find(c => c !== want));
      for (const c of shuffle(pool)) if (cols.length < 3 && c !== car.color && cols.every(q => q !== c && far(q, c))) cols.push(c);
      for (const c of shuffle(pool)) if (cols.length < 3 && c !== car.color && !cols.includes(c)) cols.push(c);
      const rest = shuffle([0, 1, 2].filter(l => l !== st.lane)), lanes = [st.lane, ...rest];
      O.wanted = want; st.want = want; st.o = cols.map((ci, i) => O.thing('paint', st.x, lanes[i], { ci }));
      if (O.lvl > 2) st.from = pick(rest); // istenen, ötekiyle bir kez yer değiştirir
      st.shutAt = ODAK.renk.word / Math.min(1, VOICE_OF[Story.host].play) + ODAK.renk.shut; O.bub = 0;
      Drive.voice.say(COLORS[want][1] + '!', 2, { ttl: 2, who: Story.host, f: () => { st.told = 0; } });
    },
    move(O, st, dx, dt) {
      if (st.told !== undefined) st.told += dt; // balon söz söylenince saymaya başlar
      for (const o of st.o) if (o.puff !== undefined && o.puff < 1) { const was = o.puff; o.puff += dt; if (was < 0 && o.puff >= 0) Snd.squeak(); }
      if (st.from === undefined) return;
      const u = smooth((ODAK.renk.swap[0] - dx) / (ODAK.renk.swap[0] - ODAK.renk.swap[1])), a = st.o[0], b = st.o.find(o => o.lane === st.from);
      a.dy = (LANES[st.from] - LANES[st.lane]) * (1 - u); b.dy = -a.dy; a.sh = Math.sin(u * Math.PI) * 60; b.sh = -a.sh;
    },
    test: (O, st, dx) => (dx <= 30 ? Drive.lane === st.lane : undefined),
    win(O, st, x, y) {
      const col = O.splash(st, x, 30); Snd.tada(); Drive.react('paint', col); comic('ŞLAAAP!', x + 230, Math.max(y - 180, 400), col, 80);
      for (let i = 0; i < 12; i++) addP({ kind: 'heart', x: 640 + rand(-90, 60), y: 260, vx: rand(-160, 160), vy: rand(-240, -80), g: 200, size: rand(10, 16), life: 1.1, col: pick(['#ff4d79', '#ff8fb8']) });
    },
    lose(O, st, x, y) { const col = O.splash(st, x, 10); Snd.boing(); comic('SÜRPRİZ!', x + 230, Math.max(y - 160, 400), col, 56); },
    pic(u, t, y, hit) { for (const [d, c] of [[-31, '#ffd23f'], [0, '#3d8bff']]) if (d || !hit) { ctx.save(); ctx.translate(lerp(110, 4, u / 0.7), y + d + 14); ctx.scale(0.27, 0.27); drawPaintBalloon(c, t); ctx.restore(); } },
    over(u, hit) { ctx.lineWidth = 3; ctx.strokeStyle = OUT; circ(-50, -23, 13, '#fff', true); circ(-50, -23, 8, '#3d8bff'); if (hit) { heartPath(-28, -26, 9 * hit); ctx.fillStyle = '#ff4d79'; ctx.fill(); } } },

  // Fındık hangi kutuda: üç kutu arabanın önünde yuvarlanırken yer değiştirir, sonra durur
  kutu: { fam: 'look', toy: 'gift', n: 2, say: 'Fındık nerede?', v: ODAK.kutu.v,
    open(O, x) { O.boxes = [0, 1, 2].map(l => O.thing('box', x + 200, l, { a: 0, sq: 0 })); this.round(O, -Math.max(Math.min(ACT.talk, Voice.left()), (Story.trail.end - Drive.dist - 900) / O.v)); }, // önceki söz de yıldız yolu da bitsin
    // yolu tur başında bellidir; arabanın o anki şeridinde bitmez, ilk seviyede hemen yanındakinde biter
    round(O, T) {
      const [n, dur] = ODAK.kutu.swap[O.lvl], i = O.steps.length;
      let at, moves, end;
      do {
        at = randi(0, 2); moves = []; const lane = [0, 1, 2];
        for (let k = 0; k < n; k++) {
          let a, b; do { a = randi(0, 2); b = (a + randi(1, 2)) % 3; } while (k ? moves[k - 1].includes(a) && moves[k - 1].includes(b) : a !== at && b !== at);
          moves.push([a, b]); [lane[a], lane[b]] = [lane[b], lane[a]];
        }
        end = lane;
      } while (end[at] === Drive.lane || (!O.lvl && Math.abs(end[at] - Drive.lane) > 1));
      O.boxes.forEach((o, k) => Object.assign(o, { lane: k, dy: 0, open: 0, x: Drive.dist + W + 200 }));
      O.tur = { T, in: ODAK.kutu.in[i], at, moves, end, dur, k: -1, put: false, cat: 0 };
    },
    update(O, dt, cx) {
      const q = O.tur, K = ODAK.kutu, st = O.cur; q.T += dt;
      const roll = q.T - q.in - K.hide, all = q.moves.length * q.dur;
      for (const o of O.boxes) { o.sq *= Math.pow(0.004, dt); if (o.open) { o.open += dt; if (o.open < 1.1) o.x += Drive.speed * dt * 0.8; } }
      if (!q.put) {
        const x = Drive.dist + lerp(W + 170, K.x, easeOut(clamp(q.T / q.in, 0, 1)));
        if (q.T > q.in && !q.cat) { q.cat = 1; Snd.whee(); }
        if (q.cat === 1 && q.T > q.in + 0.42) { q.cat = 2; Snd.hop(); O.boxes[q.at].sq = 0.6; comic('HOP!', K.x - 150, LANES[q.at] - 130, '#c9a4ff', 50); }
        if (q.cat === 2 && roll > -0.1) { q.cat = 3; Snd.thud(); O.boxes[q.at].sq = 0.5; O.cue(); }
        const k = Math.floor(roll / q.dur), u = smooth(roll / q.dur - k), slot = [0, 1, 2];
        q.moves.forEach(([a, b], i) => { if (i < k) [slot[a], slot[b]] = [slot[b], slot[a]]; });
        if (k > q.k && k >= 0 && k < q.moves.length) { q.k = k; Snd.swish(); Snd.tone(300 + k * 60, 0.2, { type: 'triangle', vol: 0.1, slide: 620 }); }
        O.boxes.forEach((o, i) => { // yer değiştiren ikiliden biri önden, biri arkadan
          let y = LANES[slot[i]], s = 0; const m = roll >= 0 && q.moves[k], j = m ? m.indexOf(i) : -1;
          if (j >= 0) { y = lerp(LANES[slot[i]], LANES[slot[m[1 - j]]], u); s = Math.sin(u * Math.PI) * (j ? 78 : -78); }
          o.x = x + s; o.a = (q.T * 9) % TAU; o.lane = y < 516 ? 0 : y < 610 ? 1 : 2; o.dy = y - LANES[o.lane];
        });
        if (roll >= all) { // dururlar: araba iki saniye sonra yanlarında
          q.put = true; Snd.thud(); O.boxes.forEach((o, i) => { o.lane = q.end[i]; o.dy = 0; o.sq = 0.7; });
          const s = O.push(cx + K.x - CARX, q.end[q.at]); s.o = O.boxes; if (s.i === O.n - 1) O.putGate(s.x + ODAK.gate * O.v);
          comic('TAK!', K.x, LANES[0] - 150, '#fff', 46);
        }
      } else if (st) {
        if (st.x - cx <= 40) {
          const mine = O.boxes.find(o => o.lane === Drive.lane), his = O.boxes[q.at]; mine.open = his.open = 1e-6; his.peek = mine !== his; mine.sq = his.sq = 0.8;
          O.score(st, mine === his, Drive.sx(his), LANES[his.lane] - 60); q.T = 0;
        }
      } else if (O.steps.length < O.n && q.T > K.rest) this.round(O, 0);
    },
    win(O, st, x, y) {
      Snd.tada(); confetti(30, x - 60, x + 200, y - 60); comic('CE-EE!', x + 260, y - 190, '#c9a4ff', 84);
      Drive.voice.say('Ce-ee!', 2, { ttl: 0.6, who: 'findik' });
    },
    lose(O, st, x, y) { const m = Drive.lane; poof(CARX + 60, LANES[m] - 40, 0.6); Snd.poof(); Story.later(0.25, () => { Snd.chitter(); comic('Hİ Hİ!', x + 170, y - 90, '#c9a4ff', 54); }, O); },
    pic(u, t, y, hit) {
      for (const d of [-31, 0]) {
        const his = !d; ctx.save(); ctx.translate(lerp(104, 14, u / 0.7), y + d + 14); ctx.scale(0.36, 0.36);
        if (his) drawRaccoon(4, hit ? -30 - 60 * Math.sin(hit * Math.PI * 0.6) : -34, 0.85, t, { arms: 'cheer', mouth: 'happy' });
        drawBox(his ? null : 0, u * 12); ctx.restore();
      }
    } },

  // ce-ee: çalının ardındaki utangaç hayvan; sessizce bekle, çıkınca korna çal. Her düğme onu saklar
  ceee: { fam: 'wait', toy: 'animal', n: 3, say: 'Hayvan geçidi! Korna çal!', when: 'open', v: ODAK.ceee.v,
    open(O, x) { this.next(O, x); },
    next(O, x) {
      const i = O.steps.length, st = O.push(x, Drive.lane); O.kinds = O.kinds || shuffle(ANIMALS);
      Object.assign(st, { out: !i, outT: 0, hold: 0, shy: 0, shook: 0 });
      st.o = O.thing('beast', x, Drive.lane, { kind: O.kinds[i], bush: !!i, y: LANES[Drive.lane], up: i ? 0 : 1, T: 0, sq: 0 });
      if (i === O.n - 1) O.putGate(x + ODAK.gate * O.v);
    },
    update(O, dt, cx) {
      const C = ODAK.ceee, st = O.cur, last = O.steps[O.steps.length - 1]; O.quiet += dt;
      for (const { o, ok, out } of O.steps) {
        o.sq *= Math.pow(0.01, dt); o.up += ((ok === false ? 0.35 : out ? 1 : 0.12) - o.up) * Math.min(1, dt * 12);
        if (ok !== undefined) { o.T += dt; if (ok) o.y += (416 - o.y) * Math.min(1, dt * 7); } // takla atıp yol kenarına çekilir
        o.lane = o.y < 516 ? 0 : o.y < 610 ? 1 : 2; o.dy = o.y - LANES[o.lane];
      }
      if (!st) { if (O.steps.length < O.n && last.o.x - cx < 900) this.next(O, cx + ACT.first); return; }
      const o = st.o, at = C.hop + C.win[O.lvl] * C.v; let dx = o.x - cx;
      if (O.trot > 0 && dx < 800) { const was = O.trot; O.trot -= dt; o.x += Drive.speed * dt; dx = o.x - cx; if (Math.floor(was * 2.5) !== Math.floor(O.trot * 2.5)) Snd.hop(); }
      st.shy = Math.max(0, st.shy - dt);
      if (dx > C.hop + 40) o.y += (LANES[Drive.lane] - o.y) * Math.min(1, dt * 5); // çocuk nereye giderse önüne geçer
      const roll = () => { const d = Drive.speed * dt; o.x += d; if (O.gate && st.i === O.n - 1) { O.gate.x += d; O.a.x1 += d; } dx = o.x - cx; }; // çalı arabayla birlikte yuvarlanır
      if (st.out) {
        st.outT += dt; if (st.i && dx < C.hop + (C.win[O.lvl] - st.outT) * C.v) roll(); // geç çıktıysa da kornaya kalan süre tam olsun
        if (dx < 960) Drive.hornBtn.pulse = true;
        if (!st.said && dx < 960) { st.said = true; animalSound(o.kind); comic(ANIMAL_TXT[o.kind], Drive.sx(o) - 40, o.y - 190, '#fff', 54); }
      } else {
        if (st.shook < Math.min(2, O.lvl) && dx < [860, 740][st.shook]) { st.shook++; o.sq = 0.7; Snd.noise(0.2, { freq: 2600, vol: 0.12 }); } // yalancı hışırtı
        if (dx <= at && st.hold < C.hold) { st.hold += dt; roll(); }
        if (dx <= at + 6 && O.quiet >= C.quiet) {
          st.out = st.said = true; o.sq = -0.6; Snd.squeak(); comic('CE-EE!', Drive.sx(o), o.y - 190, '#ffe14d', 72);
          Drive.voice.say('Ce-ee!', 2, { ttl: 0.4, who: o.kind });
        }
      }
      if (dx <= C.hop) O.score(st, false, Drive.sx(o), o.y - 60);
    },
    honk(O) {
      const st = O.cur, x = st && Drive.sx(st.o);
      if (st && st.out && x < W - 20) O.score(st, true, x, st.o.y - 80);
    },
    // saklanırken basılan her düğme: kıkırdayıp yine siner
    shy(O) {
      const st = O.cur; if (!st || st.out) return;
      O.quiet = 0; if (Drive.sx(st.o) > W || st.shy > 0) return;
      st.shy = 0.7; st.o.sq = 0.7; Snd.chitter(); comic('Hİ Hİ!', Drive.sx(st.o), st.o.y - 150, '#fff', 46);
    },
    win(O, st, x, y) { animalSound(st.o.kind); Snd.tada(); comic(ANIMAL_TXT[st.o.kind], x - 60, y - 190, '#9dff6f', 78); confetti(16, x - 80, x + 80, y - 120); if (st.i === O.n - 1) Story.capV = 440; },
    lose(O, st) { Drive.vz = 720; car.hatV += 500; Snd.boing(); st.o.sq = 0.9; Drive.voice.say('Hoop!'); if (st.i === O.n - 1) Story.capV = 440; },
    pic(u, t, y, hit) {
      const up = smooth((u - 0.5) / 0.1); ctx.save(); ctx.translate(lerp(62, 40, u), y + 16); ctx.scale(0.34, 0.34); ctx.save(); ctx.translate(0, -70 * up); drawFriend('ordek', t, newLook(), hit ? 'yay' : 'wave', 'idle', 7); ctx.restore(); drawBush(0, 0, t); ctx.restore();
      emoji(hit ? '📯' : '🤫', -2, -20, hit ? 28 + hit * 6 : 26); // önce sessizce bekle, çıkınca çal
    } },
};

const Odak = {
  on: false, dead: false, level: undefined, nth: 0, played: [],
  // bu yarışın n oyunu. Yeniler teker teker, yazıldığı sırayla; hepsi görülünce en uzun süredir oynanmayan. Kutular Fındık'ın çalmadığı yarışta
  deal(n, f) {
    const order = ['balon', 'camur', 'kutu', 'rampa', 'ceee', 'iz', 'renk', 'muz'], seen = Macera.dealt('oyun').filter(g => order.includes(g));
    const out = [].concat(f.oyun || []).slice(0, n); this.level = f.level; this.nth = 0; this.played = [];
    while (out.length < n) {
      const can = order.filter(g => !out.includes(g) && (g !== 'kutu' || Story.ep === 'B'));
      out.push(can.find(g => !Macera.times('oyun-' + g)) || can.sort((a, b) => seen.indexOf(a) - seen.indexOf(b))[0]);
    }
    return out;
  },
  // yarış bitti: oynananlar görüldü. Yarıda bırakılan yarışta sayılmaz, bir dahaki sefere yine onlar gelir
  count() { for (const g of this.played.splice(0)) { Macera.seen.oyun = Macera.dealt('oyun').filter(q => q !== g).concat(g); Macera.tick('oyun-' + g); } },
  toyOf(g) { return g ? GAMES[g].toy : ''; },
  start() { this.clear(); this.on = true; },
  stop() { if (this.a) Story.capV = 0; this.clear(); this.on = false; },
  clear() {
    Object.assign(this, { a: null, game: '', G: null, v: ODAK.v, lvl: 0, n: 0, steps: [], lit: 0, run: 0, glow: [0, 0, 0, 0], miss: false, gate: null, fresh: false, wash: false,
      t: 0, cardT: 0, demo: 0, glad: 0, bub: 0, nod: 0, tap: 0, film: false, huh: 0, quiet: 0, trot: 0, wanted: -1, hot: null, boxes: null, tur: null, kinds: null, dino: null, ride: null, peel: null });
  },
  // sıradaki adım: arabanın daha geçmediği ilki
  get cur() { return this.steps.find(s => s.ok === undefined); },
  // işe yarayan düğme. Ce-ee'de korna, ancak hayvan ortadayken
  get use() { return this.game !== 'ceee' ? 'L' : this.cur && this.cur.out ? 'H' : ''; },

  // ---- yola döşer
  lay(a, x) {
    const cx = Drive.dist + CARX, G = GAMES[a.game], key = 'oyun-' + a.game, fresh = !Macera.times(key);
    this.clear();
    // ilk kez oynanan oyun birinci seviyeden zor başlamaz
    const lvl = this.level !== undefined ? this.level : Math.min(Macera[G.fam], fresh ? 1 : 3);
    Object.assign(this, { a, G, game: a.game, fresh, lvl, n: G.n || ODAK.n[lvl], v: G.v || ODAK.v, wash: this.nth++ > 0 });
    this.played.push(a.game);
    Story.capV = this.v;
    // sözü bitince de ilk adıma kadar zaman kalsın
    x += Math.max(0, Drive.speed - this.v) / 2.5;
    if (G.fam === 'wait') this.trot = Math.max(0, Math.min(ACT.talk, Voice.left()) + NARR_GAP + Voice.est(G.say) + ODAK.heard - (x - cx) / this.v); // söz bitene kadar hayvan önde koşar
    if (this.game === 'renk') x = Math.max(x, cx + (Math.min(ACT.talk, Voice.left()) + NARR_GAP + G.gap(this)) * this.v);
    a.x1 = x + this.n * ODAK.step[lvl] * this.v; // çubuk için: kapı döşenince belli olur
    if (G.when === 'open') this.cue();
    if (G.open) G.open(this, x);
    if (G.put) this.addStep(x);
  },
  cue() { Drive.voice.say(this.G.say, 2, { ttl: 3 }); },
  thing(k, x, lane, extra) { return Story.add('odak', x, lane, Object.assign({ own: true, deco: true, k, dy: 0 }, extra)); },
  push(x, lane) { const st = { i: this.steps.length, x, lane, t: 0, ok: undefined, o: null }; this.steps.push(st); return st; },
  /* İlk adım arabanın kendi şeridinde: bedava gösteri (renkte değil). Sonrakiler hiç bir öncekinin şeridinde değildir; ikincisi ve sonuncusu
     arabanın o anki şeridinde de olmaz: hiç dokunmayan onları alamaz. En kolay seviyede hep komşu şerit */
  lane(p) {
    const c = Drive.lane, all = [0, 1, 2], i = this.steps.length;
    if (!p) return this.G.free === false ? pick(all.filter(l => l !== c)) : c;
    if (this.G.free === false) return pick(all.filter(l => l !== c));
    if (!this.lvl) return pick(all.filter(l => Math.abs(l - c) === 1 && Math.abs(l - p.lane) < 2));
    return pick(all.filter(l => l !== p.lane && (l !== c || (i !== 1 && i !== this.n - 1))));
  },
  gapT(from, to) { return this.G.gap ? this.G.gap(this) : Math.max(ODAK.step[this.lvl], this.G.least || 0) + (Math.abs(from - to) > 1 ? ODAK.far : 0); },
  addStep(x) {
    const p = this.steps[this.steps.length - 1], lane = this.lane(p), st = this.push(p ? p.x + this.gapT(p.lane, lane) * this.v : x, lane);
    this.G.put(this, st);
    if (st.i === this.n - 1) this.putGate(st.x + ODAK.gate * this.v);
  },
  // ilk oyunun sonu sihirli kapı, ilk yarışın ikinci oyununki araba yıkama
  putGate(x) { this.gate = Story.add(this.wash ? 'wash' : 'gate', x, 0, { span: true, step: true }); this.a.x1 = x + ODAK.out; },
  putGap(type, st) {
    const lanes = [0, 1, 2].filter(l => l !== st.lane);
    st.peels = lanes.map(l => Story.add(type, st.x, l, { deco: true, wob: 0 })); st.o = this.thing('star', st.x, st.lane, { h: 24, T: 1, tw: 0 });
    if (!st.i) this.dino = { k: 'walk', T: 0, x: 0, y: LANES[pick(lanes.filter(l => Math.abs(l - st.lane) === 1))], row: st.x, mud: type === 'mud' }; // oyuncak dinozor neden kaçılacağını gösterir
  },

  // ---- yolda
  reach(st, dx) {
    if (Math.abs(dx) < ODAK.reach && Math.abs(Drive.ly - LANES[st.lane]) < ODAK.near) return true;
    return dx < -ODAK.reach ? Drive.lane === st.lane : undefined; // oraya geçiyorsa da sayılır
  },
  testGap(st, dx) { return dx > 0 ? undefined : Drive.lane === st.lane || Math.abs(Drive.ly - LANES[st.lane]) < ODAK.near; },
  update(dt) {
    if (!this.a) return;
    const cx = Drive.dist + CARX, { G, steps } = this;
    this.t += dt; this.demo += dt; for (const k of ['glad', 'huh']) this[k] = Math.max(0, this[k] - dt);
    this.bub = Math.min(1, this.bub + dt * 4); for (const k of ['nod', 'tap']) this[k] = Math.max(0, this[k] - dt * 3);
    // kart, kapı görününce ona yer açar
    this.cardT = clamp(this.cardT + (this.a.done || (!this.cur && this.gate && Drive.sx(this.gate) < W - 60) ? -dt : dt) * 4, 0, 1);
    if (this.a.done && !this.dino && !this.ride && !this.peel && !this.hot) return;
    if (!this.a.done) {
      if (G.update) G.update(this, dt, cx);
      else {
        const p = steps[steps.length - 1];
        if (steps.length < this.n && p.x + this.gapT(p.lane, p.lane) * this.v - cx < (G.gap ? G.gap(this) * this.v + 20 : G.lead || ODAK.lead)) this.addStep(); // renkte: önceki patlar patlamaz, sözün ardından gitmeye zaman kalsın
        for (const st of steps) {
          if (!st.hi && st.x - cx < ODAK.seen) { st.hi = true; this.greet(st); }
          if (G.move) G.move(this, st, st.x - cx, dt);
        }
        const st = this.cur, ok = st && G.test(this, st, st.x - cx);
        if (st && ok !== undefined) this.score(st, ok, Math.max(CARX + 20, st.x - Drive.dist), LANES[st.lane] - 40);
      }
      if (G.tick) G.tick(this, dt, cx);
      const st = this.cur; if (st && st.x - cx < 980) st.t += dt;
      this.hint(cx); this.aim();
    }
    this.scenes(dt, cx);
  },
  // yeni hedef görününce göz ona kaysın: pırıldar. Boya balonları cevabı ele vermesin diye üçü birden, sırayla şişer
  greet(st) {
    Snd.tone(523 * 2 ** (PENTA[st.i] / 12), 0.3, { type: 'triangle', vol: 0.1 });
    if (this.game === 'renk') st.o.forEach(o => { o.puff = -0.1 * o.lane; }); else sparkle(st.x - Drive.dist, LANES[st.lane] - 60, 0.7, 7);
  },
  // kısa sahneler: dinozor, baloncukta uçan arkadaş, başa konan kabuk
  scenes(dt, cx) {
    const d = this.dino, b = this.ride, p = this.peel, h = this.hot;
    if (h && !this.cur && this.steps.length === this.n) { h.dy -= (h.up = (h.up || 0) + 1100 * dt) * dt; if (h.dy < -600) { h.done = true; this.hot = null; } } // işi biten balon göğe yükselir: arkasından gelen sahnede asılı kalmasın
    if (d) {
      d.T += dt;
      if (d.k === 'walk') { // araba sıraya 1 sn kala birikintiye basar
        d.x = d.row - Math.max(0, d.row - cx - this.v) * 0.5;
        if (d.x >= d.row) { Object.assign(d, { k: 'fell', T: 0 }); this.cue(); if (d.mud) { Snd.squelch(); this.mudUp(d.row - Drive.dist, d.y); } else Snd.wiu(); comic(d.mud ? 'ŞLAP!' : 'KAYDI!', d.row - Drive.dist + 60, d.y - 150, '#7ddb7a', 58); }
      } else if (d.T > 2.4) this.dino = null;
    }
    if (b) { b.T += dt; if (b.r) { b.r.jy = Math.sin(clamp(b.T / 1.2, 0, 1) * Math.PI) * 120; b.r.jv = 0; b.r.waveT = 0.2; } if (b.T > 1.2) { Snd.pop(); const q = b.at; if (q) sparkle(q.x, q.y - 30, 0.8, 9); this.ride = null; } }
    if (p) { p.T += dt; if (p.T > 1.9) this.peel = null; }
  },
  mudUp(x, y) { for (let i = 0; i < 10; i++) addP({ x: x + rand(-40, 40), y, vx: rand(-160, 160), vy: rand(-420, -150), g: 1300, size: rand(5, 10), life: 0.7, col: '#7a4a1e' }); },
  // boya balonu patladı: araba onun rengine
  splash(st, x, n) {
    const o = st.o.find(q => q.lane === Drive.lane), col = COLORS[o.ci][0]; o.done = true; car.color = o.ci; car.squash = 0.6; Snd.pop(); Snd.splash();
    for (let i = 0; i < n; i++) addP({ x: x + rand(-50, 50), y: LANES[o.lane] - rand(20, 90), vx: rand(-320, 260), vy: rand(-620, -150), g: 1400, size: rand(6, 6 + n / 2.5), life: 0.9, col });
    return col;
  },
  // rampaya binildi
  hit(o) { const st = o.step; if (!st || st.ok !== undefined) return true; this.score(st, true, CARX + 60, Drive.carY() - 60); return true; },
  score(st, ok, x, y) {
    const { G, glow } = this;
    st.ok = ok; this.miss = !ok;
    if (ok) {
      const i = this.lit++, to = this.lampAt(i); this.run++; this.glad = 0.9;
      if (G.stars === undefined) Drive.addStar(x, y, 3);
      for (const r of Drive.tower) r.jv += 260;
      addP({ kind: 'flystar', sx: x, sy: y, tx: to.x, ty: to.y, t: 0, dur: ODAK.fly, life: 2 });
      Story.later(ODAK.fly, () => { glow[i] = 1; Snd.ding(); Snd.tone(523 * 2 ** (PENTA[i * 2] / 12), 0.4, { type: 'triangle', vol: 0.16 }); }, this);
    } else { this.run = 0; this.demo = ODAK.card.demo; } // karttaki film bir kez daha
    G[ok ? 'win' : 'lose'](this, st, x, y);
    if (st.i === this.n - 1) this.close();
  },
  // son adım geçildi: tek bir kapanış sözü, seviye
  close() {
    const k = this.lit / this.n;
    Macera.level(this.G.fam, k === 1 ? 1 : k <= 1 / 3 ? -1 : 0);
    Drive.voice.drop(2); Drive.voice.say(GATE_SAY[this.wash ? 'wash' : k < 0.5 ? 'puf' : 'all'].say, 2, { ttl: 2.5 });
  },
  // kapı (ya da yıkama): yanan ışık kadar sihir
  pass(o) {
    const s = Drive.carS(), cy = Drive.carY(), k = this.lit / this.n, big = k >= 0.5;
    this.a.done = true; car.squash = 0.6; car.hatV += big ? 600 : 260;
    if (this.wash) {
      const had = car.mud.length > 1; car.mud = [];
      for (let i = 0; i < (big ? 46 : 14); i++) addP({ kind: 'bubble', x: CARX + rand(-110, 110), y: cy - rand(0, 160) * s, vx: rand(-220, 90) - 60, vy: rand(-190, -20), size: rand(8, big ? 30 : 16), life: rand(0.8, 1.9) });
      for (let i = 0; i < 6; i++) Story.later(i * 0.07, () => Snd.bubble(), this);
      comic(had ? 'TERTEMİZ!' : 'KÖPÜK!', big ? 640 : CARX + 90, big ? 250 : cy - 170 * s, '#6fe3ff', big ? 84 : 56); if (big) Drive.react('wash');
    } else if (big) {
      transformCar(); Snd.magic(); poof(CARX, cy - 90 * s, 2); confetti(40, 0, 700); comic('HER ŞEY DEĞİŞTİ!', 640, 250, '#ff6fb5', 80); Drive.react('gate');
    } else { randomOther(car, pick(['color', 'pattern', 'wheels', 'hat', 'face'])); Snd.poof(); poof(CARX, cy - 90 * s, 0.7); comic('PUF!', CARX + 110, cy - 170 * s, '#c77dff', 54); }
    if (k === 1) { Snd.tada(); Drive.addStar(CARX, cy - 100, 3); for (let i = 0; i < 5; i++) Story.later(0.15 + i * 0.22, firework, this); }
    return true;
  },
  // ilk iki seviyede, kaçırınca ya da çocuk duraksayınca oklar: nişan ve aralıkta doğru yöndeki, bakma oyunlarında ikisi de
  hint(cx) {
    const st = this.cur; if (!st || this.lvl > 1 || this.G.fam === 'wait' || st.x - cx > 980 || !(this.miss || Math.min(st.t, Story.idle.lane) > ODAK.hint)) return;
    const d = st.lane - Drive.lane;
    if (this.G.fam === 'look') { if (Story.idle.lane > st.t) Drive.upBtn.pulse = Drive.dnBtn.pulse = true; } else if (d) (d < 0 ? Drive.upBtn : Drive.dnBtn).pulse = true;
  },
  // dokunulan şeyin şeridine geçilir; birikintiye, kabuğa dokununca onlar titrer, aradaki yıldız göz kırpar
  aim() {
    const T = (o, dy, extra) => { const x = Drive.sx(o); if (!o.done && x > CARX + 60 && x < W + 30) Story.target(Object.assign({ x, y: LANES[o.lane] + (o.dy || 0) + dy, r: 64, mod: this }, extra)); };
    if (this.cardT > 0.5) for (const i of [-1.5, -0.5, 0.5, 1.5]) Story.target({ x: ODAK.card.x + i * 95, y: ODAK.card.y, r: 68, mod: this, still: true, f: () => { this.film = true; this.demo = Math.min(this.demo, ODAK.card.demo); this.tap = 1; Snd.bubble(); } }); // karta dokun: film bir kez daha
    if (this.hot) { const o = this.hot, x = Drive.sx(o); for (const [dy, r] of [[-225, 90], [-150, 62]]) Story.target({ x, y: LANES[1] + o.dy + dy, r, mod: this, f: p => { o.dy -= 34; Snd.whee(); sparkle(p.x, p.y, 0.6, 8); } }); } // sıcak hava balonu hoplar
    if (this.game === 'ceee') { const st = this.cur; if (st) T(st.o, -60, { r: 84, f: () => Drive.doHonk() }); return; }
    if (this.game === 'kutu') { for (const o of this.boxes) if (!o.open) T(o, -50, { lane: o.lane }); return; }
    if (this.game === 'renk' && this.cur) for (const [q, r] of [[ODAK.renk.host, 62], [ODAK.renk.ask, 76]]) Story.target({ x: q.x, y: q.y, r, mod: this, f: () => this.askAgain() });
    for (const st of this.steps) if (st.ok === undefined) {
      if (st.peels) { T(st.o, -30, { lane: st.lane }); for (const o of st.peels) T(o, -14, { f: () => { o.wob = 1; st.o.tw = 1; Snd.tone(380, 0.15, { type: 'sine', vol: 0.12, slide: 260 }); } }); }
      else if (this.game === 'balon') T(st.o, -62, { lane: st.lane });
      else if (this.game === 'rampa') { const x = Drive.sx(st.o) + 45; if (x > CARX + 60 && x < W + 30) Story.target({ x, y: LANES[st.lane] - 28, r: 68, lane: st.lane, mod: this }); }
      else for (const o of st.o) T(o, this.game === 'renk' ? -52 : -34, { lane: o.lane });
    }
  },
  input(kind) { if (this.a && this.game === 'ceee' && !Drive.repeat) this.G.shy(this); },
  honk() {
    if (!this.a || this.a.done || this.game !== 'ceee') return false;
    honk(car, CARX, Drive.carY(), Drive.carS()); this.G.honk(this); return true;
  },
  mood(i, r) { return this.ride && this.ride.r === r ? 'yay' : this.glad > 0 && r.giggleT <= 0 ? 'yay' : null; },

  // ---- çizim
  drawObj(o, sx, t) {
    const y = LANES[o.lane] + (o.dy || 0), ls = laneScale(y);
    if (o.done && o.k !== 'box') return;
    if (o.k === 'star') { if (!o.T || o.past) return; ell(sx, y, 16, 4, 0, 'rgba(0,0,0,0.18)'); const k = 1 + (o.tw = Math.max(0, (o.tw || 0) - 0.02)) * Math.abs(Math.sin(t * 16)) * 0.6; drawStar3d(sx, y - (this.game === 'muz' ? 14 : 34) - o.h + Math.sin(t * 4 + o.x) * 3, 26 * k, t + o.x * 0.01); return; } // muzda yıldız komşu kabuğa değmesin
    ctx.translate(sx, y); ctx.scale(ls, ls); ctx.lineWidth = 4; ctx.strokeStyle = OUT;
    if (o.k !== 'beast') ell(0, 0, 50, 10, 0, 'rgba(0,0,0,0.2)');
    if (o.k === 'bunch') { if (o.up) ctx.translate(Math.sin(o.up * 9) * 14, -o.up * o.up * 420); ctx.scale(1.15, 1.15); drawBunch(o.cols, t + o.t); }
    else if (o.k === 'paint') { const p = o.puff === undefined ? 1 : clamp(o.puff / 0.5, 0, 1), s = 1 + 0.35 * Math.sin(p * Math.PI) * (1 - p) * 2; ctx.translate(o.sh || 0, 0); ctx.scale(s, s); drawPaintBalloon(COLORS[o.ci][0], t + o.t); }
    else if (o.k === 'box') this.drawHide(o, t);
    else if (o.k === 'beast') this.drawBeast(o, t);
  },
  // kutu ve içindeki Fındık
  drawHide(o, t) {
    const q = this.tur, his = q && this.boxes[q.at] === o, u = q ? (q.T - q.in) / ODAK.kutu.hide : 1;
    let lid = 0, cat = null;
    if (o.open) { const k = clamp(o.open / 0.22, 0, 1); lid = null; if (his) cat = o.peek ? [2, lerp(40, -34, k), 0.95, { arms: 'wave', mouth: 'tongue' }] : [6, -40 - 170 * Math.sin(clamp(o.open / 1.1, 0, 1) * Math.PI), 1.25, { arms: 'cheer', mouth: 'happy', legs: 'hang' }]; }
    else if (his && !q.put && u > 0 && u < 1) {
      lid = u < 0.86 ? null : 0;
      if (u < 0.47) { const v = u / 0.47; cat = [lerp(190, 0, v), lerp(-60, -30, v) - Math.sin(v * Math.PI) * 170, 1, { arms: 'cheer', mouth: 'happy', legs: 'tuck', roll: v * TAU }]; }
      else cat = [0, u < 0.76 ? -34 : lerp(-34, 40, (u - 0.76) / 0.1), 1, { arms: 'wave', mouth: 'happy' }];
    }
    const jump = cat && (cat[3].roll || (o.open && !o.peek));
    ctx.scale(1 + o.sq * 0.14, 1 - o.sq * 0.18);
    if (cat && !jump) { ctx.save(); ctx.beginPath(); ctx.rect(-160, -400, 320, 321); ctx.rect(-44, -80, 88, 66); ctx.clip(); drawRaccoon(...cat.slice(0, 3), t, cat[3]); ctx.restore(); } // yanından, altından taşmasın
    if (jump && o.open) ink(`M0 -60 q-16 ${cat[1] / 5} 0 ${cat[1] / 3} t0 ${cat[1] / 3} t0 ${cat[1] / 3}`, null, '#8f9cbd', 7); // yaylı kutu
    drawBox(lid, o.a);
    if (jump) drawRaccoon(...cat.slice(0, 3), t, cat[3]);
  },
  drawBeast(o, t) {
    const st = this.steps.find(s => s.o === o), won = st && st.ok, u = clamp(o.T / 0.7, 0, 1), k = o.bush ? 0.95 : 1.05, F = FRIENDS[o.kind];
    ell(0, 0, 70, 12, 0, 'rgba(0,0,0,0.2)');
    ctx.save(); ctx.translate(0, (o.bush ? -58 * (o.up - 0.3) + 4 : 0) - (won ? Math.sin(u * Math.PI) * 190 : o.bush ? 0 : Math.abs(Math.sin(t * 5)) * 10));
    if (won) { ctx.translate(0, F.stand * k * 0.5); ctx.rotate(u * TAU); ctx.translate(0, -F.stand * k * 0.5); }
    ctx.scale(k, k); drawFriend(o.kind, t + o.t, o.look = o.look || newLook(), won ? 'wave' : st && st.ok === false ? 'giggle' : o.up > 0.6 ? 'wave' : 'idle', 'idle', 4, true); ctx.restore();
    if (o.bush) { if (st && !st.out && o.x - Drive.dist < W) emoji('🤫', 0, -158 + Math.sin(t * 4) * 5, 62); ctx.scale(1.25 * (1 + o.sq * 0.16), 1.12 * (1 - o.sq * 0.2)); drawBush(Math.sin(t * 34) * Math.abs(o.sq) * 5, 0, t); }
  },
  // en üstteki arkadaşın başı (baloncuk, kabuk)
  headAt(r) { const q = Drive.riderPts().find(p => p.r === r); return q && { x: q.x, y: q.y + FRIENDS[r.kind].top * RS * Drive.carS(), h: -FRIENDS[r.kind].top * RS * Drive.carS() }; },
  drawFront(t) {
    if (!this.a) return;
    const d = this.dino, b = this.ride, p = this.peel, g = this.gate;
    if (d) this.drawDino(d, t);
    if (b && b.r) { const q = b.at = this.headAt(b.r); if (q) { const r = q.h * 0.72 + 14, w = Math.sin(t * 13) * 2; ctx.lineWidth = 4; ctx.strokeStyle = '#8a5a2c'; ell(q.x, q.y + q.h * 0.45, r + w, r - w, 0, 'rgba(190,140,90,0.3)', true); ell(q.x - r * 0.4, q.y + q.h * 0.45 - r * 0.45, r * 0.2, r * 0.12, -0.6, '#ffffffcc'); } }
    if (p) {
      const r = Drive.tower[Drive.tower.length - 1], q = r && this.headAt(r), u = easeOut(clamp(p.T / 0.4, 0, 1)), off = clamp((p.T - 1.6) / 0.3, 0, 1);
      if (q) { ctx.save(); ctx.translate(lerp(p.x, q.x, u) - off * 90, lerp(p.y, q.y + 6, u) - Math.sin(u * Math.PI) * 130 + off * 60); ctx.rotate(u * TAU * 2 - off * 2 + Math.sin(t * 9) * 0.1); ctx.scale(0.95, 0.95); drawPeel(); ctx.restore(); }
    }
    if (g && Drive.sx(g) < W + 200) this.drawGateLamps(Drive.sx(g), t);
    if (this.hot && this.huh > 0) { const o = this.hot, x = Drive.sx(o), y = LANES[1] + o.dy; text('?', x + 44, y - 190, 56, '#fff', { stroke: OUT, lw: 9 }); }
    if (this.game === 'renk') this.drawHostAsks(t);
  },
  // oyuncak dinozor: gösteride yanda yürüyüp basar, kaçırılan rampadan kendisi uçar
  drawDino(d, t) {
    const s = laneScale(d.y) * 0.95;
    if (d.k === 'jump') {
      const x = CARX - 110 + d.T * 820, v = clamp(d.T / 0.75, 0, 1); if (x > W + 100) return;
      ctx.save(); ctx.translate(x, d.y - 40 - Math.sin(v * Math.PI) * 170); ctx.rotate(v * TAU); drawToy('dino', 0, 30, s, t); ctx.restore(); return;
    }
    const x = d.x - Drive.dist, u = clamp(d.T / 0.5, 0, 1); if (x > W + 100 || x < -120) return;
    ctx.save(); ctx.translate(x, d.y - (d.k === 'walk' ? Math.abs(Math.sin(t * 9)) * 9 : Math.sin(u * Math.PI) * 46)); ctx.scale(-1, 1);
    if (d.k === 'walk') ctx.rotate(Math.sin(t * 9) * 0.1); else if (d.mud) ctx.scale(1 + 0.2 * u, 1 - 0.25 * u); else ctx.rotate(-u * TAU * 0.78);
    drawToy('dino', 0, 0, s, t, d.k === 'walk' ? 0 : 1 - u);
    if (d.k === 'fell' && d.mud) for (const [a, c, r] of [[-14, -50, 8], [12, -30, 11], [2, -78, 7]]) circ(a * s, c * s, r * s, '#7a4a1e');
    ctx.restore();
  },
  // ev sahibine ya da düşünce balonuna dokununca renk yeniden görünür; sözü de, balona varmadan bitecekse yinelenir (sıradaki rengin adını geciktirmesin)
  askAgain() {
    const st = this.cur, w = COLORS[st.want][1] + '!'; this.nod = 1;
    if (st.told > st.shutAt - ODAK.renk.peek) { if (st.told > st.shutAt) this.bub = 0; st.told = st.shutAt - ODAK.renk.peek; }
    if (!Drive.voice.busy() && Voice.est(w) < (st.x - Drive.dist - CARX) / this.v) Drive.voice.say(w, 2, { ttl: 0.2, who: Story.host }); else Snd.bubble();
  },
  // ev sahibi rengi düşünür; ikinci seviyeden sonra balonu sözden az sonra kapanır: çocuk rengi aklında tutar
  mind(st) { return this.lvl > 1 && st.told > st.shutAt ? 1 - smooth((st.told - st.shutAt) / 0.25) : 1; },
  drawHostAsks(t) {
    const st = this.cur; if (!st) return;
    const k = Math.min(easeOut(this.cardT), 1), b = easeOut(this.bub) * this.mind(st), { host: h, ask: q } = ODAK.renk, y = q.y + Math.sin(t * 3) * 4;
    ctx.save(); ctx.translate(h.x, h.y - Math.sin(this.nod * Math.PI) * 18); ctx.scale(k, k); drawFriendHead(Story.host, 0, 0, 44, t, this.glad > 0 ? 'yay' : 'wave', '#fff3bf'); ctx.restore();
    if (b < 0.03) return;
    ctx.save(); ctx.translate(q.x, y); ctx.scale(b, b); drawThought(0, 0, 58); ctx.translate(0, -2); ctx.scale(1.25, 1.2); drawBalloon(0, 0, COLORS[st.want][0], 4); ctx.restore();
  },
  // karttaki i. ışığın yeri
  lampAt(i) { const C = ODAK.card, gap = this.n > 3 ? 46 : 50; return { x: C.x + C.w / 2 - 66 - (this.n - 1 - i) * gap - 22, y: C.y + 6 }; },
  bulb(x, y, r, on, i, t) {
    if (on) glow(x, y, r * 2.1, LAMP_COL[i] + 'cc');
    box(x - r * 0.42, y - r * 1.42, r * 0.84, r * 0.6, 3, '#868e96', OUT, 3);
    ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(x, y, r * (on ? 1 + Math.sin(t * 6 + i) * 0.04 : 0.94), on ? fade(y - r, y + r * 0.6, shade(LAMP_COL[i], 0.55), LAMP_COL[i]) : '#c9d1e0', true);
    ell(x - r * 0.35, y - r * 0.38, r * 0.26, r * 0.16, -0.6, '#ffffffcc');
  },
  drawGateLamps(sx, t) {
    const n = this.n, top = ROAD_TOP + 2;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i + 0.5) / n * Math.PI, x = this.wash ? sx + 40 + (i - (n - 1) / 2) * 52 : sx + 43 + Math.cos(a) * 96, y = this.wash ? top - 186 + Math.abs(i - (n - 1) / 2) * 18 : top - 210 + Math.sin(a) * 96;
      this.bulb(x, y, 17, i < this.lit, i, t);
    }
  },
  // hedef kartı: solda küçük film, ortada ışıklar, sağda kapı
  drawHud(t) {
    if (!this.a || this.cardT <= 0) return;
    const C = ODAK.card, k = easeOut(this.cardT), L = C.demo, first = !this.steps.length || this.steps[0].ok === undefined;
    const play = this.demo < (first || this.miss || this.film ? L * 2 : 0), u = play ? (this.demo / L) % 1 : 0.45, pw = this.n > 3 ? 112 : 142;
    ctx.save(); ctx.translate(0, (1 - k) * -200 + Math.sin(this.tap * Math.PI) * 9);
    box(C.x - C.w / 2, C.y - C.h / 2, C.w, C.h, 24, '#fffcef', OUT, 5);
    // film
    ctx.save(); ctx.translate(C.x - C.w / 2 + 9 + pw / 2, C.y); ctx.beginPath(); rr(-pw / 2, -39, pw, 78, 16); ctx.clip();
    ctx.fillStyle = '#9aa3bb'; ctx.fillRect(-90, -50, 180, 100); ctx.setLineDash([14, 12]); ctx.lineDashOffset = play ? this.demo * 90 : 0; ctx.lineWidth = 3; ctx.strokeStyle = '#ffffffaa';
    for (const y of this.G.fam === 'gap' ? [-13, 15] : [2]) { ctx.beginPath(); ctx.moveTo(-90, y); ctx.lineTo(90, y); ctx.stroke(); } ctx.setLineDash([]); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.lineJoin = ctx.lineCap = 'round';
    const hit = clamp((u - 0.7) / 0.3, 0, 1), wait = this.G.fam === 'wait', gap = this.G.fam === 'gap', ty = gap ? 2 : 18, y = wait ? 16 : lerp(gap ? 26 : -12, ty, smooth((u - 0.12) / 0.3)), mc = { ...car, hatLift: 0, honkT: wait && hit ? 0.3 : 0, squash: 0, mud: [] };
    ctx.save(); this.G.pic(u, t, ty, hit); ctx.restore();
    const jump = this.game === 'rampa' && u > 0.72 ? Math.sin(hit * Math.PI) : 0;
    ctx.save(); drawCar(mc, -pw / 2 + 42, y + 14 - jump * 30, fitCar(mc, 0.27, 50), { t, noHat: true, rot: jump ? -hit * TAU : 0 }); ctx.restore();
    if (this.G.over) this.G.over(u, hit);
    ctx.restore(); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.beginPath(); rr(C.x - C.w / 2 + 9, C.y - 39, pw, 78, 16); ctx.stroke();
    // ışıkların asılı olduğu tel, ışıklar, kapı
    const a = this.lampAt(0), z = this.lampAt(this.n - 1), gx = C.x + C.w / 2 - 36;
    ink(`M${a.x - 28} ${a.y - 30} Q${(a.x + z.x) / 2} ${a.y - 20} ${gx - 20} ${a.y - 30}`, null, OUT, 3);
    for (let i = 0; i < this.n; i++) { const q = this.lampAt(i); this.bulb(q.x, q.y, 22, this.glow[i], i, t); }
    if (this.wash) emoji('🫧', gx, C.y + 2, 44);
    else { ctx.lineCap = 'butt'; ctx.lineWidth = 7; ['#ff4747', '#ffd23f', '#4cc95a', '#3d8bff'].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(gx - 26 + i * 6.5, C.y + 34); ctx.lineTo(gx - 26 + i * 6.5, C.y - 4); ctx.arc(gx, C.y - 4, 26 - i * 6.5, Math.PI, TAU); ctx.lineTo(gx + 26 - i * 6.5, C.y + 34); ctx.stroke(); }); }
    ctx.restore();
  },
};

// ---------------- Yapış: son düzlükte arabanın önünde yuvarlanan yapışkan top
/* Top yolda arabayı bekler ve burnuna yapışır. Neye değerse ona yapışır, büyür; dokununca ve kornayla üstündekiler sırayla öter, 🚀 onu tekmeler.
   Bazı yarışlarda araba da yapışır, topla birlikte bir tur döner. Bitişte kendi başına yuvarlanır, PAT! ve herkes saçılır; partiye küçücük gelir.
   Story'nin bir modülüdür: hata olursa yalnız o gider, yoldaki şeyler değince patlar. */
/* Yarıçaplar ve yerler (px), süreler (sn) tek tabloda. "Tokluk": çocuğun yapıştırdığı şey act, kendiliğinden gelen pas, yıldız onların yarısı kadar
   doyurur; full'de top r1 olur. Canının istediğinden (çileği, mısırı…) big tane yerse geğirip devR olur. Eski bir tablette ağır gelirse max ve devR küçültülür (ör. 8 ve 130), başka yere dokunulmaz */
const YAP = {
  max: 10, r0: 36, r1: 118, devR: 150, // üstünde en çok kaç şey; ilk, dolu ve dev boyu
  full: 13, act: 1.5, pas: 0.75, want: 2, own: 1.2, // want: istediği şey kaç kat doyurur · own: son dokunuştan bu kadar sonrasına dek gelen şey çocuğundur
  grab: 34, late: 60, pull: 15, damp: 2.4, // toplama payı, istediği şeyin ucunda bu kadar geç kalınabilir · tekmelenen topu geri çeken sakız
  // tekme far kadar uzağa atar; çocuk önünü görsün diye büyük topu daha az, again sn içinde yinelenirse short katı
  kickV: 2050, far: 340, see: 380, again: 2, short: 0.55,
  // yolu, topun beklediği yerden: ilk sırada her şeritte bir şey; sonra bir şeritte istediğinden üç tane, şerit değiştirecek kadar boşluk (2 sn),
  // başka şeritte üç tane daha ve ucunda konuk; en sonda kaçınılmaz çamur ya da boya, sosu gibi. home: bitiş ondan ne kadar sonra
  row: 300, runs: [900, 2300], gap: 240, guest: 720, sauce: 3260, home: 480, cap: 440, big: 4,
  // arabanın döndüğü yarış. calm: dönüşten bu kadar önce tekme biter (sakızı toplanmadan dönerse top bir karede sıçrardı)
  // x, last: çamur sırasından bu kadar sonra döner, dönemezse vazgeçer
  turn: { x: 450, last: 570, len: 460, home: 1450, after: 410, calm: 360 },
  choir: 0.2, hit: 0.95, play: 1.1, rest: 0.6, wait: 5, // koronun arası · bitişte çarpma anı, her yeni dokunuşun kattığı süre, en çok
};
const YAP_SKIN = { // manzaraya göre [açığı, rengi, koyusu]: sakız, karamel, ay, kartopu
  gunduz: ['#ffb3dc', '#ff6fb8', '#d63d8e'],
  aksam: ['#ffd9a0', '#f59a3c', '#b8601a'],
  gece: ['#fffbd0', '#ffe26a', '#d49b2a'],
  kar: ['#ffffff', '#d5ecff', '#8fb8e0'],
};
const YAP_ENDS = {
  pat: { word: 'PAT!', say: 'Pat!' }, // sakız gibi patlar
  labut: { word: 'STRAYK!', say: 'Hah ha!' }, // altı labut
  gol: { word: 'GOOOL!', say: 'Gol!' }, // kale
};
const YAP_GUESTS = [...Object.keys(CAVE_PALS).map(k => 'pal ' + k), 'toy dino', 'toy train']; // yoldaki parlak konuk
const YAP_BURPS = [ // dev olurken, her seferinde başka: [yazı, ses]
  ['BÖÖRP!', () => Snd.fart(0, 0.7)],
  ['GAAARK!', () => { Snd.fart(0, 0.5); Snd.fart(0.22, 0.9); }],
  ['HIK! HIK!', () => { for (const delay of [0, 0.18, 0.36]) Snd.tone(340, 0.12, { type: 'triangle', vol: 0.22, slide: 760, delay }); }],
];
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28]; // hangi sırayla çalınırsa çalınsın yakışan notalar

/* Topa yapışabilen her şey { k: cinsi, i: hangisi }. draw(i, t): ayağı (0, 0)'da · box: çizimin kapladığı yer [sol, yukarı, en, boy] ·
   z: kaç kat keskin · snd(i): sesi · any(): yola rastgele biri */
const THINGS = {
  hat: { box: [62, 86, 124, 122], draw: (i, t) => drawHat(i, t), snd: () => Snd.hop(), any: () => pick(MAGIC_HATS) },
  top: { box: [37, 75, 74, 80], draw: (i, t) => drawTopping(i, 0, -30, 32, t), snd: i => TASTE[i].sound(), any: () => pick(Object.keys(TOPS)) },
  wheel: { box: [42, 72, 84, 82], draw: i => drawWheel(i, 0, -30, 30, 0.3, true), snd: () => Snd.boing(), any: () => randi(2, 6) },
  animal: { box: [68, 88, 120, 92], draw(i, t) { ctx.scale(0.52, 0.52); drawFriend(i, t, newLook(), 'yay', 'idle', 6, true, { hat: 0 }); },
    snd: i => animalSound(i), any: () => pick(ANIMALS) },
  star: { box: [29, 48, 57, 55], draw: () => drawStar3d(0, -20, 24, 0, false), snd: () => Snd.ding() },
  gift: { box: [33, 75, 66, 74], draw(i) { ctx.scale(0.62, 0.62); drawGift(0, i); }, snd: () => Snd.magic() },
  pal: { box: [115, 118, 200, 142], z: 3, draw: (i, t) => drawPal(i, 0, 0, i === 'salyangoz' ? 0.45 : 0.62, t), snd: i => CAVE_PALS[i].snd() },
  toy: { box: [38, 84, 82, 92], z: 3, draw: (i, t) => drawToy(i, 0, 0, 0.7, t), snd: i => Snd.horn(i === 'dino' ? 10 : 9) },
  balloon: { snd: () => Snd.squeak() }, // ipi hep yukarı bakar: drawThing
};
const thingSound = q => THINGS[q.k].snd(q.i);
// her şey bir kez küçük bir tuvale çizilir, sonra yalnızca basılır: dönen on şey karede on resim eder (yarış başında boşalır)
const thingArt = new Map();
function thingPic(q) {
  const { box: [x, y, w, h], z = 2, draw } = THINGS[q.k], key = q.k + q.i, main = ctx;
  let c = thingArt.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = w * z; c.height = h * z; thingArt.set(key, c);
    ctx = c.getContext('2d'); ctx.scale(z, z); ctx.translate(x, y); ctx.lineJoin = ctx.lineCap = 'round';
    try { draw(q.i, 0.4); } finally { ctx = main; }
  }
  return c;
}
// rot: ctx'in o anki dönüşü (balon dik dursun)
function drawThing(q, t, rot = 0) {
  if (q.k !== 'balloon') { const [x, y, w, h] = THINGS[q.k].box; ctx.drawImage(thingPic(q), -x, -y, w, h); return; }
  const x = Math.sin(t * 3 + (q.n || 0)) * 8 - 14;
  ctx.save(); ctx.rotate(-rot); ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -26, x, -44); ctx.stroke();
  drawBalloon(x, -76, q.i); ctx.restore();
}

// yüzü, 50 yarıçaplı topa göre. Süsün tadı yüzüne vurur: eye(d) gözleri (d: -1 sol, 1 sağ), mouth(t) ağzı, big gözlerinin boyu;
// yazılmayan her zamanki gibi
const YAP_FACE = {
  yay: { big: 1.15 },
  burp: { mouth: t => circ(0, 20, 9 + Math.sin(t * 30) * 2, '#7a1030', true) },
  cilek: { eye(d) { heartPath(d * 17, -8, 12); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.stroke(); } },
  limon: {
    eye: d => ink(d < 0 ? 'M-26 -12 l12 8 l-12 8' : 'M26 -12 l-12 8 l12 8', null, OUT, 5),
    mouth: () => ink('M-9 18 q4 -8 9 0 t9 0', null, OUT, 5),
  },
  corap: { mouth(t) { // üstünden kokular
    ink('M-10 20 q5 -7 10 0 t10 0', null, OUT, 5);
    for (let i = 0; i < 3; i++) squiggle(-24 + i * 24, -52, Math.sin(t * 6 + i) * 6, '#7ec13c', 6, 0);
  } },
  sakiz: { mouth(t) { const k = 1 + Math.sin(t * 9) * 0.12; ell(0, 22, 17 * k, 16 * k, 0, '#ff9ed8', true); ell(-5, 16, 4, 3, -0.5, '#fff'); } },
  biber: {
    big: 1.3,
    mouth(t) { // ağzından alev
      const k = 1 + Math.sin(t * 40) * 0.12;
      ink('M-9 14 Q0 8 9 14 L9 24 Q0 30 -9 24Z', '#7a1030', OUT, 4);
      ctx.save(); ctx.translate(6, 18); ctx.scale(k, k);
      ink('M0 0 C24 -22 56 -24 88 -10 Q72 -2 82 8 Q60 10 64 22 C36 22 16 14 0 0Z', '#ff6a1f', OUT, 4);
      ink('M4 1 C24 -10 42 -10 58 -4 Q48 3 52 9 C32 12 18 8 4 1Z', '#ffe14d', null); ctx.restore();
    },
  },
};
/* Yapış'ın kendisi; (x, y) ortası, yüzü hep dik durur. o: { cols: [açığı, rengi, koyusu], a: dönüşü, sq: basıklığı, face,
   look: gözleri ne yana (-1..1), hat: başındaki şapka, drop: 0..1 şapka başına inerken, edge(a): kenarının biçimi } */
function drawYapis(x, y, r, t, o) {
  const { cols, a = 0, sq = 0, look = 1, hat = 0, drop = 1, edge = () => 1 } = o, f = YAP_FACE[o.face] || {}, shut = !o.face && blinkAt(t, 1), big = f.big || 1;
  ctx.save(); ctx.translate(x, y + r); ctx.scale(1 + sq * 0.16, 1 - sq * 0.16); ctx.translate(0, -r); ctx.lineJoin = ctx.lineCap = 'round';
  ctx.save(); ctx.rotate(a); ctx.beginPath();
  for (let i = 0; i < 40; i++) { const b = i / 40 * TAU, k = r * edge(b); ctx.lineTo(Math.cos(b) * k, Math.sin(b) * k); }
  ctx.closePath(); ctx.restore();
  ctx.fillStyle = fade(-r, r, ...cols); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.save(); ctx.rotate(a); ctx.lineWidth = r * 0.09; ctx.strokeStyle = '#ffffff66'; // sakızın kıvrımları: döndüğü görülsün
  for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); ctx.beginPath(); ctx.arc(r * 0.3, 0, r * 0.45, -0.9, 0.9); ctx.stroke(); }
  ctx.restore();
  ell(-r * 0.42, -r * 0.55, r * 0.24, r * 0.12, -0.6, '#ffffffaa');
  ctx.save(); ctx.scale(r / 50, r / 50); ctx.lineWidth = 4; ctx.strokeStyle = OUT;
  for (const d of [-1, 1]) {
    if (shut) ink(d < 0 ? 'M-26 -6 q9 7 18 0' : 'M8 -6 q9 7 18 0');
    else if (f.eye) f.eye(d);
    else { ell(d * 17, -8, 12 * big, 14 * big, 0, '#fff', true); circ(d * 17 + look * 5, -7, 6, OUT); circ(d * 17 + look * 5 - 2, -10, 2.2, '#fff'); }
    circ(d * 30, 8, 5, '#ff3b7a55');
  }
  if (f.mouth) f.mouth(t); else ink('M-14 12 Q0 16 14 12 Q12 32 0 32 Q-12 32 -14 12Z', '#a81f52');
  ctx.restore();
  if (hat) {
    const s = (0.42 + r / 110) * (1 + Math.sin(drop * Math.PI) * 0.35);
    ctx.translate(0, -r * 0.88 - (1 - drop) * 40); ctx.rotate(Math.sin(t * 5) * 0.06); ctx.scale(s, s); drawThing({ k: 'hat', i: hat }, t);
  }
  ctx.restore();
}

// madalyadaki yüzler (Orkestra): kendisi ve konuğu
function yapFace(r, t) { const q = Yapis.pty; drawYapis(0, r * 0.06, r * 0.86, t, { cols: q ? q.cols : YAP_SKIN.gunduz, face: 'yay' }); }
function guestFace(r, t) { const q = Yapis.pty; if (q && q.guest) { ctx.translate(0, r * 0.8); ctx.scale(r / 44, r / 44); drawThing(q.guest, t); } }

const Yapis = {
  on: false, dead: false, left: null, pty: null, // left: partiye gelen hâli (üstündekiler, şapkası, rengi, konuğu)
  // yarış başlarken seçilenler. turn: araba da topla döner (kısa süren hırsızlı yarışlarda) · end: sondaki oyun · guest: yoldaki konuk ·
  // want: canının istediği süs · f: denetimin dayattıkları
  deal(race, f) {
    const fresh = {
      turn: () => race > 3 && Story.ep === 'A',
      end: () => ['pat', 'pat', 'labut', 'gol'][race - 1] || Macera.deal('son', Object.keys(YAP_ENDS)),
      guest: () => (race < 4 ? '' : Macera.deal('konuk', YAP_GUESTS)),
      want: () => '',
    }, ball = {};
    for (const k in fresh) ball[k] = f[k] !== undefined ? f[k] : fresh[k]();
    const [k, i] = ball.guest.split(' ');
    return Object.assign(ball, { guest: k ? { k, i } : null });
  },
  start({ turn, end, guest, want }) {
    this.stop(); thingArt.clear();
    Object.assign(this, { on: true, mode: 'far', by: LANES[1], turn, end, treat: guest, want, left: null });
  },
  // yolunu döşer. İstediği hiçbir şey arabanın şimdiki şeridinde değildir: orada, bakmadan giden çocuk için başka şeyler vardır
  lay(a, x) {
    const l0 = Drive.lane, rest = shuffle([0, 1, 2].filter(l => l !== l0)), odd = shuffle(['hat', 'wheel', 'animal', 'hat', 'wheel', 'hat', 'wheel', 'animal', 'hat']);
    const thing = (dx, lane, it, extra) => Story.add('thing', x + dx, lane, Object.assign({ it }, extra)), other = () => { const k = odd.pop(); return { k, i: THINGS[k].any() }; };
    const tops = Object.keys(TOPS).filter(k => !Story.cake.tops.includes(k)); // canı pastadakinden başka bir şey ister
    Object.assign(this, { mode: 'wait', x, lane: l0, by: LANES[l0], want: this.want || Macera.deal('istek', tops) });
    for (const lane of [0, 1, 2]) thing(YAP.row + lane * 40, lane, other());
    YAP.runs.forEach((dx, r) => { for (let i = 0; i < 3; i++) { thing(dx + i * YAP.gap, rest[r], { k: 'top', i: this.want }, { wish: true }); thing(dx + 40 + i * YAP.gap, l0, other()); } });
    if (this.treat) thing(YAP.runs[1] + YAP.guest, rest[1], this.treat, { guest: true });
    const mud = Math.random() < 0.5 && Story.race > 1, ci = pick(BRIGHT); // ilk yarışta çamurdan kaçılan bir oyun oynandı: sosu boya
    this.sauce = x + YAP.sauce;
    for (const lane of [0, 1, 2]) Story.add(mud ? 'mud' : 'paint', this.sauce, lane, { rowId: 'mud', ci });
  },
  stop() {
    if (this.mode === 'roll') Story.capV = 0; // yarıda kalırsa 🚀 yine hızlandırsın
    Object.assign(this, {
      on: false, mode: '', t: 0, x: 0, lane: 1, by: 0, late: 0, pics: 0, sauce: Infinity, // mode: far sırası gelmedi · wait yolda bekliyor · roll arabanın önünde · end bitişte
      r: YAP.r0, a: 0, off: 0, ov: 0, z: 0, vz: 0, sq: 0, // off: tekmeyle ne kadar önde · z: yerden yüksekliği
      want: '', ate: 0, asked: false, askT: 0, wheel: 0, // canının istediği, kaç tane yedi, düşünce balonunun hoplaması, dev olunca attığı takla
      load: [], n: 0, things: 0, w: 0, dev: false, tint: null, hat: 0, drop: 1, guest: null, // üstündekiler, hepsi kaç tane, yıldız dışı, tokluk
      face: '', faceT: 0, burpT: 0, shape: '', shapeT: 0, step: 0, zipT: 0, // tekerleğin verdiği biçim · yuvarlak lastikle zıp zıp
      rollT: 0, hop: 0, kickAt: -9, tapT: 0, ownT: 0, noteT: 0, choir: [], choirT: 0, choirI: 0, choirAt: -9,
      turn: false, turnT: 0, turn0: 0, // araba topla dönerken
      end: '', T: 0, fx: 0, px: 0, p: 0, burst: false, fly: [], hopI: 0, keep: 0, // bitiş: süresi, topun ve labutların yeri, gücü, uçuşanlar
    });
  },
  get full() { return this.w / YAP.full; }, // 1: dolu
  get rolling() { return this.on && this.mode === 'roll'; },
  get tied() { return this.turnT > 0 || (this.turn && Drive.dist + CARX > this.sauce + YAP.turn.x - YAP.turn.calm); }, // araba yapışacak: top burnunda kalır
  get landing() { return this.on && this.mode === 'end' && this.burst; }, // patladı: saçılanlara dokunulur, 📯 yine görünür
  cols() { const c = YAP_SKIN[Drive.theme]; return this.tint ? [c[0], this.tint, c[2]] : c; },
  bx() { return CARX + 104 * Drive.carS() / 0.62 + this.r * 0.86 + this.off; },
  cy() { return this.by - this.r * this.low() - this.z - this.lift(); },

  // ---- biçimi: a, topun kendi açısı. Kare tekerlek onu köşeli, çiçek tekerlek yapraklı yapar
  edge(a) {
    const m = Math.min(1, this.shapeT * 2.5), k = 1 + Math.sin(a * 5) * 0.02 + Math.sin(a * 3 + 1) * 0.02;
    if (m <= 0) return k;
    return lerp(k, this.shape === 'kare' ? Math.min(1.17, 0.87 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))) : 1 + 0.13 * Math.cos(a * 5), m);
  },
  // en alttaki noktası: köşeli top köşesine basınca yükselir
  low() {
    if (this.shapeT <= 0) return 1;
    let m = 0;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; m = Math.max(m, this.edge(a) * Math.sin(a + this.a)); }
    return m;
  },
  // altına gelen şey de, altından geçen araba da topu biraz kaldırır
  lift() {
    let m = 0;
    for (const q of this.load) m = Math.max(m, Math.max(0, Math.sin(this.a + q.a)) ** 8);
    return m * 9 + (this.turnT ? Math.max(0, -Math.sin(TAU * this.turnT)) ** 3 * 34 : 0);
  },

  // ---- yolda
  mood() { return this.turnT ? 'yay' : null; },
  update(dt) {
    this.t += dt; this.sq *= Math.pow(0.004, dt);
    for (const k of ['faceT', 'burpT', 'ownT', 'shapeT', 'zipT']) this[k] = Math.max(0, this[k] - dt);
    this.hop = Math.max(0, this.hop - dt * 2); this.drop = Math.min(1, this.drop + dt * 4);
    this.askT = Math.max(0, this.askT - dt * 2); this.wheel = Math.max(0, this.wheel - dt * 1.4);
    if (this.mode === 'far') return;
    if (this.mode === 'wait') this.waiting(dt);
    else if (this.mode === 'end') this.finale(dt);
    else if (Drive.finished) this.letGo();
    else { this.rollT += dt; this.grow(dt); this.move(dt); this.collect(dt); this.song(dt); this.goRound(); this.aim(); }
  },
  // zıplayıp bakar, araba yaklaşınca onun şeridine kendisi geçer. Biri hâlâ kuleye uçuyorsa önden kaçar, o oturunca yapışır (en çok 2 sn)
  waiting(dt) {
    const dx = this.x - Drive.dist - CARX, sx = Drive.sx(this), o = Drive.objs.filter(q => q.type === 'thing')[this.pics++];
    if (o) thingPic(o.it); // yolundakilerin resimleri önceden, karede bir tane hazırlanır
    if (!this.asked && dx < 900) { this.asked = true; this.askT = 1; Snd.yum(); Drive.voice.say(WISH_SAY[this.want].say, 2, { ttl: 3, who: 'yapis' }); } // canı bir şey ister
    if (dx < 760 && this.lane !== Drive.lane) { if (dx > 250 && this.hop <= 0) { this.hop = 1; Snd.hop(); } this.lane = Drive.lane; }
    this.by += (LANES[this.lane] - this.by) * Math.min(1, dt * 9);
    if (sx < W + 40) { Story.target({ x: sx, y: this.by - 40, r: 80, lane: this.lane, mod: this }); this.askTarget(sx, this.by - 110); }
    if (dx < 175 && this.late < 2 && Drive.riders.some(r => r.state !== 'seat')) { this.late += dt; this.x += Drive.speed * dt; }
    else if (dx < 150) this.join();
  },
  join() {
    this.mode = 'roll'; this.sq = 0.9; Story.capV = YAP.cap; // buradan sonra 🚀 hızlandırmaz, topu tekmeler
    Snd.squelch(); Snd.boing();
    comic('YAPIŞ!', 520, this.by - 170, this.cols()[1], 66);
    for (let i = 0; i < 10; i++) {
      addP({ kind: 'heart', x: this.bx(), y: this.by - 60, vx: rand(-200, 200), vy: rand(-300, -100), g: 300, size: rand(8, 13), life: 0.9, col: '#ff6fb8' });
    }
  },
  // topladıkça büyür; canının istediğinden dört tane yiyince geğirir ve dev olur
  grow(dt) {
    if (!this.dev && this.ate >= YAP.big && !this.turnT && this.mode === 'roll') this.burp();
    const r = this.dev ? YAP.devR : lerp(YAP.r0, YAP.r1, 1 - Math.pow(1 - clamp(this.full, 0, 1), 1.2));
    // dönerken toparlanır: araba tepedeyken de görünsün
    this.r += ((this.turnT ? clamp(r, 96, 108) : r) - this.r) * Math.min(1, dt * (this.turnT ? 12 : 6));
  },
  burp() {
    const [word, snd] = pick(YAP_BURPS), x = this.bx();
    this.dev = true; this.burpT = 0.5; this.sq = -0.9; this.look('yay', 1.4);
    snd(); Snd.boing(); Drive.shake = 1; Drive.voice.say('Vay canına!', 1, { ttl: 0.6 });
    Story.later(0.6, () => { if (this.mode !== 'roll') return; this.wheel = 1; Snd.tada(); comic('KOCAMAN!', 860, 210, '#ff6fb8', 90); Drive.addStar(this.bx(), this.cy() - this.r, 5); }, this); // takla atar
    comic(word, x + (x < 860 ? 290 : -290), 210, '#ffd93b', 84); confetti(24, x - 160, x + 160, 200); // yazı yüzünü örtmesin
    for (const r of Drive.tower) r.jv += 320;
    Story.tell('react', 'dev'); // Çizgiş de sevinir
  },
  move(dt) {
    const gas = Drive.pedal || Drive.pedalT > this.tapT || keys.ArrowRight || keys.d || keys.D;
    this.by += (Drive.ly - this.by) * Math.min(1, dt * (this.off > 60 ? 7 : 16));
    if (gas && !this.tied && this.off < 26 && this.ov <= 60) this.kick(); // basılı tutulursa sürer gibi, arka arkaya
    this.ov -= (YAP.pull * this.off + YAP.damp * this.ov) * dt; this.off += this.ov * dt;
    if (this.off < 0) { if (this.ov < -260) { this.sq = 0.5; Snd.thud(); } this.off = this.ov = 0; }
    const was = this.a;
    this.a += clamp((Drive.speed + this.ov) / this.r, -9, 9) * dt;
    if (this.shapeT > 0.3 && this.z <= 0) this.tick(was);
    if (this.zipT > 0 && this.z <= 0 && this.vz <= 0 && !this.turnT) { this.vz = 600; Snd.tone(190, 0.2, { type: 'sine', vol: 0.16, slide: 480 }); }
    if (this.z <= 0 && this.vz <= 0) return;
    this.vz -= GRAV * dt; this.z += this.vz * dt;
    if (this.z > 0) return;
    if (this.vz < -800) { Drive.shake = Math.max(Drive.shake, 0.6 * Math.min(1, this.full)); Snd.thud(); }
    this.z = this.vz = 0; this.sq = 0.7;
  },
  // köşe köşe TAK, TAK; yaprak yaprak pıt, pıt
  tick(was) {
    const square = this.shape === 'kare', n = TAU / (square ? 4 : 5);
    if (Math.floor(was / n) === Math.floor(this.a / n)) return;
    this.sq = square ? 0.4 : 0.2;
    if (square) { Snd.tone(130, 0.09, { type: 'sine', vol: 0.25, slide: 60 }); Drive.shake = Math.max(Drive.shake, 0.35); car.hatV += 90; }
    else Snd.tone(520 + this.step++ % 5 * 90, 0.09, { type: 'triangle', vol: 0.08, slide: 760 });
  },
  // k: hızının kaçta kaçıyla ileri fırlar; önünde en az see kadar yol kalır
  push(k) { this.ov = YAP.kickV * k * clamp((W - YAP.see - this.bx() + this.off - this.r) / YAP.far, 0.4, 1); },
  kick() {
    this.push(this.t - this.kickAt < YAP.again ? YAP.short : 1);
    Object.assign(this, { kickAt: this.t, tapT: Drive.pedalT - 0.2, ownT: 1.3, sq: -0.5, vz: Math.max(this.vz, 260) }); // tapT: bir dokunuş bir tekme
    Snd.boing(); Snd.thud(); comic('TOS!', this.bx() + 40, this.by - this.r * 2 - 70, '#ff922b', 58); this.look('yay', 0.8);
  },
  // araba da yapışır: herkes oturmuş, tekerlekler yerdeyken, topla birlikte bir tur. Denk gelmezse bu yarışta olmaz
  goRound() {
    const cx = Drive.dist + CARX, C = YAP.turn;
    if (this.turn && cx > this.sauce + C.last && !this.turnT) this.turn = false;
    if (this.turn && cx > this.sauce + C.x && !this.turnT && Drive.z <= 0 && Drive.riders.every(r => r.state === 'seat')) {
      Object.assign(this, { turn0: cx, turnT: 1e-6, zipT: 0, shapeT: Math.min(this.shapeT, 0.4) });
      Snd.whee(); Snd.squelch(); comic('ARABA DA!', 940, 170, '#6fe3ff', 84);
    }
    if (!this.turnT) return;
    this.turnT = Math.max(1e-6, (cx - this.turn0) / C.len);
    if (this.turnT < 1) return;
    this.turnT = 0; this.turn = false; Story.capV = C.after;
    car.squash = 0.8; Snd.thud(); Snd.boing(); Drive.shake = 1;
    for (const r of Drive.tower) r.jv += 260;
  },
  // dönerken arabanın yeri { x, y, a, sx, sy } ya da null; topun altında yamyassı olur. Kule ve Çizgiş de onunla döner (Drive.draw)
  loop() {
    const u = this.turnT; if (!u) return null;
    const soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, w = soft(u / 0.14) * soft((1 - u) / 0.12);
    const a = Math.PI * (1 + 2 * (soft(u) * 0.35 + u * 0.65)), k = 1 - 0.8 * clamp((Math.sin(a) - 0.35) / 0.5, 0, 1) * w, R = this.r * 0.95;
    return { x: lerp(CARX, this.bx() + Math.cos(a) * R, w), y: lerp(Drive.carY(), this.cy() + Math.sin(a) * R, w),
      a: lerp(u < 0.5 ? TAU : 2 * TAU, a + Math.PI / 2, w), sx: 1 + (1 - k) * 0.25, sy: k };
  },

  // ---- toplama
  // hangi şeritleri süpürür: kendi şeridi; dev olunca bir de üstündeki (en üstteyse altındaki). Üçüncüsü hep çocuğun seçimi
  sweeps(l) { return Math.abs(this.by - LANES[l]) < 50 || (this.dev && this.r > (YAP.r1 + YAP.devR) / 2 && l === (Drive.lane ? Drive.lane - 1 : 1)); },
  thingOf: o => (o.type === 'animal' ? { k: 'animal', i: o.kind } : o.it),
  beast: o => !o.done && (o.type === 'animal' ? o.state === 'idle' : o.type === 'thing' && (o.it.k === 'animal' || o.it.k === 'pal')), // kornaya gelen
  collect(dt) {
    const wx = Drive.dist + this.bx();
    for (const o of Drive.objs) {
      const d = o.x - wx;
      if (d > 900) break;
      if (o.stuck || o.span || o.type === 'tray' || o.type === 'stop') continue;
      if (o.leapT !== undefined) { this.leaping(o, dt); continue; }
      if (o.hopT) o.hopT += dt;
      if (d < -900 || (o.done && !o.rowId)) continue;
      if (o.guest && d < -60) { this.leap(o); Snd.squeak(); continue; } // kaçırılan konuk arkadan koşup atlar
      if (this.sweeps(o.lane)) this.touch(o, d);
    }
  },
  // kendisi atlayan: önce bekler (leapT < 0), sonra yarım saniyede topun tepesine uçar
  leap(o, wait = 0) { o.done = true; o.state = 'leap'; o.leapT = -wait; o.x0 = Drive.sx(o); },
  leaping(o, dt) {
    o.leapT += dt;
    if (o.leapT <= 0) o.x0 = Drive.sx(o);
    if (o.leapT > 0.5) this.stick(o, this.thingOf(o), true);
  },
  // top bir şeyin üstünden geçiyor; d: topun ortasına uzaklığı
  touch(o, d) {
    const sx = Drive.sx(o), gy = LANES[o.lane], ls = laneScale(gy);
    if (o.type === 'mud' || o.type === 'paint') {
      if (Math.abs(d) < 60 && !o.tinted) { o.tinted = true; this.tint = o.type === 'mud' ? '#8a5f3a' : COLORS[o.ci][0]; this.sq = 0.6; }
    } else if (o.type === 'ramp') {
      const u = -d / (150 * ls);
      if (u > 0 && u < 1 && this.vz <= 0) this.z = 64 * ls * u; else if (u >= 1 && u < 2 && !o.jumped) { o.jumped = true; this.vz = 980; }
    } else if (Math.abs(d) <= YAP.grab + this.r * 0.5 && this.z <= 130) {
      // istediğine zamanında gidilir, tekmeyle alınmaz: geç dalınırsa ya da top fırlamışken üstünden hoplar (arabaya değerse yine de atlar)
      if (o.wish && (this.off > 90 || d < YAP.grab + this.r * 0.5 - YAP.late)) { if (!o.hopT) { o.hopT = 1e-6; Snd.squeak(); } return; }
      if (o.type === 'thing' || o.type === 'animal') this.stick(o, this.thingOf(o));
      else if (o.type === 'star') { Drive.addStar(sx, gy - 40); this.stick(o, { k: 'star', i: 0 }); }
      else if (o.type === 'gift') { Drive.hit(o, sx, gy, ls); this.stick(o, { k: 'gift', i: o.col }); }
      else if (o.type === 'balloons') {
        o.popped = 1; Drive.addStar(sx, gy - 120, 3);
        o.cols.forEach((i, n) => this.stick(o, { k: 'balloon', i }, false, n > 0));
      }
    }
  },
  // yapışır: ön alta; dönünce ötekilerin arasına düşer. Şapka başına geçer, eskisi kenara. own: çocuk yaptı · more: aynı şeyin ötekileri
  stick(o, q, own = false, more = false) {
    const star = q.k === 'star', x = this.bx() + this.r, y = this.cy();
    own = own || Story.idle.any < YAP.own || this.ownT > 0;
    o.done = o.stuck = true; this.n++;
    if (!star) this.things++;
    if (!more) this.w += (own ? YAP.act : YAP.pas) * (star ? 0.5 : o.wish ? YAP.want : 1);
    if (o.wish) { this.ate++; this.askT = 1; }
    let p = Object.assign({ a: 0.5 - this.a, pop: 0, hop: 0, n: this.n, guest: o.guest }, q);
    if (q.k === 'hat') { p = this.hat && Object.assign(p, { i: this.hat, a: -2 - this.a }); this.hat = q.i; this.drop = 0; }
    if (p) this.load.push(p);
    if (this.load.length > YAP.max) { // yer açılır: önce eski bir yıldız, yoksa konuk olmayanların en eskisi düşer
      const old = this.load.slice(0, -1);
      this.load.splice(this.load.indexOf(old.find(v => v.k === 'star') || old.find(v => !v.guest)), 1);
    }
    // çocuğun aldığı daha çok şişirir, daha çok parlar
    this.sq = own ? 0.75 : 0.45; sparkle(x, y, own ? 0.8 : 0.4, own ? 9 : 4);
    Snd.pop(); Snd.tone(262 * 2 ** (PENTA[Math.min(this.n, 12)] / 12), 0.25, { type: 'triangle', vol: own ? 0.15 : 0.09 });
    if (more) return;
    if (!star) thingSound(q);
    if (o.type === 'animal') Drive.addStar(x, y);
    if (o.guest) this.welcome(q, x, y); else this.taste(q, x, Math.max(120, y - this.r - 60), o.wish);
  },
  look(f, s) { this.face = f; this.faceT = s; },
  // Her şeyin bir huyu var: süsün tadı yüzüne vurur, tekerlek yuvarlanışını değiştirir
  taste(q, x, y, want) {
    this.look('yay', 1);
    if (q.k === 'animal') comic(ANIMAL_TXT[q.i], x + 30, y, '#fff', 54);
    if (q.k === 'top') {
      this.look(want ? 'cilek' : q.i, 1.8); comic(TASTE[q.i].txt, x + 30, y, TOPS[q.i][0], 54);
      if (q.i === 'biber' && this.off < 26 && !this.tied) this.push(0.8);
    }
    if (q.k !== 'wheel') return;
    const [shape, word, col] = { 3: ['kare', 'TAK TAK!', '#74c0fc'], 4: ['cicek', 'PIT PIT!', '#ff9ccf'] }[q.i] || ['', 'ZIP ZIP!', '#9dff6f'];
    Object.assign(this, { shape, shapeT: shape ? 3 : 0, zipT: shape ? 0 : 2.4 }); comic(word, x + 30, y, col, 54);
  },
  // yolun konuğu: partiye de gelir
  welcome(q, x, y) {
    this.guest = q; this.look('yay', 1); Drive.addStar(x, y, 3); Snd.tada(); comic('AA!', x + 30, Math.max(120, y - this.r - 60), '#ffd93b', 64);
    if (q.k === 'pal') Drive.voice.say(CAVE_PALS[q.i].say, 1, { ttl: 2 });
  },

  // ---- sesler
  // her şey alttan geçerken kendi notasını çalar: herkesin topunun şarkısı başka
  song(dt) {
    if (this.choir.length && (this.choirT -= dt) <= 0) this.next();
    for (const q of this.load) {
      const down = Math.sin(this.a + q.a) > 0.9;
      q.pop = Math.min(1, q.pop + dt * 4.3); q.hop = Math.max(0, q.hop - dt * 2.5);
      if (down && !q.down && !this.choir.length && this.t - this.noteT > 0.2) {
        this.noteT = this.t; Snd.tone(523 * 2 ** (PENTA[q.n % 13] / 12), 0.16, { type: 'triangle', vol: 0.05 });
      }
      q.down = down;
    }
  },
  // koro: üstündekiler teker teker. Sürerken gelen her dokunuş yalnızca sıradakini söyletir: çabuk çabuk dokunan, onları tek tek çalar
  next() {
    if (this.t - this.choirAt < 0.12) return;
    const q = this.choir.shift();
    Object.assign(this, { choirT: YAP.choir, choirAt: this.t }); q.hop = 1; this.look('yay', 0.5);
    if (q.k === 'top' || q.k === 'gift') Snd.tone(392 * 2 ** (PENTA[q.n % 13] / 12), 0.22, { type: 'square', vol: 0.06, filter: 2200 }); else thingSound(q);
  },
  boost() { return this.mode === 'roll'; }, // araba şaha kalkmaz: top tekmelenir
  // yüzüne dokunuldu: korna gibi; koro sürerken yalnızca sıradaki
  poke() { this.sq = 0.6; if (this.choir.length && !Drive.stopWaiting) this.next(); else Drive.doHonk(); },
  honk() {
    if (this.mode !== 'roll') return;
    this.look('yay', 0.8);
    if (this.choir.length) this.next();
    else if (this.load.length) {
      const n = Math.min(5, this.load.length);
      for (let i = 0; i < n; i++) this.choir.push(this.load[(this.choirI + i) % this.load.length]);
      this.choirI += n; this.choirT = 0.3;
    }
    // öndeki hayvanlar, hangi şeritte olursa olsun, topa kendileri atlar: yakındaki önce, en çok üçü (yolun kendi hayvanları hep)
    let n = 0;
    for (const o of Drive.objs) {
      const d = Drive.sx(o) - CARX;
      if (d > 860) break;
      if (d > -20 && this.beast(o) && (n < 3 || o.type === 'animal')) this.leap(o, 0.22 * n++);
    }
  },
  // dokunma yerleri: yoldaki şey (o şeride geçilir) ve topun yüzü; kenarına dokunmak yine şerit değiştirir
  aim() {
    for (const o of Drive.objs) {
      const x = Drive.sx(o);
      if (x > 1130) break;
      if (x < this.bx() || o.done || !['thing', 'animal', 'gift', 'balloons', 'star'].includes(o.type)) continue;
      Story.target({ x, y: LANES[o.lane] - 34, r: 62, lane: o.lane, mod: this });
      if (o.type === 'balloons') Story.target({ x, y: LANES[o.lane] - 210 * laneScale(LANES[o.lane]), r: 62, lane: o.lane, mod: this }); // ipin ucundakiler
    }
    Story.target({ x: this.bx(), y: this.cy(), r: this.r * 0.75, f: () => this.poke(), mod: this });
    if (this.wanting) this.askTarget(this.bx() + this.r * 0.4, this.cy() - this.r - 24);
  },

  // ---- bitiş: top ipini bırakır, kendi yuvarlanır, çarpar. p: çocuğun topladığı kadar büyük bir patlama
  letGo() {
    Story.capV = 0;
    for (const o of Drive.objs) if (o.leapT !== undefined && !o.stuck) this.stick(o, this.thingOf(o), true); // havadakiler de yetişir
    Object.assign(this, { mode: 'end', T: 0, turnT: 0, p: clamp(this.full, 0.35, 1.3), fx: this.bx(), px: Drive.dist + 1095 });
  },
  finale(dt) {
    const T = this.T += dt, left = YAP.hit - T;
    if (left > 0) {
      const to = this.px - Drive.dist + (this.end === 'gol' ? 60 : -this.r);
      this.fx = lerp(this.fx, to, clamp(dt / (left + dt), 0, 1)); this.a += dt * 9;
      if (this.end === 'pat') this.r += dt * 60; else this.grow(dt); // çizgiye varırken doyan da dev boyuna erişir
      this.vz -= GRAV * dt; this.z = Math.max(0, this.z + this.vz * dt); // havadaysa düşer
      return;
    }
    if (!this.burst) this.boom();
    for (const q of this.fly.slice()) this.fall(q, dt);
    // inenler sırayla zıplar: "bana da dokun"
    const down = this.fly.filter(q => q.down), i = Math.floor(T / 0.32);
    if (down.length && left < -0.9 && i !== this.hopI) { this.hopI = i; down[i % down.length].hop = 0.6; }
  },
  boom() {
    const x = this.fx, y = this.cy(), p = this.p, cols = this.cols(), { word, say } = YAP_ENDS[this.end];
    Object.assign(this, { burst: true, choir: [], r: YAP.r0, z: 0, shapeT: 0, left: { load: this.load.slice(), hat: this.hat, cols, guest: this.guest } });
    Snd.pop(); Snd.poof(); Snd.tada(); Drive.shake = 0.5 + p; if (!Drive.voice.pending()) Drive.voice.say(say, 1, { ttl: 1.7 });
    confetti(Math.round(15 + 60 * p), x - 220, x + 220, y - 100); comic(word, 640, 230, '#ff6fb8', 85 + 40 * p);
    for (let i = 0; i < 10 + 20 * p; i++) {
      const a = rand(0, TAU), v = rand(200, 400 + 260 * p);
      addP({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, g: 1300, size: rand(6, 10 + 8 * p), life: rand(0.6, 1), col: pick(cols) });
    }
    if (this.end === 'pat') this.splat(cols[1]);
    if (this.dev) for (let i = 1; i < 4; i++) Story.later(i * 0.3, firework, this);
    this.scatter(x, y);
  },
  // sakız herkese bulaşır, Çizgiş'e de
  splat(col) {
    Story.tell('react', 'paint', col);
    for (const r of Drive.riders) {
      r.mem.paint = true;
      for (let k = Math.round(1 + 2.4 * this.p); k > 0; k--) r.look.paint.push({ u: rand(-0.7, 0.7), v: rand(-0.6, 0.5), r: rand(12, 16 + 8 * this.p), col });
    }
  },
  // hayvanlar ve konuk önde ayaklarının üstüne iner, şapkalar arkadaşların başına, ötekiler yola
  scatter(x0, y0) {
    const p = this.p, heads = Drive.riderPts();
    const add = (q, x1, y1, dur, h, r) => this.fly.push({ q, x0, y0, x1, y1, T: 0, dur, h, r, X: x0, Y: y0, spin: 0, hop: 0, sq: 0 });
    let stand = 0, rest = 0;
    for (const q of this.load) {
      const s = q.k === 'hat' ? heads.shift() : null;
      if (s) add(q, s.x, s.y + FRIENDS[s.r.kind].top * RS * Drive.carS(), 0.97 - heads.length * 0.04, 220, s.r);
      else if (q.k === 'animal' || q.k === 'pal' || q.k === 'toy') {
        add(q, 500 + stand * 98 % 640, 690 - stand % 2 * 26, 0.75 + stand * 0.07, 160 + 130 * p); stand++;
      } else { add(q, 480 + hash(rest) * 640, LANES[rest % 3] - 6, 0.7 + hash(rest + 3) * 0.4, 130 + (hash(rest + 7) * 120 + 90) * p); rest++; }
    }
  },
  fall(q, dt) {
    const was = q.T; q.T += dt;
    const u = Math.min(1, q.T / q.dur);
    q.spin = Math.max(0, q.spin - dt * 1.6); q.hop = Math.max(0, q.hop - dt * 2); q.sq *= Math.pow(0.01, dt);
    q.X = lerp(q.x0, q.x1, u); q.Y = lerp(q.y0, q.y1, u) - Math.sin(u * Math.PI) * q.h - Math.sin(q.hop * Math.PI) * 60;
    if (was >= q.dur || u < 1) return;
    if (!q.r) { q.down = true; q.sq = 0.6; return; }
    this.fly.splice(this.fly.indexOf(q), 1); // şapka arkadaşın başında: partiye onunla gider
    q.r.look.hat = q.q.i; q.r.mem.hat = true; q.r.jv += 260; Snd.hop(); sparkle(q.x1, q.y1, 0.5, 6);
  },
  // dokunulan döner, zıplar, öter. Her yeni şey sahneyi biraz daha bekletir; hepsine dokunulunca fazla beklemez
  play(q) {
    q.hop = q.spin = 1; thingSound(q.q); sparkle(q.X, q.Y - 30, 0.5, 5);
    if (q.seen) return;
    q.seen = true;
    this.keep = Math.min(YAP.wait, Drive.finT + (this.fly.some(o => !o.seen) ? YAP.play : YAP.rest));
  },
  // bitiş çizgisinden sonraki dokunuşlar: 📯, saçılanlar (havadayken de), kendisi, Çizgiş
  tapEnd(p) {
    if (!this.landing) return;
    if (Drive.hornBtn.hit(p)) { Drive.hornBtn.press = 1; this.honkEnd(); return; }
    let best = null, bd = 74;
    for (const q of this.fly) { const d = Math.hypot(p.x - q.X, p.y - q.Y + 30); if (d < bd) { bd = d; best = q; } }
    if (best) this.play(best);
    else if (Math.hypot(p.x - this.fx + 40, p.y - this.by + 40) < 80) { this.sq = 0.8; this.look('yay', 1); Snd.squeak(); } else Story.call(Doodle, 'click', p);
  },
  honkEnd() {
    if (!this.landing || this.t - this.choirAt < 0.12) return;
    this.choirAt = this.t;
    if (this.fly.length) this.play(this.fly[this.choirI++ % this.fly.length]); else Snd.squeak();
  },

  // ---- parti: arabanın peşinden zıplayarak gelir, pastanın önüne oturur; konuk yanında. Dokununca topladığı bir şeyi çıkarıp geri yutar
  partyStart() {
    const q = Story.race && this.left;
    this.left = null;
    this.pty = q ? Object.assign(q, { x: -400, run: true, hop: 0, hv: 0, sq: 0, n: 0, out: [], pal: 0, palV: 0 }) : null;
  },
  partyUpdate(dt) {
    const q = this.pty; if (!q) return;
    q.x = End.phase === 'arrive' ? End.carX - 190 : Math.min(905, q.x + Math.max(90, (905 - q.x) * 2.4) * dt); q.run = q.x < 900;
    q.hv -= 1800 * dt; q.hop = Math.max(0, q.hop + q.hv * dt); q.palV -= 1800 * dt; q.pal = Math.max(0, q.pal + q.palV * dt);
    if (!q.hop) { if (q.hv < -200) q.sq = 0.6; q.hv = q.run ? 420 : 0; }
    if (!q.pal) q.palV = q.run ? 380 : 0;
    q.sq *= Math.pow(0.01, dt);
    for (const o of q.out) o.T += dt;
    q.out = q.out.filter(o => o.T < 1.7);
  },
  partyDraw(layer, t) {
    const q = this.pty; if (!q || layer !== 'front') return;
    if (q.guest) {
      ell(q.x + 96, 707, 30, 6, 0, 'rgba(0,0,0,0.2)');
      ctx.save(); Orkestra.stand('konuk', q.x + 96, 704 - q.pal); ctx.translate(q.x + 96, 704 - q.pal); drawThing(q.guest, t); ctx.restore();
    }
    ell(q.x, 703, 34, 7, 0, 'rgba(0,0,0,0.2)');
    for (const o of q.out) { // ağzından çıkıp yanında durur, sonra geri
      const up = clamp(o.T / 0.6, 0, 1), back = clamp((o.T - 1.2) / 0.5, 0, 1), e = up * (1 - back), s = 0.3 + 0.8 * e;
      ctx.save(); ctx.translate(q.x + o.dx * e, 670 + 30 * e - Math.sin(up * Math.PI) * 120 - Math.sin(back * Math.PI) * 50);
      ctx.rotate((up + back) * TAU); ctx.scale(s, s); drawThing(o.q, t); ctx.restore();
    }
    ctx.save(); Orkestra.stand('yapis', q.x, 700 - q.hop);
    drawYapis(q.x, 666 - q.hop, 34, t, { cols: q.cols, hat: q.hat, sq: q.sq, a: q.run ? q.x / 34 : 0, face: q.hop > 8 ? 'yay' : '' });
    ctx.restore();
  },
  // önünden geçen balon, ancak parmağa daha yakınsa onun önüne geçer
  partyClick(p) {
    const q = this.pty; if (!q || q.run) return false;
    const d = Math.hypot(p.x - q.x, p.y - 666), g = q.guest ? Math.hypot(p.x - q.x - 96, p.y - 670) : 99, near = Math.min(d, g);
    if (near > 50 || End.balloons.some(b => Math.hypot(p.x - b.x, p.y - b.y) < near)) return false;
    End.idleT = 0;
    if (g < d) { if (!Story.call(Orkestra, 'touch', 'konuk')) { q.palV = 420; thingSound(q.guest); } return true; }
    const sang = Story.call(Orkestra, 'touch', 'yapis'), list = q.load.filter(o => o.k !== 'balloon');
    if (!sang) { q.hv = 420; Snd.squeak(); }
    if (list.length && q.out.length < 3) { q.out.push({ q: list[q.n % list.length], T: 0, dx: [-66, 60, -26][q.n % 3] }); q.n++; Snd.pop(); }
    return true;
  },
  partyHonk() { if (this.pty && !this.pty.run) this.pty.hv = 380; return false; },

  // ---- çizim: Drive.draw derinlik sırasında çağırır
  drawBall(t) {
    this.drawEnd(t);
    if (this.mode === 'wait') this.drawWait(t); else if (this.mode !== 'far' && !this.burst) this.drawRoll(t);
  },
  drawWait(t) {
    const x = Drive.sx(this), h = Math.abs(Math.sin(t * 6)) * 26 + Math.sin(this.hop * Math.PI) * 60;
    if (x > W + 100) return;
    ell(x, this.by, 40, 9, 0, 'rgba(0,0,0,0.22)');
    drawYapis(x, this.by - YAP.r0 - h, YAP.r0, t, { cols: this.cols(), look: -1, sq: h < 5 ? 0.3 : -0.1 });
    this.drawWant(x, this.by - 100 - h * 0.4, t, 1);
  },
  // canının istediği: yoldakinin aynısı, düşünce balonunda. Yedikçe altındaki noktalar dolar
  wantAt(x, y) { return { x: clamp(x + 74, 60, W - 60), y: Math.max(150, y - 40) }; },
  get wanting() { return this.mode === 'roll' && !this.dev && !this.turnT && Drive.dist + CARX < this.sauce; },
  // ona dokununca ne istediğini yineler
  askTarget(x, y) {
    Story.target(Object.assign(this.wantAt(x, y), { r: 62, mod: this, f: () => { this.askT = 1; if (!Drive.voice.busy()) Drive.voice.say(WISH_SAY[this.want].say, 2, { ttl: 0.2, who: 'yapis' }); else Snd.bubble(); } }));
  },
  drawWant(x, y, t, k) {
    const s = k * (1 + Math.sin(this.askT * Math.PI) * 0.3), n = YAP.big, q = this.wantAt(x, y);
    ctx.save(); ctx.translate(q.x, q.y); ctx.scale(s, s); drawThought(0, 0, 46);
    drawTopping(this.want, 0, -5, 27, t); ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (let i = 0; i < n; i++) circ((i - (n - 1) / 2) * 15, 31, 5.5, i < this.ate ? '#ff4d79' : '#dfe4ef', true);
    ctx.restore();
  },
  drawRoll(t) {
    const end = this.mode === 'end', x = end ? this.fx : this.bx(), y = this.cy();
    ell(x, this.by + 2, this.r * Math.max(0.4, 0.95 - this.z / 500), this.r * 0.16, 0, 'rgba(0,0,0,0.25)');
    if (this.off > 8 && !end) this.drawGum(x, y);
    ctx.save();
    if (this.wheel > 0) { ctx.translate(x, y); ctx.rotate((1 - this.wheel) ** 2 * TAU); ctx.translate(-x, -y); }
    this.drawLoad(x, y, t);
    drawYapis(x, y, this.r, t, Object.assign(this.style(), end ? { sq: this.sq + Math.sin(this.T * 40) * 0.12 } : {})); // sonda titrer: şimdi patlayacak
    ctx.restore();
    if (this.wanting) this.drawWant(x + this.r * 0.4, y - this.r - 24, t, 0.86);
    for (const o of Drive.objs) if (o.leapT !== undefined && !o.stuck) { // topa atlayanlar
      const u = clamp(o.leapT / 0.5, 0, 1);
      ctx.save(); ctx.translate(lerp(o.x0, x, u), lerp(LANES[o.lane], y - this.r, u) - Math.sin(u * Math.PI) * 150); ctx.rotate(u * TAU); ctx.scale(1.2, 1.2);
      drawThing(this.thingOf(o), t); ctx.restore();
    }
  },
  style() {
    const face = this.burpT > 0 ? 'burp' : this.faceT > 0 ? this.face : '';
    return { cols: this.cols(), a: this.a, sq: this.sq, face, hat: this.hat, drop: this.drop, edge: a => this.edge(a) };
  },
  // tekmelenen topla araba arasında uzayan sakız
  drawGum(x, y) {
    const s = Drive.carS(), x0 = CARX + 96 * s / 0.62, y0 = Drive.carY() - 48 * s, k = clamp(this.off / 420, 0, 1);
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x) / 2, Math.max(y0, y) + 40 * (1 - k), x, y);
    ctx.lineWidth = lerp(26, 13, k); ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = lerp(18, 6, k); ctx.strokeStyle = this.cols()[1]; ctx.stroke();
  },
  // üstündekiler, kenarda; topun altında ezilen çizilmez
  drawLoad(x, y, t) {
    for (const q of this.load) {
      const a = this.a + q.a, under = Math.max(0, Math.sin(a)), k = 1 - 0.8 * clamp((under - 0.35) / 0.55, 0, 1);
      if (under > 0.85) continue;
      const R = this.r * 0.93 * this.edge(q.a) + Math.sin(q.hop * Math.PI) * 38, s = 1.2 + Math.sin(q.pop * Math.PI) * 0.6;
      ctx.save(); ctx.translate(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.rotate(a + Math.PI / 2); ctx.scale(s * (1.4 - k * 0.4), s * k);
      drawThing(q, t, a + Math.PI / 2); ctx.restore();
    }
  },
  // labutlar ya da kale: bitişin hemen ardında
  drawEnd(t) {
    const x = (this.px || Story.len - CARX + 1095) - Drive.dist;
    if (x > W + 200) return;
    if (this.end === 'gol') this.drawGoal(x); else if (this.end === 'labut') this.drawPins(x, t);
  },
  // ağ şişer; büyük top kaleyi de geriye sürükler
  drawGoal(x) {
    const T = this.burst ? this.T - YAP.hit : 0, w = Math.sin(clamp(T / 0.5, 0, 1) * Math.PI) * 70 * this.p;
    x += easeOut(clamp(T / 0.7, 0, 1)) * Math.max(0, this.p - 0.6) * 150;
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i <= 7; i++) {
      const y = lerp(300, 690, i / 7);
      ctx.moveTo(x + 26, y * 0.86 + 60); ctx.quadraticCurveTo(x + 100 + w, y * 0.9 + 40, x + 130, y);
    }
    for (let i = 0; i <= 5; i++) {
      const u = i / 5;
      ctx.moveTo(x + 40 + u * 90, 318); ctx.quadraticCurveTo(x + 60 + u * 90 + w, 480, x + 10 + u * 120, 690);
    }
    ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 10, 696); ctx.lineTo(x - 10, 312); ctx.lineTo(x + 60, 290); ctx.lineTo(x + 60, 440);
    ctx.lineWidth = 22; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 13; ctx.strokeStyle = '#fff'; ctx.stroke();
  },
  // toplanan kadar labut uçar (en az iki); kalanlar sallanır, sallanır, teker teker devrilir: hepsi hep düşer
  drawPins(x, t) {
    const T = this.burst ? this.T - YAP.hit : 0, hit = clamp(Math.round(this.p * 6), 2, 6), far = 0.55 + 0.6 * this.p;
    [[60, 455], [100, 500], [40, 520], [90, 575], [20, 590], [70, 650]].forEach(([dx, y], i) => {
      const s = laneScale(y) * 1.5, u = Math.min(T, 0.9), late = T - 0.55 - (i - hit) * 0.3;
      let X = x + dx, Y = y, rot = Math.sin(t * 5 + i) * 0.04;
      if (T && i < hit) {
        X += (120 + hash(i) * 420) * far * u; Y += Math.min(0, -(500 + hash(i + 9) * 420) * far * T + 750 * T * T); rot = u * (5 + hash(i) * 6);
      } else if (T) rot = late < 0 ? Math.sin(T * 16 + i) * 0.22 : Math.min(1.5, late * late * 14);
      ctx.save(); ctx.translate(X, Y); ctx.rotate(rot); ctx.scale(s, s); ctx.lineJoin = 'round';
      ink('M-16 0 C-28 -34 -10 -50 -11 -66 C-22 -92 22 -92 11 -66 C10 -50 28 -34 16 0Z', '#fff', OUT, 5); ink('M-12 -56 H12 M-12 -49 H12', null, '#ff4d5e', 5);
      circ(-6, -73, 2.6, OUT); circ(6, -73, 2.6, OUT);
      if (T) { ctx.lineWidth = 3; ctx.strokeStyle = OUT; circ(0, -64, 4, '#a81f52', true); } else ink('M-5 -65 q5 4 10 0', null, OUT, 3);
      ctx.restore();
    });
  },
  // saçılanlar ve küçülen Yapış, her şeyin önünde
  drawFront(t) {
    if (!this.landing) return;
    for (const q of this.fly) {
      const u = Math.min(1, q.T / q.dur);
      if (q.down) ell(q.x1, q.y1, 30, 7, 0, 'rgba(0,0,0,0.2)');
      ctx.save(); ctx.translate(q.X, q.Y - 30); ctx.rotate(((q.x1 > q.x0 ? u : -u) + q.spin) * TAU);
      ctx.scale(1.15 + q.sq * 0.35, 1.15 - q.sq * 0.35); ctx.translate(0, 30);
      drawThing(q.q, t); ctx.restore();
    }
    ell(this.fx - 40, this.by, 34, 8, 0, 'rgba(0,0,0,0.2)');
    drawYapis(this.fx - 40, this.by - this.r - Math.abs(Math.sin(this.T * 6)) * 14, this.r, t, Object.assign(this.style(), { a: 0 }));
  },
};
Yapis.stop();

// ---- Etkinlik resimleri. Rozette de oyunda da aynı nesne, merkez (0, 0), yarıçap ~75.
function eventArt(x, y, s, angle, draw) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(s, s);
  ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.lineCap = ctx.lineJoin = 'round';
  draw(); ctx.restore();
}

function eventBadge(event, x, y, r, t, host) {
  eventArt(x, y, r / 84, 0, () => {
    const night = event.id === 'yildiz';
    circ(0, 0, 83, '#fff', true);
    circ(0, 0, 77, night ? fade(-72, 76, '#302463', '#705cda') : fade(-72, 76, shade(event.color, 0.48), shade(event.color, 0.85)));
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 + 0.45;
      glint(64 * Math.cos(a), 64 * Math.sin(a), 5 + Math.sin(t * 4 + i * 2) * 2);
    }
    if (event === BIRTHDAY) eventArt(0, 54, 0.58, 0, () => drawTieredCake(FRIENDS[host].party, true, t));
    else eventArt(0, 0, 0.87, Math.sin(t * 4) * 0.055, () => event.icon(t));
  });
}

function drawKite(t, wind) {
  // Yaylanan kuyruğun kurdeleleri iple birlikte döner.
  ctx.beginPath();
  const bows = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16, x = -u * (18 + 34 * wind) + Math.sin(u * 7 - t * 5) * 12 * u, y = 41 + u * (43 - 14 * wind);
    ctx.lineTo(x, y);
    if (i === 6 || i === 13) bows.push([x, y]);
  }
  ctx.lineWidth = 3; ctx.stroke();
  bows.forEach(([x, y], i) => eventArt(x, y, 0.82, Math.sin(t * 5 + i) * 0.35, () => {
    ink('M0 0 L-14 -7 L-14 8Z M0 0 L14 8 L14 -7Z', i ? '#ff5971' : '#2ad7ca', OUT, 3);
    circ(0, 0, 3, '#ffd73e');
  }));
  ink('M0 -77 L59 -23 L0 44 L-59 -23Z', '#ffce30');
  ink('M0 -77 L59 -23 H0Z', '#ff545f', OUT, 3);
  ink('M-59 -23 H0 V44Z', '#4cc8ff', OUT, 3);
  ink('M0 -23 H59 L0 44Z', '#ff80ba', OUT, 3);
  ink('M-44 -27 L-8 -60 M12 -57 L36 -35', null, '#ffffffae', 5);
  circ(0, -20, 23, '#fff9dc', true);
  for (const d of [-1, 1]) {
    ell(9 * d, -23, 3.2, 5, 0, OUT); ell(15 * d, -15, 4, 2.5, 0, '#ff9784');
  }
  ink('M-6 -15 Q0 -7 6 -15', null, OUT, 3);
}

function drawBasket(open, t) {
  ink('M-36 0 C-47 -78 47 -78 36 0', null, OUT, 15);
  ink('M-36 0 C-47 -78 47 -78 36 0', null, '#ffb248', 7);
  ink('M-63 -5 L-52 45 Q-50 58 -36 58 H36 Q50 58 52 45 L63 -5Z', fade(-5, 58, '#ad5429', '#ffbe57', '#e58a2a'));
  ink('M-49 30 H49 M-45 44 H45 M-36 20 L-32 52 M-12 20 L-10 53 M12 20 L10 53 M36 20 L32 52', null, '#a35b29', 4);
  ink('M-61 -6 H61 L60 11 Q50 24 40 11 Q30 24 20 11 Q10 24 0 11 Q-10 24 -20 11 Q-30 24 -40 11 Q-50 24 -60 11Z', '#ff5565');
  for (let x = -50; x <= 50; x += 20) box(x - 5, -4, 10, 17, 3, '#fffcde');
  ell(0, -7, 64, 10, 0, '#803c22', true);
  for (const d of [-1, 1]) {
    ctx.save(); ctx.translate(d * 61, -9); ctx.scale(d, 1); ctx.rotate(open * 1.8);
    box(-61, -13, 65, 16, 5, '#ffc160', OUT, 4);
    ink('M-52 -7 H-5', null, '#ffe8a6', 3); ctx.restore();
  }
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  heartPath(0, 34 + Math.sin(t * 4) * 1.5, 16); ctx.fillStyle = '#ff516d'; ctx.fill(); ctx.stroke();
}

function drawWateringCan(t) {
  ink('M37 -17 C88 -42 82 35 38 31 M-19 -15 C-25 -78 50 -75 38 -14', null, OUT, 16);
  ink('M37 -17 C88 -42 82 35 38 31 M-19 -15 C-25 -78 50 -75 38 -14', null, '#53d7bf', 8);
  ink('M-18 18 L-59 -19 L-71 -9 L-24 47Z', '#36bec8');
  ink('M-76 2 Q-79 -21 -52 -28 L-48 -16 L-65 4Z', '#ffbf3e');
  box(-34, -22, 87, 79, 20, fade(-22, 57, '#8ef0c8', '#35d5c6', '#1d99ce'), OUT, 5);
  box(-38, -28, 94, 13, 6, '#2eb7b5', OUT, 4);
  ink('M-24 -6 V31 Q-24 40 -16 42', null, '#ffffffac', 5);
  eventArt(13, 17, 0.78, Math.sin(3 * t) * 0.18, () => drawBlossom('#fffbed'));
}

function drawBlossom(col) {
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7;
    ell(Math.cos(a) * 17, Math.sin(a) * 17, 14, 9.5, a, col, true);
  }
  circ(0, 0, 13, '#ffca28', true); ell(-4, -5, 5, 2.5, -0.55, '#fff7b2');
}

function drawSailboat(t, full) {
  box(-11, -66, 8, 99, 4, '#df8f3c', OUT, 4);
  ink('M-9 -69 Q-25 -77 -43 -65 L-34 -58 L-43 -48 Q-25 -55 -9 -50Z', '#ff4f67');
  ctx.save(); ctx.translate(-7, 0); ctx.scale(0.52 + full * 0.48, 1);
  ink('M-5 -39 Q-41 -22 -54 12 L-5 12Z', '#ffca34');
  ink('M-7 -16 L-34 -11 L-45 3 L-7 -1Z', '#fff6db', null);
  ink('M6 -58 Q55 -36 69 11 Q32 3 6 13Z', fade(-57, 14, '#fffff4', '#b6eaff'));
  ink('M8 -42 Q27 -39 46 -20 Q25 -26 8 -25Z M8 -13 Q43 -20 58 -3 Q39 -7 8 1Z', '#399bec', null);
  ctx.restore();
  ink('M-68 20 H72 L51 48 Q46 55 31 55 H-37 Q-47 55 -52 47Z', fade(20, 55, '#fe7764', '#e83d56'));
  box(-72, 15, 148, 12, 6, '#ffcf58', OUT, 4);
  for (const x of [-31, -6, 19]) { circ(x, 40, 7.5, '#e1fbff', true); circ(x, 40, 4, '#378ace'); }
  ctx.save(); ctx.translate(4 * Math.sin(t * 3), 0);
  ink('M-64 55 Q-53 65 -42 55 Q-31 65 -20 55 Q-9 65 2 55 Q13 65 24 55 Q35 65 46 55 Q57 65 68 55', null, '#168dd0', 6);
  ctx.restore();
}

// Ortası (560, 330) olan oyun alanı. a: ilk dokunuştan beri geçen saniye, k: ek dokunuşun sekmesi.
// Eylemin her karesi zamandan hesaplanır. Art arda dokununca süre uzamaz, yeni nesneler birikmez.
function flyKite(t, a, k) {
  const up = easeOut(clamp(a / 1.65, 0, 1)), wind = up * Math.sin(a * 2.5);
  const x = up * (125 * Math.sin(a * 1.55) - 30) + k * 52, y = 16 - up * (110 + 18 * wind) - 17 * k;
  ctx.beginPath(); ctx.moveTo(-145, 104); ctx.quadraticCurveTo(x - 65, 108 - up * 55, x, y);
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  eventArt(-145, 105, 1, -0.37 - up * 0.4, () => {
    box(-18, -17, 36, 34, 3, '#fcfaea', OUT);
    ink('M-16 -9 H15 M-16 -1 H15 M-16 7 H15', null, '#ceae93', 3);
    for (const h of [-21, 12]) box(-26, h, 52, 10, 4, '#fa7657', OUT);
  });
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.65 + i / 4) % 1;
    ctx.save(); ctx.globalAlpha *= Math.sin(u * Math.PI) * (0.32 + 0.68 * up);
    ctx.translate(200 - u * 440, -115 + 57 * i); ink('M28 0 H-35 Q-58 0 -49 -15 Q-40 -25 -33 -14 M2 11 H-25', null, '#fff', 5); ctx.restore();
  }
  eventArt(x, y, 1.32 - 0.16 * up, -0.2 + wind * 0.42 + Math.sin(t * 3) * 0.1 + k * 0.7, () => drawKite(t, up));
}

function shareFruit(t, a, k) {
  // Örtü ve tabaklar, iki yana açılan kapaklar, arkadaşların önüne seken meyveler
  ctx.save(); ctx.translate(0, 101); ctx.scale(1, 0.37);
  box(-241, -126, 482, 252, 45, '#fff8dc', OUT, 6);
  ctx.clip(); ctx.fillStyle = '#ff465773';
  for (let i = -5; i <= 5; i++) ctx.fillRect(i * 52 - 13, -126, 26, 252);
  for (let i = -2; i <= 2; i++) ctx.fillRect(-241, i * 52 - 13, 482, 26);
  ctx.restore();
  const open = easeOut(clamp(a / 0.52, 0, 1));
  eventArt(0, 14 - 15 * k, 1.52, (1 - open) * Math.sin(t * 4) * 0.04, () => drawBasket(open, t));
  for (let i = 0; i < 4; i++) {
    const tx = [-182, 180, -89, 84][i], ty = i < 2 ? 99 : 126;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ell(tx, ty, 44, 13, 0, '#fffdeb', true); ell(tx, ty, 33, 8, 0, '#b8edf3');
    const u = clamp((a - 0.35 - i * 0.48) / 1.22, 0, 1);
    if (!u) continue;
    const jump = Math.sin(Math.PI * u), y = lerp(-2, ty - 27, u) - jump * 156 - k * (32 + i * 9);
    eventArt(tx * u, y, easeOut(Math.min(1, u * 5)), jump * (i % 2 ? 0.7 : -0.7), () => {
      if (i === 0 || i === 3) drawTopping('cilek', 0, 0, 35, t);
      else {
        ink('M0 -21 Q-10 -40 -24 -34 Q-20 -17 0 -21Z', '#89db52');
        circ(0, 0, 28, i === 1 ? '#ffa629' : '#9ddd48', true); ell(-11, -11, 9, 5, -0.8, '#fff7b2');
        circ(-8, 1, 3, OUT); circ(8, 1, 3, OUT); ink('M-6 10 Q0 16 6 10', null, OUT, 3);
      }
    });
  }
}

function waterFlowers(t, a, k) {
  const lift = easeOut(clamp(a / 0.5, 0, 1)), pour = lift * clamp((3.38 - a) / 0.55, 0, 1);
  const sweep = clamp((a - 0.4) / 2.28, 0, 1), done = easeOut(clamp((a - 3.1) / 0.85, 0, 1));
  const x = lerp(lerp(26, -98 + 304 * sweep, lift), 20, done), y = -5 - 104 * lift - 34 * done;
  const scale = 1.32 - 0.28 * lift;
  const tilt = -0.16 - 0.85 * pour + Math.sin(t * 3) * 0.04;
  // Damlalar, ibrik eğilirken de süzgecin ucundan çıkar.
  const dx = x - scale * (70 * Math.cos(tilt) - 18 * Math.sin(tilt));
  const dy = y - scale * (70 * Math.sin(tilt) + 18 * Math.cos(tilt));
  ctx.strokeStyle = '#117bbd'; ctx.lineWidth = 2;
  if (pour > 0) for (let i = 0; i < 15; i++) {
    const u = (a * 2.3 + i / 15) % 1;
    if (u > (a - 0.15) * 2.3) continue;
    const px = dx + u * (hash(i) * 70 - 57), py = lerp(dy, 115, u * u);
    ell(px, py, 4.5 * pour, 8 * pour, 0.15, '#67eeff', true);
    circ(px - 1, py - 2, 1.7 * pour, '#fff');
  }
  eventArt(x, y, scale, tilt, () => drawWateringCan(t));
  ['#ff77a5', '#ffec68', '#fffdf1', '#a88bff', '#ff8156'].forEach((col, i) => {
    const u = easeOut(clamp((a - 0.63 - 0.57 * i) / 0.78, 0, 1)), px = (i - 2) * 76, py = 115;
    const h = 14 + u * (81 + 44 * (i % 2) + 18 * k), sway = u * Math.sin(t * 3 + i) * (9 + 12 * k);
    ctx.strokeStyle = OUT; ctx.lineWidth = 4;
    ell(px, py, 34, 10, 0, '#ba7444', true);
    for (const [c, w] of [[OUT, 13], ['#69c951', 6]]) {
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - sway, py - h * 0.5, px + sway, py - h);
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke();
    }
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (const d of [-1, 1]) ell(px + 13 * d, py - 18 - 19 * u, 20, 8, d * -0.68, '#87df4c', true);
    if (u) eventArt(px + sway, py - h, u * (1.13 + 0.22 * k), sway * 0.05, () => drawBlossom(col));
  });
}

const BOAT_START = -98;
function sailBoat(t, a, k) {
  const fill = easeOut(clamp(a * 1.8, 0, 1)), u = clamp((a - 0.4) / 3.7, 0, 1);
  const x = lerp(BOAT_START, 89, u * u * (3 - 2 * u));
  ell(0, 83, 308, 66, 0, fade(15, 145, '#79e8ff', '#22b8e3', '#4196eb'), true);
  for (let i = 0; i < 15; i++) ell((hash(i) - 0.5) * 443 + Math.sin(t * 2 + i) * 10, 46 + hash(i + 9) * 77, 7 + hash(i) * 15, 2.6, 0, '#d7fbff');
  for (let i = 0; i < 3; i++) box(207 + i * 27, 48, 15, 55 - i * 9, 6, '#bb743d', OUT);
  box(185, 59, 100, 15, 4, '#fdbe62', OUT);
  for (let i = 0; i < 17 && fill; i++) {
    const f = (a * 1.3 + i / 17) % 1, z = (1 - f) * fill * Math.max(k, clamp((4.55 - a) / 0.8, 0, 1));
    circ(x - 66 - f * 88, 85 + Math.sin(i * 3) * 13 - Math.sin(f * Math.PI) * (20 + k * 55), (3 + hash(i) * 8) * z, '#fff');
  }
  eventArt(x, 6 + Math.sin(t * 4) * 6 - 42 * k, 1.37, Math.sin(t * 3) * 0.08 - 0.21 * k, () => drawSailboat(t, fill));
}

function lightStars(t, a, k, extra) {
  // İz, büyük yıldızdan çıkar ve göğe beş köşeli bir yıldız çizer.
  const n = clamp(a * 2.8, 0, 10), points = [];
  for (let i = 0; i <= 10; i++) {
    const b = i * Math.PI / 5 - Math.PI / 2, r = (i % 2 ? 68 : 146) * (1 + k * 0.1);
    points.push({ x: Math.cos(b) * r, y: -24 + Math.sin(b) * r });
  }
  const at = i => points[Math.min(i, 10)];
  const j = Math.floor(n), p = at(j), q = at(j + 1), x = lerp(p.x, q.x, n - j), y = lerp(p.y, q.y, n - j);
  ctx.beginPath();
  for (let i = 0; i <= j; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.lineTo(x, y); ctx.strokeStyle = '#ffdc614f'; ctx.lineWidth = 16; ctx.stroke();
  ctx.strokeStyle = '#fff6a6'; ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const p = points[i], lit = i <= n;
    glow(p.x, p.y, lit ? 34 : 18, lit ? '#ffd95ddd' : '#ada2ff91');
    glint(p.x, p.y, (lit ? 14 : 6) + Math.sin(t * 4 + i) * 2, lit ? '#fffdeb' : '#d4cfff');
  }
  if (a) glow(x, y, 42, '#fff8bfee');
  if (extra < 1) eventArt(270 - extra * 550, -140 + extra * 182, k, -0.32, () => {
    ink('M0 0 L110 -10 L125 0 L110 10Z', '#fff289a8', null);
    glint(0, 0, 19, '#fffbc4');
  });
  const r = 102 - 54 * clamp(a * 2, 0, 1) + 26 * clamp(a - 3.5, 0, 1) + 6 * Math.sin(t * 4);
  glow(0, -10, r * 1.65, '#ffd555cc'); drawStar3d(0, -10, r, t, false);
}

// ---- Davetiye, evin rozeti ve varıştaki oyun aynı etkinliğe bakar.
const BIRTHDAY = { id: 'dogum', title: 'Doğum günü', color: '#ff699b', sayAll: 'Herkes bindi! Partiye!',
  sayHere: 'Partiye geldik!', sayAct: 'Pastaya dokun, mumları söndür!', sayHint: 'Hadi, pastaya dokun!',
  sayClose: 'Harika bir parti oldu! Bir daha oynayalım mı?' };
const OUTING = { sayAll: 'Herkes bindi!', sayHere: 'İşte geldik!', sayHint: 'Haydi, sen de dokun!',
  sayClose: 'Harika bir gündü! Bir daha oynayalım mı?' };
const EVENTS = [
  BIRTHDAY,
  { ...OUTING, id: 'ucurtma', title: 'Uçurtma şenliği', color: '#2ab9eb',
    sayInvite: 'Uçurtma şenliğine gidiyoruz!', sayAct: 'Uçurtmaya dokun, uçsun!',
    icon: t => drawKite(t, 0), play: flyKite, sound: () => Snd.whoosh() },
  { ...OUTING, id: 'piknik', title: 'Piknik', color: '#ff7755',
    sayInvite: 'Pikniğe gidiyoruz!', sayAct: 'Sepete dokun, açılsın!',
    icon: t => drawBasket(0.35, t), play: shareFruit, sound: () => Snd.boing() },
  { ...OUTING, id: 'bahce', title: 'Çiçek bahçesi', color: '#4bc778',
    sayInvite: 'Çiçek bahçesine gidiyoruz!', sayAct: 'Dokun, çiçekleri sulayalım!',
    icon: t => drawWateringCan(t), play: waterFlowers, sound: () => Snd.bubble() },
  { ...OUTING, id: 'yelken', title: 'Yelken günü', color: '#49a5fc', guideX: BOAT_START,
    sayInvite: 'Bugün yelken açıyoruz!', sayAct: 'Tekneye dokun, yelken açsın!',
    icon: t => drawSailboat(t, 1), play: sailBoat, sound: () => Snd.splash() },
  { ...OUTING, id: 'yildiz', title: 'Yıldız gecesi', color: '#8873ed',
    sayInvite: 'Bu gece yıldızları izleyelim!', sayAct: 'Yıldıza dokun, parlasın!',
    icon: t => drawStar3d(0, 3, 60 + 3 * Math.sin(t * 4), t, false), play: lightStars, sound: () => Snd.magic() },
];
function nextParty() {
  const host = ANIMALS[partyN % ANIMALS.length], event = EVENTS[partyN % EVENTS.length];
  return { host, event, guests: ANIMALS.filter(k => k !== host) };
}

// ---- yarışın kendisi
const Drive = {
  enter() {
    Object.assign(this, { t: 0, dist: 0, speed: 0, lane: 1, ly: LANES[1], z: 0, vz: 0, rot: 0, flipV: 0, wobT: 0,
      boostT: 0, stars: 0, finished: false, inviteSkip: false, whee: 0, wheeOn: false, wheeTap: false, barP: 0, pedalT: 0, finT: 0, onRamp: null, starPulse: 0, startT: 4.0, beeps: 0, pirtT: 3, shake: 0 });
    // Ev sahibi ve etkinlik varışa kadar aynı kalır. Garaja erken dönmek sırayı harcamaz.
    this.party = nextParty();
    this.party.guests = shuffle(this.party.guests);
    const { host, event } = this.party;
    Object.assign(this, { riders: [], tower: [], voice: new Narrator(), funUsed: {}, offRider: null, sway: 0, swayV: 0,
      air: 0, stopWaiting: null, slotPop: [0, 0, 0, 0], boarded: {}, allIn: false, lastHi: null, rowsDone: {}, prevLy: LANES[1], prevSp: 0, wasAir: false });
    this.objs = []; Story.begin(this.party);
    this.voice.say(event.sayInvite || FRIENDS[host].sayBday, 2, { now: true });
    car.mud = []; car.hatLift = 0; car.hatV = 0;
    this.home = new Button({ x: 1098, y: 44, r: 28, bg: '#868e96', icon: '🏠' });
    this.homeArm = 0;
    const arrow = dir => (t, r) => { ctx.beginPath(); ctx.moveTo(-r * 0.42, dir * r * 0.2); ctx.lineTo(0, -dir * r * 0.32); ctx.lineTo(r * 0.42, dir * r * 0.2); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke(); };
    // şerit okları solda (arabanın yanında), sağ taraf yoldan gelenleri örtmesin: korna gökyüzünde, 🚀 gaz pedalı sağ altta
    this.upBtn = new Button({ x: 80, y: 505, r: 52, bg: 'rgba(77,171,247,0.85)', drawIcon: arrow(1) });
    this.dnBtn = new Button({ x: 80, y: 632, r: 52, bg: 'rgba(77,171,247,0.85)', drawIcon: arrow(-1) });
    this.hornBtn = new Button({ x: 1196, y: 340, r: 52, bg: 'rgba(255,169,77,0.9)', icon: '📯' });
    this.gasBtn = new Button({ x: 1196, y: 632, r: 52, bg: 'rgba(255,107,107,0.85)', icon: '🚀' });
    this.pedal = false;
    const ths = Object.keys(THEMES).filter(k => k !== this.theme);
    this.theme = this.races ? pick(ths) : 'gunduz';
    this.races = (this.races || 0) + 1;
    this.track = this.theme === 'gunduz' ? 'drive' : 'drive_' + this.theme;
    Music.play(this.track);
  },
  exit() { Story.end(); },
  // manzara, yol ve tekerlekler scroll'u izler; yol tutulurken dist durur (Story.hold)
  get scroll() { return this.dist + Story.held; },
  // yoldaki şeyin ekrandaki yeri: maceradan önce geçilenler, yol tutulurken de soldan akıp gider
  sx(o) { return o.x - this.dist - (o.x < Story.holdX ? Story.held : 0); },
  carS() { return laneScale(this.ly); },
  carY() { return this.ly - this.z; },
  update(dt) {
    this.t += dt;
    this.homeArm = Math.max(0, this.homeArm - dt);
    this.home.icon = this.homeArm > 0 ? '❓' : '🏠'; this.home.bg = this.homeArm > 0 ? '#ff6b6b' : '#868e96'; this.home.pulse = this.homeArm > 0;
    // yalnızca şu anki etkinliğin düğmeleri büyük durur, gerekirse yanıp söner (macera ve oyunlar kendi düğmesini kendisi yakar)
    const act = Story.act, use = this.startT > 0 ? 'LHG' : Story.use;
    for (const [b, k] of [[this.upBtn, 'L'], [this.dnBtn, 'L'], [this.hornBtn, 'H'], [this.gasBtn, 'G']]) { b.calm = !use.includes(k); b.pulse = false; }
    this.hornBtn.pulse = !!this.stopWaiting;
    this.gasBtn.pulse = !!act && act.k === 'z' && !act.go;
    if (act && (act.k === 'A' || act.k === 'B') && Story.race < 3 && act.t > 1 && !act.moved) this.upBtn.pulse = this.dnBtn.pulse = true; // ilk seçimlerde
    this.gasBtn.bg = this.pedal || this.pedalT > 0 ? 'rgba(255,146,43,0.95)' : 'rgba(255,107,107,0.85)';
    updateCarAnim(car, dt);
    this.starPulse = Math.max(0, this.starPulse - dt * 3);
    this.shake = Math.max(0, this.shake - dt * 3);
    for (let i = 0; i < 4; i++) this.slotPop[i] = Math.max(0, this.slotPop[i] - dt * 2);
    this.voice.update(dt); // sıradaki cümleler (sahne değişince kendiliğinden biter)
    this.updateRiders(dt);
    const s = this.carS();
    if (this.startT > 0) {
      // Sessizken de resmi görecek kadar bekle. Davetiyeye dokunmak yine geçer.
      const hold = this.startT > 2.6 && this.startT - dt <= 2.6 && this.t < 4.2 && !this.inviteSkip && (this.t < 2.4 || this.voice.busy() || this.voice.pending());
      if (!hold) this.startT -= dt;
      const b = this.startT > 1.8 ? 0 : this.startT > 1.0 ? 1 : this.startT > 0.2 ? 2 : 3;
      if (b > this.beeps) {
        this.beeps = b; Snd.beep(b === 3);
        if (b === 3) this.voice.say(this.theme === 'gunduz' ? 'Haydi, arkadaşları topla!' : THEMES[this.theme].say, 2, { ttl: 3 });
      }
      if (this.beeps === 0 && this.startT < 2.5) { this.beeps = 0.5; Snd.beep(false); }
      this.ly += (LANES[this.lane] - this.ly) * Math.min(1, dt * 11); // geri sayımda da şerit değişsin
      emitTrail(car, CARX, this.carY(), s, dt * 0.4, -120);
      if (Doodle.on) Story.call(Doodle, 'update', dt); // Çizgiş de arabayı izler
      return;
    }
    // hız
    let target = 440;
    this.pedalT = Math.max(0, (this.pedalT || 0) - dt);
    const gas = this.pedal || this.pedalT > 0; // tek dokunuş da kısa bir hız patlaması verir
    if (keys.ArrowRight || keys.d || keys.D || gas) target = 640;
    const full = target > 440;
    if (keys.ArrowLeft || keys.a || keys.A) target = 260;
    if (this.boostT > 0) { this.boostT -= dt; target = 900; }
    let ease = gas && target > this.speed ? 4.5 : 2.5;
    // seçim sırasının önünde yavaş yol; yol tutulurken hızı yalnızca sahne belirler
    if (Story.hold) { target = Story.scrollV; ease = ADV_T.holdEase; this.boostT = 0; }
    else if (Story.slow) { target = Math.min(target, ADV_T.slowV); ease = ADV_T.slowEase; this.boostT = 0; }
    else if (Story.capV) target = Math.min(target, Story.capV);
    if (this.finished) { target = 0; ease = 1.6; }
    this.speed += (target - this.speed) * Math.min(1, dt * ease);
    if (Story.hold) Story.held += this.speed * dt; else this.dist += this.speed * dt;
    this.wheelie(full && Story.noGas && !this.finished, dt);
    if (full && !Story.noGas) { if (act && act.k === 'z' && !act.go) act.go = act.t; if (!Macera.times('roket')) Macera.tick('roket'); }
    this.ly += (LANES[this.lane] - this.ly) * Math.min(1, dt * 11);
    // zıplama
    if (this.z > 0 || this.vz > 0) {
      this.vz -= GRAV * dt; this.z += this.vz * dt;
      if (this.flipV) this.rot += this.flipV * dt;
      if (this.z <= 0) {
        this.z = 0;
        if (this.vz < -500) { car.squash = 0.7; Snd.thud(); this.shake = 1; for (let i = 0; i < 10; i++) addP({ x: CARX + rand(-60, 60), y: this.ly, vx: rand(-200, 100) - this.speed * 0.5, vy: rand(-120, -30), size: rand(6, 12), grow: 20, life: 0.5, col: 'rgba(230,220,200,0.9)' }); }
        this.vz = 0; this.rot = 0; this.flipV = 0;
      }
    }
    if (this.wobT > 0) { this.wobT -= dt; this.rot = Math.sin(this.wobT * 16) * 0.4 * Math.min(1, this.wobT); if (this.wobT <= 0) this.rot = 0; }
    const wr = WHEEL_R[car.wheels];
    car.wheelA += this.speed * dt / (wr * s);
    if (car.wheels === 10) this.bumpyRide(dt, s);
    if (!Yapis.turnT) emitTrail(car, CARX, this.carY(), s, dt, -this.speed);
    if ((this.pedal || this.pedalT > 0) && !this.finished && Math.random() < 0.6) { // gaz pedalı: küçük alevler ve hız çizgileri
      const a = carAnchor(car, CARX, this.carY(), s, 'trail');
      addP({ x: a.x, y: a.y + rand(-6, 6), vx: -this.speed - 150, vy: rand(-20, 20), size: rand(6, 11), grow: -10, life: 0.25, col: pick(['#ff922b', '#ffd000']) });
      addP({ kind: 'rect', x: W + 20, y: rand(440, 700), vx: -1800, vy: 0, size: rand(45, 80), h: 3, life: 0.8, col: 'rgba(255,255,255,0.24)' });
    }
    if (this.boostT > 0) {
      const a = carAnchor(car, CARX, this.carY(), s, 'trail');
      for (let i = 0; i < 2; i++) addP({ x: a.x, y: a.y + rand(-8, 8), vx: -this.speed - 200, vy: rand(-30, 30), size: rand(8, 16), grow: -10, life: 0.35, col: pick(['#ff6a00', '#ffd000', '#ff3b00']) });
    }
    if (car.trail === 5 && !this.finished) { this.pirtT -= dt; if (this.pirtT < 0) { this.pirtT = rand(3, 6); Snd.fart(0, 0.5); } }
    this.collide(dt);
    Story.update(dt);
    this.barP = Math.max(this.barP, this.barP + (Story.bar(this.dist + CARX) - this.barP) * Math.min(1, dt * 5));
    if (this.finished) {
      this.finT += dt;
      if (Math.random() < 0.5) confetti(2);
      if (this.finT > Math.max(3.2, Yapis.keep) && ((!this.voice.pending() && !this.voice.busy()) || this.finT > 6)) go(End); // son cümleler bitsin; saçılanlarla oynayan çocuk da
    }
  },
  // 🚀 hızlandıramadığı yerde arabayı şaha kaldırır (her basışta bir kez sahneye de sorulur: kendi tepkisi olabilir)
  wheelie(on, dt) {
    if (on && (!this.wheeOn || this.wheeTap)) {
      this.wheeGo = !Story.boost();
      if (this.wheeGo) { Snd.tone(110, 0.45, { type: 'sawtooth', vol: 0.12, slide: 300, filter: 900, vib: [28, 14] }); comic('VRUUM!', CARX + 120, this.carY() - 150 * this.carS(), '#ff922b', 52); }
    }
    this.wheeOn = on; this.wheeTap = false;
    this.whee += ((on && this.wheeGo && this.z <= 0 ? 1 : 0) - this.whee) * Math.min(1, dt * 10);
    if (this.whee < 0.3) return;
    const a = carAnchor(car, CARX, this.carY(), this.carS(), 'trail');
    addP({ x: a.x, y: a.y + rand(-2, 12), vx: -this.speed - 220, vy: rand(-20, 30), size: rand(7, 14), grow: -10, life: 0.3, col: pick(['#ff6a00', '#ffd000', '#ff3b00']) });
  },
  // rampadan (ya da devin burnundan) uçuş: tam bir takla
  leap() { this.vz = 980; this.flipV = TAU / (2 * 980 / GRAV); car.hatV += 900; },
  // kendi tekerleğin tümsekliyse: her inişte tok bir "tak", toz ve sarsıntı
  bumpyRide(dt, s) {
    const y = customRide(car).dy;
    this.bumpT = Math.max(0, (this.bumpT || 0) - dt);
    if (this.bumpY === undefined) { this.bumpY = y; this.bumpTop = y; this.bumpFall = false; }
    if (y < this.bumpY) {
      if (!this.bumpFall) { this.bumpFall = true; this.bumpTop = this.bumpY; }
    } else if (y > this.bumpY && this.bumpFall) {
      this.bumpFall = false;
      const drop = this.bumpTop - this.bumpY, k = clamp(drop / 20, 0, 1);
      if (drop > 3 && this.z <= 0 && this.bumpT <= 0) {
        this.bumpT = 0.11;
        Snd.tone(rand(90, 130), 0.1, { type: 'sine', vol: 0.05 + k * 0.17, slide: 50 });
        this.shake = Math.max(this.shake, k * 0.55);
        car.squash = Math.max(car.squash, k * 0.3);
        if (k > 0.3) addP({ x: CARX + rand(-70, 70), y: this.ly, vx: rand(-200, 0) - this.speed * 0.5, vy: rand(-90, -30), size: rand(5, 9) * s * 1.6, grow: 20, life: 0.4, col: 'rgba(230,220,200,0.85)' });
      }
    }
    this.bumpY = y;
  },
  collide(dt) {
    const cx = this.dist + CARX, s = this.carS();
    const callDx = this.callDx();
    this.stopWaiting = null;
    for (const o of this.objs) {
      const dx = o.x - cx;
      if (o.type === 'animal') this.updateAnimal(o, dt, dx);
      if (dx > callDx + 100) break;
      if (o.done) continue;
      if (o.deco) continue;
      if (o.span) { if (dx <= 0) { o.done = true; this.hitSpan(o); } continue; }
      const laneHit = Math.abs(this.ly - LANES[o.lane]) < 46;
      if (o.type === 'stop') {
        if (o.state !== 'wait') continue;
        if ((dx < 800 || o.called) && dx > 0) this.stopWaiting = o; // seslendiyse korna onu alır: düğme de yanıp söner
        if (dx < callDx) this.callOut(o);
        if (laneHit && dx < 140 && dx > -40) this.pickup(o, 'lane');
        else if (dx < 60) this.pickup(o, 'boing');
        continue;
      }
      // yan yana (ya da az arayla) üç şeritlik sıra: biri alınınca diğerleri sayılmaz, şerit değiştirirken hepsi kaçarsa
      // sıranın sonuncusu geçince arabanın gittiği şeritteki yine de sayılır
      if (o.rowId) {
        if (this.rowsDone[o.rowId]) { o.done = true; continue; }
        if (dx < -80) {
          const row = this.objs.filter(q => q.rowId === o.rowId);
          if (row.some(q => q.x - cx >= -80)) continue;
          const mine = row.find(q => q.lane === this.lane) || o;
          this.rowsDone[o.rowId] = true; mine.done = true;
          this.hit(mine, mine.x - this.dist, LANES[mine.lane], laneScale(LANES[mine.lane]));
          continue;
        }
        // tepsi yalnızca arabanın gittiği şeritteyse alınır: iki şerit öteye dokunan çocuk ortadakinin üstünden geçer
        if (o.type === 'tray' && o.lane !== this.lane) {
          if (laneHit && Math.abs(dx) < 50 && !o.duck) { o.duck = 1; Story.call(Cake, 'duck', o); }
          continue;
        }
      }
      const ls = laneScale(LANES[o.lane]);
      if (o.type === 'animal') {
        if (o.state === 'idle' && laneHit && dx < 135 && dx > -30 && this.z < 5) {
          o.state = 'duck'; o.st = 0; o.done = true;
          this.vz = 720; this.flipV = 0; car.hatV += 500; Snd.boing();
          setTimeout(() => animalSound(o.kind), 150);
          comic(ANIMAL_TXT[o.kind], o.x - this.dist, LANES[o.lane] - 150 * ls, '#ffffff', 56);
          this.voice.say(pick(['Hoop!', 'Zıpla!', 'Az kalsın!']));
        }
        continue;
      }
      if (o.type === 'ramp') {
        const len = 150 * ls, rh = 64 * ls;
        if (laneHit && dx <= 0 && dx >= -len && this.z <= rh * (-dx / len) + 4 && this.vz <= 0) {
          this.z = rh * (-dx / len); this.vz = 0; this.onRamp = o;
        } else if (this.onRamp === o && dx < -len) {
          this.onRamp = null; o.done = true;
          this.leap();
          if (o.step && Story.call(Odak, 'hit', o) === true) continue;
          const fl = this.funLine('ramp'); this.react('ramp');
          Snd.whee(); this.voice.say(fl ? fl.line : pick(['Uçuyoruz!', 'Yuppii!', 'Vuuuu!']), fl ? 2 : 1, fl || { ttl: 0.8 });
          comic('VIIIN!', CARX + 60, this.carY() - 160 * s, '#6fe3ff', 60);
        }
        continue;
      }
      const hw = { star: 42, gift: 48, paint: 60, mud: 55, banana: 36, balloons: 42, boost: 60, tray: 60 }[o.type] || 40;
      if (!laneHit || Math.abs(dx) > hw) continue;
      if (o.type === 'star' && !(o.h > this.z - 40 && o.h < this.z + 150)) continue;
      if ((o.type === 'gift' || o.type === 'balloons') && this.z > 120) continue;
      o.done = true;
      if (o.rowId) this.rowsDone[o.rowId] = true;
      this.hit(o, o.x - this.dist, LANES[o.lane], ls);
    }
  },
  addStar(x, y, n = 1) {
    for (let i = 0; i < n; i++) {
      addP({ kind: 'flystar', sx: x + i * 10, sy: y, tx: 60, ty: 52, t: -i * 0.08, dur: 0.75, life: 2, onDone: () => { this.stars++; this.starPulse = 1; } });
    }
  },
  hit(o, sx, gy, ls) {
    if (o.step && Story.call(Odak, 'hit', o, sx, gy, ls) === true) return; // odak oyununun eşyası: tepkisi onun
    const s = this.carS(), cy = this.carY();
    switch (o.type) {
      case 'tray': Story.pick(o); break;
      case 'thing': if (Yapis.rolling) Story.call(Yapis, 'leap', o); else { Snd.pop(); sparkle(sx, gy - 40, 0.6, 6); } break; // topun kaçırdığı da ona atlar
      case 'star': Snd.ding(); sparkle(sx, gy - o.h, 0.6, 5); this.addStar(sx, gy - o.h); break;
      case 'gift': {
        const keys2 = ['body', 'wheels', 'face', 'hat', 'trail', 'pattern', 'horn', 'color'];
        const a = pick(keys2); let b = pick(keys2); while (b === a) b = pick(keys2);
        randomOther(car, a); randomOther(car, b);
        Snd.poof(); poof(CARX, cy - 80 * s, 1.4); car.squash = 0.6; car.hatV += 400;
        comic('SİHİR!', CARX + 40, cy - 190 * s, '#c77dff', 60);
        this.voice.say(pick(['Sihir!', 'Abrakadabra!', 'Vay! Araba değişti!', 'Bu ne böyle!']), 1);
        this.addStar(sx, gy - 60, 2);
        this.react('gift');
        break;
      }
      case 'paint': {
        let ci = o.ci; if (ci === car.color) ci = BRIGHT[(BRIGHT.indexOf(ci) + 3) % BRIGHT.length];
        car.color = ci; const col = COLORS[ci][0];
        Snd.splash();
        for (let i = 0; i < 24; i++) addP({ x: CARX + rand(-60, 60) * s, y: gy - rand(0, 40), vx: rand(-260, 200), vy: rand(-520, -150), g: 1400, size: rand(5, 11), life: 0.9, col });
        car.squash = 0.5; comic('ŞLAP!', CARX + 40, cy - 170 * s, col, 56);
        this.voice.say(COLORS[ci][1] + '!', 1, { ttl: 3 }); // renk adı: okuyamayan çocuk duyarak öğrenir
        this.react('paint', col);
        break;
      }
      case 'mud':
        Snd.squelch(); car.squash = 0.6;
        for (let i = 0; i < 9; i++) car.mud.push({ x: rand(-140, 140), y: rand(-160, -30), r: rand(9, 20) });
        if (car.mud.length > 40) car.mud.splice(0, car.mud.length - 40);
        for (let i = 0; i < 16; i++) addP({ x: CARX + rand(-60, 60) * s, y: gy - rand(0, 20), vx: rand(-300, 150), vy: rand(-450, -120), g: 1400, size: rand(5, 10), life: 0.8, col: '#7a4a1e' });
        comic('ÇAMUR!', CARX + 40, cy - 170 * s, '#a0703a', 56);
        { const fl = this.funLine('mud'); this.react('mud');
          this.voice.say(fl ? fl.line : pick(['Iyy, çamur!', 'Çamur oldu!']), fl ? 2 : 0, fl || { ttl: 1.5 }); }
        break;
      case 'banana':
        Snd.wiu(); this.wobT = 1.3; car.hatV += 300;
        comic('KAYDIK!', CARX + 40, cy - 170 * s, '#ffe14d', 56);
        for (let i = 0; i < 5; i++) addP({ kind: 'star', x: CARX, y: cy - 150 * s, vx: rand(-90, 90), vy: rand(-90, -40), size: 9, life: 1.2, col: '#ffd93b', vr: 6 });
        { const fl = this.offRider ? null : this.funLine('banana'); this.react('banana');
          this.voice.say(fl ? fl.line : pick(['Kaydııık!', 'Muz kabuğu!']), fl ? 2 : 0, fl || { ttl: 1.5 }); }
        break;
      case 'balloons':
        for (let i = 0; i < 3; i++) setTimeout(() => { Snd.pop(); }, i * 110);
        o.popped = 1;
        for (let i = 0; i < 3; i++) { const bx = sx + (i - 1) * 30 * ls, by = gy - (190 + i * 20) * ls; sparkle(bx, by, 0.7, 6); confetti(8, bx - 20, bx + 20, by); }
        this.addStar(sx, gy - 200 * ls, 3);
        comic('PAT PAT!', sx + 20, gy - 260 * ls, '#ff6fb5', 56);
        this.react('balloons', pick(o.cols));
        break;
      case 'boost':
        this.boostT = 1.8; Snd.whoosh(); comic('HIZ!', CARX + 60, cy - 160 * s, '#ff922b', 60);
        { const fl = this.funLine('boost');
          this.voice.say(fl ? fl.line : pick(['Hızlı!', 'Turbo!']), fl ? 2 : 0, fl || { ttl: 1.5 }); }
        break;
    }
  },
  hitSpan(o) {
    const s = this.carS(), cy = this.carY();
    if (o.step && Story.call(Odak, 'pass', o) === true) return;
    if (o.type === 'gate') {
      transformCar();
      Snd.magic(); poof(CARX, cy - 90 * s, 2); confetti(40, 0, 700);
      comic('HER ŞEY DEĞİŞTİ!', 640, 250, '#ff6fb5', 80);
      this.voice.say('Sihirli kapı! Her şey değişti!', 1, { ttl: 2 });
      this.addStar(CARX, cy - 100, 3);
      this.react('gate');
    } else if (o.type === 'wash') {
      const had = car.mud.length > 0; car.mud = [];
      for (let i = 0; i < 30; i++) addP({ kind: 'bubble', x: CARX + rand(-90, 90), y: cy - rand(0, 140) * s, vx: rand(-200, 50) - 100, vy: rand(-120, -20), size: rand(8, 20), life: rand(0.8, 1.6) });
      for (let i = 0; i < 6; i++) setTimeout(() => Snd.bubble(), i * 70);
      sparkle(CARX, cy - 80 * s, 1, 10);
      comic(had ? 'TERTEMİZ!' : 'KÖPÜK!', CARX + 60, cy - 170 * s, '#6fe3ff', 60);
      const fl = this.funLine('wash'); this.react('wash');
      this.voice.say(fl ? fl.line : had ? 'Tertemiz oldu!' : 'Köpük köpük!', fl ? 2 : 1, fl || { ttl: 1.5 });
    } else if (o.type === 'finish') {
      this.finished = true; this.finT = 0; Odak.count();
      for (const r of this.riders) if (r.state !== 'seat') this.board(r, true); // kimse geride kalmaz
      // bitişte sıradakiler düşer (laflar, olaylar partiye taşmasın); son binenin "Ben …!"i kalır (önce o söylenir),
      // ardından tek bir son cümle: "Herkes bindi!" (hâlâ sıradaysa ya da son binenle şimdi tamamlandıysa), yoksa yapışkan topun finali
      // (patlarken kendi söyler), o da yoksa bitiş.
      // Sahne bunlar bitene kadar bekler (en çok 6 sn).
      const v = this.voice, wait = v.q.some(it => it.pri === 3) ? 5.5 : 3;
      v.only(it => {
        if (it.pri === 3) { it.until = Math.min(it.until, v.t + 2.8); return true; }
        if (it.line === this.party.event.sayAll) { it.until = Math.max(it.until, v.t + wait); return true; }
        return false;
      });
      if (!v.has(this.party.event.sayAll) && !this.cheerAll(wait) && !Yapis.rolling) v.say('Yaşasın! Bitiş çizgisi!', 2, { ttl: wait });
      Snd.fanfare(); confetti(120); car.hatV += 700; this.vz = 600;
      comic('BİTTİ!', Yapis.rolling ? 450 : 640, 200, '#ffd93b', 100); // topun yüzünü örtmesin
    }
  },
  updateAnimal(o, dt, dx) {
    o.t += dt; o.st += dt;
    if (o.state === 'flee') {
      o.dy += (o.fleeTo - o.dy) * Math.min(1, dt * 3);
      o.hop = Math.abs(Math.sin(o.st * 9)) * 30 * Math.max(0, 1 - o.st / 1.5);
    }
  },
  // bekleyen arkadaş bir kez seslenir
  callOut(o) {
    if (o.called || this.startT > -0.6) return;
    // araba gelene kadar bekleyebilir: sırada, daha geç söylenebilecek cümlelerin (ör. önceki arkadaşın "Ben …!") önüne geçer
    o.called = true; animalSound(o.who);
    this.voice.say(FRIENDS[o.who].sayCall, 2.5, { ttl: (o.x - this.dist - CARX - 60) / Math.max(this.speed, 260), ok: () => o.state === 'wait' });
  },
  // arkadaş, araba ona ~2.4 sn kala (normal hızda ekranın sağ kenarına girince) seslenir; → basılıyken daha uzaktan
  callDx() { return Math.max(1000, this.speed * 2.4); },
  doHonk() {
    if (this.startT > 0) { honk(car, CARX, this.carY(), this.carS()); return; }
    if (Story.honk()) return; // sahne kornayı kendisi çaldı (ör. mağarada yankıyla)
    honk(car, CARX, this.carY(), this.carS());
    const cx = this.dist + CARX;
    let scared = 0;
    const far = this.callDx() + 100;
    for (const o of this.objs) {
      const dx = o.x - cx;
      if (dx > far) break;
      // seslenen arkadaş henüz ekrana girmemiş olsa da kornaya gelir (→ basılıyken sesi ekrandan önce duyulur)
      if (o.type === 'stop' && o.state === 'wait' && dx > 60 && (dx <= 800 || o.called)) { this.pickup(o, 'honk'); continue; }
      if (dx > 800) continue;
      if (o.type === 'animal' && o.state === 'idle' && dx > -20) {
        o.state = 'flee'; o.st = 0; o.done = true; o.wave = true; // kenara çekilip el sallar
        for (const r of this.tower) if (r.kind === o.kind) r.waveT = 1.2; // akrabasına el sallayan yolcu
        const gy = LANES[o.lane];
        o.fleeTo = (o.lane === 2 ? 712 : o.lane === 0 ? 405 : (Math.random() < 0.5 ? 405 : 712)) - gy;
        setTimeout(() => animalSound(o.kind), 250 + scared * 200);
        const ls = laneScale(gy);
        comic(ANIMAL_TXT[o.kind], o.x - this.dist, gy - 160 * ls, '#fff', 50);
        this.addStar(o.x - this.dist, gy - 100 * ls, 1);
        scared++;
      }
    }
    if (scared) this.voice.say(pick(['Kaçtı!', 'Çekil yoldan!', 'Hah ha!']));
  },
  // ---- yolcular
  riderPts() { return towerLayout(car, CARX, this.carY(), this.carS(), this.tower, { sway: this.sway, air: this.air, t: this.t }); },
  // dokunulan kuledeki arkadaş (ayaktan başa bol bir kutu; en yakını)
  riderAt(p) {
    const s = this.carS();
    let best = null, bd = Infinity;
    for (const q of this.riderPts()) {
      const h = -FRIENDS[q.r.kind].stand * RS * s, cx = q.x, cy = q.y - h / 2;
      if (Math.abs(p.x - cx) > 60 * s || Math.abs(p.y - cy) > h / 2 + 20 * s) continue;
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bd) { bd = d; best = q.r; }
    }
    return best;
  },
  // dokunulan kuleye binmemiş (muzdan düşüp koşan, uçarak binen) arkadaş
  freeRiderAt(p) {
    for (const r of this.riders) {
      if (r.state === 'seat') continue;
      const q = this.freePos(r), h = -FRIENDS[r.kind].top * q.sc;
      if (Math.hypot(p.x - q.x, p.y - (q.y - h / 2)) < Math.max(60, h * 0.7)) return r;
    }
    return null;
  },
  pickup(o, how) {
    if (o.state !== 'wait') return;
    o.state = 'gone';
    // ekranın dışından (kornayla) alınan da ekranın sağ kenarından uçar, HOP! görünsün
    const ls = laneScale(LANES[o.lane]), sx = Math.min(o.x - this.dist, W - 70), gy = LANES[o.lane] + o.dy;
    const r = newRider(o.who);
    Object.assign(r, { state: how === 'boing' ? 'boing' : 'fly', st: 0, how, fx: sx, fy: gy - 28 * ls, fs: ls * 0.9, stop: o, bn: 0,
      dur: how === 'lane' ? 0.45 : 0.7, arc: how === 'lane' ? 90 : 160 });
    this.riders.push(r);
    // tanışma daha uçarken başlar: oturunca sözü de bitmek üzeredir. Söylenmemiş çağrısı düşer
    this.lastHi = r; this.voice.only(it => it.pri !== 2.5); this.voice.say(FRIENDS[r.kind].sayHi, 3, { ttl: 4, ok: () => this.lastHi === r });
    // çocuk kendisi aldıysa (korna, dokunma, şerit) daha büyük ödül; kendiliğinden binen de yine 2 yıldız getirir
    const active = how !== 'boing';
    this.addStar(sx, gy - 130 * ls, active ? 4 : 2);
    if (active) { confetti(16, sx - 80, sx + 80, gy - 260 * ls); for (let i = 0; i < 6; i++) addP({ kind: 'heart', x: sx, y: gy - 120 * ls, vx: rand(-200, 200), vy: rand(-320, -120), g: 260, size: rand(10, 15), life: 1.1, col: pick(['#ff4d79', '#ff8fb8', '#ffd23f']) }); }
    const cx = Math.min(sx + 40, W - 260), cyy = gy - 210 * ls; // sağdaki ▲▼ düğmelerinin altında kalmasın
    if (how === 'lane') {
      Snd.clap(); Snd.hop();
      comic('ÇAK!', cx, cyy, '#ffd93b', 60);
      for (let i = 0; i < 8; i++) addP({ kind: 'heart', x: sx, y: gy - 90 * ls, vx: rand(-160, 160), vy: rand(-260, -80), g: 200, size: rand(9, 14), life: 1, col: pick(['#ff4d79', '#ff8fb8']) });
    } else if (how === 'boing') {
      Snd.boing(); r.bn = 1;
      comic('BOİİNG!', cx, cyy, '#9dff6f', 62);
    } else {
      animalSound(o.who); Snd.hop();
      comic('HOP!', cx, cyy, '#6fe3ff', 60);
    }
  },
  board(r, silent = false) {
    const wasOff = r.state === 'off';
    r.state = 'seat'; r.st = 0;
    this.tower.push(r);
    const i = this.tower.length - 1;
    r.ly = towerH(this.tower, i) + 60; r.lv = 0; r.jy = 0; r.jv = 0;
    const p = this.riderPts()[i];
    Snd.hop(); poof(p.x, p.y - 30, 0.5); car.squash = Math.max(car.squash, 0.3);
    const si = this.party.guests.indexOf(r.kind);
    if (si >= 0 && !this.boarded[r.kind]) this.slotPop[si] = 1;
    this.boarded[r.kind] = true;
    if (wasOff) {
      this.offRider = null;
      if (!silent) { // sırada bekleyen "Düştüm!" hemen önünde söylenir
        for (const it of this.voice.q) if (it.line === FRIENDS[r.kind].sayFun) { it.pri = 3; it.until = Math.max(it.until, this.voice.t + 3); }
        this.voice.say('Geri geldim!', 3, { ttl: 1, who: r.kind });
      }
    }
    if (silent) return;
    this.cheerAll(10);
  },
  // herkes kulede oturuyorsa (muzdan düşüp arkadan koşan varken değil) bir kere "Herkes bindi!"; sıraya koyduysa true
  cheerAll(ttl) {
    if (this.allIn || this.tower.length !== this.party.guests.length) return false;
    this.allIn = true;
    this.voice.say(this.party.event.sayAll, 2, { ttl, f: () => confetti(30) });
    return true;
  },
  // kulede kimin özel anı varsa (bir kere) onun cümlesi ve anlatıcı seçenekleri; "bir kere" ancak söylenince harcanır,
  // sırada beklerken düşerse bir dahaki olayda yine denenir
  funLine(ev) {
    const r = this.tower.find(q => FRIENDS[q.kind].fun === ev && !this.funUsed[q.kind]);
    if (!r) return null;
    const k = r.kind;
    return { line: FRIENDS[k].sayFun, ttl: 4, ok: () => !this.funUsed[k], f: () => { this.funUsed[k] = true; } };
  },
  // yoldaki olaylara yolcuların tepkisi; anı bayrakları burada konur
  react(ev, col) {
    Story.tell('react', ev, col);
    if (ev === 'banana') { this.knockOff(); return; }
    const pts = this.riderPts();
    // çamur ve boya o an kulede olmayana da (muzdan düşüp arkadan koşan, uçarak binen) bulaşır: son düzlükteki sıra herkesi boyar
    for (const r of ev === 'mud' || ev === 'paint' ? this.riders : this.tower) {
      const L = r.look, m = r.mem;
      if (ev === 'mud') {
        m.mud = true;
        for (let k = randi(2, 3); k > 0; k--) L.mud.push({ u: rand(-0.7, 0.7), v: rand(-0.6, 0.5), r: rand(14, 22) });
        if (L.mud.length > 9) L.mud.splice(0, L.mud.length - 9);
      } else if (ev === 'paint') {
        m.paint = true;
        for (let k = 0; k < 3; k++) L.paint.push({ u: rand(-0.7, 0.7), v: rand(-0.6, 0.5), r: rand(16, 24), col });
        if (L.paint.length > 9) L.paint.splice(0, L.paint.length - 9);
      } else if (ev === 'wash') {
        L.mud = r.kind === 'domuz' ? L.mud.slice(0, 1) : []; L.paint = [];
        r.giggleT = 1.5; m.wash = true; m.paint = false; // boyası akan "Boyandım, bak!" demesin
      } else if (ev === 'gate') { L.hat = pick(MAGIC_HATS); m.hat = true; }
      else if (ev === 'gift') r.jv += 300;
      else if (ev === 'ramp') m.ramp = true;
    }
    if (ev === 'balloons') { const r = this.tower.find(q => !q.look.balloon); if (r) { r.look.balloon = col; r.mem.balloon = true; } }
    for (const p of pts) {
      if (ev === 'gift') sparkle(p.x, p.y - 40, 0.6, 5);
      if (ev === 'mud' && p.r.kind === 'domuz') for (let i = 0; i < 6; i++) addP({ kind: 'heart', x: p.x + rand(-20, 20), y: p.y - 50, vx: rand(-60, 60), vy: rand(-160, -80), size: rand(8, 12), life: 1.1, col: '#ff4d79' });
    }
    if (ev === 'ramp' && pts.length) addP({ kind: 'text', str: 'YUPPİ!', x: pts.base.x, y: pts.base.y - 120, vy: -160, size: 44, life: 1.1, col: '#ffd93b', rot: rand(-0.2, 0.2) });
  },
  // muza basınca biri (önce Gıdık) düşer, zıplar, koşar ve geri biner
  knockOff() {
    if (this.offRider || !this.tower.length) return;
    const r = this.tower.find(q => q.kind === 'tavuk') || this.tower[this.tower.length - 1];
    const p = this.riderPts().find(q => q.r === r);
    this.tower.splice(this.tower.indexOf(r), 1);
    Object.assign(r, { state: 'off', st: 0, bn: 0, fx: p.x, fy: p.y });
    r.mem.fell = true;
    this.offRider = r;
    animalSound(r.kind);
  },
  updateRiders(dt) {
    // kule sallanması: şerit değişimi ve hızlanma, muzda büyük sallantı
    const ldt = Math.max(dt, 1e-3);
    const lyV = (this.ly - this.prevLy) / ldt, spA = (this.speed - this.prevSp) / ldt;
    this.prevLy = this.ly; this.prevSp = this.speed;
    const tgt = clamp(-lyV * 0.0012 - spA * 0.0005, -0.35, 0.35) + (this.wobT > 0 ? this.rot * 0.9 : 0);
    this.swayV += ((tgt - this.sway) * 60 - this.swayV * 7) * dt; this.sway += this.swayV * dt;
    // rampada havalanınca kule dağılır, inince yeniden üst üste
    const air = this.flipV !== 0;
    this.air = air ? Math.min(1, this.air + dt * 6) : Math.max(0, this.air - dt * 8);
    if (this.wasAir && !air && this.tower.length) { Snd.pop(); for (const r of this.tower) r.jv += 280; }
    this.wasAir = air;
    const k02 = Math.pow(0.02, dt);
    this.tower.forEach((r, i) => {
      r.lv += (towerH(this.tower, i) - r.ly) * 180 * dt; r.lv *= k02; r.ly += r.lv * dt;
      r.jv += (car.hatLift * (0.5 + 0.3 * i) - r.jy) * r.k * dt; r.jv *= k02; r.jy += r.jv * dt;
    });
    let pts = null;
    for (const r of this.riders) {
      r.st += dt;
      r.giggleT = Math.max(0, r.giggleT - dt); r.waveT = Math.max(0, r.waveT - dt);
      r.mood = Story.mood(this.tower.indexOf(r), r) || (this.air > 0.3 ? 'yay' : this.boostT > 0 ? 'wind' : this.wobT > 0 ? 'scared' : r.giggleT > 0 ? 'giggle' : r.waveT > 0 ? 'wave' : 'idle');
      if (r.state === 'seat') {
        if (r.giggleT > 0 && Math.random() < dt * 10) {
          pts = pts || this.riderPts(); const p = pts.find(q => q.r === r);
          if (p) addP({ kind: 'bubble', x: p.x + rand(-30, 30), y: p.y - rand(10, 60), vx: rand(-80, 20), vy: rand(-90, -40), size: rand(6, 12), life: 0.9 });
        }
        continue;
      }
      if (r.state === 'boing') {
        if (r.bn < 2 && r.st >= 0.25) { r.bn = 2; Snd.boing(); }
        if (r.st >= 0.5 + r.dur) this.board(r);
      } else if (r.state === 'fly') {
        if (r.st >= r.dur) this.board(r);
      } else if (r.state === 'off') {
        if (r.bn < 1 && r.st >= 0.5) { r.bn = 1; Snd.boing(); }
        if (r.bn < 2 && r.st >= 0.85) { r.bn = 2; Snd.boing(); }
        if (r.st >= 2.2) this.board(r);
      }
      if (r.state !== 'seat' && r.st > 3) this.board(r, true); // bekçi: kimse kaybolmaz
    }
  },
  // kuleye binmemiş (uçan, zıplayan, düşen) yolcunun ekrandaki yeri
  freePos(r) {
    const s = this.carS(), top = this.riderPts().top, sc = s * RS, t = this.t;
    const tween = (x0, y0, sc0, u, arc, spin) => {
      const e = u * u * (3 - 2 * u);
      return { x: lerp(x0, top.x, e), y: lerp(y0, top.y, e) - Math.sin(u * Math.PI) * arc, rot: u * spin, sc: lerp(sc0, sc, e), mood: 'yay', state: 'idle', mirror: true };
    };
    if (r.state === 'fly') return tween(r.fx, r.fy, r.fs, clamp(r.st / r.dur, 0, 1), r.arc, TAU);
    if (r.state === 'boing') {
      const o = r.stop, ls = laneScale(LANES[o.lane]), sx = this.sx(o), gy = LANES[o.lane] + o.dy - 28 * ls;
      if (r.st < 0.5) {
        const h = r.st < 0.25 ? Math.sin(r.st / 0.25 * Math.PI) * 40 : Math.sin((r.st - 0.25) / 0.25 * Math.PI) * 90;
        return { x: sx, y: gy - h, rot: 0, sc: r.fs, mood: 'yay', state: 'idle', mirror: false };
      }
      return tween(sx, gy, r.fs, clamp((r.st - 0.5) / r.dur, 0, 1), 240, TAU * 2);
    }
    // düşen yolcu: arabaya göre konum, yol akarken kaybolmaz
    const st = r.st, bx = CARX - 150, gy = this.ly - Doodle.cushion(st);
    if (st < 0.5) { const u = st / 0.5; return { x: lerp(r.fx, bx, u), y: lerp(r.fy, gy, u * u) - Math.sin(u * Math.PI) * 140, rot: -u * TAU * 1.5, sc, mood: 'scared', state: 'idle', mirror: true }; }
    if (st < 1.2) { const u = (st - 0.5) / 0.7; return { x: bx, y: gy - Math.abs(Math.sin(u * TAU)) * (u < 0.5 ? 60 : 30), rot: 0, sc, mood: 'idle', state: 'dizzy', mirror: true }; }
    if (st < 1.7) { const u = (st - 1.2) / 0.5; return { x: lerp(bx, CARX - 60, u), y: gy - Math.abs(Math.sin(t * 18)) * 6, rot: 0, sc, mood: 'idle', state: 'run', mirror: true }; }
    const u = clamp((st - 1.7) / 0.5, 0, 1);
    return tween(CARX - 60, gy, sc, u, 160, TAU);
  },
  drawFreeRiders(t) {
    for (const r of this.riders) {
      if (r.state === 'seat') continue;
      const p = this.freePos(r), lw = clamp(2.6 / p.sc, 4, 8);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(p.mirror ? -p.sc : p.sc, p.sc);
      drawFriend(r.kind, t, r.look, p.mood, p.state, lw, p.sc > 0.4);
      ctx.restore();
    }
  },
  goLane(l) { this.lane = l; Snd.swish(); Story.input('lane'); },
  laneUp() { if (this.lane > 0) this.goLane(this.lane - 1); else this.edgeBump(-1); },
  laneDown() { if (this.lane < 2) this.goLane(this.lane + 1); else this.edgeBump(1); },
  // en kenar şeritteyken: yumuşak bir "boing", araba esner (sessiz kalmasın)
  edgeBump(d) { Story.input('lane'); Snd.tone(220, 0.18, { type: 'sine', vol: 0.15, slide: 140, vib: [18, 30] }); car.squash = Math.max(car.squash, 0.35); this.ly += d * 10; sparkle(CARX, this.carY() + d * 20, 0.4, 4); },
  key(e) {
    const k = e.key;
    if (this.finished) { if (!e.repeat && (k === ' ' || k === 'Enter' || k.length === 1)) Story.call(Yapis, 'honkEnd'); return; }
    const up = k === 'ArrowUp' || k === 'w' || k === 'W', dn = k === 'ArrowDown' || k === 's' || k === 'S';
    // davetiyeyi geç: yalnızca yeni basışla (garajdan/partiden basılı kalan tuş geçirmesin); oklar şeridi de değiştirir,
    // korna yarıştaki gibi yalnızca boşluk/Enter/harf tuşuyla çalar (→/← hız tuşudur)
    if (this.startT > 2.6) {
      if (e.repeat) return;
      this.startT = 2.6; this.inviteSkip = true;
      if (!up && !dn) { if (k === ' ' || k === 'Enter' || k.length === 1) this.doHonk(); return; }
    }
    this.repeat = e.repeat; // basılı tutulan ok, dikkat sayılırken yanlış sayılmaz
    if (up) this.laneUp();
    else if (dn) this.laneDown();
    else if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta') { /* hız */ }
    else if (k === ' ' || k === 'Enter' || k.length === 1) { if (!e.repeat) this.doHonk(); }
    this.repeat = false;
  },
  click(p) {
    if (this.home.hit(p)) {
      this.home.press = 1;
      if (this.homeArm > 0) { Snd.pop(); go(Garage); } else { this.homeArm = 2.5; Snd.click(); }
      return;
    }
    if (this.finished) { Story.call(Yapis, 'tapEnd', p); return; }
    // davetiyeyi geç (🔁/🏁'ya çift dokunuşun ikincisi geçirmesin)
    if (this.startT > 2.6) { if (this.t > 0.4) { this.startT = 2.6; this.inviteSkip = true; Snd.pop(); } return; }
    // duraktaki arkadaşa ya da 👋 balonuna dokun → atlar; alt kenardaki ▲/▼ düğmelerinin altından geçerken de
    const onBtn = [this.upBtn, this.dnBtn].some(b => b.hit(p)); // bekleyen arkadaş 📯/🚀'nın altındaysa önce o alınır
    let o = onBtn ? null : this.stopAt(p, 0.75);
    if (o) { this.pickup(o, 'tap'); return; }
    if (this.upBtn.hit(p)) { this.upBtn.press = 1; this.laneUp(); return; }
    if (this.dnBtn.hit(p)) { this.dnBtn.press = 1; this.laneDown(); return; }
    if (this.gasBtn.hit(p)) {
      this.gasBtn.press = 1; this.pedal = true; this.pedalId = p.id; this.pedalT = 1.6; this.wheeTap = true; Snd.whoosh();
      if (!Story.noGas) { Snd.tone(220, 0.5, { type: 'sawtooth', vol: 0.06, slide: 520, filter: 1200 }); comic('VIIIN!', CARX + 120, this.carY() - 150 * this.carS(), '#ff922b', 52); }
      return;
    }
    if (Story.tapTarget(p)) return; // tepsi, hırsız, gözler…: 📯'nın altından geçerken de dokunuşu alır
    if (this.hornBtn.hit(p)) { this.hornBtn.press = 1; this.doHonk(); return; }
    if (Story.click(p)) return;
    o = this.stopAt(p, 1);
    if (o) { this.pickup(o, 'tap'); return; }
    // kuledeki (ya da rampada havadaki) arkadaşa dokun → kıkırdar, zıplar, sesini çıkarır; arabanın üstü şerit değiştirmez
    const f = this.freeRiderAt(p);
    if (f) { const q = this.freePos(f); f.giggleT = 1.2; animalSound(f.kind); Snd.hop(); sparkle(q.x, q.y + FRIENDS[f.kind].top * q.sc * 0.5, 0.6, 5); return; }
    const r = this.riderAt(p);
    if (r) { r.giggleT = 1.2; r.jv += 260; animalSound(r.kind); Snd.hop(); return; }
    const cy = this.carY(), s = this.carS();
    if (Math.abs(p.x - CARX) < 150 * s * 1.2 && p.y > cy - 200 * s && p.y < cy + 10) { this.doHonk(); return; }
    if (p.y < ROAD_TOP) pokeLandmark(p, this.t); // manzaradaki yel değirmeni, gölet… de tepki verir
    if (p.y < this.ly - 50) this.laneUp(); else if (p.y > this.ly + 25) this.laneDown(); else this.doHonk();
  },
  // dokunulan bekleyen arkadaş (gövdesi ya da üstündeki 👋 balonu); k<1: düğmelerden önce bakılan sıkı alan
  stopAt(p, k) {
    if (this.startT > 0) return null;
    for (const o of this.objs) {
      if (o.type !== 'stop' || o.state !== 'wait') continue;
      const sx = this.sx(o); if (sx < -100 || sx > W + 100) continue;
      const ls = laneScale(LANES[o.lane]), gy = LANES[o.lane] + o.dy, qy = -28 + FRIENDS[o.who].top * 0.9 - 110;
      if (Math.hypot(p.x - sx, p.y - (gy - 85 * ls)) < 90 * k) return o;
      if (Math.hypot(p.x - sx, p.y - (gy + qy * ls)) < 70 * k) return o; // 👋 balonu (drawObj ile aynı yer)
    }
    return null;
  },
  // yalnızca 🚀'ya basan parmak kalkınca bırakılır (öbür elle ▲/▼'ye dokunmak gazı kesmesin)
  up(e) { if (!e || e.pointerId === this.pedalId || e.pointerId === undefined) this.pedal = false; },
  buttons() { return [this.home, this.upBtn, this.dnBtn, this.hornBtn, this.gasBtn]; },
  drawObj(o, sx, t) {
    const gy = LANES[o.lane] + (o.dy || 0), ls = laneScale(LANES[o.lane]);
    ctx.save(); ctx.translate(sx, gy); ctx.scale(ls, ls);
    switch (o.type) {
      case 'star': if (!o.done) { ctx.restore(); drawStar3d(sx, LANES[o.lane] - o.h * (o.h > 50 ? 1 : 1), 27, t + o.x * 0.01); return; } break;
      case 'gift': if (!o.done) { ell(0, 0, 44, 10, 0, 'rgba(0,0,0,0.2)'); drawGift(t + o.t, o.col); } break;
      case 'animal': {
        ell(0, 0, 70, 12, 0, 'rgba(0,0,0,0.2)');
        ctx.translate(0, -(o.hop || 0));
        if (o.state === 'duck') { const sq = Math.max(0, 1 - o.st * 2) * 0.35; ctx.scale(1 + sq, 1 - sq); }
        if (o.state === 'idle') ctx.translate(0, -Math.abs(Math.sin(t * 3 + o.t)) * 4);
        if (o.state === 'flee' && o.fleeTo < 0) ctx.scale(0.9, 0.9);
        drawAnimal(o.kind, t + o.t, o.state, o.st);
        if (o.wave) { const F = FRIENDS[o.kind]; drawArm(F.arm[0], F.arm[1], -Math.PI / 2 + 0.05 + Math.sin(t * 12 + o.t) * 0.45, F.armLen, F.col, 4); }
        break;
      }
      case 'stop': { // otobüs durağı, trambolin ve bekleyen arkadaş
        const F = FRIENDS[o.who];
        ctx.lineWidth = 5; ctx.strokeStyle = OUT;
        // direğe bağlı iki parti balonu
        for (let i = 0; i < 2; i++) {
          const bx = -130 + i * 46 + Math.sin(t * 2 + i) * 6, by = -330 - i * 22 + Math.sin(t * 3 + i * 2) * 5;
          ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-90, -236); ctx.quadraticCurveTo(bx, by + 70, bx, by + 34); ctx.stroke();
          drawBalloon(bx, by, i ? '#ffd23f' : F.party);
        }
        ctx.lineWidth = 5;
        ctx.beginPath(); rr(-97, -250, 14, 250, 5); ctx.fillStyle = '#e9ecef'; ctx.fill(); ctx.stroke();
        circ(-90, -262, 36, '#3d8bff', true);
        ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; circ(-90, -262, 29, null, true);
        emoji('🚌', -90, -260, 38);
        // trambolin
        ctx.lineWidth = 5; ctx.strokeStyle = OUT;
        for (const lx of [-44, 44]) { ctx.beginPath(); ctx.moveTo(lx, -22); ctx.lineTo(lx * 1.2, 0); ctx.stroke(); }
        const sag = o.state === 'wait' ? Math.max(0, -Math.sin(t * 4 + o.t)) * 6 : 0;
        ctx.beginPath(); ctx.ellipse(0, -24, 64, 15, 0, 0, TAU); ctx.fillStyle = '#ff6b6b'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -24 + sag * 0.5, 50, 10, 0, 0, TAU); ctx.fillStyle = '#343a40'; ctx.fill();
        if (o.state === 'wait') {
          const b = Math.max(0, Math.sin(t * 4 + o.t)) * 18;
          ctx.save(); ctx.translate(0, -28 - b); ctx.scale(0.9, 0.9);
          drawFriend(o.who, t + o.t, newLook(), 'wave', 'idle', 4, true);
          ctx.restore();
          // 👋 balonu
          const qy = -28 + F.top * 0.9 - 110 + Math.sin(t * 3) * 6;
          ctx.lineWidth = 4; ctx.strokeStyle = OUT;
          ctx.beginPath(); ctx.moveTo(-10, qy + 30); ctx.lineTo(4, qy + 52); ctx.lineTo(14, qy + 28); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
          circ(0, qy, 38, '#fff', true); ctx.fillStyle = '#fff'; ctx.fillRect(-12, qy + 22, 24, 12);
          ctx.save(); ctx.translate(0, qy); ctx.rotate(Math.sin(t * 10) * 0.25); emoji('👋', 0, 0, 44); ctx.restore();
          if (!touchUsed) { // boşluk tuşu
            ctx.save(); ctx.translate(68, qy + 18); ctx.lineWidth = 4;
            ctx.beginPath(); rr(-40, -16, 80, 32, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-24, -6); ctx.lineTo(-24, 6); ctx.lineTo(24, 6); ctx.lineTo(24, -6); ctx.stroke();
            ctx.restore();
          }
        }
        break;
      }
      case 'thing': { // yapışkan topun yolundaki şeyler; konuk parlar ve büyüktür
        const k = o.guest ? 2 : 1.5;
        if (o.done) break;
        if (o.guest) glow(0, -50, 100, '#fff3a0dd');
        ell(0, 0, 44, 10, 0, 'rgba(0,0,0,0.2)'); ctx.translate(0, -Math.abs(Math.sin(t * 4 + o.t)) * 12 - Math.sin(clamp((o.hopT || 0) / 0.6, 0, 1) * Math.PI) * 260); ctx.scale(k, k); drawThing(o.it, t);
        break;
      }
      case 'ramp': {
        ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(150, -82); ctx.lineTo(150, -64); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = '#e0a15a'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, -64); ctx.lineTo(150, 0); ctx.closePath(); ctx.fillStyle = '#c47f3a'; ctx.fill(); ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, -64); ctx.lineTo(150, 0); ctx.closePath(); ctx.clip();
        for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#ffd23f' : OUT; ctx.fillRect(40 + i * 20, -70, 20, 80); }
        ctx.restore(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, -64); ctx.lineTo(150, 0); ctx.closePath(); ctx.stroke();
        break;
      }
      case 'hotair': { // sıcak hava balonu: sepetten yıldızlar dökülür
        const by = -360 + Math.sin(t * 1.3 + o.t) * 12;
        for (let i = 0; i < 5; i++) { const u = ((t * 0.7 + i / 5) % 1); ctx.save(); ctx.translate(-30 + i * 15 + Math.sin(t * 3 + i) * 10, by + 120 + u * 260); ctx.rotate(t * 3 + i); starPath(0, 0, 12, 5); ctx.fillStyle = '#ffd93b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#b8860b'; ctx.stroke(); ctx.restore(); }
        ctx.lineWidth = 4; ctx.strokeStyle = OUT;
        for (const sx2 of [-30, 30]) { ctx.beginPath(); ctx.moveTo(sx2 * 1.6, by + 40); ctx.lineTo(sx2 * 0.8, by + 92); ctx.stroke(); }
        ctx.beginPath(); rr(-34, by + 90, 68, 40, 8); ctx.fillStyle = '#c47f3a'; ctx.fill(); ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.ellipse(0, by - 20, 90, 100, 0, 0, TAU); ctx.clip();
        const sc2 = ['#ff4747', '#ffd23f', '#4cc95a', '#3d8bff', '#9b5de5', '#ff6fb5'];
        for (let i = 0; i < 6; i++) { ctx.fillStyle = sc2[i]; ctx.fillRect(-90 + i * 30, by - 130, 30, 230); }
        ctx.restore();
        ctx.beginPath(); ctx.ellipse(0, by - 20, 90, 100, 0, 0, TAU); ctx.lineWidth = 6; ctx.stroke();
        ell(-36, by - 60, 16, 28, -0.3, 'rgba(255,255,255,0.45)');
        break;
      }
      case 'balloons': {
        if (o.popped) break;
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        ctx.beginPath(); rr(-14, -20, 28, 20, 4); ctx.fillStyle = '#868e96'; ctx.fill(); ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const bx = (i - 1) * 32 + Math.sin(t * 2 + i) * 8, by = -190 - i * 20 + Math.sin(t * 3 + i * 2) * 6;
          ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(bx * 0.5, (by - 20) / 2, bx, by + 34); ctx.stroke();
          ctx.lineWidth = 4; ell(bx, by, 28, 34, 0, o.cols[i], true);
          ell(bx - 9, by - 12, 7, 11, -0.4, 'rgba(255,255,255,0.6)');
        }
        break;
      }
    }
    ctx.restore();
  },
  drawDecal(o, sx, t) {
    const gy = LANES[o.lane], ls = laneScale(gy);
    ctx.save(); ctx.translate(sx, gy); ctx.scale(ls, ls);
    ctx.lineWidth = 4; ctx.strokeStyle = OUT;
    switch (o.type) {
      case 'paint': {
        const col = COLORS[o.ci][0];
        ctx.fillStyle = col; ctx.beginPath();
        for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; const r = 1 + hash(i + o.x) * 0.35; ctx.lineTo(Math.cos(a) * 80 * r, Math.sin(a) * 22 * r - 10); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // devrilmiş kova
        ctx.save(); ctx.translate(70, -30); ctx.rotate(-1.2);
        ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(22, -26); ctx.lineTo(17, 22); ctx.lineTo(-17, 22); ctx.closePath(); ctx.fillStyle = '#dfe4ea'; ctx.fill(); ctx.stroke();
        ell(0, -26, 22, 7, 0, col, true); ctx.restore();
        break;
      }
      case 'mud':
        ctx.fillStyle = '#7a4a1e'; ctx.beginPath();
        for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; const r = 1 + hash(i * 3 + o.x) * 0.3; ctx.lineTo(Math.cos(a) * 80 * r, Math.sin(a) * 22 * r - 8); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i * 0.33) % 1; circ(-30 + i * 30, -10, 4 + ph * 6, `rgba(160,110,60,${1 - ph})`); }
        break;
      case 'banana':
        if (o.done) break;
        if (o.wob > 0) ctx.rotate(Math.sin(t * 30) * 0.14 * (o.wob -= 0.02));
        drawPeel();
        break;
      case 'boost': {
        ctx.scale(1.3, 1.3);
        ctx.beginPath(); rr(-80, -26, 160, 34, 10); ctx.fillStyle = '#3a3a4a'; ctx.fill(); ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const on = Math.floor(t * 8 - i) % 4 === 0;
          ctx.beginPath(); ctx.moveTo(-60 + i * 34, -20); ctx.lineTo(-40 + i * 34, -9); ctx.lineTo(-60 + i * 34, 2);
          ctx.lineWidth = 8; ctx.strokeStyle = on ? '#fff27a' : '#ff922b'; ctx.stroke();
        }
        break;
      }
    }
    ctx.restore();
  },
  // yolun tamamını kaplayan şeyler: sihirli kapı, yıkama, bitiş
  drawSpan(o, sx, t, front) {
    const topY = ROAD_TOP + 2, botY = ROAD_BOT;
    const slant = 40; // eğik perspektif
    const xt = sx + slant, xb = sx - 10;
    if (o.type === 'finish') {
      if (!front) {
        ctx.save();
        ctx.beginPath(); ctx.moveTo(xt - 24, topY); ctx.lineTo(xt + 24, topY); ctx.lineTo(xb + 24, botY); ctx.lineTo(xb - 24, botY); ctx.closePath(); ctx.clip();
        for (let r = 0; r < 14; r++) for (let c = 0; c < 4; c++) { ctx.fillStyle = (r + c) % 2 ? '#fff' : '#222'; ctx.fillRect(xb - 60 + c * 24 + (14 - r) * 3.6, topY + r * 20.5, 24, 20.5); }
        ctx.restore();
        this.pole(xt, topY, 260, t, true);
      } else this.pole(xb, botY, 300, t, true);
      return;
    }
    if (o.type === 'gate') {
      if (!front) { this.pole(xt, topY, 240, t, false); return; }
      ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(t * 6) * 0.1;
      const rc = ['#ff4747', '#ff9f1c', '#ffd23f', '#4cc95a', '#3d8bff', '#9b5de5'];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = rc[i]; ctx.beginPath();
        const w = 14, ox = (i - 3) * w;
        ctx.moveTo(xt + ox, topY - 220); ctx.lineTo(xt + ox + w, topY - 220); ctx.lineTo(xb + ox + w, botY); ctx.lineTo(xb + ox, botY); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i / 6) % 1; starPath(lerp(xt, xb, k) + Math.sin(t * 5 + i) * 30, lerp(topY - 220, botY, k), 9, 4); ctx.fillStyle = '#fff'; ctx.fill(); }
      this.pole(xb, botY, 300, t, false);
      // tepede gökkuşağı yayı
      ctx.lineWidth = 12;
      rc.forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(xt + 3, topY - 210, 70 - i * 11, Math.PI, TAU); ctx.stroke(); });
      return;
    }
    if (o.type === 'wash') {
      if (!front) {
        ctx.lineWidth = 5; ctx.strokeStyle = OUT;
        ctx.beginPath(); rr(xt - 90, topY - 170, 180, 120, 14); ctx.fillStyle = '#74c0fc'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xt - 105, topY - 165); ctx.lineTo(xt, topY - 215); ctx.lineTo(xt + 105, topY - 165); ctx.closePath(); ctx.fillStyle = '#4dabf7'; ctx.fill(); ctx.stroke();
        emoji('🫧', xt, topY - 110, 60);
        this.brush(xt, topY + 10, t);
        return;
      }
      ctx.save(); ctx.globalAlpha = 0.35;
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#a5d8ff' : '#e7f5ff'; ctx.beginPath(); const w = 16, ox = (i - 2.5) * w;
        ctx.moveTo(xt + ox, topY); ctx.lineTo(xt + ox + w, topY); ctx.lineTo(xb + ox + w, botY); ctx.lineTo(xb + ox, botY); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      for (let i = 0; i < 8; i++) { const k = (t * 0.9 + i / 8) % 1; ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(80,160,230,0.9)'; circ(lerp(xt, xb, k) + Math.sin(t * 4 + i) * 40, lerp(topY, botY, k), 8 + (i % 3) * 4, 'rgba(220,240,255,0.5)', true); }
      this.brush(xb, botY - 10, t);
    }
  },
  pole(x, y, h, t, checker) {
    ctx.lineWidth = 5; ctx.strokeStyle = OUT;
    ctx.beginPath(); rr(x - 7, y - h, 14, h, 5); ctx.fillStyle = '#e9ecef'; ctx.fill(); ctx.stroke();
    const wv = Math.sin(t * 6) * 8;
    ctx.beginPath(); ctx.moveTo(x + 7, y - h + 4); ctx.quadraticCurveTo(x + 40, y - h - 6 + wv, x + 80, y - h + 4); ctx.lineTo(x + 80, y - h + 54); ctx.quadraticCurveTo(x + 40, y - h + 44 + wv, x + 7, y - h + 54); ctx.closePath();
    if (checker) {
      ctx.save(); ctx.clip(); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { ctx.fillStyle = (r + c) % 2 ? '#fff' : '#222'; ctx.fillRect(x + 7 + c * 13, y - h - 10 + r * 17, 13, 17); } ctx.restore();
    } else { ctx.fillStyle = '#ff6fb5'; ctx.fill(); }
    ctx.stroke();
    starPath(x, y - h - 10, 14, 6); ctx.fillStyle = '#ffd93b'; ctx.fill(); ctx.stroke();
  },
  brush(x, y, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 8);
    ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(0, 0, 36, '#ff6b6b', true);
    ctx.strokeStyle = '#ffc9c9'; ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 34); ctx.stroke(); }
    ctx.restore();
  },
  draw() {
    const t = Story.still || this.t; // "Heykel!": resim bir an donar
    const shx = this.shake ? rand(-1, 1) * this.shake * 6 : 0, shy = this.shake ? rand(-1, 1) * this.shake * 6 : 0;
    ctx.save(); ctx.translate(shx, shy);
    if (Story.ask('drawRoom', t)) LM.seen = []; // mağaranın içi: dışarıdaki manzaraya dokunulmaz
    else { ctx.save(); ctx.beginPath(); ctx.rect(-20, -20, Cave.wall + 20, H + 40); ctx.rect(-20, H - 16, W + 40, 36); ctx.clip(); // devin yüzünün arkası çizilmez (alttaki çimen görünür)
      drawWorld(this.scroll, t, this.theme, { extra: () => {
      const hx = 1010 + (Story.len - CARX - 300 - this.dist) * 0.55;
      if (hx < W + 300) drawHostHouse(hx, 418, t, this.party.host, this.party.event);
      Story.tell('drawNear', t);
    }, behind: () => Story.tell('drawBehind', t), gap: Cave.gap }); ctx.restore(); }
    const slot = this.slotPop.findIndex(v => v > 0);
    const welcome = slot < 0 ? null : { kind: this.party.guests[slot], pop: this.slotPop[slot] };
    const vis = [];
    for (const o of this.objs) {
      const sx = this.sx(o);
      if (sx < -400 || sx > W + 400 || o.stuck || o.leapT !== undefined) continue; // topun üstündekileri Yapis çizer
      vis.push([o, sx]);
    }
    // yol üstü (düz) şeyler
    for (const [o, sx] of vis) if (['paint', 'mud', 'banana', 'boost'].includes(o.type)) this.drawDecal(o, sx, t);
    for (const [o, sx] of vis) if (o.span) this.drawSpan(o, sx, t, false);
    // derinliğe göre sırala
    const list = [];
    for (const [o, sx] of vis) if (!o.span && !['paint', 'mud', 'banana', 'boost'].includes(o.type)) list.push({ y: LANES[o.lane] + (o.dy || 0), o, sx });
    list.push({ y: this.ly + 0.5, car: true });
    if (Yapis.on) list.push({ y: Yapis.by + 0.6, ball: true });
    list.sort((a, b) => a.y - b.y);
    const s = this.carS();
    Story.tell('drawBack', t);
    drawRib();
    for (const it of list) {
      if (it.car) {
        const shw = 120 * s * Math.max(0.3, 1 - this.z / 400), lp = Yapis.on && Story.call(Yapis, 'loop'); // lp: topla dönerken yeri
        if (!lp) ell(CARX, this.ly + 2, shw * 1.2, 12 * s * 1.5, 0, 'rgba(0,0,0,0.25)');
        let x = CARX; if (this.startT > 0) x += Math.sin(t * 70) * 1.5;
        if (this.speed > 475 && !this.finished) {
          const a = carAnchor(car, x, this.carY(), s, 'trail');
          const power = clamp((this.speed - 475) / 170, 0, 1);
          for (let i = 0; i < 5; i++) {
            const u = (t * 3 + i * 0.38) % 1;
            const y = a.y + (i % 2 ? -1 : 1) * (37 + i * 10) * s;
            box(a.x - 16 - u * 93, y, 14 + u * 42, 4, 2, 'rgba(255,255,255,' + power * (1 - u) + ')');
          }
        }
        const cy = this.carY() - this.whee * 17 * s; // şaha kalkınca arka tekerlek yere batmasın
        if (lp) { ctx.save(); ctx.translate(lp.x, lp.y); ctx.rotate(lp.a); ctx.scale(lp.sx, lp.sy); ctx.translate(-CARX, -this.carY()); }
        Story.tell('drawRide', t);
        drawCar(car, x, cy, s, { t, rot: this.rot - this.whee * 0.22, noHat: this.tower.length > 0 });
        if (this.air <= 0) drawTower(car, x, cy, s, this.tower, { t, sway: this.sway, air: 0, welcome });
        if (lp) ctx.restore();
      } else if (it.ball) Story.call(Yapis, 'drawBall', t);
      else if (it.o.type === 'tray') Story.drawTray(it.o, it.sx, t);
      else if (it.o.own) Story.call(Odak, 'drawObj', it.o, it.sx, t); else this.drawObj(it.o, it.sx, t);
    }
    for (const [o, sx] of vis) if (o.span) this.drawSpan(o, sx, t, true);
    Story.tell('drawFront', t);
    drawP();
    this.drawFreeRiders(t);
    ctx.restore();
    this.drawHUD(t);
    // rampada havadaki sıra en üstte: üstteki göstergelerin altında kalmasın
    if (this.air > 0) { ctx.save(); ctx.translate(shx, shy); drawTower(car, CARX, this.carY(), s, this.tower, { t, sway: this.sway, air: this.air, welcome }); ctx.restore(); }
    Story.tell('drawHud', t);
  },
  drawBar(p) {
    const bx = BAR.x, bw = BAR.w, by = BAR.y;
    box(bx - 3, by - 3, bw + 6, 28, 14, '#fffcef', OUT, 4);
    box(bx + 2, by + 2, bw - 4, 18, 9, '#c3d6e8');
    box(bx + 2, by + 2, Math.max(18, (bw - 4) * p), 18, 9, fade(by, by + 21, '#d7ff72', '#2dcc71'));
  },
  drawHUD(t) {
    // yıldız sayacı
    drawStarCount(this.stars, this.starPulse, t);
    // ilerleme çubuğu
    const p = this.barP, bx = BAR.x, bw = BAR.w, by = BAR.y;
    if (!Story.ask('drawBar', t, p)) this.drawBar(p);
    if (!Story.started && this.startT <= 2.25) { // içinde ne var? macera başlayınca patlar
      ctx.save(); ctx.translate(bx + bw * Story.parcel, by + 25); ctx.rotate(Math.sin(t * 4) * 0.08); ctx.scale(0.36, 0.36); drawGift(t * 0.6, '#9775fa'); ctx.restore();
    }
    drawSymbol('🏁', bx + bw + 23, by + 6, 28, t);
    if (this.startT <= 2.25) Story.drawMini(t);
    // arkadaş yuvaları: binen arkadaş parlar
    const lastPop = this.allIn ? Math.max(...this.slotPop) : 0;
    const slotX = i => 44 + i * 58, y = 118;
    // Önce bütün ışıkları çiz. Komşu yüzdeki gözler hep önde kalsın.
    this.slotPop.forEach((pop, i) => {
      if (!pop && !lastPop) return;
      const x = slotX(i), a = Math.sin(Math.max(pop, lastPop) * Math.PI);
      ctx.save(); ctx.globalAlpha = a;
      glow(x, y, 56, '#fff6a6ed');
      ctx.lineWidth = 3 + a * 6; ctx.strokeStyle = '#fff38e';
      circ(x, y, 25 + pop * 10, null, true);
      ctx.restore();
      if (pop) welcomeGlints(x, y, 32, FRIENDS[this.party.guests[i]].party, pop);
    });
    this.party.guests.forEach((k, i) => {
      const on = !!this.boarded[k], sp = 1 + this.slotPop[i] * 0.4;
      ctx.save(); ctx.translate(slotX(i), y); ctx.scale(sp, sp);
      drawFriendHead(k, 0, 0, 25, t + i, on ? 'yay' : 'idle', on ? '#fff3bf' : '#e9ecef');
      if (!on) circ(0, 0, 23, 'rgba(240,242,245,0.5)');
      else { ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; circ(17, 17, 10, '#40c057', true); text('✓', 17, 17, 15, '#fff'); }
      ctx.restore();
    });
    ctx.save(); const mc = { ...car, hatLift: 0, honkT: 0, squash: 0, mud: car.mud };
    drawCar(mc, bx + bw * p, by + 18, fitCar(mc, 0.2, 53), { t }); ctx.restore();
    this.drawKeys(t);
    if (!this.finished) {
      this.upBtn.draw(t); this.dnBtn.draw(t); this.hornBtn.draw(t);
      if (this.pedal || this.pedalT > 0) { // basılıyken parlayan halka
        const g = this.gasBtn, k = 1 + Math.sin(t * 20) * 0.05;
        ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,214,60,0.8)'; circ(g.x, g.y, g.r * 1.18 * k, null, true);
        if (this.pedal) g.press = Math.max(g.press, 0.5);
      }
      this.gasBtn.draw(t);
    } else if (Yapis.landing) this.hornBtn.draw(t); // saçılanları sırayla öttürür
    // trafik ışığı (davetiye üstünden uçarak çıkar)
    if (this.startT > 0 && this.startT <= 2.6) {
      ctx.save(); ctx.translate(640, 250);
      ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.beginPath(); rr(-60, -150, 120, 300, 30); ctx.fillStyle = '#343a40'; ctx.fill(); ctx.stroke();
      const b = this.beeps;
      circ(0, -90, 36, b >= 0.5 && b < 3 ? '#ff4747' : '#5c2020', true);
      circ(0, 0, 36, b >= 2 && b < 3 ? '#ffd23f' : '#5c5020', true);
      circ(0, 90, 36, b >= 3 ? '#40c057' : '#1f4a28', true);
      ctx.restore();
    }
    if (this.startT > 2.25) this.drawInvite(t);
    if (this.startT <= 0 && this.startT > -0.8) {
      const k = -this.startT / 0.8;
      ctx.globalAlpha = 1 - k; text('BAŞLA!', 640, 250, 110 + k * 60, '#40c057', { stroke: '#fff', lw: 18 }); ctx.globalAlpha = 1;
    }
    this.home.draw(t);
  },
  // klavyede: yalnızca şimdi gereken tuş (arkadaşın 📯 tuşu kendi balonunun yanındadır). İlk yarışlarda ve bilinmeyen oyunda
  drawKeys(t) {
    const a = Story.act;
    if (touchUsed || !a || this.finished || this.startT > 0 || a.k === 'f' || a.k === 's' || a.t > 7 || Story.hold || (Story.race > 3 && !(a.k === 'g' && Odak.fresh))) return;
    const use = Story.use, w = use === 'L' ? 104 : 96, C = ODAK.card, x = C.x - C.w / 2 - 14 - w, y = C.y - 21, k = clamp(a.t * 5, 0, 1) * clamp((7 - a.t) * 4, 0, 1);
    const key = (x0, w0, f) => { const down = Math.max(0, Math.sin(t * 5 + x0)) * 4; box(x0, y + down, w0, 42, 10, '#fff', OUT, 4); f(x0 + w0 / 2, y + 22 + down); };
    ctx.save(); ctx.globalAlpha = k;
    if (use === 'L') { key(x, 48, (q, r) => text('▲', q, r, 26, OUT)); key(x + 56, 48, (q, r) => text('▼', q, r, 26, OUT)); }
    else if (use === 'G') key(x + 24, 48, (q, r) => text('▶', q, r, 26, OUT));
    else if (use === 'H') key(x, w, (q, r) => ink(`M${q - 30} ${r - 6} V${r + 7} H${q + 30} V${r - 6}`, null, OUT, 4));
    ctx.restore();
  },
  // Davetiyedeki rozet varışta evin çatısında tekrar görünür.
  drawInvite(t) {
    const { host, guests, event } = this.party;
    const pop = easeOut(clamp((4.0 - this.startT) / 0.25, 0, 1));
    const fly = clamp((2.6 - this.startT) / 0.35, 0, 1), fe = fly * fly;
    const x = lerp(640, CAKE_HUD.x, fe), y = lerp(245, CAKE_HUD.y - 30, fe), sc = (0.4 + 0.6 * pop) * (1 - fe * 0.93) * (pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.15 : 1);
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(Math.sin(t * 2) * 0.022);
    ctx.globalAlpha = 1 - fe * 0.4;
    box(-300, -122, 608, 264, 32, '#35275555');
    box(-304, -132, 608, 264, 32, fade(-132, 132, '#fffef3', '#fff0d3'), OUT, 6);
    ctx.save(); ctx.setLineDash([9, 12]); ctx.lineCap = 'round';
    box(-290, -118, 580, 236, 22, null, event.color, 5); ctx.restore();
    // Katlanmış, iki ucu çentikli kurdele
    for (const d of [-1, 1]) {
      ctx.save(); ctx.scale(d, 1);
      ink('M132 -110 H227 L209 -84 L227 -58 H158 L132 -74Z', shade(event.color, -0.16));
      ink('M151 -76 L176 -76 L158 -58Z', shade(event.color, -0.46));
      ctx.restore();
    }
    box(-179, -136, 358, 60, 16, fade(-136, -76, shade(event.color, 0.4), event.color), OUT, 5);
    text(event.title, 0, -103, 39, '#fff', { stroke: OUT, lw: 7 });
    const hx = host === 'inek' ? -193 : -178; // Benek'in burnu rozete değmesin
    ell(hx, 94, 73, 9, 0, '#59264b22');
    ctx.save(); ctx.translate(hx, 94 - Math.abs(Math.sin(t * 5)) * 12); ctx.scale(-0.78, 0.78);
    drawFriend(host, t, Object.assign(newLook(), { hat: 1 }), 'yay', 'idle', 4, true);
    ctx.restore();
    eventBadge(event, 0, 20, 84, t, host);
    guests.forEach((k, i) => drawFriendHead(k, 147 + (i % 2) * 84, -16 + Math.floor(i / 2) * 79 + Math.sin(t * 6 + i * 1.6) * 4, 34, t + i, 'wave', FRIENDS[k].party));
    ctx.restore();
    if (this.t > 2 && fly === 0) { ctx.save(); ctx.translate(x + 210, y + 133 + Math.abs(Math.sin(t * 5)) * 14); ctx.rotate(-0.3); emoji('👆', 0, 0, 56); ctx.restore(); } // dokunup geçebilirsin
  },
};
// başlangıç sayacı sonrası "BAŞLA" yazısının görünmesi için startT eksiye devam etsin
const _du = Drive.update;
Drive.update = function (dt) { if (this.startT <= 0 && this.startT > -1) this.startT -= dt; _du.call(this, dt); };

// pastanın üç katı, kreması ve süsleri
function drawTiers(col, t, tiny, cake) {
  let y = 0;
  for (const [w, h] of [[180, 60], [136, 50], [92, 42]]) {
    const top = y - h;
    box(-w / 2, top, w, h, 11, fade(top, y, '#ffb478', '#fff5cb', '#ffe4b2'), OUT, 5);
    if (!tiny) box(-w / 2 + 5, y - 11, w - 10, 7, 3, '#f698693d');
    ctx.beginPath(); ctx.moveTo(-w / 2, top + 10);
    const n = Math.round(w / 18), sw = w / n;
    for (let k = 0; k < n; k++) {
      const x = -w / 2 + k * sw;
      ctx.quadraticCurveTo(x + sw / 2, top + (cake ? 32 : 22) + hash(k + h) * 12, x + sw, top + 10); // süslenen pastanın kreması daha bol
    }
    ctx.quadraticCurveTo(w / 2 + 1, top - 4, w / 2 - 12, top - 4);
    ctx.lineTo(-w / 2 + 12, top - 4); ctx.quadraticCurveTo(-w / 2, top - 4, -w / 2, top + 10);
    ctx.fillStyle = cake && cake.cream === 'gok' ? creamFill('gok', -w / 2, w / 2) : fade(top - 4, top + 20, shade(col, 0.45), col, shade(col, -0.12)); ctx.fill();
    ctx.lineWidth = 3.5; ctx.stroke();
    if (!tiny) {
      box(-w / 2 + 6, top, w / 4, 4, 2, '#fffaf1bb');
      for (let k = -1; k <= 1; k++) {
        const x = k * w / 3, cy = y - h / 2 + 7;
        circ(x, cy, 6, ['#ff5275', '#ffbc21', '#3cc889'][k + 1]); circ(x - 2, cy - 2, 2, '#fff');
      }
    }
    y = top;
  }
  if (cake && cake.cream === 'camur') { drawWorm(38, -150, t); for (const [x, q] of [[-66, -48], [22, -50], [-34, -100], [52, -98], [-12, -142]]) circ(x, q, 3.5, '#5c3b20'); }
  if (cake) drawCakeTops(cake, t);
}
// Üç katlı pasta (ctx: pastanın tabanı ortası). candles: true yanıyor, false sönük, null mumsuz ikram.
// cake: yolda süslenen pasta { cream, tops, crystal, toy: 'dino' | 'train', bite, crown }; kreması yoksa sade kek. Verilmezse col renginde klasik pasta
function drawTieredCake(col, candles, t, tiny = false, cake = null) {
  if (cake) col = creamCol(cake.cream);
  if (cake && cake.birthday === false) candles = null;
  ctx.save(); ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
  if (cake && cake.toy) drawToy(cake.toy, 2, -148, 1.4, t, cake.wob);
  if (cake && cake.bite) bitten(BITE_BIG, 180, 66, 5, () => drawTiers(col, t, tiny, cake)); else drawTiers(col, t, tiny, cake);
  if (cake && cake.bite) { circ(76, -5, 5, '#ffcf8f', true); circ(90, -3, 3.5, '#e0a15a'); circ(100, -4, 4.5, '#ffcf8f', true); }
  const y = -152;
  if (candles && !tiny) glow(0, y - 40, 85 + Math.sin(t * 7) * 4, '#fff5aee6');
  if (candles !== null) for (let i = 0; i < 5; i++) {
    const x = -36 + i * 18;
    if (cake && cake.crystal) { drawCrystalCandle(x, y, 1, i, t, candles); continue; }
    box(x - 5, y - 32, 10, 30, 3, ['#86d2ff', '#ff85b8', '#ffdc4c', '#71edaf', '#bd8bff'][i], OUT);
    if (!tiny) {
      ctx.lineWidth = 4; ctx.strokeStyle = '#ffffffbe'; ctx.beginPath();
      for (let k = 0; k < 3; k++) { ctx.moveTo(x - 4, y - 23 + k * 8); ctx.lineTo(x + 4, y - 28 + k * 8); }
      ctx.stroke();
    }
    if (candles) {
      const fl = 1 + Math.sin(t * 15 + i * 2) * 0.14;
      ctx.save(); ctx.translate(x, y - 34); ctx.scale(fl, 1 / fl);
      ink('M0 -20 C21 6 -19 6 0 -20Z', '#ff9524', '#833431', 2);
      ell(0, -5, 3, 5, 0, '#fff8a8'); ctx.restore();
    }
  }
  if (cake && cake.crown) { ctx.save(); ctx.scale(1, 0.72); drawCrown(0, y / 0.72 + 6, 0.82, t); ctx.restore(); }
  ctx.restore();
}

function blowCandles(first) {
  comic('PUF!', CAKE.x, CAKE.y - 207, '#fffdf5', first ? 70 : 60);
  for (let i = 0; i < 5; i++) for (let k = 0; k < (first ? 4 : 1); k++) {
    addP({ kind: 'puff', x: CAKE.x - 36 + i * 18, y: CAKE.y - 116, vx: rand(-30, 30), vy: rand(-85, -50),
      size: rand(8, 14), grow: 15, life: first ? rand(0.8, 1.3) : 1 });
  }
}

// ---------------- Çılgın Orkestra: anılar çalgı olur, kime dokunursan şarkının sıradaki notasını o söyler
/* Partinin müzik oyunu. Anısını anlatan arkadaşın başının üstündeki resim çalgıya dönüşür (INST), bando büyür; herkes anlatınca ipte bir
   şarkı belirir (TUNES). Neye dokunulursa sıradaki notayı onun sesi söyler (SINGERS), yüzü madalya olup ipe asılır: yanlış nota yoktur.
   Son notada final (FINALE), selam, sonra yeni şarkı. Hiç dokunmayan çocuğa parti aynısını kendi kendine gösterir.
   Story'nin bir modülüdür: hata olursa yalnız orkestra susar. */

// ---- şarkılar: iki dize; nota [do'ya göre yarım ses, vuruş, eşliğin kökü]. Hepsi kamu malı ezgiler, bir dizede en çok yedi nota
const TUNES = {
  dogum: [
    [[-5, 0.75, 0], [-5, 0.25, 0], [-3, 1, 0], [-5, 1, 0], [0, 1, 0], [-1, 2, 7]],
    [[-5, 0.75, 7], [-5, 0.25, 7], [-3, 1, 7], [-5, 1, 7], [2, 1, 7], [0, 2, 0]]],
  dahadun: [
    [[0, 1, 0], [0, 1, 0], [7, 1, 0], [7, 1, 0], [9, 1, 5], [9, 1, 5], [7, 2, 0]],
    [[5, 1, 5], [5, 1, 5], [4, 1, 0], [4, 1, 0], [2, 1, 7], [2, 1, 7], [0, 2, 0]]],
  tembel: [
    [[0, 1, 0], [2, 1, 7], [4, 1, 0], [0, 1, 0], [4, 1, 0], [5, 1, 5], [7, 2, 0]],
    [[7, 0.5, 0], [9, 0.5, 5], [7, 0.5, 0], [5, 0.5, 5], [4, 1, 0], [0, 2, 0]]],
  ciftlik: [
    [[0, 1, 0], [0, 1, 0], [0, 1, 0], [-5, 1, 0], [-3, 1, 5], [-3, 1, 5], [-5, 2, 0]],
    [[4, 1, 0], [4, 1, 0], [2, 1, 7], [2, 1, 7], [0, 3, 0]]],
  kizak: [ // yalnız karlı yolun partisinde
    [[4, 1, 0], [4, 1, 0], [4, 2, 0], [4, 1, 0], [4, 1, 0], [4, 2, 0]],
    [[4, 1, 0], [7, 1, 0], [0, 1.5, 0], [2, 0.5, 7], [4, 3, 0]]],
};
const tuneHz = (n, oct = 0) => 523.25 * 2 ** (n / 12 + oct);

// ---- söyleyenler
// (yarım ses, süre, çıkış) → nota. voxNote: hayvan gırtlağı (fo: ağız ve burun, Snd.animal'daki gibi) · beepNote: düz ton
const voxNote = (oct, fo, o = {}) => (n, d, dest) => {
  const f = tuneHz(n, oct);
  Snd.animal(Object.assign({ dur: d, vol: 0.3, att: 0.015, rel: d * 0.4, f: [[0, f * 0.92], [0.12, f], [0.85, f], [1, f * 0.94]], fo,
    fm: [[0, 0.7], [0.25, 1.1], [1, 0.85]], dest }, o));
};
const beepNote = (oct, type, vol, o) => (n, d, dest) => Snd.tone(tuneHz(n, oct), d, Object.assign({ type, vol, hold: true, dest }, o));
const bellNote = (n, d, dest) => {
  Snd.tone(tuneHz(n, 1), d * 1.6, { vol: 0.2, dest });
  Snd.tone(tuneHz(n, 2), d, { vol: 0.06, dest });
};
const chirpNote = (n, d, dest) => {
  for (let k = 0; k < 3; k++) Snd.tone(tuneHz(n, 1), d / 4, { type: 'triangle', vol: 0.16, delay: k * d / 3, dest });
};
// Çizgiş: çizgisinin kıvrımıyla girer, kendi sesine en yakın oktavda, titrek; yalnızca perdesi şarkınındır
const scribbleNote = (n, d, dest) => {
  const s = czBody(Doodle.me).tune, oct = s.reduce((a, f) => a + f, 0) / s.length < 330 ? -1 : 0, f = tuneHz(n, oct), vol = oct ? 0.34 : 0.24;
  Snd.tone(f * clamp(s[0] / s[2], 0.7, 1.4), 0.08, { type: 'triangle', vol, slide: f, dest });
  Snd.tone(f, d, { type: 'triangle', vol, vib: [24, f * 0.025], filter: 2400, hold: true, delay: 0.07, dest });
};
// Yapış: sakızdan bir "blop": aşağıdan kabarır, notada titrer
const gumNote = (n, d, dest) => {
  const f = tuneHz(n);
  Snd.tone(f * 0.4, 0.08, { vol: 0.3, slide: f, dest });
  Snd.tone(f, d, { type: 'triangle', vol: 0.3, vib: [9, f * 0.02], hold: true, delay: 0.07, dest });
};
/* Yeni bir söyleyen (partiye gelen bir oyuncak, bir misafir) buraya bir satırdır; dokununca notayı Story.call(Orkestra, 'touch', 'anahtarı')
   söyletir, kendini çizerken Orkestra.stand('anahtarı', x, ayağının y'si) derse tempoya ve finallere katılır.
   sing(yarım ses, süre, çıkış) · lv ölçülmüş ses düzeyi (tools/test-orkestra.js, "ses" grubu olması gerekeni yazar)
   word ağzından çıkan yazı · face madalyadaki yüzü: emoji ya da çizen fonksiyon (r, t) · col rengi (#rrggbb)
   sahnede duranlar için: no finaldeki sırası (6'dan başlar) · hop(hız) zıplatır
     at() → [x, ayağının y'si, gövdesinin yarısı, dokunma yarıçapı], o an sahnede değilse null */
const SINGERS = {
  inek: { lv: 0.86, sing: voxNote(-1, [[420, 2.5, 1], [860, 3, 0.6], [1900, 5, 0.2]]) },
  domuz: { lv: 0.87, sing: voxNote(-1, [[560, 2.5, 1], [1150, 3, 0.7]], { rasp: 700 }) },
  koyun: { lv: 1.3, sing: voxNote(-1, [[650, 2.5, 1], [1450, 4, 0.7]], { trem: [8, 0.7] }) },
  ordek: { lv: 0.74, sing: voxNote(0, [[1050, 2.5, 1], [1900, 4, 0.8]], { rasp: 1800 }) },
  tavuk: { lv: 0.77, sing: voxNote(0, [[950, 2.5, 1], [1800, 4, 0.7]], { fm: [[0, 0.7], [0.5, 1.3], [1, 1]] }) },
  can: { lv: 1.51, word: 'DİNG!', face: '🔔', col: '#ffd43b', sing: bellNote }, // pasta, balon, gökyüzü: kendi sesi olmayan her şey
  findik: { no: 6, lv: 4.19, word: 'CİK!', face: '🦝', col: '#9fb0dd', sing: chirpNote,
    at: () => (Raccoon.pty && Raccoon.pty.st === 'table' ? [RAC_X, RAC_Y - Raccoon.pty.hop, 50, 62] : null), hop: v => Raccoon.jump(v) },
  yapis: { no: 8, lv: 0.61, word: 'BLOP!', face: yapFace, get col() { return Yapis.pty ? Yapis.pty.cols[1] : YAP_SKIN.gunduz[1]; }, sing: gumNote,
    at: () => (Yapis.pty ? [Yapis.pty.x, 700 - Yapis.pty.hop, 34, 50] : null), hop(v) { Yapis.pty.hv = v; } },
  konuk: { no: 9, lv: 1, word: 'LA LA!', face: guestFace, col: '#ffe08a', sing: beepNote(1, 'triangle', 0.16, { vib: [5, 14] }), // yolun parlak konuğu
    at: () => (Yapis.pty && Yapis.pty.guest ? [Yapis.pty.x + 96, 704 - Yapis.pty.pal, 34, 50] : null), hop(v) { Yapis.pty.palV = v; } },
  cizgis: { no: 7, lv: 0.74, word: 'VIYK!', face: czFace, get col() { return czBody(Doodle.me).col; }, sing: scribbleNote,
    at: () => (Doodle.dead ? null : [Doodle.p.x, 702 - Doodle.p.hop, 50, 56]), hop: v => Object.assign(Doodle.p, { hv: v, singT: 0.6 }) },
};
for (const k in FRIENDS) Object.assign(SINGERS[k], { word: ANIMAL_TXT[k], face: FRIENDS[k].emo, col: FRIENDS[k].party });
// araba kendi kornasıyla söyler: 13 korna, HORN_TXT sırasıyla
const HORN_SINGERS = [
  { face: '🚗', lv: 0.93, sing: beepNote(0, 'square', 0.13, { filter: 2500 }) },
  { face: '🦆', lv: 0.74, sing: SINGERS.ordek.sing },
  { face: '🐄', lv: 0.86, sing: SINGERS.inek.sing },
  { face: '💨', lv: 0.73, sing(n, d, dest) { // pırt
    Snd.tone(tuneHz(n, -1), d, { type: 'sawtooth', vol: 0.34, filter: 1100, vib: [30, 11], hold: true, dest });
    Snd.noise(d * 0.9, { freq: 350, vol: 0.2, dest });
  } },
  { face: '🦘', lv: 2.09, sing(n, d, dest) { // boing: hızla notaya çıkar, orada yaylanır
    const f = tuneHz(n, -1);
    Snd.tone(f * 0.5, 0.09, { type: 'triangle', vol: 0.34, slide: f, dest });
    Snd.tone(f, d, { type: 'triangle', vol: 0.34, vib: [13, f * 0.03], delay: 0.07, dest });
  } },
  { face: '🚨', lv: 0.77, sing: beepNote(0, 'triangle', 0.24, { vib: [7, 12] }) },
  { face: '🐦', lv: 3.17, sing(n, d, dest) {
    const f = tuneHz(n, 2);
    for (let k = 0; k < 2; k++) Snd.tone(f, d / 2.4, { vol: 0.16, slide: f * 1.12, delay: k * d / 2, dest });
  } },
  { face: '🐱', lv: 0.88, sing: voxNote(0, [[1100, 2.5, 1], [2200, 4, 0.6]], { fm: [[0, 0.6], [0.4, 1.3], [1, 0.8]] }) },
  { face: '🐶', lv: 1.39, sing(n, d, dest) {
    voxNote(-1, [[700, 2.5, 1], [1300, 4, 0.5]])(n, Math.min(d, 0.2), dest);
    Snd.noise(0.07, { freq: 900, ftype: 'bandpass', vol: 0.18, dest });
  } },
  { face: '🚂', lv: 0.9, sing(n, d, dest) {
    for (const [k, vol] of [[0, 0.2], [12, 0.12], [4, 0.05], [7, 0.05]]) Snd.tone(tuneHz(n + k, -1), d, { type: 'triangle', vol, hold: true, dest });
  } },
  { face: '🦁', lv: 0.83, sing(n, d, dest) {
    Snd.tone(tuneHz(n, -1), d, { type: 'sawtooth', vol: 0.3, filter: 1200, vib: [22, 9], hold: true, dest });
    Snd.noise(d, { freq: 400, vol: 0.22, dest });
  } },
  { face: '🔔', lv: 1.48, sing: bellNote },
  { face: '🎵', lv: 3.72, sing(n, d, dest) {
    [0, 7, 12].forEach((k, i) => Snd.tone(tuneHz(n + k), d / 2.5, { type: 'square', vol: 0.09, filter: 3000, delay: i * d / 4, dest }));
  } },
];
HORN_SINGERS.forEach((q, i) => Object.assign(q, { no: 4, col: '#ffffff', word: HORN_TXT[i].split(' ')[0].replace('!', '') + '!' }));
const singer = who => (who === 'araba' ? HORN_SINGERS[car.horn] : SINGERS[who]) || SINGERS.can;
// "MÖÖ!" → uzun nota "MÖÖÖÖ!", kısa nota "MÖ!": ses kapalıyken de ne kadar sürdüğü görülür
const longWord = (w, n) => w.replace(/(.)\1+/g, '$1').replace(/[AEIİOÖUÜ](?!.*[AEIİOÖUÜ])/, v => v.repeat(n));

// ---- çalgılar, anıya göre. pose: nasıl tutulur (ufle | vur | salla | tel | zil) · lv: ölçülmüş düzey (hepsi söyleyenlerin altında)
// play(kök, kaçıncı vuruşu, çıkış, gecikme)
const chordNote = (r, k) => r + [0, 7, 12, 16][k % 4] - (r > 5 ? 12 : 0);
const INST = {
  fell: { pose: 'ufle', lv: 1.05, play(r, k, dest, delay) { // muz trompet
    Snd.tone(tuneHz(chordNote(r, k), -1), 0.2, { type: 'sawtooth', vol: 0.12, filter: 1400, vib: [6, 5], hold: true, delay, dest });
  } },
  mud: { pose: 'vur', lv: 1.64, play(r, k, dest, delay) { // çamur davulu
    Snd.noise(0.16, { freq: 1500, slide: 380, vol: 0.3, delay, dest });
    Snd.tone(420, 0.14, { type: 'triangle', vol: 0.24, slide: 190, delay, dest });
  } },
  ramp: { pose: 'vur', lv: 2.89, play(r, k, dest, delay) { // yay gibi zıplayan davul
    Snd.tone(tuneHz(r, -2), 0.22, { vol: 0.34, slide: tuneHz(r, -1), delay, dest });
  } },
  wash: { pose: 'ufle', lv: 2.69, play(r, k, dest, delay) { // köpük düdüğü
    Snd.tone(tuneHz(chordNote(r, k)), 0.09, { vol: 0.15, slide: tuneHz(chordNote(r, k), 1), delay, dest });
  } },
  hat: { pose: 'salla', lv: 2.84, play(r, k, dest, delay) {
    Snd.noise(0.05, { freq: 6000, ftype: 'highpass', vol: 0.16, delay, dest });
    Snd.tone(tuneHz(chordNote(r, k), 1), 0.12, { type: 'triangle', vol: 0.06, delay, dest });
  } },
  balloon: { pose: 'tel', lv: 2.43, play(r, k, dest, delay) { // balon lastiği
    const f = tuneHz(chordNote(r, k), -1);
    Snd.tone(f, 0.16, { type: 'triangle', vol: 0.16, slide: f * 1.5, vib: [30, 20], delay, dest });
  } },
  paint: { pose: 'zil', lv: 1.32, play(r, k, dest, delay) { Snd.tone(tuneHz(chordNote(r, k)), 0.3, { vol: 0.17, delay, dest }); } },
  thx: { pose: 'tel', lv: 2.79, play(r, k, dest, delay) { // kalpli gitar
    const f = r - (r > 5 ? 12 : 0);
    [0, 4, 7].forEach((q, i) => Snd.tone(tuneHz(f + q), 0.22, { type: 'triangle', vol: 0.06, delay: delay + i * 0.012, dest }));
  } },
  dev: { pose: 'ufle', lv: 0.58, play(r, k, dest, delay) { // horultu tubası
    Snd.tone(tuneHz(r, -2), 0.3, { type: 'sawtooth', vol: 0.3, filter: 600, vib: [20, 5], hold: true, delay, dest });
  } },
  magara: { pose: 'zil', lv: 1.7, play(r, k, dest, delay) { Snd.tone(tuneHz(chordNote(r, k), 1), 0.4, { vol: 0.1, delay, dest }); } },
  rakun: { pose: 'salla', lv: 1.5, play(r, k, dest, delay) { // kıkırdayan marakas
    Snd.animal({ delay, dur: 0.07, vol: 0.2, att: 0.005, rel: 0.03, f: [[0, 900], [1, 700]], fo: [[1500, 5, 1], [2800, 7, 0.6]], dest });
  } },
  misir: { pose: 'salla', lv: 3.19, play(r, k, dest, delay) { Snd.noise(0.05, { freq: 5200, ftype: 'bandpass', vol: 0.3, delay, dest }); } },
};
Object.assign(INST, {
  devgul: INST.dev,
  corap: INST.dev,
  biber: INST.fell,
  cilek: INST.paint,
  limon: Object.assign({}, INST.balloon, { pose: 'ufle' }),
  sakiz: Object.assign({}, INST.wash, { pose: 'vur' }),
});
// dokunma alanı, drawTool'un biriminde: ortasından geçen çizginin iki ucu ve yarı kalınlığı
const TOOL_HIT = {
  ufle: [-26, 0, 14, 0, 40],
  vur: [-12, -2, 12, -2, 42],
  salla: [0, -16, 0, 40, 38],
  tel: [-54, 0, 70, 0, 36],
  zil: [0, -44, 0, 20, 50],
};
const SLOT = ['x...x...x...x.x.', '..x...x...x...xx', 'x.xxx.xxx.xxx.x.', '....x.......x.x.']; // kaçıncı katılan hangi boşlukta çalar

const BANDO_SP = 60 / 128 / 2; // bir sekizlik (sn), TRACKS.bando ile aynı
const PIC_T = 2.2; // anının resmi baş üstünde bu kadar durur (sn), sonra çalgı olur
const BIG_T = 1.35; // yeni çalgı baş üstünde bu kadar kocaman durur (sn)
const ez = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }; // t, a'dan b'ye giderken 0'dan 1'e yumuşakça

const Orkestra = {
  on: false, dead: false,
  partyStart() {
    Object.assign(this, {
      band: false, mates: [], pos: 0, sync: null, root: 0, first: false, // bando: çalanlar, kaçıncı sekizlik, akorun kökü, ilk orkestralı parti mi
      tune: '', T: [], cut: 0, i: 0, lo: 0, hi: 1, cast: [], hop: [], song: false, hum: null, // ipteki şarkı: i sıradaki nota, cast kimlerin söylediği
      sndT: -9, lastT: -9, n: 0, jam: 0, quiet: 0, wait: 2.5, auto: false, autoT: 0, // son ses ve son nota, kaç nota, kaç sn'dir dokunulmadı
      who: '', run: 0, flop: null, flopAt: -9, flops: 0, // aynı kişi üst üste kaç kez; devrilen
      done: 0, fin: null, finN: 0, back: -1, kick: 0, kicked: -1, bow1: 0, asked: false,
      loan: null, loaned: false, words: [], bulbs: [], lit: 0, heldAt: -1, // heldAt: ses saati dururken bir ses bekletildi (o anki saat)
    });
  },
  partyEnd() { this.band = this.song = false; },
  // hata olunca çağrılır: bando susar, parti eskisi gibi sürer
  stop() {
    if (this.loan) { Raccoon.sit(); for (const g of End.guests) g.turn = 1; }
    Object.assign(this, { band: false, song: false, mates: [], fin: null, flop: null, loan: null, words: [], bulbs: [] });
    for (const g of End.guests || []) g.inst = null;
    if (scene === End && Music.cur === 'bando') Music.play('party');
  },

  // ---- sahnede ne oluyor
  get swing() { return this.pos * Math.PI / 2; }, // vuruşun açısı: her vuruşta bir kez iner
  get boost() { return Math.sin(this.kick * Math.PI); }, // finalde dokununca bir an daha yükseğe
  // kavanoz beklesin: balonun, saklambacın yıldızları ve çıkartmaları şarkının ortasına girmesin
  get busy() { return this.band && !!(this.loan || (this.song && this.i > 0)); },
  // çocuk şu sıra çalıyor: Çizgiş'in kâğıdı tek dokunuşla açılmasın
  get playing() { return this.busy && (!this.song || this.done > 0 || !!this.fin || (this.i > 1 && End.t - this.sndT < 3)); },
  // 🏁 ilk selama kadar sakin bekler, sözlü davet ve kapanış cümlesi de
  partyBusy() { return this.band && !this.finN; },
  // sahne boş: 🏁 çıktı; çıkartma gösterisi, saklambaç ve Çizgiş'in resmi bitti
  get free() {
    return End.phase === 'free' && End.again.visible && !End.reveal && !Story.call(Raccoon, 'partyBusy') && !Story.call(Doodle, 'posing', true);
  },
  // biri anlatıyor ya da yeni çalgısını gösteriyor
  telling() { return End.guests.some(g => g.picT > 0 || (g.instT !== undefined && !g.inst) || (g.inst && g.inst.big > 0)); },
  guest(who) { return End.guests.find(g => g.kind === who && g.state === 'land'); },
  // finaldeki sırası: misafirler 0-3, araba 4, ev sahibi 5, ötekiler SINGERS'ta
  noOf(who) { const g = this.guest(who); return g ? g.no : who === End.host ? 5 : singer(who).no; },
  // söyleyenin durduğu yer: [x, ayağı, gövdesinin yarısı, dokunma yarıçapı]; sahnede değilse null
  spot(who) {
    const g = this.guest(who), q = SINGERS[who];
    if (g) return [g.x, g.y - g.hop, End.guestTop(g) * 0.5, 84];
    if (who === End.host) return [HOST.x, HOST.y - End.hostJy, 60, 84];
    if (who === 'araba') return [End.carX, PARTY_CAR.y, 45, 105];
    return q && q.at ? q.at() : null;
  },
  // ağzı: yazı ve madalya oradan çıkar
  mouth(who) {
    const s = this.spot(who);
    if (!s) return { x: CAKE.x, y: 260 };
    const q = this.pose(who, s[0]) || { dx: 0, dy: 0 };
    const top = who === 'araba' ? carTop(car, 0, PARTY_CAR.y, PARTY_CAR.s) : { x: 30, y: s[1] - Math.max(80, s[2] * 2) };
    return { x: s[0] + q.dx + (who === End.host ? -60 : top.x), y: top.y + q.dy };
  },

  // ---- bando
  tunes() {
    if (Drive.theme === 'kar') return ['kizak'];
    const list = ['dahadun', 'tembel', 'ciftlik'];
    if (End.birthday) list.unshift('dogum');
    return list;
  },
  // ilk orkestralı partide ilk şarkı tek dizedir (6 nota): ilk final çabuk gelsin
  nextTune() {
    const list = this.tunes(), t = this.tune = Macera.dealt('sarki').length ? Macera.peek('sarki', list) : list[0], [a, b] = TUNES[t];
    const one = this.first && !this.finN;
    this.T = one ? (t === 'dogum' ? b : a) : a.concat(b);
    Object.assign(this, { cut: one ? 99 : a.length, i: 0, cast: [], hop: [], run: 0 });
    this.lo = Math.min(...this.T.map(q => q[0])); this.hi = Math.max(...this.T.map(q => q[0]));
  },
  // anlattığı anı, baş üstündeki resimden çıkar, kocaman çalgı olur, eline düşer
  drop(g) { if (g.instT === undefined) g.instT = 0; },
  join(g) {
    const m = MEMORY.find(q => q.say === g.line), k = m && INST[m.k] ? m.k : 'thx';
    g.inst = { k, slot: this.mates.length % 4, hit: 1, n: 0, big: BIG_T, out: null };
    g.cake = false; this.mates.push(g);
    if (!this.band) {
      this.band = true; this.pos = 0; this.first = Macera.tick('orkestra') === 1;
      this.asked = !!(Raccoon.pty && Raccoon.pty.seek); // saklambaçta 🏁 daveti zaten söylenir
      Music.play('bando');
    }
    poof(g.x, g.y - 210, 0.5); Snd.tada(); End.hop(g);
  },
  // Music.update her adımda sorar: i. sekizlikte kim çalıyor (d: ne kadar sonra)
  step(i, d, dest) {
    if (End.t - this.lastT >= 2.2 || !this.song) this.root = [0, 5, 7, 0][Math.floor(i / 8) % 4]; // çocuk çalarken eşlik onun notasını izler
    this.sync = { i, at: End.t + d };
    for (const g of this.mates) {
      const q = g.inst;
      if (SLOT[q.slot][i % 16] !== 'x') continue;
      if (!q.out) { q.out = Snd.ac.createGain(); q.out.gain.value = INST[q.k].lv; q.out.connect(dest); }
      INST[q.k].play(this.root, Math.floor(i / 2) + q.slot, q.out, d);
    }
  },

  // ---- çocuğun sesi
  /* f'yi çalıştırır; ses saati durmuşken (telefon çaldı, kilit ekranından dönüldü) sessizce: yoksa çalınanlar birikir, saat yürüyünce hepsi
     birden patlar. Dokunuşun sesi bir kez geçer, çünkü saati çoğu zaman o dokunuş yürütür */
  onClock(f, touched) {
    const ac = Snd.ac; if (!ac || ac.state === 'running') return f();
    const { tone, noise, animal } = Snd, none = () => {};
    if (touched && this.heldAt !== ac.currentTime) { this.heldAt = ac.currentTime; return f(); }
    Object.assign(Snd, { tone: none, noise: none, animal: none });
    try { return f(); } finally { Object.assign(Snd, { tone, noise, animal }); }
  },
  /* Hiç kısılmayan ayrı kanaldan (biri konuşurken yalnız %80). Üstüne melodiyi hep duyuran ince bir çan biner; pes notalar küçük hoparlörde
     kaybolmasın diye biraz daha gürdür. snap: ses sıradaki on altılığa oturur (en çok 0,12 sn sonra), zıplama ve yazı hemen */
  solo(who, n, d, vol = 1, snap = false) {
    const ac = Snd.ac, q = singer(who), late = this.pos * 2 % 1; if (!ac) return;
    const out = End.sfxBus(), g = ac.createGain();
    g.gain.value = q.lv * vol * 1.035 ** (4 - n) * (Voice.left() > 0 ? 0.8 : 1);
    let to = out;
    if (snap && late > 0.3) { to = ac.createDelay(0.5); to.delayTime.value = (1 - late) * BANDO_SP / 2; to.connect(out); }
    g.connect(to); q.sing(n, d, g);
    if (who === 'can') return;
    const bell = ac.createGain(); bell.gain.value = 0.045 * vol; bell.connect(to); SINGERS.can.sing(n, Math.min(d, 0.5), bell);
  },
  // gözle de okunur: tiz notada daha yükseğe zıplar, ağzından sesinin yazısı çıkar (uzun nota uzun yazı)
  act(who, m, n, beats, jump = true) {
    if (jump) this.leap(who, 330 + (n + 5) * 20);
    if (End.playingEvent && who === 'can') return; // çan çalar, yazısı gösteriyi kapatmaz
    const str = longWord(singer(who).word, 1 + Math.round(beats)), size = 40 + Math.min(beats, 2) * 9;
    this.words = this.words.filter(q => q.who !== who).slice(-4);
    this.words.push({ who, str, size, x: m.x + (who === 'araba' ? -120 : this.guest(who) ? 48 : 0), y: m.y - 26 - n * 6, t: 0, w: 0,
      life: clamp(beats * 0.25, 0.8, 1.7), up: beats > 4 ? 0 : 48, col: pick(['#ffd93b', '#ff9ccf', '#6fe3ff', '#9dff6f']), rot: rand(-0.12, 0.12) });
  },
  leap(who, v) {
    const g = this.guest(who), q = SINGERS[who];
    if (g) { g.hv = v; g.sing = 1; if (g.inst) g.inst.hit = 1; }
    else if (who === End.host) End.hostJv = v;
    else if (who === 'araba') { car.squash = -0.35; car.hatV += 260; car.honkT = 0.3; }
    else if (q && q.hop) q.hop(v);
  },
  // çocuğun dokunuşu: who söyler. (x, y) verilmezse kendi ağzından. true: bir ses çıktı
  touch(who, x, y) {
    const ph = End.phase, g = this.guest(who), m = x === undefined ? this.mouth(who) : { x, y };
    if (ph !== 'song' && ph !== 'cheer' && ph !== 'thanks' && ph !== 'free') return false;
    if (End.t - this.sndT < 0.05) return true; // aynı dokunuş: tek ses
    return this.onClock(() => this.answer(who, m, g, ph), true);
  },
  answer(who, m, g, ph) {
    Object.assign(this, { sndT: End.t, quiet: 0, wait: 3.5, auto: false });
    if (ph === 'free') End.idleT = 0;
    if (ph === 'song') {
      if (!End.birthday) { this.chord(who, m, false); return true; }
      // Doğum günü şarkısına aynı perdeden katılır.
      const n = Snd.birthdayAt(End.pt);
      this.solo(who, n, 0.26); this.act(who, m, n, 0.5); this.light(who, m);
      return true;
    }
    if (this.loan && this.loan.st === 'cal' && ++this.loan.taps >= 3) this.tumble();
    if (!g || g.heard) this.open(); // çocuk beklemek istemiyor: şarkı hemen başlar, kalan anılar sonra da anlatılır
    this.hum = null;
    this.sing(who, m);
    if (this.song) this.wait = 7.5; // şarkıyı çalmaya başlayan çocuk düşünüyordur: bando notaları elinden hemen almasın
    return true;
  },
  // sıradaki nota; şarkı yoksa (anılar, kavanoz, final) o anki akordan bir ses. İki parmak birden: ikincisi aynı akordan eşlik eder
  sing(who, m) {
    const play = this.song && !this.fin && this.done <= 0, twin = play && this.i > 0 && End.t - this.lastT < 0.16;
    if (play && !twin) this.next(who, m); else this.chord(who, m, twin);
  },
  chord(who, m, twin) {
    if (!this.band && Music.cur === 'party') this.root = TRACKS.party.roots[Math.floor(Music.step % 64 / 8)];
    const r = this.fin && this.back >= 0 ? this.T[this.back][2] : twin ? this.T[this.i - 1][2] : this.root;
    const n = (r > 5 ? r - 12 : r) + [0, 4, 7, 12, 7, 4][this.jam++ % 6];
    if (this.fin) {
      this.kick = 1; this.kicked = this.noOf(who);
      if (this.fin.k === 'sis') Snd.fart(0, 0.4); else if (this.fin.k === 'ev') Snd.whoosh();
    } else if (!twin) {
      this.light(who, m);
      if (this.triple(who, n, m)) return;
    }
    this.solo(who, n, 0.32, twin || this.fin ? 0.55 : 1, true); this.act(who, m, n, 1);
  },
  // şarkıya girmeyen ses de iz bırakır: ipteki ampullerden birini söyleyenin rengine boyar
  light(who, m) {
    const k = this.lit++ % 12, x = bulbX(k), y = ropeY(x, End.t) + 6, col = singer(who).col, T = 0.45;
    addP({ kind: 'note', x: m.x, y: m.y, vx: (x - m.x) / T, vy: (y - m.y) / T, size: 34, life: T, col, onDone: () => { this.bulbs[k] = col; } });
  },
  next(who, m) {
    const [n, beats, root] = this.T[this.i], end = this.i === this.T.length - 1;
    this.lastT = End.t; this.root = root; this.n++;
    this.cast[this.i] = { who, x: m.x, y: m.y, u: 0 };
    // ilk şarkıda kimse devrilmediyse son notayı söyleyen devrilir
    if (!this.triple(who, n, m, end && !this.finN && !this.flops)) {
      this.solo(who, n, clamp(0.2 + beats * 0.13, 0.22, 0.6), 1, true); this.act(who, m, n, beats);
    }
    this.i++;
    if (end) this.win();
    else if (this.i === this.cut) { // dize sonu: herkes selam verir, şak şak
      this.bow1 = 1; confetti(14); End.hostJv = 420;
      for (const delay of [0.5, 0.72]) Snd.noise(0.05, { freq: 1800, ftype: 'bandpass', vol: 0.5, delay, dest: End.sfxBus() });
    }
  },
  // şarkı tamam: ödül hemen, final az sonra
  win() {
    this.done = 0.8; Macera.mark('sarki', this.tune, this.tunes());
    comic('ŞAHANE!', 640, 355, '#ffd93b', 76); confetti(40); Snd.tada();
    for (const g of End.guests) { g.hv = 620; g.sing = 1; }
    End.hostJv = 560; car.hatV += 500;
  },
  // aynı kişi üst üste üçüncü kez (en çok 8 sn'de bir): nefesi yetmez, upuzun bir nota söyleyip devrilir. force: şimdi olsun
  triple(who, n, m, force) {
    this.run = who === this.who ? this.run + 1 : 1; this.who = who;
    const body = this.noOf(who) === undefined ? End.host : who; // çanın yerine şef devrilir
    if (!force && (this.run < 3 || body !== who || End.t - this.flopAt < 8)) return false;
    Object.assign(this, { flopAt: End.t, run: 0, flop: { who: body, no: this.noOf(body), t: 0 } }); this.flops++;
    this.solo(who, n, 1.15, 1, true); this.act(who, m, n, 7, false);
    return true;
  },

  // ---- parti: anılar → kavanoz → (ödünç çalgı) → şarkı → final → selam → yeni şarkı
  // şarkı ancak sahne boşken, herkes anlatınca ya da çocuk isteyince başlar
  open() {
    if (!this.band || this.song || this.loan || !this.free || this.telling()) return;
    if (!this.tune) this.nextTune();
    if (this.canLoan()) this.borrow(); else this.start();
  },
  start() {
    Object.assign(this, { loan: null, song: true, quiet: 0, wait: 3.5 });
    if (this.finN || !this.first) this.hum = { k: 0, t: 0.5 }; // bando ilk dizeyi mırıldanır; dokununca susar
  },
  partyUpdate(dt) { this.onClock(() => this.tick(dt)); },
  tick(dt) {
    for (const g of End.guests) if (g.instT !== undefined && !g.inst && (g.instT += dt) > PIC_T && !Story.call(Doodle, 'posing')) this.join(g);
    this.kick = Math.max(0, this.kick - dt * 2); this.bow1 = Math.max(0, this.bow1 - dt / 1.1);
    for (const q of this.words) { if (!q.w) this.place(q); q.t += dt; q.y -= dt * q.up / q.life; }
    this.words = this.words.filter(q => q.t < q.life);
    if (this.flop && (this.flop.t += dt) >= 1.9) { this.leap(this.flop.who, 420); Snd.boing(); this.flop = null; }
    if (!this.band) return;
    this.updateBeat(dt);
    if (End.guests.every(g => g.inst)) this.open();
    if (this.loan) this.lend(dt);
    if (this.hum && !End.voice.busy()) this.humming(dt);
    if (this.done > 0 && (this.done -= dt) <= 0) {
      // devrilen kalksın, anlatan bitirsin; o arada madalyalar sırayla zıplar
      if (this.free && !this.flop && !this.telling()) this.finale();
      else { this.done = 0.2; this.hop[Math.floor(this.pos) % this.T.length] = 1; }
    }
    if (this.fin) this.playFinale(dt);
    if (this.free && !this.fin && !this.loan && !this.hum && this.done <= 0 && !End.voice.busy() && !End.voice.pending()) this.show(dt);
  },
  updateBeat(dt) {
    const was = Math.floor(this.pos), S = this.sync;
    this.pos += dt / BANDO_SP;
    // duyulan müziğe yanaş. Ara açıldıysa (ses kapatılıp açıldı, ses saati durdu) iki ölçü içindeki aynı yere tek adımda, hep ileri atla:
    // dans geri sarmasın, titremesin
    const ahead = S && Math.abs(End.t - S.at) < 0.5 ? ((S.i + (End.t - S.at) / BANDO_SP - this.pos) % 16 + 16) % 16 : 0;
    const off = ahead > 8 ? ahead - 16 : ahead;
    this.pos += Math.abs(off) < 0.7 ? off * Math.min(1, dt * 6) : ahead;
    const s = Math.floor(this.pos);
    for (const g of this.mates) {
      const q = g.inst;
      if (s !== was && SLOT[q.slot][(s % 16 + 16) % 16] === 'x') { q.hit = 1; q.n++; }
      q.hit = Math.max(0, q.hit - dt * 6);
      if (q.big > 0 && (q.big -= dt) <= 0) { Snd.pop(); g.hv = 300; }
    }
    if (s !== was && s % 2 === 0) car.squash = Math.max(car.squash, 0.16);
    this.T.forEach((_, k) => {
      const c = this.cast[k];
      this.hop[k] = Math.max(0, (this.hop[k] || 0) - dt * 3);
      if (c && c.u < 1 && (c.u = Math.min(1, c.u + dt / 0.5)) === 1) { this.hop[k] = 1; const f = this.at(k); sparkle(f.x, f.y, 0.4, 5); }
    });
  },
  humming(dt) {
    const h = this.hum; h.t -= dt; if (h.t > 0) return;
    const [n, beats, root] = this.T[h.k];
    this.solo('can', n, 0.4, 0.7); this.root = root; this.lastT = End.t; this.hop[h.k] = 1;
    h.t = beats * 0.3; if (++h.k >= Math.min(this.cut, this.T.length)) this.hum = null;
  },
  // çocuk dokunmuyorsa parti kendi kendine kurulur: kalan anılar, sonra araba ve bando şarkıyı çalar, sonra final (partide bir kez)
  show(dt) {
    this.quiet += dt;
    if (this.auto) {
      if ((this.autoT -= dt) > 0) return;
      this.autoT = this.T[this.i][1] * 0.36;
      const who = this.i % 4 === 3 ? pick(this.mates).kind : 'araba';
      this.sing(who, this.mouth(who));
      return;
    }
    const g = End.guests.find(q => !q.heard);
    if (g && this.quiet >= this.wait) { this.quiet = 0; this.wait = 0.8; End.talk(g); return; }
    if (this.finN) {
      if (!this.asked && End.closed && this.quiet > 6) { this.asked = true; End.voice.say('Bayrağa bas, yine yarışalım!', 1, { ttl: 6 }); }
    } else if (this.song && this.quiet >= this.wait) { this.auto = true; this.autoT = 0; }
  },
  finale() {
    const list = Object.keys(FINALE).filter(k => k !== 'dev' || Macera.times('dev'));
    const k = Macera.dealt('final').length ? Macera.peek('final', list) : 'pasta';
    Macera.mark('final', k, list);
    Object.assign(this, { fin: { t: 0, k }, back: -1, kick: 0 }); Snd.fanfare(End.sfxBus());
  },
  // final boyunca bando çocuğun şarkısını baştan çalar: her notayı çocuğun seçtiği söyler
  playFinale(dt) {
    const F = FINALE[this.fin.k], t0 = this.fin.t, t = this.fin.t += dt, T = this.T;
    for (const [at, f] of F.at) if (t0 < at && t >= at) f();
    const spb = Math.min(0.3, (F.len - 0.3) / T.reduce((a, q) => a + q[1], 0)); let at = 0.05;
    T.forEach(([n, beats, root], k) => {
      if (k > this.back && t >= at) {
        const who = (this.cast[k] || { who: 'can' }).who;
        this.back = k; this.root = root; this.lastT = End.t; this.hop[k] = 1;
        this.solo(who, n, clamp(beats * spb, 0.18, 0.5));
        if (this.spot(who)) this.act(who, this.mouth(who), n, beats);
      }
      at += beats * spb;
    });
    if (t >= F.len) this.bow();
  },
  // selam: herkes aynı anda son akoru söyler (ilkinde birer yıldız da atar); ipte yeni şarkı başlar
  bow() {
    this.fin = null; this.finN++; this.auto = false; this.bow1 = 1; End.idleT = 0;
    Snd.tada(); confetti(50); comic('BRAVO!', 640, 355, '#9dff6f', 76);
    End.guests.forEach((g, i) => {
      g.sing = 1; this.solo(g.kind, [0, 4, 7, 12][i % 4], 0.7, 0.6);
      const onDone = () => { End.stars++; End.starPulse = 1; Snd.ding(); };
      if (this.finN === 1) addP({ kind: 'flystar', sx: g.x, sy: g.y - 80, tx: 60, ty: 52, t: 0, dur: 0.6 + i * 0.12, life: 2, onDone });
    });
    this.nextTune(); this.start(); this.hum.t = 2.4;
    // BRAVO'dan sonra: 💬'sı kalan biri anlatıp bandoya katılır; kimse kalmadıysa her ikinci selamda biri adını söyler
    const g = End.guests.find(q => q.wants && !q.heard) || End.guests.find(q => !q.heard), h = End.guests[this.finN / 2 % End.guests.length];
    if (g) End.later.push({ t: 1.1, f: () => End.talk(g) });
    else if (h) End.voice.say(FRIENDS[h.kind].sayHi, 1, { ttl: 2 });
  },

  // ---- ödünç çalgı: çift numaralı yarışların partisinde, şarkıdan önce Fındık bir çalgıyı kapıp saklanır ve orada çalar.
  // Dokununca, üç dokunuş sonra (yerinden düşer) ya da 5 sn sonra kendiliğinden geri verir, bandoya katılır
  canLoan() {
    const q = Raccoon.pty;
    return !this.loaned && !this.first && !Raccoon.dead && Story.race > 0 && Story.race % 2 === 0 && Macera.times('findik') > 0 && !(q && q.seek);
  },
  borrow() {
    const g = pick(this.mates), roof = (Raccoon.pty && Raccoon.pty.st === 'table') || Math.random() < 0.5;
    Raccoon.leave(); this.loaned = g.lent = true;
    this.loan = { g, st: 'kap', t: 0, taps: 0, x: g.x + 34, y: g.y - 70,
      to: roof ? [End.carX, carTop(car, End.carX, PARTY_CAR.y, PARTY_CAR.s).y + 14] : [CAKE.x, 580] };
    Snd.chitter(); poof(g.x + 34, g.y - 100, 0.8);
  },
  tumble() { this.loan.st = 'dus'; this.loan.t = 0; Snd.wiu(); End.voice.say('Eyvah!', 1, { ttl: 1, who: 'findik' }); },
  // o an durduğu yerden masaya sıçrar
  give(say) {
    const L = this.loan; Object.assign(L, { st: 'geri', t: 0, fx: L.x, fy: L.y });
    if (say) End.voice.say(say, 1, { ttl: 1.5, who: 'findik' });
  },
  lend(dt) {
    const L = this.loan, side = L.st === 'cal' && L.x < 450 ? -1 : 1, was = L.t; L.t += dt;
    for (const g of End.guests) g.turn = lerp(g.turn || 1, side, Math.min(1, dt * 9)); // arkadaşlar ona bakar
    if (L.st === 'kap') { // çalgıyla saklanacağı yere sıçrar
      const u = ez(L.t, 0.55, BIG_T); L.x = lerp(L.g.x + 34, L.to[0], u); L.y = lerp(L.g.y - 70, L.to[1], u) - Math.sin(u * Math.PI) * 150;
      if (u >= 1) { L.st = 'cal'; L.t = 0; Snd.thud(); }
    } else if (L.st === 'cal') {
      const col = pick(['#ff6fb5', '#3d8bff', '#9b5de5']);
      if (Math.floor(L.t * 2.13) !== Math.floor(was * 2.13)) addP({ kind: 'note', x: L.x, y: L.y - 90, vx: rand(-60, 60), vy: -90, size: 34, life: 1, col });
      if (L.t > 5 && !End.voice.busy()) this.give('Hi hi!');
    } else if (L.st === 'dus') { // sallanır, takla atıp yere düşer
      const u = clamp((L.t - 0.35) / 0.5, 0, 1); L.x = L.to[0] + u * 90; L.y = lerp(L.to[1], 655, u * u) - Math.sin(u * Math.PI) * 40;
      if (was < 0.85 && L.t >= 0.85) { Snd.thud(); Snd.boing(); poof(L.x, L.y - 10, 0.9); }
      if (L.t > 1.35) this.give();
    } else {
      const u = ez(L.t, 0, 0.9); L.x = lerp(L.fx, RAC_X, u); L.y = lerp(L.fy, RAC_Y, u) - Math.sin(u * Math.PI) * 90;
      if (L.t < 0.9 || !this.free) return;
      L.g.lent = false; for (const g of End.guests) g.turn = 1;
      this.leap(L.g.kind, 560); Snd.tada(); poof(L.x, L.y - 40, 0.6); Raccoon.sit(); this.start();
    }
  },

  // ---- dokunma: End'den önce bakılır. Çalgıyı kapan Fındık; finalde yerinden oynayanlar, çizildikleri yerde
  grab(p) {
    const L = this.loan;
    if (L && L.st === 'cal' && Math.hypot(p.x - L.x, p.y - L.y + 45) < 85) {
      this.give('Yakalandım!'); Snd.squeak(); sparkle(L.x, L.y - 50, 1, 14); this.quiet = 0; End.idleT = 0;
      return true;
    }
    const hint = this.hintAt(), friend = hint && this.guest(hint.who); // "bir arkadaşa dokun" balonu: resimdeki söyler
    if (friend && Math.hypot(p.x - hint.x, p.y - hint.y) < 50) { End.pokeGuest(friend); return true; }
    if (!this.fin) return false;
    let best = null, near = 1;
    for (const q of this.figures()) {
      const f = this.guest(q.who), d = Math.min(Math.hypot(p.x - q.x, p.y - q.y), f ? this.toolDist(f, p) : Infinity) / q.r;
      if (d < near) { near = d; best = q; }
    }
    if (!best) return false;
    const g = this.guest(best.who); if (g) g.wants = true; // anısını finalden sonra anlatır
    return this.touch(best.who, best.x, best.y - 40);
  },
  figures() {
    const list = [];
    for (const who of [...Object.keys(SINGERS), 'araba']) {
      const s = this.spot(who); if (!s) continue;
      const [x, y, h, r] = s, q = this.pose(who, x) || { dx: 0, dy: 0, rot: 0, s: 1 }, k = (h - 40) * q.s; // stand() ile aynı hesap
      list.push({ who, x: x + q.dx + Math.sin(q.rot) * k, y: y + q.dy - 40 - Math.cos(q.rot) * k, r: r * q.s });
    }
    const c = this.dancer, h = this.house;
    if (c) list.push({ who: 'can', x: c.x, y: c.y - 90, r: 110 });
    if (h) list.push({ who: 'can', x: 815 + h.dx, y: 330 + h.dy, r: 110 });
    return list;
  },

  // ---- duruşlar
  // söyleyenin finaldeki, devrilirkenki, tempo tutarkenki hâli: { dx, dy, rot, s } (ekran pikseli, ayağına göre) ya da null; x: durduğu yer
  pose(who, x) {
    const no = this.noOf(who), F = this.fin && FINALE[this.fin.k], f = this.flop;
    if (F && F.pose) return F.pose(this.fin.t, no, x);
    if (f && f.no === no) { // şişer, titrer, devrilir, kalkar
      const e = ez(f.t, 0.95, 1.2) * (1 - ez(f.t, 1.65, 1.85)), up = ez(f.t, 0, 0.9) * (1 - ez(f.t, 0.9, 1.1)), isCar = no === 4;
      return { dx: Math.sin(f.t * 50) * 3 * up + e * 14, dy: e * (isCar ? -14 : 12),
        rot: e * (isCar ? -0.3 : 1.45) + (f.t > 1.2 && f.t < 1.65 ? Math.sin(f.t * 30) * 0.12 : 0), s: 1 + up * 0.28 };
    }
    return no > 5 && this.band ? { dx: 0, dy: -Math.abs(Math.sin(this.swing)) * 10, rot: 0, s: 1 } : null;
  },
  // duruşu ctx'e uygular; (x, y): ayağının ctx'teki yeri
  stand(who, x = 0, y = 0) {
    const s = Story.call(this, 'spot', who), q = s && Story.call(this, 'pose', who, s[0]); if (!q) return;
    ctx.translate(x + q.dx, y + q.dy - 40); ctx.rotate(q.rot); ctx.scale(q.s, q.s); ctx.translate(-x, 40 - y);
  },
  // çalan arkadaşın dansı: [dikey kayma, dönme]
  dance(g) {
    if (!this.band) return [0, 0];
    const on = g.inst ? 1 : 0.35, bw = Math.sin(this.bow1 * Math.PI);
    return [-Math.abs(Math.sin(this.swing)) * 16 * on * (1 - bw), Math.sin(this.swing + (g.inst ? g.inst.slot : 0)) * 0.09 * on * (1 - bw) - bw * 0.55];
  },
  // çalgıyı tutan kolların açıları (drawFriend: ön, arka)
  arms(g) {
    const q = g.inst; if (!q) return null;
    const h = q.hit, w = q.n % 2, PI = Math.PI;
    if (q.big > 0.25) return [-PI / 2 - 0.25, -PI / 2 + 0.25];
    if (g.lent) return [PI / 2 + 0.5, PI / 2 - 0.4];
    switch (INST[q.k].pose) {
      case 'ufle': return [PI + 0.35, null];
      case 'vur': return [PI + 0.35 - (w ? h * 0.9 : -0.2), PI + 0.2 + (w ? -0.2 : h * 0.9)];
      case 'salla': return [-PI / 2 - 0.45 + Math.sin(h * 9) * 0.3, -PI / 2 + 0.5 - h * 0.3];
      case 'tel': return [PI / 2 + 0.7 - h * 0.6, null];
      default: return [PI - 0.1 + h * 0.7, null];
    }
  },

  // ---- finalin sahnesi
  get stage() { return this.fin ? FINALE[this.fin.k] : {}; },
  get dancer() { const F = this.stage; return F.cake ? F.cake(this.fin.t) : null; }, // masadan inen pasta: { x, y, rot, s, face }
  get house() { const F = this.stage; return F.house ? F.house(this.fin.t) : null; }, // uçan ev: { dx, dy, fire }
  // drawWorld'e: tepelerin ardında uyanan dev ve önünden çekilen ağaçlar
  far(t) {
    const F = this.stage; if (!F.far) return null;
    const T = this.fin.t, x = GARDEN * 0.55, k = Math.min(ez(T, 0, 0.4), 1 - ez(T, 4.4, 4.8)) * 0.999;
    return { behind: () => Story.call(this, 'drawFar', t), gap: { from: x - 60, to: x + 330, k } };
  },
  drawFar(t) { this.stage.far(this.fin.t, t); },

  // ---- çizim
  partyDraw(layer, t) {
    if (layer === 'back') this.drawDancer(t);
    else if (layer === 'front') { this.drawSong(t); if (this.loan) this.drawLoan(t); }
    else if (layer === 'jar') { this.drawFlying(); this.drawHint(t); }
    else if (layer === 'hud') this.drawWords();
  },
  drawDancer(t) {
    const q = this.dancer; if (!q) return;
    const k = 2.1 * Math.min(1, q.face * 2 + 0.01);
    ell(q.x, 560, 110, 14, 0, 'rgba(0,0,0,0.2)');
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.scale(q.s, q.s);
    End.drawDessert(t);
    ctx.translate(0, 14); ctx.scale(k, k); drawCakeFace(t, Math.sin(t * 4), 0, 0, 0.6 + Math.abs(Math.sin(t * 8)) * 0.4);
    ctx.restore();
  },
  // şarkının k. notasının yeri: ilk dize düğmelerin solunda, ikincisi sağında, ipten sarkar; tiz nota daha yukarıda (ezgi göze de görünür)
  at(k) {
    const right = k >= this.cut, j = right ? k - this.cut : k, m = right ? this.T.length - this.cut : Math.min(this.cut, this.T.length);
    const a = right ? 818 : 142, b = right ? 1104 : 448, x = (a + b) / 2 + (j - (m - 1) / 2) * Math.min(58, (b - a) / (m - 1)), top = ropeY(x, End.t);
    return { x, top, y: top + 26 + (this.hi - this.T[k][0]) / (this.hi - this.lo || 1) * 24 };
  },
  // her nota, onu söyleyenin yüzü olan bir madalya; sıradaki yer sarı halkayla atar
  drawSong(t) {
    if (!this.song) return;
    const b = Math.abs(Math.sin(this.swing));
    this.T.forEach((_, k) => {
      const c = this.cast[k], { x, y, top } = this.at(k), h = this.hop[k] || 0;
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, y - 8); ctx.stroke();
      if (c && c.u >= 1) this.medal(x, y - Math.sin(h * Math.PI) * 14, 28 * (1 + h * 0.3), c.who, t);
      else if (k === this.i && !this.fin && !this.hum) {
        const r = 24 + b * 6;
        ctx.lineWidth = 13; circ(x, y, r, '#fffbe0', true); ctx.lineWidth = 7; ctx.strokeStyle = '#ffd21f'; circ(x, y, r, null, true);
        text('♪', x, y + 1, 28, '#ff6fb5', { stroke: OUT, lw: 4, font: 'sans-serif' });
      } else { ctx.lineWidth = 4; circ(x, y, 12 + h * 10, '#fff', true); circ(x, y, 6 + h * 8, '#ffd21f'); }
    });
  },
  medal(x, y, r, who, t, rot = 0) {
    const q = singer(who);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.lineWidth = 4; ctx.strokeStyle = OUT;
    circ(0, 0, r, '#fff', true); circ(0, 0, r - 5, shade(q.col, 0.45));
    if (typeof q.face === 'function') q.face(r - 5, t); else emoji(q.face, 0, 1, r * 1.25);
    ctx.restore();
  },
  // ağızdan ipe uçan madalyalar
  drawFlying() {
    this.cast.forEach((c, k) => {
      if (c.u >= 1) return;
      const f = this.at(k), u = c.u;
      this.medal(lerp(c.x, f.x, u), lerp(c.y, f.y, u) - Math.sin(u * Math.PI) * 60, lerp(38, 28, u), c.who, End.t, Math.sin(u * 9) * 0.3);
    });
  },
  // vuruşla atan ipucu: ilk üç notaya kadar arabanın üstünde 📯; hep araba çalıyorsa bir arkadaşın yüzü
  hintAt() {
    const g = End.guests[1] || End.guests[0];
    if (!this.song || this.fin || this.done > 0) return null;
    if (this.n < 3) return { x: End.carX + 118, y: 438, who: 'araba' };
    return this.n < 9 && !this.finN && this.cast.every(c => c.who === 'araba') ? { x: g.x + 20, y: 470, who: g.kind } : null;
  },
  drawHint(t) {
    const q = this.hintAt(); if (!q) return;
    const x = q.x, y = q.y - Math.abs(Math.sin(this.swing)) * 12;
    this.bubble(x, y, 40, -25);
    if (q.who === 'araba') { drawSymbol('📯', x, y, 30, t); return; }
    emoji(singer(q.who).face, x - 6, y + 2, 44); text('♪', x + 22, y - 14, 34, '#ff6fb5', { stroke: OUT, lw: 5, font: 'sans-serif' });
  },
  // konuşma balonu; dx: kuyruğunun yana kayması
  bubble(x, y, r, dx) {
    ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(x + dx * 0.6 - 12, y + r * 0.7); ctx.lineTo(x + dx * 1.6 - 4, y + r * 1.45); ctx.lineTo(x + dx * 0.6 + 14, y + r * 0.8); ctx.closePath();
    ctx.fill(); ctx.stroke(); circ(x, y, r, '#fff', true); ctx.fillRect(x + dx * 0.6 - 9, y + r * 0.55, 20, r * 0.25);
  },

  // ---- yazılar: birbirini, 💬'ları, anı resimlerini, düğmeleri ve dans eden pastanın yüzünü örtmez; yeri doluysa en yakın boş yere kayar
  place(q) {
    ctx.font = `800 ${q.size}px ${FONT}`;
    q.w = ctx.measureText(q.str).width * 0.56 + 6; // yarı genişliği, büyüyerek çıkışı dahil
    const h = q.size * 0.56, full = this.blocks(q), X = clamp(q.x, q.w + 12, W - q.w - 12), Y = q.y;
    // o yer ne kadar dolu (yazı ömrü boyunca up kadar yükselir) · asıl yerinden ne kadar uzak
    const cost = (x, y) => full.reduce((a, [x0, y0, x1, y1]) => a + Math.max(0, Math.min(x + q.w, x1) - Math.max(x - q.w, x0))
      * Math.max(0, Math.min(y + h, y1) - Math.max(y - q.up - h, y0)), 0) * 9 + Math.hypot(x - X, y - Y);
    let best = Infinity;
    for (let i = -6; i <= 6; i++) for (const y of [Y, Y - 45, Y - 90, Y - 135, Y - 180, Y - 225, Y + 45, 690]) { // 690: ayakların önü, son çare
      const x = clamp(X + i * 50, q.w + 12, W - q.w - 12), c = y < 60 || y > 692 ? Infinity : cost(x, y) + (y === 690 ? 120 : 0);
      if (c < best) { best = c; q.x = x; q.y = y; }
    }
  },
  // yazının örtmemesi gereken yerler: [x0, y0, x1, y1]
  blocks(me) {
    const at = (x, y, rx, ry = rx) => [x - rx, y - ry, x + rx, y + ry];
    const c = this.dancer, L = this.loan, hint = this.hintAt(), sheet = Story.call(Doodle, 'sheetBox');
    const list = this.words.filter(q => q !== me && q.w).map(q => at(q.x, q.y, q.w, q.size * 0.56)), own = this.spot(me.who), F = this.flop;
    list.push([0, 100, 126, 275]); // kavanoz
    if (own) list.push(at(own[0], own[1] - own[2], F && F.who === me.who ? 100 : 40, own[2]));
    for (const g of End.guests) {
      if (!g.heard || g.picT > 0) list.push(at(g.x + 12, g.y - End.guestTop(g) - 80, 54, 68));
      if (g.inst && g.inst.big > 0) list.push(at(g.x, g.y - End.guestTop(g) - 74, 88, 80));
      if (g.lent && L && L.st === 'cal') list.push(at(g.x + 10, g.y - End.guestTop(g) - 76, 46, 60));
    }
    for (const b of End.buttons()) if (b.visible) list.push(at(b.x, b.y, b.r));
    for (const q of P) if (q.kind === 'burst') list.push(at(q.x, q.y, q.size));
    if (this.song) list.push([112, 60, 478, 176], [788, 60, 1134, 176]); // ipteki şarkı
    if (this.song && !this.fin && this.i > this.T.length - 3) list.push([540, 265, 740, 450]); // ŞAHANE! oraya çıkacak
    if (c) list.push(at(c.x, c.y - 90, 100, 100), [530, 340, 740, 530]); // dans eden pasta ve ineceği yer
    if (L && L.st !== 'geri') list.push(at(L.x, L.y - 50, 60));
    if (hint) list.push(at(hint.x, hint.y, 46, 60));
    if (sheet) list.push(sheet);
    return list;
  },
  drawWords() {
    for (const q of this.words) if (q.w) {
      const k = q.t < 0.12 ? easeOut(q.t / 0.12) * 1.1 : Math.max(1, 1.1 - (q.t - 0.12));
      ctx.save(); ctx.globalAlpha = clamp((q.life - q.t) / 0.2, 0, 1); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.scale(k, k);
      text(q.str, 0, 0, q.size, q.col, { stroke: OUT, lw: q.size * 0.22 }); ctx.restore();
    }
  },

  // ---- çalgıların resmi
  // yeni çalgının üstündeki ışık 0..1: o sürerken öteki 💬'lar çekilir
  get spotlight() { return this.fin ? 1 : Math.max(0, ...this.mates.map(g => ez(g.inst.big, 0, 0.25))); },
  // yeri, arkadaşın kendi biriminde: önce başının üstünde kocaman, sonra elinde
  toolPos(g) {
    const q = g.inst, F = FRIENDS[g.kind], [mx, my] = F.mouth, [ax, ay] = F.arm, h = q.hit, K = 1.5;
    const sw = Math.sin(h * 9), a = -Math.PI / 2 - 0.45 + sw * 0.3;
    const [x, y, r] = {
      ufle: [mx - 6 - 34 * K, my, 0.18 - h * 0.22],
      vur: [-84, -28 * K, 0],
      salla: [ax + Math.cos(a) * F.armLen, ay + Math.sin(a) * F.armLen - 36 * K, -0.3 + sw * 0.4],
      tel: [ax - 14 - 40 * K, ay + 20, 0.35],
      zil: [-98, -44 * K, 0],
    }[INST[q.k].pose];
    const u = 1 - ez(q.big, 0, 0.25), pop = q.big > 0 ? Math.min(1, (BIG_T - q.big) / 0.15) : 1;
    return { x: lerp(-6, x, u), y: lerp(F.top - 120, y, u), r, s: lerp(2.5 * pop, K * (1 + h * 0.12), u), u, pop };
  },
  drawInst(g, t) {
    if (!g.inst || g.lent) return;
    const { x, y, r, s, u, pop } = this.toolPos(g);
    if (u < 1) glow(x, y, 130 * pop, '#fff3a0');
    ctx.save(); ctx.translate(x, y); ctx.rotate(lerp(Math.sin(t * 9) * 0.12, r, u)); ctx.scale(s, s); this.drawTool(g, t); ctx.restore();
  },
  // dokunulan yer (p) arkadaşın çalgısına değiyor mu: değmiyorsa Infinity, değiyorsa gövdelerle yarışacak bir uzaklık (çalgı kendi sahibinin,
  // ama bir gövdenin tam ortası (25 px) yine o gövdenin). Çizimin dönüşümlerini tersinden yürür
  toolDist(g, p) {
    if (!g.inst || g.lent) return Infinity;
    const { x: X, y: Y, r, s, u } = this.toolPos(g), q = this.pose(g.kind, g.x), [sway, tilt] = this.dance(g);
    const [x0, y0, x1, y1, w] = TOOL_HIT[INST[g.inst.k].pose];
    let x = p.x - g.x, y = p.y - g.y + g.hop, k = PARTY_SC * s;
    const unturn = a => { const c = Math.cos(a), n = Math.sin(a); [x, y] = [x * c + y * n, y * c - x * n]; };
    if (q) { x -= q.dx; y -= q.dy - 40; unturn(q.rot); x /= q.s; y = y / q.s - 40; k *= q.s; }
    x /= -PARTY_SC * (g.turn || 1); y = y / PARTY_SC - sway; unturn(tilt);
    x -= X; y -= Y; unturn(r * u); x /= s; y /= s;
    const v = clamp(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1);
    const d = Math.hypot(x - lerp(x0, x1, v), y - lerp(y0, y1, v));
    return d < w ? 25 + d * k * 0.2 : Infinity;
  },
  // çalgının kendisi, ortası (0, 0)'da; üstünde anının resmi
  drawTool(g, t) {
    const q = g.inst, h = q.hit, paint = FRIENDS[g.kind].party, icon = r => this.drawIcon(g.ico, r, t);
    ctx.save(); ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 5;
    switch (INST[q.k].pose) {
      case 'ufle': // anının ucunda pirinç boru; çalarken ses çizgileri
        ctx.translate(34, 0); ink('M-34 -9 L-62 -30 Q-72 0 -62 30 L-34 9Z', fade(-28, 28, '#fff2a0', '#ffc531', '#f08a24'), OUT, 5);
        ell(-63, 0, 8, 29, 0, '#b4621d', true);
        if (h > 0.1) for (const a of [-0.4, 0, 0.4]) {
          ctx.save(); ctx.globalAlpha *= h; ctx.translate(-78, 0); ctx.rotate(a); ink('M0 0 H-18', null, OUT, 6); ctx.restore();
        }
        ctx.translate(-22, 0); icon(27); break;
      case 'vur': // davul
        ctx.translate(0, 26); ctx.scale(1 + h * 0.1, 1 - h * 0.16);
        ink('M-38 -48 L-30 0 Q0 9 30 0 L38 -48Z', fade(-48, 0, paint, shade(paint, -0.25)), OUT, 5); ell(0, -48, 38, 11, 0, '#fff6e0', true);
        ctx.translate(0, -21); icon(19); break;
      case 'salla': // marakas
        ink('M0 42 V6', null, OUT, 13); ink('M0 42 V6', null, '#c47f3a', 6); ctx.translate(0, -16); icon(30); break;
      case 'tel': // gitar
        ctx.translate(50, 0); ink('M-20 -6 H-92 V6 H-20Z', '#a0612b', OUT, 5); box(-108, -11, 20, 22, 5, '#ff6b81', OUT, 5);
        ink('M-34 0 C-34 -26 -8 -26 0 -18 C14 -34 44 -26 42 0 C44 26 14 34 0 18 C-8 26 -34 26 -34 0Z', fade(-26, 26, '#ffd98a', '#e08a3c'), OUT, 5);
        ctx.save(); ctx.translate(8, 0); icon(17); ctx.restore(); ink('M-90 -2 L-10 -2 M-90 3 L-10 3', null, '#ffffffcc', 2); break;
      case 'zil': // üç çan
        ctx.translate(0, 44); ink('M-40 0 V-66 H40 V0', null, OUT, 12); ink('M-40 0 V-66 H40 V0', null, '#c47f3a', 5);
        ['#ff6fb5', '#ffd23f', '#58d7ff'].forEach((col, k) => {
          ctx.save(); ctx.translate(-24 + k * 24, -64); if (q.n % 3 === k) ctx.rotate(Math.sin(h * 8) * 0.35);
          ink('M-10 34 Q-9 6 0 6 Q9 6 10 34Z', col, OUT, 4); circ(0, 37, 4, OUT); ctx.restore();
        });
        ctx.translate(0, -88); icon(20); break;
    }
    ctx.restore();
  },
  drawIcon(ico, r, t) {
    ctx.save();
    if (ico === 'mud') { circ(-2, 2, r * 0.7, '#7a4a1e', true); circ(r * 0.3, -r * 0.3, r * 0.2, '#9a6a3a'); }
    else if (TOPS[ico]) drawTopping(ico, 0, 0, r * 0.9, t);
    else if (typeof ico === 'function') { circ(0, 0, r, '#fff', true); ctx.clip(); ctx.scale(r / 43, r / 43); ico(t); }
    else emoji(ico, 0, 0, r * 2);
    ctx.restore();
  },
  // çalgıyı kaçırırken, saklandığı yerde, düşerken, geri verirken
  drawLoan(t) {
    const L = this.loan, g = L.g, play = L.st === 'cal', b = play ? Math.abs(Math.sin(this.swing)) : 0, fall = L.st === 'dus' ? L.t : 0;
    const rot = fall ? Math.sin(Math.min(fall, 0.35) * 40) * 0.15 + clamp((fall - 0.35) / 0.5, 0, 1) * TAU : 0;
    if (play) glow(L.x, L.y - 45, 95 + b * 14, '#fff3a0');
    drawRaccoon(L.x, L.y - b * 8, 0.86, t, { arms: 'cheer', mouth: fall ? 'o' : 'happy', eyes: fall ? 'wide' : 'normal', rot,
      legs: play || fall > 0.85 ? 'stand' : 'hang', squash: fall > 0.85 ? Math.max(0, 1 - (fall - 0.85) * 4) : 0 });
    // çalgı: önce sahibinin elinden Fındık'a, sonunda döne döne geri
    const home = [g.x + 45, g.y - 60], his = [L.x - 46, L.y - 42 - b * 8], back = L.st === 'geri' ? ez(L.t, 0.1, 0.8) : 0;
    const u = L.st === 'kap' ? 1 - ez(L.t, 0.2, 0.5) : back;
    ctx.save(); ctx.translate(lerp(his[0], home[0], u), lerp(his[1], home[1], u) - Math.sin(back * Math.PI) * 60);
    ctx.rotate(back * TAU + rot); ctx.scale(-0.95, 0.95); this.drawTool(g, t); ctx.restore();
    if (!play) return;
    // çalgısız kalan: başının üstünde aradığı çalgı
    const x = g.x + 10, y = g.y - End.guestTop(g) - 76 - b * 6;
    this.bubble(x, y, 40, -4);
    ctx.save(); ctx.globalAlpha = 0.45; ctx.translate(x, y); ctx.scale(-0.62, 0.62); this.drawTool(g, t); ctx.restore();
    text('?', x + 12, y + 2, 46, '#ff4747', { stroke: '#fff', lw: 7 });
  },
};

/* ---- finaller. len: süre (sn) · at: [an, iş] · çizime sorulanlar (hepsi isteğe bağlı): cake(T) masadan inen pasta · house(T) uçan ev
   far(T, t) tepelerin ardına çizer · pose(T, no, x) sahnedekilerin duruşu. Dokunmak hiçbirini durdurmaz, güçlendirir (kick, boost) */
const FINALE = {
  // pasta masadan atlar, yüzü çıkar, misafirlerin arkasında dans eder
  pasta: {
    len: 4.4,
    at: [
      [0.05, () => Snd.boing()],
      [0.6, () => { Snd.thud(); End.guests.forEach(g => End.hop(g)); }],
      [2.2, () => Snd.yum()],
      [3.7, () => Snd.whee()],
      [4.3, () => { Snd.thud(); poof(CAKE.x, 460, 0.8); }],
    ],
    cake(T) {
      const e = ez(T, 0, 0.6) * (1 - ez(T, 3.7, 4.3)), air = Math.sin(clamp(T / 0.6, 0, 1) * Math.PI) + Math.sin(clamp((T - 3.7) / 0.6, 0, 1) * Math.PI);
      const b = Orkestra.swing, up = Orkestra.boost, on = e >= 1 ? 1 : 0;
      return { x: lerp(CAKE.x, 630, e), y: lerp(468, 556, e) - air * 150 - (Math.abs(Math.sin(b)) * 40 + up * 45) * on,
        rot: Math.sin(b) * (0.16 + up * 0.2) * on, s: 1 + e * 0.1, face: e };
    },
  },
  // üç solukta balon gibi şişerler, süzülürler, sonra "pırrrt" diye havada zikzak çizip yerlerine konarlar. Dokunulan hava kaçırıp döner
  sis: {
    len: 4.4,
    at: [
      [0, () => Snd.whee()],
      [0.45, () => Snd.whee()],
      [0.9, () => Snd.whee()],
      [2.5, () => { Snd.fart(); Snd.fart(0.35, 0.9); Snd.raspberry(); comic('PIIIRT!', 640, 365, '#9dff6f', 84); }],
      [4.2, () => Snd.thud()],
    ],
    pose(T, no, x) {
      if (no === 5 || no === undefined) return null; // ev sahibi yönetir
      const up = ez(T, 0.9, 2.2), z = clamp((T - 2.5) / 1.7, 0, 1), air = up * (1 - z), wild = Math.sin(z * Math.PI);
      const pk = Orkestra.kicked === no ? Orkestra.kick : 0;
      const puff = Math.min(1, (Math.min(3, Math.floor(T / 0.45)) + ez(T % 0.45, 0, 0.2)) / 3), big = 1 + 0.55 * puff * (1 - ez(T, 2.5, 3.6));
      const dx = Math.sin(z * TAU * 2 + no * 1.7) * 190 * wild, spin = z > 0 && z < 1 ? z * TAU * (no % 2 ? 3 : -3) : Math.sin(T * 3 + no) * 0.14 * up;
      return {
        dx: x < 200 ? Math.abs(dx) : dx, // sahneden çıkmasın
        dy: -air * (90 + no % 3 * 34) - Math.abs(Math.sin(z * TAU * 1.5 + no)) * 170 * wild + Math.sin(T * 4 + no) * 6 * air - Math.sin(pk * Math.PI) * 60,
        rot: pk * TAU + spin, s: big * (1 - pk * 0.25),
      };
    },
  },
  // ev sahibinin evi roket gibi kalkar, balonlarıyla geri iner
  ev: {
    len: 4.6,
    at: [
      [0, () => Snd.noise(1.2, { freq: 260, vol: 0.4, attack: 0.5 })],
      [0.9, () => { Snd.whoosh(); Snd.whee(); comic('VUUUŞ!', 915, 270, '#ff9f1c', 76); }],
      [2.2, () => Snd.wiu()],
      [4.1, () => { Snd.thud(); Snd.ding(); poof(815, 415, 1.2); End.guests.forEach(g => End.hop(g)); }],
    ],
    house(T) {
      const up = T < 0.9 ? 0 : T < 2 ? ((T - 0.9) / 1.1) ** 2 * 720 : 720 * (1 - ez(T, 2.2, 4.1));
      return { dx: T < 0.9 ? Math.sin(T * 60) * 5 * T : T > 2 ? Math.sin(T * 3) * 26 * (1 - ez(T, 3.4, 4.1)) : 0,
        dy: -up - Orkestra.boost * 46 * (up ? 1 : 0.4), fire: (T > 0.5 && T < 2) || Orkestra.kick > 0 };
    },
  },
  // gürültüye dev uyanır, tepenin ardından bakar, kahkahasıyla herkes zıplar (devle tanıştıktan sonra)
  dev: {
    len: 4.8,
    at: [
      [0, () => Snd.noise(0.8, { freq: 220, vol: 0.4, attack: 0.2 })],
      [1.3, () => End.voice.say('Ha ha ha!', 0, { ttl: 0.6, who: 'dev' })],
      ...[1.4, 1.9, 2.4, 2.9].map(at => [at, () => Snd.thud()]),
    ],
    far(T, t) {
      const k = ez(T, 0, 0.6) * (1 - ez(T, 4.2, 4.8)), face = T < 1.2 ? 'wow' : T < 3.4 ? 'laugh' : 'smile';
      const shake = face === 'laugh' ? Math.abs(Math.sin(T * TAU)) * 10 : 0;
      drawFarGiant(150, 425 + (1 - k) * 320 - shake, 0.6, t, face, { wave: clamp((T - 3.4) / 0.25, 0, 1), look: 0.8, mouth: 0.9 });
    },
    pose(T, no) {
      if (no === undefined) return null;
      const u = T > 1.4 && T < 3.4 ? Math.abs(Math.sin((T - 1.4) * TAU)) : 0;
      return { dx: 0, dy: -u * (60 + (no + 2) % 3 * 26 + Orkestra.boost * 60), rot: u * (no % 2 ? 0.12 : -0.12), s: 1 };
    },
  },
};
Orkestra.partyStart();

// ---------------- Bitiş: davetiyedeki etkinlik, ikram, anılar ve orkestra
const PARTY_SPOTS = [450, 570, 690, 810], PARTY_Y = 650, PARTY_SC = 0.62;
const PARTY_CAR = { x: 250, y: 610, s: 0.8 }, CAKE = { x: 1000, y: 400 }, HOST = { x: 1170, y: 640, s: 0.7 }, JAR = { x: 64, y: 232 };
// süs ipinin x'teki yüksekliği (iki yay) ve ondaki 12 ampulün yeri
const ropeY = (x, t) => { const seg = x > 640 ? 1 : 0; return 62 + Math.sin((x - seg * 640) / 640 * Math.PI) * 39 + Math.sin(t * 2 + seg) * 3; };
const bulbX = k => Math.floor(k / 6) * 640 + 55 + k % 6 * 100;
const End = {
  get birthday() { return this.event === BIRTHDAY; },
  get playingEvent() { return !this.birthday && !this.served; },
  get guideX() { return 560 + (this.event.guideX || 0); },
  enter() {
    Object.assign(this, { t: 0, pt: 0, phase: 'arrive', later: [], shown: 0, starPulse: 0, stars: Drive.stars || 0,
      carX: -250, skidded: false, served: false, actionAt: -1, extraAt: -1, nagged: false, quietT: 0, songD: 6, balloons: [], balT: 0, idleT: 0, closed: false,
      keyT: 0, voice: new Narrator(), hostJy: 0, hostJv: 0, beat: -1, hostSliceT: undefined, closeQueued: false, closeSaid: false, bus: undefined,
      sang: false, gagN: 0, gagT: undefined, eggs: [], hostMud: false, pinkT: 0, puddleT: 0, cntA: 1, poured: 0, banked: 0, pourT: 0.6, jarPulse: 0, reveal: null, badge: -1 });
    this.cam = null; // { x, y, k }: sahnenin (x, y) noktası ortada, k kat büyük; göstergeler dışında kalır
    const party = Drive.party || nextParty();
    this.host = party.host;
    this.event = party.event;
    this.candles = this.birthday;
    const src = Drive.tower && Drive.tower.length ? Drive.tower : ANIMALS.filter(k => k !== this.host).map(k => newRider(k));
    this.guests = src.map((r, i) => ({ no: i, kind: r.kind, look: JSON.parse(JSON.stringify(r.look)), mem: Object.assign({}, r.mem),
      state: 'ride', x: 0, y: 0, x0: 0, y0: 0, vx: 0, vy: 0, st: 0, T: 0.6, home: { x: PARTY_SPOTS[i % 4], y: PARTY_Y },
      ly: 0, jy: 0, hop: 0, hv: 0, stepT: 0, heard: false, line: '', pri: 99, cake: false, sliceT: -99, mood: 'idle' }));
    // anılar: her misafir, öncekilerin almadığı en önemli anısını anlatır; yoksa teşekkür eder
    const taken = {}; let adv = 0;
    for (const g of this.guests) {
      const can = MEMORY.filter(q => g.mem[q.k] && !taken[q.k] && !(q.adv && adv >= 2)), rest = can.filter(q => q.adv);
      const m = adv === 1 && rest.length ? pick(rest) : can[0]; // ikinci macera anısı her partide değişsin
      if (m) { taken[m.k] = true; if (m.adv) adv++; g.line = m.say; g.pri = MEMORY.indexOf(m); g.ico = m.ico; } else { g.line = FRIENDS[g.kind].sayThx; g.ico = '❤️'; }
    }
    // 🏁 yine yarış (garajdaki yeşil 🏁 ile aynı), garaj: döner platformdaki kendi araban
    this.again = new Button({ x: 700, y: 200, r: 64, bg: '#40c057', icon: '🏁', visible: false });
    this.garage = new Button({ x: 560, y: 200, r: 56, bg: '#4dabf7', visible: false });
    this.garage.drawIcon = (t, r) => {
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; ell(0, r * 0.42, r * 0.7, r * 0.16, 0, '#b7c0cf', true);
      const mc = { ...car, hat: 0, hatLift: 0, honkT: 0, squash: 0, stickers: [] };
      drawCar(mc, 0, r * 0.42, fitCar(mc, r * 0.0042, r * 1.16), { t });
    };
    car.hatLift = 0; car.hatV = 0;
    partySave(partyN + 1);
    Music.play('party');
    confetti(40);
    Story.partyStart();
    // Yarışın son cümlesi bitmeden başlamaz. O arada oyuna geçildiyse söylenmez.
    this.later.push({ t: 0.3, f: () => this.voice.say(this.event.sayHere, 2, { ttl: 1.5, ok: () => this.phase === 'arrive' || this.phase === 'out' }) });
    this.later.push({ t: 0.9, f: () => {
      if (this.phase !== 'arrive' && this.phase !== 'out') return;
      if (this.birthday) comic('PARTİ!', 640, 300, '#ff6fb5', 80);
      else comic(this.event.title, 560, 204, '#fff6b8', 54);
    } });
  },
  // sahneden çıkınca (🔁/🔧/Enter) şarkı ve fanfar yeni sahnenin üstünde çalmasın
  exit() {
    Snd.cutBuses(); this.bus = undefined;
    Story.party('partyEnd');
    // kavanoza dökülmemiş yıldızlar da kaybolmasın
    for (; this.banked < this.stars; this.banked++) Bank.add();
  },
  // sayaçtaki yıldızlar tek tek kavanoza uçar; kavanoz dolunca yeni çıkartma çıkar
  updateJar(dt) {
    this.jarPulse = Math.max(0, this.jarPulse - dt * 4);
    if (this.reveal) {
      const r = this.reveal; r.t += dt; r.wig = Math.max(0, (r.wig || 0) - dt * 2.5);
      // kavanozdaki yıldızlar fırlayıp çıkartmaya dönüşür
      if (r.t < 0.6 && Math.random() < 0.7) addP({ kind: 'flystar', sx: JAR.x + rand(-20, 20), sy: JAR.y - rand(30, 90), tx: 640 + rand(-30, 30), ty: 330 + rand(-30, 30), t: 0, dur: 0.45, life: 1 });
      if (r.t >= 3.2) { this.reveal = null; this.badge = r.i; this.garage.pulse = true; this.garage.press = 1; Snd.pop(); sparkle(this.garage.x, this.garage.y, 0.8, 10); }
      return;
    }
    if (this.phase !== 'free' || this.shown < this.stars) return;
    if (!this.gagN || this.gagT < 1.4) return; // önce ev sahibinin şakası, sonra kavanoz
    if (this.poured >= this.stars) {
      if (!this.again.visible && this.banked >= this.poured) {
        this.garage.popIn(); this.again.popIn(); Snd.pop(); setTimeout(() => Snd.pop(), 120);
        if (!Story.party('partyBusy')) this.voice.say('Bayrağa bas, yine yarışalım!', 1, { ttl: 6 });
      }
      return;
    }
    this.pourT -= dt; if (this.pourT > 0 || Story.read(Orkestra, 'busy', false)) return;
    this.pourT = this.stars - this.poured > 20 ? 0.04 : 0.06; this.poured++;
    addP({ kind: 'flystar', sx: 60, sy: 52, tx: JAR.x, ty: JAR.y - 80, t: 0, dur: 0.45, life: 2, onDone: () => this.bankOne() });
  },
  bankOne() {
    this.banked++; this.jarPulse = 1;
    addP({ kind: 'text', str: '+1', x: JAR.x + 46, y: JAR.y - 110, vy: -70, size: 26, life: 0.6, col: '#ffd93b', rot: 0 });
    Snd.tone(900 + Bank.stars * 30, 0.06, { type: 'triangle', vol: 0.07 });
    const won = Bank.add();
    if (won < 0) return;
    this.reveal = { i: won, t: 0 }; this.pourT = 0.9;
    Snd.magic(); setTimeout(() => Snd.fanfare(this.sfxBus()), 350);
    confetti(50); sparkle(JAR.x, JAR.y - 70, 1.2, 14);
    this.voice.say('Yeni çıkartma!', 2, { ttl: 4 });
    this.voice.say(STICKER_NAMES[won] + '!', 2, { ttl: 6 });
  },
  drawJarHUD(t) {
    const shake = this.reveal && this.reveal.t < 0.4 ? 1 : 0;
    const s = 1.4 * (1 + this.jarPulse * 0.12);
    const rv = this.reveal, fill = rv && rv.t < 0.6 ? lerp(1, Bank.stars / JAR_CAP, rv.t / 0.6) : Bank.stars / JAR_CAP;
    drawJar(JAR.x, JAR.y, fill, t, s, shake);
    if (this.badge >= 0) { // 🔧 düğmesinin üstünde yeni çıkartma: garajda panoda
      const b = this.garage, k = 1 + Math.sin(t * 6) * 0.08;
      ctx.save(); ctx.translate(b.x + b.r * 0.72, b.y - b.r * 0.72); ctx.scale(k, k);
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; circ(0, 0, 26, '#fff', true); emoji(STICKERS[this.badge], 0, 1, 34); ctx.restore();
    }
    const r = this.reveal; if (!r) return;
    // kavanozdan fırlar, ortada büyür, ışınlar döner; sonra 🔧'ya (garaja) uçar
    const a = clamp(r.t / 0.5, 0, 1), b2 = clamp((r.t - 2.5) / 0.7, 0, 1), ea = easeOut(a), eb = b2 * b2;
    const x = lerp(lerp(JAR.x, 640, ea), this.garage.x, eb), y = lerp(lerp(JAR.y - 80, 330, ea) - Math.sin(a * Math.PI) * 120, this.garage.y, eb);
    const sc = lerp(0.3 + 0.7 * ea + (a < 1 ? Math.sin(a * Math.PI) * 0.3 : 0), 0.25, eb);
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    if (b2 < 1) {
      ctx.save(); ctx.rotate(t * 1.2); ctx.globalAlpha = 0.85 * (1 - b2);
      for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, -230); ctx.lineTo(26, -230); ctx.closePath(); ctx.fillStyle = i % 2 ? '#fff3bf' : '#ffd43b'; ctx.fill(); }
      ctx.restore();
    }
    ctx.lineWidth = 10; ctx.strokeStyle = OUT; circ(0, 0, 110, '#fff', true);
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffb000'; ctx.setLineDash([16, 12]); circ(0, 0, 96, null, true); ctx.setLineDash([]);
    const wg = r.wig || 0; ctx.rotate(Math.sin(t * 5) * 0.12 + Math.sin(wg * 20) * wg * 0.4); ctx.scale(1 + wg * 0.2, 1 + wg * 0.2); emoji(STICKERS[r.i], 0, 6, 130);
    ctx.restore();
  },
  sfxBus() { if (!this.bus) this.bus = Snd.bus(); return this.bus; },
  riding() { return this.guests.filter(g => g.state === 'ride'); },
  serve() {
    this.served = true;
    this.guests.forEach((g, i) => { g.sliceT = -i * 0.15; });
    this.hostSliceT = -this.guests.length * 0.15;
    Story.call(Raccoon, 'serve', this.guests.length + 1); // yalnız ikram sırasında oradaysa
  },
  // İlk dokunuş gösteriyi başlatır. Sonrakiler yalnızca oynatır, süreyi başa sarmaz.
  playEvent(x = 560, y = 330) {
    if (this.phase === 'cake') { this.setPhase('blow'); return; }
    const sang = Story.call(Orkestra, 'touch', 'can', x, y);
    if (this.t - this.extraAt < 0.2) return;
    this.extraAt = this.t;
    if (!sang) this.event.sound();
  },
  // Cake, Fındık, Çizgiş ve orkestra bu akışı paylaşır. cake: davet, blow: hareket, song: gösteri.
  setPhase(p) {
    this.phase = p; this.pt = 0;
    // 🔁/🔧 ancak pasta, şarkı ve ilk anı bitince çıkar: yanlışlıkla dokunup partiyi kaçırmasın
    // (yıldızlar kavanoza dökülüp çıkartma gösterisi de bitince: updateJar)
    if (p === 'out') {
      // en üstteki önce atlar
      this.riding().reverse().forEach((g, k) => { g.launchAt = k * 0.15; });
      this.voice.say('Hoş geldiniz!', 2, { ttl: 1.5, ok: () => this.phase === 'out' || this.phase === 'cake' });
    } else if (p === 'cake') {
      this.voice.say(this.event.sayAct, 2, { ttl: 4, ok: () => this.phase === 'cake' });
    } else if (p === 'blow') {
      // şarkının üstünde ses olmasın: konuşan susar, sıradakiler atılır
      Voice.stop(); this.voice.drop();
      if (this.birthday) {
        this.candles = false; Snd.blow(); Music.stop(); blowCandles(true);
      } else {
        this.actionAt = this.t; this.event.sound();
        if (Story.cake && Story.cake.crystal) Story.call(Cake, 'fireworks');
      }
    } else if (p === 'song') {
      if (this.birthday) { this.songD = Snd.birthday(this.sfxBus()); this.serve(); }
      else this.songD = 4.6;
    } else if (p === 'cheer') {
      if (!this.birthday) this.serve();
      this.voice.say(this.birthday ? FRIENDS[this.host].sayIyi : 'Yuppii!', 2, { now: true });
      confetti(80); Snd.fanfare(this.sfxBus());
      if (this.birthday) Music.play('party');
    } else if (p === 'thanks') {
      let best = null;
      for (const g of this.guests) if (!best || g.pri < best.pri) best = g;
      if (best) this.talk(best);
    } else if (p === 'free') this.idleT = 0;
  },
  // dokununca/tuşa basınca araba gelişini ve inişi atla
  skip() {
    if (this.phase === 'arrive') { this.carX = PARTY_CAR.x; car.squash = 0.4; this.setPhase('out'); }
    else if (this.phase === 'out') for (const g of this.guests) if (g.state !== 'land') this.land(g);
  },
  launch(g) {
    const lay = towerLayout(car, this.carX, PARTY_CAR.y, PARTY_CAR.s, this.riding());
    const p = lay.find(q => q.r === g) || lay.top;
    g.state = 'fly'; g.st = 0; g.x0 = p.x; g.y0 = p.y;
    g.vx = (g.home.x - g.x0) / g.T; g.vy = (g.home.y - g.y0 - 0.5 * 1800 * g.T * g.T) / g.T;
    Snd.whee();
  },
  land(g) {
    g.state = 'land'; g.x = g.home.x; g.y = g.home.y;
    poof(g.x, g.y - 40, 0.6); animalSound(g.kind);
  },
  hop(g) { if (g.hop < 4) g.hv = 560; },
  // misafir anısını ya da teşekkürünü söyler (şarkı sırasında yalnızca zıplar ve ses çıkarır).
  // Kimse yarıda kesilmez: biri anlatırken dokunulan arkadaş sıraya girer, anlatmış olan yalnızca zıplayıp sesini çıkarır.
  talk(g) {
    this.hop(g);
    if (this.phase !== 'thanks' && this.phase !== 'free') { animalSound(g.kind); return; }
    g.stepT = 2.2; Snd.hop(); this.idleT = 0;
    // finalin ortasında anlatmaz: anısının resmi dans edenlerin önüne düşmesin (selamdan sonra anlatır)
    if (!g.heard) { if (!this.voice.has(g.line)) this.voice.say(g.line, 2, { ttl: 20, who: g.kind, ok: () => !Orkestra.fin, f: () => this.heard(g) }); }
    else if (this.voice.busy()) animalSound(g.kind);
    else this.voice.say(FRIENDS[g.kind].sayHi, 2);
  },
  // arkadaşa dokunuldu ya da tuşa basıldı: bir nota söyler. Anısı bekleyen ayrıca anlatır, anlatmış olan bir kez adını söyler
  pokeGuest(g) {
    const sang = Story.call(Orkestra, 'touch', g.kind);
    if (sang && (Orkestra.fin || this.phase === 'song' || this.phase === 'cheer')) return;
    if (!sang || !g.heard) this.talk(g);
    else if (!g.hi && this.phase === 'free' && !this.voice.busy()) { g.hi = true; this.voice.say(FRIENDS[g.kind].sayHi, 2); }
  },
  // anısını anlatmaya başladı
  heard(g) {
    g.heard = true; g.stepT = 2.2; g.picT = PIC_T; // anlatırken başının üstünde anısının resmi; sonra çalgı olur
    Story.call(Orkestra, 'drop', g);
    this.hop(g); this.idleT = 0;
    if (g.ico === '🍌') g.hv = 760; // muzdan düşen daha yüksek zıplar
    if (this.guests.every(q => q.heard) && !this.closed && !this.closeQueued) {
      // son anı bittikten sonra (araya dokunuş girse de onu da bekler)
      this.closeQueued = true; // söylenmesi 🔁/🔧 çıkınca (update)
    }
  },
  close(spoken) {
    if (this.closed) return;
    this.closed = true; this.again.pulse = true;
    if (!spoken) this.voice.say(this.event.sayClose, 2, { ttl: 30 });
  },
  // ev sahibinin kendine özgü şakası (dokununca; partinin sonunda bir kez kendiliğinden)
  // sang: ev sahibi o an şarkının notasını söylüyor, üstüne bir de kendi sesini çıkarmaz
  gag(sang) {
    if (this.gagT !== undefined && this.gagT < 2.2) return;
    this.gagT = 0; this.gagN = (this.gagN || 0) + 1; this.idleT = 0;
    const h = this.host, hx = HOST.x, hy = HOST.y;
    if (!sang) animalSound(h);
    if (h === 'inek') { Snd.whee(); comic('HOOP!', 1000, 200, '#9dff6f', 60); } // pastanın üstünden atlar
    else if (h === 'ordek') { // havuza atlar: herkes ıslanır
      this.hostJv = 820; this.puddleT = 4;
      setTimeout(() => { if (scene === this) { Snd.splash(); setTimeout(() => Snd.splash(), 200); } }, 450); comic('ŞAP!', hx - 80, hy - 200, '#6fe3ff', 60);
      for (let i = 0; i < 50; i++) addP({ kind: 'drop', x: hx + rand(-40, 40), y: hy - 20, vx: rand(-700, 60), vy: rand(-760, -380), g: 1500, size: rand(5, 9), life: 1.3, delay: 0 });
      for (const g of this.guests) { g.stepT = 1.6; g.look.paint = g.look.paint.slice(0, 2); }
    } else if (h === 'tavuk') { // yumurtlar, yumurtadan civciv çıkar
      Snd.pop(); comic('GIDAAK!', hx, hy - 220, '#ffe14d', 60);
      this.eggs = this.eggs || [];
      if (this.eggs.length >= 5) this.eggs.shift();
      const slots = [hx - 70, hx - 120, hx + 60, hx - 170, hx - 30];
      this.eggs.push({ t: 0, x: slots.find(x => !this.eggs.some(e => Math.abs(e.x - x) < 10)) || hx - 70 });
    } else if (h === 'domuz') { // çamura göbekleme: herkese çamur sıçrar
      this.hostJv = 900; setTimeout(() => { if (scene !== this) return; Snd.squelch(); comic('ŞLOP!', hx - 60, hy - 180, '#a0703a', 64);
        for (let i = 0; i < 40; i++) addP({ x: hx + rand(-40, 40), y: hy - 20, vx: rand(-760, 80), vy: rand(-700, -300), g: 1500, size: rand(6, 12), life: 1.2, col: '#7a4a1e' });
        for (const g of this.guests) { g.stepT = 1.6; g.look.mud.push({ u: rand(-0.6, 0.6), v: rand(-0.5, 0.4), r: rand(14, 20) }); }
        this.hostMud = true; }, 600);
    } else if (h === 'koyun') { // yünü pamuk şekere döner, bulutlar uçuşur
      Snd.magic(); comic('PAMUK ŞEKER!', hx - 60, hy - 230, '#ff9ccf', 64);
      for (let i = 0; i < 24; i++) addP({ x: hx + rand(-60, 60), y: hy - rand(40, 120), vx: rand(-120, 60), vy: rand(-160, -60), drag: 0.6, size: rand(14, 26), grow: 8, life: rand(1.4, 2.2), col: pick(['#ffc9e3', '#ff9ccf', '#fff']) });
      this.pinkT = 6;
    }
  },
  cakeTap() {
    this.idleT = 0;
    if (this.birthday) {
      if (!this.candles) { this.candles = true; Snd.magic(); sparkle(CAKE.x, 300, 0.8, 10); return; }
      this.candles = false; Snd.blow(); blowCandles(false);
    } else { Snd.pop(); sparkle(CAKE.x, CAKE.y, 0.7, 6); }
    const g = pick(this.guests.filter(q => q.state === 'land'));
    if (g) { g.sliceT = 0; g.cake = false; setTimeout(() => { if (scene === this) { Snd.tone(300, 0.08, { type: 'square', vol: 0.06, filter: 900 }); Snd.tone(260, 0.1, { type: 'square', vol: 0.06, filter: 900, delay: 0.14 }); this.hop(g); } }, 520); }
  },
  // sang: ev sahibi az önce notasını söyledi (sesini bir daha çıkarmaz)
  hostTalk(sang) {
    if ((this.phase === 'thanks' || this.phase === 'free') && (!this.gagN || Math.random() < 0.6)) { this.gag(sang); return; }
    if (this.hostJy < 4) this.hostJv = 560;
    if ((this.phase === 'thanks' || this.phase === 'free') && !this.voice.busy() && !this.voice.q.length) { Snd.hop(); this.voice.say(FRIENDS[this.host].sayHi, 2); this.idleT = 0; }
    else if (!sang) animalSound(this.host);
  },
  popBalloon(b) {
    this.balloons.splice(this.balloons.indexOf(b), 1);
    Snd.pop(); sparkle(b.x, b.y, 0.8, 8); confetti(10, b.x - 30, b.x + 30, b.y);
    addP({ kind: 'flystar', sx: b.x, sy: b.y, tx: 60, ty: 52, t: 0, dur: 0.75, life: 2, onDone: () => { this.stars++; this.starPulse = 1; } });
    // şarkıyı ve arkadaşların anlattıklarını bölmesin; bando çalarken balon da bir notadır
    if (this.phase === 'free' && !Orkestra.band) this.voice.say(pick(['Pat!', 'Bir balon daha!'])); // laf: kimseyi kesmez, konuşan bitince sığarsa söylenir
  },
  // araba şarkının sıradaki notasını kornasıyla söyler
  honkCar() { if (!Story.call(Orkestra, 'touch', 'araba')) honk(car, this.carX, PARTY_CAR.y, PARTY_CAR.s); Story.party('partyHonk'); },
  update(dt) {
    this.t += dt; this.pt += dt;
    updateCarAnim(car, dt);
    this.starPulse = Math.max(0, this.starPulse - dt * 3);
    for (const l of this.later.slice()) { l.t -= dt; if (l.t <= 0) { this.later.splice(this.later.indexOf(l), 1); l.f(); } }
    this.voice.update(dt);
    const target = Math.min(this.stars, Math.floor(this.t * 25));
    if (target > this.shown) { this.shown = target; if (this.shown % 2 === 0) Snd.tone(800 + Math.min(this.shown, 120) * 8, 0.05, { type: 'triangle', vol: 0.06 }); }
    const ph = this.phase, pt = this.pt;
    if (ph === 'arrive') {
      const u = Math.min(1, pt / 1.2);
      const nx = lerp(-250, PARTY_CAR.x, easeOut(u));
      car.wheelA += (nx - this.carX) / (WHEEL_R[car.wheels] * PARTY_CAR.s); this.carX = nx;
      if (!this.skidded && pt > 0.7) { this.skidded = true; Snd.skid(); for (let i = 0; i < 8; i++) addP({ x: this.carX - 60 + rand(-30, 30), y: PARTY_CAR.y, vx: rand(-160, -40), vy: rand(-90, -20), size: rand(6, 11), grow: 20, life: 0.5, col: 'rgba(200,170,120,0.8)' }); }
      if (u >= 1) { car.squash = 0.5; car.hatV += 300; this.setPhase('out'); }
    } else if (ph === 'out') {
      for (const g of this.guests) if (g.state === 'ride' && pt >= g.launchAt && this.riding().slice(-1)[0] === g) this.launch(g);
      if (this.guests.every(g => g.state === 'land')) this.setPhase('cake');
    } else if (ph === 'cake') {
      // Yönerge ve hatırlatma arasında dokunmaya vakit ver. Dokunmasa da gösteri başlar.
      this.quietT = this.voice.busy() || this.voice.q.length ? 0 : this.quietT + dt;
      if (!this.nagged && pt > 3.8 && this.quietT > 1.2) { this.nagged = true; this.quietT = 0; this.voice.say(this.event.sayHint, 2, { ttl: 0.3, ok: () => this.phase === 'cake' }); }
      if ((pt > 6 && this.nagged && this.quietT > 1) || pt > 11) this.setPhase('blow');
    } else if (ph === 'blow') { if (pt >= 0.6) this.setPhase('song'); }
    else if (ph === 'song') {
      const b = Math.floor(pt / 0.72);
      if (b !== this.beat) { this.beat = b; car.squash = 0.3; const g = this.guests[b % Math.max(1, this.guests.length)]; if (g) this.hop(g); }
      // son uzun notada herkes kendi sesiyle şarkıya katılır
      if (!this.sang && pt >= this.songD - 1.0) {
        this.sang = true;
        this.guests.forEach((g, i) => setTimeout(() => { if (scene === this) { animalSound(g.kind); this.hop(g); } }, i * 90));
        setTimeout(() => { if (scene === this) { animalSound(this.host); this.hostJv = 560; } }, this.guests.length * 90);
        for (let i = 0; i < 14; i++) addP({ kind: 'note', x: rand(420, 1200), y: rand(470, 560), vy: rand(-160, -90), vx: rand(-30, 30), size: rand(30, 42), life: 1.4, col: pick(['#ff6fb5', '#3d8bff', '#9b5de5', '#ff9f1c']) });
      }
      if (Math.random() < dt * 6) addP({ kind: 'note', x: rand(380, 1220), y: rand(420, 560), vy: rand(-80, -40), vx: rand(-20, 20), size: rand(24, 34), life: 1.3, col: pick(['#ff6fb5', '#3d8bff', '#9b5de5', '#ff9f1c']) });
      if (pt >= this.songD) this.setPhase('cheer');
    } else if (ph === 'cheer') { if ((pt >= 1.6 && !this.voice.busy()) || pt >= 4) this.setPhase(Cake.tatLen && !Cake.dead ? 'tat' : 'thanks'); } // ismi kesilmesin
    else if (ph === 'tat') { if (pt >= Cake.tatLen || Cake.dead) this.setPhase('thanks'); } // pastanın tadı: Cake.party… çizer
    else if (ph === 'thanks') { if ((pt >= 2.3 && !this.voice.busy()) || pt >= 8) this.setPhase('free'); } // ilk anı bitsin (Enter kesmesin)
    else if (ph === 'free') {
      this.idleT += dt;
      const busy = this.again.calm = this.garage.calm = !!Story.party('partyBusy'); // saklambaç ve ilk şarkı sürerken bekler
      if (this.closeQueued && !this.closeSaid && this.again.visible && !this.closed && !busy) {
        this.closeSaid = true;
        this.later.push({ t: 1, f: () => this.voice.say(this.event.sayClose, 2, { ttl: 30, ok: () => !this.closed, f: () => this.close(true) }) });
      }
      if (!this.closed && this.idleT > 5 && this.again.visible && !busy) this.close();
    }
    // misafirler
    for (const g of this.guests) {
      g.sing = Math.max(0, (g.sing || 0) - dt * 2); // nota söylerken ağzı açık
      g.st += dt; g.stepT = Math.max(0, g.stepT - dt); g.picT = Math.max(0, (g.picT || 0) - dt);
      if (g.state === 'fly') {
        g.x = g.x0 + g.vx * g.st; g.y = g.y0 + g.vy * g.st + 0.5 * 1800 * g.st * g.st;
        if (g.st >= g.T) this.land(g);
      }
      g.hv -= 1800 * dt; g.hop = Math.max(0, g.hop + g.hv * dt); if (g.hop <= 0) g.hv = Math.max(0, g.hv);
      if (g.sliceT > -9 && g.sliceT < 0.5) { g.sliceT += dt; if (g.sliceT >= 0.5) { g.cake = true; Snd.pop(); } }
      g.mood = ph === 'cheer' || (g.state === 'fly') ? 'yay' : g.stepT > 0 && (ph === 'thanks' || ph === 'free') ? 'wave' : 'idle';
    }
    if (this.hostSliceT !== undefined && this.hostSliceT < 0.5) { this.hostSliceT += dt; }
    if (this.gagT !== undefined) this.gagT += dt;
    this.pinkT = Math.max(0, (this.pinkT || 0) - dt); this.puddleT = Math.max(0, (this.puddleT || 0) - dt);
    for (const e of this.eggs || []) { const was = e.t; e.t += dt; if (was < 1.1 && e.t >= 1.1) { Snd.pop(); Snd.cluck(); sparkle(e.x, HOST.y - 20, 0.5, 6); } }
    if (this.phase === 'free' && !this.gagN && this.pt > 0.4) this.gag(); // bir kez kendiliğinden: partinin son bölümünün başında
    this.hostJv -= 1800 * dt; this.hostJy = Math.max(0, this.hostJy + this.hostJv * dt); if (this.hostJy <= 0) this.hostJv = Math.max(0, this.hostJv);
    if (ph === 'arrive' && Math.floor(pt * 2.5) !== Math.floor((pt - dt) * 2.5)) this.hostJv = 420;
    // uçan balonlar (şarkıdan sonra)
    if (ph === 'song' || ph === 'cheer' || ph === 'tat' || ph === 'thanks' || ph === 'free') {
      this.balT -= dt;
      if (this.balT <= 0 && this.balloons.length < 8) {
        this.balT = 0.8;
        // ortadaki 🔧/🔁 düğmelerinin ve misafirlerin (450/810'dakilerin dokunma alanı ve 💬'si dahil) önünden geçmesin:
        // sağdan ya da soldan yükselir; sağda ev sahibine ve köşedeki ⛶/🔊 düğmelerine değmeden (sallanma ±27 px)
        let x = rand(80, 415); if (x > 325) x += 615;
        // ilk üç nota çıkana kadar arabanın (150-360) ve üstündeki 📯'nın önünden de geçmesin
        const col = pick(['#ff4747', '#ff6fb5', '#3d8bff', '#ffd23f', '#4cc95a', '#9b5de5', '#ff9f1c']);
        if (Orkestra.n + Orkestra.jam > 2 || x < 120 || x > 370) this.balloons.push({ x, y: H + 60, vy: rand(60, 90), ph: rand(0, TAU), col });
      }
    }
    for (const b of this.balloons.slice()) {
      b.y -= b.vy * dt; b.x += Math.sin(this.t * 1.5 + b.ph) * 20 * dt;
      if (b.y < -80) this.balloons.splice(this.balloons.indexOf(b), 1);
    }
    if (Math.random() < 0.08) confetti(1);
    this.updateJar(dt);
    Story.party('partyUpdate', dt);
  },
  drawLawn(t, th) {
    ctx.fillStyle = fade(416, H, th.grass, th.grass2); ctx.fillRect(0, 418, W, H - 418);
    ctx.save(); ctx.translate(0, 293); ctx.scale(1, 0.5);
    drawHills(0, 301, 35, fade(281, 430, '#ffffff24', '#ffffff00'), 0.011);
    ctx.restore();
    for (let i = 0; i < 52; i++) {
      const x = hash(i) * W, y = 453 + hash(i + 43) * 264;
      ell(x, y, 11, 3, 0, '#28386210');
      ell(x, y - 4, 6, 2.5, 0.84, '#efffbd61'); ell(x + 9, y - 5, 7, 3, -0.72, '#efffbd61');
    }
    // toprak yol
    ctx.fillStyle = fade(570, 660, '#efa976', '#ffd391'); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.moveTo(0, 570); ctx.quadraticCurveTo(200, 578, 390, 592); ctx.quadraticCurveTo(410, 615, 390, 640); ctx.quadraticCurveTo(200, 646, 0, 660); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let k = 0; k < 9; k++) circ(hash(k + 70) * 360, 585 + hash(k + 80) * 60, 4 + hash(k) * 4, '#b5854a');
    // çiçekler
    for (let k = 0; k < 46; k++) {
      const x = hash(k + 11) * W, y = 440 + hash(k + 33) * 270;
      if (x < 420 && y > 560 && y < 670) continue;
      const c = ['#ff6fb5', '#ffd23f', '#fff', '#ff4747', '#b388ff'][k % 5], r = 5 + hash(k + 5) * 3;
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + k; circ(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.7, c); }
      circ(x, y, r * 0.55, '#ffb000');
    }
  },
  drawBunting(t) {
    const col = FRIENDS[this.host].party, cols = [col, '#ffd23f', '#ffffff', '#4cc95a'];
    for (let seg = 0; seg < 2; seg++) {
      const x0 = seg * 640, x1 = x0 + 640;
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath();
      for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, ropeY(x, t)); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const x = x0 + 30 + i * 50, y = ropeY(x, t), sw = Math.sin(t * 3 + i) * 0.08;
        ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.lineTo(0, 34); ctx.closePath();
        const flag = cols[(i + seg) % 4];
        ctx.fillStyle = fade(0, 34, flag, shade(flag, -0.13));
        ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
        ink('M-11 5 H11', null, '#ffffff83', 3);
        ctx.restore();
        if (i % 2 === 0) { // ampul; şarkıdan önce söyleyenler kendi rengine boyar
          const k = seg * 6 + i / 2, bx = bulbX(k), by = ropeY(bx, t) + 6, lit = Orkestra.bulbs[k];
          glow(bx, by, (lit ? 36 : 22) + Math.sin(t * 4 + i) * 5, (lit || '#fffca1') + 'de');
          circ(bx, by, lit ? 9 : 6, lit || '#fffadd', true);
        }
      }
    }
  },
  drawEvent(t) {
    const a = this.actionAt < 0 ? 0 : t - this.actionAt;
    const pulse = this.phase === 'cake' ? 1 + Math.sin(t * 5) * 0.035 : 1;
    const extra = Math.min(1, (t - this.extraAt) / 0.72);
    const k = extra < 1 ? Math.sin(Math.PI * extra) : 0;
    ctx.save();
    ctx.globalAlpha *= easeOut(clamp(t / 0.45, 0, 1));
    if (this.phase === 'song') ctx.globalAlpha *= clamp((this.songD - this.pt) / 0.32, 0, 1);
    if (this.phase === 'cake') glow(this.guideX, 330, 174 * pulse, '#fff8b6ee');
    eventArt(560, 330, pulse, 0, () => this.event.play(t, a, k, extra));
    ctx.restore();
  },
  drawDessert(t) {
    const cake = Story.cake && Story.cake.cream ? Story.cake : null;
    drawTieredCake(FRIENDS[this.host].party, this.birthday ? this.candles : null, t, false, cake);
  },
  drawCake(t) {
    ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
    // piknik örtüsü
    ctx.save(); ctx.beginPath(); ctx.moveTo(880, 560); ctx.lineTo(1120, 560); ctx.lineTo(1150, 650); ctx.lineTo(850, 650); ctx.closePath(); ctx.clip();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) { ctx.fillStyle = (r + c) % 2 ? '#fff' : '#ff6b6b'; ctx.fillRect(840 + c * 28 + r * 4, 560 + r * 23, 28, 23); }
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(880, 560); ctx.lineTo(1120, 560); ctx.lineTo(1150, 650); ctx.lineTo(850, 650); ctx.closePath(); ctx.stroke();
    // masa
    for (const lx of [915, 1085]) { ctx.beginPath(); rr(lx - 8, 480, 16, 96, 4); ctx.fillStyle = '#a0612b'; ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); rr(890, 466, 220, 22, 8); ctx.fillStyle = '#c47f3a'; ctx.fill(); ctx.stroke();
    // pasta (şarkı öncesi nabız gibi atar)
    const pulse = this.phase === 'cake' ? 1 + Math.sin(t * 6) * 0.04 : 1;
    ctx.save(); ctx.translate(CAKE.x, 468); ctx.scale(pulse, pulse);
    if (!Story.read(Orkestra, 'dancer', null)) this.drawDessert(t);
    ctx.restore();
  },
  drawHost(t) {
    const F = FRIENDS[this.host], s = HOST.s;
    let ox = 0, oy = 0, rot = 0;
    if (this.host === 'inek' && this.gagT !== undefined && this.gagT < 1.8) { // pastanın üstünden gidip gelir
      const u = this.gagT < 0.9 ? this.gagT / 0.9 : (1.8 - this.gagT) / 0.9;
      ox = -u * 330; oy = -Math.sin(u * Math.PI) * 430; rot = (this.gagT < 0.9 ? -1 : 1) * Math.sin(u * Math.PI) * 0.3;
    }
    ctx.save(); ctx.translate(HOST.x + ox, HOST.y + oy - this.hostJy - (this.phase === 'song' ? Math.abs(Math.sin(this.pt * Math.PI / 0.24)) * 14 : 0));
    Orkestra.stand(this.host); ctx.rotate(rot); ctx.scale(s, s);
    ell(0, 0, 80, 14, 0, 'rgba(0,0,0,0.2)');
    // balon demeti (biri elinde)
    for (let i = 0; i < 2; i++) {
      const bx = F.arm[0] + 12 + (i ? 40 : -20) + Math.sin(t * 2 + i) * 5, by = F.top - 150 - i * 30;
      ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(F.arm[0] + 20, F.arm[1] - F.armLen); ctx.lineTo(bx, by + 34); ctx.stroke();
      drawBalloon(bx, by, i ? '#ffd23f' : '#4cc95a');
    }
    const conduct = Orkestra.band && this.phase === 'free'; // bandonun şefi: kolunu sallar
    const mood = this.phase === 'arrive' || this.phase === 'out' || conduct ? 'wave' : this.phase === 'cheer' ? 'yay' : 'idle';
    const look = Object.assign(newLook(), { hat: 1, balloon: F.party });
    if (this.hostMud) look.mud = [{ u: -0.4, v: 0, r: 20 }, { u: 0.3, v: 0.3, r: 18 }, { u: 0.5, v: -0.4, r: 14 }];
    if (this.pinkT > 0) look.paint = [{ u: -0.5, v: -0.2, r: 26, col: '#ff9ccf' }, { u: 0.2, v: 0.2, r: 30, col: '#ffc9e3' }, { u: 0.6, v: -0.3, r: 22, col: '#ff9ccf' }];
    const me = Cake.mate, tp = me && Story.call(Cake, 'pose', me); // tadım
    if (tp) Cake.stand(tp);
    drawFriend(this.host, t, look, tp && tp.mood || mood, 'idle', 4, true, { cake: this.hostSliceT >= 0.5 && mood === 'idle' });
    if (me && (me.stache || tp)) Story.call(Cake, 'face', F, me);
    ctx.restore();
  },
  // ev sahibinin evi; bir finalde roket gibi kalkar
  drawHouse(t) {
    const h = Story.read(Orkestra, 'house', null);
    ctx.save(); if (h) ctx.translate(h.dx, h.dy);
    if (h && h.fire) for (const d of [-50, 0, 50]) {
      ctx.save(); ctx.translate(815 + d, 415); ctx.scale(1, 1 + Math.sin(t * 40 + d) * 0.2);
      ink('M-20 0 Q-26 40 0 80 Q26 40 20 0Z', '#ff7a1f', OUT, 4); ink('M-10 0 Q-13 24 0 46 Q13 24 10 0Z', '#ffe14d', null); ctx.restore();
    }
    drawHostHouse(815, 418, t, this.host, this.event, Orkestra.song); ctx.restore();
  },
  guestTop(g) { return -FRIENDS[g.kind].top * PARTY_SC; },
  // ev sahibine ya da tuttuğu balonlara dokunuldu mu
  hostAt(p) {
    if (Math.hypot(p.x - HOST.x, p.y - (HOST.y - 60)) < 80) return true;
    const F = FRIENDS[this.host], s = HOST.s, y0 = HOST.y - this.hostJy, mood = this.phase === 'arrive' || this.phase === 'out' ? 'wave' : this.phase === 'cheer' ? 'yay' : 'idle';
    const pts = [heldBalloonPt(this.host, mood), { x: F.arm[0] - 8, y: F.top - 150 }, { x: F.arm[0] + 52, y: F.top - 180 }];
    return pts.some(q => Math.hypot(p.x - (HOST.x + q.x * s), p.y - (y0 + q.y * s)) < 45);
  },
  onStage(p) {
    return this.playingEvent && p.x >= 300 && p.x <= 1100 && p.y >= 105 && p.y <= 480;
  },
  // Hareketli şeklin gösteriyle kesiştiği yerde yalnızca dokunulan pikseli çiz.
  paintedAt(p, draw) {
    const main = ctx, depth = ctxDepth;
    if (!this.hitPixel) {
      this.hitPixel = czCanvas(1, 1, { willReadFrequently: true })[1];
      // Story.safe içindeki çizimlerde de aynı save/restore sayacı çalışsın.
      this.hitPixel.save = main.save; this.hitPixel.restore = main.restore;
    }
    try {
      ctx = this.hitPixel;
      ctx.clearRect(0, 0, 1, 1);
      ctx.save(); ctx.translate(0.5 - p.x, 0.5 - p.y);
      draw();
      return ctx.getImageData(0, 0, 1, 1).data[3] >= 128;
    } finally {
      while (ctxDepth > depth) ctx.restore();
      ctx = main;
    }
  },
  drawPartyCar(noHat = false) {
    const cp = Cake.wheels && Story.call(Cake, 'pose', Cake.wheels, true); // araba da pastanın tadını alır
    ctx.save(); ctx.translate(this.carX, PARTY_CAR.y); if (cp) Cake.stand(cp); Orkestra.stand('araba');
    drawCar(car, 0, 0, PARTY_CAR.s, { t: this.t, noHat }); ctx.restore();
  },
  drawLanded(g, pass) {
    const t = this.t, beat = this.phase === 'song' ? Math.abs(Math.sin(this.pt * Math.PI / 0.24)) * 14 : 0;
    const step = clamp(g.stepT / 0.3, 0, 1) * clamp((2.2 - g.stepT) / 0.3 + 1, 0, 1);
    const sc = PARTY_SC * (1 + step * 0.1);
    if (pass === 'skip') ell(g.x, g.y + step * 22 + 2, 50, 10, 0, 'rgba(0,0,0,0.2)');
    ctx.save(); ctx.translate(g.x + step * 10, g.y + step * 22 - g.hop - beat); Orkestra.stand(g.kind); ctx.scale(-sc * (g.turn || 1), sc);
    const tp = Story.call(Cake, 'pose', g), mood = tp && tp.mood || g.mood; // tadım: duruşu ve yüzü pastadan
    if (tp) Cake.stand(tp);
    const [sway, tilt] = Story.call(Orkestra, 'dance', g) || [0, 0]; ctx.translate(0, sway); ctx.rotate(tilt); // bandoda: dansı ve çalgısı
    drawFriend(g.kind, t + g.home.x, g.look, g.sing > 0 ? 'yay' : mood, 'idle', 4, true,
      { cake: g.cake && mood === 'idle', balloon: pass, arms: Story.call(Orkestra, 'arms', g) });
    if (pass === 'skip') Story.call(Orkestra, 'drawInst', g, t);
    if (pass === 'skip' && (g.stache || tp)) Story.call(Cake, 'face', FRIENDS[g.kind], g);
    ctx.restore();
  },
  draw() {
    const t = this.t, theme = this.event.id === 'yildiz' ? 'gece' : Drive.theme;
    const cam = this.cam;
    if (cam) { ctx.save(); ctx.translate(W / 2 - cam.x * cam.k, H / 2 - cam.y * cam.k); ctx.scale(cam.k, cam.k); }
    drawWorld(GARDEN, t, theme, Object.assign({ garden: true, extra: () => this.drawHouse(t) }, Story.call(Orkestra, 'far', t)));
    this.drawLawn(t, THEMES[theme] || THEMES.gunduz);
    // bahçede uçuşan kelebekler
    if (theme !== 'gece' && theme !== 'kar') for (let i = 0; i < 3; i++) {
      const u = t * (0.13 + i * 0.03) + i * 2.1;
      drawButterfly(640 + Math.sin(u) * 560 + Math.sin(u * 3.3) * 40, 470 + Math.sin(u * 2.1 + i) * 50 + Math.sin(t * 6 + i) * 6, t + i, ['#ff6fb5', '#ffd23f', '#9775fa'][i]);
    }
    Story.party('partyDraw', 'far', t);
    this.drawBunting(t);
    if (this.playingEvent) this.drawEvent(t); else this.drawCake(t);
    Story.party('partyDraw', 'back', t);
    // misafirler (yerdekiler), yüzleri pastaya dönük
    const landed = this.guests.filter(g => g.state === 'land').sort((a, b) => a.y - b.y);
    // önce herkesin balonu (aynalı oldukları için balon soldaki arkadaşın başının üstüne düşer, arkasında kalsın)
    for (const pass of ['only', 'skip']) for (const g of landed) this.drawLanded(g, pass);
    if (this.puddleT > 0) { const a = clamp(this.puddleT, 0, 1); ctx.globalAlpha = a; ctx.lineWidth = 4; ctx.strokeStyle = OUT; ell(HOST.x - 20, HOST.y + 4, 110, 18, 0, '#74c0fc', true); ell(HOST.x - 50, HOST.y, 40, 5, 0, 'rgba(255,255,255,0.6)'); ctx.globalAlpha = 1; }
    this.drawHost(t);
    for (const e of this.eggs || []) { // yumurta → çatlar → civciv zıplar
      const y = HOST.y - 4;
      if (e.t < 1.1) { const sh = e.t > 0.6 ? Math.sin(e.t * 50) * 0.15 : 0; ctx.save(); ctx.translate(e.x, y); ctx.rotate(sh); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ell(0, -18, 14, 18, 0, '#fff8e6', true); ctx.restore(); }
      else {
        const hp = Math.abs(Math.sin(t * 6 + e.x)) * 12, x = e.x + Math.sin(t * 1.3 + e.x) * 20;
        ctx.lineWidth = 3; ctx.strokeStyle = OUT; ell(e.x + 18, y - 4, 10, 6, 0, '#fff8e6', true);
        circ(x, y - 16 - hp, 14, '#ffe14d', true); circ(x - 5, y - 20 - hp, 2.5, OUT);
        ctx.beginPath(); ctx.moveTo(x - 13, y - 17 - hp); ctx.lineTo(x - 21, y - 14 - hp); ctx.lineTo(x - 13, y - 11 - hp); ctx.closePath(); ctx.fillStyle = '#ff9f1c'; ctx.fill(); ctx.stroke();
      }
    }
    // araba ve üstünde henüz inmemiş olanlar
    const ride = this.riding();
    ride.forEach((g, i) => { g.ly = towerH(ride, i); g.jy = car.hatLift * (0.5 + 0.3 * i) * 0.6; g.mood = this.phase === 'arrive' ? 'yay' : 'idle'; });
    ell(this.carX, PARTY_CAR.y + 2, 130, 16, 0, 'rgba(0,0,0,0.25)');
    this.drawPartyCar(ride.length > 0);
    drawTower(car, this.carX, PARTY_CAR.y, PARTY_CAR.s, ride, { t });
    // havada takla atanlar
    for (const g of this.guests) if (g.state === 'fly') {
      const u = clamp(g.st / g.T, 0, 1), sc = lerp(PARTY_CAR.s * RS, PARTY_SC, u);
      ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(u * TAU); ctx.scale(-sc, sc);
      drawFriend(g.kind, t, g.look, 'yay', 'idle', 4, true); ctx.restore();
    }
    // pasta dilimleri ellere uçuyor
    const slices = this.guests.map(g => [g.sliceT, g.home.x + 30, g.home.y - 70]);
    if (this.hostSliceT !== undefined) slices.push([this.hostSliceT, HOST.x - 40, HOST.y - 70]);
    for (const [st, tx, ty] of slices) if (st >= 0 && st < 0.5) {
      const u = st / 0.5, x = lerp(CAKE.x, tx, u), y = lerp(CAKE.y - 30, ty, u) - Math.sin(u * Math.PI) * 120;
      ctx.save(); ctx.translate(x, y); ctx.rotate(u * TAU); ctx.lineWidth = 3; ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(14, -2); ctx.lineTo(-14, 10); ctx.closePath(); ctx.fillStyle = '#ffe8a3'; ctx.fill(); ctx.stroke(); ctx.restore();
    }
    // uçan balonlar
    for (const b of this.balloons) {
      ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(b.x, b.y + 34); ctx.quadraticCurveTo(b.x + Math.sin(t * 3 + b.ph) * 12, b.y + 70, b.x, b.y + 100); ctx.stroke();
      drawBalloon(b.x, b.y, b.col);
    }
    Story.party('partyDraw', 'front', t);
    drawP();
    if (cam) ctx.restore();
    Story.party('partyDraw', 'jar', t);
    // yıldızlar sayaçtan kavanoza taşınır: sayaç azalır, kavanozun altındaki +N artar; hepsi dökülünce sayaç kaybolur
    const left = this.shown - this.poured;
    this.cntA = left > 0 || this.banked === 0 ? 1 : Math.max(0, (this.cntA == null ? 1 : this.cntA) - 1 / 30);
    if (this.cntA > 0) {
      ctx.globalAlpha = this.cntA;
      drawStarCount(left, this.starPulse, t);
      ctx.globalAlpha = 1;
    }
    if (this.banked > 0) text('+' + this.banked, JAR.x, JAR.y + 26, 34, '#ffd93b', { stroke: OUT, lw: 8 });
    this.again.draw(t); this.garage.draw(t);
    this.drawJarHUD(t);
    // ipuçları: etkinliği göster, anlatacak arkadaşın üstünde 💬
    if (this.phase === 'cake') {
      const sc = Story.cake, off = Math.abs(Math.sin(t * 4)) * 22; // tepesinde oyuncak ya da taç varsa el yandan gösterir
      ctx.save();
      if (!this.birthday) ctx.translate(this.guideX, 176 + off);
      else if (sc && (sc.toy || sc.crown)) { ctx.translate(1128 + off, 330); ctx.rotate(Math.PI / 2); }
      else ctx.translate(CAKE.x, 230 + off);
      emoji('👇', 0, 0, 84); ctx.restore();
    }
    for (const g of landed) if (g.picT > 0) {
      const a = clamp(g.picT / 0.3, 0, 1), k = easeOut(clamp((PIC_T - g.picT) / 0.25, 0, 1)) * a;
      const bx = g.x + 10, by = g.y - this.guestTop(g) - 96 - Math.sin(t * 4) * 5;
      ctx.save(); ctx.translate(bx, by); ctx.scale(k, k);
      ctx.lineWidth = 5; ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(-14, 36); ctx.lineTo(-4, 66); ctx.lineTo(14, 36); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
      circ(0, 0, 46, '#fff', true); ctx.fillStyle = '#fff'; ctx.fillRect(-16, 30, 32, 12);
      if (g.ico === 'mud') { circ(-6, 4, 22, '#7a4a1e'); circ(16, -10, 10, '#7a4a1e'); circ(-22, -16, 8, '#9a6a3a'); circ(14, 18, 7, '#7a4a1e'); }
      else if (TOPS[g.ico]) { ctx.rotate(Math.sin(t * 6) * 0.12); drawTopping(g.ico, 0, 0, 30, t); }
      else if (typeof g.ico === 'function') { ctx.beginPath(); ctx.arc(0, 0, 43, 0, TAU); ctx.clip(); ctx.rotate(Math.sin(t * 6) * 0.08); g.ico(t); }
      else { ctx.rotate(Math.sin(t * 6) * 0.12); emoji(g.ico || '💬', 0, 2, 58); }
      ctx.restore();
    }
    const dim = 1 - Story.read(Orkestra, 'spotlight', 0); // yeni çalgı ve final sürerken 💬'lar çekilir
    const hint = Story.call(Orkestra, 'hintAt'); // "bana dokun" balonu 💬'nin yerinde çıkar: o arkadaşınki bekler
    if (dim > 0 && (this.phase === 'thanks' || this.phase === 'free')) for (const g of landed) if (!g.heard && !(hint && hint.who === g.kind)) {
      const k = (1 + Math.sin(t * 5 + g.home.x) * 0.1) * dim;
      ctx.save(); ctx.translate(g.x + 26, g.y - this.guestTop(g) - 70 - Math.abs(Math.sin(t * 3 + g.home.x)) * 8); ctx.scale(k, k);
      emoji('💬', 0, 0, 52); ctx.restore();
    }
    Story.party('partyDraw', 'hud', t);
  },
  // dokunulan misafir: gövdesi, çalgısı, elindeki balon ya da üstündeki 💬, resim
  guestAt(p) {
    let best = null, bd = 1e9;
    const bub = this.phase === 'thanks' || this.phase === 'free';
    const overShow = this.onStage(p);
    const tools = this.guests.map(g => Story.call(Orkestra, 'toolDist', g, p)), onTool = tools.some(d => d < 1e9);
    for (const g of this.guests) {
      if (g.state !== 'land') continue;
      if (overShow && Math.abs(p.x - g.x) < 120 && p.y > g.y - g.hop - 220) {
        if (this.paintedAt(p, () => this.drawLanded(g, 'skip'))) return g;
      }
      const d = Math.hypot(p.x - g.x, p.y - (g.y - this.guestTop(g) * 0.5));
      if (d < Math.max(70, this.guestTop(g) * 0.6) && d < bd) { bd = d; best = g; }
      if (bub && !g.heard) {
        const db = Math.hypot(p.x - (g.x + 26), p.y - (g.y - this.guestTop(g) - 74));
        if (db < 48 && db < bd) { bd = db; best = g; }
      }
      const dt = tools[g.no]; // çalgı kimdeyse o söyler
      if (dt < bd) { bd = dt; best = g; }
      if (g.picT > 0 || g.lent) { // başının üstündeki resim: anısı ya da aradığı çalgı
        const db = Math.hypot(p.x - (g.x + 10), p.y - (g.y - this.guestTop(g) - 86));
        if (db < 50 && db < bd) { bd = db; best = g; }
      }
      // elinde tuttuğu balon (aynalı çizilir: balon solunda kalır); herkesin arkasında çizilir: önünde çalgı varsa çalgıya dokunulmuştur
      if (g.look.balloon && !onTool) {
        const q = heldBalloonPt(g.kind, g.mood), db = Math.hypot(p.x - (g.x - q.x * PARTY_SC), p.y - (g.y - g.hop + q.y * PARTY_SC));
        if (db < 45 && db < bd) { bd = db; best = g; }
      }
    }
    return best;
  },
  click(p) {
    // çıkartma gösterisi sırasında dokunuşlar çıkartmaya gider (altındaki 🔁'ya değil)
    if (this.reveal) {
      Story.call(Orkestra, 'touch', 'can', 640, 330);
      if (this.reveal.t < 2.5) { this.reveal.wig = 1; Snd.boing(); if (!this.voice.busy()) this.voice.say(STICKER_NAMES[this.reveal.i] + '!', 2, { ttl: 1 }); }
      return;
    }
    if (this.again.hit(p)) { this.again.press = 1; Snd.pop(); go(Drive); return; }
    if (this.garage.hit(p)) { this.garage.press = 1; Snd.pop(); go(Garage); return; }
    if (this.phase === 'arrive' || this.phase === 'out') { this.skip(); return; }
    const c = this.cam; if (c) p = Object.assign({}, p, { x: (p.x - W / 2) / c.k + c.x, y: (p.y - H / 2) / c.k + c.y });
    if (this.phase === 'tat' && Story.party('partyClick', p)) return;
    if (this.phase !== 'tat' && !Orkestra.fin && Story.call(Yapis, 'partyClick', p)) return; // pastanın önünde oturuyor: ona basan ondan ses alır
    if (this.phase === 'cake') {
      // İşaret eden el en önde, Fındık arkasından uçarken de çalışır.
      const hit = this.birthday ? Math.hypot(p.x - CAKE.x, p.y - CAKE.y) < 120 || p.x > 760
        : Math.hypot(p.x - this.guideX, p.y - 187) < 64;
      if (hit) { this.setPhase('blow'); return; }
    }
    if (Story.call(Orkestra, 'grab', p)) return; // çalgıyı kapan Fındık, finalde uçuşanlar
    // arkadaşlar (ve 💬) önlerinden geçen balondan önce gelir. Her dokunuş bir nota: kendi sesi olmayan şeyler çan çalar
    const g = this.guestAt(p), ding = (x, y) => { if (scene === this) Story.call(Orkestra, 'touch', 'can', x, y); };
    if (g) { this.pokeGuest(g); return; }
    if (this.hostAt(p)) { this.hostTalk(Story.call(Orkestra, 'touch', this.host)); return; }
    if (this.phase !== 'tat' && Story.party('partyClick', p)) { ding(p.x, p.y); return; } // Fındık ve Çizgiş notasını kendi söyledi: çan susar
    // şarkıdan sonra da pasta oyuncak: dokununca mumlar yeniden yanar, bir daha dokununca PUF! ve bir dilim uçar
    if ((this.phase === 'thanks' || this.phase === 'free') && !Story.read(Orkestra, 'dancer', null) && Math.abs(p.x - CAKE.x) < 120 && p.y > 250 && p.y < 480) {
      this.cakeTap(); ding(CAKE.x, 260); return;
    }
    for (const b of this.balloons) if (Math.hypot(p.x - b.x, p.y - b.y) < 50) { this.popBalloon(b); ding(b.x, b.y); return; }
    // Ön plandaki arkadaşlara ve balonlara öncelik ver.
    if (this.onStage(p) && (p.x > this.carX + 210 || !this.paintedAt(p, () => this.drawPartyCar()))) {
      this.playEvent(p.x, p.y); return;
    }
    this.honkCar();
  },
  key(e) {
    if (e.repeat) return;
    const k = e.key, ph = this.phase;
    if (ph === 'arrive' || ph === 'out') { this.skip(); return; }
    if (ph === 'cake' || this.playingEvent) { this.playEvent(); return; }
    if (k === ' ') { this.honkCar(); return; }
    if (ph === 'free') {
      if (k === 'Enter') { if (this.again.visible && !this.reveal) go(Drive); return; }
      if (k.length !== 1) return;
      // sıradaki arkadaş, ancak konuşan bitince anlatır; yoksa biri zıplayıp sesini çıkarır
      const g = this.guests.find(q => !q.heard);
      if (g && !this.voice.busy()) this.pokeGuest(g); else this.keySound(k);
      return;
    }
    if (k.length === 1 || k === 'Enter') this.keySound(k);
  },
  // her tuş hep aynı arkadaş (anlatacak kimse kalmayınca): klavye bir orkestra
  keySound(k) {
    const g = this.guests[k.charCodeAt(0) % this.guests.length]; if (!g || this.t - this.keyT <= 0.15) return;
    this.keyT = this.t; this.hop(g);
    if (!Story.call(Orkestra, 'touch', g.kind)) animalSound(g.kind);
  },
  buttons() { return [this.again, this.garage]; },
};

// ============================================================ HUD düğmeleri (ses / tam ekran)
const muteBtn = new Button({ x: 1222, y: 44, r: 28, bg: '#495057' });
// sesi kapatmak iki dokunuş ister (yanlışlıkla kapanıp sesli yönergeler kaybolmasın); açmak tek dokunuş
let muteArm = 0;
muteBtn.drawIcon = (t, r) => drawSymbol(Snd.muted || muteArm > 0 ? '🔇' : '🔊', 0, 0, r, t);
const fsBtn = new Button({ x: 1160, y: 44, r: 28, bg: '#495057' });
fsBtn.drawIcon = (t, r) => { ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(sx * 12, sy * 4); ctx.lineTo(sx * 12, sy * 12); ctx.lineTo(sx * 4, sy * 12); ctx.stroke(); } };
const de = document.documentElement;
const fsSupported = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
if (!fsSupported) fsBtn.visible = false;
function toggleFS() {
  try {
    const cur = document.fullscreenElement || document.webkitFullscreenElement;
    if (!cur) { const f = de.requestFullscreen || de.webkitRequestFullscreen; if (f) { const r = f.call(de); if (r && r.catch) r.catch(() => {}); } }
    else { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f) f.call(document); }
  } catch (e) { /* yok say */ }
}
let touchUsed = false;
// iPad/iPhone: sesi ilk dokunuşta aç
function unlockAudio() {
  Snd.init();
  const ac = Snd.ac; if (!ac) return;
  if (ac.state !== 'running') ac.resume();
  if (!Snd.unlocked) {
    try { const b = ac.createBuffer(1, 1, 22050), src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination); src.start(0); } catch (e) { /* */ }
    Snd.unlocked = true;
  }
}
addEventListener('touchend', unlockAudio, { passive: true });
addEventListener('pointerup', unlockAudio);
addEventListener('click', unlockAudio);
document.addEventListener('visibilitychange', () => {
  if (!Snd.ac) return;
  if (document.hidden) Snd.ac.suspend(); else Snd.ac.resume();
});
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
if (window.visualViewport) visualViewport.addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 300));

// ============================================================ girdi
const keys = {};
function toLogical(e) { return { x: (e.clientX - OX) / SC, y: (e.clientY - OY) / SC, id: e.pointerId, pointerType: e.pointerType,
  size: Math.max(e.width || 0, e.height || 0) / SC }; } // size: dokunuşun genişliği (bilmeyen tarayıcıda 0-1)
addEventListener('keydown', e => {
  unlockAudio();
  if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Backspace', "'", '/'].includes(e.key)) e.preventDefault();
  keys[e.key] = true;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'f' && scene === Title) { toggleFS(); }
  if (scene && scene.key) scene.key(e);
});
addEventListener('keyup', e => { keys[e.key] = false; });
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  if (scene === WheelStudio || scene === Paper) scene.up();
});
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  unlockAudio(); cv.focus();
  if (e.pointerType === 'touch' || e.pointerType === 'pen') touchUsed = true;
  const p = toLogical(e);
  if (muteBtn.hit(p)) {
    muteBtn.press = 1;
    if (Snd.muted) { Snd.setMuted(false); Snd.pop(); } else if (muteArm > 0) { muteArm = 0; Snd.setMuted(true); } else { muteArm = 2.5; Snd.click(); }
    return;
  }
  if (fsBtn.hit(p)) { fsBtn.press = 1; toggleFS(); return; }
  if (scene && scene.click) scene.click(p);
});
cv.addEventListener('pointermove', e => {
  const p = toLogical(e);
  const bs = [muteBtn, fsBtn, ...(scene && scene.buttons ? scene.buttons() : [])];
  let any = false;
  for (const b of bs) { b.hover = b.hit(p); any = any || b.hover; }
  cv.style.cursor = any ? 'pointer' : 'default';
  if (scene && scene.move) scene.move(p);
});
addEventListener('pointerup', e => { if (scene && scene.up) scene.up(e); });
addEventListener('pointercancel', e => { if (scene && scene.up) scene.up(e); });
cv.addEventListener('contextmenu', e => e.preventDefault());

// ============================================================ döngü
let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.05) dt = 0.05;
  muteArm = Math.max(0, muteArm - dt); muteBtn.bg = muteArm > 0 ? '#ff6b6b' : '#495057'; muteBtn.pulse = muteArm > 0;
  try {
    scene.update(dt);
    updateP(dt);
    Music.update();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2b2140'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * OX, DPR * OY);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    scene.draw();
    muteBtn.draw(scene.t || 0); fsBtn.draw(scene.t || 0);
    ctx.restore();
    // dikey tutulursa: "yan çevir" ipucu
    if (innerHeight > innerWidth * 1.05) {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const by = OY + H * SC, cy = by + (innerHeight - by) / 2, sz = Math.min(innerWidth * 0.12, (innerHeight - by) * 0.35);
      ctx.save(); ctx.translate(innerWidth / 2, cy); ctx.rotate(Math.sin(now / 400) * 0.8 - 0.8);
      emoji('📱', 0, 0, sz); ctx.restore();
      emoji('🔄', innerWidth / 2 + sz, cy - sz * 0.5, sz * 0.6);
    }
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(frame);
}
go(Title);
requestAnimationFrame(frame);

// test / hata ayıklama için
window.__game = { get scene() { return scene; }, Title, Garage, WheelStudio, Drive, End, car, go, P: () => P, drawCar, newCar, artCv, artClear, FRIENDS,
  Story, Macera, ADV_T, Cake, Raccoon, Cave, Doodle, Paper, CZ_DEMO, czBody, czShape, Voice, Snd, LANES, laneScale, ACTS, ACT, TOYS, dealActs, Odak, ODAK, GAMES, drawTieredCake, drawCakeMini, drawRaccoon, ctxDepth: () => ctxDepth, touch(v) { touchUsed = v; }, updateP, keys,
  Yapis, YAP, YAP_ENDS, THINGS, thingPic, ANIMALS, MAGIC_HATS, TOPS, CAVE_PALS, Orkestra, SINGERS, HORN_SINGERS, INST, TUNES, FINALE, tuneHz, MEMORY,
  // n. yarışı başlat; opts'takiler dayatılır: { ep: 'A'|'B'|'C', layout: 3 pasta havada kapılır | 5 macera başta, opening: 1-4, twist, match, chase, cave,
  //   host, theme, start: geri sayımı atla; acts: 'f g top' etkinliklerin sırası (ACTS), oyun: ['iz', 'kutu'] (GAMES), level: 0-3 oyunların seviyesi,
  //   surpriz: ['banana'] (TOYS), aim, gap, look, wait: kayıtlı seviyeler; yapışkan top: turn, want: istediği süs, end: 'pat'|'labut'|'gol', guest: 'pal tirtil'|'toy dino'|'' }
  race(n = 1, opts = {}) {
    Macera.n = n - 1;
    for (const k in LEVEL_MAX) if (opts[k] !== undefined) Macera[k] = opts[k];
    if (opts.host) partyN = ANIMALS.indexOf(opts.host);
    Story.force = opts;
    go(Drive);
    if (opts.theme) { Drive.theme = opts.theme; Drive.track = opts.theme === 'gunduz' ? 'drive' : 'drive_' + opts.theme; Music.play(Drive.track); }
    if (opts.start) Drive.startT = 0.01;
  },
  // n misafirli, rastgele görünüşlü bir partiye atla
  party(n = 4) {
    Drive.party = nextParty();
    if (Story.cake) Story.cake.birthday = Drive.party.event === BIRTHDAY;
    Drive.party.guests = Drive.party.guests.slice(0, n);
    Drive.tower = Drive.party.guests.map(k => { const r = newRider(k); r.look.hat = Math.random() < 0.5 ? pick(MAGIC_HATS) : 2;
      if (Math.random() < 0.5) r.look.mud.push({ u: 0.2, v: 0, r: 18 }); if (Math.random() < 0.5) r.look.balloon = '#ff6fb5';
      r.mem = { hat: r.look.hat !== 2, mud: r.look.mud.length > 0, balloon: !!r.look.balloon, ramp: true, wash: Math.random() < 0.5, fell: k === 'tavuk' }; return r; });
    go(End);
  } };
