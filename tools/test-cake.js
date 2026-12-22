#!/usr/bin/env node
// Büyük Pasta Macerası denetimi: oyunu sahte saatle adım adım oynatır (gerçek yarış beklemez).
//   python3 -m http.server 8000      (depo kökünde, açık değilse)
//   node tools/test-cake.js                 → hepsi
//   node tools/test-cake.js yol guvenlik    → yalnızca bu gruplar
//   BASE=http://127.0.0.1:8000/ node tools/test-cake.js
// Yeni denetim eklemek: aşağıdaki GROUPS'a bir grup ya da var olan gruba bir check ekle.
// Her grup kendi sayfasında (kayıtlar ayrı) ve hepsi aynı anda çalışır; sayfadaki yardımcılar: window.T (HELPERS).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8000/';

// ---- sahte saat: performance.now, setTimeout ve kare döngüsü yalnızca T.step ile ilerler
function clock() {
  let now = 0, id = 0, timers = [];
  performance.now = () => now;
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f: () => f(...a) }); return id; };
  window.clearTimeout = i => { timers = timers.filter(q => q.id !== i); };
  window.requestAnimationFrame = () => 0;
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
  const G = window.__game, { Drive, End, Story, Voice } = G;
  const T = window.T = {
    dt: 1 / 60, said: [], errors: [],
    // konuşma: kendi est() süresi kadar "konuşur", ne zaman ne dendiği yazılır
    stubVoice() {
      Voice.say = function (t, force, who) {
        const now = performance.now();
        if (!force && now - this.last < 900) return;
        this.last = now; this.endAt = now + this.est(t) * 1000;
        T.said.push({ t: now / 1000, race: Drive.t, line: t, who });
      };
      Voice.stop = function () { this.endAt = 0; };
    },
    step(draw) {
      __advance(T.dt * 1000);
      G.scene.update(T.dt); G.updateP(T.dt);
      if (draw) G.scene.draw();
    },
    // oyuncular: her karede çağrılır; f: yarışın kaçıncı karesi
    players: {
      passive() {},
      active(f) { // tepsiye, hırsıza, gözlere dokunur; yolda şerit değiştirir
        if (f % 30) return;
        const g = Story.targets.find(q => q.lane !== undefined && q.lane !== Drive.lane && q.x > 330 && q.x < 1100);
        if (g) Drive.click({ x: g.x, y: g.y }); else if (!Story.hold && !Story.slow && f % 120 === 0) (f % 240 ? Drive.laneUp() : Drive.laneDown());
        if (Story.hold && f % 60 === 0) Drive.doHonk();
      },
      honker(f) { if (f % 12 === 0) Drive.doHonk(); },
      gas(f) { G.keys.ArrowRight = true; if (f % 90 === 0) Drive.click({ x: 1196, y: 632 }); },
      brake() { G.keys.ArrowLeft = true; },
      star(f) { // yıldız avcısı: önündeki ilk yıldızın şeridine geçer
        const cx = Drive.dist + 300, o = Drive.objs.find(q => q.type === 'star' && !q.done && q.x > cx + 60 && q.x < cx + 420);
        if (o && f % 6 === 0 && o.lane !== Drive.lane) (o.lane < Drive.lane ? Drive.laneUp() : Drive.laneDown());
      },
    },
    clearKeys() { for (const k in G.keys) G.keys[k] = false; },
    /* n. yarışı baştan bitişe oynatır. o: G.race seçenekleri + { who: oyuncu, draw: kaç karede bir çiz (0: hiç), until(r): erken dur, each(r) }
       r: { hold: süre, from, to, dist0, dist1, held, skip, time (başla → bitiş), stars, rows, maxScrollErr, gapAfter, ... } */
    race(n, o = {}) {
      T.clearKeys(); T.said.length = 0;
      G.race(n, Object.assign({ start: true }, o));
      const play = T.players[o.who || 'passive'], r = { n, o, ep: Story.ep, layout: Story.layout, hold: 0, held: 0, scrollErr: 0, distMoved: 0, starts: 0, time: 0, picks: 0, backwards: 0 };
      let was = false, prevBar = 0;
      for (let f = 0; f < 60 * 200; f++) {
        const d0 = Drive.dist, h0 = Story.held, s0 = Drive.scroll, hold0 = Story.hold;
        T.step(o.draw ? f % o.draw === 0 : false);
        if (G.scene !== Drive) { r.left = true; break; }
        if (Drive.startT <= 0) { r.time += T.dt; if (!Drive.finished) play(f); }
        // scroll her karede tam hız × süre kadar akar (yol tutulurken de, dist atlarken de)
        if (Drive.startT <= -0.1) r.scrollErr = Math.max(r.scrollErr, Math.abs(Drive.scroll - s0 - Drive.speed * T.dt));
        if (hold0 && Story.hold) r.distMoved += Math.abs(Drive.dist - d0);
        if (Drive.barP < prevBar - 1e-9) r.backwards++; prevBar = Drive.barP;
        if (Story.hold) r.hold += T.dt;
        if (Story.hold && !was) { r.starts++; r.from = Drive.dist + 300; r.speedIn = Drive.speed; }
        if (!Story.hold && was) {
          r.to = Drive.dist + 300; r.held = Story.held; r.skip = r.to - r.from;
          r.gapAfter = Drive.objs.find(q => q.x > r.to).x - r.to;
        }
        was = Story.hold;
        if (o.each) o.each(r, f);
        if (o.until && o.until(r, f)) break;
        if (Drive.finished) { r.finished = true; break; }
      }
      T.clearKeys();
      if (r.finished) for (let k = 0; k < 90; k++) T.step(false); // uçan yıldızlar sayaca konsun
      r.stars = Drive.stars; r.rows = Object.keys(Drive.rowsDone).sort().join(); r.cake = JSON.parse(JSON.stringify(Story.cake)); r.cakeAt = Story.cakeAt; r.said = T.said.slice();
      delete r.o.each; delete r.o.until;
      return r;
    },
    clean() { // yarıştan çıkınca geride bir şey kalmamış mı
      return !Story.hold && Story.held === 0 && !Story.slow && !Story.targets.length && !Story.jobs.length && Story.cakeAt === 'hud' && ![G.Cake, G.Raccoon, G.Cave].some(m => m.on) && G.ctxDepth() === 0;
    },
  };
  T.stubVoice();
}

// ---- gruplar: (page, check) => …; check(ad, doğru mu, ayrıntı)
const GROUPS = {
  // yolun kuralları: oyunun kendi buildCourse'u ile binlerce yol
  async yol(page, check) {
    const r = await page.evaluate(() => {
      const { buildCourse, LAYOUTS, ADV_T } = window.__game, N = 1500, bad = {}, count = {}, seqs = new Set();
      const LEN = { ramp: 560, star: 0, gift: 60, animal: 60, banana: 60, mud: 120, paint: 120, boost: 120, balloons: 80 };
      const fail = m => { bad[m] = (bad[m] || 0) + 1; };
      const guests = ['inek', 'ordek', 'tavuk', 'domuz'];
      for (const k in LAYOUTS) for (let n = 0; n < N; n++) {
        const l = LAYOUTS[k], win = !l.noB && n % 2 ? 1500 : 1250, o = buildCourse(guests, { layout: +k, win });
        const rows = Object.values(o.rows), first = r => r.x0 - r.win;
        if (o.miss.length) fail('eksik ' + o.miss);
        for (const t of ['ramp', 'banana', 'boost', 'balloons', 'gift', 'animal']) if (!o.some(q => q.type === t)) fail('hiç yok: ' + t);
        if (!o.some(q => (q.type === 'mud' || q.type === 'paint') && !q.rowId)) fail('hiç yok: çamur/boya');
        if (o.some((q, i) => i && q.x < o[i - 1].x)) fail('sırasız');
        for (const q of o) {
          count[k + q.type] = (count[k + q.type] || 0) + 1 / N;
          const end = q.x + (LEN[q.type] || 0);
          if (end > l.ep - 300 && q.x < l.ep + 1050 && !(l.mid && q.type === 'tray')) fail(k + ' macera yerinde ' + q.type);
          if (q.x > l.ep && q.x < l.ep + 1500) fail(k + ' maceradan sonra 1500 px dolu: ' + q.type);
          for (const w of rows) {
            if (q.type === 'star' && q.x > first(w) && q.x < w.x1) fail('yavaş yolda yıldız');
            if (q.type !== 'tray' && q.x > w.x0 && q.x < w.x1 + 700) fail('yapım anında ' + q.type);
            if (q.type === 'ramp' && w.x0 > q.x && end > first(w)) fail('yavaş yolda rampa');
            if (q.type === 'banana' && w.x0 > q.x && w.x0 - q.x < 1250) fail('tepsiden önce muz');
            if (q.type === 'boost' && w.x0 > q.x && w.x0 - q.x < 2900) fail('tepsiden önce hız');
            if (q.span && w.x0 > q.x && first(w) - q.x < 1160) fail('kapı/yıkama yavaş yola yakın');
          }
          if (q.type === 'boost' && l.ep > q.x && l.ep - q.x < 2900) fail('maceradan önce hız');
          if (q.type === 'gate' || q.type === 'wash') { const s = l.stops.find(x => x > q.x); if (s && s - q.x < 1900) fail('kapı/yıkama durağa yakın'); }
          if (q.type === 'ramp' && l.stops.some(s => s > q.x && s - q.x < 920)) fail('durağa inen rampa');
        }
        const xs = o.map(q => q.x);
        for (let i = 1; i < xs.length && xs[i] < l.ep - 300; i++) {
          if (rows.some(w => xs[i - 1] < w.x0 && xs[i] > first(w) && xs[i] <= w.x0 + 1)) continue; // yavaş yol
          if (rows.some(w => Math.abs(xs[i - 1] - w.x1) < 1) && xs[i] - xs[i - 1] < 1250) continue; // yapım anı
          if (xs[i] - xs[i - 1] > 700) fail(k + ' maceradan önce 700 pikselden uzun boşluk');
        }
        if (l.mid && o.some(q => q.x > o.rows.B.x1 && q.x < l.ep + 1050)) fail('havada kapma: araya bir şey girdi');
        if (o.filter(q => q.type === 'gate').length !== 1) fail('tek kapı değil');
        const before = rows.filter(w => w.x0 < l.ep).pop();
        if (before && !l.mid && l.ep - before.x1 - 660 < 1200) fail('yapım anı ile macera arası kısa');
        if (o.find(q => q.x > l.ep + 1050).x - l.ep > 1900) fail('maceradan sonra 1900 pikselden uzun boşluk');
        for (const w of rows) { if (l.stops.find(s => s > w.x0) - w.x1 < 1900) fail('sıradan hemen sonra durak'); const s = l.stops.filter(x => x < w.x0).pop(); if (w === o.rows.B && first(w) - s < 560) fail('durak süs penceresine yakın'); }
        if ((+k === 2 || +k === 6) && l.stops.some(s => s > l.ep && s - l.ep < 2600)) fail('C: itiraf sırasında durak');
        if (l.stops.some(s => s < l.show && l.show - s < 560)) fail('gösteri durağa yakın');
        for (const id in o.rows) { const tr = o.filter(q => q.rowId === id); if (tr.length !== 3 || new Set(tr.map(q => q.lane)).size !== 3 || tr[2].x - tr[0].x !== 2 * ADV_T.trayGap) fail('tepsi sırası bozuk'); }
        if (o.filter(q => q.rowId === 'mud').length !== 3) fail('çamur sırası bozuk');
        seqs.add(o.filter(q => q.x < 8750 && !['star', 'tray'].includes(q.type) && !q.parade).map(q => q.type).join());
      }
      const stars = Object.keys(LAYOUTS).map(k => +count[k + 'star'].toFixed(1));
      return { bad, seqs: seqs.size, stars, roads: N * 6 };
    });
    check(`${r.roads} yolda bütün kurallar`, !Object.keys(r.bad).length, r.bad);
    check('başlangıçlar çeşitli (> 2500)', r.seqs > 2500, r.seqs);
    check('yolda ortalama 30-50 yıldız', r.stars.every(v => v > 30 && v < 50), r.stars);
  },

  // her macera × düzen × oyuncu: yol bütçesinde açılır, sıralar sayılır, hesaplar tutar
  async yarislar(page, check, { open }) {
    const rs = (await Promise.all(['passive', 'active', 'honker', 'gas', 'brake'].map(async (k, i) => (i ? await open() : page).evaluate(who => {
      const out = [], runs = [];
      for (const [n, ep, layout] of [[1, 'A', 4], [2, 'B', 4], [3, 'C', 6], [6, 'A', 1], [6, 'A', 3], [9, 'A', 5], [6, 'B', 1], [6, 'B', 2], [9, 'B', 5], [6, 'C', 2]]) runs.push([n, ep, layout, who]);
      for (const [n, ep, layout, who] of runs) out.push(T.race(n, { ep, layout, who, draw: 97 }));
      return out;
    }, k)))).flat();
    const T_ = await page.evaluate(() => window.__game.ADV_T);
    for (const r of rs) {
      const tag = `yarış ${r.n} ${r.ep}${r.layout} ${r.o.who}`;
      const key = r.ep === 'A' ? (r.n === 1 ? 'A1' : 'A') : r.ep === 'B' ? (r.n < 6 ? 'B1' : 'B') : 'C';
      check(tag + ': bitti, bir macera', r.finished && r.starts === 1, r.starts);
      check(tag + ': yol bütçede açıldı', r.hold > 5 && r.hold <= T_.hold[key].max + 0.1, r.hold);
      check(tag + ': bütün sıralar', r.rows === (r.layout === 4 || r.layout === 6 ? 'A,mud' : 'A,B,mud'), r.rows);
      check(tag + ': pasta süslü ve göstergede', r.cake.cream && r.cake.tops.length > 0 && r.cakeAt === 'hud', r.cake);
      check(tag + ': tutulurken dist sabit, scroll tam', r.distMoved === 0 && r.scrollErr < 1e-6, [r.distMoved, r.scrollErr]);
      check(tag + ': sonra en çok 1700 px boş', r.gapAfter <= T_.maxGap + 1, r.gapAfter);
      check(tag + ': çubuk geri gitmedi', r.backwards === 0, r.backwards);
      if (r.o.who !== 'brake') check(tag + ': süre', r.time <= (r.o.who === 'passive' ? T_.race.passive : r.n === 1 ? T_.race.first + 3 : T_.race.active + 1), r.time);
    }
    const by = who => rs.filter(r => r.o.who === who).map(r => r.stars), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    console.log('  yıldız (ortalama): hiç dokunmayan', avg(by('passive')).toFixed(0), '· oynayan', avg(by('active')).toFixed(0));
  },

  // sıralar: yalnızca gidilen şeritteki tepsi, arada kalana son tepsiden sonra; yavaş yolda pencere ≥ 3.5 sn; 🚀 hızlandırmaz
  async siralar(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Story } = window.__game, out = { lanes: [], sweep: [], slip: [], win: [], fast: 0, whee: 0, mud: [] };
      const drive = (secs, f) => { for (let i = 0; i < secs * 60; i++) { if (f && f(i) === true) return i; T.step(false); } return -1; };
      for (let lane = 0; lane < 3; lane++) { // düz sür: o şeritteki
        T.race(6, { ep: 'A', layout: 1, until: () => Story.rows.A.open });
        Drive.lane = lane; const want = Story.rows.A.trays.find(o => o.lane === lane).item;
        drive(8, () => Story.rows.A.over); out.lanes.push(Story.cake.cream === want);
      }
      for (let k = 0; k < 6; k++) { // son anda alttan üste: ortadaki alınmaz, üstteki alınır
        T.race(6, { ep: 'A', layout: 1, until: () => Story.rows.A.open });
        Drive.lane = 2; Drive.ly = 656; const a = Story.rows.A, top = a.trays.find(o => o.lane === 0).item;
        // alttaki tepsinin hemen önünde dokun: araba ortadan geçerken üst şeride gider
        drive(8, () => { const cx = Drive.dist + 300; if (Drive.lane === 2 && cx > a.x0 - 70 - k * 3) Drive.goLane(0); return a.over; });
        out.sweep.push(Story.cake.cream === top);
      }
      { // tepsilerin arasından kaçan: son tepsiden sonra gidilen şerittekinin sayılması
        T.race(6, { ep: 'A', layout: 1, until: () => Story.rows.A.open });
        const a = Story.rows.A; Drive.lane = 0; Drive.ly = 470;
        drive(8, () => { const cx = Drive.dist + 300; if (Drive.lane === 0 && cx > a.x0 + 90 + 5) Drive.goLane(2); return a.over; });
        T.step(false); out.slip.push(Story.cake.cream === a.trays.find(o => o.lane === 2).item, Drive.rowsDone.A === true);
      }
      for (const [who, match, id] of [['gas', 0, 'A'], ['passive', 0, 'A'], ['gas', 3, 'B'], ['passive', 3, 'B']]) {
        let t = 0, on = false;
        T.race(6, { ep: 'A', layout: 1, who, match, each() { const r2 = Story.rows[id], cx = Drive.dist + 300; if (r2.open && cx < r2.x0 - 62) { t += T.dt; on = true; } if (Story.slow && t > 0.5) { out.fast = Math.max(out.fast, Drive.speed); if (who === 'gas') out.whee = Math.max(out.whee, Drive.whee); } }, until: () => on && Story.rows[id].over });
        out.win.push([id + match + who, t]);
      }
      for (let k = 0; k < 20; k++) { const m = T.race(4, { layout: 1, who: k % 2 ? 'active' : 'passive' }); out.mud.push(m.rows.includes('mud')); }
      return out;
    });
    check('hangi şeritteysen o tepsi', r.lanes.every(Boolean), r.lanes);
    check('iki şerit birden: ortadakinin üstünden geçer', r.sweep.every(Boolean), r.sweep);
    check('arada kalan: gidilen şeridin tepsisi', r.slip.every(Boolean), r.slip);
    check('baloncuktan ilk tepsiye ≥ 3.5 sn (seviye 3: ≥ 4.2)', r.win.every(([k, t]) => t >= (k.includes('3') ? 4.2 : 3.5)), r.win);
    check('yavaş yolda hız ≤ 330, 🚀 şaha kaldırır', r.fast <= 330 && r.whee > 0.9, [r.fast, r.whee]);
    check('son çamur sırası hep bulaşır', r.mud.every(Boolean), r.mud);
  },

  // hata veren modül, bekçi, 🏠: sahne temiz kapanır, çizim yığını sağlam kalır
  async guvenlik(page, check) {
    const r = await page.evaluate(() => {
      const G = window.__game, { Drive, Story, Cake, Raccoon, Cave } = G, out = {}, err = console.error;
      const ctx = document.getElementById('game').getContext('2d');
      const boom = (mod, name, ep, layout, when) => {
        const old = mod[name], own = Object.prototype.hasOwnProperty.call(mod, name); let thrown = 0, after = null;
        T.race(6, { ep, layout, until: when });
        console.error = () => {};
        mod[name] = function () { thrown++; ctx.save(); ctx.save(); ctx.globalAlpha = 0.1; ctx.restore(); ctx.restore(); ctx.restore(); ctx.restore(); ctx.save(); ctx.translate(500, 0); throw new Error('deneme'); };
        const was = Story.hold; ctx.setTransform(1, 0, 0, 1, 0, 0);
        for (let i = 0; i < 120 && !thrown; i++) T.step(true);
        const m = ctx.getTransform();
        after = { was, thrown, hold: Story.hold, depth: G.ctxDepth(), e: m.e, alpha: ctx.globalAlpha, cakeAt: Story.cakeAt, dead: mod.dead };
        if (own) mod[name] = old; else delete mod[name];
        for (let i = 0; i < 60 * 90 && G.scene === Drive && !Drive.finished; i++) T.step(i % 50 === 0);
        after.finished = Drive.finished; console.error = err; return after;
      };
      const inHold = s => () => Story.hold && Story.holdT > s;
      out.A = boom(Raccoon, 'drawBack', 'A', 1, inHold(4));
      out.B = boom(Cave, 'drawRoom', 'B', 1, inHold(5));
      out.U = boom(Cave, 'update', 'B', 5, inHold(5));
      out.C = boom(Raccoon, 'update', 'C', 2, inHold(1));
      out.S = boom(Cave, 'start', 'B', 1, () => Drive.dist + 300 > Story.epX - 20);
      out.P = boom(Cake, 'pick', 'A', 1, () => Story.rows.A.open && Drive.dist + 300 > Story.rows.A.x0 - 80);
      out.K = boom(Cake, 'drawMini', 'B', 2, () => Drive.t > 5);
      // bekçi: bitmeyen bölüm 30 sn'de açılır
      const up = Raccoon.update; Raccoon.update = () => {}; console.error = () => {};
      out.dog = T.race(6, { ep: 'A', layout: 1 }).hold; Raccoon.update = up; console.error = err;
      // 🏠 her bölümün ortasında; sonra garaj ve yeni yarış sorunsuz
      out.home = [];
      for (const [ep, layout, s] of [['A', 1, 1], ['A', 3, 5], ['B', 1, 1], ['B', 2, 8], ['C', 2, 2], ['C', 2, 9], ['A', 5, 3]]) {
        T.race(9, { ep, layout, until: inHold(s) });
        const hold = Story.hold;
        Drive.click({ x: 1098, y: 44 }); Drive.click({ x: 1098, y: 44 });
        const garage = G.scene === G.Garage;
        for (let i = 0; i < 120; i++) T.step(i % 30 === 0);
        out.home.push([ep + layout, hold, garage, T.clean()]);
      }
      return out;
    });
    for (const k of ['A', 'B', 'U', 'C']) check(`hata (${k}): bölüm aynı karede biter`, r[k].was && r[k].thrown === 1 && !r[k].hold && r[k].cakeAt === 'hud' && r[k].dead, r[k]);
    check('hata (başlarken): yol hiç kapanmaz', r.S.thrown === 1 && !r.S.hold, r.S);
    for (const k of ['A', 'B', 'U', 'C', 'S', 'P', 'K']) check(`hata (${k}): çizim yığını sağlam, yarış biter`, r[k].depth === 0 && r[k].e === 0 && r[k].alpha === 1 && r[k].finished, r[k]);
    check('30 sn bekçisi', r.dog > 29.9 && r.dog < 30.2, r.dog);
    check('🏠 bölümün ortasında: temiz', r.home.every(q => q[1] && q[2] && q[3]), r.home);
  },

  // kayıt: bozuk, eksik ya da kapalı depolama; sıra A, B, C, sonra torba
  async kayit(page, check, { open }) {
    const r = await page.evaluate(() => {
      const { Macera, Story } = window.__game, out = { bad: [], order: '', repeat: 0, bags: [] };
      for (const v of ['', 'x', '{', '[]', '7', 'null', '{"n":-1}', '{"n":"5","match":9,"bag":7,"seen":3,"reasons":{}}', '{"n":4,"match":99,"chase":-2,"cave":1.5,"bag":["Z","B"],"seen":{"open":[1,{}],"gec":2,"x":"y"}}', '{"seen":null}']) {
        localStorage.setItem('cade-macera', v); let ok = true;
        try { Macera.load(); Macera.episode(); Macera.deal('open', [1, 2, 3]); Macera.tick('gec'); ok = Macera.match <= 3 && Macera.chase <= 2 && Number.isInteger(Macera.n) && Macera.n >= 0 && Array.isArray(Macera.bag); } catch (e) { ok = String(e); }
        out.bad.push([v, ok]);
      }
      Macera.reset(); Macera.save();
      for (let i = 0; i < 60; i++) { const ep = Macera.episode(); Macera.spent(ep); Macera.n++; if (ep === out.order.slice(-1)) out.repeat++; out.order += ep; Macera.save(); Macera.load(); }
      for (const items of [[1, 2, 3, 4], [1, 3, 4], [1, 2, 3, 4, 5, 6]]) {
        const seq = []; Macera.reset(); for (let i = 0; i < 60; i++) seq.push(Macera.deal('open', items));
        const k = items.length; out.bags.push(seq.every((q, i) => q !== seq[i - 1]) && [0, 1, 2, 3].every(j => new Set(seq.slice(j * k, j * k + k)).size === k));
      }
      Macera.reset(); // gerçek akış: yarış → parti → yarış
      const eps = [];
      for (let i = 0; i < 5; i++) { window.__game.go(window.__game.Drive); eps.push([Story.race, Story.ep, Story.layout]); Story.startEpisode(0); window.__game.go(window.__game.End); }
      out.flow = eps; out.n = Macera.n; return out;
    });
    check('bozuk kayıt sorun çıkarmaz', r.bad.every(q => q[1] === true), r.bad.filter(q => q[1] !== true));
    check('sıra A, B, C; sonra art arda aynısı gelmez', r.order.startsWith('ABC') && r.repeat === 0 && /^ABC([ABC]{3})+$/.test(r.order), r.order);
    check('torbalar', r.bags.every(Boolean), r.bags);
    check('yarış → parti → yarış', r.n === 5 && r.flow.slice(0, 3).map(q => q.join('')).join() === '1A4,2B4,3C6' && r.flow[3][1] !== 'C', r.flow);
    const p2 = await open(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('kapalı'); } }); });
    const blocked = await p2.evaluate(() => { const q = T.race(1, { who: 'passive' }); window.__game.go(window.__game.End); return [q.finished, window.__game.Macera.n]; });
    check('depolama kapalıyken yarış ve parti', blocked[0] && blocked[1] === 1, blocked);
  },

  // dokunuşlar: hedef ▲▼🚀'dan sonra, 📯'dan önce; en yakını alır; şerit hedefi iki şerit öteye de gider
  async dokunus(page, check) {
    const r = await page.evaluate(() => {
      const G = window.__game, { Drive, Story } = G, out = {};
      T.race(6, { ep: 'A', layout: 1, until: () => Story.rows.A.open });
      const click = (x, y, list) => { let hit = ''; Drive.lane = 2; Drive.pedal = false; Drive.pedalT = 0; Story.targets = list.map(([k, tx, ty, rr, lane]) => ({ x: tx, y: ty, r: rr, lane, f: () => { hit += k; } })); const h = G.car.honkT; G.car.honkT = 0; Drive.click({ x, y }); const honk = G.car.honkT > 0; G.car.honkT = h; return [hit, Drive.lane, honk, Drive.pedalT > 0]; };
      out.lane2 = click(900, 430, [['a', 900, 430, 75, 0]]);
      out.near = click(900, 430, [['a', 860, 430, 75, 0], ['b', 910, 430, 75, 1]]);
      out.overHorn = click(1196, 340, [['a', 1196, 360, 75, 1]]);
      out.underUp = click(80, 505, [['a', 80, 505, 75, 0]]);
      out.underGas = click(1196, 632, [['a', 1196, 632, 75, 0]]);
      out.noSteer = click(640, 200, [['a', 640, 200, 75, undefined]]);
      out.horn = click(1196, 340, []);
      // yapım anında ortadaki pastaya dokunmak şerit değiştirmez
      T.race(6, { ep: 'A', layout: 1, until: () => Story.cakeAt === 'build' && G.Cake.buildT > 0.4 });
      const l0 = Drive.lane; Drive.click({ x: 640, y: 320 }); out.build = Drive.lane === l0;
      return out;
    });
    check('iki şerit öteye tek dokunuş', r.lane2.join() === 'a,0,false,false', r.lane2);
    check('en yakın hedef', r.near.join() === 'b,1,false,false', r.near);
    check('📯 üstündeki hedef önce', r.overHorn.join() === 'a,1,false,false', r.overHorn);
    check('▲ hedeften önce', r.underUp.join() === ',1,false,false', r.underUp);
    check('🚀 hedeften önce', r.underGas[0] === '' && r.underGas[1] === 2 && r.underGas[3], r.underGas);
    check('şeritsiz hedef arabayı oynatmaz', r.noSteer.join() === 'a,2,false,false', r.noSteer);
    check('hedef yoksa 📯', r.horn[2], r.horn);
    check('yapım anında pastaya dokunmak', r.build, r.build);
  },

  // ipuçları: klavye paneli ilk seçimden önce söner, 🚀 ipucu maceradan sonra gelir; ara bekleme cümleleri düşer
  async ipucu(page, check) {
    const r = await page.evaluate(() => {
      const { Drive, Story } = window.__game, out = [];
      for (const [n, ep, layout] of [[1, 'A', 4], [9, 'B', 5]]) {
        Drive.gasHinted = false; let panel = null, hint = null;
        T.race(n, { ep, layout, each() { if (panel === null && Drive.keyA === 0) panel = [Drive.t, Story.started || Story.rows.A.open]; if (hint === null && Drive.gasHintT > 0) hint = [Story.epDone, Story.noGas]; } });
        out.push({ panel, hint, said: T.said.filter(q => q.line.startsWith('Rokete')).length });
      }
      return out;
    });
    check('klavye paneli seçimden/maceradan önce söner', r.every(q => q.panel && q.panel[1]), r);
    check('🚀 ipucu maceradan sonra, boş yolda', r.every(q => q.hint && q.hint[0] && !q.hint[1] && q.said <= 1), r);
  },

  // parti: her şey eskisi gibi açılır, tadım bölümü (henüz yoksa) atlanır, 🏁 çıkar
  async parti(page, check) {
    const r = await page.evaluate(() => {
      const G = window.__game, { End, Cake } = G, out = {};
      const phases = o => { T.race(4, Object.assign({ ep: 'B', layout: 2 }, o)); const seen = []; let flag = 0;
        for (let i = 0; i < 60 * 90; i++) { T.step(i % 40 === 0); if (G.scene !== End) continue; if (seen[seen.length - 1] !== End.phase) seen.push(End.phase); if (End.again.visible) { flag = End.t; break; } }
        return [seen.join(), flag]; };
      out.now = phases({});
      const old = Cake.tatLen; Cake.tatLen = G.ADV_T.tat; out.tat = phases({}); Cake.tatLen = old;
      // sahne büyütülünce dokunuş aynı şeye gider
      End.cam = { x: 565, y: 480, k: 1.5 }; const g = End.guests[0]; g.hv = 0; g.hop = 0;
      const p = { x: 640 + (g.x - 565) * 1.5, y: 360 + (g.y - 40 - 480) * 1.5 }; End.click(p); out.cam = g.hv > 0; End.cam = null;
      G.party(4); for (let i = 0; i < 200; i++) T.step(i % 20 === 0); out.jump = G.scene === End;
      return out;
    });
    const skip = r.now[0] === 'arrive,out,cake,blow,song,cheer,thanks,free';
    check('parti bölümleri', skip || r.now[0] === 'arrive,out,cake,blow,song,cheer,tat,thanks,free', r.now);
    check('tadım bölümü yerinde', r.tat[0] === 'arrive,out,cake,blow,song,cheer,tat,thanks,free', r.tat);
    check('🏁 çıkar', r.now[1] > 0 && r.tat[1] > 0, [r.now[1], r.tat[1]]);
    check('büyütülmüş sahnede dokunuş', r.cam && r.jump, r);
  },

  // Uyuyan Dev: bütün çeşitler bütçede; çaba hep ödüllenir; araba bulutun tam altında değişir; dokunuşlar şerit değiştirmez
  async magara(page, check, { open }) {
    const p2 = await open(), part = (pg, half) => pg.evaluate(half => {
      const G = window.__game, { Drive, Story, Cave, Macera, End, ADV_T } = G, out = { runs: [], hide: [], effort: [], taps: [], late: [], level: [], party: [] };
      const phase = (p, s = 0) => () => Cave.phase === p && Cave.bt >= s;
      const go = (n, ep, force, until, o = {}) => { Cave.force = force; return T.race(n, Object.assign({ ep, layout: ep === 'C' ? 2 : 1, who: 'passive', until }, o)); };
      const V = [{ awake: false, first: false, laugh: false, heykel: false }, { awake: true, first: false, laugh: true, heykel: true }, { awake: true, first: true, laugh: false, heykel: true }, { awake: false, first: true, laugh: true, heykel: false }];
      if (!half) for (const [n, ep, k, who] of [[2, 'B', 0, 'passive'], [2, 'B', 1, 'active'], [2, 'B', 1, 'honker'], [8, 'B', 0, 'passive'], [8, 'B', 1, 'passive'], [8, 'B', 2, 'active'], [8, 'B', 2, 'passive'], [8, 'B', 3, 'honker'], [8, 'C', 0, 'passive'], [8, 'C', 1, 'passive'], [3, 'C', 1, 'active']]) {
        const v = V[k];
        let cover = 0, change = null, dark = 0, body = null; const seen = [];
        const q = go(n, ep, Object.assign({}, v), null, { who, draw: 97, each() {
          if (Cave.phase && seen[seen.length - 1] !== Cave.phase) seen.push(Cave.phase);
          if (Cave.phase === 'out') { G.scene.draw(); if (Cave.puffK >= 1) cover += T.dt; if (change === null && Cave.pop > 0) change = Cave.puffK; }
        } });
        const key = ep === 'C' ? 'C' : n < 6 ? 'B1' : 'B', H = ADV_T.hold[key];
        out.runs.push({ tag: [n, ep, k, who].join(' '), hold: q.hold, max: H.max, change, cover, starts: q.starts, err: q.scrollErr, crystal: q.cake.crystal, seen: seen.join(), still: Story.still, on: Cave.on });
      }
      if (!half) return out;
      go(8, 'B', { first: false }, phase('eyes2'));
      for (let i = 0; i < 300; i++) { Drive.lane = i % 3; Cave.openEyes(true); out.hide.push(Cave.eye.lane !== Drive.lane && Cave.eye.lane >= 0); }
      Macera.cave = 1;
      for (const at of [0.5, 2, 4]) { // geç kalan çocuk da yetişir: doğru şeride girince en az 2.5 sn
        go(8, 'B', { first: false }, phase('eyes2', at)); Drive.goLane(Cave.eye.lane); T.step(false);
        const t0 = Cave.bt, left = Cave.eye.until - t0; for (let i = 0; i < 60 * 1.9; i++) T.step(false);
        const s = Drive.stars; Drive.doHonk(); for (let i = 0; i < 60; i++) T.step(false); out.effort.push([left, Cave.phase, Cave.found[1]]);
      }
      { go(2, 'B', {}, phase('show1', 0.3)); const a = Cave.found[0]; Drive.doHonk(); T.step(false); out.late = [a, Cave.found[0]]; }
      for (const [p, s, x, y] of [['in', 2.2, 1000, 300], ['in', 2.2, 480, 60], ['eyes1', 1, 640, 150], ['disco', 0.8, 640, 205], ['disco', 2, 1000, 150], ['tickle', 0.4, 700, 200]]) {
        go(2, 'B', { laugh: false, awake: false }, phase(p, s)); const l = Drive.lane; Drive.click({ x, y }); T.step(true); out.taps.push([p, x, Drive.lane === l, G.car.honkT <= 0.02]);
      }
      { go(2, 'B', {}, phase('eyes1', 0.6)); const l = Drive.lane; Drive.click({ x: Cave.eyeX(), y: 290 }); T.step(false); out.tapEyes = [Drive.lane === l, Cave.found.length, Cave.eye.found]; }
      for (const move of [false, true]) { go(8, 'B', { first: false, heykel: true }, phase('disco', 1.5)); const still = Story.still > 0; if (move) Drive.doHonk(); T.step(true); const s2 = Story.still > 0; while (Cave.phase === 'disco') T.step(false); out['heykel' + move] = [still, s2, T.said.some(q => q.line === 'Aferin!'), Story.still]; }
      { Macera.cave = 1; go(8, 'B', { first: false }, phase('disco')); out.level.push(Macera.cave); Macera.cave = 1; go(8, 'B', { first: false }, phase('disco'), { who: 'active' }); out.level.push(Macera.cave, Cave.found.join()); }
      for (const [force, ep] of [[{ laugh: false }, 'B'], [{ laugh: true }, 'B'], [{ laugh: false }, 'C']]) {
        go(8, ep, force); for (let i = 0; i < 60 * 40 && !(G.scene === End && End.phase === 'song'); i++) T.step(i % 9 === 0);
        const lines = End.guests.map(g => g.line), adv = lines.filter(l => ['Dev hapşırdı, uçtuk!', 'Dev güldü, uçtuk!', 'Mağarada dans ettik!'].includes(l));
        const g = Cave.guests[0]; if (g) End.click({ x: g.x, y: g.y - 30 }); out.party.push([Cave.guests.length, adv.join('|'), g ? g.hop > 0 : null, Cave.fwN]);
      }
      go(8, 'C', {}, phase('show2', 0.4)); out.thief = T.said.filter(q => q.line === 'Yakalandım!').map(q => q.who);
      return out;
    }, half), [a, r] = await Promise.all([part(page, 0), part(p2, 1)]);
    for (const q of a.runs) {
      check(`dev ${q.tag}: bütçe`, q.hold <= q.max + 0.02 && q.starts === 1 && q.err < 1e-6, q);
      check(`dev ${q.tag}: araba bulutun altında değişti`, q.change === 1 && q.cover >= 0.13, [q.change, q.cover]);
      check(`dev ${q.tag}: kristal mumlar, temiz son`, q.crystal && q.still === 0 && !q.on && q.seen.endsWith('tickle,out'), q);
    }
    check('gözler hiç arabanın şeridinde açılmaz', r.hide.every(Boolean), r.hide);
    check('doğru şeride girene en az 2.5 sn, korna bulur', r.effort.every(q => q[0] >= 2.45 && q[2] === true), r.effort);
    check('az geç kalan korna da sayılır', r.late.join() === 'false,true', r.late);
    check('devin yüzüne, mağaraya dokunmak şerit değiştirmez, korna çalmaz', r.taps.every(q => q[2] && q[3]), r.taps);
    check('gözlere dokunmak da bulur', r.tapEyes[0] && r.tapEyes[2], r.tapEyes);
    check('heykel: duran Aferin! alır, kıpırdayan resmi çözer', r.heykelfalse.join() === 'true,true,true,0' && r.heykeltrue.join() === 'true,false,false,0', [r.heykelfalse, r.heykeltrue]);
    check('mağara seviyesi: bulan artar, bulamayan azalır', r.level[0] === 0 && r.level[1] === 2, r.level);
    check('parti: iki mağara arkadaşı, en çok iki anı', r.party[0][0] === 2 && r.party[0][1] === 'Dev hapşırdı, uçtuk!|Mağarada dans ettik!' && r.party[1][1] === 'Dev güldü, uçtuk!|Mağarada dans ettik!' && r.party.every(q => q[2] !== false && q[3] === 5), r.party);
    check('Yakalandım! Fındık’ın sesiyle', r.thief.join() === 'findik', r.thief);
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
