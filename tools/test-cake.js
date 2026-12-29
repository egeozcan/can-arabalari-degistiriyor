#!/usr/bin/env node
// Büyük Pasta Macerası denetimi: oyunu sahte saatle adım adım oynatır (gerçek yarış beklemez).
//   python3 -m http.server 8000      (depo kökünde, açık değilse)
//   node tools/test-cake.js                 → hepsi
//   node tools/test-cake.js yol guvenlik    → yalnızca bu gruplar
//   BASE=http://127.0.0.1:8000/ node tools/test-cake.js
// Yeni denetim eklemek: aşağıdaki GROUPS'a bir grup ya da var olan gruba bir check ekle.
// Her grup kendi sayfasında (kayıtlar ayrı) ve hepsi aynı anda çalışır; sayfadaki yardımcılar: window.T (HELPERS).
const { chromium } = require('playwright');
const voices = import('./gen-voice.mjs').then(m => { const files = new Set(m.lines().map(m.slug)); return q => files.has(m.slug(q)); }); // bu cümle seslendirilecek mi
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
      const guests = ['inek', 'ordek', 'tavuk', 'domuz'], BUILD = ADV_T.build * ADV_T.holdV; // yapım anında gidilen yol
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
            if (q.type !== 'tray' && q.x > w.x0 && q.x < w.x1 + BUILD) fail('yapım anında ' + q.type);
            if (q.type === 'ramp' && w.x0 > q.x && end > first(w)) fail('yavaş yolda rampa');
            if (q.type === 'banana' && w.x0 > q.x && w.x0 - q.x < 1250) fail('tepsiden önce muz');
            if (q.type === 'boost' && w.x0 > q.x && w.x0 - q.x < 2900) fail('tepsiden önce hız');
            if (q.span && w.x0 > q.x && first(w) - q.x < 1160) fail('kapı/yıkama yavaş yola yakın');
          }
          if (q.type === 'banana' && l.stops[3] > q.x && l.stops[3] - q.x < 1500) fail('son durağın önünde muz');
          if (q.type === 'boost' && l.ep > q.x && l.ep - q.x < 2900) fail('maceradan önce hız');
          if (q.type === 'gate' || q.type === 'wash') { const s = l.stops.find(x => x > q.x); if (s && s - q.x < 1900) fail('kapı/yıkama durağa yakın'); }
          if (q.type === 'ramp' && l.stops.some(s => s > q.x && s - q.x < 920)) fail('durağa inen rampa');
        }
        const xs = o.map(q => q.x);
        for (let i = 1; i < xs.length && xs[i] < l.ep - 300; i++) {
          if (rows.some(w => xs[i - 1] < w.x0 && xs[i] > first(w) && xs[i] <= w.x0 + 1)) continue; // yavaş yol
          if (rows.some(w => Math.abs(xs[i - 1] - w.x1) < 1) && xs[i] - xs[i - 1] < BUILD + 600) continue; // yapım anı
          if (xs[i] - xs[i - 1] > 700) fail(k + ' maceradan önce 700 pikselden uzun boşluk');
        }
        if (l.mid && o.some(q => q.x > o.rows.B.x1 && q.x < l.ep + 1050)) fail('havada kapma: araya bir şey girdi');
        if (o.filter(q => q.type === 'gate').length !== 1) fail('tek kapı değil');
        const before = rows.filter(w => w.x0 < l.ep).pop();
        if (before && !l.mid && l.ep - before.x1 - BUILD < 1200) fail('yapım anı ile macera arası kısa');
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
    check('yolda ortalama 28-50 yıldız', r.stars.every(v => v > 28 && v < 50), r.stars);
  },

  // her macera × düzen × oyuncu: yol bütçesinde açılır, sıralar sayılır, hesaplar tutar
  async yarislar(page, check, { open }) {
    const rs = (await Promise.all(['passive', 'active', 'honker', 'gas', 'brake'].map(async (k, i) => (i ? await open() : page).evaluate(who => {
      const out = [], runs = [];
      for (const [n, ep, layout] of [[1, 'A', 4], [2, 'B', 4], [3, 'C', 6], [6, 'A', 1], [6, 'A', 3], [9, 'A', 5], [6, 'B', 1], [6, 'B', 2], [9, 'B', 5], [6, 'C', 2]]) runs.push([n, ep, layout, who]);
      const { Story, FRIENDS } = window.__game, calls = Object.values(FRIENDS).map(f => f.sayCall);
      for (const [n, ep, layout, who] of runs) {
        let over = 0, k = 0;
        const r = T.race(n, { ep, layout, who, draw: 97, each() { if (T.said.length > k) { k = T.said.length; if (Story.quiet && calls.includes(T.said[k - 1].line)) over++; } } });
        out.push(Object.assign(r, { over }));
      }
      return out;
    }, k)))).flat();
    const T_ = await page.evaluate(() => window.__game.ADV_T), voiced = await voices;
    const mute = [...new Set(rs.flatMap(r => r.said.map(q => q.line)))].filter(q => !voiced(q));
    check('söylenen her cümleyi tools/gen-voice.mjs de bulur', !mute.length, mute);
    check('çizgi roman sözleri seslendirilmez', !['HIRSIZ!', 'HOPPA!', 'FRENİM YOK!', 'C'].some(voiced) && voiced('Pastamızı süsleyelim!'), 0);
    for (const r of rs) {
      const tag = `yarış ${r.n} ${r.ep}${r.layout} ${r.o.who}`;
      const key = r.ep === 'A' ? (r.n === 1 ? 'A1' : 'A') : r.ep === 'B' ? (r.n < 6 ? 'B1' : 'B') : 'C';
      check(tag + ': bitti, bir macera', r.finished && r.starts === 1, r.starts);
      check(tag + ': yol bütçede açıldı', r.hold > 5 && r.hold <= T_.hold[key] + 0.1, r.hold);
      check(tag + ': bütün sıralar', r.rows === (r.layout === 4 || r.layout === 6 ? 'A,mud' : 'A,B,mud'), r.rows);
      check(tag + ': pasta süslü ve göstergede', r.cake.cream && r.cake.tops.length > 0 && r.cakeAt === 'hud', r.cake);
      check(tag + ': tutulurken dist sabit, scroll tam', r.distMoved === 0 && r.scrollErr < 1e-6, [r.distMoved, r.scrollErr]);
      check(tag + ': sonra en çok 1700 px boş', r.gapAfter <= T_.maxGap + 1, r.gapAfter);
      check(tag + ': dev el sallarken durak seslenmez', !r.over, r.over);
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

  // bir yarıştan ya da partiden ötekine hiçbir şey sızmaz; sözler vaktinde
  async tekrar(page, check) {
    const r = await page.evaluate(() => {
      const G = window.__game, { Drive, End, Story, Cake, Raccoon, Cave, Macera } = G, out = {}, err = console.error;
      const steps = (n, draw) => { for (let i = 0; i < n; i++) T.step(draw && i % draw === 0); };
      const until = (f, max = 60) => { for (let k = 0; k < max * 60; k++) { T.step(k % 30 === 0); if (f()) return true; } return false; };
      // partiye geçilen karede dokunuş: Fındık yine masaya konar
      T.race(6, { ep: 'A', layout: 1 }); G.go(End); End.click({ x: 640, y: 400 }); steps(180, 20);
      out.tap = [Raccoon.dead, Raccoon.pty.st, Raccoon.pty.x];
      // önceki yarışın balonu, bineği, sebebi yenisine geçmez
      Object.assign(Raccoon, { why: 2, balloon: 1, rideIn: 0.5, next: 1 });
      T.race(9, { ep: 'A', layout: 5, opening: 1, until: () => Raccoon.on }); out.old = [Raccoon.why, Raccoon.balloon, Raccoon.rideIn, Raccoon.next];
      until(() => Story.epDone); out.toy = [Story.cake.toy, Story.cake.bite];
      // C'de zorluk her seferinde işler
      Macera.cave = 0; out.cave = []; for (let i = 0; i < 2; i++) { T.race(8, { ep: 'C', layout: 2, who: 'active', until: () => Cave.phase === 'disco' }); out.cave.push(Macera.cave); }
      // yarıda bırakılan yarışın mağara arkadaşları sonraki partiye gelmez
      T.race(8, { ep: 'B', until: () => Cave.phase === 'tickle' }); const met = Cave.met.length;
      T.race(8, { ep: 'A' }); G.go(End); out.met = [met, Cave.guests.length];
      // tadımın ortasında pasta bozulursa kamera geri açılır
      T.race(6, { ep: 'A' }); G.go(End); until(() => End.phase === 'tat' && End.cam); const cam = !!End.cam, old = Cake.partyUpdate;
      console.error = () => {}; Cake.partyUpdate = () => { throw new Error('deneme'); }; T.step(true); out.cam = [cam, Cake.dead, End.cam]; Cake.partyUpdate = old; console.error = err;
      // bozuk kayıttaki tanınmayan adlar diskoya çıkmaz
      localStorage.setItem('cade-macera', '{"n":7,"seen":{"sahip":["yok","constructor",7,"tirtil"],"dilek":["yok"],"open":[9],"dev":1},"reasons":["yok"]}'); Macera.load();
      T.race(8, { ep: 'B', layout: 1, draw: 40 }); out.names = [Cave.dead, Story.epDone, Cave.old];
      // C: hırsızlıkta tek söz hırsızın, tam kaptığı an
      out.cry = []; for (const [ep, layout, opening] of [['C', 2, 1], ['C', 2, 3], ['C', 2, 4], ['A', 1, 1], ['A', 1, 4], ['A', 3, 2]]) {
        let at = 0; T.race(6, { ep, layout, opening, each() { if (!at && Raccoon.did.grab && Raccoon.on) at = Drive.t; }, until: () => Raccoon.phase === 'chase' || Raccoon.phase === 'flee' });
        const cry = T.said.find(q => q.line === 'Pastamız! Yakala onu!'); out.cry.push([ep, opening, cry ? cry.race - at : 99, T.said.some(q => /^(Uyuyan dev|Frenim)/.test(q.line))]);
      }
      // Aynı öncelikte üç durum. Yalnız hâlâ konuşan bir arkadaşın tanışması kesilmez.
      const v = Drive.voice, hi = G.FRIENDS.inek.sayHi;
      out.cut = [[hi, true], [hi, false], ['Geri geldim!', true]].map(([line, speaking]) => {
        v.drop(); v.say(line, 3, { now: true });
        if (!speaking) { v.say('Su! Bayıldım!'); G.Voice.stop(); }
        Raccoon.say('yakala');
        return v.it.line === 'Pastamız! Yakala onu!';
      });
      // saklambaç sürerken düğmeler küçük ve kıpırtısız ama basılır; bitince canlanır
      T.race(7, { ep: 'A', layout: 1 }); G.go(End); until(() => End.again.visible); steps(60, 1);
      out.calm = [Story.party('partyBusy'), End.again.calm, End.garage.calm, End.again.rest, End.again.hit(End.again)]; until(() => !Story.party('partyBusy')); steps(60, 1); out.awake = [End.again.calm, End.again.rest];
      // sıranın sözü "Ben …!"i kesince: yeni başladıysa sonra baştan, yoksa bir daha söylenmez
      out.hi = [0.2, 1].map(s => {
        T.race(6, { ep: 'A', layout: 1, until: () => Drive.lastHi && Drive.voice.it && /^Ben /.test(Drive.voice.it.line) && Drive.voice.t - Drive.voice.started >= s });
        Cake.redo = []; Cake.urge('Pastamızı süsleyelim!'); return Cake.redo.length;
      });
      // düşüp dönen, yeni binenin tanışmasını bekletmez
      Drive.voice.q = []; Drive.voice.say('Ben Pamuk! Merhaba!', 3, { ttl: 3 }); Drive.lastHi = { kind: 'koyun' }; Drive.board(Object.assign(Drive.tower.pop(), { state: 'off' }));
      out.back = Drive.voice.has('Geri geldim!');
      return out;
    });
    check('partinin ilk karesinde dokunuş: Fındık masada', !r.tap[0] && r.tap[1] === 'table' && Number.isFinite(r.tap[2]), r.tap);
    check('önceki yarıştan kalan yok', r.old.join() === '0,0,,-1' && !r.toy[0] && !r.toy[1], [r.old, r.toy]);
    check('C: mağara seviyesi her seferinde işler', r.cave.join() === '1,2', r.cave);
    check('yarıda kalan yarışın arkadaşları partiye gelmez', r.met[0] > 0 && r.met[1] === 0, r.met);
    check('tadımda hata: kamera açılır', r.cam[0] && r.cam[1] && r.cam[2] === null, r.cam);
    check('bozuk kayıttaki adlar', !r.names[0] && r.names[1] && r.names[2].every(q => q === 'tirtil'), r.names);
    check('çığlık tam kapınca, önünde başka söz yok', r.cry.every(q => Math.abs(q[2]) < 0.05 && !q[3]), r.cry);
    check('çığlık yalnız süren tanışmayı bekler', r.cut.join() === 'false,true,true', r.cut);
    check('saklambaçta düğmeler sakin ama basılır', r.calm.join() === 'true,true,true,1,true' && r.awake.join() === 'false,0', [r.calm, r.awake]);
    check('"Ben …!" iki kez söylenmez', r.hi.join() === '1,0', r.hi);
    check('"Geri geldim!" tanışmayı bekletmez', !r.back, r.back);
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

  // Garajdan gerçek yarışa, davetiyeden ikrama ve ödüle. Her giriş biçimi bir tam tur.
  async etkinlik(page, check) {
    const ids = ['dogum', 'ucurtma', 'piknik', 'bahce', 'yelken', 'yildiz'];
    const r = await page.evaluate(() => {
      const G = __game, { Drive, End, Snd, Voice, Orkestra, Story, Garage } = G, rows = [];
      const cv = document.getElementById('game'), ctx = cv.getContext('2d');
      const key = (key, repeat = false) => {
        dispatchEvent(new KeyboardEvent('keydown', { key, repeat }));
        dispatchEvent(new KeyboardEvent('keyup', { key }));
      };
      const tap = (x, y) => {
        for (const type of ['pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(type,
          { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }));
      };
      const tapAboveCar = (x, y, look = { body: 0, wheels: 0, hat: 0 }) => {
        const { body, wheels, hat } = G.car;
        Object.assign(G.car, look, { honkT: 0, hatLift: 0 });
        tap(x, y);
        Object.assign(G.car, { body, wheels, hat });
      };
      const until = (done, max, each = () => {}) => {
        for (let i = 0; i < max * 60; i++) {
          if (done()) return;
          T.step(i % (G.scene === Drive ? 421 : 91) === 0); each(i);
        }
        throw new Error('Zaman aşımı: ' + [rows.length, Drive.party.event.id, End.phase]);
      };
      const bank = () => {
        const s = JSON.parse(localStorage.getItem('cade-bank') || 'null');
        return s ? s.got.length * 30 + s.stars : 0;
      };
      // Bağımsız bir karede nesnenin gerçekten çizildiğini ve hareket ettiğini karşılaştır.
      const print = (paint, x, y, w, h) => {
        ctx.clearRect(0, 0, 1280, 720); paint();
        const d = ctx.getImageData(x, y, w, h).data;
        let ink = 0, sum = 0;
        for (let i = 0; i < d.length; i += 28) if (d[i + 3] > 170) { ink++; sum += d[i] * 2 + d[i + 1] + d[i + 2] * 3; }
        return ink > 500 ? sum : 0;
      };
      const picture = () => print(() => End.birthday ? End.drawCake(End.t) : End.drawEvent(End.t), 220, 100, 920, 420);
      // Aynı rozetin boş hâlini çıkar. Arka plan, kurdele ve renk farkları resim yerine geçmesin.
      const invitation = () => {
        const { party } = Drive, { event } = party;
        const badge = () => {
          ctx.clearRect(0, 0, 1280, 720); Drive.drawInvite(Drive.t);
          return ctx.getImageData(568, 203, 144, 125).data;
        };
        const full = badge();
        party.event = { ...event, icon() {} };
        const empty = badge();
        party.event = event;
        let pixels = 0, shape = 0;
        for (let k = 0; k < full.length; k += 4) {
          const d = Math.abs(full[k] - empty[k]) + Math.abs(full[k + 1] - empty[k + 1]) + Math.abs(full[k + 2] - empty[k + 2]);
          if (d > 48) { pixels++; shape += k; }
        }
        return pixels > 1000 ? shape : 0;
      };
      let songs = 0, notes = 0;
      const sing = Snd.birthday, note = Snd.birthdayAt;
      Snd.init = () => {}; // gerçek ses aygıtını açmadan klavye ve dokunma dinleyicilerini kullan
      Snd.birthday = function (...a) { songs++; return sing.apply(this, a); };
      Snd.birthdayAt = function (...a) { notes++; return note.apply(this, a); };
      key('Enter'); key('Enter');
      for (const mode of ['izle', 'dokun', 'tus']) {
        for (let i = 0; i < 6; i++) {
          if (G.scene !== Drive) throw new Error('Bayrak yarışa geçmedi');
          const { host, guests, event } = Drive.party, saved = bank(), q = { mode, id: event.id, host };
          songs = notes = 0;
          q.invite = T.said.at(-1)?.line;
          q.friends = guests.length === 4 && new Set([host, ...guests]).size === 5;
          q.files = [event.sayInvite || G.FRIENDS[host].sayBday, event.sayAct, event.sayHint, event.sayAll, event.sayHere, event.sayClose];
          T.said.length = 0;
          for (let n = 0; n < 60; n++) T.step();
          q.card = invitation();
          if (mode === 'dokun') tap(640, 250);
          if (mode === 'tus') key(' ');
          q.skip = mode === 'izle' ? !Drive.inviteSkip : Drive.inviteSkip;
          until(() => G.scene === End && End.phase === 'cake', 180);
          q.arrived = End.event === event && End.host === host && End.guests.length === 4 && End.guests.every(g => guests.includes(g.kind));
          q.n = JSON.parse(localStorage.getItem('cade-party')).n;
          q.lit = End.candles;
          q.before = picture();
          if (mode === 'dokun' && event.id === 'bahce') {
            const benek = End.guests.find(g => g.kind === 'inek');
            benek.look.hat = 1;
            tap(benek.x, benek.y - 44);
            for (let n = 0; n < 18; n++) T.step();
            tap(benek.x + 52, 472); // tacı sulama kabının önüne sıçradı
            q.hat = benek.hop > 80 && End.phase === 'cake';
          }
          const t = End.t;
          key('Enter', true);
          if (mode === 'dokun' && i) {
            // En büyük tekerlekle ördeğin gözü gösteri yüksekliğine ulaşır.
            const { body, wheels } = G.car;
            Object.assign(G.car, { body: 5, wheels: 1, honkT: 0 });
            const eye = carAnchor(G.car, End.carX, PARTY_CAR.y, PARTY_CAR.s, 'eye');
            tap(eye.x, eye.y);
            q.car = G.car.honkT > 0 && End.phase === 'cake';
            Object.assign(G.car, { body, wheels, honkT: 0 });
          }
          q.held = End.phase === 'cake';
          if (mode === 'dokun') {
            if (event.id === 'yelken') tapAboveCar(366, 360); // teknenin sol kenarı
            else tap(i ? End.guideX : 1000, i ? 185 : 390); // gösteren el de hedef
          }
          if (mode === 'tus') key(['Enter', ' ', 'a'][i % 3]);
          if (mode === 'izle') until(() => End.phase !== 'cake', 12);
          q.start = End.phase === 'blow' && !End.candles;
          q.wait = End.t - t;
          if (mode === 'dokun' && event.id === 'piknik') {
            const benek = End.guests.find(g => g.kind === 'inek');
            until(() => End.phase === 'song', 2);
            End.hop(benek); // arkadaşların sırası her yarışta değişebilir
            until(() => End.pt > 0.34, 1);
            tap(benek.x + 55, 477); // sıçrayışın tepesinde Benek’in gözü
            q.jump = Orkestra.who === 'inek' && End.extraAt < 0;
          }
          until(() => End.phase === 'song' && End.pt > 1, 3);
          if (mode === 'izle' && i) {
            // Saati sabit tut. Elden, parıltıdan veya nabızdan bağımsız olarak nesnenin kendisi hareket etmeli.
            const pose = (a, extra = false) => print(() => {
              const stage = Object.create(End);
              stage.actionAt = End.t - a;
              stage.extraAt = extra ? End.t - 0.36 : -1;
              stage.drawEvent(End.t);
            }, 220, 100, 920, 420);
            q.frames = [pose(0), pose(4), pose(4, true)];
          }
          q.mid = picture();
          q.served = End.served;
          const start = End.actionAt;
          if (mode === 'dokun' && i) {
            // Gösterinin önünden geçen balon, geniş dokunma hedefine rağmen yıldız verir.
            const balloon = { x: 1020, y: 330, vy: 80, ph: 0, col: '#ff4747' };
            End.balloons.unshift(balloon);
            q.starsBefore = End.stars;
            tap(balloon.x, balloon.y);
            q.popped = !End.balloons.includes(balloon) && End.actionAt === start && End.extraAt < 0;
          }
          if (mode !== 'izle') {
            for (let n = 0; n < 24; n++) { mode === 'dokun' ? tap(560, 330) : key('Enter'); T.step(n % 5 === 0); }
            q.extra = End.actionAt === start && End.extraAt >= start && !End.again.visible;
          }
          if (mode === 'dokun' && event.id === 'piknik') {
            // Art arda üç dokunuşta araba şişer. Büyüyen ördeğin gözü de kornayı çalar.
            const duck = { body: 5, wheels: 1, hat: 0 };
            for (let k = 0; k < 3; k++) {
              for (let n = 0; n < 7; n++) T.step();
              tapAboveCar(246, 541, duck);
            }
            for (let n = 0; n < 50; n++) T.step();
            tapAboveCar(342, 425, duck);
            q.bigCar = Orkestra.flop?.who === 'araba' && G.car.honkT > 0 && End.extraAt !== End.t;
            until(() => End.t - start >= 4.2, 4);
            tapAboveCar(360, 402, { body: 5, wheels: 1, hat: 1 }); // tacın yanındaki çileğin sol kenarı
            q.berry = End.extraAt === End.t && !G.car.honkT;
          }
          until(() => End.phase === 'cheer', 9);
          if (q.starsBefore !== undefined) q.balloonStar = End.stars === q.starsBefore + 1;
          q.once = End.served && !End.playingEvent && !End.candles && G.scene === End;
          q.tune = Orkestra.tunes().includes('dogum');
          let locked = true, reveal = false, taste = false;
          until(() => End.again.visible, 65, () => {
            if (End.phase === 'tat') taste = true;
            if (End.reveal && !reveal) {
              reveal = true; key('Enter'); tap(700, 200);
              if (G.scene !== End || End.again.visible) locked = false;
            }
          });
          Object.assign(q, { songs, notes, taste, locked, reveal, stars: End.stars, delta: bank() - saved, cream: Story.cake.cream,
            read: T.said.some(l => l.line === event.sayAct), birthday: T.said.some(l => /İyi ki doğdun/.test(l.line)),
            wrong: T.said.filter(l => /parti|doğum günü|pastaya dokun|mumları|iyi ki doğdun/i.test(l.line)).map(l => l.line) });
          for (let n = 0; n < 18; n++) T.step(true);
          if (mode !== 'izle') {
            tap(1000, 375); q.relit = End.candles;
            if (i === 0) tap(1000, 375);
            q.share = End.guests.some(g => g.sliceT === 0);
          }
          q.ok = G.ctxDepth() === 0 && !Story.mods().some(m => m.dead);
          if (mode === 'tus') key('Enter');
          else if (mode === 'dokun') { tap(560, 200); q.garage = G.scene === Garage; tap(770, 650); }
          else tap(700, 200);
          rows.push(q);
        }
      }
      return { rows, next: Drive.party.event.id, driving: G.scene === Drive };
    });
    const { existsSync } = require('node:fs'), { join } = require('node:path');
    const { slug } = await import('./gen-voice.mjs'), known = await voices;
    const missing = [...new Set(r.rows.flatMap(q => q.files))].filter(line => !known(line) || !existsSync(join(__dirname, '..', 'voice', slug(line) + '.mp3')));
    check('davet ve yönergelerin yerel sesleri hazır', !missing.length, missing);
    check('altı ayrı resim ve altı ayrı gösteri', ['card', 'before', 'mid'].every(k => new Set(r.rows.slice(0, 6).map(q => q[k])).size === 6), r.rows.slice(0, 6));
    check('üç turun sonunda yine ilk davetiye', r.driving && r.next === ids[0], r.next);
    for (const [j, q] of r.rows.entries()) {
      const tag = q.mode + ' ' + q.id, b = q.id === 'dogum', idle = q.mode === 'izle';
      check(tag + ' davet ve varış aynı, sıra bir ilerledi', q.id === ids[j % 6] && q.invite === q.files[0] && q.skip && q.arrived && q.friends && q.n === j + 1, q);
      if (q.mode === 'dokun' && !b) check(tag + ' araba kornası gösteriyi başlatmaz', q.car, q.car);
      if (q.mode === 'dokun' && q.id === 'bahce') check('zıplayan arkadaşın tacı gösteriyi başlatmaz', q.hat, q.hat);
      if (q.mode === 'dokun' && q.id === 'piknik') {
        check('zıplayan Benek’in gözüne dokununca Benek ses verir', q.jump, q.jump);
        check('büyüyen ördek arabanın gözünden korna çalar', q.bigCar, q.bigCar);
        check('çileğin kenarı da zıplatır', q.berry, q.berry);
      }
      check(tag + ' resim ve hareket', q.card && q.before && q.mid && q.before !== q.mid, q);
      if (idle && !b) check(tag + ' nesne hareket eder ve ek dokunuşa tepki verir',
        q.frames.every(Boolean) && new Set(q.frames).size === 3, q.frames);
      if (q.mode === 'dokun' && !b) check(tag + ' gösteride balon bir yıldız verir', q.popped && q.balloonStar, q);
      check(tag + ' dokunma, tuş veya kendiliğinden', q.held && q.start && (idle ? q.read && q.wait >= 6 && q.wait < 11.1 : q.wait === 0 && (b || q.extra)), q);
      check(tag + ' yalnız doğum gününde mum ve şarkı', q.lit === b && q.songs === +b && q.birthday === b && (b || (!q.notes && !q.tune && !q.wrong.length)), q);
      check(tag + ' ikram doğru anda, pasta paylaşılır', q.served === b && q.once && q.taste && q.cream && (idle || q.relit === b && q.share), q);
      check(tag + ' ödül ve geçiş', q.ok && q.locked && q.stars === q.delta && (q.stars < 30 || q.reveal) && (q.mode !== 'dokun' || q.garage), q);
    }
  },

  // Eski kayıttan başla. Yarıda dönüş, varış ve ödülün yazılması ayrı ayrı sınanır.
  async etkinlikKayit(page, check, { open }) {
    const resume = async saved => {
      if (saved !== undefined) await page.evaluate(v => localStorage.setItem('cade-party', v), saved);
      await page.reload(); await page.evaluate(HELPERS);
      return page.evaluate(() => {
        const { Drive } = __game; __game.go(Drive);
        return [Drive.party.event.id, Drive.party.host];
      });
    };
    const legacy = await resume('{"n":5,"v":1}');
    check('eski kayıt aynı ev sahibinden sürer', legacy.join() === 'yildiz,inek', legacy);
    const home = await page.evaluate(() => {
      const { Drive, Garage } = __game;
      Drive.key({ key: 'Enter' }); Drive.click(Drive.home); Drive.click(Drive.home);
      return __game.scene === Garage;
    });
    const retry = await resume();
    check('davetiyeyi geçip garaja dönmek sırayı harcamaz', home && retry.join() === legacy.join(), retry);
    await page.evaluate(() => __game.go(__game.End));
    const arrived = await resume();
    check('varıştan hemen sonra yenileme', arrived.join() === 'dogum,ordek', arrived);
    await page.evaluate(() => localStorage.setItem('cade-bank', '{"stars":29,"got":[],"v":1}'));
    await resume();
    const award = await page.evaluate(() => {
      const { Drive, End, Voice, Snd } = __game;
      Snd.muted = true; Voice.say = () => {};
      Drive.stars = 1; __game.go(End);
      let shown = 0;
      for (let i = 0; i < 60 * 50 && !End.again.visible; i++) {
        T.step(i % 30 === 0);
        if (End.reveal) shown++;
      }
      return [shown, End.again.visible, End.banked];
    });
    const after = await resume(), bank = await page.evaluate(() => JSON.parse(localStorage.getItem('cade-bank')));
    check('sessizken de ödül gösterildi, yeni davet ve çıkartma saklandı', award[0] > 120 && award[1] && award[2] === 1 &&
      bank.stars === 0 && bank.got.join() === '0' && after.join() === 'ucurtma,tavuk', [award, after, bank]);
    for (const raw of ['{', '{"n":-1}', '{"n":1.5}', '{"n":"3"}', '{"n":1000000}']) {
      const first = await resume(raw);
      check('bozuk kayıtta başa dön: ' + raw, first.join() === 'dogum,inek', first);
    }
    await resume('{"n":999999,"v":1}');
    await page.evaluate(() => __game.go(__game.End));
    const wrap = await resume();
    check('sayaç sarınca iki sıra da doğru', wrap.join() === 'yelken,inek', wrap);
    await resume('{"n":5,"v":1}');
    const shortcut = await page.evaluate(() => {
      const { End, Story } = __game;
      __game.go(End); __game.party(); // yıldız gecesinden sonraki doğum gününe atla
      return [End.event.id, End.candles, Story.cake.birthday];
    });
    check('bitiş kısayolunda ikram da yeni davete uyar', shortcut.join() === 'dogum,true,true', shortcut);
    const blocked = await open(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('kapalı'); } }); });
    const seq = await blocked.evaluate(() => {
      const { Drive, End, ANIMALS } = __game, cycle = [];
      for (let i = 0; i < 31; i++) {
        __game.go(Drive);
        const { host, event } = Drive.party;
        __game.go(End);
        if (End.event !== event || host !== ANIMALS[i % 5]) throw new Error('Ev sahibi veya etkinlik değişti');
        cycle.push(event.id + '/' + host);
      }
      return cycle;
    });
    check('depolama kapalıyken 30 ayrı eşleşme, sonra başa dönüş', new Set(seq.slice(0, 30)).size === 30 && seq[30] === seq[0], seq);
  },

  // parti: bütün bölümler sırayla, sonunda 🏁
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
  // "Pastayı sen yap!": dilek, kapaklar, kuruluş, dokunuşlar
  async pasta(page, check) {
    const r = await page.evaluate(() => {
      const G = window.__game, { Story, Drive, Cake, Macera, ADV_T, Voice } = G, bad = {}, n = { wish: 0, dome: 0, box: 0, cream: 0 };
      const fail = (m, i) => { (bad[m] = bad[m] || []).push(i); };
      const sx = o => o.x - Drive.dist;
      // dilek sırası: her seviyede, her araba şeridinden
      for (let i = 0; i < 48; i++) {
        const lvl = i % 4, lane = (i >> 2) % 3, id = [i, lvl, lane];
        T.said.length = 0; G.race(6 + i % 5, { start: true, ep: 'A', layout: 1 + i % 2, match: lvl });
        let open = null, lift = 0, reach = 0, k = 0;
        for (; k < 3000 && !reach; k++) {
          if (!open && Drive.lane !== lane) (Drive.lane < lane ? Drive.laneDown : Drive.laneUp).call(Drive);
          const before = Drive.lane; T.step(false);
          const row = Story.rows.B; if (!row || !row.open) continue;
          const w = Cake.wish;
          if (!open) {
            open = { t: k / 60, w }; n.wish++;
            const on = row.trays.filter(o => o.item === w.top);
            if (on.length !== 1) fail('istenen süs tam bir tepside', id); else if (on[0].lane === before) fail('dilek arabanın şeridinde', id);
            if (new Set(row.trays.map(o => o.item)).size !== 3) fail('üç ayrı tepsi', id);
            if (row.trays.some(o => sx(o) < 1220)) fail('tepsi dilekten önce ekranda', id);
            if (row.trays.some(o => o.item === 'kutu')) n.box++;
          }
          if (lvl === 3) {
            if (w && w.open > 0.02 && !w.peek && row.trays.some(o => o.liftT !== undefined)) fail('balon ve tepsi aynı anda', id);
            if (!lift && row.trays.some(o => o.liftT !== undefined)) { lift = k / 60; n.dome++; if (lift - open.t < ADV_T.wishClose - 0.05) fail('balon erken kapandı', id); }
          }
          if (Math.min(...row.trays.map(sx)) < 330) reach = k / 60;
        }
        const q = T.said.find(q => / olsun!$/.test(q.line));
        if (!q) fail('dilek söylenmedi', id);
        if (reach - open.t < ADV_T.wishOpen - 0.1) fail('dilek için az süre', [id, reach - open.t]);
        if (lvl === 3 && reach - lift < ADV_T.wishLeft - 0.1) fail('kapaktan sonra az süre', [id, reach - lift]);
      }
      // seviye: tutturunca artar, üst üste iki kaçırınca azalır; hangi tepsi olursa olsun pasta süslenir
      const levels = [];
      const play = good => {
        G.race(6, { start: true, ep: 'A', layout: 1, theme: 'gunduz' });
        for (let k = 0; k < 4000; k++) {
          T.step(false); const row = Story.rows.B, w = Cake.wish;
          if (w && !w.done) { const o = row.trays.find(q => (q.item === w.top) === good); if (o.lane !== Drive.lane) (o.lane < Drive.lane ? Drive.laneUp : Drive.laneDown).call(Drive); }
          if (w && w.done) { if ((w.done === 'yes') !== good) fail('seçim sonucu', w.done); break; }
        }
        if (!Story.cake.tops.length || !Story.cake.cream) fail('pasta süslenmedi', good);
        if (!Drive.tower.every(q => q.mem[Story.cake.tops[0]])) fail('süs anısı', good);
        levels.push(Macera.match);
      };
      Macera.match = 1; Macera.seen.kacan = 0; [true, true, true, false, false, true, false, true].forEach(play);
      // krema: sözün kendisi sıradan önce biter, seçilen kremanın adı söylenir
      for (let i = 0; i < 24; i++) {
        T.said.length = 0; G.race(1 + i % 3, { start: true, ep: 'A', theme: 'gunduz' });
        let start = 0, reach = 0;
        for (let k = 0; k < 3000 && !reach; k++) {
          T.step(false); if (i % 4 === 0 && k % 9 === 0) Drive.doHonk();
          const row = Story.rows.A; if (!row || !row.open) continue;
          if (!start) { start = performance.now() / 1000; n.cream++; if (Story.cakeAt !== 'hop') fail('pasta zıplamadı', i); }
          if (Math.min(...row.trays.map(sx)) < 330) reach = performance.now() / 1000;
        }
        const q = T.said.find(q => q.line === 'Pastamızı süsleyelim!');
        if (!q || q.t + Voice.est(q.line) > reach) fail('krema sözü', [i, q && q.t - start]);
      }
      // çizilen bir şeye dokunmak direksiyon çevirmez: pasta, dilek balonu, dileyen baş (her 40 pikselde bir)
      const taps = (name, on) => {
        for (const g of Story.targets.filter(q => q.lane === undefined)) for (let x = -80; x <= 80; x += 40) for (let y = -80; y <= 80; y += 40) {
          if (Math.hypot(x, y) > g.r * 0.95) continue;
          const lane = Drive.lane; on[name] = (on[name] || 0) + 1; Drive.click({ x: g.x + x, y: g.y + y }); if (Drive.lane !== lane) fail('dokununca şerit değişti: ' + name, [g.x + x, g.y + y]);
        }
      };
      const on = {};
      G.race(6, { start: true, ep: 'A', layout: 1, theme: 'gunduz', match: 0 });
      for (let k = 0; k < 4000 && !(on.kuruldu && Story.cakeAt === 'hud'); k++) {
        T.step(k % 40 === 0);
        if (Story.cakeAt === 'hop' && Cake.hopT > 1 && !on.acikti) taps('acikti', on);
        if (Story.cakeAt === 'build' && Cake.buildT > 0.6 && !on.kuruldu && Cake.row.id === 'B') { taps('kuruldu', on); }
        if (Cake.wish && !Cake.wish.done && Cake.wish.t > 1 && !on.dilek) taps('dilek', on);
      }
      T.clearKeys();
      return { bad, n, levels, on };
    });
    for (const k in r.bad) check(k, false, r.bad[k].slice(0, 4));
    check('dilek sıraları oynandı', r.n.wish === 48 && r.n.dome === 12 && r.n.cream === 24, r.n);
    check('gizemli kutu bazen çıkar', r.n.box > 0 && r.n.box < 48, r.n);
    check('seviye değişimi', r.levels.join() === '2,3,3,3,2,3,3,3', r.levels);
    check('her vuruşta dokunuldu', r.on.acikti && r.on.kuruldu && r.on.dilek, r.on);
  },

  // partide tadım: altı süs, bıyık, anılar, kristal mumlar, kamera
  async tadim(page, check) {
    const r = await page.evaluate(() => {
      const G = window.__game, { Story, Drive, End, Cake, ADV_T, Macera } = G, bad = {}, seen = {};
      const fail = (m, i) => { (bad[m] = bad[m] || []).push(i); };
      const TOPS = ['cilek', 'biber', 'misir', 'sakiz', 'corap', 'limon'], CREAMS = ['ciko', 'pembe', 'mavi', 'muz', 'gok', 'camur'], hosts = ['koyun', 'inek', 'tavuk', 'domuz', 'ordek'];
      const go = (cake, host) => {
        G.race(6, { start: true, ep: 'A', theme: 'gunduz', host }); T.step(false); const own = Story.cake;
        G.party(4); Story.cake = Object.assign(own, cake); for (const q of Drive.tower) for (const k of cake.tops) q.mem[k] = true;
        G.go(End);
      };
      const until = (f, max = 60) => { for (let k = 0; k < max * 60; k++) { T.step(k % 30 === 0); if (f()) return true; } return false; };
      TOPS.concat('ikili').forEach((top, i) => {
        const tops = top === 'ikili' ? ['sakiz', 'biber'] : [top], host = hosts[i % 5], toy = [null, 'dino', 'train'][i % 3];
        go({ cream: CREAMS[i % 6], tops, toy, crystal: i % 2 === 0, bite: i % 3 === 0, crown: false }, host);
        if (!End.guests.length) fail('misafir yok', top);
        if (i % 2 === 0) {
          // Diğer etkinlikler mumsuz başlar. Kristaller hepsinde ilk hareketle parlamalı.
          if (!until(() => End.phase === 'blow' && !End.candles)) fail('gösteri başlamadı', top);
          let stars = 0;
          for (let k = 0; k < 60; k++) { T.step(false); stars = Math.max(stars, G.P().filter(p => p.kind === 'star').length); }
          if (stars < 12) fail('kristal havai fişek', [top, stars]);
          if (G.P().length > 260) fail('çok parçacık', G.P().length);
        }
        if (!until(() => End.phase === 'tat')) { fail('tadım yok', top); return; }
        let live = 0, kmax = 0;
        until(() => {
          if (End.phase !== 'tat') return true;
          for (const g of End.guests) { const p = Cake.pose(g); if (p && !Object.values(p).every(v => typeof v === 'string' || Number.isFinite(v))) fail('duruş sayı değil', top); if (p) live++; }
          kmax = Math.max(kmax, End.cam ? End.cam.k : 0);
          if (End.cam) { // çerçeve sahnenin dışını göstermez; ev sahibi çekiminde ev sahibi ve oyuncağın tepesi içeride
            const c = End.cam, w = 640 / c.k, h = 360 / c.k;
            if (c.x - w < -1 || c.x + w > 1281 || c.y - h < -1 || c.y + h > 721) fail('kamera sahneden taştı', [top, c]);
            if (Math.abs(End.pt - 3) < 0.02 && (c.x + w < 1262 || toy && c.y - h > 162)) fail('oyuncak ya da ev sahibi kesik', [top, toy, c.y - h]);
          }
          return false;
        });
        if (live < 200) fail('tadan yok', [top, live]); if (kmax < 1.2) fail('kamera yaklaşmadı', kmax);
        if (!End.guests.every(g => g.stache) || !Cake.mate.stache) fail('bıyık', top);
        const adv = End.guests.filter(g => TOPS.includes(g.ico)).length; if (adv > 2 || adv < 1) fail('macera anısı', [top, adv]);
        if (End.cam) fail('kamera kaldı', top);
        if (!until(() => End.phase === 'free', 30)) fail('serbest bölüme geçmedi', top);
        if (!End.guests.every(g => g.stache)) fail('bıyık silindi', top);
        if (toy) { Story.cake.wob = 0; End.click({ x: 1000, y: 200 }); if (!(Story.cake.wob > 0)) fail('oyuncak tepkisiz', top); }
        seen[top] = live;
      });
      // sade pasta: tadım bölümü yok
      go({ cream: null, tops: [] }, 'inek'); const seq = []; until(() => { if (seq[seq.length - 1] !== End.phase) seq.push(End.phase); return End.phase === 'free'; }, 90);
      // ikinci partiden sonra dokununca hızlanır
      const len = n => { go({ cream: 'muz', tops: ['limon'] }, 'inek'); Macera.n = n; until(() => End.phase === 'tat'); let k = 0; while (End.phase === 'tat' && k < 600) { if (k === 40) End.click({ x: 300, y: 300 }); T.step(false); k++; } return k / 60; };
      const slow = len(0), fast = len(5);
      return { bad, seen, plain: seq.includes('tat'), slow, fast, tat: ADV_T.tat };
    });
    for (const k in r.bad) check(k, false, r.bad[k].slice(0, 4));
    check('yedi pasta tadıldı', Object.keys(r.seen).length === 7, r.seen);
    check('kremasız pastada tadım yok', !r.plain, r.plain);
    check('tadımın süresi, hızlı geçiş', Math.abs(r.slow - r.tat) < 0.1 && r.fast < r.tat * 0.6, [r.slow, r.fast]);
  },

  // Pasta Hırsızı Fındık: bütçeler, dört açılış ve hediye şakası, tepkiler, el, sebepler, C'deki dönüşü
  async hirsiz(page, check) {
    const r = await page.evaluate(() => {
      const G = window.__game, { Drive, Story, Raccoon, Macera, ADV_T } = G, out = { runs: [], lane: 0, early: [], react: {}, level: {}, C: [], why: [] };
      // bir A bölümü: hareketleri ve çarpışmaları sayar
      const play = (n, o, chase = 1) => {
        const q = { tag: JSON.stringify(o) + chase, tr: 0, bumps: 0, first: 0, own: 0, bad: 0 }; let b = 0, mode = '', cake = '', d = null;
        const res = T.race(n, Object.assign({ layout: o.opening === 2 ? 3 : 1, chase }, o, { until: () => Story.epDone && Drive.t > 2, each() {
          if (!Story.hold) return;
          if (Raccoon.phase === 'chase' && (Raccoon.mode === 'hop' || Raccoon.mode === 'spring') && mode !== Raccoon.mode && Raccoon.lane === Drive.lane) q.bad++;
          mode = Raccoon.mode; if (Raccoon.bumps > b) { b = Raccoon.bumps; q.first = q.first || Story.holdT; }
          if (d === null && Raccoon.phase === 'caught') d = JSON.stringify([G.car.body, G.car.color, G.car.wheels, G.car.hat]);
          cake += Story.cakeAt[0]; q.own = Raccoon.own;
        } }));
        q.hold = res.hold; q.bumps = b; q.changed = d !== JSON.stringify([G.car.body, G.car.color, G.car.wheels, G.car.hat]); q.cake = cake.replace(/(.)\1+/g, '$1'); q.end = res.cakeAt; q.extra = res.cake; q.lines = res.said.map(s => s.line); q.lv = Macera.chase; q.said = res.said; q.why = Raccoon.why;
        return q;
      };
      for (const who of ['passive', 'active', 'honker', 'gas', 'brake']) {
        for (const opening of [1, 2, 3, 4]) out.runs.push(play(6, { ep: 'A', who, opening }, opening % 3));
        out.runs.push(play(9, { ep: 'A', who, twist: true }, 2), play(1, { ep: 'A', who, layout: 4 }, 0), play(9, { ep: 'A', who, layout: 5, opening: 1 }));
      }
      // tuşa basıp hiç yakalayamayan: zorla tökezletme süreyi tutar
      T.players.away = f => { const x = Raccoon.phase === 'chase' && Raccoon.lane === Drive.lane && Raccoon.mode !== 'trip'; if (f % 20 === 0) (x || f % 40) && (Drive.lane > 0 && Raccoon.lane !== Drive.lane - 1 ? Drive.laneUp() : Drive.laneDown()); };
      for (const lv of [0, 1, 2]) for (let k = 0; k < 4; k++) out.runs.push(play(6, { ep: 'A', who: 'away', opening: 1 }, lv), play(1, { ep: 'A', who: 'away', layout: 4 }, lv));
      // sebepler: üç yarışta üçü de gelir
      Macera.reasons = []; for (let k = 0; k < 4; k++) { const q = play(6, { ep: 'A', opening: 1 }); out.why.push([q.why, !!q.extra.toy, !!q.extra.bite]); }
      // hırsızlıkta korna, direksiyon, dokunuş
      const at = s => () => Story.hold && Story.holdT > s;
      T.race(6, { ep: 'A', layout: 1, opening: 1, until: at(0.9) });
      const L = Drive.lane; for (let i = 0; i < 20; i++) { const q = Story.targets[0]; if (q) Drive.click({ x: q.x, y: q.y }); Drive.doHonk(); for (let k = 0; k < 3; k++) T.step(false); }
      out.react.spoons = Raccoon.items.filter(i => i.kind === 'spoon').length; out.react.lane = Drive.lane === L; Drive.laneUp(); T.step(true); out.react.wave = Raccoon.waveT > 0;
      T.race(6, { ep: 'A', layout: 1, opening: 1, until: () => Raccoon.phase === 'chase' }); Drive.doHonk(); T.step(true); out.react.ears = Raccoon.earsT > 0;
      const dw = Raccoon.dw; for (let i = 0; i < 30; i++) T.step(false); out.react.still = Raccoon.dw === dw;
      Drive.click({ x: 1196, y: 632 }); T.step(true); out.react.cap = Drive.speed <= ADV_T.holdV + 1;
      // C: ağza kaçar; mağaradan sonra pasta .5 sn'de, sebep 3.4 sn içinde
      for (const who of ['passive', 'active', 'honker']) for (const opening of [1, 3, 4]) {
        let t0 = 0, cake = 0, say = 0;
        T.race(6, { ep: 'C', layout: 2, who, opening, each() { if (Story.epDone && !t0) t0 = Drive.t; if (t0 && !cake && Story.cakeAt === 'hud') cake = Drive.t - t0; }, until: () => t0 && Drive.t - t0 > 6 });
        const line = T.said.find(s => s.who === 'findik' && s.race > t0); out.C.push([who, opening, cake, line ? line.race - t0 : 99, Raccoon.phase, Raccoon.on, Story.hold]);
      }
      // balonla bitişe kadar; 🏠 her evrede temiz
      const f = T.race(6, { ep: 'A', layout: 1, draw: 5 }); out.ride = f.finished && Raccoon.phase === 'float';
      out.home = []; for (const ph of ['theft', 'chase', 'caught', 'float']) { T.race(6, { ep: 'A', layout: 1, until: () => Raccoon.phase === ph }); for (let i = 0; i < 12; i++) T.step(true); Drive.click({ x: 1098, y: 44 }); Drive.click({ x: 1098, y: 44 }); for (let i = 0; i < 60; i++) T.step(true); out.home.push(T.clean()); }
      return out;
    });
    const A = await page.evaluate(() => window.__game.ADV_T);
    for (const q of r.runs) {
      const one = q.tag.includes('"layout":4');
      check(q.tag + ': süre', q.hold > 6 && q.hold <= A.hold[one ? 'A1' : 'A'] + 0.1, q.hold);
      check(q.tag + ': çarpışma sayısı', q.bumps === (one ? 2 : 3), q.bumps);
      check(q.tag + ': arabanın şeridine kaçmaz', !q.bad, q.bad);
      check(q.tag + ': araba değişti', q.changed, q.changed);
      check(q.tag + ': pasta gidip geldi', q.end === 'hud' && q.cake === (q.tag.includes('twist') ? 'h' : q.tag.includes('"opening":2') ? q.cake : 'hgh'), q.cake);
      if (q.tag.includes('passive')) check(q.tag + ': yardımdan önce çarpmaz, seviye iner', q.first > A.theft + A.chase.idleHelp[0] - A.chase.helpFirst - 0.1 && !q.own, [q.first, q.own]);
      if (q.tag.includes('active')) check(q.tag + ': çocuk yakalar', q.own >= 1, q.own);
    }
    check('hediye: taç', r.runs.filter(q => q.tag.includes('twist')).every(q => q.extra.crown), 0);
    check('sebepler sırayla: önce adı, sonra 2 (oyuncak) ve 3 (ısırık)', r.why[0][0] === 0 && [2, 3].every(k => r.why.slice(1, 3).some(w => w[0] === k)) && r.why[3][0] > 0 && r.why.every(w => w[1] === (w[0] === 2) && w[2] === (w[0] === 3)), r.why);
    check('hırsızlıkta en çok 3 kaşık, dokunuş direksiyon değil, el sallar', r.react.spoons === A.theftSpoons && r.react.lane && r.react.wave, r.react);
    check('korna: kulaklarını tıkar, şerit değiştirmez; 🚀 hızlandırmaz', r.react.ears && r.react.still && r.react.cap, r.react);
    for (const c of r.C) check('C: pasta 0.5, sebep 3.4 sn içinde, balonla', c[2] > 0.3 && c[2] < 1.4 && c[3] <= A.confess && c[4] === 'float' && c[5] && !c[6], c);
    check('balonla bitişe kadar', r.ride, r.ride);
    check('🏠 her evrede temiz', r.home.every(Boolean), r.home);
  },

  // partide Fındık: masaya konar; saklambaç yalnızca 7. yarıştan sonra, iki partide bir, yıldızları kaybolmaz
  async saklambac(page, check) {
    const r = await page.evaluate(() => {
      const G = window.__game, { End, Story, Raccoon, Macera, Drive } = G, out = {};
      const party = (n, o, f) => { // yarış + parti; f(q) her karede
        T.race(n, Object.assign({ who: 'active' }, o)); let land = null, ph = null;
        for (let i = 0; i < 60 * 12 && G.scene !== End; i++) T.step(false);
        T.said.length = 0; const d = { st: {}, t: 0, over: 0, seek: 0, invite: null };
        for (let i = 0; i < 60 * 70; i++) {
          const q = Raccoon.pty; if (End.phase === 'blow' && ph !== 'blow') { land = q && q.st; End.click({ x: 1000, y: 300 }); } ph = End.phase;
          if (q && q.at >= 0 && !d.seek) d.seek = 1; if (q && !q.over) d.finds = q.finds;
          if (f && f(d, q) === true) break; T.step(i % 90 === 0); d.t += T.dt;
          if (!d.invite && T.said.some(s => s.line.startsWith('Bayrağa'))) d.invite = d.t;
          if (End.phase === 'free' && q && q.over && d.over === 0) d.over = d.t; if (d.over && d.t > d.over + 2 && d.invite) break; if (!f && End.phase === 'free' && d.invite && d.t > 40) break;
        }
        d.land = land; d.said = T.said.map(s => s.line); d.stars = End.stars; return d;
      };
      const tap = (d, q) => { if (q && q.st === 'hide' && q.said && q.t > 1) { const h = { jar: [130, 170], box: [955, 540], bush: [395, 430] }[q.spots[q.at]]; d.k = (d.k || 0) + 1; End.click({ x: h[0], y: h[1] }); } };
      out.guest = party(4, { ep: 'A', layout: 1 }); out.noB = party(4, { ep: 'B', layout: 1 }, d => Raccoon.pty ? true : d.t > 30);
      out.noB.pty = Raccoon.pty;
      out.play = party(7, { ep: 'A', layout: 1 }, tap); out.idle = party(7, { ep: 'A', layout: 1 }); out.even = party(8, { ep: 'A', layout: 1 }, tap);
      out.b = party(9, { ep: 'B', layout: 1 }, tap);
      out.honk = party(7, { ep: 'A', layout: 1 }, (d, q) => { if (q && q.st === 'hide' && q.said && q.t > 1) End.honkCar(); });
      // oyunun ortasında çıkış: bulunan yıldız sayaca geçer
      let total = 0; const quit = party(7, { ep: 'A', layout: 1 }, (d, q) => { tap(d, q); if (q && q.finds === 1 && q.st === 'up') { total = End.stars; d.finds = 1; return true; } });
      End.exit(); out.quit = [quit.finds, End.stars - total, Raccoon.pty.over];
      return out;
    });
    check('A: masaya üflemeden önce konar', r.guest.land === 'table', r.guest);
    check('B: davetsiz (saklambaç yokken) gelmez', !r.noB.pty, r.noB);
    check('saklambaç yalnızca tek yarışlarda', r.play.seek && !r.even.seek && !r.guest.seek && r.b.seek, [r.play.seek, r.even.seek, r.guest.seek, r.b.seek]);
    check('üç kez bulunur, davet sonra', r.play.finds === 3 && r.play.invite > 0, r.play);
    check('hiç dokunulmazsa davet gelir', r.idle.invite > 0 && r.idle.said.filter(s => s.startsWith('Bayrağa')).length === 1, r.idle);
    check('korna da bulur', r.honk.finds >= 2, r.honk);
    check('yarıda çıkınca yıldız kalır', r.quit[0] === 1 && r.quit[1] === 1 && r.quit[2], r.quit);
  },

  // Uyuyan Dev: bütün çeşitler bütçede; çaba hep ödüllenir; araba bulutun tam altında değişir; dokunuşlar şerit değiştirmez
  async magara(page, check, { open }) {
    const p2 = await open(), part = (pg, half) => pg.evaluate(half => {
      const G = window.__game, { Drive, Story, Cave, Macera, End, ADV_T } = G, out = { runs: [], hide: [], effort: [], taps: [], late: [], level: [], party: [], sheet: [], cone: [] };
      const phase = (p, s = 0) => () => Cave.phase === p && Cave.bt >= s;
      const go = (n, ep, force, until, o = {}) => { Cave.force = force; return T.race(n, Object.assign({ ep, layout: ep === 'C' ? 2 : 1, who: 'passive', until }, o)); };
      const V = [{ awake: false, first: false, laugh: false, heykel: false }, { awake: true, first: false, laugh: true, heykel: true }, { awake: true, first: true, laugh: false, heykel: true }, { awake: false, first: true, laugh: true, heykel: false }];
      if (!half) for (const [n, ep, k, who] of [[2, 'B', 0, 'passive'], [2, 'B', 1, 'active'], [2, 'B', 1, 'honker'], [8, 'B', 0, 'passive'], [8, 'B', 1, 'passive'], [8, 'B', 2, 'active'], [8, 'B', 2, 'passive'], [8, 'B', 3, 'honker'], [8, 'C', 0, 'passive'], [8, 'C', 1, 'passive'], [3, 'C', 1, 'active']]) {
        const v = V[k];
        let cover = 0, change = null, dark = 0, body = null; const seen = [];
        const q = go(n, ep, Object.assign({}, v), null, { who, draw: 97, each() {
          if (Cave.phase && seen[seen.length - 1] !== Cave.phase) seen.push(Cave.phase);
          if (Cave.phase === 'out' && Cave.bt < ADV_T.cave.change + 0.3) { G.scene.draw(); if (Cave.puffK >= 1) cover += T.dt; if (change === null && Cave.pop > 0) change = Cave.puffK; }
        } });
        const key = ep === 'C' ? 'C' : n < 6 ? 'B1' : 'B';
        out.runs.push({ tag: [n, ep, k, who].join(' '), hold: q.hold, max: ADV_T.hold[key], change, cover, starts: q.starts, err: q.scrollErr, crystal: q.cake.crystal, seen: seen.join(), still: Story.still, on: Cave.on });
      }
      if (!half) return out;
      { go(8, 'B', { first: false }, phase('eyes2')); Drive.lane = Cave.eye.lane; Drive.doHonk(); while (Cave.phase === 'eyes2') T.step(false); out.soon = [Cave.found[1], Cave.bt]; }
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
        const lines = End.guests.map(g => g.line), adv = End.guests.filter(g => g.pri < 10).length;
        const g = Cave.guests[0]; if (g) End.click({ x: g.x, y: g.y - 30 }); out.party.push([Cave.guests.length, adv, g ? g.hop > 0 : null, lines.includes(ep === 'B' && force.laugh ? 'Dev güldü, uçtuk!' : 'Dev hapşırdı, uçtuk!')]);
        if (!End.birthday && Cave.guests.length === 2) {
          const other = Cave.guests[1];
          Object.assign(G.car, { body: 4, wheels: 1, hat: 6 });
          End.click({ x: 226, y: 388 }); // dondurma külahı
          const clear = !other.hop;
          End.click({ x: other.x, y: other.y - 30 });
          out.cone.push(clear && other.hop > 0);
        }
        // Gösterinin yanındaki arkadaşlar, sonra Çizgiş'in büyük kâğıdının altında kalmamalı.
        for (let i = 0; i < 60 * 90 && G.Doodle.p.show < 1; i++) T.step();
        End.balloons.length = 0;
        End.click(G.Doodle.picAt());
        const sheet = G.Doodle.p.wob > 0 && g && !g.hop;
        if (g) End.click({ x: g.x, y: g.y - 30 });
        out.sheet.push([End.event.id, sheet, g && g.hop > 0]);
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
    check('gözler açılırken çalınan korna da sayılır', r.soon[0] === true, r.soon);
    check('az geç kalan korna da sayılır', r.late.join() === 'false,true', r.late);
    check('devin yüzüne, mağaraya dokunmak şerit değiştirmez, korna çalmaz', r.taps.every(q => q[2] && q[3]), r.taps);
    check('gözlere dokunmak da bulur', r.tapEyes[0] && r.tapEyes[2], r.tapEyes);
    check('heykel: duran Aferin! alır, kıpırdayan resmi çözer', r.heykelfalse.join() === 'true,true,true,0' && r.heykeltrue.join() === 'true,false,false,0', [r.heykelfalse, r.heykeltrue]);
    check('mağara seviyesi: bulan artar, bulamayan azalır', r.level[0] === 0 && r.level[1] === 2, r.level);
    check('parti: iki mağara arkadaşı, en çok iki anı', r.party[0][0] === 2 && r.party.every(q => q[1] === 2 && q[2] !== false && q[3]), r.party);
    check('dondurma külahı ve ikinci mağara arkadaşı ayrı', r.cone.length && r.cone.every(Boolean), r.cone);
    check('gösteriden sonra kâğıt ve mağara arkadaşı ayrı ayrı dokunulabilir',
      r.sheet.some(([id]) => id !== 'dogum') && r.sheet.every(([, paper, pal]) => paper && pal), r.sheet);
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
