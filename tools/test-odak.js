#!/usr/bin/env node
// Tek tek oyun denetimi: yolda bir seferde tek etkinlik, bakanın kazandığı, sıkmayan, dört yaşındakine göre bir yarış.
// Yarışları yaklaşık çocuklar oynar: yalnızca ekranda gördüklerine, oyunun kendi düğmeleriyle.
//   python3 -m http.server 8000      (depo kökünde, açık değilse)
//   node tools/test-odak.js                → hepsi
//   node tools/test-odak.js oyunlar top    → yalnızca bu gruplar
//   node tools/test-odak.js yarislar -v    → ölçülen sayıları da yazar
//   BASE=http://127.0.0.1:8000/ node tools/test-odak.js
//   SEED=5 node tools/test-odak.js         → başka bir rastgelelikle (denetimler hepsinde geçmeli)
// Her grup kendi sayfalarında ve hepsi aynı anda çalışır; sayfadaki yardımcılar: window.T (HELPERS).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8000/', SEED = +(process.env.SEED || 1), VERBOSE = process.argv.includes('-v');
const GAME_KEYS = ['balon', 'iz', 'rampa', 'camur', 'muz', 'renk', 'kutu', 'ceee'];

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
  const G = window.__game, { Drive, Story, Yapis, Odak, Cave, Raccoon, Cake, Voice, LANES } = G, CARX = 300, W = 1280;
  const click = b => { Drive.click({ x: b.x, y: b.y, id: 1 }); Drive.up({ pointerId: 1 }); };
  const sees = o => { const x = Drive.sx(o); return x > CARX + 20 && x < W - 45 && !o.done; }; // tamamı ekranda, önünde
  const yOf = o => LANES[o.lane] + (o.dy || 0), laneOf = y => [0, 1, 2].sort((a, b) => Math.abs(LANES[a] - y) - Math.abs(LANES[b] - y))[0]; // çizildiği yer: şerit değiştireni gözüyle izler
  let box = null; // kutu oyununda gözüyle izlediği kutunun yeri
  const T = window.T = {
    dt: 1 / 60, said: [], got: {}, line: null,
    step(draw) { __advance(T.dt * 1000); G.scene.update(T.dt); G.updateP(T.dt); if (draw) G.scene.draw(); },
    actKey: a => (a ? a.k + (a.game ? ':' + a.game : a.toy ? ':' + a.toy : a.k === 'ep' ? ':' + Story.ep : '') : '-'),

    // ---- çocuklar. want: ekranda gördüğüne göre şimdi ne yapmalı, { key, lane | honk | gas } ya da null (bekle)
    want() {
      const w = T.wantAct(); if (w || T.starless) return w;
      const o = Drive.objs.find(q => q.type === 'star' && q.h < 100 && sees(q) && Drive.sx(q) > CARX + 90); // yapacak başka şey yoksa önündeki yıldızlar
      return o && Drive.startT <= 0 && !Drive.finished ? { key: 'y' + Math.round(o.x / 200) + o.lane, lane: o.lane } : null;
    },
    wantAct() {
      const a = Story.act; if (!a || Drive.startT > 0 || Drive.finished) return null;
      if (a.k === 'f') return a.o.state === 'wait' && sees(a.o) ? { key: 'f' + Story.ai, honk: true } : null;
      if (a.k === 'A' || a.k === 'B') { // B: ev sahibinin düşündüğü süs · A: canının çektiği, hep aynı şerit
        const r = Story.rows[a.k], w = Cake.wish; if (!r.open || !r.trays.every(sees)) return null;
        const o = r.trays.find(q => (a.k === 'B' && w ? q.item === w.top : q.lane === 0));
        return o ? { key: a.k, lane: o.lane } : null;
      }
      if (a.k === 'g') return T.wantGame();
      if (a.k === 'z') return a.go ? null : { key: 'z', gas: true };
      if (a.k === 'ep' && Story.hold) {
        if (Raccoon.on && Raccoon.phase === 'chase') return { key: 'R' + Raccoon.lane, lane: Raccoon.lane };
        const e = Cave.on && Cave.inside && Cave.eye, d = Cave.on && Cave.phase === 'disco' && Cave.tile;
        if (d && !d.hit && d.x < W - 45 && d.x > CARX + 20) return { key: 'd' + d.lane, lane: d.lane }; // yanan kare
        if (!e || e.at !== undefined || e.by) return null;
        if (Cave.phase === 'eyes1') return { key: 'E1', honk: true };
        if (Cave.phase === 'eyes2') return e.lane === Drive.lane ? { key: 'E2h' + e.lane, honk: true } : { key: 'E2' + e.lane, lane: e.lane };
        return null;
      }
      if (a.k !== 'top' || !Yapis.rolling) return null;
      const o = Drive.objs.find(q => q.type === 'thing' && (q.wish || q.guest) && !q.done && Drive.sx(q) > Yapis.bx() + 20 && Drive.sx(q) < W - 45); // düşünce balonundaki süs
      return o ? { key: 't' + o.lane, lane: o.lane } : null;
    },
    wantGame() {
      const st = Odak.cur, g = Odak.game, go = o => { const lane = laneOf(yOf(o)); return { key: g + st.i + lane, lane }; };
      if (g === 'kutu') { // Fındık'ın girdiği kutuyu gözüyle izler
        const q = Odak.tur, spot = o => [Drive.sx(o), yOf(o)];
        if (q && q.cat === 2 && !q.seen) { q.seen = true; box = spot(Odak.boxes[q.at]); } // "HOP!": o an görünen kutu
        else if (box) box = Odak.boxes.map(spot).sort((a, b) => Math.hypot(a[0] - box[0], a[1] - box[1]) - Math.hypot(b[0] - box[0], b[1] - box[1]))[0];
        if (!st || !box) return null;
        return { key: g + st.i, lane: laneOf(box[1]) };
      }
      box = null;
      if (!st) return null;
      if (g === 'ceee') return st.out && sees(st.o) ? { key: 'c' + st.i, honk: true } : null;
      if (g === 'iz') { const o = st.o.find(q => q.T && !q.past && sees(q)); return o ? go(o) : null; }
      if (g === 'renk') { const o = st.o.find(q => q.ci === Odak.wanted); return Odak.bub > 0.9 && st.o.every(sees) ? go(o) : null; }
      return sees(st.o) ? go(st.o) : null;
    },
    // react sn sonra davranır, iki dokunuşunun arası en az gap sn
    kid(react, gap, how = click) {
      let key = '', at = 0, last = -9;
      return f => {
        const t = f * T.dt, w = T.want(); if (!w) { key = ''; return; }
        if (w.key !== key) { key = w.key; at = t; }
        if (t - at < react || t - last < gap) return;
        const b = w.gas ? Drive.gasBtn : w.honk ? Drive.hornBtn : w.lane < Drive.lane ? Drive.upBtn : w.lane > Drive.lane ? Drive.dnBtn : null;
        if (b) { last = t; how(b, w); }
      };
    },
    kids: {
      bakan: () => T.kid(0.6, 0.5), // ekrana bakan
      yavas: () => T.kid(1, 1), // bakan ama ağırdan alan
      basan: () => f => { if (f % 15 === 0) click([Drive.upBtn, Drive.dnBtn, Drive.hornBtn, Drive.gasBtn][Math.floor(Math.random() * 4)]); }, // bakmadan düğmelere basan
      duran: () => () => {}, // hiç dokunmayan
      gaz: () => () => { G.keys.ArrowRight = true; }, // 🚀 hep basılı
      dokunan: () => T.kid(0.6, 0.5, (b, w) => { // düğmeye değil, yoldaki şeyin kendisine dokunur
        const g = Story.targets.filter(q => q.x > CARX + 60 && q.x < W && (w.honk ? q.f && q.mod === Odak && !q.still : q.lane === w.lane)).sort((p, q) => p.x - q.x)[0]; if (g) click(g);
      }),
      klavye: () => T.kid(0.6, 0.5, b => {
        const key = b === Drive.upBtn ? 'ArrowUp' : b === Drive.dnBtn ? 'ArrowDown' : b === Drive.hornBtn ? ' ' : 'ArrowRight';
        dispatchEvent(new KeyboardEvent('keydown', { key, code: key })); dispatchEvent(new KeyboardEvent('keyup', { key, code: key }));
      }),
    },
    // n. yarış, çizgiye dek. o: G.race seçenekleri + { who, each(f), until(), draw }
    race(n, o = {}) {
      for (const k in G.keys) G.keys[k] = false;
      Voice.endAt = 0; T.said = []; T.got = {}; T.line = null; G.race(n, Object.assign({ start: true }, o));
      const kid = T.kids[o.who || 'duran'](), r = { n, who: o.who, time: 0 }; box = null;
      for (let f = 0; f < 60 * 200 && G.scene === Drive; f++) {
        T.step(o.draw && f % o.draw === 0); if (Drive.startT <= 0) { r.time += T.dt; if (!Drive.finished) kid(f); }
        if (o.each) o.each(f);
        if (o.until && o.until()) break;
        if (Drive.finished) { r.finished = true; break; }
      }
      for (const k in G.keys) G.keys[k] = false;
      if (r.finished) for (let k = 0; k < 90; k++) T.step(); // uçan yıldızlar sayaca konsun
      return Object.assign(r, { stars: Drive.stars, got: T.got, said: T.said, stuck: Story.stuck });
    },
    // tek bir odak oyunu: önünde bir arkadaş, ardında top
    game(oyun, level, o = {}) { return T.race(6, Object.assign({ ep: oyun === 'kutu' ? 'B' : 'A', acts: 'f g top', oyun, level, until: () => Story.act && Story.act.k === 'top' }, o)); },
    comics: () => G.P().filter(o => o.kind === 'burst'),
    // sahne dışında: çocuğun bakacağı, yapacağı bir şey var mı
    busy() {
      const a = Story.act;
      return !a || a.k === 'ep' || a.k === 'z' || Story.hold || Drive.boostT > 0 || Drive.riders.some(q => q.state !== 'seat') || (a.k === 'f' && a.o.state !== 'wait') || (a.k === 'g' && a.done)
        || (a.k === 'B' && !!Cake.wish) || (Odak.game === 'renk' && !!Odak.cur) || (a.k === 'top' && (Yapis.turnT > 0 || Drive.sx(Yapis) < W))
        || Drive.objs.some(o => { const x = Drive.sx(o); return x > CARX + 40 && x < W && !o.done && (o.type !== 'stop' || o.state === 'wait'); });
    },
  };
  Voice.say = function (t, force, who) {
    const now = performance.now();
    if (!force && now - this.last < 900) return;
    if (T.line && this.endAt > now + 60) T.line.cut = (this.endAt - now) / 1000; // önceki söz yarıda kaldı
    this.last = now; this.endAt = now + this.est(t) * 1000;
    T.line = { line: t, who, pri: Drive.voice ? Drive.voice.cur : 2, act: Story.act, key: T.actKey(Story.act), t: Drive.t, end: this.endAt / 1000 }; T.said.push(T.line);
  };
  Voice.stop = function () { this.endAt = 0; };
  const star = Drive.addStar; Drive.addStar = function (x, y, n = 1, ...a) { const k = Story.act ? Story.act.k + (Story.act.k === 'ep' && Cave.on && Cave.phase.startsWith('show') ? ':göz' : '') : '-'; T.got[k] = (T.got[k] || 0) + n; return star.call(this, x, y, n, ...a); };
}

const sum = a => a.reduce((x, y) => x + y, 0), avg = a => sum(a) / a.length;

const GROUPS = {
  // ---- bütün yarışlar, beş çocuk: tek tek, sıkmadan, bakana daha çok
  async yarislar(page, check, { pages, note }) {
    const kids = ['duran', 'bakan', 'yavas', 'basan', 'gaz'];
    const all = (await pages(kids.concat(kids, kids), (who, k) => {
      const { Drive, Story, Odak, Yapis, Cake, Cave, Raccoon, Macera, Voice, ACT, FRIENDS } = __game, rows = []; T.k0 = k; Macera.reset();
      for (let n = 1; n <= 15; n++) {
        const bad = {}, fail = (m, x) => { bad[m] = (bad[m] || []).concat(x).slice(0, 4); };
        let act = null, opened = 0, opened0 = 0, start = 0, laid = 0, ev = null, gap = 0, gapAt = '', wordAt = null, hole = 0, idle = 0, idleMax = 0, idleAt = '', fr = 0, crowd = 0, words = 0, queued = [], before = [], use0 = '', seen = new Set(), sig = {}, done = new Set();
        const durs = {}, born = new Map();
        const mark = what => { if (ev && Drive.t - ev[0] > gap) { gap = Drive.t - ev[0]; gapAt = ev[1] + '→' + what; } ev = [Drive.t, T.actKey(Story.act) + ' ' + what]; }, turn = (k, v) => { if (sig[k] !== v) { sig[k] = v; mark(k); } };
        const q = T.race(n, { who, start: false, each() {
          if (Drive.startT > 0) return;
          const a = Story.act, now = performance.now() / 1000, B = [[Drive.upBtn, 'L'], [Drive.dnBtn, 'L'], [Drive.hornBtn, 'H'], [Drive.gasBtn, 'G']];
          if (!ev) { ev = [Drive.t, 'başla']; wordAt = idle = start = Drive.t; }
          if (a !== act) {
            // eskisinden kalan söz: konuşulanın en çok 1 sn'si; sırada kimse. "Herkes bindi!" son sürpriz yaklaşırken söylenir
            const l = T.line, over = act && act.k === 'f' ? Drive.party.event.sayAll : '';
            if (act && l && l.act === act && l.line !== over && Voice.left() > ACT.talk + 0.05) fail('söz sıradakine taşar', T.actKey(act) + '→' + T.actKey(a) + ' ' + l.line + ' ' + Voice.left().toFixed(1));
            queued = act ? Drive.voice.q.filter(o => o.line !== over && before.includes(o)).map(o => o.line) : []; // açılırken sırada duranlar
            if (act) durs[T.actKey(act)] = Drive.t - opened;
            act = a; opened = Drive.t; opened0 = Drive.dist + 300; mark('açıldı');
          }
          // ilerideki her şey yalnızca bu etkinliğin
          for (const o of Drive.objs) if (o.type !== 'star' && o.x > Drive.dist + 300 && !o.done && o.act !== a && !(o.type === 'stop' && o.state !== 'wait')) fail('başka etkinliğin eşyası', T.actKey(a) + ' ' + o.type);
          // yıldız yolu etkinliklerin arasındadır: hiçbirinin eşyaları arasında ya da hemen önünde yıldız yok, macerada da kalmaz
          if (a) {
            const road = Drive.objs.filter(o => o.type === 'star' && !o.done && o.h < 100 && o.x > Drive.dist + 300), its = Drive.objs.filter(o => o.type !== 'star' && o.act === a && (o.type !== 'stop' || o.state === 'wait') && o.type !== 'hotair').map(o => o.x), x0 = Math.min(...its), x1 = Math.max(...its);
            if (road.some(o => o.x > x0 - 150 && o.x < x1 + 100)) fail('yıldız yolu etkinliğin içine girer', T.actKey(a));
            if ((Story.hold && Drive.objs.some(o => o.type === 'star' && !o.done && Drive.sx(o) > 300 && Drive.sx(o) < 1280)) || road.length && ((a.k === 'g' && Odak.cur && road.some(o => o.x > x0)) || (Cake.wish && !Cake.wish.done && road.some(o => o.x > opened0 + 700)))) fail('yıldız yolu etkinliğin içine girer', T.actKey(a) + ' sürerken');
            for (const o of road) if (!born.has(o)) { born.set(o, a); laid++; if (Drive.sx(o) < 1300 && Drive.t > 0.1 + start) fail('yıldız ekranda belirir', T.actKey(a) + ' ' + Math.round(Drive.sx(o))); }
          }
          if (Cake.wish && a.k !== 'B' && !Cake.wish.done && Story.rows.B && !Story.rows.B.over) fail('dilek balonu başka etkinlikte', T.actKey(a));
          if (Yapis.asked && a.k !== 'top') fail('topun canı başka etkinlikte ister', T.actKey(a));
          if (Odak.a && Odak.a !== a && Odak.cardT > 0 && Drive.t - opened > 0.6) fail('oyunun kartı başka etkinlikte', T.actKey(a));
          for (const o of queued) if (T.line && T.line.line === o && T.line.act === a) fail('eskiden kalan söz yenisinde söylenir', T.actKey(a) + ' ' + o);
          // yazılar: yeni doğanlar bu etkinliğin; eskisininki en çok 1 sn sürer
          for (const o of T.comics()) {
            if (!seen.has(o)) { seen.add(o); born.set(o, a); words++; hole = Math.max(hole, Drive.t - wordAt); wordAt = Drive.t; mark(o.str); }
            else if (born.get(o) !== a && Drive.t - opened > 1) fail('yazı sıradakine taşar', T.actKey(born.get(o)) + '→' + T.actKey(a) + ' ' + o.str);
          }
          for (const [b, k] of B) if (b.pulse && !Story.use.includes(k) && !use0.includes(k)) fail('işe yaramayan düğme yanıp söner', T.actKey(a) + ' ' + k);
          before = Drive.voice.q.slice(); use0 = Story.use; // düğmeler karenin başında hesaplanır
          // olaylar: alınan, geçilen, yanan, değişen her şey
          for (const o of Drive.objs) if (!done.has(o) && (o.done || o.past || o.hi || (o.type === 'stop' && o.state !== 'wait'))) { done.add(o); mark(o.type); }
          turn('ışık', Odak.lit); turn('adım', Odak.steps.reduce((v, s) => v + (s.ok !== undefined ? 1 : 0) + (s.hi ? 10 : 0) + (s.out ? 100 : 0), 0) + (Odak.dino ? 1e4 : 0)); turn('hoplama', Odak.trot > 0 ? Math.floor(Odak.trot * 2.5) : 0);
          turn('kutu', Odak.tur ? Odak.tur.k * 10 + Odak.tur.cat + Odak.tur.put * 1e3 : 0); turn('yedi', Yapis.ate); turn('sahne', (Cave.on ? Cave.phase : '') + (Raccoon.on ? Raccoon.phase + Raccoon.lane : ''));
          // kalabalık: ekranda kaç tür şey var (bir oyunun eşyaları tek tür)
          const kinds = new Set(Drive.objs.filter(o => Drive.sx(o) >= 0 && Drive.sx(o) <= 1280 && (o.type === 'stop' ? o.state === 'wait' : !o.done)).map(o => o.rowId || (o.k === 'star' ? 'star' : o.type))); // iki birikintinin arasındaki de yıldız
          if (Story.hold) kinds.add('macera'); if (Yapis.rolling) { kinds.add('top'); kinds.delete('thing'); }
          fr++; if (kinds.size > 2) crowd++;
          if (T.busy()) idle = Drive.t; else if (Drive.t - idle > idleMax) { idleMax = Drive.t - idle; idleAt = T.actKey(a) + ' ' + (Drive.t - opened).toFixed(1); }
        } });
        // sözünü bitiremeyen: yalnız maceranın "hemen" söyledikleri (HAPŞUU!) keser. Laflar ("Hoop!") kesilebilir ama seyrek
        for (const l of q.said) if (l.cut > 0.4 && l.pri > 0 && !l.key.startsWith('ep')) fail('söz yarıda kesilir', l.key + ' ' + l.line + ' ' + l.cut.toFixed(1));
        const snipped = q.said.filter(l => l.cut > 0.4 && l.pri === 0 && !l.key.startsWith('ep')).length;
        Macera.n = n; Macera.save();
        rows.push({ who, n, laid, snipped, count: q.said.length, ep: Story.ep, fin: q.finished, stuck: q.stuck, time: q.time, stars: q.stars, got: q.got, ate: Yapis.ate, bad, gap, gapAt, hole, idleMax, idleAt, crowd: crowd / fr, words, lines: q.said.length / q.time * 60, said: [...new Set(q.said.map(l => l.line))], durs,
          acts: Story.acts.map(a => T.actKey(a)), dead: [Odak, Yapis, Cake, Cave, Raccoon].some(m => m.dead), depth: __game.ctxDepth() });
      }
      return rows;
    })).flat();
    const by = who => all.filter(q => q.who === who), m = (who, k) => avg(by(who).map(q => q[k])), worst = (k, l = all) => l.slice().sort((a, b) => b[k] - a[k])[0], bad = {};
    for (const q of all) for (const k in q.bad) bad[k] = (bad[k] || []).concat(q.bad[k].map(x => `${q.who}${q.n}${q.ep}: ${x}`)).slice(0, 6);
    note('yarış', Object.fromEntries(kids.map(w => [w, { yıldız: +m(w, 'stars').toFixed(1), 'en az': Math.min(...by(w).map(q => q.stars)), 'yolda': +m(w, 'laid').toFixed(1), sn: +m(w, 'time').toFixed(0), 'en uzun': +worst('time', by(w)).time.toFixed(0), yazı: +m(w, 'words').toFixed(1), 'yazısız en uzun': +worst('hole', by(w)).hole.toFixed(1),
      'olaysız en uzun': +worst('gap', by(w)).gap.toFixed(1), 'boş en uzun': +worst('idleMax', by(w)).idleMax.toFixed(1), 'üç tür %': +(m(w, 'crowd') * 100).toFixed(1), 'söz/dk': +m(w, 'lines').toFixed(1), 'KOCAMAN %': Math.round(by(w).filter(q => q.ate > 3).length / by(w).length * 100) }])));
    check('her yarış biter; hiçbir etkinlik takılıp emniyet süresiyle geçilmez', all.every(q => q.fin && !q.stuck && !q.dead && q.depth === 0), all.filter(q => !q.fin || q.stuck || q.dead || q.depth).map(q => [q.who, q.n, q.fin, q.stuck, q.dead]));
    // 1. bir seferde tek şey
    for (const k of ['başka etkinliğin eşyası', 'dilek balonu başka etkinlikte', 'topun canı başka etkinlikte ister', 'yıldız yolu etkinliğin içine girer', 'yıldız ekranda belirir', 'oyunun kartı başka etkinlikte', 'söz sıradakine taşar', 'eskiden kalan söz yenisinde söylenir', 'yazı sıradakine taşar', 'işe yaramayan düğme yanıp söner', 'söz yarıda kesilir']) check('hiç: ' + k, !bad[k], bad[k]);
    check('yarıda kesilen laf, sözlerin en çok yüzde biri', sum(all.map(q => q.snipped)) <= sum(all.map(q => q.count)) * 0.01, [sum(all.map(q => q.snipped)), sum(all.map(q => q.count))]);
    check('ekranda üç tür şey yarışların ortalama en çok %3\'ünde, hiçbirinde %7\'yi geçmez', avg(all.map(q => q.crowd)) <= 0.03 && worst('crowd').crowd <= 0.07, [avg(all.map(q => q.crowd)), worst('crowd').crowd]);
    check('dakikada en çok 24 söz', kids.every(w => m(w, 'lines') <= 24), kids.map(w => m(w, 'lines')));
    // 2. bakan kazanır
    check('bakan, durandan en az 1,8 kat, basandan 1,25 kat yıldız toplar', m('bakan', 'stars') >= 1.8 * m('duran', 'stars') && m('bakan', 'stars') >= 1.25 * m('basan', 'stars'), kids.map(w => [w, m(w, 'stars')]));
    check('🚀\'yı basılı tutmak bakmanın yerini tutmaz', m('bakan', 'stars') >= 1.8 * m('gaz', 'stars'), m('gaz', 'stars'));
    const got = (w, k, ep) => { const l = by(w).filter(q => q.got[k] !== undefined && (!ep || ep.includes(q.ep))); return l.length ? avg(l.map(q => q.got[k])) : 0; };
    const acts = [['dilek', 'B'], ['hırsız', 'ep', 'A'], ['devin gözleri', 'ep:göz'], ['oyun', 'g'], ['top', 'top']].map(([ad, k, ep]) => [ad, ...['bakan', 'yavas', 'basan', 'duran'].map(w => +got(w, k, ep).toFixed(1))]);
    note('etkinlik başına yıldız', acts.map(([etkinlik, bakan, yavas, basan, duran]) => ({ etkinlik, bakan, yavas, basan, duran })));
    check('bakmak her etkinlikte, basmaktan da durmaktan da çok kazandırır (arkadaş ve krema bilerek değil)', acts.every(([, b, , m2, d]) => b > m2 && b > d), acts);
    // 3. sıkmaz
    check('en uzun olaysız an 4 sn', worst('gap').gap <= 4.05, [worst('gap').gap, worst('gap').gapAt]);
    check('sahne dışında bakacak bir şey olmayan en uzun an 2,8 sn', worst('idleMax').idleMax <= 2.8, [worst('idleMax').idleMax, worst('idleMax').idleAt]);
    check('gülünç yazılar: duranda en az 18, bakanda 25, arası en çok 8 sn', by('duran').every(q => q.words >= 18) && by('bakan').every(q => q.words >= 25) && worst('hole').hole <= 8, [Math.min(...by('duran').map(q => q.words)), Math.min(...by('bakan').map(q => q.words)), worst('hole').hole]);
    check('yarışın uzunluğu: bakan ≤ 80 sn, duran ≤ 86 sn', worst('time', by('bakan')).time <= 80 && worst('time', by('duran')).time <= 86, [worst('time', by('bakan')).time, worst('time', by('duran')).time]);
    // 4. dört yaşındakine göre
    check('hiç dokunmayan da her yarışı bitirir, en az 20 yıldızla', by('duran').every(q => q.fin && q.stars >= 20), Math.min(...by('duran').map(q => q.stars)));
    const have = new Set(fs.readdirSync(path.join(__dirname, '..', 'voice'))), slug = await page.evaluate(l => l.map(s => [s, __game.Voice.slug(s) + '.mp3']), [...new Set(all.flatMap(q => q.said))]);
    check('söylenen her sözün kaydı var', slug.length > 60 && slug.every(q => have.has(q[1])), slug.filter(q => !have.has(q[1])));
    // seviye yükselse de sıra bozulmaz
    const order = new Set(all.map(q => q.acts.map(a => a.split(':')[0]).join(' ')));
    check('her yarışta dört arkadaş, krema, sürpriz, en sonda top', all.every(q => q.acts.filter(a => a === 'f').length === 4 && q.acts.filter(a => a === 'A').length === 1 && q.acts.some(a => a[0] === 's') && q.acts.at(-1) === 'top') && order.size >= 6, [...order]);
  },

  // ---- yıldız yolu: etkinliklerin arasında; arkadaşa götürür, kimseyi sürprizinden etmez
  async yildiz(page, check, { pages, note }) {
    const r = await pages(['bakan', 'yavas', 'duran', 'gaz'], who => {
      const { Drive, Story } = __game, out = { who, toys: 0, miss: [], rows: 0, led: 0, far: 0, air: 0, frozen: 0, held: 0, boxed: 0, start: [] };
      const ahead = () => Drive.objs.some(o => o.type === 'star' && !o.done && Drive.sx(o) > 300 && Drive.sx(o) < 1280);
      const row = () => Drive.objs.filter(o => o.type === 'star' && o.h < 100), end = k => () => Story.ai === k && Story.act.t > 0.5;
      for (let i = 0; i < 36; i++) { // sürpriz: yıldızları izleyen de izlemeyen de ona rastlar
        const toy = ['banana', 'ramp', 'boost', 'gift', 'mud', 'paint', 'balloons', 'animal', 'wash'][i % 9];
        T.race(6, { who, ep: 'A', acts: 'f s f top', surpriz: toy, until: end(2) });
        const o = Drive.objs.find(q => q.act === Story.acts[1] && q.type === toy); out.toys++; if (!o.done) out.miss.push(toy);
        if (toy === 'ramp') out.air += Drive.objs.filter(q => q.type === 'star' && q.h > 100 && q.done).length;
      }
      for (let i = 0; i < 24; i++) { // bekleyen arkadaşa giden yol: son dizi onun şeridinde
        T.race(6, { who, ep: 'A', acts: i % 2 ? 'f A f top' : 'f g f top', until: end(2) });
        const stop = Story.act.o, before = row().filter(o => o.x < stop.x && o.x > Drive.dist + 300), last = before[before.length - 1]; if (!last) continue;
        out.rows++; out.led += last.lane === stop.lane; out.far += Math.abs(last.lane - stop.lane) > 1;
      }
      for (let i = 0; i < 24; i++) { // ekrana girer girmez dokunulan arkadaşın ardından hırsız: önündeki yıldızlar tutulan yolda asılı kalmaz (en hızlısı: ses yok, söz beklenmez)
        T.race(6, { who, ep: 'A', opening: 1, oyun: 'balon', acts: 'f g f ep f top', each() { __game.Voice.endAt = 0; Drive.voice.q.length = 0; const o = Story.act && Story.act.o; if (o && o.state === 'wait' && Drive.sx(o) < 1240) Drive.pickup(o, 'tap'); }, until: () => Story.hold });
        out.held += Story.hold; out.frozen += ahead();
      }
      for (let i = 0; i < 12; i++) { // rampanın yanından geçen çocuğun kaçırdığı havadaki yıldızlar da
        T.race(6, { who, ep: 'A', opening: 1, acts: 'f s ep f top', surpriz: 'ramp', each() { const o = Story.act && Story.act.k === 's' && Drive.objs.find(q => q.type === 'ramp'); if (o && Drive.sx(o) < 700) Drive.lane = o.lane ? 0 : 1; }, until: () => Story.hold });
        out.held += Story.hold; out.frozen += ahead();
      }
      for (let i = 0; i < 24; i++) T.race(6, { who, ep: 'B', oyun: 'kutu', acts: 'f g top', each() { // kutular son yıldızın üstüne yuvarlanmaz
        __game.Voice.endAt = 0; Drive.voice.q.length = 0; if (Story.act && Story.act.k === 'f' && Drive.stopWaiting) Drive.doHonk();
        const b = __game.Odak.boxes; if (b && row().some(s => !s.done && b.some(q => q.lane === s.lane && Math.abs(q.x - s.x) < 70 && Drive.sx(q) < 1280))) out.boxed++;
      }, until: () => Story.act && Story.act.k === 'g' && Story.act.t > 3 });
      for (let i = 0; i < 3; i++) { __game.race(4); out.start.push(row().filter(o => Drive.sx(o) < 1240 && o.lane === Drive.lane).length); }
      return out;
    });
    note('yıldız yolu', r.map(q => ({ ...q, miss: q.miss.join(' '), start: q.start.join(' ') })));
    check('yıldız yolu kimseyi sürprizinden etmez', r.every(q => q.miss.length <= q.toys * 0.03), r.map(q => [q.who, q.miss.join(' ')]));
    check('rampadan uçan havadaki yıldızları toplar', r.every(q => q.air >= 8), r.map(q => [q.who, q.air]));
    check('yol bekleyen arkadaşa götürür: çoğunda onun şeridinde biter, hiç bir şeritten uzakta kalmaz', r.every(q => q.rows >= 20 && q.led >= q.rows * 0.6 && !q.far), r.map(q => [q.who, q.rows, q.led, q.far]));
    check('macera başlarken yolda yıldız asılı kalmaz', r.every(q => q.held === 36 && !q.frozen), r.map(q => [q.who, q.held, q.frozen]));
    check('kutular yıldızların üstüne yuvarlanmaz', r.every(q => !q.boxed), r.map(q => [q.who, q.boxed]));
    check('daha ışık yanmadan arabanın önünde beş yıldız', r.every(q => q.start.every(n => n === 5)), r.map(q => q.start));
    const tap = await page.evaluate(() => { // yıldıza dokununca onun şeridine geçilir
      const { Drive, Story, LANES } = __game, out = [];
      for (const [from, lane, x] of [[1, 0, 700], [1, 2, 900], [0, 1, 500], [2, 1, 1000], [0, 2, 640], [2, 0, 640]]) {
        T.race(6, { acts: 'z f top', until: () => Story.act && Story.act.t > 0.3 }); Drive.objs = []; Drive.lane = from; const o = Story.add('star', Drive.dist + x, lane, { h: 45 });
        T.step(); Drive.click({ x: Drive.sx(o) + 12, y: LANES[lane] - 60, id: 1 }); Drive.up({ pointerId: 1 }); out.push([from, lane, Drive.lane]);
      }
      return out;
    });
    check('yıldıza dokununca arabası onun şeridine geçer', tap.every(([, lane, now]) => lane === now), tap);
  },

  // ---- sekiz oyun: bakan ışıkları yakar, bakmadan basan ve duran yakamaz
  async oyunlar(page, check, { pages, note }) {
    const rows = await pages(GAME_KEYS, g => {
      const out = { g, fam: __game.GAMES[g].fam };
      for (const [who, lvl, n] of [['bakan', 0, 40], ['yavas', 0, 40], ['basan', 0, 40], ['duran', 0, 40], ['bakan', 1, 20], ['bakan', 2, 20], ['bakan', 3, 40], ['basan', 3, 40], ['dokunan', 0, 20], ['klavye', 0, 20]]) {
        let lit = 0, all = 0, gate = 0;
        for (let i = 0; i < n; i++) { T.game(g, lvl, { who }); const O = __game.Odak; lit += O.lit; all += O.n; gate += O.steps.length === O.n && O.a.done; }
        out[who + lvl] = Math.round(lit / all * 100); if (gate < n) out.gate = who + lvl;
      }
      return out;
    });
    note('yanan ışık %', Object.fromEntries(rows.map(q => [q.g, q])));
    const all = (what, f) => check(what, rows.every(f), rows.filter(q => !f(q)));
    all('her oyun kapısına varır', q => !q.gate);
    all('kolay seviyede bakan ışıkların ≥ %85\'ini, ağırdan alan ≥ %70\'ini yakar', q => q.bakan0 >= 85 && q.yavas0 >= 70);
    all('bakmadan basan ve duran, bakandan en az 30 puan geride', q => q.basan0 <= q.bakan0 - 30 && q.duran0 <= q.bakan0 - 30);
    all('duran en çok ilk, bedava ışığı alır', q => q.duran0 <= (['aim', 'gap'].includes(q.fam) ? 34 : 0));
    all('en zor seviyede bakan yine ≥ %70, basan en az 30 puan geride', q => q.bakan3 >= 70 && q.basan3 <= q.bakan3 - 30);
    all('ara seviyelerde bakan ≥ %80', q => q.bakan1 >= 80 && q.bakan2 >= 80);
    all('yoldaki şeye dokunarak da, klavyeyle de oynanır (≥ %85)', q => q.dokunan0 >= 85 && q.klavye0 >= 85);
  },

  // ---- yapışkan topun canı bir şey ister
  async top(page, check, { pages, note }) {
    const r = await pages(['bakan', 'yavas', 'basan', 'duran', 'gaz', 'bakan', 'yavas', 'basan', 'basan', 'basan', 'basan', 'basan', 'basan'], who => {
      const { Yapis, Drive, Story, P } = __game, h = [0, 0, 0, 0, 0, 0, 0], out = { who, h, big: 0, five: 0, bad: [] };
      for (let i = 0; i < 40; i++) {
        let big = 0, asked = '', bubble = false, before = 0;
        T.race(3 + i % 7, { who, acts: 'f top', each() {
          if (!asked && Yapis.asked) asked = Yapis.want; if (Yapis.dev && !big) big = 1;
        } });
        h[Yapis.ate]++; out.big += T.said.length && big; if (big !== (Yapis.ate >= 4 ? 1 : 0) || !asked) out.bad.push([i, big, Yapis.ate, asked]);
      }
      return out;
    });
    const t = {}; for (const q of r) { const w = t[q.who] = t[q.who] || { yarış: 0, KOCAMAN: 0 }; w.yarış += 40; w.KOCAMAN += q.h.slice(4).reduce((a, b) => a + b); }
    note('KOCAMAN', t); const k = w => t[w].KOCAMAN / t[w].yarış;
    check('dört tane yiyen kocaman olur, ne istediğini hep söyler', r.every(q => !q.bad.length), r.flatMap(q => q.bad).slice(0, 5));
    check('bakan yarışların ≥ %70\'inde onu kocaman yapar', k('bakan') >= 0.7 && k('yavas') >= 0.7, t);
    check('basan bunun yarısından azında, duran hiç', k('basan') < k('bakan') / 2 && k('duran') === 0 && k('gaz') === 0, t);
  },

  // ---- art arda otuz yarış: hiçbiri öncekinin aynısı değil, eski şakalar yerinde
  async cesit(page, check, { pages, note }) {
    const runs = await pages([1, 2, 3, 4, 5, 6], () => {
      const { Macera, Story, Drive, FRIENDS, GAMES } = __game, L = []; Macera.reset();
      const fun = Object.fromEntries(Object.entries(FRIENDS).map(([k, v]) => [v.sayFun, k]));
      for (let n = 1; n <= 30; n++) {
        T.race(n, { who: 'yavas', start: false }); Macera.n = n; Macera.save();
        const mem = new Set(); for (const q of Drive.riders) for (const k in q.mem) if (q.mem[k]) mem.add(k);
        L.push({ n, ep: Story.ep, games: Story.acts.filter(a => a.game).map(a => a.game), toys: Story.acts.map(a => a.toy).filter(Boolean), wish: Story.acts.some(a => a.k === 'B'), fun: [...new Set(T.said.map(q => fun[q.line]).filter(Boolean))], mem: [...mem], order: Story.acts.map(a => a.k).join(' '), own: Story.acts.filter(a => a.game).map(a => GAMES[a.game].toy) });
      }
      return L;
    });
    const bad = f => runs.map((L, k) => [k, f(L)]).filter(q => q[1]);
    const none = (what, f) => { const l = bad(f); check(what, !l.length, l.slice(0, 3)); };
    const last = (L, i) => { for (let j = i - 1; j >= 0; j--) if (L[j].games.length) return L[j].games; return []; };
    none('aynı oyun iki kez üst üste gelmez', L => L.filter((q, i) => q.games.some(g => last(L, i).includes(g))).map(q => q.n + q.games).join() || null);
    none('sekiz oyunun hepsi ilk on iki yarışta görülür', L => { const g = new Set(L.slice(0, 12).flatMap(q => q.games)); return g.size < 8 ? [...g] : null; });
    none('yarışların ≥ %75\'inde oyun, beşinciden sonra ≥ %50\'sinde dilek var', L => { const g = L.filter(q => q.games.length).length / 30, w = L.filter(q => q.n >= 5 && q.wish).length / 26; return g < 0.75 || w < 0.5 ? [g, w] : null; });
    none('ilk üç macera A, B, C; aynısı üst üste gelmez', L => (L.map(q => q.ep).join('').startsWith('ABC') && L.every((q, i) => !i || q.ep !== L[i - 1].ep) ? null : L.map(q => q.ep).join('')));
    none('sürpriz, o yarışın oyunlarında geçen şey değildir; muz en geç üç yarışta bir gelir', L => { const own = L.filter(q => q.toys.some(k => q.own.includes(k))).map(q => q.n); let gap = 0, most = 0; for (const q of L) { gap = q.toys.includes('banana') || q.own.includes('banana') ? 0 : gap + 1; most = Math.max(most, gap); } return own.length || most > 3 ? [own, most] : null; });
    none('dokuz yarışta en az dört arkadaşın kendi sözü, beş ayrı parti anısı', L => { const q = L.slice(0, 9), f = new Set(q.flatMap(k => k.fun)), m = new Set(q.flatMap(k => k.mem)); return f.size < 4 || [...m].filter(k => !['rakun', 'magara'].includes(k)).length < 5 ? [[...f], [...m]] : null; });
    none('art arda iki yarışın sırası ya da oyunu, macerası, sürprizi hep farklı', L => L.filter((q, i) => i && JSON.stringify([q.order, q.games, q.ep, q.toys]) === JSON.stringify([L[i - 1].order, L[i - 1].games, L[i - 1].ep, L[i - 1].toys])).map(q => q.n).join() || null);
    note('ilk koşunun yarışları', runs[0].map(q => ({ sıra: q.order, macera: q.ep, oyun: q.games.join(' '), sürpriz: q.toys.join(' ') })));
  },

  // ---- dört yaşındakine göre: bedava ilk adım, vaktinde söz, uzun süre, büyük hedef
  async kucuk(page, check, { pages, note }) {
    const rows = await pages(GAME_KEYS, g => {
      const { Odak, Story, Drive, GAMES, Snd } = __game, G = GAMES[g], out = { g, fam: G.fam, free: 0, far: 0, lead: 99, think: 99, still: 99, small: 99, bare: 0, n: 0 };
      for (let i = 0; i < 24; i++) for (const who of ['duran', 'bakan']) {
        let put = 0, stop = 0; const hi = new Set(), score = {};
        T.game(g, 0, { who, each() {
          if (!Odak.a || Story.act.k !== 'g') return;
          for (const q of Story.targets) if (q.mod === Odak) out.small = Math.min(out.small, q.r);
          const st = Odak.cur; if (Odak.tur && Odak.tur.put && !put) { put = 1; stop = Drive.t; } if (Odak.tur && !Odak.tur.put) put = 0;
          for (const s of Odak.steps) {
            if (s.hi && !hi.has(s)) { hi.add(s); if (G.fam !== 'look' && Math.abs(s.lane - Drive.lane) > 1) out.far++; }
            if (s.ok !== undefined && score[s.i] === undefined) { score[s.i] = Drive.t; if (g === 'kutu') out.still = Math.min(out.still, Drive.t - stop); }
          }
          // adım yaklaşırken dokunulacak şey de var
          if (st && g !== 'ceee' && g !== 'kutu' && st.x - Drive.dist - 300 < 800 && st.x - Drive.dist - 300 > 120 && !Story.targets.some(q => q.mod === Odak && q.lane === st.lane)) out.bare++;
        } });
        out.n++; if (Odak.steps[0].ok) out.free++;
        // sözün bittiği an ile onu kullanacağı son an arası: ilk adımı bedava olanda ikinci adım
        const first = G.fam === 'aim' || G.fam === 'gap' ? 1 : 0, cue = T.said.find(q => q.act && q.act.k === 'g' && (g === 'renk' || q.line === G.say));
        if (who === 'duran' && cue) { const cueEnd = cue.end - (performance.now() / 1000 - Drive.t); out.lead = Math.min(out.lead, score[first] - cueEnd); } else if (who === 'duran') out.lead = -1;
        if (g === 'renk') { const w = T.said.filter(q => q.act && q.act.k === 'g').slice(0, 3); w.forEach((q, k) => { out.think = Math.min(out.think, score[k] - (q.end - (performance.now() / 1000 - Drive.t))); }); }
      }
      return out;
    });
    note('en kolay seviye', rows);
    const all = (what, f) => check(what, rows.every(f), rows.filter(q => !f(q)));
    all('nişan ve aralık oyunlarında ilk ışık bedava', q => !['aim', 'gap'].includes(q.fam) || q.free === q.n);
    all('en kolay seviyede her adım en çok bir şerit ötede', q => !q.far);
    all('ilk adımı bedava olmayan oyunun sözü, kullanılacağı andan en az 1 sn önce biter', q => ['aim', 'gap'].includes(q.fam) || q.lead >= 1);
    all('rengin adından sonra gitmeye en az 1,9 sn, kutular durunca en az 2 sn', q => (q.g !== 'renk' || q.think >= 1.85) && (q.g !== 'kutu' || q.still >= 1.95));
    all('dokunulacak yerlerin yarıçapı en az 62', q => q.small >= 62 && q.small < 99);
    all('yaklaşan adımda dokunulacak şey hep var', q => !q.bare);
    // ce-ee'de birkaç kez erken basıp sonra bekleyen çocuğa da çıkınca tam süre kalır
    const early = await page.evaluate(() => {
      const { Odak, Drive, ODAK } = __game, out = [];
      for (let lvl = 0; lvl < 4; lvl++) for (let n = 0; n < 6; n++) {
        let left = 9, k = 0, was = null, at = 0, last = -9;
        T.game('ceee', lvl, { each() { const st = Odak.cur; if (!st || !st.i) return; if (st !== was) { was = st; k = 0; } if (st.out) { if (!at) at = Drive.t; } else if (k < n && Drive.sx(st.o) < 1100 && Drive.t - last > 0.6) { last = Drive.t; k++; Drive.click({ x: Drive.hornBtn.x, y: Drive.hornBtn.y, id: 1 }); Drive.up({ pointerId: 1 }); }
        }, until: () => { const st = was; if (st && st.ok !== undefined && at) { left = Math.min(left, Drive.t - at); at = 0; } return __game.Story.act && __game.Story.act.k === 'top'; } });
        out.push([lvl, n, +left.toFixed(2), left >= ODAK.ceee.win[lvl] - 0.1]);
      }
      return out;
    });
    check('ce-ee: kaç kez erken basarsa bassın, çıkınca kornaya kalan süre tam', early.every(q => q[3]), early.filter(q => !q[3]));
    // renk: arabanın kendi rengi hiç gelmez; üçüncü seviyeden (2) başlayarak balon sözden sonra kapanır, çocuk rengi aklında tutar
    const mind = await page.evaluate(() => {
      const { Odak, car } = __game, out = [];
      for (let lvl = 0; lvl < 4; lvl++) {
        const q = { lvl, own: 0, dup: 0, steps: 0, seen: 99, hid: 99, shut: 0 }; let was = null, open = 0, shut = 0;
        const close = () => { if (was) { q.steps++; q.seen = Math.min(q.seen, open); q.hid = Math.min(q.hid, shut); q.shut = Math.max(q.shut, shut); } };
        for (let i = 0; i < 16; i++) { was = null; T.game('renk', lvl, { who: 'bakan', each() {
          const st = Odak.game === 'renk' ? Odak.cur : null;
          if (st !== was) { close(); was = st; open = shut = 0; if (st) { if (st.o.some(o => o.ci === car.color)) q.own++; if (new Set(st.o.map(o => o.ci)).size < 3) q.dup++; } }
          if (st) { const m = Odak.mind(st) * Odak.bub; if (m > 0.9) open += T.dt; else if (m < 0.1 && open) shut += T.dt; }
        } }); }
        out.push(q);
      }
      return out;
    });
    check('renk: üç ayrı renk, hiçbiri arabanın o anki rengi değil', mind.every(q => q.steps >= 40 && !q.own && !q.dup), mind);
    check('renk: ilk iki seviyede balon hep açık; sonra en az 1,7 sn görünür, patlamadan en az yarım saniye önce kapanır', mind.every(q => q.seen >= 1.7 && (q.lvl < 2 ? !q.shut : q.hid >= 0.5)), mind);
    // konuşan ev sahibine dokunan çocuk rengi yeniden görür, araba şeridinden çıkmaz
    const tap = await page.evaluate(() => {
      const { Odak, Drive, ODAK } = __game, out = [];
      for (let lvl = 0; lvl < 4; lvl++) for (const k of ['host', 'ask']) for (const at of [0.4, 1.6, 2.3]) {
        const q = { lvl, k, at, taps: 0, moved: 0, dark: 0, late: 0 }; let done = null, look = 0, lane = 0;
        T.game('renk', lvl, { who: 'duran', each() {
          const st = Odak.game === 'renk' ? Odak.cur : null; if (!st || st.told === undefined) return;
          if (st !== done && st.told >= at) { done = st; look = 0.3; lane = Drive.lane; q.taps++; Drive.click({ x: ODAK.renk[k].x, y: ODAK.renk[k].y, id: 1 }); Drive.up({ pointerId: 1 }); if (Drive.lane !== lane) q.moved++; }
          if (look > 0 && (look -= T.dt) <= 0 && Odak.mind(st) * Odak.bub < 0.9) q.dark++;
        } });
        const w = T.said.filter(l => l.act && l.act.k === 'g'); q.late = w.some(l => l.cut > 0.1) ? 1 : 0; out.push(q);
      }
      return out;
    });
    check('renk: ev sahibine ya da balonuna dokununca araba kımıldamaz, renk yeniden görünür, söz kesilmez', tap.every(q => q.taps >= 3 && !q.moved && !q.dark && !q.late), tap.filter(q => q.taps < 3 || q.moved || q.dark || q.late));
    // kart da topun düşünce balonu da birer resimdir: dokununca araba kımıldamaz, saklanan hayvan ürkmez
    const cards = await pages(GAME_KEYS, g => {
      const { Odak, Drive, ODAK, Story } = __game, q = { g, taps: 0, moved: 0, shy: 0, film: 0 }; let next = 0;
      for (const lvl of [0, 3]) T.game(g, lvl, { who: 'duran', each() {
        if (Drive.t < next && Drive.t > next - 1 || !Odak.a || Odak.a.done || Odak.cardT < 1) return; next = Drive.t + 0.4;
        const lane = Drive.lane, x = ODAK.card.x + (q.taps * 53 % 361) - 180, y = ODAK.card.y + (q.taps * 31 % 85) - 42, quiet = Odak.quiet; q.taps++;
        Drive.click({ x, y, id: 1 }); Drive.up({ pointerId: 1 }); if (Drive.lane !== lane) q.moved++; if (Odak.quiet < quiet) q.shy++; if (Odak.film) q.film++;
      } });
      return q;
    });
    check('hedef kartına dokununca araba kımıldamaz, film yinelenir', cards.every(q => q.taps > 10 && !q.moved && !q.shy && q.film === q.taps), cards);
    const hot = await page.evaluate(() => {
      const { Odak, Drive } = __game, q = { taps: 0, moved: 0, lit: 0 }; let next = 0;
      for (let lvl = 0; lvl < 4; lvl++) for (const dy of [-280, -225, -150]) { next = 0; T.game('iz', lvl, { who: 'bakan', each() {
        const o = Odak.hot; if (!o || !Odak.cur || Drive.t < next || Drive.sx(o) > 1200) return; next = Drive.t + 0.7;
        const lane = Drive.lane; q.taps++; Drive.click({ x: Drive.sx(o), y: LANES[1] + o.dy + dy, id: 1 }); Drive.up({ pointerId: 1 }); if (Drive.lane !== lane) q.moved++;
      } }); q.lit += Odak.lit / Odak.n / 12; }
      return q;
    });
    check('sıcak hava balonuna dokununca araba kımıldamaz, oyun da bozulmaz', hot.taps > 60 && !hot.moved && hot.lit > 0.95, hot);
    const want = await page.evaluate(() => {
      const { Yapis, Drive, Story } = __game, q = { wait: 0, roll: 0, moved: 0, near: 0 }; let next = 0;
      for (let i = 0; i < 6; i++) { next = 0; T.race(3 + i, { who: 'duran', acts: 'f top', each() {
        if (Drive.t < next || !Story.act || Story.act.k !== 'top' || !(Yapis.mode === 'wait' ? Yapis.asked && Drive.sx(Yapis) < W - 200 : Yapis.wanting)) return; next = Drive.t + 0.5;
        const wait = Yapis.mode === 'wait', at = wait ? Yapis.wantAt(Drive.sx(Yapis), Yapis.by - 110) : Yapis.wantAt(Yapis.bx() + Yapis.r * 0.4, Yapis.cy() - Yapis.r - 24), lane = Drive.lane;
        if (Story.targets.some(o => o.lane !== undefined && o.lane !== lane && Math.hypot(o.x - at.x, o.y - at.y) < 40)) { q.near++; return; } // tam arkasında yoldaki bir şey: ona dokunmuş sayılır
        q[wait ? 'wait' : 'roll']++; Drive.click({ x: at.x, y: at.y, id: 1 }); Drive.up({ pointerId: 1 }); if (Drive.lane !== lane) q.moved++;
      } }); }
      return q;
    });
    check('topun düşünce balonuna dokununca araba kımıldamaz', want.wait >= 5 && want.roll >= 20 && !want.moved, want);
    const rustle = await page.evaluate(() => {
      const { Odak } = __game, out = [];
      for (let lvl = 0; lvl < 4; lvl++) for (const who of ['bakan', 'duran']) { const n = {}; T.game('ceee', lvl, { who, each() { if (Odak.game === 'ceee') for (const st of Odak.steps) if (st.i) { const k = st.i; n[k] = n[k] || { c: 0, sq: 0 }; if (st.o.sq > 0.65 && n[k].sq <= 0.65 && !st.out) n[k].c++; n[k].sq = st.o.sq; } } }); out.push([lvl, who, Object.values(n).map(q => q.c).join()]); }
      return out;
    });
    check('ce-ee: çalı 0, 1, 2, 2 kez yalandan hışırdar', rustle.every(([lvl, , c]) => c === [0, 1, 2, 2].slice(lvl, lvl + 1).concat([0, 1, 2, 2][lvl]).join()), rustle);
    const pops = await page.evaluate(() => {
      const { Odak, Drive } = __game, out = [];
      for (let lvl = 0; lvl < 4; lvl++) for (const who of ['bakan', 'duran']) { let up = 0, end = 0; T.game('kutu', lvl, { who, each() { if (Odak.game !== 'kutu' || !Odak.steps[0] || Odak.steps[0].ok === undefined || Odak.steps.length > 1 || end) return; if (!up) up = Drive.t; if (!Odak.boxes.some(o => o.open)) end = Drive.t; } }); out.push([lvl, who, +(end - up).toFixed(2)]); }
      return out;
    });
    check('kutu: Fındık\'ın sıçrayışı ilk turda da sonuna kadar görünür', pops.every(q => q[2] >= 1.05), pops);
    // kapı: yanan ışık kadar sihir; hiç dokunmayana da
    const gate = await page.evaluate(() => {
      const { Odak, car, Drive } = __game, look = () => JSON.stringify([car.type, car.color, car.pattern, car.wheels, car.hat, car.face]), out = {};
      for (const who of ['duran', 'bakan']) for (let i = 0; i < 12; i++) {
        let was = null, words = new Set(); T.game('balon', 0, { who, each() { if (!Odak.a || !Odak.a.done) was = look(); for (const o of T.comics()) words.add(o.str); } });
        const now = JSON.parse(look()), then = JSON.parse(was); (out[who] = out[who] || []).push([Odak.lit + '/' + Odak.n, now.filter((v, k) => v !== then[k]).length, words.has('PUF!'), words.has('HER ŞEY DEĞİŞTİ!'), T.said.some(q => q.line === 'Sihirli kapı! Her şey değişti!'), T.said.some(q => q.line === 'Sihir!')]);
      }
      return out;
    });
    check('duran da kapıdan geçer: küçük bir sihir, bir şeyi değişir', gate.duran.every(q => q[1] === 1 && q[2] && !q[3] && q[5]), gate.duran);
    check('bütün ışıkları yakanın bütün arabası değişir', gate.bakan.every(q => q[0] === '3/3' && q[1] >= 3 && q[3] && q[4]), gate.bakan);
    // hiçbir yerde üzgün ses, çarpı, "yanlış" yok
    const src = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8'), part = src.slice(src.indexOf('const ODAK = {'), src.indexOf('const YAP = {'));
    check('oyunlarda "yanlış" işareti ya da üzücü ses yok', part.length > 5000 && !/❌|✖|yanlış!|Snd\.(sad|wrong|fail)/i.test(part), part.length);
  },

  // ---- seviye: bakan için zorlaşır, durana kolaylaşır; yeni oyun hiç zor başlamaz
  async seviye(page, check) {
    const r = await page.evaluate(() => {
      const { Macera, Odak, GAMES } = __game, out = { up: [], down: [], first: {}, steps: {} };
      Macera.reset(); for (let i = 0; i < 5; i++) { T.game('balon', undefined, { who: 'bakan' }); Odak.count(); out.up.push(Macera.aim); }
      for (let i = 0; i < 5; i++) { T.game('balon', undefined, { who: 'duran' }); Odak.count(); out.down.push(Macera.aim); }
      for (const g in GAMES) { Macera.reset(); for (const k of ['aim', 'gap', 'look', 'wait']) Macera[k] = 3; T.game(g, undefined, { who: 'duran' }); out.first[g] = Odak.lvl; Odak.count(); T.game(g, undefined, { who: 'duran' }); out.steps[g] = Odak.lvl; }
      Macera.save(); const keep = [Macera.aim, Macera.times('oyun-balon')]; Macera.load(); out.saved = keep.join() === [Macera.aim, Macera.times('oyun-balon')].join();
      return out;
    });
    check('üç kez hepsini yakınca en zora çıkar', r.up.join() === '1,2,3,3,3', r.up);
    check('yakamayınca basamak basamak iner', r.down.every((v, i) => i === 0 || v <= r.down[i - 1]) && r.down.at(-1) < 3, r.down);
    check('ilk kez oynanan oyun birinci seviyeden zor başlamaz', Object.values(r.first).every(v => v <= 1), r.first);
    check('kaydedilir', r.saved, r.saved);
    check('ikinci kez oynanan oyun çocuğun kendi seviyesinden başlar (bir basamak indiği yerden)', Object.values(r.steps).every(v => v === 2), r.steps);
    // yarıda bırakılan yarışın oyunları görülmüş sayılmaz: yeniden başlayınca yine onlar gelir
    const quit = await page.evaluate(() => {
      const { Macera, Story } = __game, games = () => Story.acts.filter(a => a.game).map(a => a.game).join(), out = []; Macera.reset();
      for (let i = 0; i < 3; i++) { T.race(1, { who: 'bakan', until: () => Story.act && Story.act.k === 'ep' }); out.push(games()); }
      T.race(1, { who: 'bakan' }); out.push(games()); T.race(2, { who: 'bakan', until: () => true }); return { out, next: games(), n: Macera.times('oyun-balon') };
    });
    check('yarıda bırakılan yarış yeni oyunları harcamaz', quit.out.every(q => q === 'balon,camur') && quit.next === 'kutu' && quit.n === 1, quit);
  },

  // ---- sağlamlık: oyun yarıda bozulsa da yarış sürer; çizimler; yarıda çıkmak; bozuk kayıt
  async saglam(page, check, { open, pages }) {
    const draw = await pages(GAME_KEYS, g => {
      const { Odak } = __game; let depth = 0; const each = () => { depth = Math.max(depth, __game.ctxDepth()); };
      T.game(g, 2, { who: 'basan', draw: 5, each }); const dead = Odak.dead; T.game(g, 0, { who: 'bakan', draw: 5, each }); return [g, dead || Odak.dead, depth];
    });
    check('her oyun her hâliyle hatasız çizilir', draw.every(q => !q[1] && q[2] === 0), draw);
    const boom = await pages([['döşerken', 'lay'], ['yürürken', 'update'], ['kartı çizerken', 'drawHud'], ['eşyayı çizerken', 'drawObj'], ['kapıda', 'pass'], ['puanda', 'score'], ['dağıtırken', 'deal']], ([name, fn]) => {
      const { Odak, Story, Cake, Yapis } = __game, old = Odak[fn]; let seen = fn === 'deal'; console.error = () => {};
      Odak[fn] = function (...a) { if (fn === 'lay' || fn === 'deal' || (this.a && this.t > 1.5)) throw new Error('denetim'); return old.apply(this, a); };
      const q = T.race(5, { who: 'bakan', ep: 'A', oyun: 'balon', draw: 12, each() { if (Odak.dead) seen = true; } }); Odak[fn] = old;
      const r = [name, q.finished, seen, q.stuck, Story.capV, __game.ctxDepth(), Cake.dead || Yapis.dead], again = T.race(6, { who: 'bakan', ep: 'A' }); // sonraki yarışta oyun geri gelir
      return r.concat(again.finished, Odak.dead, Odak.lit > 0);
    });
    for (const [name, ...q] of boom) check(`${name} hata: oyun gider, yarış takılmadan sürer; sonraki yarışta oyun geri gelir`, q.join() === 'true,true,0,0,0,false,true,false,true', q);
    const r = await page.evaluate(keys => {
      const { Odak, Story, Drive, Garage } = __game, out = { home: {}, hot: 0 };
      // oyunun ortasında eve
      for (const g of keys) { T.game(g, 0, { until: () => Story.act && Story.act.k === 'g' && Odak.t > 3 }); const cap = Story.capV; __game.go(Garage); for (let i = 0; i < 60; i++) T.step(); out.home[g] = [cap > 0, Story.capV, Odak.on, Odak.steps.length, Story.targets.length]; }
      // işi biten sıcak hava balonu göğe çıkar: sonraki etkinliğe kalmaz
      for (let i = 0; i < 12; i++) T.game('iz', i % 4, { who: ['bakan', 'duran'][i % 2], acts: 'f g f top', each() { if (Story.act && Story.act.k === 'f' && Story.ai > 1 && Drive.objs.some(o => o.type === 'hotair' && !o.done)) out.hot++; } });
      return out;
    }, GAME_KEYS);
    check('oyunun ortasında eve dönünce hız sınırı ve oyun kalmaz', Object.values(r.home).every(q => q.join() === 'true,0,false,0,0'), r.home);
    check('sıcak hava balonu sonraki etkinliğe kalmaz', !r.hot, r.hot);
    const p2 = await open(() => localStorage.setItem('cade-macera', '{"n":9,"aim":"x","gap":99,"look":-3,"wait":{},"seen":{"oyun":["yok",5,null,"balon"],"oyun-balon":"çok","surpriz":{"a":1},"istek":[7]}}'));
    const broken = await p2.evaluate(() => { const { Macera, Odak } = __game, v = []; for (let n = 10; n < 18; n++) { const q = T.race(n, { who: 'bakan' }); v.push(q.finished && !Odak.dead && !q.stuck); } return [v, Macera.aim, Macera.gap, Macera.look, Macera.wait]; });
    check('bozuk kayıtla sekiz yarış', broken[0].every(Boolean) && broken.slice(1).every(v => v >= 0 && v <= 3), broken);
  },
};

(async () => {
  const want = process.argv.slice(2).filter(a => !a.startsWith('-')), names = Object.keys(GROUPS).filter(k => !want.length || want.includes(k));
  const browser = await chromium.launch();
  let bad = 0, n = 0;
  const t0 = Date.now();
  await Promise.all(names.map(async name => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const errors = [], log = [], notes = [];
    const open = async (extra, seed = SEED) => {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(String(e.stack || e)));
      page.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errors.push(m.text()); });
      await page.addInitScript(clock, seed);
      if (extra) await page.addInitScript(extra);
      await page.goto(BASE); await page.waitForFunction(() => window.__game);
      await page.evaluate(HELPERS);
      return page;
    };
    // her görev kendi sayfasında (kaydı ve rastgeleliği ayrı), hepsi aynı anda
    const pages = (tasks, f) => Promise.all(tasks.map(async (q, k) => {
      const c = await browser.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage();
      p.on('pageerror', e => errors.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errors.push(m.text()); });
      await p.addInitScript(clock, SEED * 1000 + k); await p.goto(BASE); await p.waitForFunction(() => window.__game); await p.evaluate(HELPERS);
      const r = await p.evaluate(`(${f})(${JSON.stringify(q)}, ${k})`); await c.close(); return r;
    }));
    const check = (what, ok, info) => { n++; if (!ok) { bad++; log.push('  ✗ ' + what + ' — ' + JSON.stringify(info)); } }, note = (what, table) => notes.push([what, table]);
    const s = Date.now();
    try { await GROUPS[name](await open(), check, { open, pages, note, context }); } catch (e) { check('grup çalıştı', false, String(e.stack || e)); }
    check('sayfada hata yok', !errors.length, errors.slice(0, 3));
    console.log(`${log.length ? '✗' : '✓'} ${name} (${((Date.now() - s) / 1000).toFixed(1)} sn)` + (log.length ? '\n' + log.slice(0, 30).join('\n') : ''));
    if (VERBOSE) for (const [what, table] of notes) { console.log(what); console.table(table); }
    await context.close();
  }));
  await browser.close();
  console.log(bad ? `${bad}/${n} denetim başarısız` : `${n} denetim tamam`, `(${((Date.now() - t0) / 1000).toFixed(0)} sn)`);
  process.exit(bad ? 1 : 0);
})();
