#!/usr/bin/env node
// Çılgın Orkestra denetimi: partinin müziği. Sahte saat, sayfanın kendi dokunuşları; sesler kulakla değil ölçerek (OfflineAudioContext).
//   python3 -m http.server 8000      (depo kökünde, açık değilse)
//   node tools/test-orkestra.js              → hepsi
//   node tools/test-orkestra.js ses final    → yalnızca bu gruplar
//   BASE=http://127.0.0.1:8000/ node tools/test-orkestra.js
// Yeni denetim eklemek: aşağıdaki GROUPS'a bir grup ya da var olan gruba bir check ekle.
// Yeni bir söyleyen (SINGERS) ya da çalgı (INST) kendiliğinden ölçülür; "ses" grubu lv'si ne olmalı onu da yazar.
// Her grup kendi sayfasında ve hepsi aynı anda çalışır; sayfadaki yardımcılar: window.T (HELPERS), window.S (SOUND).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8000/';

// ---- sahte saat (performance.now, setTimeout, kare döngüsü) ve hep aynı rastgelelik: sonuçlar her çalıştırmada aynı
function clock() {
  let now = 0, id = 0, timers = [], seed = 1;
  performance.now = () => now;
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f: () => f(...a) }); return id; };
  window.clearTimeout = i => { timers = timers.filter(q => q.id !== i); };
  window.requestAnimationFrame = () => 0;
  Math.random = () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.__seed = n => { seed = n; };
  window.__advance = ms => {
    const end = now + ms;
    for (;;) {
      const q = timers.filter(k => k.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!q) break;
      timers.splice(timers.indexOf(q), 1); now = Math.max(now, q.at); q.f();
    }
    now = end;
  };
}

// ---- sayfanın içindeki yardımcılar
function HELPERS() {
  const G = window.__game, { End, Orkestra, Macera, Doodle, Story, Voice } = G;
  const T = window.T = {
    dt: 1 / 60, said: [], notes: [],
    step(draw) { __advance(T.dt * 1000); G.scene.update(T.dt); G.updateP(T.dt); if (draw) G.scene.draw(); },
    run(sec, draw) { for (let i = Math.round(sec * 60); i > 0; i--) T.step(draw && i % draw === 0); },
    // f() doğru olana kadar; her adımda each()
    until(f, max = 90, each = () => {}) { for (let i = 0; i < max * 60; i++) { if (f()) return true; T.step(); each(); } return false; },
    // n. yarışın partisi. o: { stars, ep, fresh: kayıtlar silinsin, met: Fındık'la tanışıldı, know: orkestra tanıdık }
    party(n = 0, o = {}) {
      if (o.fresh !== false) { localStorage.clear(); Macera.reset(); Doodle.load(); }
      if (o.met) Macera.seen.findik = 1;
      if (o.know) { Macera.seen.orkestra = 3; Macera.seen.sarki = ['dogum']; Macera.seen.final = ['pasta']; }
      Voice.endAt = 0; T.said = []; T.notes = [];
      if (n) G.race(n, { ep: o.ep || 'B', layout: 1 }); else Story.race = 0;
      G.party(4); End.stars = o.stars || 0;
    },
    tap(x, y) { End.click({ x, y, id: 1 }); },
    // neye dokunulur: misafirler, araba, ev sahibi, pasta, gökyüzü, Çizgiş
    PLACE: {
      g: i => { const g = End.guests[i % 4]; return [g.x, g.y - 40]; }, araba: () => [250, 560], ev: () => [1170, 590], pasta: () => [1000, 360],
      gok: () => [900, 300], cizgis: () => [Doodle.p.x, 660],
    },
    // çocuk gibi: gap sn'de bir, sırayla what'taki yerlere, stop() olana kadar
    child(what, gap, stop, max = 120, each) {
      let i = 0, last = -9;
      return T.until(stop, max, () => {
        if (End.t - last >= gap && End.phase !== 'arrive' && End.phase !== 'out' && End.phase !== 'tat') { last = End.t; T.tap(...T.PLACE[what[i % what.length]](i)); i++; }
        if (each) each();
      });
    },
    song() { T.until(() => Orkestra.song && !Orkestra.hum); }, // şarkı ipte, sıradaki yer belli
    finale(k) { // istenen final, karışık bir şarkıyla
      const O = Orkestra, who = ['araba', End.guests[0].kind, End.host, End.guests[2].kind, 'cizgis'];
      O.hum = null; O.T.forEach((_, i) => { O.cast[i] = { who: who[i % 5], x: 0, y: 0, u: 1 }; });
      Object.assign(O, { i: O.T.length, done: 0, flop: null, fin: { t: 0, k }, back: -1, kick: 0 });
    },
    lines: re => T.said.filter(q => re.test(q.line)),
  };
  Voice.say = function (t, force, who) {
    if (G.Snd.muted) return; // gerçeği de böyle: ses kapalıyken kimse konuşmaz, kimse konuşanı beklemez
    const now = performance.now();
    if (!force && now - this.last < 900) return;
    this.last = now; this.endAt = now + this.est(t) * 1000; T.said.push({ line: t, who, t: End.t || 0 });
  };
  Voice.stop = function () { this.endAt = 0; };
  const solo = Orkestra.solo;
  Orkestra.solo = function (who, n, d, ...a) { T.notes.push({ who, n, t: End.t }); return solo.call(this, who, n, d, ...a); };
}

// ---- sahte saatle yürüyen sessiz bir ses bağlamı: Music ve bando da çalışır; window.AC.log başlatılan her ses kaynağı,
// AC.suspend/resume ses saatini durdurup yürütür (telefon çalması gibi; resim yürümeye devam eder)
function AUDIO() {
  const { Snd } = window.__game, T = window.T, ramp = () => {};
  const par = () => ({ value: 0, setValueAtTime: ramp, exponentialRampToValueAtTime: ramp, linearRampToValueAtTime: ramp, setTargetAtTime: ramp });
  const ac = window.AC = {
    state: 'running', off: 0, frozen: null, sampleRate: 44100, log: [],
    get currentTime() { return this.frozen === null ? performance.now() / 1000 - this.off : this.frozen; },
    suspend() { this.frozen = this.currentTime; this.state = 'suspended'; },
    resume() { if (this.frozen !== null) { this.off = performance.now() / 1000 - this.frozen; this.frozen = null; this.state = 'running'; } },
    createBuffer: () => ({ getChannelData: () => new Float32Array(10) }),
  };
  const node = () => ({ gain: par(), frequency: par(), Q: par(), delayTime: par(), connect: n => n, disconnect() {}, start() { ac.log.push(ac.currentTime); }, stop() {} });
  for (const k of ['Gain', 'Oscillator', 'BiquadFilter', 'BufferSource', 'Delay', 'Convolver']) ac['create' + k] = node;
  Object.assign(Snd, { ac, master: node(), music: node(), verb: null, nbuf: {}, buses: [] });
  const step = T.step; T.step = draw => { step(draw); Music.update(); };
}

// ---- ses ölçümü: tarayıcının kendi sentezi, sayfadan bağımsız bir hızda
function SOUND() {
  const G = window.__game, { Snd, Orkestra, SINGERS, HORN_SINGERS, INST, tuneHz } = G, sr = 44100;
  const context = sec => {
    const ac = new OfflineAudioContext(1, sr * sec, sr), nb = ac.createBuffer(1, sr * 2, sr), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    Object.assign(Snd, { ac, nbuf: nb, verb: null, buses: [] });
    return ac;
  };
  window.S = {
    // f(çıkış)'ın çaldığı. ear: küçük hoparlör (350 Hz altı yok) ve kulak (tizler biraz öne)
    async render(f, sec, ear) {
      const ac = context(sec), g = ac.createGain(); Snd.master = Snd.music = g;
      if (ear) {
        const hp = ac.createBiquadFilter(), sh = ac.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 350; hp.Q.value = 0.7; sh.type = 'highshelf'; sh.frequency.value = 1700; sh.gain.value = 4;
        g.connect(hp); hp.connect(sh); sh.connect(ac.destination);
      } else g.connect(ac.destination);
      f(g, ac); return (await ac.startRendering()).getChannelData(0);
    },
    // en gür 0,2 sn'nin düzeyi (dB)
    db(x) {
      const w = Math.floor(sr * 0.2); let best = 0;
      for (let a = 0; a + w <= x.length; a += w >> 2) { let e = 0; for (let i = a; i < a + w; i++) e += x[i] * x[i]; best = Math.max(best, e / w); }
      return 10 * Math.log10(best + 1e-12);
    },
    // hangi nota: on iki yarım sesten en güçlüsü n mi
    tuned(x, n) {
      const a = Math.floor(sr * 0.1), N = 8192, power = [];
      for (let k = 0; k < 12; k++) {
        let s = 0;
        for (let o = -3; o <= 2; o++) {
          const w = 2 * Math.PI * tuneHz(k, o) / sr; let re = 0, im = 0;
          for (let i = 0; i < N; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); re += x[a + i] * h * Math.cos(w * i); im += x[a + i] * h * Math.sin(w * i); }
          s += Math.hypot(re, im);
        }
        power.push(s);
      }
      return power.indexOf(Math.max(...power)) === (n % 12 + 12) % 12;
    },
    // bir söyleyen beş notada: ortalama düzey, en kısık, en gür, perde doğru mu
    async voice(who, horn = 0) {
      G.car.horn = horn; G.End.t = 50; Orkestra.pos = 0; const v = []; let ok = true;
      for (const n of [-5, 0, 4, 7, 12]) {
        const sing = out => { G.End.bus = out; Orkestra.solo(who, n, 0.4); };
        v.push(S.db(await S.render(sing, 0.7, true))); ok = S.tuned(await S.render(sing, 0.7), n) && ok;
      }
      G.End.bus = undefined;
      return { mean: v.reduce((a, q) => a + q) / v.length, low: Math.min(...v), high: Math.max(...v), ok, lv: (who === 'araba' ? HORN_SINGERS[horn] : SINGERS[who]).lv };
    },
    async inst(k) { // bandonun içinden, müzik kanalının kısıklığıyla
      const v = [];
      for (const r of [0, 5, 7]) v.push(S.db(await S.render((out, ac) => { const g = ac.createGain(); g.gain.value = INST[k].lv * 0.55; g.connect(out); INST[k].play(r, 1, g, 0); }, 0.6, true)));
      return { mean: v.reduce((a, q) => a + q) / 3, lv: INST[k].lv };
    },
    // en kötü karışım: dört gür çalgı, davul, bas, saniyede 20 dokunuş, üstüne fanfar. En yüksek tepe ve taşan örnek
    async worst() {
      const ac = context(8), m = ac.createGain(), mu = ac.createGain(), bus = ac.createGain(), who = Object.keys(SINGERS); let q = 0;
      m.gain.value = 0.8; m.connect(ac.destination); mu.gain.value = 0.55; mu.connect(m); bus.connect(m);
      Object.assign(Snd, { master: m, music: mu }); G.End.bus = bus;
      Orkestra.mates = ['fell', 'mud', 'thx', 'dev'].map((k, slot) => ({ inst: { k, slot, out: null } }));
      for (let i = 1; i < 158; i++) ac.suspend(i * 0.05).then(() => {
        if (i > 40) Orkestra.solo(who[i % who.length], [0, 4, 7, 12][i % 4], 0.32, 0.55);
        if (i % 5 === 0) {
          Orkestra.step(q, 0, mu);
          if (q % 2 === 0) Snd.tone(150, 0.12, { vol: 0.16, slide: 50, dest: mu });
          if (q % 4 === 0) Snd.tone(130.8, 0.7, { type: 'triangle', vol: 0.09, dest: mu });
          q++;
        }
        if (i === 100) { Snd.tada(); Snd.fanfare(m); }
        ac.resume();
      });
      const x = (await ac.startRendering()).getChannelData(0); let peak = 0, over = 0;
      for (const v of x) { peak = Math.max(peak, Math.abs(v)); if (Math.abs(v) > 1) over++; }
      Orkestra.mates = []; G.End.bus = undefined; return [peak, over];
    },
  };
}
const SING_DB = -18, BAND_DB = -30; // söyleyenler ve çalgılar bu düzeyde
const level = (list, db, name) => list.map(([k, q]) => `${name} ${k}: ${q.mean.toFixed(1)} dB, lv ${q.lv} → ${(q.lv * 10 ** ((db - q.mean) / 20)).toFixed(2)}`);

const GROUPS = {
  // ---- ses: perde, gürlük, karışım
  async ses(page, check, { open }) {
    const pages = [page, ...await Promise.all([open(), open(), open()])], split = (list, i) => list.filter((_, k) => k % 3 === i);
    const { who, inst } = await page.evaluate(() => ({ who: Object.keys(SINGERS), inst: Object.keys(INST) }));
    const all = [...who.map(k => [k, k, 0]), ...Array.from({ length: 13 }, (_, i) => ['korna ' + i, 'araba', i])];
    const [mix, ...parts] = await Promise.all([pages[3].evaluate(() => S.worst()), ...[0, 1, 2].map(i => pages[i].evaluate(async ([sing, play]) => {
      const out = [[], []];
      for (const [k, w, horn] of sing) out[0].push([k, await S.voice(w, horn)]);
      for (const k of play) out[1].push([k, await S.inst(k)]);
      return out;
    }, [split(all, i), split(inst, i)]))]);
    const voices = parts.flatMap(p => p[0]), band = parts.flatMap(p => p[1]);
    // Çizgiş'in sesi çizime göre: kalın ve ince
    const cz = await page.evaluate(async () => {
      const { Doodle, czBody } = __game, out = [];
      for (const [x, y] of [[60, 50], [330, 230]]) {
        Doodle.list.push({ e: 1, s: [[1, ...Array.from({ length: 40 }, (_, i) => [Math.round(450 + Math.cos(i / 6) * x), Math.round(260 + Math.sin(i / 6) * y)]).flat()]] }); Doodle.cur = Doodle.own;
        out.push([Math.round(czBody(Doodle.me).tune[0]), await S.voice('cizgis')]);
      }
      return out;
    });
    for (const [k, q] of [...voices, ...cz]) check(`${k} şarkının perdesinde söyler`, q.ok, q);
    const far = voices.filter(([, q]) => Math.abs(q.mean - SING_DB) > 1), wide = [...voices, ...cz].filter(([, q]) => q.low < -23.5 || q.high > -14);
    check('söyleyenlerin hepsi aynı gürlükte (±1 dB)', !far.length, level(far, SING_DB, 'söyleyen'));
    check('hiçbir nota kaybolmaz, bağırmaz', !wide.length, wide);
    check('Çizgiş’in sesi çizime göre değişse de gürlüğü değişmez', cz.every(([, q]) => Math.abs(q.mean - SING_DB) < 2), cz);
    const off = band.filter(([, q]) => Math.abs(q.mean - BAND_DB) > 1.5);
    check('çalgılar eşit ve söyleyenlerin altında', !off.length, level(off, BAND_DB, 'çalgı'));
    check('en kalabalık anda ses bozulmaz', mix[0] < 0.9 && mix[1] === 0, mix);
    // notanın her parçası (ördeğin, domuzun hışırtısı da) kendi kanalından geçer: kanal kapalıysa hiç ses çıkmaz
    const stray = await page.evaluate(async () => {
      const out = [];
      for (const [who, q] of [...Object.entries(SINGERS), ...HORN_SINGERS.map((h, i) => ['korna ' + i, h])]) {
        const x = await S.render((dest, ac) => { const shut = ac.createGain(); shut.gain.value = 0; shut.connect(dest); q.sing(0, 0.3, shut); }, 0.6);
        if (x.some(v => Math.abs(v) > 1e-4)) out.push(who);
      }
      return out;
    });
    check('sesin hiçbir parçası notanın kanalından kaçmaz', !stray.length, stray);
  },

  // ---- dokunuşlar: her biri bir ses, şarkıda hep sıradaki nota
  async dokunus(page, check, { open }) {
    const taps = async (p, list) => p.evaluate(list => list.map(([name, what, gap, race]) => {
      T.party(race || 0, { met: true, know: !!race, stars: 20 }); let taps = 0, notes = 0; const O = Orkestra, tap = T.tap;
      T.tap = (x, y) => { const n = T.notes.length; tap(x, y); taps++; if (T.notes.length > n) notes++; };
      T.until(() => End.phase === 'song'); const ok = T.child(what, gap, () => O.finN > 0, 90); T.tap = tap;
      return [name, notes, taps, ok];
    }), list);
    const [p2, p3] = await Promise.all([open(), open()]), all = ['g', 'araba', 'ev', 'pasta', 'gok', 'cizgis'];
    const [a, b, r] = await Promise.all([
      taps(page, [['her şey', all, 0.7], ['yalnız arkadaşlar', ['g'], 0.7], ['hızlı', all, 0.3]]),
      taps(p2, [['yalnız araba, sakin', ['araba'], 1.5], ['ödünç çalgılı parti', all, 0.7, 4], ['saniyede 12', ['g', 'araba', 'g'], 0.08]]),
      p3.evaluate(() => {
        const out = {}, O = Orkestra;
        // şarkıda sıradaki nota; ayrı yerdekiler de, 💬'lı arkadaş da
        T.party(0, { stars: 20 }); T.until(() => End.phase === 'free'); T.until(() => O.free); T.tap(250, 560); out.first = [O.song, O.i, O.T.length, O.cast[0].who];
        T.run(0.4); const g = End.guests.find(q => !q.heard), n = T.notes.length; T.tap(g.x + 26, g.y - 160); out.bubble = [O.i, O.cast[1].who === g.kind, T.notes.length - n]; T.run(3); out.told = g.heard;
        T.run(0.5); T.tap(900, 300); T.tap(900, 300); out.twice = O.i; T.run(0.1); T.tap(250, 560); out.chord = O.i; // aynı anda iki parmak: tek nota, ikincisi eşlik
        // düğmeler halkaya ve madalyalara değmez
        out.far = 999; for (const one of [true, false]) for (const n of Object.keys(TUNES)) {
          O.first = one; O.finN = one ? 0 : 1; const L = O.tunes; O.tunes = () => [n]; O.nextTune(); O.tunes = L;
          for (let k = 0; k < O.T.length; k++) { const f = O.at(k); for (const [x, y, q] of [[End.again.x, End.again.y, End.again.r], [End.garage.x, End.garage.y, End.garage.r], [1160, 44, 28]]) out.far = Math.min(out.far, Math.hypot(f.x - x, f.y - y) - q * 1.08 - 36); }
        }
        // ilk üç notaya kadar arabanın önünden balon geçmez
        out.balloon = 0; for (let k = 0; k < 6; k++) { __seed(k * 77); T.party(0, { stars: 45 }); T.until(() => O.band, 90, () => { if (End.balloons.some(b => b.x > 150 && b.x < 420)) out.balloon++; }); T.until(() => O.n + O.jam > 2, 60, () => { if (End.balloons.some(b => b.x > 150 && b.x < 420)) out.balloon++; }); }
        // şarkıdan önceki sesler ipte iz bırakır
        T.party(0); T.until(() => End.phase === 'thanks'); T.child(['g', 'araba'], 0.4, () => O.jam > 5); T.run(0.6); out.lit = O.bulbs.filter(Boolean).length; T.step(true);
        return out;
      })]);
    for (const [name, notes, n, ok] of [...a, ...b]) check(`${name}: her dokunuş bir ses, sonunda selam`, ok && notes === n, [notes, n, ok]);
    check('şarkıda dokunuş sıradaki notadır', r.first.join() === 'true,1,6,araba', r.first);
    check('💬’lı arkadaş hem notasını söyler hem anlatır', r.bubble.join() === '2,true,1' && r.told, [r.bubble, r.told]);
    check('iki parmak birden iki nota harcamaz', r.twice === 3 && r.chord === 3, [r.twice, r.chord]);
    check('halka ve madalyalar düğmelerden uzak', r.far >= 20, r.far);
    check('ilk notalarda arabanın önünden balon geçmez', r.balloon === 0, r.balloon);
    check('şarkıdan önceki sesler ampul yakar', r.lit >= 5, r.lit);
  },

  // ---- çalgılar ve baş üstündeki resimler: neye dokunulduysa onun sahibi söyler
  async calgi(page, check) {
    const r = await page.evaluate(() => {
      const O = Orkestra, out = { big: [], held: [], body: [], pic: [], lent: [], hint: [], cover: [] }, cv = document.getElementById('game').getContext('2d');
      const at = {}, tool = O.drawTool; // çalgının çizildiği yer: çizimin kendi dönüşümünden
      O.drawTool = function (g, t) { const m = cv.getTransform(); at[g.kind] = [m.e, m.f]; tool.call(this, g, t); };
      const tap = (x, y) => { End.balloons = []; O.sndT = -9; const n = T.notes.length; T.tap(x, y); return T.notes[n] ? T.notes[n].who : 'hiç'; };
      // (x, y)'de görünen şey g'nin çalgısı mı: çalgısız çizilince o nokta değişir (önünde duran komşunun gövdesi komşunundur)
      const seen = (g, x, y) => {
        const f = O.drawInst, px = () => { End.balloons = []; P.length = 0; O.words = []; End.draw(); return cv.getImageData(x - 2, y - 2, 5, 5).data; }, a = px();
        O.drawInst = function (h, t) { if (h !== g) f.call(this, h, t); }; const b = px(); O.drawInst = f;
        return a.some((v, i) => Math.abs(v - b[i]) > 40);
      };
      const around = [[0, 0], [14, 0], [-14, 0], [0, 12], [0, -12]], top = (g, up) => [g.x + 10, g.y - End.guestTop(g) - up];
      for (const k of ['fell', 'mud', 'hat', 'balloon', 'paint']) for (let rep = 0; rep < 5; rep++) { // her tutuş, her ev sahibi
        T.party(0, { know: true, stars: 5 }); End.guests.forEach(g => { g.line = MEMORY.find(q => q.k === k).say; });
        const name = INST[k].pose, d = around[rep];
        T.until(() => End.guests.some(g => g.picT > 1 && g.picT < 1.8)); { const g = End.guests.find(q => q.picT > 0); out.pic.push([name, tap(...top(g, 96)) === g.kind]); }
        T.until(() => End.guests.some(g => g.inst && g.inst.big > 0 && g.inst.big < 1)); T.step(true);
        { const g = End.guests.find(q => q.inst && q.inst.big > 0), [x, y] = at[g.kind]; out.big.push([name, tap(x + d[0] * 2, y + d[1] * 2) === g.kind]); }
        T.song(); T.run(0.3);
        for (const g of End.guests) {
          T.step(true); const [x, y] = at[g.kind].map((v, i) => Math.round(v + d[i]));
          if (seen(g, x, y)) out.held.push([name, tap(x, y) === g.kind]); T.run(0.25); O.flop = null;
        }
        for (const g of End.guests) { out.body.push([name, tap(g.x, g.y - g.hop - End.guestTop(g) * 0.5) === g.kind]); T.run(0.25); O.flop = null; if (O.done > 0) break; }
      }
      O.drawTool = tool;
      T.party(4, { ep: 'A', met: true, know: true, stars: 5 }); T.until(() => O.loan && O.loan.st === 'cal'); { const g = O.loan.g; out.lent.push(tap(...top(g, 76)) === g.kind); }
      // üç notayı da araba söyledi: resimdeki arkadaşa dokununca o söyler, ipucu biter; 💬'si üstünü örtmez
      for (const told of [true, false]) for (let k = 0; k < 5; k++) {
        T.party(0, { stars: 5 }); T.until(() => End.phase === 'free'); T.until(() => O.free);
        for (let i = 0; i < 3; i++) { End.balloons = []; T.tap(250, 560); T.run(0.9); } End.guests.forEach(g => { g.heard = told; g.picT = 0; if (g.inst) g.inst.big = 0; });
        const h = O.hintAt(); if (!h || h.who === 'araba') { out.hint.push('yok'); continue; }
        if (!told) { // 💬'si varken ve yokken aynı kare
          const g = O.guest(h.who), look = () => { End.balloons = []; P.length = 0; O.words = []; End.draw(); return cv.getImageData(h.x - 38, h.y - 38, 76, 66).data; }; look(); const a = look(); g.heard = true; const b = look(); g.heard = false;
          out.cover.push(a.some((v, i) => Math.abs(v - b[i]) > 8));
        }
        out.hint.push([[0, 0], [30, 0], [-30, 0], [0, -30], [0, 34]].map((d, i) => i === k ? tap(h.x + d[0], h.y + d[1]) === h.who && O.hintAt() === null : true).every(Boolean));
      }
      return out;
    });
    const bad = list => list.filter(q => !q[1]).map(q => q[0]);
    check('kocaman yeni çalgıya dokununca sahibi söyler', r.big.length === 25 && !bad(r.big).length, bad(r.big));
    check('eldeki çalgıya dokununca sahibi söyler', r.held.length > 80 && !bad(r.held).length, [r.held.length, bad(r.held)]);
    check('gövdesinin ortası yine kendisinin (önünde komşunun çalgısı olsa da)', r.body.length > 60 && bad(r.body).length <= r.body.length * 0.05, bad(r.body));
    check('anısının resmine, aradığı çalgının resmine dokununca o söyler', !bad(r.pic).length && r.lent.join() === 'true', [bad(r.pic), r.lent]);
    check('"arkadaşına dokun" balonundaki arkadaş söyler, balon kapanır', r.hint.length === 10 && r.hint.every(q => q === true), r.hint);
    check('o balonu 💬 örtmez', r.cover.length === 5 && !r.cover.some(Boolean), r.cover);
  },

  // ---- saat: ses kapanıp açılınca, ses saati durunca, çocuk düşünürken
  async saat(page, check) {
    await page.evaluate(AUDIO);
    const r = await page.evaluate(() => {
      const O = Orkestra, { Snd } = __game, out = {};
      // sec sn boyunca bando: kaç kare geri gitti, kaç vuruş, dans kaç karede sıçradı (en çok bir kez, müziğe atlarken), sonunda müzikten ne kadar uzak
      const dance = sec => {
        let back = 0, beats = 0, hop = 0, pos = O.pos, y = O.dance(End.guests[0])[0];
        for (let i = 0; i < sec * 60; i++) { T.step(); if (O.pos < pos) back++; if (Math.floor(O.pos) !== Math.floor(pos)) beats++; pos = O.pos; const q = O.dance(End.guests[0])[0]; if (Math.abs(q - y) > 4) hop++; y = q; }
        const S = O.sync, off = S.i + (End.t - S.at) / BANDO_SP - O.pos; return [back, beats, hop, +Math.abs(off - 16 * Math.round(off / 16)).toFixed(2)];
      };
      const fine = ([back, beats, hop, off]) => back === 0 && beats >= 8 && beats <= 11 && hop < 2 && off < 0.2;
      T.party(0, { know: true, stars: 5 }); T.song(); out.beat = []; out.fine = true;
      const see = () => { const q = dance(2); out.beat.push(q); out.fine = out.fine && fine(q); };
      see(); for (const sec of [2.3, 9.1, 30]) { Snd.setMuted(true); dance(sec); Snd.setMuted(false); see(); see(); }
      for (const sec of [3.7, 20]) { AC.suspend(); dance(sec); AC.resume(); see(); }
      // ses saati dururken kendi kendine çalınanlar birikmez; dokunuşun sesi bir kez bekler, sonra yine duyulur
      T.party(0, { know: true, stars: 2 }); T.song(); AC.suspend(); AC.log = []; const bows = O.finN; T.until(() => O.finN > bows, 40); T.run(3); out.idle = [O.finN > bows, AC.log.length];
      T.party(0, { know: true, stars: 2 }); T.song(); T.run(1); AC.suspend(); const hits = []; for (let i = 0; i < 6; i++) { AC.log = []; End.balloons = []; T.tap(250, 560); hits.push(AC.log.length); T.run(0.4); } out.held = hits;
      AC.resume(); AC.log = []; T.tap(250, 560); out.after = AC.log.length;
      // ses kapalıyken: kimse konuşmaz, parti yine yürür; açınca konuşurlar, vuruş yerinde
      T.party(0, { stars: 5 }); Snd.setMuted(true); T.until(() => End.phase === 'free'); let words = 0; const bow = T.child(['g', 'araba'], 0.5, () => O.finN > 0, 90, () => { words = Math.max(words, O.words.length); });
      out.muted = [bow, words > 0, T.said.length, !!O.sync]; Snd.setMuted(false); out.unmuted = fine(dance(2)); T.until(() => T.said.length, 30); out.talk = T.said.length > 0;
      // çocuk bir nota söyleyip düşünüyor: bando 7-8 sn bekler. Hiç dokunmayana eskisi gibi 3,5 sn sonra başlar
      const lone = tap => { T.party(0, { stars: 5 }); T.until(() => O.song && End.guests.every(g => g.inst)); T.until(() => !End.voice.busy()); if (tap) { End.balloons = []; T.tap(250, 560); } const n = O.n, t = End.t; T.until(() => O.n > n, 20); return +(End.t - t).toFixed(1); };
      out.think = [lone(true), lone(false)];
      // ev sahibi notasını söylerken şakasını yaparsa üstüne bir de möö demez
      let voice = 0; const old = {}; for (const k of ['moo', 'quack', 'cluck', 'oink', 'baa']) { old[k] = Snd[k]; Snd[k] = function (...a) { voice++; return old[k].apply(this, a); }; }
      out.host = [0, 0]; for (let k = 0; k < 5; k++) { T.party(0, { know: true, stars: 5 }); T.song(); T.run(3); const g = End.gagN; for (let i = 0; i < 8 && !O.fin; i++) { const n = T.notes.length; voice = 0; T.tap(1170, 590); if (T.notes.length > n) out.host[0] += voice; T.run(1); } out.host[1] += End.gagN - g; }
      Object.assign(Snd, old); out.dead = O.dead; return out;
    });
    check('ses açılınca, ses saati yürüyünce bando titremez, vuruşu tutar', r.fine, r.beat);
    check('ses saati dururken kendi kendine çalınanlar birikmez', r.idle[0] && r.idle[1] < 40, r.idle);
    check('dururken yalnız ilk dokunuşun sesi bekler, sonra yine duyulur', r.held[0] > 0 && r.held.slice(1).every(n => n === 0) && r.after > 0, [r.held, r.after]);
    check('ses kapalıyken de yürür: yazılar çıkar, kimse konuşmaz', r.muted.join() === 'true,true,0,false', r.muted);
    check('açınca konuşurlar, vuruş yerinde', r.unmuted && r.talk, [r.unmuted, r.talk]);
    check('düşünen çocuğu bekler, hiç dokunmayana şarkıyı çalar', r.think[0] >= 7 && r.think[0] <= 8.5 && r.think[1] <= 4, r.think);
    check('ev sahibi notasının üstüne kendi sesini çıkarmaz', r.host[0] === 0 && r.host[1] > 3 && !r.dead, r.host);
  },

  // ---- akış: hiç dokunmayan çocuk aynı hikâyeyi görür, sıra karışmaz
  async akis(page, check, { open }) {
    const passive = async (p, list) => p.evaluate(list => list.map(([race, o, dead]) => {
      const O = Orkestra; T.party(race, o); if (dead) O.dead = true;
      const at = {}, once = (k, f) => { if (at[k] === undefined && f()) at[k] = +End.t.toFixed(1); }; let early = 0, calm = 0, wide = 0, seeking = 0, loose = 0;
      T.until(() => at.bayrak !== undefined || End.t > 95, 100, () => {
        once('flag', () => End.again.visible); once('band', () => O.band); once('loan', () => O.loan); once('song', () => O.song); once('flop', () => O.flop); once('fin', () => O.fin); once('bow', () => O.finN);
        once('close', () => T.lines(/^Harika/).length); once('bayrak', () => T.lines(/^Bayrağa/).length && T.lines(/^Harika/).length);
        if (O.song && !(End.again.visible && !End.reveal && !Story.call(Raccoon, 'partyBusy')) && !O.i) early++;
        if (End.again.visible && Story.call(Raccoon, 'partyBusy')) { seeking++; const d = Doodle.dead; Doodle.dead = true; if (O.free || O.song) loose++; Doodle.dead = d; } // Çizgiş'in resmi beklemese de
        if (O.band && End.again.visible && End.phase === 'free' && End.again.calm === !O.finN) calm++; else if (O.band && End.again.visible) wide++;
        if (Math.round(End.t * 60) % 20 === 0) End.draw();
      });
      return { race, dead, at, seeking, loose, early, calm, wide, close: T.lines(/^Harika/).length, flag: T.lines(/^Bayrağa/).length, stars: End.stars, fin: O.finN, reveal: End.reveal, depth: __game.ctxDepth(), seek: !!(Raccoon.pty && Raccoon.pty.seek) };
    }), list);
    const runs = [[0, { stars: 5 }], [0, { stars: 5 }, true], [4, { met: true, know: true, stars: 40, ep: 'B' }], [7, { met: true, know: true, stars: 20, ep: 'A' }], [3, { know: true, stars: 12, ep: 'C' }]];
    const ps = [page, ...await Promise.all([open(), open(), open(), open()])];
    const [first, dead, loan, seek, cave] = (await Promise.all(runs.map((q, i) => passive(ps[i], [q])))).map(q => q[0]);
    for (const q of [first, loan, seek, cave]) {
      check(`${q.race || 'ilk'}. yarışın partisi: bando, şarkı, final, selam, kapanış; hepsi bir kez`, q.at.band && q.at.song > q.at.flag - 0.1 && q.at.fin > q.at.song && q.at.bow > q.at.fin && q.at.close > q.at.bow && q.close === 1 && q.fin === 1, q);
      check(`${q.race || 'ilk'}. yarış: şarkı sahne boşalmadan başlamaz, 🏁 ilk selama kadar sakin`, !q.early && q.calm > 600 && q.wide < 5, q);
      check(`${q.race || 'ilk'}. yarış: çizim durumu temiz`, q.depth === 0, q.depth);
    }
    check('🏁 orkestrasız partideki kadar erken çıkar', Math.abs(first.at.flag - dead.at.flag) < 0.6, [first.at, dead.at]);
    check('hiç dokunmayan ilk selamı bir dakikadan önce görür', first.at.bow < 60, first.at);
    check('ilk şarkının son notasında biri mutlaka devrilir', first.at.flop > first.at.song && first.at.flop < first.at.fin, first.at);
    check('yalnız ilk selam yıldız verir', first.stars === 5 + 4, first.stars);
    check('saklambaçta davet Fındık’ın, saklambaç bitmeden şarkı yok', seek.seek && seek.flag === 1 && !seek.at.loan && seek.seeking > 60 && !seek.loose, seek);
    check('ödünç çalgı yalnız dördüncü yarışta', loan.at.loan > loan.at.flag - 0.1 && loan.at.loan < loan.at.song && !first.at.loan && !cave.at.loan, [first.at, loan.at, cave.at]);
  },

  // ---- oynayan çocuk: uzun parti, şarkılar ve finaller döner, adlar, anılar
  async oyun(page, check, { open }) {
    const p2 = await open();
    const [a, b] = await Promise.all([page.evaluate(() => {
      const O = Orkestra, pop = End.popBalloon, out = { tunes: [], fins: [], pops: 0 }; End.popBalloon = function (b) { out.pops++; pop.call(this, b); }; T.party(5, { know: true, met: true, stars: 20 }); Macera.seen.dev = 1; let was = 0, fin = null;
      T.until(() => End.phase === 'free');
      out.ok = T.child(['g', 'g', 'araba', 'ev', 'g', 'cizgis'], 0.5, () => O.finN > 4, 240, () => {
        if (O.fin && O.fin !== fin) { fin = O.fin; out.fins.push(fin.k); out.tunes.push(O.tune); } 
        if (Math.round(End.t * 60) % 25 === 0) End.draw();
      });
      T.run(1); out.stars = End.stars; out.names = T.lines(/^Ben /).length; out.heard = End.guests.every(g => g.heard && g.inst); out.depth = __game.ctxDepth(); return out;
    }), p2.evaluate(() => { // aynı kişi üst üste üç kez: upuzun nota ve devrilme; en çok 8 sn'de bir
      const O = Orkestra, out = {}; T.party(0, { know: true, stars: 5 }); T.song(); const g = End.guests[1]; T.until(() => O.free);
      const at = []; for (let i = 0; i < 4; i++) { T.tap(g.x, g.y - 40); at.push(!!O.flop); T.run(0.4); } out.at = at; T.run(0.8); const q = O.pose(g.kind, g.x); out.lie = q && q.rot; T.step(true); T.run(1.5); out.up = O.flop;
      // finaller: aynı şarkı baştan, her notayı çocuğun seçtiği söyler
      T.party(0, { know: true, stars: 5 }); T.song(); const who = []; T.child(['g', 'araba', 'ev', 'cizgis', 'gok'], 0.45, () => O.done > 0); O.cast.forEach(c => who.push(c.who)); T.until(() => O.fin); T.notes = []; T.until(() => !O.fin); out.replay = [who.join(), T.notes.slice(0, who.length).map(n => n.who).join()];
      // her ikinci selamda, anlatacak kimse kalmadıysa bir ad
      T.party(0, { know: true, stars: 5 }); T.song(); T.said = []; for (let i = 0; i < 2; i++) { T.finale('ev'); T.until(() => O.finN > i); } T.run(3); out.name = T.lines(/^Ben /).length;
      // geç kalan anı finalin ortasında anlatılmaz, selamdan sonra hemen anlatılır
      T.party(0, { stars: 5 }); T.until(() => O.free); T.tap(250, 560); T.finale('pasta'); T.run(0.5); const late = End.guests.find(h => !h.heard); T.tap(late.x, late.y - 40); End.talk(late); Voice.endAt = 0; T.run(1); out.late = [late.heard, O.fin !== null]; T.until(() => !O.fin); T.run(3); out.after = late.heard;
      // kimse üst üste söylemediyse ilk şarkının son notasını söyleyen devrilir; sonraki şarkılarda zorla değil
      out.last = []; T.party(0, { stars: 5 }); T.until(() => O.free); const drop = () => { O.flop = null; T.child(['g', 'araba'], 0.6, () => O.done > 0); out.last.push([O.i === O.T.length, !!O.flop, O.flop && O.flop.who === O.cast.at(-1).who].join()); }; drop(); T.until(() => O.finN); drop();
      return out;
    })]);
    check('ilk şarkının son notasında devrilme garantili', b.last.join(' ') === 'true,true,true true,false,', b.last);
    check('beş şarkı, beş final: hepsi oynanır', a.ok && a.fins.length === 5 && a.depth === 0, a);
    // pasta bu çocuğa çıkmıştı: önce öteki üçü gelir
    check('şarkı ve final art arda aynı değil, finaller sırayla hepsi çıkar', new Set(['pasta', ...a.fins.slice(0, 3)]).size === 4 && a.fins.every((k, i) => k !== a.fins[i - 1]) && a.tunes.every((k, i) => k !== a.tunes[i - 1]), [a.fins, a.tunes]);
    check('herkes anlattı ve çalgısını aldı', a.heard, a);
    check('adlar ara ara duyulur', a.names >= 2 && a.names < 20 && b.name === 1, [a.names, b.name]);
    check('beş selamın yalnız ilki yıldız verir', a.stars === 20 + 4 + a.pops, [a.stars, a.pops]);
    check('üç kez aynı kişi: devrilir, kalkar', b.at.join() === 'false,false,true,true' && b.lie > 1 && b.up === null, b);
    check('finalde çocuğun seçtikleri aynı sırayla söyler', b.replay[0] === b.replay[1], b.replay);
    check('geç anı finalden sonra', !b.late[0] && b.late[1] && b.after, [b.late, b.after]);
  },

  // ---- finaller: dokunuş, çizildikleri yerde bulur; yazılar hiçbir şeyi örtmez
  async final(page, check, { open }) {
    const [p2, p3] = await Promise.all([open(), open()]);
    const [hit, over, cakeOver] = await Promise.all([page.evaluate(() => {
      const O = Orkestra, out = {}; T.party(6, { ep: 'A', know: true, stars: 5 }); T.song();
      // çizimin gerçek yeri: ctx'in dönüşümünden (gövdenin ortası). stand'in kullandığı dönüşüm burada baştan hesaplanır
      const body = who => { const s = O.spot(who), m = new DOMMatrix().translate(s[0], s[1]), q = O.pose(who, s[0]) || { dx: 0, dy: 0, rot: 0, s: 1 }; m.translateSelf(q.dx, q.dy - 40).rotateSelf(q.rot * 180 / Math.PI).scaleSelf(q.s).translateSelf(0, 40 - s[2]); return [m.e, m.f]; };
      for (const k of ['sis', 'dev', 'pasta', 'ev']) {
        let n = 0, ok = 0; const miss = [];
        for (const who of [...End.guests.map(g => g.kind), 'araba', End.host, 'cizgis', 'findik']) for (let i = 0; i < 9; i++) {
          O.fin = null; T.finale(k); T.run(0.3 + i * 0.47); End.balloons = []; T.notes = []; O.sndT = -9;
          const [x, y] = body(who); T.tap(x, y); n++; const got = T.notes[0] && T.notes[0].who; if (got === who) ok++; else miss.push([who, i, got]);
        }
        O.fin = null; out[k] = [ok, n, miss];
      }
      // dans eden pasta ve uçan ev de çalar, güçlenir
      T.finale('pasta'); T.run(1.5); O.sndT = -9; T.notes = []; const c = O.dancer; T.tap(c.x, c.y - 190); out.cake = [T.notes[0].who, O.kick]; O.fin = null;
      T.finale('ev'); T.run(3); O.sndT = -9; T.notes = []; const h = O.house; T.tap(815 + h.dx, 330 + h.dy); out.house = [T.notes[0].who, O.kick, h.dy < -100]; O.fin = null; return out;
    }), ...[p2, p3].map((p, late) => p.evaluate(late => {
      // yazılar, 💬'lar, anı resimleri ve pastanın yüzü: hiçbiri ötekini örtmez
      const O = Orkestra, c = document.getElementById('game').getContext('2d'), out = { frames: 0, bad: 0, face: 0, worst: null };
      const cut = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
      const look = () => {
        const boxes = O.words.filter(q => q.w).map(q => { c.font = `800 ${q.size}px "Baloo 2"`; const w = c.measureText(q.str).width / 2; return ['yazı ' + q.str, [q.x - w, q.y - q.size * 0.36, q.x + w, q.y + q.size * 0.36]]; }), words = boxes.length;
        for (const g of End.guests) { const y = g.y - End.guestTop(g); if (!g.heard && O.spotlight < 0.5 && End.phase === 'free') boxes.push(['💬', [g.x + 2, y - 92, g.x + 50, y - 50]]); if (g.picT > 0.2) boxes.push(['resim', [g.x - 30, y - 136, g.x + 50, y - 56]]); }
        const d = O.dancer; if (d && d.face === 1) boxes.push(['yüz', [d.x - 55, d.y - 135, d.x + 55, d.y - 25]]);
        if (words || d) out.frames++;
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if ((i < words || boxes[j][0] === 'yüz') && cut(boxes[i][1], boxes[j][1]) > 60) { out.bad++; out.worst = [boxes[i], boxes[j], O.fin && O.fin.k]; }
      };
      for (const [what, gap] of [[['g'], 0.7], [['g', 'araba', 'ev'], 0.45], [['g', 'cizgis', 'g', 'araba'], 0.6]]) {
        T.party(0, { know: late > 0, stars: 20 }); T.until(() => End.phase === 'free'); if (late) { T.song(); T.finale('pasta'); }
        T.child(what, gap, () => O.finN > 0, 60, look);
      }
      return out;
    }, late))]);
    for (const k of ['sis', 'dev', 'pasta', 'ev']) check(`${k}: dokunuş, çizildiği yerdekini söyletir`, hit[k][0] === hit[k][1] && hit[k][1] === 72, hit[k]);
    check('dans eden pasta ve uçan ev de dokunuşa karşılık verir', hit.cake.join() === 'can,1' && hit.house.join() === 'can,1,true', [hit.cake, hit.house]);
    check('yazılar birbirini, 💬’ları ve anı resimlerini örtmez', over.frames > 1000 && over.bad / over.frames < 0.005, over);
    check('dans eden pastanın yüzü açık kalır', cakeOver.frames > 500 && cakeOver.bad / cakeOver.frames < 0.005, cakeOver);
  },

  // ---- ödünç çalgı: yakalanınca, üç dokunuştan sonra, kendiliğinden
  async odunc(page, check) {
    const r = await page.evaluate(() => {
      const O = Orkestra, out = {}, begin = (ep, o) => { T.party(4, Object.assign({ ep, met: true, know: true, stars: 5 }, o)); T.until(() => O.loan && O.loan.st === 'cal'); O.loan.t = 0; T.run(0.3, 6); };
      const end = () => { const t = End.t; T.until(() => O.song && !O.loan, 20); T.run(0.3, 6); const g = End.guests.map(q => [!!q.inst, !!q.lent, Math.round(q.turn)].join()); return { sec: +(End.t - t).toFixed(1), g: [...new Set(g)].join(' '), fnd: Raccoon.pty.st + ' ' + Math.round(Raccoon.pty.x), said: T.said.filter(q => q.who === 'findik').map(q => q.line).slice(-1)[0] }; };
      begin('A'); T.tap(O.loan.x, O.loan.y - 45); out.caught = end();
      out.ate = Raccoon.pty.slice >= 0.5;
      begin('A'); T.said = []; for (let i = 0; i < 3; i++) { T.tap(250 + i, 640); T.run(0.4, 6); } out.st = O.loan.st; out.fell = end();
      begin('B'); out.wait = end(); // masada değilken de gelir
      out.lateSlice = Raccoon.pty.slice;
      begin('A'); T.tap(O.loan.x, O.loan.y - 45); end(); const n = T.notes.length; T.tap(955, 525); out.sings = T.notes[n] && T.notes[n].who; out.dead = [O.dead, Raccoon.dead];
      out.not = [[2, {}], [4, { met: false }], [4, { know: false }], [3, { met: true, know: true }]].map(([n, o]) => { T.party(n, Object.assign({ ep: 'B', stars: 5, know: true }, o)); T.until(() => O.song, 60); return O.loaned; });
      return out;
    });
    const home = q => q.g === 'true,false,1' && q.fnd === 'table 955';
    check('dokununca "Yakalandım!" der, geri verir, masaya oturur', home(r.caught) && r.caught.said === 'Yakalandım!' && r.caught.sec < 2, r.caught);
    check('üç dokunuştan sonra yerinden düşer, geri verir', r.st === 'dus' && home(r.fell) && r.fell.said === 'Eyvah!' && r.fell.sec < 3.2, [r.st, r.fell]);
    check('dokunulmazsa 5 sn’de kendisi geri verir', home(r.wait) && r.wait.sec > 4 && r.wait.sec < 7.5, r.wait);
    check('yalnız ikramda bulunan Fındık dilim alır', r.ate && r.lateSlice < -5, [r.ate, r.lateSlice]);
    check('sonra o da söyler', r.sings === 'findik' && !r.dead.some(Boolean), [r.sings, r.dead]);
    check('tanışılmadan, ilk orkestrada, tek sayılı yarışta olmaz', r.not.join() === 'false,false,false,false', r.not);
  },

  // ---- Çizgiş bandoda: kendi sesi, yüzü madalyada; resmi ve kâğıdı şarkıyla karışmaz
  async cizgis(page, check) {
    const r = await page.evaluate(() => {
      const O = Orkestra, { Doodle, Paper } = __game, G = __game, out = {}; // önünden geçen balon dokunuşu kapar (önce o patlar): burada kâğıdın ve Çizgiş'in kendisine bakılıyor
      const sheet = () => { const c = Doodle.picAt(); End.balloons = []; T.tap(c.x, c.y); };
      T.party(0, { stars: 20 }); let clash = 0, flip = 0; T.until(() => O.finN > 0, 100, () => {
        const p = Doodle.p; if (p.show >= 0 && p.show < 2.6 && (O.song || O.loan || O.telling())) clash++; if (O.song && p.flip > 0 && p.flip < 1) flip++;
      }); out.passive = [clash, flip];
      clash = 0; for (const gap of [0.3, 0.7, 1.6]) { let was = -1; T.party(0, { stars: 20 }); T.until(() => End.phase === 'thanks'); T.child(['g', 'araba', 'g', 'gok'], gap, () => O.finN > 0, 90, () => { const p = Doodle.p; if (p.show >= 0 && p.show < 2 && (O.song || O.loan)) clash++; if (was < 0 && p.show >= 0 && O.telling()) clash += 100; was = p.show; }); } out.active = clash;
      // yıldızı bol parti: çıkartma çıkar. Resim kavanozu, gösteriyi, saklambacı bekler; kâğıt saklambaçta ve ilk şarkıda arkasını çevirmez
      out.jar = []; for (const race of [0, 7]) {
        T.party(race, { know: true, met: true, stars: 45, ep: 'A' }); const q = { race, won: 0, over: 0, seek: 0, hid: 0, flip: 0, shown: 0, look: 0 }; let was = 0;
        T.until(() => O.finN > 0, 110, () => {
          const p = Doodle.p, big = p.show >= 0 && p.show < 2.6, hide = Story.call(Raccoon, 'partyBusy');
          if (End.reveal) q.won++; if (hide) q.seek++; if (big) { q.shown++; if (End.reveal || !End.again.visible) q.over++; if (hide) q.hid++; } if (big && End.guests.every(g => g.turn < 0)) q.look++; if (p.flip > was && (hide || (O.song && !O.finN))) q.flip++; was = p.flip;
        }); q.said = T.said.map(v => v.line).filter(l => /^(Seni çizdim|Bayrağa bas)/.test(l)).map(l => l[0]).join(''); out.jar.push(q);
      }
      // resminden sonra Fındık saklansa da, ilk şarkı başlasa da kâğıt bekler
      T.party(0, { know: true, stars: 5 }); T.until(() => Doodle.p.show > 5); const busy = Raccoon.partyBusy; Raccoon.partyBusy = () => true; O.song = false; T.run(4); out.hide = [Doodle.p.flip]; Raccoon.partyBusy = busy;
      T.party(0, { know: true, stars: 5 }); T.song(); Object.assign(Doodle.p, { show: 7, flip: 0 }); T.run(2); out.hide.push(O.song && !O.finN, Doodle.p.flip); T.until(() => O.finN); T.run(4); out.hide.push(Doodle.p.flip);
      // dokununca sıradaki notayı söyler, zıplar; yüzü madalyada; finalde dans eder
      T.party(0, { know: true, stars: 5 }); T.song(); T.until(() => Doodle.p.flip >= 1); End.balloons = []; T.tap(Doodle.p.x, 660); out.sing = [O.cast[0].who, Doodle.p.hv > 300, Doodle.p.singT > 0]; T.run(0.7, 5);
      // şarkının ortasında kâğıda değmek nota söyletir, kâğıt açılmaz; hemen ikinci kez değince açılır
      T.tap(250, 560); T.run(0.5); sheet(); out.once = [G.scene === End, O.i, O.cast[2].who, Doodle.p.wob > 0]; T.run(0.4); T.tap(250, 560); T.run(0.4); sheet(); out.again = G.scene === End; T.run(0.4); sheet(); out.open = G.scene === Paper;
      // çalmayı bırakınca tek dokunuş yeter; finalde hiç açılmaz
      T.party(0, { know: true, stars: 5 }); T.song(); T.until(() => Doodle.p.flip >= 1); for (let i = 0; i < 3; i++) { T.tap(250, 560); T.run(0.4); } T.run(3.1); sheet(); out.rest = G.scene === Paper;
      T.party(0, { know: true, stars: 5 }); T.song(); T.until(() => Doodle.p.flip >= 1); T.finale('sis'); T.run(1.5, 9); sheet(); T.run(0.1); sheet(); out.fin = G.scene === End; const q = O.pose('cizgis', 84); out.fly = q.dy;
      // yeni bir söyleyen: SINGERS'a bir satır yeter; şarkıda, madalyada, finalde
      let hop = 0; SINGERS.yeni = { no: 8, lv: 1, word: 'BLUP!', face: '🟣', col: '#9b5de5', sing: SINGERS.can.sing, at: () => [700, 640, 30, 50], hop: v => { hop = v; } };
      T.party(0, { know: true, stars: 5 }); T.song(); O.touch('yeni'); out.row = [O.cast[0].who, O.words.at(-1).str, hop > 300]; T.run(1, 6);
      T.finale('sis'); T.run(2, 9); const f = O.figures().find(q => q.who === 'yeni'); O.sndT = -9; T.notes = []; T.tap(f.x, f.y); out.row.push(T.notes[0].who, f.y < 560); T.run(1, 9); delete SINGERS.yeni;
      out.dead = [O.dead, Doodle.dead, G.ctxDepth()]; return out;
    });
    check('resminin anı şarkıya, anılara, çalgılara denk gelmez', r.passive.join() === '0,0' && r.active === 0, [r.passive, r.active]);
    check('resim, çıkartma gösterisi ve saklambaç bitince kalkar, üstüne bir şey gelmez', r.jar.every(q => q.won > 60 && q.shown > 120 && !q.over && !q.hid) && r.jar[1].seek > 60, r.jar);
    check('"Seni çizdim!" her zaman duyulur, saklambaçta davetten önce; herkes resme bakar', r.jar[0].said[0] === 'S' && r.jar[1].said.startsWith('SB') && r.jar.every(q => q.look > 120), r.jar);
    check('kâğıt ilk şarkıda ve saklambaçta arkasını çevirmez', r.jar.every(q => !q.flip) && r.hide.join() === '0,true,0,1', [r.jar, r.hide]);
    check('dokununca sıradaki notayı söyler, zıplar', r.sing.join() === 'cizgis,true,true', r.sing);
    check('şarkı çalan parmak kâğıdı açmaz, nota söyletir', r.once.join() === 'true,3,cizgis,true' && r.again, [r.once, r.again]);
    check('art arda ikinci dokunuş kâğıdı açar', r.open, r.open);
    check('çalmayı bırakınca tek dokunuş açar', r.rest, r.rest);
    check('finalde herkesle uçar, kâğıt açılmaz', r.fin && r.fly < -40, [r.fin, r.fly]);
    check('yeni söyleyen: tek satır', r.row.join() === 'yeni,BLUUP!,true,yeni,true', r.row);
    check('hata yok, çizim durumu temiz', r.dead.join() === 'false,false,0', r.dead);
  },

  // ---- sağlamlık: klavye, gerçek ses, bozuk kayıt, hata, her yere basan çocuk
  async saglam(page, check, { open }) {
    const p2 = await open(), p3 = await open(() => { localStorage.setItem('cade-macera', '{"n":3,"seen":{"sarki":["yok",7],"final":["constructor"],"orkestra":"x"}}'); });
    const [r, live, broken] = await Promise.all([page.evaluate(() => {
      const O = Orkestra, G = __game, out = {}, err = console.error;
      // yalnız klavye
      T.party(0, { stars: 5 }); T.until(() => End.phase === 'free'); let i = 0, last = 0, notes = 0, n = 0;
      out.keys = T.until(() => O.finN > 0, 90, () => { if (End.t - last < 0.45) return; last = End.t; const k = T.notes.length; End.key({ key: ['a', ' ', 'k', 'm', ' ', 'z'][i++ % 6] }); n++; if (T.notes.length > k) notes++; }); out.keyed = [notes, n]; T.run(3); End.key({ key: 'Enter' }); out.enter = G.scene === G.Drive;
      // hata: yalnız orkestra susar, parti sürer
      for (const [k, name] of [['partyUpdate', 'şarkıda'], ['partyDraw', 'çizimde'], ['pose', 'finalde']]) {
        T.party(4, { know: true, met: true, stars: 5 }); k === 'partyUpdate' ? T.until(() => O.loan) : T.song(); if (k === 'pose') T.finale('sis'); const f = O[k]; console.error = () => {}; O[k] = () => { throw new Error('deneme'); }; T.step(true); T.step(true); O[k] = f; console.error = err;
        const c = G.car.honkT; T.run(1, 6); out.music = [...out.music || [], Music.cur]; G.car.honkT = 0; T.tap(250, 560); out[name] = [O.dead, O.band, G.scene === End, G.car.honkT > 0, G.ctxDepth(), T.until(() => T.lines(/^Harika/).length, 60)];
      }
      // çizimin ortasında okunan bir değerde hata: yalnız orkestra susar, kare yarım kalmaz, 🏁 çıkar
      out.read = []; for (const k of ['busy', 'dancer', 'house', 'spotlight', 'hintAt', 'spot']) {
        const d = Object.getOwnPropertyDescriptor(O, k), bad = () => { throw new Error('deneme'); }; T.party(0, { know: true, stars: 5 }); T.until(() => End.phase === 'free'); console.error = () => {};
        Object.defineProperty(O, k, d.get ? { get: bad, configurable: true } : { value: bad, configurable: true, writable: true }); let ok = true; try { T.run(1, 6); T.until(() => End.again.visible, 40); T.run(1, 6); } catch (e) { ok = false; }
        console.error = err; Object.defineProperty(O, k, d); out.read.push([k, ok, O.dead, End.again.visible, G.ctxDepth()].join());
      }
      // şarkının ortasında kazanılan yıldızlar kavanoza sonra dökülür
      T.party(0, { know: true, stars: 5 }); T.song(); T.tap(250, 560); T.run(0.3); const p0 = End.poured, i0 = O.i; End.stars += 3; End.shown = End.stars; T.run(1.5); out.pour = [i0 > 0 && O.song && O.i > 0, End.poured - p0]; T.until(() => End.poured === End.stars, 60); out.pour.push(End.poured - p0);
      // yarıda çıkış: sonraki sahneye bir şey sızmaz
      T.party(0, { know: true, stars: 5 }); T.song(); T.finale('ev'); T.run(1); G.go(G.Garage); T.run(2, 20); out.left = [O.band, O.song]; return out;
    }), p2.evaluate(() => { // gerçek ses bağlamıyla, dakikalarca, saniyede on dokunuş, her yere
      const O = Orkestra, G = __game; G.Snd.init(); T.party(5, { know: true, met: true, stars: 20 }); T.until(() => End.phase === 'thanks'); let k = 0, music = 0;
      T.until(() => End.t > 150, 160, () => { if (++k % 6 === 0) { const x = 170 + Math.random() * 1080, y = 100 + Math.random() * 600; if (![End.again, End.garage].some(b => Math.hypot(x - b.x, y - b.y) < b.r * 1.2)) End.click({ x, y, id: 1 }); } if (k % 9 === 0) End.draw(); Music.update(); if (Music.cur === 'bando') music++; });
      return { on: !!G.Snd.ac, scene: G.scene === End, fin: O.finN, dead: Story.mods().some(m => m.dead), depth: G.ctxDepth(), music, words: O.words.length, notes: T.notes.length };
    }), p3.evaluate(() => { __game.Macera.load(); T.party(3, { fresh: false, stars: 5 }); const ok = T.child(['g', 'araba'], 0.4, () => Orkestra.finN > 1, 120); return [ok, Orkestra.dead]; })]);
    check('yalnız klavyeyle oynanır, her tuş bir ses', r.keys && r.keyed[0] >= r.keyed[1] - 1 && r.enter, [r.keys, r.keyed, r.enter]);
    for (const k of ['şarkıda', 'çizimde', 'finalde']) check(`${k} hata: orkestra susar, parti biter`, r[k].join() === 'true,false,true,true,0,true', r[k]);
    check('hatadan sonra müzik partinin müziğine döner', r.music.join() === 'party,party,party', r.music);
    check('okunan değerlerde hata: kare yarım kalmaz, 🏁 yine çıkar', r.read.every(q => /,true,true,true,0$/.test(q)), r.read);
    check('şarkının ortasında kavanoza yıldız dökülmez, sonra dökülür', r.pour.join() === 'true,0,3', r.pour);
    check('yarıda çıkınca bando durur', r.left.join() === 'false,false', r.left);
    check('gerçek sesle, her yere basan çocuk', live.on && live.scene && live.fin > 3 && !live.dead && live.depth === 0 && live.music > 100 && live.words <= 5, live);
    check('bozuk kayıt', broken.join() === 'true,false', broken);
  },
};

(async () => {
  const want = process.argv.slice(2).filter(a => !a.startsWith('-')), names = Object.keys(GROUPS).filter(k => !want.length || want.includes(k));
  const browser = await chromium.launch();
  let bad = 0, n = 0;
  const t0 = Date.now();
  await Promise.all(names.map(async name => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const errors = [], log = [];
    const open = async extra => {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(String(e.stack || e)));
      page.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errors.push(m.text()); });
      await page.addInitScript(clock);
      if (extra) await page.addInitScript(extra);
      await page.goto(BASE); await page.waitForFunction(() => window.__game);
      await page.evaluate(HELPERS); await page.evaluate(SOUND);
      return page;
    };
    const check = (what, ok, info) => { n++; if (!ok) { bad++; log.push('  ✗ ' + what + ' — ' + JSON.stringify(info)); } };
    const s = Date.now();
    try { await GROUPS[name](await open(), check, { open, context }); } catch (e) { check('grup çalıştı', false, String(e.stack || e)); }
    check('sayfada hata yok', !errors.length, errors.slice(0, 3));
    console.log(`${log.length ? '✗' : '✓'} ${name} (${((Date.now() - s) / 1000).toFixed(1)} sn)` + (log.length ? '\n' + log.slice(0, 30).join('\n') : ''));
    await context.close();
  }));
  await browser.close();
  console.log(bad ? `${bad}/${n} denetim başarısız` : `${n} denetim tamam`, `(${((Date.now() - t0) / 1000).toFixed(0)} sn)`);
  process.exit(bad ? 1 : 0);
})();
