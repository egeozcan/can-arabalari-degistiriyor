#!/usr/bin/env node
// Çizgiş denetimi: kâğıt, garaj, yol ve parti. Sahte saat, gerçek dokunuş olayları (PointerEvent).
//   python3 -m http.server 8000      (depo kökünde, açık değilse)
//   node tools/test-cizgis.js              → hepsi
//   node tools/test-cizgis.js avuc yol     → yalnızca bu gruplar
//   BASE=http://127.0.0.1:8000/ node tools/test-cizgis.js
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
  const G = window.__game, { Doodle, Paper, Garage, Drive, Story, Voice } = G, TAU = Math.PI * 2, cv = document.getElementById('game');
  const arc = (cx, cy, rx, ry, a0 = 0, a1 = TAU, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
  const seg = (...q) => q.slice(1).flatMap((b, i) => Array.from({ length: 9 }, (_, k) => [q[i][0] + (b[0] - q[i][0]) * k / 8, q[i][1] + (b[1] - q[i][1]) * k / 8]));
  // çocuk çizimleri, kâğıt pikselinde: [renk, noktalar]
  const DRAW = {
    kedi: [[1, arc(450, 230, 110, 90)], [1, seg([370, 165], [360, 90], [420, 145])], [1, seg([480, 145], [540, 90], [530, 165])], [4, arc(450, 260, 40, 25, 0.2, 2.9)]],
    copadam: [[0, arc(450, 110, 55, 55)], [0, seg([450, 165], [450, 330])], [0, seg([360, 230], [540, 230])], [0, seg([450, 330], [390, 450])], [0, seg([450, 330], [510, 450])]],
    gunes: [[2, arc(450, 260, 80, 80)], ...[0, 1, 2, 3, 4, 5].map(i => [1, seg([450 + Math.cos(i) * 145, 260 + Math.sin(i) * 145], [450 + Math.cos(i) * 190, 260 + Math.sin(i) * 190])])],
    harf: [[3, arc(450, 260, 150, 170, -0.8, -TAU + 0.8)]],
    yilan: [[3, Array.from({ length: 50 }, (_, i) => [100 + i * 14, 260 + Math.sin(i * 0.4) * 90])]],
    noktalar: [[0, [[300, 180]]], [3, [[560, 220]]], [4, [[420, 380]]]],
    // solda karalama, sağda alçakta ev, ortada güneş
    daginik: [[5, arc(180, 150, 90, 50, 0, 20, 60)], [0, seg([600, 480], [600, 380], [680, 310], [760, 380], [760, 480], [600, 480])], [2, arc(450, 90, 30, 30)]],
    direk: [[5, seg([440, 40], [450, 250], [445, 490])]],
    nokta: [[1, [[450, 260]]]],
  };
  const T = window.T = {
    dt: 1 / 60, said: [], DRAW, arc, seg,
    step(draw) { __advance(T.dt * 1000); G.scene.update(T.dt); G.updateP(T.dt); if (draw) G.scene.draw(); },
    run(sec, draw) { for (let i = Math.round(sec * 60); i > 0; i--) T.step(draw && i % draw === 0); },
    until(f, max = 60) { for (let i = 0; i < max * 60; i++) { if (f()) return true; T.step(false); } return false; },
    // gerçek dokunuş: type down | move | up | cancel
    ev(type, id, x, y, o = {}) {
      cv.dispatchEvent(new PointerEvent('pointer' + type, Object.assign({ pointerId: id, clientX: x, clientY: y, pointerType: 'touch', width: 50, height: 50, bubbles: true, cancelable: true }, o)));
    },
    tap(x, y, id = 77) { T.ev('down', id, x, y); T.step(); T.ev('up', id, x, y); },
    key(key, code = 'Key' + key.toUpperCase(), hold) {
      dispatchEvent(new KeyboardEvent('keydown', { key, code })); if (!hold) dispatchEvent(new KeyboardEvent('keyup', { key }));
    },
    // çizgi, sayfa pikselinde noktalar
    line(id, pts) { T.ev('down', id, ...pts[0]); for (const q of pts) { T.ev('move', id, ...q); T.step(); } T.ev('up', id, ...pts[pts.length - 1]); },
    // birkaç parmak aynı anda: { id: i → [x, y] }, n kare (zaten basılı olan yeniden basılmaz)
    together(fs, n) {
      for (const id in fs) if (!Paper.pens.has(+id)) T.ev('down', +id, ...fs[id](0));
      for (let i = 1; i <= n; i++) { for (const id in fs) T.ev('move', +id, ...fs[id](i)); T.step(); }
    },
    paper(col = 4) { Doodle.back = null; G.go(Paper); T.run(0.2); Paper.col = col; },
    // çocuk gibi çiz
    draw(name) { T.paper(); let id = 1; for (const [c, pts] of DRAW[name]) { Paper.col = c; T.line(++id, pts.map(q => [190 + q[0], 34 + q[1]])); T.run(0.05); } T.run(0.6); },
    ok() { T.run(0.5); T.tap(1172, 632, 3); },
    // hazır çizim (kâğıda gitmeden)
    make: (name, e = 0) => ({ e, s: DRAW[name].map(([c, pts]) => [c, ...pts.flatMap(q => [Math.round(q[0]), Math.round(q[1])])]) }),
    put(...names) { names.forEach((n, i) => Doodle.list.push(T.make(n, i))); Doodle.cur = Doodle.own; },
    seek(type) { const o = Drive.objs.find(q => q.type === type && !q.done && q.x > Drive.dist + 260); if (o && !Story.slow && !Story.hold && o.x < Drive.dist + 900) Drive.lane = o.lane; return true; }, // o şeye doğru sürer
    clean() { localStorage.clear(); Doodle.load(); Object.assign(Doodle, { back: null, land: null, introT: 0 }); },
    // yarış; stop(f) true dönünce durur
    race(n, o, stop = () => false, max = 200) {
      Voice.endAt = 0; T.said = []; G.race(n, Object.assign({ start: true }, o));
      for (let f = 0; f < max * 60 && G.scene === Drive && !stop(f); f++) T.step(false);
    },
  };
  Voice.say = function (t, force, who) {
    const now = performance.now();
    if (!force && now - this.last < 900) return;
    this.last = now; this.endAt = now + this.est(t) * 1000; T.said.push({ line: t, who });
  };
  Voice.stop = function () { this.endAt = 0; };
}

const GROUPS = {
  // ---- kâğıt: çizgiler, renkler, ✅
  async kagit(page, check) {
    const r = await page.evaluate(() => {
      const G = __game, { Paper, Doodle } = G, out = {};
      T.paper(); out.first = [Doodle.own, T.said.map(q => q.line + ':' + q.who).join()];
      T.line(1, T.arc(500, 200, 90, 80)); out.now = Paper.d.s.length; T.run(0.6, 6); out.alive = Paper.pop; out.kept = [Doodle.own, Doodle.me === Paper.d];
      T.tap(700, 400); T.run(0.5); out.dot = [Paper.d.s.length, Paper.d.s[1].length, Paper.shape.ropes.length];
      T.ev('down', 8, 800, 300); T.run(1.5); out.hold = [Paper.d.s.length, Paper.pop > 0.8]; T.ev('up', 8, 800, 300); T.run(0.2); out.holdUp = Paper.d.s.length;
      T.ev('down', 4, 300, 480); for (let x = 300; x <= 460; x += 20) T.ev('move', 4, x, 480); T.ev('up', 4, 460, 480); out.fast = [Paper.d.s.length, Paper.d.s[3] && Paper.d.s[3].length > 9]; // iki kare arasında biten çizgi
      T.tap(296 + 6 * 106, 650); out.col = Paper.col;
      // ✅ parmak kalkınca, çizginin hemen ardından değil; sonra garaj
      T.line(2, T.seg([300, 100], [380, 120])); T.tap(1172, 632, 3); out.early = !!Paper.out; T.run(0.6); T.ev('down', 3, 1172, 632); T.step(); out.press = !!Paper.out;
      T.ev('up', 3, 1172, 632); out.out = !!Paper.out; T.run(1.3, 4); out.garage = G.scene === G.Garage; out.said = T.said.some(q => q.line === 'Canlandım!' && q.who === 'cizgis');
      out.next = Doodle.eye !== Doodle.me.e;
      // başparmak kenarda dururken ✅
      T.paper(); T.ev('down', 8, 1000, 400); T.run(1.5); T.tap(1172, 632, 3); T.run(1.4); out.thumb = G.scene === G.Garage; T.ev('up', 8, 1000, 400);
      // boş kâğıtta ✅: garaj, yeni Çizgiş yok
      const n = Doodle.own; T.paper(); T.ok(); T.step(); out.empty = [G.scene === G.Garage, Doodle.own === n];
      // bir dakika hiç kalkmadan karalama: kalem hiç durmaz. Dolan kâğıtta Çizgiş zıplayıp ✅'yi gösterir
      T.paper(); let ink = 0, stop = 0; T.ev('down', 1, 400, 200); for (let i = 0; i < 3600; i++) { T.ev('move', 1, 640 + Math.sin(i * 0.31) * 300, 290 + Math.cos(i * 0.23) * 180); T.step(); const n = Paper.d.s.reduce((a, q) => a + q.length, 0); stop = n > ink ? 0 : stop + 1; ink = n; if (stop > 30) break; } const joined = Paper.d.s.slice(1).every((q, i) => { const p = Paper.d.s[i]; return q[1] === p[p.length - 2] && q[2] === p[p.length - 1]; }); T.ev('up', 1, 640, 290); T.run(0.5); out.endless = [stop < 30, joined, Paper.pop > 0.8, Doodle.me === Paper.d];
      T.paper(); for (let i = 0; i < 300 && Paper.d.s.length < 281; i++) T.tap(220 + (i * 37) % 700, 60 + (i * 91) % 440, 5); T.run(2); Paper.ok.press = 0; T.tap(640, 300, 5); T.run(0.1); out.fullPage = [Paper.d.s.length, Paper.hop > 0, Paper.ok.press > 0]; const m = Doodle.own; T.ok(); T.run(1.5); Doodle.load(); out.fullPage.push(Doodle.own === m);
      // pencere değişirse çizgi yarım kalmaz
      T.paper(); T.ev('down', 1, 400, 200); for (let i = 0; i < 9; i++) { T.ev('move', 1, 400 + i * 20, 200); T.step(); } dispatchEvent(new Event('blur')); T.run(0.6); out.blur = [Paper.pens.size, Paper.pop > 0.8];
      return out;
    });
    check('kâğıda girmek kaydetmez, "Bana bir gövde çiz!"', r.first[0] === 0 && r.first[1] === 'Bana bir gövde çiz!:cizgis', r.first);
    check('çizgi canlanır ve kaydolur', r.now === 1 && r.alive > 0.8 && r.kept.join() === '1,true', r);
    check('kısa dokunuş nokta olur, ipe bağlanır', r.dot.join() === '2,3,1', r.dot);
    check('basılı tutulan nokta da canlanır, bir kez', r.hold.join() === '3,true' && r.holdUp === 3, [r.hold, r.holdUp]);
    check('iki kare arasında biten çizgi kaybolmaz', r.fast.join() === '4,true', r.fast);
    check('kalem kutusu rengi seçer', r.col === 6, r.col);
    check('✅ parmak kalkınca, çizginin hemen ardından değil', !r.early && !r.press && r.out && r.garage && r.said, r);
    check('sıradaki gözler hazır', r.next, r.next);
    check('duran başparmak ✅’yi engellemez', r.thumb, r.thumb);
    check('boş kâğıtta ✅ garaja döner, bir şey eklemez', r.empty.every(Boolean), r.empty);
    check('uzun karalamada kalem hiç durmaz', r.endless.every(Boolean), r.endless);
    check('dolan kâğıtta Çizgiş ✅’yi gösterir, çizim yaşar', r.fullPage.join() === '281,true,true,true', r.fullPage);
    check('pencere değişince çizgi biter ve canlanır', r.blur.join() === '0,true', r.blur);
  },

  // ---- avuç, iki el, iki çocuk
  async avuc(page, check) {
    const r = await page.evaluate(() => {
      const { Paper } = __game, out = { along: [], kids: {} };
      const ring = (cx, cy, rad, n = 60) => i => [cx + Math.sin(i / n * Math.PI * 2) * rad, cy - Math.cos(i / n * Math.PI * 2) * rad];
      const count = () => Paper.d.s.length, lift = (...ids) => { for (const id of ids) { T.ev('up', id, 0, 0); T.run(0.3); } return count(); };
      // avuç önce, parmak sonra; avuç titrer
      T.paper(); T.together({ 9: i => [700 + (i % 3) * 5, 480], 1: ring(500, 200, 90) }, 50); T.ev('up', 1, 500, 200); T.run(0.5); out.still = [count(), Paper.pop > 0.8, lift(9)];
      // parmak önce, avuç sonra gelir, 36 px kayar
      T.paper(); T.ev('down', 1, 500, 200); for (let i = 0; i < 20; i++) { T.ev('move', 1, 500 + i * 8, 200); T.step(); }
      T.together({ 9: i => [760 + i * 0.6, 470 + i * 0.3], 1: i => [660 + 40 * Math.sin(i / 5), 200 + i * 3] }, 60); out.slide = [count(), lift(1), lift(9)];
      // çizen elle birlikte kayan avuç: büyük çember, avuç yolun bir kısmını (ya da hepsini) izler. Hangisi önce değerse değsin
      for (const k of [0.1, 0.2, 0.35, 0.6, 1]) for (const palmFirst of [true, false]) for (const n of [40, 80, 300]) {
        const pen = ring(560, 230, 130, n), palm = i => { const [x, y] = pen(i); return [700 + (x - 560) * k, 440 + (y - 100) * k * 0.9]; };
        T.paper(); if (palmFirst) T.ev('down', 9, ...palm(0)); T.together({ 1: pen }, 0); if (!palmFirst) { T.step(); T.ev('down', 9, ...palm(0)); }
        for (let i = 1; i <= n; i++) { T.ev('move', 1, ...pen(i)); T.ev('move', 9, ...palm(i)); T.step(); if (i === n >> 1) T.run(0.3); } // yarıda durup düşünür
        const id = [...Paper.pens].find(q => q[1].s); T.ev('up', 1, ...pen(n)); T.run(0.5); const a = count(); out.along.push([k, palmFirst, n, a, lift(9), id && id[0]]);
      }
      // çok geniş dokunuş: çizerken gelirse avuçtur
      T.paper(); T.ev('down', 1, 400, 200); T.ev('down', 9, 700, 450, { width: 180, height: 120 });
      for (let i = 1; i < 60; i++) { T.ev('move', 1, 400 + i * 4, 200); T.ev('move', 9, 700 - i * 2, 450 + i, { width: 180, height: 120 }); T.step(); } out.wide = [count(), lift(1), lift(9)];
      // iki çocuk: yan yana büyük çember ve küçücük çember; ters yönler; aynı anda aynı yöne yan yana iki çizgi
      const two = (a, b, n) => { T.paper(); T.together({ 1: a, 2: b }, n); T.ev('up', 1, ...a(n)); T.run(0.1); const c = count(); T.ev('up', 2, ...b(n)); T.run(0.6); return [c, count(), Paper.pop > 0.8, Paper.d.s.map(s => s.length > 12)]; };
      out.kids.small = two(ring(450, 250, 140, 90), i => { const a = i / 40 * 6.28; return [850 + Math.cos(a) * 20, 200 + Math.sin(a) * 20]; }, 90);
      out.kids.against = two(i => [300 + i * 4, 200 + i * 5], i => [900 - i * 4, 200 + i * 5], 40);
      out.kids.beside = two(i => [300 + i * 5, 200], i => [300 + i * 5, 215], 40);
      // yavaş çizen küçük; önce ayrı ayrı, sonra bir süre aynı yöne çizenler
      out.kids.slow = two(ring(450, 250, 140, 90), i => [850 + i * 1.6, 200 + Math.sin(i / 9) * 14], 90);
      out.kids.meet = two(i => [300 + i * 5, i < 60 ? 200 + Math.sin(i / 4) * 60 : 200], i => (i < 60 ? [900 - i * 3, 400 + Math.cos(i / 5) * 50] : [720 + (i - 60) * 3, 420]), 110);
      // ikinci çocuğun çizgisi başından eksiksizdir
      out.kids.start = (() => { T.paper(); T.ev('down', 1, 300, 150); for (let i = 0; i < 30; i++) { T.ev('move', 1, 300 + i * 6, 150 + Math.sin(i / 3) * 60); T.step(); } T.together({ 2: i => [900, 200 + i * 8] }, 30); const s = Paper.d.s[1]; lift(1, 2); return s && [s[1], s[2]]; })();
      // ✅ çizerken ve avuç altındayken sayılmaz
      T.paper(); T.ev('down', 1, 500, 200); for (let i = 0; i < 20; i++) { T.ev('move', 1, 500 + i * 8, 200); T.step(); } T.tap(1125, 600, 9); T.run(0.2); out.okBusy = !Paper.out && __game.scene === Paper; T.ev('up', 1, 660, 200);
      // kalem kutusuna dayanan avuç rengi değiştirmez
      T.paper(); T.ev('down', 9, 614, 640); T.line(1, T.seg([560, 480], [660, 360])); T.ev('up', 9, 614, 640); out.tray = [Paper.d.s[0][0], Paper.col];
      // Apple Pencil çizerken parmak ve el iz bırakmaz; iPad iptal ederse iz silinir
      T.paper(); T.ev('down', 1, 400, 200, { pointerType: 'pen' }); T.ev('down', 9, 700, 400); for (let i = 0; i < 30; i++) { T.ev('move', 1, 400 + i * 6, 200, { pointerType: 'pen' }); T.ev('move', 9, 700 - i * 6, 400); T.step(); } T.ev('up', 1, 580, 200); out.pencil = count();
      T.paper(); T.ev('down', 9, 700, 400); T.run(0.4); T.ev('cancel', 9, 700, 400); out.cancel = count();
      return out;
    });
    check('avuç önce, parmak sonra: tek çizgi, avuç dururken canlanır', r.still.join() === '1,true,1', r.still);
    check('avuç sonra gelir, biraz kayar: iz yok', r.slide.join() === '1,1,1', r.slide);
    for (const [k, first, n, a, b, id] of r.along) check(`avuç elle birlikte %${k * 100} kayar${first ? ', önce değer' : ''} (${n} kare): tek çizgi, parmağınki`, a === 1 && b === 1 && id === 1, [a, b, id]);
    check('geniş dokunuş avuçtur', r.wide.join() === '1,1,1', r.wide);
    for (const k of ['small', 'against', 'beside', 'slow', 'meet']) check('iki çocuk: ' + k, r.kids[k][0] === 2 && r.kids[k][1] === 2 && r.kids[k][2] && r.kids[k][3].every(Boolean), r.kids[k]);
    check('ikinci çocuğun çizgisi başından başlar', r.kids.start && r.kids.start[0] === 710 && r.kids.start[1] <= 180, r.kids.start);
    check('✅ biri çizerken basılmaz', r.okBusy, r.okBusy);
    check('kutuya dayanan avuç rengi değiştirmez', r.tray.join() === '4,4', r.tray);
    check('Apple Pencil çizerken el iz bırakmaz', r.pencil === 1, r.pencil);
    check('iPad’in iptal ettiği avuç silinir', r.cancel === 0, r.cancel);
  },

  // ---- duran, iptal edilen, yarım kalan parmaklar: boş çizim listeye girmez, çizilen kaybolmaz, hiçbir şey kilitlenmez
  async duran(page, check) {
    const r = await page.evaluate(() => {
      const G = __game, { Paper, Doodle, Garage, czBody, czShape } = G, out = {}, saved = () => { const q = JSON.parse(localStorage.getItem('cade-cizgis') || '{}').list; return q ? q.length : 0; };
      const pen = { pointerType: 'pen' }, stroke = (id, n = 20, o) => { T.ev('down', id, 400, 200, o); for (let i = 1; i <= n; i++) { T.ev('move', id, 400 + i * 12, 200 + 60 * Math.sin(i / 3), o); T.step(); } };
      // her kareyi çizer: kâğıt bir kez bile hata vermemeli, açık save kalmamalı
      const frames = n => { let bad = 0; for (let i = 0; i < n && G.scene === Paper; i++) { T.step(); try { G.scene.draw(); } catch (e) { bad++; } } return [bad, G.ctxDepth()]; };
      // boş kâğıtta canlanan avuç iptal edilir: çizim listeden çıkar, eski binici geri gelir, garaj ve yarış sürer
      T.clean(); T.paper(); T.ev('down', 9, 600, 300); T.run(1.6, 6); const was = Doodle.own; T.ev('cancel', 9, 600, 300); out.empty = [was, Doodle.own, Doodle.cur, saved(), Paper.pop < 2];
      T.ok(); T.run(1, 3); out.emptyGarage = [G.scene === Garage, Doodle.dead];
      T.clean(); T.put('kedi', 'yilan', 'direk'); Doodle.cur = 1; Doodle.save(); const fav = Doodle.me; T.paper(); T.ev('down', 9, 600, 300); T.run(1.6); T.ev('cancel', 9, 600, 300); out.fav = [Doodle.own, Doodle.me === fav, saved()];
      T.race(2, { layout: 1 }, () => G.Drive.dist > 300); T.step(true); out.favRace = [Doodle.on, Doodle.dead];
      // çizime eklenen avuç izi iptal edilir: bedenden ve kayıttan da silinir
      T.clean(); T.draw('kedi'); const w = czBody(Paper.d).w; T.ev('down', 9, 1000, 480); T.run(1.6); const w2 = czBody(Paper.d).w; T.ev('cancel', 9, 1000, 480); out.stain = [w2 !== w, czBody(Paper.d).w === w, JSON.parse(localStorage.getItem('cade-cizgis')).list[0].s.length];
      // eksik kayıtlar çizimi durdurmaz
      out.odd = [[], [[4]], [[4], [2, 300, 200, 400, 260]]].map(q => { try { const d = { e: 1, s: q }, b = czBody(d); return isFinite(b.w + b.h + b.eye.x + b.legs[0].x) && isFinite(czShape(d).eye.x); } catch (e) { return String(e); } });
      Doodle.back = { d: { e: 1, s: [] }, t: 5 }; try { G.go(Paper); T.run(0.2, 2); out.oddPaper = true; } catch (e) { out.oddPaper = String(e); }
      T.clean(); Doodle.keep({ e: 0, s: [] }); Doodle.keep({ e: 0, s: [[3]] }); out.never = [Doodle.own, saved()];
      // ✅, bir parmak kâğıtta dururken: canlanmadan önce de, iki elde de, Enter ile de
      out.tick = [0.3, 0.6, 1.1, 3].map(t => { T.clean(); T.paper(); T.ev('down', 8, 500, 300); if (t === 3) T.ev('down', 9, 800, 300); T.run(t, 6); if (t === 0.6) T.key('Enter', 'Enter'); else T.tap(1172, 632, 3); const on = !!Paper.out, f = frames(90); T.ev('cancel', 8, 500, 300); T.ev('up', 9, 800, 300); return [on, ...f, G.scene === Garage, Doodle.own, Doodle.dead].join(); });
      T.clean(); T.paper(); T.ev('down', 8, 600, 300); T.run(1.6); T.tap(1172, 632, 3); T.run(0.3); T.ev('cancel', 8, 600, 300); frames(100); out.leap = [G.scene === Garage, Doodle.own, Doodle.dead]; T.key('9', 'Digit9'); T.run(0.3, 3); out.leap.push(G.scene === Paper);
      // pencere değişir, iPad çizgiyi böler: çizilen kaydolur, sayfa çevrilince de yaşar
      T.clean(); T.paper(); stroke(1); dispatchEvent(new Event('blur')); T.run(0.6); const d = Paper.d; out.blur = [Paper.pop > 0.8, Doodle.own, saved()]; T.tap(1060, 60, 4); T.run(0.5); T.line(5, T.seg([500, 300], [640, 340])); T.run(0.6); out.blur.push(Doodle.list.includes(d), Doodle.own);
      T.clean(); T.paper(); stroke(1); T.ev('cancel', 1, 640, 200); T.run(0.3); out.cut = [Doodle.own, saved()];
      T.clean(); T.paper(); T.key('a'); T.key('g'); dispatchEvent(new Event('blur')); out.keys = [Doodle.own, saved()];
      // çizip basılı kalan parmak: çizgisi canlanır, kaydolur; ✅, köşe ve kalemler çalışır; sonraki çizgi onu silmez, kendisi de sürdürür
      T.clean(); T.paper(); stroke(1); T.run(2); out.rest = [Paper.pop > 0.8, Doodle.own]; T.tap(296, 650, 5); out.rest.push(Paper.col); T.line(5, T.seg([500, 420], [700, 440])); T.run(0.5); out.rest.push(Paper.d.s.length);
      const n = Paper.d.s[0].length; for (let i = 1; i < 12; i++) { T.ev('move', 1, 640 + i * 10, 200); T.step(); } T.ev('up', 1, 750, 200); T.run(0.5); const last = Paper.d.s[2] || []; out.go = [Paper.d.s.length, Paper.d.s[0].length === n, last[1] < 640 - 190 + 16, last[last.length - 2] > 540];
      T.clean(); T.paper(); stroke(1); T.run(2); const d2 = Paper.d; T.tap(1060, 60, 4); T.run(0.2); out.restEar = Paper.d !== d2 && Doodle.list.includes(d2); T.clean(); T.paper(); stroke(1); T.run(2); T.tap(1172, 632, 3); out.restOk = !!Paper.out;
      T.clean(); T.paper(); T.ev('down', 1, 1060, 60); for (let i = 1; i < 15; i++) { T.ev('move', 1, 1060 - i * 10, 60 + i * 5); T.step(); } T.run(2); const d3 = Paper.d; T.ev('up', 1, 920, 130); T.run(0.2); out.earRest = Paper.d === d3; // köşeden başlayıp duran çizgi sayfayı çevirmez
      // biraz kayıp duran avuç: sonra başlayan çizgi onu siler
      T.clean(); T.paper(); T.ev('down', 9, 700, 480); for (let i = 1; i < 4; i++) { T.ev('move', 9, 700 + i * 13, 480); T.step(); } T.run(2.5); T.line(1, T.seg([400, 150], [600, 200])); T.run(0.4); out.palm = [Paper.d.s.length, Paper.d.s[0][1] < 300];
      // Apple Pencil kalkınca, biraz sonra parmak yine çizer, köşe çalışır; hemen ardından gelen el iz bırakmaz
      T.clean(); T.paper(); stroke(1, 20, pen); T.run(3); T.ev('down', 9, 700, 480); T.run(0.1); out.pen = [Paper.pens.size]; T.ev('up', 9, 700, 480); T.ev('up', 1, 640, 200, pen); T.run(1); T.tap(700, 480, 9); out.pen.push(Paper.d.s.length); T.run(2.5); T.line(5, T.seg([500, 420], [640, 440])); T.run(0.5); out.pen.push(Paper.d.s.length); const d4 = Paper.d; T.tap(1060, 60, 4); T.run(0.1); out.pen.push(Paper.d !== d4);
      return out;
    });
    check('iptal edilen tek avuç: çizim listeden çıkar, garaj sürer', r.empty.join() === '1,0,0,0,true' && r.emptyGarage.join() === 'true,false', [r.empty, r.emptyGarage]);
    check('iptal edilen avuçtan sonra eski binici geri gelir', r.fav.join() === '3,true,3' && r.favRace.join() === 'true,false', [r.fav, r.favRace]);
    check('çizime eklenen avuç izi iptal edilince bedenden ve kayıttan silinir', r.stain.join() === 'true,true,4', r.stain);
    check('boş ya da noktasız çizim oyunu durdurmaz, listeye girmez', r.odd.every(q => q === true) && r.oddPaper === true && r.never.join() === '0,0', [r.odd, r.oddPaper, r.never]);
    check('parmak kâğıtta dururken ✅: hatasız atlar, garaja gelir', r.tick.every(q => q === 'true,0,0,true,1,false'), r.tick);
    check('atlarken iptal edilen parmak çizimi bozmaz', r.leap.join() === 'true,1,false,true', r.leap);
    check('pencere değişince çizilen kaydolur, sayfa çevrilince yaşar', r.blur.join() === 'true,1,1,true,2', r.blur);
    check('iPad çizgiyi keserse çizilen kaydolur; yazarken de', r.cut.join() === '1,1' && r.keys.join() === '1,1', [r.cut, r.keys]);
    check('çizip basılı kalan parmak: canlanır, kalemler çalışır, çizgisi silinmez', r.rest.join() === 'true,1,0,2', r.rest);
    check('basılı kalan parmak kaldığı yerden sürdürür', r.go.join() === '3,true,true,true', r.go);
    check('basılı kalan parmak köşeyi ve ✅’yi engellemez, köşeden başlayan sayfayı çevirmez', r.restEar && r.restOk && r.earRest, [r.restEar, r.restOk, r.earRest]);
    check('biraz kayıp duran avucun izi, çizgi başlayınca silinir', r.palm.join() === '1,true', r.palm);
    check('Apple Pencil bırakılınca parmak yine çizer', r.pen.join() === '1,1,2,true', r.pen);
  },

  // ---- kıvrık köşe: yeni sayfa, geri dönüş, kaçan Çizgiş; 12 sn boş kâğıt
  async sayfa(page, check) {
    const r = await page.evaluate(() => {
      const { Paper, Doodle } = __game, out = {}, ear = () => { T.tap(1060, 60, 4); T.run(0.1, 3); };
      T.paper(); const e0 = Paper.d.e; ear(); out.blank = [Paper.d.e !== e0, Doodle.own]; T.run(0.5);
      T.draw('kedi'); const d = Paper.d; ear(); out.fresh = [Paper.d !== d, Paper.d.s.length, Paper.d.e !== d.e, !!Paper.run, Doodle.list.includes(d)];
      T.run(3, 10); ear(); T.run(0.6); out.back = [Paper.d === d, Paper.pop > 0.8, Doodle.own]; // boşken geri
      T.line(5, T.seg([800, 300], [900, 300])); T.run(0.5); out.more = [d.s.length, Doodle.own]; // devam et
      ear(); T.line(5, T.seg([500, 300], [640, 340])); T.run(0.6); const d2 = Paper.d; ear(); T.run(0.1); out.fwd = [d2 !== d, Paper.d !== d2, Paper.d.s.length, Doodle.own]; // yeni sayfaya çizdi: köşe yine yeni sayfa
      T.run(1); const q = Paper.runAt(); T.tap(q.x, q.y - 60, 6); T.run(0.5); out.chase = [Paper.d === d2, Paper.pop > 0.8]; // kaçana dokun
      ear(); T.line(5, T.seg([500, 300], [640, 340])); T.run(0.3); const d3 = Paper.d; const q2 = Paper.runAt(); T.tap(q2.x, q2.y - 60, 6); out.busyRun = Paper.d === d3; // çizmeye başladıysa kaçan geri gelmez
      T.line(6, Array.from({ length: 12 }, (_, i) => [1040 - i * 20, 80 + i * 10])); out.corner = Paper.d.s.length; // köşeden başlayan çizgi, çizgidir
      // çizerken köşe çalışmaz
      T.ev('down', 1, 400, 200); for (let i = 0; i < 9; i++) { T.ev('move', 1, 400 + i * 20, 200); T.step(); } T.tap(1060, 60, 4); out.busy = Paper.d === d3; T.ev('up', 1, 560, 200);
      // 12 sn boş: kalem patatesi kendisi çizer, kaydedilmez
      T.clean(); T.paper(); T.run(11, 20); const n0 = Paper.d.s.length; T.run(5, 10); out.idle = [n0, Paper.d.s.length, Paper.pop > 0.8, Doodle.own]; T.line(1, T.seg([700, 300], [780, 300])); T.run(0.4); out.mine = Doodle.own;
      T.clean(); T.paper(); T.run(12.8); T.line(1, T.seg([700, 300], [780, 300])); T.run(0.5); out.cut = [Paper.d.s.length, Paper.pop > 0.8, Doodle.own]; // çocuk kalemi böler
      T.clean(); T.paper(); T.run(16); ear(); T.run(0.3); out.idleTurn = [Paper.d.s.length, Doodle.own];
      // kalem başlar başlamaz (ilk karelerde) dokunan çocuğun çizimi, oyun yeniden açılınca da yaşar
      out.early = [0, 1, 2, 3].map(n => { T.clean(); T.paper(); T.until(() => !!Paper.auto, 20); T.run(n / 60); T.line(1, T.seg([700, 300], [780, 300])); T.run(0.6); T.ok(); T.run(2); Doodle.load(); return Doodle.own; });
      // köşeden hemen sonra kaleme uzanan çocuk kalemi alır, kaçan geri gelmez
      out.reach = []; for (const k of ['kedi', 'yilan', 'daginik']) for (const w of [0.65, 1, 1.4, 1.8, 2.2]) for (let i = 0; i < 7; i++) { T.clean(); T.draw(k); T.run(0.2); const d = Paper.d; T.tap(1060, 60, 4); T.run(w); Paper.col = (i + 1) % 7; T.tap(296 + i * 106, 650, 5); if (Paper.d === d || Paper.col !== i) out.reach.push([k, w, i]); }
      T.clean(); T.draw('kedi'); T.tap(1060, 60, 4); T.run(1.6); const r1 = Paper.runAt(); out.runner = [r1.x > 40, r1.x < 190];
      return out;
    });
    check('boş sayfada köşe yalnız gözleri değiştirir', r.blank.join() === 'true,0', r.blank);
    check('köşe: yeni sayfa, yeni gözler, eskisi kaçar ama yaşar', r.fresh.join() === 'true,0,true,true,true', r.fresh);
    check('sayfa boşken köşe geri döner, aynı çizime devam edilir', r.back.join() === 'true,true,1' && r.more.join() === '5,1', [r.back, r.more]);
    check('yeni sayfaya çizince köşe yine yeni sayfadır', r.fwd.join() === 'true,true,0,2', r.fwd);
    check('kaçana dokununca geri gelir', r.chase.join() === 'true,true', r.chase);
    check('yeni çizim başladıysa kaçan onu bozmaz', r.busyRun, r.busyRun);
    check('köşeden başlayan çizgi, çizgidir; çizerken köşe çalışmaz', r.corner === 2 && r.busy, [r.corner, r.busy]);
    check('12 sn boş: kalem çizer, kaydedilmez; çocuk eklerse onundur', r.idle.join() === '0,1,true,0' && r.mine === 1, [r.idle, r.mine]);
    check('çocuk kalemi bölerse ikisi birlikte canlanır', r.cut.join() === '2,true,1', r.cut);
    check('kalem başlarken dokunan çocuğun çizimi kaybolmaz', r.early.join() === '1,1,1,1', r.early);
    check('köşeden sonra kaleme uzanınca kalem gelir, kaçan değil', !r.reach.length && r.runner.every(Boolean), [r.reach.slice(0, 5), r.runner]);
    check('kalemin çizdiği, sayfa çevrilince listeye girmez', r.idleTurn.join() === '0,0', r.idleTurn);
  },

  // ---- yalnız klavye
  async klavye(page, check) {
    const r = await page.evaluate(() => {
      const G = __game, { Paper, Doodle } = G, out = {}, up = k => dispatchEvent(new KeyboardEvent('keyup', { key: k }));
      G.touch(false); G.go(G.Garage); T.run(0.3, 3); T.key('9', 'Digit9'); T.run(0.2); out.open = G.scene === Paper;
      for (const k of 'qwerfv') { T.key(k); T.run(0.15); } T.run(0.9, 5); out.word = [Paper.d.s.length, Paper.pop > 0.8];
      T.key('3', 'Digit3'); T.key('ArrowRight', 'ArrowRight', true); T.run(0.4); T.key('ArrowDown', 'ArrowDown', true); T.run(0.4, 4); up('ArrowRight'); T.run(0.3); up('ArrowDown'); T.run(0.9); out.arrows = [Paper.d.s.length, Paper.d.s[1] && Paper.d.s[1][0]];
      const d = Paper.d; T.key('Backspace', 'Backspace'); T.run(0.3); const blank = Paper.d.s.length; T.key('Backspace', 'Backspace'); T.run(0.3); out.back = [blank, Paper.d === d];
      T.key('p'); T.key('Backspace', 'Backspace'); out.kept = Doodle.list.includes(d) && d.s.length; T.key('Backspace', 'Backspace'); // yazarken sayfa çevirmek harfi kaybetmez
      T.key('Enter', 'Enter'); T.run(1.5); out.garage = G.scene === G.Garage; T.key('Enter', 'Enter'); T.run(0.2); out.race = G.scene === G.Drive; return out;
    });
    check('9 kâğıdı açar, harfler tek çizgi olur, canlanır', r.open && r.word.join() === '1,true', r);
    check('oklar kalemi yürütür, 3 rengi seçer', r.arrows.join() === '2,2', r.arrows);
    check('geri tuşu sayfayı çevirir, bir daha basınca geri gelir', r.back.join() === '0,true' && r.kept === 3, [r.back, r.kept]);
    check('Enter garaj, Enter yarış', r.garage && r.race, r);
  },

  // ---- çizimin biçimi: göz, ip, kol, bacak, yürüyüş, renk
  async bicim(page, check) {
    const r = await page.evaluate(() => {
      const { czBody, czShape, Doodle, Paper } = __game, out = { names: {}, bad: 0, feet: 0 }, dist = (s, q) => Math.min(...s.flatMap(l => Array.from({ length: (l.length - 1) / 2 }, (_, i) => {
        const a = [l[1 + i * 2], l[2 + i * 2]], b = [l[3 + i * 2] === undefined ? a[0] : l[3 + i * 2], l[4 + i * 2] === undefined ? a[1] : l[4 + i * 2]], dx = b[0] - a[0], dy = b[1] - a[1];
        const u = Math.max(0, Math.min(1, ((q.x - a[0]) * dx + (q.y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * u - q.x, a[1] + dy * u - q.y);
      })));
      for (const k in T.DRAW) {
        const d = T.make(k), s = czShape(d), b = czBody(d), xs = b.legs.map(q => q.x).sort((a, c) => a - c);
        out.names[k] = { gait: s.gait, legs: s.legs.length, ropes: s.ropes.length, fill: !!s.fill, size: [Math.round(b.w), Math.round(b.h)], ride: Doodle.size(b) * b.w, gap: Math.min(99, ...xs.slice(1).map((x, i) => x - xs[i])) };
      }
      for (let k = 0; k < 250; k++) { // rastgele karalamalar
        const s = Array.from({ length: 1 + k % 6 }, (_, j) => { const q = [j % 7]; let x = Math.random() * 850 + 25, y = Math.random() * 470 + 25; for (let i = Math.random() * 40; i >= 0; i--) { q.push(Math.round(x), Math.round(y)); x = Math.min(876, Math.max(24, x + Math.random() * 120 - 60)); y = Math.min(496, Math.max(24, y + Math.random() * 120 - 60)); } return q; });
        const b = czShape({ e: 0, s }), pts = [b.eye, ...b.legs, ...b.arms];
        if (pts.some(q => !isFinite(q.x + q.y)) || !b.tune.every(isFinite)) out.bad++; else if ([...b.legs, ...b.arms].some(q => dist(s, q) > b.pen * 0.5 + 140)) out.feet++;
      }
      // çizilen renkler bedende: kâğıtta çiz, ✅, sakla
      T.draw('kedi'); T.ok(); T.run(1.5); const b = czBody(Doodle.me), c = b.cv[0], px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set();
      for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 250) { if (px[i] > 240 && px[i + 1] > 140 && px[i + 1] < 175 && px[i + 2] < 60) seen.add('turuncu'); if (px[i] < 90 && px[i + 2] > 240) seen.add('mavi'); }
      out.cols = [Doodle.me.s.length, [...seen].sort().join('+'), Math.round(czShape(Doodle.me).w * czShape(Doodle.me).k) === Math.round(b.w)];
      T.paper(); T.ev('down', 1, 300, 300); for (let i = 0; i < 5000; i++) T.ev('move', 1, 640 + Math.sin(i * 0.31) * 400, 290 + Math.cos(i * 0.23) * 220); T.ev('up', 1, 640, 290); out.long = [JSON.stringify(Doodle.me).length, Doodle.me.s.every(s => s.length % 2)];
      // biri uzun karalamayı bitirirken öteki yeni başlamış: onun çizgisi kopmaz
      T.paper(); T.ev('down', 1, 300, 300); for (let i = 0; i < 3000; i++) { T.ev('move', 1, 460 + Math.sin(i * 0.31) * 200, 290 + Math.cos(i * 0.23) * 220); if (i % 50 === 0) T.step(); }
      T.ev('down', 2, 800, 200); T.step(); T.step(); for (let i = 1; i < 6; i++) { T.ev('move', 2, 800 + i * 9, 200); T.ev('move', 1, 460, 290 + i * 9); T.step(); } const q2 = Paper.pens.get(2); if (!q2.on) Paper.begin(q2); T.run(0.3); T.ev('up', 1, 460, 330); T.step(); for (let i = 1; i < 30; i++) { T.ev('move', 2, 845 + i * 6, 200 + i * 6); T.step(); } T.ev('up', 2, 0, 0); T.run(0.3); out.two = Doodle.me.s.some(s => s.some((v, i) => i % 2 && v > 800 && s[i + 1] > 300));
      return out;
    }), n = r.names;
    check('yürüyüş çizimin şeklinden gelir', n.yilan.gait === 'tirtil' && n.copadam.gait === 'uzun' && n.direk.gait === 'uzun' && n.nokta.gait === 'minik' && n.kedi.gait === 'top', n);
    check('çöp adamın iki bacağına iki ayak', n.copadam.legs === 2 && n.copadam.gap > 15, n.copadam);
    check('ayrı parçalar iple bağlanır', n.noktalar.ropes === 2 && n.gunes.ropes === 6 && n.daginik.ropes === 2 && n.harf.ropes === 0, n);
    check('kapalı yer boyanır, açık harf açık kalır', n.kedi.fill && n.gunes.fill && !n.harf.fill && !n.yilan.fill, n);
    check('ayaklar üst üste binmez', Object.entries(n).every(([k, q]) => q.legs <= 2 || q.gap > 9), n);
    check('yolda geniş çizim ~100 px, hiçbiri daha geniş değil', n.yilan.ride > 92 && Object.values(n).every(q => q.ride <= 100.5), n);
    check('250 rastgele karalama: göz, kol, bacak hep sonlu ve mürekkebe yakın', !r.bad && !r.feet, [r.bad, r.feet]);
    check('bütün çizgiler ve renkler bedende', r.cols.join() === '4,mavi+turuncu,true', r.cols);
    check('seyreltirken öteki çocuğun çizgisi kopmaz', r.two, r.two);
    check('çok uzun karalama seyreltilir', r.long[0] < 30000 && r.long[1], r.long);
  },

  // ---- kayıt: eksik, bozuk, dolu
  async kayit(page, check) {
    const r = await page.evaluate(() => {
      const G = __game, { Doodle } = G, out = { broken: [] }, L = [[0, 1, 2, 3, 4]];
      const bad = { v: 9, eye: -3, cur: 99, list: [null, { e: 'a' }, { e: 1, s: [] }, { e: 1, s: [[9, 1, 2]] }, { e: 1, s: [[0, 1]] }, { e: 1, s: L }, { e: 2, s: [[0, 1e9, 2]] }] };
      for (const v of ['', 'bozuk{', 'null', '7', '[]', '"a"', '{"list":5}', JSON.stringify(bad), JSON.stringify({ list: Array.from({ length: 200 }, () => ({ e: 1, s: L })) })]) {
        localStorage.setItem('cade-cizgis', v); Doodle.load(); G.go(G.Garage); T.run(0.1, 2); out.broken.push(Doodle.own + ':' + Doodle.cur);
      }
      T.clean(); T.put('kedi', 'yilan', 'direk'); Doodle.cur = 2; Doodle.eye = 5; Doodle.save(); const s = JSON.stringify(Doodle.me); Doodle.load(); out.same = [Doodle.own, Doodle.cur, Doodle.eye, Doodle.me.s.length, s.includes('yilan') || Doodle.me.e];
      const set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('dolu'); };
      T.clean(); T.draw('harf'); T.ok(); T.run(1.5, 9); out.full = [Doodle.own, G.scene === G.Garage]; Storage.prototype.setItem = set;
      // binici olan, yarışa çıkmış olan kaybolmaz; en çok 40
      T.clean(); T.put('kedi'); const fav = Doodle.me; T.race(3, {}, f => f > 5); G.go(G.Garage); for (let i = 0; i < 50; i++) { Doodle.keep(T.make('nokta', i % 8)); Doodle.cur = Doodle.list.indexOf(fav); } out.limit = [Doodle.own, Doodle.list.includes(fav), Doodle.me === fav];
      return out;
    });
    check('eksik, bozuk, dev kayıt', r.broken.join() === '0:0,0:0,0:0,0:0,0:0,0:0,0:0,1:1,40:40', r.broken);
    check('liste, binici ve gözler geri gelir', r.same.slice(0, 4).join() === '3,2,5,1' && r.same[4] === 1, r.same);
    check('kayıt yeri doluyken de oynanır', r.full.join() === '1,true', r.full);
    check('en çok 40 Çizgiş; yarışa çıkan sevgili kalır', r.limit.join() === '40,true,true', r.limit);
  },

  // ---- garaj: kalemin gösterisi, 👆, binici seçmek, kâğıda geri koymak, aynı anda tek davet
  async garaj(page, check, { open }) {
    const r = await page.evaluate(() => {
      const G = __game, { Doodle, Garage, Paper } = G, out = { show: [], can: [] };
      T.clean(); G.go(Garage); for (const s of [1, 2.2, 3.3, 4.2, 5.4, 7]) { T.until(() => Garage.t >= s); T.step(true); out.show.push([s, Doodle.asks, Garage.busy(), Garage.busy(Doodle), !!G.car.look, Doodle.pets.length]); }
      const p = Doodle.pets[0]; out.potato = [p.d === G.CZ_DEMO, p.x];
      Garage.openPicker('hat'); T.run(0.5, 9); out.picker = [Garage.busy(), Garage.busy(Garage), Doodle.asks]; Garage.picker = null; T.run(0.2); out.after = Doodle.asks;
      // yeni çıkartma çağırırken sehpa susar
      T.clean(); G.go(Garage); Garage.stkHint = true; T.run(6, 30); out.sticker = [Garage.busy(Doodle), Garage.busy(Garage), Doodle.introT]; Garage.stkHint = false; T.run(6, 30); out.then = Doodle.introT > 4.8;
      // patatese iki dokunuş: kâğıt boş açılır
      T.run(1); T.tap(640, 670); T.run(0.3); T.tap(640, 670); T.run(0.8, 5); out.potatoPaper = [G.scene === Paper, Paper.d.s.length, Doodle.own];
      // çizen çocuk: sehpa küçülür, gösteri yok
      T.draw('kedi'); T.ok(); T.run(1.2); out.land = [G.scene === Garage, Doodle.pets.length, !!Doodle.back]; T.run(2.5, 9); out.quiet = [Doodle.asks, Garage.busy(), Doodle.pets[0].x, G.car.look];
      // 7 sn içinde sehpaya dokunan aynı çizime, sonra yeni gözlere gider
      const d = Doodle.me; T.tap(300, 650); T.run(0.1); out.again = Paper.d === d; T.ok(); T.run(1.3); T.run(9); T.tap(300, 650); T.run(0.1); out.fresh = Paper.d !== d && !Paper.d.s.length;
      // biniciye bir dokunuş: öter; iki dokunuş: kâğıda geri, çizmeye devam
      G.go(Garage); T.run(1); T.tap(640, 670); T.run(1, 9); const one = G.scene === Garage; T.tap(640, 670); T.run(0.8, 5); out.rider = [one, G.scene === Paper, Paper.d === d, Paper.pop > 0]; const n = d.s.length; T.line(2, T.seg([800, 480], [900, 480])); T.run(0.6); out.added = [d.s.length - n, Doodle.own];
      G.go(Garage); T.run(1); T.tap(640, 670); T.run(4); T.tap(640, 670); T.run(1); out.slow = G.scene === Garage; // arası uzunsa yalnız öter
      // başka birini seçmek
      T.put('yilan', 'direk'); G.go(Garage); T.run(0.2, 3); const q = Doodle.pets.find(v => v.i === 1), other = q.d; T.tap(q.x, q.y - 34); T.run(3, 9); out.pick = [Doodle.me === other, Doodle.pets.find(v => v.i === 0).d === other, Doodle.pets.length];
      // boya kovaları, zar ve araba dokunuşu yerinde
      for (const [x, y] of [[230, 560], [292, 570], [354, 574]]) { G.go(Garage); T.step(); T.tap(x, y); out.can.push(G.scene === Garage && Garage.wig.cans.some(Boolean)); }
      G.go(Garage); T.step(); const c = Garage.changes; T.tap(520, 652); out.dice = Garage.changes > c; T.tap(770, 650); out.go = G.scene === G.Drive;
      return out;
    });
    const at = s => r.show.find(q => q[0] === s).slice(1).map(Number).join('');
    check('gösteri: sehpa ilgi ister, araba bakar, patates gelir, sonra 👆', at(1) === '11000' && at(2.2) === '11010' && at(4.2) === '11011' && at(7) === '11011', r.show);
    check('patates arabanın altına yerleşir', r.potato.join() === 'true,640', r.potato);
    check('seçim açıkken 👆 yok, kapanınca var', r.picker.join() === 'true,true,false' && r.after, [r.picker, r.after]);
    check('yeni çıkartma çağırırken gösteri bekler', r.sticker.join() === 'true,false,0' && r.then, [r.sticker, r.then]);
    check('patatese iki dokunuş boş kâğıt açar', r.potatoPaper.join() === 'true,0,0', r.potatoPaper);
    check('✅ sonrası Çizgiş garaja atlar, davet susar', r.land.join() === 'true,1,true' && r.quiet[0] === false && r.quiet[1] === false && r.quiet[2] === 640 && r.quiet[3] === null, [r.land, r.quiet]);
    check('hemen sehpaya dokunan aynı çizime, sonra yeni gözlere gider', r.again && r.fresh, [r.again, r.fresh]);
    check('biniciye iki dokunuş onu kâğıda geri koyar', r.rider.join() === 'true,true,true,true' && r.added.join() === '1,1' && r.slow, [r.rider, r.added, r.slow]);
    check('dokunulan Çizgiş binici olur', r.pick.join() === 'true,true,3', r.pick);
    check('kovalar, zar ve bayrak yerinde', r.can.every(Boolean) && r.dice && r.go, [r.can, r.dice, r.go]);
    const p2 = await open(), v = await p2.evaluate(() => { // hepsi sırayla uğrar; garajda hata olursa oyun sürer
      const G = __game, { Doodle, Garage } = G, seen = new Set(), names = Object.keys(T.DRAW);
      T.clean(); T.put(...names, 'kedi', 'harf', 'direk'); G.go(Garage); T.until(() => { for (const q of Doodle.pets) if (q.x > 0) seen.add(q.d); return seen.size >= 12; }, 90);
      const err = console.error; let said = 0; console.error = () => { said++; }; const f = Doodle.drawGarage; Doodle.drawGarage = () => { throw new Error('deneme'); }; T.run(0.2, 1); Doodle.drawGarage = f; console.error = err;
      const o = [seen.size, said, Doodle.dead, G.ctxDepth()]; T.tap(770, 650); const race = [G.scene === G.Drive, Doodle.on]; Doodle.dead = true; G.go(Garage); T.run(0.2, 3); for (let i = 0; i < 40; i++) G.czBody(T.make('kedi', i)); return [...o, ...race, Doodle.dead, czCache.size];
    });
    check('12 Çizgiş 90 sn’de sırayla uğrar', v[0] === 12, v);
    check('hazır resimlerin sayısı sınırlı', v[7] <= 14, v[7]);
    check('garajda hata: yalnız Çizgiş kaybolur, yarışta ve sonraki garajda geri gelir', v[1] === 1 && v[2] && v[3] === 0 && v[4] && v[5] && v[6] === false, v);
  },

  // ---- yol: yeri, boyu, numaraları, el sallaması, yol kenarındakiler
  async yol(page, check, { open }) {
    const [p2, p3, p4] = [await open(), await open(), await open()];
    const [r, tr, go, w] = await Promise.all([page.evaluate(() => {
      const { Doodle, Drive, Story, Raccoon } = __game, out = { left: [], dead: [], fans: [] };
      // olağan uçuşta ▲'nın ve kulenin arasında; muzda düşen arkadaşın altında
      for (const k of ['yilan', 'kedi', 'copadam', 'daginik', 'nokta']) {
        T.clean(); T.put(k); T.race(2, { layout: 1 }, () => Drive.dist > 1500); T.run(1); const b = __game.czBody(Doodle.me); out.left.push([k, Doodle.x - b.w * Doodle.k / 2, Doodle.x + b.w * Doodle.k / 2, Math.round(b.w * Doodle.k)]);
      }
      const r0 = Doodle.me.r; T.race(2, { surpriz: ['banana'] }, () => T.seek('banana') && Drive.offRider && Drive.offRider.st > 0.6); out.banana = [r0, !!Drive.offRider, Doodle.x, Doodle.hover, Doodle.cushion(0.6)];
      // eskiler yol kenarında: hep bekleyen bir arkadaşın yanında, aynı anda en çok biri; oyunların, tepsilerin ve maceranın yanında değil
      for (let i = 0; i < 12; i++) {
        T.clean(); T.put('kedi', 'yilan', 'harf', 'gunes', 'direk'); let most = 0, alone = true;
        T.race(4 + i % 6, {}, () => { const on = Doodle.fans.filter(q => q.sx > 0 && q.sx < 1280 && Drive.startT <= 0); most = Math.max(most, on.length); if (on.some(q => Story.act.k !== 'f' && q.sx > 700)) alone = false; return Drive.finished; });
        out.fans.push([Doodle.fans.length, Doodle.fans.every(q => q.o.type === 'stop' && Math.abs(q.x - q.o.x) < 300), most <= 1 && alone, !Doodle.fans.some(q => q.d === Doodle.me)]);
      }
      T.clean(); T.put('kedi', 'harf'); T.race(2, { layout: 1 }, () => Doodle.fans.length && Doodle.fans[0].sx < 700); const f = Doodle.fans[0], add = Drive.addStar; let stars = 0; Drive.addStar = (x, y) => { if (y === 340) stars++; }; Drive.doHonk(); const paid = stars; T.until(() => f.sx < 450); T.step(true); Drive.click({ x: f.sx, y: 366 }); out.cheer = [paid, stars, f.hv]; Drive.addStar = add;
      // hata: Çizgiş ölür, tutulan sahne ve yarış sürer
      const u = Doodle.update, err = console.error; console.error = () => {}; T.race(4, { ep: 'A' }, () => Story.hold); Doodle.update = () => { throw new Error('deneme'); }; T.step(true); Doodle.update = u; console.error = err;
      out.dead = [Doodle.dead, Doodle.on, Story.hold, Raccoon.dead]; T.until(() => __game.scene !== Drive, 200); out.party = __game.scene === __game.End; return out;
    }), p2.evaluate(() => { // numaralar: her şekil kendi numarası, bittikten sonra yerine döner
      const { Doodle, Drive, Story } = __game, out = {};
      for (const [k, d] of [['yilan', 'tirtil'], ['copadam', 'uzun'], ['kedi', 'top'], ['nokta', 'minik']]) {
        T.clean(); T.put(k); T.race(2, { layout: 1 }, () => Drive.dist > 600); const at = () => ({ x: Doodle.x, y: Doodle.y - Doodle.z - Doodle.hover - 34 }), n = Story.targets.length, l = Drive.lane, h = __game.car.honkT;
        Drive.click(at()); const g = Doodle.act && Doodle.act.gait; let top = 0, low = 999, grow = 0, left = 999, stilt = 0; const f0 = Drive.t;
        while (Doodle.act && Drive.t - f0 < 4) { T.step(true); top = Math.max(top, Doodle.z + Doodle.hover); low = Math.min(low, Doodle.z + Doodle.hover); grow = Math.max(grow, Doodle.grow); stilt = Math.max(stilt, Doodle.stilt); left = Math.min(left, Doodle.x - __game.czBody(Doodle.me).w * Doodle.k * (1 + Doodle.grow * 0.5) / 2); }
        const len = Drive.t - f0; T.run(1); out[d] = { g, len, top, low, grow, stilt, left, rot: Doodle.rot, home: Math.abs(Doodle.x - Doodle.home), hover: Doodle.hover, lane: Drive.lane === l, honk: __game.car.honkT === h, n };
      }
      // rampa kendiliğinden yaptırır; muz döndürür, çamur ve boya bulaşır, yıkama siler, kapı göz değiştirir (yol boş: araya başka bir şey girmesin)
      T.clean(); T.put('kedi'); T.race(2, { layout: 1 }, () => Drive.dist > 600); Drive.objs.length = 0; const o = out.ev = []; Drive.react('ramp'); T.step(); o.push(!!Doodle.act); T.run(2); Drive.react('mud'); Drive.react('paint', '#f00'); o.push(Doodle.spots.length); Drive.react('wash'); o.push(Doodle.spots.length); Drive.react('gate'); o.push(Doodle.eyes !== null && Doodle.eyes !== Doodle.me.e); Drive.react('banana'); T.run(0.3); o.push(Doodle.spin > 0); T.run(2); o.push(Math.abs(Doodle.rot) < 0.05);
      return out;
    }), p4.evaluate(() => { // geri sayımda arkadan gelir, dokununca numarasını yapar; şerit değiştirmek dokunuşta önce gelir
      const G = __game, { Doodle, Drive } = G, out = { lost: [], ride: [], top: [] }, on = () => ({ x: Doodle.x, y: Doodle.y - Doodle.z - Doodle.hover - (G.czBody(Doodle.me).h + G.czBody(Doodle.me).leg) * Doodle.k / 2 });
      T.clean(); T.put('kedi', 'harf', 'yilan', 'direk'); G.go(G.Garage); T.run(0.3); G.race(2, { layout: 1 }); T.run(2); T.key('ArrowUp', 'ArrowUp'); let gap = 0, jump = 0, was = Doodle.y;
      const step = n => { for (let i = 0; i < n; i++) { T.step(i % 9 === 0); jump = Math.max(jump, Math.abs(Doodle.y - was)); was = Doodle.y; } }; step(50); gap = Math.abs(Doodle.y - Drive.ly); out.count = [Drive.startT > 0, gap < 3, Doodle.todo.length];
      Drive.click(on()); step(12); out.tapped = [Drive.startT > 0, !!Doodle.act || Doodle.z > 0, Doodle.singT > 0, Drive.lane]; step(200); out.jump = [Drive.startT <= 0, jump < 25];
      for (const k of ['kedi', 'copadam', 'yilan', 'nokta']) for (const lane of [1, 2]) {
        T.clean(); T.put(k); T.race(2, { layout: 1 }, () => Drive.dist > 700); const b = G.czBody(Doodle.me), w = b.w * Doodle.k / 2, h = (b.h + b.leg) * Doodle.k, hit = (x, y) => { Doodle.act = null; Drive.lane = lane; Drive.ly = [470, 563, 656][lane]; Doodle.y = Drive.ly; Doodle.z = 0; Drive.click({ x, y, id: 1 }); return Doodle.act ? 'numara' : Drive.lane < lane ? 'yukarı' : 'öteki'; };
        Doodle.y = [470, 563, 656][lane]; Doodle.z = 0; const c = on(), y0 = c.y; if (hit(c.x, y0) !== 'numara') out.ride.push([k, lane]);
        // gövdesinin 12 px dışı yoldur; ▲'nın hemen yanı da
        for (const [x, y] of [[c.x - w - 12, y0], [c.x + w + 12, y0 - 20], [c.x, y0 - h / 2 - 12], [144, y0 + h / 2], [144, y0 - h / 2]]) { const v = hit(x, y); if (v !== 'yukarı') out.lost.push([k, lane, Math.round(x), Math.round(y), v]); }
      }
      T.clean(); T.put('nokta'); T.race(2, { layout: 1 }, () => Drive.dist > 700); Drive.lane = 0; T.run(1); for (const dx of [-38, 38]) { Doodle.act = null; T.run(1); Doodle.act = null; const c = on(); Drive.click({ x: c.x + dx, y: c.y }); out.top.push(!!Doodle.act); } return out; // en üst şeritte yukarısı yok: parmağa göre geniş
    }), p3.evaluate(() => { // ilk kendi Çizgiş'i, ilk rampadan sonra bir kez el sallar
      const { Doodle, Drive, Story } = __game, out = {}, wave = (ramp, f = () => {}) => { let n = 0, was = false; T.race(2, { layout: 1 }, () => { if (ramp) T.seek('ramp'); f(); const on = Doodle.waveT > 0; if (on && !was) { n++; out.at = Drive.t; out.hold = Story.hold; } was = on; if (on) Drive.draw(); return false; }, 90); return n; };
      T.clean(); out.potato = wave(true); T.clean(); T.put('kedi'); out.first = wave(true); out.when = out.at; out.saved = JSON.parse(localStorage.getItem('cade-cizgis')).waved; Doodle.load(); out.second = wave(true); T.clean(); T.put('kedi'); out.passive = wave(false);
      T.clean(); T.put('kedi'); let poked = false; out.poked = wave(true, () => { if (!poked && Drive.dist > 600) { poked = true; Drive.click({ x: Doodle.x, y: Doodle.y - Doodle.z - Doodle.hover - 34 }); } });
      // ses "Rokete bas" derken 👆 Çizgiş'i göstermez; bitişte arabanın arkasına toslar
      out.hints = [0, 0, 0]; for (let i = 0; i < 6; i++) { T.clean(); T.put('kedi'); let gas = 0, hand = 0; T.race(4, {}, () => { const a = !!Story.act && Story.act.k === 'z', b = Doodle.waveT > 0; gas += a; hand += b; out.hints[2] += a && b; return false; }); out.hints[0] += gas > 0; out.hints[1] += hand > 0; if (Doodle.bonk) out.bonk = (out.bonk || 0) + 1; }
      return out;
    })]);
    for (const [k, a, b, wide] of r.left) check(`${k} yolda: ▲’nın sağında, kulenin solunda`, a >= 138 && b < 250, [a, b, wide]);
    check('geniş yılan yolda ~100 px', r.left[0][3] > 92, r.left[0]);
    check('muzdan düşen arkadaşın altına koşar', r.banana[0] === 1 && r.banana[1] && r.banana[2] < 170 && r.banana[3] < 20 && r.banana[4] === 40, r.banana);
    check('yol kenarındakiler: iki üç eski, teker teker, hep bir arkadaşın yanında', r.fans.every(q => q[0] >= 2 && q[1] && q[2] && q[3]), r.fans);
    check('korna ve dokunuş onları sevindirir, bir kez yıldız', r.cheer.join() === '1,1,520', r.cheer);
    check('hata: yalnız Çizgiş durur, sahne ve yarış sürer', r.dead.join() === 'true,false,true,false' && r.party, [r.dead, r.party]);
    for (const k of ['tirtil', 'uzun', 'top', 'minik']) {
      const q = tr[k];
      check(`numara ${k}: dokununca başlar, büyür, ▲’ya az girer, yerine döner`, q.g === k && q.grow > 0.8 && q.left > 110 && q.home < 4 && Math.abs(q.rot) < 0.1 && q.hover > 90 && q.lane && q.honk, q);
    }
    check('numaralar farklı: süzülür, sırıkta yürür, yola iner, havalanır', tr.tirtil.top > 170 && tr.uzun.stilt === 1 && tr.minik.low < 5 && tr.top.top > 200 && tr.tirtil.len > tr.top.len, tr);
    check('geri sayımda arabayı izler, resimler hazırlanır, başlarken sıçramaz', go.count.join() === 'true,true,0' && go.jump.every(Boolean), [go.count, go.jump]);
    check('geri sayımda dokununca numarasını yapar', go.tapped.join() === 'true,true,true,0', go.tapped);
    check('üstüne dokununca numara; gövdesinin dışı ve ▲’nın yanı şerit değiştirir', !go.lost.length && !go.ride.length, [go.lost, go.ride]);
    check('en üst şeritte kolay dokunulur', go.top.every(Boolean), go.top);
    check('rampa, çamur, boya, yıkama, kapı, muz', tr.ev.join() === 'true,6,0,true,true,true', tr.ev);
    check('ilk numarasından sonra bir kez el sallar (rampaya rastlamayana da)', w.potato === 0 && w.first === 1 && w.saved === true && w.second === 0 && w.hold === false && w.passive === 1, w);
    check('👆 ile "Rokete bas" aynı anda çıkmaz', w.hints[0] === 6 && w.hints[1] >= 3 && w.hints[2] === 0, w.hints);
    check('bitişte arabaya toslar', w.bonk === 6, w.bonk);
    check('kendisi keşfeden çocuğa el sallamaz', w.poked === 0, w);
  },

  // ---- parti: resim, kâğıdın arkası, arabanın dokunuşu
  async parti(page, check) {
    const r = await page.evaluate(() => {
      const G = __game, { Doodle, End, Paper, Macera } = G, out = { pics: [], car: 0, honk: 0 };
      for (const [n, ep] of [[1, 'A'], [2, 'A'], [2, 'B'], [3, 'C']]) { T.clean(); T.put('kedi'); T.said = []; Macera.n = n; G.Story.ep = ep; G.Story.race = 0; G.party(); T.until(() => Doodle.p.show > 2.5, 90); T.step(true); out.pics.push([Doodle.p.pic, T.said.some(q => q.line === 'Seni çizdim!' && q.who === 'cizgis')]); }
      const h = End.honkCar; End.honkCar = () => { out.honk++; };
      for (let i = 0; i < 24; i++) { T.run(0.5, 15); End.balloons = []; for (const x of [170, 200, 260, 330]) { out.car++; End.click({ x, y: 560 }); } } End.honkCar = h;
      out.flip = Doodle.p.flip; End.click({ x: Doodle.p.x, y: 660 }); out.poke = Doodle.p.hv > 0; const c = Doodle.picAt(); End.balloons = []; End.click({ x: c.x, y: c.y }); out.paper = [G.scene === Paper, Paper.d.s.length]; T.ok(); T.step(); out.garage = G.scene === G.Garage;
      T.clean(); G.party(); T.until(() => Doodle.p.show > 0.5, 90); T.step(true); out.potato = Doodle.p.show > 0; // hiç çizmemiş çocuğun partisi
      // Her etkinlikte Çizgiş'e pastayı çizdir. Kâğıdın üstündeki turuncu alevler yalnız doğum gününde görünür.
      out.candles = [];
      for (let i = 0; i < 6; i++) {
        Macera.n = 3; G.party();
        Doodle.drawPic(150, 150, 1, 0);
        const d = ctx.getImageData(125, 94, 50, 16).data;
        let flames = 0;
        for (let j = 0; j < d.length; j += 4) if (d[j] > 230 && d[j + 1] < 190 && d[j + 2] < 80) flames++;
        out.candles.push([End.event.id, Doodle.p.pic, flames]);
      }
      // her renkte araba resimde seçilir: kâğıttan (#fffdf4) farklı pikseller
      out.pale = COLORS.map((c, i) => { G.car.color = i; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fffdf4'; ctx.fillRect(0, 0, 300, 300); ctx.save(); ctx.translate(150, 150); czPicture('araba', 0); ctx.restore(); const d = ctx.getImageData(80, 120, 140, 60).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (255 * 3 - d[k] - d[k + 1] - d[k + 2] > 90) n++; return [c[1], n]; });
      return out;
    });
    check('resim sırayla araba, hırsız ya da dev, pasta; "Seni çizdim!"', r.pics.map(q => q[0]).join() === 'araba,findik,dev,pasta' && r.pics.every(q => q[1]), r.pics);
    check('kâğıt arabanın dokunuşunu almaz', r.car === 96 && r.honk === 96, [r.car, r.honk]);
    check('kâğıdın arkasındaki gözler kâğıda götürür', r.flip === 1 && r.poke && r.paper.join() === 'true,0' && r.garage, r);
    check('araba hangi renk olursa olsun resimde seçilir', r.pale.length === 16 && r.pale.every(q => q[1] > 2500), r.pale);
    check('Çizgiş yalnız doğum gününde mum çizer', r.candles.some(([id]) => id === 'dogum') &&
      r.candles.every(([id, pic, n]) => pic === 'pasta' && (id === 'dogum' ? n > 20 : n === 0)), r.candles);
    check('patates de resim çizer', r.potato, r.potato);
  },

  // ---- baştan sona: çiz, garaj, yarış, parti; hiç dokunmayan çocukla da
  async tur(page, check, { open }) {
    const p2 = await open(), trip = child => {
      const G = __game, { Doodle } = G; T.clean(); G.go(G.Garage); T.run(8, 20);
      if (child) { T.tap(300, 650); T.run(0.3); T.draw('copadam'); T.ok(); T.run(3, 20); }
      G.keys.ArrowRight = child; T.race(child ? 5 : 1, child ? { ep: 'C', start: false } : { start: false }, f => { if (f % 25 === 0) { if (child && f % 100 === 0) G.Drive.click({ x: Doodle.x, y: Doodle.y - Doodle.hover - 34 }); G.Drive.draw(); } return false; }, 240); G.keys.ArrowRight = false;
      const o = [G.scene === G.End, Doodle.on, Doodle.dead, Doodle.own, Doodle.me === G.CZ_DEMO]; T.until(() => Doodle.p.show > 7 && Doodle.p.flip >= 1, 120); T.run(0.5, 5); return [...o, Doodle.p.flip, G.ctxDepth()];
    };
    const [a, b] = await Promise.all([page.evaluate(trip, true), p2.evaluate(trip, false)]);
    check('çizen çocuk: garaj, yarış, parti', a.join() === 'true,false,false,1,false,1,0', a);
    check('hiç dokunmayan çocuk: patatesle aynı hikâye', b.join() === 'true,false,false,0,true,1,0', b);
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
