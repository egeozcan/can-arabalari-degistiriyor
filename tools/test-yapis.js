#!/usr/bin/env node
// Yapış denetimi: son düzlüğün yapışkan topu, yolu, tekmesi, korosu, arabanın dönüşü, bitişi ve partisi. Sahte saat, oyunun kendi dokunuşları.
//   python3 -m http.server 8000      (depo kökünde, açık değilse)
//   node tools/test-yapis.js              → hepsi
//   node tools/test-yapis.js tur bitis    → yalnızca bu gruplar
//   BASE=http://127.0.0.1:8000/ node tools/test-yapis.js
// Yeni denetim eklemek: aşağıdaki GROUPS'a bir grup ya da var olan gruba bir check ekle.
// Her grup kendi sayfasında (kayıtlar ayrı) ve hepsi aynı anda çalışır; sayfadaki yardımcılar: window.T (HELPERS).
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
      const { buildCourse, LAYOUTS, YAP, Yapis, Doodle, Story } = __game, bad = {}, out = { fans: {}, shows: {} };
      const fail = (m, k) => { bad[m + ' ' + k] = (bad[m + ' ' + k] || 0) + 1; }, inside = (q, a, b) => q.x > a && q.x < b;
      for (const k in LAYOUTS) for (const turn of [false, true]) for (let n = 0; n < 300; n++) {
        const l = LAYOUTS[k], guest = n % 2 ? { k: 'toy', i: 'dino' } : null, key = k + (turn ? 'd' : '');
        const o = buildCourse(['inek', 'ordek', 'tavuk', 'domuz'], { layout: +k, win: 1250, ball: { turn, guest, family: ['', 'hat', 'animal'][n % 3] } });
        const th = o.filter(q => q.type === 'thing'), show = o.some(q => q.type === 'hotair' || q.parade), first = th.filter(q => q.x < l.yap + YAP.col + 100);
        if (o.miss.length) fail('eksik', key);
        if (new Set(first.map(q => q.lane)).size !== 3 || new Set(first.map(q => q.it.k)).size !== 3) fail('ilk sırada üç şeritte üç başka şey yok', key);
        if (th.some(q => q.x < l.yap) || Math.max(...th.map(q => q.x)) < 17000) fail('sıralar yerinde değil', key);
        if (!th.some(q => q.it.k === 'animal' && q.lane !== 1)) fail('kenarda hayvan yok', key);
        if (th.filter(q => q.guest).length !== (guest ? 1 : 0)) fail('konuk sayısı', key);
        for (const q of th) for (const z of o) if (z !== q && z.lane === q.lane && Math.abs(z.x - q.x) < 60 && !z.parade) fail('üst üste ' + z.type, key);
        if (turn && o.some(q => inside(q, ...YAP.turn.clear) && !q.span)) fail('dönüşün yolu dolu', key);
        if (turn && !(o.filter(q => q.rowId === 'mud').every(q => q.x === YAP.turn.row) && o.some(q => q.type === 'stop' && q.x === YAP.turn.stop))) fail('dönüşten önceki yerler', key);
        if (!show && !o.some(q => q.type === 'wash')) fail('ne gösteri ne yıkama', key);
        if (show && !turn && !['4', '5', '6'].includes(k) && o.some(q => q.type === 'wash')) fail('gösterinin üstünde yıkama', key);
        if (+k === 4 && o.some(q => inside(q, 9300, l.ep - 100) && !['star', 'gift', 'animal', 'balloons', 'ramp', 'banana', 'mud', 'paint', 'boost', 'mp'].includes(q.type))) fail('ilk yarışta soluk yok', key);
        if (+k === 4 && !turn && o.some(q => q.type === 'stop' && q.x > 9300 && q.x < l.ep + 1500)) fail('ilk yarışta hırsızdan önce durak', key);
        out.shows[key] = (out.shows[key] || 0) + show / 300;
      }
      // eski Çizgişler topun yolunda beklemez
      T.clean(); T.doodle(4);
      for (const k in LAYOUTS) for (let n = 0; n < 60; n++) {
        Story.layout = +k; Doodle.start(); const f = Doodle.fans || [];
        out.fans[k] = Math.min(out.fans[k] === undefined ? 9 : out.fans[k], f.length);
        if (f.some(q => q.x > LAYOUTS[k].yap - 250)) fail('Çizgiş topun yolunda', k);
      }
      // on iki yarış: hangilerinde gösteri var, hangilerinde araba döner; torba aynısını art arda vermez
      T.clean(); out.races = [];
      for (let n = 1; n <= 12; n++) { __game.race(n); out.races.push([__game.Drive.objs.some(q => q.type === 'hotair' || q.parade), Yapis.turn, Yapis.end]); }
      return Object.assign(out, { bad });
    });
    const seen = i => r.races.map(q => q[i]);
    check('3600 yolda bütün kurallar', !Object.keys(r.bad).length, r.bad);
    check('eski Çizgişler toptan önce sığar', Object.values(r.fans).every(n => n >= 2), r.fans);
    check('gösteri: dönüşsüz yarışların hepsinde, sonraki yarışların en az yarısında, hiç üst üste iki kez eksik değil',
      seen(0).every((s, i) => s || seen(1)[i]) && seen(0).slice(4).filter(Boolean).length >= 4 && !seen(0).some((s, i) => i && !s && !seen(0)[i - 1]), r.races);
    check('ilk yarışlarda finaller: pat, pat, labut, gol', seen(2).slice(0, 4).join() === 'pat,pat,labut,gol', seen(2));
    check('araba 2., 5., 7. … yarışta döner', seen(1).map((t, i) => t ? i + 1 : 0).filter(Boolean).join() === '2,5,7,9,11', seen(1));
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
            if (Yapis.things > q.things) { q.things = Yapis.things; q.first = q.first || Yapis.rollT; q.last = Drive.dist + T.CARX; }
            q.big = Math.max(q.big, Yapis.r); q.load = Math.max(q.load, Yapis.load.length); q.all = Math.max(q.all, Yapis.w); q.dev = Yapis.dev;
          }
        } });
        for (const o of Drive.objs) if (o.stuck) on.add(o);
        out[who].push(Object.assign(q, { stuck: on.size, party: g.party, capV: g.capV, left: Drive.objs.filter(o => o.leapT !== undefined && !o.stuck).length, depth: __game.ctxDepth(), dead: Yapis.dead }));
      }
      return Object.assign(out, { r1: YAP.r1, devR: YAP.devR, max: YAP.max });
    });
    const both = [...r.passive, ...r.child], med = (l, f) => l.map(f).sort((a, b) => a - b)[l.length >> 1];
    check('her yarış partide biter, geride hız sınırı ve hata kalmaz', both.every(q => q.party && !q.dead && q.depth === 0 && q.capV === 0), both.filter(q => !q.party || q.dead || q.depth || q.capV));
    check('yapışır yapışmaz ilk şey (≤ 1,2 sn), sonuncusu çizgiye 2 sn kala', both.every(q => q.first && q.first <= 1.2) && med(both, q => 18050 - q.last) < 1000, both.map(q => [q.n, q.first.toFixed(1), 18050 - q.last | 0]));
    check('hiç dokunmayanın topu da dolar ama dev olmaz', r.passive.every(q => q.things >= 3 && q.big > 60 && !q.dev && q.big <= r.r1 + 1), r.passive.map(q => [q.n, q.things, q.big | 0]));
    const devs = r.child.filter(q => q.dev).length / r.child.length;
    check('oynayan çocuk onu dev yapar (her on yarışın en az altısında)', devs >= 0.6 && r.child.filter(q => q.dev).every(q => Math.abs(q.big - r.devR) < 3), devs);
    check('oynayan daha çok toplar', med(r.child, q => q.things) >= med(r.passive, q => q.things) + 3, [med(r.child, q => q.things), med(r.passive, q => q.things)]);
    check('üstünde en çok max şey, atlayan havada kalmaz', both.every(q => q.load <= r.max && !q.left), both.map(q => [q.load, q.left]));
  },
  // ---- 🚀: tekme, önünü görmek ve ipucu
  async tekme(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, YAP, Story, keys } = __game, out = { hints: [] };
      const gas = () => T.tap(1196, 632), ahead = () => 1280 - Yapis.bx() - Yapis.r;
      const far = sec => { let m = 0; for (let i = 0; i < sec * 60; i++) { T.step(); m = Math.max(m, Yapis.off); } return m; };
      T.rolling(6, { turn: false }, 1); T.run(0.1); Yapis.load = []; Drive.objs.forEach(o => { if (o.type === 'thing' || o.type === 'ramp') o.done = true; });
      gas(); out.first = far(0.7); T.run(0.4); gas(); out.again = far(0.7); T.run(2.5); gas(); out.later = far(0.7);
      // en kötüsü: dev top ve hiç durmadan basan parmak
      out.see = [];
      for (const how of ['bas', 'tut']) {
        T.rolling(6, { who: 'child', turn: false }, 1); Yapis.w = 99; T.run(1); let low = 0, n = 0, min = 9e9;
        for (let i = 0; Yapis.rolling && i < 60 * 12; i++) { if (how === 'tut') keys.ArrowRight = true; else if (i % 24 === 0) gas(); T.step(); if (Yapis.r > 140) { n++; min = Math.min(min, ahead()); low += ahead() < 430; } }
        keys.ArrowRight = false; out.see.push([Math.round(min), +(low / n).toFixed(2), n]);
      }
      // ipucu: kimse düşmemiş, uçmuyorken; dönüşlü yarışta toptan önce
      for (let k = 0; k < 40; k++) {
        const n = k % 8 + 1; let at = null; if (n === 1) T.clean(); Drive.gasHinted = false;
        T.race(n, { each() { if (!at && Drive.gasHinted) at = { n, turn: Yapis.turn, mode: Yapis.mode, things: Yapis.things, seat: Drive.riders.every(q => q.state === 'seat') && Drive.wobT <= 0, late: !Yapis.on }; }, until: () => at || Drive.finished });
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
    check('ipucu çoğu yarışta söylenir', r.hints.filter(q => !q.none).length >= 34, r.hints.filter(q => q.none));
    check('uçan ya da sallanan varken ipucu bekler', !r.fly && !r.wob && r.calm, [r.fly, r.wob, r.calm]);
  },
  // ---- dokunma sırası: şeritler hep çocuğun, sonra yoldaki şeyler, topun yüzü
  async dokun(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, Story, Snd } = __game, out = {};
      const fresh = (sec = 1.5) => { T.rolling(6, { turn: false }, sec); Drive.lane = 1; T.run(0.5); Yapis.r = 90; };
      const clear = () => { for (const o of Drive.objs) if (o.x > Drive.dist) o.done = true; Yapis.load = []; T.step(); };
      let honks = 0; const honk = Drive.doHonk; Drive.doHonk = function () { honks++; return honk.call(this); };
      // boş yola ve göğe dokunmak yine şerit
      fresh(); clear(); T.tap(900, 660); out.down = Drive.lane; T.run(0.5); T.tap(900, 430); out.up = Drive.lane; T.run(0.5); T.tap(700, 200); out.sky = Drive.lane;
      // topun yüzü korna, kenarının dışı şerit; ▲▼ topun altında kalsa da çalışır
      fresh(); clear(); honks = 0; T.tap(Yapis.bx(), Yapis.cy()); out.face = [Drive.lane, honks];
      T.run(0.6); honks = 0; T.tap(Yapis.bx(), Yapis.cy() - Yapis.r * 1.35); out.edge = [Drive.lane, honks]; T.run(0.5); T.tap(80, 632); out.btn = Drive.lane;
      // yoldaki şeye dokununca onun şeridi; her tür için
      out.things = [];
      for (const [type, lane] of [['thing', 0], ['thing', 2], ['star', 0], ['gift', 2], ['animal', 0]]) {
        fresh(); clear(); const o = { type, x: Drive.dist + 860, lane, t: 0, it: { k: 'hat', i: 'tac' }, h: 45, col: '#fff', kind: 'inek', state: 'idle' };
        Drive.objs.push(o); Drive.objs.sort((a, b) => a.x - b.x); T.step(); T.tap(Drive.sx(o), T.LANES[lane] - 34); T.run(1.6); out.things.push([type, Drive.lane === lane, !!o.stuck]);
      }
      // klavye: ok tuşları ve boşluk
      const key = k => { dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k })); dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
      fresh(); honks = 0; key('ArrowUp'); const a = Drive.lane; key('ArrowDown'); key('ArrowDown'); key(' '); out.keys = [a, Drive.lane, honks];
      // Çizgiş topun yanında da dokunulur
      T.doodle(1); fresh(); clear(); let sang = 0; const D = __game.Doodle, click = D.click; D.click = function (p) { const v = click.call(this, p); if (v) sang++; return v; }; T.tap(D.x || 180, D.y - 40); D.click = click; out.doodle = sang;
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
    check('klavyeyle de oynanır', r.keys.join() === '0,2,1', r.keys);
    check('Çizgiş topla birlikteyken de dokunulur', r.doodle === 1, r.doodle);
    check('bekleyen arkadaşın önünde yamyassı olur', r.duck.filter(q => q[1]).every(q => q[2] > 0.75) && r.duck.some(q => q[1]), r.duck);
  },
  // ---- korna: hayvanlar atlar, koro sırayla söyler
  async korna(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Yapis, Snd, THINGS } = __game, out = {};
      const beast = (dx, lane, it) => { const o = { type: 'thing', x: Drive.dist + T.CARX + dx, lane, t: 0, it }; Drive.objs.push(o); return o; };
      T.rolling(6, { turn: false }, 2.2); for (const o of Drive.objs) if (o.x > Drive.dist) o.done = true;
      Yapis.load = []; const five = [300, 420, 540, 660, 780].map((dx, i) => beast(dx, i % 3, { k: 'animal', i: __game.ANIMALS[i] }));
      Drive.objs.sort((a, b) => a.x - b.x); T.step(); out.call = [Yapis.call, Drive.hornBtn.pulse];
      Drive.doHonk(); out.leap = five.map(o => o.leapT !== undefined); T.run(0.1); out.wait = five.map(o => o.leapT > 0); T.run(1.3); out.stuck = five.map(o => !!o.stuck); out.calm = Yapis.call;
      // koro: beş şey sırayla; sürerken dokunuş yalnız sıradakini söyletir
      let log = []; const old = {}; for (const k in THINGS) { old[k] = THINGS[k].snd; THINGS[k].snd = i => log.push([+Yapis.t.toFixed(2), i]); }
      Yapis.load = [...__game.ANIMALS, 'inek'].map((i, n) => ({ k: 'animal', i, n, a: n, pop: 1, hop: 0 })); Yapis.choir = []; Yapis.choirI = 0; T.run(1);
      log = []; Drive.doHonk(); T.run(2); out.choir = log.map(q => q[1]); out.gaps = log.slice(1).map((q, i) => +(q[0] - log[i][0]).toFixed(2));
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
      const { Drive, Yapis, Story, Doodle, YAP } = __game, runs = [];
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
      // biri kuleye uçarken tur başlamaz, hız sınırı bırakılır
      T.race(5, { turn: true, layout: 1, each() { if (Drive.dist > 16300) Drive.riders[0].state = 'x'; if (Drive.dist + 300 > YAP.turn.last + 20) Drive.riders[0].state = 'seat'; } , until: () => Drive.dist + 300 > 17300 });
      return { runs, miss: [Yapis.turnT, Yapis.turn, Story.capV] };
    });
    const v = r.runs, f = k => v.map(q => q[k]);
    check('araba dönüşlü yarışlarda döner, kimse uçmazken', v.every(q => q.turned && q.seat), v.filter(q => !q.turned || !q.seat));
    check('tur 0,8-1,6 sn; tepeye çıkar, altta yamyassı olur', v.every(q => q.sec > 0.8 && q.sec < 1.6 && q.high > 150 && q.under > 0.6), v.map(q => [q.sec, q.high | 0, q.under]));
    check('araba sıçramadan kalkar, yerine konur', v.every(q => q.jump < 70 && q.end < 45 && Math.abs(q.a - 4 * Math.PI) < 0.3), v.map(q => [q.jump, q.end, q.a]));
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
          if (!Yapis.burst) q.wait = Drive.voice.pending();
          if (Yapis.burst && !q.burst) { q.burst = Drive.finT; q.load = Yapis.left.load.length; q.fly = Yapis.fly.length; q.hats = Yapis.load.filter(o => o.k === 'hat').length; }
          if (!Yapis.burst) return;
          f++;
          if (how === 'ağır' && f % 54 === 0) { const o = Yapis.fly.find(p => !p.seen); if (o) T.tap(o.X, o.Y - 30); }
          if (how === 'durmadan' && f % 15 === 0 || how === 'azıcık' && f === 60) { const o = Yapis.fly[Math.floor(f / 15) % Yapis.fly.length]; if (o) T.tap(o.X, o.Y - 30); }
          if (how === 'tuş' && f % 20 === 0) dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }));
        } });
        Yapis.play = play; Doodle.react = react;
        Object.assign(q, { finT: g.finT, party: g.party, said: T.said.some(s => s.line === YAP_ENDS[end].say), dead: Yapis.dead, depth: __game.ctxDepth(), pty: !!Yapis.pty, on: Yapis.on }); out.runs.push(q);
      }
      // çizgide havada olan da yetişir
      let last = null; T.race(4, { turn: false, each() {
        if (last || !Yapis.rolling || Drive.dist < 17730) return;
        last = { type: 'thing', x: Drive.dist + T.CARX + 500, lane: 1, t: 0, it: { k: 'hat', i: 'tac' } }; Drive.objs.push(last); Yapis.leap(last);
      } });
      out.late = !!last && !!last.stuck;
      // 📯 düğmesi saçılanları öttürür; boşa dokunmak bir şeyi bozmaz, eve dönülür
      let honk = 0; T.race(4, { turn: false, until: () => Yapis.landing && Yapis.T > 2 }); const play = Yapis.play; Yapis.play = function (o) { honk++; return play.call(this, o); };
      const b = Drive.hornBtn; T.tap(b.x, b.y); Yapis.play = play; T.tap(900, 60); out.honk = honk; const h = Drive.home; T.tap(h.x, h.y); T.tap(h.x, h.y); T.run(0.5); out.home = [__game.scene === __game.Garage, Yapis.on, Story.capV];
      // kendi başına bitişi: şapkalar arkadaşların başında
      T.race(4, { turn: false, end: 'pat', who: 'child', until: () => { if (Yapis.mode === 'roll' && !Yapis.load.some(q => q.i === 'tac')) Yapis.load.push({ k: 'hat', i: 'tac', a: 1, n: 1, pop: 1, hop: 0 }); return Yapis.landing && Yapis.T > 2.2; } });
      out.hats = [Drive.riders.some(p => p.look.hat === 'tac'), Drive.riders.some(p => p.look.paint.length)];
      return out;
    });
    const v = r.runs, by = h => v.filter(q => q.how === h).map(q => q.finT), avg = l => l.reduce((a, b) => a + b) / l.length;
    check('her finalde patlar, küçüğü partiye gelir', v.every(q => q.burst > 0.8 && q.burst < 1.1 && q.party && q.pty && !q.dead && q.depth === 0), v.filter(q => !(q.burst > 0.8 && q.party && q.pty)));
    check('finalin sözü kimsenin sözünü bekletmez, sıra boşsa duyulur', v.every(q => !(q.wait && q.said)) && v.filter(q => !q.wait && q.said).length >= v.filter(q => !q.wait).length * 0.2, v.map(q => [q.wait, q.said]));
    check('dokunmayan beklemez (ort. ≤ 3,8 sn)', avg(by('hiç')) <= 3.8, by('hiç').map(x => +x.toFixed(1)));
    check('oynayan biraz daha oynar, en çok 5 sn (konuşma sürüyorsa 6)', avg(by('durmadan')) > avg(by('hiç')) && Math.max(...by('ağır'), ...by('durmadan'), ...by('tuş')) < 6.1 && avg(by('ağır')) < 5.4, [by('azıcık'), by('ağır'), by('durmadan'), by('tuş')].map(l => l.map(x => +x.toFixed(1))));
    check('dokunulan ve tuşla çalınan ses verir', v.filter(q => q.how === 'durmadan' || q.how === 'tuş').every(q => q.plays >= 4), v.map(q => [q.how, q.plays]));
    check('PAT! Çizgiş\'i de boyar, ötekiler boyamaz', v.every(q => (q.end === 'pat') === !!q.paint), v.map(q => [q.end, q.paint]));
    check('çizgiyi geçerken havada olan da topa yetişir', r.late, r.late);
    check('📯 saçılanları öttürür, eve dönünce top durur', r.honk === 1 && r.home.join() === 'true,false,0', [r.honk, r.home]);
    check('şapka arkadaşın başında, sakız üstünde', r.hats.every(Boolean), r.hats);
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
      for (const [name, fn, at] of [['yolda', 'collect', () => Yapis.things > 1], ['dönerken', 'loop', () => Yapis.turnT > 0.4], ['çizerken', 'drawYou', () => Yapis.things > 3], ['bitişte', 'fall', () => Yapis.landing]]) {
        const key = fn === 'drawYou' ? 'drawLoad' : fn, old = Yapis[key]; let on = false, seen = false;
        const g = T.race(5, { turn: true, layout: 1, who: 'child', draw: 12, each() { if (on && Yapis.dead) seen = true; if (!on && at()) { on = true; Yapis[key] = () => { throw new Error('denetim'); }; } } });
        delete Yapis[key]; Yapis[key] = old; out.boom[name] = [on, seen, Yapis.on, g.party, g.capV, __game.ctxDepth(), Cake.dead || Orkestra.dead];
      }
      console.error = log;
      // hata olunca yoldaki şeyler değince patlar; sonraki yarışta top geri gelir
      T.rolling(6, { turn: false }, 0.3); Story.fail && 0; Yapis.stop(); T.run(6, 9); out.pop = Drive.objs.some(o => o.type === 'thing' && o.done && !o.stuck); T.rolling(6, { turn: false }, 1); out.again = Yapis.rolling && !Yapis.dead;
      // dönmeye hazırlanırken yarıda eve: hız sınırı kalmaz
      T.race(5, { turn: true, layout: 1, until: () => Yapis.capped }); const cap = Story.capV; __game.go(Garage); T.run(1); out.home = [cap > 0, Story.capV, Yapis.on];
      // eski tablet ayarı: 8 şey, 130 piksel; dev yine iki şerit süpürür
      const keep = [YAP.max, YAP.devR]; YAP.max = 8; YAP.devR = 130; let most = 0, sweep = 0, big = 0;
      for (let k = 0; k < 6; k++) T.race(6, { who: 'child', turn: false, each() { if (Yapis.rolling) { most = Math.max(most, Yapis.load.length); if (Yapis.dev && Yapis.r > 128) { big++; sweep += [0, 1, 2].filter(l => Yapis.sweeps(l)).length === 2; } } } });
      [YAP.max, YAP.devR] = keep; out.small = [most, big > 100, sweep / big > 0.8];
      return out;
    });
    for (const k in r.boom) check(`${k} hata: top gider, yarış ve parti sürer`, r.boom[k].join() === 'true,true,false,true,0,0,false', r.boom[k]);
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
      await page.addInitScript(clock);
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
