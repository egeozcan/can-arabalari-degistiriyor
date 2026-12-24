#!/usr/bin/env node
// Yapış denetimi: son düzlüğün yapışkan topu, yolu, tekmesi, korosu, arabanın dönüşü, bitişi ve partisi. Sahte saat, oyunun kendi dokunuşları.
//   python3 -m http.server 8000      (depo kökünde, açık değilse)
//   node tools/test-yapis.js              → hepsi
//   node tools/test-yapis.js tur bitis    → yalnızca bu gruplar
//   BASE=http://127.0.0.1:8000/ node tools/test-yapis.js
//   SEED=5 node tools/test-yapis.js       → başka bir rastgelelikle (denetimler hepsinde geçmeli)
// Yeni denetim eklemek: aşağıdaki GROUPS'a bir grup ya da var olan gruba bir check ekle.
// Her grup kendi sayfasında (kayıtlar ayrı) ve hepsi aynı anda çalışır; sayfadaki yardımcılar: window.T (HELPERS).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8000/', SEED = +(process.env.SEED || 1);

// ---- sahte saat (performance.now, setTimeout, kare döngüsü) ve hep aynı rastgelelik: sonuçlar her çalıştırmada aynı
function clock(seed) {
  let now = 0, id = 0, timers = [];
  performance.now = () => now;
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f: () => f(...a) }); return id; };
  window.clearTimeout = i => { timers = timers.filter(q => q.id !== i); };
  window.requestAnimationFrame = () => 0;
  Math.random = () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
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
  const G = window.__game, { Drive, End, Story, Yapis, Doodle, Macera, Voice } = G, CARX = 300;
  const oval = (rx, ry) => Array.from({ length: 25 }, (_, i) => [Math.round(450 + Math.cos(i / 4) * rx), Math.round(260 + Math.sin(i / 4) * ry)]).flat();
  const T = window.T = {
    dt: 1 / 60, said: [], CARX, LANES: [440, 540, 640],
    step(draw) { __advance(T.dt * 1000); G.scene.update(T.dt); G.updateP(T.dt); if (draw) G.scene.draw(); },
    run(sec, draw) { for (let i = Math.round(sec * 60); i > 0; i--) T.step(draw && i % draw === 0); },
    clean() { localStorage.clear(); Macera.reset(); Doodle.load(); }, // hiç oynanmamış oyun
    doodle(n = 1) { for (let e = 0; e < n; e++) Doodle.list.push({ e: e % 2, s: [[1, ...oval(150, 130)], [4, ...oval(40, 30)]] }); Doodle.cur = Doodle.own; }, // hazır çizimler
    // oynayan çocuk: 0,75 sn'de bir, ilerideki bir şeye dokunur
    child(f) {
      if (f % 45 || Drive.finished) return;
      const q = Story.targets.filter(c => c.lane !== undefined && c.x > 520 && c.x < 1130 && c.y > 400 && (Yapis.mode === 'roll' || Story.slow));
      if (q.length) { const g = q[Math.floor(Math.random() * q.length)]; Drive.click({ x: g.x, y: g.y }); }
    },
    tap(x, y) { Drive.click({ x, y, id: 1 }); Drive.up(); },
    // n. yarış, partiye dek. o: G.race seçenekleri + { who: 'child' | f => …, each(f), until(), end: bitişte de oyna }; until() doğru olunca yarıda bırakır
    race(n, o = {}) {
      const who = o.who === 'child' ? T.child : o.who || (() => {}), r = { n };
      for (const k in G.keys) G.keys[k] = false;
      Voice.endAt = 0; T.said = []; G.race(n, Object.assign({ start: true }, o));
      for (let f = 0; f < 60 * 200 && G.scene === Drive; f++) {
        T.step(o.draw && f % o.draw === 0 && Yapis.on && (Yapis.mode !== 'wait' || Drive.sx(Yapis) < 1300)); // çizim yavaştır: yalnızca top varken
        if (G.scene !== Drive) break;
        if (Drive.startT <= 0) who(f);
        if (o.each) o.each(f);
        if (o.until && o.until()) { r.stopped = true; break; }
        if (Yapis.mode === 'end' && !r.w) r.w = Yapis.w;
        r.finT = Drive.finT; r.capV = Story.capV;
      }
      return Object.assign(r, { party: G.scene === End, stars: Drive.stars });
    },
    rolling: (n, o = {}, sec = 0.1) => T.race(n, Object.assign({ until: () => Yapis.rolling && Yapis.rollT > sec }, o)), // top yapışana dek
    // topun önü bomboş: yalnızca denetimin koydukları (put: arabanın dx önüne, kendi şeridine)
    alone(sec = 1) {
      T.rolling(6, { turn: false }, sec); T.clear();
      Object.assign(Yapis, { load: [], choir: [], hat: 0, off: 0, ov: 0, shape: '', shapeT: 0, zipT: 0 });
    },
    clear() { for (const o of Drive.objs) if (o.x > Drive.dist && o.type !== 'finish') { o.done = true; if (o.type === 'stop') o.state = 'gone'; } },
    put(type, dx, o = {}) {
      const q = Object.assign({ type, x: Drive.dist + CARX + dx, lane: Drive.lane, t: 0 }, o);
      Drive.objs.push(q); Drive.objs.sort((a, b) => a.x - b.x); return q;
    },
    party(o = {}) { T.race(o.n || 4, Object.assign({ who: 'child' }, o)); for (let i = 0; i < 60 * 60 && !(Yapis.pty && !Yapis.pty.run && ['thanks', 'free'].includes(End.phase)); i++) T.step(); },
  };
  Voice.say = function (t, force, who) {
    const now = performance.now();
    if (!force && now - this.last < 900) return;
    this.last = now; this.endAt = now + this.est(t) * 1000; T.said.push({ line: t, who, t: Drive.t });
  };
  Voice.stop = function () { this.endAt = 0; };
}

const GROUPS = {
  // ---- topun yolu: binlerce yolun kuralları
  async yol(page, check) {
    const r = await page.evaluate(() => {
      const { buildCourse, LAYOUTS, YAP, Yapis, Doodle, Story } = __game, bad = {}, out = { fans: {} };
      const fail = (m, k) => { bad[m + ' ' + k] = (bad[m + ' ' + k] || 0) + 1; }, inside = (q, a, b) => q.x > a && q.x < b;
      for (const k in LAYOUTS) for (const turn of [false, true]) for (let n = 0; n < 300; n++) {
        const l = LAYOUTS[k], guest = n % 2 ? { k: 'toy', i: 'dino' } : null, key = k + (turn ? 'd' : '');
        const o = buildCourse(['inek', 'ordek', 'tavuk', 'domuz'], { layout: +k, win: 1250, ball: { turn, guest, family: ['', 'hat', 'animal'][n % 3] } });
        const th = o.filter(q => q.type === 'thing'), show = o.some(q => q.type === 'hotair' || q.parade), first = th.filter(q => q.x < l.yap + YAP.col + 100);
        if (o.miss.length) fail('eksik', key);
        if (new Set(first.map(q => q.lane)).size !== 3 || new Set(first.map(q => q.it.k)).size !== 3) fail('ilk sırada üç şeritte üç başka şey yok', key);
        if (th.some(q => q.x < l.yap) || Math.max(...th.map(q => q.x)) < 17000) fail('sıralar yerinde değil', key);
        if (!th.some(q => q.it.k === 'animal' && q.lane !== 1)) fail('kenarda hayvan yok', key);
        // hangi şeritten giderse gitsin topa bir şeyler yapışır (şeyler ve hediyeler)
        const sticky = lane => o.filter(q => q.lane === lane && q.x > l.yap && ['thing', 'gift', 'animal'].includes(q.type)).length;
        if (Math.min(sticky(0), sticky(1), sticky(2)) < (turn ? 2 : 3)) fail('şerit boş gibi', key);
        if (th.filter(q => q.guest).length !== (guest ? 1 : 0)) fail('konuk sayısı', key);
        for (const q of th) for (const z of o) if (z !== q && z.lane === q.lane && Math.abs(z.x - q.x) < 60 && !z.parade) fail('üst üste ' + z.type, key);
        if (turn && o.some(q => inside(q, ...YAP.turn.clear) && !q.span)) fail('dönüşün yolu dolu', key);
        if (turn && !(o.filter(q => q.rowId === 'mud').every(q => q.x === YAP.turn.row) && o.some(q => q.type === 'stop' && q.x === YAP.turn.stop))) fail('dönüşten önceki yerler', key);
        // her yarışta bir gösteri ve bir kapı, 5'ten başka hepsinde bir de yıkama; ne gösterinin içinde ne topun burnunun dibinde
        const spec = o.filter(q => q.type === 'gate' || q.type === 'wash'), stars = o.filter(q => q.type === 'star' && Math.abs(q.x - l.show - 280) < 281).map(q => q.x);
        if (!show) fail('gösteri yok', key);
        if (spec.filter(q => q.type === 'gate').length !== 1 || spec.filter(q => q.type === 'wash').length !== (+k === 5 ? 0 : 1)) fail('kapı ya da yıkama yok', key);
        if (spec.some(q => q.x > l.show - 60 && q.x <= Math.max(l.show + 320, ...stars))) fail('gösterinin içinde kapı', key);
        if (spec.some(q => q.x < l.yap && l.yap - q.x < 650)) fail('kapıdan hemen sonra top', key);
        // ilk yarışların yolu (4): üçüncü arkadaştan hırsıza kadar soluk; ikinciyle arasında muz ve hız yok
        const third = l.stops[2];
        if (+k === 4) {
          if ((l.ep - third) / 440 < 4) fail('ilk yarışta soluk kısa', key);
          if (o.some(q => inside(q, third, l.ep + 1400) && (q.span || q.parade || ['hotair', 'stop', 'tray'].includes(q.type)))) fail('ilk yarışta soluk yok', key);
          if (o.some(q => inside(q, l.stops[1], third) && ['banana', 'boost'].includes(q.type))) fail('üçüncü arkadaşın önünde muz ya da hız', key);
        }
      }
      // eski Çizgişler topun yolunda beklemez
      T.clean(); T.doodle(4);
      for (const k in LAYOUTS) for (let n = 0; n < 60; n++) {
        Story.layout = +k; Doodle.start(); const f = Doodle.fans || [];
        out.fans[k] = Math.min(out.fans[k] === undefined ? 9 : out.fans[k], f.length);
        if (f.some(q => q.x > LAYOUTS[k].yap - 250)) fail('Çizgiş topun yolunda', k);
      }
      // on iki yarış, sekiz çocuk: her birinde neler var, hangilerinde araba döner; torba aynısını art arda vermez
      out.races = []; out.none = [];
      for (let k = 0; k < 8; k++) {
        T.clean();
        for (let n = 1; n <= 12; n++) {
          __game.race(n); __game.Macera.spent(Story.ep);
          const has = f => __game.Drive.objs.some(f), wash = has(q => q.type === 'wash') || (n > 7 && Story.layout === 5);
          if (!k) out.races.push([Yapis.turn, Yapis.end]);
          if (!wash || !has(q => q.type === 'hotair' || q.parade) || !has(q => q.type === 'gate')) out.none.push([n, Story.layout]);
        }
      }
      return Object.assign(out, { bad });
    });
    const seen = i => r.races.map(q => q[i]);
    check('3600 yolda bütün kurallar', !Object.keys(r.bad).length, r.bad);
    check('eski Çizgişler toptan önce sığar', Object.values(r.fans).every(n => n >= 2), r.fans);
    check('her yarışta gösteri ve kapı, ilk yedisinin hepsinde araba yıkama', !r.none.length, r.none);
    check('ilk yarışlarda finaller: pat, pat, labut, gol', seen(1).slice(0, 4).join() === 'pat,pat,labut,gol', seen(1));
    check('araba 2., 5., 7. … yarışta döner', seen(0).map((t, i) => t ? i + 1 : 0).filter(Boolean).join() === '2,5,7,9,11', seen(0));
  },

  // ---- yapışma, büyüme: hiç dokunmayan da oynayan da
  async topla(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, YAP } = __game, out = { passive: [], child: [] };
      for (const who of ['passive', 'child']) for (let k = 0; k < 60; k++) {
        const n = k % 6 + 1; if (n === 1) T.clean();
        const q = { n, turn: false, first: 0, last: 0, things: 0, big: 0, load: 0, all: 0, twice: 0 }, on = new Set();
        const g = T.race(n, { who: who === 'child' ? 'child' : null, each() {
          if (Yapis.rolling) {
            if (Yapis.turn) q.turn = true;
            if (Yapis.n && !q.any) q.any = Yapis.rollT;
            q.late = Yapis.late > 0;
            if (Yapis.things > q.things) { q.things = Yapis.things; q.first = q.first || Yapis.rollT; q.last = Drive.dist + T.CARX; }
            q.big = Math.max(q.big, Yapis.r); q.load = Math.max(q.load, Yapis.load.length); q.all = Math.max(q.all, Yapis.w); q.dev = Yapis.dev;
          }
          if (Yapis.mode === 'end' && !Yapis.burst) q.final = Yapis.r;
        } });
        for (const o of Drive.objs) if (o.stuck) on.add(o);
        out[who].push(Object.assign(q, { stuck: on.size, party: g.party, capV: g.capV, left: Drive.objs.filter(o => o.leapT !== undefined && !o.stuck).length, depth: __game.ctxDepth(), dead: Yapis.dead }));
      }
      return Object.assign(out, { r1: YAP.r1, devR: YAP.devR, max: YAP.max });
    });
    const both = [...r.passive, ...r.child], med = (l, f) => l.map(f).sort((a, b) => a - b)[l.length >> 1];
    check('her yarış partide biter, geride hız sınırı ve hata kalmaz', both.every(q => q.party && !q.dead && q.depth === 0 && q.capV === 0), both.filter(q => !q.party || q.dead || q.depth || q.capV));
    // uçan arkadaşı bekleyen top ilk sırayı geçmiş olabilir (late): o zaman bir yıldız da ilk şeydir
    check('yapışır yapışmaz ilk şey (≤ 1,2 sn), sonuncusu çizgiye 2 sn kala', both.every(q => q.first && (q.late ? q.any : q.first) <= 1.2) && med(both, q => 18050 - q.last) < 1000,
      both.map(q => [q.n, q.first.toFixed(1), 18050 - q.last | 0]));
    check('hiç dokunmayanın topu da dolar ama dev olmaz', r.passive.every(q => q.things >= 3 && q.big > 60 && !q.dev && q.big <= r.r1 + 1), r.passive.map(q => [q.n, q.things, q.big | 0]));
    const devs = r.child.filter(q => q.dev).length / r.child.length;
    check('oynayan çocuk onu dev yapar (her on yarışın en az altısında)', devs >= 0.6, devs);
    const dev = r.child.filter(q => q.dev);
    check('dev top dev boyunda biter', dev.every(q => q.big < r.devR + 1 && q.final > r.devR - 4), dev.map(q => [q.n, q.big | 0, q.final | 0]));
    check('oynayan daha çok toplar', med(r.child, q => q.things) >= med(r.passive, q => q.things) + 3, [med(r.child, q => q.things), med(r.passive, q => q.things)]);
    check('üstünde en çok max şey, atlayan havada kalmaz', both.every(q => q.load <= r.max && !q.left), both.map(q => [q.load, q.left]));
  },
  // ---- her şeyin bir huyu: renk, tat, şapka, tekerlek, rampa, şarkı; dolu topta kim kalır
  async huy(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, YAP, Story, Snd, TOPS, MAGIC_HATS } = __game, out = {};
      const until = (f, sec = 3) => { for (let i = 0; i < sec * 60 && !f(); i++) T.step(); return f(); };
      const most = (sec, f) => { let m = -9, l = 9; for (let i = 0; i < sec * 60; i++) { T.step(); m = Math.max(m, f()); l = Math.min(l, f()); } return [m, l]; };
      const meet = (k, i) => { const q = T.put('thing', 420, { it: { k, i } }); until(() => q.stuck); }; // önüne koy, yapışana dek sür
      // çamur ve boya topu da boyar
      T.alone(); out.tint = [Yapis.cols()[1]];
      for (const [type, o] of [['mud'], ['paint', { ci: 1 }], ['paint', { ci: 3 }]]) {
        const q = T.put(type, 520, o); until(() => q.tinted); T.run(0.1); out.tint.push(Yapis.cols()[1]);
      }
      // süsün tadı yüzünde; yarışın olayları (Story.tell) o yüzü bozmaz
      out.taste = [];
      for (const i in TOPS) {
        T.alone(); meet('top', i); const face = Yapis.face; Story.tell('react', 'paint', '#fff');
        const off = most(0.8, () => Yapis.off)[0]; out.taste.push([i, face, Yapis.face, Yapis.faceT > 0.5, off > 100]);
      }
      // şapka başına geçer, eskisi kenara
      const [h1, h2] = MAGIC_HATS; T.alone(); meet('hat', h1);
      out.hat = [Yapis.hat === h1, Yapis.drop < 0.3, Yapis.load.length]; T.run(0.6); out.hat.push(Yapis.drop === 1);
      meet('hat', h2); out.hat.push(Yapis.hat === h2, Yapis.load.length === 1 && Yapis.load[0].i === h1);
      // tekerlekler: kare köşe köşe, çiçek yaprak yaprak, ötekiler zıp zıp
      out.wheel = {};
      for (const i of [0, 3, 4, 2, 5]) { // [biçimi, köşeleri kadar yalpalaması, zıplaması]
        T.alone(); if (i) meet('wheel', i); T.run(0.5);
        const z = [], low = most(1.2, () => { z.push(Yapis.z); return Yapis.low(); });
        out.wheel[i] = [Yapis.shape, +(low[0] - low[1]).toFixed(2), Math.round(Math.max(...z))];
      }
      // resimleri bir kere boyanır, yarış boyunca saklanır; yeni yarış hepsini siler (eski tablette birikmesin)
      const paint = () => { // kaç yeni resim
        const make = document.createElement; let n = 0; document.createElement = function (k) { n += k === 'canvas'; return make.apply(document, arguments); };
        Yapis.load = [2, 3, 4].map(i => ({ k: 'wheel', i, n: i, a: -i / 2, pop: 1, hop: 0 })); // üstünde: hepsi görünür
        try { Yapis.drawLoad(600, 400, 1); } finally { document.createElement = make; }
        return n;
      };
      out.art = []; for (let n = 4; n < 7; n++) { __game.race(n); out.art.push(paint(), paint()); }
      // rampa onu da uçurur, yere iner
      T.alone(); T.put('ramp', 620); out.ramp = [Math.round(most(3, () => Yapis.z)[0]), Yapis.z];
      // üstündekiler alttan geçerken kendi notalarını çalar
      const notes = [], tone = Snd.tone; T.alone();
      Snd.tone = function (f, d, o, ...a) { if (o && o.vol === 0.05 && o.type === 'triangle') notes.push(Math.round(f)); return tone.call(this, f, d, o, ...a); };
      T.run(4); out.song = [notes.length];
      Yapis.load = [0, 1, 2, 3, 4].map(n => ({ k: 'star', i: 0, n, a: n * 1.25, pop: 1, hop: 0 })); T.run(4);
      Snd.tone = tone; out.song.push(notes.length, new Set(notes).size);
      // dolu top: yer açılırken önce yıldızlar düşer, konuk hep kalır, son yapışan görünür
      const left = k => Yapis.load.filter(o => o.k === k).length, stars = [];
      T.alone(); Yapis.stick({ guest: true }, { k: 'toy', i: 'dino' }); for (let i = 0; i < 6; i++) Yapis.stick({}, { k: 'star', i: 0 });
      for (let i = 0; i < 16; i++) { Yapis.stick({}, { k: 'wheel', i: 2 + i % 5 }); stars.push(left('star')); }
      Yapis.stick({}, { k: 'top', i: 'cilek' });
      out.full = [Yapis.load.length === YAP.max, left('toy'), stars.at(-1), stars.every((n, i) => !i || n <= stars[i - 1]), Yapis.load.at(-1).i === 'cilek'];
      out.kept = [];
      for (let k = 0; k < 8; k++) {
        T.race(4 + k % 6, { who: 'child', guest: 'toy dino', until: () => Yapis.landing });
        out.kept.push([Yapis.things, Yapis.left.load.filter(o => o.k === 'toy').length, Yapis.fly.filter(o => o.q.k === 'toy').length]);
      }
      // biri kuleye uçarken top yapışmaz, önden kaçar (en çok 2 sn)
      out.wait = [];
      for (const hold of [1, 9]) {
        T.race(6, { turn: false, until: () => Yapis.mode === 'wait' && Yapis.x - Drive.dist - T.CARX < 200 });
        const r = Drive.riders[0]; let t = 0;
        while (Yapis.mode === 'wait' && t < 6) { r.state = t < hold ? 'x' : 'seat'; T.step(); t += T.dt; }
        r.state = 'seat'; out.wait.push(+t.toFixed(2));
      }
      return out;
    });
    check('çamur ve boya topu da boyar', new Set(r.tint).size === 4 && r.tint[1] === '#8a5f3a', r.tint);
    check('süsün tadı yüzüne vurur, yarışın olayları onu bozmaz', r.taste.length === 6 && r.taste.every(q => q[1] === q[0] && q[2] === q[0] && q[3]), r.taste);
    check('biber onu fırlatır, ötekiler fırlatmaz', r.taste.every(q => q[4] === (q[0] === 'biber')), r.taste);
    check('şapka başına iner, eskisi kenara geçer', r.hat.join() === 'true,true,0,true,true,true', r.hat);
    const w = r.wheel;
    check('tekerleksiz top dümdüz yuvarlanır', w[0].join() === ',0,0', w[0]);
    check('kare ve çiçek tekerlek biçimini bozar', w[3][0] === 'kare' && w[3][1] > 0.1 && w[4][0] === 'cicek' && w[4][1] > 0.02, w);
    check('öteki tekerlekler zıplatır', w[2][2] > 50 && w[5][2] > 50, w);
    check('yoldaki şeylerin resmi yarışta bir kere boyanır, yeni yarışta silinir', r.art.join() === '3,0,3,0,3,0', r.art);
    check('rampa topu da uçurur', r.ramp[0] > 150 && r.ramp[1] === 0, r.ramp);
    check('üstündekiler dönerken kendi şarkısını çalar', r.song[0] === 0 && r.song[1] >= 6 && r.song[2] >= 4, r.song);
    check('dolu toptan önce yıldızlar düşer, konuk hep kalır', r.full.join() === 'true,1,0,true,true', r.full);
    check('konuk bitişte de topun üstünde, ötekilerle yola iner', r.kept.every(q => q[1] === 1 && q[2] === 1), r.kept);
    check('biri kuleye uçarken yapışmaz (en çok 2 sn)', r.wait[0] > 1 && r.wait[0] < 1.8 && r.wait[1] > 1.9 && r.wait[1] < 3, r.wait);
  },
  // ---- "Beni de al!": yolda bekleyen arkadaşın çağrısı her şeyden önce duyulur
  async cagri(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, FRIENDS, Voice, keys } = __game, out = { third: [], last: [] };
      const call = (n, i, o) => { // i. arkadaş, araba ona varana dek seslendi mi
        let s = null; T.race(n, Object.assign({ until: () => { s = s || Drive.objs.filter(q => q.type === 'stop')[i]; return s.state !== 'wait'; } }, o));
        return [n, o.layout || 0, T.said.some(q => q.line === FRIENDS[s.who].sayCall)];
      };
      for (let k = 0; k < 48; k++) { if (k % 2 === 0) T.clean(); out.third.push(call(1 + k % 2, 2, {})); }
      for (let k = 0; k < 40; k++) out.last.push(call(5 + k % 4 * 2, 3, { turn: true, layout: [1, 2, 3, 5][k % 4] }));
      // sırada bir şaka varken bile çağrı önce; konuşan bir lafsa onu keser
      T.race(6, { turn: false, until: () => Drive.dist > 4000 }); const v = Drive.voice; out.order = [];
      for (const [cur, left, line, pri, ttl] of [[1, 0.8, 'Gıdaak! Düştüm!', 2, 1.9], [0, 2.4, 'Kırmızı!', 1, 3]]) {
        v.q = []; v.cur = cur; v.started = v.t - 0.5; Voice.endAt = performance.now() + left * 1000; const n = T.said.length;
        v.say('Oink! Beni de al!', 2.5, { ttl: 2.3 }); v.say(line, pri, { ttl });
        for (let i = 0; i < 150; i++) { __advance(T.dt * 1000); v.update(T.dt); }
        out.order.push(T.said.slice(n).map(q => q.line)[0]);
      }
      // gaz basılı: maceranın ardında bekleyen arkadaş macera sürerken değil, bitince seslenir
      out.gas = []; for (let k = 0; k < 12; k++) out.gas.push(call(4 + k % 3, 2, { layout: 1, ep: 'AB'[k % 2], opening: k % 2 ? 0 : 1, who: () => { keys.ArrowRight = true; } })); keys.ArrowRight = false;
      // arkadaş seslenmek üzereyken yolcunun şakası gelirse önce arkadaş seslenir, şaka da kaybolmaz
      out.joke = []; for (const dx of [1200, 3000]) {
        T.race(6, { turn: false, layout: 2, until: () => Drive.tower.length > 1 && !Drive.voice.pending() && !Drive.voice.busy() }); Drive.funUsed = {}; const ev = FRIENDS[Drive.tower[0].kind].fun, stop = Drive.objs.find(q => q.type === 'stop' && q.state === 'wait'), n = T.said.length;
        stop.x = Drive.dist + T.CARX + dx; const f = Drive.funLine(ev); Drive.voice.say(f.line, 2, f); for (let i = 0; i < 200; i++) { __advance(T.dt * 1000); Drive.voice.update(T.dt); }
        out.joke.push([stop.called, T.said.slice(n, n + 2).map(q => q.line === f.line ? 'şaka' : q.line === FRIENDS[stop.who].sayCall ? 'çağrı' : q.line)].flat().join());
      }
      // hızlı giderken gösteri, binmek üzere olanın "Ben …!"ini bekletmez; yavaşken söylenir
      T.race(1, { until: () => Drive.dist > 6000 }); const v0 = Drive.speed, show = { x: Drive.objs.find(q => q.type === 'stop' && q.state === 'wait').x + 700 };
      Drive.speed = 640; out.show = [Drive.rushed(show)]; Drive.speed = 400; out.show.push(Drive.rushed(show)); Drive.speed = v0;
      return out;
    });
    const miss = l => l.filter(q => !q[2]);
    check('ilk iki yarışta üçüncü arkadaş seslenir', miss(r.third).length <= 2, miss(r.third));
    check('dönüşlü yarışta son arkadaş, top yeni yapışmışken de seslenir', miss(r.last).length <= 2, miss(r.last));
    check('çağrı sıradaki şakayı ve olayı geçer, lafı keser', r.order.every(q => q === 'Oink! Beni de al!'), r.order);
    check('gaz basılıyken maceranın ardındaki arkadaş da seslenir', miss(r.gas).length <= 1, miss(r.gas));
    check('arkadaş seslenmek üzereyken önce o, sonra şaka', r.joke[0] === 'true,çağrı,şaka' && r.joke[1].startsWith('false,şaka'), r.joke);
    check('hızlı giderken gösterinin sözü tanışmayı bekletmez', r.show.join() === 'true,false', r.show);
  },
  // ---- 🚀: tekme, önünü görmek ve ipucu
  async tekme(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, YAP, Story, keys } = __game, out = { hints: [] };
      const gas = () => T.tap(1196, 632), ahead = () => 1280 - Yapis.bx() - Yapis.r;
      const far = sec => { let m = 0; for (let i = 0; i < sec * 60; i++) { T.step(); m = Math.max(m, Yapis.off); } return m; };
      T.alone(); // bekleyen arkadaş da yok: 🚀'nın önünde dursa dokunuşu o alırdı
      gas(); out.first = far(0.7); T.run(0.4); gas(); out.again = far(0.7); T.run(2.5); gas(); out.later = far(0.7);
      // en kötüsü: dev top ve hiç durmadan basan parmak
      out.see = [];
      for (const how of ['bas', 'tut']) {
        T.rolling(6, { who: 'child', turn: false }, 1); Yapis.w = 99; T.run(1); let low = 0, n = 0, min = 9e9;
        for (let i = 0; Yapis.rolling && i < 60 * 12; i++) { if (how === 'tut') keys.ArrowRight = true; else if (i % 24 === 0) gas(); T.step(); if (Yapis.r > 140) { n++; min = Math.min(min, ahead()); low += ahead() < 430; } }
        keys.ArrowRight = false; out.see.push([Math.round(min), +(low / n).toFixed(2), n]);
      }
      // bitişte yanan ipucu sonraki yarışa taşmaz
      T.alone(); Drive.gasHintT = 4; __game.race(6); T.step(); out.carry = [Drive.gasHintT, Drive.gasBtn.pulse];
      // ipucu söylenemezse harcanmaz: ilk yarışta olmazsa ikincide söylenir
      out.told = []; for (let k = 0; k < 8; k++) { T.clean(); Drive.gasHinted = false; let at = 0; for (let n = 1; n < 4 && !at; n++) { T.race(n); if (T.said.some(q => q.line === 'Rokete bas, hızlan!')) at = n; } out.told.push(at); }
      // ipucu: kimse düşmemiş, uçmuyorken; dönüşlü yarışta toptan önce
      for (let k = 0; k < 40; k++) {
        const n = k % 8 + 1; let at = null; if (n === 1) T.clean(); Drive.gasHinted = false;
        T.race(n, { each() { if (!at && Drive.gasHintT > 0) at = { n, turn: Yapis.turn, mode: Yapis.mode, things: Yapis.things, seat: Drive.riders.every(q => q.state === 'seat') && Drive.wobT <= 0, late: !Yapis.on }; }, until: () => at || Drive.finished });
        out.hints.push(at || { n, none: true });
      }
      // muzdan sonra: herkes kuleye dönene dek beklenir
      T.rolling(6, { turn: false }, 0.2); Drive.gasHinted = false; Yapis.rollT = 9; Yapis.things = 9;
      Drive.riders[0].state = 'fly'; out.fly = Yapis.hint; Drive.riders[0].state = 'seat'; Drive.wobT = 1; out.wob = Yapis.hint; Drive.wobT = 0; out.calm = Yapis.hint;
      return out;
    });
    check('ilk tekme uzun, arka arkaya basınca kısa, ara verince yine uzun', r.first > 280 && r.again < r.first * 0.65 && r.again > 90 && r.later > r.first * 0.9, [r.first, r.again, r.later]);
    check('durmadan bassa da önünü görür: dev topun önünde en az 340 px, çoğunlukla 430', r.see.every(q => q[0] >= 340 && q[1] < 0.25 && q[2] > 100), r.see);
    check('ipucu herkes otururken gelir', r.hints.filter(q => !q.none).every(q => q.seat), r.hints);
    check('ipucu dönüşlü yarışta toptan önce, ötekilerde iki şeyden sonra', r.hints.filter(q => !q.none && !q.late).every(q => q.turn ? q.mode === 'wait' : q.things >= 2), r.hints);
    check('"Rokete bas" en geç ikinci yarışta söylenir', r.told.every(n => n === 1 || n === 2), r.told);
    check('bitişte yanan ipucu sonraki yarışa taşmaz', !r.carry[0] && !r.carry[1], r.carry);
    check('ipucu çoğu yarışta söylenir', r.hints.filter(q => !q.none).length >= 34, r.hints.filter(q => q.none));
    check('uçan ya da sallanan varken ipucu bekler', !r.fly && !r.wob && r.calm, [r.fly, r.wob, r.calm]);
  },
  // ---- dokunma sırası: şeritler hep çocuğun, sonra yoldaki şeyler, topun yüzü
  async dokun(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, Story, Snd } = __game, out = {};
      const fresh = (sec = 1.5) => { T.rolling(6, { turn: false }, sec); Drive.lane = 1; T.run(0.5); Yapis.r = 90; };
      const clear = () => { T.clear(); Yapis.load = []; T.step(); };
      let honks = 0; const honk = Drive.doHonk; Drive.doHonk = function () { honks++; return honk.call(this); };
      // boş yola ve göğe dokunmak yine şerit
      fresh(); clear(); T.tap(900, 660); out.down = Drive.lane; T.run(0.5); T.tap(900, 430); out.up = Drive.lane; T.run(0.5); T.tap(700, 200); out.sky = Drive.lane;
      // topun yüzü korna, kenarının dışı şerit; ▲▼ topun altında kalsa da çalışır
      fresh(); clear(); honks = 0; T.tap(Yapis.bx(), Yapis.cy()); out.face = [Drive.lane, honks];
      T.run(0.6); honks = 0; T.tap(Yapis.bx(), Yapis.cy() - Yapis.r * 1.35); out.edge = [Drive.lane, honks]; T.run(0.5); T.tap(80, 632); out.btn = Drive.lane;
      // yoldaki şeye dokununca onun şeridi; her tür için
      out.things = [];
      for (const [type, lane] of [['thing', 0], ['thing', 2], ['star', 0], ['gift', 2], ['animal', 0]]) {
        fresh(); clear(); const o = { type, x: Drive.dist + 860, lane, t: 0, it: { k: 'hat', i: __game.MAGIC_HATS[0] }, h: 45, col: '#fff', kind: 'inek', state: 'idle' };
        Drive.objs.push(o); Drive.objs.sort((a, b) => a.x - b.x); T.step(); T.tap(Drive.sx(o), T.LANES[lane] - 34); T.run(1.6); out.things.push([type, Drive.lane === lane, !!o.stuck]);
      }
      // balonlar ipin ucunda, bir üst şeridin üstünde durur: göründükleri yere dokununca da kendi şeritleri
      out.balloons = [];
      for (const [lane, from] of [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]]) for (const up of [180, 210, 240]) {
        fresh(); clear(); Drive.lane = from; T.run(0.4); const o = T.put('balloons', 560, { lane, cols: ['#f00', '#0f0', '#00f'], popped: 0 });
        T.step(); T.tap(Drive.sx(o), T.LANES[lane] - up * (0.56 + lane * 0.06)); out.balloons.push([lane, from, up, Drive.lane === lane]);
      }
      // klavye: ok tuşları ve boşluk
      const key = k => { dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k })); dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
      fresh(); honks = 0; key('ArrowUp'); const a = Drive.lane; key('ArrowDown'); key('ArrowDown'); key(' '); out.keys = [a, Drive.lane, honks];
      // Çizgiş topun yanında da dokunulur
      T.doodle(1); fresh(); clear(); let sang = 0; const D = __game.Doodle, click = D.click, b = __game.czBody(D.me);
      D.click = function (p) { const v = click.call(this, p); if (v) sang++; return v; };
      T.tap(D.x, D.y - D.z - D.hover - (b.h + b.leg) * D.k / 2); D.click = click; out.doodle = sang;
      // bekleyen arkadaş: ondan geçerken top yamyassı, dokununca biner
      out.duck = [];
      for (let n = 0; n < 6; n++) {
        let flat = 0, seen = 0, o = null;
        T.race(6, { turn: false, each() { Yapis.w = Math.max(Yapis.w, 12); o = o || Drive.objs.find(q => q.type === 'stop' && q.x === 16600); if (o && Yapis.rolling) { Drive.lane = Math.max(1, o.lane); const sx = Drive.sx(o); if (sx > Yapis.bx() - 40 && sx < Yapis.bx() + 80 && o.state === 'wait' && o.lane !== Drive.lane) { seen++; flat = Math.max(flat, Yapis.flat); } } }, until: () => o && (o.state !== 'wait' || Drive.sx(o) < 100) });
        out.duck.push([o.lane, seen > 0, +flat.toFixed(2), o.state]);
      }
      return out;
    });
    check('boş yol ve gökyüzü yine şerit değiştirir', r.down === 2 && r.up === 1 && r.sky === 0, [r.down, r.up, r.sky]);
    check('topun yüzü korna çalar, şerit değiştirmez', r.face.join() === '1,1', r.face);
    check('topun dışına dokunmak şerit, ▼ düğmesi hep çalışır', r.edge.join() === '0,0' && r.btn === 1, [r.edge, r.btn]);
    check('yoldaki şeye dokun: o şeride geçer, yapışır', r.things.every(q => q[1] && q[2]), r.things);
    check('balonlara göründükleri yerden dokunmak da onların şeridine geçirir', r.balloons.every(q => q[3]), r.balloons.filter(q => !q[3]));
    check('klavyeyle de oynanır', r.keys.join() === '0,2,1', r.keys);
    check('Çizgiş topla birlikteyken de dokunulur', r.doodle === 1, r.doodle);
    check('bekleyen arkadaşın önünde yamyassı olur', r.duck.filter(q => q[1]).every(q => q[2] > 0.75) && r.duck.some(q => q[1]), r.duck);
  },
  // ---- korna: hayvanlar atlar, koro sırayla söyler
  async korna(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, Snd, THINGS } = __game, out = {};
      const beast = (dx, lane, it) => { const o = { type: 'thing', x: Drive.dist + T.CARX + dx, lane, t: 0, it }; Drive.objs.push(o); return o; };
      T.alone(2.2); Yapis.honked = false; T.step();
      const five = [300, 420, 540, 660, 780].map((dx, i) => beast(dx, i % 3, { k: 'animal', i: __game.ANIMALS[i] }));
      Drive.objs.sort((a, b) => a.x - b.x); T.run(0.05); out.call = [Yapis.call, Drive.hornBtn.pulse];
      Drive.doHonk(); out.leap = five.map(o => o.leapT !== undefined); T.run(0.1); out.wait = five.map(o => o.leapT > 0); T.run(1.3); out.stuck = five.map(o => !!o.stuck); out.calm = Yapis.call;
      // koro: beş şey sırayla; sürerken dokunuş yalnız sıradakini söyletir
      let log = []; const old = {}; for (const k in THINGS) { old[k] = THINGS[k].snd; THINGS[k].snd = i => log.push([+Yapis.t.toFixed(2), i]); }
      Yapis.load = [...__game.ANIMALS, 'inek'].map((i, n) => ({ k: 'animal', i, n, a: n, pop: 1, hop: 0 })); Yapis.choir = []; Yapis.choirI = 0; T.run(1);
      log = []; Drive.doHonk(); T.run(2); out.choir = log.map(q => q[1]); out.gaps = log.slice(1).map((q, i) => +(q[0] - log[i][0]).toFixed(2));
      T.alone(); Yapis.load = [...__game.ANIMALS].map((i, n) => ({ k: 'animal', i, n, a: n, pop: 1, hop: 0 }));
      log = []; Drive.doHonk(); for (let i = 0; i < 60; i++) { if (i % 3 === 0) T.tap(Yapis.bx(), Yapis.cy()); T.step(); } out.mash = log.length; out.mashGap = Math.min(...log.slice(1).map((q, i) => q[0] - log[i][0]));
      for (const k in THINGS) THINGS[k].snd = old[k];
      // her şeyin sesi hatasız çalar
      out.snd = []; for (const k in THINGS) { try { const i = THINGS[k].any ? THINGS[k].any() : { gift: '#ff6fb8', pal: 'tirtil', toy: 'dino', balloon: 0 }[k]; THINGS[k].snd(i); } catch (e) { out.snd.push(k + e); } }
      // kaçırılan konuk arkadan koşup atlar
      let g = 0, n = 0; for (let i = 0; i < 10; i++) { T.race(4 + i % 5, { guest: 'pal tirtil' }); n++; if (Yapis.left === null && __game.End && Yapis.pty && Yapis.pty.guest) g++; } out.guest = [g, n];
      return out;
    });
    check('yakında hayvan varken 📯 yanıp söner, çalınca söner', r.call.join() === 'true,true' && !r.calm, [r.call, r.calm]);
    check('korna: en yakın üç hayvan atlar, teker teker', r.leap.join() === 'true,true,true,false,false' && r.wait.join() === 'true,false,false,false,false' && r.stuck.slice(0, 3).every(Boolean), [r.leap, r.wait, r.stuck]);
    check('koro: beş ses, sırayla, üst üste binmez', r.choir.length === 5 && new Set(r.choir).size === 5 && r.gaps.every(g => g >= 0.15 && g < 0.35), [r.choir, r.gaps]);
    check('çabuk çabuk dokunan sırayı hızlandırır ama gürültü olmaz', r.mash >= 5 && r.mash <= 9 && r.mashGap > 0.1, [r.mash, r.mashGap]);
    check('her şeyin sesi var', !r.snd.length, r.snd);
    check('konuk hiç kaçmaz, partiye gelir', r.guest[0] === r.guest[1], r.guest);
  },
  // ---- araba da yapışır: bir tur, Çizgiş de onunla
  async tur(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, Story, Doodle, YAP } = __game, runs = [], out = {};
      for (let k = 0; k < 24; k++) {
        if (k === 0) T.clean(); T.doodle(k ? 0 : 1);
        const q = { n: [2, 5, 7, 9][k % 4], turned: false, sec: 0, high: 0, under: 0, jump: 0, click: 0, stop: 0, at: 0, from: 0, to: 0 }; let was = null, lp0 = null;
        const g = T.race(q.n, { turn: true, layout: 1 + k % 6, who: k % 2 ? 'child' : null, draw: k < 6 ? 25 : 0, each() {
          const lp = Yapis.on && Yapis.loop();
          if (lp) {
            if (!q.turned) { q.turned = true; q.from = Drive.dist + T.CARX; q.seat = Drive.riders.every(p => p.state === 'seat'); }
            q.sec += T.dt; q.high = Math.max(q.high, Drive.carY() - lp.y); q.under = Math.max(q.under, 1 - lp.sy);
            if (lp0) q.jump = Math.max(q.jump, Math.hypot(lp.x - lp0.x, lp.y - lp0.y));
            q.wait = q.wait || Drive.objs.some(o => o.type === 'stop' && o.state === 'wait' && Drive.sx(o) > 0 && Drive.sx(o) < 1280);
            if (Doodle.me && Doodle.click({ x: Doodle.x, y: Doodle.y - 40 })) q.click++;
          } else if (was) { q.to = Drive.dist + T.CARX; q.end = Math.hypot(was.x - T.CARX, was.y - Drive.carY()); q.a = was.a; }
          lp0 = lp; was = lp || null;
        } });
        q.party = g.party; q.capV = g.capV; q.dead = Yapis.dead; q.depth = __game.ctxDepth(); q.hi = T.said.filter(s => /^Ben .*!/.test(s.line)).length; runs.push(q);
      }
      // 🚀'ya basan çocukta da top yerinde: dönüş başlarken sakızını toplamış olur, hiç sıçramaz
      out.gas = [];
      for (const how of ['dokun', 'tut', 'biber']) for (let k = 0; k < 5; k++) {
        let bx = 0, was = 0, jump = null, ph = k * 9;
        T.race([2, 5, 7, 9, 11][k], { turn: true, layout: 1 + k, until: () => jump !== null && Yapis.turnT > 0.5, each() {
          if (Yapis.turnT && !was) jump = Math.abs(bx - Yapis.bx());
          was = Yapis.turnT; bx = Yapis.bx(); if (!Yapis.rolling || Yapis.turnT) return;
          if (how === 'dokun' && ph++ % 40 === 0) T.tap(1196, 632);
          if (how === 'tut') __game.keys.ArrowRight = true;
          if (how === 'biber' && ph++ % 20 === 0) Yapis.taste({ k: 'top', i: 'biber' }, 600, 300);
        } }); __game.keys.ArrowRight = false; out.gas.push([how, jump === null ? 'dönmedi' : Math.round(jump)]);
      }
      // biri kuleye uçarken tur başlamaz, hız sınırı bırakılır
      T.race(5, { turn: true, layout: 1, each() { if (Drive.dist > 16300) Drive.riders[0].state = 'x'; if (Drive.dist + 300 > YAP.turn.last + 20) Drive.riders[0].state = 'seat'; } , until: () => Drive.dist + 300 > 17300 });
      return Object.assign(out, { runs, miss: [Yapis.turnT, Yapis.turn, Story.capV] });
    });
    const v = r.runs, f = k => v.map(q => q[k]);
    check('araba dönüşlü yarışlarda döner, kimse uçmazken', v.every(q => q.turned && q.seat), v.filter(q => !q.turned || !q.seat));
    check('tur 0,8-1,6 sn; tepeye çıkar, altta yamyassı olur', v.every(q => q.sec > 0.8 && q.sec < 1.6 && q.high > 150 && q.under > 0.6), v.map(q => [q.sec, q.high | 0, q.under]));
    check('araba sıçramadan kalkar, yerine konur', v.every(q => q.jump < 70 && q.end < 45 && Math.abs(q.a - 4 * Math.PI) < 0.3), v.map(q => [q.jump, q.end, q.a]));
    check('dönüş başlarken top sıçramaz (🚀 basılıyken de)', r.gas.every(q => q[1] <= 12), r.gas);
    check('dönüş kimsenin "Ben …!"ini düşürmez', v.every(q => q.hi >= 4), f('hi'));
    check('bekleyen arkadaş yokken döner', !f('wait').some(Boolean), f('wait'));
    check('dönerken Çizgiş dokunulmaz (arabayla döner)', f('click').every(n => n === 0), f('click'));
    check('dönüş çizgiden önce biter, geride bir şey kalmaz', v.every(q => q.to && q.to < 17700 && q.party && !q.dead && q.depth === 0 && q.capV === 0), v.map(q => [q.from | 0, q.to | 0, q.party, q.dead, q.depth, q.capV]));
    check('denk gelmezse dönmez, hız sınırı da kalkar', r.miss.join() === '0,false,0', r.miss);
  },
  // ---- bitiş: üç oyun, saçılanlar, bekleme
  async bitis(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, YAP, YAP_ENDS, Story, Doodle, End } = __game, out = { runs: [] };
      for (const end in YAP_ENDS) for (const how of ['hiç', 'azıcık', 'ağır', 'durmadan', 'tuş']) for (let k = 0; k < 4; k++) {
        if (!k) { T.clean(); T.doodle(1); }
        const q = { end, how, burst: 0, plays: 0 }; let f = 0; Doodle.me = Doodle.own; Doodle.me && (Doodle.spots = null);
        const play = Yapis.play; Yapis.play = function (o) { q.plays++; return play.call(this, o); };
        const react = Doodle.react; Doodle.react = function (e, c) { if (e === 'paint' && Yapis.mode === 'end') q.paint = c; return react.call(this, e, c); };
        const g = T.race(4, { end, turn: false, who: 'child', draw: k ? 0 : 25, each() {
          if (Yapis.mode !== 'end') return;
          if (k === 1 && !Yapis.burst) { Drive.voice.q = []; __game.Voice.endAt = 0; } // kimse konuşmuyor: finalin sözü duyulur
          if (!Yapis.burst) q.wait = Drive.voice.pending();
          q.idle = (q.idle || 0) + (Drive.finT > 3.2 && !Drive.voice.pending() && !Drive.voice.busy()); q.keep = Yapis.keep;
          if (Yapis.burst && !q.burst) { q.burst = Drive.finT; q.load = Yapis.left.load.length; q.fly = Yapis.fly.length; q.hats = Yapis.load.filter(o => o.k === 'hat').length; }
          if (!Yapis.burst) return;
          f++;
          if (how === 'ağır' && f % 54 === 0) { const o = Yapis.fly.find(p => !p.seen); if (o) T.tap(o.X, o.Y - 30); }
          if (how === 'durmadan' && f % 15 === 0 || how === 'azıcık' && f === 60) { const o = Yapis.fly[Math.floor(f / 15) % Yapis.fly.length]; if (o) T.tap(o.X, o.Y - 30); }
          if (how === 'tuş' && f % 20 === 0) dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }));
        } });
        Yapis.play = play; Doodle.react = react;
        q.quiet = k === 1;
        Object.assign(q, { finT: g.finT, party: g.party, said: T.said.some(s => s.line === YAP_ENDS[end].say), dead: Yapis.dead, depth: __game.ctxDepth(), pty: !!Yapis.pty, on: Yapis.on }); out.runs.push(q);
      }
      // çizgide havada olan da yetişir
      let last = null; T.race(4, { turn: false, each() {
        if (last || !Yapis.rolling || Drive.dist < 17730) return;
        last = { type: 'thing', x: Drive.dist + T.CARX + 500, lane: 1, t: 0, it: { k: 'hat', i: __game.MAGIC_HATS[0] } }; Drive.objs.push(last); Yapis.leap(last);
      } });
      out.late = !!last && !!last.stuck;
      // 📯 düğmesi saçılanları öttürür; boşa dokunmak bir şeyi bozmaz, eve dönülür
      let honk = 0; T.race(4, { turn: false, until: () => Yapis.landing && Yapis.T > 2 }); const play = Yapis.play; Yapis.play = function (o) { honk++; return play.call(this, o); };
      const b = Drive.hornBtn; T.tap(b.x, b.y); Yapis.play = play; T.tap(900, 60); out.honk = honk; const h = Drive.home; T.tap(h.x, h.y); T.tap(h.x, h.y); T.run(0.5); out.home = [__game.scene === __game.Garage, Yapis.on, Story.capV];
      // şapkalar arkadaşların başına, sakız hepsinin üstüne; dev topun üç de havai fişeği var
      const hats = __game.MAGIC_HATS.slice(0, 3), rocket = Yapis.rocket; out.rocket = [];
      for (const dev of [false, true]) {
        let shot = 0, sparks = 0; Yapis.rocket = function () { const n = __game.P().length; shot++; rocket.call(this); sparks += __game.P().length - n; };
        T.race(4, { turn: false, end: 'pat', until: () => {
          if (Yapis.mode === 'roll' && Drive.dist > 17600) Object.assign(Yapis, { dev, load: hats.map((i, n) => ({ k: 'hat', i, a: n, n, pop: 1, hop: 0 })) });
          return Yapis.landing && Yapis.T > 2.2;
        } });
        Yapis.rocket = rocket; out.rocket.push([shot, sparks]);
      }
      out.hats = [hats.every(h => Drive.riders.some(p => p.look.hat === h)), Drive.riders.every(p => p.look.paint.length)];
      // havada, yamyassı ya da köşeliyken biten top bir karede yere inmez: düşer, doğrulur, sonra patlar
      out.drop = [];
      for (const [z, flat, shapeT] of [[160, 0, 0], [0, 1, 0], [0, 0, 2]]) {
        T.race(4, { turn: false, until: () => Drive.dist > 17735 }); T.clear();
        const load = Yapis.drawLoad; let y = null, was = null, jump = 0, fl = flat, dFlat = 0; // y: topun çizildiği yer
        Object.assign(Yapis, { z, vz: 0, flat, shapeT, shape: shapeT ? 'kare' : '', load: [], hop: 0 });
        Yapis.drawLoad = function (X, Y, t) { y = Y; return load.call(this, X, Y, t); };
        for (let i = 0; i < 90 && !Yapis.burst; i++) {
          T.step(true); if (was !== null && !Yapis.burst) jump = Math.max(jump, Math.abs(y - was)); was = y;
          dFlat = Math.max(dFlat, Math.abs(Yapis.flat - fl)); fl = Yapis.flat;
        }
        Yapis.drawLoad = load; out.drop.push([Math.round(jump), +dFlat.toFixed(2), Yapis.mode, Yapis.burst, Yapis.z, Yapis.flat]);
      }
      // tam çizgide doyan top da patlayana dek dev boyuna erişir
      out.brim = [];
      for (const end of ['pat', 'labut', 'gol']) {
        let size = 0; T.race(4, { turn: false, end, until: () => Yapis.burst, each() {
          if (Yapis.rolling) Yapis.w = Drive.dist + T.CARX > 18010 ? 99 : Math.min(Yapis.w, 12);
          if (!Yapis.burst) size = Yapis.r;
        } });
        out.brim.push([end, Yapis.dev, Math.round(size)]);
      }
      out.devR = YAP.devR;
      // saçılana dokunmak sahneyi uzatır: 3. saniyede dokunan bir saniye daha oynar
      let tap = 0;
      const end = T.race(4, { turn: false, each() {
        Drive.voice.q = []; __game.Voice.endAt = 0; // kimse konuşmuyor: sahneyi yalnız dokunuş uzatır
        if (!tap && Drive.finT > 3) { tap = Drive.finT; const o = Yapis.fly.find(p => !p.seen); T.tap(o.X, o.Y - 30); }
      } });
      out.keep = +(end.finT - tap).toFixed(2);
      return out;
    });
    const v = r.runs, by = h => v.filter(q => q.how === h).map(q => q.finT);
    check('her finalde patlar, küçüğü partiye gelir', v.every(q => q.burst > 0.8 && q.burst < 1.1 && q.party && q.pty && !q.dead && q.depth === 0), v.filter(q => !(q.burst > 0.8 && q.party && q.pty)));
    check('finalin sözü kimsenin sözünü bekletmez, sıra boşsa duyulur', v.every(q => !(q.wait && q.said)) && v.filter(q => q.quiet).every(q => q.said),
      v.map(q => [q.quiet, q.wait, q.said]));
    check('dokunmayan, son cümle bitince beklemez', v.filter(q => q.how === 'hiç').every(q => q.idle <= 1 && !q.keep),
      v.filter(q => q.how === 'hiç').map(q => [+q.finT.toFixed(1), q.idle, q.keep]));
    check('dokunan bir saniye daha oynar', r.keep > 0.9 && r.keep < 1.3, r.keep);
    check('en çok 5 sn (konuşma sürüyorsa 6)', Math.max(...by('ağır'), ...by('durmadan'), ...by('tuş')) < 6.1 && v.every(q => q.keep <= 5), [by('azıcık'), by('ağır'), by('durmadan'), by('tuş')].map(l => l.map(x => +x.toFixed(1))));
    check('dokunulan ve tuşla çalınan ses verir', v.filter(q => q.how === 'durmadan' || q.how === 'tuş').every(q => q.plays >= 4), v.map(q => [q.how, q.plays]));
    check('PAT! Çizgiş\'i de boyar, ötekiler boyamaz', v.every(q => (q.end === 'pat') === !!q.paint), v.map(q => [q.end, q.paint]));
    check('çizgiyi geçerken havada olan da topa yetişir', r.late, r.late);
    check('📯 saçılanları öttürür, eve dönünce top durur', r.honk === 1 && r.home.join() === 'true,false,0', [r.honk, r.home]);
    check('şapkalar arkadaşların başında, sakız hepsinin üstünde', r.hats.every(Boolean), r.hats);
    check('dev topun üç havai fişeği var, küçüğün yok', r.rocket[0][0] === 0 && r.rocket[1][0] === 3 && r.rocket[1][1] >= 30, r.rocket);
    check('çizgide doyan top da dev boyunda biter', r.brim.every(q => q[1] && q[2] > r.devR - 4), r.brim);
    check('havada biten top düşer, yassı biten doğrulur: bir karede sıçramaz',
      r.drop.every(q => q[0] <= 22 && q[1] <= 0.25 && q[2] === 'end' && q[3] && q[4] === 0 && q[5] === 0), r.drop);
  },
  // ---- parti: yeri, parmak, orkestra
  async parti(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, End, Story, Orkestra, SINGERS, Doodle, Macera } = __game, out = { taps: {}, notes: {}, scene: [] };
      T.clean(); T.doodle(2); Macera.seen.findik = 1; Macera.seen.orkestra = 3; Macera.seen.sarki = ['dogum']; Macera.seen.final = ['pasta'];
      T.party({ n: 4, guest: 'pal tirtil', turn: false, end: 'pat' });
      const q = Yapis.pty, hits = { yapis: 0, konuk: 0 }, n = 200, solo = Orkestra.solo; let last = ''; // last: notayı kim söyledi
      Orkestra.solo = function (who, ...a) { last = who; return solo.call(this, who, ...a); };
      const quiet = () => { T.run(1); while (Orkestra.fin || End.reveal) T.step(); };
      out.scene = [!!q, !!(q && q.guest), !!Doodle.me, End.phase];
      for (const [who, x, y] of [['yapis', q.x, 666], ['konuk', q.x + 96, 670]]) for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * 30; T.run(0.35); if (Orkestra.fin || End.reveal) { i--; continue; }
        last = ''; End.click({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, id: 1 }); if (last === who) hits[who]++;
      }
      out.taps = { yapis: hits.yapis / n, konuk: hits.konuk / n };
      // komşulara dokunan komşuyu alır
      const at = (x, y) => { quiet(); End.balloons.length = 0; last = ''; End.click({ x, y, id: 1 }); return last; }, g = End.guests[3];
      out.next = [at(g.x, g.y - 40) === g.kind, at(1170, 590) === End.host, at(Doodle.p.x, 652) === 'cizgis']; Orkestra.solo = solo; quiet();
      // ağzından çıkardığı şeyler en çok üç, sonra geri
      let most = 0; for (let i = 0; i < 40; i++) { End.click({ x: q.x, y: 666, id: 1 }); T.run(0.12, 3); most = Math.max(most, q.out.length); } T.run(3, 20); out.out = [most, q.out.length, __game.ctxDepth()];
      // pasta beklerken ona dokunmak mumu söndürmez, pastaya dokunmak söndürür
      T.race(4, { turn: false }); for (let i = 0; i < 60 * 60 && !(End.phase === 'cake' && !Yapis.pty.run); i++) T.step(); out.cake = [End.phase]; End.click({ x: Yapis.pty.x, y: 666, id: 1 }); out.cake.push(End.phase); End.click({ x: 1000, y: 400, id: 1 }); out.cake.push(End.phase);
      // 🎈 yarışsız parti: top yok; hiçbir şey toplamamış top da gelir
      __game.party(4); T.run(2, 9); out.none = Yapis.pty === null; out.bare = [];
      T.race(3, { turn: false, each() { Yapis.load = []; Yapis.hat = 0; } }); T.run(12, 9); out.bare = !!Yapis.pty && !Yapis.dead; End.click({ x: 905, y: 666, id: 1 }); T.run(1, 5);
      out.dead = [Yapis.dead, Orkestra.dead, Doodle.dead];
      return out;
    });
    check('hepsi partide: Yapış, konuk, Çizgiş', r.scene.slice(0, 3).every(Boolean), r.scene);
    check('ona basan on parmaktan dokuzu onu bulur', r.taps.yapis >= 0.9 && r.taps.konuk >= 0.9, r.taps);
    check('yanındakiler de kendi seslerini verir', r.next.every(Boolean), r.next);
    check('ağzından en çok üç şey çıkar, geri yutar', r.out[0] === 3 && r.out[1] === 0 && r.out[2] === 0, r.out);
    check('pasta beklerken Yapış\'a dokunmak mumları söndürmez', r.cake.join() === 'cake,cake,blow', r.cake);
    check('yarışsız partide yok, boş top da gelir', r.none && r.bare, [r.none, r.bare]);
    check('kimse hata vermez', !r.dead.some(Boolean), r.dead);
  },
  // ---- sağlamlık: bozuk kayıt, yarıda hata, küçültülmüş ayar
  async saglam(page, check, { open }) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, YAP, Story, End, Garage, Cake, Orkestra } = __game, out = { boom: {} };
      const log = console.error; console.error = () => {};
      for (const [name, fn, at] of [['yolda', 'collect', () => Yapis.things > 1], ['dönerken', 'loop', () => Yapis.turnT > 0.4], ['çizerken', 'drawLoad', () => Yapis.things > 3], ['bitişte', 'fall', () => Yapis.landing]]) {
        const old = Yapis[fn]; let on = false, seen = false;
        const g = T.race(5, { turn: true, layout: 1, who: 'child', draw: 12, each() { if (on && Yapis.dead) seen = true; if (!on && at()) { on = true; Yapis[fn] = () => { throw new Error('denetim'); }; } } });
        Yapis[fn] = old; out.boom[name] = [on, seen, Yapis.on, g.party, g.capV, __game.ctxDepth(), Cake.dead || Orkestra.dead];
      }
      // yarış daha dağıtılırken: sade bir topla yine başlar
      const deal = Yapis.deal; Yapis.deal = () => { throw new Error('denetim'); }; const plain = T.race(5, { who: 'child' }); Yapis.deal = deal; out.deal = [plain.party, plain.stars > 10, Yapis.dead];
      console.error = log;
      // hata olunca yoldaki şeyler değince patlar; sonraki yarışta top geri gelir
      T.rolling(6, { turn: false }, 0.3); Yapis.stop(); T.run(6, 9); out.pop = Drive.objs.some(o => o.type === 'thing' && o.done && !o.stuck); T.rolling(6, { turn: false }, 1); out.again = Yapis.rolling && !Yapis.dead;
      // dönmeye hazırlanırken yarıda eve: hız sınırı kalmaz
      T.race(5, { turn: true, layout: 1, until: () => Yapis.capped }); const cap = Story.capV; __game.go(Garage); T.run(1); out.home = [cap > 0, Story.capV, Yapis.on];
      // eski tablet ayarı: 8 şey, 130 piksel; dev yine iki şerit süpürür
      const keep = [YAP.max, YAP.devR]; YAP.max = 8; YAP.devR = 130; let most = 0, sweep = 0, big = 0;
      for (let k = 0; k < 6; k++) T.race(6, { who: 'child', turn: false, each() { if (Yapis.rolling) { most = Math.max(most, Yapis.load.length); if (Yapis.dev && Yapis.r > 128) { big++; sweep += [0, 1, 2].filter(l => Yapis.sweeps(l)).length === 2; } } } });
      [YAP.max, YAP.devR] = keep; out.small = [most, big > 100, sweep / big > 0.8];
      return out;
    });
    for (const k in r.boom) check(`${k} hata: top gider, yarış ve parti sürer`, r.boom[k].join() === 'true,true,false,true,0,0,false', r.boom[k]);
    check('dağıtımda hata: yarış yine başlar ve biter', r.deal.join() === 'true,true,false', r.deal);
    check('topsuz kalan yolda şeyler patlar, sonraki yarışta top gelir', r.pop && r.again, [r.pop, r.again]);
    check('yarıda eve dönünce hız sınırı kalmaz', r.home.join() === 'true,0,false', r.home);
    check('küçültülmüş ayar da çalışır (max 8, devR 130)', r.small.join() === '8,true,true', r.small);
    // bozuk torbalar
    const p2 = await open(() => localStorage.setItem('cade-macera', '{"n":7,"seen":{"soy":"x","son":[4,null],"konuk":{"a":1}}}'));
    const broken = await p2.evaluate(() => { const v = []; for (let n = 4; n < 10; n++) v.push(T.race(n, { who: 'child' }).party && !__game.Yapis.dead); return v; });
    check('bozuk kayıtla altı yarış', broken.every(Boolean), broken);
  },
  // ---- görüntü: her hâli çizilir, resimler bir kez hazırlanır
  async cizim(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, THINGS, CAVE_PALS } = __game, out = {}, x = document.getElementById('game').getContext('2d');
      let made = 0; const make = document.createElement.bind(document); document.createElement = t => { if (t === 'canvas') made++; return make(t); };
      const draws = x.drawImage; let n = 0, most = 0; x.drawImage = function (...a) { n++; return draws.apply(this, a); };
      T.race(6, { who: 'child', turn: false, theme: 'kar', draw: 5, each() { if (Yapis.rolling) most = Math.max(most, n); n = 0; } }); out.made = made; out.most = most;
      delete x.drawImage; document.createElement = make; out.depth = __game.ctxDepth(); out.dead = Yapis.dead;
      // her şey kutusuna sığar: kenarında boyalı nokta kalmaz
      out.cut = [];
      const all = [['star', 0], ['gift', '#ff6fb8'], ['toy', 'dino'], ['toy', 'train'], ...Object.keys(CAVE_PALS).map(k => ['pal', k]), ...__game.MAGIC_HATS.map(h => ['hat', h]), ...Object.keys(__game.TOPS).map(k => ['top', k]), ...[2, 3, 4, 5, 6].map(i => ['wheel', i]), ...__game.ANIMALS.map(k => ['animal', k])];
      for (const [k, i] of all) {
        const c = __game.thingPic({ k, i }), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let edge = 0, ink = 0;
        for (let y = 0; y < c.height; y++) for (let q = 0; q < c.width; q++) if (d[(y * c.width + q) * 4 + 3] > 40) { ink++; if (!y || !q || y === c.height - 1 || q === c.width - 1) edge++; }
        if (edge || ink < 200) out.cut.push([k, i, edge, ink]);
      }
      return out;
    });
    check('şeyler çizilir, kutusundan taşmaz', !r.cut.length, r.cut);
    check('resimler yarışta en çok bir kez hazırlanır, karede en çok 40 resim', r.made < 60 && r.most > 3 && r.most < 40, [r.made, r.most]);
    check('hata yok', !r.dead && r.depth === 0, [r.dead, r.depth]);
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
      await page.addInitScript(clock, SEED);
      if (extra) await page.addInitScript(extra);
      await page.goto(BASE); await page.waitForFunction(() => window.__game);
      await page.evaluate(HELPERS);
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
